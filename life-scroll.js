// Offsets on two adjacent 3:1 handscrolls. Years and titles stay in lifeStages.
const chapters=[
  [.10,"庭院里停着一辆小小的三轮车。长卷的第一笔，落在九华山下的青阳。"],
  [.24,"一张彩纸，几道折痕，剪出一轮小太阳。幼儿园的时光从这里开始。"],
  [.36,"滑梯尽头是操场，操场之外是小城。童之梦这一卷，留给入学前的两年。"],
  [.56,"课桌上的红领巾，窗外一排树。六个春秋，从识字写到一整篇作文。"],
  [.77,"篮球划过操场上空。走进第三中学，从此课表里添了物理和化学。"],
  [.91,"教室的灯次第亮起。青阳的最后一个求学阶段，写到了离开家乡的夏天。"],
  [1.16,"从青阳到合肥。银杏把校园染成金色，大学四年在这座城里展开。"],
  [1.50,"桥下是独墅湖，湖畔是新的书桌。研究生的三年，卷里多了苏州的水色。"],
  [1.81,"从独墅湖到张江，书桌换成工位。上海这一程，从蔚来汽车起笔。"],
  [1.93,"张江的夜幕亮起一扇扇窗。工作有了新的篇章，长卷也为明天留下空白。"]
];
const digits="一二三四五六七八九十";
export const cover=i=>"assets/chapters/chapter-"+String(i+1).padStart(2,"0")+".webp";
export const town=i=>i<6?"安徽 · 青阳":i===6?"安徽 · 合肥":i===7?"苏州 · 独墅湖":"上海 · 张江";
export const passage=i=>chapters[i][1];
const city=i=>i<6?"池州":i===6?"合肥":i===7?"苏州":"上海";

// Draw articulated limbs in a local coordinate system. The planted foot
// travels backwards relative to the hips as the other heel lifts.
function walker(canvas,phase,age,direction,walking) {
  const c=canvas.getContext("2d");
  if (!c) return;
  c.clearRect(0,0,200,240);
  c.save();
  c.translate(100,224);c.scale(2*direction,2);
  const stride=walking?1:0;
  const cos=Math.cos,sin=Math.sin;
  const bob=1.5*stride*Math.cos(phase*2);
  const hip=-32-10*age+bob;
  const shoulder=hip-21-age*8;
  function oval(x,y,rx,ry,color) {
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();
  }
  function stroke(color,width,...points) {
    c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";c.lineJoin="round";
    c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.stroke();
  }
  const coat=age<.48?"#ad3923":age<.74?"#1c716c":"#274e64";
  oval(0,0,22,3,"#37281a52");
  for (const side of [-1,1]) {
    const x=side*(stride*15*cos(phase)+3);
    const lift=Math.max(0,-side*sin(phase))*stride;
    const knee=[x*.5+3+lift*9,hip*.5-4-lift*6];
    const ankle=[x,-3-lift*10];
    stroke(side<0?"#202837":"#334453",8,[0,hip],knee,ankle);
    stroke("#18242b",5,ankle,[x+6,ankle[1]+lift*2]);
    stroke("#efdcb1",1.3,[x-1,ankle[1]+2],[x+7,ankle[1]+2+lift*2]);
  }
  const swing=stride*12*cos(phase);
  stroke("#222e32",6,[3,shoulder],[3+swing*.56,shoulder+14],[8+swing,shoulder+23]);
  stroke("#b77850",8,[4,shoulder],[4,shoulder-7]);
  stroke(coat,19,[2,shoulder+5],[-1,hip-2]);
  stroke("#541f16",3,[-7,shoulder+2],[-12,hip-1]);
  stroke("#764025",10,[-10,shoulder+6],[-13,hip-4]);
  stroke("#d7a558",2,[-14,shoulder+7],[-10,shoulder+8]);
  stroke("#d2a25e",2,[-8,hip-2],[-7,shoulder+2],[2,shoulder-1],[6,shoulder+11]);
  const y=shoulder-11;
  oval(5,y,8.6,10,"#e6af76");oval(5,y-5,9.8,6.5,"#192e32");
  oval(-1,y-1,4.5,7,"#172a31");oval(4,y+1,1.9,2.5,"#cb8452");
  oval(11,y,1.1,1.35,"#281b19");
  stroke("#d54925",4,[7,shoulder],[-5,shoulder-2],[-18,shoulder-5+2*sin(phase)],[-26,shoulder-4]);
  const hand=[6-swing,shoulder+24+age*3-Math.abs(swing)*.22];
  stroke("#f2be82",5,[hand[0]-1,hand[1]-2],hand);
  stroke(coat,7,[2,shoulder+3],[-1-swing*.46,shoulder+14],[hand[0]-2,hand[1]-4]);
  c.restore();
}

