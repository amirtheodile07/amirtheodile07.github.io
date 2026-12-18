// European calls, no dividends. All prices and strikes are in model units.
'use strict';
const Options = (() => {
  const S=100, r=.03, low=.14, high=.42;
  function cdf(x) {
    // Abramowitz & Stegun 26.2.17
    const z=Math.abs(x), t=1/(1+.2316419*z);
    const tail=Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*
      t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
    return x<0 ? tail : 1-tail;
  }
  function call(K,T,vol) {
    const v=vol*Math.sqrt(T), d1=(Math.log(S/K)+r*T)/v+v/2;
    return S*cdf(d1)-K*Math.exp(-r*T)*cdf(d1-v);
  }
  function price(K,T,p) {
    return (1-p)*call(K,T,low)+p*call(K,T,high);
  }
  function implied(K,T,p) {
    const target=price(K,T,p);
    let a=low,b=high;
    for(let i=0;i<40;i++){
      const m=(a+b)/2;
      if(call(K,T,m)<target)a=m;else b=m;
    }
    return (a+b)/2;
  }
  function mc(K,T,p,n=50000,seed=42) {
    // Independent terminal draws from the same risk-neutral mixture.
    let state=seed, mean=0, m2=0;
    function rand(){state=state*16807%2147483647;return state/2147483647}
    for(let i=1;i<=n;i++){
      const vol=rand()<p?high:low;
      const z=Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand());
      const terminal=S*Math.exp((r-vol*vol/2)*T+vol*Math.sqrt(T)*z);
      const discounted=Math.exp(-r*T)*Math.max(terminal-K,0);
      const delta=discounted-mean;
      mean+=delta/i;m2+=delta*(discounted-mean);
    }
    return {mean,se:Math.sqrt(m2/(n-1)/n)};
  }
  return {price,implied,mc,call};
})();
if(typeof module!=='undefined')module.exports=Options;
