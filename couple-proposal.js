// Moonlit proposal. Times are in seconds. Positions are relative to the
// centre of the boards, with the third axis pointing towards the audience.
import {costumes,ink,gold,tau,clamp,smooth,mix,star,flower,limb} from "./couple-art.js";
const {sin,cos,PI}=Math;
export const storyHeight=526, duration=35;
export const chapters=[
  {at:0,name:"牵手",description:"小鼠和小兔在灯下相向走来，轻轻牵住彼此的手"},
  {at:7.2,name:"求婚",description:"小鼠单膝跪下，打开戒盒。小兔点头答应，伙伴们跳起来鼓掌"},
  {at:17,name:"亲亲抱抱",description:"两人紧紧相拥，闭上眼睛亲了两下"},
  {at:23.6,name:"公主抱",description:"小鼠托住小兔的背和膝弯，抱着她转了两圈"}
];
const lines=[
  [0,0,"我想和你一起，看遍这世上的山山水水。"],
  [3.6,0,"可我最喜欢的，还是牵着你的手，一起回家。"],
  [7.2,0,"往后下雨，我来撑伞。天冷了，手就放我口袋里。"],
  [11.1,0,"你愿意嫁给我吗？"],
  [14.6,1,"我愿意！那个口袋，要给我留一辈子哦。"],
  [17,0,"好，给你留一辈子。"],
  [19.9,1,"刚才那一下太快了，再亲一下嘛。"],
  [23.6,1,"还要公主抱！要转两圈！"],
  [25.9,0,"好，抱稳啦！"],
  [29.25,1,"一圈……两圈！先别放我下来。"],
  [32,1,"今天就这样，抱我回家吧。"]
];
export function caption(t,name="") {
  const [at,speaker,text]=lines.findLast(([start])=>t>=start) || lines[0];
  const prefix=at===11.1 && name ? name+"，" : "";
  return {at,speaker:speaker?"小兔":"小鼠",text:prefix+text};
}

const ramp=(t,lo,hi)=>smooth((t-lo)/(hi-lo));
const hold=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d);
const bump=(t,mid,length)=>smooth(1-Math.abs(t-mid)/length);
const jump=(t,start,length)=>Math.max(0,1-((t-start)*2/length-1)**2);
const lerp=(a,b,r)=>a.map((v,i)=>mix(v,b[i],r));
const plus=([x,y,z],a,b,d=0)=>[x+a,y+b,z+d];

export function choreography(t) {
  const walk=hold(t,.4,3.4,6.8,8.5);
  const holdHands=hold(t,2.6,3.6,6.7,7.7);
  const kneel=hold(t,7.65,9.25,15.55,16.95);
  const ring=hold(t,8.85,9.45,15.7,16.15);
  const open=hold(t,9.15,10.75,15.7,16.35);
  const joy=ramp(t,14.6,14.95);
  const embrace=ramp(t,16.1,17.8);
  const kiss=hold(t,18.25,18.8,19.36,19.85)+hold(t,21.18,21.76,22.83,23.4);
  const bend=hold(t,23.78,24.54,24.63,25.45);
  const lift=ramp(t,24.43,25.65);
  // Accelerate into two complete turns, then settle without a sudden stop.
  const u=clamp((t-26)/5.7);
  const angle=2*tau*(u-.82*sin(u*tau)/tau);
  const spin=sin(PI*u);
  return {walk,holdHands,kneel,ring,open,joy,embrace,kiss,bend,lift,angle,spin};
}

function heart(p,x,y,r,a=0) {
  p.move(x,y,a,r/15);
  p.draw("M0 15C-32-7-10-22 0-10C11-22 30-7 0 15",p.shade(-15,16,"#ff9e92","#dc3455"),"#fff4cf",2);
  p.oval(-8,-8,3.2,2.2,"#fffcec");
  p.back();
}

