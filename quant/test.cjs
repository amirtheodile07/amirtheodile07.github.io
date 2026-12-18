const assert = require('node:assert/strict');
const {simulate,benchmark,rho} = require('./model.js');
const a=simulate(42);
assert.deepEqual(a.returns,simulate(42).returns);
assert.notDeepEqual(a.returns,simulate(43).returns);
assert.equal(rho(126),0.15);
assert.equal(rho(127),0.8);
assert.throws(()=>a.measure(19,20),RangeError);
for (const p of a.prices) {
  assert.equal(p.length,253);
  assert.ok(p.every(x=>x>0 && Number.isFinite(x)));
}
// Compare with direct centering, independently of the prefix-sum implementation.
for (const [t,w] of [[10,10],[126,60],[127,20],[144,40],[252,90]]) {
  const z=a.returns.map(x=>{
    const data=x.slice(t-w+1,t+1);
    const mean=data.reduce((v,y)=>v+y,0)/w;
    const centered=data.map(y=>y-mean);
    return centered.map(y=>y/Math.hypot(...centered));
  });
  const m=a.measure(t,w,true);
  let sum=0;
  m.forEach((row,i)=>row.forEach((x,j)=>{
    const expected=z[i].reduce((v,y,k)=>v+y*z[j][k],0);
    assert.ok(Math.abs(x-expected)<1e-10);
    assert.equal(x,m[j][i]);
    if(i<j) sum+=x;
  }));
  assert.ok(Math.abs(sum/28-a.measure(t,w))<1e-10);
}
const results=benchmark();
assert.ok(results[0].before>results[4].before);
assert.ok(results[0].first20<results[4].first20);
console.table(results);
