// A single canvas and clock for both stories. The optional name is used only in the caption.
import {width,height,floor,ink,gold,tau,clamp,smooth,mix,brush,star,flower,costumes,limb} from "./couple-art.js";
import {storyHeight,chapters,duration as storyLength,caption,paintProposal} from "./couple-proposal.js";
const {sin,cos,PI}=Math;

// The landscape is painted once at display resolution, independently of the actors.
function garden(p) {
  const {c,draw,oval,shade,move,back}=p;
  const sky=c.createRadialGradient(480,165,35,480,65,480);
  sky.addColorStop(0,"#edc68b");
  sky.addColorStop(.28,"#67aa9f");
  sky.addColorStop(.65,"#216064");
  sky.addColorStop(1,"#0b333d");
  c.fillStyle=sky;
  c.fillRect(0,0,width,height);
  for (let i=0;i<80;i++) oval((i*407)%width,(i*i*3)%179,.9,.9,"#ffedb48c");
  for (const r of [71,80,94]) oval(480,108,r,r,"#fff1b615","#ffdc903a",1.4);
  oval(480,108,63,63,shade(45,172,"#fff9d2","#ffd181"),"#fff4c3",2);
  for (const [x,y,s] of [[336,92,.84],[617,58,-.67],[715,115,-1],[195,72,.55]]) {
    move(x,y,0,s,Math.abs(s));
    draw("M-85 14H108M-36 7H26C48 6 45-12 34-9Q29-7 33-3M-5 0H-57Q-74 0-68-11C-65-18-54-17-55-10M-128 7H-81",
      null,"#ffdf9c9c",2);
    back();
  }
  for (const layer of [0,1,2]) {
    const ridge=new Path2D();
    for(let x=0;x<=width;x+=5) {
      const d=Math.abs(x-485)/480;
      const y=192+layer*42-d*(130-10*layer)+sin(x/48+layer*5)*24+sin(x/19)*10+sin(x/6)*2;
      ridge.lineTo(x,y);
    }
    c.strokeStyle="#e3c67d99"; c.lineWidth=2; c.stroke(ridge);
    ridge.lineTo(width,258); ridge.lineTo(0,258);
    c.fillStyle=shade(105,257,["#377674","#1d5860","#113e45"][layer],["#b4caab","#78aa99","#36786f"][layer]);
    c.fill(ridge);
  }
  // A small waterside pavilion, reflected in the lake.
  move(792,209);
  for (const side of [1,-1]) {
    move(0,0,0,side,1);
    draw("M0-90Q8-66 40-73L30-61H0M0-63Q17-40 62-49L48-31H0","#153a40","#dcb775",2);
    draw("M4-28H42V12H4Z","#e9ae62","#183b40",5);
    draw("M15-28V12M29-28V12M0-14H41M0-2H41M48-31V14",null,"#21464a",3);
    oval(49,-17,4,7,"#ffaf56");
    back();
  }
  draw("M0-100V-89M-62 15H62",null,"#153c40",5);
  back();
  draw("M0 220L48 217Q70 196 120 206Q158 190 177 207Q210 194 233 213L379 241Q515 261 646 234Q740 210 804 219L872 179L960 153V276H0Z",
    shade(190,260,"#163b3e","#236058"));
  c.fillStyle=shade(249,318,"#4e998b","#194e55");
  c.fillRect(0,249,width,70);
  for(let i=0;i<42;i++) {
    const x=480+sin(i*8)*54;
    oval(x,250+i*1.55,5+i%7*6,.9,"#ffda92a3");
    oval(i*71%960,250+i*13%62,9+i%4*7,.85,"#a8ddc065");
  }
  // Blossom branch and drooping leaves frame the open centre.
  draw("M-6 152Q66 71 105 70L173 25L258 15L173 32L118 76L183 66L225 82L182 73L93 87L-6 186",
    "#382c33","#23313a",3);
  draw("M84 87L105 42L92 12M141 70L174 51L215 50M39 116L20 40M54 107L141 112L168 127",
    null,"#3c3137",5);
  for(let i=0;i<25;i++) {
    const x=i*97%240;
    flower(p,x,88-x*.27+sin(i*5)*26,5+i%9,i);
  }
  for (const [x,y] of [[108,42],[89,16],[216,48],[173,28],[166,125],[180,76],[124,111]]) flower(p,x,y,13,x);
  for(let i=0;i<13;i++) {
    const x=770+i*17;
    move(x,-20,-.35+sin(i)*.2,1,.65+(i%5)*.16);
    draw("M0 0 Q-37 54-29 154",null,"#174344",2.5);
    for (let j=0;j<6;j++) {
      move(-14-14*sin(j*.39),27+19*j,.1,j%2===0?1:-1,1);
      draw("M0 0Q-25 13-16 44Q-12 18 0 0",j%3?"#123f3d":"#2a6860");
      back();
    }
    back();
  }
  // Lacquered boards, perspective joints and the brass ring.
  c.fillStyle=shade(313,430,"#bb7750","#9b5c41","#532f30");
  c.fillRect(0,313,width,117);
  for(let x=-100;x<width;x+=94) {
    draw("M"+x+" 312L"+(480+(x-480)*1.65)+" 430",null,"#472c2d90",2);
  }
  for(const y of [314,327,349,383]) {
    draw("M0 "+y+"h960",null,"#46262b91",3);
    draw("M0 "+(y+2)+"h960",null,"#ffc6906b",1.5);
  }
  oval(480,361,345,46,"#143e40","#efd48c",3);
  oval(480,361,331,41,shade(320,401,"#276764","#467d6c","#1f5554"),"#e3b567",1.7);
  for(let i=0;i<26;i++) oval(480+309*cos(i*tau/26),361+36*sin(i*tau/26),4,1.4,"#e9c57f");
  for (const [x,y,s] of [[163,391,1],[112,348,.7],[746,397,-1],[353,414,.72],[809,370,.85]]) {
    oval(x,y,10*Math.abs(s),3,"#efa9a1",null,0,s*.3);
    oval(x+14,y-8,6,2,"#ffdad1",null,0,-s*.4);
  }
}

