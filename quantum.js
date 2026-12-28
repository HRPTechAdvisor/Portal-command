'use strict';
// Quantum Frontiers: fictional quantum technology, not a model of real-world physics.
// All timers are simulation-time seconds; research, income and abilities use the same match economy.
const QUANTUM_MAX_TIER=7,QUANTUM_FLUX_CAP=300,QUANTUM_MAX_NETWORK=4;
const quantumTech={
 qresearch:{name:'Quantum Research',icon:'⬡',desc:'Raise your research tier and compound alloy income'},
 qcancel:{name:'Abort Research',icon:'×',desc:'Cancel active research and recover 75% of its cost'},
 qphase:{name:'Phase Jump',icon:'◉',tier:1,cost:18,cd:24,desc:'Teleport up to 12 selected combat units to clear ground'},
 qentangle:{name:'Entangled Shield',icon:'◈',tier:2,cost:30,cd:40,desc:'Selected combat units take 45% less damage for 12s'},
 qchrono:{name:'Chrono Forge',icon:'⌛',tier:3,cost:42,cd:65,desc:'Boost deployment speed by 2.5× for 18s'},
 qecho:{name:'Fabrication Echo',icon:'✦',tier:4,cost:55,cd:80,desc:'Replicate up to six selected units at 35% alloy cost'}
};
let quantum=[],quantumPreview=null;
function quantumReset(){quantumPreview=null;quantum=[0,1].map(()=>({tier:0,flux:0,research:null,cd:{},chronoUntil:0,peak:1,spent:0,abilities:0}));}
function quantumNetwork(team=0){
 const p=power(team);if(!core(team)||p.used>p.p)return {relays:0,nexuses:0,size:0,online:false};
 const relays=buildings.filter(b=>b.team===team&&b.type==='relay'&&b.hp>0).length;
 const nexuses=buildings.filter(b=>b.team===team&&b.type==='nexus'&&b.hp>0).length;
 return {relays,nexuses,size:relays?Math.min(QUANTUM_MAX_NETWORK,relays+nexuses*2):0,online:relays>0};
}
function quantumMultiplier(team=0){
 const q=quantum[team],n=quantumNetwork(team);if(!n.online||!q||!q.tier)return 1;
 return Math.min(32,Math.pow(1.55,q.tier)*Math.pow(1.18,n.size-1));
}
// Read-only next-tier forecast: assumes current network, base production and territory.
function quantumForecast(){
 const q=quantum[0],n=quantumNetwork();if(!n.online||!q||q.tier>=QUANTUM_MAX_TIER)return null;
 const base=12+buildings.filter(b=>b.team===0&&b.type==='refinery'&&b.hp>0).length*9+buildings.filter(b=>b.team===0&&b.type==='outpost'&&b.hp>0).length*8+operationIncomeBonus();
 const nextTier=q.tier+1,factor=Math.min(32,Math.pow(1.55,nextTier)*Math.pow(1.18,n.size-1));
 return {tier:nextTier,income:Math.round(base*factor),factor};
}
function quantumFluxRate(team=0){const n=quantumNetwork(team),q=quantum[team];return n.online?1.8*n.size*Math.pow(1.3,q.tier)*operationFluxFactor(team):0}
function quantumResearchPrice(tier){return {alloy:Math.round(350*Math.pow(1.75,tier)/5)*5,flux:Math.ceil(12*Math.pow(1.45,tier)),seconds:8+4*tier}}
function quantumFunding(team){return team?enemyAlloy:currency}
function quantumSpend(team,amount){if(team)enemyAlloy-=amount;else currency-=amount}
function quantumResearchLock(team=0){
 const q=quantum[team];if(q.tier>=QUANTUM_MAX_TIER)return 'Maximum tier reached';
 if(q.research)return 'Research '+Math.ceil(q.research.left)+'s';
 if(!quantumNetwork(team).online)return 'Requires powered Portal Relay';
 const p=quantumResearchPrice(q.tier);
 if(quantumFunding(team)<p.alloy)return 'Need '+p.alloy+' alloy';
 if(q.flux<p.flux)return 'Need '+p.flux+' flux';
 return '';
}
function quantumStartResearch(team=0){
 const lock=quantumResearchLock(team);if(lock){if(!team)notify(lock);return false}
 const q=quantum[team],p=quantumResearchPrice(q.tier);
 quantumSpend(team,p.alloy);q.flux-=p.flux;q.spent+=p.alloy;q.research={...p,left:p.seconds,to:q.tier+1};
 if(!team){notify('Quantum tier '+q.research.to+' research started.');renderCards();updateHUD()}
 return true;
}
function quantumCancelResearch(){
 const q=quantum[0],r=q.research;if(!r)return false;
 currency+=Math.floor(r.alloy*.75);q.flux=Math.min(QUANTUM_FLUX_CAP,q.flux+Math.floor(r.flux*.75));q.research=null;
 notify('Research aborted · 75% alloy and flux refunded.');renderCards();updateHUD();return true;
}
function quantumCandidates(team=0){return (team===0?selection:units).filter(u=>!u.building&&u.team===team&&u.hp>0&&u.type!=='harvester')}
function quantumEchoCost(arr){return Math.ceil(arr.reduce((n,u)=>n+types[u.type].cost*.35,0))}
function quantumAbilityLock(k,team=0){
 const q=quantum[team],t=quantumTech[k],n=quantumNetwork(team);if(!t)return 'Unknown ability';
 if(!n.online)return 'Requires powered Portal Relay';
 if(q.tier<t.tier)return 'Unlock at tier '+t.tier;
 if((q.cd[k]||0)>0)return 'Cooldown '+Math.ceil(q.cd[k])+'s';
 if(q.flux<t.cost)return 'Need '+t.cost+' flux';
 if(k==='qphase'||k==='qentangle'||k==='qecho'){
  const selected=quantumCandidates(team),cap=k==='qphase'?12:k==='qentangle'?24:6;
  if(!selected.length)return 'Select combat units';
  if(team===0&&selected.length>cap)return 'Select up to '+cap+' units';
  if(k==='qecho'){
   if(team===0&&units.filter(u=>u.team===0&&u.hp>0).length+queue.length+selected.length>80)return 'Force limit';
   if(quantumFunding(team)<quantumEchoCost(selected))return 'Need '+quantumEchoCost(selected)+' alloy';
  }
 }
 return '';
}
function quantumPay(k,team=0){const q=quantum[team],t=quantumTech[k];q.flux-=t.cost;q.cd[k]=t.cd;q.abilities++}
function quantumPhaseRange(){return 420+quantum[0].tier*40}
function quantumSpace(u,p,ignore,planned){
 if(p.x<u.r+5||p.x>W-u.r-5||p.y<u.r+5||p.y>H-u.r-5)return false;
 if(!types[u.type].air&&blockedAt(u,p.x,p.y))return false;
 if(buildings.some(b=>b.hp>0&&dist(b,p)<b.r+u.r+3))return false;
 if(units.some(b=>b.hp>0&&!ignore.has(b)&&!!types[b.type].air===!!types[u.type].air&&dist(b,p)<b.r+u.r+6))return false;
 return !planned.some(v=>!!types[v.u.type].air===!!types[u.type].air&&dist(v,p)<v.u.r+u.r+6);
}
// Atomic formation planning: a failed placement consumes no resources and moves no units.
function quantumPlan(arr,center,phase){
 if(!Number.isFinite(center.x)||!Number.isFinite(center.y)||center.x<0||center.x>W||center.y<0||center.y>H)return null;
 const ignore=new Set(phase?arr:[]),placed=[];
 const offsets=[{x:0,y:0}];for(let ring=1;ring<=5;ring++){const n=ring*8,rad=ring*32;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;offsets.push({x:Math.cos(a)*rad,y:Math.sin(a)*rad})}}
 for(let u of arr){let p=offsets.map(o=>({x:center.x+o.x,y:center.y+o.y})).find(p=>(!phase||dist(u,p)<=quantumPhaseRange())&&quantumSpace(u,p,ignore,placed));if(!p)return null;placed.push({...p,u})}
 return placed;
}
function quantumCenter(arr){return{x:arr.reduce((n,u)=>n+u.x,0)/arr.length,y:arr.reduce((n,u)=>n+u.y,0)/arr.length}}
function quantumPhase(p){
 const lock=quantumAbilityLock('qphase');if(lock){notify(lock);return false}
 const arr=quantumCandidates(),plan=quantumPlan(arr,p,true);if(!plan){notify('Phase destination blocked or out of range. Choose nearby clear ground.');return false}
 quantumPay('qphase');for(let d of plan){const u=d.u;burst(u.x,u.y,'#bd9dff',14);u.x=u.tx=d.x;u.y=u.ty=d.y;u.order='idle';u.target=null;u.path=null;burst(d.x,d.y,'#bfa4ff',16);marks.push({x:d.x,y:d.y,r:u.r+10,life:.9,max:.9,green:true})}
 cancelMode();toast('PHASE JUMP • '+arr.length+' UNITS');notify('Phase jump complete.');updateHUD();return true;
}
function quantumActivate(k){
 if(k==='qresearch')return quantumStartResearch();if(k==='qcancel')return quantumCancelResearch();
 const lock=quantumAbilityLock(k);if(lock){notify(lock);return false}
 const q=quantum[0],arr=quantumCandidates();
 if(k==='qphase'){buildMode=buildMode===k?null:k;wallStart=null;setInteractionMode('auto',false);attackMode=false;$('attack').classList.remove('active');$('attack').setAttribute('aria-pressed','false');setModeHint();refreshCards();notify(buildMode?'Select clear ground within '+quantumPhaseRange()+' range.':'Phase jump cancelled.');return true}
 if(k==='qentangle'){quantumPay(k);for(const u of arr){u.quantumShieldUntil=elapsed+12;burst(u.x,u.y,'#bfa4ff',12)}toast('ENTANGLED SHIELD • 12s');notify('Selected units have 45% damage resistance.')}
 else if(k==='qchrono'){quantumPay(k);q.chronoUntil=elapsed+18;toast('CHRONO FORGE • 2.5×');notify('Deployment speed boosted for 18 seconds.')}
 else if(k==='qecho'){const plan=quantumPlan(arr,quantumCenter(arr),false);if(!plan){notify('Insufficient room for fabrication. Move the squad into open terrain.');return false}const cost=quantumEchoCost(arr);quantumSpend(0,cost);quantumPay(k);for(const d of plan){let u=addUnit(d.u.type,0,d.x,d.y);u.hp=Math.max(1,u.max*.6);burst(d.x,d.y,'#bfa4ff',16)}toast('FABRICATION ECHO • '+arr.length+' UNITS');notify(arr.length+' copies deployed at 60% health.')}
 else return false;
 updateHUD();return true;
}
function quantumDamageFactor(a){return a.quantumShieldUntil>elapsed?.55:1}
function quantumProductionFactor(){return quantum[0]?.chronoUntil>elapsed&&quantumNetwork().online?2.5:1}
function quantumTick(dt){
 for(let team=0;team<2;team++){
  const q=quantum[team],network=quantumNetwork(team);
  for(const k of Object.keys(q.cd))q.cd[k]=Math.max(0,q.cd[k]-dt);
  if(network.online){q.flux=Math.min(QUANTUM_FLUX_CAP,q.flux+dt*quantumFluxRate(team));if(q.research){
   q.research.left-=dt;if(q.research.left<=0){q.tier=q.research.to;q.research=null;if(!team){toast('QUANTUM TIER '+q.tier+' UNLOCKED');notify('Income accelerated to '+quantumMultiplier().toFixed(2)+'×.');if(tab==='quantum')renderCards()}}
  }}
  q.peak=Math.max(q.peak,quantumMultiplier(team));
 }
 // Rival AI uses the same relay, flux, research costs and cooldowns, with difficulty-based limits.
 if(buildMode==='qphase'&&!quantumNetwork().online){cancelMode();notify('Phase jump cancelled · relay network offline.')}
 const enemy=quantum[1],limit=difficulty==='hard'?5:difficulty==='easy'?1:3;
 if(elapsed>95&&enemy.tier<limit&&!enemy.research&&!quantumResearchLock(1))quantumStartResearch(1);
 if(elapsed>110&&difficulty!=='easy'&&enemy.tier>=2&&!quantumAbilityLock('qentangle',1)){
  const arr=quantumCandidates(1).filter(u=>u.order==='attackmove'||u.hp<u.max*.75).slice(0,8);
  if(arr.length>=3){quantumPay('qentangle',1);for(const u of arr)u.quantumShieldUntil=elapsed+12;toast('ENEMY ENTANGLEMENT DETECTED')}
 }
}
function quantumCardDetails(k){
 const q=quantum[0],t=quantumTech[k];
 if(k==='qresearch'){const p=quantumResearchPrice(q.tier);return {price:q.tier===QUANTUM_MAX_TIER?'MAX':'◆ '+p.alloy,stat:q.tier===QUANTUM_MAX_TIER?'Tier 7':p.flux+' flux · '+p.seconds+'s',desc:q.research?'Tier '+q.research.to+' researching':q.tier===QUANTUM_MAX_TIER?'Maximum tier reached':'Tier '+(q.tier+1)+' · '+Math.pow(1.55,q.tier+1).toFixed(2)+'× base income'}}
 if(k==='qcancel')return {price:'75% refund',stat:'Abort',desc:t.desc};
 return {price:t.cost+' flux',stat:k==='qecho'? '◆ '+quantumEchoCost(quantumCandidates()):'TIER '+t.tier,desc:t.desc};
}
function quantumRenderCards(){
 const q=quantum[0],list=['relay','nexus','qresearch',...(q.research?['qcancel']:[]),'qphase','qentangle','qchrono','qecho'];
 $('catalogTitle').textContent='QUANTUM FRONTIERS';$('catalogCount').textContent='Tier '+q.tier+'/'+QUANTUM_MAX_TIER;$('cards').innerHTML='';
 for(const k of list){
  const t=types[k]||quantumTech[k],b=document.createElement('button');b.className='card quantumCard';b.dataset.key=k;
  const d=quantumTech[k]?quantumCardDetails(k):{price:'◆ '+t.cost,stat:Math.abs(t.power)+' power',desc:t.desc};
  b.innerHTML='<span class="cardArt quantumArt"><i aria-hidden="true">'+t.icon+'</i></span><span class="cardCopy"><b>'+t.name+'</b><em>'+d.desc+'</em></span><span class="cardMeta"><small class="qprice">'+d.price+'</small><span class="cardStat">'+d.stat+'</span><span class="locked"></span></span>';
  b.onclick=()=>{const lock=actionLock(k);if(lock){notify(lock);return}if(types[k])setBuild(k);else quantumActivate(k)};
  $('cards').append(b)
 }
 refreshCards();
}
function quantumRefreshCard(k,b){
 if(!quantumTech[k])return;
 const d=quantumCardDetails(k),p=b.querySelector('.qprice'),stat=b.querySelector('.cardStat'),em=b.querySelector('em');
 if(p&&p.textContent!==d.price)p.textContent=d.price;if(stat&&stat.textContent!==d.stat)stat.textContent=d.stat;if(em&&em.textContent!==d.desc)em.textContent=d.desc;
}
function quantumHUD(){
 const q=quantum[0],n=quantumNetwork(),factor=quantumMultiplier(),rate=quantumFluxRate(),r=q.research;
 $('flux').textContent=String(Math.floor(q.flux));$('fluxFill').style.width=(q.flux/QUANTUM_FLUX_CAP*100)+'%';
 $('quantumTier').textContent='T'+q.tier+' · '+factor.toFixed(2)+'×';$('fluxRate').textContent=n.online?'+'+rate.toFixed(1)+'/s':'Relay offline';
 $('qSummary').hidden=tab!=='quantum';$('commandDock').classList.toggle('quantumOpen',tab==='quantum');$('qNetwork').textContent=n.online?n.size+'/'+QUANTUM_MAX_NETWORK+' network · '+rate.toFixed(1)+' flux/s':owned('relay')?'Restore power to the relay network.':'Build a powered Portal Relay to start.';
 $('qGrowth').textContent='×'+factor.toFixed(2);const forecast=tab==='quantum'?quantumForecast():null;$('qProjection').textContent=forecast?'◆ '+forecast.income+'/s':'—';$('qEnemy').textContent='Rival T'+quantum[1].tier;
 $('qResearch').textContent=r?(n.online?'Research T'+r.to+' · '+Math.ceil(r.left)+'s':'Research paused · relay offline'):q.tier===QUANTUM_MAX_TIER?'Maximum research tier':'Research tier '+q.tier+'/'+QUANTUM_MAX_TIER;
 for(let i=1;i<=QUANTUM_MAX_TIER;i++){$('qTier'+i).classList.toggle('achieved',i<=q.tier);$('qTier'+i).classList.toggle('inProgress',i===r?.to)}
 $('qProgress').style.width=(r?(1-r.left/r.seconds)*100:q.tier/QUANTUM_MAX_TIER*100)+'%';
 $('qChrono').hidden=!(q.chronoUntil>elapsed);$('qChrono').textContent='CHRONO '+Math.ceil(Math.max(0,q.chronoUntil-elapsed))+'s';
 if(tab==='quantum')$('catalogCount').textContent='Tier '+q.tier+'/'+QUANTUM_MAX_TIER;
}
function quantumDraw(){
 const c=ctx;c.save();
 // Gameplay-readable field visualization for an active relay network and entangled units.
 for(const b of buildings){if(b.hp<=0||!['relay','nexus'].includes(b.type)||!powered(b))continue;const col=b.team?'#fb9875':'#b6a1ff',r=b.r+10+(!uiPrefs.reduced?4*Math.sin(elapsed*2+b.id):0);c.strokeStyle=col+'aa';c.lineWidth=2/cam.z;c.setLineDash([6,6]);c.beginPath();c.arc(b.x,b.y,r,0,Math.PI*2);c.stroke()}
 c.setLineDash([]);
 for(const u of units){if(!(u.quantumShieldUntil>elapsed)||u.hp<=0)continue;c.strokeStyle='#c8b4ff';c.fillStyle='#9579f52a';c.lineWidth=2/cam.z;c.beginPath();c.arc(u.x,u.y,u.r+5,0,Math.PI*2);c.fill();c.stroke()}
 c.restore();
}
function quantumDrawTarget(){
 const c=ctx,arr=quantumCandidates();if(!hover||!arr.length)return;
 const center=quantumCenter(arr),r=quantumPhaseRange();
 const key=arr.map(u=>u.id).join(',')+':'+Math.round(hover.x/5)+':'+Math.round(hover.y/5)+':'+navRevision;
 if(!quantumPreview||key!==quantumPreview.key||elapsed-quantumPreview.time>.25)quantumPreview={key,time:elapsed,valid:!quantumAbilityLock('qphase')&&!!quantumPlan(arr,hover,true)};const valid=quantumPreview.valid;
 c.save();c.strokeStyle='#bfa4ff91';c.setLineDash([8,6]);c.lineWidth=2/cam.z;c.beginPath();c.arc(center.x,center.y,r,0,Math.PI*2);c.stroke();c.setLineDash([]);
 c.strokeStyle=valid?'#e3d4ff':'#ff8f81';c.fillStyle=valid?'#bfa4ff30':'#ff72682a';c.beginPath();c.arc(hover.x,hover.y,25,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.moveTo(hover.x-34,hover.y);c.lineTo(hover.x+34,hover.y);c.moveTo(hover.x,hover.y-34);c.lineTo(hover.x,hover.y+34);c.stroke();c.restore();
}
