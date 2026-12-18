const assert=require('node:assert/strict');
const {price,implied,mc,call}=require('./options.js');
assert.ok(Math.abs(call(100,1,.2)-9.41340338)<.00002);
for(const T of [.25,.5,1,2])for(const p of [0,.25,.5,1]){
  let last=Infinity,prevSlope=-1;
  for(let K=75;K<=125;K++){
    const c=price(K,T,p), v=implied(K,T,p);
    assert.ok(Math.abs(call(K,T,v)-c)<1e-7);
    assert.ok(c<=last && c>=Math.max(0,100-K*Math.exp(-.03*T))-1e-6);
    if(K>75){assert.ok(c-last>=prevSlope-1e-6);prevSlope=c-last}
    last=c;
  }
  const {mean,se}=mc(100,T,p);
  assert.ok(Math.abs(mean-price(100,T,p))<4*se);
}
console.log('Call benchmark, price bounds, convexity, implied-volatility inversion and simulation checks passed.');
