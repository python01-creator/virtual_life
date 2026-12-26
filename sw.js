const CACHE='life-hq-pixel-memory-screen-v301';
const APP_FILES=['./features/life-map.js?v=pixel-memory-screen-v301','./features/life-map.css?v=pixel-memory-screen-v301','./features/living.js?v=mongle-care-v298','./features/living.css?v=mongle-care-v298','./features/polish.css?v=furniture-hints-v299','./features/room-mood.js?v=soft-light-dock-v296','./features/room-mood.css?v=soft-light-dock-v296','./features/mobile-view.css?v=mobile-v281','./features/motion.css?v=motion-v280','./features/language-study.js?v=language-study-v259','./features/language-study.css?v=language-study-v259','./features/work-time.css?v=attendance-polish-v255','./features/line1-data.js?v=line1-eta-v279','./features/line1-eta.js?v=display-v290','./features/commute.js?v=display-v290','./features/radio-directory.js?v=radio-search-v251','./features/radio-player.js?v=language-study-v259','./features/window-swap.js?v=world-window-v249','./features/day-refresh.js?v=hq-radio-v247','./features/server-calendar.js?v=rhythm-v286','./features/ocean.js?v=sand-path-v224','./assets/avatar-cute-study.webp','./assets/avatar-boy-study.webp','./assets/avatar-boy-balanced-stand.webp','./assets/avatar-boy-balanced-sit.webp','./assets/avatar-boy-balanced-lie.webp','./assets/pochacco.webp','./features/player-profile.js?v=profile-nameplate-v165','./features/plant-art.js?v=plant-shelf-20261107','./features/room-viewport.js?v=rhythm-v286','./features/keyboard-navigation.js?v=furniture-hints-v299','./features/kitchen.js?v=furniture-input-v183','./features/interior-catalog.js?v=mongle-care-v298','./features/room-motion.js?v=presence-v292','./features/journey-diary.js?v=screen-cleanup-20261023','./features/diary-durable.js?v=recap-v287','./','./config.js?v=approval-v180','./cloud.js?v=display-v290','./enhancements.js?v=13','./icon.svg','./manifest.webmanifest','./assets/app-icon-180.png','./assets/app-icon-192.png','./assets/app-icon-512.png',
 './assets/avatar-modern.png','./assets/mongle-hd.webp','./assets/mongle-chin-rest.webp','./assets/avatar-cute-stand.webp','./assets/avatar-cute-sit.webp','./assets/avatar-cute-lie.webp',
 './features/room-core.js?v=mongle-care-v298','./features/mobile-joystick.js?v=cover-screen-20261101','./features/calendar.js?v=dated-tasks-v169','./features/legacy-core.js?v=portrait-floor-v170','./features/room-places.js?v=weekend-rest-guard-20261101','./features/work-time.js?v=recap-v287','./features/navigation.js?v=stable-boot-20261024','./features/wall-switch.js?v=20261019','./features/object-navigation.js?v=focus-only-20261102','./features/todo-furniture.js?v=note-size-20261021','./features/character-controls.js?v=visible-switch-v295','./features/avatar-radial.js?v=motion-v280','./features/popup-layout.js?v=20261019','./features/dialog-dismiss.js?v=20261019','./features/today-room.js?v=soft-light-dock-v296','./features/walk-ui.js?v=20261019','./features/family-albums.js?v=portrait-floor-v170','./features/plant.js?v=plant-shelf-20261107','./features/memory-room.js?v=walk-speed-v262','./features/memory-popup.js?v=memory-letter-v261','./features/photo-drive.js?v=frame-drive-v221','./features/study-core.js?v=20261019','./features/study.js?v=study-history-20261102','./features/room-furniture.js?v=award-size-20261026','./features/writing-furniture.js?v=notion-quick-memo-20261101','./features/notion-monitor.js?v=hq-radio-v247','./features/writing-popup.js?v=20261019','./features/room-layout.js?v=pixel-life-map-v300','./features/growth.js?v=20261019'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(APP_FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('life-hq-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;event.respondWith(fetch(event.request,event.request.mode==='navigate'?{cache:'no-cache'}:undefined).then(response=>{if(response.ok){const clone=response.clone();caches.open(CACHE).then(c=>c.put(event.request,clone));}return response;}).catch(()=>caches.match(event.request).then(r=>r||(event.request.mode==='navigate'?caches.match('./'):Response.error()))));});

















