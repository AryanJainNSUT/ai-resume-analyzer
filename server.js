require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Auto-retry helper for API rate limits
async function withRetry(fn, maxAttempts = 3, baseDelayMs = 5000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const is429 = err.status === 429 || err.message?.includes("429") || err.message?.includes("quota");
      if (is429 && attempt < maxAttempts) {
        const delay = baseDelayMs * attempt; // 5s, 10s, 15s
        console.warn(`[Retry ${attempt}/${maxAttempts}] Rate limited — waiting ${delay / 1000}s...`);
        await new Promise((r) => setTimeout(r, delay));
      } else {
        throw err;
      }
    }
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Multer config for in-memory file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 1 * 1024 * 1024 }, // 1 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "text/plain") {
      cb(null, true);
    } else {
      cb(new Error("Only .txt files are allowed"), false);
    }
  },
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Build the prompt for Gemini
function buildPrompt(resume, jobDescription) {
  return `
You are an expert ATS (Applicant Tracking System) and senior technical recruiter with 15+ years of experience. Your task is to rigorously evaluate the candidate's resume against the provided job description.

Analyze the following resume and job description, then return a structured JSON response ONLY — no markdown fences, no extra text, just valid JSON.

RESUME:
"""
${resume}
"""

JOB DESCRIPTION:
"""
${jobDescription}
"""

Return a JSON object with exactly this structure:
{
  "matchScore": <integer 0-100 representing realistic ATS match percentage>,
  "scoreLabel": <one of: "Poor Match" | "Below Average" | "Average" | "Good Match" | "Excellent Match">,
  "strengths": [
    "<specific strength 1 with detail>",
    "<specific strength 2 with detail>",
    "<specific strength 3 with detail>",
    "<specific strength 4 with detail>",
    "<specific strength 5 with detail>"
  ],
  "missingSkills": [
    "<missing skill or experience 1>",
    "<missing skill or experience 2>",
    "<missing skill or experience 3>",
    "<missing skill or experience 4>",
    "<missing skill or experience 5>"
  ],
  "improvements": [
    "<actionable resume improvement suggestion 1>",
    "<actionable resume improvement suggestion 2>",
    "<actionable resume improvement suggestion 3>",
    "<actionable resume improvement suggestion 4>",
    "<actionable resume improvement suggestion 5>"
  ],
  "atsOptimization": [
    "<ATS keyword or formatting tip 1>",
    "<ATS keyword or formatting tip 2>",
    "<ATS keyword or formatting tip 3>",
    "<ATS keyword or formatting tip 4>",
    "<ATS keyword or formatting tip 5>"
  ],
  "interviewQuestions": [
    "<likely interview question 1>",
    "<likely interview question 2>",
    "<likely interview question 3>",
    "<likely interview question 4>",
    "<likely interview question 5>"
  ]
}

Scoring guidelines:
- 0–30: Very few relevant skills or experience; major gaps
- 31–50: Some transferable skills but significant mismatches  
- 51–70: Moderate match with notable gaps
- 71–85: Good match; minor improvements needed
- 86–100: Excellent match; well-qualified candidate

Be specific, realistic, and actionable. Reference actual content from the resume and job description.
`.trim();
}

// POST endpoint for analysis
app.post("/analyze", async (req, res) => {
  try {
    const { resume, jobDescription } = req.body;

    // Validation
    if (!resume || typeof resume !== "string" || resume.trim().length < 50) {
      return res.status(400).json({
        success: false,
        error: "Resume text must be at least 50 characters.",
      });
    }

    if (
      !jobDescription ||
      typeof jobDescription !== "string" ||
      jobDescription.trim().length < 50
    ) {
      return res.status(400).json({
        success: false,
        error: "Job description must be at least 50 characters.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "Gemini API key not configured. Please set GEMINI_API_KEY in .env",
      });
    }

    // Call Gemini (with auto-retry on rate limits)
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = buildPrompt(resume.trim(), jobDescription.trim());

    const result = await withRetry(() => model.generateContent(prompt));
    const text = result.response.text().trim();

    // Strip any accidental markdown code fences
    const cleanJson = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let analysis;
    try {
      analysis = JSON.parse(cleanJson);
    } catch {
      console.error("Failed to parse Gemini response:", cleanJson);
      return res.status(500).json({
        success: false,
        error: "AI returned an unexpected format. Please try again.",
      });
    }

    // Validate required fields
    const required = [
      "matchScore",
      "scoreLabel",
      "strengths",
      "missingSkills",
      "improvements",
      "atsOptimization",
      "interviewQuestions",
    ];
    for (const field of required) {
      if (!(field in analysis)) {
        return res.status(500).json({
          success: false,
          error: `AI response missing field: ${field}. Please try again.`,
        });
      }
    }

    // Clamp matchScore
    analysis.matchScore = Math.max(0, Math.min(100, Math.round(analysis.matchScore)));

    return res.json({ success: true, analysis });
  } catch (err) {
    console.error("Analysis error:", err);

    // Friendly error for quota/auth issues
    if (err.message?.includes("API_KEY_INVALID")) {
      return res.status(401).json({
        success: false,
        error: "Invalid Gemini API key. Please check your .env file.",
      });
    }
    if (err.status === 429 || err.message?.includes("quota") || err.message?.includes("429")) {
      return res.status(429).json({
        success: false,
        error: "Rate limit reached after 3 retries. Please wait 30 seconds and try again.",
      });
    }

    return res.status(500).json({
      success: false,
      error: "Something went wrong. Please try again.",
    });
  }
});

// POST endpoint for file uploads
app.post("/analyze/upload", upload.single("resumeFile"), (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: "No file uploaded." });
  }
  // Convert file buffer to text and forward to same body handler
  req.body.resume = req.file.buffer.toString("utf-8");
  next();
});

// Health check endpoint
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Fallback to index.html
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 AI Resume Analyzer running at http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(
    `   Gemini API: ${process.env.GEMINI_API_KEY ? "✅ configured" : "❌ NOT SET — add key to .env"}\n`
  );
});
