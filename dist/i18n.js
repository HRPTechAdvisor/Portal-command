'use strict';
/* Portal Command Global Operations: local-only language engine.
   English remains the canonical simulation/UI source, and no imported string is HTML. */
(function(root){
 const builtins=root.PORTAL_LOCALES, storageKey='portal-command-language-v1', customKey='portal-command-custom-languages-v1';
 const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const messages=Object.keys(builtins.en.strings);
 const canonical=s=>String(s).trim().toLowerCase();
 const validCode=s=>typeof s==='string'&&/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(s)&&s.length<=60;
 const normalizedCode=s=>String(s).toLowerCase();
 const tokens=s=>(s.match(/\{[a-z]+\}/g)||[]).sort().join('|');
 function validatePack(raw){
   if(!raw||typeof raw!=='object'||Array.isArray(raw)||!validCode(raw.code)||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>80||!['ltr','rtl'].includes(raw.dir)||!raw.strings||typeof raw.strings!=='object'||Array.isArray(raw.strings))throw new Error('Invalid language pack. Use the provided JSON template.');
   const code=normalizedCode(raw.code);
   if(own(builtins,code))throw new Error('Use a new language code (for example es-MX); built-in packs cannot be replaced.');
   const entries=Object.entries(raw.strings);
   if(!entries.length||entries.length>2500)throw new Error('Language packs must contain 1–2500 messages.');
   const strings=Object.create(null);
   for(const [source,value] of entries){
     if(!source.trim()||source.length>500||typeof value!=='string'||!value.trim()||value.length>1500||tokens(source)!==tokens(value))throw new Error('Invalid message or placeholder: '+source.slice(0,70));
     strings[source]=value;
   }
   return {code,name:raw.name.trim(),dir:raw.dir,strings};
 }
 const registry=Object.assign(Object.create(null),builtins);
 function storageRead(k){try{return root.localStorage?.getItem(k)}catch{return null}}
 function storageWrite(k,v){try{root.localStorage?.setItem(k,v);return true}catch{return false}}
 try{
   const prior=JSON.parse(storageRead(customKey)||'[]');
   if(Array.isArray(prior))for(const data of prior.slice(0,12)){try{const p=validatePack(data);registry[p.code]=p}catch{}}
 }catch{}
 function resolve(requested){
   for(const raw of requested||[]){
     if(!validCode(raw))continue;
     const code=normalizedCode(raw);
     if(own(registry,code))return code;
     // Regional browser preferences get the supported base language.
     const base=code.split('-')[0];if(own(registry,base))return base;
   }
   return 'en';
 }
 let active=resolve([storageRead(storageKey),...(root.navigator?.languages||[]),root.navigator?.language]);
 let map,templates;
 const escaped=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 function compile(){
   map=new Map();templates=[];
   for(const [key,value] of Object.entries(registry[active].strings)){
     const k=canonical(key);map.set(k,value);
     if(!/\{[a-z]+\}/.test(key))continue;
     let regex='^',last=0,keys=[];
     for(const m of key.matchAll(/\{([a-z]+)\}/g)){
       regex+=escaped(key.slice(last,m.index));
       keys.push(m[1]);regex+=m[1]==='n'||m[1]==='m'?'([+−-]?[0-9][0-9,.]*)':m[1]==='time'?'([0-9:]+)':'(.+?)';last=m.index+m[0].length;
     }
     regex+=escaped(key.slice(last))+'$';
     templates.push({regex:new RegExp(regex,'iu'),keys,value});
   }
 }
 compile();
 function translate(source){
   if(typeof source!=='string'||active==='en'||!source.trim())return source;
   const clean=source.trim(),left=source.slice(0,source.indexOf(clean)),right=source.slice(source.indexOf(clean)+clean.length);
   let out=map.get(canonical(clean));
   if(out===undefined){
     for(const {regex,keys,value} of templates){
       const m=regex.exec(clean);if(!m)continue;
       const params=Object.create(null);keys.forEach((k,i)=>params[k]=k==='unit'?map.get(canonical(m[i+1]))||m[i+1]:m[i+1]);
       out=value.replace(/\{([a-z]+)\}/g,(_,k)=>params[k]??'');break;
     }
   }
   return out===undefined?source:left+out+right;
 }
 function applyLocale(code,persist=true){
   if(!own(registry,code))return false;
   active=code;compile();if(persist)storageWrite(storageKey,active);return true;
 }
 function addPack(raw){
   const p=validatePack(raw);
   const custom=Object.values(registry).filter(x=>!own(builtins,x.code)&&x.code!==p.code);
   if(custom.length>=12)throw new Error('Maximum 12 imported languages. Replace an existing custom pack or clear imported packs.');
   registry[p.code]=p;
   const saved=storageWrite(customKey,JSON.stringify([...custom,p]));
   return {pack:p,saved};
 }
 function createTemplate(extra=[]){
   const strings=Object.create(null);
   for(const key of [...messages,...extra])if(typeof key==='string'&&key.trim()&&key.length<=500)strings[key]=key;
   return {code:'xx',name:'Your language',dir:'ltr',strings};
 }
 const api={translate,resolve,validatePack,createTemplate,addPack,applyLocale,getLanguage:()=>registry[active],list:()=>Object.values(registry),messageCount:messages.length};
 root.PortalI18n=api;
 const d=root.document;if(!d?.createTreeWalker||!root.MutationObserver)return;
 // Keep canonical strings separately so a switch never translates a previous translation.
 const nodeState=new WeakMap(),attrState=new WeakMap(),ignored=e=>!e||!!e.closest('script,style,[data-l10n-ignore]');
 function localizeNode(node){
   if(node.nodeType!==3||ignored(node.parentElement))return;
   const current=node.nodeValue,old=nodeState.get(node);
   const source=old&&current===old.last?old.source:current;
   const output=translate(source);
   nodeState.set(node,{source,last:output});
   if(output!==current)node.nodeValue=output;
 }
 function localizeAttr(el,name){
   if(ignored(el)||!el.hasAttribute(name))return;
   let records=attrState.get(el);if(!records){records={};attrState.set(el,records)}
   const current=el.getAttribute(name),old=records[name],source=old&&old.last===current?old.source:current,output=translate(source);
   records[name]={source,last:output};if(current!==output)el.setAttribute(name,output);
 }
 const attrs=['title','aria-label'];
 function scan(node){
   if(node.nodeType===3){localizeNode(node);return}
   if(node.nodeType!==1||ignored(node))return;
   const walker=d.createTreeWalker(node,4);while(walker.nextNode())localizeNode(walker.currentNode);
   for(const name of attrs){localizeAttr(node,name);node.querySelectorAll('['+name+']').forEach(e=>localizeAttr(e,name))}
 }
 function refreshSelectors(){
   d.querySelectorAll('[data-language-select]').forEach(select=>{
     select.replaceChildren();
     for(const p of api.list()){
       const opt=d.createElement('option');opt.value=p.code;opt.textContent=p.name;opt.lang=p.code;opt.dir=p.dir;select.append(opt);
     }
     select.value=active;select.setAttribute('aria-label',translate('Language'));
   });
 }
 function redraw(){
   const p=api.getLanguage();
   d.documentElement.lang=p.code;d.documentElement.dir=p.dir;
   d.getElementById('app').dataset.language=p.code;
   d.getElementById('app').dataset.readingDirection=p.dir;
   refreshSelectors();scan(d.getElementById('app'));
 }
 function selectLanguage(code){if(applyLocale(code)){redraw();return true}return false}
 api.selectLanguage=selectLanguage;
 const observer=new root.MutationObserver(records=>{
   for(const r of records){
     if(r.type==='characterData')localizeNode(r.target);
     else if(r.type==='attributes')localizeAttr(r.target,r.attributeName);
     else for(const node of r.addedNodes)scan(node);
   }
 });
 redraw();
 observer.observe(d.getElementById('app'),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 d.querySelectorAll('[data-language-select]').forEach(select=>select.addEventListener('change',()=>selectLanguage(select.value)));
 d.getElementById('languageOpen').addEventListener('click',()=>{
   d.getElementById('help').click();const target=d.getElementById('settingsLanguage');target.focus();target.scrollIntoView({block:'nearest',behavior:'instant'});
 });
 function templateExtras(){
   const extra=[];
   const walker=d.createTreeWalker(d.getElementById('app'),4);
   while(walker.nextNode()){
     const node=walker.currentNode,src=(nodeState.get(node)?.source||node.nodeValue).trim();
     if(!ignored(node.parentElement)&&/[a-zA-Z]{2}/.test(src))extra.push(src);
   }
   for(const el of d.querySelectorAll('[title],[aria-label]'))for(const name of attrs)if(el.hasAttribute(name)&&!ignored(el))extra.push(attrState.get(el)?.[name]?.source||el.getAttribute(name));
   for(const catalog of [typeof types!=='undefined'?types:{},typeof quantumTech!=='undefined'?quantumTech:{},typeof supportTypes!=='undefined'?supportTypes:{}]){
     for(const item of Object.values(catalog))for(const key of ['name','desc'])if(item[key])extra.push(item[key]);
   }
   return extra;
 }
 function showStatus(msg,ok){for(const e of d.querySelectorAll('[data-locale-status]')){e.textContent=msg;e.dataset.ok=String(ok)}}
 d.querySelectorAll('[data-template-download]').forEach(button=>button.addEventListener('click',()=>{
   const url=URL.createObjectURL(new Blob([JSON.stringify(createTemplate(templateExtras()),null,2)],{type:'application/json'}));
   const a=d.createElement('a');a.href=url;a.download='portal-command-language-template.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }));
 d.querySelectorAll('[data-pack-upload]').forEach(input=>input.addEventListener('change',async()=>{
   const file=input.files?.[0];if(!file)return;
   try{
     if(file.size>750000)throw new Error('Language pack must be under 750 KB.');
     const {pack,saved}=addPack(JSON.parse(await file.text()));selectLanguage(pack.code);showStatus(saved?'Language pack installed.':'Language pack installed for this session only.',true);
   }catch(e){showStatus(e.message||'Unable to import language pack.',false)}
   input.value='';
 }));
})(window);
