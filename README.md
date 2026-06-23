# AI Resume Analyzer

A full-stack application that uses the Google Gemini API to analyze resumes against job descriptions. Built with Node.js, Express, and vanilla JS/CSS.

## Features

- Paste text or upload a `.txt` file for your resume
- Paste any job description to compare against
- Gets an ATS match score (0-100) using Gemini 2.5 Flash
- Identifies strengths, missing skills, and suggests improvements
- Gives ATS optimization tips and likely interview questions
- Responsive design with a dark theme
- Can copy or download the analysis report

## Setup

1. Clone the repo and install dependencies:
```bash
npm install
```

2. Get a free Gemini API key from Google AI Studio.

3. Create a `.env` file in the root directory and add your key:
```
GEMINI_API_KEY=your_api_key_here
PORT=3000
```

4. Start the development server:
```bash
npm run dev
```

5. Open your browser to `http://localhost:3000`

## Structure

- `public/` - Contains the frontend HTML, CSS, and JS files.
- `server.js` - Express backend that handles the API requests to Gemini.
- `package.json` - Project dependencies.

## License

MIT