// A cluster is tethered to the railing. Each balloon has its own drift.
function balloons(p,t,side) {
  const {draw,oval,shade,move,back,c}=p;
  const dyes=[["#fff1da","#f6b9a6","#be6256"],["#fffad2","#f7ce75","#bb7642"],
    ["#fdaca0","#ea5361","#9e334b"],["#fffff3","#ffedcd","#c7976c"],["#a8f3d9","#53bcb0","#206064"]];
  move(side>0?960:0,0,0,side>0?-1:1,1);
  const bunch=[[44,101,31,1],[110,116,30,2],[172,123,23,0],[236,160,22,1],
    [99,200,32,0],[49,177,29,4],[198,193,32,2],[225,226,21,3],[142,171,27,1],[159,227,26,0],[75,235,22,3]];
  bunch.forEach(([x,y,r,n],i)=>{
    const dx=sin(t*1.32+i+side)*6,dy=cos(t*1.5+side+i*.55)*5;
    const ox=x+dx,oy=y+dy;
    draw('M'+ox+' '+oy+'Q'+(ox+dx*2)+' '+(oy+62)+' '+(136+i*3)+' 345',null,"#ffe4ba99",1.1);
    move(ox,oy,(x-150)*.002+dx*.017,r/29);
    const colors=dyes[n];
    draw("M0 31L-5 40Q0 43 5 40Z",colors[2],colors[0],1.2);
    const glow=c.createRadialGradient(-11,-19,3,0,-2,38);
    colors.forEach((color,k)=>glow.addColorStop(k/2,color));
    draw("M0 35C-12 35-29 11-29-5C-31-46 30-46 29-5C29 15 10 35 0 35Z",glow,"#fff0baac",1.6);
    oval(-12,-18,4.5,10,"#fffdf598",null,0,.7);
    oval(-19,-7,2,2,"#ffffffb0");
    draw("M7 28Q20 18 22 5",null,"#fffdeb68",2);
    if (i===6 || i===8) draw("M0 13C-24-5-9-16 0-6C12-18 21-2 0 13","#fff3bcbd");
    back();
  });
  back();
}

function lights(p,t) {
  const {c,draw,oval,shade,move,back}=p;
  const glow=(x,y,r,fill)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,fill);g.addColorStop(1,"#ffae3800");
    oval(x,y,r,r,g);
  };
  for (const side of [-1,1]) {
    move(side<0?0:960,0,0,-side,1);
    for (const [x0,x1,dip,n] of [[-6,450,54,17],[74,376,85,12]]) {
      const y0=-10;
      draw('M'+x0+' '+y0+'Q'+(x0+x1)/2+' '+(2*dip+y0)+' '+x1+' '+y0,null,"#613c299a",2.5);
      for(let i=1;i<n;i++) {
        const f=i/n, x=mix(x0,x1,f), y=y0+4*dip*f*(1-f);
        const flicker=.8+.2*sin(3*t+.75*i+side);
        draw('M'+x+' '+y+'v7',null,"#c18447",2.5);
        glow(x,y+9,25*flicker,"#ffbd36cb");
        oval(x,y+9,4.4,6,"#ffffcc","#ffcf6b",1.4);
      }
    }
    for (const [x,y,r] of [[63,72,.94],[264,99,.75],[342,68,.54]]) {
      move(x,y,.065*sin(t*1.7+x*side),r);
      draw("M0-112V-29",null,gold,2.3);
      glow(0,0,71,"#ff9d37cc");
      oval(0,0,29,32,shade(-32,32,"#ce392f","#ff9451","#bf2928"),gold,2);
      oval(0,0,18,32,null,"#ffeab785",1.7);
      draw("M-10-32H10M-10 32H10M0 34V49",null,"#ffdb81",5);
      draw("M-6 64L0 44L6 64Z","#e44a30",gold,1);
      draw("M0-14L12 0L0 14L-12 0Z","#aa2831","#ffdf7a",1.5);
      oval(0,0,4,4,"#ffe799");
      back();
    }
    back();
    balloons(p,t,side);
  }
  // A path of warm footlights.
  for (let i=0;i<32;i++) {
    const x=15+i*30, y=320+sin(x)*3;
    glow(x,y,19+sin(i+t*2)*4,"#ffb433db");
    oval(x,y,3.2,4.5,"#fff6aa");
  }
}

