// The moving vehicles, bridge and birds are drawn over an unmodified landscape.
// Each journey spans the same 1000-unit stage so it can resize without a restart.
export function drawScroll(svg) {
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
  svg.innerHTML=`
    <defs>
      <linearGradient id="pier" x2="1" y2="0">
        <stop stop-color="#174041"/><stop offset=".5" stop-color="#446666"/>
        <stop offset=".55" stop-color="#a49a72"/><stop offset="1" stop-color="#ebcc8d"/>
      </linearGradient>
      <linearGradient id="carPaint" x2="0" y2="1">
        <stop stop-color="#fff0b4"/><stop offset=".18" stop-color="#ec653b"/><stop offset=".6" stop-color="#c63023"/>
        <stop offset=".88" stop-color="#7f190f"/><stop offset="1" stop-color="#481c19"/>
      </linearGradient>
      <linearGradient id="carriage" x2="0" y2="1">
        <stop stop-color="#fff3cf"/><stop offset=".26" stop-color="white"/><stop offset=".7" stop-color="#fdf0cf"/>
        <stop offset="1" stop-color="#81a09f"/>
      </linearGradient>
      <radialGradient id="beam">
        <stop stop-color="#fff9ba" stop-opacity=".9"/><stop offset="1" stop-color="#ffd484" stop-opacity="0"/>
      </radialGradient>
      <g id="wheel">
        <circle r="5.4" fill="#102426" stroke="#684c39"/>
        <circle r="3.5" fill="#ece0c6" stroke="#171c20"/>
        <path d="M-3 0H3M0-3V3" stroke="#506567" stroke-width="1.5"/>
        <circle r="1.3" fill="#283f3e"/>
      </g>
      <g id="coach">
        <rect x="-63" y="-19" width="62" height="17" rx="2" stroke="#17383b" fill="url(#carriage)"/>
        <path d="M-63-9H-1" stroke="#173838" stroke-width="7"/>
        ${repeat(7,i=>`<rect x="${-54+i*7}" y="-12" width="5" height="3.6" rx=".7" fill="#759d98"/>`)}
        <path d="M-63-5H-1" stroke="#bd341e" stroke-width="2"/>
        <path d="M-62-1H-3" stroke="#112e33" stroke-width="3"/>
        <path d="M-60-16H-56V-3H-60Z" stroke="#506567" fill="#cdd8c9"/>
      </g>
      <g id="arch">
        <path d="M0 327H100V354Q87 330 50 331Q13 330 0 354Z" fill="#1a434371"/>
        <path d="M0 354C15 321 85 321 100 354" fill="none" stroke="#174345" stroke-width="6"/>
        <path d="M0 353C15 320 85 320 100 353" stroke="#c3ab77" stroke-width="1.7" fill="none"/>
        <path d="M-6 329H6L4 367H-4Z" fill="url(#pier)" stroke="#234443"/>
        <path d="M-9 363H9L11 369H-11Z" fill="#173637"/>
      </g>
    </defs>
    <g id="homeBirds">${repeat(5,i=>`<path transform="translate(${i*19} ${[8,0,-5,2,12][i]}) scale(${.6+i*.05})" fill="#303b32"/>`)}</g>
    <g id="homeGlints" stroke-linecap="round" stroke="#ffe3a0">
      ${repeat(44,i=>`<path d="M${(i*61)%900+50} ${279+(i*17)%32}h${i%11+3}"/>`)}
    </g>
    ${repeat(11,i=>`<use href="#arch" x="${i*100}"/>`)}
    <path d="M0 321H1000" stroke="#103b3c" stroke-width="12"/>
    <path d="M0 318H1000M0 326H1000" stroke="#be995b" stroke-width="1.5"/>
    <path d="M0 311H1000" stroke="#655e49" stroke-width="4" stroke-dasharray="2 10"/>
    <path d="M0 309H1000M0 314H1000" stroke="#ffe0a1" stroke-width="1.5"/>
    <path id="homeTrail" d="M0 319H1000" stroke="#ffcf64" stroke-width="3" pathLength="1"/>
    <g id="homeVehicle">
      <g id="homeCar">
        <ellipse cx="0" cy="0" rx="34" ry="2.5" fill="#0d2526" opacity=".48"/>
        <path d="M-31-16L-26-20Q-23-25-18-25L-3-25Q3-25 14-16L27-14Q33-12 32-4L26-3H-26L-32-5Z" fill="url(#carPaint)" stroke="#5e211a" stroke-width="1.3"/>
        <path d="M-22-17Q-21-23-17-23H-6V-17ZM-4-23H-2Q2-23 10-17H-4Z" fill="#162e37" stroke="#f4bf88" stroke-width=".9"/>
        <path d="M-18-22H-11L-16-18H-21ZM-3-22H-1L4-18H-3" fill="#659092"/>
        <path d="M-27-14Q9-13 25-14" fill="none" stroke="#ff9462"/>
        <path d="M-9-11H-6M-13-5H13" stroke="#f3d2a0" stroke-width="1.3"/>
        <path d="M26-13L31-11L31-9H27Z" fill="#fffbbb"/>
        <path d="M-31-14L-26-13V-10H-31Z" fill="#ff9364"/>
        <ellipse cx="34" cy="-9" rx="11" ry="6" fill="url(#beam)"/>
        <g class="tyre" transform="translate(-20 -5)"><use href="#wheel"/></g>
        <g class="tyre" transform="translate(20 -5)"><use href="#wheel"/></g>
      </g>
      <g id="homeTrain" visibility="hidden">
        <use href="#coach" x="-53"/><use href="#coach" x="11"/>
        <path d="M12-19H39Q57-19 73-6Q75-2 66-2H12Z" stroke="#17383b" fill="url(#carriage)"/>
        <path d="M12-14H38Q52-16 64-10L58-8H12Z" fill="#12343d"/>
        <path d="M17-11H39" stroke="#7dafa7" stroke-width="3" stroke-dasharray="5 2"/>
        <path d="M12-5H45L70-7L46-3H12Z" fill="#bd341e"/>
        <path d="M12-1H59" stroke="#143137" stroke-width="3"/>
        <ellipse cx="71" cy="-5" rx="9" ry="5" fill="url(#beam)"/>
      </g>
    </g>`;
  const vehicle=svg.querySelector("#homeVehicle");
  const car=svg.querySelector("#homeCar"),train=svg.querySelector("#homeTrain");
  const wheels=svg.querySelectorAll(".tyre use");
  const birds=svg.querySelector("#homeBirds");
  const trail=svg.querySelector("#homeTrail");
  const glints=svg.querySelector("#homeGlints").children;
  return function render(p,onTrain) {
    const x=64+872*p;
    const scale=Math.min(1.6,Math.max(1,760/svg.clientWidth));
    vehicle.setAttribute("transform",`translate(${x} 314) scale(${scale})`);
    car.setAttribute("visibility",onTrain?"hidden":"visible");
    train.setAttribute("visibility",onTrain?"visible":"hidden");
    wheels.forEach(wheel=>wheel.setAttribute("transform",`rotate(${x*10/scale})`));
    trail.setAttribute("stroke-dasharray",x/1000+" 1");
    birds.setAttribute("transform",`translate(${669-330*p} ${82+11*Math.sin(p*10)})`);
    [...birds.children].forEach((wing,i)=>{
      const lift=5*Math.sin(105*p+i*.7);
      wing.setAttribute("d",`M-10 ${lift-2}Q-4 -4 0 0Q5 -4 10 ${lift-2}Q6 -2 0 2Q-5 -2 -10 ${lift-2}`);
    });
    for(let i=0;i<glints.length;i++) glints[i].setAttribute("opacity",.36+.34*Math.sin(p*80+i*31));
  };
}
