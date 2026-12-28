/* Original ceramic-pot botanical artwork, shared by room and growth detail. */
(()=>{
 'use strict';
 const cache=new Map(),motion=window.matchMedia?.('(prefers-reduced-motion: reduce)'),stage=xp=>Math.max(0,Math.min(14,Math.floor(Number(xp)||0)));
 function artwork(value=5,species=api.species){const level=stage(Number(value)||0);const kind=['berry','sunflower','jade','lavender'].includes(species)?species:'cream';
 const key=kind+level;if(cache.has(key))return cache.get(key);const shapes=[];
 const path=(d,fill,stroke='',width=1)=>shapes.push({d,fill,stroke,width});
 const ellipse=(cx,cy,rx,ry,fill,angle=0,stroke='')=>shapes.push({cx,cy,rx,ry,fill,angle,stroke,width:1});
 ellipse(120,242,51,7,'#a69f8524');ellipse(120,236,44,7,'#ded6c3');ellipse(120,234,39,5,'#f6f0e3');
 path('M78 166Q120 158 162 166L153 225Q149 235 120 235T87 225Z','#f1ebdf','#beb6a2',1.5);
 path('M83 172L92 223Q94 227 103 229L99 173Z','#fffbef');
 path('M150 172L145 223Q143 229 135 232Q149 231 153 224L160 171Z','#d9d0bd');
 path('M92 190Q120 195 149 190M91 195Q120 200 148 195','none','#d5c7a8',1.2);
 ellipse(120,166,43,9,'#ddd4be');ellipse(120,165,37,5.5,'#81745f');
 path('M99 165Q117 162 141 165','none','#9c8a70',1);
 const botanicalStart=shapes.length;
 if(level===0){ellipse(120,159,9,4.5,'#b19a71',-18);path('M116 159L124 156','none','#e6d8b4',1.3);}
 else if(kind==='lavender'){
  const count=level>=12?5:level>=6?3:1;
  for(let i=count-1;i>=0;i--){
   const dx=[0,-24,24,-45,45][i],x=120+dx,y=160-Math.min(116,level*10.5)+Math.abs(dx)*.65;
   path('M120 165 Q'+(116+dx*.7)+' '+((165+y)/2)+' '+x+' '+y,'none','#608569',2);
   for(let j=0;j<Math.min(4,Math.ceil(level/3));j++){
    const a=(j+1)/5;
    for(const side of [-1,1])ellipse(120+dx*a+side*8,162-(162-y)*a-4,11,2.9,j%2?'#739c81':'#94b39a',side*-36);
   }
   if(level>=8)for(let n=0;n<Math.min(7,level-6);n++){
    const open=level>=11&&n<level-8;
    ellipse(x+(n%2?3:-3),y+12-n*4,open?4:3,5,open?(n%2?'#9772bc':'#ba9edc'):'#78699e',n%2?28:-28);
   }
  }
 }
 else if(kind==='jade'){
  // Overlapping fleshy leaves grow from the outer rosette inward.
  for(let i=0;i<level+2;i++){
   const a=(i%2?1:-1)*(70-(i%8)*8), r=a*Math.PI/180;
   const length=(20+level*2.6)*(i<8?1:.68), y=162-Math.floor(i/4)*5;
   const x=120+Math.sin(r)*length, tip=y-Math.cos(r)*length;
   ellipse(x,tip,length*.39,length,['#528a79','#79ad8e','#98c7a0','#bdd89c'][Math.floor(i/4)],a);
   ellipse(x-3,tip-3,length*.09,length*.68,'#d3e5b2',a);
   if(level>=11)ellipse(x+Math.sin(r)*length*.91,tip-Math.cos(r)*length*.91,4,5,'#e99c88',a);
  }
 }else if(kind!=='cream'){
  const berry=kind==='berry', top=155-level*(berry?5:8);
  path(`M120 165 Q110 135 120 ${top}`,'none','#507948',4);
  for(let i=0;i<Math.min(6,Math.ceil(level/2));i++){
   const side=i%2?1:-1,y=157-i*(157-top)/6,x=118+side*(16+level);
   ellipse(x,y-10,10+level*.45,18+level,'#669955',side*56);
   path(`M117 ${y+3} L${x+side*13} ${y-18}`,'none','#b9d08a',1.6);
  }
  if(level>=8){
   if(berry){
    for(const d of level>=12?[-1,1,0]:[0]){
     const x=120+d*41,y=top+24+Math.abs(d)*18;
     path(`M120 ${top+15} Q${x} ${top-18} ${x} ${y}`,'none','#699651',2);
     if(level<11){
      for(let i=0;i<5;i++)ellipse(x+10*Math.sin(i*1.257),y+10*Math.cos(i*1.257),8,8,'#fffaf1');
      ellipse(x,y,6,6,'#efb44d');
     }else{
      path(`M${x} ${y+25} c-34 -27 -11 -38 0 -29 c11 -9 34 2 0 29Z`,level===14?'#d94450':level>=12?'#f4947b':'#c5d981');
      for(const dx of [-7,0,7]){ellipse(x+dx,y,8,3,'#487344',dx*5);ellipse(x+dx,y+(dx?7:14),1.2,2,'#fff2bd');}
     }
    }
   }else{
    const size=level<11?0:(level-10)*4;
    if(size)for(let i=0;i<16;i++){
     const a=i*Math.PI/8;
     ellipse(120+Math.sin(a)*(13+size*.6),top-Math.cos(a)*(13+size*.6),6,size,i%2?'#f3a029':'#ffcf47',i*22.5);
    }
    ellipse(120,top,level,level,size?'#82472e':'#92b052');
    if(size)for(let i=0;i<12;i++)ellipse(120+8*Math.cos(i*.524),top+8*Math.sin(i*.524),1.4,1.4,'#d69951');
   }
  }
 }else{
 const top=level<4?120-level*8:level<8?83-(level-4)*5.5:61-(level-8)*2;
 path(`M120 165C114 141 129 120 123 ${top}`,'none','#708b68',3.2);
 path('M119 146Q105 132 93 126'+(level>=2?'M121 137Q140 121 153 113':'')+'','none','#78916d',2);
 path('M117 144C96 147 82 135 83 116C103 113 120 125 117 144Z','#91ab84');
 if(level>=2)path('M121 136C124 115 142 103 160 109C159 129 143 140 121 136Z','#718f70');
 path('M115 141Q101 126 88 120'+(level>=2?'M126 133Q140 118 155 113':'')+'','none','#bbcc9b',1.1);
 if(level>=4){path('M123 120C101 118 92 101 99 85C119 87 130 102 123 120Z','#a3bb90');if(level>=6)path('M124 111C128 89 143 79 159 84C158 102 144 114 124 111Z','#82a17e');path('M123 116Q108 99 103 90'+(level>=6?'M129 108Q143 93 155 88':'')+'','none','#cad7af',1);}
 if(level>=8){path('M123 91C104 87 104 70 112 61C126 69 129 80 123 91Z','#bad0a4');if(level>=10)path('M123 87C126 71 138 65 148 70C145 84 135 91 123 87Z','#8ca985');path('M123 76Q119 67 122 58','none','#7c966f',2);}
 if(level>=11&&level<14){ellipse(122,54,6.5,10,'#eee4cb',-8);path('M116 59Q121 65 128 59','none','#a7b58d',2);}
 if(level>=12){
 path('M124 91Q143 73 151 62M119 113Q95 95 83 85','none','#879d77',1.7);
 for(const [cx,cy,r]of (level<14?[[122,49,6]]:[[122,49,8],[152,60,5.5],[82,83,4.5]])){for(let i=0;i<5;i++){const a=(i*72-90)*Math.PI/180;ellipse(cx+Math.cos(a)*r*.8,cy+Math.sin(a)*r*.8,r*.56,r*.88,i%2?'#fffdf1':'#f3ead7',i*72);}ellipse(cx,cy,r*.44,r*.44,'#d7b573');ellipse(cx-1,cy-1,r*.15,r*.15,'#f6e6bd');}
 }
 }
 for(const [index,item] of shapes.entries()){item.foliage=index>=botanicalStart;item.path=new Path2D();if(item.d)item.path=new Path2D(item.d);else item.path.ellipse(item.cx,item.cy,item.rx,item.ry,item.angle*Math.PI/180,0,Math.PI*2);}
 const art={shapes,svg:'<svg viewBox="0 0 240 260" role="img" aria-label="'+(kind!=='cream'?({lavender:'라벤더',berry:'딸기',jade:'다육이',sunflower:'해바라기'})[kind]+' 성장 '+level+'단계':level===0?'아이보리 화분 속 씨앗':level===14?'작은 크림색 꽃이 핀 식물':level>=12?'첫 꽃이 피어난 식물':level>=11?'꽃봉오리가 맺힌 식물':'둥근 잎이 자라는 식물')+'">'+'<g>'+shapes.map((item,index)=>(index===botanicalStart?'</g><g class="plant-botanical">':'')+(item.d?'<path d="'+item.d+'" fill="'+item.fill+'"'+(item.stroke?' stroke="'+item.stroke+'" stroke-width="'+item.width+'" stroke-linecap="round" stroke-linejoin="round"':'')+'/>':'<ellipse cx="'+item.cx+'" cy="'+item.cy+'" rx="'+item.rx+'" ry="'+item.ry+'" fill="'+item.fill+'"'+(item.angle?' transform="rotate('+item.angle+' '+item.cx+' '+item.cy+')"':'')+'/>')).join('')+'</g></svg>'};cache.set(key,art);return art;}
 const api={species:"cream",xp:5,collection:[],reaction:null,react(kind){api.reaction={kind,at:Date.now()};},svg:(xp,kind)=>artwork(xp??api.xp,kind).svg,draw(context,x,y,scale=1){const k=.42*scale;context.save();context.translate(x-120*k,y+27*scale-244*k);context.scale(k,k);const reaction=api.reaction,age=reaction?Date.now()-reaction.at:2000,reduce=motion?.matches;for(const item of artwork(api.xp).shapes){context.save();if(item.foliage&&age<1800&&!reduce){context.translate(120,165);context.rotate(Math.sin(age/1800*Math.PI*2)*.035*(1-age/1800));context.translate(-120,-165);}if(item.fill!=='none'){context.fillStyle=item.fill;context.fill(item.path);}if(item.stroke){context.strokeStyle=item.stroke;context.lineWidth=item.width;context.lineCap='round';context.stroke(item.path);}context.restore();}context.restore();}};
 window.lifePlantArt=api;
 window.addEventListener('life-growth-earned',event=>{api.xp=Math.max(0,Math.min(14,Number(event.detail?.garden?.xp)||0));});
 plant=function(x,y,scale=1){api.draw(ctx,x,y,scale);if(Date.now()<waterUntil){ctx.save();ctx.fillStyle='#b6d7d4';for(const dx of [-21,23]){ctx.beginPath();ctx.ellipse(x+dx*scale,y-8*scale,1.6*scale,3*scale,0,0,Math.PI*2);ctx.fill();}ctx.restore();}};
 if(window.lifeCloud)window.lifeCloud.ready.then(()=>window.lifeCloud.getSetting('garden')).then(value=>{api.xp=Math.max(0,Math.min(14,Number(value?.xp)||0));api.species=value?.species||"cream";api.collection=Array.isArray(value?.collection)?value.collection:[];window.dispatchEvent(new Event('life-plant-collection-changed'));}).catch(()=>{});
})();
