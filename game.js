/* ============================================================================
   APEX VELOCITY v4.0 — CROSS-POLLINATED STUDIO-KILLER EDITION
   - Real Photorealistic Assets: Tokyo Glass Skyscrapers, Cheering F1 Crowds,
     Castles/Pagodas/Pyramids, Cinema VFX Fireball Explosions & Volumetric Clouds
   - 1st-Person Hypercar Cockpit (Rotating Carbon F1 Wheel, OLED, Wiper) & 3rd-Person
   - Real Analog Gauge Cluster (Tachometer, Boost PSI, Shift LEDs) + Real GAS Pedal
   - Phone Tilt / Gyroscope Steering, Fullscreen Mode & Installable PWA
   - Physics Collisions, 360° Spin-Outs, Tire Smoke, Tire Squeal & Fireball Crashes
   - 12 Non-Repeating Studio Human Broadcast & Team Radio Voices + V10 SFX
   ============================================================================ */
(() => {
  'use strict';

  const THREE = window.THREE;
  if (!THREE) {
    console.error('THREE.js failed to load.');
    return;
  }

  // ── DOM References ────────────────────────────────────────────────────────
  const canvas = document.getElementById('game-canvas');
  const lensCanvas = document.getElementById('lens-canvas');
  const lensCtx = lensCanvas.getContext('2d');
  const cockpitCanvas = document.getElementById('cockpit-canvas');
  const cockpitCtx = cockpitCanvas.getContext('2d');
  const gaugeCanvas = document.getElementById('gauge-canvas');
  const gaugeCtx = gaugeCanvas.getContext('2d');

  const hudPos = document.getElementById('hud-pos');
  const hudLap = document.getElementById('hud-lap');
  const hudDist = document.getElementById('hud-dist');
  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudWrecks = document.getElementById('hud-wrecks');
  const hudWrecksWrap = document.getElementById('hud-wrecks-wrap');
  const hudMissiles = document.getElementById('hud-missiles');
  const hudCourseName = document.getElementById('hud-course-name');
  const hudToast = document.getElementById('hud-toast');
  const startOverlay = document.getElementById('start-overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySub = document.getElementById('overlay-sub');
  const btnPlay = document.getElementById('btn-play');
  const btnCam = document.getElementById('btn-cam');
  const btnMenu = document.getElementById('btn-menu');
  const menuDrawer = document.getElementById('menu-drawer');
  const btnTilt = document.getElementById('btn-tilt');
  const btnAuto = document.getElementById('btn-auto');
  const btnRain = document.getElementById('btn-rain');
  const btnSfx = document.getElementById('btn-sfx');
  const btnVoice = document.getElementById('btn-voice');
  const btnFs = document.getElementById('btn-fs');
  const btnInstall = document.getElementById('btn-install');
  const radioBanner = document.getElementById('radio-banner');
  const radioSpeaker = document.getElementById('radio-speaker');
  const radioText = document.getElementById('radio-text');
  const wheelPad = document.getElementById('wheel-pad');
  const touchWheelImg = document.getElementById('touch-wheel-img');
  const weaponPad = document.getElementById('weapon-pad');

  // ── PWA Install Prompt & Fullscreen ───────────────────────────────────────
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnInstall) btnInstall.style.display = 'inline-block';
  });
  if (btnInstall) {
    btnInstall.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
      btnInstall.style.display = 'none';
    });
  }

  function toggleFullscreen() {
    const docEl = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
      else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
      btnFs.classList.add('active');
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      btnFs.classList.remove('active');
    }
  }
  btnFs.addEventListener('click', toggleFullscreen);

  // ── Renderer & Filmic Tone Mapping ────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 950);

  // ── Load Real Photorealistic Textures ─────────────────────────────────────
  const texLoader = new THREE.TextureLoader();
  function loadPhotoTex(url, isColor = true, repeatX = 1, repeatY = 1) {
    const t = texLoader.load(url);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  function loadSpriteTex(url) {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  const skyscraperPhotoTex = loadPhotoTex('./assets/skyscraper_glass.jpg', true, 1.0, 2.0);
  const crowdPhotoTex = loadPhotoTex('./assets/spectators_crowd.jpg', true, 1.0, 1.0);
  const carbonWeaveTex = loadPhotoTex('./assets/carbon_weave.jpg', true, 4, 4);
  const terrainAlpineTex = loadPhotoTex('./assets/terrain_alpine.jpg', true, 10, 26);
  const terrainDesertTex = loadPhotoTex('./assets/terrain_desert.jpg', true, 10, 26);
  const asphaltRealTex = loadPhotoTex('./assets/asphalt_real.jpg', true, 2, 24);
  const fireExplosionTex = loadSpriteTex('./assets/fire_explosion.png');
  const smokeCloudTex = loadSpriteTex('./assets/smoke_cloud.png');
  const playerCarTex = loadSpriteTex('./assets/car_player.png');
  const rivalCarTexList = [
    loadSpriteTex('./assets/car_rival_blue.png'),
    loadSpriteTex('./assets/car_rival_white.png'),
    loadSpriteTex('./assets/car_rival_orange.png'),
    loadSpriteTex('./assets/car_rival_green.png')
  ];
  const pineTexList = [
    loadSpriteTex('./assets/tree_pine_1.png'),
    loadSpriteTex('./assets/tree_pine_2.png'),
    loadSpriteTex('./assets/tree_pine_3.png')
  ];
  const roadsideFansTex = loadSpriteTex('./assets/spectators_roadside.png');
  const deathPlayerTex = loadSpriteTex('./assets/car_death_player.png');
  const raiderTexList = [
    loadSpriteTex('./assets/car_raider_1.png'),
    loadSpriteTex('./assets/car_raider_2.png'),
    loadSpriteTex('./assets/car_raider_3.png'),
    loadSpriteTex('./assets/car_raider_4.png')
  ];
  const skyTexList = [
    loadSpriteTex('./assets/sky_alpine.jpg'),
    loadSpriteTex('./assets/sky_gp.jpg'),
    loadSpriteTex('./assets/sky_tokyo.jpg'),
    loadSpriteTex('./assets/sky_wasteland.jpg')
  ];
  const cockpitImg = new Image();
  let cockpitImgReady = false;
  cockpitImg.onload = () => { cockpitImgReady = true; };
  cockpitImg.src = './assets/cockpit_interior_nowheel.png';
  const bigRaceWheelImg = new Image();
  let bigRaceWheelReady = false;
  bigRaceWheelImg.onload = () => { bigRaceWheelReady = true; };
  bigRaceWheelImg.src = './assets/steering_wheel_ui.png';
  const bigDeathWheelImg = new Image();
  let bigDeathWheelReady = false;
  bigDeathWheelImg.onload = () => { bigDeathWheelReady = true; };
  bigDeathWheelImg.src = './assets/wheel_big_death.png';
  const cockpitDeathImg = new Image();
  let cockpitDeathReady = false;
  cockpitDeathImg.onload = () => { cockpitDeathReady = true; };
  cockpitDeathImg.src = './assets/cockpit_death.png';

  // ── Course Definitions ────────────────────────────────────────────────────
  const COURSES = [
    {
      id: 0,
      name: 'ALPINE MOUNTAIN PASS',
      skyTop: '#2d68b8',
      skyMid: '#7cb4e8',
      skyHorizon: '#e8d8b8',
      fogColor: 0x9ab8cf,
      fogDensity: 0.0014,
      ambient: 0xd8e8ff,
      sunColor: 0xfff3d8,
      sunIntensity: 2.35,
      defaultRain: false,
      curveAmp1: 23, curveFreq1: 0.0052, curveAmp2: 12, curveFreq2: 0.0112,
      hillAmp1: 8.5, hillFreq1: 0.0068, hillAmp2: 3.6, hillFreq2: 0.0145,
      bankScale: 0.30,
      neonColors: [0xfff2cc, 0xffaa33, 0x66ccff]
    },
    {
      id: 1,
      name: 'GRAND PRIX CIRCUIT',
      skyTop: '#16284c',
      skyMid: '#485678',
      skyHorizon: '#e89658',
      fogColor: 0x3b445c,
      fogDensity: 0.0016,
      ambient: 0xb8c8e8,
      sunColor: 0xffc688,
      sunIntensity: 2.05,
      defaultRain: false,
      curveAmp1: 18, curveFreq1: 0.0048, curveAmp2: 9, curveFreq2: 0.0105,
      hillAmp1: 5.2, hillFreq1: 0.0064, hillAmp2: 2.2, hillFreq2: 0.0138,
      bankScale: 0.26,
      neonColors: [0xff4422, 0xffcc22, 0x33ccff]
    },
    {
      id: 2,
      name: 'TOKYO BAY EXPRESS',
      skyTop: '#040918',
      skyMid: '#0e1d3c',
      skyHorizon: '#1f2e52',
      fogColor: 0x0d1528,
      fogDensity: 0.0022,
      ambient: 0x7090c8,
      sunColor: 0x9ed4ff,
      sunIntensity: 1.75,
      defaultRain: true,
      curveAmp1: 20, curveFreq1: 0.0050, curveAmp2: 10, curveFreq2: 0.0110,
      hillAmp1: 5.6, hillFreq1: 0.0070, hillAmp2: 2.5, hillFreq2: 0.0150,
      bankScale: 0.28,
      neonColors: [0x00e8ff, 0xff2a9d, 0xff8c1a, 0x20ffaa, 0x9b5cff]
    },
    {
      id: 3,
      name: 'FURY WASTELAND',
      deathRace: true,
      skyTop: '#6b2a10',
      skyMid: '#b8501c',
      skyHorizon: '#e88b3a',
      fogColor: 0xa64e22,
      fogDensity: 0.0020,
      ambient: 0xffc088,
      sunColor: 0xff9438,
      sunIntensity: 2.55,
      defaultRain: false,
      curveAmp1: 21, curveFreq1: 0.0046, curveAmp2: 11, curveFreq2: 0.0102,
      hillAmp1: 7.4, hillFreq1: 0.0062, hillAmp2: 3.2, hillFreq2: 0.0132,
      bankScale: 0.26,
      neonColors: [0xff5500, 0xffaa00, 0xff2200]
    }
  ];

  // ── Track Spline Math (Continuous Sweeping Curves, Hills & Banking) ───────
  function evalTrackAbs(s, course) {
    const c = course;
    const x = c.curveAmp1 * Math.sin(s * c.curveFreq1) + c.curveAmp2 * Math.sin(s * c.curveFreq2 + 1.1);
    const dx = c.curveAmp1 * c.curveFreq1 * Math.cos(s * c.curveFreq1)
             + c.curveAmp2 * c.curveFreq2 * Math.cos(s * c.curveFreq2 + 1.1);
    const ddx = -c.curveAmp1 * c.curveFreq1 * c.curveFreq1 * Math.sin(s * c.curveFreq1)
              - c.curveAmp2 * c.curveFreq2 * c.curveFreq2 * Math.sin(s * c.curveFreq2 + 1.1);

    const y = c.hillAmp1 * Math.sin(s * c.hillFreq1 + 0.4) + c.hillAmp2 * Math.cos(s * c.hillFreq2);
    const dy = c.hillAmp1 * c.hillFreq1 * Math.cos(s * c.hillFreq1 + 0.4)
             - c.hillAmp2 * c.hillFreq2 * Math.sin(s * c.hillFreq2);

    const bank = Math.max(-0.18, Math.min(0.18, ddx * 220 * c.bankScale));
    return { x, y, dx, dy, ddx, bank };
  }

  let trackOrigin = { x: 0, y: 0, dx: 0, dy: 0, ddx: 0, bank: 0 };
  function updateTrackOrigin() {
    trackOrigin = evalTrackAbs(state.worldDist, COURSES[state.courseIdx]);
  }
  function getLocalTrack(ahead) {
    const p = evalTrackAbs(state.worldDist + ahead, COURSES[state.courseIdx]);
    const relX = (p.x - trackOrigin.x) - trackOrigin.dx * ahead;
    const relY = (p.y - trackOrigin.y) - trackOrigin.dy * ahead;
    return {
      x: relX,
      y: relY,
      z: -ahead,
      yaw: -Math.atan(p.dx - trackOrigin.dx),
      pitch: Math.atan(p.dy - trackOrigin.dy),
      bank: p.bank,
      ddx: p.ddx
    };
  }

  // ── Game State ────────────────────────────────────────────────────────────
  const RACE_DIST_M = 16093; // 10.00 miles (3 full laps)
  const TOTAL_LAPS = 3;
  const LAP_DIST_M = RACE_DIST_M / TOTAL_LAPS;
  const ROAD_W = 19.0;
  const HALF_ROAD = ROAD_W * 0.5;
  const LANE_MAX = HALF_ROAD - 2.2;

  const state = {
    running: false,
    finished: false,
    courseIdx: 0,
    camMode: 0,        // 0: 3rd-Person Chase, 1: 1st-Person Hypercar Cockpit
    tiltOn: false,
    tiltSteer: 0,
    wheelSteer: 0,
    autoGas: true,
    deathRace: false,
    wrecks: 0,
    missiles: 4,
    missileMax: 4,
    missileRegenTimer: 0,
    gunCooldown: 0,
    muzzleFlashTimer: 0,
    rainOn: true,
    sfxOn: true,
    voiceOn: true,
    speed: 0,          // m/s
    maxSpeed: 102,     // ~228 mph
    nitroSpeed: 130,   // ~290 mph
    rpm: 1800,
    boostPsi: 0,
    worldDist: 0,
    playerX: 0,
    playerVx: 0,
    steer: 0,
    spinAngle: 0,
    spinVel: 0,
    damageSmokeTimer: 0,
    camShake: 0,
    nitro: 100,
    boosting: false,
    drifting: false,
    score: 0,
    bestMph: 0,
    rank: 8,
    prevRank: 8,
    gear: 1,
    prevGear: 1,
    time: 0,
    wiperPhase: 0,
    radioTimer: 15,
    sceneryVoiceTimer: 26,
    finalLapCalled: false,
    lastVoiceTime: -10,
    recentVoices: [],
    toastTimer: 0,
    crowdCheer: 0,
    keys: { left: false, right: false, up: false, down: false, nitro: false }
  };

  // ── 12 Non-Repeating Human Broadcast & Pit Radio Voice Clips ──────────────
  const VOICE_CLIPS = {
    start:     { src: './audio/comm_start.mp3',     speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Five red lights... and lights out, away we go! Look at the spray kicking off those rear tires!"' },
    overtake:  { src: './audio/comm_overtake.mp3',  speaker: 'LIVE BOOTH • MARTIN',         teamRadio: false, caption: '"What a move! Late on the brakes into the sweeping bend, slicing right past on the wet line!"' },
    nitro:     { src: './audio/comm_nitro.mp3',     speaker: 'LIVE BOOTH • MARTIN',         teamRadio: false, caption: '"Full boost deployed! Blue flame spitting from the quad exhausts, rocketing past 200 MPH!"' },
    lead:      { src: './audio/comm_lead.mp3',      speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Through into first place! Clean air ahead — unbelievable car control over those crests!"' },
    radio:     { src: './audio/comm_radio.mp3',     speaker: 'TEAM RADIO • RACE ENGINEER',  teamRadio: true,  caption: '"Copy, track is clear ahead. Watch the standing water over the crest — push now, push now!"' },
    close:     { src: './audio/comm_close.mp3',     speaker: 'LIVE BOOTH • MARTIN',         teamRadio: false, caption: '"Wheel to wheel! Inches apart through the fast right-hander, water spray flying off the diffusers!"' },
    crash:     { src: './audio/comm_crash.mp3',     speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Oh, huge impact! Fireball off the barrier — he is trying to catch the spin on wet tires!"' },
    spinout:   { src: './audio/comm_spinout.mp3',   speaker: 'LIVE BOOTH • MARTIN',         teamRadio: false, caption: '"Whoa, sideways at 150 MPH! Thick tire smoke pouring off the rear slicks — what a save!"' },
    fog:       { src: './audio/comm_fog.mp3',       speaker: 'LIVE BOOTH • CHLOE',          teamRadio: false, caption: '"Visibility dropping fast as we plunge into the low valley fog bank! Headlights cutting the mist!"' },
    castle:    { src: './audio/comm_castle.mp3',    speaker: 'LIVE BOOTH • CHLOE',          teamRadio: false, caption: '"What a backdrop tonight — stone castles, glowing pagodas, and packed grandstands roaring!"' },
    lap_final:    { src: './audio/comm_lap_final.mp3',    speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Final stretch now, less than half a mile to the checkered flag! Empty the boost tank!"' },
    pit_tire:     { src: './audio/comm_pit_tire.mp3',     speaker: 'TEAM RADIO • RACE ENGINEER',  teamRadio: true,  caption: '"Box radio check. Rear tire temps are climbing, watch wheelspin exiting the hairpins. Keep it pinned!"' },
    apex_210:     { src: './audio/comm_apex_210.mp3',     speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Late on the brakes, kissing the apex at 210 MPH! Millimeter precision on that exit!"' },
    slipstream:   { src: './audio/comm_slipstream.mp3',   speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Tucked right into the slipstream now — look at that closing speed!"' },
    two_wide:     { src: './audio/comm_two_wide.mp3',     speaker: 'LIVE BOOTH • CHLOE & MARTIN', teamRadio: false, caption: '"Two wide through the high-speed sweepers, wheel to wheel! Pure racing cinema!"' },
    box_stay:     { src: './audio/comm_box_stay.mp3',     speaker: 'TEAM RADIO • RACE ENGINEER',  teamRadio: true,  caption: '"Box box? Negative, stay out! Your pace is mega, keep pushing full attack!"' },
    halfway:      { src: './audio/comm_halfway.mp3',      speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Halfway through this ten-mile endurance thriller and the tempo has not dropped!"' },
    fury_guns:    { src: './audio/comm_fury_guns.mp3',    speaker: 'WASTELAND SPOTTER',           teamRadio: true,  caption: '"Twin rotary miniguns are hot! Shred that armored convoy and clear the highway!"' },
    fury_missile: { src: './audio/comm_fury_missile.mp3', speaker: 'WASTELAND SPOTTER',           teamRadio: true,  caption: '"Warhead lock confirmed! Send it! Boom — nothing but scrap metal and smoke!"' },
    fury_ram:     { src: './audio/comm_fury_ram.mp3',     speaker: 'DEATH RACE LIVE',             teamRadio: false, caption: '"Massive armored ram! Sent that war-rig cartwheeling into a desert fireball!"' }
  };

  const voiceElements = {};
  let activeVoiceEl = null;
  let radioHideTimer = null;

  Object.keys(VOICE_CLIPS).forEach((k) => {
    const a = new Audio(VOICE_CLIPS[k].src);
    a.preload = 'auto';
    a.volume = 0.92;
    voiceElements[k] = a;
  });

  function showRadioBanner(meta, durationMs) {
    radioSpeaker.textContent = meta.speaker;
    radioText.textContent = meta.caption;
    radioBanner.classList.toggle('team-radio', !!meta.teamRadio);
    radioBanner.classList.add('show');
    if (radioHideTimer) clearTimeout(radioHideTimer);
    radioHideTimer = setTimeout(() => radioBanner.classList.remove('show'), durationMs || 7000);
  }

  function playVoice(key, force = false) {
    if (!state.voiceOn) return;
    const now = state.time;
    if (key !== 'start' && (now - state.lastVoiceTime < 4.5)) return;
    if (!force && (now - state.lastVoiceTime < 9.0)) return;
    if (activeVoiceEl && !activeVoiceEl.paused && key !== 'start') return;
    if (!force && state.recentVoices.includes(key)) return;

    const meta = VOICE_CLIPS[key];
    const el = voiceElements[key];
    if (!meta || !el) return;

    if (activeVoiceEl && !activeVoiceEl.paused) {
      activeVoiceEl.pause();
      activeVoiceEl.currentTime = 0;
    }

    state.recentVoices.push(key);
    if (state.recentVoices.length > 9) state.recentVoices.shift();

    if (meta.teamRadio) playRadioBeep(true);
    state.lastVoiceTime = now;
    activeVoiceEl = el;
    el.currentTime = 0;
    el.volume = meta.teamRadio ? 0.88 : 0.95;

    const durMs = (el.duration && isFinite(el.duration)) ? (el.duration * 1000 + 600) : 8000;
    showRadioBanner(meta, durMs);

    el.onended = () => {
      if (meta.teamRadio) playRadioBeep(false);
      radioBanner.classList.remove('show');
    };
    el.play().catch(() => {});
  }

  function playRandomVoice(pool, force = false) {
    const fresh = pool.filter((k) => !state.recentVoices.includes(k));
    const list = fresh.length ? fresh : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    playVoice(pick, force);
  }

  // ── Multi-Layer Web Audio Engine (V10 + Turbo + Crash Boom + Tire Squeal) ─
  let audioCtx = null;
  let audioReady = false;
  let masterGain, engOsc1, engOsc2, engOsc3, engSub, turboOsc, engFilter, engFormant2, engGain, turboGain, exhaustNoiseGain, exhaustNoiseFilter;
  let sprayGain, sprayFilter, screechGain, screechFilter, crowdGain, crowdFilter, rainGain;
  let tireRollGain, tireRollFilter, brakeGain, brakeFilter;
  let wasBoostingAudio = false;

  function makeWarmExhaustCurve() {
    const n = 512, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * 2.4 + 0.18 * x * x);
    }
    return curve;
  }

  function makeNoiseBuffer(ctx, seconds = 2.5, pink = true) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.055;
        b6 = w * 0.115926;
      } else {
        data[i] = w * 0.25;
      }
    }
    return buf;
  }

  function initAudio() {
    if (audioReady) {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = state.sfxOn ? 0.55 : 0.0;
      masterGain.connect(audioCtx.destination);

      // ── High-End Exotic V10 / Supercharged V8 Physical-Modeling Exhaust Synth ──
      const shaper = audioCtx.createWaveShaper();
      shaper.curve = makeWarmExhaustCurve();
      shaper.oversample = '2x';

      // Primary warm chesty exhaust lowpass + secondary carbon-airbox intake formant
      engFilter = audioCtx.createBiquadFilter();
      engFilter.type = 'lowpass'; engFilter.frequency.value = 460; engFilter.Q.value = 1.6;
      engFormant2 = audioCtx.createBiquadFilter();
      engFormant2.type = 'bandpass'; engFormant2.frequency.value = 620; engFormant2.Q.value = 2.4;

      engGain = audioCtx.createGain(); engGain.gain.value = 0.001;
      const formantGain = audioCtx.createGain(); formantGain.gain.value = 0.38;
      shaper.connect(engFilter);
      shaper.connect(engFormant2);
      engFilter.connect(engGain);
      engFormant2.connect(formantGain); formantGain.connect(engGain);
      engGain.connect(masterGain);

      // Custom V10 firing-order periodic wave (zero harsh 90s sawtooth buzz!)
      const real = new Float32Array([0, 0.9, 0.55, 0.35, 0.22, 0.38, 0.14, 0.08, 0.04]);
      const imag = new Float32Array(real.length);
      const v10Wave = audioCtx.createPeriodicWave(real, imag);

      engOsc1 = audioCtx.createOscillator(); engOsc1.setPeriodicWave(v10Wave); engOsc1.frequency.value = 64;
      engOsc2 = audioCtx.createOscillator(); engOsc2.type = 'triangle'; engOsc2.frequency.value = 128;
      engOsc3 = audioCtx.createOscillator(); engOsc3.type = 'sine'; engOsc3.frequency.value = 192;
      const o2Gain = audioCtx.createGain(); o2Gain.gain.value = 0.42;
      const o3Gain = audioCtx.createGain(); o3Gain.gain.value = 0.24;
      engOsc1.connect(shaper);
      engOsc2.connect(o2Gain); o2Gain.connect(shaper);
      engOsc3.connect(o3Gain); o3Gain.connect(shaper);

      engSub = audioCtx.createOscillator(); engSub.type = 'sine'; engSub.frequency.value = 32;
      const subGain = audioCtx.createGain(); subGain.gain.value = 0.72;
      engSub.connect(subGain); subGain.connect(engGain);

      // Smooth filtered turbocharger / V8 supercharger blower spool
      turboOsc = audioCtx.createOscillator(); turboOsc.type = 'sine'; turboOsc.frequency.value = 1150;
      const turboFilter = audioCtx.createBiquadFilter(); turboFilter.type = 'bandpass'; turboFilter.frequency.value = 2100; turboFilter.Q.value = 1.8;
      turboGain = audioCtx.createGain(); turboGain.gain.value = 0.001;
      turboOsc.connect(turboFilter); turboFilter.connect(turboGain); turboGain.connect(masterGain);

      engOsc1.start(); engOsc2.start(); engOsc3.start(); engSub.start(); turboOsc.start();

      const pinkBuf = makeNoiseBuffer(audioCtx, 3.0, true);
      const whiteBuf = makeNoiseBuffer(audioCtx, 2.0, false);

      // Continuous combustion exhaust air-roar layer (gives real organic mechanical grit!)
      const exhSrc = audioCtx.createBufferSource(); exhSrc.buffer = pinkBuf; exhSrc.loop = true;
      exhaustNoiseFilter = audioCtx.createBiquadFilter();
      exhaustNoiseFilter.type = 'bandpass'; exhaustNoiseFilter.frequency.value = 240; exhaustNoiseFilter.Q.value = 1.2;
      exhaustNoiseGain = audioCtx.createGain(); exhaustNoiseGain.gain.value = 0.001;
      exhSrc.connect(exhaustNoiseFilter); exhaustNoiseFilter.connect(exhaustNoiseGain); exhaustNoiseGain.connect(masterGain);
      exhSrc.start();

      const spraySrc = audioCtx.createBufferSource(); spraySrc.buffer = whiteBuf; spraySrc.loop = true;
      sprayFilter = audioCtx.createBiquadFilter(); sprayFilter.type = 'bandpass'; sprayFilter.frequency.value = 1850; sprayFilter.Q.value = 0.85;
      sprayGain = audioCtx.createGain(); sprayGain.gain.value = 0.001;
      spraySrc.connect(sprayFilter); sprayFilter.connect(sprayGain); sprayGain.connect(masterGain); spraySrc.start();

      const screechSrc = audioCtx.createBufferSource(); screechSrc.buffer = whiteBuf; screechSrc.loop = true;
      screechFilter = audioCtx.createBiquadFilter(); screechFilter.type = 'bandpass'; screechFilter.frequency.value = 2550; screechFilter.Q.value = 13.5;
      screechGain = audioCtx.createGain(); screechGain.gain.value = 0.0001;
      screechSrc.connect(screechFilter); screechFilter.connect(screechGain); screechGain.connect(masterGain); screechSrc.start();

      const crowdSrc = audioCtx.createBufferSource(); crowdSrc.buffer = pinkBuf; crowdSrc.loop = true;
      crowdFilter = audioCtx.createBiquadFilter(); crowdFilter.type = 'bandpass'; crowdFilter.frequency.value = 640; crowdFilter.Q.value = 1.4;
      crowdGain = audioCtx.createGain(); crowdGain.gain.value = 0.001;
      crowdSrc.connect(crowdFilter); crowdFilter.connect(crowdGain); crowdGain.connect(masterGain); crowdSrc.start();

      const rainSrc = audioCtx.createBufferSource(); rainSrc.buffer = pinkBuf; rainSrc.loop = true;
      const rainFilter = audioCtx.createBiquadFilter(); rainFilter.type = 'highpass'; rainFilter.frequency.value = 1100;
      rainGain = audioCtx.createGain(); rainGain.gain.value = 0.001;
      rainSrc.connect(rainFilter); rainFilter.connect(rainGain); rainGain.connect(masterGain); rainSrc.start();

      // Continuous real rubber-on-asphalt tire rolling hum
      const rollSrc = audioCtx.createBufferSource(); rollSrc.buffer = pinkBuf; rollSrc.loop = true;
      tireRollFilter = audioCtx.createBiquadFilter(); tireRollFilter.type = 'bandpass'; tireRollFilter.frequency.value = 160; tireRollFilter.Q.value = 0.9;
      tireRollGain = audioCtx.createGain(); tireRollGain.gain.value = 0.001;
      rollSrc.connect(tireRollFilter); tireRollFilter.connect(tireRollGain); tireRollGain.connect(masterGain); rollSrc.start();

      // Carbon-ceramic brake squeal & hard deceleration ABS scrub
      const brkSrc = audioCtx.createBufferSource(); brkSrc.buffer = whiteBuf; brkSrc.loop = true;
      brakeFilter = audioCtx.createBiquadFilter(); brakeFilter.type = 'bandpass'; brakeFilter.frequency.value = 3450; brakeFilter.Q.value = 16.0;
      brakeGain = audioCtx.createGain(); brakeGain.gain.value = 0.0001;
      brkSrc.connect(brakeFilter); brakeFilter.connect(brakeGain); brakeGain.connect(masterGain); brkSrc.start();

      audioReady = true;
    } catch (_) {}
  }

  function playRadioBeep(isStart) {
    if (!audioReady || !audioCtx || !state.sfxOn) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isStart ? 1580 : 1220, t);
    if (isStart) osc.frequency.setValueAtTime(1920, t + 0.055);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g); g.connect(masterGain); osc.start(t); osc.stop(t + 0.13);
  }

  function playShiftPop() {
    if (!audioReady || !audioCtx || !state.sfxOn) return;
    const t = audioCtx.currentTime;
    // Crisp dual-clutch exhaust backfire pop + overrun crackle
    const sub = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, t);
    sub.frequency.exponentialRampToValueAtTime(38, t + 0.085);
    sg.gain.setValueAtTime(0.28, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    sub.connect(sg); sg.connect(masterGain); sub.start(t); sub.stop(t + 0.1);

    const crack = audioCtx.createBufferSource();
    crack.buffer = makeNoiseBuffer(audioCtx, 0.12, false);
    const cf = audioCtx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 920; cf.Q.value = 1.8;
    const cg = audioCtx.createGain();
    cg.gain.setValueAtTime(0.26, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    crack.connect(cf); cf.connect(cg); cg.connect(masterGain);
    crack.start(t); crack.stop(t + 0.1);
  }

  function playTurboBlowOff() {
    if (!audioReady || !audioCtx || !state.sfxOn) return;
    const t = audioCtx.currentTime;
    // Authentic turbo wastegate / BOV flutter ("pssshhh-tu-tu-tu")
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer(audioCtx, 0.36, false);
    const flt = audioCtx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(3200, t);
    flt.frequency.exponentialRampToValueAtTime(1150, t + 0.32);
    flt.Q.value = 4.2;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.03);
    g.gain.setValueAtTime(0.08, t + 0.10);
    g.gain.setValueAtTime(0.16, t + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    src.connect(flt); flt.connect(g); g.connect(masterGain);
    src.start(t); src.stop(t + 0.35);
  }

  function playCrashExplosionSfx() {
    if (!audioReady || !audioCtx || !state.sfxOn) return;
    const t = audioCtx.currentTime;
    // Deep cinematic explosion sub-boom
    const sub = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.65);
    sg.gain.setValueAtTime(0.75, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    sub.connect(sg); sg.connect(masterGain); sub.start(t); sub.stop(t + 0.75);

    // Metallic crunch + roaring fireball noise burst
    const nSrc = audioCtx.createBufferSource();
    nSrc.buffer = makeNoiseBuffer(audioCtx, 0.9, true);
    const nf = audioCtx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.setValueAtTime(2400, t);
    nf.frequency.exponentialRampToValueAtTime(180, t + 0.8);
    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(0.85, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    nSrc.connect(nf); nf.connect(ng); ng.connect(masterGain);
    nSrc.start(t); nSrc.stop(t + 0.88);
  }

  function playPassWhoosh(panVal) {
    if (!audioReady || !audioCtx || !state.sfxOn) return;
    const t = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer(audioCtx, 0.55, false);
    const f = audioCtx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.setValueAtTime(1350, t); f.frequency.exponentialRampToValueAtTime(240, t + 0.42); f.Q.value = 1.6;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.34, t + 0.09); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    if (audioCtx.createStereoPanner) {
      const pan = audioCtx.createStereoPanner(); pan.pan.value = Math.max(-0.9, Math.min(0.9, panVal));
      src.connect(f); f.connect(g); g.connect(pan); pan.connect(masterGain);
    } else {
      src.connect(f); f.connect(g); g.connect(masterGain);
    }
    src.start(t); src.stop(t + 0.48);
  }

  function updateAudio(dt) {
    const mph = state.speed * 2.23694;
    const gearRanges = [0, 44, 82, 124, 168, 214, 300];
    let g = 1;
    for (let i = 1; i < gearRanges.length; i++) {
      if (mph >= gearRanges[i - 1]) g = i;
    }
    state.gear = g;
    if (state.gear !== state.prevGear) {
      if (state.gear > state.prevGear) playShiftPop();
      state.prevGear = state.gear;
    }

    const gMin = gearRanges[g - 1], gMax = gearRanges[g];
    const rpmFrac = Math.max(0.16, Math.min(1.0, (mph - gMin) / Math.max(18, gMax - gMin)));
    state.rpm = Math.round(1600 + rpmFrac * 7200 + (state.boosting ? 450 : 0));
    state.boostPsi = Math.max(0, Math.min(30, (rpmFrac * 18) + (state.boosting ? 12 : 0)));

    if (!audioReady || !audioCtx) return;
    const t = audioCtx.currentTime;
    const active = state.running && state.sfxOn;
    masterGain.gain.setTargetAtTime(active ? 0.52 : 0.0, t, 0.08);
    if (!active) return;

    // Trigger turbo blow-off valve flutter when lifting off Nitro boost!
    if (wasBoostingAudio && !state.boosting && state.speed > 45) playTurboBlowOff();
    wasBoostingAudio = state.boosting;

    // Deep snarling V8 in Fury Wasteland vs screaming exotic V10 on circuits
    const pitchMult = state.deathRace ? 0.68 : 1.0;
    const baseFreq = (48 + rpmFrac * 124 + (state.boosting ? 26 : 0)) * pitchMult;
    engOsc1.frequency.setTargetAtTime(baseFreq, t, 0.045);
    engOsc2.frequency.setTargetAtTime(baseFreq * (state.deathRace ? 1.50 : 2.005), t, 0.045);
    engOsc3.frequency.setTargetAtTime(baseFreq * (state.deathRace ? 2.50 : 2.995), t, 0.045);
    engSub.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.045);
    engFilter.frequency.setTargetAtTime(260 + rpmFrac * 1250 + (state.boosting ? 680 : 0), t, 0.055);
    engFormant2.frequency.setTargetAtTime(480 + rpmFrac * 920 + (state.boosting ? 360 : 0), t, 0.06);
    engGain.gain.setTargetAtTime(0.14 + rpmFrac * 0.15 + (state.boosting ? 0.07 : 0), t, 0.05);

    // Organic combustion exhaust roar scales with RPM & throttle
    exhaustNoiseFilter.frequency.setTargetAtTime(180 + rpmFrac * 520 + (state.boosting ? 240 : 0), t, 0.06);
    exhaustNoiseGain.gain.setTargetAtTime(0.11 + rpmFrac * 0.18 + (state.boosting ? 0.10 : 0), t, 0.06);

    // Supercharger whine (louder in Fury Wasteland) / Twin-turbo spool
    turboOsc.frequency.setTargetAtTime(920 + rpmFrac * 1950 + (state.boosting ? 720 : 0), t, 0.06);
    turboGain.gain.setTargetAtTime((rpmFrac > 0.48 || state.boosting || state.deathRace) ? (state.deathRace ? 0.048 : 0.028) : 0.003, t, 0.07);

    const speedFrac = Math.min(1, state.speed / 100);
    sprayGain.gain.setTargetAtTime(speedFrac * 0.15 * (state.rainOn ? 1.45 : 0.5), t, 0.08);
    sprayFilter.frequency.setTargetAtTime(1200 + speedFrac * 1800, t, 0.08);

    // Fierce tire squeal on hard braking, hard cornering, or spin-out!
    const slip = (state.keys.down && state.speed > 26 ? 0.85 : 0)
               + Math.abs(state.steer) * speedFrac * 0.9
               + Math.min(1.0, Math.abs(state.spinVel) * 0.35);
    state.drifting = slip > 0.58 && state.speed > 24;
    const screechAmt = state.drifting ? Math.min(0.22, (slip - 0.45) * 0.24) : 0.0001;
    screechGain.gain.setTargetAtTime(screechAmt, t, 0.04);
    screechFilter.frequency.setTargetAtTime(2200 + Math.sin(state.time * 22) * 210, t, 0.04);

    // Real tire rolling hum scales with speed + extra rumble near edge kerbs
    const onCurb = Math.abs(state.playerX) > LANE_MAX - 1.4;
    tireRollGain.gain.setTargetAtTime(speedFrac * (onCurb ? 0.34 : 0.16), t, 0.06);
    tireRollFilter.frequency.setTargetAtTime(110 + speedFrac * 240 + (onCurb ? 95 : 0), t, 0.06);

    // Carbon-ceramic braking squeal when braking from speed!
    const brakingHard = state.keys.down && state.speed > 18;
    brakeGain.gain.setTargetAtTime(brakingHard ? Math.min(0.16, speedFrac * 0.18) : 0.0001, t, 0.04);
    brakeFilter.frequency.setTargetAtTime(3200 + speedFrac * 900 + Math.sin(state.time * 28) * 140, t, 0.04);

    state.crowdCheer = Math.max(0, state.crowdCheer - dt * 0.35);
    const baseCrowd = state.courseIdx === 1 ? 0.11 : (state.courseIdx === 0 ? 0.045 : 0.02);
    crowdGain.gain.setTargetAtTime(baseCrowd + state.crowdCheer * 0.18, t, 0.15);
    crowdFilter.frequency.setTargetAtTime(560 + state.crowdCheer * 480, t, 0.15);
    rainGain.gain.setTargetAtTime(state.rainOn ? 0.065 : 0.0001, t, 0.18);
  }

  // ── PMREM Environment & Wet Road PBR Textures ─────────────────────────────
  let pmremGen = null;
  try { pmremGen = new THREE.PMREMGenerator(renderer); } catch (_) { pmremGen = null; }
  let envRT = null;

  function buildCourseEnvMap(course) {
    const envScene = new THREE.Scene();
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512; skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, course.skyTop);
    grad.addColorStop(0.45, course.skyMid);
    grad.addColorStop(0.62, course.skyHorizon);
    grad.addColorStop(1.0, '#070912');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    course.neonColors.forEach((hex, idx) => {
      ctx.fillStyle = '#' + hex.toString(16).padStart(6, '0');
      ctx.globalAlpha = 0.85;
      ctx.fillRect(30 + idx * 96, 95, 42, 16);
    });
    ctx.globalAlpha = 1.0;
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 28, 18), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));
    if (pmremGen) {
      try {
        if (envRT) envRT.dispose();
        envRT = pmremGen.fromScene(envScene, 0.03);
        scene.environment = envRT.texture;
      } catch (_) {}
    }
  }

  function makeSoftRadialTex(innerColor, outerColor) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, innerColor); g.addColorStop(0.42, outerColor); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const redHaloTex = makeSoftRadialTex('rgba(255,40,30,0.95)', 'rgba(255,20,10,0.28)');
  const flashTex = makeSoftRadialTex('rgba(255,255,255,1.0)', 'rgba(190,230,255,0.4)');

  function makeWetRoadTextures() {
    const W = 512, H = 512;
    const albC = document.createElement('canvas'); albC.width = W; albC.height = H;
    const aCtx = albC.getContext('2d');
    const rghC = document.createElement('canvas'); rghC.width = W; rghC.height = H;
    const rCtx = rghC.getContext('2d');
    const nrmC = document.createElement('canvas'); nrmC.width = W; nrmC.height = H;
    const nCtx = nrmC.getContext('2d');

    aCtx.fillStyle = '#141720'; aCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = 'rgb(72,72,72)'; rCtx.fillRect(0, 0, W, H);

    // Longitudinal tire-polished wet lanes
    [0.22, 0.34, 0.44, 0.56, 0.66, 0.78].forEach((lx) => {
      const gA = aCtx.createLinearGradient(lx * W - 36, 0, lx * W + 36, 0);
      gA.addColorStop(0, 'rgba(8,10,16,0)'); gA.addColorStop(0.5, 'rgba(6,8,14,0.48)'); gA.addColorStop(1, 'rgba(8,10,16,0)');
      aCtx.fillStyle = gA; aCtx.fillRect(lx * W - 36, 0, 72, H);
      const gR = rCtx.createLinearGradient(lx * W - 38, 0, lx * W + 38, 0);
      gR.addColorStop(0, 'rgba(20,20,20,0)'); gR.addColorStop(0.5, 'rgba(12,12,12,0.88)'); gR.addColorStop(1, 'rgba(20,20,20,0)');
      rCtx.fillStyle = gR; rCtx.fillRect(lx * W - 38, 0, 76, H);
    });

    // Glossy standing-water puddles
    for (let i = 0; i < 28; i++) {
      const px = (Math.sin(i * 19.7) * 0.5 + 0.5) * W;
      const py = (Math.cos(i * 31.3) * 0.5 + 0.5) * H;
      const rx = 55 + (i % 5) * 28, ry = 90 + (i % 4) * 55;
      const gP = rCtx.createRadialGradient(px, py, 6, px, py, ry);
      gP.addColorStop(0, 'rgba(8,8,8,0.95)'); gP.addColorStop(0.65, 'rgba(14,14,14,0.75)'); gP.addColorStop(1, 'rgba(72,72,72,0)');
      rCtx.save(); rCtx.translate(px, py); rCtx.scale(rx / ry, 1); rCtx.beginPath(); rCtx.arc(0, 0, ry, 0, Math.PI * 2); rCtx.fillStyle = gP; rCtx.fill(); rCtx.restore();
    }

    // Road boundary lines & 3-lane markers
    aCtx.fillStyle = 'rgba(235,244,255,0.85)'; aCtx.fillRect(34, 0, 12, H); aCtx.fillRect(W - 46, 0, 12, H);
    aCtx.fillStyle = 'rgba(235,244,255,0.72)';
    for (let y = 20; y < H; y += 128) { aCtx.fillRect(W * 0.34 - 5, y, 10, 62); aCtx.fillRect(W * 0.66 - 5, y, 10, 62); }
    aCtx.fillStyle = 'rgba(255,175,65,0.62)';
    for (let y = 16; y < H; y += 128) { aCtx.fillRect(W * 0.5 - 6, y, 4, 72); aCtx.fillRect(W * 0.5 + 2, y, 4, 72); }

    nCtx.fillStyle = 'rgb(128,128,255)'; nCtx.fillRect(0, 0, W, H);
    for (let i = 0; i < 600; i++) {
      const v = Math.random() > 0.5 ? 142 : 114;
      nCtx.fillStyle = `rgba(${v},128,255,0.22)`;
      nCtx.fillRect(Math.random() * W, Math.random() * H, 2.5, 40 + Math.random() * 65);
    }

    const wrap = (c, isColor) => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    return { map: wrap(albC, true), roughnessMap: wrap(rghC, false), normalMap: wrap(nrmC, false) };
  }

  function makeSponsorTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090e1c'; ctx.fillRect(0, 0, 1024, 128);
    [
      { bg: '#e62820', txt: 'APEX GP LIVE', fg: '#ffffff' },
      { bg: '#0c162c', txt: 'MOONSKAI MOTORSPORT', fg: '#4ceeff' },
      { bg: '#ff9618', txt: 'TURBO HYBRID V10', fg: '#110a04' },
      { bg: '#10243d', txt: 'FULL SEND • LIVE TV', fg: '#ffe066' }
    ].forEach((it, i) => {
      const x = i * 256;
      ctx.fillStyle = it.bg; ctx.fillRect(x + 4, 12, 248, 104);
      ctx.fillStyle = it.fg; ctx.font = '900 22px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(it.txt, x + 128, 64);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
    return t;
  }
  const sponsorTex = makeSponsorTex();

  function makeCanyonRockTex() {
    const W = 512, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const bands = ['#6d3625', '#874630', '#582a1e', '#9c563a', '#4a241a', '#7c3f2b', '#a86442'];
    for (let y = 0; y < H; y += 8) {
      ctx.fillStyle = bands[Math.floor(Math.abs(Math.sin(y * 0.045) * 17)) % bands.length];
      ctx.fillRect(0, y, W, 10);
    }
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(20,8,4,0.22)' : 'rgba(255,180,120,0.10)';
      ctx.fillRect(Math.random() * W, Math.random() * H, 4 + Math.random() * 48, 2 + Math.random() * 5);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
    return t;
  }
  const canyonRockTex = makeCanyonRockTex();

  function makePineTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 384;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3b2618'; ctx.fillRect(118, 250, 20, 134);
    for (let tier = 0; tier < 18; tier++) {
      const y = 26 + tier * 16, spread = 14 + tier * 6.4;
      for (let n = 0; n < 24; n++) {
        const frac = (n / 23) * 2 - 1;
        const bx = 128 + frac * spread, by = y + Math.abs(frac) * 14 + Math.sin(tier * 5 + n * 2.1) * 4;
        ctx.strokeStyle = frac > 0.25 ? '#35502d' : (frac < -0.25 ? '#152516' : '#223820');
        ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(128, y - 4); ctx.lineTo(bx, by + 8); ctx.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const pineTex = makePineTex();

  function makeCurbTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 512;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 === 0 ? '#d82824' : '#e8edf5'; ctx.fillRect(0, i * 64, 128, 64); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const curbTex = makeCurbTex();

  // ── Lighting & Sky Dome ───────────────────────────────────────────────────
  const ambientLight = new THREE.HemisphereLight(0x88b4ff, 0x1a1e30, 1.05);
  scene.add(ambientLight);
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.0);
  sunLight.position.set(45, 70, -60);
  scene.add(sunLight);

  const poolLightL = new THREE.PointLight(0x00e8ff, 12, 52, 1.6);
  const poolLightR = new THREE.PointLight(0xff2a9d, 12, 52, 1.6);
  const explosionLight = new THREE.PointLight(0xff7722, 0, 45, 1.4);
  scene.add(poolLightL, poolLightR, explosionLight);

  let skyMesh = null;
  let skyCapMesh = null;
  function buildSkyDome(course) {
    if (skyMesh) { scene.remove(skyMesh); skyMesh.geometry.dispose(); skyMesh.material.dispose(); }
    if (skyCapMesh) { scene.remove(skyCapMesh); skyCapMesh.geometry.dispose(); skyCapMesh.material.dispose(); }
    const skyTex = skyTexList[course.id] || skyTexList[0];
    skyTex.wrapS = THREE.MirroredRepeatWrapping;
    skyTex.repeat.set(2, 1);
    const cylGeo = new THREE.CylinderGeometry(420, 420, 280, 48, 1, true);
    const cylMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    skyMesh = new THREE.Mesh(cylGeo, cylMat);
    skyMesh.position.y = 88;
    skyMesh.rotation.y = Math.PI * 0.5;
    scene.add(skyMesh);

    const capGeo = new THREE.CircleGeometry(430, 32);
    const capMat = new THREE.MeshBasicMaterial({ color: course.skyTop, side: THREE.DoubleSide, fog: false });
    skyCapMesh = new THREE.Mesh(capGeo, capMat);
    skyCapMesh.rotation.x = Math.PI / 2;
    skyCapMesh.position.y = 224;
    scene.add(skyCapMesh);
  }

  // ── Curved & Hilly Wet Mirror Road Ribbons ────────────────────────────────
  const ROAD_SLICES = 72;
  const ROAD_Z_NEAR = 24;
  const ROAD_Z_FAR = -336;
  const ROAD_LEN = ROAD_Z_NEAR - ROAD_Z_FAR;

  const roadTex = makeWetRoadTextures();
  roadTex.map.repeat.set(1, 22); roadTex.roughnessMap.repeat.set(1, 22); roadTex.normalMap.repeat.set(1, 22);

  function createRibbonMesh(slices, mat) {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array((slices + 1) * 2 * 3);
    const norms = new Float32Array((slices + 1) * 2 * 3);
    const uvs = new Float32Array((slices + 1) * 2 * 2);
    const indices = [];
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      norms[i * 6 + 1] = 1; norms[i * 6 + 4] = 1;
      uvs[i * 4 + 0] = 0; uvs[i * 4 + 1] = t;
      uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = t;
      if (i < slices) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c); // Upward-facing winding
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return mesh;
  }

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltRealTex, roughnessMap: roadTex.roughnessMap, normalMap: roadTex.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32), roughness: 0.58, metalness: 0.14, envMapIntensity: 1.5, side: THREE.DoubleSide
  });
  const roadMesh = createRibbonMesh(ROAD_SLICES, roadMat);
  scene.add(roadMesh);

  function makeReflectionStreakTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ['#00e8ff', '#ff2a9d', '#ff9824', '#40a8ff', '#ff3070', '#00e8ff'].forEach((col, i) => {
      const x = 35 + i * 88;
      const g = ctx.createLinearGradient(x - 36, 0, x + 36, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.globalAlpha = 0.24; ctx.fillRect(x - 36, 0, 72, 512);
    });
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < 512; y += 6) { ctx.fillStyle = `rgba(0,0,0,${0.18 + Math.random() * 0.26})`; ctx.fillRect(0, y, 512, 2.5); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 14);
    return t;
  }
  const reflTex = makeReflectionStreakTex();
  const reflMat = new THREE.MeshBasicMaterial({ map: reflTex, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const reflMesh = createRibbonMesh(ROAD_SLICES, reflMat);
  scene.add(reflMesh);

  curbTex.repeat.set(1, 46);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.28, metalness: 0.14, side: THREE.DoubleSide });
  const curbL = createRibbonMesh(ROAD_SLICES, curbMat);
  const curbR = createRibbonMesh(ROAD_SLICES, curbMat);
  function makeTerrainGrassTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4e6e32'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const shade = 65 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${Math.floor(shade*0.72)}, ${shade}, ${Math.floor(shade*0.42)})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(16, 36);
    return t;
  }
  const grassTex = makeTerrainGrassTex();
  const groundMat = new THREE.MeshStandardMaterial({
    map: terrainAlpineTex, color: 0xffffff, emissive: 0x10140c, emissiveIntensity: 0.18,
    roughness: 0.94, metalness: 0.01, side: THREE.DoubleSide
  });
  const shoulderL = createRibbonMesh(ROAD_SLICES, groundMat);
  const shoulderR = createRibbonMesh(ROAD_SLICES, groundMat);
  const wallBaseMat = new THREE.MeshStandardMaterial({
    color: 0xaab4c2, emissive: 0x222834, emissiveIntensity: 0.4,
    roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide
  });
  const glassBarrierMat = new THREE.MeshStandardMaterial({
    color: 0x72c8ff, roughness: 0.05, metalness: 0.15,
    transparent: true, opacity: 0.34, envMapIntensity: 2.8, side: THREE.DoubleSide
  });
  const barrierBaseL = createRibbonMesh(ROAD_SLICES, wallBaseMat);
  const barrierBaseR = createRibbonMesh(ROAD_SLICES, wallBaseMat);
  const barrierGlassL = createRibbonMesh(ROAD_SLICES, glassBarrierMat);
  const barrierGlassR = createRibbonMesh(ROAD_SLICES, glassBarrierMat);
  scene.add(curbL, curbR, shoulderL, shoulderR, barrierBaseL, barrierBaseR, barrierGlassL, barrierGlassR);

  function updateCurvedRoadRibbons() {
    const rPos = roadMesh.geometry.attributes.position;
    const fPos = reflMesh.geometry.attributes.position;
    const cLPos = curbL.geometry.attributes.position;
    const cRPos = curbR.geometry.attributes.position;
    const sLPos = shoulderL.geometry.attributes.position;
    const sRPos = shoulderR.geometry.attributes.position;
    const bBL = barrierBaseL.geometry.attributes.position;
    const bBR = barrierBaseR.geometry.attributes.position;
    const bGL = barrierGlassL.geometry.attributes.position;
    const bGR = barrierGlassR.geometry.attributes.position;

    for (let i = 0; i <= ROAD_SLICES; i++) {
      const t = i / ROAD_SLICES;
      const z = ROAD_Z_NEAR - t * ROAD_LEN;
      const tr = getLocalTrack(-z);
      const cb = Math.cos(tr.bank), sb = Math.sin(tr.bank);
      const setH = (attr, offL, offR, yOff) => {
        const idx = i * 2;
        attr.setXYZ(idx,     tr.x + offL * cb, tr.y + yOff + offL * sb, z);
        attr.setXYZ(idx + 1, tr.x + offR * cb, tr.y + yOff + offR * sb, z);
      };
      const setV = (attr, offX, yBot, yTop) => {
        const idx = i * 2;
        const bx = tr.x + offX * cb, by = tr.y + offX * sb;
        attr.setXYZ(idx, bx, by + yBot, z);
        attr.setXYZ(idx + 1, bx, by + yTop, z);
      };

      setH(rPos, -HALF_ROAD, HALF_ROAD, 0);
      setH(fPos, -HALF_ROAD * 0.96, HALF_ROAD * 0.96, 0.03);
      setH(cLPos, -HALF_ROAD - 1.35, -HALF_ROAD + 0.05, 0.06);
      setH(cRPos, HALF_ROAD - 0.05, HALF_ROAD + 1.35, 0.06);
      setH(sLPos, -HALF_ROAD - 160, -HALF_ROAD - 1.25, -0.15);
      setH(sRPos, HALF_ROAD + 1.25, HALF_ROAD + 160, -0.15);

      const wallX = HALF_ROAD + 1.45;
      setV(bBL, -wallX, -0.1, 0.72); setV(bBR, wallX, -0.1, 0.72);
      setV(bGL, -wallX, 0.72, 1.12); setV(bGR, wallX, 0.72, 1.12);
    }

    [rPos, fPos, cLPos, cRPos, sLPos, sRPos, bBL, bBR, bGL, bGR].forEach((a) => { a.needsUpdate = true; });
    roadMesh.geometry.computeVertexNormals();

    const vScroll = (state.worldDist / 16.0) % 1;
    roadTex.map.offset.y = -vScroll;
    roadTex.roughnessMap.offset.y = -vScroll;
    roadTex.normalMap.offset.y = -vScroll;
    reflTex.offset.y = -vScroll * 0.65;
    curbTex.offset.y = -(state.worldDist / 7.8) % 1;
    grassTex.offset.y = -(state.worldDist / 10.0) % 1;
  }

  // ── Ultra-Sporty Widebody Hypercar (Woven Carbon + Physical Glass) ────────
  const sharedCarbonMat = new THREE.MeshStandardMaterial({
    map: carbonWeaveTex,
    color: 0x3a4250,
    metalness: 0.45,
    roughness: 0.28
  });

  // ── 100% Real Sculpted 3D Photorealistic Hypercars & Armored War-Rigs ─────
  function makeCarLiveryTex(paintHex, accentHex, raceNum, sponsor, isDeath) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    const hexStr = (h) => '#' + (h & 0xffffff).toString(16).padStart(6, '0');
    const baseCol = hexStr(paintHex);
    const accCol = hexStr(accentHex);

    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    if (isDeath) {
      grad.addColorStop(0, '#2a2724');
      grad.addColorStop(0.5, baseCol);
      grad.addColorStop(1, '#1c1917');
    } else {
      grad.addColorStop(0, baseCol);
      grad.addColorStop(0.48, baseCol);
      grad.addColorStop(1, '#11151e');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    if (isDeath) {
      for (let i = 0; i < 420; i++) {
        const rx = Math.random() * 1024, ry = Math.random() * 1024, rr = 12 + Math.random() * 48;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 62, 22, 0.16)' : (i % 3 === 1 ? 'rgba(18, 16, 15, 0.22)' : 'rgba(165, 118, 62, 0.10)');
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(10, 9, 8, 0.85)';
      ctx.lineWidth = 4;
      for (let y = 128; y < 1024; y += 160) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
      }
      for (let x = 128; x < 1024; x += 128) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(215, 205, 190, 0.72)';
      for (let y = 128; y < 1024; y += 160) {
        for (let x = 18; x < 1024; x += 28) {
          ctx.beginPath(); ctx.arc(x, y - 9, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y + 9, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(20, 20, 22, 0.82)';
      ctx.fillRect(190, 0, 132, 1024);
      const drawHazardBand = (bx, by, bw, bh) => {
        ctx.save();
        ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
        ctx.fillStyle = '#d99a1e';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#141414';
        for (let s = -bh; s < bw + bh; s += 38) {
          ctx.beginPath();
          ctx.moveTo(bx + s, by); ctx.lineTo(bx + s + 19, by);
          ctx.lineTo(bx + s + 19 - bh * 0.7, by + bh); ctx.lineTo(bx + s - bh * 0.7, by + bh);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      };
      drawHazardBand(30, 145, 452, 56);
      drawHazardBand(30, 815, 452, 52);
      drawHazardBand(525, 620, 485, 64);

      ctx.fillStyle = '#f0dec0';
      ctx.font = '900 108px Impact, Arial Black, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(raceNum, 256, 460);
      ctx.fillText(raceNum, 768, 390);
      ctx.fillStyle = '#e89b24';
      ctx.font = '900 44px Impact, Arial Black, sans-serif';
      ctx.fillText('INTERCEPTOR', 768, 535);
      ctx.strokeStyle = 'rgba(230, 225, 215, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 65; i++) {
        const sx = Math.random() * 1024, sy = Math.random() * 1024;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (Math.random() - 0.5) * 90, sy + (Math.random() - 0.5) * 35); ctx.stroke();
      }
    } else {
      const gloss = ctx.createLinearGradient(0, 0, 512, 1024);
      gloss.addColorStop(0, 'rgba(255,255,255,0.14)');
      gloss.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, 1024, 1024);

      ctx.fillStyle = '#151820';
      ctx.fillRect(172, 110, 168, 290);
      ctx.fillRect(160, 620, 192, 310);
      ctx.strokeStyle = 'rgba(130, 145, 168, 0.22)';
      ctx.lineWidth = 3;
      for (let d = -300; d < 400; d += 12) {
        ctx.beginPath(); ctx.moveTo(160, 620 + d); ctx.lineTo(352, 620 + d + 120); ctx.stroke();
      }
      ctx.fillStyle = '#080a0f';
      for (let sy = 655; sy < 885; sy += 28) {
        ctx.fillRect(184, sy, 144, 12);
      }

      ctx.fillStyle = '#f6f8fc';
      ctx.fillRect(198, 0, 42, 1024);
      ctx.fillRect(272, 0, 42, 1024);
      ctx.fillStyle = accCol;
      ctx.fillRect(184, 0, 10, 1024);
      ctx.fillRect(318, 0, 10, 1024);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(256, 305, 86, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#11151d'; ctx.lineWidth = 8; ctx.stroke();
      ctx.fillStyle = '#0e1118';
      ctx.font = '900 96px Arial Black, Segoe UI, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(raceNum, 256, 312);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 40px Arial Black, sans-serif';
      ctx.fillText(sponsor, 256, 130);
      ctx.fillStyle = accCol;
      ctx.font = '900 34px Arial Black, sans-serif';
      ctx.fillText('APEX GT', 256, 950);

      ctx.strokeStyle = 'rgba(10, 12, 18, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(58, 95, 396, 320);
      ctx.strokeRect(72, 580, 368, 360);

      ctx.fillStyle = '#141820';
      ctx.fillRect(512, 740, 512, 284);
      ctx.fillStyle = '#f4f7fc';
      ctx.beginPath();
      ctx.moveTo(512, 650); ctx.lineTo(1024, 330); ctx.lineTo(1024, 435); ctx.lineTo(512, 740);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.moveTo(512, 605); ctx.lineTo(1024, 285); ctx.lineTo(1024, 330); ctx.lineTo(512, 650);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(768, 455, 102, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#11151d'; ctx.lineWidth = 9; ctx.stroke();
      ctx.fillStyle = '#0e1118';
      ctx.font = '900 112px Arial Black, Segoe UI, sans-serif';
      ctx.fillText(raceNum, 768, 463);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 46px Arial Black, sans-serif';
      ctx.fillText(sponsor, 768, 845);
      ctx.fillStyle = accCol;
      ctx.font = '900 32px Arial Black, sans-serif';
      ctx.fillText('TURBO V12', 768, 225);

      ctx.strokeStyle = 'rgba(10, 12, 18, 0.55)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(640, 250, 255, 480);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function makeSculptedCarBodyGeo(carW, carLen) {
    const s = new THREE.Shape();
    s.moveTo(-carLen * 0.50, 0.18);
    s.lineTo(-carLen * 0.46, 0.44);
    s.lineTo(-carLen * 0.22, 0.62);
    s.lineTo(-carLen * 0.05, 0.66);
    s.lineTo(carLen * 0.32, 0.72);
    s.lineTo(carLen * 0.49, 0.68);
    s.lineTo(carLen * 0.50, 0.24);
    s.lineTo(-carLen * 0.50, 0.18);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: carW * 0.82,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.14,
      bevelThickness: 0.14
    });
    geo.translate(0, 0, -carW * 0.41);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();

    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = Math.abs(norm.getX(i)), ny = Math.abs(norm.getY(i)), nz = Math.abs(norm.getZ(i));
      if (nx > ny * 1.08 && nx > nz) {
        const uSide = 0.52 + Math.max(0, Math.min(1, (z / carLen) + 0.5)) * 0.46;
        const vSide = 0.04 + Math.max(0, Math.min(1, (y - 0.12) / 0.72)) * 0.92;
        uv.setXY(i, uSide, vSide);
      } else {
        const uTop = 0.02 + Math.max(0, Math.min(1, (x / carW) + 0.5)) * 0.46;
        const vTop = 0.02 + Math.max(0, Math.min(1, 1.0 - ((z / carLen) + 0.5))) * 0.96;
        uv.setXY(i, uTop, vTop);
      }
    }
    uv.needsUpdate = true;
    return geo;
  }

  function makeCanopyGeo(carW, carLen) {
    const s = new THREE.Shape();
    s.moveTo(-carLen * 0.20, 0.62);
    s.lineTo(-carLen * 0.02, 1.06);
    s.lineTo(carLen * 0.18, 1.04);
    s.lineTo(carLen * 0.36, 0.68);
    s.lineTo(-carLen * 0.20, 0.62);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: carW * 0.56,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.09,
      bevelThickness: 0.11
    });
    geo.translate(0, 0, -carW * 0.28);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  const LIVERY_PROFILES = [
    { accent: 0xffd024, num: '07', sponsor: 'VELOX',   rust: 0x6e472b, warNum: 'X7' },
    { accent: 0x181c24, num: '14', sponsor: 'SOLARIS', rust: 0x3a3d42, warNum: 'K9' },
    { accent: 0xffffff, num: '22', sponsor: 'KINETIC', rust: 0x7c3a20, warNum: 'M4' },
    { accent: 0xff2a38, num: '44', sponsor: 'MONZA',   rust: 0x524634, warNum: 'R2' },
    { accent: 0x00f0ff, num: '77', sponsor: 'NITRO',   rust: 0x5e3022, warNum: 'F6' },
    { accent: 0xffe23b, num: '88', sponsor: 'TURBO',   rust: 0x2f3338, warNum: 'D9' },
    { accent: 0xff5a1f, num: '99', sponsor: 'GT-R',    rust: 0x6b4b2a, warNum: 'W1' }
  ];

  function createHypercar(paintHex, isPlayer = false, rivalIdx = 0) {
    const group = new THREE.Group();
    const carW = isPlayer ? 2.42 : 2.34;
    const carLen = isPlayer ? 4.65 : 4.50;
    const prof = isPlayer
      ? { accent: 0xffd22e, num: '01', sponsor: 'APEX', rust: 0x282b30, warNum: 'V8' }
      : LIVERY_PROFILES[rivalIdx % LIVERY_PROFILES.length];

    const raceLiveryTex = makeCarLiveryTex(paintHex, prof.accent, prof.num, prof.sponsor, false);
    const deathLiveryTex = makeCarLiveryTex(prof.rust, 0xd99a1e, prof.warNum, 'FURY', true);

    const bodyPaintMat = new THREE.MeshStandardMaterial({
      map: raceLiveryTex, color: 0xffffff, metalness: 0.72, roughness: 0.22, envMapIntensity: 2.0
    });
    const accentTrimMat = new THREE.MeshStandardMaterial({
      color: paintHex, metalness: 0.84, roughness: 0.18, envMapIntensity: 2.0
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      map: carbonWeaveTex, color: 0x262c36, metalness: 0.62, roughness: 0.28
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x09131f, metalness: 0.96, roughness: 0.04, envMapIntensity: 2.8
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.95, roughness: 0.12 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.88, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e4, metalness: 0.92, roughness: 0.18 });
    const caliperMat = new THREE.MeshBasicMaterial({ color: 0xff2218 });

    const bodyMesh = new THREE.Mesh(makeSculptedCarBodyGeo(carW, carLen), bodyPaintMat);
    bodyMesh.position.set(0, 0.06, -carLen * 0.35);
    group.add(bodyMesh);

    const canopyMesh = new THREE.Mesh(makeCanopyGeo(carW, carLen), glassMat);
    canopyMesh.position.set(0, 0.06, -carLen * 0.35);
    group.add(canopyMesh);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.98, 0.09, carLen * 1.02), carbonMat);
    splitter.position.set(0, 0.20, -carLen * 0.35);
    group.add(splitter);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.86, 0.26, 0.36), carbonMat);
    diffuser.position.set(0, 0.30, carLen * 0.15);
    group.add(diffuser);

    [-1, 1].forEach((side) => {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 1.25), carbonMat);
      intake.position.set(side * (carW * 0.49), 0.56, -carLen * 0.22);
      group.add(intake);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.18), accentTrimMat);
      mirror.position.set(side * (carW * 0.52), 0.90, -carLen * 0.46);
      group.add(mirror);
    });

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(carW * 1.04, 0.07, 0.44), carbonMat);
    wingBlade.position.set(0, 1.22, carLen * 0.12);
    wingBlade.rotation.x = 0.08;
    group.add(wingBlade);
    [-0.58, 0.58].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.26), carbonMat);
      strut.position.set(sx, 0.98, carLen * 0.08);
      group.add(strut);
    });
    [-1, 1].forEach((side) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.52), accentTrimMat);
      endplate.position.set(side * (carW * 0.52), 1.20, carLen * 0.12);
      group.add(endplate);
    });

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.86, 0.11, 0.08), new THREE.MeshBasicMaterial({ color: 0xff1e18 }));
    tailBar.position.set(0, 0.68, carLen * 0.19);
    group.add(tailBar);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xeef8ff });
    [-carW * 0.32, carW * 0.32].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.13, 0.12), hlMat);
      hl.position.set(hx, 0.50, -carLen * 0.86);
      group.add(hl);
    });

    const flames = [];
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x44e6ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const pipeGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.28, 10);
    pipeGeo.rotateX(Math.PI / 2);
    [-0.38, -0.18, 0.18, 0.38].forEach((fx) => {
      const pipe = new THREE.Mesh(pipeGeo, chromeMat);
      pipe.position.set(fx, 0.32, carLen * 0.22);
      group.add(pipe);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.45, 8), flameMat.clone());
      f.rotation.x = Math.PI / 2;
      f.position.set(fx, 0.32, carLen * 0.22 + 0.72);
      group.add(f);
      flames.push(f);
    });

    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.38, 18);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.40, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(0.42, 0.46, 0.06);
    [[-carW * 0.46, -0.22], [carW * 0.46, -0.22], [-carW * 0.46, -carLen * 0.68], [carW * 0.46, -carLen * 0.68]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
      const sp1 = new THREE.Mesh(spokeGeo, rimMat);
      const sp2 = new THREE.Mesh(spokeGeo, rimMat); sp2.rotation.x = Math.PI / 2;
      wg.add(sp1, sp2);
      wg.position.set(wx, 0.41, wz);
      group.add(wg);
      wheels.push(wg);
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.16), caliperMat);
      cal.position.set(wx * 0.92, 0.42, wz + 0.14);
      group.add(cal);
    });

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(carW * 1.32, carLen * 1.18),
      new THREE.MeshBasicMaterial({
        map: makeSoftRadialTex('rgba(0,0,0,0.88)', 'rgba(0,0,0,0.38)'),
        transparent: true, depthWrite: false
      })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.03, -carLen * 0.35);
    group.add(aoShadow);

    const haloMat = new THREE.SpriteMaterial({
      map: redHaloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55
    });
    const brakeHaloL = new THREE.Sprite(haloMat);
    brakeHaloL.position.set(-carW * 0.34, 0.68, carLen * 0.22); brakeHaloL.scale.set(1.2, 0.65, 1);
    const brakeHaloR = new THREE.Sprite(haloMat);
    brakeHaloR.position.set(carW * 0.34, 0.68, carLen * 0.22); brakeHaloR.scale.set(1.2, 0.65, 1);
    group.add(brakeHaloL, brakeHaloR);

    const armorGroup = new THREE.Group();
    const rustSteel = new THREE.MeshStandardMaterial({ color: 0x3b3530, metalness: 0.72, roughness: 0.58 });
    const ramBar = new THREE.Mesh(new THREE.BoxGeometry(carW * 1.12, 0.34, 0.26), rustSteel);
    ramBar.position.set(0, 0.42, -carLen * 0.90);
    armorGroup.add(ramBar);
    for (let sx = -0.95; sx <= 0.96; sx += 0.38) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 5), chromeMat);
      spike.rotation.x = -Math.PI / 2;
      spike.position.set(sx, 0.42, -carLen * 0.96 - 0.18);
      armorGroup.add(spike);
    }
    const louver = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.60, 0.34, 0.85), rustSteel);
    louver.position.set(0, 0.94, -carLen * 0.14);
    louver.rotation.x = -0.25;
    armorGroup.add(louver);
    [-1, 1].forEach((side) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 8), rustSteel);
      stack.position.set(side * (carW * 0.54), 0.95, -carLen * 0.20);
      stack.rotation.z = -side * 0.18;
      armorGroup.add(stack);
    });

    let muzzleSprites = [], muzzleLight = null;
    if (isPlayer) {
      const gunMetal = new THREE.MeshStandardMaterial({ color: 0x262a30, metalness: 0.88, roughness: 0.25 });
      const barrelGeo = new THREE.CylinderGeometry(0.085, 0.095, 1.65, 8);
      barrelGeo.rotateX(Math.PI / 2);
      [-0.64, 0.64].forEach((gx) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.65), gunMetal);
        housing.position.set(gx, 0.92, -carLen * 0.46);
        const barrel = new THREE.Mesh(barrelGeo, gunMetal);
        barrel.position.set(gx, 0.94, -carLen * 0.68);
        armorGroup.add(housing, barrel);
        const mf = new THREE.Sprite(new THREE.SpriteMaterial({
          map: fireExplosionTex, color: 0xffee88, transparent: true,
          blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
        }));
        mf.position.set(gx, 0.95, -carLen * 0.90);
        mf.scale.set(1.6, 1.6, 1);
        armorGroup.add(mf);
        muzzleSprites.push(mf);
      });
      muzzleLight = new THREE.PointLight(0xffaa22, 0, 24, 1.6);
      muzzleLight.position.set(0, 1.15, -carLen * 0.92);
      armorGroup.add(muzzleLight);
    }
    armorGroup.visible = false;
    group.add(armorGroup);

    let brakeLight = null;
    if (isPlayer) {
      brakeLight = new THREE.PointLight(0xff2218, 4.5, 12, 1.8);
      brakeLight.position.set(0, 0.75, carLen * 0.32);
      group.add(brakeLight);
      const headBeam = new THREE.SpotLight(0xdff2ff, 14, 82, 0.5, 0.6, 1.3);
      headBeam.position.set(0, 0.90, -carLen * 0.85);
      headBeam.target.position.set(0, 0.1, -38);
      group.add(headBeam, headBeam.target);
    }

    group.userData = {
      wheels, flames, brakeLight, brakeHalos: [brakeHaloL, brakeHaloR],
      bodyPaintMat, accentTrimMat, raceLiveryTex, deathLiveryTex,
      baseColor: paintHex, rustColor: prof.rust,
      turretGroup: armorGroup, muzzleSprites, muzzleLight
    };
    return group;
  }

  const playerCar = createHypercar(0xd91c24, true);
  scene.add(playerCar);

  // ── 7 Rival Hypercars (With Spin-Out & Burning Crash State!) ──────────────
  const RIVAL_COLORS = [0x00a8ff, 0xffaa14, 0x1ee688, 0xe8edf5, 0x9b4dff, 0xff3b7f, 0x26d8d8];
  const rivals = [];
  for (let i = 0; i < 7; i++) {
    const car = createHypercar(RIVAL_COLORS[i], false, i);
    scene.add(car);
    rivals.push({
      mesh: car,
      dist: 42 + i * 54,
      laneX: ((i % 3) - 1) * 4.8,
      targetLaneX: ((i % 3) - 1) * 4.8,
      speed: 58 + i * 4.0,
      laneTimer: 1.5 + i * 0.7,
      passedByPlayer: false,
      spinAngle: 0,
      spinVel: 0,
      burnTimer: 0,
      hitCooldown: 0
    });
  }

  // ── Photorealistic Scenery, Real Crowds & Cross-Pollinated World Landmarks ─
  const SEG_LEN = 26;
  const NUM_SEGS = 15;
  const sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);

  let segments = [];
  let courseFlashes = [];
  let fogBanks = [];
  let skyBlimp = null;

  const skyscraperMat = new THREE.MeshStandardMaterial({
    map: skyscraperPhotoTex,
    emissiveMap: skyscraperPhotoTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.32,
    envMapIntensity: 2.5
  });

  const crowdPanelMat = new THREE.MeshStandardMaterial({
    map: crowdPhotoTex,
    emissiveMap: crowdPhotoTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
    roughness: 0.75,
    metalness: 0.05,
    side: THREE.DoubleSide
  });

  const vipGlassMat = new THREE.MeshStandardMaterial({
    color: 0x18324c, emissive: 0x44321c, emissiveIntensity: 0.38,
    roughness: 0.05, metalness: 0.25,
    transparent: true, opacity: 0.88, envMapIntensity: 2.9
  });

  function makeNeonSignMesh(text, colorHex, w, h) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#060a14'; ctx.fillRect(0, 0, 512, 160);
    const col = '#' + colorHex.toString(16).padStart(6, '0');
    ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = col; ctx.shadowBlur = 24;
    ctx.font = '900 50px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 82);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  }

  function makeCanyonCliffGeo(w, h, d, seed) {
    const geo = new THREE.BoxGeometry(w, h, d, 6, 8, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const yNorm = (y + h * 0.5) / h;
      const terrace = Math.sin(yNorm * 14 + seed) * 1.4;
      const taper = 1.0 - yNorm * 0.42;
      const crag = Math.sin(x * 0.35 + seed) * Math.cos(z * 0.28 + seed * 1.7) * 2.2;
      pos.setXYZ(i, x * taper + terrace + crag * 0.5, y, z * (0.9 + yNorm * 0.1) + crag * 0.4);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createLandmarkBillboard(tex, w, h, x, y, z, side) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, depthWrite: false
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = side > 0 ? -0.35 : 0.35;
    return m;
  }

  function clearScenery() {
    while (sceneryGroup.children.length > 0) sceneryGroup.remove(sceneryGroup.children[0]);
    segments = []; courseFlashes = []; fogBanks = []; skyBlimp = null;
  }

  function buildCourseScenery(courseIdx) {
    clearScenery();
    const course = COURSES[courseIdx];
    scene.fog = new THREE.FogExp2(course.fogColor, course.fogDensity);
    ambientLight.color.setHex(course.ambient);
    sunLight.color.setHex(course.sunColor);
    sunLight.intensity = course.sunIntensity;

    groundMat.map = (courseIdx === 3) ? terrainDesertTex : terrainAlpineTex;
    groundMat.color.setHex(courseIdx === 0 ? 0xd8e2c8 : (courseIdx === 1 ? 0xb8c8a8 : (courseIdx === 3 ? 0xe8c4a4 : 0x344258)));
    groundMat.emissive.setHex(courseIdx === 3 ? 0x261206 : 0x0b1008);
    groundMat.needsUpdate = true;
    roadMat.map = asphaltRealTex;
    roadMat.color.setHex(courseIdx === 2 ? 0x707c8e : (courseIdx === 3 ? 0xb89478 : 0xc8ced6));
    roadMat.roughness = (courseIdx === 2 || state.rainOn) ? 0.22 : (courseIdx === 3 ? 0.84 : 0.64);
    roadMat.needsUpdate = true;
    barrierGlassL.visible = (courseIdx === 2);
    barrierGlassR.visible = false;

    if (courseIdx === 0) { reflMat.color.setHex(0xfff4dd); reflMat.opacity = state.rainOn ? 0.38 : 0.10; }
    else if (courseIdx === 1) { reflMat.color.setHex(0xffd2a0); reflMat.opacity = state.rainOn ? 0.42 : 0.18; }
    else if (courseIdx === 3) { reflMat.color.setHex(0xff9944); reflMat.opacity = 0.08; }
    else { reflMat.color.setHex(0xffffff); reflMat.opacity = 0.56; }

    buildSkyDome(course);
    buildCourseEnvMap(course);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a4456, metalness: 0.78, roughness: 0.30 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x5c687c, metalness: 0.82, roughness: 0.24 });
    const treeMats = pineTexList.map((t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.18, side: THREE.DoubleSide }));
    const fansMat = new THREE.MeshBasicMaterial({ map: roadsideFansTex, transparent: true, alphaTest: 0.16, side: THREE.DoubleSide });
    const hillMatAlpine = new THREE.MeshStandardMaterial({ map: terrainAlpineTex, color: 0xcbd8b8, roughness: 0.95, metalness: 0.01 });
    const hillMatGP = new THREE.MeshStandardMaterial({ map: terrainAlpineTex, color: 0x9cb48c, roughness: 0.93, metalness: 0.02 });
    const footMat = new THREE.MeshStandardMaterial({ color: 0x6c727c, roughness: 0.88, metalness: 0.12 });
    function addSupportedGantry(seg, label, colorHex, signW, signH, beamY, beamMat) {
      const span = ROAD_W + 6.8;
      const postX = span * 0.5;
      // Twin grounded steel truss support towers + concrete footings (ZERO free-floating banners!)
      [-1, 1].forEach((side) => {
        const footing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), footMat);
        footing.position.set(side * postX, 0.5, 0);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.62, beamY + 0.4, 0.72), beamMat);
        leg.position.set(side * postX, beamY * 0.5, 0);
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), beamMat);
        brace.position.set(side * (postX - 0.95), beamY - 1.2, 0);
        brace.rotation.z = side * 0.68;
        seg.add(footing, leg, brace);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 0.8, 0.95, 1.05), beamMat);
      beam.position.set(0, beamY, 0);
      const sign = makeNeonSignMesh(label, colorHex, signW, signH);
      sign.position.set(0, beamY + 0.05, 0.60);
      seg.add(beam, sign);
    }
    const signLabels = ['APEX LIVE', 'MOONSKAI GP', 'ALPINE GT', 'GRAND PRIX', 'TOKYO EXPRESS', 'FULL SEND'];

    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = new THREE.Group();

      if (courseIdx === 0) {
        // ── COURSE 0: ALPINE MOUNTAIN PASS (Open Rolling Hills, Real Pine Forests & Cheering Roadside Fans!) ──
        [-1, 1].forEach((side) => {
          if (i % 2 === (side > 0 ? 0 : 1)) {
            const mound = new THREE.Mesh(new THREE.SphereGeometry(28 + (i % 3) * 8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMatAlpine);
            mound.scale.set(1.6, 0.45 + (i % 3) * 0.12, 1.3);
            mound.position.set(side * (HALF_ROAD + 46 + (i % 3) * 14), -2.5, 0);
            seg.add(mound);
          }

          for (let p = 0; p < 3; p++) {
            const tm = treeMats[(i + p + (side > 0 ? 1 : 0)) % treeMats.length];
            const th = 9.5 + ((i * 3 + p * 5) % 8) * 1.15;
            const tw = th * 0.56;
            const tree = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), tm);
            const distOut = HALF_ROAD + 6.5 + p * 8.5 + ((i * 7 + p * 3) % 7);
            tree.position.set(side * distOut, th * 0.48 - 0.2, -SEG_LEN * 0.36 + p * (SEG_LEN * 0.34));
            seg.add(tree);
          }

          if (i % 3 === (side > 0 ? 0 : 1)) {
            const fans = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 4.05), fansMat);
            fans.position.set(side * (HALF_ROAD + 3.1), 2.02, 0);
            fans.rotation.y = side > 0 ? -Math.PI * 0.28 : Math.PI * 0.28;
            seg.add(fans);
          }
        });

        if (i % 5 === 2) addSupportedGantry(seg, 'ALPINE GT LIVE', 0xff5a1f, 9.5, 2.2, 9.6, steelMat);

        if (i % 4 === 1) {
          const mist = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeCloudTex, color: 0xeef5ff, transparent: true, opacity: 0.22, depthWrite: false }));
          mist.position.set((i % 2 === 0 ? 1 : -1) * (HALF_ROAD + 36), 6.5, 0);
          mist.scale.set(42, 16, 1);
          seg.add(mist);
          fogBanks.push({ sp: mist, baseX: mist.position.x, phase: i * 1.1 });
        }

      } else if (courseIdx === 1) {
        // ── COURSE 1: GRAND PRIX CIRCUIT (Open European Twilight Circuit, Real F1 Grandstands, Fans & Pines) ──
        [-1, 1].forEach((side) => {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, SEG_LEN - 1.2), new THREE.MeshBasicMaterial({ map: sponsorTex }));
          led.position.set(side * (HALF_ROAD + 2.2), 0.72, 0); seg.add(led);

          if ((i % 3 === 0 && side === -1) || (i % 3 === 1 && side === 1)) {
            const baseX = side * (HALF_ROAD + 4.5);
            const stand = new THREE.Mesh(new THREE.PlaneGeometry(SEG_LEN - 0.6, 10.5), crowdPanelMat);
            stand.position.set(baseX + side * 4.5, 4.9, 0);
            stand.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
            stand.rotation.order = 'YXZ';
            stand.rotation.x = -0.45;
            seg.add(stand);

            for (let f = 0; f < 2; f++) {
              const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
              sp.position.set(baseX + side * (2.6 + f * 3.0), 3.2 + f * 2.2, (Math.random() - 0.5) * 16);
              sp.scale.set(1.8, 1.8, 1);
              seg.add(sp);
              courseFlashes.push({ sp, timer: Math.random() * 3.2 });
            }

            const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.4, SEG_LEN - 0.6), steelMat);
            roof.position.set(baseX + side * 5.8, 10.6, 0); roof.rotation.z = side * 0.14; seg.add(roof);
          } else {
            const mound = new THREE.Mesh(new THREE.SphereGeometry(26, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMatGP);
            mound.scale.set(1.5, 0.35, 1.2);
            mound.position.set(side * (HALF_ROAD + 42), -2.5, 0);
            seg.add(mound);

            for (let p = 0; p < 2; p++) {
              const tm = treeMats[(i + p) % treeMats.length];
              const th = 9.0 + ((i + p) % 4) * 2.0;
              const tree = new THREE.Mesh(new THREE.PlaneGeometry(th * 0.56, th), tm);
              tree.position.set(side * (HALF_ROAD + 14 + p * 10), th * 0.48, -6 + p * 12);
              seg.add(tree);
            }

            const fans = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 3.85), fansMat);
            fans.position.set(side * (HALF_ROAD + 3.6), 1.92, 0);
            fans.rotation.y = side > 0 ? -Math.PI * 0.32 : Math.PI * 0.32;
            seg.add(fans);
          }

          if (i % 3 === 0) {
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 21, 6), steelMat);
            mast.position.set(side * (HALF_ROAD + 16), 10.5, 0); seg.add(mast);
            const bank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.8, 6.2), new THREE.MeshBasicMaterial({ color: 0xfff8e8 }));
            bank.position.set(side * (HALF_ROAD + 15.2), 20.5, 0); bank.rotation.z = side * 0.35; seg.add(bank);
          }
        });

        if (i % 5 === 1) addSupportedGantry(seg, 'GRAND PRIX LIVE', 0xff4422, 10.8, 2.4, 10.2, steelMat);

      } else if (courseIdx === 3) {
        // ── COURSE 3: FURY WASTELAND (Apocalyptic Desert Canyon, Rust Barricades & Burning Oil Barrels!) ──
        const mesaMat = new THREE.MeshStandardMaterial({ map: terrainDesertTex, color: 0xd8a882, roughness: 0.96, metalness: 0.02 });
        const rustMat = new THREE.MeshStandardMaterial({ color: 0x4c2818, roughness: 0.82, metalness: 0.55 });
        [-1, 1].forEach((side) => {
          // Low desert sand dunes along far horizon (keeps photorealistic canyon sky unobstructed!)
          if (i % 3 === (side > 0 ? 0 : 1)) {
            const dune = new THREE.Mesh(new THREE.SphereGeometry(24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mesaMat);
            dune.scale.set(1.8, 0.18, 1.4);
            dune.position.set(side * (HALF_ROAD + 52 + (i % 3) * 12), -2.2, 0);
            seg.add(dune);
          }
          // Rusted spiked steel scrap barricades along shoulder
          if (i % 2 === 0) {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 10.5), rustMat);
            wall.position.set(side * (HALF_ROAD + 3.2), 1.1, 0);
            wall.rotation.z = side * 0.12;
            seg.add(wall);
            for (let sp = -3; sp <= 3; sp += 2) {
              const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.8, 4), steelMat);
              spike.position.set(side * (HALF_ROAD + 2.9), 2.7, sp * 1.4);
              spike.rotation.z = -side * 0.32;
              seg.add(spike);
            }
          }
          // Flaming oil drums & desert dust plumes
          if (i % 3 === (side > 0 ? 1 : 0)) {
            const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 1.5, 8), rustMat);
            drum.position.set(side * (HALF_ROAD + 4.8), 0.75, -4);
            seg.add(drum);
            const flame = new THREE.Sprite(new THREE.SpriteMaterial({
              map: fireExplosionTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.88
            }));
            flame.position.set(side * (HALF_ROAD + 4.8), 2.5, -4);
            flame.scale.set(3.2, 3.6, 1);
            seg.add(flame);
          }
        });
        if (i % 5 === 2) addSupportedGantry(seg, 'FURY ROAD // WAR ZONE', 0xff5500, 11.4, 2.4, 9.8, rustMat);
        if (i % 4 === 0) {
          const dust = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeCloudTex, color: 0xd98448, transparent: true, opacity: 0.24, depthWrite: false }));
          dust.position.set((i % 2 === 0 ? 1 : -1) * (HALF_ROAD + 28), 5.5, 0);
          dust.scale.set(46, 18, 1);
          seg.add(dust);
          fogBanks.push({ sp: dust, baseX: dust.position.x, phase: i * 1.3 });
        }

      } else {
        // ── COURSE 2: TOKYO BAY EXPRESS (Open Waterfront Skyline on Right, Staggered Glass Towers on Left!) ──
        [-1, 1].forEach((side) => {
          const xBase = side * (HALF_ROAD + 2.0);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 9.8, 6), poleMat);
          pole.position.set(xBase, 4.9, 0); seg.add(pole);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.13, 0.15), poleMat);
          arm.position.set(xBase - side * 1.1, 9.7, 0); seg.add(arm);
          const lampColor = course.neonColors[(i + (side > 0 ? 1 : 0)) % course.neonColors.length];
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.4), new THREE.MeshBasicMaterial({ color: lampColor }));
          lamp.position.set(xBase - side * 1.65, 9.58, 0); seg.add(lamp);
        });

        if (i % 3 !== 2) {
          const h = 36 + ((i * 17) % 34);
          const w = 15 + (i % 3) * 3.0;
          const bld = new THREE.Mesh(new THREE.BoxGeometry(w, h, SEG_LEN - 3.5), skyscraperMat);
          bld.position.set(-(HALF_ROAD + 10.5 + w * 0.5), h * 0.5, 0);
          seg.add(bld);
          const accent = course.neonColors[i % course.neonColors.length];
          const neonFin = new THREE.Mesh(new THREE.BoxGeometry(0.4, h * 0.62, 0.5), new THREE.MeshBasicMaterial({ color: accent }));
          neonFin.position.set(-(HALF_ROAD + 10.2), h * 0.45, -SEG_LEN * 0.32);
          seg.add(neonFin);
        }

        if (i % 2 === 0) {
          const fans = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.95), fansMat);
          fans.position.set(-(HALF_ROAD + 3.4), 1.98, 0);
          fans.rotation.y = Math.PI * 0.28;
          seg.add(fans);
        }

        if (i % 4 === 1) addSupportedGantry(seg, signLabels[i % signLabels.length], course.neonColors[i % course.neonColors.length], 10.2, 2.5, 10.6, steelMat);
      }

      const initWorldS = state.worldDist + (i - 1) * SEG_LEN;
      seg.position.z = ROAD_Z_NEAR - i * SEG_LEN;
      sceneryGroup.add(seg);
      segments.push({ group: seg, worldS: initWorldS });
    }

    skyBlimp = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.SphereGeometry(5.2, 18, 12), new THREE.MeshStandardMaterial({ color: 0x1a2842, metalness: 0.55, roughness: 0.25 }));
    hull.scale.set(1.0, 0.72, 2.35);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.3, 6.2), new THREE.MeshBasicMaterial({ color: 0xff6a2b }));
    skyBlimp.add(hull, ledStrip);
    skyBlimp.position.set(34, 62, -230);
    sceneryGroup.add(skyBlimp);
  }

  // ── Death Race Combat System: Twin Miniguns & Homing Warhead Missiles ─────
  const projectiles = [];
  const tracerGeo = new THREE.BoxGeometry(0.09, 0.09, 4.6);
  const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffee66, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const missileGeo = new THREE.CylinderGeometry(0.18, 0.22, 2.4, 8);
  missileGeo.rotateX(Math.PI / 2);
  const missileMat = new THREE.MeshBasicMaterial({ color: 0xff5511 });

  function playGunShot() {
    if (!audioReady || !state.sfxOn) return;
    const now = audioCtx.currentTime;
    // Heavy rotary cannon chest thump + supersonic muzzle crack
    const thump = audioCtx.createOscillator();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(190, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.06);
    const tg = audioCtx.createGain();
    tg.gain.setValueAtTime(0.36, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    thump.connect(tg); tg.connect(masterGain); thump.start(now); thump.stop(now + 0.07);

    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer(audioCtx, 0.075, false);
    const flt = audioCtx.createBiquadFilter();
    flt.type = 'bandpass'; flt.frequency.setValueAtTime(1650, now); flt.Q.value = 1.2;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(flt); flt.connect(g); g.connect(masterGain);
    src.start(now); src.stop(now + 0.075);
  }

  function playMissileLaunch() {
    if (!audioReady || !state.sfxOn) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.55);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(g); g.connect(masterGain);
    osc.start(now); osc.stop(now + 0.6);
  }

  function fireMinigunBurst() {
    if (!state.deathRace || !state.running || state.finished) return;
    state.gunCooldown = 0.068;
    state.muzzleFlashTimer = 0.11;
    state.camShake = Math.max(state.camShake, 0.09);
    playGunShot();
    if (Math.random() < 0.08) playVoice('fury_guns');
    [-0.64, 0.64].forEach((sideX) => {
      const m = new THREE.Mesh(tracerGeo, tracerMat);
      const jitterX = (Math.random() - 0.5) * 0.18;
      const startLaneX = state.playerX + sideX + jitterX;
      m.position.set(startLaneX, 0.94, -4.6);
      scene.add(m);
      projectiles.push({
        type: 'bullet',
        mesh: m,
        dist: state.worldDist + 5.2,
        laneX: startLaneX,
        speed: state.speed + 265,
        life: 1.05
      });
      if (Math.random() < 0.40) {
        spawnVfx('smoke', state.playerX + sideX, 1.02, -4.2, (Math.random() - 0.5) * 1.1, 0.8, 8, 0.62, 0.24, 0.30);
      }
    });
  }

  function fireHomingMissile() {
    if (!state.deathRace || !state.running || state.finished) return;
    if (state.missiles <= 0) { showToast('RELOADING MISSILES...'); return; }
    state.missiles -= 1;
    playMissileLaunch();
    // Lock onto nearest raider ahead
    let target = null, bestD = 9999;
    rivals.forEach((rv) => {
      const d = rv.dist - state.worldDist;
      if (d > 4 && d < 240 && d < bestD) { bestD = d; target = rv; }
    });
    const m = new THREE.Mesh(missileGeo, missileMat);
    m.position.set(state.playerX, 1.65, -2.2);
    scene.add(m);
    projectiles.push({
      type: 'missile',
      mesh: m,
      dist: state.worldDist + 3.0,
      laneX: state.playerX,
      speed: state.speed + 155,
      target,
      life: 2.8
    });
    showToast(target ? 'HOMING MISSILE LOCKED!' : 'WARHEAD LAUNCHED!');
  }

  function applyVehicleSkinsForCourse(isDeath) {
    const applyCarSkin = (car) => {
      if (!car || !car.userData || !car.userData.bodyPaintMat) return;
      const ud = car.userData;
      ud.bodyPaintMat.map = isDeath ? ud.deathLiveryTex : ud.raceLiveryTex;
      ud.bodyPaintMat.color.setHex(0xffffff);
      ud.bodyPaintMat.roughness = isDeath ? 0.64 : 0.20;
      ud.bodyPaintMat.metalness = isDeath ? 0.52 : 0.74;
      ud.bodyPaintMat.needsUpdate = true;
      if (ud.accentTrimMat) {
        ud.accentTrimMat.color.setHex(isDeath ? ud.rustColor : ud.baseColor);
        ud.accentTrimMat.roughness = isDeath ? 0.68 : 0.18;
      }
      if (ud.turretGroup) ud.turretGroup.visible = isDeath;
    };
    applyCarSkin(playerCar);
    rivals.forEach((rv) => applyCarSkin(rv.mesh));
  }

  // ── Volumetric VFX Pools: Tire Smoke, Fireball Explosions, Sparks & Rain ──
  const VFX_POOL = 76;
  const vfxSprites = [];
  for (let i = 0; i < VFX_POOL; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: smokeCloudTex, transparent: true, depthWrite: false, opacity: 0
    }));
    scene.add(sp);
    vfxSprites.push({ sp, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6, baseScale: 1, grow: 1.5, maxOp: 0.6 });
  }
  let vfxCursor = 0;

  function spawnVfx(type, x, y, z, vx, vy, vz, scale, maxLife, maxOp) {
    const it = vfxSprites[vfxCursor];
    vfxCursor = (vfxCursor + 1) % VFX_POOL;
    if (type === 'fire') {
      it.sp.material.map = fireExplosionTex;
      it.sp.material.blending = THREE.AdditiveBlending;
      it.sp.material.color.setHex(0xffffff);
      it.grow = 2.4;
    } else if (type === 'smoke') {
      it.sp.material.map = smokeCloudTex;
      it.sp.material.blending = THREE.NormalBlending;
      it.sp.material.color.setHex(0xdde6f2);
      it.grow = 2.0;
    } else if (type === 'darksmoke') {
      it.sp.material.map = smokeCloudTex;
      it.sp.material.blending = THREE.NormalBlending;
      it.sp.material.color.setHex(0x3a3230);
      it.grow = 2.3;
    } else {
      // wet tire spray mist
      it.sp.material.map = smokeCloudTex;
      it.sp.material.blending = THREE.NormalBlending;
      it.sp.material.color.setHex(0xcce4ff);
      it.grow = 1.5;
    }
    it.sp.material.needsUpdate = true;
    it.sp.position.set(x, y, z);
    it.vx = vx; it.vy = vy; it.vz = vz;
    it.life = 0.001; it.maxLife = maxLife;
    it.baseScale = scale; it.maxOp = maxOp;
    it.sp.scale.set(scale, scale, 1);
  }

  function triggerCrashExplosion(x, y, z) {
    playCrashExplosionSfx();
    state.camShake = 0.72;
    explosionLight.position.set(x, y + 2.2, z);
    explosionLight.intensity = 28;
    // Multi-layered cinema VFX fireball + billowing smoke + sparks!
    for (let k = 0; k < 5; k++) {
      spawnVfx('fire',
        x + (Math.random() - 0.5) * 1.8, y + 0.8 + Math.random() * 1.2, z + (Math.random() - 0.5) * 1.8,
        (Math.random() - 0.5) * 6, 3.2 + Math.random() * 4.5, (Math.random() - 0.5) * 6,
        2.8 + Math.random() * 2.2, 0.55 + Math.random() * 0.35, 0.96
      );
    }
    for (let k = 0; k < 5; k++) {
      spawnVfx('darksmoke',
        x + (Math.random() - 0.5) * 2.2, y + 1.1 + Math.random() * 1.4, z + (Math.random() - 0.5) * 2.0,
        (Math.random() - 0.5) * 5, 4.0 + Math.random() * 3.5, 4 + Math.random() * 6,
        2.6 + Math.random() * 2.0, 0.95 + Math.random() * 0.45, 0.72
      );
    }
  }

  // 3D Rain Streaks & Camera Lens Water Droplets
  const RAIN_COUNT = 480;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainGeo = new THREE.BufferGeometry();
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 44, ry = Math.random() * 24, rz = 16 - Math.random() * 145;
    rainPos[i * 6 + 0] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.08; rainPos[i * 6 + 4] = ry - 1.35; rainPos[i * 6 + 5] = rz + 1.8;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xbadcff, transparent: true, opacity: 0.40 }));
  scene.add(rainLines);

  const droplets = Array.from({ length: 24 }, () => ({ x: Math.random(), y: Math.random(), r: 2.5 + Math.random() * 5.0, vy: 0.04 + Math.random() * 0.09 }));
  function renderLensDroplets(dt) {
    const w = lensCanvas.width, h = lensCanvas.height;
    lensCtx.clearRect(0, 0, w, h);
    if (!state.rainOn) return;
    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      d.y += d.vy * dt * (0.4 + state.speed / 80);
      if (d.y > 1.06) { d.y = -0.04; d.x = Math.random(); }
      const px = d.x * w, py = d.y * h;
      const g = lensCtx.createRadialGradient(px - d.r * 0.3, py - d.r * 0.3, 0.5, px, py, d.r);
      g.addColorStop(0, 'rgba(255,255,255,0.52)'); g.addColorStop(0.55, 'rgba(165,215,255,0.14)'); g.addColorStop(1, 'rgba(120,180,255,0)');
      lensCtx.fillStyle = g; lensCtx.beginPath(); lensCtx.arc(px, py, d.r, 0, Math.PI * 2); lensCtx.fill();
    }
  }

  function drawRoundRect(c, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  // ── Real Analog Motorsport Instrument Cluster (#gauge-canvas) ─────────────
  function renderAnalogGaugeCluster() {
    const w = gaugeCanvas.width, h = gaugeCanvas.height;
    gaugeCtx.clearRect(0, 0, w, h);
    if (state.camMode === 1) return; // 1st-person cockpit has built-in steering-wheel OLED!

    const mph = Math.round(state.speed * 2.23694);
    const rpmNorm = Math.max(0, Math.min(1, state.rpm / 9000));
    const boostNorm = Math.max(0, Math.min(1, state.boostPsi / 30));

    // Carbon-glass instrument bezel background
    gaugeCtx.save();
    gaugeCtx.fillStyle = 'rgba(7, 11, 22, 0.84)';
    gaugeCtx.strokeStyle = 'rgba(100, 210, 255, 0.34)';
    gaugeCtx.lineWidth = 2.5;
    gaugeCtx.beginPath();
    drawRoundRect(gaugeCtx, 10, 12, w - 20, h - 22, 26);
    gaugeCtx.fill();
    gaugeCtx.stroke();

    // Helper: Draw Analog Motorsport Dial
    const drawDial = (cx, cy, r, valNorm, label, maxVal, unit, isRpm) => {
      const startA = Math.PI * 0.78;
      const endA = Math.PI * 2.22;
      const span = endA - startA;

      // Dial face
      const bg = gaugeCtx.createRadialGradient(cx, cy, 10, cx, cy, r);
      bg.addColorStop(0, '#131c30'); bg.addColorStop(1, '#060912');
      gaugeCtx.fillStyle = bg;
      gaugeCtx.beginPath(); gaugeCtx.arc(cx, cy, r, 0, Math.PI * 2); gaugeCtx.fill();
      gaugeCtx.strokeStyle = 'rgba(140,210,255,0.28)'; gaugeCtx.lineWidth = 2; gaugeCtx.stroke();

      // Track arc & redline zone
      gaugeCtx.lineWidth = 10;
      gaugeCtx.strokeStyle = 'rgba(255,255,255,0.12)';
      gaugeCtx.beginPath(); gaugeCtx.arc(cx, cy, r - 14, startA, endA); gaugeCtx.stroke();

      if (isRpm) {
        gaugeCtx.strokeStyle = 'rgba(255,40,40,0.75)';
        gaugeCtx.beginPath(); gaugeCtx.arc(cx, cy, r - 14, startA + span * 0.78, endA); gaugeCtx.stroke();
      }

      // Active value arc
      const activeA = startA + span * valNorm;
      const arcGrad = gaugeCtx.createLinearGradient(cx - r, cy, cx + r, cy);
      arcGrad.addColorStop(0, '#00e5ff'); arcGrad.addColorStop(0.65, '#ff9d2e'); arcGrad.addColorStop(1, '#ff2a3c');
      gaugeCtx.strokeStyle = arcGrad;
      gaugeCtx.beginPath(); gaugeCtx.arc(cx, cy, r - 14, startA, activeA); gaugeCtx.stroke();

      // Tick marks & numerals
      const ticks = isRpm ? 9 : 6;
      gaugeCtx.fillStyle = '#c8dff8';
      gaugeCtx.font = 'bold 14px Segoe UI, sans-serif';
      gaugeCtx.textAlign = 'center'; gaugeCtx.textBaseline = 'middle';
      for (let i = 0; i <= ticks; i++) {
        const a = startA + (i / ticks) * span;
        const tx = cx + Math.cos(a) * (r - 30);
        const ty = cy + Math.sin(a) * (r - 30);
        gaugeCtx.fillStyle = (isRpm && i >= 7) ? '#ff4444' : '#b8d4f4';
        gaugeCtx.fillText(String(isRpm ? i : i * 5), tx, ty);
      }

      // Glowing Analog Needle
      gaugeCtx.save();
      gaugeCtx.translate(cx, cy);
      gaugeCtx.rotate(activeA);
      gaugeCtx.strokeStyle = '#ff4b2b';
      gaugeCtx.shadowColor = '#ff4b2b';
      gaugeCtx.shadowBlur = 12;
      gaugeCtx.lineWidth = 4;
      gaugeCtx.beginPath(); gaugeCtx.moveTo(-12, 0); gaugeCtx.lineTo(r - 18, 0); gaugeCtx.stroke();
      gaugeCtx.restore();

      // Center hub
      gaugeCtx.fillStyle = '#dfeaff';
      gaugeCtx.beginPath(); gaugeCtx.arc(cx, cy, 8, 0, Math.PI * 2); gaugeCtx.fill();

      // Label
      gaugeCtx.fillStyle = '#89b4dc';
      gaugeCtx.font = '800 12px Segoe UI, sans-serif';
      gaugeCtx.fillText(label, cx, cy + 32);
      gaugeCtx.fillStyle = '#ffffff';
      gaugeCtx.font = '900 15px Segoe UI, sans-serif';
      gaugeCtx.fillText(unit, cx, cy + 50);
    };

    drawDial(124, 140, 102, rpmNorm, 'RPM x1000', 9, `${state.rpm}`, true);
    drawDial(w - 124, 140, 102, boostNorm, 'TURBO BOOST', 30, `${Math.round(state.boostPsi)} PSI`, false);

    // Center Digital Speed + Gear + Shift LEDs + Nitro Bar
    const cx = w * 0.5;
    // Shift Light LEDs
    for (let i = 0; i < 9; i++) {
      const lx = cx - 72 + i * 18;
      const lit = rpmNorm > (0.35 + i * 0.07);
      const col = i < 4 ? '#10b981' : (i < 7 ? '#f59e0b' : '#ef4444');
      gaugeCtx.fillStyle = lit ? col : 'rgba(255,255,255,0.12)';
      gaugeCtx.beginPath(); gaugeCtx.arc(lx, 44, 5.5, 0, Math.PI * 2); gaugeCtx.fill();
    }

    // Digital MPH
    gaugeCtx.fillStyle = '#ffffff';
    gaugeCtx.font = '900 66px Segoe UI, sans-serif';
    gaugeCtx.textAlign = 'center'; gaugeCtx.textBaseline = 'middle';
    gaugeCtx.fillText(String(mph), cx, 114);
    gaugeCtx.fillStyle = '#ff923a';
    gaugeCtx.font = '800 16px Segoe UI, sans-serif';
    gaugeCtx.fillText('MPH', cx, 154);

    // Gear Pill
    gaugeCtx.fillStyle = 'rgba(0, 220, 255, 0.16)';
    gaugeCtx.strokeStyle = '#4ceeff';
    gaugeCtx.lineWidth = 2;
    gaugeCtx.beginPath(); drawRoundRect(gaugeCtx, cx - 32, 172, 64, 34, 8); gaugeCtx.fill(); gaugeCtx.stroke();
    gaugeCtx.fillStyle = '#4ceeff';
    gaugeCtx.font = '900 22px Segoe UI, sans-serif';
    gaugeCtx.fillText(`G${state.gear}`, cx, 190);

    // Nitro Pressure Bar
    const bw = 156, bx = cx - bw * 0.5, by = 222;
    gaugeCtx.fillStyle = 'rgba(255,255,255,0.14)';
    gaugeCtx.beginPath(); drawRoundRect(gaugeCtx, bx, by, bw, 14, 7); gaugeCtx.fill();
    const ng = gaugeCtx.createLinearGradient(bx, by, bx + bw, by);
    ng.addColorStop(0, '#00e5ff'); ng.addColorStop(1, '#ff6a18');
    gaugeCtx.fillStyle = ng;
    gaugeCtx.beginPath(); drawRoundRect(gaugeCtx, bx, by, bw * (state.nitro / 100), 14, 7); gaugeCtx.fill();
    gaugeCtx.fillStyle = '#cfe8ff';
    gaugeCtx.font = '800 11px Segoe UI, sans-serif';
    gaugeCtx.fillText(`NITRO ${Math.round(state.nitro)}%`, cx, by + 26);

    gaugeCtx.restore();
  }

  // ── 1st-Person Hypercar Cockpit HUD (#cockpit-canvas) ─────────────────────
  function renderFirstPersonCockpit(dt) {
    const w = cockpitCanvas.width, h = cockpitCanvas.height;
    cockpitCtx.clearRect(0, 0, w, h);
    if (state.camMode !== 1) return;

    const ctx = cockpitCtx;
    const mph = Math.round(state.speed * 2.23694);
    const rpmNorm = Math.max(0, Math.min(1, state.rpm / 9000));

    if (state.rainOn) {
      state.wiperPhase += dt * (2.8 + state.speed * 0.025);
      const sweep = Math.sin(state.wiperPhase) * 0.65 - 0.15;
      ctx.save();
      ctx.translate(w * 0.52, h * 0.62);
      ctx.rotate(sweep);
      ctx.strokeStyle = 'rgba(16, 20, 28, 0.88)';
      ctx.lineWidth = Math.max(4, w * 0.005);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.46); ctx.stroke();
      ctx.restore();
    }

    const activeCockpitImg = (state.deathRace && cockpitDeathReady) ? cockpitDeathImg : cockpitImg;
    const activeCockpitReady = (state.deathRace && cockpitDeathReady) ? cockpitDeathReady : cockpitImgReady;

    if (activeCockpitReady) {
      const recoilY = state.muzzleFlashTimer > 0 ? (Math.random() * 4.5) : 0;
      const vibX = (Math.random() - 0.5) * Math.min(2.2, state.speed * 0.012) - state.steer * 10;
      const vibY = (Math.random() - 0.5) * Math.min(1.6, state.speed * 0.009) + recoilY;
      const pad = 18;
      // Blower-free Fury cockpit trimmed cleanly at top/bottom for huge wide-open desert highway sightline!
      const drawY = state.deathRace ? (-Math.round(h * 0.11) + vibY) : (-Math.round(h * 0.04) + vibY);
      const drawH = state.deathRace ? Math.round(h * 1.19) : Math.round(h * 1.24);
      ctx.drawImage(activeCockpitImg, -pad + vibX, drawY, w + pad * 2, drawH);

      if (state.deathRace) {
        // Crisp combat reticle aligned directly to road horizon ahead (NOT sky-high!)
        const cx = w * 0.5 + vibX * 0.5, cy = h * 0.515 + vibY * 0.5;
        ctx.save();
        ctx.strokeStyle = state.muzzleFlashTimer > 0 ? 'rgba(255,225,90,0.92)' : 'rgba(255,120,35,0.62)';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 9, cy);
        ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 26, cy);
        ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 9);
        ctx.moveTo(cx, cy + 9); ctx.lineTo(cx, cy + 26);
        ctx.stroke();

        if (state.muzzleFlashTimer > 0) {
          [-1, 1].forEach((side) => {
            const fx = w * (0.5 + side * 0.232) + vibX;
            const fy = h * 0.555 + vibY;
            const rad = Math.min(w, h) * (0.075 + Math.random() * 0.035);

            const grd = ctx.createRadialGradient(fx, fy, 3, fx, fy, rad);
            grd.addColorStop(0, 'rgba(255,255,235,0.98)');
            grd.addColorStop(0.30, 'rgba(255,200,60,0.88)');
            grd.addColorStop(0.65, 'rgba(255,95,10,0.42)');
            grd.addColorStop(1, 'rgba(255,40,0,0)');
            ctx.fillStyle = grd;
            ctx.beginPath(); ctx.arc(fx, fy, rad, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = 'rgba(255,245,180,0.92)';
            ctx.beginPath();
            const spikes = 7;
            const rotOff = Math.random() * Math.PI;
            for (let s = 0; s < spikes * 2; s++) {
              const ang = rotOff + (s * Math.PI) / spikes;
              const r = (s % 2 === 0) ? rad * (0.85 + Math.random() * 0.32) : rad * 0.22;
              const px = fx + Math.cos(ang) * r;
              const py = fy + Math.sin(ang) * r;
              if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();

            // Short perspective-foreshortened tracer bursts streaming straight OUTWARD down the road ahead!
            const tx = cx + side * 14 + (Math.random() - 0.5) * 16;
            const ty = cy + (Math.random() - 0.5) * 10;
            const tGrad = ctx.createLinearGradient(fx, fy, tx, ty);
            tGrad.addColorStop(0, 'rgba(255, 245, 160, 0.92)');
            tGrad.addColorStop(0.55, 'rgba(255, 195, 65, 0.75)');
            tGrad.addColorStop(1, 'rgba(255, 140, 20, 0.0)');
            ctx.strokeStyle = tGrad;
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
          });
        }
        ctx.restore();
      }

      // Compact digital speed/gear pod positioned cleanly in dash cluster ABOVE the big steering wheel
      const podX = w * 0.5 + vibX;
      const podY = (state.deathRace ? h * 0.605 : h * 0.535) + vibY;
      const podW = Math.min(w * 0.14, 170);
      const podH = podW * 0.30;

      ctx.save();
      ctx.fillStyle = 'rgba(4, 10, 20, 0.88)';
      ctx.strokeStyle = state.deathRace ? 'rgba(255, 150, 50, 0.55)' : 'rgba(76, 238, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      drawRoundRect(ctx, podX - podW * 0.5, podY - podH * 0.5, podW, podH, 8);
      ctx.fill(); ctx.stroke();

      for (let i = 0; i < 9; i++) {
        const lx = podX - podW * 0.38 + i * (podW * 0.095);
        const lit = rpmNorm > (0.28 + i * 0.075);
        ctx.fillStyle = lit ? (i < 4 ? '#10b981' : (i < 7 ? '#f59e0b' : '#ef4444')) : 'rgba(255,255,255,0.14)';
        ctx.beginPath(); ctx.arc(lx, podY - podH * 0.28, Math.max(2.5, podW * 0.017), 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(podH * 0.46)}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${mph}`, podX - podW * 0.15, podY + podH * 0.12);
      ctx.fillStyle = state.deathRace ? '#ff9d3b' : '#4ceeff';
      ctx.font = `900 ${Math.round(podH * 0.38)}px Segoe UI, sans-serif`;
      ctx.fillText(`G${state.gear}`, podX + podW * 0.24, podY + podH * 0.12);
      ctx.restore();

      // SINGLE BIG INTERACTIVE COCKPIT STEERING WHEEL (Rotates live with steering, ZERO little wheel superimposed!)
      const activeWheelImg = (state.deathRace && bigDeathWheelReady) ? bigDeathWheelImg : (bigRaceWheelReady ? bigRaceWheelImg : null);
      if (activeWheelImg) {
        const wheelW = state.deathRace ? Math.min(w * 0.32, h * 0.52) : Math.min(w * 0.37, h * 0.62);
        const wheelH = wheelW * (activeWheelImg.naturalHeight / Math.max(1, activeWheelImg.naturalWidth));
        const wheelCx = w * 0.5 + vibX;
        const wheelCy = (state.deathRace ? h * 0.885 : h * 0.845) + vibY;
        ctx.save();
        ctx.translate(wheelCx, wheelCy);
        ctx.rotate(state.steer * 1.12);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        ctx.drawImage(activeWheelImg, -wheelW * 0.5, -wheelH * 0.5, wheelW, wheelH);
        ctx.restore();
      }
    }
  }

  // ── Phone Tilt / Gyroscope Steering ("like driving a steering wheel") ─────
  function handleDeviceOrientation(e) {
    if (!state.tiltOn) return;
    const angle = (screen.orientation && typeof screen.orientation.angle === 'number')
      ? screen.orientation.angle : (window.orientation || 0);
    let raw = 0;
    if (angle === 90) raw = e.beta || 0;
    else if (angle === -90 || angle === 270) raw = -(e.beta || 0);
    else raw = e.gamma || 0;

    const deadzone = 4.0;
    if (Math.abs(raw) < deadzone) state.tiltSteer = 0;
    else state.tiltSteer = Math.max(-1, Math.min(1, (raw - Math.sign(raw) * deadzone) / 26.0));
  }

  async function toggleTiltSteering() {
    if (!state.tiltOn) {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const perm = await DeviceOrientationEvent.requestPermission();
          if (perm !== 'granted') { showToast('TILT PERMISSION DENIED'); return; }
        } catch (_) {}
      }
      window.addEventListener('deviceorientation', handleDeviceOrientation, true);
      state.tiltOn = true;
      btnTilt.classList.add('active');
      showToast('PHONE TILT STEERING ON');
    } else {
      window.removeEventListener('deviceorientation', handleDeviceOrientation, true);
      state.tiltOn = false;
      state.tiltSteer = 0;
      btnTilt.classList.remove('active');
      showToast('PHONE TILT STEERING OFF');
    }
  }
  btnTilt.addEventListener('click', toggleTiltSteering);

  // ── UI Helpers & Course Selection ─────────────────────────────────────────
  function showToast(msg) {
    hudToast.textContent = msg;
    hudToast.classList.add('show');
    state.toastTimer = 1.7;
  }
  function ordinal(n) { return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`; }

  function selectCourse(idx, resetRace = false) {
    state.courseIdx = Math.max(0, Math.min(COURSES.length - 1, idx));
    const c = COURSES[state.courseIdx];
    state.deathRace = !!c.deathRace;
    hudCourseName.textContent = c.name;
    state.rainOn = c.defaultRain;
    if (btnRain) btnRain.classList.toggle('active', state.rainOn);
    if (weaponPad) weaponPad.classList.toggle('show', state.deathRace);
    if (hudWrecksWrap) hudWrecksWrap.style.display = state.deathRace ? 'inline' : 'none';
    if (menuDrawer) menuDrawer.classList.remove('open');
    document.querySelectorAll('.hud-btn[data-course]').forEach((b) => b.classList.toggle('active', Number(b.dataset.course) === state.courseIdx));
    document.querySelectorAll('.track-card').forEach((card) => card.classList.toggle('selected', Number(card.dataset.course) === state.courseIdx));
    applyVehicleSkinsForCourse(state.deathRace);
    buildCourseScenery(state.courseIdx);
    updateTrackOrigin();
    updateCurvedRoadRibbons();
    if (resetRace) resetRaceState();
  }

  function resetRaceState() {
    state.worldDist = 0; state.speed = 34; state.playerX = 0; state.playerVx = 0;
    state.steer = 0; state.spinAngle = 0; state.spinVel = 0; state.damageSmokeTimer = 0;
    state.camShake = 0; state.nitro = 100; state.boosting = false; state.score = 0;
    state.bestMph = 0; state.finished = false; state.rank = 8; state.prevRank = 8;
    state.radioTimer = 16; state.sceneryVoiceTimer = 26; state.finalLapCalled = false;
    state.crowdCheer = 0.5; state.recentVoices = [];
    state.wrecks = 0; state.missiles = state.missileMax; state.missileRegenTimer = 0;
    state.gunCooldown = 0; state.muzzleFlashTimer = 0; state.wheelSteer = 0;
    segments.forEach((seg, i) => { seg.worldS = (i - 1) * SEG_LEN; });
    while (projectiles.length > 0) { const p = projectiles.pop(); scene.remove(p.mesh); }

    rivals.forEach((rv, i) => {
      rv.dist = 36 + i * 58;
      rv.laneX = ((i % 3) - 1) * 4.8;
      rv.targetLaneX = rv.laneX;
      rv.speed = 56 + i * 3.8;
      rv.passedByPlayer = false;
      rv.spinAngle = 0; rv.spinVel = 0; rv.burnTimer = 0; rv.hitCooldown = 0; rv.hp = 100;
    });
  }

  function startRace() {
    initAudio();
    resetRaceState();
    state.running = true;
    startOverlay.classList.add('hidden');
    playVoice('start', true);
  }

  function syncCamVisibility() {
    btnCam.textContent = state.camMode === 1 ? '1ST CAM' : '3RD CAM';
    btnCam.classList.toggle('active', state.camMode === 1);
    playerCar.visible = (state.camMode === 0);
    cockpitCanvas.style.display = state.camMode === 1 ? 'block' : 'none';
    gaugeCanvas.style.display = state.camMode === 0 ? 'block' : 'none';
    if (wheelPad) wheelPad.classList.toggle('cockpit-mode', state.camMode === 1);
    if (state.camMode === 0) cockpitCtx.clearRect(0, 0, cockpitCanvas.width, cockpitCanvas.height);
    else gaugeCtx.clearRect(0, 0, gaugeCanvas.width, gaugeCanvas.height);
  }

  function toggleCamMode() {
    state.camMode = (state.camMode + 1) % 2;
    syncCamVisibility();
  }

  // ── Input Bindings ────────────────────────────────────────────────────────
  window.addEventListener('keydown', (e) => {
    const k = e.code;
    if (k === 'ArrowLeft' || k === 'KeyA') state.keys.left = true;
    if (k === 'ArrowRight' || k === 'KeyD') state.keys.right = true;
    if (k === 'ArrowUp' || k === 'KeyW') state.keys.up = true;
    if (k === 'ArrowDown' || k === 'KeyS') state.keys.down = true;
    if (k === 'Space' || k === 'ShiftLeft' || k === 'ShiftRight') {
      if (!state.keys.nitro && state.running && state.nitro > 25) playVoice('nitro');
      state.keys.nitro = true;
    }
    if (k === 'KeyC') toggleCamMode();
    if (k === 'KeyF') toggleFullscreen();
    if (k === 'KeyX' || k === 'KeyJ') state.keys.gun = true;
    if (k === 'KeyM' || k === 'KeyK') fireHomingMissile();
    if (k === 'Digit1') selectCourse(0, false);
    if (k === 'Digit2') selectCourse(1, false);
    if (k === 'Digit3') selectCourse(2, false);
    if (k === 'Digit4') selectCourse(3, false);
  });

  window.addEventListener('keyup', (e) => {
    const k = e.code;
    if (k === 'ArrowLeft' || k === 'KeyA') state.keys.left = false;
    if (k === 'ArrowRight' || k === 'KeyD') state.keys.right = false;
    if (k === 'ArrowUp' || k === 'KeyW') state.keys.up = false;
    if (k === 'ArrowDown' || k === 'KeyS') state.keys.down = false;
    if (k === 'KeyX' || k === 'KeyJ') state.keys.gun = false;
    if (k === 'Space' || k === 'ShiftLeft' || k === 'ShiftRight') state.keys.nitro = false;
  });

  document.querySelectorAll('.hud-btn[data-course], .track-card').forEach((el) => {
    el.addEventListener('click', () => selectCourse(Number(el.dataset.course), false));
  });

  btnPlay.addEventListener('click', startRace);
  btnCam.addEventListener('click', toggleCamMode);
  btnAuto.addEventListener('click', () => {
    state.autoGas = !state.autoGas;
    btnAuto.classList.toggle('active', state.autoGas);
    showToast(state.autoGas ? 'AUTO-GAS ON' : 'MANUAL GAS PEDAL');
  });
  btnRain.addEventListener('click', () => {
    state.rainOn = !state.rainOn;
    btnRain.classList.toggle('active', state.rainOn);
  });
  btnSfx.addEventListener('click', () => {
    state.sfxOn = !state.sfxOn;
    btnSfx.classList.toggle('active', state.sfxOn);
  });
  btnVoice.addEventListener('click', () => {
    state.voiceOn = !state.voiceOn;
    btnVoice.classList.toggle('active', state.voiceOn);
    if (!state.voiceOn && activeVoiceEl) { activeVoiceEl.pause(); radioBanner.classList.remove('show'); }
  });

  const bindPedal = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e) => { e.preventDefault(); initAudio(); state.keys[key] = true; el.classList.add('pressed'); if (key === 'nitro' && state.running && state.nitro > 25) playVoice('nitro'); };
    const up = () => { state.keys[key] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  };
  bindPedal('t-brake', 'down');
  bindPedal('t-nitro', 'nitro');
  bindPedal('t-gas', 'up');
  bindPedal('t-gun', 'gun');
  const btnMissile = document.getElementById('t-missile');
  if (btnMissile) {
    btnMissile.addEventListener('pointerdown', (e) => {
      e.preventDefault(); initAudio(); btnMissile.classList.add('pressed'); fireHomingMissile();
    });
    const upM = () => btnMissile.classList.remove('pressed');
    btnMissile.addEventListener('pointerup', upM);
    btnMissile.addEventListener('pointercancel', upM);
    btnMissile.addEventListener('pointerleave', upM);
  }
  if (btnMenu && menuDrawer) {
    btnMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      menuDrawer.classList.toggle('open');
      btnMenu.classList.toggle('active', menuDrawer.classList.contains('open'));
    });
  }
  // Interactive Real Steering Wheel Touch/Mouse Drag Control!
  if (wheelPad) {
    let wheelActive = false;
    let wheelPointerId = null;
    const updateWheelFromEvent = (e) => {
      const rect = wheelPad.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const dx = (e.clientX - cx) / (rect.width * 0.42);
      state.wheelSteer = Math.max(-1, Math.min(1, dx));
    };
    wheelPad.addEventListener('pointerdown', (e) => {
      e.preventDefault(); initAudio();
      wheelActive = true; wheelPointerId = e.pointerId;
      if (wheelPad.setPointerCapture) { try { wheelPad.setPointerCapture(e.pointerId); } catch (_) {} }
      updateWheelFromEvent(e);
    });
    wheelPad.addEventListener('pointermove', (e) => {
      if (!wheelActive || (wheelPointerId !== null && e.pointerId !== wheelPointerId)) return;
      e.preventDefault();
      updateWheelFromEvent(e);
    });
    const releaseWheel = () => { wheelActive = false; wheelPointerId = null; state.wheelSteer = 0; };
    wheelPad.addEventListener('pointerup', releaseWheel);
    wheelPad.addEventListener('pointercancel', releaseWheel);
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    lensCanvas.width = w; lensCanvas.height = h;
    cockpitCanvas.width = w; cockpitCanvas.height = h;
  }
  window.addEventListener('resize', onResize);
  onResize();

  // ── Main 60 FPS Simulation & Render Loop ──────────────────────────────────
  let lastT = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) * 0.001));
    lastT = now;
    state.time += dt;

    if (state.running && !state.finished) {
      const wantsGas = state.keys.up || state.autoGas;
      const wantsBoost = state.keys.nitro && state.nitro > 4;
      state.boosting = wantsBoost;
      if (wantsBoost) state.nitro = Math.max(0, state.nitro - dt * 25);
      else state.nitro = Math.min(100, state.nitro + dt * 8.5);

      if (state.keys.down) {
        state.speed = Math.max(10, state.speed - dt * 58);
      } else if (wantsBoost) {
        state.speed += (state.nitroSpeed - state.speed) * Math.min(1, dt * 1.25);
      } else if (wantsGas) {
        const target = state.keys.up ? state.maxSpeed : state.maxSpeed * 0.88;
        state.speed += (target - state.speed) * Math.min(1, dt * 0.68);
      } else {
        // Real coasting / engine braking when off the GAS pedal!
        state.speed = Math.max(8, state.speed - dt * 14);
      }

      // Interactive Steering Wheel + Keyboard + Phone Tilt Steering + Centrifugal Pull
      const keySteer = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
      const combinedSteer = Math.max(-1, Math.min(1, keySteer + state.wheelSteer + (state.tiltOn ? state.tiltSteer : 0)));
      state.steer += (combinedSteer - state.steer) * Math.min(1, dt * 11);

      // Death Race Weapons Update (Minigun & Missile Regeneration)
      if (state.gunCooldown > 0) state.gunCooldown -= dt;
      if (state.muzzleFlashTimer > 0) state.muzzleFlashTimer -= dt;
      if (state.deathRace) {
        if (state.keys.gun && state.gunCooldown <= 0) fireMinigunBurst();
        if (state.missiles < state.missileMax) {
          state.missileRegenTimer += dt;
          if (state.missileRegenTimer >= 10.0) {
            state.missileRegenTimer = 0;
            state.missiles += 1;
            showToast('MISSILE READY!');
          }
        }
      }

      // Spin-out angular physics decay
      if (Math.abs(state.spinVel) > 0.05 || Math.abs(state.spinAngle) > 0.02) {
        state.spinAngle += state.spinVel * dt;
        state.spinVel *= Math.pow(0.16, dt);
        if (Math.abs(state.spinVel) < 0.35) {
          state.spinAngle *= Math.pow(0.04, dt);
        }
      } else {
        state.spinAngle = 0; state.spinVel = 0;
      }

      const centrifugal = -trackOrigin.ddx * state.speed * state.speed * 0.085;
      state.playerVx = state.steer * 15.0 + centrifugal + Math.sin(state.spinAngle) * 6.5;
      state.playerX += state.playerVx * dt;

      // Hard Barrier Collision Check!
      if (Math.abs(state.playerX) > LANE_MAX) {
        const hitSign = Math.sign(state.playerX);
        state.playerX = hitSign * LANE_MAX;
        if (state.speed > 45 && Math.abs(state.spinVel) < 1.0) {
          state.speed *= 0.68;
          state.spinVel = -hitSign * 7.2;
          state.damageSmokeTimer = 3.2;
          triggerCrashExplosion(state.playerX + hitSign * 0.9, 0.5, 0.2);
          showToast('BARRIER IMPACT — SPIN OUT!');
          playVoice('spinout');
        }
      }

      state.worldDist += state.speed * dt;
      state.score += Math.floor(state.speed * dt * (wantsBoost ? 2.4 : 1.0));
      const mph = Math.round(state.speed * 2.23694);
      if (mph > state.bestMph) state.bestMph = mph;

      // Dynamic 20-Voice Non-Repeating Commentary & Radio Triggers
      state.radioTimer -= dt;
      if (state.radioTimer <= 0) {
        state.radioTimer = 20 + Math.random() * 10;
        if (state.deathRace) playRandomVoice(['fury_guns', 'radio', 'box_stay', 'halfway']);
        else playRandomVoice(['radio', 'pit_tire', 'box_stay', 'apex_210', 'slipstream', 'halfway']);
      }
      state.sceneryVoiceTimer -= dt;
      if (state.sceneryVoiceTimer <= 0) {
        state.sceneryVoiceTimer = 28 + Math.random() * 12;
        if (state.deathRace) playRandomVoice(['fury_guns', 'fury_ram', 'halfway']);
        else playRandomVoice(state.courseIdx === 0 ? ['fog', 'two_wide', 'apex_210'] : ['two_wide', 'slipstream', 'pit_tire']);
      }
      if (!state.finalLapCalled && state.worldDist > RACE_DIST_M - 820) {
        state.finalLapCalled = true;
        playVoice('lap_final', true);
      }

      if (state.worldDist >= RACE_DIST_M) {
        state.finished = true;
        state.running = false;
        overlayTitle.textContent = `FINISHED ${ordinal(state.rank)}!`;
        overlaySub.textContent = `Top Speed ${state.bestMph} MPH • Score ${state.score.toLocaleString()} • Switch track or race again!`;
        btnPlay.textContent = 'RACE AGAIN';
        startOverlay.classList.remove('hidden');
      }
    } else if (!state.running && !state.finished) {
      state.speed = 48;
      state.worldDist += state.speed * dt;
      state.playerX = Math.sin(state.time * 0.55) * 3.2;
      state.steer = Math.cos(state.time * 0.55) * 0.35;
    }

    // 1. Update Track & Ribbons
    updateTrackOrigin();
    updateCurvedRoadRibbons();

    // 2. Smooth Persistent Scenery Streaming (Zero-Jump Recycling Behind Camera!)
    const totalSpan = NUM_SEGS * SEG_LEN;
    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = segments[i];
      while (seg.worldS < state.worldDist - SEG_LEN) seg.worldS += totalSpan;
      while (seg.worldS > state.worldDist + totalSpan - SEG_LEN) seg.worldS -= totalSpan;
      const tr = getLocalTrack(seg.worldS - state.worldDist);
      seg.group.position.set(tr.x, tr.y, tr.z);
      seg.group.rotation.set(tr.pitch, tr.yaw, tr.bank);
    }
    if (skyBlimp) {
      const trFar = getLocalTrack(195);
      skyBlimp.position.set(trFar.x + Math.sin(state.time * 0.35) * 14, trFar.y + 52, -195);
    }

    // Crowd Camera Flashes & Explosion Light Decay
    for (let i = 0; i < courseFlashes.length; i++) {
      const fl = courseFlashes[i];
      fl.timer -= dt;
      if (fl.timer <= 0) { fl.timer = 1.2 + Math.random() * 3.6; fl.sp.material.opacity = 1.0; }
      else if (fl.sp.material.opacity > 0) fl.sp.material.opacity = Math.max(0, fl.sp.material.opacity - dt * 7.5);
    }
    if (explosionLight.intensity > 0) explosionLight.intensity = Math.max(0, explosionLight.intensity - dt * 42);
    if (state.camShake > 0) state.camShake = Math.max(0, state.camShake - dt * 1.6);

    // 3. Position Player Hypercar + Tire Smoke / Water Spray / Damage Fire!
    const playerBank = trackOrigin.bank;
    const py = state.playerX * Math.sin(playerBank);
    playerCar.position.set(state.playerX, py, 0);
    playerCar.rotation.set(
      state.boosting ? 0.028 : (state.keys.down ? -0.028 : 0),
      -state.steer * 0.14 + state.spinAngle,
      playerBank - state.steer * 0.06
    );
    playerCar.userData.wheels.forEach((w) => { w.rotation.x -= state.speed * dt * 2.4; });
    // Hide flat rear facade cleanly when player spins sideways so 3D chassis shines!
    if (playerCar.userData.carBody) {
      const spinAbs = Math.abs(Math.sin(state.spinAngle));
      playerCar.userData.carBody.visible = (spinAbs < 0.32);
    }
    if (playerCar.userData.muzzleSprites && playerCar.userData.muzzleSprites.length) {
      const firingNow = state.deathRace && state.muzzleFlashTimer > 0;
      playerCar.userData.muzzleSprites.forEach((mf) => {
        mf.material.opacity = firingNow ? (0.82 + Math.random() * 0.18) : 0;
        const sc = 1.45 + Math.random() * 0.95;
        mf.scale.set(sc, sc, 1);
      });
      if (playerCar.userData.muzzleLight) playerCar.userData.muzzleLight.intensity = firingNow ? (14 + Math.random() * 8) : 0;
    }
    playerCar.userData.flames.forEach((fl) => {
      fl.material.opacity = state.boosting ? (0.68 + Math.random() * 0.32) : 0.0;
      fl.scale.set(1, 0.8 + Math.random() * 0.7, 1);
    });
    if (playerCar.userData.brakeLight) playerCar.userData.brakeLight.intensity = state.keys.down ? 10.5 : 4.2;

    // Tire Smoke on Drift / Hard Braking / Spin-Out!
    if (state.drifting || Math.abs(state.spinVel) > 1.2) {
      spawnVfx('smoke', state.playerX - 1.05, py + 0.35, 1.5, (Math.random() - 0.5) * 2.4, 1.8, 9, 1.35, 0.58, 0.65);
      spawnVfx('smoke', state.playerX + 1.05, py + 0.35, 1.5, (Math.random() - 0.5) * 2.4, 1.8, 9, 1.35, 0.58, 0.65);
    } else if (state.rainOn && state.speed > 20 && Math.random() < 0.65) {
      spawnVfx('spray', state.playerX - 1.05, py + 0.32, 1.6, (Math.random() - 0.5) * 2.0, 1.6, 12, 1.1, 0.36, 0.42);
      spawnVfx('spray', state.playerX + 1.05, py + 0.32, 1.6, (Math.random() - 0.5) * 2.0, 1.6, 12, 1.1, 0.36, 0.42);
    }
    if (state.damageSmokeTimer > 0) {
      state.damageSmokeTimer -= dt;
      if (Math.random() < 0.55) {
        spawnVfx('darksmoke', state.playerX, py + 0.9, 0.4, (Math.random() - 0.5) * 1.8, 2.8, 8, 1.4, 0.65, 0.58);
        if (Math.random() < 0.35) spawnVfx('fire', state.playerX, py + 0.7, 0.5, 0, 2.2, 6, 1.1, 0.28, 0.8);
      }
    }

    // 4. Update 7 Rivals + Real Physics Collisions, Spin-Outs & Fireball Explosions!
    let aheadCount = 0;
    rivals.forEach((rv) => {
      rv.dist += rv.speed * dt;
      if (rv.hitCooldown > 0) rv.hitCooldown -= dt;
      if (Math.abs(rv.spinVel) > 0.05) {
        rv.spinAngle += rv.spinVel * dt;
        rv.spinVel *= Math.pow(0.22, dt);
      } else {
        rv.spinAngle *= Math.pow(0.05, dt);
      }

      rv.laneTimer -= dt;
      if (rv.laneTimer <= 0) {
        rv.laneTimer = 2.5 + Math.random() * 3.0;
        rv.targetLaneX = (Math.floor(Math.random() * 3) - 1) * 4.8;
      }
      rv.laneX += (rv.targetLaneX - rv.laneX) * Math.min(1, dt * 2.2);

      const relAhead = rv.dist - state.worldDist;
      if (relAhead > 0) aheadCount++;
      if (relAhead < -38 && state.worldDist < RACE_DIST_M - 320) {
        rv.dist = state.worldDist + 240 + Math.random() * 90;
        rv.passedByPlayer = false; rv.burnTimer = 0; rv.spinAngle = 0; rv.spinVel = 0;
      }

      const visible = relAhead > -22 && relAhead < 320;
      rv.mesh.visible = visible;
      if (visible) {
        const tr = getLocalTrack(relAhead);
        const cb = Math.cos(tr.bank), sb = Math.sin(tr.bank);
        const rx = tr.x + rv.laneX * cb, ry = tr.y + rv.laneX * sb;
        rv.mesh.position.set(rx, ry, tr.z);
        rv.mesh.rotation.set(tr.pitch, tr.yaw + rv.spinAngle, tr.bank);
        rv.mesh.userData.wheels.forEach((w) => { w.rotation.x -= rv.speed * dt * 2.4; });
        if (rv.mesh.userData.carBody) {
          rv.mesh.userData.carBody.visible = (Math.abs(Math.sin(rv.spinAngle)) < 0.30);
        }

        if (rv.burnTimer > 0) {
          rv.burnTimer -= dt;
          if (Math.random() < 0.6) {
            spawnVfx('fire', rx, ry + 0.9, tr.z, 0, 2.6, 5, 1.8, 0.35, 0.85);
            spawnVfx('darksmoke', rx, ry + 1.3, tr.z, (Math.random() - 0.5) * 2, 3.4, 7, 2.2, 0.75, 0.62);
          }
        }

        // REAL 3D CAR-TO-CAR COLLISION PHYSICS!
        if (state.running && rv.hitCooldown <= 0 && Math.abs(relAhead) < 4.6) {
          const lateralGap = Math.abs(state.playerX - rv.laneX);
          if (lateralGap < 2.35) {
            rv.hitCooldown = 1.4;
            const pushDir = state.playerX >= rv.laneX ? 1 : -1;
            const relSpeed = Math.abs(state.speed - rv.speed);
            if (state.deathRace) {
              // Armored War-Rig Ramming: Knock raiders flying into fireball wrecks!
              rv.spinVel = -pushDir * 15.0;
              rv.laneX = Math.max(-LANE_MAX, Math.min(LANE_MAX, rv.laneX - pushDir * 4.8));
              rv.burnTimer = 5.0;
              rv.hp = 0;
              rv.speed = Math.max(12, rv.speed * 0.35);
              state.speed = Math.max(38, state.speed * 0.88);
              state.wrecks += 1;
              state.score += 500;
              triggerCrashExplosion(rx, ry + 0.8, tr.z);
              showToast('ARMOR RAM — RAIDER WRECKED +500!');
              playRandomVoice(['fury_ram', 'crash'], true);
            } else {
              // Spin both cars + fireball explosion!
              rv.spinVel = -pushDir * (8.5 + relSpeed * 0.12);
              rv.laneX = Math.max(-LANE_MAX, Math.min(LANE_MAX, rv.laneX - pushDir * 2.8));
              rv.burnTimer = 3.5;
              state.spinVel = pushDir * Math.min(10.5, 5.2 + relSpeed * 0.14);
              state.playerX = Math.max(-LANE_MAX, Math.min(LANE_MAX, state.playerX + pushDir * 1.9));
              state.speed = Math.max(22, state.speed * 0.62);
              state.damageSmokeTimer = 3.6;
              triggerCrashExplosion((state.playerX + rx) * 0.5, (py + ry) * 0.5 + 0.5, tr.z * 0.5);
              showToast('FIREBALL CRASH — SPIN OUT!');
              playVoice('crash', true);
            }
          }
        }

        // Clean Overtake / Near Miss
        if (state.running && !rv.passedByPlayer && relAhead < -1.5 && relAhead > -9) {
          rv.passedByPlayer = true;
          const lateralGap = Math.abs(state.playerX - rv.laneX);
          playPassWhoosh((rv.laneX - state.playerX) / 8.0);
          state.crowdCheer = Math.min(1.0, state.crowdCheer + 0.65);
          if (lateralGap < 4.3) {
            state.nitro = Math.min(100, state.nitro + 18);
            state.score += 260;
            showToast('NEAR MISS +NITRO!');
            playRandomVoice(['overtake', 'close', 'two_wide', 'apex_210']);
          } else {
            state.score += 120;
            playRandomVoice(['overtake', 'slipstream', 'apex_210', 'two_wide']);
          }
        }
      }
    });

    state.rank = Math.min(8, 1 + aheadCount);
    if (state.running && state.rank === 1 && state.prevRank > 1) {
      showToast('P1 — RACE LEADER!');
      state.crowdCheer = 1.0;
      playVoice('lead', true);
    }
    state.prevRank = state.rank;

    // 4b. Update Death Race Projectiles (Minigun Tracers & Homing Missiles)
    for (let pi = projectiles.length - 1; pi >= 0; pi--) {
      const pr = projectiles[pi];
      pr.life -= dt;
      pr.dist += pr.speed * dt;
      if (pr.type === 'missile' && pr.target) {
        pr.laneX += (pr.target.laneX - pr.laneX) * Math.min(1, dt * 7.5);
      }
      const relD = pr.dist - state.worldDist;
      const tr = getLocalTrack(Math.max(0, relD));
      const trNext = getLocalTrack(Math.max(0, relD + 6.0));
      const hOff = pr.type === 'missile' ? 1.22 : 0.94;
      const px = tr.x + pr.laneX * Math.cos(tr.bank);
      const pyP = tr.y + pr.laneX * Math.sin(tr.bank) + hOff;
      pr.mesh.position.set(px, pyP, tr.z);
      pr.mesh.lookAt(
        trNext.x + pr.laneX * Math.cos(trNext.bank),
        trNext.y + pr.laneX * Math.sin(trNext.bank) + hOff,
        trNext.z
      );
      if (pr.type === 'missile' && Math.random() < 0.85) {
        spawnVfx('fire', px, pyP, tr.z + 1.2, 0, 0.8, 4, 1.1, 0.25, 0.85);
        spawnVfx('smoke', px, pyP, tr.z + 1.8, 0, 1.2, 6, 1.3, 0.45, 0.55);
      }

      let hit = false;
      for (let ri = 0; ri < rivals.length; ri++) {
        const rv = rivals[ri];
        if (Math.abs(rv.dist - pr.dist) < (pr.type === 'missile' ? 7.5 : 5.5) && Math.abs(rv.laneX - pr.laneX) < (pr.type === 'missile' ? 3.2 : 2.3)) {
          hit = true;
          if (pr.type === 'missile') {
            rv.hp = 0; rv.burnTimer = 5.5; rv.spinVel = (Math.random() > 0.5 ? 1 : -1) * 16;
            rv.speed = Math.max(12, rv.speed * 0.28);
            state.wrecks += 1; state.score += 750;
            triggerCrashExplosion(px, pyP, tr.z);
            showToast('DIRECT HIT — RAIDER DESTROYED +750!');
            playRandomVoice(['fury_missile', 'fury_ram', 'crash'], true);
          } else {
            rv.hp = (rv.hp === undefined ? 100 : rv.hp) - 22;
            spawnVfx('fire', px, pyP, tr.z, 0, 1.5, 4, 1.2, 0.22, 0.9);
            if (rv.hp <= 0 && rv.burnTimer <= 0.1) {
              rv.burnTimer = 4.5; rv.spinVel = (Math.random() > 0.5 ? 1 : -1) * 13;
              rv.speed = Math.max(14, rv.speed * 0.38);
              state.wrecks += 1; state.score += 400;
              triggerCrashExplosion(px, pyP, tr.z);
              showToast('MINIGUN TAKEDOWN +400!');
            }
          }
          break;
        }
      }
      if (hit || pr.life <= 0 || relD > 280) {
        scene.remove(pr.mesh);
        projectiles.splice(pi, 1);
      }
    }

    // 5. Update Volumetric Smoke / Fire / Spray VFX Pool & Rain
    for (let i = 0; i < VFX_POOL; i++) {
      const s = vfxSprites[i];
      if (s.life > 0) {
        s.life += dt;
        if (s.life >= s.maxLife) { s.life = 0; s.sp.material.opacity = 0; }
        else {
          const p = s.life / s.maxLife;
          s.sp.position.x += s.vx * dt; s.sp.position.y += s.vy * dt; s.sp.position.z += s.vz * dt;
          const sc = s.baseScale * (1 + p * s.grow);
          s.sp.scale.set(sc, sc * 0.85, 1);
          s.sp.material.opacity = (1 - p) * s.maxOp;
        }
      }
    }

    rainLines.visible = state.rainOn;
    if (state.rainOn) {
      const rp = rainGeo.attributes.position.array;
      const fallZ = (state.speed * 0.85 + 24) * dt, fallY = 34 * dt;
      for (let i = 0; i < RAIN_COUNT; i++) {
        let x = rp[i * 6 + 0], y = rp[i * 6 + 1] - fallY, z = rp[i * 6 + 2] + fallZ;
        if (y < 0 || z > 18) { x = state.playerX + (Math.random() - 0.5) * 44; y = 14 + Math.random() * 14; z = -12 - Math.random() * 135; }
        rp[i * 6 + 0] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z;
        rp[i * 6 + 3] = x - 0.08; rp[i * 6 + 4] = y - 1.35; rp[i * 6 + 5] = z + 1.9;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // 6. Area Lights & Sky Orientation
    const cColors = COURSES[state.courseIdx].neonColors;
    const cIdx = Math.floor(state.worldDist / 26) % cColors.length;
    poolLightL.color.setHex(cColors[cIdx]); poolLightR.color.setHex(cColors[(cIdx + 1) % cColors.length]);
    poolLightL.position.set(-HALF_ROAD + 1.2, 7.8, -14); poolLightR.position.set(HALF_ROAD - 1.2, 7.8, -22);
    if (skyMesh) { skyMesh.rotation.x = Math.atan(trackOrigin.dy) * 0.55; skyMesh.rotation.y = -trackOrigin.dx * 0.25; }

    // 7. Camera Rig (3rd-Person Broadcast Chase vs 1st-Person Hypercar Cockpit!)
    const lookTr = getLocalTrack(38);
    const targetFov = (state.camMode === 1 ? 70 : 60) + (state.speed / 120) * 14 + (state.boosting ? 7 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    const shakeX = state.camShake > 0 ? (Math.random() - 0.5) * state.camShake * 1.1 : 0;
    const shakeY = state.camShake > 0 ? (Math.random() - 0.5) * state.camShake * 0.8 : 0;

    if (state.camMode === 0) {
      // Slightly elevated 3rd-person chase cam so 3D player car stays prominently visible above the center wheel!
      camera.position.set(state.playerX * 0.78 + shakeX, py + 3.45 + shakeY, 7.95);
      camera.lookAt(lookTr.x * 0.45 + state.playerX * 0.35, lookTr.y * 0.45 + 0.55, -36);
      camera.rotation.z += (playerBank * 0.42 - state.steer * 0.025);
    } else {
      // 1st-Person Driver Eye View (inside hypercar windshield!)
      camera.position.set(state.playerX + shakeX * 0.6, py + 1.18 + shakeY * 0.6, -0.35);
      camera.lookAt(lookTr.x * 0.55 + state.playerX * 0.3 + Math.sin(state.spinAngle) * 14, lookTr.y * 0.55 + 1.0, -40);
      camera.rotation.z += (playerBank * 0.55 - state.steer * 0.04);
    }

    // 8. Update HUD, Gauges, Steering Wheel Visual, Cockpit & Audio
    const curLap = Math.min(TOTAL_LAPS, 1 + Math.floor(state.worldDist / LAP_DIST_M));
    hudPos.textContent = ordinal(state.rank);
    if (hudLap) hudLap.textContent = `${curLap}/${TOTAL_LAPS}`;
    hudDist.textContent = `${Math.max(0, (RACE_DIST_M - state.worldDist) / 1609.344).toFixed(2)} mi`;
    hudScore.textContent = state.score.toLocaleString();
    hudBest.textContent = `${state.bestMph} MPH`;
    if (hudWrecks) hudWrecks.textContent = String(state.wrecks);
    if (hudMissiles) hudMissiles.textContent = String(state.missiles);
    if (touchWheelImg) {
      touchWheelImg.style.transform = `rotate(${(state.steer * 68).toFixed(1)}deg)`;
    }

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) hudToast.classList.remove('show');
    }

    try { renderer.render(scene, camera); } catch (_) {}
    try { updateAudio(dt); } catch (_) {}
    try { renderLensDroplets(dt); } catch (_) {}
    try { renderAnalogGaugeCluster(); } catch (_) {}
    try { renderFirstPersonCockpit(dt); } catch (_) {}
  }

  // ── QA / Inspection API ───────────────────────────────────────────────────
  window.__apexSetCourse = (idx, worldDistOverride) => {
    selectCourse(idx, false);
    if (typeof worldDistOverride === 'number') state.worldDist = worldDistOverride;
    updateTrackOrigin();
    updateCurvedRoadRibbons();
    return COURSES[state.courseIdx].name;
  };
  window.__apexSetCam = (mode) => {
    state.camMode = mode ? 1 : 0;
    syncCamVisibility();
  };
  window.__apexTriggerCrash = () => {
    triggerCrashExplosion(state.playerX + 1.2, 0.8, -6.5);
    state.spinVel = 5.5;
    showToast('FIREBALL CRASH — SPIN OUT!');
  };
  window.__apexSetSteer = (val) => { state.wheelSteer = Math.max(-1, Math.min(1, Number(val) || 0)); };
  window.__apexFireGun = (on) => { state.keys.gun = !!on; if (on) fireMinigunBurst(); };
  window.__apexFireMissile = () => { fireHomingMissile(); };
  window.__apexDebug = () => ({
    course: COURSES[state.courseIdx].name,
    deathRace: state.deathRace,
    camMode: state.camMode,
    worldDist: Math.round(state.worldDist),
    raceDistMiles: Number((RACE_DIST_M / 1609.344).toFixed(2)),
    lap: Math.min(TOTAL_LAPS, 1 + Math.floor(state.worldDist / LAP_DIST_M)),
    speedMph: Math.round(state.speed * 2.23694),
    steer: Number(state.steer.toFixed(2)),
    wrecks: state.wrecks,
    missiles: state.missiles,
    projectiles: projectiles.length,
    segWorldS: segments.slice(0, 4).map((s) => Math.round(s.worldS)),
    voiceClips: Object.keys(VOICE_CLIPS).length
  });

  selectCourse(0, true);
  syncCamVisibility();
  requestAnimationFrame(tick);
})();
