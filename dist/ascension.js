'use strict';
// Portal Command: Tactical Ascension. All mechanics are local, fictional RTS abstractions.
const TACTICAL_CELL=24, TACTICAL_SAVE='portal-command-checkpoint-v16', SUPPLY_TARGET=1800;
let tactics={formation:'line',fog:false,visible:null,explored:null,cols:0,rows:0,nextScan:0,nextAI:0,rallies:{},ledger:[{},{}],panel:false};
function tacticalReset(){
 const cols=Math.ceil(W/TACTICAL_CELL),rows=Math.ceil(H/TACTICAL_CELL);
 tactics={formation:'line',fog:!!$('fogOfWar').checked,cols,rows,visible:new Uint8Array(cols*rows),explored:new Uint8Array(cols*rows),nextScan:0,nextAI:20,rallies:{},ledger:[{kills:0,lost:0,delivered:0,damage:0},{kills:0,lost:0,delivered:0,damage:0}],panel:false};
 tactics.fogCanvas=document.createElement('canvas');tactics.fogCanvas.width=cols;tactics.fogCanvas.height=rows;
 $('tacticalPanel').hidden=true;$('tacticsToggle').setAttribute('aria-expanded','false');$('formation').value='line';$('stance').value='balanced';
}
function tacticalVision(a){const t=types[a.type];return a.type==='scout'?350:a.type==='hq'?390:t.air?330:a.building?260:Math.max(230,(t.range||0)+75)}
function tacticalIndex(x,y){return clamp(Math.floor(x/TACTICAL_CELL),0,tactics.cols-1)+clamp(Math.floor(y/TACTICAL_CELL),0,tactics.rows-1)*tactics.cols}
function tacticalScan(force=false){
 if(!tactics.fog||!force&&elapsed<tactics.nextScan)return;
 tactics.nextScan=elapsed+.22;tactics.visible.fill(0);
 const cells=tactics.visible,cols=tactics.cols,rows=tactics.rows;
 for(const a of buildings.concat(units)){if(a.team||a.hp<=0)continue;const r=tacticalVision(a),loX=Math.max(0,Math.floor((a.x-r)/TACTICAL_CELL)),hiX=Math.min(cols-1,Math.floor((a.x+r)/TACTICAL_CELL)),loY=Math.max(0,Math.floor((a.y-r)/TACTICAL_CELL)),hiY=Math.min(rows-1,Math.floor((a.y+r)/TACTICAL_CELL));
 for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){const dx=(x+.5)*TACTICAL_CELL-a.x,dy=(y+.5)*TACTICAL_CELL-a.y;if(dx*dx+dy*dy<=r*r){cells[y*cols+x]=1;tactics.explored[y*cols+x]=1}}}
 tacticalRefreshFog();
}
function tacticalVisible(a){return !tactics.fog||a.team===0||!!tactics.visible?.[tacticalIndex(a.x,a.y)]}
function tacticalRefreshFog(){
 const c=tactics.fogCanvas.getContext('2d');c.clearRect(0,0,tactics.cols,tactics.rows);
 for(let y=0;y<tactics.rows;y++){let x=0;while(x<tactics.cols){const i=x+y*tactics.cols,v=tactics.visible[i]?0:tactics.explored[i]?1:2;let end=x+1;while(end<tactics.cols){const j=end+y*tactics.cols,v2=tactics.visible[j]?0:tactics.explored[j]?1:2;if(v2!==v)break;end++}if(v){c.fillStyle=v===1?'#06121b99':'#050d16f4';c.fillRect(x,y,end-x,1)}x=end}}
}
function tacticalFogDraw(c,w,h,minimap=false){
 if(!tactics.fog)return;c.save();c.imageSmoothingEnabled=true;c.drawImage(tactics.fogCanvas,0,0,w,h);c.restore();
}
function tacticalRank(a){return a.building?0:(a.kills||0)>=8?3:(a.kills||0)>=4?2:(a.kills||0)>=2?1:0}
function tacticalArmor(k){return ['soldier','rocket','engineer'].includes(k)?'infantry':['tank','siege','scout','flak','harvester'].includes(k)?'armor':types[k].air?'air':'structure'}
function tacticalDamage(a,b){
 const armor=tacticalArmor(b.type),k=a.type,rank=tacticalRank(a);
 let f=1;
 if(['soldier','watchtower'].includes(k))f=armor==='infantry'?1.25:armor==='armor'?.68:armor==='structure'?.78:1;
 else if(k==='rocket')f=armor==='armor'?1.3:armor==='infantry'?.75:1;
 else if(['siege','bomber','cannon'].includes(k))f=armor==='structure'?1.25:armor==='infantry'?.87:1;
 else if(k==='tank')f=armor==='armor'?1.12:armor==='infantry'?.9:1;
 return types[k].dmg*f*(1+rank*.12)*(b.stance==='guard'&&!b.building?.88:1);
}
function tacticalHit(p,b,scale=1){
 const attacker=units.concat(buildings).find(a=>a.id===p.source)||null,was=b.hp;
 damage(b,p.dmg*scale);
 const inflicted=Math.max(0,was-Math.max(0,b.hp));tactics.ledger[p.team].damage+=inflicted;
 if(was>0&&b.hp<=0){tactics.ledger[p.team].kills++;if(attacker&&!attacker.building){const old=tacticalRank(attacker);attacker.kills=(attacker.kills||0)+1;if(tacticalRank(attacker)>old&&attacker.team===0)burst(attacker.x,attacker.y,'#ffd787',12)}}
}
function tacticalOffsets(i,n,angle,formation=tactics.formation){
 const spacing=42;let side,forward;
 if(formation==='column'){side=(i%2-.5)*spacing;forward=(Math.floor((n-1)/2)/2-Math.floor(i/2))*spacing}
 else if(formation==='wedge'){const k=i===0?0:Math.ceil(i/2);side=i===0?0:(i%2?-1:1)*k*spacing*.7;forward=-k*spacing*.8+Math.ceil((n-1)/2)*spacing*.3}
 else {const cols=Math.min(n,Math.max(1,Math.ceil(Math.sqrt(n)*1.5)));side=(i%cols-(Math.min(cols,n-Math.floor(i/cols)*cols)-1)/2)*spacing;forward=(Math.ceil(n/cols)/2-.5-Math.floor(i/cols))*spacing}
 return {x:Math.cos(angle)*forward-Math.sin(angle)*side,y:Math.sin(angle)*forward+Math.cos(angle)*side};
}
function tacticalStanceFor(a){return a.stance||'balanced'}
function tacticalSetStance(v){if(!['balanced','guard','passive'].includes(v))return;
 const picked=selection.filter(u=>u.team===0&&!u.building&&u.hp>0&&u.type!=='harvester');
 for(const u of picked){u.stance=v;if(v==='passive'){u.target=null;if(u.order==='attack')u.order='idle'}}
 notify(picked.length?picked.length+' units · '+v+' stance':'Select units to set their stance');updateHUD();
}
function tacticalRetreat(){
 const b=core(0);if(!b)return;const chosen=selection.filter(u=>!u.building&&u.team===0&&u.type!=='harvester');if(!chosen.length){notify('Select forces to retreat.');return}
 const angle=Math.atan2(chosen[0].y-b.y,chosen[0].x-b.x),p={x:clamp(b.x+Math.cos(angle)*110,65,W-65),y:clamp(b.y+Math.sin(angle)*110,65,H-65)};
 for(let i=0;i<chosen.length;i++){const u=chosen[i],o=tacticalOffsets(i,chosen.length,angle,'column');u.order='retreat';u.target=null;u.tx=clamp(p.x+o.x,15,W-15);u.ty=clamp(p.y+o.y,15,H-15);u.path=null}
 notify('Retreat ordered · disengaging to base');
}
function tacticalSetRally(){const facility=selection.find(a=>a.team===0&&a.building&&['barracks','factory','relay','airfield','refinery'].includes(a.type));if(!facility){notify('Select a production facility before setting rally.');return}tactics.rallyFacility=facility.id;cancelMode();notify('Tap battlefield to establish a production rally.');$('tacticalPanel').hidden=true;$('tacticsToggle').setAttribute('aria-expanded','false');}
function tacticalRallyTap(p){if(!tactics.rallyFacility)return false;const id=tactics.rallyFacility;tactics.rallyFacility=null;if(!buildings.some(b=>b.id===id&&b.hp>0))return true;tactics.rallies[id]={x:clamp(p.x,20,W-20),y:clamp(p.y,20,H-20)};marks.push({x:p.x,y:p.y,r:26,life:1,max:1,green:true});notify('Production rally established.');return true}
function tacticalDeploy(u,facility){const r=tactics.rallies[facility.id];if(r&&u.type!=='harvester'){u.order='attackmove';u.tx=r.x;u.ty=r.y}}
function tacticalAI(){
 if(elapsed<tactics.nextAI||difficulty==='easy')return;tactics.nextAI=elapsed+4;
 const home=core(1);if(!home)return;
 for(const u of units){if(!u.team||u.hp<=0||u.type==='harvester'||types[u.type].repair)continue;
  if(u.aiRetreat){if(u.hp/u.max>.72){u.aiRetreat=false;u.order='idle'}else if(dist(u,home)<190){const heal=Math.min(u.max-u.hp,u.max*.12,enemyAlloy*3);enemyAlloy-=heal/3;u.hp+=heal;u.order='idle'}continue}
  if(u.hp/u.max<.28&&dist(u,home)>190){u.aiRetreat=true;u.target=null;u.order='retreat';u.tx=clamp(home.x-95,20,W-20);u.ty=clamp(home.y+((u.id%5)-2)*36,20,H-20);u.path=null}
 }
 // Defend a threatened core with idle reserves rather than sending every unit into raids.
 const threat=units.filter(u=>!u.team&&u.hp>0&&dist(u,home)<340&&types[u.type].dmg);
 if(threat.length)for(const u of units.filter(u=>u.team&&u.order==='idle'&&!u.aiRetreat&&types[u.type].dmg&&!operationDefender(u)).slice(0,difficulty==='hard'?6:3)){const target=threat.filter(t=>canHit(u,t)).sort((a,b)=>dist(u,a)-dist(u,b))[0];if(target){u.target=target;u.order='attack'}}
}
function tacticalDrawMarkers(){
 const c=ctx;c.save();
 for(const a of units){if(!tacticalVisible(a)||!tacticalRank(a)||a.hp<=0)continue;if(a.x<cam.x-60||a.x>cam.x+cw/cam.z+60||a.y<cam.y-60||a.y>cam.y+ch/cam.z+60)continue;c.font='bold 12px system-ui';c.textAlign='center';c.fillStyle='#ffe29a';c.fillText('◆'.repeat(tacticalRank(a)),a.x,a.y-a.r-21)}
 for(const a of selection){const p=tactics.rallies[a.id];if(!p)continue;c.strokeStyle='#9dfbda';c.lineWidth=2/cam.z;c.setLineDash([5,7]);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(p.x,p.y);c.stroke();c.setLineDash([]);c.beginPath();c.arc(p.x,p.y,15,0,7);c.stroke();c.fillStyle='#c1fff2';c.font='bold 13px system-ui';c.fillText('RALLY',p.x,p.y-20)}
 c.restore();
}
function tacticalHUD(){
 if(!tactics.visible)return;
 const l=tactics.ledger[0],enemies=units.filter(a=>a.team&&tacticalVisible(a)).length,vet=units.filter(u=>!u.team&&tacticalRank(u)>0).length;
 $('tacticalIntel').textContent=enemies+' hostile contacts · '+vet+' veteran units';
 $('tacticalLedger').textContent=l.kills+' eliminations · '+l.lost+' losses · '+Math.floor(l.delivered)+' alloy delivered';
 const sel=selection.filter(a=>!a.building&&a.team===0&&a.type!=='harvester');$('stance').disabled=!sel.length;
 if(sel.length)$('stance').value=sel.every(a=>tacticalStanceFor(a)===tacticalStanceFor(sel[0]))?tacticalStanceFor(sel[0]):'mixed';
 $('retreat').disabled=!sel.length;$('rally').disabled=!selection.some(a=>a.building&&a.team===0&&['barracks','factory','relay','airfield','refinery'].includes(a.type));
 if(selection.length===1&&tacticalRank(selection[0]))$('seldetail').textContent+=' · '+['','Veteran','Elite','Legend'][tacticalRank(selection[0])];
 if(tactics.fog&&core(1)&&!tacticalVisible(core(1))){$('enemyCorePct').textContent='UNKNOWN';document.querySelector('.enemybar span').style.width='0%'}
}
function tacticalSnapshot(){
 const unitRecord=u=>{const {target,path,pathGoal,...rest}=u;return {...rest,targetId:target?.id||null}};
 return {schema:1,elapsed,currency,enemyAlloy,difficulty,operationMode,operationState,quantum,uid,nextRaid,nextEnemy,enemyWave,nextFort,nextHostileNuke,nukeCharge,airCd,reinforceCd,forwardBase,strikes,queue,squads,buildings,units:units.map(unitRecord),projectiles:projectiles.map(({target,...rest})=>({...rest,targetId:target.id})),speed,camera:{...cam},tactical:{formation:tactics.formation,fog:tactics.fog,explored:Array.from(tactics.explored),rallies:tactics.rallies,ledger:tactics.ledger}};
}
function tacticalReadSave(){try{const s=JSON.parse(localStorage.getItem(TACTICAL_SAVE)||'null');if(!s||s.schema!==1||!Number.isFinite(s.elapsed)||s.elapsed<0||!Number.isFinite(s.currency)||!Number.isFinite(s.enemyAlloy)||!Array.isArray(s.units)||!Array.isArray(s.buildings)||!s.buildings.some(b=>b.type==='hq'&&b.team===0&&b.hp>0)||!s.buildings.some(b=>b.type==='hq'&&b.team===1&&b.hp>0)||!OPERATION_MODES[s.operationMode]||!s.operationState||!Array.isArray(s.quantum)||s.quantum.length!==2||!s.tactical?.ledger||!Array.isArray(s.queue)||!Array.isArray(s.squads))return null;const all=s.units.concat(s.buildings);if(all.some(a=>!types[a.type]||![a.x,a.y,a.hp,a.max,a.id].every(Number.isFinite)||![0,1].includes(a.team)))return null;return s}catch{return null}}
function tacticalCheckpoint(){if(!playing||ended)return false;try{localStorage.setItem(TACTICAL_SAVE,JSON.stringify(tacticalSnapshot()));notify('Checkpoint saved on this device.');tacticalRefreshCheckpoint();return true}catch{notify('Checkpoint could not be saved.');return false}}
function tacticalClearCheckpoint(){try{localStorage.setItem(TACTICAL_SAVE,'null')}catch{}tacticalRefreshCheckpoint()}
function tacticalRefreshCheckpoint(){const s=tacticalReadSave();$('resumeCheckpoint').hidden=!s;$('resumeCheckpoint').textContent=s?'RESUME CHECKPOINT · '+Math.floor(s.elapsed/60)+'m '+Math.floor(s.elapsed%60)+'s':'RESUME CHECKPOINT'}
function tacticalRestore(){const s=tacticalReadSave();if(!s){notify('No valid checkpoint found.');return false}
 difficulty=s.difficulty;operationChoose(s.operationMode);$('fogOfWar').checked=s.tactical.fog;reset();
 elapsed=s.elapsed;currency=s.currency;enemyAlloy=s.enemyAlloy;uid=s.uid;nextRaid=s.nextRaid;nextEnemy=s.nextEnemy;enemyWave=s.enemyWave;nextFort=s.nextFort;nextHostileNuke=s.nextHostileNuke;nukeCharge=s.nukeCharge;airCd=s.airCd;reinforceCd=s.reinforceCd;forwardBase=s.forwardBase;strikes=s.strikes||[];queue=s.queue;squads=s.squads;buildings=s.buildings;units=s.units;operationState=s.operationState;quantum=s.quantum;
 const all=new Map(buildings.concat(units).map(a=>[a.id,a]));for(const u of units){u.target=all.get(u.targetId)||null;delete u.targetId;u.path=null}
 projectiles=(s.projectiles||[]).filter(p=>all.has(p.targetId)).map(({targetId,...p})=>({...p,target:all.get(targetId)}));setBattleSpeed(s.speed);
 tactics.formation=s.tactical.formation;tactics.fog=s.tactical.fog;tactics.rallies=s.tactical.rallies;tactics.ledger=s.tactical.ledger;
 if(s.tactical.explored?.length===tactics.explored.length)tactics.explored.set(s.tactical.explored);
 tactics.nextAI=elapsed+4;tactics.nextScan=0;navRevision++;tacticalScan(true);cam={...s.camera};constrain();updateCameraLabel();$('formation').value=tactics.formation;$('operationMode').value=s.operationMode;$('difficulty').value=s.difficulty;queueSignature='';updateHUD();notify('Checkpoint restored.');return true;
}
function initializeTactics(){
 $('tacticsToggle').onclick=()=>{const p=$('tacticalPanel');p.hidden=!p.hidden;$('tacticsToggle').setAttribute('aria-expanded',String(!p.hidden));updateHUD()};
 $('tacticsClose').onclick=()=>{$('tacticalPanel').hidden=true;$('tacticsToggle').setAttribute('aria-expanded','false')};
 $('formation').onchange=()=>{tactics.formation=$('formation').value;notify('Formation: '+tactics.formation)};
 $('stance').onchange=()=>tacticalSetStance($('stance').value);
 $('retreat').onclick=tacticalRetreat;$('rally').onclick=tacticalSetRally;$('saveCheckpoint').onclick=tacticalCheckpoint;$('resumeCheckpoint').onclick=tacticalRestore;
 tacticalRefreshCheckpoint();
}
