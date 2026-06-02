let questions = [];
let analysisResult = null;
let currentProvider = 'openai';
let currentModel = '';
let uploadedImages = [];

async function initApp() {
  initCharts();
  renderProviderOptions();
  bindEvents();
  checkProxyStatus();
  showLayer('api');
}

async function checkProxyStatus() {
  const statusEl = document.getElementById('proxy-status');
  try {
    await fetch('http://localhost:8766/', { method: 'OPTIONS', mode: 'cors' });
    statusEl.className = 'proxy-status success';
    statusEl.innerHTML = 'Proxy running on localhost:8766';
    statusEl.classList.remove('hidden');
  } catch (e) {
    statusEl.className = 'proxy-status warning';
    statusEl.innerHTML = 'Proxy not running. Open a terminal and run: <code>python3 proxy.py</code>';
    statusEl.classList.remove('hidden');
  }
}

function showLayer(name) {
  document.getElementById('layer-api').classList.toggle('hidden', name !== 'api');
  document.getElementById('layer-input').classList.toggle('hidden', name !== 'input');
  document.getElementById('layer-results').classList.toggle('hidden', name !== 'results');
  window.scrollTo(0, 0);
}

function renderProviderOptions() {
  const select = document.getElementById('provider-select');
  select.innerHTML = '';
  Object.entries(AI_PROVIDERS).forEach(([key, p]) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = p.name;
    select.appendChild(opt);
  });
  updateModelOptions();
}

function updateModelOptions() {
  const providerKey = document.getElementById('provider-select').value;
  const provider = AI_PROVIDERS[providerKey];
  const modelSelect = document.getElementById('model-select');
  modelSelect.innerHTML = '';
  provider.models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    modelSelect.appendChild(opt);
  });
  currentModel = provider.models[0];
}

function bindEvents() {
  document.getElementById('provider-select').addEventListener('change', () => {
    currentProvider = document.getElementById('provider-select').value;
    updateModelOptions();
  });
  document.getElementById('model-select').addEventListener('change', (e) => {
    currentModel = e.target.value;
  });

  // Layer 1
  document.getElementById('btn-verify-api').addEventListener('click', verifyAPI);

  // Layer 2
  document.getElementById('btn-add-error').addEventListener('click', addError);
  document.getElementById('btn-load-sample').addEventListener('click', loadSampleData);
  document.getElementById('btn-clear-all').addEventListener('click', clearAll);
  document.getElementById('btn-start-analysis').addEventListener('click', startAnalysis);
  document.getElementById('btn-change-api').addEventListener('click', () => showLayer('api'));

  // Image upload
  const uploadInput = document.getElementById('image-upload');
  const dropzone = document.getElementById('upload-dropzone');
  uploadInput.addEventListener('change', handleFileSelect);

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.style.borderColor = 'var(--primary)';
    dropzone.style.background = 'var(--primary-light)';
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.style.borderColor = 'var(--border-strong)';
    dropzone.style.background = 'var(--surface-alt)';
  });
  dropzone.addEventListener('drop', handleDrop);
  dropzone.addEventListener('click', (e) => {
    if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') {
      uploadInput.click();
    }
  });

  document.getElementById('btn-extract-images').addEventListener('click', extractImages);
  document.getElementById('btn-clear-images').addEventListener('click', clearUploadedImages);

  // Layer 3
  document.getElementById('btn-add-more').addEventListener('click', () => showLayer('input'));
  document.getElementById('btn-export-report').addEventListener('click', exportReport);

  // Sidebar tabs
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const tab = item.dataset.tab;
      switchTab(tab);
    });
  });

  // Modal
  document.getElementById('btn-close-modal').addEventListener('click', closeErrorModal);
  document.getElementById('error-modal').addEventListener('click', (e) => {
    if (e.target.id === 'error-modal') closeErrorModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeErrorModal();
  });
}

// ========== Layer 1: API Verification ==========