// The front row claps in overlapping rhythms, with a small recoil on contact.
function guest(p,t,i,x,y,size,cheer) {
  const {draw,oval,move,back,shade,c}=p;
  const bunny=i%2===0;
  const f=bunny?["#fffdf4","#ffebda","#e9b79f"]:i%3?["#c9c5bc","#a89c99","#8f8486"]:["#e6bb98","#c69581","#9c6550"];
  const cloth=["#ce5253","#238b83","#d89142","#6b6394","#db7185","#3a796c"][i%6];
  const phase=sin(t*(8+(i%4)*.9)+i*1.6);
  const clap=cheer*Math.max(0,phase*1.45-.18), contact=clamp(clap);
  const leap=cheer*13*Math.max(0,-sin(t*6.8+i))**2;
  move(x,y-leap+sin(3*t+i)*1.3,.04*phase+(x<480 ? .05 : -.05),size*(x<480?1:-1),size);
  draw("M-31 20Q-45 28-48 75H45Q40 34 28 19Z",cloth,ink,3.8);
  draw("M-18 25L10 54L29 22",null,"#ffecb6",5);
  for (const k of [-1,1]) {
    move(k*(bunny?16:29),-21,k*.22+phase*.045);
    if (bunny) {
      oval(0,-18,11,32,shade(-48,14,...f),ink,3.4);
      oval(0,-18,5.5,23,"#f39590");
    } else {
      oval(0,0,19,19,f[0],ink,3.2);
      oval(0,0,13,13,"#ed9994");
    }
    back();
  }
  oval(0,0,40,35,shade(-34,35,...f),ink,3.8);
  if (!bunny) oval(9,12,28,17,"#f6d5b5");
  if (i%3===0) flower(p,-28,-25,10,.4*i);
  if (i%4===1) {
    draw("M-24-33Q-10-49 0-40Q19-44 26-30Z",cloth,ink,3);
    oval(0,-41,4,4,gold);
  }
  for (const k of [-1,1]) {
    move(10+16*k,-4);
    oval(6*k,11,7,4,"#f178728e");
    if ((cheer>.3 && i%3!==0) || (t+.25*i)%3<.16)
      draw("M-6 0Q0-10 6 0",null,ink,3.5);
    else {
      oval(0,0,4.6,6.1,ink);
      oval(-1.6,-2,1.6,1.6,"#fff");
    }
    back();
  }
  oval(11,3,3.6,2.6,bunny?"#ce6872":ink);
  draw(cheer>.3?"M5 10Q11 24 18 10Z":"M5 10Q11 17 18 10",cheer>.3?"#d95359":null,ink,2.2);
  for (const k of [-1,1]) {
    const px=7+k*(23-contact*13), py=39-(cheer*6+contact*6);
    const sleeve='M'+(k*30)+' 51Q'+(k*36)+' 47 '+px+' '+py;
    draw(sleeve,null,ink,23);
    draw(sleeve,null,cloth,17);
    oval(px,py,10.5,13,shade(py-13,py+13,...f),ink,2.9,k*.35);
  }
  if(clap>=1) {
    c.globalAlpha=clamp((clap-1)*5);
    draw("M2 19L-2 13M11 19L15 13",null,"#fff2be",3);
    star(p,-36,-37,6,gold);
  }
  back();
}

function audience(p,t,cheer,front) {
  if (!front) {
    for (let i=0;i<4;i++) for (let side=0;side<2;side++) {
      const x=35+i*65;
      guest(p,t,i+side*5,side?960-x:x,299+i*8,.78,cheer);
    }
    return;
  }
  const {c,oval,shade}=p;
  c.fillStyle=shade(414,526,"#542b34","#261e32");
  c.fillRect(0,423,960,106);
  for(let i=0;i<11;i++) {
    const x=20+i*92;
    guest(p,t,i+8,x,390+54*sin(i*PI/10),1.04,cheer);
  }
  for(let i=0;i<10;i++) {
    const x=66+i*92;
    guest(p,t,i+23,x,474+33*sin((i+.15)*PI/9.3),1.15,cheer);
  }
  for(let i=0;i<38;i++) {
    const x=(i*79)%960, y=512+18*sin((x/960)*PI)+sin(i*11)*6;
    oval(x,y,25,9,i%2?"#285756":"#226f60",ink,1.5,i*2);
    if (i%3) flower(p,x,y,10+i%9,t*.18+i);
  }
}

