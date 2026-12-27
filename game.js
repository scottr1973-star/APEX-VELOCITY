/* ============================================================================
   APEX VELOCITY v3.0 — LIVE BROADCAST PHOTOREALISM ENGINE
   - Sweeping Banked Curves & Rolling 3D Hills (Tangent-Frame Spline)
   - Real Human Broadcast Commentary & Pit Radio (6 Studio Voice Clips)
   - Multi-Layer V10 Engine, Turbo, Tire Spray, Crowd Roar & Doppler SFX
   - 3D Articulated Cheering Spectators, Flags & Photographer Flashes
   - Physical Clearcoat Glass (Skyscrapers, VIP Skyboxes, Car Canopies)
   - Wet Mirror Tarmac, Puddle Roughness, Tire Spray Plumes & Lens Droplets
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

  const hudMph = document.getElementById('hud-mph');
  const hudGear = document.getElementById('hud-gear');
  const hudNitroFill = document.getElementById('hud-nitro-fill');
  const hudNitroPct = document.getElementById('hud-nitro-pct');
  const hudPos = document.getElementById('hud-pos');
  const hudDist = document.getElementById('hud-dist');
  const hudScore = document.getElementById('hud-score');
  const hudCourseName = document.getElementById('hud-course-name');
  const hudToast = document.getElementById('hud-toast');
  const startOverlay = document.getElementById('start-overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySub = document.getElementById('overlay-sub');
  const btnPlay = document.getElementById('btn-play');
  const btnCam = document.getElementById('btn-cam');
  const btnRain = document.getElementById('btn-rain');
  const btnSfx = document.getElementById('btn-sfx');
  const btnVoice = document.getElementById('btn-voice');
  const radioBanner = document.getElementById('radio-banner');
  const radioSpeaker = document.getElementById('radio-speaker');
  const radioText = document.getElementById('radio-text');

  // ── Renderer & Filmic Tone Mapping ────────────────────────────────────────
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 950);

  // ── Course Definitions ────────────────────────────────────────────────────
  const COURSES = [
    {
      id: 0,
      name: 'NEON METRO GP',
      skyTop: '#040818',
      skyMid: '#0d1b3e',
      skyHorizon: '#2a2252',
      fogColor: 0x0c1329,
      fogDensity: 0.0036,
      ambient: 0x4b6399,
      sunColor: 0x8cc8ff,
      sunIntensity: 1.55,
      defaultRain: true,
      curveAmp1: 20, curveFreq1: 0.0052, curveAmp2: 11, curveFreq2: 0.0115,
      hillAmp1: 6.2, hillFreq1: 0.0072, hillAmp2: 3.1, hillFreq2: 0.0155,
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
      fogDensity: 0.0029,
      ambient: 0x7b8fb8,
      sunColor: 0xfff1dc,
      sunIntensity: 2.05,
      defaultRain: true,
      curveAmp1: 27, curveFreq1: 0.0048, curveAmp2: 13, curveFreq2: 0.0102,
      hillAmp1: 8.5, hillFreq1: 0.0064, hillAmp2: 3.8, hillFreq2: 0.014,
      bankScale: 0.38,
      neonColors: [0xfff0d4, 0xffd8a8, 0xffe8c8, 0xff8855]
    },
    {
      id: 2,
      name: 'TWILIGHT CANYON',
      skyTop: '#161b3e',
      skyMid: '#5a325c',
      skyHorizon: '#ef8648',
      fogColor: 0x4c2f44,
      fogDensity: 0.0025,
      ambient: 0x9a7568,
      sunColor: 0xffb268,
      sunIntensity: 2.35,
      defaultRain: false,
      curveAmp1: 36, curveFreq1: 0.0055, curveAmp2: 18, curveFreq2: 0.0122,
      hillAmp1: 14.0, hillFreq1: 0.0068, hillAmp2: 6.2, hillFreq2: 0.0148,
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

  // Returns local-frame coordinates at longitudinal distance `ahead` (positive = in front of player)
  function getLocalTrack(ahead) {
    const p = evalTrackAbs(state.worldDist + ahead, COURSES[state.courseIdx]);
    const relX = (p.x - trackOrigin.x) - trackOrigin.dx * ahead;
    const relY = (p.y - trackOrigin.y) - trackOrigin.dy * ahead;
    const relDx = p.dx - trackOrigin.dx;
    const relDy = p.dy - trackOrigin.dy;
    return {
      x: relX,
      y: relY,
      z: -ahead,
      yaw: -Math.atan(relDx),
      pitch: Math.atan(relDy),
      bank: p.bank,
      ddx: p.ddx
    };
  }

  // ── Game State ────────────────────────────────────────────────────────────
  const RACE_DIST_M = 4023; // 2.50 miles
  const ROAD_W = 19.0;
  const HALF_ROAD = ROAD_W * 0.5;
  const LANE_MAX = HALF_ROAD - 2.3;

  const state = {
    running: false,
    finished: false,
    courseIdx: 0,
    camMode: 0, // 0: Broadcast Chase, 1: Low Bumper/Glass, 2: Hood
    rainOn: true,
    sfxOn: true,
    voiceOn: true,
    speed: 0,          // m/s
    maxSpeed: 98,      // ~219 mph
    nitroSpeed: 126,   // ~282 mph
    worldDist: 0,
    playerX: 0,
    playerVx: 0,
    steer: 0,
    nitro: 100,
    boosting: false,
    score: 0,
    bestMph: 0,
    rank: 8,
    prevRank: 8,
    gear: 1,
    prevGear: 1,
    time: 0,
    radioTimer: 16,
    lastVoiceTime: -10,
    toastTimer: 0,
    crowdCheer: 0,
    keys: { left: false, right: false, up: false, down: false, nitro: false }
  };

  // ── Real Human Broadcast Voice & Multi-Layer Web Audio Engine ─────────────
  const VOICE_CLIPS = {
    start: {
      src: './audio/comm_start.mp3',
      speaker: 'LIVE BOOTH • MARTIN & CHLOE',
      teamRadio: false,
      caption: '"Five red lights... and lights out, away we go! Look at the spray kicking off those rear tires!"'
    },
    overtake: {
      src: './audio/comm_overtake.mp3',
      speaker: 'LIVE BOOTH • MARTIN',
      teamRadio: false,
      caption: '"What a move! Late on the brakes into the sweeping bend, slicing right past on the wet line!"'
    },
    nitro: {
      src: './audio/comm_nitro.mp3',
      speaker: 'LIVE BOOTH • MARTIN',
      teamRadio: false,
      caption: '"Full boost deployed! Blue flame spitting from the quad exhausts, rocketing past 200 MPH!"'
    },
    lead: {
      src: './audio/comm_lead.mp3',
      speaker: 'LIVE BOOTH • MARTIN & CHLOE',
      teamRadio: false,
      caption: '"Through into first place! Clean air ahead — unbelievable car control over those crests and banking!"'
    },
    radio: {
      src: './audio/comm_radio.mp3',
      speaker: 'TEAM RADIO • RACE ENGINEER',
      teamRadio: true,
      caption: '"Copy, track is clear ahead. Watch the standing water over the crest — push now, push now!"'
    },
    close: {
      src: './audio/comm_close.mp3',
      speaker: 'LIVE BOOTH • MARTIN',
      teamRadio: false,
      caption: '"Wheel to wheel! Inches apart through the fast right-hander, water spray flying off the diffusers!"'
    }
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
    if (!force && (now - state.lastVoiceTime < 9.5)) return;
    if (activeVoiceEl && !activeVoiceEl.paused && !force) return;

    const meta = VOICE_CLIPS[key];
    const el = voiceElements[key];
    if (!meta || !el) return;

    if (activeVoiceEl && !activeVoiceEl.paused) {
      activeVoiceEl.pause();
      activeVoiceEl.currentTime = 0;
    }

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

  // ── Web Audio Acoustic Engine (V10 + Turbo + Tire Spray + Crowd + Doppler) ─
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

      // 1. V10 Hypercar Engine Stack
      engFilter = audioCtx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 520;
      engFilter.Q.value = 3.2;

      engGain = audioCtx.createGain();
      engGain.gain.value = 0.001;
      engFilter.connect(engGain);
      engGain.connect(masterGain);

      engOsc1 = audioCtx.createOscillator();
      engOsc1.type = 'sawtooth';
      engOsc1.frequency.value = 72;
      engOsc1.connect(engFilter);

      engOsc2 = audioCtx.createOscillator();
      engOsc2.type = 'triangle';
      engOsc2.frequency.value = 144;
      engOsc2.connect(engFilter);

      engSub = audioCtx.createOscillator();
      engSub.type = 'sine';
      engSub.frequency.value = 36;
      const subGain = audioCtx.createGain();
      subGain.gain.value = 0.55;
      engSub.connect(subGain);
      subGain.connect(engGain);

      // Turbo Whine
      turboOsc = audioCtx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 950;
      turboGain = audioCtx.createGain();
      turboGain.gain.value = 0.001;
      turboOsc.connect(turboGain);
      turboGain.connect(masterGain);

      engOsc1.start();
      engOsc2.start();
      engSub.start();
      turboOsc.start();

      const pinkBuf = makeNoiseBuffer(audioCtx, 3.0, true);
      const whiteBuf = makeNoiseBuffer(audioCtx, 2.0, false);

      // 2. Wet Tire Spray / Road Hiss
      const spraySrc = audioCtx.createBufferSource();
      spraySrc.buffer = whiteBuf;
      spraySrc.loop = true;
      sprayFilter = audioCtx.createBiquadFilter();
      sprayFilter.type = 'bandpass';
      sprayFilter.frequency.value = 1850;
      sprayFilter.Q.value = 0.85;
      sprayGain = audioCtx.createGain();
      sprayGain.gain.value = 0.001;
      spraySrc.connect(sprayFilter);
      sprayFilter.connect(sprayGain);
      sprayGain.connect(masterGain);
      spraySrc.start();

      // 3. Cornering Tire Screech
      const screechSrc = audioCtx.createBufferSource();
      screechSrc.buffer = whiteBuf;
      screechSrc.loop = true;
      screechFilter = audioCtx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 2650;
      screechFilter.Q.value = 11.0;
      screechGain = audioCtx.createGain();
      screechGain.gain.value = 0.0001;
      screechSrc.connect(screechFilter);
      screechFilter.connect(screechGain);
      screechGain.connect(masterGain);
      screechSrc.start();

      // 4. Live Stadium Spectator Crowd Roar
      const crowdSrc = audioCtx.createBufferSource();
      crowdSrc.buffer = pinkBuf;
      crowdSrc.loop = true;
      crowdFilter = audioCtx.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.value = 640;
      crowdFilter.Q.value = 1.4;
      crowdGain = audioCtx.createGain();
      crowdGain.gain.value = 0.001;
      crowdSrc.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(masterGain);
      crowdSrc.start();

      // 5. Ambient Rain Bed
      const rainSrc = audioCtx.createBufferSource();
      rainSrc.buffer = pinkBuf;
      rainSrc.loop = true;
      const rainFilter = audioCtx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1100;
      rainGain = audioCtx.createGain();
      rainGain.gain.value = 0.001;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainSrc.start();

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
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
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
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  function playPassWhoosh(panVal) {
    if (!audioReady || !audioCtx || !state.sfxOn) return;
    const t = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer(audioCtx, 0.55, false);
    const f = audioCtx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1350, t);
    f.frequency.exponentialRampToValueAtTime(240, t + 0.42);
    f.Q.value = 1.6;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    if (audioCtx.createStereoPanner) {
      const pan = audioCtx.createStereoPanner();
      pan.pan.value = Math.max(-0.9, Math.min(0.9, panVal));
      src.connect(f); f.connect(g); g.connect(pan); pan.connect(masterGain);
    } else {
      src.connect(f); f.connect(g); g.connect(masterGain);
    }
    src.start(t);
    src.stop(t + 0.48);
  }

  function updateAudio(dt) {
    if (!audioReady || !audioCtx) return;
    const t = audioCtx.currentTime;
    const active = state.running && state.sfxOn;
    masterGain.gain.setTargetAtTime(active ? 0.52 : 0.0, t, 0.08);
    if (!active) return;

    const mph = state.speed * 2.23694;
    const gearRanges = [0, 42, 78, 118, 162, 208, 290];
    let g = 1;
    for (let i = 1; i < gearRanges.length; i++) {
      if (mph >= gearRanges[i - 1]) g = i;
    }
    state.gear = g;
    if (state.gear !== state.prevGear) {
      if (state.gear > state.prevGear) playShiftPop();
      state.prevGear = state.gear;
    }

    const gMin = gearRanges[g - 1];
    const gMax = gearRanges[g];
    const rpmFrac = Math.max(0.15, Math.min(1.0, (mph - gMin) / Math.max(18, gMax - gMin)));
    const baseFreq = 58 + rpmFrac * 145 + (state.boosting ? 32 : 0);

    engOsc1.frequency.setTargetAtTime(baseFreq, t, 0.04);
    engOsc2.frequency.setTargetAtTime(baseFreq * 1.995, t, 0.04);
    engSub.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.04);
    engFilter.frequency.setTargetAtTime(340 + rpmFrac * 1650 + (state.boosting ? 950 : 0), t, 0.05);
    engGain.gain.setTargetAtTime(0.12 + rpmFrac * 0.14 + (state.boosting ? 0.08 : 0), t, 0.05);

    turboOsc.frequency.setTargetAtTime(780 + rpmFrac * 1750 + (state.boosting ? 650 : 0), t, 0.06);
    turboGain.gain.setTargetAtTime((rpmFrac > 0.55 || state.boosting) ? 0.032 : 0.004, t, 0.07);

    // Wet tire spray & road hiss
    const speedFrac = Math.min(1, state.speed / 100);
    const wetMult = state.rainOn ? 1.45 : 0.55;
    sprayGain.gain.setTargetAtTime(speedFrac * 0.16 * wetMult, t, 0.08);
    sprayFilter.frequency.setTargetAtTime(1200 + speedFrac * 1800, t, 0.08);

    // Cornering tire screech
    const lateralSlip = Math.abs(state.steer) * speedFrac + Math.abs(trackOrigin.ddx * 160) * speedFrac;
    const screechAmt = lateralSlip > 0.52 ? Math.min(0.065, (lateralSlip - 0.52) * 0.12) : 0.0001;
    screechGain.gain.setTargetAtTime(screechAmt, t, 0.06);

    // Crowd roar (loudest in GP Stadium, swells on overtakes!)
    state.crowdCheer = Math.max(0, state.crowdCheer - dt * 0.35);
    const baseCrowd = state.courseIdx === 1 ? 0.11 : (state.courseIdx === 0 ? 0.045 : 0.015);
    crowdGain.gain.setTargetAtTime(baseCrowd + state.crowdCheer * 0.18, t, 0.15);
    crowdFilter.frequency.setTargetAtTime(560 + state.crowdCheer * 480, t, 0.15);

    // Rain ambience
    rainGain.gain.setTargetAtTime(state.rainOn ? 0.07 : 0.0001, t, 0.18);
  }

  // ── Procedural High-Resolution PBR Textures & PMREM Environment ───────────
  const pmremGen = new THREE.PMREMGenerator(renderer);
  let envRT = null;

  function buildCourseEnvMap(course) {
    const envScene = new THREE.Scene();
    const skyGeo = new THREE.SphereGeometry(90, 32, 20);
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512;
    skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, course.skyTop);
    grad.addColorStop(0.45, course.skyMid);
    grad.addColorStop(0.62, course.skyHorizon);
    grad.addColorStop(1.0, '#070912');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Bright specular light bands for clearcoat glass & car paint reflections
    course.neonColors.forEach((hex, idx) => {
      const c = '#' + hex.toString(16).padStart(6, '0');
      ctx.fillStyle = c;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(30 + idx * 96, 95, 42, 16);
      ctx.globalAlpha = 0.4;
      ctx.fillRect(10 + idx * 96, 130, 82, 8);
    });
    ctx.globalAlpha = 1.0;

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    envScene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));

    if (envRT) envRT.dispose();
    envRT = pmremGen.fromScene(envScene, 0.03);
    scene.environment = envRT.texture;
  }

  // 1. Silky Wet Mirror Asphalt Albedo + Roughness (Puddles!) + Subtle Normal Map
  function makeWetRoadTextures() {
    const W = 1024, H = 1024;
    const albC = document.createElement('canvas'); albC.width = W; albC.height = H;
    const aCtx = albC.getContext('2d');

    const rghC = document.createElement('canvas'); rghC.width = W; rghC.height = H;
    const rCtx = rghC.getContext('2d');

    const nrmC = document.createElement('canvas'); nrmC.width = W; nrmC.height = H;
    const nCtx = nrmC.getContext('2d');

    // Deep wet charcoal asphalt base
    aCtx.fillStyle = '#151822';
    aCtx.fillRect(0, 0, W, H);

    // Damp asphalt roughness base (~0.28)
    rCtx.fillStyle = 'rgb(74,74,74)';
    rCtx.fillRect(0, 0, W, H);

    // Subtle longitudinal tire-polished wear tracks (glossy wet lanes)
    const lanes = [0.22, 0.34, 0.44, 0.56, 0.66, 0.78];
    lanes.forEach((lx) => {
      const gA = aCtx.createLinearGradient(lx * W - 36, 0, lx * W + 36, 0);
      gA.addColorStop(0, 'rgba(10,12,18,0)');
      gA.addColorStop(0.5, 'rgba(8,10,16,0.48)');
      gA.addColorStop(1, 'rgba(10,12,18,0)');
      aCtx.fillStyle = gA;
      aCtx.fillRect(lx * W - 36, 0, 72, H);

      const gR = rCtx.createLinearGradient(lx * W - 38, 0, lx * W + 38, 0);
      gR.addColorStop(0, 'rgba(20,20,20,0)');
      gR.addColorStop(0.5, 'rgba(14,14,14,0.85)');
      gR.addColorStop(1, 'rgba(20,20,20,0)');
      rCtx.fillStyle = gR;
      rCtx.fillRect(lx * W - 38, 0, 76, H);
    });

    // Organic glossy standing-water puddles (mirror smooth roughness ~0.04)
    for (let i = 0; i < 28; i++) {
      const px = (Math.sin(i * 19.7) * 0.5 + 0.5) * W;
      const py = (Math.cos(i * 31.3) * 0.5 + 0.5) * H;
      const rx = 55 + (i % 5) * 28;
      const ry = 90 + (i % 4) * 55;
      const gP = rCtx.createRadialGradient(px, py, 6, px, py, ry);
      gP.addColorStop(0, 'rgba(8,8,8,0.95)');
      gP.addColorStop(0.65, 'rgba(14,14,14,0.75)');
      gP.addColorStop(1, 'rgba(74,74,74,0)');
      rCtx.save();
      rCtx.translate(px, py);
      rCtx.scale(rx / ry, 1);
      rCtx.beginPath();
      rCtx.arc(0, 0, ry, 0, Math.PI * 2);
      rCtx.fillStyle = gP;
      rCtx.fill();
      rCtx.restore();

      // Slightly darker wet puddle tint in albedo
      const gPA = aCtx.createRadialGradient(px, py, 6, px, py, ry);
      gPA.addColorStop(0, 'rgba(6,9,16,0.38)');
      gPA.addColorStop(1, 'rgba(6,9,16,0)');
      aCtx.save();
      aCtx.translate(px, py);
      aCtx.scale(rx / ry, 1);
      aCtx.beginPath();
      aCtx.arc(0, 0, ry, 0, Math.PI * 2);
      aCtx.fillStyle = gPA;
      aCtx.fill();
      aCtx.restore();
    }

    // Subtle fine longitudinal micro-streaks (no noisy high-contrast glitter!)
    aCtx.strokeStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 420; i++) {
      const sx = Math.random() * W;
      const sy = Math.random() * H;
      aCtx.beginPath();
      aCtx.moveTo(sx, sy);
      aCtx.lineTo(sx, sy + 28 + Math.random() * 55);
      aCtx.stroke();
    }

    // Crisp road edge white lines + subtle shoulder AO
    const edgeAO = aCtx.createLinearGradient(0, 0, 72, 0);
    edgeAO.addColorStop(0, 'rgba(0,0,0,0.72)');
    edgeAO.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = edgeAO;
    aCtx.fillRect(0, 0, 72, H);

    const edgeAOR = aCtx.createLinearGradient(W, 0, W - 72, 0);
    edgeAOR.addColorStop(0, 'rgba(0,0,0,0.72)');
    edgeAOR.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = edgeAOR;
    aCtx.fillRect(W - 72, 0, 72, H);

    // Solid outer white boundary lines
    aCtx.fillStyle = 'rgba(235,244,255,0.82)';
    aCtx.fillRect(34, 0, 12, H);
    aCtx.fillRect(W - 46, 0, 12, H);

    // Dashed 3-lane motorsport markers
    aCtx.fillStyle = 'rgba(235,244,255,0.72)';
    for (let y = 20; y < H; y += 128) {
      aCtx.fillRect(W * 0.34 - 5, y, 10, 62);
      aCtx.fillRect(W * 0.66 - 5, y, 10, 62);
    }
    // Double amber center accent line
    aCtx.fillStyle = 'rgba(255,175,65,0.58)';
    for (let y = 16; y < H; y += 128) {
      aCtx.fillRect(W * 0.5 - 6, y, 4, 72);
      aCtx.fillRect(W * 0.5 + 2, y, 4, 72);
    }

    // Gentle longitudinal normal map (base neutral 128,128,255 with soft grooves)
    nCtx.fillStyle = 'rgb(128,128,255)';
    nCtx.fillRect(0, 0, W, H);
    for (let i = 0; i < 650; i++) {
      const nx = Math.random() * W;
      const ny = Math.random() * H;
      const v = Math.random() > 0.5 ? 142 : 114;
      nCtx.fillStyle = `rgba(${v},128,255,0.22)`;
      nCtx.fillRect(nx, ny, 2.5, 40 + Math.random() * 65);
    }

    const wrap = (c, isColor) => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    return {
      map: wrap(albC, true),
      roughnessMap: wrap(rghC, false),
      normalMap: wrap(nrmC, false)
    };
  }

  // 2. High-Res 1024x1024 Architectural Smoked Glass Curtain Wall (Real Glass Look!)
  function makeGlassSkyscraperTex(accentHex) {
    const W = 1024, H = 1024;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Dark anodized aluminum curtain-wall frame
    ctx.fillStyle = '#090c14';
    ctx.fillRect(0, 0, W, H);

    const cols = 8, rows = 12;
    const cw = W / cols, ch = H / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw + 6;
        const y = r * ch + 5;
        const pw = cw - 12;
        const ph = ch - 10;

        // Seeded pseudo-random room state
        const seed = Math.sin(r * 78.233 + col * 12.9898 + accentHex * 0.001) * 43758.5453;
        const rnd = seed - Math.floor(seed);

        // Recessed 3D interior room gradient behind smoked glass
        const lit = rnd > 0.32;
        const gRoom = ctx.createLinearGradient(x, y, x, y + ph);
        if (lit) {
          const palette = [
            ['#1d304d', '#0f1c32', '#091020'],
            ['#4d3b26', '#2a2016', '#130e0b'],
            ['#1b3d4a', '#0f2530', '#08131a'],
            ['#34244d', '#1c132d', '#0d0917']
          ];
          const p = palette[Math.floor(rnd * 17) % palette.length];
          gRoom.addColorStop(0, p[0]);
          gRoom.addColorStop(0.55, p[1]);
          gRoom.addColorStop(1, p[2]);
        } else {
          gRoom.addColorStop(0, '#0f1828');
          gRoom.addColorStop(1, '#070b14');
        }
        ctx.fillStyle = gRoom;
        ctx.fillRect(x, y, pw, ph);

        // Subtle recessed interior ceiling light bar & perspective floor line
        if (lit) {
          ctx.fillStyle = rnd > 0.72 ? 'rgba(255,225,175,0.68)' : 'rgba(155,225,255,0.58)';
          ctx.fillRect(x + pw * 0.16, y + ph * 0.12, pw * 0.68, ph * 0.08);
          // Interior architectural column / furniture silhouette
          ctx.fillStyle = 'rgba(6,9,16,0.52)';
          ctx.fillRect(x + pw * 0.12, y + ph * 0.62, pw * 0.28, ph * 0.38);
          if (rnd > 0.6) {
            ctx.fillRect(x + pw * 0.62, y + ph * 0.54, pw * 0.22, ph * 0.46);
          }
          // Subtle horizontal venetian blinds on some panes
          if (rnd > 0.45 && rnd < 0.62) {
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            for (let by = y + 4; by < y + ph * 0.45; by += 5) {
              ctx.fillRect(x, by, pw, 2);
            }
          }
        }

        // REAL GLASS SPECULAR SHEEN: diagonal reflective sky/neon glaze across the pane
        const gGlass = ctx.createLinearGradient(x, y, x + pw, y + ph);
        gGlass.addColorStop(0.0, 'rgba(180,225,255,0.16)');
        gGlass.addColorStop(0.35, 'rgba(255,255,255,0.03)');
        gGlass.addColorStop(0.52, 'rgba(140,210,255,0.14)');
        gGlass.addColorStop(0.68, 'rgba(255,255,255,0.0)');
        gGlass.addColorStop(1.0, 'rgba(90,150,220,0.08)');
        ctx.fillStyle = gGlass;
        ctx.fillRect(x, y, pw, ph);

        // Crisp bevel highlight on top/left glass edge
        ctx.strokeStyle = 'rgba(190,225,255,0.22)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
      }

      // Subtle architectural spandrel glass band between floors
      ctx.fillStyle = 'rgba(18,24,38,0.88)';
      ctx.fillRect(0, r * ch, W, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  // 3. Soft Radial Glow & Water Spray Textures
  function makeSoftRadialTex(innerColor, outerColor) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.42, outerColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const sprayTex = makeSoftRadialTex('rgba(225,240,255,0.58)', 'rgba(180,210,235,0.22)');
  const redHaloTex = makeSoftRadialTex('rgba(255,40,30,0.95)', 'rgba(255,20,10,0.28)');
  const flashTex = makeSoftRadialTex('rgba(255,255,255,1.0)', 'rgba(190,230,255,0.4)');

  // 4. LED Sponsor Ribbon Texture
  function makeSponsorTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090e1c';
    ctx.fillRect(0, 0, 1024, 128);
    const items = [
      { bg: '#e62820', txt: 'APEX GP LIVE', fg: '#ffffff' },
      { bg: '#0c162c', txt: 'MOONSKAI MOTORSPORT', fg: '#4ceeff' },
      { bg: '#ff9618', txt: 'TURBO HYBRID V10', fg: '#110a04' },
      { bg: '#10243d', txt: 'ZERO GRIP • FULL SEND', fg: '#ffe066' }
    ];
    items.forEach((it, i) => {
      const x = i * 256;
      ctx.fillStyle = it.bg;
      ctx.fillRect(x + 4, 12, 248, 104);
      ctx.fillStyle = it.fg;
      ctx.font = '900 22px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.txt, x + 128, 64);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }
  const sponsorTex = makeSponsorTex();

  // 4b. Photorealistic Street-Level Glass Storefront & Showroom Texture (Zero Flat Color Blocks!)
  function makeStorefrontTex(accentHex) {
    const W = 1024, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0c101a';
    ctx.fillRect(0, 0, W, H);
    const col = '#' + accentHex.toString(16).padStart(6, '0');
    const bays = 6;
    const bw = W / bays;
    for (let i = 0; i < bays; i++) {
      const x = i * bw + 12;
      const w = bw - 24;
      // Warm/cool recessed interior showroom behind smoked glass
      const g = ctx.createLinearGradient(x, 40, x, H - 24);
      g.addColorStop(0, i % 2 === 0 ? '#2b241c' : '#15283a');
      g.addColorStop(0.55, '#111622');
      g.addColorStop(1, '#080b12');
      ctx.fillStyle = g;
      ctx.fillRect(x, 46, w, H - 70);
      // Recessed ceiling spotlight cones inside showroom
      const sp = ctx.createRadialGradient(x + w * 0.5, 68, 4, x + w * 0.5, 130, w * 0.6);
      sp.addColorStop(0, i % 2 === 0 ? 'rgba(255,220,165,0.62)' : 'rgba(130,220,255,0.52)');
      sp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sp;
      ctx.fillRect(x, 46, w, H - 70);
      // Interior display pedestals / silhouettes
      ctx.fillStyle = 'rgba(8,10,16,0.7)';
      ctx.fillRect(x + w * 0.18, H * 0.62, w * 0.64, H * 0.34);
      // Diagonal real glass reflection sheen
      const gl = ctx.createLinearGradient(x, 46, x + w, H - 24);
      gl.addColorStop(0, 'rgba(190,230,255,0.22)');
      gl.addColorStop(0.45, 'rgba(255,255,255,0.02)');
      gl.addColorStop(0.6, 'rgba(160,215,255,0.16)');
      gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(x, 46, w, H - 70);
      // Thin neon fascia strip along top transom
      ctx.fillStyle = col;
      ctx.fillRect(x, 22, w, 10);
      // Dark architectural mullion frame
      ctx.strokeStyle = '#1e2536';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, 46, w, H - 70);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }

  // 4c. Stratified Red-Rock Canyon Sandstone Texture
  function makeCanyonRockTex() {
    const W = 512, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const bands = ['#6d3625', '#874630', '#582a1e', '#9c563a', '#4a241a', '#7c3f2b', '#a86442'];
    for (let y = 0; y < H; y += 8) {
      const idx = Math.floor(Math.abs(Math.sin(y * 0.045) * 17)) % bands.length;
      ctx.fillStyle = bands[idx];
      ctx.fillRect(0, y, W, 10);
    }
    // Sedimentary rock grain & vertical erosion fissures
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(20,8,4,0.22)' : 'rgba(255,180,120,0.10)';
      ctx.fillRect(Math.random() * W, Math.random() * H, 4 + Math.random() * 48, 2 + Math.random() * 5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    return t;
  }
  const canyonRockTex = makeCanyonRockTex();

  // 5. Realistic Pine Tree Foliage Card Texture (for Twilight Canyon — zero cones!)
  function makePineTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 384;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 384);
    // Trunk
    ctx.fillStyle = '#3b2618';
    ctx.fillRect(118, 250, 20, 134);
    // Fine jagged evergreen pine boughs with realistic needle silhouettes
    for (let tier = 0; tier < 18; tier++) {
      const y = 26 + tier * 16;
      const spread = 14 + tier * 6.4;
      for (let n = 0; n < 24; n++) {
        const frac = (n / 23) * 2 - 1;
        const bx = 128 + frac * spread;
        const by = y + Math.abs(frac) * 14 + Math.sin(tier * 5 + n * 2.1) * 4;
        const len = 10 + (1 - Math.abs(frac)) * 12;
        ctx.strokeStyle = frac > 0.25 ? '#35502d' : (frac < -0.25 ? '#152516' : '#223820');
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(128, y - 4);
        ctx.lineTo(bx, by + len * 0.45);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,180,100,0.22)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(128 + spread * 0.3, y + 2);
      ctx.lineTo(128 + spread * 0.92, y + 12);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const pineTex = makePineTex();

  // 6. Red-White GP Curb Texture
  function makeCurbTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 512;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d82824' : '#e8edf5';
      ctx.fillRect(0, i * 64, 128, 64);
    }
    // Subtle scuff wear
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, 0, 18, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const curbTex = makeCurbTex();

  // ── Scene Lighting & Procedural Sky Dome ──────────────────────────────────
  const ambientLight = new THREE.HemisphereLight(0x88b4ff, 0x1a1e30, 0.95);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.9);
  sunLight.position.set(45, 70, -60);
  scene.add(sunLight);

  // Dynamic neon/floodlight area-light pools sweeping over player car & wet road
  const poolLightL = new THREE.PointLight(0x00e8ff, 12, 48, 1.6);
  const poolLightR = new THREE.PointLight(0xff2a9d, 12, 48, 1.6);
  scene.add(poolLightL, poolLightR);

  let skyMesh = null;
  function buildSkyDome(course) {
    if (skyMesh) {
      scene.remove(skyMesh);
      skyMesh.geometry.dispose();
      skyMesh.material.map.dispose();
      skyMesh.material.dispose();
    }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, course.skyTop);
    g.addColorStop(0.44, course.skyMid);
    g.addColorStop(0.62, course.skyHorizon);
    g.addColorStop(0.75, '#0b0f1c');
    g.addColorStop(1.0, '#04060d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // Atmospheric volumetric clouds / golden sunset glow
    for (let i = 0; i < 32; i++) {
      const cx = Math.random() * 1024;
      const cy = 120 + Math.random() * 165;
      const rw = 80 + Math.random() * 140;
      const rh = 16 + Math.random() * 28;
      const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rw);
      if (course.id === 2) {
        cg.addColorStop(0, 'rgba(255,190,120,0.34)');
        cg.addColorStop(1, 'rgba(255,120,70,0)');
      } else {
        cg.addColorStop(0, 'rgba(130,175,255,0.16)');
        cg.addColorStop(1, 'rgba(40,60,120,0)');
      }
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, rh / rw);
      ctx.beginPath();
      ctx.arc(0, 0, rw, 0, Math.PI * 2);
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.restore();
    }

    // Setting sun orb for Twilight Canyon
    if (course.id === 2) {
      const sg = ctx.createRadialGradient(512, 290, 6, 512, 290, 120);
      sg.addColorStop(0, 'rgba(255,245,210,0.95)');
      sg.addColorStop(0.22, 'rgba(255,165,85,0.65)');
      sg.addColorStop(1, 'rgba(255,100,45,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(380, 160, 264, 264);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(520, 32, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    scene.add(skyMesh);
  }

  // ── Curved & Hilly Wet Mirror Road Ribbon System ──────────────────────────
  const ROAD_SLICES = 72;
  const ROAD_Z_NEAR = 24;
  const ROAD_Z_FAR = -336;
  const ROAD_LEN = ROAD_Z_NEAR - ROAD_Z_FAR;

  const roadTex = makeWetRoadTextures();
  roadTex.map.repeat.set(1, 22);
  roadTex.roughnessMap.repeat.set(1, 22);
  roadTex.normalMap.repeat.set(1, 22);

  function createRibbonMesh(width, slices, mat) {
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
        indices.push(a, b, c, b, d, c);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return mesh;
  }

  const roadMat = new THREE.MeshPhysicalMaterial({
    map: roadTex.map,
    roughnessMap: roadTex.roughnessMap,
    normalMap: roadTex.normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.26,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.6,
    side: THREE.DoubleSide
  });
  const roadMesh = createRibbonMesh(ROAD_W, ROAD_SLICES, roadMat);
  scene.add(roadMesh);

  // Curved Wet Mirror Reflection Glaze (adds vibrant shimmering neon/floodlight streaks in puddles)
  function makeReflectionStreakTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    const cols = ['#00e8ff', '#ff2a9d', '#ff9824', '#40a8ff', '#ff3070', '#00e8ff'];
    cols.forEach((col, i) => {
      const x = 35 + i * 88;
      const g = ctx.createLinearGradient(x - 36, 0, x + 36, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.24;
      ctx.fillRect(x - 36, 0, 72, 512);
    });
    // Wet horizontal ripples breaking up the mirror reflection naturally
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < 512; y += 6) {
      ctx.fillStyle = `rgba(0,0,0,${0.18 + Math.random() * 0.26})`;
      ctx.fillRect(0, y, 512, 2.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 14);
    return t;
  }
  const reflTex = makeReflectionStreakTex();
  const reflMat = new THREE.MeshBasicMaterial({
    map: reflTex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const reflMesh = createRibbonMesh(ROAD_W * 0.96, ROAD_SLICES, reflMat);
  scene.add(reflMesh);

  // Left & Right Curved GP Curbs + Outer Wet Shoulders + Physical Glass Safety Catch-Barriers
  curbTex.repeat.set(1, 46);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.28, metalness: 0.14, side: THREE.DoubleSide });
  const curbL = createRibbonMesh(1.4, ROAD_SLICES, curbMat);
  const curbR = createRibbonMesh(1.4, ROAD_SLICES, curbMat);
  scene.add(curbL, curbR);

  const groundMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide });
  const shoulderL = createRibbonMesh(48, ROAD_SLICES, groundMat);
  const shoulderR = createRibbonMesh(48, ROAD_SLICES, groundMat);
  scene.add(shoulderL, shoulderR);

  // Real Physical Glass Trackside Safety Barriers (concrete base + reflective tinted glass top!)
  const wallBaseMat = new THREE.MeshStandardMaterial({ color: 0x222836, roughness: 0.48, metalness: 0.32, side: THREE.DoubleSide });
  const glassBarrierMat = new THREE.MeshPhysicalMaterial({
    color: 0x72c8ff,
    roughness: 0.05,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.36,
    envMapIntensity: 2.8,
    side: THREE.DoubleSide
  });

  function createVerticalWallRibbon(slices, mat) {
    return createRibbonMesh(1, slices, mat);
  }
  const barrierBaseL = createVerticalWallRibbon(ROAD_SLICES, wallBaseMat);
  const barrierBaseR = createVerticalWallRibbon(ROAD_SLICES, wallBaseMat);
  const barrierGlassL = createVerticalWallRibbon(ROAD_SLICES, glassBarrierMat);
  const barrierGlassR = createVerticalWallRibbon(ROAD_SLICES, glassBarrierMat);
  scene.add(barrierBaseL, barrierBaseR, barrierGlassL, barrierGlassR);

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
      const ahead = -z;
      const tr = getLocalTrack(ahead);
      const cb = Math.cos(tr.bank);
      const sb = Math.sin(tr.bank);

      const setH = (attr, offL, offR, yOff) => {
        const idx = i * 2;
        attr.setXYZ(idx,     tr.x + offL * cb, tr.y + yOff + offL * sb, z);
        attr.setXYZ(idx + 1, tr.x + offR * cb, tr.y + yOff + offR * sb, z);
      };
      const setV = (attr, offX, yBot, yTop) => {
        const idx = i * 2;
        const bx = tr.x + offX * cb;
        const by = tr.y + offX * sb;
        attr.setXYZ(idx,     bx, by + yBot, z);
        attr.setXYZ(idx + 1, bx, by + yTop, z);
      };

      setH(rPos, -HALF_ROAD, HALF_ROAD, 0);
      setH(fPos, -HALF_ROAD * 0.96, HALF_ROAD * 0.96, 0.03);
      setH(cLPos, -HALF_ROAD - 1.35, -HALF_ROAD + 0.05, 0.06);
      setH(cRPos, HALF_ROAD - 0.05, HALF_ROAD + 1.35, 0.06);
      setH(sLPos, -HALF_ROAD - 56, -HALF_ROAD - 1.25, -0.08);
      setH(sRPos, HALF_ROAD + 1.25, HALF_ROAD + 56, -0.08);

      const wallX = HALF_ROAD + 1.45;
      setV(bBL, -wallX, -0.1, 0.95);
      setV(bBR,  wallX, -0.1, 0.95);
      setV(bGL, -wallX, 0.95, 2.35);
      setV(bGR,  wallX, 0.95, 2.35);
    }

    [rPos, fPos, cLPos, cRPos, sLPos, sRPos, bBL, bBR, bGL, bGR].forEach((a) => {
      a.needsUpdate = true;
    });
    roadMesh.geometry.computeVertexNormals();

    // Scroll UVs smoothly with worldDist
    const vScroll = (state.worldDist / 16.0) % 1;
    roadTex.map.offset.y = -vScroll;
    roadTex.roughnessMap.offset.y = -vScroll;
    roadTex.normalMap.offset.y = -vScroll;
    reflTex.offset.y = -vScroll * 0.65;
    curbTex.offset.y = -(state.worldDist / 7.8) % 1;
  }

  // ── Sculpted Broadcast Hypercar Builder (Physical Glass + Widebody) ───────
  function createHypercar(paintHex, isPlayer = false) {
    const group = new THREE.Group();

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      metalness: 0.72,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.4
    });

    const carbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x11151d,
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18
    });

    // REAL PHYSICAL TINTED GLASS CANOPY
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b1a28,
      metalness: 0.18,
      roughness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.84,
      envMapIntensity: 3.1
    });

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.78, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xbac6d8, metalness: 0.92, roughness: 0.16 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xff2218, roughness: 0.28, metalness: 0.5 });

    // Sculpted Curved Fastback Side Profile (ExtrudeGeometry)
    const shape = new THREE.Shape();
    shape.moveTo(-2.35, 0.28);
    shape.quadraticCurveTo(-2.15, 0.68, -1.25, 0.76); // Low aggressive nose
    shape.quadraticCurveTo(-0.45, 1.18, 0.25, 1.19);  // Curved windshield & roof
    shape.quadraticCurveTo(1.25, 1.12, 2.28, 0.88);   // Fastback rear deck
    shape.lineTo(2.38, 0.38);
    shape.lineTo(2.15, 0.22);
    shape.lineTo(-2.22, 0.22);
    shape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.98,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.12,
      bevelSegments: 4
    });
    bodyGeo.center();
    bodyGeo.rotateY(Math.PI / 2); // Align length along Z (rear at +Z, front at -Z)
    const mainBody = new THREE.Mesh(bodyGeo, paintMat);
    mainBody.position.set(0, 0.68, 0);
    group.add(mainBody);

    // Flared Widebody Rear Haunches & Front Fenders
    const haunchGeo = new THREE.BoxGeometry(0.42, 0.44, 1.72);
    [-0.98, 0.98].forEach((sx) => {
      const rearHaunch = new THREE.Mesh(haunchGeo, paintMat);
      rearHaunch.position.set(sx, 0.62, 1.05);
      group.add(rearHaunch);
      const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 1.48), paintMat);
      frontFender.position.set(sx * 0.97, 0.56, -1.25);
      group.add(frontFender);
    });

    // Sleek Sculpted Aerodynamic Physical Glass Greenhouse (Windshield + Roof + Rear Louver Glass)
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-1.18, 0.0);
    glassShape.quadraticCurveTo(-0.55, 0.42, 0.12, 0.44);
    glassShape.quadraticCurveTo(0.88, 0.40, 1.56, 0.12);
    glassShape.lineTo(1.52, 0.0);
    glassShape.closePath();
    const canopyGeo = new THREE.ExtrudeGeometry(glassShape, {
      depth: 1.38,
      bevelEnabled: true,
      bevelThickness: 0.11,
      bevelSize: 0.08,
      bevelSegments: 4
    });
    canopyGeo.center();
    canopyGeo.rotateY(Math.PI / 2);
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.position.set(0, 1.05, 0.05);
    group.add(canopy);

    // Sculpted Carbon Roof Scoop & Rear Glass Engine Slats
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.92), carbonMat);
    roofCap.position.set(0, 1.30, -0.08);
    group.add(roofCap);
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.04 - s * 0.08, 0.03, 0.08), carbonMat);
      slat.position.set(0, 1.18 - s * 0.07, 0.62 + s * 0.24);
      slat.rotation.x = 0.24;
      group.add(slat);
    }

    // Visible illuminated carbon V10 engine cover inside rear glass
    const engineCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.22, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x303846, metalness: 0.85, roughness: 0.25, emissive: 0x220c04, emissiveIntensity: 0.4 })
    );
    engineCore.position.set(0, 0.92, 0.88);
    group.add(engineCore);

    // Rear Carbon-Fiber Venturi Diffuser + 4 Aero Fins
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.34, 0.36), carbonMat);
    diffuser.position.set(0, 0.36, 2.26);
    group.add(diffuser);
    for (let f = -1.5; f <= 1.5; f += 1.0) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.42), carbonMat);
      fin.position.set(f * 0.48, 0.34, 2.34);
      group.add(fin);
    }

    // Swan-Neck Carbon GT Wing
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.06, 0.44), carbonMat);
    wingBlade.position.set(0, 1.24, 2.08);
    wingBlade.rotation.x = 0.08;
    group.add(wingBlade);
    [-1.13, 1.13].forEach((ex) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.54), paintMat);
      endplate.position.set(ex, 1.22, 2.08);
      group.add(endplate);
    });
    [-0.46, 0.46].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.22), carbonMat);
      pylon.position.set(px, 1.04, 2.02);
      pylon.rotation.x = -0.18;
      group.add(pylon);
    });

    // Twin-Blade Emissive LED Taillight Bar + HDR Red Glow Halo
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.08), tailMat);
    tailL.position.set(-0.68, 0.72, 2.36);
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.08), tailMat);
    tailR.position.set(0.68, 0.72, 2.36);
    const tailCenter = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.07), tailMat);
    tailCenter.position.set(0, 0.72, 2.35);
    group.add(tailL, tailR, tailCenter);

    // HDR Bloom Halo Sprites behind taillights
    [-0.68, 0.68].forEach((hx) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: redHaloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78
      }));
      sp.position.set(hx, 0.72, 2.46);
      sp.scale.set(1.35, 0.72, 1);
      group.add(sp);
    });

    // Quad Titanium Exhausts + Nitro Flame Cones
    const flames = [];
    [-0.42, -0.24, 0.24, 0.42].forEach((ex) => {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.072, 0.26, 12),
        new THREE.MeshStandardMaterial({ color: 0x8ea4c8, metalness: 0.95, roughness: 0.18 })
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.36, 2.41);
      group.add(pipe);

      if (isPlayer) {
        const fl = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.95, 8),
          new THREE.MeshBasicMaterial({ color: 0x38d8ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        fl.rotation.x = Math.PI / 2;
        fl.position.set(ex, 0.36, 2.92);
        group.add(fl);
        flames.push(fl);
      }
    });

    // Front Headlights (for rivals & reflections)
    const headMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff });
    [-0.72, 0.72].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.08), headMat);
      hl.position.set(hx, 0.56, -2.35);
      group.add(hl);
    });

    // 4 Wide Michelin-Style Tires + Alloy Rims + Red Brembo Brake Calipers
    const wheels = [];
    const wPositions = [[-1.08, 0.38, -1.36], [1.08, 0.38, -1.36], [-1.12, 0.40, 1.32], [1.12, 0.40, 1.32]];
    wPositions.forEach(([wx, wy, wz], idx) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(wx, wy, wz);
      const rad = idx >= 2 ? 0.40 : 0.37;
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.36, 18), tireMat);
      tire.rotation.z = Math.PI / 2;
      wGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.68, rad * 0.68, 0.38, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      wGroup.add(rim);

      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), caliperMat);
      cal.position.set(wx > 0 ? 0.08 : -0.08, 0.05, 0.1);
      wGroup.add(cal);

      group.add(wGroup);
      wheels.push(wGroup);
    });

    // Grounded Ambient Occlusion Contact Shadow
    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 5.4),
      new THREE.MeshBasicMaterial({
        map: makeSoftRadialTex('rgba(0,0,0,0.88)', 'rgba(0,0,0,0.45)'),
        transparent: true,
        depthWrite: false
      })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = 0.04;
    group.add(aoShadow);

    // Player Rear Taillight Area Glow + Headlight Beams
    let brakeLight = null;
    if (isPlayer) {
      brakeLight = new THREE.PointLight(0xff2218, 4.5, 11, 1.8);
      brakeLight.position.set(0, 0.65, 2.8);
      group.add(brakeLight);

      const headBeam = new THREE.SpotLight(0xdff2ff, 14, 75, 0.48, 0.6, 1.3);
      headBeam.position.set(0, 0.85, -2.2);
      headBeam.target.position.set(0, 0.1, -34);
      group.add(headBeam, headBeam.target);
    }

    group.userData = { wheels, flames, brakeLight };
    return group;
  }

  const playerCar = createHypercar(0xd91c24, true);
  scene.add(playerCar);

  // ── 7 Rival Hypercars ─────────────────────────────────────────────────────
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
      speed: 58 + i * 4.2,
      laneTimer: 1.5 + i * 0.7,
      passedByPlayer: false
    });
  }

  // ── 3D Articulated Cheering Spectators System (InstancedMesh!) ────────────
  function createSpectatorBlock(rows, cols, spanZ, tierRise, tierDepth, facingSign) {
    const count = rows * cols;
    const group = new THREE.Group();

    const torsoGeo = new THREE.CylinderGeometry(0.24, 0.19, 0.60, 8);
    const headGeo = new THREE.SphereGeometry(0.145, 8, 7);
    const armGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.42, 6);

    const torsoMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 });
    const headMat = new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.04 });
    const armMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 });

    const torsos = new THREE.InstancedMesh(torsoGeo, torsoMat, count);
    const heads = new THREE.InstancedMesh(headGeo, headMat, count);
    const armsL = new THREE.InstancedMesh(armGeo, armMat, count);
    const armsR = new THREE.InstancedMesh(armGeo, armMat, count);

    const jackets = [
      0x222938, 0x334158, 0xb82428, 0xd8dce4, 0x1b4c7a,
      0x485242, 0x8b3a2b, 0x2a2632, 0xd98a22, 0x1e5c52
    ];
    const skins = [0xf2c9a6, 0xd9a17a, 0x9c6644, 0x6b4226, 0xe8ba96];

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const bases = [];

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const z = -spanZ * 0.5 + ((c + 0.5) / cols) * spanZ + (Math.random() - 0.5) * 0.45;
        const x = facingSign * (r * tierDepth + (Math.random() - 0.5) * 0.18);
        const y = r * tierRise;
        const hScale = 0.88 + Math.random() * 0.24;
        const phase = Math.random() * Math.PI * 2;
        const cheerer = Math.random() > 0.35;

        const jc = jackets[Math.floor(Math.random() * jackets.length)];
        const sc = skins[Math.floor(Math.random() * skins.length)];

        dummy.position.set(x, y + 0.45 * hScale, z);
        dummy.rotation.set(0, facingSign > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        dummy.scale.set(1, hScale, 1);
        dummy.updateMatrix();
        torsos.setMatrixAt(idx, dummy.matrix);
        torsos.setColorAt(idx, color.setHex(jc));

        dummy.position.set(x, y + 0.90 * hScale, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        heads.setMatrixAt(idx, dummy.matrix);
        heads.setColorAt(idx, color.setHex(sc));

        // Varied natural spectator poses (cheering one arm, two arms, watching, clapping)
        const poseRoll = Math.random();
        const raiseL = poseRoll > 0.58;
        const raiseR = poseRoll > 0.72 || (poseRoll > 0.38 && poseRoll <= 0.58);
        dummy.position.set(x, y + (raiseL ? 0.76 : 0.50) * hScale, z - 0.24);
        dummy.rotation.set(raiseL ? -2.55 : -0.18, 0, 0);
        dummy.updateMatrix();
        armsL.setMatrixAt(idx, dummy.matrix);
        armsL.setColorAt(idx, color.setHex(jc));

        dummy.position.set(x, y + (raiseR ? 0.76 : 0.50) * hScale, z + 0.24);
        dummy.rotation.set(raiseR ? 2.55 : 0.18, 0, 0);
        dummy.updateMatrix();
        armsR.setMatrixAt(idx, dummy.matrix);
        armsR.setColorAt(idx, color.setHex(jc));

        bases.push({ x, y, z, hScale, phase, cheerer });
        idx++;
      }
    }

    [torsos, heads, armsL, armsR].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      group.add(m);
    });

    // Photographer Camera Flashes in the crowd
    const flashes = [];
    for (let f = 0; f < 3; f++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
      }));
      const b = bases[Math.floor(Math.random() * bases.length)];
      sp.position.set(b.x - facingSign * 0.4, b.y + 1.15, b.z);
      sp.scale.set(1.6, 1.6, 1);
      group.add(sp);
      flashes.push({ sp, timer: Math.random() * 4.0 });
    }

    group.userData = { flashes, isCrowd: true };
    return group;
  }

  // ── Scenery Segment Pool (Follows Exact Track Curves, Hills & Banking!) ───
  const SEG_LEN = 26;
  const NUM_SEGS = 15;
  const sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);

  let segments = [];
  let courseFlashes = [];
  let skyBlimp = null;

  // Shared glass skyscraper textures (3 color themes)
  const glassTexA = makeGlassSkyscraperTex(0x00e8ff);
  const glassTexB = makeGlassSkyscraperTex(0xff2a9d);
  const glassTexC = makeGlassSkyscraperTex(0xffa030);
  glassTexA.repeat.set(1.4, 2.8);
  glassTexB.repeat.set(1.4, 2.8);
  glassTexC.repeat.set(1.4, 2.8);

  const glassTowerMats = [glassTexA, glassTexB, glassTexC].map((tex) => new THREE.MeshPhysicalMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.38,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.5
  }));

  const vipGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x18324c,
    emissive: 0x44321c,
    emissiveIntensity: 0.38,
    roughness: 0.05,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 2.9
  });

  function makeNeonSignMesh(text, colorHex, w, h) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, 512, 160);
    const col = '#' + colorHex.toString(16).padStart(6, '0');
    ctx.strokeStyle = col;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = col;
    ctx.shadowBlur = 24;
    ctx.font = '900 52px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 82);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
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

  function clearScenery() {
    while (sceneryGroup.children.length > 0) {
      sceneryGroup.remove(sceneryGroup.children[0]);
    }
    segments = [];
    courseFlashes = [];
    skyBlimp = null;
  }

  function buildCourseScenery(courseIdx) {
    clearScenery();
    const course = COURSES[courseIdx];
    scene.fog = new THREE.FogExp2(course.fogColor, course.fogDensity);
    ambientLight.color.setHex(course.ambient);
    sunLight.color.setHex(course.sunColor);
    sunLight.intensity = course.sunIntensity;
    groundMat.color.setHex(courseIdx === 2 ? 0x3b261d : (courseIdx === 1 ? 0x16221c : 0x0b0f1b));
    if (courseIdx === 0) {
      reflMat.color.setHex(0xffffff);
      reflMat.opacity = 0.56;
    } else if (courseIdx === 1) {
      reflMat.color.setHex(0xfff0d6);
      reflMat.opacity = 0.36;
    } else {
      reflMat.color.setHex(0xffb478);
      reflMat.opacity = state.rainOn ? 0.44 : 0.22;
    }

    buildSkyDome(course);
    buildCourseEnvMap(course);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x343e52, metalness: 0.82, roughness: 0.28 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x262d3b, roughness: 0.78, metalness: 0.12 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x56647a, metalness: 0.85, roughness: 0.22 });
    const cliffMat = new THREE.MeshStandardMaterial({ map: canyonRockTex, color: 0xd8a892, roughness: 0.90, metalness: 0.04 });
    const pineMat = new THREE.MeshStandardMaterial({ map: pineTex, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.82 });

    const signLabels = ['APEX LIVE', 'MOONSKAI GP', 'TURBO V10', 'CYBER DOME', 'NITRO CLUB', 'TOKYO DRIFT'];

    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = new THREE.Group();

      // Streetlights / Track Floodlights on both sides
      [-1, 1].forEach((side) => {
        const xBase = side * (HALF_ROAD + 2.2);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 10.5, 6), poleMat);
        pole.position.set(xBase, 5.25, 0);
        seg.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.16), poleMat);
        arm.position.set(xBase - side * 1.15, 10.4, 0);
        seg.add(arm);

        const lampColor = courseIdx === 0
          ? course.neonColors[(i + (side > 0 ? 1 : 0)) % course.neonColors.length]
          : (courseIdx === 1 ? 0xfff5e0 : 0xffbe72);
        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.18, 0.45),
          new THREE.MeshBasicMaterial({ color: lampColor })
        );
        lamp.position.set(xBase - side * 1.75, 10.28, 0);
        seg.add(lamp);
      });

      if (courseIdx === 0) {
        // ── COURSE 0: NEON METRO GP (Glass Skyscrapers + Storefronts + Fan Zones) ──
        [-1, 1].forEach((side) => {
          const h = 38 + ((i * 19 + (side > 0 ? 11 : 0)) % 36);
          const w = 13 + (i % 3) * 2.5;
          const bld = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, SEG_LEN - 2.2),
            glassTowerMats[(i + (side > 0 ? 1 : 0)) % glassTowerMats.length]
          );
          bld.position.set(side * (HALF_ROAD + 6.4 + w * 0.5), h * 0.5, 0);
          seg.add(bld);

          // Real Photorealistic Ground-Floor Glass Showroom / Storefront
          const accent = course.neonColors[(i * 2 + (side > 0 ? 1 : 0)) % course.neonColors.length];
          const sfTex = makeStorefrontTex(accent);
          const storefront = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 5.2, SEG_LEN - 2.6),
            new THREE.MeshPhysicalMaterial({
              map: sfTex,
              emissiveMap: sfTex,
              emissive: 0xffffff,
              emissiveIntensity: 0.55,
              roughness: 0.06,
              metalness: 0.28,
              clearcoat: 1.0,
              clearcoatRoughness: 0.03,
              envMapIntensity: 2.6
            })
          );
          storefront.position.set(side * (HALF_ROAD + 6.15), 2.6, 0);
          seg.add(storefront);

          // Vertical Neon Architectural Fin
          const neonFin = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, h * 0.65, 0.55),
            new THREE.MeshBasicMaterial({ color: accent })
          );
          neonFin.position.set(side * (HALF_ROAD + 6.15), h * 0.45, -SEG_LEN * 0.34);
          seg.add(neonFin);

          // Trackside 3D Cheering Spectators on Sidewalk Fan Terrace (every 2nd seg)
          if (i % 2 === 0) {
            const crowd = createSpectatorBlock(2, 11, SEG_LEN - 6, 0.45, 0.95, side);
            crowd.position.set(side * (HALF_ROAD + 2.6), 0.15, 0);
            seg.add(crowd);
            courseFlashes.push(...crowd.userData.flashes);
          }
        });

        // Overhead Neon Broadcast Gantry every 4 segments
        if (i % 4 === 1) {
          const truss = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 6, 0.85, 0.9), steelMat);
          truss.position.set(0, 11.2, 0);
          seg.add(truss);
          const sign = makeNeonSignMesh(signLabels[i % signLabels.length], course.neonColors[i % course.neonColors.length], 10.5, 2.8);
          sign.position.set(0, 11.4, 0.52);
          seg.add(sign);
        }

      } else if (courseIdx === 1) {
        // ── COURSE 1: GRAND PRIX STADIUM (Packed 3D Spectators, VIP Glass Skyboxes & Floodlights) ──
        [-1, 1].forEach((side) => {
          const baseX = side * (HALF_ROAD + 3.2);

          // Illuminated Trackside LED Sponsor Ribbon Board
          const led = new THREE.Mesh(
            new THREE.BoxGeometry(0.4, 1.55, SEG_LEN - 0.6),
            new THREE.MeshBasicMaterial({ map: sponsorTex })
          );
          led.position.set(side * (HALF_ROAD + 2.0), 1.35, 0);
          seg.add(led);

          // Stepped Concrete Grandstand Tiers (6 tiers rising back)
          const tiers = 6;
          for (let t = 0; t < tiers; t++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, SEG_LEN - 0.4), concreteMat);
            step.position.set(baseX + side * (t * 1.35 + 0.7), 1.55 + t * 0.82, 0);
            seg.add(step);
          }

          // REAL 3D ARTICULATED CHEERING SPECTATORS ON EVERY TIER!
          const crowd = createSpectatorBlock(tiers, 13, SEG_LEN - 2.2, 0.82, 1.35, side);
          crowd.position.set(baseX + side * 0.65, 1.92, 0);
          seg.add(crowd);
          courseFlashes.push(...crowd.userData.flashes);

          // Smoked Physical Glass VIP Skybox Suites perched above bleachers
          const skybox = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.6, SEG_LEN - 1.4), vipGlassMat);
          skybox.position.set(baseX + side * (tiers * 1.35 + 2.1), 1.8 + tiers * 0.82 + 1.8, 0);
          seg.add(skybox);

          // Cantilevered Steel Stadium Roof Canopy
          const roof = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.45, SEG_LEN - 0.4), steelMat);
          roof.position.set(baseX + side * 6.0, 11.4, 0);
          roof.rotation.z = side * 0.14;
          seg.add(roof);

          // Towering Arena Floodlight Banks every 3 segments
          if (i % 3 === 0) {
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 24, 6), steelMat);
            mast.position.set(baseX + side * 12.2, 12, 0);
            seg.add(mast);
            const bank = new THREE.Mesh(
              new THREE.BoxGeometry(1.2, 3.2, 7.5),
              new THREE.MeshBasicMaterial({ color: 0xfff8e8 })
            );
            bank.position.set(baseX + side * 11.4, 23.2, 0);
            bank.rotation.z = side * 0.35;
            seg.add(bank);
          }
        });

        // Overhead GP Broadcast Start/Timing Gantry
        if (i % 5 === 1) {
          const gantry = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 7, 1.1, 1.4), steelMat);
          gantry.position.set(0, 10.6, 0);
          seg.add(gantry);
          const sign = makeNeonSignMesh('GRAND PRIX LIVE', 0xff4422, 11.2, 2.6);
          sign.position.set(0, 10.7, 0.78);
          seg.add(sign);
        }

      } else {
        // ── COURSE 2: TWILIGHT CANYON (Sculpted Red-Rock Cliffs, Pine Foliage & Overlook Spectators) ──
        [-1, 1].forEach((side) => {
          const cliffH = 26 + ((i * 13 + (side > 0 ? 7 : 0)) % 28);
          const cliff = new THREE.Mesh(makeCanyonCliffGeo(24, cliffH, SEG_LEN + 6, i * 3.1 + side), cliffMat);
          cliff.position.set(side * (HALF_ROAD + 16.5), cliffH * 0.42 - 2, 0);
          seg.add(cliff);

          // Crossed Alpha-Tested Textured Pine Trees (ZERO geometric cones!)
          for (let p = 0; p < 3; p++) {
            const tree = new THREE.Group();
            const th = 7.5 + ((i + p) % 4) * 2.1;
            const tw = th * 0.64;
            const cardA = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), pineMat);
            const cardB = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), pineMat);
            cardB.rotation.y = Math.PI / 2;
            tree.add(cardA, cardB);
            tree.position.set(
              side * (HALF_ROAD + 4.4 + p * 2.2),
              th * 0.48,
              -SEG_LEN * 0.35 + p * (SEG_LEN * 0.34)
            );
            seg.add(tree);
          }

          // Scenic Overlook Viewing Deck with 3D Cheering Spectators every 3rd segment
          if (i % 3 === 1 && side === 1) {
            const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 14), concreteMat);
            deck.position.set(HALF_ROAD + 3.8, 0.9, 0);
            seg.add(deck);
            const crowd = createSpectatorBlock(2, 8, 12, 0.35, 1.1, 1);
            crowd.position.set(HALF_ROAD + 3.0, 1.1, 0);
            seg.add(crowd);
            courseFlashes.push(...crowd.userData.flashes);
          }
        });
      }

      sceneryGroup.add(seg);
      segments.push({ group: seg, baseIdx: i });
    }

    // Floating Neon Holographic Airship Blimp for Neon Metro GP
    if (courseIdx === 0) {
      const blimp = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.SphereGeometry(5.5, 20, 14),
        new THREE.MeshPhysicalMaterial({ color: 0x162642, metalness: 0.65, roughness: 0.18, clearcoat: 1.0 })
      );
      hull.scale.set(1, 0.72, 2.6);
      blimp.add(hull);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.4, 0.28, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0x00e8ff })
      );
      ring.rotation.y = Math.PI / 2;
      blimp.add(ring);
      blimp.position.set(0, 56, -185);
      sceneryGroup.add(blimp);
      skyBlimp = blimp;
    }
  }

  // ── 3D Rain Streaks & Rear-Tire Water Spray Mist System ───────────────────
  const RAIN_COUNT = 520;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainGeo = new THREE.BufferGeometry();
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 44;
    const ry = Math.random() * 24;
    const rz = 16 - Math.random() * 145;
    rainPos[i * 6 + 0] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.08; rainPos[i * 6 + 4] = ry - 1.35; rainPos[i * 6 + 5] = rz + 1.8;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xbadcff, transparent: true, opacity: 0.42 })
  );
  scene.add(rainLines);

  // Rear-Tire Wet Water Spray Plumes (billowing mist behind player & rivals!)
  const SPRAY_POOL = 54;
  const spraySprites = [];
  for (let i = 0; i < SPRAY_POOL; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sprayTex, transparent: true, depthWrite: false, opacity: 0
    }));
    scene.add(sp);
    spraySprites.push({ sp, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45, scale: 1 });
  }
  let sprayCursor = 0;

  function spawnTireSpray(x, y, z, speedFactor) {
    if (!state.rainOn || speedFactor < 0.15) return;
    const item = spraySprites[sprayCursor];
    sprayCursor = (sprayCursor + 1) % SPRAY_POOL;
    item.sp.position.set(x + (Math.random() - 0.5) * 0.35, y + 0.32, z + 1.8);
    item.vx = (Math.random() - 0.5) * 2.2;
    item.vy = 1.4 + Math.random() * 1.8 * speedFactor;
    item.vz = 6.5 + speedFactor * 16.0;
    item.life = 0.001;
    item.maxLife = 0.28 + Math.random() * 0.22;
    item.scale = 0.9 + speedFactor * 1.45;
    item.sp.scale.set(item.scale, item.scale * 0.72, 1);
  }

  // Camera Lens Water Droplets (2D overlay on #lens-canvas)
  const droplets = [];
  for (let i = 0; i < 24; i++) {
    droplets.push({
      x: Math.random(),
      y: Math.random(),
      r: 2.5 + Math.random() * 5.2,
      vy: 0.04 + Math.random() * 0.09
    });
  }

  function renderLensDroplets(dt) {
    const w = lensCanvas.width;
    const h = lensCanvas.height;
    lensCtx.clearRect(0, 0, w, h);
    if (!state.rainOn) return;

    for (let i = 0; i < droplets.length; i++) {
      const d = droplets[i];
      d.y += d.vy * dt * (0.4 + state.speed / 80);
      if (d.y > 1.06) {
        d.y = -0.04;
        d.x = Math.random();
      }
      const px = d.x * w;
      const py = d.y * h;
      const g = lensCtx.createRadialGradient(px - d.r * 0.3, py - d.r * 0.3, 0.5, px, py, d.r);
      g.addColorStop(0, 'rgba(255,255,255,0.52)');
      g.addColorStop(0.55, 'rgba(165,215,255,0.14)');
      g.addColorStop(1, 'rgba(120,180,255,0.0)');
      lensCtx.fillStyle = g;
      lensCtx.beginPath();
      lensCtx.arc(px, py, d.r, 0, Math.PI * 2);
      lensCtx.fill();
    }
  }

  // ── UI Helpers & Course Selection ─────────────────────────────────────────
  function showToast(msg) {
    hudToast.textContent = msg;
    hudToast.classList.add('show');
    state.toastTimer = 1.65;
  }

  function ordinal(n) {
    return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
  }

  function selectCourse(idx, resetRace = false) {
    state.courseIdx = Math.max(0, Math.min(COURSES.length - 1, idx));
    const c = COURSES[state.courseIdx];
    hudCourseName.textContent = c.name;
    state.rainOn = c.defaultRain;
    btnRain.classList.toggle('active', state.rainOn);

    document.querySelectorAll('.hud-btn[data-course]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.course) === state.courseIdx);
    });
    document.querySelectorAll('.track-card').forEach((card) => {
      card.classList.toggle('selected', Number(card.dataset.course) === state.courseIdx);
    });

    buildCourseScenery(state.courseIdx);
    updateTrackOrigin();
    updateCurvedRoadRibbons();

    if (resetRace) resetRaceState();
  }

  function resetRaceState() {
    state.worldDist = 0;
    state.speed = 38; // Rolling motorsport launch
    state.playerX = 0;
    state.playerVx = 0;
    state.steer = 0;
    state.nitro = 100;
    state.boosting = false;
    state.score = 0;
    state.bestMph = 0;
    state.finished = false;
    state.rank = 8;
    state.prevRank = 8;
    state.radioTimer = 15;
    state.crowdCheer = 0.5;

    rivals.forEach((rv, i) => {
      rv.dist = 36 + i * 52;
      rv.laneX = ((i % 3) - 1) * 4.8;
      rv.targetLaneX = rv.laneX;
      rv.speed = 56 + i * 3.8;
      rv.passedByPlayer = false;
    });
  }

  function startRace() {
    initAudio();
    resetRaceState();
    state.running = true;
    startOverlay.classList.add('hidden');
    playVoice('start', true);
  }

  // ── Input Bindings (Keyboard + Buttons + Mobile Touch) ────────────────────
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
    if (k === 'KeyC') state.camMode = (state.camMode + 1) % 3;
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
  btnCam.addEventListener('click', () => { state.camMode = (state.camMode + 1) % 3; });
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
    if (!state.voiceOn && activeVoiceEl) {
      activeVoiceEl.pause();
      radioBanner.classList.remove('show');
    }
  });

  const bindTouch = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); state.keys[key] = true; });
    el.addEventListener('pointerup', () => { state.keys[key] = false; });
    el.addEventListener('pointerleave', () => { state.keys[key] = false; });
  };
  bindTouch('t-left', 'left');
  bindTouch('t-right', 'right');
  bindTouch('t-brake', 'down');
  bindTouch('t-nitro', 'nitro');

  // ── Resize Handler ────────────────────────────────────────────────────────
  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    lensCanvas.width = w;
    lensCanvas.height = h;
  }
  window.addEventListener('resize', onResize);
  onResize();

  // ── Main 60 FPS Simulation & Broadcast Render Loop ────────────────────────
  let lastT = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) * 0.001));
    lastT = now;
    state.time += dt;

    if (state.running && !state.finished) {
      // Acceleration, Nitro & Braking
      const wantsBoost = state.keys.nitro && state.nitro > 4;
      state.boosting = wantsBoost;
      if (wantsBoost) {
        state.nitro = Math.max(0, state.nitro - dt * 26);
      } else {
        state.nitro = Math.min(100, state.nitro + dt * 8.5);
      }

      const targetMax = wantsBoost ? state.nitroSpeed : (state.keys.up ? state.maxSpeed : state.maxSpeed * 0.84);
      if (state.keys.down) {
        state.speed = Math.max(16, state.speed - dt * 52);
      } else {
        const accel = wantsBoost ? 46 : (state.keys.up ? 26 : 16);
        state.speed += (targetMax - state.speed) * Math.min(1, dt * (accel / 42));
      }

      // Steering + Subtle Centrifugal Force in Sweeping Corners!
      const steerInput = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0);
      state.steer += (steerInput - state.steer) * Math.min(1, dt * 11);
      const centrifugal = -trackOrigin.ddx * state.speed * state.speed * 0.085;
      state.playerVx = state.steer * 14.5 + centrifugal;
      state.playerX = Math.max(-LANE_MAX, Math.min(LANE_MAX, state.playerX + state.playerVx * dt));

      state.worldDist += state.speed * dt;
      state.score += Math.floor(state.speed * dt * (wantsBoost ? 2.4 : 1.0));

      const mph = Math.round(state.speed * 2.23694);
      if (mph > state.bestMph) state.bestMph = mph;

      // Periodic Race Engineer Pit Radio Update
      state.radioTimer -= dt;
      if (state.radioTimer <= 0) {
        state.radioTimer = 26 + Math.random() * 10;
        playVoice('radio');
      }

      // Check Finish Line
      if (state.worldDist >= RACE_DIST_M) {
        state.finished = true;
        state.running = false;
        overlayTitle.textContent = `FINISHED ${ordinal(state.rank)}!`;
        overlaySub.textContent = `Top Speed ${state.bestMph} MPH • Score ${state.score.toLocaleString()} • Switch course or race again!`;
        btnPlay.textContent = 'RACE AGAIN';
        startOverlay.classList.remove('hidden');
      }
    } else if (!state.running && !state.finished) {
      // Live animated attract-mode rolling broadcast before START RACE
      state.speed = 46;
      state.worldDist += state.speed * dt;
      state.playerX = Math.sin(state.time * 0.55) * 3.2;
      state.steer = Math.cos(state.time * 0.55) * 0.35;
    }

    // 1. Update Track Origin & Curved/Hilly Wet Road Ribbons
    updateTrackOrigin();
    updateCurvedRoadRibbons();

    // 2. Position Scenery Segments Along Exact Track Curves, Hills & Banking
    const totalSpan = NUM_SEGS * SEG_LEN;
    const baseWrap = Math.floor(state.worldDist / SEG_LEN);
    for (let i = 0; i < NUM_SEGS; i++) {
      const segObj = segments[i];
      const worldSegIndex = baseWrap + i - 1;
      const segWorldS = worldSegIndex * SEG_LEN;
      const ahead = segWorldS - state.worldDist;
      const tr = getLocalTrack(ahead);
      segObj.group.position.set(tr.x, tr.y, tr.z);
      segObj.group.rotation.set(tr.pitch, tr.yaw, tr.bank);
    }

    if (skyBlimp) {
      const trFar = getLocalTrack(195);
      skyBlimp.position.set(trFar.x + Math.sin(state.time * 0.35) * 14, trFar.y + 52, -195);
      skyBlimp.rotation.y = Math.sin(state.time * 0.25) * 0.3;
    }

    // Photographer Camera Flashes in the Spectator Stands
    for (let i = 0; i < courseFlashes.length; i++) {
      const fl = courseFlashes[i];
      fl.timer -= dt;
      if (fl.timer <= 0) {
        fl.timer = 1.4 + Math.random() * 3.8;
        fl.sp.material.opacity = 1.0;
      } else if (fl.sp.material.opacity > 0) {
        fl.sp.material.opacity = Math.max(0, fl.sp.material.opacity - dt * 7.5);
      }
    }

    // 3. Position Player Hypercar + Rotating Wheels + Nitro Afterburners + Tire Spray
    const playerBank = trackOrigin.bank;
    playerCar.position.set(state.playerX, state.playerX * Math.sin(playerBank), 0);
    playerCar.rotation.set(
      state.boosting ? 0.025 : (state.keys.down ? -0.025 : 0),
      -state.steer * 0.12,
      playerBank - state.steer * 0.055
    );
    playerCar.userData.wheels.forEach((w) => { w.rotation.x -= state.speed * dt * 2.4; });
    playerCar.userData.flames.forEach((fl) => {
      fl.material.opacity = state.boosting ? (0.65 + Math.random() * 0.35) : 0.0;
      fl.scale.set(1, 0.8 + Math.random() * 0.7, 1);
    });
    if (playerCar.userData.brakeLight) {
      playerCar.userData.brakeLight.intensity = state.keys.down ? 9.5 : 4.2;
    }
    if (state.rainOn && Math.random() < 0.75) {
      spawnTireSpray(state.playerX - 1.05, playerCar.position.y, 0.4, state.speed / 100);
      spawnTireSpray(state.playerX + 1.05, playerCar.position.y, 0.4, state.speed / 100);
    }

    // 4. Update 7 Rival Hypercars Along Curved/Hilly Track + Overtake / Near-Miss Detection
    let aheadCount = 0;
    rivals.forEach((rv) => {
      rv.dist += rv.speed * dt;
      rv.laneTimer -= dt;
      if (rv.laneTimer <= 0) {
        rv.laneTimer = 2.5 + Math.random() * 3.0;
        rv.targetLaneX = (Math.floor(Math.random() * 3) - 1) * 4.8;
      }
      rv.laneX += (rv.targetLaneX - rv.laneX) * Math.min(1, dt * 2.2);

      const relAhead = rv.dist - state.worldDist;
      if (relAhead > 0) aheadCount++;

      // Recycle far-behind rivals into the distance to keep wheel-to-wheel action alive
      if (relAhead < -38 && state.worldDist < RACE_DIST_M - 320) {
        rv.dist = state.worldDist + 240 + Math.random() * 90;
        rv.passedByPlayer = false;
      }

      const visible = relAhead > -22 && relAhead < 320;
      rv.mesh.visible = visible;
      if (visible) {
        const tr = getLocalTrack(relAhead);
        const cb = Math.cos(tr.bank), sb = Math.sin(tr.bank);
        const rx = tr.x + rv.laneX * cb;
        const ry = tr.y + rv.laneX * sb;
        rv.mesh.position.set(rx, ry, tr.z);
        rv.mesh.rotation.set(tr.pitch, tr.yaw, tr.bank);
        rv.mesh.userData.wheels.forEach((w) => { w.rotation.x -= rv.speed * dt * 2.4; });

        if (state.rainOn && relAhead > 0 && relAhead < 140 && Math.random() < 0.25) {
          spawnTireSpray(rx, ry, tr.z, rv.speed / 100);
        }

        // Overtake & Close Battle Detection
        if (state.running && !rv.passedByPlayer && relAhead < 1.5 && relAhead > -8) {
          rv.passedByPlayer = true;
          const lateralGap = Math.abs(state.playerX - rv.laneX);
          playPassWhoosh((rv.laneX - state.playerX) / 8.0);
          state.crowdCheer = Math.min(1.0, state.crowdCheer + 0.65);

          if (lateralGap < 2.25) {
            // Bumper rub!
            state.speed *= 0.86;
            showToast('WHEEL-TO-WHEEL CONTACT!');
            playVoice('close');
          } else if (lateralGap < 4.2) {
            state.nitro = Math.min(100, state.nitro + 18);
            state.score += 250;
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

    // 5. Update Dynamic Wet Tire Spray Plumes & 3D Rain
    for (let i = 0; i < SPRAY_POOL; i++) {
      const s = spraySprites[i];
      if (s.life > 0) {
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.life = 0;
          s.sp.material.opacity = 0;
        } else {
          const p = s.life / s.maxLife;
          s.sp.position.x += s.vx * dt;
          s.sp.position.y += s.vy * dt;
          s.sp.position.z += s.vz * dt;
          const sc = s.scale * (1 + p * 1.45);
          s.sp.scale.set(sc, sc * 0.72, 1);
          s.sp.material.opacity = (1 - p) * 0.48;
        }
      }
    }

    rainLines.visible = state.rainOn;
    if (state.rainOn) {
      const rp = rainGeo.attributes.position.array;
      const fallZ = (state.speed * 0.85 + 24) * dt;
      const fallY = 34 * dt;
      for (let i = 0; i < RAIN_COUNT; i++) {
        let x = rp[i * 6 + 0];
        let y = rp[i * 6 + 1] - fallY;
        let z = rp[i * 6 + 2] + fallZ;
        if (y < 0 || z > 18) {
          x = state.playerX + (Math.random() - 0.5) * 44;
          y = 14 + Math.random() * 14;
          z = -12 - Math.random() * 135;
        }
        rp[i * 6 + 0] = x; rp[i * 6 + 1] = y; rp[i * 6 + 2] = z;
        rp[i * 6 + 3] = x - 0.08; rp[i * 6 + 4] = y - 1.35; rp[i * 6 + 5] = z + 1.9;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // 6. Sweep Area Lights & Sky Orientation
    const cColors = COURSES[state.courseIdx].neonColors;
    const cIdx = Math.floor(state.worldDist / 26) % cColors.length;
    poolLightL.color.setHex(cColors[cIdx]);
    poolLightR.color.setHex(cColors[(cIdx + 1) % cColors.length]);
    poolLightL.position.set(-HALF_ROAD + 1.2, 7.8, -14);
    poolLightR.position.set(HALF_ROAD - 1.2, 7.8, -22);
    if (skyMesh) {
      skyMesh.rotation.x = Math.atan(trackOrigin.dy) * 0.55;
      skyMesh.rotation.y = -trackOrigin.dx * 0.25;
    }

    // 7. Broadcast Camera Rig (3 Modes + Dynamic FOV + Corner Look-Ahead)
    const lookTr = getLocalTrack(38);
    const targetFov = 60 + (state.speed / 120) * 14 + (state.boosting ? 7 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    if (state.camMode === 0) {
      // Broadcast Chase Cam
      camera.position.set(state.playerX * 0.78, playerCar.position.y + 3.05, 6.75);
      camera.lookAt(lookTr.x * 0.45 + state.playerX * 0.35, lookTr.y * 0.45 + 1.15, -38);
      camera.rotation.z += (playerBank * 0.42 - state.steer * 0.025);
    } else if (state.camMode === 1) {
      // Low Broadcast Bumper / Wet Tarmac Cam
      camera.position.set(state.playerX, playerCar.position.y + 1.05, -2.15);
      camera.lookAt(lookTr.x * 0.55 + state.playerX * 0.25, lookTr.y * 0.55 + 0.85, -42);
    } else {
      // Roof / Glass Canopy TV Pod Cam
      camera.position.set(state.playerX, playerCar.position.y + 1.65, 0.35);
      camera.lookAt(lookTr.x * 0.5 + state.playerX * 0.3, lookTr.y * 0.5 + 1.0, -40);
    }

    // 8. Update HUD & Audio
    const mph = Math.round(state.speed * 2.23694);
    hudMph.textContent = String(mph);
    hudGear.textContent = `G${state.gear}`;
    hudNitroFill.style.width = `${Math.round(state.nitro)}%`;
    hudNitroPct.textContent = `${Math.round(state.nitro)}%`;
    hudPos.textContent = ordinal(state.rank);
    const remMi = Math.max(0, (RACE_DIST_M - state.worldDist) / 1609.344);
    hudDist.textContent = `${remMi.toFixed(2)} mi`;
    hudScore.textContent = `SCORE ${state.score.toLocaleString()} • BEST ${state.bestMph} MPH`;

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) hudToast.classList.remove('show');
    }

    updateAudio(dt);
    renderLensDroplets(dt);
    renderer.render(scene, camera);
  }

  // ── QA / Inspection API ───────────────────────────────────────────────────
  window.__apexSetCourse = (idx, worldDistOverride) => {
    selectCourse(idx, false);
    if (typeof worldDistOverride === 'number') state.worldDist = worldDistOverride;
    updateTrackOrigin();
    updateCurvedRoadRibbons();
    return COURSES[state.courseIdx].name;
  };
  window.__apexDebug = () => ({
    course: COURSES[state.courseIdx].name,
    worldDist: Math.round(state.worldDist),
    speedMph: Math.round(state.speed * 2.23694),
    rainOn: state.rainOn,
    voiceClips: Object.keys(VOICE_CLIPS).length
  });

  // Boot directly into Course 0 live rolling broadcast
  selectCourse(0, true);
  requestAnimationFrame(tick);
})();
