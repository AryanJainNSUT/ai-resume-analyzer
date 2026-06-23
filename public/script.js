// DOM elements
const resumeText        = document.getElementById('resume-text');
const jobDescription    = document.getElementById('job-description');
const analyzeBtn        = document.getElementById('analyze-btn');
const resumeCounter     = document.getElementById('resume-counter');
const jdCounter         = document.getElementById('jd-counter');

const panelPaste        = document.getElementById('panel-paste');
const panelUpload       = document.getElementById('panel-upload');
const tabs              = document.querySelectorAll('.tab');

const dropZone          = document.getElementById('drop-zone');
const resumeFile        = document.getElementById('resume-file');
const fileInfo          = document.getElementById('file-info');
const fileName          = document.getElementById('file-name');
const fileClear         = document.getElementById('file-clear');

const loadingSection    = document.getElementById('loading-section');
const errorBanner       = document.getElementById('error-banner');
const errorMessage      = document.getElementById('error-message');
const errorClose        = document.getElementById('error-close');

const resultsSection    = document.getElementById('results-section');
const copyBtn           = document.getElementById('copy-btn');
const downloadBtn       = document.getElementById('download-btn');
const reAnalyzeBtn      = document.getElementById('re-analyze-btn');

// Score elements
const scoreNumber       = document.getElementById('score-number');
const scoreCircle       = document.getElementById('score-circle');
const scoreBar          = document.getElementById('score-bar');
const scoreBadge        = document.getElementById('score-badge');
const scoreBarTrack     = document.querySelector('.score-bar-track');
const scoreCard         = document.getElementById('score-card');

// Result lists
const strengthsList     = document.getElementById('strengths-list');
const missingList       = document.getElementById('missing-list');
const improvementsList  = document.getElementById('improvements-list');
const atsList           = document.getElementById('ats-list');
const interviewList     = document.getElementById('interview-list');

const strengthsCount    = document.getElementById('strengths-count');
const missingCount      = document.getElementById('missing-count');
const improvementsCount = document.getElementById('improvements-count');
const atsCount          = document.getElementById('ats-count');
const interviewCount    = document.getElementById('interview-count');

// Loading steps
const loadingSteps      = document.querySelectorAll('.loading-step');

// State variables
let uploadedFileContent = null;
let currentAnalysis     = null;
let activeTab           = 'paste';
let loadingStepInterval = null;

