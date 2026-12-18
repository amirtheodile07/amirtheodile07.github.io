// Orthographic camera. Each scene supplies physical coordinates in a common view box.
class OrbitView {
  constructor(canvas,paint,azimuth=.44,elevation=.42) {
    this.el=canvas;
    this.home=[azimuth,elevation];
    this.paint=paint;
    this.reset(false);
    const held=new Map();
    const separation=()=>{const [a,b]=held.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      held.set(e.pointerId,[e.clientX,e.clientY]);
    };
    canvas.onpointermove=e=>{
      const old=held.get(e.pointerId);
      if(!old)return;
      const d=held.size===2?separation():0;
      held.set(e.pointerId,[e.clientX,e.clientY]);
      if(held.size===1)this.move((e.clientX-old[0])*.009,(e.clientY-old[1])*.007);
      else if(d>0)this.zoom(separation()/d);
    };
    canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>held.delete(e.pointerId);
    canvas.ondblclick=()=>this.reset();
    canvas.onkeydown=e=>{
      const action={ArrowRight:[.12,0],ArrowLeft:[-.12,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];
      if(action)this.move(...action);
      else if(['+','='].includes(e.key))this.zoom(1.14);
      else if(e.key==='-')this.zoom(1/1.14);
      else if(e.key==='Home')this.reset();
      else return;
      e.preventDefault();
    };
    const tools=canvas.parentElement.querySelector('[data-camera]');
    tools.innerHTML='<button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Reset camera">Reset view</button>';
    const [minus,plus,reset]=tools.children;
    minus.onclick=()=>this.zoom(1/1.18);plus.onclick=()=>this.zoom(1.18);reset.onclick=()=>this.reset();
    this.observer=new ResizeObserver(()=>this.redraw());
    this.observer.observe(canvas);
  }
  redraw(){if(!this.pending)this.pending=requestAnimationFrame(()=>{this.pending=0;if(this.el.clientWidth)this.paint()})}
  reset(update=true){[this.az,this.elv]=this.home;this.mag=1;if(update)this.redraw()}
  move(yaw,pitch){this.az+=yaw;this.elv=Math.max(.08,Math.min(1.48,this.elv+pitch));this.redraw()}
  zoom(scale){this.mag=Math.max(.62,Math.min(2.55,this.mag*scale));this.redraw()}
  begin(){
    const el=this.el,w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return false;
    const d=Math.min(2,window.devicePixelRatio||1);
    if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
      el.width=Math.round(w*d);el.height=Math.round(h*d);
    }
    const c=this.ctx=el.getContext('2d');
    c.setTransform(el.width/w,0,0,el.height/h,0,0);c.clearRect(0,0,w,h);
    const co=this.co=Math.cos(this.az),si=this.si=Math.sin(this.az);
    const e=Math.sin(this.elv),f=Math.cos(this.elv);
    const scale=this.scale=this.mag*Math.min(w/2.86,h/(1.14+2.45*e));
    this.at=(x,y,z=0)=>[w/2+scale*(co*x-si*y),h*.49+scale*(e*(si*x+co*y)-f*z)];
    const style=getComputedStyle(el);
    const color=(key,alt)=>style.getPropertyValue('--'+key).trim()||alt;
    this.bg=color('bg','#fffefa');this.gold=color('gold','#ba461b');this.blue=color('blue','#006b63');this.fg=color('fg','#182724');
    this.width=w;this.height=h;
    c.lineJoin='round';c.lineCap='round';
    return true;
  }
  line(points,col,width=1,fill){
    const c=this.ctx;c.beginPath();
    for(const point of points)c.lineTo(point[0],point[1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
  }
  dot(point,r,col){
    const c=this.ctx;c.fillStyle=col;c.beginPath();c.arc(point[0],point[1],r,0,2*Math.PI);c.fill();
  }
  label(point,str,col=this.fg){
    const c=this.ctx;c.font='12px monospace';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
    c.fillText(str,point[0],point[1]);
  }
  // Traverse parallel strips from the far side. Switch slicing axis at a quarter turn.
  mesh(nx,ny,point,shade){
    const swap=Math.abs(this.si)>Math.abs(this.co);
    const rows=swap?nx:ny,cols=swap?ny:nx;
    const reverse=(swap?this.si:this.co)<0;
    let last=null;
    for(let r=0;r<rows;r++){
      const j=reverse?rows-1-r:r;
      const xyz=Array.from({length:cols},(_,i)=>swap?point(j,i):point(i,j));
      const now=xyz.map(p=>this.at(...p));
      if(last){
        this.line(now.concat(last.slice().reverse()),null,0,this.bg);
        for(let i=0;i<cols;i+=3)this.line([last[i],now[i]],this.blue+'60',.7);
      }
      const grad=this.ctx.createLinearGradient(...now[0],...now[cols-1]);
      for(let i=0;i<cols;i++)grad.addColorStop(i/(cols-1),shade(xyz[i][2],i,j));
      this.line(now,grad,this.width>530?1.18:.92);
      last=now;
    }
  }
}
