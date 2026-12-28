'use strict';
// Operation Command: original mission modes, territory control, and local commander career.
const OPERATION_MODES={
 classic:{name:'Iron Horizon',label:'Classic Skirmish',objective:'Destroy the Crimson Dominion command core.',description:'Traditional base-building and conquest. Destroy the rival command core.'},
 dominion:{name:'Quantum Dominion',label:'Territory Dominion',objective:'Control 3 of 5 sectors for 45 seconds, or destroy the rival core.',description:'Capture strategic sectors to expand your economy and quantum network; hold three to win.'},
 supply:{name:'Alloy Frontline',label:'Supply War',objective:'Deliver 1,800 alloy by hauler before the rival, or destroy the rival core.',description:'Build refineries, deploy haulers, protect supply lines and intercept enemy convoys.'},
 survival:{name:'Last Bastion',label:'Last Bastion Survival',objective:'Defend your command core against escalating waves.',description:'Hold the line for five minutes as enemy raids grow faster and stronger.'}
};
const OPERATION_SECTORS=[
 {name:'West Relay',short:'WEST',x:610,y:295},
 {name:'North Crossing',short:'NORTH',x:1050,y:190},
 {name:'Meridian Junction',short:'MID',x:920,y:620},
 {name:'South Bastion',short:'SOUTH',x:660,y:935},
 {name:'East Foundry',short:'EAST',x:1175,y:875}
];
const CAPTURE_RADIUS=83,HOLD_TIME=45,CAREER_KEY='portal-command-career-v15';
const CAREER_RANKS=[{name:'Cadet',xp:0},{name:'Operator',xp:100},{name:'Captain',xp:260},{name:'Major',xp:500},{name:'Colonel',xp:900},{name:'General',xp:1500},{name:'Portal Marshal',xp:2500}];
let operationMode='classic',operationState=null,career=loadCareer();
function careerDefaults(){return {xp:0,matches:0,wins:0,classicWins:0,dominionWins:0,survivalWins:0,supplyWins:0,highTier:0,captures:0,medals:[]}}
function loadCareer(){const base=careerDefaults();try{const raw=JSON.parse(localStorage.getItem(CAREER_KEY)||'null');if(!raw||typeof raw!=='object')return base;for(const k of Object.keys(base)){if(k!=='medals'&&Number.isFinite(raw[k]))base[k]=Math.max(0,Math.min(1000000000,Math.floor(raw[k])))}if(Array.isArray(raw.medals))base.medals=[...new Set(raw.medals.filter(v=>['first-win','sector-master','last-bastion','quantum-pioneer','veteran'].includes(v)))];base.wins=Math.min(base.wins,base.matches);base.highTier=Math.min(base.highTier,7)}catch{}return base}
function saveCareer(){try{localStorage.setItem(CAREER_KEY,JSON.stringify(career))}catch{}}
function careerRank(){let i=0;for(let j=1;j<CAREER_RANKS.length;j++)if(career.xp>=CAREER_RANKS[j].xp)i=j;return {current:CAREER_RANKS[i],next:CAREER_RANKS[i+1]||null}}
const MEDALS={'first-win':'First victory','sector-master':'Dominion victor','last-bastion':'Bastion defender','quantum-pioneer':'Quantum pioneer','veteran':'Veteran commander'};
function careerHUD(){
 const r=careerRank(),frac=r.next?(career.xp-r.current.xp)/(r.next.xp-r.current.xp):1;
 $('careerRank').textContent=r.current.name;$('careerXP').textContent=career.xp.toLocaleString()+' XP';$('careerFill').style.width=Math.max(0,Math.min(1,frac))*100+'%';
 $('careerStats').textContent=career.wins+' wins · '+career.matches+' battles'+(r.next?' · Next: '+r.next.name:' · Highest rank');
 $('careerMedals').textContent=career.medals.length?career.medals.map(k=>MEDALS[k]).join(' · '):'Complete battles to earn medals.';
}
function operationLeave(){playing=false;modalOpen=null;setPaused(false);cancelMode();$('restartConfirm').classList.add('hidden');$('result').classList.add('hidden');$('guide').classList.remove('hidden');careerHUD();$('start').focus?.()}
function operationChoose(value){operationMode=Object.prototype.hasOwnProperty.call(OPERATION_MODES,value)?value:'classic';return operationMode}
function initializeOperations(){
 const el=$('operationMode');el.onchange=()=>{$('operationDescription').textContent=OPERATION_MODES[el.value]?.description||OPERATION_MODES.classic.description};
 el.onchange();careerHUD();$('leaveBattle').onclick=operationLeave;
 for(let i=0;i<OPERATION_SECTORS.length;i++)$('sector'+i).onclick=()=>operationFocus(i);
}
function operationReset(){
 operationState={mode:operationMode,sectors:OPERATION_SECTORS.map((s,i)=>({...s,index:i,owner:null,progress:0,contest:false,presence:[0,0]})),hold:[0,0],captures:0,losses:0,nextPressure:12,recorded:false,lastReward:0,winReason:''};
 if(operationMode==='survival'){currency+=600;nextRaid=30;nextEnemy=10}
 if(operationMode==='supply'){currency+=450;nextRaid=55;nextEnemy=14}
 const d=OPERATION_MODES[operationMode];$('missionName').textContent=d.name.toUpperCase();$('objective').textContent=d.objective;
 $('operationSummary').hidden=operationMode==='classic';$('sectorRibbon').hidden=operationMode!=='dominion';$('operationMeter').hidden=operationMode==='classic';
 $('resultCareer').textContent='';careerHUD();
}
function operationSectorCounts(secure=false){const a=[0,0];if(operationState?.mode!=='dominion')return a;for(let s of operationState.sectors){if(s.owner!==null&&(!secure||!s.contest&&Math.abs(s.progress)>=99.99))a[s.owner]++}return a}
function operationIncomeBonus(){return operationSectorCounts(true)[0]*6}
function operationEnemyIncomeBonus(){return operationSectorCounts(true)[1]*6}
function operationFluxFactor(team=0){return 1+operationSectorCounts(true)[team]*.12}
function operationSurvivalTime(){return 300}
function operationEnemyInterval(base){if(operationState?.mode!=='survival')return base;return Math.max(3,base*(.92-Math.min(.45,elapsed/650)))}
function operationRaidInterval(base){if(operationState?.mode!=='survival')return base;return Math.max(13,base*(.82-Math.min(.40,elapsed/750)))}
function operationRaidCount(base){return operationState?.mode==='survival'?base+Math.floor(elapsed/45)*2:base}
function operationDefender(u){return operationState?.mode==='dominion'&&operationState.sectors.some(s=>s.owner===1&&dist(s,u)<CAPTURE_RADIUS*.80)}
function operationCaptureWeight(u){if(u.hp<=0||u.type==='harvester'||types[u.type].air)return 0;return ['tank','siege','flak'].includes(u.type)?1.5:1}
function operationCapture(dt){
 for(let s of operationState.sectors){
  const presence=[0,0];for(const u of units){if(window.PortalTactics?window.PortalTactics.insideCircle(u.x,u.y,s.x,s.y,CAPTURE_RADIUS):dist(u,s)<CAPTURE_RADIUS)presence[u.team]+=operationCaptureWeight(u)}
  s.presence=presence;s.contest=presence[0]>0&&presence[1]>0;
  if(s.contest)continue;
  const old=s.owner;
  if(presence[0]||presence[1]){
   const team=presence[0]?0:1,dir=team===0?1:-1,rate=Math.min(20,6+3*presence[team]);
   s.progress=window.PortalTactics?window.PortalTactics.advanceCapture(s.progress,rate,dt,dir):clamp(s.progress+dir*rate*dt,-100,100);
   if(old===0&&s.progress<=0||old===1&&s.progress>=0){s.owner=null;if(old===0)operationState.losses++}
   if(s.progress>=100)s.owner=0;if(s.progress<=-100)s.owner=1;
  }else{const dest=s.owner===0?100:s.owner===1?-100:0,delta=dest-s.progress;s.progress+=Math.sign(delta)*Math.min(Math.abs(delta),4*dt)}
  if(old!==s.owner&&s.owner!==null){
   if(s.owner===0){operationState.captures++;toast('SECTOR SECURED · '+s.name.toUpperCase());burst(s.x,s.y,'#75eac5',24)}
   else{toast('RIVAL CAPTURE · '+s.name.toUpperCase());burst(s.x,s.y,'#f08b6b',20)}
  }
 }
}
function operationEnemyPressure(){
 const op=operationState;if(elapsed<op.nextPressure)return;op.nextPressure=elapsed+(difficulty==='hard'?7:difficulty==='easy'?17:11);
 const free=units.filter(u=>u.team===1&&u.hp>0&&operationCaptureWeight(u)>0&&u.order==='idle'&&!u.aiRetreat&&!operationDefender(u));if(!free.length)return;
 const targets=op.sectors.filter(s=>s.owner!==1);if(!targets.length)return;
 const target=targets.sort((a,b)=>{const score=s=>Math.min(...free.map(u=>dist(u,s)))+(s.owner===0?-65:0)+(s.presence[1]?80:0);return score(a)-score(b)})[0];
 const n=Math.min(free.length,difficulty==='hard'?5:difficulty==='easy'?2:3);
 free.sort((a,b)=>dist(a,target)-dist(b,target)).slice(0,n).forEach((u,i)=>{const angle=i/n*Math.PI*2;u.order='attackmove';u.target=null;u.tx=target.x+Math.cos(angle)*26;u.ty=target.y+Math.sin(angle)*26;u.path=null});
}
function operationTick(dt){
 const op=operationState;if(!op||op.mode==='classic')return null;
 if(op.mode==='supply'){if(tactics.ledger[0].delivered>=SUPPLY_TARGET)return {won:true,reason:'Supply objective achieved. Vanguard convoy delivered 1,800 alloy.'};if(tactics.ledger[1].delivered>=SUPPLY_TARGET)return {won:false,reason:'Dominion convoys reached the supply objective first.'};return null}
 if(op.mode==='survival')return elapsed>=operationSurvivalTime()?{won:true,reason:'Command core held for five minutes. Operation Last Bastion is complete.'}:null;
 operationCapture(dt);operationEnemyPressure();
 const secure=operationSectorCounts(true);for(let i=0;i<2;i++)op.hold[i]=secure[i]>=3?Math.min(HOLD_TIME,op.hold[i]+dt):0;
 if(op.hold[0]>=HOLD_TIME)return {won:true,reason:'Three strategic sectors held for 45 seconds. The frontier is yours.'};
 if(op.hold[1]>=HOLD_TIME)return {won:false,reason:'Crimson Dominion secured three sectors for 45 seconds. Contest their network next time.'};
 return null;
}
function operationFocus(i){if(operationState?.mode!=='dominion')return;const s=operationState.sectors[i];if(!s)return;cam.x=s.x-cw/cam.z/2;cam.y=s.y-ch/cam.z/2;constrain();notify(s.name+' · '+(s.contest?'Contested':s.owner===null?'Neutral':s.owner===0?'Vanguard controlled':'Dominion controlled'))}
function operationHUD(){
 const op=operationState;if(!op)return;
 if(op.mode==='classic'){$('operationSummary').hidden=true;return}
 $('operationSummary').hidden=false;
 if(op.mode==='supply'){const a=tactics.ledger[0].delivered,b=tactics.ledger[1].delivered;$('operationSummary').textContent='V '+Math.floor(a)+' / '+SUPPLY_TARGET+' · D '+Math.floor(b);$('operationProgress').style.width=Math.min(100,Math.max(a,b)/SUPPLY_TARGET*100)+'%';$('operationProgress').classList.toggle('hostile',b>a);return}
 if(op.mode==='survival'){
  const remain=Math.max(0,operationSurvivalTime()-elapsed);$('operationSummary').textContent='HOLD '+formatTime(remain,true)+' · RAID '+(enemyWave+1);$('operationProgress').style.width=Math.min(100,elapsed/operationSurvivalTime()*100)+'%';$('operationProgress').classList.toggle('hostile',false);return;
 }
 const counts=operationSectorCounts(true),h=op.hold,dominant=h[1]>h[0];
 $('operationSummary').textContent='V '+counts[0]+'/3 · D '+counts[1]+'/3 · HOLD '+Math.floor(Math.max(...h))+'/'+HOLD_TIME+'s';$('operationProgress').style.width=(Math.max(...h)/HOLD_TIME*100)+'%';$('operationProgress').classList.toggle('hostile',dominant);
 for(let i=0;i<op.sectors.length;i++){
  const s=op.sectors[i],b=$('sector'+i),owner=s.contest?'Contested':s.owner===0?'Vanguard':s.owner===1?'Dominion':'Neutral';
  b.classList.toggle('owned',s.owner===0&&!s.contest);b.classList.toggle('hostile',s.owner===1&&!s.contest);b.classList.toggle('contested',s.contest);b.textContent=s.short;b.setAttribute('aria-label',s.name+', '+owner+', '+Math.floor(Math.abs(s.progress))+' percent');b.title=s.name+' · '+owner;
 }
}
function operationDraw(){
 if(operationState?.mode!=='dominion')return;const c=ctx;c.save();
 for(let s of operationState.sectors){
  if(s.x<cam.x-110||s.y<cam.y-110||s.x>cam.x+cw/cam.z+110||s.y>cam.y+ch/cam.z+110)continue;
  const col=s.contest?'#eec87d':s.owner===null?'#d2c7ad':teamColor(s.owner),p=s.progress;
  c.fillStyle=col+'17';c.strokeStyle=col+'b0';c.lineWidth=2/cam.z;c.setLineDash([8,8]);c.beginPath();c.arc(s.x,s.y,CAPTURE_RADIUS,0,7);c.fill();c.stroke();c.setLineDash([]);
  if(Math.abs(p)>.1){c.strokeStyle=p>0?teamColor(0):teamColor(1);c.lineWidth=4/cam.z;c.beginPath();c.arc(s.x,s.y,CAPTURE_RADIUS,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.abs(p)/100);c.stroke()}
  c.fillStyle='#09182191';c.beginPath();c.ellipse(s.x+8,s.y+9,19,10,0,0,7);c.fill();
  poly(c,[[s.x,s.y-16],[s.x+18,s.y-5],[s.x+18,s.y+8],[s.x,s.y+18],[s.x-18,s.y+8],[s.x-18,s.y-5]],'#273840','#80959a',1.3);
  poly(c,[[s.x,s.y-16],[s.x+12,s.y-6],[s.x,s.y+4],[s.x-12,s.y-6]],col,'#dce6dc',1);
  c.fillStyle='#142630';c.fillRect(s.x-6,s.y-8,12,14);c.fillStyle=col;c.fillRect(s.x-2,s.y-7,4,7);
  c.font='800 '+Math.max(10,11/cam.z)+'px system-ui';c.textAlign='center';const l10n=t=>window.PortalI18n?.translate(t)||t;const txt=l10n(s.short)+(s.contest?' · '+l10n('CONTESTED'):'');const width=c.measureText(txt).width+12;c.fillStyle='#0b151ee6';c.fillRect(s.x-width/2,s.y+22,width,17);c.fillStyle=col;c.fillText(txt,s.x,s.y+34);
 }
 c.restore();
}
function operationMinimap(c,w,h){
 if(operationState?.mode!=='dominion')return;c.save();
 for(let s of operationState.sectors){let x=s.x/W*w,y=s.y/H*h,col=s.contest?'#f3cf7b':s.owner===null?'#c9c9b3':teamColor(s.owner);c.strokeStyle=col;c.fillStyle=col+'66';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath();c.fill();c.stroke()}
 c.restore();
}
function careerRecord(won){
 const op=operationState;if(!op||op.recorded)return {xp:0,medals:[]};op.recorded=true;
 const tier=quantum[0]?.tier||0,mult=difficulty==='hard'?1.35:difficulty==='easy'?1:1.15,raw=25+Math.min(100,Math.floor(elapsed/30)*5)+tier*10+Math.min(80,op.captures*8)+(won?100:0),xp=Math.round(raw*mult);
 career.xp+=xp;career.matches++;career.highTier=Math.max(career.highTier,tier);career.captures+=op.captures;if(won){career.wins++;career[op.mode+'Wins']++}
 const newMedals=[];function medal(id,condition){if(condition&&!career.medals.includes(id)){career.medals.push(id);newMedals.push(MEDALS[id])}}
 medal('first-win',career.wins>0);medal('sector-master',career.dominionWins>0);medal('last-bastion',career.survivalWins>0);medal('quantum-pioneer',career.highTier>=4);medal('veteran',career.matches>=10);
 op.lastReward=xp;saveCareer();careerHUD();return{xp,medals:newMedals};
}
function finishBattle(won,reason){
 if(ended)return;tacticalClearCheckpoint();ended=true;playing=false;operationState.winReason=reason;
 $('resultTitle').textContent=won?'VICTORY':'DEFEAT';$('resultText').textContent=reason+' Battle time: '+Math.floor(elapsed/60)+'m '+Math.floor(elapsed%60)+'s. Quantum tier '+quantum[0].tier+' · peak '+quantum[0].peak.toFixed(2)+'× income · '+quantum[0].abilities+' abilities used.';
 const reward=careerRecord(won);$('resultCareer').textContent='+'+reward.xp+' XP · '+careerRank().current.name+(operationState.mode==='dominion'?' · '+operationState.captures+' sectors captured':'')+(reward.medals.length?' · New medal: '+reward.medals.join(', '):'');
 appendMatchScorecard($('resultScorecard'),won?'VICTORY':'DEFEAT',difficulty,elapsed,operationState.mode);
 $('result').classList.remove('hidden');
 $('resultTactical').textContent=tactics.ledger[0].kills+' eliminations · '+tactics.ledger[0].lost+' losses · '+Math.floor(tactics.ledger[0].delivered)+' alloy delivered';
}

