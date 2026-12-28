'use strict';
/* Optional 100% local WebAssembly kernel. Fallback remains authoritative when unsupported. */
(function(root){
 let kernel=null;
 const js={
   insideCircle:(x,y,cx,cy,r)=>{const dx=x-cx,dy=y-cy;return dx*dx+dy*dy<r*r},
   advanceCapture:(p,rate,dt,dir)=>Math.min(100,Math.max(-100,p+dir*rate*dt))
 };
 const api={
   insideCircle:(x,y,cx,cy,r)=>kernel?!!kernel.inside_circle(x,y,cx,cy,r):js.insideCircle(x,y,cx,cy,r),
   advanceCapture:(p,rate,dt,dir)=>kernel?kernel.advance_capture(p,rate,dt,dir):js.advanceCapture(p,rate,dt,dir),
   get backend(){return kernel?'WebAssembly':'JavaScript'}
 };
 root.PortalTactics=api;
 if(typeof root.fetch!=='function'||typeof root.WebAssembly!=='object')return;
 root.fetch('tactics.wasm?v=1.6',{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('Kernel unavailable');return r.arrayBuffer()}).then(bytes=>root.WebAssembly.instantiate(bytes)).then(result=>{
   const candidate=result.instance.exports;
   if(candidate.inside_circle(3,4,0,0,5)!==0||candidate.inside_circle(3,4,0,0,6)!==1||candidate.advance_capture(99,20,1,1)!==100||candidate.advance_capture(-99,20,1,-1)!==-100)return;
   kernel=candidate;
 }).catch(()=>{});
})(window);
