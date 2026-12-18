'use strict';
const $ = id => document.getElementById(id);
const green='#006b63', red='#ba461b', grid='#e3e7df', ink='#475851';
let seed=42, run, curves, w=20, t=138, rotation=.57, timer=null;
function reset() {
  run=Lab.simulate(seed);
  curves=new Map();
  for(let k=10;k<=90;k+=2) {
    curves.set(k,Array.from({length:253},(_,day)=>day<k ? null : run.measure(day,k)));
  }
}
function setup(id) {
  const el=$(id), W=el.clientWidth,H=el.clientHeight,d=Math.min(2,window.devicePixelRatio);
  el.width=W*d; el.height=H*d;
  const c=el.getContext('2d');
  c.scale(d,d);
  c.font='11px monospace'; c.textBaseline='middle';
  function label(x,y,str,align='center',color=ink) {
    c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y);
  }
  function line(points,color,width=1,dash=[]) {
    c.beginPath(); c.setLineDash(dash); c.strokeStyle=color;c.lineWidth=width;
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.stroke(); c.setLineDash([]);
  }
  function dot(x,y,color,r=4) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  return {W,H,c,label,line,dot};
}
function plot(prices) {
  const {W,H,c,label,line,dot}=setup(prices?'paths':'trend');
  const all=run.prices.flat();
  const bottom=prices ? Math.floor(Math.min(...all)/10)*10 : Math.min(-.2,Math.floor(Math.min(...curves.get(w).slice(w))*5)/5);
  const top=prices ? Math.ceil(Math.max(...all)/10)*10 : 1;
  const X=i=>35+(W-59)*i/252, Y=n=>H-25-(H-42)*(n-bottom)/(top-bottom);
  const ticks=prices ? Array.from({length:5},(_,i)=>bottom+(top-bottom)*i/4) : Array.from({length:Math.round(5*(1-bottom))+1},(_,i)=>1-i/5);
  for(const n of ticks) {
    line([[35,Y(n)],[X(252),Y(n)]],grid);
    label(29,Y(n),prices?String(n):n.toFixed(1),'right');
  }
  for(const i of [0,63,127,189,252]) label(X(i),H-9,i);
  c.fillStyle='#c9743810'; c.fillRect(X(127),12,X(252)-X(127),H-36);
  line([[X(127),12],[X(127),H-25]],'#ce906c',1,[3,3]);
  line([[X(t),12],[X(t),H-25]],'#657b75',1);
  if(prices) {
    const colors=['#11554d','#c67138','#578a7d','#3754a1','#955572','#909e38','#1d91aa','#533f7e'];
    run.prices.forEach((p,j)=>{
      line(p.slice(0,t+1).map((v,i)=>[X(i),Y(v)]),colors[j],1.45);
      dot(X(t),Y(p[t]),colors[j],2.7);
    });
  } else {
    line([[X(1),Y(.15)],[X(127),Y(.15)],[X(127),Y(.8)],[X(252),Y(.8)]],red,2,[5,4]);
    const values=curves.get(w);
    line(values.slice(w,t+1).map((v,i)=>[X(i+w),Y(v)]),green,2.2);
    dot(X(t),Y(values[t]),green);
  }
}
function color(v) {
  const endpoint=v<0?[193,68,25]:[0,95,90];
  return 'rgb('+endpoint.map((n,i)=>Math.round([245,244,232][i]*(1-Math.abs(v))+n*Math.abs(v))).join(',')+')';
}
function matrix() {
  const {W,H,c,label}=setup('matrix'), m=run.measure(t,w,true);
  const step=Math.min(W-27,H-57)/8, x=(W-8*step)/2+6;
  m.forEach((row,i)=>{
    const name='ABCDEFGH'[i];
    label(x+(i+.5)*step,9,name);
    label(x-12,21+(i+.5)*step,name);
    row.forEach((v,j)=>{
      c.fillStyle=color(v);
      c.fillRect(x+j*step,21+i*step,step-1,step-1);
    });
  });
  for(let i=0;i<160;i++){
    c.fillStyle=color(i/79.5-1);c.fillRect(W/2-80+i,H-12,1.2,7);
  }
  label(W/2-89,H-9,'−1','right');label(W/2+89,H-9,'+1','left');
  label(W/2,H-21,'0');
}
function surface(){
  const {W,H,c,line,dot,label}=setup('surface');
  const slope=Math.cos(rotation)*.29;
  function point(i,k,v) {
    const x=(i-90)/162-.5, y=(k-10)/80-.5;
    return [W/2+(W-92)*(.69*x+slope*y),H*.64+H*(.11*x-.24*y)-v*H*.41];
  }
  const row=k=>curves.get(k).slice(90,t+1).map((v,i)=>point(i+90,k,v));
  for(const z of [0,.5,1]){
    line([point(90,10,z),point(90,90,z),point(252,90,z)],grid);
    label(...point(90,10,z),z+'  ','right');
  }
  for(const k of [10,50,90]) {
    line([point(90,k,0),point(252,k,0)],'#c4cec6');
    const [x,y]=point(252,k,0);label(x+4,y,k+'d','left');
  }
  for(const i of [90,127,189,252]){
    const [x,y]=point(i,10,0);label(x,y+15,i);
  }
  for(let k=90;k>=10;k-=2) {
    const points=row(k);
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));
    c.lineTo(...point(t,k,0));c.lineTo(...point(90,k,0));
    c.fillStyle='rgba(230,245,234,.34)';c.fill();
    line(points,'rgba(0,101,93,.68)',1);
  }
  line(row(w),red,2.5);
  dot(...point(t,w,curves.get(w)[t]),red);
  label(W/2,H-10,'Simulation day');
}
function draw(){
  $('time').value=t;
  $('day').textContent='Day '+t;
  $('seed').textContent='Synthetic data · seed '+seed+' · 252 trading days';
  $('range').textContent='Days '+(t-w+1)+'–'+t;
  $('estimate').textContent='Estimate '+curves.get(w)[t].toFixed(3);
  $('trueValue').textContent='True '+Lab.rho(t).toFixed(2);
  if($('pair').hidden) surface(); else {plot(true);matrix();}
  plot(false);
}
function stop(){
  clearInterval(timer);timer=null;$('play').textContent='Play';
}
function updateMin(){
  const min=$('pair').hidden?90:w;
  $('time').min=min; t=Math.max(min,t);draw();
}
function mode(terrain){
  $('pair').hidden=terrain;$('surfaceBox').hidden=!terrain;
  $('standard').setAttribute('aria-pressed',!terrain);
  $('terrain').setAttribute('aria-pressed',terrain);updateMin();
}
$('terrain').onclick=()=>mode(true);
$('standard').onclick=()=>mode(false);
$('windowSize').onchange=e=>{w=parseInt(e.target.value);updateMin();};
$('next').onclick=()=>{seed++;reset();draw();};
$('time').oninput=e=>{stop();t=+e.target.value;draw();};
$('play').onclick=()=>{
  if(timer) return stop();
  if(t===252)t=+$('time').min;
  $('play').textContent='Pause';
  timer=setInterval(()=>{t++;draw();if(t>=252)stop();},80);
};
let drag;
$('surface').onpointerdown=e=>{
  drag=[e.clientX,rotation]; e.target.setPointerCapture(e.pointerId);
};
$('surface').onpointermove=e=>{
  if(!drag)return;
  rotation=Math.max(.05,Math.min(1.5,drag[1]+(e.clientX-drag[0])/150));surface();
};
$('surface').onlostpointercapture=()=>drag=null;
$('csv').onclick=e=>{
  const rows=['seed,day,window,rho,estimate,A,B,C,D,E,F,G,H'];
  for(let i=0;i<=252;i++)rows.push([seed,i,w,i?Lab.rho(i):'',curves.get(w)[i],...run.prices.map(p=>p[i])].join(','));
  const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
  e.currentTarget.href=url;e.currentTarget.download='correlations-'+seed+'-'+w+'.csv';
  setTimeout(()=>URL.revokeObjectURL(url),3000);
};
reset();draw();
window.addEventListener('resize',draw);
const scores=Lab.benchmark();
for(const result of scores) {
  const row=$('scores').insertRow();
  row.insertCell().textContent=result.window+' days';
  for(const key of ['before','first20','overall']) {
    const cell=row.insertCell();cell.textContent=result[key].toFixed(3);
    if(result[key]===Math.min(...scores.map(r=>r[key]))) cell.className='best';
  }
}