// Station session results stay in this tab until reload. Record once through finishBattle.
const stationResults=[];
function appendMatchScorecard(container,outcome,level,seconds,mode){
 container.innerHTML='';
 const match={outcome,level,duration:Math.floor(seconds),mode};
 stationResults.push(match);
 const bestWins=new Map();
 for(const [index,result] of stationResults.entries()){
  if(result.outcome!=='VICTORY')continue;
  const key=result.mode+'/'+result.level,best=bestWins.get(key);
  if(!best||result.duration<best.duration)bestWins.set(key,{...result,round:index+1});
 }
 if(bestWins.size){
  const heading=document.createElement('strong');
  heading.textContent='Fastest wins this session (battle time)';container.append(heading);
  for(const best of bestWins.values()){
   const line=document.createElement('div'),time=Math.floor(best.duration/60)+'m '+best.duration%60+'s';
   line.textContent=(OPERATION_MODES[best.mode]?.name||best.mode)+' · '+best.level+': '+time+' (match '+best.round+')';container.append(line);
  }
 }
 function addDownload(label,filename,rows){
  const link=document.createElement('a');link.textContent=label;link.download=filename;
  const csv='Outcome,Difficulty,Battle seconds,Operation\r\n'+rows.map(r=>[r.outcome,r.level,r.duration,r.mode].join(',')).join('\r\n')+'\r\n';
  link.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);container.append(link);
 }
 addDownload('Download match scorecard (CSV)','portal-command-'+level+'-'+outcome.toLowerCase()+'-'+match.duration+'s.csv',[match]);
 if(stationResults.length>1)addDownload('Download this session ('+stationResults.length+' matches, CSV)','portal-command-session-'+stationResults.length+'-matches.csv',stationResults);
}
