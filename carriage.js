// Side-window landscape. Foreground distance, trackside poles and distant
// hills advance at different rates; seeking always reproduces the same view.
export function carriage(canvas,refresh) {
  const c=canvas.getContext("2d");
  const away=new Image();
  away.onload=()=>{ if (canvas.isConnected && !canvas.hidden) refresh(); };
  away.src="assets/scroll-away.webp";
  const {sin,cos,PI}=Math;
  const mod=(x,n)=>(x%n+n)%n;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function gradient(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function line(points,color,width) {
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function tree(x,y,h,seed) {
    c.save();c.translate(x,y);c.scale(h/100,h/100);
    const yellow=seed%4===1;
    line([[0,0],[2,-54],[-2,-80]],"#433b29",4);
    for(let i=0;i<19;i++) {
      const u=i/19,dx=sin(12*i+seed)*24*(1-u*.7),dy=-42-u*48;
      line([[1,dy+17],[dx,dy]],"#483b26",2);
      c.fillStyle=(yellow?["#96512b","#cf7229","#f3b241","#ffcf61"]:["#0c3933","#205245","#45704d","#769051"])[(i*3+seed)%4];
      c.beginPath();c.ellipse(dx,dy,12+4*cos(i),11+5*sin(i),i,0,2*PI);c.fill();
      for(let j=0;j<9;j++) box(dx+sin(j*i)*12,dy+cos(j*3)*10,3,2,"#f8d46d70");
    }
    c.restore();
  }
  function village(x,y,seed) {
    c.save();c.translate(x,y);
    for(let i=0;i<5;i++) {
      const a=i*38-30,b=-33+cos(seed*i)*12;
      box(a,b,45,46,gradient(b,42,"#c2ac87","#fff2cc"));
      box(a+34,b,11,44,"#87765f");
      for(let j=0;j<3;j++) box(a+5+10*j,b+7,5,10,"#263839");
      box(a+10,b+22,10,18,"#533b2c");
      line([[a-5,b],[a+13,b-10],[a+37,b-10],[a+49,b],[a-5,b]],"#223938",5);
      box(a,b-7,42,5,"#414c43");
      if (i===1) tree(a,b+42,62,seed+2);
    }
    c.restore();
  }
  function landscape(p,art,w,y) {
    const first=p<.47;
    const img=first?away:art;
    box(0,0,w,y,gradient(0,y,"#eed3a0","#ffe6b5","#96bdb3"));
    if (img.complete && img.naturalWidth) {
      const crop=Math.min(img.naturalWidth,img.naturalHeight*.73*w/y);
      const pan=first ? .995-.78*p/.47:.3+.7*(p-.47)/.53;
      c.drawImage(img,(img.naturalWidth-crop)*pan,0,crop,img.naturalHeight*.73,0,0,w,y);
    }
    for(let i=0;i<4;i++) {
      const x=w*.77+12*i-240*p,top=45+5*sin(i*2+p*7);
      const lift=5*sin(100*p+i);
      line([[x-6,top-lift],[x,top],[x+7,top-lift]],"#243633",1.7);
    }
  }
  return (route,p,train,art)=>{
    if (!c || !canvas.clientWidth) return;
    const w=400*canvas.clientWidth/canvas.clientHeight;
    const ratio=Math.min(2,devicePixelRatio);
    if (canvas.width!==Math.round(w*ratio) || canvas.height!==400*ratio) {
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(400*ratio);
    }
    c.setTransform(ratio,0,0,ratio,0,0);
    const trip=p*5000;
    landscape(route.reverse?1-p:p,art,w,257);
    const river=p>.18 && p<.43 || p>.71 && p<.82;
    box(0,253,w,147,river?gradient(253,115,"#96b5a2","#518e83","#246057"):
      gradient(253,88,"#abaf61","#dcb84f","#97a145"));
    if (river) {
      for(let i=0;i<168;i++) {
        const x=mod(i*91-trip*1.15,w);
        box(x,254+(i*41)%78,2+i%22,1,"#f9e8a389");
      }
    } else {
      for(let i=0;i<14;i++) {
        const x=mod(186*i-trip*1.25,w+530)-130;
        line([[x,255],[x-180,350]],"#73673089",3);
        box(0,265+i*i*.53,w,1,"#ffdf7a63");
      }
      for(let i=0;i<5;i++) {
        const x=mod(i*575+251-trip*1.32,2875)-258;
        if (x<w) village(x,260,i);
      }
    }
    for(let i=0;i<18;i++) {
      const x=mod(193*i+37*sin(i)-trip*2.37,193*18)-83;
      if (x<w+80 && (!river || i%4===1)) tree(x,320,74+44*cos(i*4),i);
    }
    box(0,313,w,87,gradient(313,87,"#547443","#325237","#122f2a"));
    for(let i=0;i<210;i++) {
      const x=mod(93*i-3.2*trip,w+50)-25;
      line([[x,311+i%28],[x+4,301+i%19]],i%3?"#436839":"#b19a4b",4);
    }
    if (train) {
      for(let i=0;i<4;i++) {
        const x=mod(i*520-4*trip,2080)-55;
        if (x>w+65) continue;
        box(x,0,9,337,"#354745");box(x+2,0,3,330,"#c6bda0");
        line([[x,82],[x+65,34],[x,34]],"#4c5048",4);
        box(x-5,118,19,9,"#c88d30");
      }
      line([[0,42],[w,46]],"#3f473d8a",1.5);
    }
    box(0,326,w,16,"#424e47");
    for(let x=mod(-trip*5,94);x<w;x+=94)box(x,298,7,36,"#4b544c");
    box(0,298,w,9,gradient(298,9,"#d3cfad","#767567","#35463f"));
    // Portal, interior lights and reflected window glass during the tunnel.
    const dark=Math.max(0,Math.min(1,(.056-Math.abs(p-.47))/.022));
    if (dark>0) {
      c.save();c.globalAlpha=dark;
      box(0,0,w,375,gradient(0,365,"#131a21","#332927","#0b1316"));
      for(let x=mod(-trip*3,225)-135;x<w;x+=225) box(x,108,112,6,"#ffdca0");
      c.restore();
    }
    const shine=c.createLinearGradient(0,0,w,143);
    [0,.12,.16,.17,.26,.51,.6,.74,.77,1].forEach((a,i)=>shine.addColorStop(a,["#0c293a3e","#fffcea11","#fff7d82a","#fffee60e","#fff8df28","#fffae400","#fff6dc2a","#fff9e110","#fff6e127","#11263830"][i]));
    box(0,0,w,361,shine);
    if (train) {
      box(0,350,w,50,gradient(350,50,"#ebdbb9","#8d775f","#3e4137"));
      const x=w*.78;
      box(x,288,43,74,gradient(288,74,"#cbb996","#fcf4da","#c8b296"));
      line([[x,301],[x+43,301]],"#2e655a",4);
      line([[x,349],[x+43,349]],"#2e655a",3);
      box(x-3,284,49,10,"#283f3a");
      box(x,281,43,6,"#52605a");
      box(x+15,313,13,20,"#a5492f");
      c.font="12px serif";c.fillStyle="#fff2d4";c.fillText("茶",x+15.5,328);
    } else {
      box(0,338,w,62,gradient(338,62,"#101f25","#3e5152","#13212a"));
      line([[0,369],[w*.7,369],[w,339]],"#bf935d",3);
      c.fillStyle="#16272b";c.beginPath();c.ellipse(w-72,288,62,40,-.12,0,2*PI);c.fill();
      c.fillStyle=gradient(256,66,"#c8ded9","#dfce96","#48605c","#254743");
      c.beginPath();c.ellipse(w-72,286,54,32,-.12,0,2*PI);c.fill();
      line([[w-65,323],[w-36,355]],"#16272b",16);
      line([[w-100,313],[w-45,291]],"#e1c46e",2);
    }
  };
}
