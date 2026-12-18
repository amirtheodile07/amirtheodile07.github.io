'use strict';
// Illustrative 2D FLRW slice. Periodic five-point stencil and explicit midpoint.
function evolve() {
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
    const a2=1+.04*t;
    for(let i=0;i<a.length;i++)
      acc[i]=lap(a,i)/(dx*dx*a2)-.06/a2*b[i]+a[i]*(1-a[i]*a[i]);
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
if(typeof module!=='undefined')module.exports=evolve;
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),root=document.documentElement;
const css=k=>getComputedStyle(root).getPropertyValue('--'+k).trim();
try{root.classList.toggle('light',localStorage.theme==='light')}catch{}
function setup(id){
  const el=$(id),w=el.clientWidth,h=el.clientHeight,d=Math.min(2,devicePixelRatio);
  if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
    el.width=Math.round(w*d);el.height=Math.round(h*d);
  }
  const c=el.getContext('2d');
  c.setTransform(el.width/800,0,0,el.height/(id==='field'?510:348),0,0);
  c.clearRect(0,0,800,520);
  return c;
}
function stroke(c,points,color,width=1){
  c.beginPath();for(let p of points)c.lineTo(...p);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
const frames=evolve();
let frame=78, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function render(){
  const c=setup('field'), f=frames[frame],fg=css('fg'),bg=css('bg'),blue=css('blue'),gold=css('gold');
  const pt=(i,j,z)=>[400+(i-35.5)*7.55-(j-35.5)*2.85,237+(i-35.5)*1.1+(j-35.5)*3.07-63*z];
  const glow=c.createRadialGradient(400,250,10,400,250,339);
  glow.addColorStop(0,blue+'1a');glow.addColorStop(1,blue+'00');c.fillStyle=glow;c.fillRect(0,0,800,510);
  for(let i=0;i<=70;i+=7){
    stroke(c,[pt(i,0,-1.58),pt(i,71,-1.58)],blue+'47',.8);
    stroke(c,[pt(0,i,-1.58),pt(71,i,-1.58)],blue+'47',.8);
  }
  for(let j=0;j<72;j++){
    const line=Array.from({length:72},(_,i)=>pt(i,j,f[j*72+i]));
    const grad=c.createLinearGradient(line[0][0],0,line[71][0],0);
    for(let i=0;i<72;i++){
      const z=f[j*72+i];grad.addColorStop(i/71,z<-.12?blue:z>.12?gold:fg);
    }
    c.beginPath();for(const a of line)c.lineTo(...a);
    c.lineTo(...pt(71,j,-1.58));c.lineTo(...pt(0,j,-1.58));c.closePath();
    c.fillStyle=bg+'e0';c.fill();
    stroke(c,line,grad,1.52);
    if(j)for(let i=0;i<72;i+=3){
      stroke(c,[pt(i,j-1,f[(j-1)*72+i]),line[i]],blue+'5a',.7);
    }
  }
  $('clock').textContent='t = '+(frame/10).toFixed(1);
  $('time').value=frame;
}
function sync(){
  $('toggle').textContent=playing?'Ⅱ':'▶';
  $('toggle').setAttribute('aria-label',playing?'Pause field evolution':'Play field evolution');
}
$('toggle').onclick=()=>{playing=!playing;sync()};
$('restart').onclick=()=>{frame=0;render()};
$('time').oninput=e=>{playing=false;frame=+e.target.value;sync();render()};
const range=n=>Array.from({length:n},(_,i)=>i);
function previews(){
  // Small schematic illustrations. Quantitative plots live in the experiments.
  const g=css('gold'),b=css('blue');
  for(const id of ['kink','spectrum','topology','options','validation','rolling']){
    const c=setup(id);
    for(let i=0;i<9;i++)stroke(c,[[70+82*i,54],[70+82*i,294]],b+'22');
    if(id==='topology'){
      const dots=range(9).map(i=>[400+228*Math.cos(i*.698),174+128*Math.sin(i*.698)]);
      dots.forEach((p,i)=>{for(let j of [1,2,4])stroke(c,[p,dots[(i+j)%9]],j===1?g:b+'80',2)});
      for(let p of dots){c.beginPath();c.arc(...p,7,0,7);c.fillStyle=b;c.fill()}
    }else if(id==='spectrum'){
      const y=x=>x>.25&&x<2.25?Math.sqrt((2.25-x)*(x-.25))/x:0;
      for(let i=0;i<34;i++){c.fillStyle=b+'a0';let v=y(i/14)*141*(1+.14*Math.sin(i*31.8));c.fillRect(80+i*19,284-v,14,v)}
      stroke(c,range(300).map(i=>[85+i*2.2,284-151*y(i*2.2/266)]),g,4);
    }else if(id==='validation'){
      for(let [i,row] of [[0,[1.75,3.2,1.48,.565,.61,.86,.72,.59,.66,.92]],[1,[1.14,2.17,1.18,.62,.72,.75,.78,.67,.75,.71]]]){
        c.fillStyle=i?g:b;row.forEach((v,j)=>c.fillRect(73+j*67+i*24,290-72*v,20,72*v))
      }
    }else for(let j=0;j<18;j++){
      const pts=range(241).map(i=>{
        const x=(i-120)/120;
        const y=id==='kink'?172-91*Math.tanh(4*x+(j-9)*.15)+j*1.8:
        id==='options'?254-125*x*x-j*6+2*x*j:
        225-137/(1+Math.exp(-11*(x-.025*j)))+Math.cos(i*.8+j)*7+13*Math.sin(.16*i+j/4)+j*2;
        return [83+i*2.56+(j-9)*3,y];
      });
      stroke(c,pts,j<9?b:g,1.9);
    }
  }
}
document.querySelector('.theme').onclick=()=>{
  root.classList.toggle('light');
  try{localStorage.theme=root.classList.contains('light')?'light':'dark'}catch{}
  render();previews();
};
window.addEventListener('resize',()=>{render();previews()});
sync();render();previews();
setInterval(()=>{
  if(playing&&!document.hidden&&$('field').getBoundingClientRect().bottom>0){
    frame=(frame+1)%frames.length;render();
  }
},80);
}