// Angles rotate around the vertical axis. The nose and cheeks move across
// the head, the far eye is occluded in profile, and the ears follow the turn.
function head(p,t,rabbit,yaw,tilt,happy,kiss) {
  const {c,draw,move,oval,shade,back}=p;
  const {fur}=costumes[+rabbit];
  const x=sin(yaw),front=cos(yaw), near=Math.sign(x)||1;
  const blink=(t+(rabbit ? .68 : .35))%3.2<.115;
  move(0,0,tilt);
  for (const side of [-near,near]) {
    const shift=side*(rabbit?28:51)*front-x*15;
    const sway=sin(5*t+side)*.06+tilt*.22;
    move(shift,-41-side*x*5,side*front*.24+sway);
    if (rabbit) {
      draw("M-16 4C-25-42-17-98 1-96C22-96 23-31 14 2Z",shade(-95,0,...fur),ink,4);
      if(front>-.3) oval(0,-43,10*clamp(front+.45),39,shade(-82,-7,"#e5787a","#ffc1ad"));
    } else {
      oval(0,0,32+5*Math.abs(front),36,shade(-37,35,...fur),ink,4);
      if(front>-.2) oval(0,0,25*clamp(.45+front),25,shade(-22,27,"#c57176","#ffb69e"),"#78505a",2.3);
    }
    back();
  }
  const outline=new Path2D("M-67 4C-65-36-40-60 0-60Q62-58 67 3C77 27 50 57 0 57C-46 57-77 32-67 4Z");
  c.fillStyle=shade(-55,58,...fur);c.fill(outline);
  c.strokeStyle=ink;c.lineWidth=4.3;c.stroke(outline);
  draw("M-52-23Q-35-48-9-49",null,"#fffdf16b",5);
  if(!rabbit) draw("M-18-55Q-5-74 4-69L0-61Q9-67 18-62L11-55",fur[0],ink,3.2);
  if (rabbit) {
    const fx=43*front-14*x;
    flower(p,fx,-43,15,-.27);
    flower(p,fx+12*front,-30,8,.46);
  }
  if(front>-.22) {
    c.save();c.clip(outline);
    c.globalAlpha=clamp((front+.22)/.27);
    const nose=64*x;
    if(!rabbit) oval(37*x,28,57,28,shade(0,48,"#ffe6c9","#edc29e"));
    for(const side of [-1,1]) {
      const angle=yaw+side*.47;
      const turn=cos(angle);
      if(turn<=0) continue;
      move(62*sin(angle),-2,0,Math.min(1,turn*1.65),1);
      oval(side*11,16,15,7,"#f27779a1");
      if (happy || blink) draw(happy?"M-10 0Q0-13 10 0":"M-9 0Q0 5 9 0",null,ink,4);
      else {
        oval(0,0,8.4,12,"#39212d",ink,1.5);
        oval(1,6,5.5,4,"#865141");
        oval(-2,-5,3.3,3.5,"white");
        oval(3,2,1.6,1.6,"#fff1d2");
        draw("M-8-17Q0-22 8-17",null,ink,3.1);
      }
      back();
    }
    if (!rabbit) for (const side of [-1,1]) {
      move(36*side+17*x,21,0,side,1);
      draw("M0 0L27-4M0 5L26 10",null,"#764e51",2);
      back();
    }
    back();
    if(front>-.05) {
      move(nose,12,0,near,1);
      if(rabbit) draw("M-6-2Q0-6 6-2L0 3Z","#d56268","#a44550",1.6);
      else {
        oval(0,0,6.5,4.6,ink);
        oval(-1,-1,2,1,"#ffcdaa");
      }
      if (kiss>.4) draw("M-3 6Q6 8 1 11Q5 14-3 17",null,"#b13f51",3.4);
      else {
        if (happy) draw("M-10 10Q0 32 10 10","#d36062",ink,2.4);
        draw("M-10 9Q-5 15 0 8Q5 15 10 9",null,ink,2.6);
      }
      back();
    }
  }
  back();
}

