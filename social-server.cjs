// Dependency-free Node 22 social prototype. Run: node social-server.cjs
const http=require('node:http'),crypto=require('node:crypto');
const users=new Map(),tokens=new Map(),messages=[],parties=new Map();
const clans=new Map(),waiting=new Set(),matches=new Map(),reports=[];
const fs=require('node:fs'),store=process.env.SOCIAL_STORE||'social-state.json';
try{const saved=JSON.parse(fs.readFileSync(store,'utf8'));for(const u of saved.users){for(const k of ['friends','requests','blocked','invites'])u[k]=new Set(u[k]||[]);u.party=null;u.seen=0;users.set(u.id,u)}for(const [k,v] of saved.tokens)tokens.set(k,v);for(const c of saved.clans||[]){c.members=new Set(c.members);clans.set(c.id,c)}}catch(e){if(e.code!=='ENOENT')console.error('Social state load failed',e.message)}
function persist(){const data={users:[...users.values()].map(u=>({...u,friends:[...u.friends],requests:[...u.requests],blocked:[...u.blocked],invites:[]})),tokens:[...tokens],clans:[...clans.values()].map(c=>({...c,members:[...c.members]}))};fs.writeFileSync(store+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(store+'.tmp',store)}

const origin=process.env.GAME_ORIGIN||'https://hrptechadvisor.github.io';
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const publicUser=u=>({id:u.id,name:u.name,online:Date.now()-u.seen<45000});
http.createServer(async(req,res)=>{
res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
const send=(status,data)=>{res.writeHead(status);res.end(JSON.stringify(data))};
if(req.method==='OPTIONS')return send(204,{});
try{
let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>8192)return send(413,{error:'Too large'})}
const b=raw?JSON.parse(raw):{},path=new URL(req.url,'http://localhost').pathname;
if(path==='/health')return send(200,{ok:true});
if(path==='/join'&&req.method==='POST'){const name=clean(b.name,24);if(!name||users.size>=1000)return send(400,{error:'Name required or server full'});const id=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex');users.set(id,{id,name,seen:Date.now(),friends:new Set(),requests:new Set(),blocked:new Set(),invites:new Set(),party:null,last:0});tokens.set(token,id);persist();return send(200,{id,token})}
const u=users.get(tokens.get((req.headers.authorization||'').replace(/^Bearer /,'')));if(!u)return send(401,{error:'Sign in required'});u.seen=Date.now();
const other=users.get(b.id),party=parties.get(u.party);
if(path==='/state'&&req.method==='GET')return send(200,{me:publicUser(u),players:[...users.values()].filter(v=>v.id!==u.id&&!u.blocked.has(v.id)&&!v.blocked.has(u.id)).map(publicUser),friends:[...u.friends],requests:[...u.requests],invites:[...u.invites],party:party?{id:u.party,leader:party.leader,members:[...party.members]}:null,clans:[...clans.values()].map(c=>({id:c.id,name:c.name,count:c.members.size})),clan:u.clan||null,waiting:waiting.has(u.id),match:[...matches.values()].find(m=>m.players.includes(u.id))||null,messages:messages.filter(m=>!u.blocked.has(m.from)&&!users.get(m.from)?.blocked.has(u.id)&&(m.channel==='global'||m.channel==='party'&&m.audience.includes(u.id)||m.channel==='private'&&(m.from===u.id||m.to===u.id))).slice(-100)});
if(req.method!=='POST')return send(405,{error:'Method'});
if(Date.now()-u.last<500)return send(429,{error:'Slow down'});u.last=Date.now();
if(path==='/friend'&&other&&other!==u&&!other.blocked.has(u.id)&&!u.blocked.has(other.id)){if(u.requests.delete(other.id)){u.friends.add(other.id);other.friends.add(u.id)}else other.requests.add(u.id)}
else if(path==='/block'&&other&&other!==u){u.blocked.add(other.id);u.friends.delete(other.id);other.friends.delete(u.id);u.requests.delete(other.id);other.requests.delete(u.id)}
else if(path==='/party/create'&&!party){u.party=crypto.randomUUID();parties.set(u.party,{leader:u.id,members:new Set([u.id])})}
else if(path==='/party/invite'&&party?.leader===u.id&&other&&u.friends.has(other.id)){other.invites.add(u.party)}
else if(path==='/party/accept'&&!party&&u.invites.has(b.id)&&parties.has(b.id)){const p=parties.get(b.id);if(p.members.size>=8)return send(400,{error:'Party full'});u.party=b.id;p.members.add(u.id);u.invites.delete(b.id)}
else if(path==='/party/leave'&&party){party.members.delete(u.id);if(!party.members.size)parties.delete(u.party);else if(party.leader===u.id)party.leader=party.members.values().next().value;u.party=null}
else if(path==='/clan/create'&&!u.clan){const name=clean(b.name,32);if(!name)return send(400,{error:'Clan name required'});const id=crypto.randomUUID();clans.set(id,{id,name,leader:u.id,members:new Set([u.id])});u.clan=id}
else if(path==='/clan/join'&&!u.clan&&clans.has(b.id)){const c=clans.get(b.id);if(c.members.size>=50)return send(400,{error:'Clan full'});c.members.add(u.id);u.clan=c.id}
else if(path==='/clan/leave'&&u.clan){const c=clans.get(u.clan);if(c){c.members.delete(u.id);if(!c.members.size)clans.delete(c.id);else if(c.leader===u.id)c.leader=c.members.values().next().value}u.clan=null}
else if(path==='/match/queue'){if([...matches.values()].some(m=>m.players.includes(u.id)))return send(400,{error:'Already matched'});waiting.add(u.id);const rival=[...waiting].find(id=>id!==u.id&&Date.now()-users.get(id).seen<45000&&!u.blocked.has(id)&&!users.get(id).blocked.has(u.id));if(rival){waiting.delete(u.id);waiting.delete(rival);const id=crypto.randomUUID();matches.set(id,{id,players:[u.id,rival],status:'lobby',ready:[]})}}
else if(path==='/match/cancel'){waiting.delete(u.id)}
else if(path==='/match/ready'){const m=matches.get(b.id);if(!m||!m.players.includes(u.id))return send(400,{error:'Lobby unavailable'});if(!m.ready.includes(u.id))m.ready.push(u.id);if(m.ready.length===2)m.status='ready'}
else if(path==='/match/leave'){const m=matches.get(b.id);if(m?.players.includes(u.id))matches.delete(b.id)}
else if(path==='/report'&&other&&other!==u){const reason=clean(b.reason,300);if(!reason)return send(400,{error:'Reason required'});const report={from:u.id,target:other.id,reason,time:Date.now()};fs.appendFileSync(store+'.reports',JSON.stringify(report)+'\\n',{mode:0o600});}
else if(path==='/chat'){const body=clean(b.text,300),channel=b.channel;if(!body||!['global','party','private'].includes(channel)||channel==='party'&&!party||channel==='private'&&(!other||!u.friends.has(other.id)||other.blocked.has(u.id)))return send(400,{error:'Invalid message'});messages.push({from:u.id,name:u.name,text:body,channel,to:channel==='private'?other.id:null,audience:channel==='party'?[...party.members]:[],time:Date.now()});if(messages.length>1000)messages.shift()}
else return send(400,{error:'Action unavailable'});
persist();send(200,{ok:true});
}catch(e){send(400,{error:'Invalid request'})}
}).listen(Number(process.env.PORT)||8080,'0.0.0.0');
