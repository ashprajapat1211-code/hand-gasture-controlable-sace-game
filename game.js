// ════════════════════════════════════════════════════════════
//  Space Shooter — Full Feature Version
//  Features: 10 levels, 3 difficulties, mobile controls,
//             hand gesture control, background music (Web Audio),
//             settings panel, particles, stars
// ════════════════════════════════════════════════════════════

// ── Canvas Setup ─────────────────────────────────────────────
const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');

function resizeCanvas() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const ratio = 480 / 720;
  let cw, ch;
  if (vw / vh < ratio) { cw = vw; ch = vw / ratio; }
  else                  { ch = vh; cw = vh * ratio; }
  canvas.width  = 480;
  canvas.height = 720;
  canvas.style.width  = cw + 'px';
  canvas.style.height = ch + 'px';
  document.documentElement.style.setProperty('--cw', cw + 'px');
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ── DOM Refs ──────────────────────────────────────────────────
const scoreEl      = document.getElementById('score');
const levelNumEl   = document.getElementById('levelNum');
const livesEl      = document.getElementById('lives');
const finalScoreEl = document.getElementById('final-score');
const highScoreEl  = document.getElementById('high-score');
const finalLevelEl = document.getElementById('final-level');
const hsStartEl    = document.getElementById('hs-start');

const startScreen        = document.getElementById('start-screen');
const gameOverScreen     = document.getElementById('game-over-screen');
const levelCompleteScreen= document.getElementById('level-complete-screen');
const winScreen          = document.getElementById('win-screen');
const settingsScreen     = document.getElementById('settings-screen');
const settingsOverlay    = document.getElementById('settings-overlay');
const readyScreen        = document.getElementById('ready-screen');
const pauseScreen        = document.getElementById('pause-screen');
const levelBanner        = document.getElementById('level-banner');
const levelProgressBar   = document.getElementById('level-progress-bar');
const levelProgressFill  = document.getElementById('level-progress-fill');
const gestureVideo       = document.getElementById('gesture-video');
const gestureCanvasEl    = document.getElementById('gesture-canvas');
const gestureIndicator   = document.getElementById('gesture-indicator');
const gestureArrow       = document.getElementById('gesture-arrow');
const gestureStateText   = document.getElementById('gesture-state-text');
const gestureStatus      = document.getElementById('gesture-status');
const shipPreviewCanvas  = document.getElementById('ship-preview-canvas');
const shipPreviewCtx     = shipPreviewCanvas.getContext('2d');

// ════════════════════════════════════════════════════════════
//  SETTINGS — state + persistence
// ════════════════════════════════════════════════════════════
const settings = {
  musicVol        : 0.4,
  sfxVol          : 0.6,
  musicOn         : true,
  sfxOn           : true,
  gestureOn       : false,
  showFps         : false,
  particles       : true,
  screenShake     : true,
  bulletTrails    : true,
  starDensity     : 90,
  starSpeed       : 1.0,
  shipColor       : '#2a7fff',
  flameStyle      : 'blue',
  gestureSens     : 28,
  gestureSpeed    : 2.4,
  autoFire        : true,
  enemyMul        : 1.0,
  powerupRate     : 20,
  bossHp          : 5,
  showHitNumbers  : true,
  invincibleFrames: 120,
  startLevel      : 1,
  musicStyle      : 'chiptune',
};

// ── Game stats (persisted) ────────────────────────────────────
const gameStats = JSON.parse(localStorage.getItem('spaceStats') || '{}');
gameStats.gamesPlayed  = gameStats.gamesPlayed  || 0;
gameStats.totalKills   = gameStats.totalKills   || 0;
gameStats.bossesKilled = gameStats.bossesKilled || 0;
gameStats.bestLevel    = gameStats.bestLevel    || 1;
gameStats.powerupsGrab = gameStats.powerupsGrab || 0;
gameStats.totalShots   = gameStats.totalShots   || 0;
gameStats.totalHits    = gameStats.totalHits    || 0;
function saveStats() { localStorage.setItem('spaceStats', JSON.stringify(gameStats)); }

// ════════════════════════════════════════════════════════════
//  SETTINGS PANEL — open / close / tabs / all handlers
// ════════════════════════════════════════════════════════════
function openSettings() {
  refreshStatsTab();
  settingsOverlay.classList.remove('hidden');
}
function closeSettings() {
  settingsOverlay.classList.add('hidden');
  if (settings.gestureOn) startGestureControl();
  else stopGestureControl();
  if (settings.musicOn) { ensureAudio(); startMusic(); }
  else stopMusic();
  // Sync home gesture toggle
  document.getElementById('home-gesture-toggle').checked = settings.gestureOn;
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// Close / Done buttons (both ids work)
document.getElementById('settings-close-btn').addEventListener('click', closeSettings);
document.getElementById('settings-done-btn').addEventListener('click',  closeSettings);

// ── AUDIO ──────────────────────────────────────────────────
const musicVolSlider = document.getElementById('music-vol');
const sfxVolSlider   = document.getElementById('sfx-vol');
const musicVolVal    = document.getElementById('music-vol-val');
const sfxVolVal      = document.getElementById('sfx-vol-val');

musicVolSlider.addEventListener('input', () => {
  settings.musicVol = parseFloat(musicVolSlider.value);
  musicVolVal.textContent = Math.round(settings.musicVol * 100) + '%';
  if (musicGain) musicGain.gain.value = settings.musicVol;
});
sfxVolSlider.addEventListener('input', () => {
  settings.sfxVol = parseFloat(sfxVolSlider.value);
  sfxVolVal.textContent = Math.round(settings.sfxVol * 100) + '%';
  if (sfxGain) sfxGain.gain.value = settings.sfxVol;
});
document.getElementById('music-toggle').addEventListener('change', e => {
  settings.musicOn = e.target.checked;
  if (!settings.musicOn) stopMusic();
  else { ensureAudio(); startMusic(); }
});
document.getElementById('sfx-toggle').addEventListener('change', e => {
  settings.sfxOn = e.target.checked;
  if (sfxGain) sfxGain.gain.value = settings.sfxOn ? settings.sfxVol : 0;
});
document.getElementById('music-style').addEventListener('change', e => {
  settings.musicStyle = e.target.value;
  if (settings.musicOn) { stopMusic(); ensureAudio(); startMusic(); }
});

// ── DISPLAY ────────────────────────────────────────────────
document.getElementById('fps-toggle').addEventListener('change', e => {
  settings.showFps = e.target.checked;
});
document.getElementById('particles-toggle').addEventListener('change', e => {
  settings.particles = e.target.checked;
});
document.getElementById('shake-toggle').addEventListener('change', e => {
  settings.screenShake = e.target.checked;
});
document.getElementById('trails-toggle').addEventListener('change', e => {
  settings.bulletTrails = e.target.checked;
});

const starDensitySlider = document.getElementById('star-density');
const starDensityVal    = document.getElementById('star-density-val');
starDensitySlider.addEventListener('input', () => {
  settings.starDensity = parseInt(starDensitySlider.value);
  starDensityVal.textContent = settings.starDensity;
  createStars(); // rebuild star field immediately
});

const starSpeedSlider = document.getElementById('star-speed');
const starSpeedVal    = document.getElementById('star-speed-val');
starSpeedSlider.addEventListener('input', () => {
  settings.starSpeed = parseFloat(starSpeedSlider.value);
  starSpeedVal.textContent = settings.starSpeed.toFixed(1) + '×';
});

// Ship color swatches
document.querySelectorAll('.color-swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    sw.classList.add('active');
    settings.shipColor = sw.dataset.color;
  });
});

document.getElementById('flame-style').addEventListener('change', e => {
  settings.flameStyle = e.target.value;
});

// ── CONTROLS ──────────────────────────────────────────────
document.getElementById('gesture-toggle').addEventListener('change', e => {
  settings.gestureOn = e.target.checked;
  gestureStatus.classList.toggle('hidden', !settings.gestureOn);
});

const gestureSensSlider = document.getElementById('gesture-sens');
const gestureSensVal    = document.getElementById('gesture-sens-val');
gestureSensSlider.addEventListener('input', () => {
  settings.gestureSens = parseInt(gestureSensSlider.value);
  gestureSensVal.textContent = settings.gestureSens;
});

const gestureSpeedSlider = document.getElementById('gesture-speed');
const gestureSpeedVal    = document.getElementById('gesture-speed-val');
gestureSpeedSlider.addEventListener('input', () => {
  settings.gestureSpeed = parseFloat(gestureSpeedSlider.value);
  gestureSpeedVal.textContent = settings.gestureSpeed.toFixed(1) + '×';
});

document.getElementById('mobile-ctrl-toggle').addEventListener('change', e => {
  document.getElementById('mobile-controls').style.display = e.target.checked ? '' : 'none';
});

const joystickSizeSlider = document.getElementById('joystick-size');
const joystickSizeVal    = document.getElementById('joystick-size-val');
joystickSizeSlider.addEventListener('input', () => {
  const sz = parseInt(joystickSizeSlider.value);
  joystickSizeVal.textContent = sz + 'px';
  document.getElementById('joystick-base').style.width  = sz + 'px';
  document.getElementById('joystick-base').style.height = sz + 'px';
});

// ── GAME ──────────────────────────────────────────────────
document.getElementById('autofire-toggle').addEventListener('change', e => {
  settings.autoFire = e.target.checked;
});

const enemyMulSlider = document.getElementById('enemy-mul');
const enemyMulVal    = document.getElementById('enemy-mul-val');
enemyMulSlider.addEventListener('input', () => {
  settings.enemyMul = parseFloat(enemyMulSlider.value);
  enemyMulVal.textContent = settings.enemyMul.toFixed(1) + '×';
});

const powerupRateSlider = document.getElementById('powerup-rate');
const powerupRateVal    = document.getElementById('powerup-rate-val');
powerupRateSlider.addEventListener('input', () => {
  settings.powerupRate = parseInt(powerupRateSlider.value);
  powerupRateVal.textContent = settings.powerupRate + '%';
});

document.getElementById('boss-hp').addEventListener('change', e => {
  settings.bossHp = parseInt(e.target.value);
});

document.getElementById('hitnumbers-toggle').addEventListener('change', e => {
  settings.showHitNumbers = e.target.checked;
});

const invFramesSlider = document.getElementById('invincible-frames');
const invFramesVal    = document.getElementById('invincible-frames-val');
invFramesSlider.addEventListener('input', () => {
  settings.invincibleFrames = parseInt(invFramesSlider.value);
  invFramesVal.textContent = (settings.invincibleFrames / 60).toFixed(1) + 's';
});

document.getElementById('start-level-select').addEventListener('change', e => {
  settings.startLevel = parseInt(e.target.value);
});