function robe(p,outfit,top,hem,yaw,t) {
  const {draw,shade,move,oval,back}=p;
  const {cloth,sash,edge}=outfit;
  const dx=hem.x-top.x,dy=hem.y-top.y;
  move(top.x,top.y,-Math.atan2(dx,dy),1,Math.max(.46,Math.hypot(dx,dy)/83));
  draw("M-30 0Q-49 17-46 55L-54 77Q0 94 54 77L46 55Q48 15 30 0Z",shade(0,90,...cloth),ink,4);
  draw("M-47 72Q0 85 47 72",null,gold,3.4);
  if (cos(yaw)>0) {
    move(sin(yaw)*17,2,0,.55+.4*cos(yaw),1);
    draw("M-33 7L9 52L32 6M-11 40L15 12",null,ink,10);
    draw("M-33 7L9 52L32 6M-11 40L15 12",null,"#fff1bb",6);
    back();
  }
  draw("M-46 45Q0 55 46 45L47 60Q0 70-47 60Z",sash,ink,3.2);
  draw("M-44 52Q0 62 44 52",null,gold,2.6);
  oval(sin(yaw)*39,55,8.5,8.5,gold,ink,2.6);
  oval(sin(yaw)*39,55,4.5,4.5,edge);
  draw("M-40 2Q0 11 40 2L43 17Q0 27-43 17Z",cloth[1],ink,3);
  if(cos(yaw)<-.2) {
    move(-sin(yaw)*30,42,sin(t*6)*.1);
    draw("M0 0Q-49-27-27 6Q-47 31 0 10Q46 31 28 6Q49-26 0 0Z",sash,ink,3);
    oval(0,6,9,8,gold,ink,2.6);
    back();
  }
  back();
}

function jewel(p,t,open) {
  const {c,draw,move,back,oval,shade}=p;
  move(0,0,-.06);
  move(0,-4,-.12*open,1,mix(.16,1,open));
  draw("M-37 1L-40-28Q-39-43-25-43H25Q39-43 40-28L37 1Z",shade(-45,0,"#f6775a","#932549"),ink,4);
  draw("M-32-4V-27Q-32-36-22-36H22Q32-36 32-27V-4Z","#730f32",gold,2.5);
  back();
  draw("M-38-4L-34 19Q-32 27-21 27H21Q33 26 34 19L38-4Z",shade(-5,28,"#ff7861","#a7203e"),ink,4);
  draw("M-38-3Q0-10 38-3L31 6H-32Z","#ffe9bb",ink,2);
  draw("M-34 12H34",null,gold,3.4);
  heart(p,0,14,7);
  if(open>.05) {
    move(0,1-18*open,0,open);
    const glint=c.createRadialGradient(0,-15,0,0,-15,68);
    glint.addColorStop(0,"#ffeda3aa");glint.addColorStop(1,"#ffe67c00");
    oval(0,-15,68,68,glint);
    oval(0,0,15,15,null,"#8e491b",8);
    oval(0,0,15,15,null,"#ffd04c",5);
    draw("M-14-3Q-12-13-4-14M14 1Q12 10 6 12",null,"#fffcc6",2);
    draw("M0-12L-15-29L-8-36H8L15-29Z",shade(-36,-12,"#fffefb","#a0e7f5","#70b5dc"),"#6c5747",2.7);
    draw("M0-13L-7-29L-3-35M0-13L7-29L3-35M-13-29H13",null,"#fff",2);
    star(p,13,-34,9+6*sin(6*t),"#ffffeb");
    back();
  }
  back();
}