async function verifyAPI() {
  const apiKey = document.getElementById('api-key').value.trim();
  const errorEl = document.getElementById('api-error');

  if (!apiKey) {
    errorEl.textContent = 'Please enter your API key';
    errorEl.classList.remove('hidden');
    return;
  }

  const btn = document.getElementById('btn-verify-api');
  btn.disabled = true;
  btn.textContent = 'Verifying...';
  errorEl.classList.add('hidden');

  try {
    await testConnection(currentProvider, apiKey, currentModel);
    btn.textContent = 'Verified!';
    setTimeout(() => {
      btn.disabled = false;
      btn.textContent = 'Verify & Continue';
      showLayer('input');
    }, 500);
  } catch (err) {
    errorEl.textContent = 'Connection failed: ' + err.message + '. Please check your API key and try again.';
    errorEl.classList.remove('hidden');
    btn.disabled = false;
    btn.textContent = 'Verify & Continue';
  }
}

// ========== Layer 2: Error Input ==========

function addError() {
  const question = document.getElementById('input-question').value.trim();
  const studentAnswer = document.getElementById('input-student-answer').value.trim();
  const correctAnswer = document.getElementById('input-correct-answer').value.trim();
  const errorCause = document.getElementById('input-error-cause').value.trim();

  if (!question) {
    showStatus('analysis-status', 'Please enter the question text', 'error');
    return;
  }
  if (!studentAnswer) {
    showStatus('analysis-status', 'Please enter your answer', 'error');
    return;
  }

  const id = questions.length > 0 ? Math.max(...questions.map(q => q.id)) + 1 : 1;
  questions.push({ id, question, studentAnswer, correctAnswer, errorCause });

  // Clear inputs
  document.getElementById('input-question').value = '';
  document.getElementById('input-student-answer').value = '';
  document.getElementById('input-correct-answer').value = '';
  document.getElementById('input-error-cause').value = '';

  renderQuestionList();
  updateStartAnalysisBar();
  showStatus('analysis-status', 'Question added', 'success');
}

function removeQuestion(id) {
  questions = questions.filter(q => q.id !== id);
  renderQuestionList();
  updateStartAnalysisBar();
}

function renderQuestionList() {
  const container = document.getElementById('questions-list');
  const countEl = document.getElementById('question-count');
  countEl.textContent = questions.length;

  if (questions.length === 0) {
    container.innerHTML = '<p class="empty-hint">No questions yet. Add one above.</p>';
    return;
  }

  container.innerHTML = questions.map((q, i) => `
    <div class="question-item">
      <div class="question-item-header">
        <span class="question-item-number">Q${i + 1}</span>
        <button class="btn-icon" onclick="removeQuestion(${q.id})" title="Remove">&#x2715;</button>
      </div>
      <div class="question-item-text">${escapeHtml(q.question)}</div>
      <div class="question-item-answers">
        <div><span class="label">Your Answer:</span> <span class="value">${escapeHtml(q.studentAnswer || '—')}</span></div>
        <div><span class="label">Correct:</span> <span class="value">${escapeHtml(q.correctAnswer || '—')}</span></div>
      </div>
      ${q.errorCause ? `<div style="margin-top:6px;font-size:12px;color:var(--text-muted);"><span class="label">Error Cause:</span> ${escapeHtml(q.errorCause)}</div>` : ''}
    </div>
  `).join('');
}

function updateStartAnalysisBar() {
  const bar = document.getElementById('start-analysis-bar');
  const text = document.getElementById('ready-text');

  if (questions.length > 0) {
    bar.classList.remove('hidden');
    text.textContent = `${questions.length} question${questions.length > 1 ? 's' : ''} ready for analysis`;
  } else {
    bar.classList.add('hidden');
  }
}

function loadSampleData() {
  questions = SAMPLE_DATA.map(q => ({ ...q }));
  renderQuestionList();
  updateStartAnalysisBar();
  showStatus('analysis-status', 'Sample data loaded (10 AP Chemistry questions)', 'success');
}

function clearAll() {
  questions = [];
  analysisResult = null;
  renderQuestionList();
  updateStartAnalysisBar();
  showStatus('analysis-status', 'All questions cleared', 'info');
}

// ========== Image Upload ==========

