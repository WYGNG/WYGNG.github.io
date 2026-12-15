"use strict";

// All backgrounds share a 1672 x 941 frame. Coordinates below use a
// 1000-unit-wide view of that frame, before the browser's cover crop.
const animateLandscape = (() => {
  const height = 1000*941/1672;
  const seasons = [
    {
      lake: "M74 405L350 401L660 401L918 404L930 416L770 416L819 434L948 452L885 481L842 479L709 505L828 520L892 563H155L217 525L311 504L237 479L138 468L200 461L145 418Z",
      falls: [[210,158,11,-6,70],[857,152,14,3,56],[201,292,15,-4,46],[807,292,18,5,51]],
      light: [219,285,353,407,502,603,694,776,815],
      branches: [[211,61,.28,.93],[364,28,.26,.91],[104,100,.51,.72],[92,337,-.08,.74],[928,322,2.92,.76]],
      tint:"#badfd9",shade:"#143938",leaf:["#ffefdd","#ffacba","#9c344d"]
    },
    {
      lake:"M101 400L452 397L899 400L935 451L832 466L772 480L646 501L733 522L769 563H350L388 496L318 484L267 465L207 451L107 447Z",
      falls:[[134,84,25,12,49],[252,124,24,8,44],[705,137,10,-3,37],[124,179,13,2,61],[154,179,12,5,61],[910,165,10,-5,26],[213,325,33,-3,38],[797,324,42,5,39]],
      light:[232,262,365,407,507,567,599,749,829],
      branches:[[199,27,.23,1.1],[283,24,.53,.9],[929,50,2.78,1.08],[953,126,2.55,.83],[51,370,-.2,.71]],
      tint:"#90f7da",shade:"#063e37",leaf:["#d4e256","#779324","#16451d"]
    },
    {
      lake:"M108 411H903L963 428L930 454L874 470L844 563H268L289 528L242 492L151 488L155 447L120 430Z",
      falls:[[179,182,20,7,75],[898,208,26,-7,58]],
      light:[205,277,319,374,450,498,603,692,741,829],
      branches:[[135,56,.29,.99],[265,8,.34,.86],[80,125,.55,.7],[889,17,2.78,1.06],[967,163,2.88,.87],[134,537,-.24,.97]],
      tint:"#ffd294",shade:"#682d22",leaf:["#ffb02e","#d9370a","#790c01"]
    },
    {
      lake:"M105 377H898L928 443L866 484L792 563H394L241 541L217 476L110 435Z",
      falls:[[166,154,25,5,63],[408,87,10,2,38],[917,143,19,-4,58],[839,264,17,-4,51]],
      light:[162,273,361,401,466,501,555,636,727,811,843],
      branches:[[225,11,.45,.88],[99,269,.16,.78],[158,502,-.15,.88],[938,298,3.07,.67]],
      tint:"#e1f3ff",shade:"#1c345d",leaf:["#ffc5b6","#d6374a","#83112b"]
    }
  ];

  const tau = Math.PI*2, {sin,cos} = Math;
  const breeze = (t,x) => .58*sin(t*1.36-x*.009)+.3*sin(t*2.25-x*.016)+.18*sin(t*.74+x*.003);
  const frac = v => v-Math.floor(v);
  // Use the same seeds when returning to a scene, so branches stay attached.
  let seed=994;
  function random() {
    seed = (seed*16807)%2147483647;
    return seed/2147483647;
  }
  const specks = Array.from({length:740},()=>[random(),random(),random(),random()]);
  const clips = seasons.map(s=>new Path2D(s.lake));

  // Shade a shallow wave field independently of the painting. Intersecting
  // wave trains face the light at different angles as they move downstream.
  const surface=document.createElement("canvas");
  surface.width=640;
  surface.height=145;
  const surfaceContext=surface.getContext("2d");
  const lightMap=surfaceContext.createImageData(surface.width,surface.height);
  const sine=Float32Array.from({length:1024},(_,i)=>sin(i*tau/1024));
  function waves(c,s,near,time) {
    const pixels=lightMap.data;
    const daylight=parseInt(s.tint.slice(1),16);
    const shadow=parseInt(s.shade.slice(1),16);
    const sun=0xffeda5;
    let p=0;
    for(let y=0;y<surface.height;y++) {
      const depth=1+y/100;
      const row=24000*Math.log(depth);
      const swell=78*sine[(row*.16-time*160)&1023];
      const fade=Math.min(1,y/14);
      for(let x=0;x<surface.width;x++) {
        const u=x/depth;
        const chop=sine[(u*72-row*.43+time*271)&1023];
        const bend=sine[(x*11+row*.18+time*130)&1023]*170+chop*40;
        const slope=sine[(row-u*14+time*361+bend+swell)&1023]+
          .8*sine[(row*1.68+u*18-time*510+bend)&1023]+
          .5*sine[(row*2.33-u*27+time*651+bend)&1023];
        const shine=slope>1.96;
        const color=shine ? sun : slope>0 ? daylight : shadow;
        pixels[p++]=color>>16;
        pixels[p++]=(color>>8)&255;
        pixels[p++]=color&255;
        pixels[p++]=fade*(shine ? 56+(slope-1.96)*230 : 13*slope*slope);
      }
    }
    surfaceContext.putImageData(lightMap,0,0);
    c.drawImage(surface,0,near,1000,height-near);
  }

  function lake(c,s,season,t) {
    c.save();
    c.clip(clips[season]);
    const near = season===3 ? 377 : season===2 ? 411 : 401;
    const speed = season===3 ? .48 : 1;
    const time = t*speed;
    waves(c,s,near,time);
    // Short crests travel across the current. Their depth controls apparent
    // velocity, foreshortening and spacing. Lamp reflections break into glints.
    for (let i=0;i<specks.length;i++) {
      const [u,v,w,f]=specks[i];
      const depth = .26+.74*v;
      const phase = time*(1.8+w*1.8)-v*58+u*23;
      const flow = frac(f+time*(.13+.12*w));
      const life = sin(flow*Math.PI);
      const glint = i%3===0;
      const anchor = glint ? s.light[(i/3)%s.light.length] + (u-.5)*depth*77 : u*960+20;
      const x = anchor+(flow-.5)*depth*68+4*sin(phase*.55);
      const y = near+(height-near)*v + depth*(3.4*sin(phase*.61)+flow*7);
      const length = (5+20*w)*depth*(glint ? .76 : 1.32);
      const offset = sin(phase)*1.15*depth;
      c.globalAlpha = life*life*(glint ? .26+.58*Math.pow(.5+.5*sin(phase),3) : .15+.23*w);
      c.fillStyle = glint ? "#fff1af" : i%2 ? s.tint : s.shade;
      c.beginPath();
      c.moveTo(x-length,y);
      c.quadraticCurveTo(x-length*.17,y+offset-1.8*depth,x+length,y+offset);
      c.quadraticCurveTo(x+length*.14,y+offset+1.2*depth,x-length,y);
      c.fill();
    }
    // Circular disturbances from falling petals and rain, viewed at a low angle.
    const rain = document.body.classList.contains("wx-rain");
    for (let i=0;i<(rain?50:9);i++) {
      const [u,v,w,f]=specks[i+110];
      const life=frac(f+time*(rain?.68:.19+w*.08));
      const x=165+u*670+life*8, y=near+8+v*127;
      for (let j=0;j<3;j++) {
        const r=life*(rain?16:29+18*v)-j*5;
        if (r<1) continue;
        c.strokeStyle=j===1?s.shade:"#fff4c6";
        c.globalAlpha=(rain ? .48 : .38)*sin(life*Math.PI)*(1-life*.5);
        c.lineWidth=.63;
        c.beginPath();
        c.ellipse(x,y,r,r*(.095+.082*v),0,w*tau,w*tau+5.3);
        c.stroke();
      }
    }
    c.restore();
  }

  function waterfalls(c,s,t) {
    c.save();
    for (const [x,y,width,drift,drop] of s.falls) {
      for (let i=0;i<width*1.6;i++) {
        const [u,v,w,f]=specks[i];
        const fall=frac(f+t*(.68+w*.44)+x*.1);
        const a=fall*fall, b=Math.max(0,a-.07-.26*v);
        const start=x+width*(u-.5);
        const dx=p=>start+drift*Math.sqrt(p)+(u-.5)*width*.36*p+sin(w*34+p*8+t*3)*.56;
        c.beginPath();
        c.moveTo(dx(b),y+drop*b);
        c.quadraticCurveTo(dx((a+b)*.5),y+drop*(a+b)*.5,dx(a),y+drop*a);
        c.strokeStyle = i%4 ? "#f6ffff" : "#527681";
        c.globalAlpha=(.28+.48*v)*sin(fall*Math.PI);
        c.lineWidth=.52+w*1.15;
        c.stroke();
        const mist=frac(u+t*.5);
        c.fillStyle="#f8ffff";
        c.globalAlpha=.48*sin(mist*Math.PI);
        c.beginPath();
        c.arc(start+drift+(v-.5)*mist*width,y+drop-(1-mist)*mist*drop*.46,w*.95+.35,0,tau);
        c.fill();
      }
    }
    c.restore();
  }

  // Draw seasonal foliage once at high resolution, then articulate each leaf
  // around its stem. Spring and winter use a separate petal for drifting.
  function foliage(season,loose) {
    const sprite=document.createElement("canvas");
    sprite.width=sprite.height=112;
    const c=sprite.getContext("2d");
    c.translate(56,56);
    c.scale(4,4);
    const [light,mid,dark]=seasons[season].leaf;
    if (season===0 || season===3) {
      const petal=new Path2D("M0 0C-1 -1 -7 -7 -3 -10Q-2 -11 0 -10Q4 -12 4 -8Q4 -3 0 0");
      const g=c.createLinearGradient(0,0,0,-11);
      g.addColorStop(0,dark);g.addColorStop(.5,mid);g.addColorStop(1,light);
      for(let i=0;i<(loose?1:5);i++) {
        c.rotate(1.257);
        c.fillStyle=g;c.fill(petal);
        c.strokeStyle="#fff6dd88";c.lineWidth=.25;c.stroke(petal);
        c.fillStyle="#ffd478";
        c.beginPath();c.arc(.5,-2.5,.74,0,tau);c.fill();
      }
    } else {
      const shape=season===1 ? "M-11 1Q-5 -10 13 -1Q-2 8 -11 1" :
        "M-9 1L-10 -5L-7 -4L-6 -11L-2 -7L-1 -8L0 -4L6 -9L4 -4L7 -4L6 -2L13 0L5 2L6 4L3 4L5 9L-1 5L-4 10L-5 7L-9 9Z";
      const g=c.createLinearGradient(-8,6,6,-7);
      g.addColorStop(0,dark);g.addColorStop(.48,mid);g.addColorStop(1,light);
      c.fillStyle=g;c.fill(new Path2D(shape));
      c.strokeStyle="#ffe8a888";c.lineWidth=.48;
      c.stroke(new Path2D("M-12 1Q-4 -.4 10 -.2M-4 .3L-1 -3M-2 .3L2 2.3"));
    }
    return sprite;
  }
  const flowers=seasons.map((_,i)=>foliage(i,false));
  const drifting=seasons.map((_,i)=>i%3===0 ? foliage(i,true) : flowers[i]);

  const bark=new Path2D("M0 -1.6Q16 -.3 30 -4L57 -5L87 -11L58 -4L30 -2Q15 2 0 1Z");
  const outline=new Path2D("M0 -1.4Q15 -.3 30 -4L54 -5");
  function branch(c,season,t,x,y,angle,size,level=0) {
    // Lag increases towards the tip. The base stays rigidly anchored.
    const wind=breeze(t-.26*level,x);
    c.save();
    c.translate(x,y);
    c.rotate(angle+wind*(.045+.065*level));
    c.scale(size,size);
    c.fillStyle=season===1?"#493b20":"#4b2c25";
    c.fill(bark);
    c.lineWidth=.54;c.strokeStyle="#c08450";
    c.stroke(outline);
    for (let i=0;i<10;i++) {
      const [a,b,w,f]=specks[Math.floor(1+Math.abs(x*1.8))%600+level*10+i];
      const length=8+i*7.9+f*7;
      const tip=i%2?1:-1;
      const tilt=tip*(.35+b*1.38)+wind*.43+sin(t*3+i)*.09;
      const scale=(.54+.56*a)*(i>8 ? .7 : 1);
      c.save();
      c.translate(length,-length*.09-1.4*sin(length*.11));
      c.rotate(tilt);
      c.fillStyle="#573827";
      c.fillRect(0,0,7+b*9,.64);
      c.translate(7+b*9,0);
      c.rotate(w*1.6-.8);
      c.scale(scale,scale*(.82+.18*sin(f*13+t*2.4)));
      c.drawImage(flowers[season],-14,-14,28,28);
      c.restore();
    }
    if (!level) {
      branch(c,season,t,34,-3,.58+.4*sin(x),.65,1);
      branch(c,season,t,59,-5,-.45+.25*cos(x),.54,1);
    }
    c.restore();
  }

  function canopy(c,s,season,t,left,top) {
    for (const args of s.branches) branch(c,season,t,...args);
    // A narrow viewport crops the banks. Keep a close branch in frame.
    if(left>135) {
      branch(c,season,t,left-5,top+104,.52,.84);
      branch(c,season,t,1005-left,top+54,2.55,.89);
    } else if(season%3===0) {
      branch(c,season,t,1005-left,top+26,2.85,1.42);
    }
    for (let i=0;i<21;i++) {
      const [u,v,w,f]=specks[320+i];
      const life=frac(t*(.047+w*.045)+u);
      const y=-15+life*472;
      const x=8+v*881+life*94+sin(t*1.33+w*51)*13+8*breeze(t,y);
      const scale=(.23+f*.38)*(season===1 ? .56 : 1);
      c.save();
      c.translate(x,y);
      c.rotate(w*tau+sin(t*1.4+i)+t*.57);
      c.scale(scale,scale*cos(w*21+t*2.1));
      c.globalAlpha=Math.min(1,life*9,(1-life)*6)*(.48+.44*f);
      c.drawImage(drifting[season],-14,-14,28,28);
      c.restore();
    }
  }

  let frame=0, clock=0, last=0, active;
  function resize() {
    if(!active) return;
    const {canvas}=active;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h) return;
    const ratio=Math.min(window.devicePixelRatio || 1,2,Math.sqrt(2100000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    const scale=Math.max(w/1000,h/height);
    active.width=w/scale;
    active.left=(1000-active.width)*active.focus;
    active.top=(height-h/scale)/2;
    active.scale=scale*ratio;
    paint();
  }
  function paint() {
    const {c,canvas,season,scale,left,top}=active;
    if(!scale) return;
    c.imageSmoothingQuality="high";
    c.resetTransform();
    c.clearRect(0,0,canvas.width,canvas.height);
    c.setTransform(scale,0,0,scale,-left*scale,-top*scale);
    if (active.vista) {
      const unit=1672/1000;
      c.scale(1/unit,1/unit);
      const elapsed=clock-active.start;
      const water=(bank,tint,shade,opacity)=>{
        c.save();
        c.scale(unit,unit);
        c.globalAlpha=opacity;
        waves(c,{tint,shade},bank/unit,elapsed);
        c.restore();
      };
      active.vista(c,elapsed,left*unit,active.width*unit,water,waterfalls);
      return;
    }
    const s=seasons[season];
    lake(c,s,season,clock);
    waterfalls(c,s,clock);
    canopy(c,s,season,clock,left,top);
  }
  function tick(now) {
    if(now-last>=1000/25) {
      clock+=Math.min(.1,(now-last)/1000);
      last=now;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    const paused=document.hidden || document.body.matches(".panel-open,.motion-off,.past-cover");
    if(paused && frame) {
      cancelAnimationFrame(frame);
      frame=0;
    } else if(!paused && !frame && active) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("resize",resize);

  return (layer,season,scene)=>{
    const vista=scene && typeof vistaPainters!=="undefined" && vistaPainters[scene.key];
    if (scene && !vista) return;
    const canvas=document.createElement("canvas");
    canvas.className="living-water";
    const c=canvas.getContext("2d");
    if(!c) return;
    layer.prepend(canvas);
    active={canvas,c,season,start:clock,focus:scene?.focus ?? .5,vista};
    resize();
    sync();
  };
})();
