// Common-factor diffusion, sampled at daily closes. Day zero is the initial price.
'use strict';
const Lab = (() => {
  const N = 8, days = 252, change = 127;
  const rho = t => t < change ? 0.15 : 0.8;
  function normalGenerator(seed) {
    // Mulberry32 with a Box–Muller transform.
    let state = seed >>> 0;
    function uniform() {
      state = (state + 0x6D2B79F5) >>> 0;
      let x = Math.imul(state ^ state >>> 15, 1 | state);
      x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
      return (((x ^ x >>> 14) >>> 0) + 0.5) / 4294967296;
    }
    return () => Math.sqrt(-2*Math.log(uniform())) * Math.cos(2*Math.PI*uniform());
  }

  function simulate(seed) {
    const normal = normalGenerator(seed);
    const prices = Array.from({length:N}, () => [100]);
    const returns = prices.map(() => [0]);
    for (let t=1; t<=days; t++) {
      const common = Math.sqrt(rho(t))*normal();
      for (let i=0; i<N; i++) {
        const shock = common + Math.sqrt(1-rho(t))*normal();
        const r = (0.05-0.2**2/2)/days + 0.2*shock/Math.sqrt(days);
        returns[i].push(r);
        prices[i].push(prices[i][t-1]*Math.exp(r));
      }
    }
    // Prefix sums allow arbitrary trailing windows, without future observations.
    function prefix(series, other) {
      const sums = [0];
      for (let t=1; t<=days; t++)
        sums.push(sums[t-1] + series[t]*(other ? other[t] : 1));
      return sums;
    }
    const sums = returns.map(x => prefix(x));
    const products = returns.map(x => returns.map(y => prefix(x,y)));
    function measure(t,w,matrix=false) {
      if (!Number.isInteger(w) || !Number.isInteger(t) || w<2 || t<w || t>days)
        throw new RangeError('A full trailing window is required');
      const diff = a => a[t]-a[t-w];
      const s = sums.map(diff);
      const norm = s.map((v,i) => Math.sqrt(diff(products[i][i])-v*v/w));
      const corr = matrix && s.map(() => Array(N).fill(1));
      let total = 0;
      for (let i=0; i<N; i++) for (let j=0; j<i; j++) {
        const r = (diff(products[i][j])-s[i]*s[j]/w)/(norm[i]*norm[j]);
        if (matrix) corr[i][j]=corr[j][i]=r;
        total += r;
      }
      return matrix ? corr : total/(N*(N-1)/2);
    }
    return {prices,returns,measure};
  }

  function benchmark(count=100) {
    const windows = [10,20,40,60,90];
    const errors = windows.map(() => [0,0,0]);
    for (let seed=1; seed<=count; seed++) {
      const run = simulate(seed);
      windows.forEach((w,i) => {
        for (let t=90; t<=days; t++) {
          const e = (run.measure(t,w)-rho(t))**2;
          errors[i][t<change ? 0 : t<change+20 ? 1 : 2] += e;
        }
      });
    }
    return errors.map(([pre,early,late],i) => ({
      window: windows[i],
      before: Math.sqrt(pre/(37*count)),
      first20: Math.sqrt(early/(20*count)),
      overall: Math.sqrt((pre+early+late)/(163*count))
    }));
  }
  return {simulate,benchmark,N,days,change,rho};
})();
if (typeof module !== 'undefined') module.exports = Lab;
