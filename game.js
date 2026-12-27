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
  const hudDist = document.getElementById('hud-dist');
  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudCourseName = document.getElementById('hud-course-name');
  const hudToast = document.getElementById('hud-toast');
  const startOverlay = document.getElementById('start-overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySub = document.getElementById('overlay-sub');
  const btnPlay = document.getElementById('btn-play');
  const btnCam = document.getElementById('btn-cam');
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
  const fireExplosionTex = loadSpriteTex('./assets/fire_explosion.png');
  const smokeCloudTex = loadSpriteTex('./assets/smoke_cloud.png');
  const castleTex = loadSpriteTex('./assets/landmark_castle.png');
  const pagodaTex = loadSpriteTex('./assets/landmark_pagoda.png');
  const pyramidTex = loadSpriteTex('./assets/landmark_pyramid.png');

  // ── Course Definitions ────────────────────────────────────────────────────
  const COURSES = [
    {
      id: 0,
      name: 'NEON METRO GP',
      skyTop: '#040818',
      skyMid: '#0d1b3e',
      skyHorizon: '#2a2252',
      fogColor: 0x0c1329,
      fogDensity: 0.0033,
      ambient: 0x627ab0,
      sunColor: 0x9ed4ff,
      sunIntensity: 1.65,
      defaultRain: true,
      curveAmp1: 21, curveFreq1: 0.0052, curveAmp2: 11, curveFreq2: 0.0115,
      hillAmp1: 6.4, hillFreq1: 0.0072, hillAmp2: 3.0, hillFreq2: 0.0155,
      bankScale: 0.28,
      neonColors: [0x00e8ff, 0xff2a9d, 0xff8c1a, 0x20ffaa, 0x9b5cff]
    },
    {
      id: 1,
      name: 'GRAND PRIX STADIUM',
      skyTop: '#070f26',
      skyMid: '#182b54',
      skyHorizon: '#423d68',
      fogColor: 0x16203a,
      fogDensity: 0.0026,
      ambient: 0x8ea3cc,
      sunColor: 0xfff1dc,
      sunIntensity: 2.15,
      defaultRain: true,
      curveAmp1: 27, curveFreq1: 0.0048, curveAmp2: 13, curveFreq2: 0.0102,
      hillAmp1: 8.5, hillFreq1: 0.0064, hillAmp2: 3.8, hillFreq2: 0.014,
      bankScale: 0.38,
      neonColors: [0xfff0d4, 0xffd8a8, 0xffe8c8, 0xff8855]
    },
    {
      id: 2,
      name: 'ANCIENT CANYON',
      skyTop: '#161b3e',
      skyMid: '#5a325c',
      skyHorizon: '#ef8648',
      fogColor: 0x4c2f44,
      fogDensity: 0.0023,
      ambient: 0xaa8678,
      sunColor: 0xffb268,
      sunIntensity: 2.35,
      defaultRain: false,
      curveAmp1: 35, curveFreq1: 0.0054, curveAmp2: 17, curveFreq2: 0.012,
      hillAmp1: 13.5, hillFreq1: 0.0068, hillAmp2: 6.0, hillFreq2: 0.0148,
      bankScale: 0.34,
      neonColors: [0xffaa44, 0xff6633, 0xffe088]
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
  const RACE_DIST_M = 4023; // 2.50 miles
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
    autoGas: true,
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
    lap_final: { src: './audio/comm_lap_final.mp3', speaker: 'LIVE BOOTH • MARTIN & CHLOE', teamRadio: false, caption: '"Final stretch now, less than half a mile to the checkered flag! Empty the boost tank!"' },
    pit_tire:  { src: './audio/comm_pit_tire.mp3',  speaker: 'TEAM RADIO • RACE ENGINEER',  teamRadio: true,  caption: '"Box radio check. Rear tire temps are climbing, watch wheelspin exiting the hairpins. Keep it pinned!"' }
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
    if (!force && (now - state.lastVoiceTime < 8.5)) return;
    if (activeVoiceEl && !activeVoiceEl.paused && !force) return;
    if (!force && state.recentVoices.includes(key)) return;

    const meta = VOICE_CLIPS[key];
    const el = voiceElements[key];
    if (!meta || !el) return;

    if (activeVoiceEl && !activeVoiceEl.paused) {
      activeVoiceEl.pause();
      activeVoiceEl.currentTime = 0;
    }

    state.recentVoices.push(key);
    if (state.recentVoices.length > 4) state.recentVoices.shift();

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

  // ── Multi-Layer Web Audio Engine (V10 + Turbo + Crash Boom + Tire Squeal) ─
  let audioCtx = null;
  let audioReady = false;
  let masterGain, engOsc1, engOsc2, engSub, turboOsc, engFilter, engGain, turboGain;
  let sprayGain, sprayFilter, screechGain, screechFilter, crowdGain, crowdFilter, rainGain;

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

      engFilter = audioCtx.createBiquadFilter();
      engFilter.type = 'lowpass'; engFilter.frequency.value = 520; engFilter.Q.value = 3.2;
      engGain = audioCtx.createGain(); engGain.gain.value = 0.001;
      engFilter.connect(engGain); engGain.connect(masterGain);

      engOsc1 = audioCtx.createOscillator(); engOsc1.type = 'sawtooth'; engOsc1.frequency.value = 72; engOsc1.connect(engFilter);
      engOsc2 = audioCtx.createOscillator(); engOsc2.type = 'triangle'; engOsc2.frequency.value = 144; engOsc2.connect(engFilter);
      engSub = audioCtx.createOscillator(); engSub.type = 'sine'; engSub.frequency.value = 36;
      const subGain = audioCtx.createGain(); subGain.gain.value = 0.55;
      engSub.connect(subGain); subGain.connect(engGain);

      turboOsc = audioCtx.createOscillator(); turboOsc.type = 'sine'; turboOsc.frequency.value = 950;
      turboGain = audioCtx.createGain(); turboGain.gain.value = 0.001;
      turboOsc.connect(turboGain); turboGain.connect(masterGain);

      engOsc1.start(); engOsc2.start(); engSub.start(); turboOsc.start();

      const pinkBuf = makeNoiseBuffer(audioCtx, 3.0, true);
      const whiteBuf = makeNoiseBuffer(audioCtx, 2.0, false);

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
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g); g.connect(masterGain); osc.start(t); osc.stop(t + 0.11);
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

    const baseFreq = 58 + rpmFrac * 148 + (state.boosting ? 34 : 0);
    engOsc1.frequency.setTargetAtTime(baseFreq, t, 0.04);
    engOsc2.frequency.setTargetAtTime(baseFreq * 1.995, t, 0.04);
    engSub.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.04);
    engFilter.frequency.setTargetAtTime(340 + rpmFrac * 1650 + (state.boosting ? 950 : 0), t, 0.05);
    engGain.gain.setTargetAtTime(0.12 + rpmFrac * 0.14 + (state.boosting ? 0.08 : 0), t, 0.05);

    turboOsc.frequency.setTargetAtTime(780 + rpmFrac * 1750 + (state.boosting ? 650 : 0), t, 0.06);
    turboGain.gain.setTargetAtTime((rpmFrac > 0.52 || state.boosting) ? 0.032 : 0.004, t, 0.07);

    const speedFrac = Math.min(1, state.speed / 100);
    sprayGain.gain.setTargetAtTime(speedFrac * 0.15 * (state.rainOn ? 1.45 : 0.5), t, 0.08);
    sprayFilter.frequency.setTargetAtTime(1200 + speedFrac * 1800, t, 0.08);

    // Fierce tire squeal on hard braking, hard cornering, or spin-out!
    const slip = (state.keys.down && state.speed > 26 ? 0.85 : 0)
               + Math.abs(state.steer) * speedFrac * 0.9
               + Math.min(1.0, Math.abs(state.spinVel) * 0.35);
    state.drifting = slip > 0.58 && state.speed > 24;
    const screechAmt = state.drifting ? Math.min(0.14, (slip - 0.5) * 0.16) : 0.0001;
    screechGain.gain.setTargetAtTime(screechAmt, t, 0.05);
    screechFilter.frequency.setTargetAtTime(2250 + Math.sin(state.time * 18) * 180, t, 0.04);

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
  function buildSkyDome(course) {
    if (skyMesh) { scene.remove(skyMesh); skyMesh.geometry.dispose(); skyMesh.material.map.dispose(); skyMesh.material.dispose(); }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, course.skyTop); g.addColorStop(0.44, course.skyMid); g.addColorStop(0.62, course.skyHorizon); g.addColorStop(0.75, '#0b0f1c'); g.addColorStop(1.0, '#04060d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 30; i++) {
      const cx = Math.random() * 1024, cy = 120 + Math.random() * 165, rw = 80 + Math.random() * 140;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rw);
      cg.addColorStop(0, course.id === 2 ? 'rgba(255,190,120,0.34)' : 'rgba(130,175,255,0.16)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.22); ctx.beginPath(); ctx.arc(0, 0, rw, 0, Math.PI * 2); ctx.fillStyle = cg; ctx.fill(); ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(520, 28, 18), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }));
    scene.add(skyMesh);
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
    const uvs = new Float32Array((slices + 1) * 2 * 2);
    const indices = [];
    for (let i = 0; i <= slices; i++) {
      const t = i / slices;
      uvs[i * 4 + 0] = 0; uvs[i * 4 + 1] = t;
      uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = t;
      if (i < slices) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c); // Upward-facing winding
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return mesh;
  }

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map, roughnessMap: roadTex.roughnessMap, normalMap: roadTex.normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22), roughness: 0.26, metalness: 0.28, envMapIntensity: 2.6, side: THREE.DoubleSide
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
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide });
  const shoulderL = createRibbonMesh(ROAD_SLICES, groundMat);
  const shoulderR = createRibbonMesh(ROAD_SLICES, groundMat);
  const wallBaseMat = new THREE.MeshStandardMaterial({ color: 0x222836, roughness: 0.48, metalness: 0.32, side: THREE.DoubleSide });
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
      setH(sLPos, -HALF_ROAD - 60, -HALF_ROAD - 1.25, -0.08);
      setH(sRPos, HALF_ROAD + 1.25, HALF_ROAD + 60, -0.08);

      const wallX = HALF_ROAD + 1.45;
      setV(bBL, -wallX, -0.1, 0.95); setV(bBR, wallX, -0.1, 0.95);
      setV(bGL, -wallX, 0.95, 2.35); setV(bGR, wallX, 0.95, 2.35);
    }

    [rPos, fPos, cLPos, cRPos, sLPos, sRPos, bBL, bBR, bGL, bGR].forEach((a) => { a.needsUpdate = true; });
    roadMesh.geometry.computeVertexNormals();

    const vScroll = (state.worldDist / 16.0) % 1;
    roadTex.map.offset.y = -vScroll;
    roadTex.roughnessMap.offset.y = -vScroll;
    roadTex.normalMap.offset.y = -vScroll;
    reflTex.offset.y = -vScroll * 0.65;
    curbTex.offset.y = -(state.worldDist / 7.8) % 1;
  }

  // ── Ultra-Sporty Widebody Hypercar (Woven Carbon + Physical Glass) ────────
  const sharedCarbonMat = new THREE.MeshStandardMaterial({
    map: carbonWeaveTex,
    color: 0x3a4250,
    metalness: 0.45,
    roughness: 0.28
  });

  function createHypercar(paintHex, isPlayer = false) {
    const group = new THREE.Group();
    const paintMat = new THREE.MeshStandardMaterial({
      color: paintHex, metalness: 0.78, roughness: 0.12, envMapIntensity: 2.6
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0b1a28, metalness: 0.18, roughness: 0.03, transparent: true, opacity: 0.86, envMapIntensity: 3.2
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1116, roughness: 0.78, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8d4e6, metalness: 0.94, roughness: 0.14 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xff2218, roughness: 0.28, metalness: 0.5 });

    // Low-slung sculpted aerodynamic hypercar body
    const shape = new THREE.Shape();
    shape.moveTo(-2.45, 0.24);
    shape.quadraticCurveTo(-2.22, 0.64, -1.28, 0.72);
    shape.quadraticCurveTo(-0.48, 1.14, 0.22, 1.15);
    shape.quadraticCurveTo(1.22, 1.08, 2.34, 0.84);
    shape.lineTo(2.44, 0.34);
    shape.lineTo(2.18, 0.20);
    shape.lineTo(-2.30, 0.20);
    shape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 2.02, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.14, bevelSegments: 4
    });
    bodyGeo.center();
    bodyGeo.rotateY(Math.PI / 2);
    const mainBody = new THREE.Mesh(bodyGeo, paintMat);
    mainBody.position.set(0, 0.64, 0);
    group.add(mainBody);

    // Flared Widebody Rear Haunches + Side Carbon Aero Skirts & Air Intakes
    [-1.04, 1.04].forEach((sx) => {
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 1.76), paintMat);
      haunch.position.set(sx, 0.58, 1.06);
      group.add(haunch);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 3.1), sharedCarbonMat);
      skirt.position.set(sx * 1.12, 0.22, 0.0);
      group.add(skirt);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.82), sharedCarbonMat);
      intake.position.set(sx * 1.08, 0.56, 0.28);
      group.add(intake);
    });

    // Sleek Sculpted Aerodynamic Physical Glass Greenhouse + Carbon Roof Scoop & Engine Slats
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-1.22, 0.0);
    glassShape.quadraticCurveTo(-0.56, 0.40, 0.10, 0.42);
    glassShape.quadraticCurveTo(0.88, 0.38, 1.58, 0.10);
    glassShape.lineTo(1.54, 0.0);
    glassShape.closePath();
    const canopyGeo = new THREE.ExtrudeGeometry(glassShape, {
      depth: 1.38, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.08, bevelSegments: 4
    });
    canopyGeo.center();
    canopyGeo.rotateY(Math.PI / 2);
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.position.set(0, 1.01, 0.04);
    group.add(canopy);

    const roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.72), sharedCarbonMat);
    roofScoop.position.set(0, 1.28, 0.02);
    group.add(roofScoop);
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.04 - s * 0.08, 0.03, 0.08), sharedCarbonMat);
      slat.position.set(0, 1.15 - s * 0.07, 0.62 + s * 0.24);
      slat.rotation.x = 0.24;
      group.add(slat);
    }

    // Aggressive Carbon-Fiber Rear Diffuser + 4 Vertical Aero Fins + Front Splitter
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.34, 0.38), sharedCarbonMat);
    diffuser.position.set(0, 0.34, 2.34);
    group.add(diffuser);
    for (let f = -1.5; f <= 1.5; f += 1.0) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.30, 0.44), sharedCarbonMat);
      fin.position.set(f * 0.50, 0.32, 2.42);
      group.add(fin);
    }
    const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.08, 0.55), sharedCarbonMat);
    frontSplitter.position.set(0, 0.22, -2.35);
    group.add(frontSplitter);

    // Swan-Neck Woven Carbon GT Wing
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.06, 0.48), sharedCarbonMat);
    wingBlade.position.set(0, 1.24, 2.14);
    wingBlade.rotation.x = 0.09;
    group.add(wingBlade);
    [-1.19, 1.19].forEach((ex) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.58), paintMat);
      endplate.position.set(ex, 1.22, 2.14);
      group.add(endplate);
    });
    [-0.48, 0.48].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.24), sharedCarbonMat);
      pylon.position.set(px, 1.02, 2.08);
      pylon.rotation.x = -0.18;
      group.add(pylon);
    });

    // Twin-Blade Emissive LED Taillight Bar + HDR Red Glow Halos
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.11, 0.08), tailMat); tailL.position.set(-0.70, 0.70, 2.44);
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.11, 0.08), tailMat); tailR.position.set(0.70, 0.70, 2.44);
    const tailC = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.07), tailMat); tailC.position.set(0, 0.70, 2.43);
    group.add(tailL, tailR, tailC);
    [-0.70, 0.70].forEach((hx) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: redHaloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.82 }));
      sp.position.set(hx, 0.70, 2.54); sp.scale.set(1.4, 0.75, 1); group.add(sp);
    });

    // Quad Titanium Exhausts + Nitro Afterburner Cones
    const flames = [];
    [-0.42, -0.24, 0.24, 0.42].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0x8ea4c8, metalness: 0.95, roughness: 0.18 }));
      pipe.rotation.x = Math.PI / 2; pipe.position.set(ex, 0.34, 2.48); group.add(pipe);
      if (isPlayer) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.05, 8), new THREE.MeshBasicMaterial({ color: 0x38d8ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
        fl.rotation.x = Math.PI / 2; fl.position.set(ex, 0.34, 3.05); group.add(fl); flames.push(fl);
      }
    });

    // Front LED Headlights
    [-0.74, 0.74].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.08), new THREE.MeshBasicMaterial({ color: 0xeaf6ff }));
      hl.position.set(hx, 0.54, -2.42); group.add(hl);
    });

    // 4 Wide Michelin-Style Tires + Alloy Rims + Red Brembo Brake Calipers
    const wheels = [];
    [[-1.12, 0.38, -1.40], [1.12, 0.38, -1.40], [-1.16, 0.40, 1.36], [1.16, 0.40, 1.36]].forEach(([wx, wy, wz], idx) => {
      const wGroup = new THREE.Group(); wGroup.position.set(wx, wy, wz);
      const rad = idx >= 2 ? 0.40 : 0.37;
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.38, 18), tireMat); tire.rotation.z = Math.PI / 2; wGroup.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.68, rad * 0.68, 0.40, 10), rimMat); rim.rotation.z = Math.PI / 2; wGroup.add(rim);
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), caliperMat); cal.position.set(wx > 0 ? 0.08 : -0.08, 0.05, 0.1); wGroup.add(cal);
      group.add(wGroup); wheels.push(wGroup);
    });

    // AO Contact Shadow
    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 5.5),
      new THREE.MeshBasicMaterial({ map: makeSoftRadialTex('rgba(0,0,0,0.9)', 'rgba(0,0,0,0.45)'), transparent: true, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2; aoShadow.position.y = 0.04; group.add(aoShadow);

    let brakeLight = null;
    if (isPlayer) {
      brakeLight = new THREE.PointLight(0xff2218, 4.5, 11, 1.8);
      brakeLight.position.set(0, 0.65, 2.9); group.add(brakeLight);
      const headBeam = new THREE.SpotLight(0xdff2ff, 15, 82, 0.48, 0.6, 1.3);
      headBeam.position.set(0, 0.85, -2.3); headBeam.target.position.set(0, 0.1, -36);
      group.add(headBeam, headBeam.target);
    }

    group.userData = { wheels, flames, brakeLight };
    return group;
  }

  const playerCar = createHypercar(0xd91c24, true);
  scene.add(playerCar);

  // ── 7 Rival Hypercars (With Spin-Out & Burning Crash State!) ──────────────
  const RIVAL_COLORS = [0x00a8ff, 0xffaa14, 0x1ee688, 0xe8edf5, 0x9b4dff, 0xff3b7f, 0x26d8d8];
  const rivals = [];
  for (let i = 0; i < 7; i++) {
    const car = createHypercar(RIVAL_COLORS[i], false);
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
    groundMat.color.setHex(courseIdx === 2 ? 0x3b261d : (courseIdx === 1 ? 0x16221c : 0x0b0f1b));

    if (courseIdx === 0) { reflMat.color.setHex(0xffffff); reflMat.opacity = 0.56; }
    else if (courseIdx === 1) { reflMat.color.setHex(0xfff0d6); reflMat.opacity = 0.36; }
    else { reflMat.color.setHex(0xffb478); reflMat.opacity = state.rainOn ? 0.44 : 0.22; }

    buildSkyDome(course);
    buildCourseEnvMap(course);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x343e52, metalness: 0.82, roughness: 0.28 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x56647a, metalness: 0.85, roughness: 0.22 });
    const cliffMat = new THREE.MeshStandardMaterial({ map: canyonRockTex, color: 0xd8a892, roughness: 0.90, metalness: 0.04 });
    const pineMat = new THREE.MeshStandardMaterial({ map: pineTex, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.82 });
    const signLabels = ['APEX LIVE', 'MOONSKAI GP', 'TURBO V10', 'CYBER DOME', 'TOKYO DRIFT', 'FULL SEND'];

    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = new THREE.Group();

      // Streetlights on both sides
      [-1, 1].forEach((side) => {
        const xBase = side * (HALF_ROAD + 2.2);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 10.5, 6), poleMat);
        pole.position.set(xBase, 5.25, 0); seg.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.16), poleMat);
        arm.position.set(xBase - side * 1.15, 10.4, 0); seg.add(arm);
        const lampColor = courseIdx === 0
          ? course.neonColors[(i + (side > 0 ? 1 : 0)) % course.neonColors.length]
          : (courseIdx === 1 ? 0xfff5e0 : 0xffbe72);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 0.45), new THREE.MeshBasicMaterial({ color: lampColor }));
        lamp.position.set(xBase - side * 1.75, 10.28, 0); seg.add(lamp);
      });

      if (courseIdx === 0) {
        // ── COURSE 0: NEON METRO GP (Real Photorealistic Glass Skyscrapers + Pagodas + Real Crowd Fan Zones) ──
        [-1, 1].forEach((side) => {
          const h = 42 + ((i * 19 + (side > 0 ? 11 : 0)) % 34);
          const w = 14 + (i % 3) * 2.5;
          const bld = new THREE.Mesh(new THREE.BoxGeometry(w, h, SEG_LEN - 1.6), skyscraperMat);
          bld.position.set(side * (HALF_ROAD + 6.4 + w * 0.5), h * 0.5, 0);
          seg.add(bld);

          const accent = course.neonColors[(i * 2 + (side > 0 ? 1 : 0)) % course.neonColors.length];
          const neonFin = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.65, 0.55), new THREE.MeshBasicMaterial({ color: accent }));
          neonFin.position.set(side * (HALF_ROAD + 6.15), h * 0.45, -SEG_LEN * 0.34);
          seg.add(neonFin);

          // Real Photorealistic Cheering Spectators Behind Trackside Glass Barriers
          if (i % 2 === 0) {
            const crowdStrip = new THREE.Mesh(new THREE.PlaneGeometry(SEG_LEN - 2.0, 4.2), crowdPanelMat);
            crowdStrip.position.set(side * (HALF_ROAD + 3.4), 2.35, 0);
            crowdStrip.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
            seg.add(crowdStrip);
          }

          // Cross-pollinated Illuminated Pagoda Landmark tucked into plaza pockets
          if (i % 5 === 2 && side === 1) {
            seg.add(createLandmarkBillboard(pagodaTex, 26, 28, HALF_ROAD + 15, 13.5, 0, side));
          }
        });

        if (i % 4 === 1) {
          const truss = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 6, 0.85, 0.9), steelMat);
          truss.position.set(0, 11.2, 0); seg.add(truss);
          const sign = makeNeonSignMesh(signLabels[i % signLabels.length], course.neonColors[i % course.neonColors.length], 10.5, 2.8);
          sign.position.set(0, 11.4, 0.52); seg.add(sign);
        }

      } else if (courseIdx === 1) {
        // ── COURSE 1: GRAND PRIX STADIUM (Real Photorealistic Cheering F1 Grandstands + VIP Glass + Castle Ridge) ──
        [-1, 1].forEach((side) => {
          const baseX = side * (HALF_ROAD + 3.0);

          const led = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.55, SEG_LEN - 0.6), new THREE.MeshBasicMaterial({ map: sponsorTex }));
          led.position.set(side * (HALF_ROAD + 2.0), 1.35, 0); seg.add(led);

          // Real Photorealistic Tilted Grandstand Packed With Lifelike Cheering Fans!
          const stand = new THREE.Mesh(new THREE.PlaneGeometry(SEG_LEN - 0.3, 11.2), crowdPanelMat);
          stand.position.set(baseX + side * 4.6, 5.4, 0);
          stand.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          stand.rotation.order = 'YXZ';
          stand.rotation.x = -0.46; // Realistic stadium grandstand slope!
          seg.add(stand);

          // Photographer camera flashes sparkling across the real crowd
          for (let f = 0; f < 2; f++) {
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
            sp.position.set(baseX + side * (2.8 + f * 3.2), 3.4 + f * 2.5, (Math.random() - 0.5) * 18);
            sp.scale.set(2.0, 2.0, 1);
            seg.add(sp);
            courseFlashes.push({ sp, timer: Math.random() * 3.5 });
          }

          // Smoked Physical Glass VIP Skybox Suites
          const skybox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, SEG_LEN - 1.2), vipGlassMat);
          skybox.position.set(baseX + side * 10.8, 9.6, 0); seg.add(skybox);

          // Cantilevered Steel Roof Canopy
          const roof = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.45, SEG_LEN - 0.4), steelMat);
          roof.position.set(baseX + side * 6.0, 11.8, 0); roof.rotation.z = side * 0.14; seg.add(roof);

          // Towering Arena Floodlights
          if (i % 3 === 0) {
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 24, 6), steelMat);
            mast.position.set(baseX + side * 12.2, 12, 0); seg.add(mast);
            const bank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.2, 7.5), new THREE.MeshBasicMaterial({ color: 0xfff8e8 }));
            bank.position.set(baseX + side * 11.4, 23.2, 0); bank.rotation.z = side * 0.35; seg.add(bank);
          }

          // Cross-pollinated European Highland Stone Castle overlooking the Stadium Ridge!
          if (i % 6 === 3 && side === -1) {
            seg.add(createLandmarkBillboard(castleTex, 44, 34, -(HALF_ROAD + 28), 22, 0, side));
          }
        });

        if (i % 5 === 1) {
          const gantry = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 7, 1.1, 1.4), steelMat);
          gantry.position.set(0, 10.6, 0); seg.add(gantry);
          const sign = makeNeonSignMesh('GRAND PRIX LIVE', 0xff4422, 11.2, 2.6);
          sign.position.set(0, 10.7, 0.78); seg.add(sign);
        }

      } else {
        // ── COURSE 2: ANCIENT CANYON (Castles + Pagodas + Pyramids + Volumetric Fog Banks + Pines!) ──
        [-1, 1].forEach((side) => {
          const cliffH = 26 + ((i * 13 + (side > 0 ? 7 : 0)) % 28);
          const cliff = new THREE.Mesh(makeCanyonCliffGeo(24, cliffH, SEG_LEN + 6, i * 3.1 + side), cliffMat);
          cliff.position.set(side * (HALF_ROAD + 20.5), cliffH * 0.42 - 2, 0);
          seg.add(cliff);

          // Crossed Needle Pine Trees
          for (let p = 0; p < 3; p++) {
            const tree = new THREE.Group();
            const th = 7.5 + ((i + p) % 4) * 2.1, tw = th * 0.64;
            const cA = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), pineMat);
            const cB = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), pineMat); cB.rotation.y = Math.PI / 2;
            tree.add(cA, cB);
            tree.position.set(side * (HALF_ROAD + 4.4 + p * 2.2), th * 0.48, -SEG_LEN * 0.35 + p * (SEG_LEN * 0.34));
            seg.add(tree);
          }

          // Cross-Pollinated Dragon-Realm Landmarks: Castles, Pagodas & Ancient Step Pyramids!
          if (i % 3 === 0 && side === -1) {
            seg.add(createLandmarkBillboard(castleTex, 38, 30, -(HALF_ROAD + 17), 15.5, 0, side));
          } else if (i % 3 === 1 && side === 1) {
            seg.add(createLandmarkBillboard(pagodaTex, 30, 32, HALF_ROAD + 15, 15.5, 0, side));
          } else if (i % 3 === 2 && side === -1) {
            seg.add(createLandmarkBillboard(pyramidTex, 40, 26, -(HALF_ROAD + 18), 12.5, 0, side));
          }
        });
      }

      // Low-lying Volumetric Cloud / Fog Banks drifting across the track (cross-pollinated Dragon clouds!)
      if ((courseIdx === 2 && i % 3 === 1) || (courseIdx === 0 && i % 5 === 3)) {
        const fogSp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: smokeCloudTex, transparent: true, depthWrite: false,
          opacity: courseIdx === 2 ? 0.34 : 0.22,
          color: courseIdx === 2 ? 0xffd2b8 : 0x8cc8ff
        }));
        fogSp.position.set((i % 2 === 0 ? -4 : 4), 2.8, 0);
        fogSp.scale.set(28, 9.5, 1);
        seg.add(fogSp);
        fogBanks.push(fogSp);
      }

      sceneryGroup.add(seg);
      segments.push({ group: seg, baseIdx: i });
    }

    if (courseIdx === 0) {
      const blimp = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.SphereGeometry(5.5, 20, 14), new THREE.MeshStandardMaterial({ color: 0x162642, metalness: 0.65, roughness: 0.18 }));
      hull.scale.set(1, 0.72, 2.6); blimp.add(hull);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.28, 10, 32), new THREE.MeshBasicMaterial({ color: 0x00e8ff }));
      ring.rotation.y = Math.PI / 2; blimp.add(ring);
      blimp.position.set(0, 56, -185); sceneryGroup.add(blimp); skyBlimp = blimp;
    }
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

    // 1. Sculpted Metallic Crimson Hypercar Hood & Twin Fender Peaks (visible through windshield)
    const hoodY = h * 0.74;
    const hoodGrad = ctx.createLinearGradient(0, hoodY - h * 0.06, 0, hoodY + h * 0.1);
    hoodGrad.addColorStop(0, '#a80f22');
    hoodGrad.addColorStop(0.45, '#6e0716');
    hoodGrad.addColorStop(1, '#260309');
    ctx.fillStyle = hoodGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.05, h * 0.84);
    ctx.quadraticCurveTo(w * 0.16, hoodY - h * 0.035, w * 0.27, hoodY + h * 0.01);
    ctx.quadraticCurveTo(w * 0.5, hoodY - h * 0.015, w * 0.73, hoodY + h * 0.01);
    ctx.quadraticCurveTo(w * 0.84, hoodY - h * 0.035, w * 0.95, h * 0.84);
    ctx.lineTo(w * 0.95, h);
    ctx.lineTo(w * 0.05, h);
    ctx.closePath();
    ctx.fill();
    // Specular fender crease highlights
    ctx.strokeStyle = 'rgba(255, 190, 200, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.79); ctx.quadraticCurveTo(w * 0.20, hoodY - h * 0.015, w * 0.31, hoodY + h * 0.015);
    ctx.moveTo(w * 0.88, h * 0.79); ctx.quadraticCurveTo(w * 0.80, hoodY - h * 0.015, w * 0.69, hoodY + h * 0.015);
    ctx.stroke();

    // 2. Animated Windshield Wiper when Rain is Active
    if (state.rainOn) {
      state.wiperPhase += dt * (2.8 + state.speed * 0.025);
      const sweep = Math.sin(state.wiperPhase) * 0.65 - 0.15;
      ctx.save();
      ctx.translate(w * 0.52, h * 0.84);
      ctx.rotate(sweep);
      ctx.strokeStyle = 'rgba(18, 22, 30, 0.9)';
      ctx.lineWidth = Math.max(5, w * 0.0055);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.55); ctx.stroke();
      ctx.restore();
    }

    // 3. Sculpted Carbon A-Pillars & Top Sunstrip Banner
    ctx.fillStyle = 'rgba(7, 10, 16, 0.96)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.085, 0); ctx.lineTo(w * 0.018, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.915, 0); ctx.lineTo(w * 0.982, h); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    // Subtle translucent sunstrip across top edge
    const sunGrad = ctx.createLinearGradient(0, 0, 0, h * 0.055);
    sunGrad.addColorStop(0, 'rgba(6, 9, 15, 0.82)');
    sunGrad.addColorStop(1, 'rgba(6, 9, 15, 0.0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h * 0.055);

    // 4. Sculpted Carbon-Fiber Dashboard Cowling
    const dashY = h * 0.80;
    const dg = ctx.createLinearGradient(0, dashY - 36, 0, h);
    dg.addColorStop(0, '#1d2433'); dg.addColorStop(0.22, '#0e131f'); dg.addColorStop(1, '#04060b');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, dashY + 18);
    ctx.quadraticCurveTo(w * 0.25, dashY - 12, w * 0.36, dashY - 26);
    ctx.quadraticCurveTo(w * 0.5, dashY - 46, w * 0.64, dashY - 26);
    ctx.quadraticCurveTo(w * 0.75, dashY - 12, w, dashY + 18);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(92, 220, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5. Complete Closed Ergonomic Carbon-Fiber F1 / GT Steering Wheel
    const wx = w * 0.5;
    const wy = h * 0.865;
    const wr = Math.min(w, h) * 0.205;
    const wheelAngle = state.steer * 0.85 + state.spinAngle * 0.35;

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(wheelAngle);

    // Brushed Aluminum Paddle Shifters behind spokes
    ctx.fillStyle = '#7e8ba3';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); drawRoundRect(ctx, -wr * 0.90, -wr * 0.38, wr * 0.22, wr * 0.44, 6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); drawRoundRect(ctx, wr * 0.68, -wr * 0.38, wr * 0.22, wr * 0.44, 6); ctx.fill(); ctx.stroke();

    // Closed Flat-Bottom Carbon Rim
    ctx.beginPath();
    ctx.arc(0, 0, wr, Math.PI * 0.22, Math.PI * 0.78, true);
    ctx.lineTo(-wr * 0.74, wr * 0.64);
    ctx.lineTo(wr * 0.74, wr * 0.64);
    ctx.closePath();
    ctx.strokeStyle = '#141923';
    ctx.lineWidth = wr * 0.18;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Outer metallic carbon bevel highlight
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ergonomic Red Stitched Alcantara/Leather 9-and-3 Side Grips
    ctx.strokeStyle = '#c81e30';
    ctx.lineWidth = wr * 0.15;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, wr, -Math.PI * 0.14, Math.PI * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, wr, Math.PI * 0.84, Math.PI * 1.14); ctx.stroke();
    ctx.lineCap = 'butt';

    // Red 12-o'clock Motorsport Centering Stripe
    ctx.fillStyle = '#ff2a3c';
    ctx.fillRect(-wr * 0.045, -wr - wr * 0.09, wr * 0.09, wr * 0.18);

    // Sculpted Carbon Spokes & Center Telemetry Pod
    ctx.fillStyle = '#0f1420';
    ctx.strokeStyle = 'rgba(100, 210, 255, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath(); drawRoundRect(ctx, -wr * 0.68, -wr * 0.38, wr * 1.36, wr * 0.76, 18); ctx.fill(); ctx.stroke();

    // Built-In Steering Wheel Shift-Light LEDs (9 progressive LEDs)
    for (let i = 0; i < 9; i++) {
      const lx = -wr * 0.44 + i * (wr * 0.11);
      const lit = rpmNorm > (0.30 + i * 0.072);
      ctx.fillStyle = lit ? (i < 4 ? '#10b981' : (i < 7 ? '#f59e0b' : '#ef4444')) : 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.arc(lx, -wr * 0.26, wr * 0.036, 0, Math.PI * 2); ctx.fill();
    }

    // Center OLED Telemetry Screen inside Steering Wheel
    ctx.fillStyle = '#040912';
    ctx.strokeStyle = 'rgba(76, 238, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); drawRoundRect(ctx, -wr * 0.48, -wr * 0.15, wr * 0.96, wr * 0.42, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(wr * 0.23)}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${mph}`, -wr * 0.13, wr * 0.03);
    ctx.fillStyle = '#4ceeff';
    ctx.font = `900 ${Math.round(wr * 0.18)}px Segoe UI, sans-serif`;
    ctx.fillText(`G${state.gear}`, wr * 0.28, wr * 0.03);
    ctx.fillStyle = '#ff923a';
    ctx.font = `800 ${Math.round(wr * 0.078)}px Segoe UI, sans-serif`;
    ctx.fillText(`NOS ${Math.round(state.nitro)}% • ${Math.round(state.boostPsi)} PSI`, 0, wr * 0.19);

    // Rotary Traction & Brake-Bias Dials on Lower Spokes
    for (const [dx, col] of [[-wr * 0.54, '#f59e0b'], [wr * 0.54, '#38bdf8']]) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(dx, wr * 0.16, wr * 0.075, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(dx, wr * 0.16, wr * 0.05, -0.5, 2.2); ctx.stroke();
    }

    ctx.restore();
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
    hudCourseName.textContent = c.name;
    state.rainOn = c.defaultRain;
    btnRain.classList.toggle('active', state.rainOn);
    document.querySelectorAll('.hud-btn[data-course]').forEach((b) => b.classList.toggle('active', Number(b.dataset.course) === state.courseIdx));
    document.querySelectorAll('.track-card').forEach((card) => card.classList.toggle('selected', Number(card.dataset.course) === state.courseIdx));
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

    rivals.forEach((rv, i) => {
      rv.dist = 36 + i * 52;
      rv.laneX = ((i % 3) - 1) * 4.8;
      rv.targetLaneX = rv.laneX;
      rv.speed = 56 + i * 3.8;
      rv.passedByPlayer = false;
      rv.spinAngle = 0; rv.spinVel = 0; rv.burnTimer = 0; rv.hitCooldown = 0;
    });
  }

  function startRace() {
    initAudio();
    resetRaceState();
    state.running = true;
    startOverlay.classList.add('hidden');
    playVoice('start', true);
  }

  function toggleCamMode() {
    state.camMode = (state.camMode + 1) % 2;
    btnCam.textContent = state.camMode === 1 ? '1ST CAM' : '3RD CAM';
    btnCam.classList.toggle('active', state.camMode === 1);
    playerCar.visible = (state.camMode === 0);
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
    if (k === 'Digit1') selectCourse(0, false);
    if (k === 'Digit2') selectCourse(1, false);
    if (k === 'Digit3') selectCourse(2, false);
  });

  window.addEventListener('keyup', (e) => {
    const k = e.code;
    if (k === 'ArrowLeft' || k === 'KeyA') state.keys.left = false;
    if (k === 'ArrowRight' || k === 'KeyD') state.keys.right = false;
    if (k === 'ArrowUp' || k === 'KeyW') state.keys.up = false;
    if (k === 'ArrowDown' || k === 'KeyS') state.keys.down = false;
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
  bindPedal('t-left', 'left');
  bindPedal('t-right', 'right');
  bindPedal('t-brake', 'down');
  bindPedal('t-nitro', 'nitro');
  bindPedal('t-gas', 'up');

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

      // Keyboard/Touch + Phone Tilt Steering + Centrifugal Corner Pull
      const keySteer = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
      const combinedSteer = Math.max(-1, Math.min(1, keySteer + (state.tiltOn ? state.tiltSteer : 0)));
      state.steer += (combinedSteer - state.steer) * Math.min(1, dt * 11);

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

      // Dynamic Non-Repeating Commentary Triggers
      state.radioTimer -= dt;
      if (state.radioTimer <= 0) {
        state.radioTimer = 24 + Math.random() * 10;
        playVoice(Math.random() > 0.5 ? 'radio' : 'pit_tire');
      }
      state.sceneryVoiceTimer -= dt;
      if (state.sceneryVoiceTimer <= 0) {
        state.sceneryVoiceTimer = 34 + Math.random() * 12;
        playVoice(state.courseIdx === 2 ? (Math.random() > 0.45 ? 'castle' : 'fog') : 'castle');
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

    // 2. Position Scenery Along Curves & Hills
    const baseWrap = Math.floor(state.worldDist / SEG_LEN);
    for (let i = 0; i < NUM_SEGS; i++) {
      const segWorldS = (baseWrap + i - 1) * SEG_LEN;
      const tr = getLocalTrack(segWorldS - state.worldDist);
      segments[i].group.position.set(tr.x, tr.y, tr.z);
      segments[i].group.rotation.set(tr.pitch, tr.yaw, tr.bank);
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
            playVoice(Math.random() > 0.45 ? 'overtake' : 'close');
          } else {
            state.score += 120;
            playVoice('overtake');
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
      camera.position.set(state.playerX * 0.78 + shakeX, py + 3.45 + shakeY, 7.65);
      camera.lookAt(lookTr.x * 0.45 + state.playerX * 0.35, lookTr.y * 0.45 + 0.35, -38);
      camera.rotation.z += (playerBank * 0.42 - state.steer * 0.025);
    } else {
      // 1st-Person Driver Eye View (inside hypercar windshield!)
      camera.position.set(state.playerX + shakeX * 0.6, py + 1.18 + shakeY * 0.6, -0.35);
      camera.lookAt(lookTr.x * 0.55 + state.playerX * 0.3 + Math.sin(state.spinAngle) * 14, lookTr.y * 0.55 + 1.0, -40);
      camera.rotation.z += (playerBank * 0.55 - state.steer * 0.04);
    }

    // 8. Update HUD, Gauges, Cockpit & Audio
    hudPos.textContent = ordinal(state.rank);
    hudDist.textContent = `${Math.max(0, (RACE_DIST_M - state.worldDist) / 1609.344).toFixed(2)} mi`;
    hudScore.textContent = state.score.toLocaleString();
    hudBest.textContent = `${state.bestMph} MPH`;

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
    btnCam.textContent = state.camMode === 1 ? '1ST CAM' : '3RD CAM';
    btnCam.classList.toggle('active', state.camMode === 1);
    playerCar.visible = (state.camMode === 0);
  };
  window.__apexTriggerCrash = () => {
    triggerCrashExplosion(state.playerX + 1.2, 0.8, -6.5);
    state.spinVel = 5.5;
    showToast('FIREBALL CRASH — SPIN OUT!');
  };
  window.__apexDebug = () => ({
    course: COURSES[state.courseIdx].name,
    camMode: state.camMode,
    worldDist: Math.round(state.worldDist),
    speedMph: Math.round(state.speed * 2.23694),
    rpm: state.rpm,
    voiceClips: Object.keys(VOICE_CLIPS).length
  });

  selectCourse(0, true);
  requestAnimationFrame(tick);
})();
