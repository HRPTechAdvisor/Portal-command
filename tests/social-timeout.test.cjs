const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').split('\n').find(l=>l.startsWith('async function api(path,data)'));
function setup(fetch){let fire,cleared=0;const api=vm.runInNewContext(source+';api',{fetch,AbortController,base:'https://example.test',token:'test',setTimeout(fn,ms){assert.equal(ms,10000);fire=fn;return 1},clearTimeout(){cleared++}});return {api,fire:()=>fire(),cleared:()=>cleared}}
test('hung fetch aborts and clears timer',async()=>{const h=setup((url,opts)=>new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(Error('aborted')))));const p=h.api('/state');h.fire();await assert.rejects(p,/Connection timed out/);assert.equal(h.cleared(),1)});
test('successful request clears timer',async()=>{const h=setup(async()=>({ok:true,json:async()=>({ok:true})}));assert.equal((await h.api('/state')).ok,true);assert.equal(h.cleared(),1)});
test('server errors preserved and timer cleared',async()=>{const h=setup(async()=>({ok:false,json:async()=>({error:'Denied'})}));await assert.rejects(h.api('/state'),/Denied/);assert.equal(h.cleared(),1)});
