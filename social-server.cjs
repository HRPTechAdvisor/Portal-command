// Dependency-free Node 22 social prototype. Run: node social-server.cjs
const http=require('node:http'),crypto=require('node:crypto');
const users=new Map(),tokens=new Map(),messages=[],parties=new Map();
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
if(path==='/join'&&req.method==='POST'){const name=clean(b.name,24);if(!name||users.size>=1000)return send(400,{error:'Name required or server full'});const id=crypto.randomUUID(),token=crypto.randomBytes(32).toString('hex');users.set(id,{id,name,seen:Date.now(),friends:new Set(),requests:new Set(),blocked:new Set(),invites:new Set(),party:null,last:0});tokens.set(token,id);return send(200,{id,token})}
const u=users.get(tokens.get((req.headers.authorization||'').replace(/^Bearer /,'')));if(!u)return send(401,{error:'Sign in required'});u.seen=Date.now();
const other=users.get(b.id),party=parties.get(u.party);
if(path==='/state'&&req.method==='GET')return send(200,{me:publicUser(u),players:[...users.values()].filter(v=>v.id!==u.id&&!u.blocked.has(v.id)&&!v.blocked.has(u.id)).map(publicUser),friends:[...u.friends],requests:[...u.requests],invites:[...u.invites],party:party?{id:u.party,leader:party.leader,members:[...party.members]}:null,messages:messages.filter(m=>!u.blocked.has(m.from)&&!users.get(m.from)?.blocked.has(u.id)&&(m.channel==='global'||m.channel==='party'&&m.audience.includes(u.id)||m.channel==='private'&&(m.from===u.id||m.to===u.id))).slice(-100)});
if(req.method!=='POST')return send(405,{error:'Method'});
if(Date.now()-u.last<500)return send(429,{error:'Slow down'});u.last=Date.now();
if(path==='/friend'&&other&&other!==u&&!other.blocked.has(u.id)&&!u.blocked.has(other.id)){if(u.requests.delete(other.id)){u.friends.add(other.id);other.friends.add(u.id)}else other.requests.add(u.id)}
else if(path==='/block'&&other&&other!==u){u.blocked.add(other.id);u.friends.delete(other.id);other.friends.delete(u.id);u.requests.delete(other.id);other.requests.delete(u.id)}
else if(path==='/party/create'&&!party){u.party=crypto.randomUUID();parties.set(u.party,{leader:u.id,members:new Set([u.id])})}
else if(path==='/party/invite'&&party?.leader===u.id&&other&&u.friends.has(other.id)){other.invites.add(u.party)}
else if(path==='/party/accept'&&!party&&u.invites.has(b.id)&&parties.has(b.id)){const p=parties.get(b.id);if(p.members.size>=8)return send(400,{error:'Party full'});u.party=b.id;p.members.add(u.id);u.invites.delete(b.id)}
else if(path==='/party/leave'&&party){party.members.delete(u.id);if(!party.members.size)parties.delete(u.party);else if(party.leader===u.id)party.leader=party.members.values().next().value;u.party=null}
else if(path==='/chat'){const body=clean(b.text,300),channel=b.channel;if(!body||!['global','party','private'].includes(channel)||channel==='party'&&!party||channel==='private'&&(!other||!u.friends.has(other.id)||other.blocked.has(u.id)))return send(400,{error:'Invalid message'});messages.push({from:u.id,name:u.name,text:body,channel,to:channel==='private'?other.id:null,audience:channel==='party'?[...party.members]:[],time:Date.now()});if(messages.length>1000)messages.shift()}
else return send(400,{error:'Action unavailable'});
send(200,{ok:true});
}catch(e){send(400,{error:'Invalid request'})}
}).listen(Number(process.env.PORT)||8080,'0.0.0.0');