// Helper functions
function showToast(message, type = 'default') {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast ${type}`;
  requestAnimationFrame(() => { toast.classList.add('show'); });
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

function setCounter(el, value) {
  const count = value.length;
  el.textContent = `${count.toLocaleString()} character${count !== 1 ? 's' : ''}`;
  el.style.color = count < 50 ? 'var(--clr-danger)' : 'var(--clr-text-dim)';
}

function showError(msg) {
  errorMessage.textContent = msg;
  errorBanner.hidden = false;
  errorBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function hideError() {
  errorBanner.hidden = true;
}

function setLoading(active) {
  loadingSection.hidden = !active;
  analyzeBtn.disabled = active;
  if (active) {
    loadingSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    startLoadingSteps();
  } else {
    stopLoadingSteps();
  }
}

// Tab switcher
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    if (target === activeTab) return;

    tabs.forEach(t => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    if (target === 'paste') {
      panelPaste.hidden = false;
      panelUpload.hidden = true;
    } else {
      panelPaste.hidden = true;
      panelUpload.hidden = false;
    }
    activeTab = target;
  });
});

// Character counters
resumeText.addEventListener('input', () => setCounter(resumeCounter, resumeText.value));
jobDescription.addEventListener('input', () => setCounter(jdCounter, jobDescription.value));

// File upload handling
function handleFile(file) {
  if (!file) return;
  if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
    showError('Please upload a .txt file only.');
    return;
  }
  if (file.size > 1024 * 1024) {
    showError('File is too large. Please upload a file under 1 MB.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    uploadedFileContent = e.target.result;
    fileName.textContent = file.name;
    fileInfo.hidden = false;
    dropZone.querySelector('.drop-zone-title').textContent = 'File loaded!';
    dropZone.querySelector('.drop-zone-sub').textContent = 'Click to change file';
    showToast(`"${file.name}" loaded successfully`, 'success');
  };
  reader.onerror = () => showError('Failed to read file. Please try again.');
  reader.readAsText(file);
}

resumeFile.addEventListener('change', (e) => handleFile(e.target.files[0]));

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  handleFile(e.dataTransfer.files[0]);
});
dropZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') resumeFile.click();
});

fileClear.addEventListener('click', () => {
  uploadedFileContent = null;
  resumeFile.value = '';
  fileInfo.hidden = true;
  dropZone.querySelector('.drop-zone-title').textContent = 'Drop your .txt file here';
  dropZone.querySelector('.drop-zone-sub').textContent = 'or click to browse';
});

// Loading animations
function startLoadingSteps() {
  // Reset all steps
  loadingSteps.forEach(s => {
    s.classList.remove('active', 'done');
  });
  loadingSteps[0].classList.add('active');

  let current = 0;
  const delays = [2000, 3500, 6000]; // ms per step transition

  function advance() {
    if (current < loadingSteps.length - 1) {
      loadingSteps[current].classList.remove('active');
      loadingSteps[current].classList.add('done');
      current++;
      loadingSteps[current].classList.add('active');
    }
  }

  let elapsed = 0;
  loadingStepInterval = setInterval(() => {
    elapsed += 500;
    if (elapsed === delays[0]) advance();
    else if (elapsed === delays[1]) advance();
    else if (elapsed === delays[2]) advance();
  }, 500);
}

function stopLoadingSteps() {
  if (loadingStepInterval) {
    clearInterval(loadingStepInterval);
    loadingStepInterval = null;
  }
  loadingSteps.forEach(s => {
    s.classList.remove('active');
    s.classList.add('done');
  });
}

// Score color configuration
function getScoreConfig(score) {
  if (score < 31)  return { color: '#f43f5e', cls: 'score-poor',    gradient: '#f43f5e, #fb7185', badgeBg: 'rgba(244,63,94,0.15)',  badgeBorder: 'rgba(244,63,94,0.3)'  };
  if (score < 51)  return { color: '#f97316', cls: 'score-below',   gradient: '#f97316, #fb923c', badgeBg: 'rgba(249,115,22,0.15)', badgeBorder: 'rgba(249,115,22,0.3)' };
  if (score < 71)  return { color: '#f59e0b', cls: 'score-average', gradient: '#f59e0b, #fcd34d', badgeBg: 'rgba(245,158,11,0.15)', badgeBorder: 'rgba(245,158,11,0.3)' };
  if (score < 86)  return { color: '#10b981', cls: 'score-good',    gradient: '#10b981, #34d399', badgeBg: 'rgba(16,185,129,0.15)', badgeBorder: 'rgba(16,185,129,0.3)' };
  return             { color: '#6366f1', cls: 'score-great',   gradient: '#6366f1, #8b5cf6', badgeBg: 'rgba(99,102,241,0.15)', badgeBorder: 'rgba(99,102,241,0.3)'  };
}

// Render analysis results
function renderResults(analysis) {
  currentAnalysis = analysis;
  const { matchScore, scoreLabel, strengths, missingSkills, improvements, atsOptimization, interviewQuestions } = analysis;

  // Score animation
  const cfg = getScoreConfig(matchScore);
  const circumference = 326.73;
  const offset = circumference - (matchScore / 100) * circumference;

  // Animate score number
  let currentNum = 0;
  const duration = 1500;
  const startTime = performance.now();
  function animateNum(ts) {
    const elapsed = ts - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    currentNum = Math.round(eased * matchScore);
    scoreNumber.textContent = currentNum;
    if (progress < 1) requestAnimationFrame(animateNum);
  }
  requestAnimationFrame(animateNum);

  // Circle stroke
  scoreCircle.style.stroke = `url(#score-gradient-${matchScore})`;
  scoreCircle.style.strokeDashoffset = offset;
  scoreCircle.style.stroke = cfg.color;
  scoreNumber.style.color = cfg.color;

  // Progress bar
  scoreBar.style.width = `${matchScore}%`;
  scoreBar.style.background = `linear-gradient(90deg, ${cfg.gradient})`;
  scoreBarTrack.setAttribute('aria-valuenow', matchScore);

  // Badge
  scoreBadge.textContent = scoreLabel;
  scoreBadge.style.background = cfg.badgeBg;
  scoreBadge.style.border = `1px solid ${cfg.badgeBorder}`;
  scoreBadge.style.color = cfg.color;

  // Populate lists
  function renderList(list, items, countEl, ordered = false) {
    list.innerHTML = '';
    countEl.textContent = items.length;
    items.forEach((item, i) => {
      const li = document.createElement('li');
      li.textContent = item;
      li.style.animationDelay = `${i * 0.08}s`;
      list.appendChild(li);
    });
  }

  renderList(strengthsList,    strengths,          strengthsCount);
  renderList(missingList,      missingSkills,       missingCount);
  renderList(improvementsList, improvements,        improvementsCount);
  renderList(atsList,          atsOptimization,     atsCount);
  renderList(interviewList,    interviewQuestions,  interviewCount, true);

  // Show results
  resultsSection.hidden = false;
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Format analysis for export
function formatAnalysisText(analysis) {
  const sep = '─'.repeat(60);
  const { matchScore, scoreLabel, strengths, missingSkills, improvements, atsOptimization, interviewQuestions } = analysis;

  const formatSection = (title, items, numbered = false) => {
    const lines = items.map((item, i) => numbered ? `  ${i + 1}. ${item}` : `  • ${item}`).join('\n');
    return `\n${title}\n${sep}\n${lines}`;
  };

  return [
    '╔══════════════════════════════════════════════════════════╗',
    '║              ResumeAI — Analysis Report                  ║',
    '╚══════════════════════════════════════════════════════════╝',
    `Generated: ${new Date().toLocaleString()}`,
    '',
    `ATS MATCH SCORE: ${matchScore}/100  (${scoreLabel})`,
    sep,
    formatSection('✅ STRENGTHS', strengths),
    formatSection('❌ MISSING SKILLS', missingSkills),
    formatSection('💡 RESUME IMPROVEMENTS', improvements),
    formatSection('🔍 ATS OPTIMIZATION TIPS', atsOptimization),
    formatSection('❓ LIKELY INTERVIEW QUESTIONS', interviewQuestions, true),
    '',
    sep,
    'Generated by ResumeAI — Powered by Google Gemini 1.5',
  ].join('\n');
}

// Copy button event
copyBtn.addEventListener('click', async () => {
  if (!currentAnalysis) return;
  try {
    await navigator.clipboard.writeText(formatAnalysisText(currentAnalysis));
    copyBtn.innerHTML = `
      <svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
      Copied!
    `;
    showToast('Analysis copied to clipboard!', 'success');
    setTimeout(() => {
      copyBtn.innerHTML = `<svg viewBox="0 0 20 20" fill="currentColor" width="16" height="16"><path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"/><path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z"/></svg> Copy`;
    }, 2500);
  } catch {
    showToast('Failed to copy. Please try again.', 'error');
  }
});

// Download button event
downloadBtn.addEventListener('click', () => {
  if (!currentAnalysis) return;
  const text = formatAnalysisText(currentAnalysis);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `resume-analysis-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Analysis downloaded!', 'success');
});

// Re-analyze button
reAnalyzeBtn.addEventListener('click', () => {
  resultsSection.hidden = true;
  hideError();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Error dismiss
errorClose.addEventListener('click', hideError);

// Main submission handling
analyzeBtn.addEventListener('click', async () => {
  hideError();

  // Get resume content
  let resume = '';
  if (activeTab === 'paste') {
    resume = resumeText.value.trim();
    if (!resume || resume.length < 50) {
      showError('Please paste your resume text (at least 50 characters).');
      resumeText.focus();
      return;
    }
  } else {
    if (!uploadedFileContent) {
      showError('Please upload a .txt resume file.');
      return;
    }
    if (uploadedFileContent.trim().length < 50) {
      showError('The uploaded file appears to be empty or too short.');
      return;
    }
    resume = uploadedFileContent;
  }

  const jd = jobDescription.value.trim();
  if (!jd || jd.length < 50) {
    showError('Please paste the job description (at least 50 characters).');
    jobDescription.focus();
    return;
  }

  // Hide previous results
  resultsSection.hidden = true;

  // Start loading
  setLoading(true);

  try {
    const response = await fetch('/analyze', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ resume, jobDescription: jd }),
    });

    const data = await response.json();

    setLoading(false);

    if (!response.ok || !data.success) {
      showError(data.error || `Server error (${response.status}). Please try again.`);
      return;
    }

    renderResults(data.analysis);

  } catch (err) {
    setLoading(false);
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      showError('Cannot connect to server. Make sure the server is running on port 3000.');
    } else {
      showError('An unexpected error occurred. Please try again.');
    }
    console.error('Fetch error:', err);
  }
});

// Keyboard shortcut: Ctrl+Enter to analyze
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    if (!analyzeBtn.disabled) analyzeBtn.click();
  }
});

// Initialize UI
setCounter(resumeCounter, '');
setCounter(jdCounter, '');