// ── STATS ─────────────────────────────────────────────────
function refreshStatsTab() {
  const hs = parseInt(localStorage.getItem('spaceShooterHigh') || '0');
  document.getElementById('stat-hs').textContent       = hs.toLocaleString();
  document.getElementById('stat-games').textContent    = gameStats.gamesPlayed;
  document.getElementById('stat-kills').textContent    = gameStats.totalKills.toLocaleString();
  document.getElementById('stat-bosses').textContent   = gameStats.bossesKilled;
  document.getElementById('stat-level').textContent    = gameStats.bestLevel;
  document.getElementById('stat-powerups').textContent = gameStats.powerupsGrab;
  document.getElementById('stat-shots').textContent    = gameStats.totalShots.toLocaleString();
  const acc = gameStats.totalShots > 0
    ? Math.round((gameStats.totalHits / gameStats.totalShots) * 100) : 0;
  document.getElementById('stat-accuracy').textContent = acc + '%';
}

document.getElementById('reset-hs-btn').addEventListener('click', () => {
  if (confirm('Reset high score?')) {
    localStorage.removeItem('spaceShooterHigh');
    highScore = 0;
    hsStartEl.textContent = 0;
    refreshStatsTab();
  }
});
document.getElementById('reset-stats-btn').addEventListener('click', () => {
  if (confirm('Reset all stats? This cannot be undone.')) {
    Object.keys(gameStats).forEach(k => { gameStats[k] = 0; });
    gameStats.bestLevel = 1;
    saveStats();
    refreshStatsTab();
  }
});

// ── Difficulty Configs — tuned for beginners ─────────────────
const DIFFICULTIES = {
  easy:   { lives:7, speedMul:0.55, spawnBase:130, spawnMin:70,  bulletDelay:10 },
  normal: { lives:4, speedMul:0.85, spawnBase:100, spawnMin:45,  bulletDelay:14 },
  hard:   { lives:3, speedMul:1.25, spawnBase:70,  spawnMin:28,  bulletDelay:18 },
};
let difficulty = 'normal';

// ── Level Configs — 15 levels with progressive difficulty ────
const LEVELS = [
  // Level  1-3: Intro — small imps only, light
  { scoreTarget:200,   enemyTypes:[0],       bossAt:140  },
  { scoreTarget:450,   enemyTypes:[0],       bossAt:320  },
  { scoreTarget:800,   enemyTypes:[0,1],     bossAt:600  },
  // Level  4-6: Rising — mixed types appear
  { scoreTarget:1250,  enemyTypes:[0,1],     bossAt:970  },
  { scoreTarget:1800,  enemyTypes:[0,1],     bossAt:1440 },
  { scoreTarget:2500,  enemyTypes:[1,2],     bossAt:2050 },
  // Level  7-9: Mid-game — warlocks dominate
  { scoreTarget:3300,  enemyTypes:[1,2],     bossAt:2750 },
  { scoreTarget:4300,  enemyTypes:[1,2],     bossAt:3600 },
  { scoreTarget:5500,  enemyTypes:[2],       bossAt:4700 },
  // Level 10-12: Hard — fast warlocks + heavier bosses
  { scoreTarget:7000,  enemyTypes:[2],       bossAt:6100 },
  { scoreTarget:8800,  enemyTypes:[0,1,2],   bossAt:7700 },
  { scoreTarget:10900, enemyTypes:[0,1,2],   bossAt:9600 },
  // Level 13-15: Hell mode
  { scoreTarget:13300, enemyTypes:[1,2],     bossAt:11800 },
  { scoreTarget:16000, enemyTypes:[2],       bossAt:14200 },
  { scoreTarget:19200, enemyTypes:[0,1,2],   bossAt:17000 },
];

// ── Enemy Types — Devil Spaceships ───────────────────────────
const ENEMY_TYPES = [
  // Type 0 — Small imp: red devil, 1 HP, fast
  { color:'#ff2244', w:36, h:34, hp:1, speed:1.3, score:10, shoot:false },
  // Type 1 — Medium demon: dark orange, 2 HP, medium
  { color:'#ff6600', w:46, h:42, hp:2, speed:0.9, score:20, shoot:false },
  // Type 2 — Large warlock: purple, 3 HP, shoots
  { color:'#cc00ff', w:56, h:50, hp:3, speed:0.65, score:40, shoot:true  },
];

// ── Game State ────────────────────────────────────────────────
let score, lives, gameRunning, animId;
let player, bullets, enemyBullets, enemies, particles, stars, powerUps;
let shakeTime = 0, shakeIntensity = 0, warpFactor = 1.0;

// ── Active Power-up Timers on Player ─────────────────────────
// Each key is a powerup id, value = remaining frames
let activePowerUps = {};

// ── Power-up spawn timer ──────────────────────────────────────
let powerUpSpawnTimer = 0;
const POWERUP_SPAWN_INTERVAL = 420; // every ~7 seconds at 60fps

// ── Power-up Definitions ──────────────────────────────────────
const POWERUP_TYPES = [
  {
    id:    'rapidfire',
    label: '⚡',
    name:  'Rapid Fire',
    color: '#ffe066',
    glow:  '#ffd700',
    duration: 360,   // 6 seconds
    onApply: (p) => { p._savedDelay = p.shootDelay; p.shootDelay = 5; },
    onRemove:(p) => { p.shootDelay  = p._savedDelay || 15; },
  },
  {
    id:    'shield',
    label: '🛡️',
    name:  'Shield',
    color: '#44ddff',
    glow:  '#00cfff',
    duration: 300,
    onApply: (p) => { p.shielded = true; },
    onRemove:(p) => { p.shielded = false; },
  },
  {
    id:    'trishot',
    label: '🔱',
    name:  'Triple Shot',
    color: '#ff66ff',
    glow:  '#dd00ff',
    duration: 360,
    onApply: (p) => { p.triShot = true; },
    onRemove:(p) => { p.triShot = false; },
  },
  {
    id:    'speedboost',
    label: '💨',
    name:  'Speed Boost',
    color: '#66ffaa',
    glow:  '#00ff88',
    duration: 300,
    onApply: (p) => { p._savedSpeed = p.speed; p.speed = 9; },
    onRemove:(p) => { p.speed = p._savedSpeed || 5; },
  },
  {
    id:    'bomb',
    label: '💣',
    name:  'Smart Bomb',
    color: '#ff8844',
    glow:  '#ff4400',
    duration: 0,     // instant
    onApply: (p) => {
      // Destroy all on-screen enemies in a blast
      enemies.forEach(e => {
        spawnExplosion(e.x, e.y, e.color, 22);
        playSFX('explode');
        score += e.score;
      });
      enemies.length = 0;
      enemyBullets.length = 0;
      scoreEl.textContent = score;
    },
    onRemove: () => {},
  },
  {
    id:    'extralife',
    label: '❤️',
    name:  '+1 Life',
    color: '#ff4466',
    glow:  '#ff0044',
    duration: 0,     // instant
    onApply: (p) => { lives = Math.min(lives + 1, 9); updateLivesDisplay(); },
    onRemove: () => {},
  },
  {
    id:    'multiship',
    label: '✈️',
    name:  'Wing Ships',
    color: '#88ffee',
    glow:  '#00ffcc',
    duration: 480,
    onApply: (p)  => { p.wingShips = true; },
    onRemove:(p)  => { p.wingShips = false; },
  },
];
let keys         = {};
let enemySpawnTimer = 0;
let enemySpawnInterval;
let level        = 1;
let frameCount   = 0;
let highScore    = parseInt(localStorage.getItem('spaceShooterHigh') || '0');
let bossSpawned  = false;
let levelTransitioning = false;
let fpsDisplay   = 0, fpsTimer = 0, fpsFrames = 0;
let gestureDir   = 0;   // unused legacy
let gestureFire  = false; // unused legacy

// Direction-based gesture tracking
let prevIndexX   = -1;   // previous frame index finger x (0..1)
let prevIndexY   = -1;   // previous frame index finger y (0..1)
let gestureDX    = 0;    // movement delta this frame (-1..1)
let gestureDY    = 0;
let fingerTrail  = [];   // [{x, y, age}] — glowing trace on preview canvas

// ── Input ─────────────────────────────────────────────────────
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if ((e.code === 'KeyP' || e.code === 'Escape') && gameRunning) {
    e.preventDefault();
    pauseGame();
  } else if (e.code === 'Escape' && isPaused) {
    e.preventDefault();
    resumeGame();
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

// ── Difficulty selector ───────────────────────────────────────
document.querySelectorAll('.diff-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    difficulty = btn.dataset.diff;
  });
});

// ── Button wiring ─────────────────────────────────────────────
document.getElementById('start-btn').addEventListener('click', showReadyScreen);
document.getElementById('restart-btn').addEventListener('click', () => { hideAllScreens(); startGame(1); });
document.getElementById('menu-btn').addEventListener('click', showStartScreen);
document.getElementById('win-restart-btn').addEventListener('click', () => { hideAllScreens(); startGame(1); });
document.getElementById('win-menu-btn').addEventListener('click', showStartScreen);
document.getElementById('settings-open-btn').addEventListener('click', openSettings);
document.getElementById('settings-close-btn').addEventListener('click', closeSettings);

// Ready screen
document.getElementById('ready-launch-btn').addEventListener('click', () => {
  hideAllScreens();
  startGame(settings.startLevel || 1);
});
document.getElementById('ready-back-btn').addEventListener('click', () => {
  readyScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
});

// Pause screen
document.getElementById('pause-btn').addEventListener('click', pauseGame);
document.getElementById('resume-btn').addEventListener('click', resumeGame);
document.getElementById('pause-settings-btn').addEventListener('click', () => {
  openSettings();
});
document.getElementById('pause-menu-btn').addEventListener('click', () => {
  gameRunning = false;
  cancelAnimationFrame(animId);
  stopMusic();
  showStartScreen();
});

// Home gesture toggle
document.getElementById('home-gesture-toggle').addEventListener('change', e => {
  settings.gestureOn = e.target.checked;
  document.getElementById('gesture-toggle').checked = settings.gestureOn;
  gestureStatus.classList.toggle('hidden', !settings.gestureOn);
});

// ════════════════════════════════════════════════════════════
//  AUDIO ENGINE  (Web Audio API — synthesized music & SFX)
// ════════════════════════════════════════════════════════════
let audioCtx = null;
let musicGain, sfxGain, musicPlaying = false;
let musicNodes = [];

function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    musicGain = audioCtx.createGain(); musicGain.gain.value = settings.musicVol;
    sfxGain   = audioCtx.createGain(); sfxGain.gain.value   = settings.sfxVol;
    musicGain.connect(audioCtx.destination);
    sfxGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

