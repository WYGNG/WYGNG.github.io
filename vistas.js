"use strict";

// Coordinates are pixels in the 1672 × 941 landscape, before the cover crop.
// Each painter uses the shared landscape clock, including pause and reduced motion.
const vistaPainters = (() => {
  const {sin,cos,PI}=Math;
  const frac=x=>x-Math.floor(x);
  let seed=317;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const particles=Array.from({length:570},()=>[random(),random(),random(),random()]);
  const path=(c,d,fill,line,size=1)=>{
    const p=new Path2D(d);
    if (fill) { c.fillStyle=fill;c.fill(p); }
    if (line) { c.lineWidth=size;c.strokeStyle=line;c.stroke(p); }
  };
  function oval(c,x,y,w,h,color) {
    c.fillStyle=color;
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill();
  }
  function glow(c,x,y,r,color,strength) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(.24,color+"88");
    g.addColorStop(1,color+"00");
    c.save();c.globalAlpha*=strength;
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function gradient(c,top,bottom,colors) {
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function glints(c,t,bank,columns) {
    c.save();
    for (const [u,v,w,f] of particles) {
      const z=.22+v*.78;
      const [anchor,color]=columns[Math.floor(u*columns.length)];
      const x=anchor+(w-.5)*188*z+13*z*sin(1.3*t+55*v);
      const y=bank+v*(941-bank)+3*z*sin(f*22+t*2.6);
      const light=Math.max(0,sin(t*(1.8+f*2)+v*82+u*111));
      c.globalAlpha=(.15+.68*light)*light;
      oval(c,x,y,(2+9*f)*z,.5+z*.75,color);
    }
    c.restore();
  }

  // Hull, wraparound glass, three lighted decks, railings and navigation lights.
  function vessel(c,t,accent) {
    c.lineJoin="round";
    path(c,"M-116-16L-67-18L83-17L126-21Q119-8 99-2L-96 0Q-110-3-116-16",
      gradient(c,-21,0,["#c7cad3","#495975","#151b35","#100d25"]),"#232439",1);
    path(c,"M-112-10Q53-6 120-16",null,accent,2.5);
    path(c,"M-106-5Q-10-1 110-8",null,"#fce4a0",1);
    for(let i=0;i<15;i++) oval(c,i*13-90,-12,2.8,1.15,"#ffe59b");
    for(let deck=0;deck<3;deck++) {
      const x=-100+deck*14,y=-18-deck*13,w=201-deck*28;
      c.fillStyle="#233556";
      c.fillRect(x,y-12,w,13);
      for(let k=0;k<Math.floor((w-6)/8);k++) {
        const px=x+4+8*k;
        c.fillStyle=k%7===2?"#a46543":k%4?"#ffb959":"#ffe6ae";
        c.fillRect(px,y-10,6,8);
        c.fillStyle="#fff4d4";c.fillRect(px,y-10,6,1.7);
        if (k%3) {
          c.fillStyle="#512b2da1";
          c.fillRect(px+3,y-5,1.8,3);
          oval(c,px+4,y-6,1,1.2,"#563639");
        }
      }
      c.fillStyle="#e3cfbd";
      c.fillRect(x-8,y-14,w+16,2);
      c.fillStyle="#fff6cf";
      c.fillRect(x-9,y-13,w+18,1);
      c.fillStyle=deck===1?accent:"#efd3af";
      c.fillRect(x-9,y-1,w+18,2);
      for(let rail=x-6;rail<=x+w+6;rail+=7) c.fillRect(rail,y-5,.7,5);
      c.fillRect(x-7,y-5,w+14,.65);
      for(let i=0;i<=w;i+=32) glow(c,i+x,y-12,9,"#ffc857",.65);
    }
    path(c,"M-100-31L-71-57H-59L-88-31ZM62-56H73L100-31H86Z","#d8ced1");
    path(c,"M28-57L34-67H63L72-57Z","#364059","#fff0ca",1.6);
    path(c,"M-44-57L-42-68H-29L-25-57Z","#394061",accent,1.2);
    path(c,"M-10-57V-77M-15-69H-5M-13-74H-7M-10-72L8-57M-10-72L-26-57M79-31V-43L98-31",null,"#ccc8bb",1.15);
    path(c,"M-10-77Q-16 "+(-82+sin(t*9)*2)+" -23-77V-71L-10-72Z","#ee3b42");
    path(c,"M99-17L125-22M103-18V-24L124-27V-22",null,"#eee4d0");
    glow(c,124,-24,10,"#76eaff",.95);
    glow(c,-10,-77,6,"#ff5054",.6+.35*sin(t*4));
    glow(c,71,-62,8,"#fffcd2",.84);
  }
  function cruise(c,t,x,y,scale,dir,accent) {
    c.save();
    c.translate(x,y+sin(t*1.7)*.95*scale);
    c.scale(scale*dir,scale);
    // The wake expands astern while the reflected lights follow the hull.
    c.save();
    for (let i=0;i<230;i++) {
      const [u,v,w,f]=particles[i];
      const age=frac(u+t*.36);
      c.globalAlpha=(1-age)*(.3+.44*f);
      const spread=(3+age*46)*(i%2?1:-.52);
      oval(c,-72-340*age,spread*(.55+.55*v)+3*w,2+11*v,1+w,"#c6e9fb");
    }
    for (let i=0;i<159;i++) {
      const [u,v,w,f]=particles[i+131];
      const drift=t*(2+v)+w*91;
      c.globalAlpha=(1-v)*(.55+.38*sin(drift));
      oval(c,(u-.5)*197+5*sin(drift),3+v*81,3+f*11,1+w,i%4?"#ffbb57":accent);
    }
    c.restore();
    c.rotate(.007*sin(t*1.2));
    vessel(c,t,accent);
    for(let i=0;i<70;i++) {
      const [u,v,w]=particles[i];
      const p=frac(u+t*.66);
      oval(c,113-208*p,-3+v*5+p*5+sin(t*4+w*20),2+4*w,.65+v,"#c6e4f6a9");
    }
    c.restore();
  }
  const lights=[[176,"#ffbf77"],[389,"#ffe592"],[482,"#fa89e4"],[595,"#ffd468"],[884,"#ffe48a"],
    [978,"#fff2ce"],[1132,"#ffca7b"],[1201,"#ffbe6d"],[1337,"#92d7ff"],[1420,"#ffea97"]];
  function shanghai(c,t,left,width,water) {
    water(595,"#91c3ff","#07153e",.82);
    glints(c,t,594,lights);
    for (const [x,y] of [[483,28],[976,232],[1134,87],[1011,210],[589,372],[359,366]]) {
      const flash=Math.max(0,sin(2.85*t+x))**7;
      glow(c,x,y,9,"#ff324d",flash);
      oval(c,x,y,1.5,1.5,"#ffb396");
    }
    for (let i=0;i<38;i++) {
      const u=i/37;
      glow(c,451+63*u,252+7*sin(PI*u),6,"#ffbbe5",Math.max(0,cos(t*3-u*6))**6);
    }
    for (let i=0;i<85;i++) {
      const [u,v,w]=particles[i];
      glow(c,1672*u,577+8*v,4+w*6,"#ffbe49",.35+.28*sin(t*3+i));
    }
    const size=Math.min(.98,width/1110);
    const track=(phase,pad)=>left-pad+(width+2*pad)*frac(phase);
    cruise(c,t,track(.72-t/54,76),631,.38,-1,"#df93ff");
    cruise(c,t,track(.42+t/47,170*size),701,size,1,"#6bdcff");
  }

  // Soft banks of cloud drift along the valley, behind the stone ridge.
  const valley=new Path2D("M120 404L865 351L818 409L755 480L774 483L757 537L735 598L708 626L693 690L658 734L595 809L492 869L330 799L315 735L257 692L178 686L175 584L252 524L151 468Z");
  function mistPatch() {
    const patch=document.createElement("canvas");
    patch.width=500;patch.height=150;
    const c=patch.getContext("2d");
    for(let i=0;i<115;i++) {
      const [u,v,w]=particles[i];
      c.save();
      c.translate(250+312*(u-.5),76+(v-.5)*43);
      c.scale(1,.5);
      glow(c,0,0,34+w*56,"#fffaf2",.16);
      c.restore();
    }
    return patch;
  }
  let mist;
  function ribbon(c,t,x,y,length,sign) {
    c.save();
    c.translate(x,y);
    c.scale(sign,1);
    const phase=t*4+x;
    let lastX=0,lastY=0;
    for(let i=1;i<=15;i++) {
      const p=i/15;
      const angle=.64+.45*sin(phase-p*4)+.4*sin(t*1.4+y)+p*.37*cos(phase*1.2-p*7);
      const nextX=lastX+sin(angle)*length/15,nextY=lastY+cos(angle)*length/15;
      c.beginPath();c.moveTo(lastX,lastY);c.lineTo(nextX,nextY);
      c.strokeStyle=cos(phase-7*p)>.3?"#ff4735":"#b91317";
      c.lineWidth=length*.105*(1+.36*sin(phase-5*p));c.stroke();
      lastX=nextX;lastY=nextY;
    }
    c.restore();
  }
  function jiuhua(c,t,left,width) {
    mist??=mistPatch();
    c.save();
    c.clip(valley);
    for(let i=0;i<22;i++) {
      const [u,v,w]=particles[i];
      const x=1400*frac(u+t*(.008+.008*w))-235;
      const y=421+340*v+13*sin(.44*t+i);
      c.globalAlpha=(.2+.46*w)*Math.min(1,(y-380)/80);
      c.drawImage(mist,x-210,y-60,300+175*w,85+92*v);
    }
    c.restore();
    glow(c,76,204,245,"#ffe187",.23+.1*sin(.72*t));
    c.lineCap="round";
    for(const [x,y,len,sign] of [[801,813,45,-1],[847,763,37,-1],[890,696,29,-1],[978,665,23,-1],
      [1043,732,39,1],[1088,664,31,1],[1007,622,18,-1],[1169,501,18,1]]) ribbon(c,t,x,y,len,sign);
    // Paired wings flex about the shoulders, alternating flaps and glides.
    const center=left-150+(width+300)*frac(.34+t/51);
    for(let i=0;i<5;i++) {
      const [u,v]=particles[i];
      const phase=t*(4.8+u)+i;
      const lift=sin(phase)*Math.max(0,sin(t*1.1+i*.2));
      c.save();
      c.translate(center-44*i,338-81*frac(.34+t/51)+33*v+8*cos(t*.94+i));
      c.scale(.51+u*.38,.51+u*.38);
      c.rotate(.08*sin(.8*t+i));
      for (const dir of [-1,1]) {
        c.save();c.scale(dir,1);
        path(c,"M0 0Q8 "+(-7+lift*8)+" 20 "+(-4+lift*17)+"Q9 "+(-4+lift*6)+" 0 3Z","#2b3540");
        c.restore();
      }
      oval(c,1,1,4.7,1.8,"#2b3540");c.restore();
    }
    for(let i=0;i<45;i++) {
      const [u,v,w]=particles[i];
      const life=frac(v+t*(.045+.018*w));
      const x=left+u*width+60*sin(w*50+life*6.28);
      const y=940*(1-life);
      c.save();c.globalAlpha=.48*sin(PI*life);
      oval(c,x,y,1+2*w,1+w,"#fff0ae");c.restore();
    }
  }

  const shoreline=new Path2D("M0 501H832L1034 518L1114 545L1156 581L1192 601L1144 621L1142 655L1072 680L1061 717L1120 749L1066 797L1069 835L1026 892L967 941H0Z");
  function breakers(c,t) {
    // Wave fronts bend into the shallows. Foam spreads, lingers, and subsides.
    c.save();
    c.lineCap="round";
    for (let i=0;i<particles.length;i++) {
      const [u,v,w,f]=particles[i];
      const cycle=frac(f*.29+t*.25-u*.62);
      const crest=i%2===0;
      const x=crest ? 1000*u : 1119-410*(1-u)**2;
      const y=crest ? 840-316*u-14*sin(u*5) : 926-355*u;
      const surge=crest ? cycle*45-19 : 23*sin(u*11+t*1.14);
      const depth=1-u*.81;
      c.globalAlpha=sin(cycle*PI)*(.14+.7*w);
      c.strokeStyle="#edffff";
      c.lineWidth=.65+2.9*depth*v;
      const px=x+depth*(surge+24*(w-.5));
      const py=y+depth*(surge+37*(v-.5)+8*sin(x*.039+t*1.7));
      c.beginPath();c.moveTo(px,py);
      c.quadraticCurveTo(px+9*depth,py-5*depth,px+26*depth,py-8*depth);
      c.stroke();
      if (w>.62) oval(c,px,py-9*depth*4*cycle*(1-cycle),2*depth,1.4*depth,"#ffffff");
    }
    c.restore();
  }
  function aircar(c,x,y,angle,size,dir,t) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size*dir,size);
    const stream=c.createLinearGradient(-170,0,-24,0);
    stream.addColorStop(0,"#61edff00");stream.addColorStop(.7,"#55dfffa0");stream.addColorStop(1,"#edffff");
    const span=-146-sin(t*7)*14;
    path(c,"M-29-1L"+span+" 2L-31 3L-118 10L-26 6Z",stream);
    path(c,"M-40 1Q-39-8-26-8L-14-9Q-4-18 12-12L27-5Q43-3 46 2L31 8L-13 10L-37 6Z",
      gradient(c,-13,10,["#ffffff","#aed2df","#354d62","#0c2539"]),"#24465c",1);
    path(c,"M-20-5L-13-9Q2-18 23-5L8-3Z","#142e49","#91defb",.8);
    path(c,"M-38-2L-11 1L34-4L45 0L-8 5Z","#e2f7f8");
    path(c,"M-8 1L-28 11L-5 9L15 1Z","#65879d","#bcefff",.75);
    oval(c,-36,1,3,4,"#a3f4ff");
    glow(c,-37,1,18,"#38e6ff",.94);
    glow(c,38,0,7,"#fff6cb",.9);
    glow(c,-20,9,6,"#52dfff",.8);
    c.restore();
  }
  function elevator(c,t) {
    // Two counter-running elevator cabins on the tether above the docking ring.
    for (const dir of [1,-1]) {
      const x=675+dir*4.8,y=211-245*frac((dir>0?.32:.69)+dir*t/11);
      if(y>196) continue;
      c.fillStyle="#27577d";c.fillRect(x-3.5,y,7,20);
      c.fillStyle="#d0e8f0";c.fillRect(x-3,y,4,19);
      c.fillStyle="#ecffff";c.fillRect(x-3,y+9,7,2.5);
      glow(c,x,y+10,15,"#59efff",.91);
    }
    for(let i=0;i<10;i++) {
      const a=t*.37+2*PI*i/10;
      const x=672+214*cos(a),y=331+25*sin(a);
      if(sin(a)>0 && Math.abs(x-672)<34) continue;
      glow(c,x,y,8,"#6ceaff",.88);
      oval(c,x,y,3,1.3,"#e7fffe");
    }
    for (const [x,y] of [[1083,133],[827,217],[1487,40]]) {
      glow(c,x,y,10+4*sin(t*3+x),"#97ffff",.9);
    }
  }
  function seaside(c,t,left,width,water,falls) {
    c.save();
    c.clip(shoreline);
    water(502,"#65efd9","#055b84",.73);
    glints(c,t,502,[[518,"#faf5dd"],[663,"#c5ffff"],[711,"#b8fff9"],[741,"#d4fffb"],[1099,"#ffe7b5"]]);
    breakers(c,t);
    c.restore();
    falls(c,{falls:[[1357,391,24,-9,75],[1381,385,19,-6,72],[1118,468,16,-4,12]]},t);
    elevator(c,t);
    // Smaller vehicles follow more distant paths and have lower angular speed.
    for (const [offset,speed,dir,y,drift,size] of [
      [.32,24,1,268,-65,.32],[.8,19,-1,358,-59,.39],
      [.26,14,1,132,67,.67],[.5,11,-1,225,-145,1.16]
    ]) {
      const u=frac(offset+t/speed),v=dir===1?u:1-u;
      const x=left-230+v*(width+460);
      const altitude=y+drift*(u-.5)+13*sin(u*2*PI);
      const angle=Math.atan((drift+26*PI*cos(u*2*PI))/(width+460))*dir;
      const scale=(.78+.5*u)*size*Math.min(1,width/920);
      aircar(c,x,altitude,angle,scale,dir,t);
    }
  }

  // Ginkgo fans bend around the stem, then flutter edge-on as they settle.
  const fan=new Path2D("M0 0Q-2-4-10-7Q-10-11-6-11Q-4-14-1-13L0-10L1-13Q5-14 6-11Q10-11 10-7Q4-5 0 0");
  function ginkgo(c,x,y,angle,scale,tilt) {
    c.save();
    c.translate(x,y);c.rotate(angle);c.scale(scale,scale*tilt);
    c.lineWidth=.8;
    c.strokeStyle="#edac2b";c.beginPath();c.moveTo(0,0);c.lineTo(.6,7);c.stroke();
    c.fillStyle=tilt>0?"#fbc334":"#df8c18";c.fill(fan);
    c.strokeStyle="#ffd879";c.stroke(fan);
    c.restore();
  }
  function wolonggang(c,t) {
    const wind=sin(.83*t)+.35*sin(1.82*t);
    glow(c,329,115,220,"#ffde89",.37+.11*wind);
    // Sunlight through the canopy dapples only the stones, below the steps.
    c.save();
    c.translate(790,857);c.scale(1,.24);
    for(let i=0;i<120;i++) {
      const [u,v,w,f]=particles[i];
      const x=(u-.5)*820+12*wind+6*sin(t+f*18);
      const y=(v-.5)*550+9*cos(t+u*8);
      glow(c,x,y,25+72*w,f>.48?"#ffe289":"#39201b",.083+.053*cos(t*1.45+v*20+u*12));
    }
    c.restore();
    for(let i=0;i<90;i++) {
      const [u,v,w,f]=particles[i];
      const p=frac(u+t*(.037+.02*f));
      const x=268+v*522-110*p+35*sin(p*PI*2+w*7);
      const y=740-p*530;
      c.save();c.globalAlpha=sin(PI*p)*(.37+.32*sin(t*2+i));
      oval(c,x,y,.55+w*1.55,.55+w*1.55,"#fff5ba");c.restore();
    }
    for(const [x,y,angle,size] of [[187,86,3.27,1.7],[526,69,3.69,1.15],[570,79,3.07,.95],
        [599,147,3.45,.92],[640,164,2.55,.86],[559,310,2.75,.89],[615,335,3.42,.94]]) {
      const sway=wind*.21+.13*sin(2*t+x);
      ginkgo(c,x,y,angle+sway,size,.87+.13*cos(t*3+y));
    }
    for(let i=0;i<26;i++) {
      const [u,v,w,f]=particles[i+130];
      const life=frac(u+t/(9+7*w)),p=Math.min(life/.91,1);
      const phase=2*PI*(4+2*f)*p+v*28;
      const x=170+v*800+p*(340+135*w)+42*sin(phase)+(1-p)*20*wind;
      const y=(764+180*f)*p+11*sin(phase*2)*sin(p*PI);
      const landing=Math.min(1,(1-p)*13);
      c.save();
      c.globalAlpha=.92*Math.min(1,p*9,(1-life)*12);
      const size=.32+f*.68;
      if (p>.85) oval(c,x+26*landing,y+(1-p)*95,9*size,2*size,"#42270850");
      ginkgo(c,x,y,landing*(.85*sin(phase)+wind*.26),size,.28+landing*(.78*cos(phase*1.4)-.08));
      c.restore();
    }
  }

  return {c:shanghai,j:jiuhua,s:seaside,w:wolonggang};
})();
