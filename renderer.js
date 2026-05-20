// ===== 配置 =====
const CONFIG = {
  work: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
  autoStartBreak: true,
  autoStartWork: false
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // ~553

// ===== 状态 =====
let currentMode = 'work';
let timeLeft = CONFIG.work;
let totalTime = CONFIG.work;
let isRunning = false;
let timerInterval = null;
let todayPomodoros = parseInt(localStorage.getItem('todayPomodoros')) || 0;
let todayFocusMinutes = parseInt(localStorage.getItem('todayFocusMinutes')) || 0;
let lastDate = localStorage.getItem('lastDate') || new Date().toDateString();
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

// ===== DOM 元素 =====
const els = {
  timeText: document.querySelector('.time-text'),
  modeLabel: document.querySelector('.mode-label'),
  ringProgress: document.querySelector('.ring-progress'),
  timerContainer: document.querySelector('.timer-container'),
  toggleBtn: document.getElementById('toggleBtn'),
  resetBtn: document.getElementById('resetBtn'),
  playIcon: document.querySelector('.play-icon'),
  pauseIcon: document.querySelector('.pause-icon'),
  modeBtns: document.querySelectorAll('.mode-btn'),
  todayCount: document.getElementById('todayCount'),
  totalFocus: document.getElementById('totalFocus'),
  taskList: document.getElementById('taskList'),
  addTaskBtn: document.getElementById('addTaskBtn'),
  taskInputContainer: document.getElementById('taskInputContainer'),
  taskInput: document.getElementById('taskInput'),
  taskConfirm: document.getElementById('taskConfirm'),
  settingsBtn: document.getElementById('settingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettings: document.getElementById('closeSettings'),
  workTimeInput: document.getElementById('workTime'),
  shortBreakTimeInput: document.getElementById('shortBreakTime'),
  longBreakTimeInput: document.getElementById('longBreakTime'),
  autoStartBreak: document.getElementById('autoStartBreak'),
  autoStartWork: document.getElementById('autoStartWork')
};

// ===== 初始化 =====
function init() {
  checkNewDay();
  updateDisplay();
  updateStats();
  renderTasks();
  loadSettings();
  setupEventListeners();
}

function checkNewDay() {
  const today = new Date().toDateString();
  if (lastDate !== today) {
    todayPomodoros = 0;
    todayFocusMinutes = 0;
    lastDate = today;
    localStorage.setItem('todayPomodoros', '0');
    localStorage.setItem('todayFocusMinutes', '0');
    localStorage.setItem('lastDate', today);
  }
}

function setupEventListeners() {
  // 模式切换
  els.modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (isRunning) {
        if (!confirm('切换模式会重置当前计时，是否继续？')) return;
        stopTimer();
      }
      switchMode(btn.dataset.mode);
    });
  });

  // 控制按钮
  els.toggleBtn.addEventListener('click', toggleTimer);
  els.resetBtn.addEventListener('click', resetTimer);

  // 任务
  els.addTaskBtn.addEventListener('click', showTaskInput);
  els.taskConfirm.addEventListener('click', addTask);
  els.taskInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') addTask();
    if (e.key === 'Escape') hideTaskInput();
  });

  // 设置
  els.settingsBtn.addEventListener('click', () => {
    els.settingsModal.classList.remove('hidden');
  });
  els.closeSettings.addEventListener('click', () => {
    els.settingsModal.classList.add('hidden');
  });
  els.settingsModal.addEventListener('click', e => {
    if (e.target === els.settingsModal) {
      els.settingsModal.classList.add('hidden');
    }
  });

  // 设置项变更
  [els.workTimeInput, els.shortBreakTimeInput, els.longBreakTimeInput].forEach(input => {
    input.addEventListener('change', saveSettings);
  });
  [els.autoStartBreak, els.autoStartWork].forEach(input => {
    input.addEventListener('change', saveSettings);
  });
}