// Synthesized chiptune loop
function startMusic() {
  if (!settings.musicOn || musicPlaying || !audioCtx) return;
  musicPlaying = true;

  let bpm, mel, oscType, bassNotes, bassOscType, melodyGain, bassGain, stepRatio;

  if (settings.musicStyle === 'intense') {
    bpm = 145;
    stepRatio = 0.5;
    mel = [0, 3, 7, 12, 10, 7, 3, 0, -2, 2, 5, 10, 8, 5, 2, -2, 
           0, 3, 7, 12, 14, 12, 7, 3, 2, 5, 8, 14, 12, 8, 5, 2];
    oscType = 'sawtooth';
    melodyGain = 0.08;
    bassOscType = 'sawtooth';
    bassNotes = [55, 55, 55, 55, 48, 48, 48, 48, 52, 52, 52, 52, 50, 50, 50, 50];
    bassGain = 0.12;
  } else if (settings.musicStyle === 'calm') {
    bpm = 90;
    stepRatio = 1.0;
    mel = [0, 4, 7, 11, 7, 4, 2, 5, 9, 12, 9, 5, 
           0, 4, 7, 11, 14, 11, -2, 3, 7, 10, 7, 3];
    oscType = 'triangle';
    melodyGain = 0.18;
    bassOscType = 'triangle';
    bassNotes = [55, 48, 52, 50];
    bassGain = 0.14;
  } else {
    // chiptune
    bpm = 128;
    stepRatio = 0.5;
    mel = [0, 3, 5, 7, 5, 3, 7, 10, 0, 3, 5, 7, 5, 3, 0, -2,
           7, 10, 12, 10, 7, 5, 10, 14, 7, 10, 12, 10, 7, 5, 3, 0];
    oscType = 'square';
    melodyGain = 0.15;
    bassOscType = 'sawtooth';
    bassNotes = [55, 55, 49, 49, 52, 52, 55, 55];
    bassGain = 0.10;
  }

  const beat = 60 / bpm;
  const base = 220;
  let t = audioCtx.currentTime + 0.05;

  function scheduleLoop() {
    if (!musicPlaying) return;
    
    mel.forEach((semi, i) => {
      const freq = base * Math.pow(2, semi / 12);
      const osc  = audioCtx.createOscillator();
      const env  = audioCtx.createGain();
      osc.type = oscType;
      osc.frequency.value = freq;
      
      const noteTime = t + i * beat * stepRatio;
      env.gain.setValueAtTime(0, noteTime);
      env.gain.linearRampToValueAtTime(melodyGain, noteTime + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, noteTime + beat * stepRatio * 0.45);
      
      osc.connect(env); env.connect(musicGain);
      osc.start(noteTime);
      osc.stop(noteTime + beat * stepRatio);
      musicNodes.push(osc);
    });

    if (settings.musicStyle === 'calm') {
      bassNotes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = bassOscType;
        osc.frequency.value = freq;
        
        const noteTime = t + i * beat * 4;
        env.gain.setValueAtTime(0, noteTime);
        env.gain.linearRampToValueAtTime(bassGain, noteTime + 0.08);
        env.gain.exponentialRampToValueAtTime(0.001, noteTime + beat * 3.8);
        
        osc.connect(env); env.connect(musicGain);
        osc.start(noteTime); osc.stop(noteTime + beat * 4);
        musicNodes.push(osc);
      });
    } else if (settings.musicStyle === 'intense') {
      bassNotes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = bassOscType;
        osc.frequency.value = freq;
        
        const noteTime = t + i * beat;
        env.gain.setValueAtTime(0, noteTime);
        env.gain.linearRampToValueAtTime(bassGain, noteTime + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, noteTime + beat * 0.9);
        
        osc.connect(env); env.connect(musicGain);
        osc.start(noteTime); osc.stop(noteTime + beat);
        musicNodes.push(osc);
      });
    } else {
      bassNotes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = bassOscType;
        osc.frequency.value = freq;
        
        const noteTime = t + i * beat;
        env.gain.setValueAtTime(0, noteTime);
        env.gain.linearRampToValueAtTime(bassGain, noteTime + 0.02);
        env.gain.exponentialRampToValueAtTime(0.001, noteTime + beat * 0.9);
        
        osc.connect(env); env.connect(musicGain);
        osc.start(noteTime); osc.stop(noteTime + beat);
        musicNodes.push(osc);
      });
    }

    const loopLen = mel.length * beat * stepRatio;
    t += loopLen;
    setTimeout(scheduleLoop, (loopLen - 0.5) * 1000);
  }
  scheduleLoop();
}

function stopMusic() {
  musicPlaying = false;
  musicNodes.forEach(n => { try { n.stop(); } catch(e){} });
  musicNodes = [];
}

function playSFX(type) {
  if (!audioCtx || !settings.sfxOn || settings.sfxVol === 0) return;
  const osc = audioCtx.createOscillator();
  const env = audioCtx.createGain();
  osc.connect(env); env.connect(sfxGain);
  if (type === 'shoot') {
    osc.type = 'square'; osc.frequency.value = 880;
    env.gain.setValueAtTime(0.3, audioCtx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
    osc.start(); osc.stop(audioCtx.currentTime + 0.08);
  } else if (type === 'explode') {
    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.3, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.4, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    src.connect(g); g.connect(sfxGain);
    src.start(); return;
  } else if (type === 'levelup') {
    [523,659,784,1047].forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type='triangle'; o.frequency.value=f;
      g.gain.setValueAtTime(0.25, audioCtx.currentTime + i*0.1);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i*0.1 + 0.18);
      o.connect(g); g.connect(sfxGain);
      o.start(audioCtx.currentTime + i*0.1);
      o.stop(audioCtx.currentTime + i*0.1 + 0.2);
    }); return;
  } else if (type === 'hit') {
    osc.type = 'sawtooth'; osc.frequency.value = 200;
    env.gain.setValueAtTime(0.25, audioCtx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    osc.start(); osc.stop(audioCtx.currentTime + 0.15);
  }
}

// ════════════════════════════════════════════════════════════
//  HAND GESTURE CONTROL  (MediaPipe Hands)
// ════════════════════════════════════════════════════════════
let handsModel = null, cameraInstance = null;

