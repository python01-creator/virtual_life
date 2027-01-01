/* ROOM_MOTION_AND_TOUCH_V1 */
(()=>{
 const wrap=document.querySelector('.canvas-wrap');
 const layer=document.createElement('canvas');layer.id='room-actors';layer.width=960;layer.height=650;layer.setAttribute('aria-hidden','true');wrap.append(layer);const ac=layer.getContext('2d');let human=null,pet=null;
 // Match the display density without changing room coordinates or hit targets.
 const worldWidth = 960;
 const worldHeight = 650;
 let resolutionDirty = true;
 let previousDpr = 0, previousDepth = -1;
 new ResizeObserver(() => { resolutionDirty = true; }).observe(wrap);

 function syncResolution() {
  const dpr = window.devicePixelRatio || 1;
  if (!resolutionDirty && dpr === previousDpr && portraitFloorDepth === previousDepth) return;
  const bounds = roomWorldBounds();
  if (!bounds.width || !bounds.height) return;
  resolutionDirty = false;
  previousDpr = dpr;
  previousDepth = portraitFloorDepth;
  // Limit the two animated surfaces to a combined five million backing pixels.
  const scale = Math.min(2, bounds.width * dpr / worldWidth, bounds.height * dpr / worldHeight, Math.sqrt(2500000/(worldWidth*(worldHeight+portraitFloorDepth))));
  const width = Math.max(1, Math.round(worldWidth * scale));
  const height = Math.max(1, Math.round(worldHeight * scale));
  const extendedHeight = Math.max(1, Math.round((worldHeight+portraitFloorDepth) * scale));
  for (const surface of [canvas, layer]) {
   if (surface.width !== width) surface.width = width;
   if (surface.height !== extendedHeight) surface.height = extendedHeight;
  }
  ctx.setTransform(width / worldWidth, 0, 0, height / worldHeight, 0, 0);
  ac.setTransform(width / worldWidth, 0, 0, height / worldHeight, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ac.imageSmoothingQuality = 'high';
 }
 // Leafbean is drawn from geometry, with no image dependency.
 function leafbean(x,y,time,direction=0,asleep=false){
  const t=reducedMotion.matches?0:time;
  const step=direction?Math.sin(t/93):0,breath=Math.sin(t/720);
  const oval=(x,y,w,h,color,angle=0)=>{
   ac.fillStyle=color;ac.beginPath();ac.ellipse(x,y,w,h,angle,0,Math.PI*2);ac.fill();
  };
  ac.save();ac.translate(x,y);
  if(direction<0)ac.scale(-1,1);
  if(asleep)ac.scale(.84,.74);
  oval(0,0,15,3,'#44372629');
  ac.translate(0,-Math.abs(step)*3);
  if(!asleep){
   oval(-6,-2+step*2,4,2,'#d98646');oval(6,-2-step*2,4,2,'#d98646');
  }
  ac.translate(0,-15+breath*.65);
  oval(-14,4,9,4,'#267476',.47+step*.15);
  oval(-15,7,7,3,'#56a89e',.04);
  const coat=ac.createRadialGradient(-5,-10,1,0,0,20);
  coat.addColorStop(0,'#9be7c8');coat.addColorStop(.65,'#48b0a2');coat.addColorStop(1,'#226b72');
  oval(0,0,16,16,coat);
  oval(2,6,11,9,'#fff2ce');
  oval(-5,-18,7,3,'#498a4d',.6+breath*.08);
  oval(4,-19,6,3,'#b4d76a',-.85+step*.14);
  oval(-12,5,5,8,'#298486',-.58+step*.25);
  oval(-12,3,3,5,'#64c3ae',-.58+step*.25);
  ac.translate(direction?4:0,0);
  for(const side of [-1,1]){
   const eye=side*6;
   oval(eye,-3,2,asleep||t%4600>4450?.55:2.6,'#28383c');
   if(!asleep&&t%4600<=4450)oval(eye-.45,-4,.7,.7,'white');
   oval(side*9,1,2.5,1.4,'#f6b38e');
  }
  oval(0,0,3.3,2.2,'#ed9140');oval(0,-.6,3.1,1.3,'#ffc65f');
  ac.restore();
 }
 function mongleCharm(x,y){
  ac.save();ac.translate(x,y);ac.fillStyle='#486784';
  ac.beginPath();ac.moveTo(-6,-3);ac.lineTo(6,-3);ac.lineTo(0,5);ac.closePath();ac.fill();
  ac.fillStyle='#ffdc81';ac.beginPath();ac.arc(0,0,2.2,0,Math.PI*2);ac.fill();
  ac.fillStyle='#fff4ce';ac.fillRect(-.8,-1.3,1.1,1.1);ac.restore();
 }
 const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
 let companion = null;
 let leafbeanRestPosition = null;
 const companionOffsets = [[42, 8], [-42, 8], [0, 48], [42, 48], [-42, 48], [42, -36], [-42, -36], [0, -48]];

 const bedtimeWalks = new Map();
 function drawBedtimePet(key, image, start, destination, time){
  let walk=bedtimeWalks.get(key);
  if(!walk||walk.destination.x!==destination.x||walk.destination.y!==destination.y){
   const distance=Math.hypot(destination.x-start.x,destination.y-start.y);
   walk={start:{x:start.x,y:start.y},destination,time,duration:Math.max(350,distance*11)};
   bedtimeWalks.set(key,walk);
  }
  const progress=reducedMotion.matches?1:Math.min(1,(time-walk.time)/walk.duration);
  if(progress===1)return false;
  const {x,y}=walk.start;
  const row=destination.x<x?2:1;
  const frame=Math.floor((time-walk.time)/135)%8;
  ac.imageSmoothingEnabled=true;
  if(!image){
   leafbean(x+(destination.x-x)*progress,y+(destination.y-y)*progress,time,row===2?-1:1);
   return true;
  }
  ac.drawImage(image,frame*192,row*208,192,208,
   x+(destination.x-x)*progress-25,y+(destination.y-y)*progress-45,50,54);
  return true;
 }

 function drawLeafbean(t, poses) {
  if (!human) return;
  if (poses.hideLeafbean) return;
  if (poses.leafbean) {
   const start=leafbeanRestPosition || (companion?.scene==='bedroom'?companion:{x:human.x+44,y:human.y+42});
   if(!poses.mongle)leafbeanRestPosition=poses.leafbean;
   if(poses.mongle&&drawBedtimePet('leafbean',null,start,poses.leafbean,t))return;
   leafbean(poses.leafbean.x,poses.leafbean.y,t,0,true);
   return;
  }
  leafbeanRestPosition=null;
  const scene = window.lifeInterior?.roomKey?.() || roomPrefs.activeSpace;
  let target;
  for (const [offsetX, offsetY] of companionOffsets) {
   const x = human.x + offsetX;
   const y = human.y + offsetY;
   if (x >= 82 && x <= 870 && y >= 203 && y <= roomWalkBottom()-2 && !blocked(x, y)) {
    target = { x, y };
    break;
   }
  }
  // An interaction can put the avatar inside furniture. Keep the last floor position
  // in this room when there is no clear space immediately beside the avatar.
  target ??= companion?.scene === scene ? companion : {
   x: Math.max(82, Math.min(870, human.x + 42)),
   y: Math.max(203, Math.min(roomWalkBottom()-2, human.y + 8))
  };
  if (!companion || companion.scene !== scene || Math.hypot(target.x - companion.x, target.y - companion.y) > 240) {
   companion = { ...target, scene, time: t };
  }
  const dx = target.x - companion.x;
  const dy = target.y - companion.y;
  const distance = Math.hypot(dx, dy);
  const step = Math.min(distance, Math.min(48, Math.max(0, t - companion.time)) * .16);
  companion.time = t;
  let row = 0;
  if (distance > 2 && step > 0) {
   const x = companion.x + dx / distance * step;
   const y = companion.y + dy / distance * step;
   if (!blocked(x, y)) {
    Object.assign(companion, { x, y });
    row = dx < 0 ? 2 : 1;
   } else {
    Object.assign(companion, target);
   }
  }
  leafbean(companion.x,companion.y,t,row===2?-1:row);
 }
 const mongleTiming = [
  [1], // Use one stable pose for idle.
  [105, 105, 105, 105, 105, 105, 105, 105],
  [105, 105, 105, 105, 105, 105, 105, 105],
  [140, 140, 140, 280],
  [140, 140, 140, 140, 280]
 ];
 let mongleAnimationRow = -1;
 let mongleAnimationStart = 0;
 let mongleScene;
 let mongleSpeed = 0;
 let mongleFacing = 1;
 let followTarget = null;
 let nextFollowCheck = 0;
 const trail = [];
 const followOffsets = [[-48, 25], [-52, 0], [0, 48], [48, 27], [0, -48]];

 function floorPoint(x, y) {
  return x >= 85 && x <= 870 && y >= 200 && y <= roomWalkBottom()-5 && !blocked(x, y);
 }

 function canReach(point) {
  const dx = point.x - mongle.x;
  const dy = point.y - mongle.y;
  const segments = Math.ceil(Math.hypot(dx, dy) / 10);
  for (let step = 1; step <= segments; step++) {
   if (!floorPoint(mongle.x + dx * step / segments, mongle.y + dy * step / segments)) return false;
  }
  return floorPoint(point.x, point.y);
 }

 function updateMongle(dt, time) {
  const scene = window.lifeInterior?.roomKey?.() || roomPrefs.activeSpace;
  if (scene !== mongleScene) {
   mongleScene = scene;
   trail.length = 0;
   followTarget = null;
   mongleSpeed = 0;
   nextFollowCheck = 0;
  }
  const canFollow = !wrap.closest(".living-with-pet") && !window.lifeBedroomPetResting && Date.now() >= mongle.until &&
   posture === 'stand' && lifePage === 'room' && !roomEditing && !document.querySelector('dialog[open]');
  if (!canFollow) {
   mongleSpeed = 0;
   followTarget = null;
   nextFollowCheck = 0;
   trail.length = 0;
   if (Date.now() >= mongle.until) mongle.row = 0;
   return;
  }
  const last = trail.at(-1);
  if (!last || Math.hypot(player.x - last.x, player.y - last.y) >= 16) {
   trail.push({ x: player.x, y: player.y });
   if (trail.length > 24) trail.shift();
  }
  if (time >= nextFollowCheck) {
   nextFollowCheck = time + 120;
   const distanceToPlayer = Math.hypot(player.x - mongle.x, player.y - mongle.y);
   followTarget = null;
   if (distanceToPlayer > (mongleSpeed > 5 ? 45 : 62)) {
    const candidates = followOffsets.map(([x, y]) => ({ x: player.x + x, y: player.y + y }));
    followTarget = candidates.find(canReach);
    // If a corner blocks the direct route, follow the avatar's recent steps around it.
    followTarget ??= trail.findLast(point =>
     Math.hypot(point.x - player.x, point.y - player.y) >= 42 &&
     Math.hypot(point.x - mongle.x, point.y - mongle.y) >= 9 &&
     canReach(point)
    );
   }
  }
  const dx = (followTarget?.x ?? mongle.x) - mongle.x;
  const dy = (followTarget?.y ?? mongle.y) - mongle.y;
  const distance = Math.hypot(dx, dy);
  const desiredSpeed = Math.min(224, distance * 5);
  mongleSpeed += (desiredSpeed - mongleSpeed) * Math.min(1, dt * 9);
  const step = Math.min(distance, mongleSpeed * dt);
  mongle.row = 0;
  if (step < .12) return;
  const x = mongle.x + dx / distance * step;
  const y = mongle.y + dy / distance * step;
  if (!floorPoint(x, y)) {
   followTarget = null;
   nextFollowCheck = 0;
   mongleSpeed = 0;
   return;
  }
  if (Math.abs(dx) > 4) mongleFacing = dx > 0 ? 1 : 2;
  Object.assign(mongle, { x, y, row: mongleFacing });
 }

 const mongleRestImage = new Image();
 mongleRestImage.src = './assets/mongle-chin-rest.webp';

 let petStill=0,lastPetX,lastPetY;
 function drawMongleSprite(time, guest) {
  if (!pet || !mongleImage.complete || !mongleImage.naturalWidth) return;
  if (guest&&drawBedtimePet('mongle',mongleImage,mongle,guest,time))return;
  const free=!guest&&!mongle.row&&Date.now()>=mongle.until&&!window.lifeBedroomPetResting;
  if(!free||lastPetX!==mongle.x||lastPetY!==mongle.y)petStill=time;
  lastPetX=mongle.x;lastPetY=mongle.y;
  const quiet=(time-petStill)%72000;
  const nap=free&&((window.lifeStudyFocusActive&&posture==='study-chair')||(!reducedMotion.matches&&quiet>42000&&quiet<60000));
  if(free&&!nap&&!reducedMotion.matches&&quiet>60500&&quiet<62800){
   ac.save();ac.font='bold 16px system-ui';ac.fillStyle='#bf6070';
   ac.fillText('♥',mongle.x+14,mongle.y-43-(quiet-60500)/150);ac.restore();
  }
  if ((nap || guest || window.lifeBedroomPetResting) && mongleRestImage.naturalWidth) {
   const {x,y} = guest || mongle;
   const width = 54;
   const height = width * mongleRestImage.naturalHeight / mongleRestImage.naturalWidth;
   ac.imageSmoothingEnabled = true;
   const rise=nap&&!reducedMotion.matches?Math.sin(time/670)*1.2:0;
   ac.drawImage(mongleRestImage, x-width/2, y+(guest?0:9)-height-rise, width,height+rise);
   if(nap&&!reducedMotion.matches){
    ac.save();
    ac.font='bold 13px system-ui';
    ac.fillStyle='#5d493c';
    for(let i=0;i<2;i++){
     const f=(time/3300+i*.5)%1;
     ac.globalAlpha=Math.sin(Math.PI*f);
     ac.fillText('z',x+14+11*f,y-height+6-24*f);
    }
    ac.restore();
   }
   return;
  }
  const row = mongleTiming[mongle.row] ? mongle.row : 0;
  const timings = mongleTiming[row];
  if (row !== mongleAnimationRow) {
   mongleAnimationRow = row;
   mongleAnimationStart = time;
  }
  const duration = timings.reduce((sum, value) => sum + value, 0);
  const elapsed = Math.max(0, time - mongleAnimationStart);
  let remaining = row >= 3 ? Math.min(elapsed, duration - 1) : elapsed % duration;
  let frame = 0;
  while (!reducedMotion.matches && remaining >= timings[frame]) {
   remaining -= timings[frame++];
  }
  ac.imageSmoothingEnabled = true;
  // Keep the paws fixed while a subtle breathing motion lifts the body.
  const breath = row === 0 && !reducedMotion.matches
   ? (1 - Math.cos(elapsed * 2 * Math.PI / 4200)) * .3
   : 0;
  ac.drawImage(mongleImage, frame * 192, row * 208, 192, 208,
   mongle.x - 25, mongle.y - 43 - breath, 50, 54 + breath);
  if(row===0)mongleCharm(mongle.x,mongle.y-13-breath);
 }
 // Keep sprites above both canvas furniture and SVG furniture, without taking taps.
 drawModernAvatar=(x,y,t,scale=1)=>{human={x,y,t,scale};};drawMongle=t=>{pet={t};};
 let previousPose;
 let stride=0;
 let idleStart=0, greeting=-Infinity;
 document.addEventListener('click',event=>{
  if(event.target.closest?.('.avatar-interaction')&&!reducedMotion.matches)greeting=performance.now();
 },true);
 for(const event of ['pointerdown','keydown','visibilitychange'])document.addEventListener(event,()=>{idleStart=0;},true);
 function quietActivity(elapsed){
  if(elapsed<16000)return null;
  const age=(elapsed-16000)%30000;
  if(age>6200)return null;
  const reading=Math.floor((elapsed-16000)/30000)%2===0;
  return {reading,amount:Math.min(1,age/600,(6200-age)/600),age};
 }
 function drawIdle(img,x,y,w,h,t){
  const elapsed=t-idleStart;
  const activity=quietActivity(elapsed);
  const calm=activity&&!wrap.closest('.room-wrap')?.dataset.activity&&!document.hidden&&!window.lifeStudyFocusActive&&!document.querySelector('dialog[open],.work-active,.room-wrap.focus-on,.avatar-radial:not([hidden])');
  const read=calm&&activity.reading?activity.amount:0;
  const stretch=calm&&!activity.reading?activity.amount:0;
  const breath=(1-Math.cos(elapsed*2*Math.PI/3850))/2;
  const look=Math.max(0,Math.sin(((elapsed%11200)-9000)*Math.PI/1850))*(elapsed%11200>9000?1:0);
  const progress=Math.max(0,Math.min(1,(t-greeting)/520));
  const hop=Math.sin(progress*Math.PI);
  ac.save();
  ac.translate(x,y-h*.075*hop);
  ac.rotate(.046*look-.032*hop+stretch*.09*Math.sin(elapsed/1100)+read*.028);
  const height=h*(1+.016*breath+.02*hop+.05*stretch-.018*read);
  ac.drawImage(img,-w/2,-height,w,height);
  if(read){
   ac.globalAlpha=read;
   ac.translate(0,-h*(.23+.11*read));
   ac.scale(w*.28,h*.127);
   for(const side of [-1,1]){
    ac.save();ac.scale(side,1);
    ac.fillStyle='#426653';ac.fillRect(0,-.85,1.02,1.22);
    ac.fillStyle='#fff3d7';ac.beginPath();ac.moveTo(0,-.71);
    ac.quadraticCurveTo(.42,-1.08,.94,-.94);ac.lineTo(.94,.16);
    ac.quadraticCurveTo(.4,.04,0,.28);ac.fill();
    ac.fillStyle='#baab8d';
    for(let j=0;j<3;j++)ac.fillRect(.19,-.61+j*.22,.58,.045);
    ac.restore();
   }
   const turn=Math.cos(Math.min(1,Math.max(0,(activity.age-2800)/760))*Math.PI);
   if(Math.abs(turn)<1){ac.fillStyle='#e1cda5';ac.fillRect(0,-.75,.88*turn,.97);}
  }
  ac.restore();
 }
 function walkingPhase(x,y,time){
  const previous=previousPose;
  previousPose={x,y,time};
  const distance=previous&&time-previous.time<100?Math.hypot(x-previous.x,y-previous.y):0;
  if(posture!=='stand'||distance<.1||distance>20){
   stride=0;
   return null;
  }
  stride=(stride+distance/90)%1;
  return stride*Math.PI*2;
 }
 function drawWalkingAvatar(img,x,y,w,h,phase){
  const sourceWidth=img.naturalWidth,sourceHeight=img.naturalHeight;
  const split=Math.round(sourceHeight*.82);
  const torsoHeight=h*split/sourceHeight;
  const legHeight=h-torsoHeight;
  const bob=Math.abs(Math.sin(phase))*h*.014;
  const half=Math.floor(sourceWidth/2);
  for(const side of [0,1]){
   const step=phase+side*Math.PI;
   const lift=Math.max(0,Math.sin(step))*h*.055;
   const swing=Math.cos(step)*w*.045;
   const sx=side?half:0;
   const sw=side?sourceWidth-half:half;
   const dx=side?x:x-w/2;
   ac.drawImage(img,sx,split-2,sw,sourceHeight-split+2,
    dx+swing,y-legHeight-lift-1,w/2,legHeight+1);
  }
  ac.drawImage(img,0,0,sourceWidth,split,x-w/2,y-h-bob,w,torsoHeight+bob);
 }
 function sleepProgress(ms,reduce){
  const ease=(delay,length)=>{
   const v=reduce?1:Math.max(0,Math.min(1,(ms-delay)/length));
   return v*v*(3-2*v);
  };
  return {sit:ease(0,340),lie:ease(340,500),cover:ease(700,460)};
 }
 function drawTuckedIn(pose,t){
  const img=currentAvatarFrame(2);
  if(!img.complete||!img.naturalWidth)return false;
  const {x,y,w,h,entry}=pose;
  const {sit,lie,cover}=sleepProgress(pose.elapsed??(entry?t-entry.start:1200),reducedMotion.matches);
  const breath=reducedMotion.matches?0:Math.sin(t*Math.PI*2/4800)*.65*cover;
  const side=entry&&entry.x>x+w/2?1:-1;
  const edgeX=x+(side>0?w-13:13),edgeY=y+h*.51;
  const mix=(a,b,u)=>a+(b-a)*u;
  ac.save();
  ac.imageSmoothingEnabled=true;
  if(entry&&lie<.48){
   const seated=currentAvatarFrame(sit<.52?0:1);
   if(seated.complete&&seated.naturalWidth){
    const height=sit<.52?65:51,width=height*seated.naturalWidth/seated.naturalHeight;
    ac.save();
    ac.translate(mix(mix(entry.x,edgeX,sit),x+w*.5,lie),mix(mix(entry.y,edgeY,sit),y+55,lie)-5*Math.sin(sit*Math.PI));
    ac.rotate(-side*lie*.88);
    // Swap poses at the roll, keeping only one face visible.
    ac.drawImage(seated,-width/2,-height,width,height);
    ac.restore();
   }
  }
  if(lie>=.48){
   ac.translate(x,y);ac.scale(w/120,h/152);
   ac.globalAlpha=1;
   const cx=mix(side>0?95:25,47,lie);
   const cy=mix(51,43,lie)+breath*.35;
   const height=43,width=height*img.naturalWidth/img.naturalHeight;
   ac.fillStyle='#63513930';ac.beginPath();ac.ellipse(cx,cy+14,width*.52,10,0,0,Math.PI*2);ac.fill();
   // Keep the original curled pose intact, including the cheek and resting hand.
   ac.drawImage(img,cx-width/2,cy-height/2,width,height);
   const top=69-11*cover+breath;
   const quilt=ac.createLinearGradient(0,top-8,0,100);
   quilt.addColorStop(0,'#d7dfc9');quilt.addColorStop(.45,'#b1bfa4');quilt.addColorStop(1,'#a4b19a');
   const seam=()=>{
    ac.moveTo(6,53);ac.bezierCurveTo(26,52,37,top+13,56,top);
    ac.bezierCurveTo(72,top-13,95,52,114,53);
   };
   ac.fillStyle=quilt;ac.beginPath();seam();ac.lineTo(114,101);ac.lineTo(6,101);ac.closePath();ac.fill();
   ac.strokeStyle='#94a289';ac.lineWidth=1.1;
   for(const row of [76,93]){
    ac.beginPath();ac.moveTo(11,row);ac.quadraticCurveTo(58,row-5+breath,109,row);ac.stroke();
   }
   ac.beginPath();seam();ac.strokeStyle='#e2e8d4';ac.lineWidth=4;ac.stroke();
  }
  ac.restore();
  return true;
 }
 let petDrawn=false;
 function petPresent(){return petDrawn&&!!mongleImage.naturalWidth&&!window.lifeBedroomPetResting&&!roomPrefs.mongleStaysInBedroom;}
 function petVisible(){
  if(!petPresent())return false;
  const world=layer.getBoundingClientRect(),view=wrap.closest('.room-viewport')?.getBoundingClientRect();
  if(!view||!world.width)return false;
  const x=world.left+mongle.x*world.width/worldWidth;
  const y=world.top+(mongle.y-20)*world.height/(worldHeight+portraitFloorDepth);
  return x>=view.left+10&&x<=view.right-10&&y>=view.top+10&&y<=view.bottom-10;
 }
 window.lifeRoomActors={petPresent,petVisible,resize(){resolutionDirty=true;},begin(){window.lifeFollowRoom?.();syncResolution();human=pet=null;ac.clearRect(0,0,960,650+portraitFloorDepth);},end(t){
  petDrawn=!!pet;
  const petPoses=window.lifeBedroomPetPoses?.() || {};
  if(!petPoses.mongle)bedtimeWalks.clear();
  if(!human)previousPose=null;
  const sleepPose=window.lifeBedSleepPose?.()??(reducedMotion.matches?null:window.lifeBedWakePose?.(t));
  if(human&&sleepPose&&drawTuckedIn(sleepPose,t)){
   drawMongleSprite(t, petPoses.mongle);
   drawLeafbean(t, petPoses);
   return;
  }
  drawMongleSprite(t, petPoses.mongle);
  drawLeafbean(t, petPoses);
  if(human){const {x,y,scale}=human,phase=walkingPhase(player.x,player.y,t),seated=posture==='study-chair'||posture==='chair'||posture==='sit'||posture==='desk',lying=posture==='lie',img=currentAvatarFrame(lying?2:seated?1:0);if(img.complete&&img.naturalWidth){const bob=reducedMotion.matches?0:Math.sin(t/1000)*.45,h=(lying?40:seated?51:65)*scale,w=h*img.naturalWidth/img.naturalHeight;ac.fillStyle='#6c574124';ac.beginPath();ac.ellipse(x,y+2,w*.34,4*scale,0,0,Math.PI*2);ac.fill();const action=window.lifeKitchenAction;
  const elapsed=action?t-action.start:0;
  const idle=phase===null&&posture==='stand'&&window.lifeInterior?.scene()!=='office'&&!reducedMotion.matches;
  if(!idle||!idleStart)idleStart=t;
  if(!reducedMotion.matches&&action&&elapsed>=0&&elapsed<820&&player.x===action.x&&player.y===action.y&&posture==='stand'){
   const progress=elapsed/820;
   const phase=Math.min(1,progress/.34,(1-progress)/.28);
   const reach=phase*phase*(3-2*phase);
   const sway=action.kind==='counter'?Math.sin(progress*Math.PI*6)*reach:reach;
   ac.save();
   ac.translate(x,y);
   ac.rotate(sway*.045);
   ac.drawImage(img,-w/2,-h-2*reach,w,h);
   // Animate the sprite's existing hand and sleeve, anchored at the shoulder.
   const male=img.src.includes('avatar-boy-');
   const handY=male ? .67 : .66;
   const shoulderX=w*(male ? .27 : .24),shoulderY=h*(male ? .61 : .60);
   const left=-w/2,top=-h-2*reach;
   const drawPatch=(sx,sy,sw,sh,dx,dy,dw,dh)=>{
    ac.drawImage(img,sx*img.naturalWidth,sy*img.naturalHeight,
     sw*img.naturalWidth,sh*img.naturalHeight,dx,dy,dw,dh);
   };
   ac.globalAlpha=Math.min(1,reach*4);
   drawPatch(.63,handY-.065,.09,.12,left+w*.52,top+h*(handY-.065),w*.105,h*.12);
   ac.save();
   ac.translate(left+shoulderX+w*.5,top+shoulderY);
   ac.rotate(reach*(['fridge','door'].includes(action.kind)?2.42:1.35)+sway*.08);
   ac.beginPath();
   ac.ellipse(-w*.107,h*.043,w*.12,h*.061,-.2,0,Math.PI*2);
   ac.clip();
   drawPatch(.52,handY-.075,.23,.15,-w*.22,-h*.035,w*.23,h*.15);
   ac.restore();
   ac.restore();
  }else if(seated&&window.lifeSeatMotion&&!reducedMotion.matches&&t-window.lifeSeatMotion.start<240){
   const {start,dx,dy}=window.lifeSeatMotion;
   const u=Math.max(0,(t-start)/240),ease=u*u*(3-2*u);
   const px=x+dx*(1-ease),py=y+dy*(1-ease);
   const frame=u<.48?currentAvatarFrame(0):img;
   const height=h+(14*(1-ease)-3*Math.sin(Math.PI*u))*scale;
   const width=height*frame.naturalWidth/(frame.naturalHeight||1);
   ac.save();
   ac.translate(px,py);
   ac.rotate(-.09*Math.sin(Math.PI*u));
   ac.drawImage(frame,-width/2,-height,width,height);
   ac.restore();
  }else if(posture==='study-chair'&&window.lifeStudyFocusActive&&!reducedMotion.matches){
   const writing=Math.sin(t/115)*.35;
   ac.save();
   ac.translate(x,y);
   ac.rotate(Math.sin(t/390)*.014);
   ac.drawImage(img,-w/2,-h+writing,w,h);
   ac.restore();
  }else if(phase!==null&&!reducedMotion.matches)drawWalkingAvatar(img,x,y,w,h,phase);
  else if(idle)drawIdle(img,x,y,w,h,t);
  else ac.drawImage(img,x-w/2,y-h+bob,w,h);
   const activity=wrap.closest('.room-wrap')?.dataset.activity;
   if(activity){
    const wave=reducedMotion.matches?0:Math.sin(t/530);
    ac.save();
    if(activity==='read'){
     ac.translate(x,y-h*.28+wave);
     ac.fillStyle='#496557';
     ac.fillRect(-16,-5,32,15);
     ac.fillStyle='#fff3d6';
     ac.fillRect(-15,-7,14,14);
     ac.fillRect(1,-7,14,14);
     ac.fillStyle='#b89970';
     for(const col of [-12,4])for(let line=-4;line<5;line+=4)ac.fillRect(col,line,9,1);
     if(!reducedMotion.matches){
      const angle=Math.min(1,t%2400/760)*Math.PI;
      ac.fillStyle='#e6ce9f';
      ac.fillRect(0,-7-4*Math.sin(angle),14*Math.cos(angle),14);
     }
    }else{
     ac.translate(x+18,y-h-6+wave*3);
     ac.font='bold 19px system-ui';
     ac.fillStyle=activity==='sleep'?'#555375':'#b44753';
     ac.strokeStyle='#fff8e6';
     ac.lineWidth=3;
     const sign=activity==='sleep'?'z Z':'♥';
     ac.strokeText(sign,0,0);ac.fillText(sign,0,0);
    }
    ac.restore();
   }
   if(window.lifeInterior?.scene()==='office'&&!lying){
    const handX=x+w*.26,handY=y-h*.32+bob;
    ac.save();
    ac.translate(handX,handY);
    ac.rotate(.14);
    ac.strokeStyle='#fffaf1';
    ac.lineWidth=1;
    ac.beginPath();
    ac.moveTo(-2,4);ac.quadraticCurveTo(-4,-4,2,-2);ac.lineTo(2,4);ac.stroke();
    ac.fillStyle='#fffaf1';
    ac.beginPath();ac.roundRect(-3.5,3,7,10,1.5);ac.fill();
    ac.fillStyle='#9bac9f';ac.fillRect(-1.5,5,3,4);
    ac.fillRect(-2,10,4,1);
    ac.restore();
   }
  }}
 }};
 const solids=[['today',337,461,70,65],['focus',91,290,194,135],['study',298,148,146,171],['notion',635,261,185,120],['rest',584,446,226,83],['plant',80,445,60,95]];
 function obstacles(){const custom=window.lifeInterior?.obstacles?.();if(custom?.replace)return custom.rects;if(roomPrefs.activeSpace==='family')return [[205,250,200,253],[465,335,85,69],[650,366,160,129]];const door=window.lifeFrontDoor;
 const fixed=solids.filter(([id])=>!window.lifeStaticFurniture?.isHidden(id));
 if(door&&!window.lifeStaticFurniture?.isHidden('front-door'))fixed.push(['front-door',door.x,door.y,door.width,door.height]);
 return fixed.map(([id,x,y,w,h])=>{const v=roomPrefs.layout[id]||{x:0,y:0};return [x+v.x,y+v.y,w,h];}).concat(custom?.rects||[]);}
 const baseBlocked=blocked;blocked=function(x,y){if(roomPrefs.activeSpace==='dream')return baseBlocked(x,y);return obstacles().some(([a,b,w,h])=>x>a-12&&x<a+w+12&&y>b-6&&y<b+h+10);};
 function free(p){if(!blocked(p.x,p.y))return;let best=null,dist=Infinity;for(let y=203;y<=roomWalkBottom()-2;y+=12)for(let x=82;x<=870;x+=12){if(blocked(x,y))continue;const d=Math.hypot(x-p.x,y-p.y);if(d<dist){best={x,y};dist=d;}}if(best)Object.assign(p,best);}
 window.lifeRoomMotion={updateMongle,prepare(){if(typeof roomPrefs==='undefined'||roomEditing)return;if(posture==='stand')free(player);if(!window.lifeBedroomPetResting)free(mongle);}};
 const style=document.createElement('style');style.textContent='#room,#room-actors{image-rendering:auto!important}#room-actors{position:absolute;inset:0;width:100%;height:100%;z-index:7;pointer-events:none!important;background:transparent;cursor:inherit}.study-notebook-hit{min-width:0!important;min-height:0!important}.canvas-wrap button{touch-action:manipulation}.family-room-floor{pointer-events:none}.family-scene-hit{pointer-events:auto}';document.head.append(style);
})();