function face(p,rabbit,s,t) {
  const {draw,oval,shade,move,back}=p;
  const {fur}=costumes[+rabbit];
  const wince=s.hit>.22, happy=s.cuddle>.32;
  const blink=(t+(rabbit ? .28 : .74))%2.87<.12;
  const flop=sin(t*5)*.045+s.hit*.44-s.jump*.22;
  for(const side of [1,-1]) {
    if (rabbit) {
      move(side*30,-41,side*.19+flop-.11);
      draw("M-15 7C-24-35-22-91-3-92C20-96 24-28 14 7Z",shade(-98,4,...fur),ink,4);
      draw("M-9 0C-15-30-12-80-2-78C9-76 14-28 7-5Z",shade(-79,-18,"#ee938d","#ffd1b2"));
    } else {
      move(side*51,-40+side*5,flop,1,1-.12*s.hit);
      oval(0,0,36,37,shade(-36,34,...fur),ink,4);
      oval(1,1,25,26,shade(-22,27,"#c57176","#ffb69e"),"#78505a",2.5);
      draw("M-12-13Q-4-22 8-16",null,"#ffe0cb8c",3);
    }
    back();
  }
  draw("M-66 7C-70-33-44-60-5-60C39-62 61-36 64-5C79 14 67 38 51 46C29 61-36 61-55 40Q-75 27-66 7Z",
    shade(-53,60,...fur),ink,4.3);
  draw("M-58-17Q-47-45-17-49",null,"#fffdf16b",5);
  if (rabbit) {
    flower(p,-48,-44,16,-.25);
    flower(p,-66,-29,8,.48);
  } else {
    draw("M-23-54Q-4-73 2-69L-2-61Q9-66 17-62L9-54",fur[0],ink,3.4);
    draw("M-55 13Q-31 15-13 7Q16-2 32 11Q53-1 67 9Q74 25 56 39Q33 58-8 51Q-47 49-55 13",
      shade(0,56,"#f9e3c6","#ebc5a6"));
  }
  for (const x of [-24,57]) oval(x,17,x<0?14:9,7,"#ed807785");
  for (const x of [-6,46]) {
    move(x,2,0,x<0?1:-.9,1);
    if (wince) draw("M-9-8L6 0L-8 7",null,ink,4);
    else if (happy || blink) draw(happy?"M-10 1Q0-12 10 1":"M-8 1Q0 5 8 1",null,ink,4);
    else {
      oval(0,0,8.5,12,"#281e29",ink,1.7);
      oval(0,6,5.6,3.8,"#784237");
      oval(-2,-5,3.2,3.2,"white");
      oval(3,3,1.3,1.3,"#ffe3a0");
      draw(s.intent>.24?"M-11-19Q-3-18 5-14":"M-9-18Q-4-22 2-19",null,ink,3.5);
    }
    back();
  }
  if (!rabbit) {
    draw("M-39 20L-83 14M-40 25L-86 30M-36 30L-72 44M59 22L83 16M61 28L84 33",null,"#55404a",2.4);
    oval(26,14,6.9,4.8,"#49303a");
    oval(24,12,2.4,1.3,"#ffcfab");
  } else draw("M22 13Q27 10 32 13L27 18Z","#c86362","#9c4d50",2);
  if (wince) oval(26,25,4,5,"#6f333b");
  else {
    if(happy) draw("M17 24Q26 44 36 24","#d36062",ink,2.2);
    draw("M16 22Q21 28 26 20Q31 28 36 22",null,ink,2.6);
  }
}

