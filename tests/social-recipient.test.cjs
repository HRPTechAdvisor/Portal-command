const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const statement=html.match(/rec\.value=Array\.from\(rec\.options\)[^;]+;/)?.[0];
test('private recipient survives only while present in friend options',()=>{
 assert.ok(statement,'recipient selection statement missing');
 for(const [prior,values,expected] of [['gone',['friend'],'friend'],['b',['a','b'],'b'],['gone',[],''],['',['a'],'a']]){
  const rec={options:values.map(value=>({value})),value:''};
  vm.runInNewContext(statement,{rec,prior});
  assert.equal(rec.value,expected);
 }
});