function handleFileSelect(e) {
  const allFiles = Array.from(e.target.files);
  const pdfs = allFiles.filter(f => f.type === 'application/pdf');
  const images = allFiles.filter(f => f.type.startsWith('image/'));

  if (pdfs.length > 0) {
    showStatus('upload-status', 'PDF files are not directly supported. Please convert PDF pages to JPG/PNG images first.', 'warning');
  }
  if (images.length === 0) return;
  addImageFiles(images);
}

function handleDrop(e) {
  e.preventDefault();
  const dropzone = document.getElementById('upload-dropzone');
  dropzone.style.borderColor = 'var(--border-strong)';
  dropzone.style.background = 'var(--surface-alt)';
  const allFiles = Array.from(e.dataTransfer.files);
  const pdfs = allFiles.filter(f => f.type === 'application/pdf');
  const images = allFiles.filter(f => f.type.startsWith('image/'));

  if (pdfs.length > 0) {
    showStatus('upload-status', 'PDF files are not directly supported. Please convert PDF pages to JPG/PNG images first.', 'warning');
  }
  if (images.length === 0) {
    if (pdfs.length === 0) {
      showStatus('upload-status', 'Only image files are supported. Please upload JPG, PNG, GIF, WEBP, or BMP.', 'error');
    }
    return;
  }
  addImageFiles(images);
}

function addImageFiles(files) {
  files.forEach(file => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    uploadedImages.push({ id, file, base64: null, mimeType: file.type, status: 'pending' });
  });
  renderImagePreviews();
  document.getElementById('upload-actions').style.display = 'flex';
}

function renderImagePreviews() {
  const container = document.getElementById('upload-preview-area');
  if (uploadedImages.length === 0) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = uploadedImages.map(img => `
    <div class="image-preview-card" id="img-preview-${img.id}">
      <img src="${img.base64 ? 'data:' + img.mimeType + ';base64,' + img.base64 : ''}"
        style="${img.base64 ? '' : 'display: none;'}"
      >
      <div style="flex: 1; min-width: 0;">
        <p style="font-size: 13px; font-weight: 500; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
          title="${escapeHtml(img.file.name)}"
        >${escapeHtml(img.file.name)}</p>
        <p style="font-size: 12px; color: var(--text-muted);">${formatFileSize(img.file.size)}</p>
        <p style="font-size: 12px; color: var(--text-muted); margin-top: 2px;"
        >${img.status === 'pending' ? 'Ready' : img.status === 'analyzing' ? 'Extracting...' : img.status === 'done' ? 'Extracted' : 'Error: ' + img.error}</p>
      </div>
      <button class="btn-icon" onclick="removeUploadedImage('${img.id}')" title="Remove">&#x2715;</button>
    </div>
  `).join('');
}