function pillow(p) {
  const {draw,oval}=p;
  draw("M-49-27Q-62-48-39-41Q3-49 42-40Q64-48 55-29Q66-2 55 29Q66 48 43 41Q10 49-40 40Q-62 46-51 27Q-61-4-49-27Z",
    p.shade(-45,44,"#fffdf3","#f8ecdb","#e0b89b"),ink,3.7);
  draw("M-43-30Q0-38 44-30Q54-3 44 31Q0 38-43 30Q-50 1-43-30Z",null,"#db9d71",2);
  oval(0,0,22,22,null,"#e2ba82",1.6);
  flower(p,0,0,15,.3);
}

function actor(p,rabbit,s,t) {
  const {draw,oval,move,back,shade}=p;
  const outfit=costumes[+rabbit], {cloth,edge,sash,fur}=outfit;
  const {hit,jab,jump,kick,cuddle,wind,swat,ready}=s;
  const faceRight=rabbit?-1:1;
  const swish=sin(7*t+(rabbit?1:0));
  const breath=sin(4*t+(rabbit ? .8 : 0));
  move(s.x,floor-s.altitude,0,faceRight,1);
  const tail=swish*10+hit*23;
  if (rabbit) {
    oval(-47,-44+tail*.4,24,23,shade(-70,-20,...fur),ink,3.5);
    draw("M-62 -49Q-57-62-48-57",null,"white",4);
  } else {
    const curl='M-25-36C-56-14-85 -18-99 '+(-43+tail)+'C-130 '+(-113+tail)+' -181 '+(-34+tail)+' -129 '+(-38+tail);
    draw(curl,null,ink,10);
    draw(curl,null,"#ec9b85",5.5);
  }
  limb(p,outfit,-15,-43,-37-jump*12,-13-jump*27,8,true);
  if(!kick) limb(p,outfit,15,-41,34,-13-jump*8,-5,true);
  // Lean about the hips so planted paws remain on the ground.
  const tilt=.095*jab-.16*hit-.1*wind-.26*kick+.11*swat+.09*cuddle;
  move(0,-42+s.squash+breath*2,tilt,1+s.squash*.001,1-s.squash*.004);
  p.c.translate(0,42);
  const flutter=swish*7-jump*14;
  move(-27,-96,wind*.24);
  draw('M0-5Q-42 '+(-20+flutter)+'-88 '+(-7+flutter)+'L-77 '+(1+flutter)+'L-93 '+(10+flutter)+'Q-45 '+(-4+flutter)+' 0 13Z',sash,ink,3);
  draw('M-7 1Q-36 '+(-11+flutter)+'-70 '+(-3+flutter),null,gold,2);
  back();
  // Far sleeve extends to punch or to swing the pillow.
  const tx=65+54*jab+55*swat+5*ready-16*hit+11*cuddle;
  const ty=-88-42*jab-58*swat-66*wind+26*ready+11*cuddle;
  if (ready>0) {
    move(tx,ty,-.88-.51*wind+.85*swat+.05*swish,ready);
    move(56,0);
    pillow(p);
    back();back();
  }
  limb(p,outfit,28,-80,tx,ty,21-17*jab);
  draw("M-36-98Q-58-69-52-33L-61-18Q-6-7 52-23L45-36Q51-68 33-99Z",
    shade(-101,-16,...cloth),ink,4);
  draw("M-55-25Q-17-17 48-28",null,gold,3);
  draw("M34-93L-5-50M-25-94L24-54L44-95",null,ink,10);
  draw("M34-93L-5-50M-25-94L24-54L44-95",null,"#ffedc2",6);
  draw("M-49-55Q-8-46 47-56L48-40Q1-30-50-41Z",sash,ink,3);
  draw("M-48-48Q2-38 46-49",null,gold,2);
  oval(17,-45,10,10,gold,ink,3);
  oval(17,-45,5,5,edge);
  draw("M-48-105Q-8-93 46-104L45-86Q7-78-46-88Z",sash,ink,3);
  if(kick) limb(p,outfit,9,-39,mix(33,138,kick),mix(-15,-71,kick),-20,true);
  move(7+6*cuddle,-146,-.055+breath*.025+hit*-.14+cuddle*.1);
  face(p,rabbit,s,t);
  back();
  limb(p,outfit,-34,-78,7+28*swat+45*cuddle-18*jab,-69-20*hit-12*wind-7*swat,16);
  back();
  back();
}