// ===== 计时器逻辑 =====
function toggleTimer() {
  if (isRunning) {
    stopTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  isRunning = true;
  els.timerContainer.classList.add('running');
  updateControls();

  timerInterval = setInterval(() => {
    timeLeft--;
    updateDisplay();
    updateTitle();

    if (timeLeft <= 0) {
      onTimerComplete();
    }
  }, 1000);
}

function stopTimer() {
  isRunning = false;
  els.timerContainer.classList.remove('running');
  clearInterval(timerInterval);
  timerInterval = null;
  updateControls();
  updateTitle();
}

function resetTimer() {
  stopTimer();
  timeLeft = CONFIG[currentMode];
  totalTime = CONFIG[currentMode];
  updateDisplay();
  updateTitle();
}

function switchMode(mode) {
  currentMode = mode;
  timeLeft = CONFIG[mode];
  totalTime = CONFIG[mode];

  // 更新按钮状态
  els.modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  // 更新圆环颜色
  els.timerContainer.className = 'timer-container' + (isRunning ? ' running' : '') + ` mode-${mode}`;

  // 更新标签
  const labels = {
    work: '专注工作',
    shortBreak: '短休息',
    longBreak: '长休息'
  };
  els.modeLabel.textContent = isRunning ? labels[mode] + '中...' : '准备开始' + labels[mode];

  updateDisplay();
}

function onTimerComplete() {
  stopTimer();

  if (currentMode === 'work') {
    todayPomodoros++;
    todayFocusMinutes += Math.floor(CONFIG.work / 60);
    localStorage.setItem('todayPomodoros', todayPomodoros);
    localStorage.setItem('todayFocusMinutes', todayFocusMinutes);
    updateStats();

    showNotification('专注完成！', '恭喜你完成了一个番茄钟，休息一下吧~');

    // 自动切换到短休息
    if (CONFIG.autoStartBreak) {
      setTimeout(() => {
        switchMode('shortBreak');
        startTimer();
      }, 1000);
    } else {
      switchMode('shortBreak');
    }
  } else {
    const modeText = currentMode === 'shortBreak' ? '短休息' : '长休息';
    showNotification('休息结束！', '休息结束，准备好开始新的专注了吗？');

    if (CONFIG.autoStartWork) {
      setTimeout(() => {
        switchMode('work');
        startTimer();
      }, 1000);
    } else {
      switchMode('work');
    }
  }
}

// ===== 显示更新 =====
function updateDisplay() {
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  els.timeText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress = timeLeft / totalTime;
  const offset = RING_CIRCUMFERENCE * (1 - progress);
  els.ringProgress.style.strokeDashoffset = offset;
}

function updateControls() {
  els.playIcon.classList.toggle('hidden', isRunning);
  els.pauseIcon.classList.toggle('hidden', !isRunning);

  const labels = {
    work: '专注工作',
    shortBreak: '短休息',
    longBreak: '长休息'
  };
  els.modeLabel.textContent = isRunning ? labels[currentMode] + '中...' : '准备开始' + labels[currentMode];
}

function updateStats() {
  els.todayCount.textContent = todayPomodoros;
  els.totalFocus.textContent = todayFocusMinutes;
}

function updateTitle() {
  if (isRunning) {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    document.title = `${timeStr} - 番茄钟`;

    if (window.electronAPI) {
      window.electronAPI.updateBadge(timeStr);
      window.electronAPI.updateTrayTitle(timeStr);
    }
  } else {
    document.title = '番茄钟';
    if (window.electronAPI) {
      window.electronAPI.updateBadge('');
      window.electronAPI.updateTrayTitle('');
    }
  }
}

// ===== 通知 =====
function showNotification(title, body) {
  if (window.electronAPI) {
    window.electronAPI.showNotification({ title, body });
  } else if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body });
        }
      });
    }
  }
}

// ===== 任务 =====
function showTaskInput() {
  els.taskInputContainer.classList.remove('hidden');
  els.taskInput.focus();
}

function hideTaskInput() {
  els.taskInputContainer.classList.add('hidden');
  els.taskInput.value = '';
}

function addTask() {
  const text = els.taskInput.value.trim();
  if (!text) return;

  const task = {
    id: Date.now(),
    text,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(task);
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
  hideTaskInput();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    localStorage.setItem('tasks', JSON.stringify(tasks));
    renderTasks();
  }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  localStorage.setItem('tasks', JSON.stringify(tasks));
  renderTasks();
}

function renderTasks() {
  if (tasks.length === 0) {
    els.taskList.innerHTML = `
      <li class="task-item empty">
        <span class="task-empty-text">点击上方添加任务</span>
      </li>
    `;
    return;
  }

  els.taskList.innerHTML = tasks.map(task => `
    <li class="task-item">
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="window.toggleTask(${task.id})"></div>
      <span class="task-text ${task.completed ? 'completed' : ''}">${escapeHtml(task.text)}</span>
      <button class="task-delete" onclick="window.deleteTask(${task.id})">×</button>
    </li>
  `).join('');
}

window.toggleTask = toggleTask;
window.deleteTask = deleteTask;

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== 设置 =====
function loadSettings() {
  const saved = localStorage.getItem('pomodoroSettings');
  if (saved) {
    const s = JSON.parse(saved);
    CONFIG.work = (s.work || 25) * 60;
    CONFIG.shortBreak = (s.shortBreak || 5) * 60;
    CONFIG.longBreak = (s.longBreak || 15) * 60;
    CONFIG.autoStartBreak = s.autoStartBreak !== false;
    CONFIG.autoStartWork = s.autoStartWork === true;

    els.workTimeInput.value = s.work || 25;
    els.shortBreakTimeInput.value = s.shortBreak || 5;
    els.longBreakTimeInput.value = s.longBreak || 15;
    els.autoStartBreak.checked = CONFIG.autoStartBreak;
    els.autoStartWork.checked = CONFIG.autoStartWork;

    if (!isRunning) {
      timeLeft = CONFIG[currentMode];
      totalTime = CONFIG[currentMode];
      updateDisplay();
    }
  }
}

function saveSettings() {
  const settings = {
    work: parseInt(els.workTimeInput.value) || 25,
    shortBreak: parseInt(els.shortBreakTimeInput.value) || 5,
    longBreak: parseInt(els.longBreakTimeInput.value) || 15,
    autoStartBreak: els.autoStartBreak.checked,
    autoStartWork: els.autoStartWork.checked
  };

  CONFIG.work = settings.work * 60;
  CONFIG.shortBreak = settings.shortBreak * 60;
  CONFIG.longBreak = settings.longBreak * 60;
  CONFIG.autoStartBreak = settings.autoStartBreak;
  CONFIG.autoStartWork = settings.autoStartWork;

  localStorage.setItem('pomodoroSettings', JSON.stringify(settings));

  if (!isRunning) {
    timeLeft = CONFIG[currentMode];
    totalTime = CONFIG[currentMode];
    updateDisplay();
  }
}

// ===== 启动 =====
init();