// Articulated world-space poses. The carrying hand stays below the knees,
// the other at the shoulder blades. All joints share one camera and turn.
function actors(p,t,s) {
  const {draw,oval,move,back,shade}=p;
  const {kneel:k,walk,holdHands:scoop,joy,embrace:h,kiss,bend,lift,angle,spin}=s;
  const stride=sin(angle*2);
  const bob=lift*(sin(t*4)*2+spin*(Math.abs(stride)*8-3));
  const turn=angle+.08*spin*sin(t*6);
  const project=([x,y,z])=>{
    const depth=z*cos(turn)-x*sin(turn);
    return {x:480+x*cos(turn)+z*sin(turn),y:354+y+.108*depth,z:depth};
  };
  const parts=[];
  function put(z,paint) {parts.push({z,paint});}
  function sleeve(rabbit,a,b,bend,foot,bias=0) {
    const u=project(a),v=project(b);
    put(.35*u.z+.65*v.z+bias,()=>limb(p,costumes[+rabbit],u.x,u.y,v.x,v.y,bend,foot));
  }
  const step=bump(t,1.84,1.65)+bump(t,7.55,1.1)+bump(t,16.98,.95);
  const raise=hold(t,8.15,9.25,15.72,16.6);
  const ringY=-45-30*raise+2*sin(t*4);
  const receive=hold(t,14.7,15.7,16.0,16.87);
  const nod=bump(t,14.99,.24)+bump(t,15.56,.25);
  const spread=mix(146-50*walk-13*raise,76-10*kiss,h);
  const ground=project([0,2,0]);
  oval(ground.x,ground.y,100*lift+44,9,"#19262f53");
  for(const rabbit of [false,true]) {
    const side=rabbit?1:-1;
    const outfit=costumes[+rabbit];
    const breath=sin(t*3.8+side)*1.5;
    const bounce=rabbit?jump(t,14.58,.57)*23+jump(t,16.55,.69)*22:0;
    const bustle=step*Math.abs(sin(7*t))*7;
    const x=side*spread;
    const y=breath+24*bend+(rabbit?-bounce:k*28)-bustle;
    const at=(a,b,z=0)=>[x+a,y+b,z];
    const towards=(normal,carry)=>lerp(normal,carry,lift);
    const hip=towards(at(0,-28-(rabbit?0:26*k)),rabbit?[6,-97+bob,77]:[-9,-42+bob,-21]);
    const shoulder=towards(at(-side*4,-108),rabbit?[63,-126+bob,47]:[-27,-122+bob,-21]);
    const headPos=towards(at(-side*(6+7*k-4*kiss),-151+nod*8),
      rabbit?[82,-169+bob+sin(t*4)*3,39]:[-50,-187+bob,-21]);
    const turnFace=-side*(.48+.18*k+.18*h+.76*kiss);
    const yaw=turn+mix(turnFace,rabbit?-.75:.67,lift);
    const tilt=mix(-side*(.025+sin(t*3)*.04+k*(rabbit ? .22 : -.2)+kiss*.12+.1*h)+.2*nod,
      rabbit ? .34*cos(turn)+.06*sin(t*5) : .08*sin(t*5),lift);
    const root=project(hip),neck=project(shoulder),facePos=project(headPos);
    oval(mix(480+x,480,lift),358,70*(1-(rabbit?lift:.12*lift)),9,"#10252d77");
    // Trailing tails and silk ties react to the acceleration of the turn.
    const tail=project(towards(at((rabbit?51:31)*side,-47,-12),rabbit?[38,-92+bob,46]:[-33,-55+bob,-70]));
    put(tail.z-14,()=>{
      if (rabbit) oval(tail.x,tail.y,23,23,shade(tail.y-24,tail.y+21,...outfit.fur),ink,3.2);
      else {
        const wave=sin(t*5)*11, d=mix(-1,-cos(turn),lift);
        move(tail.x,tail.y,.07*sin(6*t),d,1);
        const path='M-30 6Q33 50 57 -1C89 '+(-65+wave)+' 131 13 87 4';
        draw(path,null,ink,10);draw(path,null,"#f39d91",5.5);
        back();
      }
    });
    for(const leg of [-1,1]) {
      const up=step*17*Math.max(0,sin(7*t)*leg);
      const shift=cos(t*7)*leg*step*11;
      let foot=[x+30*leg+shift,-14-bounce-up,leg*-9];
      if(!rabbit) foot=lerp(foot,[x+(leg<0?-64:64),-13,-leg*6],k);
      foot=towards(foot,rabbit?[-90+leg*9,-119+bob+leg*14+sin(t*6+leg)*7,88-leg*21]:
        [leg*(24+spin*6),-13-spin*13*Math.max(0,stride*leg),-23+leg*spin*18*cos(angle*2)]);
      let joint=plus(hip,leg*17,-14,-leg*6);
      const lower=rabbit?lift:k;
      if (lower>0) {
        const knee=rabbit?[-43,-130+leg*10+bob,80-leg*20]:[x+(leg<0?-16:61),leg<0?-14:-47,leg*2];
        const mid=lerp(lerp(joint,foot,.5),knee,lower);
        const a=project(joint),b=project(mid);
        put((a.z+b.z)/2-3,()=>{
          const line='M'+a.x+' '+a.y+'L'+b.x+' '+b.y;
          draw(line,null,ink,37);draw(line,null,outfit.cloth[2],30);
        });
        joint=mid;
      }
      sleeve(rabbit,joint,foot,leg*4,true,-6);
    }
    put((root.z+neck.z)/2,()=>robe(p,outfit,neck,root,yaw,t));
    const ribbon=project(plus(shoulder,side*26,6,-20));
    put(ribbon.z-9,()=>{
      const trail=side*cos(turn)+spin*sin(turn);
      move(ribbon.x,ribbon.y,.13*sin(t*6),trail,1);
      const rise=sin(t*5)*9-spin*28;
      draw('M0-7Q50 '+(24+rise)+' 91 '+rise+'L80 '+(rise+13)+'L95 '+(rise+21)+'Q48 '+(44+rise)+' 0 14Z',outfit.sash,ink,3);
      draw('M4 1Q45 '+(33+rise)+' 75 '+(rise+10),null,gold,2);
      back();
    });
    for(const arm of [-1,1]) {
      const near=arm===1;
      const start=plus(shoulder,side*arm*26,23,arm*18);
      let end=lerp(at(arm*side*25,-55,arm*26),at(-side*83,-82+arm*7,arm*19),scoop);
      if(rabbit) {
        end=lerp(end,at(arm*15-29,-91+4*sin(t*6),arm*36),raise);
        end=lerp(end,[31,ringY+4,arm*16],!near?receive:0);
      } else end=lerp(end,[near?-22:17,ringY+26,near?31:-2],raise);
      const reach=ramp(t,23.9,24.54);
      const hug=at(-side*(near?102:110),-82+(rabbit?-8:10)+5*sin(t*3),arm*(rabbit?67:53));
      end=lerp(end,hug,h);
      if(!rabbit) end=lerp(end,near?[72,-6,68]:[105,-75,-10],reach);
      end=towards(end,rabbit?(near?[-15,-123+bob,55]:[-23,-132+bob,-32]):
        (near?[-37,-95+bob,112]:[85,-117+bob,16]));
      sleeve(rabbit,start,end,(rabbit?1:-1)*(near?-23:-14),false,near?8:-12);
    }
    put(facePos.z+33,()=>{
      move(facePos.x,facePos.y);
      head(p,t,rabbit,yaw,tilt,joy>.4 || (rabbit && t>5 && t<6.5),kiss);
      back();
    });
  }
  parts.sort((a,b)=>a.z-b.z).forEach(part=>part.paint());
  if(s.ring>0) {
    move(480,354+ringY,0,s.ring);
    jewel(p,t,s.open);
    back();
  }
}