const scenes=[
  {name:"连环掌",description:"小鼠和小兔你来我往，互拍肉掌",beats:[[1.04,0],[1.62,1],[2.24,0],[2.61,0],[3.34,1]]},
  {name:"飞天踢",description:"小兔跃起飞踢，小鼠蹦起来还招",beats:[[1.11,1],[2.24,0],[3.39,1]]},
  {name:"枕头战",description:"小鼠和小兔挥舞花枕，羽毛漫天飞舞",beats:[[1.1,0],[1.91,1],[2.69,0],[3.5,1]]}
];
const duration=6.8;
const pulse=(d,before,after)=>d<0?smooth(1+d/before):smooth(1-d/after);
function pose(index,side,t) {
  const sign=side?-1:1;
  const step=smooth((t-.28)/.47)-smooth((t-3.58)/.62);
  const cuddle=smooth((t-4.32)/.65)-smooth((t-6.04)/.62);
  const together=step*(index===2?18:64)+cuddle*86;
  const hop=Math.max(pulse(t-.56,.25,.25),pulse(t-4.69,.35,.35),pulse(t-6.35,.29,.29));
  const s={x:480-sign*(174-together),altitude:hop*17,squash:0,intent:step,cuddle,
    ready:index===2?smooth(t/.44)-smooth((t-3.74)/.42):0,
    hit:0,jab:0,wind:0,swat:0,kick:0,jump:0};
  for(const [when,who] of scenes[index].beats) {
    const d=t-when;
    if(side!==who) {
      if (d<0 || d>.41) continue;
      const bump=pulse(d-.115,.115,.295);
      s.hit=Math.max(s.hit,pulse(d-.08,.08,.3));
      s.x-=sign*bump*42;
      s.altitude+=bump*18;
      s.squash+=pulse(d-.36,.07,.11)*8;
      continue;
    }
    const power=pulse(d,index===0 ? .15:.235,index===0 ? .19:.26);
    const wind=pulse(d+(index===0 ? .17:.25),.16,index===0 ? .15:.22);
    s.wind=Math.max(s.wind,wind);
    s.squash+=wind*10;
    s.x+=sign*(power*(index===2?43:20)-wind*18);
    if(index===0) s.jab=Math.max(s.jab,power);
    if(index===1) {
      // Ballistic arc between take-off and landing, followed by a knee bend.
      const air=Math.max(0,1-((d+.055)/.37)**2);
      s.kick=Math.max(s.kick,power);
      s.jump=Math.max(s.jump,air);
      s.altitude+=air*58;
      s.squash+=12*(pulse(d+.45,.14,.1)+pulse(d-.34,.065,.14))-air*5;
    }
    if(index===2) s.swat=Math.max(s.swat,power);
  }
  return s;
}

