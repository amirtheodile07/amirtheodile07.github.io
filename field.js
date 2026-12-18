'use strict';
// Illustrative 2D FLRW slice. Periodic five-point stencil and explicit midpoint.
function evolve(model=1) {
  const N=72, dt=.025, dx=.32, frames=[];
  let state=89;
  const random=()=> (state=state*16807%2147483647)/2147483647-.5;
  const array=()=>new Float64Array(N*N);
  let f=array().map(random),v=array(),p=array(),u=array(),acc=array();
  const lap=(a,i)=>a[(i+N)%(N*N)]+a[(i+N*N-N)%(N*N)]+
      a[i%N===0?i+N-1:i-1]+a[i%N===N-1?i-N+1:i+1]-4*a[i];
  for(let k=0;k<20;k++) f=f.map((x,i)=>x+.21*lap(f,i));
  const mean=f.reduce((a,b)=>a+b)/f.length;
  f=f.map(x=>.65*(x-mean));
  function acceleration(a,b,t) {
    const a2=[1,1+.04*t,(1+.03*t)**(4/3),Math.exp(.04*t)][model];
    const H=[0,.02/(1+.04*t),.02/(1+.03*t),.02][model];
    for(let i=0;i<a.length;i++)
      acc[i]=lap(a,i)/(dx*dx*a2)-3*H*b[i]+a[i]*(1-a[i]*a[i]);
  }
  for(let n=0;n<=960;n++){
    if(n%4===0) frames.push(new Float32Array(f));
    acceleration(f,v,n*dt);
    for(let i=0;i<f.length;i++){p[i]=f[i]+dt*v[i]/2;u[i]=v[i]+dt*acc[i]/2}
    acceleration(p,u,(n+.5)*dt);
    for(let i=0;i<f.length;i++){f[i]+=dt*u[i];v[i]+=dt*acc[i]}
  }
  return frames;
}
// Bound Schwarzschild geodesic parameterized by Darwin anomaly.
// The orbit is integrated in the equatorial plane. Units G=c=M=1.
function geodesic(p,e=.38) {
  const steps=720, delta=2*Math.PI/steps;
  const rel=[],kepler=[];
  let phi=0,advance=0;
  for(let i=0;i<=steps*5;i++){
    const chi=i*delta, r=p/(1+e*Math.cos(chi));
    if(i>0)phi+=delta*Math.sqrt(p/(p-6-2*e*Math.cos(chi-delta/2)));
    if(i===steps)advance=phi-2*Math.PI;
    rel.push([r*Math.cos(phi),r*Math.sin(phi)]);
    if(i<=steps)kepler.push([r*Math.cos(chi),r*Math.sin(chi)]);
  }
  return {rel,kepler,advance,steps};
}
if(typeof module!=='undefined')module.exports={evolve,geodesic};
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id),root=document.documentElement;
  try{root.classList.toggle('light',localStorage.theme==='light')}catch{}
  let frames=evolve(),trajectory=geodesic(10);
  let mode='fields',playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phase={fields:78,orbit:225};
  const view=new OrbitView($('field'),render,.43,.42);
  function field(){
    const position=phase.fields,lo=Math.floor(position),f=frames[lo],g=frames[Math.min(240,lo+1)];
    const point=(i,j)=>{
      const index=j*72+i;
      return [(i-35.5)/35.5,(j-35.5)/35.5,.255*(f[index]+(g[index]-f[index])*(position-lo))];
    };
    view.mesh(72,72,point,z=>z<-.03?view.blue:z>.03?view.gold:view.fg);
    $('clock').textContent='t = '+(position/10).toFixed(1);
  }
  function orbit(){
    const {rel,kepler,steps,advance}=trajectory;
    const p=+$('size').value,unit=.81/p;
    const project=([x,y])=>view.at(x*unit,y*unit);
    const c=view.ctx;
    const index=Math.floor(phase.orbit*steps/100);
    for(let i=1;i<=5;i++){
      const points=Array.from({length:181},(_,j)=>view.at(.25*i*Math.cos(j*Math.PI/90),.25*i*Math.sin(j*Math.PI/90)));
      view.line(points,view.blue+'26');
    }
    c.setLineDash([4,6]);view.line(kepler.map(project),view.blue,1.4);c.setLineDash([]);
    const [x,y]=view.at(0,0),radius=2*unit*view.scale;
    const glow=c.createRadialGradient(x,y,radius,x,y,radius*2.2);
    glow.addColorStop(0,view.gold+'8c');glow.addColorStop(.23,view.gold+'24');glow.addColorStop(1,view.gold+'00');
    view.dot([x,y],radius*2.2,glow);
    view.dot([x,y],radius+1,view.gold);view.dot([x,y],radius,'#040609');
    // Paint approaching and receding segments separately for correct central occlusion.
    const front=([a,b])=>a*view.si+b*view.co>0;
    for(let i=0;i<index;i+=8){
      const j=Math.min(i+8,index);
      c.globalAlpha=.21+.79*Math.exp((j-index)/795);
      const section=rel.slice(i,j+1).map(project);
      if(!front(rel[i])&&section.some(([a,b])=>Math.hypot(a-x,b-y)<radius))continue;
      view.line(section,view.gold,1.65);
    }
    c.globalAlpha=1;
    const marker=project(rel[index]);
    if(front(rel[index])||Math.hypot(marker[0]-x,marker[1]-y)>radius){
      view.dot(marker,12,view.gold+'33');view.dot(marker,5,view.gold);
    }
    $('clock').textContent=(phase.orbit/100).toFixed(2)+' cycles';
    $('pValue').textContent='p = '+p.toFixed(2)+' · Δφ = '+(advance*180/Math.PI).toFixed(1)+'°';
  }
  function render(){
    if(!view.begin())return;
    if(mode==='orbit')orbit();else field();
    $('time').value=phase[mode];
  }
  function sync(){
    $('toggle').textContent=playing?'Ⅱ':'▶';
    $('toggle').setAttribute('aria-label',playing?'Pause simulation':'Play simulation');
  }
  function select(name){
    mode=name;
    const orbiting=name==='orbit';
    $('fieldSettings').hidden=orbiting;$('orbitSettings').hidden=!orbiting;
    $('time').max=orbiting?500:240;
    $('time').setAttribute('aria-label',orbiting?'Radial phase':'Simulation time');
    $('field').setAttribute('aria-label',(orbiting?'Precessing Schwarzschild orbit':'Scalar field surface')+'. Arrow keys rotate, plus and minus zoom, Home resets.');
    for(const id of ['fields','orbit'])$(id).setAttribute('aria-pressed',id===name);
    view.home=orbiting?[.48,.77]:[.43,.42];view.reset(false);render();
  }
  $('fields').onclick=()=>select('fields');
  $('orbit').onclick=()=>select('orbit');
  for(const link of document.querySelectorAll('[data-show]'))link.onclick=()=>select(link.dataset.show);
  $('background').onchange=e=>{frames=evolve(+e.target.value);render()};
  $('size').oninput=e=>{trajectory=geodesic(+e.target.value);render()};
  $('toggle').onclick=()=>{playing=!playing;sync()};
  $('restart').onclick=()=>{phase[mode]=0;render()};
  $('time').oninput=e=>{playing=false;phase[mode]=+e.target.value;sync();render()};
  function expand(){
    const open=$('studio').classList.toggle('wide');
    root.classList.toggle('locked',open);
    $('expand').textContent=open?'Close ×':'Expand ⤢';
    $('expand').setAttribute('aria-label',open?'Close expanded view':'Expand simulation');
    for(const el of document.querySelectorAll('header,footer,.intro,.chapter'))el.inert=open;
    $('expand').focus({preventScroll:true});view.redraw();
  }
  $('expand').onclick=expand;
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('studio').classList.contains('wide'))expand()});
  document.querySelector('.theme').onclick=()=>{
    root.classList.toggle('light');
    try{localStorage.theme=root.classList.contains('light')?'light':'dark'}catch{}
    render();
  };
  sync();render();
  let last=0,seen=true;
  new IntersectionObserver(([entry])=>{seen=entry.isIntersecting}).observe($('field'));
  function animate(now){
    if(playing&&seen&&now-last>=32){
      phase[mode]=(phase[mode]+Math.min(80,now-last)*(mode==='orbit'?.026:.011))%(+$('time').max);
      last=now;render();
    }else if(!playing||!seen)last=now;
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
