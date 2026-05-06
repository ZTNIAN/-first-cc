// 模式常量
const MODE_POMODORO = 'pomodoro';
const MODE_SHORT_BREAK = 'shortBreak';
const MODE_LONG_BREAK = 'longBreak';

// 各模式配置：时长(秒)、颜色、标签
const MODES = {
  [MODE_POMODORO]:    { duration: 25 * 60, color: '#ff6b6b', label: '专注时间' },
  [MODE_SHORT_BREAK]: { duration: 5 * 60,  color: '#4ecdc4', label: '短休息' },
  [MODE_LONG_BREAK]:  { duration: 15 * 60, color: '#45b7d1', label: '长休息' },
};

// 进度环周长（半径 90）
const RING_CIRCUMFERENCE = 2 * Math.PI * 90;

// 状态
let state = {
  mode: MODE_POMODORO,
  timeLeft: MODES[MODE_POMODORO].duration,
  isRunning: false,
  completedPomodoros: 0,
  timer: null
};

// DOM 元素
const elements = {
  minutes: document.getElementById('timer-minutes'),
  seconds: document.getElementById('timer-seconds'),
  startBtn: document.getElementById('start-btn'),
  resetBtn: document.getElementById('reset-btn'),
  progressRing: document.querySelector('.progress-ring-fg'),
  timerDisplay: document.querySelector('.timer-display'),
  countDots: document.getElementById('count-dots'),
  statsChart: document.getElementById('stats-chart'),
  totalCount: document.getElementById('total-count'),
  soundToggle: document.getElementById('sound-toggle')
};

// 复用的 AudioContext，避免每次播放都创建新实例
let audioCtx = null;

// 初始化
function init() {
  loadSettings();
  updateDisplay();
  updateProgress();
  updateTimerLabel();
  loadStats();
  bindEvents();
  updateModeButtons();
}

// 绑定事件
function bindEvents() {
  elements.startBtn.addEventListener('click', toggleTimer);
  elements.resetBtn.addEventListener('click', resetTimer);

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  document.getElementById('minimize-btn').addEventListener('click', () => {
    window.electronAPI.minimizeWindow();
  });

  document.getElementById('close-btn').addEventListener('click', () => {
    window.electronAPI.closeWindow();
  });

  elements.soundToggle.addEventListener('change', saveSettings);
}

// 切换计时器
function toggleTimer() {
  if (state.isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

// 开始计时
function startTimer() {
  state.isRunning = true;
  elements.startBtn.textContent = '暂停';
  elements.timerDisplay.classList.add('running');

  state.timer = setInterval(() => {
    state.timeLeft--;

    if (state.timeLeft <= 0) {
      timerComplete();
    }

    updateDisplay();
    updateProgress();
  }, 1000);
}

// 暂停计时
function pauseTimer() {
  state.isRunning = false;
  elements.startBtn.textContent = '继续';
  elements.timerDisplay.classList.remove('running');
  clearInterval(state.timer);
}

// 重置计时
function resetTimer() {
  clearInterval(state.timer);
  state.isRunning = false;
  state.timeLeft = MODES[state.mode].duration;
  elements.startBtn.textContent = '开始';
  elements.timerDisplay.classList.remove('running');
  updateDisplay();
  updateProgress();
}

// 计时完成
function timerComplete() {
  clearInterval(state.timer);
  state.isRunning = false;
  elements.timerDisplay.classList.remove('running');

  if (state.mode === MODE_POMODORO) {
    state.completedPomodoros++;
    savePomodoro();
    updateCountDots();
    playSound();
    switchMode(state.completedPomodoros % 4 === 0 ? MODE_LONG_BREAK : MODE_SHORT_BREAK);
  } else {
    playSound();
    switchMode(MODE_POMODORO);
  }

  elements.startBtn.textContent = '开始';
}

// 切换模式
function switchMode(mode) {
  state.mode = mode;
  state.timeLeft = MODES[mode].duration;
  state.isRunning = false;
  clearInterval(state.timer);

  elements.startBtn.textContent = '开始';
  elements.timerDisplay.classList.remove('running');

  updateDisplay();
  updateProgress();
  updateModeButtons();
  updateTimerLabel();
}

// 更新显示
function updateDisplay() {
  const minutes = Math.floor(state.timeLeft / 60);
  const seconds = state.timeLeft % 60;
  elements.minutes.textContent = String(minutes).padStart(2, '0');
  elements.seconds.textContent = String(seconds).padStart(2, '0');
}

// 更新进度环
function updateProgress() {
  const total = MODES[state.mode].duration;
  const progress = (total - state.timeLeft) / total;
  const offset = RING_CIRCUMFERENCE * (1 - progress);

  elements.progressRing.style.strokeDashoffset = offset;
  elements.progressRing.style.stroke = MODES[state.mode].color;
}

// 更新模式按钮
function updateModeButtons() {
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });
}

// 更新计时标签
function updateTimerLabel() {
  document.querySelector('.timer-label').textContent = MODES[state.mode].label;
}

// 更新番茄计数点
function updateCountDots() {
  const dots = elements.countDots.querySelectorAll('.dot');
  const count = state.completedPomodoros % 4;
  dots.forEach((dot, i) => {
    dot.classList.toggle('completed', i < count);
  });
}

// 播放声音
function playSound() {
  if (!elements.soundToggle.checked) return;

  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }

  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  const now = audioCtx.currentTime;
  oscillator.frequency.setValueAtTime(800, now);
  oscillator.frequency.setValueAtTime(600, now + 0.1);
  oscillator.frequency.setValueAtTime(800, now + 0.2);

  gainNode.gain.setValueAtTime(0.3, now);
  gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

  oscillator.start(now);
  oscillator.stop(now + 0.5);
}

// 保存番茄钟记录
function savePomodoro() {
  const today = new Date().toISOString().split('T')[0];
  const stats = JSON.parse(localStorage.getItem('pomodoroStats') || '{}');

  stats[today] = (stats[today] || 0) + 1;

  localStorage.setItem('pomodoroStats', JSON.stringify(stats));
  loadStats();
}

// 加载统计
function loadStats() {
  const stats = JSON.parse(localStorage.getItem('pomodoroStats') || '{}');
  const days = getLast7Days();

  let total = 0;
  const chartData = days.map(day => {
    const count = stats[day.date] || 0;
    total += count;
    return { ...day, count };
  });

  elements.totalCount.textContent = `共 ${total} 个番茄钟`;
  renderChart(chartData);
}

// 获取最近7天
function getLast7Days() {
  const days = [];
  const dayNames = ['日', '一', '二', '三', '四', '五', '六'];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    days.push({
      date: date.toISOString().split('T')[0],
      day: dayNames[date.getDay()]
    });
  }

  return days;
}

// 渲染图表
function renderChart(data) {
  const maxCount = Math.max(...data.map(d => d.count), 1);
  elements.statsChart.innerHTML = '';

  data.forEach(item => {
    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    const height = Math.max((item.count / maxCount) * 50, 4);
    bar.style.height = `${height}px`;
    bar.dataset.count = item.count;

    const dayLabel = document.createElement('span');
    dayLabel.className = 'chart-day';
    dayLabel.textContent = item.day;
    bar.appendChild(dayLabel);

    elements.statsChart.appendChild(bar);
  });
}

// 保存设置
function saveSettings() {
  localStorage.setItem('pomodoroSound', elements.soundToggle.checked);
}

// 加载设置
function loadSettings() {
  const soundEnabled = localStorage.getItem('pomodoroSound');
  if (soundEnabled !== null) {
    elements.soundToggle.checked = soundEnabled === 'true';
  }
}

// 启动应用
init();