function effects(p,index,t) {
  const {c,draw,oval,move,back}=p;
  for(const [when,who] of scenes[index].beats) {
    const d=t-when;
    if(d<-.18 || d>1.15) continue;
    const side=who?-1:1;
    move(480,0,0,side,1);
    if(d<.06) {
      c.globalAlpha=pulse(d+.03,.15,.09)*.9;
      if(index===1) draw("M-50 347Q69 290 45 170Q105 300-50 347","#fff5c1");
      else if(index===2) draw("M-100 55Q44 24 86 185Q59 53-100 55","#fff1b4");
      else draw("M-73 284Q32 239 26 204Q61 241-73 284","#ffeb97");
      c.globalAlpha=1;
    }
    if(d>0 && d<.36) {
      const k=d/.36;
      move(index===2?62:40,220,0,.6+k);
      c.globalAlpha=1-smooth(k);
      for (let i=0;i<9;i++) {
        draw("M-3-36L0-73L4-35Z",i%2?"#fff8da":"#ffb94c");
        c.rotate(tau/9);
      }
      star(p,0,0,22,"#fff6ba");
      back();
    }
    if(d>0) {
      for(let i=0;i<8;i++) {
        const k=d/(index===2?1.13:.59);
        if(k>=1) break;
        c.globalAlpha=1-smooth(k);
        const x=43+cos(i*2.4)*k*(120+i*14), y=214-k*(165+i*22)+365*k*k;
        if(index===2) {
          move(x,y,4*k+i*2);
          draw("M-12 1Q-3-12 14-4Q7 9-12 1","#fffaec","#b7866c",1.2);
          draw("M-15 3L6-3",null,"#c99780",1.3);
          back();
        } else star(p,x,y,5+i%3*3,i%2?gold:"#fffce3");
      }
    }
    back();
    // Wisps at the feet after a recoil or a landing.
    const dust=d-.26;
    if(dust>0 && dust<.42) {
      const k=dust/.42;
      move(480+side*147,361,0,side,1);
      c.globalAlpha=1-k;
      for(let j=0;j<5;j++) oval(26+k*(45+j*16),-k*(10+j%3*14),9+k*7,5+k*6,"#ffedd59e");
      back();
    }
  }
  for(let i=0;i<5;i++) {
    const h=(t-4.86-i*.18)/.98;
    if(h<=0 || h>=1) continue;
    move(480+(i%2?-1:1)*(i===0?0:22+i*4)*h,171-128*h,sin(i+6*h)*.2,sin(h*PI)*(i? .75:1.24));
    draw("M0 15C-32-7-10-22 0-10C11-22 30-7 0 15",p.shade(-15,16,"#ff9180","#d53b4f"),"#fff2cf",2.4);
    oval(-8,-9,3,2,"#fff2d9");
    back();
  }
}

function paintFrame(p,backdrop,index,t) {
  const {c,oval}=p;
  c.drawImage(backdrop,0,0,width,height);
  for(let i=0;i<15;i++) {
    const f=(i*.4142+t*.147)%1;
    oval(45+(i*217)%870+sin(t*2+i)*21,f*394,5,2.5,"#ffb7a9cc",null,0,i+t*2);
  }
  const poses=[pose(index,0,t),pose(index,1,t)];
  for(const s of poses) oval(s.x,floor+6,79-s.altitude*.45,10,"#09252c87");
  const front=poses[0].jab+poses[0].kick+poses[0].swat>0 ? 0 : 1;
  for(const i of [1-front,front]) actor(p,!!i,poses[i],t);
  effects(p,index,t);
}