function startGestureControl() {
  if (!window.Hands) { gestureStateText.textContent = 'MediaPipe not loaded'; return; }
  if (cameraInstance) return; // already running

  gestureVideo.style.display  = 'block';
  gestureCanvasEl.style.display = 'block';
  gestureIndicator.classList.remove('hidden');
  gestureStateText.textContent = 'Camera: Starting…';

  handsModel = new Hands({ locateFile: f =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` });
  handsModel.setOptions({ maxNumHands:1, modelComplexity:0,
    minDetectionConfidence:0.7, minTrackingConfidence:0.6 });

  handsModel.onResults(onGestureResults);

  const gCtx = gestureCanvasEl.getContext('2d');

  cameraInstance = new Camera(gestureVideo, {
    onFrame: async () => {
      if (handsModel) await handsModel.send({ image: gestureVideo });
    },
    width:160, height:120,
  });
  cameraInstance.start().then(() => {
    gestureStateText.textContent = 'Camera: ON ✅';
  }).catch(() => {
    gestureStateText.textContent = 'Camera: Permission denied ❌';
  });

  gestureCanvasEl.width = 160; gestureCanvasEl.height = 120;
}

function stopGestureControl() {
  if (cameraInstance) { cameraInstance.stop(); cameraInstance = null; }
  if (handsModel) { handsModel.close(); handsModel = null; }
  gestureVideo.style.display    = 'none';
  gestureCanvasEl.style.display = 'none';
  gestureIndicator.classList.add('hidden');
  gestureDX = 0; gestureDY = 0;
  prevIndexX = -1; prevIndexY = -1;
  fingerTrail = [];
  gestureStateText.textContent = 'Camera: OFF';
}

function onGestureResults(results) {
  const gCtx = gestureCanvasEl.getContext('2d');
  const GW   = gestureCanvasEl.width;
  const GH   = gestureCanvasEl.height;

  // Draw video straight — no flip
  gCtx.drawImage(gestureVideo, 0, 0, GW, GH);
  gCtx.fillStyle = 'rgba(0,0,0,0.4)';
  gCtx.fillRect(0, 0, GW, GH);

  // No hand — reset deltas, fade trail
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    gestureDX  = 0;
    gestureDY  = 0;
    prevIndexX = -1;
    prevIndexY = -1;
    gestureArrow.textContent = '—';
    fingerTrail.forEach(p => p.age += 4);
    fingerTrail = fingerTrail.filter(p => p.age < 60);
    drawFingerTrail(gCtx, GW, GH);
    return;
  }

  const lm = results.multiHandLandmarks[0];

  // Use landmarks as-is — no mirroring (video is already correct)
  const mlm = lm.map(p => ({ x: p.x, y: p.y }));

  // ── Draw hand skeleton ────────────────────────────────────
  const CONNECTIONS = [
    [0,1],[1,2],[2,3],[3,4],
    [0,5],[5,6],[6,7],[7,8],
    [5,9],[9,10],[10,11],[11,12],
    [9,13],[13,14],[14,15],[15,16],
    [13,17],[0,17],[17,18],[18,19],[19,20],
  ];

  // Glow pass
  gCtx.save();
  gCtx.strokeStyle = 'rgba(0,255,136,0.4)';
  gCtx.shadowColor = '#00ff88';
  gCtx.shadowBlur  = 8;
  gCtx.lineWidth   = 2.5;
  CONNECTIONS.forEach(([a, b]) => {
    gCtx.beginPath();
    gCtx.moveTo(mlm[a].x * GW, mlm[a].y * GH);
    gCtx.lineTo(mlm[b].x * GW, mlm[b].y * GH);
    gCtx.stroke();
  });
  gCtx.restore();

  // Crisp lines
  gCtx.strokeStyle = '#00ff88';
  gCtx.lineWidth   = 1.2;
  CONNECTIONS.forEach(([a, b]) => {
    gCtx.beginPath();
    gCtx.moveTo(mlm[a].x * GW, mlm[a].y * GH);
    gCtx.lineTo(mlm[b].x * GW, mlm[b].y * GH);
    gCtx.stroke();
  });

  // Landmark dots — index tip (8) highlighted bright yellow
  mlm.forEach((p, i) => {
    const isIdx = (i === 8);
    gCtx.save();
    gCtx.beginPath();
    gCtx.arc(p.x * GW, p.y * GH, isIdx ? 6 : 2.5, 0, Math.PI * 2);
    gCtx.fillStyle   = isIdx ? '#ffe066' : '#00ff88';
    gCtx.shadowColor = isIdx ? '#ffd700' : '#00ff88';
    gCtx.shadowBlur  = isIdx ? 14 : 4;
    gCtx.fill();
    gCtx.restore();
  });

  // ── Index finger tip — landmark 8 ──────────────────────────
  const tip = mlm[8];

  // Append to glowing trail
  fingerTrail.push({ x: tip.x * GW, y: tip.y * GH, age: 0 });
  if (fingerTrail.length > 50) fingerTrail.shift();
  fingerTrail.forEach(p => p.age++);
  drawFingerTrail(gCtx, GW, GH);

  // ── Compute DIRECTION delta (how finger moved since last frame) ──
  if (prevIndexX < 0) {
    // First frame — no delta yet
    prevIndexX = tip.x;
    prevIndexY = tip.y;
    gestureDX  = 0;
    gestureDY  = 0;
  } else {
    // Raw delta in normalised 0..1 space
    const dx = tip.x - prevIndexX;
    const dy = tip.y - prevIndexY;

    // Scale up so a small movement (~5% of frame) drives full speed
    // clamp to -1..1
    const sensitivity = settings.gestureSens;
    gestureDX = Math.max(-1, Math.min(1, dx * sensitivity));
    gestureDY = Math.max(-1, Math.min(1, dy * sensitivity));

    prevIndexX = tip.x;
    prevIndexY = tip.y;
  }

  // Direction arrow indicator
  const adx = Math.abs(gestureDX), ady = Math.abs(gestureDY);
  if (adx < 0.08 && ady < 0.08)  gestureArrow.textContent = '✋';
  else if (adx >= ady) gestureArrow.textContent = gestureDX > 0 ? '➡️' : '⬅️';
  else                 gestureArrow.textContent = gestureDY > 0 ? '⬇️' : '⬆️';
}

function drawFingerTrail(gCtx, GW, GH) {
  if (fingerTrail.length < 2) return;
  for (let i = 1; i < fingerTrail.length; i++) {
    const prev  = fingerTrail[i - 1];
    const curr  = fingerTrail[i];
    const frac  = Math.max(0, 1 - curr.age / 50);
    const alpha = frac * 0.9;
    const width = frac * 5;
    gCtx.save();
    gCtx.strokeStyle = `rgba(255, 220, 50, ${alpha})`;
    gCtx.shadowColor = `rgba(255, 160, 0, ${alpha})`;
    gCtx.shadowBlur  = 12;
    gCtx.lineWidth   = width;
    gCtx.lineCap     = 'round';
    gCtx.beginPath();
    gCtx.moveTo(prev.x, prev.y);
    gCtx.lineTo(curr.x, curr.y);
    gCtx.stroke();
    gCtx.restore();
  }
}

// ════════════════════════════════════════════════════════════
//  MOBILE JOYSTICK
// ════════════════════════════════════════════════════════════
const joystickZone  = document.getElementById('joystick-zone');
const joystickBase  = document.getElementById('joystick-base');
const joystickThumb = document.getElementById('joystick-thumb');
const fireBtn       = document.getElementById('fire-btn');
let joystickActive  = false, joystickX = 0;
let mobileShoot     = false;
const JOYSTICK_MAX  = 30;

function joystickStart(e) {
  joystickActive = true;
  joystickMove(e);
}
function joystickEnd() {
  joystickActive = false; joystickX = 0;
  joystickThumb.style.transform = 'translate(0,0)';
}
function joystickMove(e) {
  if (!joystickActive) return;
  const touch = e.touches ? e.touches[0] : e;
  const rect  = joystickBase.getBoundingClientRect();
  const cx    = rect.left + rect.width / 2;
  const dx    = Math.max(-JOYSTICK_MAX, Math.min(JOYSTICK_MAX, touch.clientX - cx));
  joystickX   = dx / JOYSTICK_MAX;
  joystickThumb.style.transform = `translate(${dx}px, 0)`;
}

joystickZone.addEventListener('touchstart',  joystickStart, {passive:true});
joystickZone.addEventListener('touchmove',   joystickMove,  {passive:true});
joystickZone.addEventListener('touchend',    joystickEnd,   {passive:true});
joystickZone.addEventListener('touchcancel', joystickEnd,   {passive:true});

fireBtn.addEventListener('touchstart', () => { mobileShoot = true;  }, {passive:true});
fireBtn.addEventListener('touchend',   () => { mobileShoot = false; }, {passive:true});

// ════════════════════════════════════════════════════════════
//  STARS
// ════════════════════════════════════════════════════════════
function createStars() {
  stars = Array.from({ length: settings.starDensity || 90 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.6 + 0.3,
    speed: (Math.random() * 1.0 + 0.2),
    alpha: Math.random() * 0.6 + 0.3,
  }));
}
function updateStars() {
  const spd = settings.starSpeed || 1.0;
  
  if (levelTransitioning) {
    warpFactor = Math.min(18.0, warpFactor + 0.4);
  } else {
    warpFactor = Math.max(1.0, warpFactor - 0.25);
  }

  const currentSpeed = spd * warpFactor;

  for (const s of stars) {
    s.y += s.speed * currentSpeed;
    if (s.y > canvas.height) { s.y = 0; s.x = Math.random() * canvas.width; }
  }
}
function drawStars() {
  for (const s of stars) {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    if (warpFactor > 1.2) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = s.r * 0.8;
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x, s.y - s.r * warpFactor * 1.5);
      ctx.stroke();
    } else {
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function spawnEngineExhaust(x, y, color, speedY = 2) {
  if (!settings.particles) return;
  particles.push({
    x, y,
    vx: (Math.random() - 0.5) * 0.8,
    vy: speedY + Math.random() * 1.0,
    r: Math.random() * 3.5 + 1.5,
    alpha: 0.9,
    color,
    noGravity: true,
    decay: 0.045,
  });
}

// ════════════════════════════════════════════════════════════
//  PLAYER
// ════════════════════════════════════════════════════════════
function createPlayer() {
  const cfg = DIFFICULTIES[difficulty];
  return {
    x: canvas.width / 2,
    y: canvas.height - 80,
    w: 38, h: 44,
    speed: 5,
    shootCooldown: 0,
    shootDelay: cfg.bulletDelay,
    invincible: 0,
    mobileShootBuf: false,
  };
}

function drawPlayer(p) {
  if (p.invincible > 0 && Math.floor(p.invincible / 5) % 2 === 0) return;
  ctx.save(); ctx.translate(p.x, p.y);

  const t = frameCount; // for animated flame

  // ── Animated engine flame ──────────────────────────────────
  const flicker = 0.85 + 0.15 * Math.sin(t * 0.4);
  const flH     = 22 * flicker;

  // Outer flame (orange glow)
  const fg1 = ctx.createRadialGradient(0, 26, 0, 0, 26, 14);
  fg1.addColorStop(0,   'rgba(255,200,50,0.95)');
  fg1.addColorStop(0.4, 'rgba(255,100,10,0.75)');
  fg1.addColorStop(1,   'rgba(255,50,0,0)');
  ctx.fillStyle = fg1;
  ctx.beginPath();
  ctx.moveTo(-7, 20);
  ctx.quadraticCurveTo(-10, 26 + flH * 0.6, 0, 26 + flH);
  ctx.quadraticCurveTo( 10, 26 + flH * 0.6, 7, 20);
  ctx.closePath();
  ctx.fill();

  // Inner flame (bright white-yellow core)
  const fg2 = ctx.createRadialGradient(0, 24, 0, 0, 24, 6);
  fg2.addColorStop(0,   'rgba(255,255,200,1)');
  fg2.addColorStop(0.5, 'rgba(255,200,50,0.8)');
  fg2.addColorStop(1,   'rgba(255,100,0,0)');
  ctx.fillStyle = fg2;
  ctx.beginPath();
  ctx.moveTo(-4, 20);
  ctx.quadraticCurveTo(-5, 24 + flH * 0.4, 0, 24 + flH * 0.6);
  ctx.quadraticCurveTo( 5, 24 + flH * 0.4, 4, 20);
  ctx.closePath();
  ctx.fill();

  // ── Nozzle / engine bell ───────────────────────────────────
  const nozzleGrad = ctx.createLinearGradient(-8, 14, 8, 14);
  nozzleGrad.addColorStop(0,   '#334');
  nozzleGrad.addColorStop(0.5, '#889');
  nozzleGrad.addColorStop(1,   '#334');
  ctx.fillStyle = nozzleGrad;
  ctx.beginPath();
  ctx.moveTo(-6, 13); ctx.lineTo(-8, 21); ctx.lineTo(8, 21); ctx.lineTo(6, 13);
  ctx.closePath(); ctx.fill();

  // ── Left fin ──────────────────────────────────────────────
  const finL = ctx.createLinearGradient(-18, 8, -10, 18);
  finL.addColorStop(0, '#1a4ea8'); finL.addColorStop(1, '#0d2d66');
  ctx.fillStyle = finL;
  ctx.beginPath();
  ctx.moveTo(-10, 8); ctx.lineTo(-18, 20); ctx.lineTo(-10, 18);
  ctx.closePath(); ctx.fill();

  // ── Right fin ─────────────────────────────────────────────
  const finR = ctx.createLinearGradient(10, 8, 18, 18);
  finR.addColorStop(0, '#1a4ea8'); finR.addColorStop(1, '#0d2d66');
  ctx.fillStyle = finR;
  ctx.beginPath();
  ctx.moveTo(10, 8); ctx.lineTo(18, 20); ctx.lineTo(10, 18);
  ctx.closePath(); ctx.fill();

  // ── Main body (gradient cylinder) ─────────────────────────
  const bodyGrad = ctx.createLinearGradient(-10, -22, 10, -22);
  bodyGrad.addColorStop(0,   '#0d3380');
  bodyGrad.addColorStop(0.3, '#2a7fff');
  bodyGrad.addColorStop(0.6, '#5aa0ff');
  bodyGrad.addColorStop(1,   '#0d3380');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -24);          // nose tip
  ctx.bezierCurveTo(4, -20,  10, -10, 10, 8);   // right curve
  ctx.lineTo(10, 13);
  ctx.lineTo(-10, 13);
  ctx.lineTo(-10, 8);
  ctx.bezierCurveTo(-10, -10, -4, -20, 0, -24); // left curve
  ctx.closePath();
  ctx.fill();

  // Body edge highlight
  ctx.strokeStyle = 'rgba(140,200,255,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(4, -20, 10, -10, 10, 8);
  ctx.stroke();

  // ── Nose cone ─────────────────────────────────────────────
  const noseGrad = ctx.createLinearGradient(-6, -26, 6, -14);
  noseGrad.addColorStop(0, '#e8f4ff');
  noseGrad.addColorStop(1, '#4a90d9');
  ctx.fillStyle = noseGrad;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.bezierCurveTo(3, -26, 5, -22, 4, -18);
  ctx.lineTo(-4, -18);
  ctx.bezierCurveTo(-5, -22, -3, -26, 0, -28);
  ctx.closePath(); ctx.fill();

  // ── Cockpit window ────────────────────────────────────────
  const cockpitGrad = ctx.createRadialGradient(-1, -10, 1, 0, -9, 5);
  cockpitGrad.addColorStop(0, '#e0f8ff');
  cockpitGrad.addColorStop(0.5, '#7dd4f0');
  cockpitGrad.addColorStop(1, '#1a6fff');
  ctx.fillStyle = cockpitGrad;
  ctx.beginPath(); ctx.ellipse(0, -9, 4, 5.5, 0, 0, Math.PI*2); ctx.fill();

  // Window glare
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(-1, -11, 1.5, 2, -0.4, 0, Math.PI*2); ctx.fill();

  // ── Panel lines ───────────────────────────────────────────
  ctx.strokeStyle = 'rgba(100,160,255,0.3)';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(8, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, 5);  ctx.lineTo(9, 5);  ctx.stroke();

  ctx.restore();

  // ── Wing ships (power-up) ─────────────────────────────────
  if (p.wingShips) {
    [-36, 36].forEach(offsetX => {
      ctx.save();
      ctx.translate(p.x + offsetX, p.y);
      // Mini flame
      const wfl = ctx.createRadialGradient(0, 14, 0, 0, 14, 7);
      wfl.addColorStop(0, 'rgba(255,220,80,0.9)');
      wfl.addColorStop(1, 'rgba(255,80,0,0)');
      ctx.fillStyle = wfl;
      ctx.beginPath(); ctx.ellipse(0, 16 + 3*Math.sin(frameCount*0.4), 5, 8, 0, 0, Math.PI*2); ctx.fill();
      // Mini body
      ctx.fillStyle = '#00ffcc';
      ctx.shadowColor = '#00ffcc'; ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.bezierCurveTo(5,-8,6,2,6,8); ctx.lineTo(-6,8);
      ctx.bezierCurveTo(-6,2,-5,-8,0,-14); ctx.closePath(); ctx.fill();
      // Cockpit
      ctx.fillStyle = 'rgba(200,255,255,0.7)';
      ctx.beginPath(); ctx.ellipse(0, -4, 2.5, 3.5, 0, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    });
  }
}

function updatePlayer(p) {
  const spd = p.speed;

  if (settings.gestureOn) {
    // ── Gesture: plane moves in the direction the index finger moves ──
    // gestureDX / gestureDY are -1..1, scaled to ship speed
    p.x += gestureDX * spd * settings.gestureSpeed;
    p.y += gestureDY * spd * settings.gestureSpeed;
  } else {
    // Keyboard
    if (keys['ArrowLeft']  || keys['KeyA']) p.x -= spd;
    if (keys['ArrowRight'] || keys['KeyD']) p.x += spd;
    if (keys['ArrowUp']    || keys['KeyW']) p.y -= spd;
    if (keys['ArrowDown']  || keys['KeyS']) p.y += spd;
    // Mobile joystick (horizontal only)
    p.x += joystickX * spd * 1.2;
  }

  p.x = Math.max(p.w / 2, Math.min(canvas.width  - p.w / 2, p.x));
  p.y = Math.max(40,       Math.min(canvas.height - p.h / 2, p.y));

  if (p.shootCooldown > 0) p.shootCooldown--;

  // Auto-shoot always fires
  const burstInput = keys['Space'] || mobileShoot;
  if (p.shootCooldown === 0) {
    if (p.triShot) {
      bullets.push({ x:p.x,      y:p.y - 30, w:4, h:14, speed:11, color:'#ff66ff', vx: 0   });
      bullets.push({ x:p.x - 10, y:p.y - 20, w:3, h:12, speed:10, color:'#ff66ff', vx:-1.5 });
      bullets.push({ x:p.x + 10, y:p.y - 20, w:3, h:12, speed:10, color:'#ff66ff', vx: 1.5 });
      gameStats.totalShots += 3;
    } else {
      bullets.push({ x:p.x, y:p.y - 30, w:4, h:14, speed:11, color:'#7df', vx:0 });
      gameStats.totalShots++;
    }
    // Wing ships fire alongside the main ship
    if (p.wingShips) {
      bullets.push({ x:p.x - 36, y:p.y - 10, w:3, h:12, speed:11, color:'#88ffee', vx:0 });
      bullets.push({ x:p.x + 36, y:p.y - 10, w:3, h:12, speed:11, color:'#88ffee', vx:0 });
      gameStats.totalShots += 2;
    }
    p.shootCooldown = burstInput ? Math.max(6, p.shootDelay - 6) : p.shootDelay;
    playSFX('shoot');
  }
  if (p.invincible > 0) p.invincible--;

  // Emit exhaust particles
  if (frameCount % 2 === 0) {
    const flameColor = settings.flameStyle === 'blue' ? '#4af' 
                     : settings.flameStyle === 'orange' ? '#f84' 
                     : settings.flameStyle === 'green' ? '#0f8' 
                     : `hsl(${frameCount % 360}, 100%, 60%)`;
    spawnEngineExhaust(p.x, p.y + 20, flameColor, 2.5);

    if (p.wingShips) {
      spawnEngineExhaust(p.x - 36, p.y + 12, '#0fc', 2.0);
      spawnEngineExhaust(p.x + 36, p.y + 12, '#0fc', 2.0);
    }
  }
}

// ════════════════════════════════════════════════════════════
//  ENEMIES
// ════════════════════════════════════════════════════════════
function spawnEnemy() {
  // Don't spawn normal enemies while the boss is on screen
  if (enemies.some(e => e.isBoss)) return;

  const cfg    = DIFFICULTIES[difficulty];
  const lvlCfg = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
  const types  = lvlCfg.enemyTypes;
  const typeIdx = types[Math.floor(Math.random() * types.length)];
  const t = ENEMY_TYPES[typeIdx];
  const margin = t.w / 2 + 10;
  enemies.push({
    x:      margin + Math.random() * (canvas.width - margin * 2),
    y:      -t.h,
    w: t.w, h: t.h,
    hp: t.hp, maxHp: t.hp,
    speed:  (t.speed + level * 0.06) * cfg.speedMul,
    color:  t.color,
    score:  t.score,
    drift:  (Math.random() - 0.5) * 1.0,
    shoot:  t.shoot,
    shootTimer: Math.floor(Math.random() * 80),
    isBoss: false,
  });
}

function spawnBoss() {
  // Clear all normal enemies and their bullets — boss gets the stage alone
  enemies = enemies.filter(e => e.isBoss); // keep any existing boss (shouldn't happen)
  enemyBullets = [];

  const cfg = DIFFICULTIES[difficulty];
  enemies.push({
    x: canvas.width / 2, y: -100,
    w: 96, h: 84,
    hp: settings.bossHp, maxHp: settings.bossHp,  // settings-controlled
    speed: (0.45 + level * 0.04) * cfg.speedMul,
    color: '#ff0066',
    score: 150 + level * 25,
    drift: 0.5,
    driftDir: 1,
    shoot: true,
    shootTimer: 40,
    isBoss: true,
  });
  bossSpawned = true;

  // Flash warning banner
  showBossBanner();

  // Screen shake rumble
  shakeTime = 40;
  shakeIntensity = 4;
}

// ── Color helpers ─────────────────────────────────────────────
function lightenColor(hex, amount) {
  const n = parseInt(hex.replace('#',''), 16);
  const r = Math.min(255, (n>>16) + amount);
  const g = Math.min(255, ((n>>8)&0xff) + amount);
  const b = Math.min(255, (n&0xff) + amount);
  return `rgb(${r},${g},${b})`;
}
function darkenColor(hex, amount) {
  const n = parseInt(hex.replace('#',''), 16);
  const r = Math.max(0, (n>>16) - amount);
  const g = Math.max(0, ((n>>8)&0xff) - amount);
  const b = Math.max(0, (n&0xff) - amount);
  return `rgb(${r},${g},${b})`;
}

// ── Boss warning banner ────────────────────────────────────────
let bossBannerTimer = 0;
function showBossBanner() { bossBannerTimer = 180; }
function drawBossBanner() {
  if (bossBannerTimer <= 0) return;
  bossBannerTimer--;
  const alpha = Math.min(1, bossBannerTimer / 30) * Math.abs(Math.sin(bossBannerTimer * 0.18));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font        = 'bold 28px Courier New';
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#ff0044';
  ctx.shadowColor = '#ff0044';
  ctx.shadowBlur  = 24;
  ctx.fillText('⚠️  BOSS  ⚠️', canvas.width / 2, canvas.height / 2 - 10);
  ctx.font = '14px Courier New';
  ctx.fillStyle = '#ffaacc';
  ctx.shadowBlur = 10;
  ctx.fillText(`Hit ${settings.bossHp} times to destroy!`, canvas.width / 2, canvas.height / 2 + 18);
  ctx.restore();
}

function drawEnemy(e) {
  ctx.save(); ctx.translate(e.x, e.y);

  if (e.isBoss) {
    drawBossDevil(e);
  } else {
    drawDevilShip(e);
  }

  // HP bar (only for multi-hp enemies)
  if (e.maxHp > 1) {
    const bw = e.w * 0.9, bh = e.isBoss ? 7 : 4;
    const bx = -bw / 2, by = -e.h / 2 - 12;
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#111'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#222'; ctx.fillRect(bx, by, bw, bh);
    // colour based on remaining hp ratio
    const ratio = e.hp / e.maxHp;
    ctx.fillStyle = ratio > 0.6 ? '#44ff88' : ratio > 0.3 ? '#ffcc00' : '#ff2244';
    ctx.fillRect(bx, by, bw * ratio, bh);
    // hp number on boss
    if (e.isBoss) {
      ctx.font      = 'bold 11px Courier New';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(e.hp + ' / ' + e.maxHp, 0, by - 3);
    }
  }
  ctx.restore();
}

// ── Devil spaceship (regular enemy) ──────────────────────────
function drawDevilShip(e) {
  const w = e.w, h = e.h;
  const c = e.color;

  // Glow
  ctx.shadowColor = c; ctx.shadowBlur = 14;

  // Main body — upside-down teardrop hull
  const bodyGrad = ctx.createLinearGradient(-w/2, -h/2, w/2, h/2);
  bodyGrad.addColorStop(0, lightenColor(c, 60));
  bodyGrad.addColorStop(0.5, c);
  bodyGrad.addColorStop(1, darkenColor(c, 50));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, h/2);                          // bottom nose
  ctx.bezierCurveTo(-w*0.15, h*0.2, -w*0.5, -h*0.1, -w*0.4, -h/2);
  ctx.lineTo(w*0.4, -h/2);
  ctx.bezierCurveTo(w*0.5, -h*0.1, w*0.15, h*0.2, 0, h/2);
  ctx.closePath(); ctx.fill();

  // Devil HORNS — two curved spikes on top
  ctx.fillStyle = darkenColor(c, 30);
  ctx.shadowBlur = 8;
  // Left horn
  ctx.beginPath();
  ctx.moveTo(-w*0.28, -h/2);
  ctx.quadraticCurveTo(-w*0.42, -h/2 - h*0.55, -w*0.18, -h/2 - h*0.45);
  ctx.quadraticCurveTo(-w*0.15, -h/2 - h*0.1, -w*0.20, -h/2);
  ctx.closePath(); ctx.fill();
  // Right horn
  ctx.beginPath();
  ctx.moveTo(w*0.28, -h/2);
  ctx.quadraticCurveTo(w*0.42, -h/2 - h*0.55, w*0.18, -h/2 - h*0.45);
  ctx.quadraticCurveTo(w*0.15, -h/2 - h*0.1, w*0.20, -h/2);
  ctx.closePath(); ctx.fill();

  // Swept back wings
  ctx.fillStyle = darkenColor(c, 40);
  // Left wing
  ctx.beginPath();
  ctx.moveTo(-w*0.4, -h*0.1);
  ctx.lineTo(-w*0.75, h*0.3);
  ctx.lineTo(-w*0.35, h*0.15);
  ctx.closePath(); ctx.fill();
  // Right wing
  ctx.beginPath();
  ctx.moveTo(w*0.4, -h*0.1);
  ctx.lineTo(w*0.75, h*0.3);
  ctx.lineTo(w*0.35, h*0.15);
  ctx.closePath(); ctx.fill();

  // Glowing evil eye (single center eye)
  const eyeR = ctx.createRadialGradient(0, -h*0.1, 0, 0, -h*0.1, w*0.13);
  eyeR.addColorStop(0, '#fff');
  eyeR.addColorStop(0.3, '#ffcc00');
  eyeR.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = eyeR;
  ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.ellipse(0, -h*0.1, w*0.13, h*0.1, 0, 0, Math.PI*2);
  ctx.fill();

  // Slit pupil
  ctx.fillStyle = '#000';
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.ellipse(0, -h*0.1, w*0.04, h*0.08, 0, 0, Math.PI*2);
  ctx.fill();

  // Engine fire (pointing downward since ship points down)
  ctx.shadowColor = '#ff6600'; ctx.shadowBlur = 10;
  const fl = ctx.createRadialGradient(0, h*0.45, 0, 0, h*0.45, w*0.14);
  fl.addColorStop(0, 'rgba(255,220,80,0.95)');
  fl.addColorStop(0.5, 'rgba(255,80,0,0.7)');
  fl.addColorStop(1, 'rgba(255,0,0,0)');
  ctx.fillStyle = fl;
  ctx.beginPath();
  ctx.ellipse(0, h*0.5 + 8 + 4*Math.sin(frameCount*0.3), w*0.1, 10, 0, 0, Math.PI*2);
  ctx.fill();
}

// ── Boss Devil ────────────────────────────────────────────────
function drawBossDevil(e) {
  const w = e.w, h = e.h;
  const pulse = 0.85 + 0.15 * Math.sin(frameCount * 0.12);

  // Outer aura ring
  ctx.save();
  ctx.globalAlpha = 0.3 * pulse;
  ctx.strokeStyle = '#ff0066';
  ctx.lineWidth   = 6;
  ctx.shadowColor = '#ff0066';
  ctx.shadowBlur  = 30;
  ctx.beginPath(); ctx.ellipse(0, 0, w*0.65, h*0.65, 0, 0, Math.PI*2); ctx.stroke();
  ctx.restore();

  // Wings — large swept devil wings
  ctx.shadowColor = '#880033'; ctx.shadowBlur = 18;
  const wingColor = '#cc0044';
  // Left big wing
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.moveTo(-w*0.42, 0);
  ctx.bezierCurveTo(-w*0.9, -h*0.5, -w*1.0, h*0.1, -w*0.55, h*0.4);
  ctx.lineTo(-w*0.3, h*0.25);
  ctx.closePath(); ctx.fill();
  // Right big wing
  ctx.beginPath();
  ctx.moveTo(w*0.42, 0);
  ctx.bezierCurveTo(w*0.9, -h*0.5, w*1.0, h*0.1, w*0.55, h*0.4);
  ctx.lineTo(w*0.3, h*0.25);
  ctx.closePath(); ctx.fill();

  // Wing membrane lines
  ctx.strokeStyle = '#ff3366'; ctx.lineWidth = 1.2; ctx.shadowBlur = 6;
  [[-0.6,-0.3],[-0.75,-0.1],[-0.85,0.15]].forEach(([ex,ey]) => {
    ctx.beginPath(); ctx.moveTo(-w*0.4, h*0.05);
    ctx.lineTo(w*ex, h*ey); ctx.stroke();
  });
  [[0.6,-0.3],[0.75,-0.1],[0.85,0.15]].forEach(([ex,ey]) => {
    ctx.beginPath(); ctx.moveTo(w*0.4, h*0.05);
    ctx.lineTo(w*ex, h*ey); ctx.stroke();
  });

  // Main hull
  const hullGrad = ctx.createLinearGradient(-w*0.4, -h/2, w*0.4, h/2);
  hullGrad.addColorStop(0, '#ff6688');
  hullGrad.addColorStop(0.5, '#cc0044');
  hullGrad.addColorStop(1, '#660022');
  ctx.fillStyle = hullGrad;
  ctx.shadowColor = '#ff0066'; ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.moveTo(0, h/2);
  ctx.bezierCurveTo(-w*0.2, h*0.2, -w*0.45, 0, -w*0.42, -h/2);
  ctx.lineTo(w*0.42, -h/2);
  ctx.bezierCurveTo(w*0.45, 0, w*0.2, h*0.2, 0, h/2);
  ctx.closePath(); ctx.fill();

  // BOSS HORNS — big curved
  ctx.fillStyle = '#880022'; ctx.shadowBlur = 10;
  // Left
  ctx.beginPath();
  ctx.moveTo(-w*0.3, -h/2);
  ctx.quadraticCurveTo(-w*0.55, -h/2 - h*0.7, -w*0.15, -h/2 - h*0.6);
  ctx.quadraticCurveTo(-w*0.12, -h/2 - h*0.15, -w*0.22, -h/2);
  ctx.closePath(); ctx.fill();
  // Right
  ctx.beginPath();
  ctx.moveTo(w*0.3, -h/2);
  ctx.quadraticCurveTo(w*0.55, -h/2 - h*0.7, w*0.15, -h/2 - h*0.6);
  ctx.quadraticCurveTo(w*0.12, -h/2 - h*0.15, w*0.22, -h/2);
  ctx.closePath(); ctx.fill();

  // TWO evil eyes
  [-1, 1].forEach(side => {
    const ex = side * w * 0.16, ey = -h * 0.12;
    const eyeG = ctx.createRadialGradient(ex, ey, 0, ex, ey, w*0.1);
    eyeG.addColorStop(0, '#fff');
    eyeG.addColorStop(0.25, '#ffdd00');
    eyeG.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = eyeG;
    ctx.shadowColor = '#ffdd00'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.ellipse(ex, ey, w*0.1, h*0.09, 0, 0, Math.PI*2); ctx.fill();
    // slit pupil
    ctx.fillStyle = '#000'; ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.ellipse(ex, ey, w*0.035, h*0.07, 0, 0, Math.PI*2); ctx.fill();
  });

  // Mouth — jagged grin
  ctx.strokeStyle = '#ffaa00'; ctx.lineWidth = 2; ctx.shadowColor='#ffaa00'; ctx.shadowBlur=8;
  ctx.beginPath();
  ctx.moveTo(-w*0.22, h*0.1);
  for (let i = 0; i <= 6; i++) {
    const mx = -w*0.22 + i * (w*0.44/6);
    const my = h*0.1 + (i%2===0 ? 0 : h*0.08);
    ctx.lineTo(mx, my);
  }
  ctx.stroke();

  // Engine fires x2
  ctx.shadowColor = '#ff8800'; ctx.shadowBlur = 14;
  [-1, 1].forEach(side => {
    const fx = side * w*0.18;
    const flick = 8 + 5*Math.sin(frameCount*0.25 + side);
    const fg = ctx.createRadialGradient(fx, h*0.48, 0, fx, h*0.48, 12);
    fg.addColorStop(0, 'rgba(255,240,100,0.95)');
    fg.addColorStop(0.5, 'rgba(255,100,0,0.7)');
    fg.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(fx, h*0.5 + flick*0.5, 8, flick, 0, 0, Math.PI*2); ctx.fill();
  });
}

function updateEnemies() {
  const cfg = DIFFICULTIES[difficulty];
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];

    if (e.isBoss) {
      e.x += e.drift * e.driftDir;
      if (e.x > canvas.width - e.w/2 || e.x < e.w/2) e.driftDir *= -1;
      // Boss descends then hovers
      if (e.y < 100) e.y += e.speed;
    } else {
      e.y += e.speed;
      e.x += e.drift;
      e.x = Math.max(e.w/2, Math.min(canvas.width - e.w/2, e.x));
    }

    // Emit exhaust particles for normal enemies and boss
    if (settings.particles && frameCount % 4 === 0) {
      if (e.isBoss) {
        spawnEngineExhaust(e.x - 18, e.y - e.h/2, '#f40', -1.5);
        spawnEngineExhaust(e.x + 18, e.y - e.h/2, '#f40', -1.5);
      } else {
        spawnEngineExhaust(e.x, e.y - e.h/2, e.color, -1.2);
      }
    }

    // Enemy shoots
    if (e.shoot) {
      e.shootTimer--;
      if (e.shootTimer <= 0) {
        if (e.isBoss) {
          const hpRatio = e.hp / e.maxHp;
          if (hpRatio > 0.5) {
            e.shootTimer = 35;
            enemyBullets.push({ x: e.x - 24, y: e.y + 10, w: 5, h: 12, speed: 4.5 + level*0.15, color: '#f84' });
            enemyBullets.push({ x: e.x + 24, y: e.y + 10, w: 5, h: 12, speed: 4.5 + level*0.15, color: '#f84' });
          } else {
            // Phase 2: 3-way spread pattern
            e.shootTimer = 30;
            enemyBullets.push({ x: e.x, y: e.y + 20, w: 6, h: 14, speed: 5 + level*0.15, color: '#ff2266', vx: 0 });
            enemyBullets.push({ x: e.x - 12, y: e.y + 16, w: 5, h: 12, speed: 4.5 + level*0.15, color: '#ff2266', vx: -1.2 });
            enemyBullets.push({ x: e.x + 12, y: e.y + 16, w: 5, h: 12, speed: 4.5 + level*0.15, color: '#ff2266', vx: 1.2 });

            if (Math.random() < 0.35) {
              playSFX('shoot');
              for (let angle = Math.PI*0.25; angle <= Math.PI*0.75; angle += Math.PI*0.125) {
                const bSpeed = 4.0;
                enemyBullets.push({
                  x: e.x,
                  y: e.y + 20,
                  w: 5,
                  h: 5,
                  speed: Math.sin(angle) * bSpeed,
                  vx: Math.cos(angle) * bSpeed,
                  color: '#ffcc00'
                });
              }
            }
          }
        } else {
          e.shootTimer = 70;
          enemyBullets.push({ x: e.x, y: e.y + e.h/2, w: 5, h: 12, speed: 4 + level*0.15, color: '#f84' });
        }
      }
    }

    if (!e.isBoss && e.y > canvas.height + e.h) {
      enemies.splice(i, 1);
      hitPlayer();
    }
  }
}

// ════════════════════════════════════════════════════════════
//  BULLETS
// ════════════════════════════════════════════════════════════
function drawBullet(b, isEnemy) {
  if (settings.bulletTrails && b.trail && b.trail.length > 0) {
    for (let i = 0; i < b.trail.length; i++) {
      const pos = b.trail[i];
      const ratio = (i + 1) / (b.trail.length + 1);
      ctx.save();
      ctx.globalAlpha = ratio * 0.4;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 6 * ratio;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      const tw = b.w * (0.4 + 0.6 * ratio);
      const th = b.h * (0.4 + 0.6 * ratio);
      if (ctx.roundRect) ctx.roundRect(pos.x - tw/2, pos.y - th/2, tw, th, 3);
      else ctx.rect(pos.x - tw/2, pos.y - th/2, tw, th);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.shadowColor = b.color; ctx.shadowBlur = 10;
  ctx.fillStyle   = b.color;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(b.x - b.w/2, b.y - b.h/2, b.w, b.h, 3);
  else ctx.rect(b.x - b.w/2, b.y - b.h/2, b.w, b.h);
  ctx.fill(); ctx.restore();
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (settings.bulletTrails) {
      if (!b.trail) b.trail = [];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 4) b.trail.shift();
    }
    b.y -= b.speed;
    if (b.vx) b.x += b.vx;
    if (b.y < -20) bullets.splice(i, 1);
  }
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];
    if (settings.bulletTrails) {
      if (!b.trail) b.trail = [];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 4) b.trail.shift();
    }
    b.y += b.speed;
    if (b.vx) b.x += b.vx;
    if (b.y > canvas.height + 20 || b.x < -20 || b.x > canvas.width + 20) {
      enemyBullets.splice(i, 1);
    }
  }
}

// ════════════════════════════════════════════════════════════
//  POWER-UPS
// ════════════════════════════════════════════════════════════
function spawnPowerUp(x, y) {
  const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
  powerUps.push({
    x, y,
    type,
    vy:    1.2,
    pulse: 0,
    w: 28, h: 28,
  });
}

function updatePowerUps() {
  // Auto-spawn on timer
  powerUpSpawnTimer++;
  if (powerUpSpawnTimer >= POWERUP_SPAWN_INTERVAL) {
    powerUpSpawnTimer = 0;
    const x = 30 + Math.random() * (canvas.width - 60);
    spawnPowerUp(x, -30);
  }

  // Move & remove off-screen
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const p = powerUps[i];
    p.y    += p.vy;
    p.pulse = (p.pulse + 0.08) % (Math.PI * 2);
    if (p.y > canvas.height + 40) powerUps.splice(i, 1);
  }

  // Tick active powerup timers
  for (const id of Object.keys(activePowerUps)) {
    activePowerUps[id]--;
    if (activePowerUps[id] <= 0) {
      const def = POWERUP_TYPES.find(t => t.id === id);
      if (def) def.onRemove(player);
      delete activePowerUps[id];
    }
  }
}

function collectPowerUp(pu) {
  const def = pu.type;
  // If re-collecting an active timed powerup, refresh duration
  if (def.duration > 0) {
    if (activePowerUps[def.id] !== undefined) {
      // already active, just refresh timer
      activePowerUps[def.id] = def.duration;
    } else {
      def.onApply(player);
      activePowerUps[def.id] = def.duration;
    }
  } else {
    // Instant powerup
    def.onApply(player);
  }
  // Visual + audio feedback
  spawnExplosion(pu.x, pu.y, def.color, 16);
  playSFX('levelup');
  showPowerUpToast(def.name, def.color);
  gameStats.powerupsGrab++;
  saveStats();
}

// Small on-screen toast
let toastText = '', toastColor = '#fff', toastTimer = 0;
function showPowerUpToast(name, color) {
  toastText  = name + ' !';
  toastColor = color;
  toastTimer = 120;
}

function drawPowerUps() {
  for (const pu of powerUps) {
    ctx.save();
    ctx.translate(pu.x, pu.y);
    const scale = 1 + 0.1 * Math.sin(pu.pulse);
    ctx.scale(scale, scale);

    // Outer glow ring
    const glowR = 18;
    const glow  = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
    glow.addColorStop(0,   pu.type.glow + 'cc');
    glow.addColorStop(0.6, pu.type.glow + '44');
    glow.addColorStop(1,   pu.type.glow + '00');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, glowR, 0, Math.PI * 2); ctx.fill();

    // Hexagon body
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      i === 0 ? ctx.moveTo(Math.cos(a)*13, Math.sin(a)*13)
              : ctx.lineTo(Math.cos(a)*13, Math.sin(a)*13);
    }
    ctx.closePath();
    ctx.fillStyle = pu.type.color + 'cc';
    ctx.fill();
    ctx.strokeStyle = pu.type.glow;
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    // Icon emoji
    ctx.font      = '13px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.type.label, 0, 1);

    ctx.restore();
  }

  // Toast notification
  if (toastTimer > 0) {
    const alpha = Math.min(1, toastTimer / 30);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font        = 'bold 18px Courier New';
    ctx.textAlign   = 'center';
    ctx.fillStyle   = toastColor;
    ctx.shadowColor = toastColor;
    ctx.shadowBlur  = 14;
    ctx.fillText('⚡ ' + toastText, canvas.width / 2, 80);
    ctx.restore();
    toastTimer--;
  }
}

function drawActivePowerUpHUD() {
  const active = Object.keys(activePowerUps);
  if (!active.length) return;
  let ix = 8;
  for (const id of active) {
    const def  = POWERUP_TYPES.find(t => t.id === id);
    if (!def || def.duration === 0) continue;
    const frac = activePowerUps[id] / def.duration;
    ctx.save();
    // Background pill
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ix, 36, 48, 16, 4);
    else ctx.rect(ix, 36, 48, 16);
    ctx.fill();
    // Fill bar
    ctx.fillStyle = def.color + 'cc';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ix, 36, 48 * frac, 16, 4);
    else ctx.rect(ix, 36, 48 * frac, 16);
    ctx.fill();
    // Label
    ctx.font      = '9px Courier New';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(def.label + ' ' + def.name, ix + 3, 47);
    ctx.restore();
    ix += 54;
  }
}

function checkPowerUpCollisions() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const pu = powerUps[i];
    if (rectsOverlap(player.x, player.y, player.w, player.h,
                     pu.x, pu.y, pu.w, pu.h)) {
      collectPowerUp(pu);
      powerUps.splice(i, 1);
    }
  }
}

// Shield bubble draw (called in drawPlayer context, from gameLoop)
function drawShieldBubble() {
  if (!player || !player.shielded) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  const pulse = 0.85 + 0.15 * Math.sin(frameCount * 0.15);
  ctx.globalAlpha = 0.55 * pulse;
  const sg = ctx.createRadialGradient(0, 0, 10, 0, 0, 32);
  sg.addColorStop(0,   'rgba(68,221,255,0)');
  sg.addColorStop(0.7, 'rgba(68,221,255,0.3)');
  sg.addColorStop(1,   'rgba(68,221,255,0.8)');
  ctx.strokeStyle = '#44ddff';
  ctx.lineWidth   = 2.5;
  ctx.shadowColor = '#44ddff';
  ctx.shadowBlur  = 18;
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle   = sg;
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ════════════════════════════════════════════════════════════
//  PARTICLES
// ════════════════════════════════════════════════════════════
function spawnExplosion(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd   = Math.random() * 3.5 + 0.8;
    particles.push({
      x, y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      r: Math.random() * 4 + 2,
      alpha: 1,
      color,
    });
  }
}
function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    if (!p.noGravity) p.vy += 0.06;
    p.alpha -= p.decay || 0.028;
    if (p.alpha <= 0) particles.splice(i, 1);
  }
}
function drawParticles() {
  for (const p of particles) {
    ctx.save(); ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

// ════════════════════════════════════════════════════════════
//  COLLISION
// ════════════════════════════════════════════════════════════
function rectsOverlap(ax,ay,aw,ah, bx,by,bw,bh) {
  return Math.abs(ax-bx) < (aw+bw)/2 && Math.abs(ay-by) < (ah+bh)/2;
}

function checkCollisions() {
  // Player bullets vs enemies
  for (let bi = bullets.length - 1; bi >= 0; bi--) {
    const b = bullets[bi];
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
      const e = enemies[ei];
      if (rectsOverlap(b.x, b.y, b.w, b.h, e.x, e.y, e.w, e.h)) {
        bullets.splice(bi, 1);
        e.hp--;
        gameStats.totalHits++;
        spawnExplosion(b.x, b.y, e.color, 6);
        if (e.hp <= 0) {
          spawnExplosion(e.x, e.y, e.color, e.isBoss ? 40 : 18);
          playSFX('explode');
          score += e.score;
          scoreEl.textContent = score;
          
          // Screen shake on death
          if (e.isBoss) {
            shakeTime = 45;
            shakeIntensity = 12;
          } else {
            if (Math.random() < 0.3) {
              shakeTime = 8;
              shakeIntensity = 2.5;
            }
          }
          
          // Track stats
          gameStats.totalKills++;
          if (e.isBoss) gameStats.bossesKilled++;
          // Boss always drops a powerup; regular enemies 20% chance
          if (e.isBoss || Math.random() * 100 < settings.powerupRate) spawnPowerUp(e.x, e.y);
          enemies.splice(ei, 1);
        }
        break;
      }
    }
  }

  // Enemy bullets vs player
  if (player.invincible === 0) {
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      if (rectsOverlap(b.x, b.y, b.w, b.h, player.x, player.y, player.w*0.6, player.h*0.6)) {
        enemyBullets.splice(i, 1);
        hitPlayer();
      }
    }
  }

  // Enemies vs player (body collision)
  if (player.invincible === 0) {
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
      const e = enemies[ei];
      if (rectsOverlap(player.x, player.y, player.w*0.55, player.h*0.55,
                       e.x, e.y, e.w*0.75, e.h*0.75)) {
        spawnExplosion(e.x, e.y, e.color, 20);
        playSFX('explode');
        enemies.splice(ei, 1);
        hitPlayer();
      }
    }
  }
}

// ── Player Hit ────────────────────────────────────────────────
function hitPlayer() {
  // Shield absorbs one hit (and breaks)
  if (player.shielded) {
    player.shielded = false;
    delete activePowerUps['shield'];
    spawnExplosion(player.x, player.y, '#44ddff', 20);
    playSFX('hit');
    shakeTime = 16;
    shakeIntensity = 5;
    return;
  }
  lives--;
  playSFX('hit');
  spawnExplosion(player.x, player.y, '#4af', 18);
  shakeTime = 28;
  shakeIntensity = 11;
  updateLivesDisplay();
  if (lives <= 0) endGame();
  else player.invincible = settings.invincibleFrames;
}

function updateLivesDisplay() {
  livesEl.textContent = '❤️'.repeat(Math.max(0, lives));
}

// ════════════════════════════════════════════════════════════
//  LEVEL MANAGEMENT
// ════════════════════════════════════════════════════════════
function checkLevelComplete() {
  if (levelTransitioning) return;
  const lvlCfg = LEVELS[Math.min(level - 1, LEVELS.length - 1)];

  // Spawn boss when threshold hit
  if (!bossSpawned && score >= lvlCfg.bossAt) spawnBoss();

  // Update progress bar
  updateLevelProgress();

  // Level complete when score target reached AND no boss alive
  const bossAlive = enemies.some(e => e.isBoss);
  if (score >= lvlCfg.scoreTarget && !bossAlive) {
    levelTransitioning = true;
    playSFX('levelup');

    if (level >= 15) {
      setTimeout(showWinScreen, 800);
    } else {
      document.getElementById('lc-level').textContent = level;
      document.getElementById('lc-score').textContent = score;
      setTimeout(() => {
        gameRunning = false;
        levelCompleteScreen.classList.remove('hidden');
      }, 800);
    }
  }
}

function updateLevelProgress() {
  const lvlCfg = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
  const prevTarget = level > 1 ? LEVELS[level - 2].scoreTarget : 0;
  const range  = lvlCfg.scoreTarget - prevTarget;
  const earned = Math.max(0, score - prevTarget);
  const pct    = Math.min(100, (earned / range) * 100);
  levelProgressFill.style.width = pct + '%';
}

function showLevelBanner() {
  levelBanner.textContent = `LEVEL ${level}`;
  levelBanner.classList.remove('hidden');
  setTimeout(() => levelBanner.classList.add('hidden'), 1500);
}

// ════════════════════════════════════════════════════════════
//  BACKGROUND
// ════════════════════════════════════════════════════════════
function drawBackground() {
  const g = ctx.createLinearGradient(0,0,0,canvas.height);
  g.addColorStop(0, '#00001a');
  g.addColorStop(1, '#000510');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// ════════════════════════════════════════════════════════════
//  MAIN GAME LOOP
// ════════════════════════════════════════════════════════════
let lastTime = 0;
function gameLoop(timestamp) {
  if (!gameRunning) return;

  // FPS counter
  fpsFrames++;
  if (timestamp - fpsTimer >= 1000) {
    fpsDisplay = fpsFrames;
    fpsFrames  = 0;
    fpsTimer   = timestamp;
  }

  frameCount++;

  // Spawn enemies
  if (!levelTransitioning) {
    enemySpawnTimer++;
    if (enemySpawnTimer >= enemySpawnInterval) {
      spawnEnemy();
      enemySpawnTimer = 0;
    }
    checkLevelComplete();
  }

  // Update
  updateStars();
  updatePlayer(player);
  updateBullets();
  updateEnemies();
  updatePowerUps();
  checkCollisions();
  checkPowerUpCollisions();
  updateParticles();

  // Draw
  drawBackground();

  ctx.save();
  if (settings.screenShake && shakeTime > 0) {
    const dx = (Math.random() * 2 - 1) * shakeIntensity;
    const dy = (Math.random() * 2 - 1) * shakeIntensity;
    ctx.translate(dx, dy);
    shakeTime--;
  }

  drawStars();
  drawParticles();
  for (const e of enemies)      drawEnemy(e);
  for (const b of enemyBullets) drawBullet(b, true);
  for (const b of bullets)      drawBullet(b, false);
  drawPowerUps();
  drawShieldBubble();
  drawPlayer(player);
  drawActivePowerUpHUD();
  drawBossBanner();

  ctx.restore();

  // FPS overlay
  if (settings.showFps) {
    ctx.save();
    ctx.fillStyle='rgba(255,255,100,0.7)';
    ctx.font='11px monospace';
    ctx.textAlign='left';
    ctx.fillText('FPS: ' + fpsDisplay, 8, canvas.height - 8);
    ctx.restore();
  }

  animId = requestAnimationFrame(gameLoop);
}

// ════════════════════════════════════════════════════════════
//  START / END / SCREENS
// ════════════════════════════════════════════════════════════
function hideAllScreens() {
  [startScreen, gameOverScreen, levelCompleteScreen, winScreen, readyScreen, pauseScreen]
    .forEach(s => s.classList.add('hidden'));
  settingsOverlay.classList.add('hidden');
}

function showReadyScreen() {
  ensureAudio();
  // Populate ready info
  const diffLabels = { easy:'Easy', normal:'Normal', hard:'Hard' };
  document.getElementById('ready-diff').textContent = diffLabels[difficulty] || 'Normal';
  document.getElementById('ready-level').textContent = settings.startLevel || 1;
  const cfg = DIFFICULTIES[difficulty];
  document.getElementById('ready-lives').textContent = '❤️'.repeat(cfg.lives);
  document.getElementById('ready-control').textContent =
    settings.gestureOn ? '🤚 Gesture' : window.matchMedia('(hover:none)').matches ? '📱 Touch' : '⌨️ Keys';
  // Animate ship preview
  startShipPreview();
  startScreen.classList.add('hidden');
  readyScreen.classList.remove('hidden');
}

let shipPreviewAnim = null;
let shipPreviewFrame = 0;
function startShipPreview() {
  if (shipPreviewAnim) cancelAnimationFrame(shipPreviewAnim);
  function loop() {
    shipPreviewFrame++;
    const c = shipPreviewCtx;
    const W = shipPreviewCanvas.width, H = shipPreviewCanvas.height;
    c.clearRect(0, 0, W, H);
    // Starfield
    c.fillStyle = '#000010';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) {
      const sx = ((i * 37 + shipPreviewFrame * 0.4) % W);
      const sy = ((i * 53 + shipPreviewFrame * (0.3 + i * 0.02)) % H);
      c.fillStyle = `rgba(255,255,255,${0.3 + (i % 4) * 0.15})`;
      c.beginPath(); c.arc(sx, sy, 0.8, 0, Math.PI * 2); c.fill();
    }
    // Draw mini ship centered
    c.save(); c.translate(W / 2, H / 2 + 5);
    const t = shipPreviewFrame;
    const flicker = 0.85 + 0.15 * Math.sin(t * 0.4);
    const flH = 22 * flicker;
    // Flame
    const fg1 = c.createRadialGradient(0, 26, 0, 0, 26, 14);
    fg1.addColorStop(0, 'rgba(255,200,50,0.95)'); fg1.addColorStop(1, 'rgba(255,50,0,0)');
    c.fillStyle = fg1;
    c.beginPath();
    c.moveTo(-7, 20); c.quadraticCurveTo(-10, 26 + flH * 0.6, 0, 26 + flH);
    c.quadraticCurveTo(10, 26 + flH * 0.6, 7, 20); c.closePath(); c.fill();
    // Body
    const bodyGrad = c.createLinearGradient(-10, -22, 10, -22);
    bodyGrad.addColorStop(0, '#0d3380'); bodyGrad.addColorStop(0.5, '#2a7fff'); bodyGrad.addColorStop(1, '#0d3380');
    c.fillStyle = bodyGrad;
    c.beginPath();
    c.moveTo(0, -24); c.bezierCurveTo(4,-20,10,-10,10,8); c.lineTo(10,13); c.lineTo(-10,13);
    c.lineTo(-10,8); c.bezierCurveTo(-10,-10,-4,-20,0,-24); c.closePath(); c.fill();
    // Cockpit
    const cg = c.createRadialGradient(-1, -10, 1, 0, -9, 5);
    cg.addColorStop(0, '#e0f8ff'); cg.addColorStop(1, '#1a6fff');
    c.fillStyle = cg;
    c.beginPath(); c.ellipse(0, -9, 4, 5.5, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    shipPreviewAnim = requestAnimationFrame(loop);
  }
  loop();
}

// Stop ship preview when game starts
function stopShipPreview() {
  if (shipPreviewAnim) { cancelAnimationFrame(shipPreviewAnim); shipPreviewAnim = null; }
}

// ── Pause / Resume ────────────────────────────────────────────
let isPaused = false;
function pauseGame() {
  if (!gameRunning) return;
  isPaused = true;
  gameRunning = false;
  cancelAnimationFrame(animId);
  pauseScreen.classList.remove('hidden');
}
function resumeGame() {
  pauseScreen.classList.add('hidden');
  settingsOverlay.classList.add('hidden');
  isPaused = false;
  gameRunning = true;
  requestAnimationFrame(gameLoop);
}
// P key or Escape to pause
window.addEventListener('keydown', e => {
  if ((e.code === 'KeyP' || e.code === 'Escape') && gameRunning) {
    e.preventDefault();
    pauseGame();
  } else if (e.code === 'Escape' && isPaused) {
    e.preventDefault();
    resumeGame();
  }
});

function showStartScreen() {
  stopShipPreview();
  gameRunning = false;
  isPaused = false;
  stopMusic();
  cancelAnimationFrame(animId);
  hideAllScreens();
  startScreen.classList.remove('hidden');
  hsStartEl.textContent = highScore;
  levelProgressBar.classList.add('hidden');
}

function startGame(startLevel) {
  stopShipPreview();
  ensureAudio();
  if (settings.musicOn) startMusic();

  const cfg = DIFFICULTIES[difficulty];
  score    = 0;
  lives    = cfg.lives;
  level    = startLevel || 1;
  frameCount    = 0;
  enemySpawnTimer = 0;
  enemySpawnInterval = cfg.spawnBase;
  bossSpawned       = false;
  levelTransitioning = false;
  fpsTimer   = 0; fpsFrames = 0;

  player      = createPlayer();
  bullets     = [];
  enemyBullets= [];
  enemies     = [];
  particles   = [];
  powerUps    = [];
  activePowerUps = {};
  powerUpSpawnTimer = 0;
  createStars();

  scoreEl.textContent  = '0';
  levelNumEl.textContent = level;
  updateLivesDisplay();
  hideAllScreens();
  showLevelBanner();
  levelProgressBar.classList.remove('hidden');
  updateLevelProgress();
  isPaused = false;

  gameRunning = true;
  cancelAnimationFrame(animId);
  requestAnimationFrame(gameLoop);
}

function endGame() {
  gameRunning = false;
  isPaused = false;
  cancelAnimationFrame(animId);
  levelProgressBar.classList.add('hidden');

  highScore = Math.max(score, highScore);
  localStorage.setItem('spaceShooterHigh', highScore);

  // Update persistent stats
  gameStats.gamesPlayed++;
  if (level > gameStats.bestLevel) gameStats.bestLevel = level;
  saveStats();

  finalScoreEl.textContent = score;
  highScoreEl.textContent  = highScore;
  finalLevelEl.textContent = level;
  hideAllScreens();
  gameOverScreen.classList.remove('hidden');
}

function showWinScreen() {
  gameRunning = false;
  cancelAnimationFrame(animId);
  highScore = Math.max(score, highScore);
  localStorage.setItem('spaceShooterHigh', highScore);
  levelProgressBar.classList.add('hidden');

  // Update persistent stats
  gameStats.gamesPlayed++;
  gameStats.bestLevel = 15;
  saveStats();

  document.getElementById('win-score').textContent = score;
  document.getElementById('win-hs').textContent    = highScore;
  hideAllScreens();
  winScreen.classList.remove('hidden');
  playSFX('levelup');
}

// Also update level number and spawn interval when level changes
function advanceToLevel(lvl) {
  level = lvl;
  levelNumEl.textContent = level;
  const cfg = DIFFICULTIES[difficulty];
  enemySpawnInterval = Math.max(cfg.spawnMin, cfg.spawnBase - (level - 1) * 6);
  enemySpawnTimer    = 0;
  bossSpawned        = false;
  enemies            = [];
  enemyBullets       = [];
  powerUps           = [];
  activePowerUps     = {};
  powerUpSpawnTimer  = 0;
  levelTransitioning = false;
  isPaused           = false;
  updateLevelProgress();
  showLevelBanner();
}

// next-level-btn triggers advanceToLevel
document.getElementById('next-level-btn').addEventListener('click', () => {
  hideAllScreens();
  advanceToLevel(level + 1);
  gameRunning = true;
  requestAnimationFrame(gameLoop);
});

// ── Init: show start screen ───────────────────────────────────
hsStartEl.textContent = highScore;
showStartScreen();
