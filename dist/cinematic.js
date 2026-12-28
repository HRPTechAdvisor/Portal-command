/* Portal Command v1.3 — cinematic battlefield renderer.
   Original procedural assets. All coordinates, hitboxes and combat rules remain in game.js. */
(() => {
'use strict';
const C=ctx, TAU=Math.PI*2, cache=new Map(), portraitCache=new Map();
const q=(c,x,y,w,h,fill,stroke,r=1)=>rr(c,x,y,w,h,r,fill,stroke);
function gradient(c,x1,y1,x2,y2,stops){const a=c.createLinearGradient(x1,y1,x2,y2);for(const [p,v] of stops)a.addColorStop(p,v);return a}
function ellipse(c,x,y,rx,ry,fill,stroke,w=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function line(c,pts,color,w=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()}
function metal(c,x,y,w,h,bright=false){return gradient(c,x,y,x+w*.5,y+h,[[0,bright?'#dae4dd':'#aab9b7'],[.28,bright?'#a4b6b9':'#7f9295'],[.63,'#596f74'],[1,'#33464c']])}
function block(c,x,y,w,h,z,col,roof){poly(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],'#142327','#0c191d');poly(c,[[x,y+h-z],[x+w,y+h-z],[x+w,y+h],[x,y+h]],gradient(c,x,y+h-z,x,y+h,[[0,'#57686a'],[1,'#263539']]),'#17282e');poly(c,[[x+w,y-z],[x+w,y+h-z],[x+w,y+h],[x+w,y]],'#2e3e43','#101e24');q(c,x,y-z,w,h,roof||metal(c,x,y-z,w,h),'#1b3034',2);line(c,[[x+2,y-z+2],[x+w-2,y-z+2]],'#f3f2d899',1.5);if(col)q(c,x+2,y+h-z-3,w-4,3,col,null,0);for(let i=4;i<w-3;i+=9){q(c,x+i,y+h-z+3,4,Math.max(2,z-6),'#172d34',null,0);q(c,x+i,y+h-z+3,4,1,'#b0d9d590',null,0)}}
function light(c,x,y,col,r=3){const a=c.createRadialGradient(x,y,0,x,y,r*4);a.addColorStop(0,'#ffffff');a.addColorStop(.18,col);a.addColorStop(1,col+'00');ellipse(c,x,y,r*4,r*4,a);ellipse(c,x,y,r*.6,r*.6,'#f6fff5')}
function cylinder(c,x,y,r,h,col){q(c,x-r,y-h,r*2,h,gradient(c,x-r,0,x+r,0,[[0,'#24383b'],[.33,'#8b9da0'],[.6,'#b8c8c5'],[1,'#43585d']]),'#203439',2);ellipse(c,x,y-h,r,r*.43,metal(c,x-r,y-h-r,r*2,r), '#293e42');ellipse(c,x,y-h,r*.67,r*.28,'#1b3940',col,2);line(c,[[x-r+2,y-h*.55],[x+r-2,y-h*.55]],'#c3d4d66e',1)}
function vent(c,x,y,w,h){q(c,x,y,w,h,'#14282e','#9eada77a',1);for(let i=2;i<w-1;i+=4)q(c,x+i,y+1,2,h-2,'#70888d',null,0)}
function panel(c,x,y,w,h){q(c,x,y,w,h,'#30474c','#bbcbc078',1);q(c,x+2,y+2,w-4,Math.max(1,h*.18),'#b6c7c6',null,0)}
function deck(c,r,col){
  q(c,-r*1.02,-r*.66,r*2.04,r*1.32,'#253539','#111f23',4);q(c,-r*.97,-r*.62,r*1.94,r*1.21,gradient(c,-r,-r,r,r,[[0,'#718282'],[1,'#384849']]),'#82908b',3);
  for(let i=-r*.83;i<r*.9;i+=r*.31){line(c,[[i,-r*.59],[i,r*.55]],'#172e334e',.7);q(c,i,r*.49,4,2,'#d5b458',null,0)}
  for(const x of [-r*.88,r*.88]){light(c,x,r*.5,col,1.2)}
}
function turret(c,r,col,type){
 const big=type==='cannon';const rad=r*(big?.65:.57);
 ellipse(c,0,-3,r*.76,r*.67,'#142529','#8b9e9d',2);
 ellipse(c,0,-7,rad,rad*.83,metal(c,-rad,-rad,rad*2,rad*2,true),'#1e343b',1.5);
 ellipse(c,0,-8,rad*.72,rad*.55,'#475b61',col,2);for(let i=0;i<8;i++){const a=i/8*TAU;ellipse(c,Math.cos(a)*rad*.88,-7+Math.sin(a)*rad*.68,1.5,1.5,'#152a30')}
}
function turretGun(c,r,col,type){const sam=type==='sam';const len=r*(type==='cannon'?1.4:1.04);if(sam){for(const y of [-7,4]){q(c,-6,y,len,5,'#4a6064','#a7b9b5',1);q(c,len-7,y,3,5,'#cd9756',null,0)}}else{q(c,-7,-7,r*.8,14,metal(c,-7,-7,r*.8,14,true),'#182c32',3);q(c,0,-4,len,8,'#263b43','#9eaeaa',1);q(c,len-5,-5,7,10,'#152c32','#758b8b',1);q(c,2,-2,len*.35,3,col,null,0)}}
function facility(c,type,r,col){
 deck(c,r,col);
 if(['turret','cannon','watchtower','sam'].includes(type)){turret(c,r,col,type);return}
 if(type==='nexus'){
  block(c,-r*.8,-r*.35,r*1.6,r*.75,r*.35,'#c1a8ff');for(const x of [-r*.52,r*.52])cylinder(c,x,r*.12,r*.19,r*.65,'#c1a8ff');ellipse(c,0,-r*.42,r*.46,r*.31,'#1a2441','#bfa4ff',3);ellipse(c,0,-r*.42,r*.28,r*.18,'#2e2952','#e0d0ff',2);light(c,0,-r*.42,'#c6adff',r*.12);line(c,[[-r*.52,-r*.55],[0,-r*.42],[r*.52,-r*.55]],'#c2adff',2);
 }else if(type==='hq'||type==='relay'){
  const base=r*(type==='hq'?.78:.72);block(c,-base,-r*.38,base*2,r*.85,r*.42,col);
  block(c,-r*.52,-r*.48,r*1.04,r*.66,r*.35,null);
  for(const x of [-r*.57,r*.57]){cylinder(c,x,r*.03,r*.13,r*.35,col);light(c,x,-r*.32,col,2)}
  ellipse(c,0,-r*.63,r*.39,r*.22,'#112f3c','#b8d8d9',2);ellipse(c,0,-r*.63,r*.30,r*.17,'#071e28',col,3);
  light(c,0,-r*.63,col,r*.09);line(c,[[0,-r*.58],[0,-r*1.02]],'#b7d1d0',2);light(c,0,-r*1.02,col,2.2);
  for(const x of [-r*.32,r*.13])panel(c,x,-r*.3,r*.2,r*.12)
 }else if(type==='reactor'){
  block(c,-r*.77,-r*.3,r*1.54,r*.72,r*.23,col);for(const x of [-r*.38,r*.38]){cylinder(c,x,r*.13,r*.29,r*.7,col);ellipse(c,x,-r*.57,r*.18,r*.1,col);light(c,x,-r*.57,col,2.8)}line(c,[[-r*.38,-r*.15],[r*.38,-r*.15]],'#c3dad8',3);vent(c,-r*.36,r*.23,r*.72,r*.11)
 }else if(type==='refinery'){
  block(c,-r*.77,-r*.32,r*1.54,r*.75,r*.29,col);for(const x of [-r*.52,0,r*.52])cylinder(c,x,0,r*.20,r*.57,col);q(c,-r*.68,r*.11,r*1.36,r*.17,'#172d32','#a9bdba');for(let i=0;i<5;i++)q(c,-r*.64+i*r*.26,r*.14,r*.18,3,'#c5a65b',null,0)
 }else if(type==='factory'||type==='barracks'){
  block(c,-r*.82,-r*.36,r*1.64,r*.78,r*.38,col);
  for(let i=0;i<3;i++){const x=-r*.68+i*r*.46;panel(c,x,-r*.68,r*.36,r*.28);vent(c,x+3,-r*.63,r*.28,r*.09)}
  q(c,-r*.42,r*.06,r*.84,r*.35,'#10272e','#819b9c',1);for(let j=0;j<4;j++)line(c,[[-r*.4,r*.09+j*r*.065],[r*.4,r*.09+j*r*.065]],'#607477',1);
  line(c,[[-r*.62,r*.48],[-r*.47,r*.30]],'#d6ad55',2);line(c,[[r*.62,r*.48],[r*.47,r*.30]],'#d6ad55',2)
 }else if(type==='airfield'){
  q(c,-r*.85,-r*.55,r*1.7,r*1.05,'#202e32','#9ca9a4',2);
  q(c,-r*.66,-r*.41,r*1.32,r*.72,'#34474a','#687a79',1);for(let i=-r*.58;i<r*.6;i+=r*.22)q(c,i,-2,r*.12,3,'#e2d4aa',null,0);
  line(c,[[-r*.65,-r*.32],[r*.65,-r*.32]],col,2);line(c,[[-r*.65,r*.24],[r*.65,r*.24]],col,2);
  block(c,-r*.83,-r*.22,r*.36,r*.31,r*.35,col);c.font='bold '+Math.round(r*.46)+'px system-ui';c.textAlign='center';c.fillStyle='#d6e5dd';c.fillText('H',0,r*.17);c.textAlign='start'
 }else if(type==='silo'||type==='shield'){
  block(c,-r*.76,-r*.37,r*1.52,r*.72,r*.26,col);
  cylinder(c,0,r*.1,r*.49,r*.48,col);ellipse(c,0,-r*.38,r*.38,r*.26,'#152b32','#bccdce',2);ellipse(c,0,-r*.38,r*.25,r*.15,type==='silo'?'#dfb36a':'#51d6df',col,3);light(c,0,-r*.38,type==='silo'?'#ffc76c':col,3);
  for(const x of [-r*.65,r*.65])vent(c,x-4,-r*.3,8,12)
 }else if(type==='outpost'){
  block(c,-r*.79,-r*.34,r*1.58,r*.76,r*.30,col);block(c,-r*.53,-r*.55,r*1.06,r*.4,r*.25,null);line(c,[[r*.4,0],[r*.4,-r*.98]],'#cad8d5',2);poly(c,[[r*.4,-r*.98],[r*.89,-r*.86],[r*.4,-r*.72]],'#b74942','#e4e2cb');light(c,0,-r*.4,col,2);
 }else {block(c,-r*.77,-r*.35,r*1.54,r*.75,r*.3,col)}
}
function wallModel(c,type,r,col,open){
 const h=r*.6;
 if(type==='gate'){for(const x of [-r,r-8])block(c,x,-h,8,h*2,10,col);if(!open){block(c,-r+7,-h*.7,r*2-14,h*1.4,5,col);for(let x=-r+9;x<r-8;x+=6)q(c,x,-h*.7-3,2,h*1.4,'#142d35',null,0)}else{line(c,[[-r+8,0],[r-8,0]],col,2)}}else{block(c,-r,-h,r*2,h*2,type==='heavywall'?12:8,col);for(let x=-r+3;x<r-3;x+=8){panel(c,x,-h-5,5,6);if(type==='heavywall')q(c,x,h-10,4,6,'#c4af7e',null,0)}}
}
function vehicle(c,type,r,col){
 const l=r*2.0,w=r*1.48, tracks=type!=='scout'&&type!=='flak';
 q(c,-l*.53,-w*.54,l*1.06,w*1.08,'#111d22','#091419',3);
 if(tracks){for(const sy of [-1,1]){q(c,-l*.51,sy*w*.37-3,l*1.02,6,'#26343a','#687578',2);for(let i=-l*.45;i<l*.5;i+=4)line(c,[[i,sy*w*.37-3],[i,sy*w*.37+3]],'#829397',.85)}}else{for(const x of [-l*.31,l*.32])for(const y of [-w*.46,w*.46])q(c,x-4,y-3,8,6,'#15282d','#81918c',2)}
 poly(c,[[-l*.43,-w*.36],[l*.30,-w*.36],[l*.50,-w*.20],[l*.50,w*.20],[l*.30,w*.36],[-l*.43,w*.36],[-l*.5,0]],metal(c,-l/2,-w/2,l,w,true),'#142a30',1.2);
 for(const y of [-w*.29,w*.26])q(c,-l*.30,y,l*.54,2.7,col,null,0);
 if(type==='harvester'){q(c,-l*.40,-w*.26,l*.57,w*.52,'#213e43','#a0c4bb',2);for(let i=0;i<4;i++)q(c,-l*.37+i*l*.13,-w*.20,l*.09,w*.40,'#5bc2ab','#1c7774',1);q(c,l*.22,-w*.22,l*.21,w*.44,'#b1c3bd','#263f42',1)}
 else{
  const tw=type==='scout'?r*.55:r*.85;poly(c,[[-tw*.62,-tw*.38],[tw*.4,-tw*.52],[tw*.72,0],[tw*.4,tw*.52],[-tw*.62,tw*.38]],metal(c,-tw,-tw,tw*2,tw*2,true),'#20353a',1);
  if(type==='flak'){for(const y of [-4,3])q(c,0,y,r*1.1,3,'#30464c','#a0adab')}else{q(c,0,-2.7,r*1.25,5.4,'#293d44','#b0c0bd',1);q(c,r*1.02,-4,r*.30,8,'#13272e','#7d9395',1)}
  if(type==='siege'){for(const y of [-w*.31,w*.23])q(c,-r*.43,y,r*.95,4,'#172e37','#9bb6b4',1)}
  panel(c,-r*.44,-2,r*.22,4)
 }
 for(const y of [-1,1])light(c,l*.44,y*w*.16,'#ecedbe',.8);
}
function trooper(c,type,r,col){
 for(const y of [-1,1]){line(c,[[-r*.17,y*r*.28],[-r*.69,y*r*.58]],'#1b2c30',r*.38);ellipse(c,-r*.65,y*r*.59,r*.24,r*.16,'#667c7b')}
 ellipse(c,-r*.12,0,r*.69,r*.52,metal(c,-r,-r,r*2,r*2,true),'#172c34',1);
 q(c,-r*.60,-r*.44,r*.38,r*.88,'#354e55','#829a9b',1);
 for(const y of [-1,1])ellipse(c,r*.08,y*r*.48,r*.25,r*.21,col,'#23444b',.7);
 ellipse(c,r*.35,0,r*.4,r*.38,'#a8b6ac','#172e34',1);q(c,r*.48,-r*.24,r*.24,r*.48,'#183d49',null,1);
 q(c,r*.27,type==='rocket'?-r*.61:r*.4,r*(type==='rocket'?1.64:1.10),r*.33,'#273d43','#8da2a4',1);
 if(type==='engineer'){q(c,-r*.55,-r*.25,r*.5,r*.5,'#cad9d0',null,1);line(c,[[-r*.48,0],[-r*.09,0]],'#4bb58d',2);line(c,[[-r*.28,-r*.18],[-r*.28,r*.18]],'#4bb58d',2)}
}
function aircraft(c,type,r,col){
 if(type==='gunship'){q(c,-r*.89,-r*.34,r*1.75,r*.68,metal(c,-r,-r,r*2,r*2,true),'#1b353b',6);poly(c,[[r*.90,0],[r*.25,-r*.34],[-r*.12,0],[r*.25,r*.34]],'#112f43','#78999d');q(c,-r*.86,-3,r*.42,6,col,null,1);for(const y of [-1,1])q(c,-r*.22,y*r*.32-3,r*.35,6,'#405960','#b5c6c1',1);ellipse(c,-r*.14,0,r*.18,r*.18,'#c2d8d2','#213d43')}
 else{const wing=r*(type==='bomber'?1.22:.91);poly(c,[[r*1.26,0],[r*.15,-r*.31],[-r*.46,-wing],[-r*.88,-wing],[-r*.66,-r*.24],[-r*1.08,-r*.16],[-r*1.08,r*.16],[-r*.66,r*.24],[-r*.88,wing],[-r*.46,wing],[r*.15,r*.31]],metal(c,-r,-wing,r*2,wing*2,true),'#112e36',1.1);poly(c,[[r*.86,0],[r*.10,-r*.20],[-r*.33,0],[r*.10,r*.20]],gradient(c,0,-r,0,r,[[0,'#d3f3ed'],[.5,'#123c53'],[1,'#0e253a']]),'#9ebdbd',.8);
 for(const y of [-1,1]){line(c,[[-r*.58,y*wing*.88],[-r*.78,y*wing*.88]],col,3);q(c,-r*.94,y*r*.16-2,6,4,'#234451','#a1a8a2',1);light(c,-r*1.05,y*r*.16,'#f9a85b',1.5)}}
}
function model(c,type,r,col,gateOpen=false){if(types[type]?.fort)wallModel(c,type,r,col,gateOpen);else if(types[type]?.air)aircraft(c,type,r,col);else if(['soldier','rocket','engineer'].includes(type))trooper(c,type,r,col);else if(types[type]?.speed)vehicle(c,type,r,col);else facility(c,type,r,col)}
function sprite(type,col,open=false){const key=type+col+open;if(cache.has(key))return cache.get(key);const r=types[type].r,sz=Math.ceil(r*3.7+14),s=document.createElement('canvas'),scale=2;s.width=sz*scale;s.height=sz*scale;const c=s.getContext('2d');c.scale(scale,scale);c.translate(sz/2,sz/2);model(c,type,r,col,open);const result={s,sz};cache.set(key,result);return result}
function paintSprite(c,type,col,open){const a=sprite(type,col,open);c.drawImage(a.s,-a.sz/2,-a.sz/2,a.sz,a.sz)}
function shadow(c,a){const r=a.r,air=types[a.type].air,dx=air?12:r*.24,dy=air?16:r*.26;
 ellipse(c,a.x+dx,a.y+dy,r*(a.building?1.24:1.12),r*.67,'#060d1080');if(uiPrefs.quality!=='eco')ellipse(c,a.x+dx*.4,a.y+dy*.4,r*1.02,r*.54,'#07131652')}
function bracket(c,a){const r=a.r*1.15+5,x=a.x,y=a.y,h=a.building?r*.76:r*.72,col=teamColor(a.team);
 c.save();c.strokeStyle=col;c.lineWidth=2/cam.z;c.setLineDash([]);for(const sx of [-1,1])for(const sy of [-1,1])line(c,[[x+sx*r,y+sy*(h-5)],[x+sx*r,y+sy*h],[x+sx*(r-7),y+sy*h]],col,2/cam.z);c.restore()}
function label(c,a,txt){txt=window.PortalI18n?.translate(txt)||txt;c.save();const fs=Math.max(10,11/Math.max(.8,cam.z));c.font='800 '+fs+'px system-ui';const w=c.measureText(txt).width+15;const y=a.y+a.r*.78+7;q(c,a.x-w/2,y,w,fs+6,'#08151dec','#65878b8c',2);c.fillStyle=teamColor(a.team);c.textAlign='center';c.fillText(txt,a.x,y+fs+1);c.restore()}
const names={nexus:'QUANTUM NEXUS',hq:['VANGUARD CORE','DOMINION CORE'],airfield:'SKYPORT',silo:'NOVA SILO',outpost:'TÜRKİYE OUTPOST',shield:'AEGIS',sam:'SKYGUARD'};
building=function(b){const c=C,r=b.r,col=teamColor(b.team),t=types[b.type];shadow(c,b);c.save();c.translate(b.x,b.y);if(t.fort)c.rotate(b.angle);paintSprite(c,b.type,col,b.gateOpen);
 if(['turret','cannon','watchtower','sam'].includes(b.type)){c.save();c.translate(0,-7);c.rotate(b.angle);turretGun(c,r,col,b.type);c.restore()}
 if(b.type==='silo'){q(c,-r*.6,r*.39,r*1.2,4,'#10262c',null,1);q(c,-r*.6,r*.39,r*1.2*Math.max(0,1-nukeCharge[b.team]/NUKE_COOLDOWN),4,'#e8b967',null,1)}
 if(b.type==='reactor'&&powered(b)&&!uiPrefs.reduced){c.globalAlpha=.5+.5*Math.sin(elapsed*2.2+b.id);light(c,-r*.38,-r*.57,col,2.5);light(c,r*.38,-r*.57,col,2.5);c.globalAlpha=1}
 c.restore();if(selection.includes(b))bracket(c,b);if(!t.fort||b.hp<b.max||selection.includes(b))health(b);if(names[b.type]&&(b.type==='hq'||cam.z>.6||selection.includes(b)))label(c,b,b.type==='hq'?names.hq[b.team]:names[b.type])};
unit=function(u){const r=u.r,col=teamColor(u.team);shadow(C,u);C.save();C.translate(u.x,u.y);C.rotate(u.angle);paintSprite(C,u.type,col,false);if(u.type==='gunship'){C.save();C.rotate(uiPrefs.reduced?0:elapsed*14);ellipse(C,0,0,r*1.37,r*1.37,'#d1e7e51b');line(C,[[-r*1.35,0],[r*1.35,0]],'#e2ece1aa',2.5);line(C,[[0,-r*1.35],[0,r*1.35]],'#e2ece1aa',2.5);C.restore()}
 if(u.type==='harvester'){q(C,-r*.37,r*.20,r*.55,2,'#092f36');if(u.cargo)q(C,-r*.37,r*.20,r*.55*Math.min(1,u.cargo/120),2,col)}C.restore();if(selection.includes(u))bracket(C,u);if(selection.includes(u)||u.hp<u.max)health(u)};
// Static procedural terrain: rocky basalt, sand, roads, dry creek, forests and crystalline deposits.
function rebuildTerrain(){
 let seed=93077;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const c=g;
 const ground=gradient(c,0,0,W,H,[[0,'#635c48'],[.38,'#81705a'],[.66,'#5b6254'],[1,'#3c504b']]);c.fillStyle=ground;c.fillRect(0,0,W,H);
 for(let i=0;i<170;i++){let x=random()*W,y=random()*H,r=80+random()*210;const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,i%3===0?'#a69a7046':i%3===1?'#2a413f55':'#7e685655');a.addColorStop(1,'#364b4100');c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2)}
 for(let i=0;i<63000;i++){let x=random()*W,y=random()*H,sz=random()*3+0.4;c.fillStyle=i%4===0?'#060f1029':i%4===1?'#e2d2a52d':i%4===2?'#ad986c29':'#303e362e';c.fillRect(x,y,sz,sz*.65)}
 const mainRoad=[[0,860],[300,650],[590,635],[910,590],[1250,510],[1500,440],[1800,200]],branchA=[[270,650],[275,470],[375,350],[800,100]],branchB=[[1530,440],[1510,630],[1435,800],[1240,1100]];
 const stream=[[670,0],[735,171],[700,300],[760,470],[725,620],[780,790],[858,970],[940,1100]];
 line(c,stream,'#273a3b9e',110);line(c,stream,'#5d716b',88);line(c,stream,'#3d5455',65);line(c,stream,'#70837b',36);line(c,stream,'#4e676b',29);
 for(let i=0;i<180;i++){const y=random()*H,x=735+(y>600?(y-600)*.34:0)+(random()-.5)*65;c.fillStyle='#c5d6c52b';c.fillRect(x,y,4+random()*18,1)}
 for(const [pts,width] of [[mainRoad,67],[branchA,37],[branchB,40]]){line(c,pts,'#252d2caa',width+12);line(c,pts,'#b0a28a',width+4);line(c,pts,'#746d60',width);line(c,pts,'#41474a',width-10);line(c,pts,'#52605d',width-17);c.setLineDash([13,19]);line(c,pts,'#ceb98b8c',1.8);c.setLineDash([])}
 // Weathered concrete pads with segmented machinery lanes.
 for(const [x,y] of [[270,650],[1530,440]]){q(c,x-224,y-222,448,444,'#26333366','#1e3032',9);q(c,x-216,y-214,432,428,'#6a777666','#a2ada266',4);for(let i=-210;i<215;i+=36){line(c,[[x+i,y-214],[x+i,y+214]],'#17282d80',1);line(c,[[x-216,y+i],[x+216,y+i]],'#17282d80',1);for(let j=-210;j<215;j+=36){c.fillStyle=(i+j)%3?'#c5cdbb1c':'#16252f31';c.fillRect(x+i+4,y+j+4,28,28)}}c.setLineDash([11,7]);line(c,[[x-208,y-200],[x+208,y-200],[x+208,y+200],[x-208,y+200],[x-208,y-200]],'#d9c28e7e',2);c.setLineDash([])}
 function nearLine(x,y,pts,threshold){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));if(Math.hypot(x-a[0]-f*dx,y-a[1]-f*dy)<threshold)return true}return false}
 // Tiny surface rocks and vegetation; avoid base/route silhouettes.
 for(let i=0;i<1700;i++){let x=random()*W,y=random()*H;if((Math.abs(x-270)<235&&Math.abs(y-650)<235)||(Math.abs(x-1530)<235&&Math.abs(y-440)<235)||nearLine(x,y,mainRoad,52)||nearLine(x,y,branchA,32)||nearLine(x,y,branchB,32)||nearLine(x,y,stream,49)||resources.some(n=>Math.hypot(n.x-x,n.y-y)<n.r+18))continue;
 let r=2+Math.pow(random(),2)*17;ellipse(c,x+4,y+4,r*1.25,r*.64,'#0e27275b');if(random()>.48){let p=[[x-r,y],[x-r*.70,y-r*.65],[x+r*.12,y-r],[x+r*.92,y-r*.18],[x+r*.64,y+r*.46],[x-r*.5,y+r*.63]];poly(c,p,'#535a50','#293e3a',.7);poly(c,[p[0],p[1],p[2],[x,y-r*.18]],'#a49e86');poly(c,[p[2],p[3],p[4],[x,y-r*.18]],'#68706a')}
 else{for(let j=0;j<4;j++){const a=j*1.9;ellipse(c,x+Math.cos(a)*r*.4,y+Math.sin(a)*r*.4,r*.58,r*.5,j%2?'#435b42':'#6b7955')}}}
 // Metallic alloy seams create an obvious playable resource region.
 for(const n of resources){const a=c.createRadialGradient(n.x,n.y,0,n.x,n.y,n.r*1.15);a.addColorStop(0,'#1a77718c');a.addColorStop(.65,'#3268637d');a.addColorStop(1,'#193a3a00');c.fillStyle=a;c.fillRect(n.x-n.r*1.2,n.y-n.r*1.2,n.r*2.4,n.r*2.4);
 for(let j=0;j<100;j++){let angle=random()*TAU,r=Math.sqrt(random())*n.r,x=n.x+Math.cos(angle)*r,y=n.y+Math.sin(angle)*r,h=6+random()*18;ellipse(c,x+5,y+4,h*.52,h*.28,'#062a2c9c');poly(c,[[x-h*.32,y],[x-h*.23,y-h*.73],[x+h*.06,y-h],[x+h*.39,y-h*.45],[x+h*.28,y+2]],'#1a706f','#124745',.7);poly(c,[[x-h*.23,y-h*.73],[x+h*.06,y-h],[x+h*.06,y-h*.24],[x-h*.32,y]],'#9fe3ca');poly(c,[[x+h*.06,y-h],[x+h*.39,y-h*.45],[x+h*.28,y+2],[x+h*.06,y-h*.24]],'#3d8c89');if(j%10===0)light(c,x+h*.06,y-h,'#63efca',1.1)}
 c.save();c.font='800 13px system-ui';c.textAlign='center';q(c,n.x-60,n.y+n.r*.8,120,20,'#14292baf','#78a69c90',2);c.fillStyle='#c7f3df';c.fillText(window.PortalI18n?.translate('ALLOY FIELD')||'ALLOY FIELD',n.x,n.y+n.r*.8+14);c.restore()}
 c.save();c.font='900 18px system-ui';c.fillStyle='#dce9d290';c.fillText('VANGUARD LANDING ZONE',90,1006);c.fillText('DOMINION STRONGHOLD',1310,160);c.restore();
}
rebuildTerrain();
function cinematicEffects(){
 const c=C; c.save();c.setTransform(ratio,0,0,ratio,0,0);c.scale(cam.z,cam.z);c.translate(-cam.x,-cam.y);
 // Small, bounded emission sprites are purely visual; no new game mechanics.
 if(!uiPrefs.reduced){
  const limit=uiPrefs.quality==='high'?24:10;
  let count=0;
  for(const u of units){
   if(count>=limit)break;if(!tacticalVisible(u))continue;if(u.order==='idle'||u.type==='soldier'||u.type==='rocket'||u.type==='engineer')continue;
   if(u.x<cam.x-50||u.y<cam.y-50||u.x>cam.x+cw/cam.z+50||u.y>cam.y+ch/cam.z+50)continue;
   count++;
   for(let i=0;i<4;i++){
    const f=(elapsed*2.7+i*.25+u.id*.031)%1,d=u.r*(.7+f*1.8),x=u.x-Math.cos(u.angle)*d,y=u.y-Math.sin(u.angle)*d+f*3;
    const r=(3+f*7)*(types[u.type].air?.7:1),a=c.createRadialGradient(x,y,0,x,y,r);
    a.addColorStop(0,types[u.type].air?'#bde6df50':'#b8aa7b40');a.addColorStop(1,'#a5a08800');c.fillStyle=a;c.globalAlpha=(1-f)*.65;c.fillRect(x-r,y-r,r*2,r*2);
   }
  }
  c.globalAlpha=1;
  for(const b of buildings){if(!tacticalVisible(b)||b.hp>b.max*.5||b.x<cam.x-100||b.y<cam.y-100||b.x>cam.x+cw/cam.z+100||b.y>cam.y+ch/cam.z+100)continue;
   for(let i=0;i<4;i++){const f=(elapsed*.4+i*.25+b.id*.1)%1,x=b.x+f*24+Math.sin(b.id+i)*4,y=b.y-b.r*.4-f*39,r=7+f*15,a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'#14232985');a.addColorStop(1,'#14232900');c.globalAlpha=1-f;c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2)}
   c.globalAlpha=1;light(c,b.x+b.r*.22,b.y-b.r*.12,'#ff9149',2.2)
  }
 }
 for(const p of projectiles){if(!tacticalVisible(p)||!p.heavy)continue;const x=p.x,y=p.y,r=9;const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'#fff9cae8');a.addColorStop(.35,'#ffc16b90');a.addColorStop(1,'#ff9d4700');c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2)}
 c.restore();
}
const oldRender=render;
render=function(){oldRender(); // Compose a restrained film grade without changing game simulation.
 if(uiPrefs.quality==='eco')return;
 cinematicEffects();
 C.save();C.setTransform(ratio,0,0,ratio,0,0);let a=C.createLinearGradient(0,0,cw,ch);a.addColorStop(0,'#eacb9220');a.addColorStop(.45,'#112b3000');a.addColorStop(1,'#03131f39');C.fillStyle=a;C.fillRect(0,0,cw,ch);C.restore();
};
function cardPortrait(type,col){let k=type+col;if(portraitCache.has(k))return portraitCache.get(k);let s=document.createElement('canvas');s.width=144;s.height=104;let c=s.getContext('2d'),r=types[type].r,scale=Math.min(44/r,33/r);c.translate(72,58);c.scale(scale,scale);model(c,type,r,col,false);if(['turret','cannon','watchtower','sam'].includes(type)){c.translate(0,-7);c.rotate(-.45);turretGun(c,r,col,type)}let uri=s.toDataURL('image/png');portraitCache.set(k,uri);return uri}
const oldCards=renderCards;
function decorateCards(){document.querySelectorAll('.card').forEach(b=>{const k=b.dataset.key;if(!types[k])return;const art=b.querySelector('.cardArt');if(!art)return;art.style.backgroundImage='url("'+cardPortrait(k,teamColor(0))+'")';art.classList.add('portraitArt')})}
renderCards=function(){oldCards();decorateCards()};
decorateCards();
const oldApply=applyPreferences;
applyPreferences=function(keepCamera){oldApply(keepCamera);decorateCards()};
window.PortalCommandCinematic={version:'1.3',assetCount:()=>cache.size,modelTypes:Object.keys(types).length};
})();
