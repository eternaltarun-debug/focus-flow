const MODES = {
  focus: { minutes: 25, color: getCssVar('--accent') },
  short: { minutes: 5, color: getCssVar('--break') },
  long: { minutes: 15, color: getCssVar('--break') },
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 120;

const state = load('focusFlowState', {
  mode: 'focus',
  tasks: [],
  activeTaskId: null,
  sessionsToday: 0,
  lastSessionDate: todayKey(),
  streak: 0,
  lastStreakDate: null,
});

let secondsLeft = MODES[state.mode].minutes * 60;
let totalSeconds = secondsLeft;
let running = false;
let intervalId = null;

const els = {
  timeDisplay: document.getElementById('timeDisplay'),
  ringProgress: document.getElementById('ringProgress'),
  startPauseBtn: document.getElementById('startPauseBtn'),
  resetBtn: document.getElementById('resetBtn'),
  modeTabs: document.querySelectorAll('.mode-tab'),
  currentTaskLabel: document.getElementById('currentTaskLabel'),
  sessionCount: document.getElementById('sessionCount'),
  streakCount: document.getElementById('streakCount'),
  taskForm: document.getElementById('taskForm'),
  taskInput: document.getElementById('taskInput'),
  taskList: document.getElementById('taskList'),
  dingSound: document.getElementById('dingSound'),
};

els.ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;

function getCssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function save() {
  localStorage.setItem('focusFlowState', JSON.stringify(state));
}

function resetDailyCountersIfNeeded() {
  const today = todayKey();
  if (state.lastSessionDate !== today) {
    state.sessionsToday = 0;
    state.lastSessionDate = today;
    save();
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateDisplay() {
  els.timeDisplay.textContent = formatTime(secondsLeft);
  const progress = 1 - secondsLeft / totalSeconds;
  els.ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
  els.ringProgress.style.stroke = MODES[state.mode].color || getCssVar('--accent');
  els.sessionCount.textContent = `${state.sessionsToday} session${state.sessionsToday === 1 ? '' : 's'} completed today`;
  els.streakCount.textContent = state.streak;
  document.title = `${formatTime(secondsLeft)} — Focus Flow`;
}

function setMode(mode) {
  if (running) pauseTimer();
  state.mode = mode;
  secondsLeft = MODES[mode].minutes * 60;
  totalSeconds = secondsLeft;
  els.modeTabs.forEach(tab => tab.classList.toggle('active', tab.dataset.mode === mode));
  updateDisplay();
  save();
}

function startTimer() {
  running = true;
  els.startPauseBtn.textContent = 'Pause';
  intervalId = setInterval(() => {
    secondsLeft--;
    if (secondsLeft <= 0) {
      completeSession();
    }
    updateDisplay();
  }, 1000);
}

function pauseTimer() {
  running = false;
  els.startPauseBtn.textContent = 'Start';
  clearInterval(intervalId);
}

function resetTimer() {
  pauseTimer();
  secondsLeft = MODES[state.mode].minutes * 60;
  totalSeconds = secondsLeft;
  updateDisplay();
}

function completeSession() {
  pauseTimer();
  playDing();

  if (state.mode === 'focus') {
    resetDailyCountersIfNeeded();
    state.sessionsToday++;
    bumpStreak();

    const task = state.tasks.find(t => t.id === state.activeTaskId);
    if (task) task.pomos = (task.pomos || 0) + 1;
  }

  save();
  secondsLeft = 0;
  updateDisplay();
  renderTasks();

  setTimeout(() => {
    resetTimer();
  }, 800);
}

function bumpStreak() {
  const today = todayKey();
  if (state.lastStreakDate === today) return;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = yesterday.toISOString().slice(0, 10);

  if (state.lastStreakDate === yKey) {
    state.streak++;
  } else {
    state.streak = 1;
  }
  state.lastStreakDate = today;
}

function playDing() {
  els.dingSound.currentTime = 0;
  els.dingSound.play().catch(() => {});
}

function renderTasks() {
  els.taskList.innerHTML = '';

  if (state.tasks.length === 0) {
    els.taskList.innerHTML = '<li class="empty-state">No tasks yet — add one to get started.</li>';
  }

  state.tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '') + (task.id === state.activeTaskId ? ' active' : '');
    li.dataset.id = task.id;

    li.innerHTML = `
      <div class="task-check">${task.done ? '✓' : ''}</div>
      <div class="task-text">${escapeHtml(task.text)}</div>
      <div class="task-pomos">${task.pomos ? '🍅 ' + task.pomos : ''}</div>
      <button class="task-delete" title="Delete">✕</button>
    `;

    li.querySelector('.task-check').addEventListener('click', (e) => {
      e.stopPropagation();
      task.done = !task.done;
      save();
      renderTasks();
    });

    li.querySelector('.task-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      state.tasks = state.tasks.filter(t => t.id !== task.id);
      if (state.activeTaskId === task.id) state.activeTaskId = null;
      save();
      renderTasks();
      updateCurrentTaskLabel();
    });

    li.addEventListener('click', () => {
      state.activeTaskId = task.id;
      save();
      renderTasks();
      updateCurrentTaskLabel();
    });

    els.taskList.appendChild(li);
  });
}

function updateCurrentTaskLabel() {
  const task = state.tasks.find(t => t.id === state.activeTaskId);
  els.currentTaskLabel.textContent = task ? task.text : 'No task selected';
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

els.modeTabs.forEach(tab => {
  tab.addEventListener('click', () => setMode(tab.dataset.mode));
});

els.startPauseBtn.addEventListener('click', () => {
  if (running) pauseTimer();
  else startTimer();
});

els.resetBtn.addEventListener('click', resetTimer);

els.taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = els.taskInput.value.trim();
  if (!text) return;
  const task = { id: crypto.randomUUID(), text, done: false, pomos: 0 };
  state.tasks.push(task);
  state.activeTaskId = task.id;
  els.taskInput.value = '';
  save();
  renderTasks();
  updateCurrentTaskLabel();
});

resetDailyCountersIfNeeded();
setMode(state.mode);
renderTasks();
updateCurrentTaskLabel();
updateDisplay();