export function mountLife(root,stages,initial,open) {
  root.innerHTML=`
    <article class="ink-page">
      <div class="ink-top"><h2>人生长卷<small>行记</small></h2><button class="ink-back">回到十卷</button></div>
      <div class="ink-art">
        <div class="ink-land"><img src="assets/scroll-origin.webp" alt=""><img src="assets/scroll-away.webp" alt=""></div>
        <canvas width="200" height="240" aria-hidden="true"></canvas>
        <div class="ink-location"></div>
      </div>
      <div class="ink-years" role="group" aria-label="跳转到人生阶段">${stages.map(([year,,name],i)=>
        `<button aria-label="${year}年，${name}"><b>${digits[i]}</b><span>${year}</span></button>`).join("")}</div>
      <div class="ink-copy">
        <button class="ink-picture" aria-label="放大本卷封面"><img alt=""><span>赏图 ⤢</span></button>
        <div><small></small><h3 aria-live="polite"></h3><p></p>
          <div class="ink-links"><button class="ink-diary">编年史</button><button class="ink-map"></button>
            <a href="https://yugang-family.yugang.workers.dev/auth/login?book=records">私人档案 ↗</a></div>
        </div>
      </div>
      <div class="ink-controls">
        <button class="ink-prev">‹ 上卷</button><button class="ink-auto">自动行走</button><button class="ink-next">下卷 ›</button>
      </div>
      <div class="ink-meta">上下滚动，沿途翻卷 · 画面与封面均为 AI 创作</div>
      <div class="ink-family" hidden><a href="https://yugang-family.yugang.workers.dev/auth/login?book=couple">两心记</a><a href="https://yugang-family.yugang.workers.dev/auth/login?book=home">家庭住宅</a></div>
    </article><div class="ink-space" aria-hidden="true"></div>
    <dialog aria-label="本卷封面"><img alt=""><button>收起封面</button></dialog>`;
  const get=s=>root.querySelector(s);
  const frame=get(".ink-art"),canvas=get("canvas"),land=get(".ink-land");
  const pages=get(".ink-years").children,auto=get(".ink-auto"),prev=get(".ink-prev"),next=get(".ink-next");
  const panel=root.closest("#panel"),step=280,end=stages.length-1;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let index=-1,position=0,playing=false,raf=0,last=0,idle,dir=1;
  get(".ink-space").style.height=step*end+"px";
  function update(i) {
    index=i;
    const [start,finish,name]=stages[i];
    get(".ink-location").textContent=town(i);
    get(".ink-copy small").textContent="第"+digits[i]+"卷　"+start+" — "+finish;
    get(".ink-copy h3").textContent=name;
    get(".ink-copy p").textContent=chapters[i][1];
    get(".ink-picture img").src=cover(i);
    get(".ink-map").textContent=city(i)+"足迹";
    get(".ink-family").hidden=i!==end;
    [...pages].forEach((b,n)=>n===i?b.setAttribute("aria-current","step"):b.removeAttribute("aria-current"));
    prev.disabled=i===0;next.disabled=i===end;
  }
  function render() {
    const p=Math.min(end,Math.max(0,root.scrollTop/step));
    const i=Math.round(p),lo=Math.floor(p),fraction=p-lo;
    if (i!==index) update(i);
    const h=frame.clientHeight,w=frame.clientWidth;
    const world=h*3;
    const spot=n=>chapters[n][0]-(n>=6 ? .065 : 0);
    const x=world*(spot(lo)+fraction*(spot(Math.min(end,lo+1))-spot(lo)));
    const camera=Math.min(Math.max(0,x-w*.49),Math.max(0,world*1.935-w));
    const moving=Math.abs(p-position)>.0001 && !motion.matches;
    if (moving) dir=p>position?1:-1;
    position=p;
    land.style.transform="translate3d("+(-camera)+"px,0,0)";
    canvas.style.left=x-camera+"px";
    canvas.style.bottom=(p>8?12+(p-8)*4:10.5)+"%";
    const phase=x/(h*.104)*Math.PI;
    const age=Math.min(1,.1+p/6);
    walker(canvas,phase,age,dir,moving);
    clearTimeout(idle);
    if (moving) idle=setTimeout(()=>walker(canvas,phase,age,dir,false),150);
  }
  function stop() {
    playing=false;cancelAnimationFrame(raf);last=0;
    auto.textContent=root.scrollTop>=step*end-1?"从头再看":"自动行走";
  }
  function tick(time) {
    const elapsed=last?Math.min(100,time-last):0;
    last=time;
    progress+=elapsed/4600;
    root.scrollTop=Math.round(progress*step);
    if (progress>=end) stop();
    else raf=requestAnimationFrame(tick);
  }
  let progress=0;
  auto.onclick=()=>{
    if (playing) return stop();
    progress=root.scrollTop>=step*end-1?0:root.scrollTop/step;
    playing=true;auto.textContent="暂停行走";
    raf=requestAnimationFrame(tick);
  };
  function go(i) {
    stop();
    root.scrollTo({top:step*Math.min(end,Math.max(0,i)),behavior:motion.matches?"instant":"smooth"});
  }
  prev.onclick=()=>go(index-1);next.onclick=()=>go(index+1);
  [...pages].forEach((b,i)=>b.onclick=()=>go(i));
  get(".ink-diary").onclick=()=>open.calendar(index);
  get(".ink-map").onclick=()=>open.atlas(index,city(index));
  get(".ink-back").onclick=open.covers;
  const modal=get("dialog");
  get(".ink-picture").onclick=()=>{
    stop();get("dialog img").src=cover(index);get("dialog img").alt=stages[index][2]+" · AI 创作";
    modal.showModal();
  };
  get("dialog button").onclick=()=>modal.close();
  modal.onkeydown=e=>{if (e.key==="Escape") e.stopPropagation();};
  root.onscroll=()=>{render();if (!playing) stop();};
  root.onwheel=root.ontouchstart=root.onpointerdown=e=>{if (!e.target.closest(".ink-auto")) stop();};
  root.onkeydown=e=>{
    if (modal.open) return;
    if (["ArrowRight","ArrowLeft"].includes(e.key)) {
      e.preventDefault();go(index+(e.key==="ArrowRight"?1:-1));
    } else if (["ArrowUp","ArrowDown","PageDown","PageUp","Home","End"].includes(e.key)) stop();
  };
  const resize=()=>{
    root.style.height=get(".ink-page").offsetHeight+"px";
    render();
  };
  const observer=new ResizeObserver(resize);
  const teardown=new MutationObserver(()=>{
    if (panel.hidden || !root.isConnected) {
      stop();clearTimeout(idle);observer.disconnect();teardown.disconnect();
      document.removeEventListener("visibilitychange",stop);
      if (modal.open) modal.close();
    }
  });
  document.addEventListener("visibilitychange",stop);
  teardown.observe(panel,{attributes:true,attributeFilter:["hidden"]});
  teardown.observe(root.parentElement,{childList:true});
  observer.observe(get(".ink-page"));
  update(initial);resize();root.scrollTop=initial*step;render();
  root.focus({preventScroll:true});
}