function celebration(p,t,s) {
  const {c,oval,move,back,draw}=p;
  const energy=hold(t,14.55,14.85,17.8,19.7)+hold(t,24,25.2,31.8,34);
  for(let i=0;i<38;i++) {
    const f=(i*.371+t*(.13+(i%6)*.01))%1;
    const x=72+i*311%812+sin(t*2+i)*32;
    if (Math.abs(x-480)<134 && f*418>135 && f*418<320) continue;
    move(x,f*418-18,t*2+i);
    oval(0,0,3+i%4,1.5+Math.abs(sin(i+t))*1.6,i%2?"#ffbdadce":"#ffee9bc9");
    back();
  }
  if (energy>0) {
    for (const side of [-1,1]) for(let i=0;i<24;i++) {
      const f=(i*.434+t*.54)%1;
      move(480+side*(286-205*f+sin(i*21)*74*f),315-f*(620+sin(i)*157)+473*f*f,i+f*12);
      c.globalAlpha=energy*sin(f*PI);
      if(i%3) draw("M-3-6H3V6H-3Z",i%2?gold:"#ff8474");
      else star(p,0,0,9,"#fff6ac");
      back();
    }
  }
  for(const start of [14.6,18.63,21.62,26.5,29.2,32.1]) {
    for(let j=0;j<5;j++) {
      const f=(t-start-j*.18)/1.65;
      if (f<=0 || f>=1) continue;
      const x=480+Math.sin(2*j+f)*f*119;
      heart(p,x,183-f*153,Math.sin(PI*f)*(j?11:17),sin(t*5+j)*.22);
    }
  }
  if (t>=32) heart(p,490,100,22+sin(4*t)*2,.1);
  if (s.spin>0) {
    for(let i=0;i<27;i++) {
      const a=s.angle-i*.057;
      const x=480-213*sin(a),y=300+45*cos(a)-i*3;
      star(p,x,y,(1-i/27)*s.spin*9,"#ffe6a0");
    }
  }
}

export function paintProposal(p,backdrop,t) {
  const {c}=p;
  const s=choreography(t);
  const cheer=hold(t,14.6,14.9,17.35,18.7)+hold(t,23.85,24.6,32.7,34.95)+.22*hold(t,0,.4,1.6,2.7);
  c.drawImage(backdrop,0,0,960,430);
  lights(p,t);
  audience(p,t,cheer,false);
  actors(p,t,s);
  celebration(p,t,s);
  audience(p,t,cheer,true);
}
