/* Orthographic line drawing. The local axes are shaft, depth and vertical. */
'use strict';
EIW.motor = function(){
  const fmt=n=>Number(n.toFixed(2));
  const xy=(x,y,z)=>[fmt(168+x+.76*y),fmt(177-.36*x+.38*y-z)];
  const point=(x,y,z)=>xy(x,y,z).join(',');
  const polar=(x,r,a)=>point(x,r*Math.cos(a),-r*Math.sin(a));
  const path=(d,other='')=>`<path d="${d}" ${other}/>`;
  const poly=(points,fill)=>path('M'+points.map(p=>point(...p)).join('L')+'Z',`fill="${fill}"`);
  const line=(a,b,attrs='')=>path(`M${point(...a)}L${point(...b)}`,attrs);
  const ink='#0b3049',side='#0c4055',top='#115268';
  function ring(x,r,fill='none',y=0,z=0,other=''){
    return `<circle transform="translate(${xy(x,y,z).join(' ')}) matrix(.76 .38 0 1 0 0)" r="${r}" fill="${fill}" ${other}/>`;
  }
  function box(x,y,z,w,d,h){
    const i=x+w,j=y+d,k=z+h;
    return poly([[x,y,z],[x,j,z],[x,j,k],[x,y,k]],ink)+poly([[x,j,z],[i,j,z],[i,j,k],[x,j,k]],side)+poly([[x,y,k],[x,j,k],[i,j,k],[i,y,k]],top);
  }
  const a=-Math.PI/2-Math.atan(.38+.36*.76),b=a+Math.PI;
  function tube(x,w,r,base=side){
    return ring(x+w,r,base)+path(`M${polar(x,r,a)}L${polar(x+w,r,a)}L${polar(x+w,r,b)}L${polar(x,r,b)}Z`,`fill="${base}" stroke="none"`)+
      [a,b].map(t=>path(`M${polar(x,r,t)}L${polar(x+w,r,t)}`)).join('')+ring(x,r,ink);
  }
  function repeat(n,fn){return Array.from({length:n},(_,i)=>fn(i)).join('')}
  function bolt(x,y,z){const c=xy(x,y,z);return `<ellipse cx="${c[0]}" cy="${c[1]}" rx="5" ry="2.4" fill="${ink}"/>`}
  let g=box(26,-83,-86,137,31,10)+box(26,52,-86,137,31,10);
  for(const x of [42,148]) g+=box(x-8,22,-76,16,50,31)+bolt(x,77,-76);
  g+=tube(174,23,72)+tube(160,24,77)+tube(156,5,78);
  g+=repeat(17,i=>{
    const t=a+.13+i*.16;
    return path(`M${polar(165,77,t)}L${polar(178,77,t)}`,'stroke-width="2"');
  });
  g+=tube(24,131,70);
  g+=repeat(22,i=>{
    const t=a+.04+i*.143;
    return path(`M${polar(26,70,t)}L${polar(26,79,t)}L${polar(152,79,t)}L${polar(152,70,t)}Z`,`fill="${side}"`);
  });
  g+=box(67,79,-6,54,2,26);
  for(let j=0;j<4;j++) g+=line([72,81,14-5*j],[j===0?115:106,81,14-5*j],'stroke-width=".7"');
  g+=box(56,-33,66,74,65,10)+box(59,-31,76,68,61,23)+box(55,-35,99,76,69,5);
  for(const x of [62,124]) for(const y of [-27,26]) g+=bolt(x,y,104);
  g+=ring(59,8,ink,12,87)+ring(51,8,side,12,87)+ring(51,5,ink,12,87);
  g+=tube(16,9,79)+tube(11,5,77)+ring(11,70)+tube(0,11,66)+ring(0,62)+ring(0,54);
  g+=repeat(8,i=>{
    const t=i*Math.PI/4+.2, y=70*Math.cos(t),z=-70*Math.sin(t);
    return ring(5,5,ink,y,z)+ring(5,2,side,y,z)+path(`M${polar(0,53,t)}L${polar(-6,31,t)}L${polar(-6,31,t+.12)}L${polar(0,53,t+.065)}Z`,`fill="${side}"`);
  });
  g+=tube(-8,8,32)+ring(-8,27)+tube(-15,7,22)+tube(-76,61,14)+ring(-76,11)+ring(-76,4,ink);
  g+=box(-69,-3,13,41,6,3);
  return `<svg viewBox="0 0 505 315" class="motor" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <g opacity=".42" stroke-width=".8">
      <path d="M4 236 493 60M135 161 465 326M80 133 400 18M96 273 426 154M201 292 488 189M166 69V301M340 8V234" stroke-dasharray="10 4 2 4"/>
      <path d="M102 102 40 71M89 230 40 206M48 75V210m-3-129 3-6 3 9m-6 117 3 9 3-6M204 275v32m147-87v35m-147 44 147-53m-139 46-8 7 8 1m132-47 7-7-10-1"/>
      <path d="M322 50 374 19h71m-4 80 24 12h35M150 89 117 46H65M306 198l92 46h60"/>
      <circle cx="322" cy="50" r="3"/><circle cx="150" cy="89" r="3"/><circle cx="306" cy="198" r="3"/>
      <path d="M80 57v10m-5-5h10M440 185v12m-6-6h12M383 288v10m-5-5h10M57 264v8m-4-4h8"/>
    </g>
    <g>${g}</g>
    <path d="M34 225 125 192M371 104l105-38" stroke-dasharray="10 4 2 4" opacity=".65"/>
  </svg>`;
};