function removeUploadedImage(id) {
  uploadedImages = uploadedImages.filter(img => img.id !== id);
  renderImagePreviews();
  if (uploadedImages.length === 0) {
    document.getElementById('upload-actions').style.display = 'none';
  }
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function extractImages() {
  const apiKey = document.getElementById('api-key').value.trim();
  if (!apiKey) {
    showStatus('upload-status', 'Please enter your API key first', 'error');
    return;
  }

  if (uploadedImages.length === 0) {
    showStatus('upload-status', 'Please upload at least one image', 'error');
    return;
  }

  const btn = document.getElementById('btn-extract-images');
  btn.disabled = true;
  btn.textContent = 'Extracting...';

  let extractedCount = 0;
  for (let i = 0; i < uploadedImages.length; i++) {
    const img = uploadedImages[i];
    img.status = 'analyzing';
    renderImagePreviews();

    try {
      if (!img.base64) {
        img.base64 = await readFileAsBase64(img.file);
      }
      const result = await extractQuestionFromImage(currentProvider, apiKey, currentModel, img.base64, img.mimeType);

      const id = questions.length > 0 ? Math.max(...questions.map(q => q.id)) + 1 : 1;
      questions.push({
        id,
        question: result.question || 'Could not read question from image',
        studentAnswer: result.student_answer || '',
        correctAnswer: result.correct_answer || ''
      });

      img.status = 'done';
      extractedCount++;
    } catch (err) {
      img.status = 'error';
      img.error = err.message;
    }
    renderImagePreviews();
  }

  btn.disabled = false;
  btn.textContent = 'Extract Text from Image(s)';
  renderQuestionList();
  updateStartAnalysisBar();
  showStatus('upload-status', `${extractedCount} of ${uploadedImages.length} extracted. Click "Start Analysis" to diagnose.`, extractedCount === uploadedImages.length ? 'success' : 'warning');
}

function clearUploadedImages() {
  uploadedImages = [];
  renderImagePreviews();
  document.getElementById('upload-actions').style.display = 'none';
  document.getElementById('upload-status').classList.add('hidden');
}

// ========== Analysis ==========

async function startAnalysis() {
  const apiKey = document.getElementById('api-key').value.trim();

  if (questions.length === 0) {
    showStatus('analysis-status', 'Please add at least one question', 'error');
    return;
  }

  const validQuestions = questions.filter(q => q.question.trim() && q.studentAnswer.trim());
  if (validQuestions.length === 0) {
    showStatus('analysis-status', 'Please ensure all questions have text and your answer', 'error');
    return;
  }

  const btn = document.getElementById('btn-start-analysis');
  btn.disabled = true;
  btn.textContent = 'Analyzing...';
  hideAnalysisResults();
  document.getElementById('progress-panel').classList.remove('hidden');

  const analyzer = new ErrorAnalyzer(currentProvider, apiKey, currentModel);
  analyzer.onProgress = (p) => {
    document.getElementById('progress-text').textContent = p.message;
    document.getElementById('progress-bar').style.width = `${(p.current / p.total) * 100}%`;
  };

  try {
    analysisResult = await analyzer.analyzeAll(validQuestions);
    showLayer('results');
    renderAnalysisResults(analysisResult);
  } catch (err) {
    showStatus('analysis-status', 'Analysis failed: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Start Analysis';
    document.getElementById('progress-panel').classList.add('hidden');
  }
}

// ========== Layer 3: Results ==========

function renderAnalysisResults(result) {
  const overall = result.overall_analysis;

  renderKnowledgeDistribution(overall.knowledge_distribution, 'chart-knowledge');
  renderErrorTypeStats(overall.error_type_stats, 'chart-error-types');
  renderUnitMastery(overall.unit_mastery, 'chart-mastery');

  renderErrorCards(result.single_analyses);
  renderPriorityList(overall.priority_list);
  renderWeaknesses(overall.repeated_weaknesses, overall.core_problems);
  renderStudyPlan(overall.study_plan);

  // Default to overview tab
  switchTab('overview');
}

function renderErrorCards(analyses) {
  const container = document.getElementById('error-cards-list');
  if (!analyses || analyses.length === 0) {
    container.innerHTML = '<p class="empty-hint">No analysis results yet.</p>';
    return;
  }

  container.innerHTML = analyses.map((a, i) => {
    const question = questions.find(q => q.id === a.question_id) || {};
    const questionPreview = question.question ? question.question.substring(0, 80) + (question.question.length > 80 ? '...' : '') : 'No question text';
    return `
      <div class="error-card" onclick="openErrorModal(${i})" data-index="${i}">
        <div class="error-card-header">
          <span class="error-card-num">Q${i + 1}</span>
          <span class="error-card-badge">${escapeHtml(a.error_type || 'Unknown')}</span>
        </div>
        <div class="error-card-topic">${escapeHtml(a.knowledge_point || 'Unknown')}</div>
        <div class="error-card-meta">
          <div class="meta-row">
            <span class="meta-label">Sub-topic:</span>
            <span class="meta-value">${escapeHtml(a.sub_topic || 'N/A')}</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Weakness:</span>
            <span class="meta-value weak">${escapeHtml(a.weakness || 'N/A')}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderPriorityList(priorities) {
  const container = document.getElementById('priority-list');
  if (!priorities || priorities.length === 0) {
    container.innerHTML = '<p class="empty-hint">No priorities generated.</p>';
    return;
  }

  container.innerHTML = `
    <table class="priority-table">
      <thead>
        <tr><th>Rank</th><th>Topic</th><th>Unit</th><th>Priority Score</th><th>Reason</th></tr>
      </thead>
      <tbody>
        ${priorities.map(p => `
          <tr>
            <td><span class="priority-rank rank-${p.rank}">${p.rank}</span></td>
            <td>${escapeHtml(p.topic || p.unit || 'N/A')}</td>
            <td>${escapeHtml(p.unit || 'N/A')}</td>
            <td><span class="priority-score">${p.priority_score || 0}</span></td>
            <td>${escapeHtml(p.reason || '')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderWeaknesses(repeated, core) {
  const container = document.getElementById('weaknesses-list');
  let html = '';

  if (repeated && repeated.length > 0) {
    html += '<h4>Repeated Weaknesses</h4><ul>';
    html += repeated.map(w => `<li>${escapeHtml(w)}</li>`).join('');
    html += '</ul>';
  }

  if (core && core.length > 0) {
    html += '<h4>Core Problems</h4><ul>';
    html += core.map(c => `<li>${escapeHtml(c)}</li>`).join('');
    html += '</ul>';
  }

  container.innerHTML = html || '<p class="empty-hint">No weakness data available.</p>';
}

function renderStudyPlan(plan) {
  const container = document.getElementById('study-plan-content');
  if (!plan) {
    container.innerHTML = '<p class="empty-hint">No study plan generated.</p>';
    return;
  }

  let html = '';
  if (plan.estimated_time_to_mastery) {
    html += `<p class="time-estimate"><strong>Estimated Time:</strong> ${escapeHtml(plan.estimated_time_to_mastery)}</p>`;
  }
  if (plan.immediate_actions && plan.immediate_actions.length > 0) {
    html += '<h4>Immediate Actions</h4><ul>';
    html += plan.immediate_actions.map(a => `<li>${escapeHtml(a)}</li>`).join('');
    html += '</ul>';
  }
  if (plan.weekly_focus && plan.weekly_focus.length > 0) {
    html += '<h4>Weekly Focus</h4><ul>';
    html += plan.weekly_focus.map(f => `<li>${escapeHtml(f)}</li>`).join('');
    html += '</ul>';
  }

  container.innerHTML = html;
}

function hideAnalysisResults() {
  // Charts are recreated each time, no need to hide
}

function switchTab(tab) {
  const validTabs = ['overview', 'errors', 'plan'];
  if (!validTabs.includes(tab)) return;

  // Update sidebar nav items
  document.querySelectorAll('.nav-item').forEach(item => {
    const isActive = item.dataset.tab === tab;
    item.classList.toggle('active', isActive);
  });

  // Show/hide panels directly
  validTabs.forEach(name => {
    const panel = document.getElementById('panel-' + name);
    if (panel) {
      panel.classList.toggle('active', name === tab);
    }
  });

  // Update title
  const titles = { overview: 'Data Overview', errors: 'Error Analysis', plan: 'Study Plan' };
  const titleEl = document.getElementById('section-title');
  if (titleEl) titleEl.textContent = titles[tab] || '';
}

function openErrorModal(index) {
  if (!analysisResult || !analysisResult.single_analyses[index]) return;
  const a = analysisResult.single_analyses[index];
  const question = questions.find(q => q.id === a.question_id) || {};

  document.getElementById('modal-question').textContent = question.question || 'No question text available';
  document.getElementById('modal-student-answer').textContent = question.studentAnswer || '—';
  document.getElementById('modal-correct-answer').textContent = question.correctAnswer || '—';
  document.getElementById('modal-knowledge').textContent = a.knowledge_point || 'Unknown';
  document.getElementById('modal-subtopic').textContent = a.sub_topic || 'N/A';
  document.getElementById('modal-error-type').textContent = a.error_type || 'Unknown';
  document.getElementById('modal-reason').textContent = a.error_reason || 'N/A';
  document.getElementById('modal-weakness').textContent = a.weakness || 'N/A';
  document.getElementById('modal-suggestion').textContent = a.suggestion || 'N/A';

  document.getElementById('error-modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeErrorModal() {
  document.getElementById('error-modal').classList.add('hidden');
  document.body.style.overflow = '';
}

function exportReport() {
  if (!analysisResult) return;
  window.print();
}

// ========== Utilities ==========

function showStatus(elementId, message, type) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = `status ${type}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 5000);
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', initApp);
