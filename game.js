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
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 2600);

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
  const armoredSteelTex = loadPhotoTex('./assets/tex_armored_steel.jpg', true, 2, 2);
  const armoredSteelNrm = loadPhotoTex('./assets/tex_armored_steel_nrm.jpg', false, 2, 2);
  const concreteRuinTex = loadPhotoTex('./assets/tex_concrete_ruin.jpg', true, 2, 2);
  const concreteRuinNrm = loadPhotoTex('./assets/tex_concrete_ruin_nrm.jpg', false, 2, 2);
  const crackedAsphaltTex = loadPhotoTex('./assets/tex_volcanic_asphalt.jpg', true, 3, 28);
  const crackedAsphaltNrm = loadPhotoTex('./assets/tex_volcanic_asphalt_nrm.jpg', false, 3, 28);
  const cloudCumulusTex = loadSpriteTex('./assets/cloud_cumulus_real.png');
  const cloudCirrusTex = loadSpriteTex('./assets/cloud_wispy_cirrus.png');
  const cloudAltoTex = loadSpriteTex('./assets/cloud_altocumulus_puff.png');
  const cloudDeckTexList = [cloudCumulusTex, cloudCirrusTex, cloudAltoTex];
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
    loadSpriteTex('./assets/sky_wasteland.jpg'),
    loadSpriteTex('./assets/sky_susten_pass.jpg'),
    loadSpriteTex('./assets/sky_macau_golden.jpg')
  ];
  function loadSkinAtlas(url) {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  const raceSkinTexList = [
    loadSkinAtlas('./assets/skins/race_0.jpg'),
    loadSkinAtlas('./assets/skins/race_1.jpg'),
    loadSkinAtlas('./assets/skins/race_2.jpg'),
    loadSkinAtlas('./assets/skins/race_3.jpg'),
    loadSkinAtlas('./assets/skins/race_4.jpg'),
    loadSkinAtlas('./assets/skins/race_5.jpg'),
    loadSkinAtlas('./assets/skins/race_6.jpg'),
    loadSkinAtlas('./assets/skins/race_7.jpg'),
    loadSkinAtlas('./assets/skins/race_8.jpg')
  ];
  const furySkinTexList = [
    loadSkinAtlas('./assets/skins/fury_0.jpg'),
    loadSkinAtlas('./assets/skins/fury_1.jpg'),
    loadSkinAtlas('./assets/skins/fury_2.jpg'),
    loadSkinAtlas('./assets/skins/fury_3.jpg'),
    loadSkinAtlas('./assets/skins/fury_4.jpg')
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
  const fireFlashImg = new Image();
  let fireFlashReady = false;
  fireFlashImg.onload = () => { fireFlashReady = true; };
  fireFlashImg.src = './assets/fire_explosion.png';
  const smokePuffImg = new Image();
  let smokePuffReady = false;
  smokePuffImg.onload = () => { smokePuffReady = true; };
  smokePuffImg.src = './assets/smoke_cloud.png';

  // ── Course Definitions ────────────────────────────────────────────────────
  const COURSES = [
    {
      id: 0,
      name: 'ALPINE MOUNTAIN PASS',
      skyTop: '#2d68b8',
      skyMid: '#7cb4e8',
      skyHorizon: '#e8d8b8',
      fogColor: 0x9ab8cf,
      fogDensity: 0.00105,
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
      fogDensity: 0.00125,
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
      fogDensity: 0.00142,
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
      name: 'FURY DUNES — GLAMIS OPEN WORLD',
      deathRace: true,
      skyTop: '#1964c4',
      skyMid: '#68a9e8',
      skyHorizon: '#e9dec8',
      fogColor: 0xe6d8c0,
      fogDensity: 0.00020,
      ambient: 0xc8daf0,
      sunColor: 0xffe4a8,
      sunIntensity: 3.15,
      defaultRain: false,
      curveAmp1: 21, curveFreq1: 0.0046, curveAmp2: 11, curveFreq2: 0.0102,
      hillAmp1: 7.4, hillFreq1: 0.0062, hillAmp2: 3.2, hillFreq2: 0.0132,
      bankScale: 0.26,
      neonColors: [0xff5500, 0xffaa00, 0xff2200]
    },
    {
      id: 4,
      name: 'SUSTEN PASS — SWISS ALPS',
      skyTop: '#1d5eb5',
      skyMid: '#68a9e6',
      skyHorizon: '#dceaf6',
      fogColor: 0xbcd0e2,
      fogDensity: 0.00068,
      ambient: 0xdcecff,
      sunColor: 0xfff8ea,
      sunIntensity: 2.55,
      defaultRain: false,
      curveAmp1: 28, curveFreq1: 0.0056, curveAmp2: 14, curveFreq2: 0.0118,
      hillAmp1: 11.5, hillFreq1: 0.0064, hillAmp2: 4.4, hillFreq2: 0.0142,
      bankScale: 0.34,
      neonColors: [0xffffff, 0xffcc33, 0xff3b1f]
    }
,
    {
      id: 5,
      name: 'MACAU GUIA STREET CIRCUIT',
      skyTop: '#1f4f8e',
      skyMid: '#7ea2c9',
      skyHorizon: '#f2c27a',
      fogColor: 0xc4a47e,
      fogDensity: 0.00092,
      ambient: 0xd8c8b4,
      sunColor: 0xffc86a,
      sunIntensity: 2.95,
      defaultRain: false,
      curveAmp1: 26, curveFreq1: 0.0062, curveAmp2: 15, curveFreq2: 0.0134,
      hillAmp1: 6.2, hillFreq1: 0.0068, hillAmp2: 2.6, hillFreq2: 0.0148,
      bankScale: 0.24,
      neonColors: [0xffcc00, 0xff4422, 0xffffff]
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
    tiltOn: true,
    tiltSteer: 0,
    wheelSteer: 0,
    owX: 0,
    owZ: 0,
    owY: 0,
    owVy: 0,
    owHeading: 0,
    owArmor: 100,
    autoGas: false,
    paused: false,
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
    if (state.deathRace) { radioBanner.classList.remove('show'); return; }
    radioSpeaker.textContent = meta.speaker;
    radioText.textContent = meta.caption;
    radioBanner.classList.toggle('team-radio', !!meta.teamRadio);
    radioBanner.classList.add('show');
    if (radioHideTimer) clearTimeout(radioHideTimer);
    radioHideTimer = setTimeout(() => radioBanner.classList.remove('show'), durationMs || 7000);
  }

  function playVoice(key, force = false) {
    if (!state.voiceOn || state.deathRace) return;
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
    const active = state.running && !state.paused && state.sfxOn;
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
  const loadAdTex = (path) => {
    const t = texLoader.load(path);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const adMoonskaiSponsorTex = loadAdTex('./assets/ads/sponsor_moonskai_labs.jpg');
  const adPronomeBannerTex   = loadAdTex('./assets/ads/ad_pronome_banner.jpg');
  const adPhotonRacerTex     = loadAdTex('./assets/ads/ad_photon_racer_bb.jpg');
  const adMgeShowcaseTex     = loadAdTex('./assets/ads/ad_mge_showcase_bb.jpg');
  const adAshfallPosterTex   = loadAdTex('./assets/ads/ad_ashfall_poster.jpg');
  const adGlassLabPosterTex  = loadAdTex('./assets/ads/ad_glass_labyrinth.jpg');
  const trackSponsorDeck = [
    { tex: adMoonskaiSponsorTex, w: 6.2, h: 6.2 },
    { tex: adPronomeBannerTex,   w: 9.8, h: 3.8 },
    { tex: adPhotonRacerTex,     w: 9.6, h: 5.0 },
    { tex: adAshfallPosterTex,   w: 5.2, h: 7.2 },
    { tex: adGlassLabPosterTex,  w: 5.2, h: 7.2 },
    { tex: adMgeShowcaseTex,     w: 9.6, h: 5.0 },
  ];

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
  const canyonRockTex = texLoader.load('./assets/textures/tex_desert_sandstone_cliff_albedo.jpg');
  canyonRockTex.colorSpace = THREE.SRGBColorSpace;
  canyonRockTex.wrapS = canyonRockTex.wrapT = THREE.RepeatWrapping;
  canyonRockTex.repeat.set(3, 2);
  canyonRockTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const canyonRockNrm = texLoader.load('./assets/textures/tex_desert_sandstone_cliff_normal.jpg');
  canyonRockNrm.wrapS = canyonRockNrm.wrapT = THREE.RepeatWrapping;
  canyonRockNrm.repeat.set(3, 2);
  canyonRockNrm.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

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
    const cylGeo = new THREE.CylinderGeometry(1650, 1650, 1180, 48, 1, true);
    const cylMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    skyMesh = new THREE.Mesh(cylGeo, cylMat);
    skyMesh.position.y = 460;
    skyMesh.rotation.y = Math.PI * 0.5;
    scene.add(skyMesh);

    const capGeo = new THREE.CircleGeometry(1680, 32);
    const capMat = new THREE.MeshBasicMaterial({ color: course.skyTop, side: THREE.DoubleSide, fog: false });
    skyCapMesh = new THREE.Mesh(capGeo, capMat);
    skyCapMesh.rotation.x = Math.PI / 2;
    skyCapMesh.position.y = 1045;
    scene.add(skyCapMesh);

    try {
      if (scene.environment && scene.environment.dispose) scene.environment.dispose();
      const ec = document.createElement('canvas');
      ec.width = 512; ec.height = 256;
      const ectx = ec.getContext('2d');
      const eg = ectx.createLinearGradient(0, 0, 0, 256);
      eg.addColorStop(0.00, course.skyTop);
      eg.addColorStop(0.32, course.skyMid);
      eg.addColorStop(0.49, course.skyHorizon);
      eg.addColorStop(0.51, '#f4f0e8');
      eg.addColorStop(0.56, course.deathRace ? '#6b4228' : '#2a303c');
      eg.addColorStop(1.00, course.deathRace ? '#2b180e' : '#0f131a');
      ectx.fillStyle = eg;
      ectx.fillRect(0, 0, 512, 256);
      const sunGrd = ectx.createRadialGradient(340, 72, 4, 340, 72, 56);
      sunGrd.addColorStop(0, 'rgba(255,255,245,1.0)');
      sunGrd.addColorStop(0.35, 'rgba(255,238,200,0.65)');
      sunGrd.addColorStop(1, 'rgba(255,220,160,0.0)');
      ectx.fillStyle = sunGrd;
      ectx.beginPath(); ectx.arc(340, 72, 56, 0, Math.PI * 2); ectx.fill();
      ectx.fillStyle = 'rgba(255,255,255,0.42)';
      ectx.fillRect(0, 120, 512, 6);
      ectx.fillStyle = 'rgba(255,255,255,0.22)';
      ectx.fillRect(40, 54, 180, 10);
      ectx.fillRect(290, 42, 160, 8);
      const envTex = new THREE.CanvasTexture(ec);
      envTex.mapping = THREE.EquirectangularReflectionMapping;
      envTex.colorSpace = THREE.SRGBColorSpace;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromEquirectangular(envTex);
      scene.environment = rt.texture;
      envTex.dispose();
      pmrem.dispose();
    } catch (_) {}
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
      setH(sLPos, -HALF_ROAD - 220, -HALF_ROAD - 1.25, -0.15);
      setH(sRPos, HALF_ROAD + 1.25, HALF_ROAD + 160, -0.15);
      if (typeof tokyoOceanMesh !== 'undefined' && tokyoOceanMesh.visible) {
        const oPos = tokyoOceanMesh.geometry.attributes.position;
        const idx = i * 2;
        oPos.setXYZ(idx,     tr.x + (HALF_ROAD + 2.6) * cb,   tr.y - 2.4, z);
        oPos.setXYZ(idx + 1, tr.x + (HALF_ROAD + 640.0) * cb, tr.y - 2.4, z);
      }

      const wallX = HALF_ROAD + 1.45;
      setV(bBL, -wallX, -0.1, 0.72); setV(bBR, wallX, -0.1, 0.72);
      setV(bGL, -wallX, 0.72, 1.12); setV(bGR, wallX, 0.72, 1.12);
    }

    [rPos, fPos, cLPos, cRPos, sLPos, sRPos, bBL, bBR, bGL, bGR].forEach((a) => { a.needsUpdate = true; });
    if (typeof tokyoOceanMesh !== 'undefined' && tokyoOceanMesh.visible) {
      tokyoOceanMesh.geometry.attributes.position.needsUpdate = true;
    }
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

  // ── 100% Real Sculpted 3D Pro Stock-Car / GT3 Racers & Armored War-Rigs (v9.0) ─
  function makeTireSidewallTex(rimAccentHex) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    const hexStr = (h) => '#' + (h & 0xffffff).toString(16).padStart(6, '0');
    const accCol = hexStr(rimAccentHex || 0xffd024);

    // Deep tire rubber base
    ctx.fillStyle = '#141518';
    ctx.fillRect(0, 0, 512, 512);

    const cx = 256, cy = 256;
    // Outer tire shoulder shading
    const rg = ctx.createRadialGradient(cx, cy, 145, cx, cy, 256);
    rg.addColorStop(0.0, '#1e2024');
    rg.addColorStop(0.55, '#181a1e');
    rg.addColorStop(0.85, '#101215');
    rg.addColorStop(1.0, '#090a0c');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, 256, 0, Math.PI * 2); ctx.fill();

    // Subtle concentric sidewall ribs
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 2;
    [232, 212, 180].forEach((r) => {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    });

    // Crisp curved racing tire sidewall lettering ("APEX RACING" & "PRO SLICK")
    const drawArcText = (text, radius, startAngle, step, color) => {
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = '900 24px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < text.length; i++) {
        const a = startAngle + i * step;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();
    };
    drawArcText('APEX RACING', 206, -Math.PI * 0.78, 0.145, '#f5f7fa');
    drawArcText('PRO SLICK', 206, Math.PI * 0.28, 0.145, '#ffe044');

    // Outer painted alloy lip
    ctx.strokeStyle = accCol;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(cx, cy, 158, 0, Math.PI * 2); ctx.stroke();

    // Recessed dark wheel barrel & slotted brake rotor
    ctx.fillStyle = '#0d1016';
    ctx.beginPath(); ctx.arc(cx, cy, 152, 0, Math.PI * 2); ctx.fill();

    const rotorG = ctx.createRadialGradient(cx, cy, 34, cx, cy, 126);
    rotorG.addColorStop(0.0, '#464d58');
    rotorG.addColorStop(0.65, '#8a94a2');
    rotorG.addColorStop(0.92, '#5a6270');
    rotorG.addColorStop(1.0, '#22262e');
    ctx.fillStyle = rotorG;
    ctx.beginPath(); ctx.arc(cx, cy, 124, 0, Math.PI * 2); ctx.fill();

    // Red motorsport brake caliper visible behind spokes
    ctx.fillStyle = '#e81c18';
    ctx.beginPath();
    ctx.arc(cx, cy, 122, -0.55, 0.45);
    ctx.arc(cx, cy, 86, 0.45, -0.55, true);
    ctx.closePath(); ctx.fill();

    // Forged 5-twin-spoke gunmetal/silver racing rim
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const sg = ctx.createLinearGradient(-16, 0, 16, 0);
      sg.addColorStop(0.0, '#8d97a6');
      sg.addColorStop(0.5, '#eef3fa');
      sg.addColorStop(1.0, '#6a7382');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-18, -28); ctx.lineTo(-10, -152); ctx.lineTo(-2, -152); ctx.lineTo(-4, -28);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -28); ctx.lineTo(2, -152); ctx.lineTo(10, -152); ctx.lineTo(18, -28);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Center-lock hub & lug ring
    ctx.fillStyle = '#202630';
    ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = accCol;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d8e0ec';
    ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  function makeCarLiveryTex(paintHex, accentHex, raceNum, sponsor, isDeath) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    const hexStr = (h) => '#' + (h & 0xffffff).toString(16).padStart(6, '0');
    const baseCol = hexStr(paintHex);
    const accCol = hexStr(accentHex);

    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    if (isDeath) {
      grad.addColorStop(0.0, '#302c28');
      grad.addColorStop(0.45, baseCol);
      grad.addColorStop(0.82, '#221e1a');
      grad.addColorStop(1.0, '#14110f');
    } else {
      grad.addColorStop(0.0, baseCol);
      grad.addColorStop(0.62, baseCol);
      grad.addColorStop(0.92, '#141822');
      grad.addColorStop(1.0, '#0a0d14');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    if (isDeath) {
      ctx.save();
      for (let i = 0; i < 650; i++) {
        const y = Math.random() * 1024;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,230,0.035)' : 'rgba(12,10,8,0.08)';
        ctx.fillRect(0, y, 1024, 1.2 + Math.random() * 2.5);
      }
      for (let i = 0; i < 280; i++) {
        const rx = Math.random() * 1024, ry = Math.random() * 1024, rr = 14 + Math.random() * 44;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(128, 56, 20, 0.14)' : (i % 3 === 1 ? 'rgba(24, 20, 16, 0.18)' : 'rgba(176, 132, 82, 0.11)');
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(12, 10, 9, 0.82)';
      ctx.lineWidth = 3;
      for (let y = 170; y < 1024; y += 170) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
        ctx.strokeStyle = 'rgba(215, 205, 190, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(1024, y + 3); ctx.stroke();
        ctx.strokeStyle = 'rgba(12, 10, 9, 0.82)';
        ctx.lineWidth = 3;
      }
      for (let x = 256; x < 1024; x += 256) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1024); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(200, 192, 180, 0.58)';
      for (let y = 170; y < 1024; y += 170) {
        for (let x = 24; x < 1024; x += 36) {
          ctx.beginPath(); ctx.arc(x, y - 9, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y + 9, 2.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(16, 15, 14, 0.62)';
      ctx.fillRect(216, 0, 80, 1024);
      ctx.fillStyle = accCol;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(204, 0, 8, 1024);
      ctx.fillRect(300, 0, 8, 1024);
      ctx.globalAlpha = 1.0;
      const dustG = ctx.createLinearGradient(0, 740, 0, 1024);
      dustG.addColorStop(0, 'rgba(155,112,68,0)');
      dustG.addColorStop(1, 'rgba(155,112,68,0.34)');
      ctx.fillStyle = dustG;
      ctx.fillRect(512, 740, 512, 284);
      ctx.restore();
    } else {
      ctx.save();
      // Fine automotive metallic flake
      for (let i = 0; i < 1800; i++) {
        const fx = Math.random() * 1024, fy = Math.random() * 1024;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.035)';
        ctx.fillRect(fx, fy, 2, 2);
      }

      // ── TOP / HOOD / ROOF HALF (x: 0..512, y: 0=FRONT NOSE .. 1024=REAR DECK) ──
      // Sculpted crown highlight
      const crestGrad = ctx.createLinearGradient(0, 0, 512, 0);
      crestGrad.addColorStop(0.0, 'rgba(0,0,0,0.22)');
      crestGrad.addColorStop(0.24, 'rgba(255,255,255,0.09)');
      crestGrad.addColorStop(0.50, 'rgba(255,255,255,0.18)');
      crestGrad.addColorStop(0.76, 'rgba(255,255,255,0.09)');
      crestGrad.addColorStop(1.0, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = crestGrad;
      ctx.fillRect(0, 0, 512, 1024);

      // Bold Pro Stock-Car diagonal hood color-blocking (pops in 3rd-person & HOOD CAM!)
      ctx.fillStyle = '#111620';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(512, 0); ctx.lineTo(512, 72); ctx.lineTo(390, 158); ctx.lineTo(122, 158); ctx.lineTo(0, 72);
      ctx.closePath(); ctx.fill();

      // Dynamic V-chevron racing stripes along hood
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, 165); ctx.lineTo(122, 305); ctx.lineTo(390, 305); ctx.lineTo(512, 165);
      ctx.lineTo(512, 198); ctx.lineTo(400, 330); ctx.lineTo(112, 330); ctx.lineTo(0, 198);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.moveTo(0, 204); ctx.lineTo(110, 336); ctx.lineTo(402, 336); ctx.lineTo(512, 204);
      ctx.lineTo(512, 232); ctx.lineTo(408, 358); ctx.lineTo(104, 358); ctx.lineTo(0, 232);
      ctx.closePath(); ctx.fill();

      // Center carbon-fiber motorsport twin stripes running nose-to-tail
      ctx.fillStyle = '#10141c';
      ctx.fillRect(206, 0, 100, 1024);
      ctx.fillStyle = accCol;
      ctx.fillRect(194, 0, 9, 1024);
      ctx.fillRect(309, 0, 9, 1024);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(186, 0, 4, 1024);
      ctx.fillRect(322, 0, 4, 1024);

      // Dual sculpted carbon hood heat-extractor louvers
      [112, 344].forEach((vx) => {
        ctx.fillStyle = '#090c12';
        ctx.fillRect(vx, 118, 56, 118);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(vx, 118, 56, 118);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        for (let vy = 128; vy < 228; vy += 14) {
          ctx.fillRect(vx + 6, vy, 44, 5);
        }
      });

      // Bold Hood Sponsor Wordmark (readable from chase cam & hood cam!)
      ctx.save();
      ctx.translate(256, 252);
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.font = 'italic 900 54px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(sponsor || 'APEX', 3, 3);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0a0d14';
      ctx.strokeText(sponsor || 'APEX', 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sponsor || 'APEX', 0, 0);
      ctx.restore();

      // Roof / Decklid Pro Race Number Plate (large bold tilted stock-car numeral)
      ctx.save();
      ctx.translate(256, 790);
      ctx.fillStyle = '#0c1018';
      ctx.fillRect(-108, -74, 216, 148);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.strokeRect(-108, -74, 216, 148);
      ctx.fillStyle = accCol;
      ctx.fillRect(-108, -74, 216, 26);
      ctx.fillStyle = '#0c1018';
      ctx.font = '900 18px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((sponsor || 'APEX') + ' RACING', 0, -61);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 900 96px Segoe UI, Arial, sans-serif';
      ctx.fillText(String(raceNum || '18'), -2, 16);
      ctx.restore();

      // Hood & decklid panel seams + stainless hood pins
      ctx.strokeStyle = 'rgba(6, 8, 14, 0.78)';
      ctx.lineWidth = 3;
      ctx.strokeRect(58, 36, 396, 352);
      [92, 420].forEach((px) => {
        ctx.fillStyle = '#dce4f0';
        ctx.beginPath(); ctx.arc(px, 68, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
      });

      // ── LEFT & RIGHT BODY SIDES (x: 512..1024, y: 0=TOP .. 1024=BOTTOM) ──
      // Sweeping diagonal stock-car livery slashes across fenders & doors
      ctx.fillStyle = '#0d1119';
      ctx.beginPath();
      ctx.moveTo(512, 760); ctx.lineTo(1024, 520); ctx.lineTo(1024, 1024); ctx.lineTo(512, 1024);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(512, 722); ctx.lineTo(1024, 482); ctx.lineTo(1024, 522); ctx.lineTo(512, 762);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = accCol;
      ctx.beginPath();
      ctx.moveTo(512, 686); ctx.lineTo(1024, 446); ctx.lineTo(1024, 484); ctx.lineTo(512, 724);
      ctx.closePath(); ctx.fill();

      // Lower carbon rocker / side-skirt aero bar
      ctx.fillStyle = '#090c12';
      ctx.fillRect(512, 855, 512, 169);
      ctx.fillStyle = accCol;
      ctx.fillRect(512, 845, 512, 10);

      // Door cutlines & sculpted side aero scoop
      ctx.strokeStyle = 'rgba(6, 8, 14, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(648, 280); ctx.lineTo(648, 845);
      ctx.moveTo(868, 310); ctx.lineTo(868, 845);
      ctx.stroke();

      // Large Bold Stock-Car Door Number (tilted, thick high-contrast outline!)
      ctx.save();
      ctx.translate(758, 560);
      ctx.font = 'italic 900 142px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 18;
      ctx.strokeStyle = '#0a0d14';
      ctx.strokeText(String(raceNum || '18'), 0, 0);
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(String(raceNum || '18'), 0, 0);
      ctx.fillStyle = accCol;
      ctx.fillText(String(raceNum || '18'), 0, 0);
      ctx.restore();

      // Rear quarter-panel sponsor wordmark
      ctx.save();
      ctx.translate(938, 635);
      ctx.font = 'italic 900 32px Segoe UI, Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = '#080b12';
      ctx.strokeText(sponsor || 'APEX', 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sponsor || 'APEX', 0, 0);
      ctx.restore();

      // Front fender contingency motorsport decal stack
      const decColors = ['#ff2e38', '#ffd024', '#00d8ff', '#ffffff', '#38ff44'];
      for (let d = 0; d < 5; d++) {
        ctx.fillStyle = decColors[d];
        ctx.fillRect(548 + (d % 2) * 38, 540 + Math.floor(d / 2) * 28, 32, 18);
        ctx.strokeStyle = '#0a0d14'; ctx.lineWidth = 2;
        ctx.strokeRect(548 + (d % 2) * 38, 540 + Math.floor(d / 2) * 28, 32, 18);
      }
      ctx.restore();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  // v10.6 TRUE 360-DEGREE 4-QUADRANT PHOTOGRAPHIC SKIN CAR BUILDER
  // Maps a BoxGeometry (tapered into an aerodynamic GT3 / War-Rig silhouette) cleanly onto
  // the 1024x1024 4-quadrant photographic atlas with ZERO solid fascia/roof blocks hiding the skin!
  function makeAtlasCarTierGeo(w, h, len, opts = {}) {
    // v10.8 Ultra-Smooth Sculpted Supercar / Fastback Geometry (20x10x28 subdivisions, zero boxy edges!)
    const segX = opts.segX ?? 20;
    const segY = opts.segY ?? 10;
    const segZ = opts.segZ ?? 28;
    const geo = new THREE.BoxGeometry(w, h, len, segX, segY, segZ);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;

    const halfW = w * 0.5, halfH = h * 0.5, halfL = len * 0.5;
    const topTaperX = opts.topTaperX ?? 1.0;
    const topTaperZFront = opts.topTaperZFront ?? 1.0;
    const topTaperZRear = opts.topTaperZRear ?? 1.0;
    const noseDrop = opts.noseDrop ?? 0.0;
    const isCabin = !!opts.isCabin;

    const sU0 = opts.sideU0 ?? 0.515, sU1 = opts.sideU1 ?? 0.985;
    const sV0 = opts.sideV0 ?? 0.53,  sV1 = opts.sideV1 ?? 0.75;
    const fU0 = opts.frontU0 ?? 0.52, fU1 = opts.frontU1 ?? 0.73;
    const fV0 = opts.frontV0 ?? 0.06, fV1 = opts.frontV1 ?? 0.31;
    const rU0 = opts.rearU0 ?? 0.77,  rU1 = opts.rearU1 ?? 0.98;
    const rV0 = opts.rearV0 ?? 0.06,  rV1 = opts.rearV1 ?? 0.31;
    const tU0 = opts.topU0 ?? 0.03,   tU1 = opts.topU1 ?? 0.47;
    const tV0 = opts.topV0 ?? 0.03,   tV1 = opts.topV1 ?? 0.97;

    // Remap UVs per subdivided face group before vertex sculpting (preserves exact 0..1 face coords!)
    const norms = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const nx = norms.getX(i), ny = norms.getY(i), nz = norms.getZ(i);
      const u = uv.getX(i), v = uv.getY(i);
      if (nx > 0.5) {
        // +X Right Side (flipU=true so nose u=sU0 is at -Z)
        uv.setXY(i, sU1 + (sU0 - sU1) * u, sV0 + (sV1 - sV0) * v);
      } else if (nx < -0.5) {
        // -X Left Side (flipU=false)
        uv.setXY(i, sU0 + (sU1 - sU0) * u, sV0 + (sV1 - sV0) * v);
      } else if (ny > 0.5) {
        // +Y Top
        uv.setXY(i, tU0 + (tU1 - tU0) * u, tV0 + (tV1 - tV0) * v);
      } else if (ny < -0.5) {
        // -Y Underbody
        uv.setXY(i, 0.02 + 0.03 * u, 0.02 + 0.03 * v);
      } else if (nz > 0.5) {
        // +Z Rear Straight-On
        uv.setXY(i, rU0 + (rU1 - rU0) * u, rV0 + (rV1 - rV0) * v);
      } else {
        // -Z Front Straight-On
        uv.setXY(i, fU0 + (fU1 - fU0) * u, fV0 + (fV1 - fV0) * v);
      }
    }

    // Sculpt smooth automotive curves (rounded nose, crowned hood/roof, beveled fenders, fastback rake!)
    for (let i = 0; i < pos.count; i++) {
      const ox = pos.getX(i), oy = pos.getY(i), oz = pos.getZ(i);
      const ax = ox / halfW;          // -1..+1 left-to-right
      const ay = Math.max(0, Math.min(1, (oy + halfH) / h)); // 0..1 bottom-to-top (clamped against -0)
      const az = oz / halfL;          // -1..+1 front(-1)-to-rear(+1)

      let x = ox, y = oy, z = oz;

      if (isCabin) {
        // Sleek curved coupe greenhouse: smooth arch top, raked windshield & fastback rear glass
        const archY = Math.pow(ay, 0.85);
        // Smooth side tumblehome curve (widest at beltline ay=0, curves inward smoothly toward roof)
        const sideCurve = 1.0 - (1.0 - topTaperX) * Math.pow(ay, 1.35);
        // Roof longitudinal taper (pinches slightly narrower at front windshield & rear fastback)
        const planTaper = 1.0 - 0.14 * az * az;
        x *= sideCurve * planTaper;

        // Smooth front windshield & rear fastback slope
        const zScale = az < 0
          ? 1.0 - (1.0 - topTaperZFront) * Math.pow(ay, 1.15)
          : 1.0 - (1.0 - topTaperZRear) * Math.pow(ay, 1.20);
        z *= zScale;

        // Smooth dome crown across roof width & length (eliminates flat box top!)
        const crownX = Math.cos(ax * Math.PI * 0.5);
        const crownZ = Math.cos(az * Math.PI * 0.45);
        const bevelEdge = (1.0 - Math.pow(Math.abs(ax), 3.0)) * (1.0 - Math.pow(Math.abs(az), 3.0));
        y = -halfH + h * archY + 0.085 * crownX * crownZ * ay - 0.055 * (1.0 - bevelEdge) * ay;
      } else {
        // Sculpted GT3 widebody lower hull: rounded nose, curved fenders, smooth shoulder bevels!
        const absX = Math.abs(ax);
        const absZ = Math.abs(az);

        // v10.8 Extra-rounded supercar nose, sculpted fender haunches & barrel-curved side doors (pops when sideways!)
        const noseRound = az < -0.48 ? Math.pow((-az - 0.48) / 0.52, 1.9) : 0.0;
        const tailRound = az >  0.60 ? Math.pow((az - 0.60) / 0.40, 1.9) : 0.0;
        const fenderFlare = 1.0 + 0.062 * Math.sin(az * Math.PI * 2.0) * (1.0 - ay * 0.42);
        const sideBarrel  = 1.0 + 0.048 * Math.sin(ay * Math.PI); // Smooth automotive door curvature for rich side-angle specular highlights!
        const tumblehome  = 1.0 - (1.0 - topTaperX) * Math.pow(ay, 1.45);
        x *= tumblehome * fenderFlare * sideBarrel * (1.0 - 0.21 * noseRound - 0.12 * tailRound);

        // Smooth aerodynamic front bumper nose wraparound
        if (az < -0.45) {
          z += 0.30 * Math.pow(absX, 2.0) * ((-az - 0.45) / 0.55);
        }
        // Smooth rear bumper wraparound
        if (az > 0.55) {
          z -= 0.18 * Math.pow(absX, 2.0) * ((az - 0.55) / 0.45);
        }

        // Smooth rounded upper-shoulder roll + aerodynamic hood drop toward nose!
        const shoulderBevel = Math.max(0, (absX - 0.64) / 0.36);
        const edgeBevelZ = Math.max(0, (absZ - 0.74) / 0.26);
        const hoodSlope = az < 0 ? noseDrop * Math.pow(Math.max(0, -az), 1.30) * ay : 0.0;
        const hoodCrown = 0.072 * Math.cos(ax * Math.PI * 0.5) * ay;
        const topRoundDrop = (0.145 * shoulderBevel * shoulderBevel + 0.115 * edgeBevelZ * edgeBevelZ) * Math.pow(ay, 1.3);
        const rockerTuck = (1.0 - ay) * (1.0 - ay) * 0.085 * absX;
        x *= (1.0 - rockerTuck);
        y = y + hoodCrown - hoodSlope - topRoundDrop;
      }

      pos.setXYZ(i, x, y, z);
    }

    geo.computeVertexNormals();
    uv.needsUpdate = true;
    return geo;
  }

  const LIVERY_PROFILES = [
    { accent: 0x00d4ff, num: '07', sponsor: 'APEX', rust: 0x42352c, warNum: 'K9' },
    { accent: 0xff4422, num: '24', sponsor: 'NITRO', rust: 0x4c2f24, warNum: 'X4' },
    { accent: 0x33ff77, num: '88', sponsor: 'TURBO', rust: 0x393c2e, warNum: 'V6' },
    { accent: 0xffaa00, num: '12', sponsor: 'SOLAR', rust: 0x4a3822, warNum: 'R2' },
    { accent: 0xcc44ff, num: '55', sponsor: 'PULSE', rust: 0x3a2e3e, warNum: 'M7' },
    { accent: 0xff2266, num: '91', sponsor: 'HYPER', rust: 0x4b2a30, warNum: 'Z9' },
    { accent: 0x44ffdd, num: '33', sponsor: 'VORTEX', rust: 0x2e3e3c, warNum: 'D3' },
    { accent: 0xffee33, num: '42', sponsor: 'BLITZ', rust: 0x463d28, warNum: 'W1' }
  ];

  function createHypercar(paintHex, isPlayer = false, rivalIdx = 0) {
    const group = new THREE.Group();
    const carW = isPlayer ? 2.48 : 2.40;
    const carLen = isPlayer ? 4.80 : 4.64;
    const prof = isPlayer
      ? { accent: 0xffd22e, num: '18', sponsor: 'APEX', rust: 0x3a322c, warNum: 'V8' }
      : LIVERY_PROFILES[rivalIdx % LIVERY_PROFILES.length];

    const raceLiveryTex = isPlayer
      ? raceSkinTexList[0]
      : raceSkinTexList[1 + (rivalIdx % (raceSkinTexList.length - 1))];
    const deathLiveryTex = isPlayer
      ? furySkinTexList[0]
      : furySkinTexList[1 + (rivalIdx % (furySkinTexList.length - 1))];

    // v10.8 High-Gloss Showroom Clearcoat PBR Material (deep metallic sheen & crisp side-angle specular pop!)
    const bodyPaintMat = new THREE.MeshPhysicalMaterial({
      map: raceLiveryTex, color: 0xffffff, metalness: 0.34, roughness: 0.14,
      clearcoat: 1.0, clearcoatRoughness: 0.03, reflectivity: 1.0, envMapIntensity: 1.95
    });
    const accentTrimMat = new THREE.MeshStandardMaterial({
      color: prof.accent, metalness: 0.72, roughness: 0.24
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      map: carbonWeaveTex, color: 0x20242c, metalness: 0.55, roughness: 0.34
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.92, roughness: 0.14 });
    const tireTreadMat = new THREE.MeshStandardMaterial({
      map: carbonWeaveTex, color: 0x1a1c20, roughness: 0.90, metalness: 0.06
    });
    const tireSideTex = makeTireSidewallTex(prof.accent);
    const tireSideMat = new THREE.MeshStandardMaterial({ map: tireSideTex, roughness: 0.55, metalness: 0.32 });
    const caliperMat = new THREE.MeshBasicMaterial({ color: 0xff2218 });

    // Race-mode hypercar shell group (swapped out for distinct combat vehicle classes on Fury rivals!)
    const raceShellGroup = new THREE.Group();
    group.add(raceShellGroup);

    // 1. v10.6 Sculpted Lower Widebody Hull (pixel-exact UV mapping to clean-packed 360° photographic skin!)
    const lowerH = 0.64;
    const bodyGeo = makeAtlasCarTierGeo(carW, lowerH, carLen, {
      topTaperX: 0.95, topTaperZFront: 0.96, topTaperZRear: 0.98, noseDrop: 0.13,
      sideU0: 0.505, sideU1: 0.995, sideV0: 0.520, sideV1: 0.765,
      frontU0: 0.506, frontU1: 0.744, frontV0: 0.020, frontV1: 0.380,
      rearU0: 0.756, rearU1: 0.994, rearV0: 0.020, rearV1: 0.380,
      topU0: 0.015, topU1: 0.485, topV0: 0.015, topV1: 0.985
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyPaintMat);
    bodyMesh.position.set(0, 0.24 + lowerH * 0.5, -carLen * 0.35);
    raceShellGroup.add(bodyMesh);

    // 2. v10.6 Sleek Sloped-Windshield Upper Cabin Greenhouse (exact photographic windshield, #18 roof, side glass & rear glass!)
    const cabW = carW * 0.82;
    const cabH = 0.46;
    const cabLen = carLen * 0.54;
    const cabinGeo = makeAtlasCarTierGeo(cabW, cabH, cabLen, {
      isCabin: true,
      topTaperX: 0.76, topTaperZFront: 0.62, topTaperZRear: 0.66, noseDrop: 0.02,
      sideU0: 0.660, sideU1: 0.935, sideV0: 0.750, sideV1: 0.985,
      frontU0: 0.530, frontU1: 0.720, frontV0: 0.365, frontV1: 0.492,
      rearU0: 0.780, rearU1: 0.970, rearV0: 0.365, rearV1: 0.492,
      topU0: 0.085, topU1: 0.415, topV0: 0.240, topV1: 0.745
    });
    const canopyMesh = new THREE.Mesh(cabinGeo, bodyPaintMat);
    canopyMesh.position.set(0, 0.24 + lowerH + cabH * 0.46, -carLen * 0.31);
    raceShellGroup.add(canopyMesh);

    // Low Carbon Chin Splitter under the bumper (never blocks the front/rear photo skin!)
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(carW * 1.02, 0.06, carLen * 1.02), carbonMat);
    splitter.position.set(0, 0.20, -carLen * 0.35);
    raceShellGroup.add(splitter);

    // Slim Elevated GT3 Swan-Neck Rear Wing (sits high above the rear deck so the photo taillights & badge stay 100% clear!)
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(carW * 1.02, 0.055, 0.34), carbonMat);
    wingBlade.position.set(0, 1.24, carLen * 0.12);
    wingBlade.rotation.x = 0.08;
    raceShellGroup.add(wingBlade);
    [-0.56, 0.56].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.18), carbonMat);
      strut.position.set(sx, 1.02, carLen * 0.10);
      raceShellGroup.add(strut);
    });
    [-1, 1].forEach((side) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.40), accentTrimMat);
      endplate.position.set(side * (carW * 0.51), 1.22, carLen * 0.12);
      raceShellGroup.add(endplate);
    });

    // Subtle Exhaust Nitro Afterburner Cones (invisible unless boosting!)
    const flames = [];
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x44e6ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const pipeGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10);
    pipeGeo.rotateX(Math.PI / 2);
    [-0.42, -0.22, 0.22, 0.42].forEach((fx) => {
      const pipe = new THREE.Mesh(pipeGeo, chromeMat);
      pipe.position.set(fx, 0.28, carLen * 0.16);
      group.add(pipe);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.10, 1.4, 8), flameMat.clone());
      f.rotation.x = Math.PI / 2;
      f.position.set(fx, 0.28, carLen * 0.18 + 0.72);
      group.add(f);
      flames.push(f);
    });

    // 4 Spinning 3D Racing Wheels with Sidewall Lettering & Forged Rims
    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.36, 22);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMats = [tireTreadMat, tireSideMat, tireSideMat];
    const hubRingGeo = new THREE.TorusGeometry(0.27, 0.022, 6, 16);
    hubRingGeo.rotateY(Math.PI / 2);
    [[-carW * 0.47, -0.20], [carW * 0.47, -0.20], [-carW * 0.47, -carLen * 0.66], [carW * 0.47, -carLen * 0.66]].forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.add(new THREE.Mesh(wheelGeo, wheelMats));
      const lip = new THREE.Mesh(hubRingGeo, accentTrimMat);
      lip.position.x = wx < 0 ? -0.175 : 0.175;
      wg.add(lip);
      wg.position.set(wx, 0.41, wz);
      group.add(wg);
      wheels.push(wg);
      const cal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.20, 0.14), caliperMat);
      cal.position.set(wx * 0.90, 0.42, wz + 0.12);
      group.add(cal);
    });

    // Grounded Contact AO Shadow
    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(carW * 1.38, carLen * 1.22),
      new THREE.MeshBasicMaterial({
        map: makeSoftRadialTex('rgba(0,0,0,0.92)', 'rgba(0,0,0,0.42)'),
        transparent: true, depthWrite: false
      })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.03, -carLen * 0.35);
    group.add(aoShadow);

    const haloMat = new THREE.SpriteMaterial({
      map: redHaloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.62
    });
    const brakeHaloL = new THREE.Sprite(haloMat);
    brakeHaloL.position.set(-carW * 0.34, 0.68, carLen * 0.23); brakeHaloL.scale.set(1.25, 0.68, 1);
    const brakeHaloR = new THREE.Sprite(haloMat);
    brakeHaloR.position.set(carW * 0.34, 0.68, carLen * 0.23); brakeHaloR.scale.set(1.25, 0.68, 1);
    group.add(brakeHaloL, brakeHaloR);

    // v11.7: All Fury armor, guns & combat vehicles use real PBR armored-steel & carbon-weave textures (ZERO untextured flat polygons, ZERO orange whip flags!)
    const armorGroup = new THREE.Group();
    const rustSteel = new THREE.MeshStandardMaterial({
      map: armoredSteelTex, normalMap: armoredSteelNrm, normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0x8e725c, metalness: 0.68, roughness: 0.48
    });
    const gunMetal = new THREE.MeshStandardMaterial({
      map: carbonWeaveTex, normalMap: armoredSteelNrm, normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0x343a44, metalness: 0.86, roughness: 0.28
    });
    const darkGlassMat = new THREE.MeshPhysicalMaterial({
      map: carbonWeaveTex, color: 0x101822, metalness: 0.5, roughness: 0.12, clearcoat: 0.9
    });
    const barrelGeo = new THREE.CylinderGeometry(0.085, 0.095, 1.65, 10);
    barrelGeo.rotateX(Math.PI / 2);

    let muzzleSprites = [], muzzleLight = null;
    let furyBodyGroup = null;
    let furyWheelScale = 1.0;
    let furyClass = 'PLAYER_INTERCEPTOR';
    const furyTints = [0xe8d2bc, 0xd8a878, 0xb8c4cc, 0xd09270, 0xc8be96, 0xbfa298, 0xa8b8a4, 0xdc9e64, 0xb2a6c4];
    const furyTintHex = isPlayer ? 0xffffff : furyTints[rivalIdx % furyTints.length];

    if (isPlayer) {
      const ramBar = new THREE.Mesh(new THREE.BoxGeometry(carW * 1.12, 0.34, 0.26), rustSteel);
      ramBar.position.set(0, 0.42, -carLen * 0.90);
      armorGroup.add(ramBar);
      for (let sx = -0.95; sx <= 0.96; sx += 0.38) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 6), rustSteel);
        spike.rotation.x = -Math.PI / 2;
        spike.position.set(sx, 0.42, -carLen * 0.96 - 0.18);
        armorGroup.add(spike);
      }
      [-1, 1].forEach((side) => {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 10), rustSteel);
        stack.position.set(side * (carW * 0.54), 0.95, -carLen * 0.20);
        stack.rotation.z = -side * 0.18;
        armorGroup.add(stack);
      });
      [-0.64, 0.64].forEach((gx) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.65), gunMetal);
        housing.position.set(gx, 0.92, -carLen * 0.46);
        const barrel = new THREE.Mesh(barrelGeo, gunMetal);
        barrel.position.set(gx, 0.94, -carLen * 0.68);
        armorGroup.add(housing, barrel);
        const mf = new THREE.Sprite(new THREE.SpriteMaterial({
          map: fireExplosionTex, color: 0xffee99, transparent: true,
          blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
        }));
        mf.position.set(gx, 0.95, -carLen * 0.90);
        mf.scale.set(1.7, 1.7, 1);
        armorGroup.add(mf);
        muzzleSprites.push(mf);
      });
      muzzleLight = new THREE.PointLight(0xffaa22, 0, 24, 1.6);
      muzzleLight.position.set(0, 1.15, -carLen * 0.92);
      armorGroup.add(muzzleLight);
    } else {
      // v11.7: 5 Genuinely Distinct Wasteland Combat Vehicle Classes for Fury NPCs!
      furyBodyGroup = new THREE.Group();
      const vClassIdx = rivalIdx % 5;
      const addNpcGun = (gx, gy, gz, lenScale = 1.0) => {
        const mount = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.68), gunMetal);
        mount.position.set(gx, gy, gz + 0.35);
        const bar = new THREE.Mesh(barrelGeo, gunMetal);
        bar.scale.set(1.0, 1.0, lenScale);
        bar.position.set(gx, gy + 0.02, gz - 0.38 * lenScale);
        furyBodyGroup.add(mount, bar);
        const mf = new THREE.Sprite(new THREE.SpriteMaterial({
          map: fireExplosionTex, color: 0xffdd77, transparent: true,
          blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
        }));
        mf.position.set(gx, gy + 0.04, gz - 1.18 * lenScale);
        mf.scale.set(1.85, 1.85, 1);
        furyBodyGroup.add(mf);
        muzzleSprites.push(mf);
      };

      if (vClassIdx === 0) {
        // CLASS 0: HEAVY WAR-RIG TRUCK (Armored Semi Cab + Flatbed Deck + Wedge Plow + Twin Autocannons)
        furyClass = 'WAR_RIG';
        furyWheelScale = 1.38;
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.78, 6.2), rustSteel);
        chassis.position.set(0, 0.96, -1.65);
        const hood = new THREE.Mesh(makeAtlasCarTierGeo(2.45, 0.95, 2.35, {
          topTaperX: 0.90, topTaperZFront: 0.92, topTaperZRear: 1.0, noseDrop: 0.08,
          sideU0: 0.51, sideU1: 0.99, sideV0: 0.52, sideV1: 0.76,
          frontU0: 0.51, frontU1: 0.74, frontV0: 0.02, frontV1: 0.38,
          rearU0: 0.76, rearU1: 0.99, rearV0: 0.02, rearV1: 0.38,
          topU0: 0.02, topU1: 0.48, topV0: 0.02, topV1: 0.98
        }), bodyPaintMat);
        hood.position.set(0, 1.52, -3.45);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.38, 2.05), bodyPaintMat);
        cab.position.set(0, 1.98, -1.55);
        const visor = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.46, 0.14), darkGlassMat);
        visor.position.set(0, 2.18, -2.58);
        const bed = new THREE.Mesh(new THREE.BoxGeometry(2.70, 0.55, 2.60), rustSteel);
        bed.position.set(0, 1.48, 0.45);
        const plow = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.72, 0.52), rustSteel);
        plow.rotation.x = 0.35;
        plow.position.set(0, 0.82, -4.85);
        [-1.36, 1.36].forEach((sx) => {
          const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.25, 10), rustSteel);
          stack.position.set(sx, 2.25, -0.58);
          furyBodyGroup.add(stack);
        });
        furyBodyGroup.add(chassis, hood, cab, visor, bed, plow);
        addNpcGun(-0.78, 2.78, -1.55, 1.15);
        addNpcGun(0.78, 2.78, -1.55, 1.15);
      } else if (vClassIdx === 1) {
        // CLASS 1: DESERT DUNE BUGGY / SAND-RAIL (Open Tubular Roll-Cage + Exposed Rear V8 + Angled Spare Tire)
        furyClass = 'DUNE_BUGGY';
        furyWheelScale = 1.26;
        const tub = new THREE.Mesh(makeAtlasCarTierGeo(1.92, 0.52, 4.35, {
          topTaperX: 0.78, topTaperZFront: 0.72, topTaperZRear: 0.92, noseDrop: 0.14,
          sideU0: 0.51, sideU1: 0.99, sideV0: 0.52, sideV1: 0.76,
          frontU0: 0.51, frontU1: 0.74, frontV0: 0.02, frontV1: 0.38,
          rearU0: 0.76, rearU1: 0.99, rearV0: 0.02, rearV1: 0.38,
          topU0: 0.02, topU1: 0.48, topV0: 0.02, topV1: 0.98
        }), bodyPaintMat);
        tub.position.set(0, 0.74, -1.62);
        const skid = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 1.15), rustSteel);
        skid.rotation.x = -0.32;
        skid.position.set(0, 0.58, -3.95);
        // Tubular roll-cage bars
        const cageRailGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.35, 8);
        cageRailGeo.rotateX(Math.PI / 2);
        [-0.78, 0.78].forEach((cx) => {
          const topBar = new THREE.Mesh(cageRailGeo, rustSteel);
          topBar.position.set(cx, 1.66, -1.42);
          const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.12, 8), rustSteel);
          aPillar.rotation.x = 0.56;
          aPillar.position.set(cx, 1.24, -2.68);
          const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), rustSteel);
          bPillar.rotation.x = -0.45;
          bPillar.position.set(cx, 1.24, -0.18);
          furyBodyGroup.add(topBar, aPillar, bPillar);
        });
        const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.48), bodyPaintMat);
        roofPlate.position.set(0, 1.72, -1.48);
        const engineBlk = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 1.05), gunMetal);
        engineBlk.position.set(0, 1.12, 0.05);
        const spareTire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.17, 10, 16), tireTreadMat);
        spareTire.rotation.x = 0.72;
        spareTire.position.set(0, 1.28, 0.68);
        furyBodyGroup.add(tub, skid, roofPlate, engineBlk, spareTire);
        addNpcGun(0, 1.88, -1.65, 1.05);
      } else if (vClassIdx === 2) {
        // CLASS 2: ARMORED V8 MUSCLE INTERCEPTOR (Long Hood + Chrome Supercharger Blower + Chopped Fastback)
        furyClass = 'INTERCEPTOR';
        furyWheelScale = 1.12;
        const hull = new THREE.Mesh(makeAtlasCarTierGeo(2.44, 0.72, 5.15, {
          topTaperX: 0.94, topTaperZFront: 0.96, topTaperZRear: 0.96, noseDrop: 0.06,
          sideU0: 0.51, sideU1: 0.99, sideV0: 0.52, sideV1: 0.76,
          frontU0: 0.51, frontU1: 0.74, frontV0: 0.02, frontV1: 0.38,
          rearU0: 0.76, rearU1: 0.99, rearV0: 0.02, rearV1: 0.38,
          topU0: 0.02, topU1: 0.48, topV0: 0.02, topV1: 0.98
        }), bodyPaintMat);
        hull.position.set(0, 0.76, -1.68);
        const fastback = new THREE.Mesh(makeAtlasCarTierGeo(2.06, 0.54, 2.38, {
          isCabin: true, topTaperX: 0.80, topTaperZFront: 0.68, topTaperZRear: 0.54, noseDrop: 0.01,
          sideU0: 0.66, sideU1: 0.935, sideV0: 0.75, sideV1: 0.985,
          frontU0: 0.53, frontU1: 0.72, frontV0: 0.365, frontV1: 0.492,
          rearU0: 0.78, rearU1: 0.97, rearV0: 0.365, rearV1: 0.492,
          topU0: 0.085, topU1: 0.415, topV0: 0.24, topV1: 0.745
        }), bodyPaintMat);
        fastback.position.set(0, 1.34, -0.95);
        const blower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.92), gunMetal);
        blower.position.set(0, 1.32, -2.85);
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.56), chromeMat);
        scoop.position.set(0, 1.56, -2.92);
        const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.42, 0.28), rustSteel);
        bullBar.position.set(0, 0.64, -4.32);
        [-1.24, 1.24].forEach((sx) => {
          const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), rustSteel);
          sidePipe.rotation.x = Math.PI / 2;
          sidePipe.position.set(sx, 0.52, -1.55);
          furyBodyGroup.add(sidePipe);
        });
        furyBodyGroup.add(hull, fastback, blower, scoop, bullBar);
        addNpcGun(-0.74, 1.22, -2.45, 0.95);
        addNpcGun(0.74, 1.22, -2.45, 0.95);
      } else if (vClassIdx === 3) {
        // CLASS 3: TACTICAL OFF-ROAD SUV GUNSHIP (Boxed Armored Body + Roof Turret Ring + Rear Fuel Drums)
        furyClass = 'SUV_GUNSHIP';
        furyWheelScale = 1.30;
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.92, 5.05), bodyPaintMat);
        body.position.set(0, 1.02, -1.65);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.86, 3.25), bodyPaintMat);
        cabin.position.set(0, 1.86, -1.05);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.58, 0.12), darkGlassMat);
        wind.rotation.x = -0.22;
        wind.position.set(0, 1.88, -2.70);
        const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.34, 12), rustSteel);
        turretRing.position.set(0, 2.42, -1.10);
        const brushGuard = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.58, 0.32), rustSteel);
        brushGuard.position.set(0, 0.92, -4.28);
        [-0.55, 0.55].forEach((dx) => {
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10), rustSteel);
          drum.position.set(dx, 1.35, 1.05);
          furyBodyGroup.add(drum);
        });
        furyBodyGroup.add(body, cabin, wind, turretRing, brushGuard);
        addNpcGun(0, 2.66, -1.35, 1.20);
      } else {
        // CLASS 4: BAJA TROPHY TRUCK (Wide-Fender Lifted Pickup + Slanted Bed + Dual Spare Tires + Roof Gun Pod)
        furyClass = 'TROPHY_TRUCK';
        furyWheelScale = 1.34;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.78, 5.25), bodyPaintMat);
        lower.position.set(0, 0.98, -1.68);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.84, 1.95), bodyPaintMat);
        cab.position.set(0, 1.76, -2.05);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.58, 0.12), darkGlassMat);
        wind.rotation.x = -0.34;
        wind.position.set(0, 1.78, -3.08);
        const bedWallL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 2.15), rustSteel);
        bedWallL.position.set(-1.18, 1.48, -0.05);
        const bedWallR = bedWallL.clone();
        bedWallR.position.x = 1.18;
        [-0.46, 0.46].forEach((sx) => {
          const sp = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.18, 10, 16), tireTreadMat);
          sp.rotation.x = 0.52;
          sp.position.set(sx, 1.56, 0.15);
          furyBodyGroup.add(sp);
        });
        const bullBar = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.44, 0.34), rustSteel);
        bullBar.position.set(0, 0.78, -4.42);
        furyBodyGroup.add(lower, cab, wind, bedWallL, bedWallR, bullBar);
        addNpcGun(-0.56, 2.30, -2.10, 1.05);
        addNpcGun(0.56, 2.30, -2.10, 1.05);
      }
      armorGroup.add(furyBodyGroup);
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
      raceShellGroup, furyBodyGroup, furyWheelScale, furyClass, furyTintHex,
      turretGroup: armorGroup, muzzleSprites, muzzleLight, whipPivot: null
    };
    return group;
  }

  const playerCar = createHypercar(0xd91c24, true);
  scene.add(playerCar);

  // v11.0 Crisp Sun-Cast Dynamic Ground Shadow for Airborne Glamis Dune Jumps
  function makeVehicleShadowTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    const grd = ctx.createRadialGradient(64, 128, 16, 64, 128, 62);
    grd.addColorStop(0.0, 'rgba(18, 14, 12, 0.88)');
    grd.addColorStop(0.55, 'rgba(22, 17, 14, 0.68)');
    grd.addColorStop(0.85, 'rgba(28, 22, 18, 0.22)');
    grd.addColorStop(1.0, 'rgba(28, 22, 18, 0.0)');
    ctx.save();
    ctx.scale(1.0, 2.0);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const vehicleShadowTex = makeVehicleShadowTex();
  function createVehicleShadowMesh() {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 6.2),
      new THREE.MeshBasicMaterial({ map: vehicleShadowTex, transparent: true, opacity: 0.82, depthWrite: false })
    );
    m.rotation.x = -Math.PI * 0.5;
    m.visible = false;
    scene.add(m);
    return m;
  }
  const playerShadowMesh = createVehicleShadowMesh();

  // ── 9 Rival Hypercars / Open-World Wasteland Warriors! ────────────────────
  const RIVAL_COLORS = [0x00a8ff, 0xffaa14, 0x1ee688, 0xe8edf5, 0x9b4dff, 0xff3b7f, 0x26d8d8, 0xff6220, 0x76e030];
  const WARRIOR_NAMES = ['IRON JAW', 'SCORCH', 'REDLINE', 'WARDOG', 'VULTURE', 'GRIMLOCK', 'DIESEL', 'VIPER', 'KRAKEN'];
  function makeWarriorTagSprite(name) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(12, 10, 8, 0.78)';
    ctx.fillRect(16, 8, 224, 56);
    ctx.strokeStyle = '#ff6a1a';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 8, 224, 56);
    ctx.fillStyle = '#fff2d6';
    ctx.font = '900 26px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 30);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(36, 48, 184, 8);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(4.8, 1.35, 1);
    sp.position.set(0, 2.95, 0);
    sp.visible = false;
    sp.userData = { canvas: c, ctx, tex, name };
    return sp;
  }
  function updateWarriorTagHp(sp, hpFrac) {
    if (!sp || !sp.userData) return;
    const { ctx, tex, name } = sp.userData;
    ctx.clearRect(0, 0, 256, 72);
    ctx.fillStyle = 'rgba(12, 10, 8, 0.80)';
    ctx.fillRect(16, 8, 224, 56);
    ctx.strokeStyle = hpFrac > 0.35 ? '#ff6a1a' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 8, 224, 56);
    ctx.fillStyle = '#fff2d6';
    ctx.font = '900 24px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(36, 46, 184, 9);
    ctx.fillStyle = hpFrac > 0.5 ? '#22c55e' : (hpFrac > 0.25 ? '#f59e0b' : '#ef4444');
    ctx.fillRect(36, 46, Math.max(0, Math.min(1, hpFrac)) * 184, 9);
    tex.needsUpdate = true;
  }

  const rivals = [];
  for (let i = 0; i < 9; i++) {
    const car = createHypercar(RIVAL_COLORS[i], false, i);
    const tagSp = makeWarriorTagSprite(WARRIOR_NAMES[i]);
    tagSp.visible = false;
    car.add(tagSp);
    scene.add(car);
    const initAng = (i / 9) * Math.PI * 2;
    const initRad = 65 + (i % 3) * 48;
    rivals.push({
      shadowMesh: createVehicleShadowMesh(),
      mesh: car,
      tagSp,
      warriorName: WARRIOR_NAMES[i],
      owX: Math.cos(initAng) * initRad,
      owZ: Math.sin(initAng) * initRad,
      owHeading: initAng + Math.PI * 0.6,
      owSpeed: 34 + (i % 4) * 6,
      owFireTimer: 1.5 + i * 0.45,
      hp: 100,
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

  const OW_RADIUS = 2740;
  const openWorldGroup = new THREE.Group();
  openWorldGroup.visible = false;
  scene.add(openWorldGroup);
  const owRamps = [];
  const owCrates = [];
  const owObstacles = [];
  let owBuilt = false;

  function getDesertHeight(x, z) {
    const distC = Math.hypot(x, z);
    const flatBlend = Math.min(1, Math.max(0, (distC - 58) / 95));
    // v11.7 Massive 6.4km Glamis Open Dunes: 9 Huge Natural Jump Crests + Climbable Giant Outer Dune you drive UP & OVER into an outer valley!
    const macroWave = Math.sin(x * 0.0032 + 0.4) * Math.cos(z * 0.0035 - 0.3) * 24.0;
    const ridge1 = (1.0 - Math.abs(Math.sin(x * 0.0058 + z * 0.0042))) * 15.5 - 5.5;
    const ridge2 = Math.sin((x - z) * 0.0105) * Math.cos((x + z) * 0.0078) * 6.8;
    const microRipple = Math.sin(x * 0.024 + z * 0.015) * 0.95;
    // 9 HUGE Natural Glamis Sand-Dune Jump Crests & Drop Bowls!
    const j1D = Math.hypot((x - 0) * 0.66, z + 215);
    const j1  = j1D < 120 ? Math.pow(Math.cos((j1D / 120) * Math.PI * 0.5), 1.28) * 48.0 : 0;
    const j2D = Math.hypot((x - 420) * 0.60, (z + 360) * 0.74);
    const j2  = j2D < 155 ? Math.pow(Math.cos((j2D / 155) * Math.PI * 0.5), 1.25) * 56.0 : 0;
    const j3D = Math.hypot((x + 480) * 0.62, (z - 280) * 0.70);
    const j3  = j3D < 165 ? Math.pow(Math.cos((j3D / 165) * Math.PI * 0.5), 1.25) * 58.0 : 0;
    const j4D = Math.hypot((x + 290) * 0.60, (z + 650) * 0.68);
    const j4  = j4D < 175 ? Math.pow(Math.cos((j4D / 175) * Math.PI * 0.5), 1.24) * 64.0 : 0;
    const j5D = Math.hypot((x - 240) * 0.70, (z - 520) * 0.62);
    const j5  = j5D < 150 ? Math.pow(Math.cos((j5D / 150) * Math.PI * 0.5), 1.24) * 54.0 : 0;
    const j6D = Math.hypot((x - 860) * 0.56, (z - 120) * 0.64);
    const j6  = j6D < 195 ? Math.pow(Math.cos((j6D / 195) * Math.PI * 0.5), 1.22) * 68.0 : 0;
    const j7D = Math.hypot((x + 880) * 0.58, (z + 240) * 0.64);
    const j7  = j7D < 185 ? Math.pow(Math.cos((j7D / 185) * Math.PI * 0.5), 1.22) * 66.0 : 0;
    const j8D = Math.hypot((x - 160) * 0.60, (z - 980) * 0.66);
    const j8  = j8D < 200 ? Math.pow(Math.cos((j8D / 200) * Math.PI * 0.5), 1.20) * 72.0 : 0;
    const j9D = Math.hypot((x - 1020) * 0.58, (z + 680) * 0.62);
    const j9  = j9D < 190 ? Math.pow(Math.cos((j9D / 190) * Math.PI * 0.5), 1.22) * 64.0 : 0;
    // Deep sweeping landing bowls right behind major crests for real stomach-drop air!
    const b1D = Math.hypot(x - 0, z + 355);
    const bowl1 = b1D < 105 ? -Math.pow(Math.cos((b1D / 105) * Math.PI * 0.5), 1.45) * 16.0 : 0;
    const b2D = Math.hypot(x - 420, z + 525);
    const bowl2 = b2D < 120 ? -Math.pow(Math.cos((b2D / 120) * Math.PI * 0.5), 1.45) * 18.0 : 0;
    const b3D = Math.hypot(x + 480, z - 445);
    const bowl3 = b3D < 120 ? -Math.pow(Math.cos((b3D / 120) * Math.PI * 0.5), 1.45) * 18.0 : 0;
    const b4D = Math.hypot(x - 160, z - 1170);
    const bowl4 = b4D < 130 ? -Math.pow(Math.cos((b4D / 130) * Math.PI * 0.5), 1.45) * 20.0 : 0;
    const dunes = (macroWave + ridge1 + ridge2 + microRipple) * flatBlend + j1 + j2 + j3 + j4 + j5 + j6 + j7 + j8 + j9 + bowl1 + bowl2 + bowl3 + bowl4;

    // v11.7: Giant Climbable Outer Dune Ring (peaks at r=2180, drops OVER THE CREST into wide outer sand valley r=2180..2660, far canyon wall r=2660..3180!)
    const ang = Math.atan2(z, x);
    const duneUndul = 1.0 + 0.14 * Math.sin(ang * 7.0 + 0.5) + 0.08 * Math.cos(ang * 13.0 - 0.9);
    let outerDune = 0;
    if (distC > 1720 && distC < 2660) {
      const u = (distC - 1720) / (2660 - 1720); // 0 at base, 0.49 at crest (~2180), 1.0 at outer valley floor
      outerDune = Math.pow(Math.sin(u * Math.PI), 1.35) * 108.0 * duneUndul;
    }
    let farCanyon = 0;
    if (distC > 2660) {
      const t = Math.min(1, (distC - 2660) / 520);
      const mesaUndul = 1.0 + 0.18 * Math.sin(ang * 9.0 + 0.7) + 0.12 * Math.cos(ang * 15.0 - 1.1);
      const terrace = Math.sin(t * Math.PI * 5.0) * 4.5 * t;
      farCanyon = (Math.pow(t, 1.75) * 210.0 * mesaUndul) + terrace;
    }
    return dunes + outerDune + farCanyon;
  }

  function makeGlamisSandTextures() {
    // 512x512 Golden-Ochre Wind-Rippled Sand + Criss-Crossing Knobby Tire Tracks (Albedo + Normal Map)
    const size = 512;
    const cAlb = document.createElement('canvas'); cAlb.width = size; cAlb.height = size;
    const ctx = cAlb.getContext('2d');
    const img = ctx.createImageData(size, size);
    const cNrm = document.createElement('canvas'); cNrm.width = size; cNrm.height = size;
    const nCtx = cNrm.getContext('2d');
    const nImg = nCtx.createImageData(size, size);
    const H = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        // Seamless wind-carved sand ripples
        const rip = Math.sin(v * Math.PI * 2 * 14 + Math.sin(u * Math.PI * 2 * 2) * 1.4) * 0.45
                  + Math.sin((v * 28 + u * 4) * Math.PI * 2) * 0.16;
        // Criss-crossing knobby buggy tire ruts
        const rut1 = Math.exp(-Math.pow((Math.sin((u + 0.18 * Math.sin(v * Math.PI * 2)) * Math.PI * 2) - 0.32) * 7.5, 2));
        const rut2 = Math.exp(-Math.pow((Math.sin((u + 0.18 * Math.sin(v * Math.PI * 2)) * Math.PI * 2) + 0.32) * 7.5, 2));
        const knobs = (rut1 + rut2) * (0.45 + 0.55 * Math.sin(v * Math.PI * 2 * 44));
        const grain = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1);
        const hVal = rip * 0.55 - knobs * 0.72 + grain * 0.12;
        H[y * size + x] = hVal;

        const shade = 0.90 + rip * 0.08 - (rut1 + rut2) * 0.10 + grain * 0.04;
        const idx = (y * size + x) * 4;
        img.data[idx + 0] = Math.max(0, Math.min(255, Math.round(226 * shade)));
        img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(184 * shade)));
        img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(128 * shade)));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size, xp = (x + 1) % size;
        const ym = (y - 1 + size) % size, yp = (y + 1) % size;
        const dx = (H[y * size + xp] - H[y * size + xm]) * 2.2;
        const dy = (H[yp * size + x] - H[ym * size + x]) * 2.2;
        const len = Math.hypot(dx, dy, 1.0);
        const idx = (y * size + x) * 4;
        nImg.data[idx + 0] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);

    const albTex = new THREE.CanvasTexture(cAlb);
    albTex.colorSpace = THREE.SRGBColorSpace;
    albTex.wrapS = albTex.wrapT = THREE.RepeatWrapping;
    albTex.repeat.set(110, 110);
    albTex.anisotropy = 8;

    const nrmTex = new THREE.CanvasTexture(cNrm);
    nrmTex.wrapS = nrmTex.wrapT = THREE.RepeatWrapping;
    nrmTex.repeat.set(110, 110);
    nrmTex.anisotropy = 8;
    return { albTex, nrmTex };
  }

  function makeScrubBushTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    // Woody branching creosote / desert sagebrush twigs + olive-sage foliage clusters
    ctx.strokeStyle = '#5a4a36';
    for (let i = 0; i < 26; i++) {
      const ang = -Math.PI * 0.5 + (i / 25 - 0.5) * 2.2;
      const len = 75 + (i * 37 % 85);
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(128, 242);
      ctx.quadraticCurveTo(128 + Math.cos(ang) * len * 0.5, 242 + Math.sin(ang) * len * 0.45, 128 + Math.cos(ang) * len, 242 + Math.sin(ang) * len);
      ctx.stroke();
    }
    const greens = ['#4e5d34', '#637142', '#3f4c2a', '#747c4c', '#586238'];
    for (let i = 0; i < 160; i++) {
      const a = -Math.PI * 0.5 + ((i * 73 % 100) / 100 - 0.5) * 2.35;
      const r = 32 + (i * 41 % 115);
      const px = 128 + Math.cos(a) * r;
      const py = 236 + Math.sin(a) * r * 0.92;
      ctx.fillStyle = greens[i % greens.length];
      ctx.beginPath();
      ctx.ellipse(px, py, 9 + (i % 8), 5 + (i % 5), a, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function buildOpenWorldWasteland() {
    if (owBuilt) return;
    owBuilt = true;
    // v10.7 Massive 3.2km x 3.2km Glamis / Buttercup Golden Sand Dunes with Real DSLR Wind-Rippled Sand & Tire-Track PBR!
    const tLoader = new THREE.TextureLoader();
    const glamisSandTex = tLoader.load('assets/textures/tex_glamis_real_sand_albedo.jpg');
    glamisSandTex.colorSpace = THREE.SRGBColorSpace;
    glamisSandTex.wrapS = glamisSandTex.wrapT = THREE.RepeatWrapping;
    glamisSandTex.repeat.set(176, 176);
    glamisSandTex.anisotropy = 8;
    const glamisSandNrm = tLoader.load('assets/textures/tex_glamis_real_sand_normal.jpg');
    glamisSandNrm.wrapS = glamisSandNrm.wrapT = THREE.RepeatWrapping;
    glamisSandNrm.repeat.set(176, 176);
    glamisSandNrm.anisotropy = 8;

    const gGeo = new THREE.PlaneGeometry(6400, 6400, 256, 256);
    gGeo.rotateX(-Math.PI / 2);
    const gPos = gGeo.attributes.position;
    const gColors = new Float32Array(gPos.count * 3);
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i), gz = gPos.getZ(i);
      const gy = getDesertHeight(gx, gz);
      gPos.setY(i, gy);
      const dc = Math.hypot(gx, gz);
      const rockBlend = Math.min(1, Math.max(0, (dc - 2640) / 380));
      // Warm golden sand in dunes -> natural terracotta/red-sandstone cliff wall at outer canyon rim
      gColors[i * 3 + 0] = 1.00 - rockBlend * 0.14;
      gColors[i * 3 + 1] = 0.96 - rockBlend * 0.30;
      gColors[i * 3 + 2] = 0.90 - rockBlend * 0.38;
    }
    gGeo.setAttribute('color', new THREE.BufferAttribute(gColors, 3));
    gGeo.computeVertexNormals();
    const gMat = new THREE.MeshStandardMaterial({
      map: glamisSandTex, normalMap: glamisSandNrm, normalScale: new THREE.Vector2(1.95, 1.95),
      color: 0xf7e3c2, vertexColors: true, roughness: 0.92, metalness: 0.01
    });
    const terrainMesh = new THREE.Mesh(gGeo, gMat);
    terrainMesh.frustumCulled = false;
    openWorldGroup.add(terrainMesh);

    // Carved Sandy Desert Trail Loop with Deep Knobby Tire Ruts (Glamis POV Trail!)
    const trailTex = glamisSandTex.clone();
    trailTex.needsUpdate = true;
    trailTex.repeat.set(36, 4);
    const trailMat = new THREE.MeshStandardMaterial({
      map: trailTex, normalMap: glamisSandNrm, normalScale: new THREE.Vector2(2.05, 2.05),
      color: 0xdab88b, roughness: 0.94, metalness: 0.01
    });
    const ringGeo = new THREE.RingGeometry(126, 148, 96, 1);
    ringGeo.rotateX(-Math.PI / 2);
    const rPos = ringGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      rPos.setY(i, getDesertHeight(rPos.getX(i), rPos.getZ(i)) + 0.14);
    }
    ringGeo.computeVertexNormals();
    openWorldGroup.add(new THREE.Mesh(ringGeo, trailMat));

    // v10.7 180+ Real Photographic Desert Creosote & Sagebrush Cutout Scrub Bushes (3-card star)!
    const realScrubTex = tLoader.load('assets/textures/prop_glamis_scrub_real.png');
    realScrubTex.colorSpace = THREE.SRGBColorSpace;
    const scrubMat = new THREE.MeshStandardMaterial({
      map: realScrubTex, transparent: true, alphaTest: 0.28, side: THREE.DoubleSide, roughness: 0.92, metalness: 0.0
    });
    for (let b = 0; b < 184; b++) {
      const alongTrail = b < 104;
      const ang = alongTrail ? ((b / 104) * Math.PI * 2 + (b % 3) * 0.04) : ((b * 2.39996) % (Math.PI * 2));
      const rad = alongTrail
        ? ((b % 2 === 0 ? 118 : 155) + (b % 5) * 4.5)
        : (185 + ((b * 53) % 520));
      const bx = Math.cos(ang) * rad, bz = Math.sin(ang) * rad;
      const by = getDesertHeight(bx, bz);
      if (by > 14) continue; // Keep high golden dune peaks pure sand!
      const bw = 3.0 + (b % 4) * 0.92;
      const bh = 2.4 + (b % 3) * 0.78;
      const bGrp = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const pk = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), scrubMat);
        pk.rotation.y = (k * Math.PI) / 3;
        bGrp.add(pk);
      }
      bGrp.position.set(bx, by + bh * 0.40, bz);
      bGrp.rotation.y = b * 0.7;
      openWorldGroup.add(bGrp);
    }

    // v10.8 140+ Photographic Desert Yucca & Golden Bunchgrass Vegetation Clusters Across Open Dunes!
    const yuccaTex = tLoader.load('assets/textures/prop_desert_yucca_brush.png');
    yuccaTex.colorSpace = THREE.SRGBColorSpace;
    const yuccaMat = new THREE.MeshStandardMaterial({
      map: yuccaTex, transparent: true, alphaTest: 0.28, side: THREE.DoubleSide, roughness: 0.90, metalness: 0.0
    });
    for (let yIdx = 0; yIdx < 144; yIdx++) {
      const ang = (yIdx * 2.39996 + 0.8) % (Math.PI * 2);
      const rad = 110 + ((yIdx * 97) % 1620);
      const yx = Math.cos(ang) * rad, yz = Math.sin(ang) * rad;
      const yy = getDesertHeight(yx, yz);
      if (yy > 22) continue;
      const yw = 2.6 + (yIdx % 4) * 0.78;
      const yh = 2.2 + (yIdx % 3) * 0.65;
      const yGrp = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const pk = new THREE.Mesh(new THREE.PlaneGeometry(yw, yh), yuccaMat);
        pk.rotation.y = (k * Math.PI) / 3;
        yGrp.add(pk);
      }
      yGrp.position.set(yx, yy + yh * 0.40, yz);
      yGrp.rotation.y = yIdx * 1.3;
      openWorldGroup.add(yGrp);
    }

    // v10.8 140+ Realistic Small Desert Sandstone Rocks & Outcrops (DSLR PBR, non-blocking low-profile detail!)
    const smallRockMat = new THREE.MeshStandardMaterial({
      map: canyonRockTex, normalMap: canyonRockNrm, normalScale: new THREE.Vector2(1.2, 1.2),
      color: 0xdec8b0, roughness: 0.92, metalness: 0.03
    });
    const smallRockGeo = new THREE.DodecahedronGeometry(1, 1);
    for (let rk = 0; rk < 148; rk++) {
      const ang = (rk * 1.918 + 0.3) % (Math.PI * 2);
      const rad = 95 + ((rk * 113) % 1680);
      const rx = Math.cos(ang) * rad, rz = Math.sin(ang) * rad;
      const ry = getDesertHeight(rx, rz);
      const rm = new THREE.Mesh(smallRockGeo, smallRockMat);
      const sx = 0.9 + (rk % 5) * 0.48;
      const sy = 0.45 + (rk % 3) * 0.28;
      const sz = 0.85 + ((rk + 2) % 4) * 0.45;
      rm.scale.set(sx, sy, sz);
      rm.position.set(rx, ry + sy * 0.25, rz);
      rm.rotation.set((rk % 7) * 0.14, rk * 0.9, (rk % 5) * 0.12);
      openWorldGroup.add(rm);
    }

    // v11.4: Removed all artificial sandy ramps, orange safety fences & desert spectators.

    // Real PBR Canyon Mesas, Ruined Concrete Overpasses & Armored Steel Fortifications!
    const rockMat = new THREE.MeshStandardMaterial({
      map: canyonRockTex, normalMap: canyonRockNrm, normalScale: new THREE.Vector2(1.25, 1.25),
      color: 0xe6d2be, roughness: 0.90, metalness: 0.04
    });
    const ruinConcreteMat = new THREE.MeshStandardMaterial({
      map: concreteRuinTex, normalMap: concreteRuinNrm, normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0xc2b29c, roughness: 0.88, metalness: 0.06
    });
    const armoredRustMat = new THREE.MeshStandardMaterial({
      map: armoredSteelTex, normalMap: armoredSteelNrm, normalScale: new THREE.Vector2(0.6, 0.6),
      color: 0x7d5842, roughness: 0.58, metalness: 0.68
    });

    // v11.3: Removed central black pylons/watchtowers, 56 canyon monoliths/mesas, and 6 rock arches for open climbable dunes.

    // 8 Wrecked Armored Fuel Tankers in the Dunes (black oil derrick towers removed in v11.3)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.55;
      const dist = 290 + (k % 3) * 230;
      const tx = Math.cos(a) * dist, tz = Math.sin(a) * dist;
      const ty = getDesertHeight(tx, tz);
      const tank = new THREE.Group();
      tank.position.set(tx, ty, tz);
      tank.rotation.set(0.08, k * 1.3, 0.26);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 17, 12), armoredRustMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.y = 2.4;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 4.2), armoredRustMat);
      cab.position.set(10.6, 2.1, 0);
      tank.add(barrel, cab);
      openWorldGroup.add(tank);
      owObstacles.push({ x: tx, z: tz, r: 7.2 });
    }

    // Volumetric Desert Dust & Cloud Deck Across the Massive Sky
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const dist = 180 + (i % 4) * 240;
      const cl = new THREE.Sprite(new THREE.SpriteMaterial({
        map: cloudCumulusTex, color: i % 2 === 0 ? 0xd99e72 : 0x5c4234, transparent: true, opacity: 0.30, depthWrite: false
      }));
      cl.position.set(Math.cos(a) * dist, 75 + (i % 5) * 24, Math.sin(a) * dist);
      cl.scale.set(130 + (i % 3) * 45, 52 + (i % 2) * 18, 1);
      openWorldGroup.add(cl);
    }

    // v11.6: Removed all 6 tilted overpass ramps, all 72 popped-up 90s border rock boxes, and all 24 colorful Wii supply crates!
    // Replace with 14 grounded, weathered, realistic desert car wrecks & tire/scrap debris nestled naturally in the sand.
    const tireRubberMat = new THREE.MeshStandardMaterial({ map: carbonWeaveTex, color: 0x1e2024, roughness: 0.92, metalness: 0.06 });
    const charredSteelMat = new THREE.MeshStandardMaterial({
      map: armoredSteelTex, normalMap: armoredSteelNrm, normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0x4b382c, roughness: 0.78, metalness: 0.42
    });
    for (let wi = 0; wi < 14; wi++) {
      const wa = (wi / 14) * Math.PI * 2 + 0.32;
      const wDist = 145 + ((wi * 173) % 1180);
      const wx = Math.cos(wa) * wDist, wz = Math.sin(wa) * wDist;
      const wy = getDesertHeight(wx, wz);
      const wreck = new THREE.Group();
      wreck.position.set(wx, wy - 0.15, wz);
      wreck.rotation.set(((wi % 3) - 1) * 0.16, wi * 1.47, ((wi % 5) - 2) * 0.12);
      // Half-buried rusted car chassis shell
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.5), wi % 2 === 0 ? armoredRustMat : charredSteelMat);
      body.position.y = 0.55;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 2.1), charredSteelMat);
      cabin.position.set(0, 1.25, -0.2);
      wreck.add(body, cabin);
      // Scattered weathered rubber tires & bent axle beside the wreck
      for (let ti = 0; ti < 3; ti++) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 8, 14), tireRubberMat);
        tire.rotation.x = Math.PI * 0.5 + (ti === 0 ? 0.35 : 0);
        tire.position.set((ti - 1) * 1.7 + 0.6, 0.18 + (ti === 2 ? 0.28 : 0), (ti % 2 === 0 ? 2.4 : -2.1));
        wreck.add(tire);
      }
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6), armoredRustMat);
      axle.rotation.z = Math.PI * 0.5;
      axle.position.set(1.4, 0.22, 1.2);
      wreck.add(axle);
      openWorldGroup.add(wreck);
      owObstacles.push({ x: wx, z: wz, r: 3.4 });
    }
  }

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

  function makeErodedHillGeo(rad, height, seed) {
    const geo = new THREE.PlaneGeometry(rad * 2.5, rad * 2.1, 18, 16);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const nx = x / (rad * 1.25), nz = z / (rad * 1.05);
      const r2 = nx * nx + nz * nz;
      const falloff = Math.max(0, 1.0 - r2);
      const ridge = 1.0 - Math.abs(Math.sin(x * 0.085 + seed) * Math.cos(z * 0.075 - seed * 0.7));
      const detail = Math.sin(x * 0.19 - z * 0.14 + seed) * 0.22;
      const y = (falloff * falloff) * height * (0.55 + 0.55 * ridge + detail);
      pos.setY(i, y - 1.2);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Live GLSL Animated Reflective Ocean Wave Shader for Tokyo Bay (+X Waterfront!)
  const tokyoOceanUniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x041126) },
    uShallowColor: { value: new THREE.Color(0x0c345a) },
    uNeonCyan: { value: new THREE.Color(0x18e0ff) },
    uNeonPink: { value: new THREE.Color(0xff3a9e) },
    uFogColor: { value: new THREE.Color(0x0d1528) }
  };
  const tokyoOceanMat = new THREE.ShaderMaterial({
    uniforms: tokyoOceanUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uScroll;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wz = p.z - uScroll;
        float w1 = sin(p.x * 0.09 + uTime * 1.7 + wz * 0.04) * 0.42;
        float w2 = cos(p.x * 0.17 - uTime * 2.2 + wz * 0.09) * 0.24;
        float w3 = sin((p.x + wz) * 0.055 + uTime * 1.1) * 0.35;
        p.y += w1 + w2 + w3;
        vWave = w1 + w2 + w3;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uScroll;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uNeonCyan;
      uniform vec3 uNeonPink;
      uniform vec3 uFogColor;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        float wz = vWorldPos.z - uScroll;
        float wx = vWorldPos.x;
        float n1 = sin(wz * 0.55 + sin(wx * 0.09) * 2.2 + uTime * 2.6);
        float n2 = sin(wz * 1.15 - wx * 0.12 - uTime * 3.1) * 0.55;
        float n3 = sin(wz * 2.3 + wx * 0.18 + uTime * 4.2) * 0.25;
        float ripple = (n1 + n2 + n3) / 1.8;
        float spec = pow(clamp(0.5 + 0.5 * ripple, 0.0, 1.0), 5.0);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 approxN = normalize(vec3(n2 * 0.08, 1.0, ripple * 0.16));
        float fresnel = pow(1.0 - max(dot(viewDir, approxN), 0.0), 3.2);
        vec3 baseCol = mix(uDeepColor, uShallowColor, clamp(vWave * 0.35 + 0.45, 0.0, 1.0));
        float cityMask = smoothstep(18.0, 140.0, wx);
        float neonWave = 0.5 + 0.5 * sin(wz * 0.018 + wx * 0.012);
        vec3 cityGlow = mix(vec3(0.95, 0.72, 0.42), mix(uNeonCyan, uNeonPink, neonWave), 0.55);
        vec3 reflCol = mix(vec3(0.08, 0.18, 0.32), cityGlow, 0.32 + 0.45 * cityMask);
        vec3 col = mix(baseCol, reflCol, clamp(fresnel * 0.62, 0.0, 0.72));
        col += cityGlow * spec * (0.28 + 0.26 * fresnel);
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-pow(dist * 0.00142, 2.0));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 0.94));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  tokyoOceanMat.side = THREE.DoubleSide;
  const tokyoOceanMesh = createRibbonMesh(ROAD_SLICES, tokyoOceanMat);
  tokyoOceanMesh.visible = false;
  tokyoOceanMesh.frustumCulled = false;
  scene.add(tokyoOceanMesh);

  function addOceanVessel(seg, kind, xDist, zOff) {
    const ship = new THREE.Group();
    ship.position.set(xDist, -3.1, zOff);
    const hullDark = new THREE.MeshStandardMaterial({ color: 0x162234, roughness: 0.42, metalness: 0.52 });
    const hullRed = new THREE.MeshStandardMaterial({ color: 0x8e2420, roughness: 0.55, metalness: 0.25 });
    const whiteSuper = new THREE.MeshStandardMaterial({ color: 0xe6eef8, roughness: 0.35, metalness: 0.18 });
    const warmGlow = new THREE.MeshBasicMaterial({ color: 0xffe49c });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38e8ff });
    const wakeMat = new THREE.MeshBasicMaterial({ color: 0x88cfff, transparent: true, opacity: 0.28, depthWrite: false });
    if (kind === 'container') {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.6, 48), hullRed);
      lower.position.y = 0.8;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(11.2, 4.4, 50), hullDark);
      upper.position.y = 4.0;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(9.6, 12.0, 8.5), whiteSuper);
      bridge.position.set(0, 11.2, 16);
      const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.4, 2.2), warmGlow);
      bridgeWin.position.set(0, 15.2, 12.2);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3b28 }));
      beacon.position.set(0, 19.5, 16);
      ship.add(lower, upper, bridge, bridgeWin, beacon);
      const cCols = [0xd93829, 0x1e6bb8, 0xe89a1c, 0x1f9c64, 0xd8dce4];
      for (let r = 0; r < 4; r++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(8.8, 4.2 + (r % 2) * 2.0, 8.2),
          new THREE.MeshStandardMaterial({ color: cCols[r % cCols.length], roughness: 0.65, metalness: 0.25 })
        );
        box.position.set(0, 8.0 + (r % 2) * 1.0, -16 + r * 9.2);
        ship.add(box);
      }
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(14, 34), wakeMat);
      wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.25, 42);
      ship.add(wake);
    } else if (kind === 'ferry') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 22), whiteSuper);
      hull.position.y = 1.3;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 14), whiteSuper);
      cabin.position.set(0, 4.0, 1.0);
      const winL = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.9, 12.2), cyanGlow);
      winL.position.set(0, 4.2, 1.0);
      const deckGlow = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.4, 18), warmGlow);
      deckGlow.position.set(0, 2.5, 0);
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 22), wakeMat);
      wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.25, 21);
      ship.add(hull, cabin, winL, deckGlow, wake);
    } else {
      // Illuminated Harbor Channel Buoy
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 1.6, 8), hullRed);
      base.position.y = 0.8;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.6, 6), whiteSuper);
      mast.position.y = 3.2;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), new THREE.MeshBasicMaterial({ color: (Math.abs(zOff) > 4 ? 0x22ff88 : 0xff3844) }));
      lamp.position.y = 5.2;
      ship.add(base, mast, lamp);
    }
    seg.add(ship);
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

  const concreteBleacherMat = new THREE.MeshStandardMaterial({
    map: concreteRuinTex, normalMap: concreteRuinNrm, color: 0xbec6d0, roughness: 0.84, metalness: 0.08
  });
  const bleacherRiserMat = new THREE.MeshStandardMaterial({
    map: armoredSteelTex, normalMap: armoredSteelNrm, color: 0x5c6472, roughness: 0.62, metalness: 0.42
  });
  const railMetalMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e2, roughness: 0.32, metalness: 0.78 });

  function addGroundedSpectators(seg, side, distOut, zPos, width, height, yawRad, steelMat, fansMat) {
    const grp = new THREE.Group();
    grp.position.set(side * distOut, 0, zPos);
    grp.rotation.y = yawRad;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 1.38, 0.55), concreteBleacherMat);
    wall.position.set(0, 0.24, -0.35);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.09, 0.12), railMetalMat);
    topRail.position.set(0, 1.18, -0.35);
    grp.add(wall, topRail);
    [-width * 0.44, 0, width * 0.44].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), steelMat);
      post.position.set(px, 0.52, -0.35);
      grp.add(post);
    });
    const fans = new THREE.Mesh(new THREE.PlaneGeometry(width, height), fansMat);
    fans.position.set(0, height * 0.5 - 0.38, 0.08);
    grp.add(fans);
    seg.add(grp);
  }

  function add3DGrandstand(seg, side, startOut, length, steelMat, crowdMat, flashTex) {
    const gs = new THREE.Group();
    const tiers = 5;
    const stepD = 1.95;
    const stepH = 1.25;
    const baseH = 1.25;

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.95, baseH + 0.6, length), concreteBleacherMat);
    frontWall.position.set(side * (startOut + 0.45), (baseH - 0.6) * 0.5, 0);
    gs.add(frontWall);

    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, length), railMetalMat);
    frontRail.position.set(side * (startOut + 0.12), baseH + 0.85, 0);
    gs.add(frontRail);

    for (let t = 0; t < tiers; t++) {
      const tierX = side * (startOut + 1.35 + t * stepD);
      const tierTopY = baseH + t * stepH;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(stepD + 0.15, 0.36, length), concreteBleacherMat);
      deck.position.set(tierX, tierTopY - 0.18, 0);
      gs.add(deck);

      const riser = new THREE.Mesh(new THREE.BoxGeometry(0.28, stepH, length), bleacherRiserMat);
      riser.position.set(tierX - side * (stepD * 0.46), tierTopY - stepH * 0.5, 0);
      gs.add(riser);

      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.10, length - 0.4), railMetalMat);
      bench.position.set(tierX + side * 0.15, tierTopY + 0.38, 0);
      gs.add(bench);

      const crowdStrip = new THREE.Mesh(new THREE.PlaneGeometry(length - 0.6, 1.85), crowdMat);
      crowdStrip.position.set(tierX - side * 0.08, tierTopY + 0.88, 0);
      crowdStrip.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      gs.add(crowdStrip);
    }

    const backX = side * (startOut + 1.35 + tiers * stepD);
    const topDeckY = baseH + tiers * stepH;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, topDeckY + 3.2, length), bleacherRiserMat);
    backWall.position.set(backX, (topDeckY + 3.2) * 0.5 - 0.5, 0);
    gs.add(backWall);

    const totalDepth = tiers * stepD + 1.6;
    [-length * 0.48, 0, length * 0.48].forEach((zOff, idx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, topDeckY + 4.4, 0.45), steelMat);
      col.position.set(backX - side * 0.4, (topDeckY + 4.4) * 0.5 - 0.5, zOff);
      gs.add(col);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(totalDepth + 2.4, 0.32, 0.28), steelMat);
      rib.position.set(side * (startOut + totalDepth * 0.52), topDeckY + 3.7, zOff);
      rib.rotation.z = side * 0.14;
      gs.add(rib);
      if (idx !== 1) {
        const endWall = new THREE.Mesh(new THREE.BoxGeometry(totalDepth, topDeckY * 0.68, 0.45), concreteBleacherMat);
        endWall.position.set(side * (startOut + totalDepth * 0.5), topDeckY * 0.34 - 0.3, zOff);
        gs.add(endWall);
      }
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(totalDepth + 2.6, 0.36, length + 0.6), steelMat);
    roof.position.set(side * (startOut + totalDepth * 0.52), topDeckY + 4.0, 0);
    roof.rotation.z = side * 0.14;
    gs.add(roof);

    const canopyLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, length - 1.8), new THREE.MeshBasicMaterial({ color: 0xfff5dc }));
    canopyLight.position.set(side * (startOut + 0.8), topDeckY + 3.1, 0);
    gs.add(canopyLight);

    for (let f = 0; f < 2; f++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      sp.position.set(side * (startOut + 2.2 + f * 3.4), baseH + 1.8 + f * 2.4, (Math.random() - 0.5) * (length * 0.7));
      sp.scale.set(1.8, 1.8, 1);
      gs.add(sp);
      courseFlashes.push({ sp, timer: Math.random() * 3.2 });
    }

    seg.add(gs);
  }

  function buildCourseScenery(courseIdx) {
    clearScenery();
    const course = COURSES[courseIdx];
    scene.fog = new THREE.FogExp2(course.fogColor, course.fogDensity);
    ambientLight.color.setHex(course.ambient);
    sunLight.color.setHex(course.sunColor);
    sunLight.intensity = course.sunIntensity;

    groundMat.map = (courseIdx === 3) ? terrainDesertTex : terrainAlpineTex;
    groundMat.color.setHex(courseIdx === 0 ? 0xd8e2c8 : (courseIdx === 1 ? 0xb8c8a8 : (courseIdx === 3 ? 0xe8c4a4 : (courseIdx === 4 ? 0x8ea07c : (courseIdx === 5 ? 0x3b3d42 : 0x222630)))));
    groundMat.emissive.setHex(courseIdx === 3 ? 0x261206 : 0x0b1008);
    groundMat.needsUpdate = true;
    roadMat.map = asphaltRealTex;
    roadMat.color.setHex(courseIdx === 2 ? 0x707c8e : (courseIdx === 3 ? 0xb89478 : (courseIdx === 4 ? 0x626a76 : (courseIdx === 5 ? 0x5c6068 : 0xc8ced6))));
    roadMat.roughness = (courseIdx === 2 || state.rainOn) ? 0.22 : (courseIdx === 3 ? 0.84 : (courseIdx === 4 ? 0.52 : (courseIdx === 5 ? 0.44 : 0.64)));
    roadMat.needsUpdate = true;
    barrierGlassL.visible = (courseIdx === 2);
    barrierGlassR.visible = false;
    tokyoOceanMesh.visible = (courseIdx === 2);
    shoulderR.visible = (courseIdx !== 2);

    if (courseIdx === 0 || courseIdx === 4) { reflMat.color.setHex(0xfff6e6); reflMat.opacity = state.rainOn ? 0.38 : 0.12; }
    else if (courseIdx === 5) { reflMat.color.setHex(0xffd288); reflMat.opacity = state.rainOn ? 0.40 : 0.16; }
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
    const sustenTex = texLoader.load('./assets/textures/tex_susten_granite_cliff.jpg');
    sustenTex.colorSpace = THREE.SRGBColorSpace;
    sustenTex.wrapS = sustenTex.wrapT = THREE.RepeatWrapping;
    sustenTex.repeat.set(2.5, 2.5);
    const sustenNrm = texLoader.load('./assets/textures/tex_susten_granite_cliff_normal.jpg');
    sustenNrm.wrapS = sustenNrm.wrapT = THREE.RepeatWrapping;
    sustenNrm.repeat.set(2.5, 2.5);
    const sustenGraniteMat = new THREE.MeshStandardMaterial({
      map: sustenTex, normalMap: sustenNrm, normalScale: new THREE.Vector2(1.45, 1.45),
      color: 0xd8d6d0, roughness: 0.92, metalness: 0.04
    });
    const sustenTunnelMat = new THREE.MeshStandardMaterial({
      map: sustenTex, normalMap: sustenNrm, normalScale: new THREE.Vector2(1.3, 1.3),
      color: 0x45484e, roughness: 0.95, metalness: 0.04, side: THREE.DoubleSide
    });
    const swissBollardMat = new THREE.MeshStandardMaterial({ color: 0xc2c5c8, roughness: 0.88, metalness: 0.05 });
    const swissRailMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ac, roughness: 0.42, metalness: 0.72 });
    const snowPoleWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf4f6f8 });
    const snowPoleRedMat = new THREE.MeshBasicMaterial({ color: 0xe62b1e });
    const tunnelLampMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
    const macauArmcoTex = texLoader.load('./assets/textures/tex_macau_armco.jpg');
    macauArmcoTex.colorSpace = THREE.SRGBColorSpace;
    macauArmcoTex.wrapS = macauArmcoTex.wrapT = THREE.RepeatWrapping;
    macauArmcoTex.repeat.set(3, 1);
    const macauArmcoNrm = texLoader.load('./assets/textures/tex_macau_armco_normal.jpg');
    macauArmcoNrm.wrapS = macauArmcoNrm.wrapT = THREE.RepeatWrapping;
    macauArmcoNrm.repeat.set(3, 1);
    const macauArmcoMat = new THREE.MeshStandardMaterial({
      map: macauArmcoTex, normalMap: macauArmcoNrm, normalScale: new THREE.Vector2(1.25, 1.25),
      color: 0xffffff, roughness: 0.46, metalness: 0.54
    });
    const macauFenceMat = new THREE.MeshBasicMaterial({ color: 0x26292e, transparent: true, opacity: 0.42, wireframe: true, side: THREE.DoubleSide });
    function loadMacauPbr(base, rx, ry, rough, metal, nScale) {
      const mTex = texLoader.load(`./assets/textures/${base}.jpg`);
      mTex.colorSpace = THREE.SRGBColorSpace;
      mTex.wrapS = mTex.wrapT = THREE.RepeatWrapping;
      mTex.repeat.set(rx, ry);
      mTex.anisotropy = 8;
      const mNrm = texLoader.load(`./assets/textures/${base}_normal.jpg`);
      mNrm.wrapS = mNrm.wrapT = THREE.RepeatWrapping;
      mNrm.repeat.set(rx, ry);
      return new THREE.MeshStandardMaterial({
        map: mTex, normalMap: mNrm, normalScale: new THREE.Vector2(nScale, nScale),
        color: 0xffffff, roughness: rough, metalness: metal
      });
    }
    const macauColonialMat = loadMacauPbr('tex_macau_colonial', 1.4, 2.0, 0.78, 0.06, 1.15);
    const macauHighriseMat = loadMacauPbr('tex_macau_highrise', 1.6, 2.6, 0.72, 0.14, 1.05);
    const macauStoneWallMat = loadMacauPbr('tex_macau_stone_wall', 2.4, 1.2, 0.88, 0.04, 1.45);
    // v11.4: Same orthographic DSLR PBR + Sobel normal-map realism for Tokyo Bay, Grand Prix & Alpine!
    function loadNightPbr(base, rx, ry, rough, metal, nScale, emInt) {
      const mTex = texLoader.load(`./assets/textures/${base}.jpg`);
      mTex.colorSpace = THREE.SRGBColorSpace;
      mTex.wrapS = mTex.wrapT = THREE.RepeatWrapping;
      mTex.repeat.set(rx, ry);
      mTex.anisotropy = 8;
      const mNrm = texLoader.load(`./assets/textures/${base}_normal.jpg`);
      mNrm.wrapS = mNrm.wrapT = THREE.RepeatWrapping;
      mNrm.repeat.set(rx, ry);
      return new THREE.MeshStandardMaterial({
        map: mTex, normalMap: mNrm, normalScale: new THREE.Vector2(nScale, nScale),
        emissiveMap: mTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: emInt,
        color: 0xffffff, roughness: rough, metalness: metal
      });
    }
    const tokyoTowerMat   = loadNightPbr('tex_tokyo_tower', 1.2, 1.8, 0.34, 0.52, 0.95, 0.48);
    const tokyoOfficeMat  = loadNightPbr('tex_tokyo_office', 1.3, 1.9, 0.36, 0.48, 0.95, 0.44);
    const gpPaddockMat    = loadMacauPbr('tex_gp_paddock', 1.2, 1.0, 0.56, 0.28, 1.05);
    const gpGrandstandMat = loadMacauPbr('tex_gp_grandstand', 1.4, 1.0, 0.72, 0.16, 1.25);
    const alpineChaletMat     = loadMacauPbr('tex_alpine_chalet', 1.0, 1.0, 0.84, 0.05, 1.35);
    const alpineTimberBarnMat = loadMacauPbr('tex_alpine_timber_barn', 1.0, 1.0, 0.86, 0.04, 1.45);
    const alpineCliffMat      = loadMacauPbr('tex_alpine_cliff', 2.0, 1.4, 0.92, 0.03, 1.65);
    const alpineDarkSlateMat  = loadMacauPbr('tex_alpine_dark_slate', 1.8, 1.3, 0.90, 0.05, 1.75);
    const gpHospitalityMat    = loadMacauPbr('tex_gp_hospitality_glass', 1.2, 1.1, 0.32, 0.48, 1.05);
    const tokyoShibuyaMat     = loadNightPbr('tex_tokyo_shibuya_neon', 1.2, 1.6, 0.38, 0.44, 1.05, 0.52);
    const macauCasinoMat      = loadMacauPbr('tex_macau_casino_hotel', 1.3, 1.8, 0.48, 0.34, 1.15);
    const macauPastelMat      = loadMacauPbr('tex_macau_shophouse_pastel', 1.4, 1.8, 0.80, 0.04, 1.25);
    const macauFacadeMats = [
      macauColonialMat,
      macauHighriseMat,
      macauCasinoMat,
      macauPastelMat
    ];
    const tokyoFacadeMats = [
      tokyoTowerMat,
      tokyoShibuyaMat,
      tokyoOfficeMat,
      gpHospitalityMat
    ];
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
      const useMoonskaiGantry = /MOONSKAI|ALPINE GT|GRAND PRIX|APEX/i.test(label);
      let sign;
      if (useMoonskaiGantry) {
        // Dark brushed-charcoal sponsor fascia matching the original Moonskai Labs logo slate + unstretched 1:1 logo plaque
        const slateMat = new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.52, metalness: 0.36 });
        const sFrame = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.5, signH + 0.4, 0.32), beamMat);
        const sBack = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), slateMat);
        sBack.position.z = 0.17;
        const logoSize = Math.min(signW, signH * 0.96);
        const logoMat = new THREE.MeshStandardMaterial({
          map: adMoonskaiSponsorTex, emissiveMap: adMoonskaiSponsorTex,
          emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.32, roughness: 0.28, metalness: 0.24
        });
        const sFace = new THREE.Mesh(new THREE.PlaneGeometry(logoSize, logoSize), logoMat);
        sFace.position.z = 0.19;
        // Subtle twin cyan accent bars flanking the centered 1:1 original logo
        const accentMat = new THREE.MeshBasicMaterial({ color: 0x45d6df });
        const barW = Math.max(0.6, (signW - logoSize) * 0.36);
        const barL = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.16), accentMat);
        barL.position.set(-(logoSize * 0.5 + barW * 0.65), 0, 0.19);
        const barR = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.16), accentMat);
        barR.position.set(logoSize * 0.5 + barW * 0.65, 0, 0.19);
        sign = new THREE.Group();
        sign.add(sFrame, sBack, sFace, barL, barR);
      } else {
        sign = makeNeonSignMesh(label, colorHex, signW, signH);
      }
      sign.position.set(0, beamY + 0.05, 0.60);
      seg.add(beam, sign);
    }

    // v10.6 Tactful Motorsport Trackside Sponsor Board (grounded steel truss + subtle floodlight)
    function addTracksideSponsorBoard(seg, side, distOut, idx, trussMat) {
      const item = trackSponsorDeck[idx % trackSponsorDeck.length];
      const boardGrp = new THREE.Group();
      const postH = 2.6 + item.h * 0.5;
      for (const sx of [-item.w * 0.34, item.w * 0.34]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, postH, 0.32), trussMat);
        post.position.set(sx, postH * 0.5, -0.18);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.95), footMat);
        foot.position.set(sx, 0.25, -0.18);
        boardGrp.add(post, foot);
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(item.w + 0.45, item.h + 0.45, 0.24), trussMat);
      frame.position.set(0, 2.4 + item.h * 0.5, 0);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(item.w, item.h),
        new THREE.MeshStandardMaterial({
          map: item.tex, emissiveMap: item.tex, emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.34, roughness: 0.28, metalness: 0.22
        })
      );
      face.position.set(0, 2.4 + item.h * 0.5, 0.14);
      boardGrp.add(frame, face);
      boardGrp.position.set(side * distOut, 0, 0);
      boardGrp.rotation.y = side > 0 ? -Math.PI * 0.16 : Math.PI * 0.16;
      seg.add(boardGrp);
    }
    const signLabels = ['APEX LIVE', 'MOONSKAI GP', 'ALPINE GT', 'GRAND PRIX', 'TOKYO EXPRESS', 'FULL SEND'];

    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = new THREE.Group();

      if (courseIdx === 0) {
        // ── COURSE 0: ALPINE MOUNTAIN PASS (Open Rolling Hills, Real Pine Forests & Cheering Roadside Fans!) ──
        [-1, 1].forEach((side) => {
          if (i % 2 === (side > 0 ? 0 : 1)) {
            const mound = new THREE.Mesh(makeErodedHillGeo(34 + (i % 3) * 10, 22 + (i % 3) * 9, i * 2.1 + side), hillMatAlpine);
            mound.position.set(side * (HALF_ROAD + 56 + (i % 3) * 18), -1.8, 0);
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
            addGroundedSpectators(seg, side, HALF_ROAD + 3.0, 0, 9.6, 3.7, side > 0 ? -Math.PI * 0.22 : Math.PI * 0.22, steelMat, fansMat);
          }
          // v11.6: Non-repetitive Swiss Alpine chalets, weathered timber lodges & varied granite/slate cliff outcrops
          const alpineHash = (i * 7 + (side > 0 ? 3 : 1)) % 7;
          if (alpineHash === 1 || alpineHash === 4) {
            const cW = 12 + (i % 3) * 3.5;
            const cH = 9.5 + ((i * 3) % 4) * 2.2;
            const cMat = alpineHash === 1 ? alpineChaletMat : alpineTimberBarnMat;
            const chalet = new THREE.Mesh(new THREE.BoxGeometry(cW, cH, SEG_LEN - 6.5 - (i % 3) * 2.0), cMat);
            chalet.position.set(side * (HALF_ROAD + 17.5 + (i % 3) * 4.0 + cW * 0.5), cH * 0.5 - 0.4, (i % 2 === 0 ? 2.5 : -2.5));
            chalet.rotation.y = side * ((i % 3) - 1) * 0.14;
            const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(cW, SEG_LEN - 5.5) * 0.58, 4.2 + (i % 2) * 1.2, 4), alpineDarkSlateMat);
            roof.rotation.y = Math.PI * 0.25 + chalet.rotation.y;
            roof.position.set(chalet.position.x, cH + 1.6, chalet.position.z);
            seg.add(chalet, roof);
          } else if (alpineHash === 2 || alpineHash === 5) {
            const rMat = (i + (side > 0 ? 1 : 0)) % 2 === 0 ? alpineCliffMat : alpineDarkSlateMat;
            const rH = 12.0 + ((i * 5) % 14);
            const rW = 10.0 + ((i * 3) % 9);
            const cliffOutcrop = new THREE.Mesh(makeCanyonCliffGeo(rW, rH, SEG_LEN - 1.5, i * 3.7 + side * 2.1), rMat);
            cliffOutcrop.position.set(side * (HALF_ROAD + 26.0 + (i % 4) * 6.5), rH * 0.42 - 1.2, 0);
            cliffOutcrop.rotation.y = ((i % 5) - 2) * 0.18;
            seg.add(cliffOutcrop);
          }
        });

        if (i % 5 === 2) addSupportedGantry(seg, (i % 10 === 2) ? 'ALPINE GT LIVE' : 'APEX VELOCITY', 0xff5a1f, 9.8, 3.0, 9.6, steelMat);
        if (i % 5 === 0) addTracksideSponsorBoard(seg, (i % 10 === 0) ? 1 : -1, HALF_ROAD + 7.5, Math.floor(i / 5), steelMat);

        // v11.2: Removed repetitive Alpine mist pop-ups for clean crisp glacier visibility

      } else if (courseIdx === 1) {
        // ── COURSE 1: GRAND PRIX CIRCUIT (Open European Twilight Circuit, Real F1 Grandstands, Fans & Pines) ──
        [-1, 1].forEach((side) => {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, SEG_LEN - 1.2), new THREE.MeshBasicMaterial({ map: sponsorTex }));
          led.position.set(side * (HALF_ROAD + 2.2), 0.72, 0); seg.add(led);

          const gpZone = (i * 5 + (side > 0 ? 2 : 0)) % 6;
          if (gpZone === 0) {
            // Zone 0: Covered 3D Grandstand (occasional, never cloned back-to-back)
            add3DGrandstand(seg, side, HALF_ROAD + 3.8, SEG_LEN - 0.8, steelMat, crowdPanelMat, flashTex);
          } else if (gpZone === 1 || gpZone === 4) {
            // Zone 1/4: Open sunlit green hillside + pine grove + trackside fans (gives the circuit real breathing room!)
            const mound = new THREE.Mesh(makeErodedHillGeo(34, 15 + (i % 3) * 4, i * 2.3 + side), hillMatGP);
            mound.position.set(side * (HALF_ROAD + 46), -1.8, 0);
            seg.add(mound);
            for (let p = 0; p < 3; p++) {
              const tm = treeMats[(i + p) % treeMats.length];
              const th = 9.0 + ((i * 2 + p * 3) % 5) * 1.8;
              const tree = new THREE.Mesh(new THREE.PlaneGeometry(th * 0.56, th), tm);
              tree.position.set(side * (HALF_ROAD + 12 + p * 9.5), th * 0.48, -8 + p * 8);
              seg.add(tree);
            }
            if (gpZone === 1) addGroundedSpectators(seg, side, HALF_ROAD + 3.2, 0, 9.2, 3.6, side > 0 ? -Math.PI * 0.24 : Math.PI * 0.24, steelMat, fansMat);
          } else if (gpZone === 2) {
            // Zone 2: Modern F1 Glass VIP Hospitality & Race Control Tower
            const hospH = 18.0 + (i % 3) * 5.0;
            const hospW = 14.0 + (i % 2) * 4.0;
            const hosp = new THREE.Mesh(new THREE.BoxGeometry(hospW, hospH, SEG_LEN - 3.5), gpHospitalityMat);
            hosp.position.set(side * (HALF_ROAD + 15.5 + hospW * 0.5), hospH * 0.5 - 0.2, 0);
            seg.add(hosp);
          } else {
            // Zone 3/5: Precast F1 Pit-Lane Paddock or Terrace Wall with varied setbacks
            const gpMat = gpZone === 3 ? gpPaddockMat : gpGrandstandMat;
            const gpH = gpZone === 3 ? 13.5 : 10.5;
            const paddock = new THREE.Mesh(new THREE.BoxGeometry(15.0, gpH, SEG_LEN - 2.2), gpMat);
            paddock.position.set(side * (HALF_ROAD + 14.5 + (gpZone === 5 ? 4.0 : 0)), gpH * 0.5 - 0.2, 0);
            seg.add(paddock);
          }

          if (i % 3 === 0) {
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 21, 6), steelMat);
            mast.position.set(side * (HALF_ROAD + 16), 10.6, 0); seg.add(mast);
            const bank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.8, 6.2), new THREE.MeshBasicMaterial({ color: 0xfff8e8 }));
            bank.position.set(side * (HALF_ROAD + 15.2), 20.5, 0); bank.rotation.z = side * 0.35; seg.add(bank);
          }
        });

        if (i % 5 === 1) addSupportedGantry(seg, (i % 10 === 1) ? 'GRAND PRIX LIVE' : 'APEX VELOCITY', 0xff4422, 10.8, 3.2, 10.2, steelMat);
        if (i % 5 === 3) addTracksideSponsorBoard(seg, (i % 10 === 3) ? -1 : 1, HALF_ROAD + 8.0, Math.floor(i / 5) + 1, steelMat);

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
            const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 10.6), rustMat);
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

      } else if (courseIdx === 4) {
        // ── COURSE 4: SUSTEN PASS — SWISS ALPS (v11.5: Rare 3 Tunnels Total + Diverse Chalets, Meadows, Cliffs & Stone Viaducts!) ──
        const tunnelGrp = new THREE.Group();
        tunnelGrp.userData.isAlpineTunnel = true;
        tunnelGrp.visible = false;
        const archR = HALF_ROAD + 3.1;
        const archGeo = new THREE.CylinderGeometry(archR, archR, SEG_LEN + 0.8, 18, 1, true, 0, Math.PI);
        archGeo.rotateZ(Math.PI * 0.5);
        archGeo.rotateY(Math.PI * 0.5);
        const archMesh = new THREE.Mesh(archGeo, sustenTunnelMat);
        archMesh.position.set(0, 0.2, 0);
        const capRock = new THREE.Mesh(makeCanyonCliffGeo(ROAD_W + 18, 14, SEG_LEN + 1.8, i * 4.1), alpineCliffMat);
        capRock.position.set(4.5, archR + 4.8, 0);
        tunnelGrp.add(archMesh, capRock);
        for (const lz of [-SEG_LEN * 0.26, SEG_LEN * 0.26]) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.55), tunnelLampMat);
          lamp.position.set(0, archR - 0.35, lz);
          tunnelGrp.add(lamp);
        }
        const portalRing = new THREE.Mesh(new THREE.TorusGeometry(archR + 0.25, 0.78, 8, 20, Math.PI), swissBollardMat);
        portalRing.position.set(0, 0.2, SEG_LEN * 0.48);
        tunnelGrp.add(portalRing);
        seg.add(tunnelGrp);

        // Diverse Right-Side (+X) Alpine Zones cycling naturally instead of one continuous cliff wall:
        const zone = i % 5;
        if (zone === 0 || zone === 3) {
          // Zone A: Varied DSLR Alpine granite & dark fractured slate cliff outcrops (non-repetitive!)
          const cliffH = 18 + ((i * 7) % 18);
          const cliffW = 16 + ((i * 5) % 12);
          const cRockMat = (zone === 0) ? alpineCliffMat : alpineDarkSlateMat;
          const cliff = new THREE.Mesh(makeCanyonCliffGeo(cliffW, cliffH, SEG_LEN + 1.4, i * 4.3 + 1.3), cRockMat);
          cliff.position.set(HALF_ROAD + 9.0 + cliffW * 0.42, cliffH * 0.44 - 1.5, 0);
          cliff.rotation.y = ((i % 5) - 2) * 0.14;
          seg.add(cliff);
          const lowWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, SEG_LEN + 0.4), macauStoneWallMat);
          lowWall.position.set(HALF_ROAD + 2.8, 0.9, 0);
          seg.add(lowWall);
        } else if (zone === 1) {
          // Zone B: Alternating sunlit Swiss chalet & weathered dark-larch timber barn + pine grove
          const cW = 12 + (i % 3) * 2.8;
          const cH = 9.5 + ((i * 3) % 4) * 1.8;
          const cMat = ((i >> 1) % 2 === 0) ? alpineChaletMat : alpineTimberBarnMat;
          const chalet = new THREE.Mesh(new THREE.BoxGeometry(cW, cH, SEG_LEN - 6.5), cMat);
          chalet.position.set(HALF_ROAD + 16.0 + cW * 0.5, cH * 0.5 - 0.3, 0);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(cW, SEG_LEN - 4.5) * 0.60, 4.4, 4), alpineDarkSlateMat);
          roof.rotation.y = Math.PI * 0.25;
          roof.position.set(chalet.position.x, cH + 1.7, 0);
          seg.add(chalet, roof);
          const pine = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 12.8), treeMats[i % treeMats.length]);
          pine.position.set(HALF_ROAD + 8.5, 6.0, -7.5);
          seg.add(pine);
        } else if (zone === 2) {
          // Zone C: Open sweeping alpine meadow plateau with boulders & spruce cluster
          const meadowHill = new THREE.Mesh(makeErodedHillGeo(36, 16, i * 1.7), hillMatAlpine);
          meadowHill.position.set(HALF_ROAD + 46, -1.6, 0);
          seg.add(meadowHill);
          for (let p = 0; p < 3; p++) {
            const tm = treeMats[(i + p) % treeMats.length];
            const th = 8.5 + ((i * 3 + p * 4) % 6) * 1.1;
            const tr = new THREE.Mesh(new THREE.PlaneGeometry(th * 0.55, th), tm);
            tr.position.set(HALF_ROAD + 9.5 + p * 9.0, th * 0.45 - 0.3, -8 + p * 7.5);
            seg.add(tr);
          }
        } else {
          // Zone D: Historic stone retaining terrace + guardrail overlook with wide sky view
          const stoneWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.4, SEG_LEN + 0.4), macauStoneWallMat);
          stoneWall.position.set(HALF_ROAD + 3.2, 1.9, 0);
          const alpinePine = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 12.0), treeMats[(i + 1) % treeMats.length]);
          alpinePine.position.set(HALF_ROAD + 12.0, 5.6, 3.0);
          seg.add(stoneWall, alpinePine);
        }

        if (true) {
          // LEFT (-X): 100% Open Swiss Glacial Valley Drop-Off lined with Chunky Stone Bollards, Guardrails & Snow Poles!
          for (let b = -1; b <= 1; b++) {
            const bz = b * (SEG_LEN * 0.33);
            const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.62), swissBollardMat);
            bollard.position.set(-(HALF_ROAD + 2.2), 0.52, bz);
            seg.add(bollard);
          }
          const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, SEG_LEN + 0.2), swissRailMat);
          railBeam.position.set(-(HALF_ROAD + 1.95), 0.72, 0);
          seg.add(railBeam);

          // Red-and-white Swiss alpine snow-depth marker poles on both shoulders
          if (i % 2 === 0) {
            for (const side of [-1, 1]) {
              const px = side * (HALF_ROAD + 2.55);
              const pBot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.8, 6), snowPoleWhiteMat);
              pBot.position.set(px, 0.9, 0);
              const pTop = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.95, 6), snowPoleRedMat);
              pTop.position.set(px, 2.25, 0);
              seg.add(pBot, pTop);
            }
          }

          // Alpine spruce trees tucked LOWER down the left valley slope so they frame the drop-off without blocking glaciers!
          for (let p = 0; p < 2; p++) {
            const tm = treeMats[(i + p) % treeMats.length];
            const th = 9.0 + ((i * 3 + p * 4) % 6) * 1.1;
            const tree = new THREE.Mesh(new THREE.PlaneGeometry(th * 0.56, th), tm);
            tree.position.set(-(HALF_ROAD + 12.5 + p * 10.5), th * 0.42 - 6.8, -SEG_LEN * 0.25 + p * (SEG_LEN * 0.5));
            seg.add(tree);
          }

          // High-visibility Swiss hairpin chevron marker on outer left bends
          if (i % 4 === 1) {
            const chevPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.1, 6), steelMat);
            chevPost.position.set(-(HALF_ROAD + 2.8), 1.05, 0);
            const chevSign = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 1.35), new THREE.MeshBasicMaterial({ color: 0xffcc00 }));
            chevSign.position.set(-(HALF_ROAD + 2.74), 1.95, 0);
            chevSign.rotation.y = Math.PI * 0.28;
            seg.add(chevPost, chevSign);
          }

          if (i % 7 === 0) addSupportedGantry(seg, 'SUSTEN PASS • 2224M', 0xffcc33, 10.2, 2.6, 9.6, steelMat);
        }

      } else if (courseIdx === 5) {
        // ── COURSE 5: MACAU GUIA STREET CIRCUIT (Yellow-Black Armco Guardrails, Catch Fencing, Footbridges & Tight Urban Canyon!) ──
        [-1, 1].forEach((side) => {
          // Signature Macau Guia double-height yellow-and-black striped Armco steel barriers right against the road!
          const armco = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.85, SEG_LEN + 0.4), macauArmcoMat);
          armco.position.set(side * (HALF_ROAD + 1.55), 0.92, 0);
          seg.add(armco);

          // High steel debris catch-fencing behind Armco barriers on fast stretches
          if (i % 3 !== 0) {
            const fence = new THREE.Mesh(new THREE.PlaneGeometry(SEG_LEN + 0.2, 4.2), macauFenceMat);
            fence.rotation.y = Math.PI * 0.5;
            fence.position.set(side * (HALF_ROAD + 1.78), 3.7, 0);
            seg.add(fence);
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.6, 0.12), steelMat);
            post.position.set(side * (HALF_ROAD + 1.82), 3.2, 0);
            seg.add(post);
          }

          // v11.6: 4 distinct DSLR Macau facades (colonial, highrise, luxury gold hotel, pastel shophouse) with varied heights & setbacks!
          const mHash = (i * 5 + (side > 0 ? 2 : 0)) % macauFacadeMats.length;
          const bMat = macauFacadeMats[mHash];
          const h = (mHash === 1 || mHash === 2)
            ? (34 + ((i * 19 + (side > 0 ? 13 : 5)) % 36))
            : (18 + ((i * 13 + (side > 0 ? 7 : 3)) % 18));
          const w = 13 + ((i * 3 + (side > 0 ? 1 : 0)) % 4) * 3.5;
          const setback = 5.4 + ((i * 7 + (side > 0 ? 3 : 0)) % 4) * 1.6;
          const bld = new THREE.Mesh(new THREE.BoxGeometry(w, h, SEG_LEN - 1.6), bMat);
          bld.position.set(side * (HALF_ROAD + setback + w * 0.5), h * 0.5, 0);
          seg.add(bld);

          // Occasional stone retaining wall on lower slope (historic Guia Hill section)
          if (i % 4 === 1 && side === -1) {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.5, SEG_LEN + 0.4), macauStoneWallMat);
            wall.position.set(-(HALF_ROAD + 3.4), 3.75, 0);
            seg.add(wall);
          }

          // Subtropical street trees peeking above barriers
          if (i % 3 === 1) {
            const tm = treeMats[(i + (side > 0 ? 1 : 0)) % treeMats.length];
            const th = 9.5 + (i % 3) * 1.4;
            const tree = new THREE.Mesh(new THREE.PlaneGeometry(th * 0.62, th), tm);
            tree.position.set(side * (HALF_ROAD + 4.4), th * 0.55 + 1.2, 0);
            seg.add(tree);
          }
        });

        // Signature Macau pedestrian footbridges & yellow sponsor gantries overhead
        if (i % 5 === 2) {
          addSupportedGantry(seg, 'MACAU GUIA GP', 0xffcc00, 10.6, 2.5, 8.8, steelMat);
        }
        if (i % 6 === 4) {
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 10.0, 2.6, 3.4), macauColonialMat);
          bridge.position.set(0, 7.6, 0);
          const bTrimTop = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 10.2, 0.28, 3.6), steelMat);
          bTrimTop.position.set(0, 8.95, 0);
          const bTrimBot = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 10.2, 0.28, 3.6), steelMat);
          bTrimBot.position.set(0, 6.25, 0);
          seg.add(bridge, bTrimTop, bTrimBot);
        }
        if (i % 5 === 0) {
          addTracksideSponsorBoard(seg, (i % 10 === 0) ? 1 : -1, HALF_ROAD + 4.2, Math.floor(i / 5), steelMat);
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

        // LEFT (-X): Continuous Dense Tokyo City Block & Multi-Row Neon Skyscrapers (ZERO water on left!)
        const sidewalkL = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, SEG_LEN + 0.5), gpGrandstandMat);
        sidewalkL.position.set(-(HALF_ROAD + 7.0), 0.12, 0);
        seg.add(sidewalkL);

        // v11.6: 4 varied DSLR Tokyo night tower facades + varied setbacks & heights (zero cloned walls!)
        const tHash1 = (i * 7 + 1) % tokyoFacadeMats.length;
        const h1 = 26 + ((i * 23) % 48);
        const w1 = 15 + ((i * 5) % 4) * 3.2;
        const set1 = 11.2 + ((i * 3) % 3) * 2.2;
        const bld1 = new THREE.Mesh(new THREE.BoxGeometry(w1, h1, SEG_LEN - 1.8), tokyoFacadeMats[tHash1]);
        bld1.position.set(-(HALF_ROAD + set1 + w1 * 0.5), h1 * 0.5, 0);
        seg.add(bld1);
        const accent = course.neonColors[i % course.neonColors.length];
        if (i % 3 !== 2) {
          const neonFin = new THREE.Mesh(new THREE.BoxGeometry(0.42, h1 * 0.58, 0.50), new THREE.MeshBasicMaterial({ color: accent }));
          neonFin.position.set(-(HALF_ROAD + set1 - 0.3), h1 * 0.44, -SEG_LEN * 0.26);
          seg.add(neonFin);
        }

        // Second-row towering Tokyo metropolis skyline behind front row (varied DSLR facades)
        const tHash2 = (i * 5 + 2) % tokyoFacadeMats.length;
        const h2 = 54 + ((i * 31 + 11) % 54);
        const w2 = 22 + (i % 4) * 4.0;
        const bld2 = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, SEG_LEN + 1.2), tokyoFacadeMats[tHash2]);
        bld2.position.set(-(HALF_ROAD + 34.0 + (i % 3) * 7.0 + w2 * 0.5), h2 * 0.5, (i % 2 === 0 ? 2.5 : -2.5));
        seg.add(bld2);

        if (i % 3 === 0) {
          addGroundedSpectators(seg, -1, HALF_ROAD + 3.1, 0, 9.4, 3.65, Math.PI * 0.24, steelMat, fansMat);
        }

        // v11.6 RIGHT (+X): Clean DSLR Stone Seawall, Waterfront Promenade Railing & Unobstructed Open Tokyo Bay (ZERO unfinished polygon box ships!)
        const seawall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.4, SEG_LEN + 0.5), macauStoneWallMat);
        seawall.position.set(HALF_ROAD + 4.1, -2.0, 0);
        seg.add(seawall);
        const bayRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, SEG_LEN + 0.4), steelMat);
        bayRail.position.set(HALF_ROAD + 6.4, 0.65, 0);
        seg.add(bayRail);
        if (i % 2 === 0) {
          const bollardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 1.3, 8), poleMat);
          bollardPost.position.set(HALF_ROAD + 6.3, 0.65, 0);
          const bollardGlow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
          bollardGlow.position.set(HALF_ROAD + 6.3, 1.38, 0);
          seg.add(bollardPost, bollardGlow);
        }
        if (i % 2 === 1) {
          addOceanVessel(seg, 'buoy', HALF_ROAD + 20 + (i % 3) * 6, (i % 2 === 0 ? 6 : -6));
        }

        if (i % 4 === 1) addSupportedGantry(seg, (i % 8 === 1) ? signLabels[i % signLabels.length] : 'APEX VELOCITY', course.neonColors[i % course.neonColors.length], 10.2, 3.1, 10.6, steelMat);
        if (i % 5 === 2) addTracksideSponsorBoard(seg, -1, HALF_ROAD + 8.6, Math.floor(i / 5) + 2, steelMat);
      }

      // v11.2: Occasional varied high-altitude clouds (rare spacing + 3 distinct DSLR cloud sprites!)
      if ((i % 10 === 2 || i % 13 === 7) && courseIdx !== 3) {
        const clTex = cloudDeckTexList[(i * 7 + courseIdx) % cloudDeckTexList.length];
        const clMat = new THREE.SpriteMaterial({
          map: clTex,
          color: courseIdx === 2 ? 0x26385c : (courseIdx === 1 ? 0xffd2b0 : (courseIdx === 5 ? 0xffe4b8 : 0xffffff)),
          transparent: true,
          opacity: courseIdx === 2 ? 0.16 : 0.26,
          depthWrite: false
        });
        const cl = new THREE.Sprite(clMat);
        const sideCl = ((i % 2 === 0) ? 1 : -1);
        cl.position.set(sideCl * (72 + (i % 4) * 32), 88 + (i % 3) * 24, 0);
        const cw = 95 + (i % 4) * 28;
        cl.scale.set(cw, cw * (0.30 + (i % 3) * 0.08), 1);
        seg.add(cl);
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
    skyBlimp.position.set(courseIdx === 2 ? -48 : 34, 62, -230);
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
    // 1. Sub-bass solid-fuel motor ignition thump
    const thump = audioCtx.createOscillator();
    const thumpGain = audioCtx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(125, now);
    thump.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    thumpGain.gain.setValueAtTime(0.55, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    thump.connect(thumpGain); thumpGain.connect(masterGain);
    thump.start(now); thump.stop(now + 0.36);

    // 2. High-pressure rocket exhaust roar (1.5s filtered noise with doppler sweep)
    const len = Math.floor(audioCtx.sampleRate * 1.5);
    const nBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const nd = nBuf.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = (Math.random() * 2 - 1);
    const noise = audioCtx.createBufferSource();
    noise.buffer = nBuf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.1, now);
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(780, now + 0.22);
    bp.frequency.exponentialRampToValueAtTime(260, now + 1.4);
    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.62, now + 0.035);
    nGain.gain.exponentialRampToValueAtTime(0.18, now + 0.55);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.48);
    noise.connect(bp); bp.connect(nGain); nGain.connect(masterGain);
    noise.start(now); noise.stop(now + 1.5);

    // 3. Initial supersonic tube-pop / crack transient
    const crack = audioCtx.createBiquadFilter();
    crack.type = 'highpass';
    crack.frequency.setValueAtTime(1800, now);
    const cSrc = audioCtx.createBufferSource();
    cSrc.buffer = nBuf;
    const cGain = audioCtx.createGain();
    cGain.gain.setValueAtTime(0.45, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    cSrc.connect(crack); crack.connect(cGain); cGain.connect(masterGain);
    cSrc.start(now); cSrc.stop(now + 0.10);

    // 4. Harmonic missile whoosh-whine fading into distance
    const whine = audioCtx.createOscillator();
    const wGain = audioCtx.createGain();
    whine.type = 'triangle';
    whine.frequency.setValueAtTime(580, now);
    whine.frequency.exponentialRampToValueAtTime(140, now + 1.05);
    wGain.gain.setValueAtTime(0.12, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    whine.connect(wGain); wGain.connect(masterGain);
    whine.start(now); whine.stop(now + 1.12);
  }

  function fireMinigunBurst() {
    if (!state.deathRace || !state.running || state.finished) return;
    state.gunCooldown = 0.068;
    state.muzzleFlashTimer = 0.11;
    state.camShake = Math.max(state.camShake, 0.09);
    playGunShot();
    if (Math.random() < 0.08) playVoice('fury_guns');
    const fwdX = -Math.sin(state.owHeading), fwdZ = -Math.cos(state.owHeading);
    const rightX = Math.cos(state.owHeading), rightZ = -Math.sin(state.owHeading);
    [-0.68, 0.68].forEach((sideX) => {
      const m = new THREE.Mesh(tracerGeo, tracerMat);
      const jitter = (Math.random() - 0.5) * 0.035;
      const bx = state.owX + rightX * sideX + fwdX * 3.8;
      const bz = state.owZ + rightZ * sideX + fwdZ * 3.8;
      const by = state.owY + 1.05;
      m.position.set(bx, by, bz);
      const spd = Math.max(85, state.speed) + 210;
      const vx = (fwdX + rightX * jitter) * spd;
      const vz = (fwdZ + rightZ * jitter) * spd;
      m.lookAt(bx + vx, by, bz + vz);
      scene.add(m);
      projectiles.push({
        type: 'bullet', fromPlayer: true, mesh: m,
        x: bx, y: by, z: bz, vx, vy: 0, vz, life: 1.25
      });
      if (Math.random() < 0.38) {
        spawnVfx('smoke', bx, by + 0.1, bz, (Math.random() - 0.5) * 1.4, 0.9, (Math.random() - 0.5) * 1.4, 0.65, 0.25, 0.28);
      }
    });
  }

  function fireHomingMissile() {
    if (!state.deathRace || !state.running || state.finished) return;
    if (state.missiles <= 0) { showToast('RELOADING MISSILES...'); return; }
    state.missiles -= 1;
    playMissileLaunch();
    const fwdX = -Math.sin(state.owHeading), fwdZ = -Math.cos(state.owHeading);
    let target = null, bestScore = 9999;
    rivals.forEach((rv) => {
      if (rv.hp <= 0) return;
      const dx = rv.owX - state.owX, dz = rv.owZ - state.owZ;
      const d = Math.hypot(dx, dz);
      if (d > 6 && d < 280) {
        const dot = (dx * fwdX + dz * fwdZ) / d;
        if (dot > 0.25 && d / Math.max(0.3, dot) < bestScore) {
          bestScore = d / Math.max(0.3, dot);
          target = rv;
        }
      }
    });
    const m = new THREE.Mesh(missileGeo, missileMat);
    const bx = state.owX + fwdX * 3.2, by = state.owY + 1.45, bz = state.owZ + fwdZ * 3.2;
    m.position.set(bx, by, bz);
    const spd = Math.max(70, state.speed) + 125;
    scene.add(m);
    projectiles.push({
      type: 'missile', fromPlayer: true, mesh: m,
      x: bx, y: by, z: bz, vx: fwdX * spd, vy: 0, vz: fwdZ * spd, speed: spd,
      target, life: 3.4
    });
    showToast(target ? `MISSILE LOCKED ON ${target.warriorName}!` : 'WARHEAD LAUNCHED!');
  }

  function applyVehicleSkinsForCourse(isDeath) {
    const applyCarSkin = (car) => {
      if (!car || !car.userData || !car.userData.bodyPaintMat) return;
      const ud = car.userData;
      ud.bodyPaintMat.map = isDeath ? ud.deathLiveryTex : ud.raceLiveryTex;
      ud.bodyPaintMat.color.setHex(isDeath ? (ud.furyTintHex || 0xffffff) : 0xffffff);
      if (ud.raceShellGroup && ud.furyBodyGroup) {
        ud.raceShellGroup.visible = !isDeath;
        ud.furyBodyGroup.visible = isDeath;
      }
      if (ud.wheels && ud.furyWheelScale && ud.furyWheelScale !== 1.0) {
        const ws = isDeath ? ud.furyWheelScale : 1.0;
        ud.wheels.forEach((w) => {
          w.scale.set(ws, ws, ws);
          w.position.y = 0.41 * ws;
        });
      }
      ud.bodyPaintMat.normalMap = null;
      // v10.8 High-Gloss Showroom Clearcoat on track cars + Satin-Gloss Armored Metallic on Fury World war-cars!
      ud.bodyPaintMat.roughness = isDeath ? 0.26 : 0.14;
      ud.bodyPaintMat.metalness = isDeath ? 0.42 : 0.34;
      if ('clearcoat' in ud.bodyPaintMat) {
        ud.bodyPaintMat.clearcoat = isDeath ? 0.58 : 1.0;
        ud.bodyPaintMat.clearcoatRoughness = isDeath ? 0.14 : 0.03;
      }
      ud.bodyPaintMat.envMapIntensity = isDeath ? 1.45 : 1.95;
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
    } else if (type === 'sand') {
      it.sp.material.map = smokeCloudTex;
      it.sp.material.blending = THREE.NormalBlending;
      it.sp.material.color.setHex(0xe8c488);
      it.grow = 2.55;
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
    // Speed-linked radial motion blur streaks at high velocity or NOS boost
    const mphNow = state.speed * 2.23694;
    if (mphNow > 125 || state.boosting) {
      const intensity = Math.min(1, ((mphNow - 125) / 110) + (state.boosting ? 0.38 : 0));
      const cx = w * 0.5, cy = h * 0.46;
      const maxR = Math.hypot(cx, cy);
      lensCtx.save();
      lensCtx.strokeStyle = state.boosting
        ? `rgba(110, 225, 255, ${(0.18 * intensity).toFixed(3)})`
        : `rgba(255, 245, 230, ${(0.12 * intensity).toFixed(3)})`;
      lensCtx.lineWidth = state.boosting ? 2.2 : 1.4;
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2 + Math.sin(state.time * 7 + i) * 0.04;
        const r0 = maxR * (0.58 + ((i * 19 + Math.floor(state.time * 40)) % 17) * 0.014);
        const r1 = r0 + maxR * (0.14 + 0.14 * intensity);
        lensCtx.beginPath();
        lensCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        lensCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        lensCtx.stroke();
      }
      lensCtx.restore();
    }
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
  function renderOpenWorldRadar(ctx, cx, cy, r) {
    if (!state.deathRace) return;
    ctx.save();
    ctx.fillStyle = 'rgba(12, 10, 8, 0.78)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 140, 45, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 160, 70, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();

    const range = 420;
    const ch = Math.cos(state.owHeading), sh = Math.sin(state.owHeading);
    const toRadar = (wx, wz) => {
      const dx = wx - state.owX, dz = wz - state.owZ;
      const rx = dx * ch - dz * sh;
      const rz = dx * sh + dz * ch;
      const sx = (rx / range) * (r - 6);
      const sy = (rz / range) * (r - 6);
      const d = Math.hypot(sx, sy);
      if (d > r - 6) return [cx + (sx / d) * (r - 6), cy + (sy / d) * (r - 6)];
      return [cx + sx, cy + sy];
    };
    owCrates.forEach((cr) => {
      if (cr.respawn > 0) return;
      const [px, py] = toRadar(cr.x, cr.z);
      ctx.fillStyle = cr.kind === 'repair' ? '#22c55e' : (cr.kind === 'missile' ? '#fb923c' : '#38bdf8');
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    });
    rivals.forEach((rv) => {
      if (rv.hp <= 0) return;
      const [px, py] = toRadar(rv.owX, rv.owZ);
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 4.5, cy + 5); ctx.lineTo(cx, cy + 2.5); ctx.lineTo(cx - 4.5, cy + 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255, 200, 130, 0.85)';
    ctx.font = '800 9px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASTELAND RADAR', cx, cy + r + 11);
    ctx.restore();
  }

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
            const rad = Math.min(w, h) * (0.088 + Math.random() * 0.042);

            // Real photographic gunsmoke puff behind muzzle flame (ZERO clip-art star polygons!)
            if (smokePuffReady) {
              ctx.save();
              ctx.globalAlpha = 0.42;
              ctx.translate(fx + side * 8, fy - 6);
              ctx.rotate(Math.random() * Math.PI * 2);
              const smSz = rad * 2.55;
              ctx.drawImage(smokePuffImg, -smSz * 0.5, -smSz * 0.5, smSz, smSz);
              ctx.restore();
            }

            // Warm volumetric heat glow
            const grd = ctx.createRadialGradient(fx, fy, 4, fx, fy, rad * 1.15);
            grd.addColorStop(0, 'rgba(255,248,215,0.86)');
            grd.addColorStop(0.35, 'rgba(255,165,45,0.52)');
            grd.addColorStop(1, 'rgba(255,60,0,0)');
            ctx.fillStyle = grd;
            ctx.beginPath(); ctx.arc(fx, fy, rad * 1.15, 0, Math.PI * 2); ctx.fill();

            // Real photographic fire_explosion.png layered muzzle burst
            if (fireFlashReady) {
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.translate(fx, fy);
              ctx.rotate(Math.random() * Math.PI * 2);
              const flSz = rad * 2.35;
              ctx.globalAlpha = 0.95;
              ctx.drawImage(fireFlashImg, -flSz * 0.5, -flSz * 0.5, flSz, flSz);
              ctx.rotate(1.1);
              ctx.globalAlpha = 0.72;
              ctx.drawImage(fireFlashImg, -flSz * 0.34, -flSz * 0.34, flSz * 0.68, flSz * 0.68);
              ctx.restore();
            }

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

      // LIVE ANIMATED GAUGES BUILT DIRECTLY INTO THE REAL DASHBOARD BEZELS (Replaces static facade gauges!)
      const drawX = -pad + vibX;
      const drawW = w + pad * 2;
      ctx.save();
      if (!state.deathRace) {
        const bx = drawX + drawW * 0.426;
        const by = drawY + drawH * 0.546;
        const bw = drawW * 0.151;
        const bh = drawH * 0.090;
        const bcx = bx + bw * 0.5;
        const bcy = by + bh * 0.54;

        ctx.fillStyle = '#050810';
        ctx.beginPath();
        drawRoundRect(ctx, bx, by, bw, bh, Math.max(6, bh * 0.22));
        ctx.fill();
        ctx.strokeStyle = 'rgba(76, 238, 255, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        for (let i = 0; i < 11; i++) {
          const lx = bx + bw * (0.14 + i * 0.072);
          const lit = rpmNorm > (0.22 + i * 0.068);
          ctx.fillStyle = lit ? (i < 5 ? '#10b981' : (i < 8 ? '#f59e0b' : '#ef4444')) : 'rgba(255,255,255,0.12)';
          ctx.beginPath(); ctx.arc(lx, by + bh * 0.15, Math.max(1.8, bh * 0.042), 0, Math.PI * 2); ctx.fill();
        }

        const rTach = bh * 0.37;
        const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = Math.max(2.5, bh * 0.055);
        ctx.beginPath(); ctx.arc(bcx, bcy + bh * 0.04, rTach, a0, a1); ctx.stroke();
        const aVal = a0 + Math.min(1, rpmNorm) * (a1 - a0);
        ctx.strokeStyle = rpmNorm > 0.85 ? '#ef4444' : '#38bdf8';
        ctx.beginPath(); ctx.arc(bcx, bcy + bh * 0.04, rTach, a0, aVal); ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.max(11, Math.round(bh * 0.31))}px Segoe UI, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`${mph}`, bcx, bcy - bh * 0.02);
        ctx.fillStyle = '#4ceeff';
        ctx.font = `900 ${Math.max(9, Math.round(bh * 0.21))}px Segoe UI, sans-serif`;
        ctx.fillText(`G${state.gear}`, bcx, bcy + bh * 0.25);

        const nw = bw * 0.24, nh = Math.max(5, bh * 0.11);
        const nx = bx + bw * 0.06, ny = bcy + bh * 0.05;
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(nx, ny, nw, nh);
        ctx.fillStyle = state.boosting ? '#ff7a18' : '#38bdf8';
        ctx.fillRect(nx, ny, nw * Math.max(0, Math.min(1, state.nitro / 100)), nh);
        ctx.fillStyle = 'rgba(200,220,255,0.82)';
        ctx.font = `700 ${Math.max(7, Math.round(bh * 0.14))}px Segoe UI, sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText('N2O', nx, ny - bh * 0.11);

        ctx.fillStyle = '#ffd166';
        ctx.font = `900 ${Math.max(9, Math.round(bh * 0.20))}px Segoe UI, sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(`P${state.rank}`, bx + bw * 0.94, bcy - bh * 0.04);
        ctx.fillStyle = 'rgba(220,235,255,0.85)';
        ctx.font = `700 ${Math.max(7, Math.round(bh * 0.14))}px Segoe UI, sans-serif`;
        ctx.fillText(`MPH`, bx + bw * 0.94, bcy + bh * 0.18);
      } else {
        const drawAnalogDashDial = (ix, iy, rFrac, valNorm, label, valText, redZone, accent) => {
          const cx = drawX + drawW * ix;
          const cy = drawY + drawH * iy;
          const r = drawW * rFrac;
          ctx.save();
          const g = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
          g.addColorStop(0, '#1e1b18');
          g.addColorStop(0.82, '#0d0b0a');
          g.addColorStop(1, '#050404');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(180, 155, 120, 0.45)';
          ctx.lineWidth = Math.max(1.2, r * 0.06);
          ctx.stroke();

          const aStart = Math.PI * 0.78, aEnd = Math.PI * 2.22;
          const ticks = r > 22 ? 12 : 8;
          for (let i = 0; i <= ticks; i++) {
            const frac = i / ticks;
            const a = aStart + frac * (aEnd - aStart);
            const inRed = redZone && frac >= 0.78;
            ctx.strokeStyle = inRed ? '#ef4444' : 'rgba(235, 215, 175, 0.78)';
            ctx.lineWidth = (i % 2 === 0) ? Math.max(1.5, r * 0.055) : Math.max(1, r * 0.03);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
            ctx.lineTo(cx + Math.cos(a) * r * 0.90, cy + Math.sin(a) * r * 0.90);
            ctx.stroke();
          }

          ctx.fillStyle = 'rgba(235, 200, 140, 0.78)';
          ctx.font = `800 ${Math.max(7, Math.round(r * 0.24))}px Segoe UI, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(label, cx, cy - r * 0.34);
          if (valText && r > 20) {
            ctx.fillStyle = '#fff5e0';
            ctx.font = `900 ${Math.max(9, Math.round(r * 0.34))}px Segoe UI, sans-serif`;
            ctx.fillText(valText, cx, cy + r * 0.48);
          }

          const clamped = Math.max(0, Math.min(1, valNorm));
          const na = aStart + clamped * (aEnd - aStart);
          ctx.strokeStyle = accent || '#ff4a1c';
          ctx.shadowColor = accent || '#ff4a1c';
          ctx.shadowBlur = 6;
          ctx.lineWidth = Math.max(1.8, r * 0.075);
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(na) * r * 0.16, cy - Math.sin(na) * r * 0.16);
          ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78);
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.fillStyle = '#8c7e6d';
          ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.5, r * 0.13), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.beginPath(); ctx.arc(cx - r * 0.18, cy - r * 0.22, r * 0.55, Math.PI * 1.05, Math.PI * 1.9); ctx.fill();
          ctx.restore();
        };

        drawAnalogDashDial(0.189, 0.828, 0.019, state.nitro / 100, 'N2O', '', false, '#38bdf8');
        drawAnalogDashDial(0.235, 0.851, 0.031, Math.min(1, mph / 240), 'MPH', `${mph}`, false, '#ff5722');
        drawAnalogDashDial(0.282, 0.818, 0.017, state.boosting ? 0.92 : (0.35 + rpmNorm * 0.45), 'PSI', '', true, '#f59e0b');
        drawAnalogDashDial(0.328, 0.851, 0.031, rpmNorm, 'RPM', `G${state.gear}`, true, '#ff3b30');
        drawAnalogDashDial(0.377, 0.829, 0.018, Math.max(0, state.owArmor) / 100, 'ARM', '', false, '#22c55e');
      }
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
  // v10.6: Start with Tilt Steering ON by default
  if (state.tiltOn) {
    window.addEventListener('deviceorientation', handleDeviceOrientation, true);
    if (btnTilt) btnTilt.classList.add('active');
    const _reqIosTilt = () => {
      if (state.tiltOn && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then((r) => {
          if (r === 'granted') window.addEventListener('deviceorientation', handleDeviceOrientation, true);
        }).catch(() => {});
      }
      window.removeEventListener('pointerdown', _reqIosTilt);
    };
    window.addEventListener('pointerdown', _reqIosTilt, { passive: true });
  }
  if (btnAuto) btnAuto.classList.toggle('active', state.autoGas);

  // v10.6: Pause Button + Keyboard P / Escape + Pause Overlay
  const btnPause = document.getElementById('btn-pause');
  const pauseOverlay = document.getElementById('pause-overlay');
  const btnResumeRace = document.getElementById('btn-resume-race');
  const btnRestartRace = document.getElementById('btn-restart-race');
  const btnPauseTracks = document.getElementById('btn-pause-tracks');

  function setPaused(val) {
    if (!state.running || state.finished) return;
    state.paused = !!val;
    if (pauseOverlay) pauseOverlay.style.display = state.paused ? 'flex' : 'none';
    if (btnPause) {
      btnPause.classList.toggle('active', state.paused);
      btnPause.textContent = state.paused ? '▶ RESUME' : '⏸ PAUSE';
    }
    if (state.paused && activeVoiceEl && !activeVoiceEl.paused) {
      try { activeVoiceEl.pause(); } catch (_) {}
    }
  }
  if (btnPause) btnPause.addEventListener('click', () => setPaused(!state.paused));
  if (btnResumeRace) btnResumeRace.addEventListener('click', () => setPaused(false));
  if (btnRestartRace) btnRestartRace.addEventListener('click', () => {
    setPaused(false);
    startRace(state.courseIdx);
  });
  if (btnPauseTracks) btnPauseTracks.addEventListener('click', () => {
    setPaused(false);
    state.running = false;
    if (startOverlay) startOverlay.style.display = 'flex';
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state.running && !state.finished) setPaused(!state.paused);
    }
  });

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
    const isOW = state.deathRace;
    [roadMesh, reflMesh, curbL, curbR, shoulderL, shoulderR, barrierBaseL, barrierBaseR, barrierGlassL, barrierGlassR, sceneryGroup].forEach((m) => {
      if (m) m.visible = !isOW;
    });
    if (isOW) {
      buildOpenWorldWasteland();
      openWorldGroup.visible = true;
      tokyoOceanMesh.visible = false;
      buildSkyDome(c);
      scene.fog = new THREE.FogExp2(c.fogColor, c.fogDensity * 0.65);
      ambientLight.color.setHex(c.ambient);
      ambientLight.groundColor.setHex(0x6e6258);
      sunLight.color.setHex(c.sunColor);
      sunLight.intensity = c.sunIntensity;
      sunLight.position.set(118, 29, -54);
    } else {
      openWorldGroup.visible = false;
      ambientLight.groundColor.setHex(0x1a1e30);
      if (state.courseIdx === 5) sunLight.position.set(14, 18, -140);
      else sunLight.position.set(45, 70, -60);
      buildCourseScenery(state.courseIdx);
      updateTrackOrigin();
      updateCurvedRoadRibbons();
    }
    playerShadowMesh.visible = isOW;
    rivals.forEach((rv) => { if (rv.shadowMesh) rv.shadowMesh.visible = isOW; });
    rivals.forEach((rv) => { if (rv.tagSp) rv.tagSp.visible = false; });
    if (isOW) {
      if (radioHideTimer) clearTimeout(radioHideTimer);
      if (activeVoiceEl && !activeVoiceEl.paused) { activeVoiceEl.pause(); activeVoiceEl.currentTime = 0; }
      radioBanner.classList.remove('show');
    }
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

    state.owX = 0; state.owZ = 22; state.owHeading = 0; state.owY = getDesertHeight(0, 22); state.owVy = 0; state.owArmor = 100;
    rivals.forEach((rv, i) => {
      rv.dist = 36 + i * 58;
      rv.laneX = ((i % 3) - 1) * 4.8;
      rv.targetLaneX = rv.laneX;
      rv.speed = 56 + i * 3.8;
      rv.passedByPlayer = false;
      rv.spinAngle = 0; rv.spinVel = 0; rv.burnTimer = 0; rv.hitCooldown = 0; rv.hp = 100;
      const ang = (i / rivals.length) * Math.PI * 2;
      const rad = 36 + (i % 3) * 26;
      rv.owX = Math.cos(ang) * rad;
      rv.owZ = Math.sin(ang) * rad - 24;
      rv.owHeading = ang + Math.PI * 0.55;
      rv.owSpeed = 30 + (i % 4) * 5;
      rv.owFireTimer = 1.6 + i * 0.4;
      if (rv.tagSp) updateWarriorTagHp(rv.tagSp, 1.0);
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
    const camLabels = ['3RD CAM', '1ST CAM', 'HOOD CAM'];
    btnCam.textContent = camLabels[state.camMode] || '3RD CAM';
    btnCam.classList.toggle('active', state.camMode !== 0);
    playerCar.visible = (state.camMode !== 1);
    if (playerCar.userData && Array.isArray(playerCar.userData.wheels)) {
      playerCar.userData.wheels.forEach((w) => { w.visible = (state.camMode !== 2); });
    }
    cockpitCanvas.style.display = state.camMode === 1 ? 'block' : 'none';
    gaugeCanvas.style.display = state.camMode !== 1 ? 'block' : 'none';
    if (wheelPad) wheelPad.classList.toggle('cockpit-mode', state.camMode === 1);
    if (state.camMode !== 1) cockpitCtx.clearRect(0, 0, cockpitCanvas.width, cockpitCanvas.height);
    else gaugeCtx.clearRect(0, 0, gaugeCanvas.width, gaugeCanvas.height);
  }

  function toggleCamMode() {
    state.camMode = (state.camMode + 1) % 3;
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
    if (k === 'Digit5') selectCourse(4, false);
    if (k === 'Digit6') selectCourse(5, false);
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

    if (state.running && !state.finished && !state.paused) {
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

      if (state.deathRace) {
        const turnRate = (1.65 + (state.speed / 110) * 0.45) * (state.keys.down && state.speed < 12 ? -1 : 1);
        state.owHeading -= state.steer * turnRate * dt;
        const fwdX = -Math.sin(state.owHeading), fwdZ = -Math.cos(state.owHeading);
        state.owX += fwdX * state.speed * dt;
        state.owZ += fwdZ * state.speed * dt;

        const distFromC = Math.hypot(state.owX, state.owZ);
        if (distFromC > OW_RADIUS) {
          // Far outer canyon base past the climbable outer dune & backside valley: gently bank along the canyon wall
          const nx = state.owX / distFromC, nz = state.owZ / distFromC;
          state.owX = nx * OW_RADIUS; state.owZ = nz * OW_RADIUS;
          const outwardDot = fwdX * nx + fwdZ * nz;
          if (outwardDot > 0) {
            state.owHeading += (state.steer >= 0 ? 1 : -1) * outwardDot * 1.4 * dt;
            state.speed *= 0.985;
          }
        }

        for (let oi = 0; oi < owObstacles.length; oi++) {
          const ob = owObstacles[oi];
          const dx = state.owX - ob.x, dz = state.owZ - ob.z;
          const d = Math.hypot(dx, dz);
          if (d < ob.r + 1.8 && d > 0.01) {
            state.owX = ob.x + (dx / d) * (ob.r + 1.9);
            state.owZ = ob.z + (dz / d) * (ob.r + 1.9);
            state.speed *= 0.65;
            state.camShake = Math.max(state.camShake, 0.35);
          }
        }

        const prevGroundY = state.owY;
        const groundY = getDesertHeight(state.owX, state.owZ);
        const slopeAheadY = getDesertHeight(state.owX + fwdX * 6.5, state.owZ + fwdZ * 6.5) - groundY;
        const slopeBehindY = groundY - getDesertHeight(state.owX - fwdX * 6.5, state.owZ - fwdZ * 6.5);
        // Natural Glamis Dune-Crest Launch: blast up ANY sand hill or the giant outer dune crest and fly clean over the top!
        if (state.owY <= groundY + 0.75 && state.owVy <= 1.5 && state.speed > 22 && slopeBehindY > 0.45 && slopeAheadY < 0.08) {
          state.owVy = Math.min(34.0, 11.0 + state.speed * 0.21 + slopeBehindY * 2.8);
          state.camShake = Math.max(state.camShake, 0.20);
          showToast('MASSIVE DUNE AIR!');
        }
        for (let ri = 0; ri < owRamps.length; ri++) {
          const rm = owRamps[ri];
          if (Math.hypot(state.owX - rm.x, state.owZ - rm.z) < rm.r && state.speed > 26 && state.owY <= groundY + 0.6) {
            state.owVy = Math.min(22, 10.6 + state.speed * 0.14);
            showToast('WASTELAND JUMP — BIG AIR!');
          }
        }
        state.owVy -= 20.5 * dt;
        state.owY += state.owVy * dt;
        if (state.owY <= groundY) {
          state.owY = groundY;
          state.owVy = 0;
        }

        owCrates.forEach((cr) => {
          if (cr.respawn > 0) {
            cr.respawn -= dt;
            cr.mesh.visible = cr.respawn <= 0;
            return;
          }
          cr.mesh.rotation.y += dt * 2.2;
          if (Math.hypot(state.owX - cr.x, state.owZ - cr.z) < 5.0) {
            cr.respawn = 18.0;
            cr.mesh.visible = false;
            state.score += 300;
            if (cr.kind === 'missile') {
              state.missiles = state.missileMax;
              showToast('SUPPLY CRATE — MISSILES FULL!');
            } else if (cr.kind === 'repair') {
              state.owArmor = 100;
              showToast('SUPPLY CRATE — ARMOR REPAIRED!');
            } else {
              state.nitro = 100;
              showToast('SUPPLY CRATE — NITRO FULL!');
            }
          }
        });

        state.worldDist += state.speed * dt;
        state.score += Math.floor(state.speed * dt * (wantsBoost ? 2.4 : 1.0));
        const mph = Math.round(state.speed * 2.23694);
        if (mph > state.bestMph) state.bestMph = mph;
        state.owArmor = Math.min(100, state.owArmor + dt * 1.6);
        state._missileRegen = (state._missileRegen || 0) + dt;
        if (state._missileRegen >= 5.5) {
          state._missileRegen = 0;
          if (state.missiles < state.missileMax) state.missiles++;
        }
        // v11.6: Zero announcers in Fury Open World battle!
      } else {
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
      }
    } else if (!state.running && !state.finished) {
      state.speed = 48;
      state.worldDist += state.speed * dt;
      state.playerX = Math.sin(state.time * 0.55) * 3.2;
      if (state.deathRace) { state.owHeading += dt * 0.28; state.owX = Math.sin(state.owHeading) * 44; state.owZ = Math.cos(state.owHeading) * 44; state.owY = getDesertHeight(state.owX, state.owZ); }
      state.steer = Math.cos(state.time * 0.55) * 0.35;
    }

    if (state.deathRace) {
      if (explosionLight.intensity > 0) explosionLight.intensity = Math.max(0, explosionLight.intensity - dt * 42);
      if (state.camShake > 0) state.camShake = Math.max(0, state.camShake - dt * 1.6);

      const pGroundY = getDesertHeight(state.owX, state.owZ);
      const fwdX = -Math.sin(state.owHeading), fwdZ = -Math.cos(state.owHeading);
      const slopeAhead = getDesertHeight(state.owX + fwdX * 3.5, state.owZ + fwdZ * 3.5) - pGroundY;
      const pitchOW = Math.atan2(slopeAhead, 3.5) * 0.85 + (state.owVy > 1 ? 0.14 : 0);
      playerCar.position.set(state.owX, state.owY, state.owZ);
      playerCar.rotation.set(pitchOW, state.owHeading - state.steer * 0.12 + state.spinAngle, -state.steer * 0.08);
      playerCar.userData.wheels.forEach((w) => { w.rotation.x -= state.speed * dt * 2.4; });
      if (playerCar.userData.muzzleSprites && playerCar.userData.muzzleSprites.length) {
        const firingNow = state.muzzleFlashTimer > 0;
        playerCar.userData.muzzleSprites.forEach((mf) => {
          mf.material.opacity = firingNow ? (0.85 + Math.random() * 0.15) : 0;
          const sc = 1.45 + Math.random() * 0.95;
          mf.scale.set(sc, sc, 1);
        });
        if (playerCar.userData.muzzleLight) playerCar.userData.muzzleLight.intensity = firingNow ? (14 + Math.random() * 8) : 0;
      }
      playerCar.userData.flames.forEach((fl) => {
        fl.material.opacity = state.boosting ? (0.7 + Math.random() * 0.3) : 0.0;
        fl.scale.set(1, 0.8 + Math.random() * 0.7, 1);
      });
      if (playerCar.userData.brakeLight) playerCar.userData.brakeLight.intensity = state.keys.down ? 10.6 : 4.2;

      // v11.0 Dynamic Sun-Cast Ground Shadow under Player Buggy (stays locked to sand when airborne!)
      const pAlt = Math.max(0, state.owY - pGroundY);
      playerShadowMesh.position.set(state.owX - pAlt * 0.45, pGroundY + 0.14, state.owZ + pAlt * 0.22);
      playerShadowMesh.rotation.set(-Math.PI * 0.5, 0, state.owHeading - state.steer * 0.12 + state.spinAngle);
      const shScale = 1.0 + Math.min(0.65, pAlt * 0.065);
      playerShadowMesh.scale.set(shScale, shScale, 1);
      playerShadowMesh.material.opacity = Math.max(0.24, 0.84 - pAlt * 0.055);
      if (playerCar.userData.whipPivot) {
        playerCar.userData.whipPivot.rotation.x = Math.min(0.68, state.speed * 0.011) + Math.sin(state.time * 16) * 0.04;
        playerCar.userData.whipPivot.rotation.z = state.steer * 0.35 + Math.cos(state.time * 13) * 0.06;
      }
      // Dual Rear-Wheel Golden Glamis Sand Rooster-Tail Plumes!
      if (state.speed > 14 && pAlt <= 0.45 && Math.random() < 0.78) {
        const rightX = Math.cos(state.owHeading), rightZ = -Math.sin(state.owHeading);
        for (const sSide of [-0.95, 0.95]) {
          spawnVfx(
            'sand',
            state.owX - fwdX * 2.7 + rightX * sSide,
            state.owY + 0.35,
            state.owZ - fwdZ * 2.7 + rightZ * sSide,
            -fwdX * (state.speed * 0.18) + (Math.random() - 0.5) * 2.4,
            1.6 + Math.min(2.8, state.speed * 0.045),
            -fwdZ * (state.speed * 0.18) + (Math.random() - 0.5) * 2.4,
            1.75 + Math.random() * 0.65, 0.68, 0.48
          );
        }
      }

      rivals.forEach((rv, ri) => {
        rv.mesh.visible = true;
        if (rv.hitCooldown > 0) rv.hitCooldown -= dt;
        if (rv.hp <= 0) {
          rv.burnTimer -= dt;
          rv.spinAngle += rv.spinVel * dt;
          rv.spinVel *= Math.pow(0.25, dt);
          if (Math.random() < 0.45) {
            spawnVfx('fire', rv.owX, getDesertHeight(rv.owX, rv.owZ) + 1.0, rv.owZ, 0, 2.4, 0, 1.8, 0.35, 0.85);
            spawnVfx('darksmoke', rv.owX, getDesertHeight(rv.owX, rv.owZ) + 1.4, rv.owZ, (Math.random() - 0.5) * 2, 3.2, (Math.random() - 0.5) * 2, 2.2, 0.72, 0.58);
          }
          if (rv.burnTimer <= 0) {
            const spAng = Math.random() * Math.PI * 2;
            rv.owX = Math.max(-OW_RADIUS + 60, Math.min(OW_RADIUS - 60, state.owX + Math.cos(spAng) * 185));
            rv.owZ = Math.max(-OW_RADIUS + 60, Math.min(OW_RADIUS - 60, state.owZ + Math.sin(spAng) * 185));
            rv.hp = 100; rv.spinAngle = 0; rv.spinVel = 0; rv.owSpeed = 34 + (ri % 4) * 5;
            if (rv.tagSp) updateWarriorTagHp(rv.tagSp, 1.0);
          }
        } else {
          // v11.7: Active Wasteland Vehicle Combat Battle AI — target acquisition (Player + NPC-vs-NPC), lead pursuit, burst gunfire & rockets!
          rv.retargetTimer = (rv.retargetTimer || 0) - dt;
          if (rv.retargetTimer <= 0 || (rv.targetIdx >= 0 && (!rivals[rv.targetIdx] || rivals[rv.targetIdx].hp <= 0))) {
            rv.retargetTimer = 4.0 + Math.random() * 3.5;
            // 60% hunt the player, 40% engage nearest live rival NPC so the whole desert is an active warzone!
            if (Math.random() < 0.60) {
              rv.targetIdx = -1; // player
            } else {
              let bestJ = -1, bestD = 9999;
              for (let oj = 0; oj < rivals.length; oj++) {
                if (oj === ri || rivals[oj].hp <= 0) continue;
                const d = Math.hypot(rivals[oj].owX - rv.owX, rivals[oj].owZ - rv.owZ);
                if (d < bestD) { bestD = d; bestJ = oj; }
              }
              rv.targetIdx = bestJ;
            }
          }

          let tx = state.owX, tz = state.owZ, tvx = -Math.sin(state.owHeading) * state.speed, tvz = -Math.cos(state.owHeading) * state.speed;
          if (rv.targetIdx >= 0 && rivals[rv.targetIdx] && rivals[rv.targetIdx].hp > 0) {
            const tr = rivals[rv.targetIdx];
            tx = tr.owX; tz = tr.owZ;
            tvx = -Math.sin(tr.owHeading) * tr.owSpeed;
            tvz = -Math.cos(tr.owHeading) * tr.owSpeed;
          }
          const distT = Math.hypot(tx - rv.owX, tz - rv.owZ);
          const leadSec = Math.min(1.1, distT / 90.0);
          const isRammer = (ri % 5 === 0 || ri % 5 === 3); // War-Rigs & SUV Gunships charge aggressively; Buggies/Interceptors flank & strafe
          const strafeSign = (ri % 2 === 0) ? 1 : -1;
          const perpX = distT > 1 ? -(tz - rv.owZ) / distT : 0;
          const perpZ = distT > 1 ? (tx - rv.owX) / distT : 1;
          const flankOffset = isRammer ? (distT < 26 ? 0 : 8 * strafeSign) : (distT < 34 ? 22 * strafeSign : 14 * strafeSign);
          let tgtX = tx + tvx * leadSec + perpX * flankOffset;
          let tgtZ = tz + tvz * leadSec + perpZ * flankOffset;

          // Keep combat tightly centered within ~260m of the player so the battle stays intense
          const distP = Math.hypot(rv.owX - state.owX, rv.owZ - state.owZ);
          if (distP > 260) {
            rv.targetIdx = -1;
            tgtX = state.owX; tgtZ = state.owZ;
          }

          // Rival-to-rival soft separation (except when intentionally ramming target)
          for (let oj = 0; oj < rivals.length; oj++) {
            if (oj === ri || rivals[oj].hp <= 0 || oj === rv.targetIdx) continue;
            const sdx = rv.owX - rivals[oj].owX, sdz = rv.owZ - rivals[oj].owZ;
            const sd = Math.hypot(sdx, sdz);
            if (sd > 0.1 && sd < 11) { tgtX += (sdx / sd) * 14; tgtZ += (sdz / sd) * 14; }
          }

          const desiredH = Math.atan2(-(tgtX - rv.owX), -(tgtZ - rv.owZ));
          let diff = desiredH - rv.owHeading;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = (ri % 5 === 1 ? 2.85 : 2.35) * dt;
          const steerDelta = Math.max(-maxTurn, Math.min(maxTurn, diff * 2.8 * dt));
          rv.owHeading += steerDelta;
          rv.bodyRoll = ((rv.bodyRoll || 0) * 0.85) + (-steerDelta * 6.5) * 0.15;
          const rfx = -Math.sin(rv.owHeading), rfz = -Math.cos(rv.owHeading);
          const classTopSpd = [46, 56, 54, 48, 52][ri % 5];
          const desiredSpd = distP > 170 ? classTopSpd + 14 : (distT < 18 && !isRammer ? 34 : classTopSpd);
          rv.owSpeed += (desiredSpd - rv.owSpeed) * Math.min(1, dt * 2.6);
          rv.owX += rfx * rv.owSpeed * dt;
          rv.owZ += rfz * rv.owSpeed * dt;

          // Billowing golden sand rooster-tails behind every speeding NPC war-rig!
          if (rv.owSpeed > 18 && Math.random() < 0.35) {
            spawnVfx('smoke', rv.owX - rfx * 2.6, getDesertHeight(rv.owX, rv.owZ) + 0.4, rv.owZ - rfz * 2.6,
              -rfx * 5 + (Math.random() - 0.5) * 2.5, 1.8 + Math.random() * 1.4, -rfz * 5 + (Math.random() - 0.5) * 2.5,
              1.6 + Math.random() * 0.7, 0.55, 0.42);
          }
          const rd = Math.hypot(rv.owX, rv.owZ);
          if (rd > OW_RADIUS - 35) { rv.owX *= (OW_RADIUS - 35) / rd; rv.owZ *= (OW_RADIUS - 35) / rd; }

          // Active Burst Gunfire + Periodic Rockets with real fireExplosionTex NPC Muzzle Flashes!
          rv.owFireTimer -= dt;
          rv.muzzleTimer = Math.max(0, (rv.muzzleTimer || 0) - dt);
          if (state.running && rv.owFireTimer <= 0 && distT < 135 && distT > 10) {
            const toTx = (tx - rv.owX) / Math.max(1, distT), toTz = (tz - rv.owZ) / Math.max(1, distT);
            if (toTx * rfx + toTz * rfz > 0.52) {
              const fireRocket = (Math.random() < 0.20 && distT > 28);
              rv.owFireTimer = fireRocket ? (2.2 + Math.random() * 1.4) : (0.75 + Math.random() * 0.85);
              rv.muzzleTimer = 0.16;
              const ey = getDesertHeight(rv.owX, rv.owZ) + (ri % 5 === 0 || ri % 5 === 3 ? 2.4 : 1.4);
              const ty = getDesertHeight(tx, tz) + 1.1;
              if (fireRocket) {
                const rm = new THREE.Mesh(missileGeo, new THREE.MeshBasicMaterial({ color: 0xff5511 }));
                rm.position.set(rv.owX + rfx * 3.4, ey, rv.owZ + rfz * 3.4);
                const rSpd = 88;
                const d3 = Math.max(1, Math.hypot(tx - rv.owX, ty - ey, tz - rv.owZ));
                projectiles.push({
                  type: 'enemy_missile', fromPlayer: false, ownerIdx: ri, mesh: rm,
                  x: rv.owX + rfx * 3.4, y: ey, z: rv.owZ + rfz * 3.4,
                  vx: ((tx - rv.owX) / d3) * rSpd, vy: ((ty - ey) / d3) * rSpd, vz: ((tz - rv.owZ) / d3) * rSpd,
                  life: 2.4, speed: rSpd
                });
                scene.add(rm);
              } else {
                // 2-round rapid fiery tracer burst
                for (let b = 0; b < 2; b++) {
                  const spread = (Math.random() - 0.5) * 0.05;
                  const bx = toTx * Math.cos(spread) - toTz * Math.sin(spread);
                  const bz = toTx * Math.sin(spread) + toTz * Math.cos(spread);
                  const em = new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({ color: 0xffaa33 }));
                  const sx = rv.owX + rfx * (3.2 + b * 2.2), sz = rv.owZ + rfz * (3.2 + b * 2.2);
                  em.position.set(sx, ey, sz);
                  const spdE = 158;
                  const vyE = ((ty - ey) / Math.max(1, distT)) * spdE;
                  em.lookAt(sx + bx * 30, ey + vyE * 0.2, sz + bz * 30);
                  scene.add(em);
                  projectiles.push({
                    type: 'enemy_bullet', fromPlayer: false, ownerIdx: ri, mesh: em,
                    x: sx, y: ey, z: sz,
                    vx: bx * spdE, vy: vyE, vz: bz * spdE, life: 1.05
                  });
                }
              }
            }
          }
          // Flash NPC 3D fireExplosionTex muzzle sprites!
          if (rv.mesh.userData.muzzleSprites && rv.mesh.userData.muzzleSprites.length) {
            const mOn = (rv.muzzleTimer || 0) > 0;
            rv.mesh.userData.muzzleSprites.forEach((mf) => {
              mf.material.opacity = mOn ? (0.85 + Math.random() * 0.15) : 0;
              const sc = 1.4 + Math.random() * 0.9;
              mf.scale.set(sc, sc, 1);
            });
          }
        }

        const rGy = getDesertHeight(rv.owX, rv.owZ);
        const rFx = -Math.sin(rv.owHeading), rFz = -Math.cos(rv.owHeading);
        const rSlope = getDesertHeight(rv.owX + rFx * 3.5, rv.owZ + rFz * 3.5) - rGy;
        rv.mesh.position.set(rv.owX, rGy, rv.owZ);
        rv.mesh.rotation.set(Math.atan2(rSlope, 3.5) * 0.90, rv.owHeading + rv.spinAngle, Math.max(-0.22, Math.min(0.22, rv.bodyRoll || 0)));
        rv.mesh.userData.wheels.forEach((w) => { w.rotation.x -= rv.owSpeed * dt * 2.2; });
        if (rv.shadowMesh) {
          rv.shadowMesh.position.set(rv.owX, rGy + 0.14, rv.owZ);
          rv.shadowMesh.rotation.set(-Math.PI * 0.5, 0, rv.owHeading + rv.spinAngle);
          rv.shadowMesh.material.opacity = 0.78;
        }
        if (rv.mesh.userData.whipPivot) {
          rv.mesh.userData.whipPivot.rotation.x = Math.min(0.62, rv.owSpeed * 0.011) + Math.sin(state.time * 14 + ri) * 0.05;
          rv.mesh.userData.whipPivot.rotation.z = Math.cos(state.time * 11 + ri) * 0.08;
        }
        if (rv.hp > 0 && rv.owSpeed > 18 && Math.random() < 0.24) {
          spawnVfx('sand', rv.owX - rFx * 2.6, rGy + 0.35, rv.owZ - rFz * 2.6, (Math.random() - 0.5) * 1.8, 1.5, (Math.random() - 0.5) * 1.8, 1.6, 0.58, 0.38);
        }

        if (state.running && rv.hp > 0 && rv.hitCooldown <= 0 && Math.hypot(rv.owX - state.owX, rv.owZ - state.owZ) < 4.2) {
          rv.hitCooldown = 1.2;
          rv.hp = 0; rv.burnTimer = 6.0; rv.spinVel = (Math.random() > 0.5 ? 1 : -1) * 14;
          if (rv.tagSp) updateWarriorTagHp(rv.tagSp, 0);
          state.wrecks += 1; state.score += 500;
          triggerCrashExplosion(rv.owX, rGy + 1.0, rv.owZ);
          showToast(`RAMMED ${rv.warriorName} — WRECKED +500!`);
          playRandomVoice(['fury_ram', 'crash'], true);
        }
      });

      for (let pi = projectiles.length - 1; pi >= 0; pi--) {
        const pr = projectiles[pi];
        pr.life -= dt;
        if (pr.type === 'missile' && pr.target && pr.target.hp > 0) {
          const dx = pr.target.owX - pr.x, dz = pr.target.owZ - pr.z;
          const ty = getDesertHeight(pr.target.owX, pr.target.owZ) + 1.1;
          const dy = ty - pr.y;
          const d = Math.max(0.1, Math.hypot(dx, dy, dz));
          pr.vx += ((dx / d) * pr.speed - pr.vx) * Math.min(1, dt * 6.5);
          pr.vy += ((dy / d) * pr.speed - pr.vy) * Math.min(1, dt * 6.5);
          pr.vz += ((dz / d) * pr.speed - pr.vz) * Math.min(1, dt * 6.5);
        }
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.z += pr.vz * dt;
        pr.mesh.position.set(pr.x, pr.y, pr.z);
        pr.mesh.lookAt(pr.x + pr.vx, pr.y + pr.vy, pr.z + pr.vz);
        if ((pr.type === 'missile' || pr.type === 'enemy_missile') && Math.random() < 0.85) {
          spawnVfx('fire', pr.x, pr.y, pr.z, 0, 0.8, 0, 1.1, 0.25, 0.85);
          spawnVfx('smoke', pr.x, pr.y, pr.z, 0, 1.1, 0, 1.3, 0.45, 0.5);
        }

        let hit = false;
        if (pr.fromPlayer) {
          for (let ri = 0; ri < rivals.length; ri++) {
            const rv = rivals[ri];
            if (rv.hp <= 0) continue;
            if (Math.hypot(rv.owX - pr.x, rv.owZ - pr.z) < (pr.type === 'missile' ? 5.2 : 3.6)) {
              hit = true;
              if (pr.type === 'missile') {
                rv.hp = 0; rv.burnTimer = 6.0; rv.spinVel = (Math.random() > 0.5 ? 1 : -1) * 16;
                if (rv.tagSp) updateWarriorTagHp(rv.tagSp, 0);
                state.wrecks += 1; state.score += 750;
                triggerCrashExplosion(pr.x, pr.y, pr.z);
                showToast(`MISSILE HIT — ${rv.warriorName} DESTROYED +750!`);
                playRandomVoice(['fury_missile', 'fury_ram', 'crash'], true);
              } else {
                rv.hp = Math.max(0, rv.hp - 25);
                if (rv.tagSp) updateWarriorTagHp(rv.tagSp, rv.hp / 100);
                spawnVfx('fire', pr.x, pr.y, pr.z, 0, 1.5, 0, 1.2, 0.22, 0.9);
                if (rv.hp <= 0) {
                  rv.burnTimer = 6.0; rv.spinVel = (Math.random() > 0.5 ? 1 : -1) * 13;
                  state.wrecks += 1; state.score += 400;
                  triggerCrashExplosion(pr.x, pr.y, pr.z);
                  showToast(`MINIGUN KILL — ${rv.warriorName} +400!`);
                }
              }
              break;
            }
          }
        } else if (state.running) {
          if (Math.hypot(state.owX - pr.x, state.owZ - pr.z) < (pr.type === 'enemy_missile' ? 4.4 : 3.2)) {
            hit = true;
            state.owArmor = Math.max(15, state.owArmor - (pr.type === 'enemy_missile' ? 14 : 5));
            state.camShake = Math.max(state.camShake, pr.type === 'enemy_missile' ? 0.42 : 0.22);
            if (pr.type === 'enemy_missile') triggerCrashExplosion(pr.x, pr.y, pr.z);
            else spawnVfx('fire', pr.x, pr.y, pr.z, 0, 1.2, 0, 1.2, 0.24, 0.85);
          } else {
            // NPC-vs-NPC combat hits & explosions!
            for (let ri = 0; ri < rivals.length; ri++) {
              if (ri === pr.ownerIdx) continue;
              const rv = rivals[ri];
              if (rv.hp <= 0) continue;
              if (Math.hypot(rv.owX - pr.x, rv.owZ - pr.z) < (pr.type === 'enemy_missile' ? 4.8 : 3.4)) {
                hit = true;
                rv.hp = Math.max(0, rv.hp - (pr.type === 'enemy_missile' ? 65 : 18));
                rv.targetIdx = pr.ownerIdx; // retaliate against attacker!
                if (rv.tagSp) updateWarriorTagHp(rv.tagSp, rv.hp / 100);
                spawnVfx('fire', pr.x, pr.y, pr.z, 0, 1.4, 0, 1.4, 0.24, 0.9);
                if (rv.hp <= 0) {
                  rv.burnTimer = 6.0; rv.spinVel = (Math.random() > 0.5 ? 1 : -1) * 14;
                  triggerCrashExplosion(pr.x, pr.y, pr.z);
                }
                break;
              }
            }
          }
        }
        if (hit || pr.life <= 0) {
          scene.remove(pr.mesh);
          projectiles.splice(pi, 1);
        }
      }
      state.rank = 1;
    } else {
    // 1. Update Track & Ribbons (+ Live Tokyo Bay GLSL Ocean)
    updateTrackOrigin();
    updateCurvedRoadRibbons();
    if (tokyoOceanMesh.visible) {
      tokyoOceanUniforms.uTime.value = state.time;
      tokyoOceanUniforms.uScroll.value = state.worldDist;
    }

    // 2. Smooth Persistent Scenery Streaming (Zero-Jump Recycling Behind Camera!)
    const totalSpan = NUM_SEGS * SEG_LEN;
    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = segments[i];
      while (seg.worldS < state.worldDist - SEG_LEN) seg.worldS += totalSpan;
      while (seg.worldS > state.worldDist + totalSpan - SEG_LEN) seg.worldS -= totalSpan;
      const tr = getLocalTrack(seg.worldS - state.worldDist);
      seg.group.position.set(tr.x, tr.y, tr.z);
      seg.group.rotation.set(tr.pitch, tr.yaw, tr.bank);
      if (state.courseIdx === 4) {
        const ws = seg.worldS;
        const inRareTunnel = (ws > 2580 && ws < 2635) || (ws > 7680 && ws < 7735) || (ws > 12980 && ws < 13035);
        for (let ci = 0; ci < seg.group.children.length; ci++) {
          const ch = seg.group.children[ci];
          if (ch.userData && ch.userData.isAlpineTunnel) ch.visible = inRareTunnel;
        }
      }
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
    if (playerCar.userData.brakeLight) playerCar.userData.brakeLight.intensity = state.keys.down ? 10.6 : 4.2;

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
              state.spinVel = pushDir * Math.min(10.6, 5.2 + relSpeed * 0.14);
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

    // 7. Camera Rig (0: 3rd-Person Chase, 1: 1st-Person Cockpit, 2: Pro Hood Cam!)
    const lookTr = getLocalTrack(38);
    const baseFov = state.camMode === 1 ? 70 : (state.camMode === 2 ? 68 : 60);
    const targetFov = baseFov + (state.speed / 120) * 14 + (state.boosting ? 7 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();

    const shakeX = state.camShake > 0 ? (Math.random() - 0.5) * state.camShake * 1.1 : 0;
    const shakeY = state.camShake > 0 ? (Math.random() - 0.5) * state.camShake * 0.8 : 0;

    if (state.deathRace) {
      const fwdX = -Math.sin(state.owHeading), fwdZ = -Math.cos(state.owHeading);
      if (skyMesh) {
        skyMesh.position.set(state.owX, 460, state.owZ);
        if (skyCapMesh) skyCapMesh.position.set(state.owX, 1045, state.owZ);
      }
      if (state.camMode === 0) {
        const camDist = 8.4;
        const cx = state.owX - fwdX * camDist + shakeX;
        const cz = state.owZ - fwdZ * camDist;
        const cy = Math.max(getDesertHeight(cx, cz) + 1.5, state.owY + 3.55) + shakeY;
        camera.position.set(cx, cy, cz);
        camera.lookAt(state.owX + fwdX * 26, state.owY + 1.0, state.owZ + fwdZ * 26);
      } else if (state.camMode === 2) {
        // v11.6: Keep Pro Hood Cam cleanly above the pitching hood surface during jumps so inner wheels NEVER clip through!
        const pitchLift = Math.max(0, Math.sin(playerCar.rotation.x || 0) * 1.35) + Math.min(0.42, Math.abs(state.owVy || 0) * 0.022);
        camera.position.set(state.owX + fwdX * 1.62 + shakeX * 0.35, state.owY + 1.64 + pitchLift + shakeY * 0.35, state.owZ + fwdZ * 1.62);
        camera.lookAt(state.owX + fwdX * 40, state.owY + 1.12 + pitchLift * 0.35, state.owZ + fwdZ * 40);
      } else {
        camera.position.set(state.owX + fwdX * 0.45 + shakeX * 0.5, state.owY + 1.28 + shakeY * 0.5, state.owZ + fwdZ * 0.45);
        camera.lookAt(state.owX + fwdX * 42, state.owY + 1.15, state.owZ + fwdZ * 42);
      }
    } else {
      if (skyMesh) {
        skyMesh.position.set(0, 460, 0);
        if (skyCapMesh) skyCapMesh.position.set(0, 1045, 0);
      }
      if (state.camMode === 0) {
        const pyTrack = state.playerX * Math.sin(trackOrigin.bank);
        camera.position.set(state.playerX * 0.78 + shakeX, pyTrack + 3.35 + shakeY, 7.65);
        camera.lookAt(lookTr.x * 0.45 + state.playerX * 0.35, lookTr.y * 0.45 + 0.58, -36);
        camera.rotation.z += (trackOrigin.bank * 0.42 - state.steer * 0.025);
      } else if (state.camMode === 2) {
        const pyTrack = state.playerX * Math.sin(trackOrigin.bank);
        camera.position.set(state.playerX + shakeX * 0.35, pyTrack + 1.56 + shakeY * 0.35, -1.68);
        camera.lookAt(lookTr.x * 0.52 + state.playerX * 0.34 + Math.sin(state.spinAngle) * 14, lookTr.y * 0.52 + 0.96, -38);
        camera.rotation.z += (trackOrigin.bank * 0.50 - state.steer * 0.035);
      } else {
        const pyTrack = state.playerX * Math.sin(trackOrigin.bank);
        camera.position.set(state.playerX + shakeX * 0.6, pyTrack + 1.18 + shakeY * 0.6, -0.35);
        camera.lookAt(lookTr.x * 0.55 + state.playerX * 0.3 + Math.sin(state.spinAngle) * 14, lookTr.y * 0.55 + 1.0, -40);
        camera.rotation.z += (trackOrigin.bank * 0.55 - state.steer * 0.04);
      }
    }

    // 8. Update HUD, Gauges, Steering Wheel Visual, Cockpit & Audio
    const curLap = Math.min(TOTAL_LAPS, 1 + Math.floor(state.worldDist / LAP_DIST_M));
    hudPos.textContent = ordinal(state.rank);
    if (hudLap) hudLap.textContent = `${curLap}/${TOTAL_LAPS}`;
    hudDist.textContent = state.deathRace ? `OPEN WORLD` : `${Math.max(0, (RACE_DIST_M - state.worldDist) / 1609.344).toFixed(2)} mi`;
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
    if (state.deathRace) {
      try {
        const rCanvas = (state.camMode === 1 && cockpitCanvas && cockpitCtx) ? cockpitCanvas : lensCanvas;
        const rCtx = (state.camMode === 1 && cockpitCanvas && cockpitCtx) ? cockpitCtx : lensCtx;
        const rr = Math.min(54, Math.max(40, Math.round(Math.min(rCanvas.width, rCanvas.height) * 0.075)));
        renderOpenWorldRadar(rCtx, rCanvas.width - rr - 18, 86 + rr, rr);
      } catch (_) {}
    }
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
    state.camMode = Math.max(0, Math.min(2, Number(mode) || 0));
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
    voiceClips: Object.keys(VOICE_CLIPS).length,
    rivalsCount: rivals.length,
    owPos: [Math.round(state.owX), Math.round(state.owZ)],
    owRadius: OW_RADIUS,
    cameraFar: camera.far,
    tokyoOceanVisible: tokyoOceanMesh.visible
  });

  selectCourse(0, true);
  syncCamVisibility();
  requestAnimationFrame(tick);
})();
