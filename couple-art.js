const width=960, height=430, floor=364;
const {sin,cos,PI}=Math;
const tau=2*PI;
const ink="#402933", gold="#f8cc77";
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=v=>clamp(v)**2*(3-2*clamp(v));
const mix=(a,b,p)=>a+(b-a)*p;

function brush(c) {
  c.lineJoin=c.lineCap="round";
  function paint(path,fill,stroke,size=3) {
    if (fill) { c.fillStyle=fill; c.fill(path); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=size; c.stroke(path); }
  }
  function draw(d,...style) { paint(new Path2D(d),...style); }
  function oval(x,y,w,h,fill,stroke,size,rotation=0) {
    const path=new Path2D();
    path.ellipse(x,y,w,h,rotation,0,tau);
    paint(path,fill,stroke,size);
  }
  function shade(y1,y2,...colors) {
    const g=c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function move(x,y,a=0,sx=1,sy=sx) {
    c.save();
    c.translate(x,y);
    c.rotate(a);
    c.scale(sx,sy);
  }
  return {c,draw,oval,shade,move,back:()=>c.restore()};
}

function star(p,x,y,r,color) {
  p.move(x,y,0,r/10);
  p.draw("M0-14Q1-1 10 0Q1 2 0 14Q-2 2-10 0Q-1-1 0-14",color);
  p.back();
}

function flower(p,x,y,r,angle) {
  const {c,move,oval,back}=p;
  move(x,y,angle,r/12);
  for (let i=0;i<5;i++) {
    oval(0,-6,4.9,6,"#ffe5d2","#e88078",.9);
    oval(0,-4,1.8,3,"#ed9586");
    c.rotate(tau/5);
  }
  oval(0,0,2.7,2.7,"#ffc95f","#a74d38",.8);
  back();
}

const costumes=[
  {fur:["#beb8ae","#999293","#7e757a"],cloth:["#55bcb1","#157d79","#135054"],sash:"#116965",edge:"#81dfc0"},
  {fur:["#fffef4","#fff0d6","#e6bea5"],cloth:["#fc9473","#d64e49","#972e3b"],sash:"#bd3643",edge:"#ffb48b"}
];

// A curved sleeve or trouser and its moving cuff. The paw stays round as it turns.
function limb(p,outfit,x,y,tx,ty,bend,foot=false) {
  const {draw,oval,shade,move,back}=p;
  const len=Math.hypot(tx-x,ty-y), w=foot?15:16;
  move(x,y,Math.atan2(ty-y,tx-x));
  const line='M0 0Q'+(len*.53)+' '+bend+' '+len+' 0';
  draw(line,null,ink,2*w+7);
  draw(line,null,foot?outfit.cloth[2]:outfit.cloth[1],2*w);
  if(!foot) draw('M0 -8Q'+len*.5+' '+(bend-9)+' '+(len-9)+' -8',null,outfit.edge,3);
  move(len,0,Math.atan2(-bend,len*.5));
  oval(-12,0,7,w+2,outfit.sash,ink,3);
  draw('M-14 -15Q-8 0-14 15',null,gold,4);
  oval(5,0,foot?19:16,foot?13:16,shade(-14,15,...outfit.fur),ink,3.7);
  draw("M15-4Q12-2 12 2",null,"#986a685e",2);
  back(); back();
}

export {width,height,floor,ink,gold,tau,clamp,smooth,mix,brush,star,flower,costumes,limb};
