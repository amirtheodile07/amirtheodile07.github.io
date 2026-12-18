'use strict';
const $=id=>document.getElementById(id), val=id=>Number($(id).value);
try{document.documentElement.classList.toggle('light',localStorage.theme==='light')}catch{}
const blue='var(--blue)',gold='var(--gold)',rule='var(--rule)',fg='var(--fg)';
const text=(x,y,s,c='var(--soft)',a='middle')=>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" fill="'+c+'">'+s+'</text>';
const line=(pts,c=rule,w=1)=>'<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function spectrum(){
  const seed=val('seed'), values=results.spectra[seed][val('factor')];
  $('seedValue').textContent=seed;
  const X=v=>54+205*v,Y=v=>346-119*v, counts=Array(24).fill(0);
  for(const v of values)if(v<3)counts[Math.floor(v*8)]++;
  let out=text(60,27,'Sample density',blue,'start')+text(660,27,'MP reference',gold,'end');
  for(const v of [0,1,2])out+=line([[54,Y(v)],[669,Y(v)]])+text(34,Y(v)+6,v);
  for(const v of [0,.5,1,1.5,2,2.5,3])out+=text(X(v),372,v);
  counts.forEach((n,i)=>{out+=rect(X(i/8)+1,Y(n*8/60),23,119*n*8/60,blue)});
  const curve=list(301,i=>{
    const x=.25+i/150;
    return [X(x),Y(Math.sqrt(Math.max(0,(2.25-x)*(x-.25)))/(.5*Math.PI*x))];
  });
  out+=line(curve,gold,3)+text(352,402,'Covariance eigenvalue');
  out+=line([[X(2.25),70],[X(2.25),346]],gold,1.5)+text(X(2.25),60,'λ+ = 2.25',gold);
  $('hist').innerHTML=out;
  $('stats').innerHTML='Largest eigenvalue <strong>'+values[59].toFixed(3)+'</strong><br>Above 2.25 &nbsp; '+values.filter(v=>v>2.25).length+' / 60<br>Beyond plot &nbsp; '+values.filter(v=>v>=3).length;
}
function topology(){
  const [date,d,intervals]=results.topology[val('month')],e=val('threshold');
  $('date').textContent=date;$('eps').textContent=e.toFixed(3);
  const point=(i,r)=>[169+r*Math.sin(i*2*Math.PI/7),204-r*Math.cos(i*2*Math.PI/7)];
  const nodes=list(7,i=>point(i,118)),edges=nodes.map(()=>Array(7).fill(false));
  let q=0,out='',lines='';
  for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){
    if(d[q++]<=e){edges[i][j]=true;lines+=line([nodes[i],nodes[j]],blue,1.6)}
  }
  for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)for(let k=j+1;k<7;k++){
    if(edges[i][j]&&edges[j][k]&&edges[i][k])
      out+='<polygon points="'+[nodes[i],nodes[j],nodes[k]].join(' ')+'" fill="'+blue+'" opacity=".09"/>';
  }
  out+=lines;
  nodes.forEach(([x,y],i)=>{
    const [a,b]=point(i,141);
    out+=dot(x,y,6,gold)+text(a,b+7,results.tickers[i],fg);
  });
  const X=x=>393+134*x, bars=[[0,0,Infinity],...intervals],active=[0,0];
  bars.forEach(([dim,a,b],i)=>{
    const y=80+i*262/bars.length;
    out+=line([[X(a),y],[X(Math.min(b,2)),y]],dim?gold:blue,7);
    if(i===0)out+=text(677,y+5,'∞',blue);
    if(a<=e&&e<b)active[dim]++;
  });
  out+=line([[X(e),58],[X(e),344]],fg,2);
  for(const v of [0,1,2])out+=text(X(v),371,v);
  $('network').innerHTML=out+text(526,403,'Distance ε')+text(522,32,'Persistence intervals',fg)+text(170,32,'Correlation network',fg);
  $('betti').innerHTML='Components β₀ &nbsp; <strong>'+active[0]+'</strong><br>Loops β₁ &nbsp; <strong>'+active[1]+'</strong><br><br>';
}
// The surface is evaluated only when the mixture weight changes.
const smileView=new OrbitView($('sheet'),drawSmile,-.58,.39);
let smile,selectedK,selectedMonth,weight;
function drawSmile(){
  const v=smileView;
  if(!smile||!v.begin())return;
  const point=(i,j)=>[(i-25)/25,(10.5-j)/14,3.9*(smile[j][i]-smile[10][25])];
  v.mesh(51,22,point,()=>v.blue);
  const chosen=list(51,i=>v.at(...point(i,selectedMonth-3)));
  v.line(chosen,v.gold,2.8);
  v.dot(chosen[selectedK-75],5,v.gold);
  const labels=[[0,10,'K 75'],[50,10,'K 125'],[25,0,'3 mo'],[25,21,'24 mo']];
  labels.forEach(([i,j,str])=>{
    const [x,y,z]=point(i,j);
    const where=v.at(1.18*x,1.26*y,z);
    v.label(where,str);
  });
}
function options(){
  const K=val('strike'),m=val('term'),p=val('weight')/100,T=m/12;
  for(const k of ['strike','term','weight'])$(k+'V').textContent=val(k)+(k==='weight'?'%':'');
  selectedK=K;selectedMonth=m;
  if(weight!==p){
    weight=p;
    smile=list(22,j=>list(51,i=>Options.implied(i+75,(j+3)/12,p)));
  }
  drawSmile();
  const mc=Options.mc(K,T,p);
  $('quote').innerHTML='Implied vol &nbsp; <strong>'+(100*Options.implied(K,T,p)).toFixed(2)+'%</strong><br>Benchmark &nbsp; '+Options.price(K,T,p).toFixed(3)+'<br>Monte Carlo &nbsp; '+mc.mean.toFixed(3)+' ± '+mc.se.toFixed(3);
}
const data=results.scores;
const mean=[0,1,2].map(i=>data.reduce((s,row)=>s+row[i+1],0)/data.length);
const row=([label,...values])=>'<tr><td>'+label+'</td>'+values.map(x=>'<td class="'+(x===Math.min(...values)?'best':'')+'">'+x.toFixed(3)+'</td>').join('')+'</tr>';
$('rows').innerHTML=data.map(row).join('')+row(['Mean',...mean]);
function validation(){
  const year=val('year'), names=['Sample','50% shrink','MP filter'],colors=[blue,gold,fg];
  $('yearV').textContent=year;
  const Y=v=>345-85*v;
  let out=rect(50+63*(year-2012),48,60,297,rule);
  for(const n of [0,1,2,3])out+=line([[45,Y(n)],[680,Y(n)]])+text(24,Y(n)+5,n);
  data.forEach(([yr,...scores],i)=>{
    scores.forEach((v,j)=>{out+=rect(56+63*i+17*j,Y(v),14,345-Y(v),colors[j])});
    out+=text(80+63*i,376,yr);
  });
  $('bars').innerHTML=out+names.map((s,j)=>text(115+220*j,27,s,colors[j])).join('');
  const values=data[year-2012].slice(1);
  $('loss').innerHTML='Relative error<br>'+values.map((v,j)=>names[j]+' &nbsp; '+v.toFixed(3)).join('<br>')+'<br><br>Lowest error &nbsp; <strong>'+names[values.indexOf(Math.min(...values))]+'</strong>';
}
let timer;
function stop(){clearInterval(timer);timer=null;$('sweep').textContent='Sweep threshold'}
$('sweep').onclick=()=>{
  if(timer)return stop();
  $('threshold').value=0;topology();$('sweep').textContent='Pause';
  timer=setInterval(()=>{
    $('threshold').value=(val('threshold')+.01).toFixed(2);topology();
    if(val('threshold')>=2)stop();
  },45);
};
const views={spectrum,topology,options,validation};
function show(){
  stop();
  const name=Object.keys(views).find(n=>'#'+n===location.hash)||'spectrum';
  for(const key of Object.keys(views))$(key).hidden=key!==name;
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  views[name]();window.scrollTo({top:0,behavior:'instant'});
}
for(const key of Object.keys(views)){
  for(const el of $(key).querySelectorAll('input,select'))el.oninput=()=>{stop();views[key]()};
}
window.addEventListener('hashchange',show);
window.addEventListener('load',show);
show();
