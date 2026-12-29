const CACHE_NAME = 'apex-velocity-v11-6-clean-fury-diverse-tracks';
const ASSETS = [
  './',
  './index.html',
  './game.js?v=11.5',
  './three_with_gltf.min.js?v=10.0',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './assets/textures/tex_tokyo_tower.jpg',
  './assets/textures/tex_tokyo_tower_normal.jpg',
  './assets/textures/tex_tokyo_office.jpg',
  './assets/textures/tex_tokyo_office_normal.jpg',
  './assets/textures/tex_gp_paddock.jpg',
  './assets/textures/tex_gp_paddock_normal.jpg',
  './assets/textures/tex_gp_grandstand.jpg',
  './assets/textures/tex_gp_grandstand_normal.jpg',
  './assets/textures/tex_alpine_chalet.jpg',
  './assets/textures/tex_alpine_chalet_normal.jpg',
  './assets/textures/tex_alpine_cliff.jpg',
  './assets/textures/tex_alpine_cliff_normal.jpg',
  './assets/textures/tex_macau_colonial.jpg',
  './assets/textures/tex_macau_colonial_normal.jpg',
  './assets/textures/tex_macau_highrise.jpg',
  './assets/textures/tex_macau_highrise_normal.jpg',
  './assets/textures/tex_macau_stone_wall.jpg',
  './assets/textures/tex_macau_stone_wall_normal.jpg',
  './assets/hero_car.jpg',
  './assets/cockpit_interior.png',
  './assets/cockpit_interior_nowheel.png',
  './assets/wheel_big_death.png',
  './assets/cockpit_death.png',
  './assets/steering_wheel_ui.png',
  './assets/car_player.png',
  './assets/car_rival_blue.png',
  './assets/car_rival_white.png',
  './assets/car_rival_orange.png',
  './assets/car_rival_green.png',
  './assets/car_death_player.png',
  './assets/car_raider_1.png',
  './assets/car_raider_2.png',
  './assets/car_raider_3.png',
  './assets/car_raider_4.png',
  './assets/sky_alpine.jpg',
  './assets/sky_gp.jpg',
  './assets/sky_tokyo.jpg',
  './assets/sky_wasteland.jpg',
  './assets/sky_susten_pass.jpg',
  './assets/sky_macau_golden.jpg',
  './assets/textures/tex_macau_armco.jpg',
  './assets/textures/tex_macau_armco_normal.jpg',
  './assets/textures/tex_susten_granite_cliff.jpg',
  './assets/textures/tex_susten_granite_cliff_normal.jpg',
  './assets/terrain_alpine.jpg',
  './assets/terrain_desert.jpg',
  './assets/cloud_cumulus_real.png',
  './assets/cloud_wispy_cirrus.png',
  './assets/cloud_altocumulus_puff.png',
  './assets/tex_volcanic_asphalt_nrm.jpg',
  './assets/tex_volcanic_asphalt.jpg',
  './assets/tex_concrete_ruin_nrm.jpg',
  './assets/tex_concrete_ruin.jpg',
  './assets/tex_armored_steel_nrm.jpg',
  './assets/tex_armored_steel.jpg',
  './assets/asphalt_real.jpg',
  './assets/tree_pine_1.png',
  './assets/tree_pine_2.png',
  './assets/tree_pine_3.png',
  './assets/spectators_roadside.png',
  './assets/spectators_crowd.jpg',
  './assets/skyscraper_glass.jpg',
  './assets/fire_explosion.png',
  './assets/smoke_cloud.png',
  './assets/carbon_weave.jpg',
  './assets/skins/race_0.jpg',
  './assets/skins/race_1.jpg',
  './assets/skins/race_2.jpg',
  './assets/skins/race_3.jpg',
  './assets/skins/race_4.jpg',
  './assets/skins/race_5.jpg',
  './assets/skins/race_6.jpg',
  './assets/skins/race_7.jpg',
  './assets/skins/race_8.jpg',
  './assets/skins/fury_0.jpg',
  './assets/skins/fury_1.jpg',
  './assets/skins/fury_2.jpg',
  './assets/skins/fury_3.jpg',
  './assets/skins/fury_4.jpg',
  './audio/comm_start.mp3',
  './audio/comm_apex_210.mp3',
  './audio/comm_slipstream.mp3',
  './audio/comm_two_wide.mp3',
  './audio/comm_box_stay.mp3',
  './audio/comm_halfway.mp3',
  './audio/comm_fury_guns.mp3',
  './audio/comm_fury_missile.mp3',
  './audio/comm_fury_ram.mp3',
  './audio/comm_overtake.mp3',
  './audio/comm_nitro.mp3',
  './audio/comm_lead.mp3',
  './audio/comm_radio.mp3',
  './audio/comm_close.mp3',
  './audio/comm_crash.mp3',
  './audio/comm_spinout.mp3',
  './audio/comm_fog.mp3',
  './audio/comm_castle.mp3',
  './audio/comm_lap_final.mp3',
  './audio/comm_pit_tire.mp3'
  ,'./assets/textures/tex_macau_casino_hotel.jpg',
  './assets/textures/tex_macau_casino_hotel_normal.jpg',
  './assets/textures/tex_macau_shophouse_pastel.jpg',
  './assets/textures/tex_macau_shophouse_pastel_normal.jpg',
  './assets/textures/tex_tokyo_shibuya_neon.jpg',
  './assets/textures/tex_tokyo_shibuya_neon_normal.jpg',
  './assets/textures/tex_gp_hospitality_glass.jpg',
  './assets/textures/tex_gp_hospitality_glass_normal.jpg',
  './assets/textures/tex_alpine_timber_barn.jpg',
  './assets/textures/tex_alpine_timber_barn_normal.jpg',
  './assets/textures/tex_alpine_dark_slate.jpg',
  './assets/textures/tex_alpine_dark_slate_normal.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => Promise.allSettled(ASSETS.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  const isCode = e.request.mode === 'navigate' || url.endsWith('.html') || url.includes('.js') || url.endsWith('.webmanifest');
  if (isCode) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(e.request))
    );
  } else {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
  }
});
