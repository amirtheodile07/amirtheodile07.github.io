// Run with node test-views.cjs. Tests the browser demonstration, not the Python solver.
const assert=require('node:assert/strict');
const {evolve,geodesic}=require('./field.js');
const initial=evolve(0)[0];
const snapshot=[];
for(let model=0;model<4;model++){
  const frames=evolve(model);
  assert.equal(frames.length,241);
  assert.deepEqual(frames[0],initial);
  assert.ok(frames.every(frame=>frame.length===72*72 && frame.every(Number.isFinite)));
  snapshot.push(frames[220][0]);
}
assert.equal(new Set(snapshot).size,4);
for(const p of [8,10,20]){
  const {rel,kepler,advance,steps}=geodesic(p);
  assert.ok(advance>0);
  assert.ok(Math.abs(Math.hypot(...rel[0])-p/1.38)<1e-9);
  assert.ok(Math.abs(Math.hypot(...rel[steps/2])-p/.62)<1e-9);
  assert.ok(Math.abs(kepler[steps][1])<1e-10);
  // The limit of a small radial perturbation has constant angular advance.
  assert.ok(Math.abs(geodesic(p,0).advance-2*Math.PI*(Math.sqrt(p/(p-6))-1))<1e-9);
}
assert.ok(geodesic(8).advance>geodesic(20).advance);
console.log('All field and orbit checks passed.');
