const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const bytes=fs.readFileSync(path.resolve(__dirname,'../dist/tactics.wasm'));
const {inside_circle,advance_capture}=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
test('WASM tactical kernel matches JavaScript over deterministic battlefield cases',()=>{
 let seed=987123;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
 for(let i=0;i<20000;i++){
   const x=rand()*1800,y=rand()*1100,cx=rand()*1800,cy=rand()*1100,r=1+rand()*350;
   assert.equal(!!inside_circle(x,y,cx,cy,r),Math.hypot(x-cx,y-cy)<r);
   const p=rand()*200-100,rate=rand()*20,dt=rand()*.25,dir=i%2?1:-1;
   assert.equal(advance_capture(p,rate,dt,dir),Math.max(-100,Math.min(100,p+dir*rate*dt)));
 }
 assert.equal(inside_circle(3,4,0,0,5),0);
});
test('JavaScript fallback works without network or WebAssembly support',()=>{
 const window={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist/tactics.js'),'utf8'),{window});
 assert.equal(window.PortalTactics.backend,'JavaScript');assert.equal(window.PortalTactics.insideCircle(3,4,0,0,5),false);assert.equal(window.PortalTactics.advanceCapture(98,20,.25,1),100);
});
