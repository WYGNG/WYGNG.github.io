// Decorations live inside each cross-fading layer so their season stays in sync.
function paintLakeside(layer, season) {
  const [shape, light, shade] = [
    ["flower", "#ffcfcb", "#d97886"],
    ["leaf", "#89a733", "#345525"],
    ["maple", "#ed6321", "#a0210c"],
    ["flower", "#e44039", "#992434"]
  ][season];
  const twig = (x, y, scale, delay) => {
    const leaves = [[0,12,140], [2,21,12], [-6,36,110], [-8,53,24], [-19,68,148], [-23,76,48]];
    return `<g transform="translate(${x} ${y}) scale(${scale})">
      <g class="twig" style="animation-delay:-${delay}s">
        <path fill="none" stroke="#493020" stroke-width="1.8" d="M0 0Q6 44-23 76"/>
        ${leaves.map(([u,v,a],i) => `<use href="assets/lakeside.svg#${shape}"
          transform="translate(${u} ${v}) rotate(${a}) scale(${.65+i*.05})"
          color="${i%2 ? light : shade}"/>`).join("")}
      </g></g>`;
  };
  const birds = [[0,25,.7],[44,3,1],[98,15,.55]].map(([x,y,s],i) =>
    `<g transform="translate(${x} ${y}) scale(${s})" style="--beat:${1.8+i*.4}s">
      <g transform="scale(-1 1)"><use class="wing" href="assets/lakeside.svg#wing"/></g>
      <use class="wing" href="assets/lakeside.svg#wing"/>
      <path d="M-6 0Q0-3 5 1L-4 4L-2 2Z"/>
    </g>`).join("");
  layer.innerHTML = `
    <svg class="bough" viewBox="0 0 350 140">
      <path fill="#332623" d="M340-9Q236 28 171 27L104 49L22 51L100 45L166 21Q241 18 289-9Z"/>
      ${twig(55,49,.6,2)}${twig(104,46,1,4)}${twig(163,25,.7,0)}
      ${twig(210,23,1.13,1)}${twig(254,17,.75,5)}${twig(297,6,1.2,3)}
    </svg>
    <svg class="flock" viewBox="-24 -15 145 60" fill="#202721">${birds}</svg>
    <svg class="ferry" viewBox="-20 -44 185 72">
      <g transform="translate(5 6)" stroke="#fff5c8" stroke-width="1" fill="none">
        <ellipse class="wake" rx="18" ry="3"/>
        <ellipse class="wake" rx="18" ry="3" style="animation-delay:-1.7s"/>
      </g>
      <use href="assets/lakeside.svg#skiff"/>
      <use href="assets/lakeside.svg#skiff" transform="translate(4 4) scale(1 -.53)" opacity=".32"/>
    </svg>`;
  if (typeof animateLandscape==="function") animateLandscape(layer,season);
}