export function mountStage(host,recipient="") {
  host.innerHTML=`
    <div class="stage-heading">
      <div class="stage-modes" role="group" aria-label="选择剧目">
        <button type="button">月下求婚</button>
        <button type="button">鼠兔过招</button>
      </div>
      <button type="button" class="restart">重播</button>
      <button type="button" class="toggle"></button>
    </div>
    <div class="stage-frame">
      <canvas role="img"></canvas>
    </div>
    <div class="stage-story">
      <div class="stage-line" aria-live="polite" aria-atomic="true"><b></b><span></span></div>
      <input type="range" min="0" max="${storyLength}" step="0.1" value="0" aria-label="求婚动画进度">
      <div class="stage-scenes" role="group" aria-label="求婚片段"></div>
    </div>
    <div class="stage-scenes games" role="group" aria-label="选择招式"></div>`;
  const canvas=host.querySelector("canvas");
  const backdrop=document.createElement("canvas");
  const toggle=host.querySelector(".toggle");
  const [proposal,sparring]=host.querySelectorAll(".stage-modes button");
  const story=host.querySelector(".stage-story"),games=host.querySelector(".games");
  const slider=story.querySelector("input");
  const speaker=story.querySelector("b"), dialogue=story.querySelector("span");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  // Reduced-motion visitors see the open ring box until they opt into playback.
  let isStory=true,index=0,t=motion.matches ? 12 : 0,running=!motion.matches,visible=false;
  let last=null,frame=0,finished=motion.matches,p,chapter=-1,line=-1;

  function buttons(group,choices,onSelect) {
    return choices.map(({name},i)=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=name;
      button.onclick=()=>onSelect(i);
      group.append(button);
      return button;
    });
  }
  const moments=buttons(story.querySelector(".stage-scenes"),chapters,i=>start(true,chapters[i].at));
  const moves=buttons(games,scenes,i=>start(false,0,i));
  function select(list,active) {
    list.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===active)));
  }
  function updateControls() {
    toggle.textContent=running?"暂停":"播放";
    select([proposal,sparring],isStory?0:1);
    host.dataset.story=String(isStory);
    story.hidden=!isStory;
    games.hidden=isStory;
    if (!isStory) {
      select(moves,index);
      canvas.setAttribute("aria-label",scenes[index].description+"，随后靠在一起和好。");
    }
  }
  function draw() {
    if (!isStory) {
      if (p) paintFrame(p,backdrop,index,t);
      return;
    }
    const current=chapters.findLastIndex(part=>part.at<=t);
    if (chapter!==current) {
      chapter=current;
      select(moments,chapter);
      canvas.setAttribute("aria-label",chapters[chapter].description);
    }
    const words=caption(t,recipient);
    if (line!==words.at) {
      line=words.at;
      speaker.textContent=words.speaker;
      speaker.className=words.speaker==="小兔"?"rabbit":"";
      dialogue.textContent=words.text;
    }
    if (slider.valueAsNumber!==Math.round(t*10)/10) slider.value=t.toFixed(1);
    if (p) paintProposal(p,backdrop,t);
  }
  function animate(now) {
    // Cap the crowd scene at 30 fps, including on high-refresh phones.
    if (isStory && last!==null && now-last<32) {
      frame=requestAnimationFrame(animate);
      return;
    }
    if (last!==null) t+=Math.min(now-last,100)/1000;
    last=now;
    if (t>=(isStory?storyLength:duration)) {
      if (isStory || motion.matches) {
        running=false;
        finished=true;
        t=isStory?storyLength:5.4;
      } else {
        t-=duration;
        index=(index+1)%scenes.length;
      }
      updateControls();
    }
    draw();
    frame=running?requestAnimationFrame(animate):0;
  }
  function schedule() {
    cancelAnimationFrame(frame);
    last=null;
    frame=running && visible && !document.hidden ? requestAnimationFrame(animate) : 0;
  }
  function start(nextStory,at=0,move=index) {
    const changed=isStory!==nextStory;
    isStory=nextStory;
    chapter=-1;
    index=move;
    finished=false;
    t=at;
    running=true;
    updateControls();
    if (changed) resize();
    else draw();
    schedule();
  }
  proposal.onclick=()=>start(true);
  sparring.onclick=()=>start(false);
  host.querySelector(".restart").onclick=()=>start(isStory);
  toggle.onclick=()=>{
    if (finished) return start(isStory);
    running=!running;
    updateControls();
    schedule();
  };
  slider.oninput=()=>{
    t=slider.valueAsNumber;
    finished=t===storyLength;
    running=false;
    updateControls();
    draw();
    schedule();
  };
  function reduce() {
    if (!motion.matches) return;
    running=false;
    updateControls();
    schedule();
  }
  function resize() {
    const ratio=Math.min(2,devicePixelRatio || 1);
    const w=Math.round(canvas.clientWidth*ratio), h=Math.round(canvas.clientHeight*ratio);
    if (!w || !h) return;
    canvas.width=w; canvas.height=h;
    const scale=h/(isStory?storyHeight:height);
    // Setting the bitmap size resets the context, including its stroke styles.
    p=brush(canvas.getContext("2d"));
    p.c.setTransform(scale,0,0,scale,(w-width*scale)/2,0);
    backdrop.width=Math.ceil(width*scale); backdrop.height=Math.ceil(height*scale);
    const bg=brush(backdrop.getContext("2d"));
    bg.c.scale(scale,scale);
    garden(bg);
    draw();
  }
  updateControls();
  host.hidden=false;
  const size=new ResizeObserver(resize);
  size.observe(canvas);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.4;
    schedule();
  },{threshold:.4});
  observer.observe(canvas);
  motion.addEventListener("change",reduce);
  document.addEventListener("visibilitychange",schedule);
  return ()=>{
    running=visible=false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    size.disconnect();
    motion.removeEventListener("change",reduce);
    document.removeEventListener("visibilitychange",schedule);
  };
}
