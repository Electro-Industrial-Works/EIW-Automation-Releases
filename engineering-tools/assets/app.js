'use strict';
(() => {
const {catalog,groups,local,icon,defaults,run,choices,shown,formatBase}=EIW;
const $=id=>document.getElementById(id), root=$('app');
const params=new URLSearchParams(location.search);
const tool=catalog.find(t=>t.id===document.body.dataset.id);
const base=tool?'../':'./';
const keys=['bolt','chip','plc','gear'];
function read(key){try{return localStorage.getItem('eiw-et1-'+key)}catch{return null}}
function save(key,value){try{localStorage.setItem('eiw-et1-'+key,value)}catch{}}
let lang=(params.get('lang')||read('lang'))==='en'?'en':'vi';
const tr=s=>local(s,lang);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const href=t=>base+(t?t.id.toLowerCase()+'/':'')+'index.html?lang='+lang;
function toolGuide(group){
  if(group!==0&&group!==1)return '';
  const series=group===1?'ELECTRONICS':'INDUSTRIAL';
  const title=group===1?tr('Thực hành Điện tử|Electronics guide'):tr('Thực hành Điện công nghiệp|Industrial electrical guide');
  const links=[lang,lang==='vi'?'en':'vi'].map(l=>{
    const file='EIW-'+series+'-'+l.toUpperCase()+'.pdf';
    return `<a href="${base}docs/${file}" download="${file}" type="application/pdf" hreflang="${l}" aria-label="${title} · PDF ${l.toUpperCase()}">PDF ${l.toUpperCase()}</a>`;
  }).join('');
  return `<div class="et-guide"><strong>${icon('book')}${title}</strong><span>${links}</span></div>`;
}
let query='', group=-1, favorites=false, view=read('view')==='list'?'list':'grid';
const saved=new Set((read('saved')||'').split(',').filter(k=>catalog.some(t=>t.id===k)));
let state=tool?defaults(tool):null;
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim();
const haystack=catalog.map(t=>normalize([t.id,t.title,t.desc,t.keywords,groups[t.group],t.fields.map(f=>f.label).join(' ')].join(' ')));
function render(){
  document.documentElement.lang=lang;
  document.title=(tool?tr(tool.title)+' · ':'')+'EIW Engineering Tools';
  root.innerHTML=`<header><div class="wrap bar">
    <a href="${href()}" class="brand"><img src="${base}assets/mark.svg" width="42" height="42" alt=""><span><b>EIW</b> Engineering Tools</span></a>
    <nav><a class="eiw-home" href="https://electro-industrial-works.github.io/EIW-Automation-Releases/${lang==='en'?'en/':''}"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9"/></svg>${tr('Trang chủ|Home')}</a>
      ${tool?`<a class="nav" aria-label="${tr('Danh mục|Catalog')}" href="${href()}">${icon('grid')}<span>${tr('Danh mục|Catalog')}</span></a>`:
      `<button class="nav" id="saved" aria-label="${tr('Đã lưu|Saved')}">${icon('star')}<span>${tr('Đã lưu|Saved')}</span><b id="total"></b></button>`}
      <div class="lang">${icon('globe')}${['vi','en'].map(l=>`<button lang="${l}" data-lang="${l}" aria-pressed="${l===lang}">${l.toUpperCase()}</button>`).join('')}</div>
    </nav></div></header>
    <main class="wrap" id="main"></main>
    <footer class="wrap"><span>EIW Engineering Tools <b>V1.0</b></span><span id="offline">${tr('Tính toán trên thiết bị|On-device calculations')}</span></footer>`;
  if($('eiw-return')) $('eiw-return').hidden=true;
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{
    lang=b.dataset.lang;
    save('lang',lang);
    try{const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url)}catch{}
    render();
    document.querySelector('[data-lang="'+lang+'"]').focus({preventScroll:true});
  });
  if(tool) detail(); else home();
  offlineNotice();
}
function home(){
  $('main').innerHTML=`<section class="hero">
    <div class="intro"><h1>${tr('Công cụ tính toán kỹ thuật|Engineering calculators')}</h1>
    <p>${catalog.length} ${tr('công cụ miễn phí cho điện, điện tử, tự động hóa và cơ khí.|free tools for electrical, electronics, automation and mechanics.')}</p>
    <div class="search">${icon('search')}<input id="search" type="search" autocomplete="off" value="${esc(query)}" placeholder="${tr('Tìm theo tên, chức năng hoặc mã...|Search by name, function or ID...')}" aria-label="${tr('Tìm công cụ|Search tools')}">
    <kbd id="short">/</kbd><button id="clear" aria-label="${tr('Xóa tìm kiếm|Clear search')}">${icon('clear')}</button></div></div>
    ${EIW.motor()}</section>
    <div class="filters" role="group" aria-label="${tr('Nhóm công cụ|Categories')}">
      ${['Tất cả|All',...groups].map((label,i)=>`<button data-group="${i-1}">${icon(i?keys[i-1]:'grid')}${tr(label)}</button>`).join('')}
    </div>
    <div id="catalog" aria-live="polite"></div>`;
  $('search').oninput=e=>{query=e.target.value;cards()};
  $('clear').onclick=()=>{query=$('search').value='';cards();$('search').focus()};
  $('saved').onclick=()=>{favorites=!favorites;group=-1;cards()};
  document.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{group=Number(b.dataset.group);favorites=false;cards()});
  cards();
}
function cards(){
  const words=normalize(query).split(' ');
  $('clear').hidden=!query;
  $('short').hidden=!!query;
  $('total').textContent=saved.size||'';
  $('saved').setAttribute('aria-pressed',favorites);
  document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',!favorites&&group===Number(b.dataset.group)));
  const matches=catalog.filter((t,i)=>(group===-1||t.group===group)&&(!favorites||saved.has(t.id))&&words.every(w=>haystack[i].includes(w)));
  const toggle=`<div class="switch">${['grid','list'].map((v,i)=>`<button data-view="${v}" aria-pressed="${view===v}" aria-label="${tr(i?'Dạng danh sách|List view':'Dạng lưới|Grid view')}">${icon(v)}</button>`).join('')}</div>`;
  const caption=favorites?tr('Công cụ đã lưu|Saved tools'):tr('Kết quả tìm kiếm|Search results');
  const searching=favorites||!!query.trim();
  let html=searching?`<div class="heading"><h2>${caption}</h2><span class="count">${matches.length}</span>${toggle}</div>`:'';
  let first=!searching;
  groups.forEach((name,i)=>{
    const groupTools=matches.filter(t=>t.group===i);
    if(!groupTools.length)return;
    html+=`<section class="category g${i}"><div class="heading"><h2>${tr(name)}</h2><span class="count">${groupTools.length}</span>${first?toggle:''}</div>
    ${toolGuide(i)}
      <div class="tools ${view}">${groupTools.map(t=>{
        const label=tr(saved.has(t.id)?'Bỏ lưu|Unsave':'Lưu công cụ|Save tool')+' '+t.id;
        return `<article class="card"><a href="${href(t)}"><div class="tile">${icon(t.id)}</div><span class="id">${t.id}</span>
          <h3>${tr(t.title)}</h3><p>${tr(t.desc)}</p><span class="go">${icon('arrow')}</span></a>
          <button data-save="${t.id}" aria-pressed="${saved.has(t.id)}" aria-label="${label}" title="${label}">${icon('star')}</button></article>`;
      }).join('')}</div></section>`;
    first=false;
  });
  if(!matches.length) html+=`<div class="empty">${icon(favorites?'star':'search')}<h3>${tr(favorites&&!saved.size?'Chọn ngôi sao trên thẻ để lưu công cụ.|Select the star on a card to save a tool.':'Không tìm thấy công cụ phù hợp.|No matching tools.')}</h3><button id="all">${tr('Xem tất cả công cụ|Show all tools')}</button></div>`;
  $('catalog').innerHTML=html;
  if($('all')) $('all').onclick=()=>{group=-1;query='';favorites=false;home()};
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;save('view',view);cards()});
  document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.save;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    save('saved',[...saved].join(','));cards();
    document.querySelector('[data-save="'+id+'"]')?.focus({preventScroll:true});
  });
}
document.addEventListener('keydown',e=>{
  if(!tool&&e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target!==$('search')){e.preventDefault();$('search').focus()}
});
const colors=['#202733','#824521','#d83332','#f38523','#facd24','#03845c','#2170cc','#883bac','#818895','#fefefe','#c7a04a','#b9c1c5'];
function diagram(res){
  if(tool.id==='ET06'){
    const bands=['a','b',...(state.bands==='5'?['c']:[]),'mult','tol'];
    return `<svg viewBox="0 0 340 78" class="diagram" aria-hidden="true">
      <path d="M10 39h320" stroke="#93a6b8" stroke-width="6"/>
      <rect x="57" y="14" rx="15" width="226" height="50" fill="#e9cb9c" stroke="#b89059"/>
      ${bands.map((name,i)=>`<rect x="${name==='tol'?247:80+i*36}" y="14" width="17" height="50" fill="${colors[state[name]]}"/>`).join('')}</svg>`;
  }
  if(res.duty!==undefined){
    const w=140*res.duty;
    return `<svg viewBox="0 0 340 77" class="diagram" aria-hidden="true" fill="none" stroke="currentColor">
      <path d="M30 15H310M30 58H310M30 10V65M170 10V65M310 10V65" opacity=".26" stroke-dasharray="4 3"/>
      <path d="${w===0?'M30 58H310':w===140?'M30 15H310':`M30 58V15h${w}V58H170V15h${w}V58H310`}" stroke-width="2.5"/></svg>`;
  }
  if(tool.id==='ET11'&&state.mode==='mono'){
    return `<svg class="diagram" viewBox="0 0 340 126" role="img" aria-label="${tr('Xung kích và xung ra|Trigger and output pulse')}" fill="none" stroke="currentColor">
      <path d="M106 12V113M258 54V113" opacity=".4" stroke-dasharray="4 3"/>
      <path d="M65 20H106V45H132V20H320M65 98H106V66H258V98H320" stroke-width="2.5"/>
      <g fill="currentColor" stroke="none" font-size="14" font-weight="600">
        <text x="5" y="36">TRIG</text><text x="5" y="87">OUT</text>
        <text x="182" y="89" text-anchor="middle">${print(res.rows[0][1])} ms</text>
      </g>
    </svg>`;
  }
  if(tool.id==='ET10')return rcCurve();
  return '';
}
// Draw only validated values. Numerical outputs come directly from the calculator.
const hasCircuit=['ET07','ET08','ET09','ET10','ET11'].includes(tool?.id);
let charging=true;
function componentCircuit(res){
  const path=d=>'<path d="'+d+'"/>';
  const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.6" class="junction"/>';
  const text=(x,y,label,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+esc(label)+'</text>';
  const ground=(x,y)=>path('M'+x+' '+y+'v8m-15 0h30m-24 6h18m-12 6h6');
  const part=(x,y,vertical,capacitor=false)=>'<g class="component" transform="translate('+x+' '+y+') rotate('+(vertical?90:0)+')">'+
    (capacitor?path('M-22 0H-5M5 0H22M-5 -16V16M5 -16V16'):'<rect x="-22" y="-8" width="44" height="16"/>')+'</g>';
  const number=id=>EIW.parse(state[id],tool.fields.find(f=>f.id===id));
  const fmt=(id,unit)=>print(number(id))+' '+unit;
  const out=i=>print(res.rows[i][1])+' '+res.rows[i][2];
  const source=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="20"/>'+path('M'+x+' '+(y-13)+'v10m-5 -5h10m-10 16h10');
  let title,drawing,parts,help,buttons='',width=400,height=210;
  if(tool.id==='ET07'){
    const parallel=state.mode==='parallel', cap=state.kind==='c', sym=cap?'C':'R';
    const items=state.list.split(';').map(v=>EIW.parse(v,EIW.pos('list')));
    const step=Math.max(112,Math.ceil(336/items.length),...items.map(v=>10*(print(v).length+state.unit.length+1)+16));
    width=step*items.length+64;
    height=parallel?174:132;
    title=tr(parallel?'Song song|Parallel':'Nối tiếp|Series');
    drawing=parallel?path('M32 47H'+(width-32)+'M32 129H'+(width-32))+dot(32,47)+dot(32,129)+text(15,52,'A')+text(15,134,'B'):
      dot(32,65)+dot(width-32,65)+text(15,70,'A')+text(width-15,70,'B');
    items.forEach((value,i)=>{
      const x=32+(i+.5)*step;
      drawing+=text(x,25,sym+(i+1))+text(x,height-15,print(value)+' '+state.unit);
      if(parallel)drawing+=path('M'+x+' 47v19m0 44v19')+dot(x,47)+dot(x,129)+part(x,88,true,cap);
      else drawing+=path('M'+(x-step/2)+' 65H'+(x-22)+'M'+(x+22)+' 65H'+(x+step/2))+part(x,65,false,cap);
    });
    const sum=cap===parallel;
    parts=[sym+' ('+tr('tương đương|equivalent')+') = '+out(0),items.length+' '+tr(cap?'tụ điện|capacitors':'điện trở|resistors')];
    help=tr(parallel?'Mỗi nhánh nối giữa hai điểm A và B nên có cùng điện áp. |All branches share the voltage between A and B. ':'Các linh kiện nối liền thành một đường từ A đến B. |The components form a single path from A to B. ')+
      tr(sum?'Cộng trực tiếp các giá trị.|Add the values directly.':'Lấy nghịch đảo của tổng các nghịch đảo.|Take the reciprocal of the sum of the reciprocals.');
  }else if(tool.id==='ET08'){
    const load=state.mode==='load';
    title=tr(load?'Có tải|Loaded':'Không tải|Unloaded');
    drawing=source(54,108)+text(78,67,'Uᵢ')+path('M54 88V19H182V36M182 80V109H364M182 109V120M182 164V181H54V128')+
      part(182,58,true)+text(206,63,'R₁','start')+part(182,142,true)+text(206,147,'R₂','start')+
      dot(182,109)+dot(182,181)+ground(182,181)+dot(364,109)+text(355,95,'Uₒ');
    if(load)drawing+=path('M295 109V120M295 164V181H182')+part(295,142,true)+dot(295,109)+text(318,147,'Rʟ','start');
    parts=['Uᵢ = '+fmt('v','V'),'R₁ = '+fmt('r1','kΩ'),'R₂ = '+fmt('r2','kΩ')];
    if(load)parts.push('Rʟ = '+fmt('rl','kΩ'));
    parts.push('Uₒ = '+out(0));
    help=tr(load?'Tải Rʟ mắc song song với R₂. Điện trở tương đương của nhánh dưới giảm nên điện áp ra giảm.|Rʟ is in parallel with R₂. This lowers the resistance of the bottom branch and reduces the output voltage.':'Đo điện áp ra giữa điểm nối R₁, R₂ và mass. Khi không tải, dòng qua hai điện trở bằng nhau.|Measure the output from the R₁–R₂ junction to ground. With no load, both resistors carry the same current.');
  }else if(tool.id==='ET09'){
    const n=number('count');
    title=tr('Chuỗi LED|LED string');
    height=178;
    drawing=source(42,99)+path('M42 79V60H82M126 60H150M344 60H367V144H42V119')+part(104,60,false)+text(104,36,'R')+
      text(42,48,'U')+ground(196,144)+dot(196,144)+path('M88 100h38m-7 -5 7 5-7 5')+text(105,121,'I');
    const leds=n===1?[245]:n===3?[174,247,320]:[186,306];
    let last=150;
    leds.forEach((x,i)=>{
      if(i&&n>3)drawing+=path('M'+last+' 60H220M272 60H'+(x-12))+text(246,63,'⋯');
      else drawing+=path('M'+last+' 60H'+(x-12));
      drawing+='<g transform="translate('+x+' 60)"><path class="component" d="M-12 -13V13L11 0Z"/>'+
        path('M11 -14V14')+'<path stroke="#b66b09" d="M-4 -18l12 -12m-7 0h7v7M8 -13l12 -12m-7 0h7v7"/></g>'+
        text(x,96,'LED '+(i===leds.length-1?n:i+1));
      last=x+11;
    });
    drawing+=path('M'+last+' 60H344');
    parts=['U = '+fmt('v','V'),n+' × '+fmt('vf','V'),'R (E12) = '+out(1),'I (E12) = '+out(2)];
    help=tr('Điện trở R hạn dòng cho cả chuỗi. Vạch đứng trên mỗi ký hiệu LED đánh dấu cực K (catốt), hướng về cực âm nguồn.|R limits the current through the string. The bar on each diode symbol marks the cathode (K), facing the negative supply terminal.');
    if(n>3)help+=' '+tr('Dấu ⋯ thay cho các LED ở giữa.|The dots stand for the intervening LEDs.');
  }else{
    title='RC';
    buttons='<div class="rc-switch">'+['Nạp|Charge','Xả|Discharge'].map((name,i)=>'<button type="button" data-charge="'+(1-i)+'" aria-pressed="'+(charging===!i)+'">'+tr(name)+'</button>').join('')+'</div>';
    drawing=source(46,104)+text(68,64,'U')+path('M46 84V32H121M46 124V175H288M121 119V175M172 76H208M252 76H354M288 76V106M288 150V175')+
      part(230,76,false)+part(288,128,true,true)+text(230,54,'R')+text(319,133,'C')+ground(121,175)+text(354,60,'Uc')+
      dot(288,76)+dot(354,76)+dot(121,175)+dot(121,32)+dot(121,119)+dot(172,76)+
      '<path stroke="#007968" stroke-width="4" d="M172 76L121 '+(charging?32:119)+'"/>';
    parts=['R = '+fmt('r','kΩ'),'C = '+fmt('c','µF'),'τ = '+out(0)];
    help=tr(charging?'Tụ ban đầu chưa tích điện. Khi nối với nguồn qua R, điện áp trên tụ đạt khoảng 63,2% điện áp nguồn sau một τ.|The capacitor starts uncharged. After one τ through R, it reaches about 63.2% of the supply voltage.':'Nguồn được tách ra. Tụ xả qua R xuống mass. Sau một τ, điện áp trên tụ còn khoảng 36,8% giá trị ban đầu.|The source is disconnected. C discharges through R to ground. After one τ the voltage is about 36.8% of its initial value.');
  }
  const heading=tr('Sơ đồ nguyên lý|Circuit diagram')+' · '+title;
  return '<h2>'+icon(tool.id)+heading+'</h2>'+buttons+
    '<div class="circuit-scroll" '+(width>400?'tabindex="0"':'')+'><svg class="wiring" role="img" aria-label="'+esc(tr(tool.title)+' · '+heading)+'" viewBox="0 0 '+width+' '+height+'" style="min-width:'+(width>400?width:0)+'px">'+drawing+'</svg></div>'+
    (width>400?'<small>'+tr('Cuộn ngang để xem toàn bộ mạch.|Scroll sideways to view the full circuit.')+'</small>':'')+
    '<div class="parts">'+parts.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><p>'+help+'</p>';
}
function rcCurve(){
  const y=t=>22+90*(charging?Math.exp(-t):1-Math.exp(-t));
  const points=Array.from({length:101},(_,i)=>(58+i*2.7)+','+y(i/20)).join(' ');
  return '<svg class="diagram" viewBox="0 0 350 144" role="img" aria-label="'+tr(charging?'Đường nạp tụ|Charging curve':'Đường xả tụ|Discharging curve')+'">'+
    '<path d="M58 16V112H334" stroke="currentColor" fill="none"/><path d="M58 22H328M112 22V112M58 '+y(1)+'H112" stroke="currentColor" stroke-dasharray="4 3" opacity=".5"/>'+
    '<polyline points="'+points+'" stroke="currentColor" fill="none" stroke-width="2.5"/><circle cx="112" cy="'+y(1)+'" r="4" fill="currentColor"/>'+
    '<g font-size="13" fill="currentColor" text-anchor="middle"><text x="29" y="26">100%</text><text x="29" y="'+(y(1)+4)+'">'+print(charging?63.2:36.8)+'%</text><text x="58" y="130">0</text><text x="112" y="130">τ</text><text x="328" y="130">5τ</text></g></svg>';
}
function timerCircuit(){
  const ast=state.mode==='ast';
  const label=tr(ast?'Đa hài|Astable':'Đơn ổn|Monostable');
  const text=tr(ast?
    'Chân 2 nối với chân 6. Tụ C nạp qua Rᴀ và Rʙ, rồi xả qua Rʙ về chân 7. Chân 3 phát xung liên tục.|Pins 2 and 6 share the timing node. C charges through Rᴀ and Rʙ and discharges through Rʙ to pin 7. Pin 3 produces a continuous pulse train.':
    'Một xung mức thấp ngắn ở chân 2 kích hoạt đầu ra. Tụ C nạp qua Rᴀ. Khi điện áp trên C đạt ⅔ VCC, chân 3 trở về mức thấp.|A short low pulse on pin 2 triggers the output. C charges through Rᴀ. When it reaches ⅔ VCC, pin 3 returns low.');
  const value=(key,unit)=>esc(print(EIW.parse(state[key],tool.fields.find(f=>f.id===key))))+' '+unit;
  return '<h2>'+icon('chip')+tr('Sơ đồ nguyên lý|Circuit diagram')+' · '+label+'</h2>'+`
  <svg viewBox="0 0 400 268" role="img" aria-label="NE555 · ${label}" xmlns="http://www.w3.org/2000/svg">
    <g fill="none" stroke="#22465b" stroke-width="2" stroke-linejoin="round">
      <path d="M55 25H340M55 25V41m0 36v21H161M206 25V62M263 25V62M55 150H161M55 150V177m-16 0h32m-32 8h32m-16 0v52H344M235 216V237M307 150H344V177m-16 0h32m-32 8h32m-16 0v52M218 237h34m-28 6h22m-16 6h10"/>
      <path d="M307 98H382m-7 -5 7 5-7 5" stroke="#007968"/>
      <rect x="48" y="41" width="14" height="36" stroke="#007968" fill="#dcf5ed"/>
      ${ast?'<path d="M55 98V108m0 32V150M116 150V193H161"/><rect x="48" y="108" width="14" height="32" stroke="#007968" fill="#dcf5ed"/>':'<path d="M55 98V150M84 193H161M85 172h12v9h13v-9h11" stroke="#22465b"/>'}
      <rect x="161" y="62" width="146" height="154" rx="8" fill="#102e47"/>
    </g>
    <g fill="#22465b">
      <circle cx="206" cy="25" r="3.4"/><circle cx="263" cy="25" r="3.4"/>
      <circle cx="55" cy="98" r="3.4"/><circle cx="55" cy="150" r="3.4"/><circle cx="235" cy="237" r="3.4"/>
      ${ast?'<circle cx="116" cy="150" r="3.4"/>':''}
    </g>
    <g font-size="14" font-weight="650" fill="#153951">
      <text x="55" y="17">+VCC</text><text x="255" y="253">GND</text>
      <text x="75" y="65">Rᴀ</text>${ast?'<text x="75" y="130">Rʙ</text>':'<text x="82" y="210">TRIG</text>'}
      <text x="22" y="186">C</text><text x="344" y="206" text-anchor="middle">10 nF</text>
      <text x="342" y="86" fill="#007968">OUT</text>
      <g fill="white" font-size="13"><text x="181" y="81">4 RST</text><text x="244" y="81">8 VCC</text>
        <text x="170" y="104">7 DIS</text><text x="258" y="104">3 OUT</text>
        <text x="170" y="155">6 THR</text><text x="255" y="155">5 CTRL</text>
        <text x="170" y="198">2 TRIG</text><text x="229" y="210">1 GND</text></g>
      <text x="234" y="131" text-anchor="middle" fill="#75f1d6" font-size="18">NE555</text>
    </g>
  </svg>
  <div class="parts"><span>Rᴀ = ${value('a','kΩ')}</span>${ast?'<span>Rʙ = '+value('b','kΩ')+'</span>':''}<span>C = ${value('c','µF')}</span></div>
  <p>${text}</p>`;
}
function detail(){
  $('main').innerHTML=`<div class="g${tool.group}">
    <div class="crumb"><a href="${href()}">${icon('back')}${tr('Tất cả công cụ|All tools')}</a>${icon('chevron')}${tr(groups[tool.group])}${icon('chevron')}<strong>${tool.id}</strong></div>
    <div class="title"><div class="tile">${icon(tool.id)}</div><div><h1>${tr(tool.title)}</h1><p>${tr(tool.desc)}</p></div></div>
    <div class="work"><section class="panel inputs">
      <div class="panelhead"><h2>${icon('sliders')}${tr('Thông số đầu vào|Inputs')}</h2>
      <button id="reset">${icon('reset')}${tr('Đặt lại|Reset')}</button></div>
      <div id="fields"></div>
      <div id="bits"></div>
      <div class="live">${icon('check')}${tr('Tự động tính khi thay đổi thông số|Results update as you type')}</div>
    </section>
    <div class="output">
      <section id="results" class="panel" aria-live="polite" aria-atomic="true"></section>
      <section class="note"><h2>${icon('info')}${tr('Điều kiện và giới hạn|Conditions & limits')}</h2><p>${tr(tool.limits)}</p></section>
    </div></div>
    ${toolGuide(tool.group)}
    <div class="panel learn">
      <section><h2>${icon('book')}${tr('Công thức|Formula')}</h2><div class="formula">${esc(tr(tool.formula))}</div><p>${tr(tool.guide)}</p></section>
      <section><h2>${tr('Ví dụ thực tế|Worked example')}</h2><p>${tr(tool.example)}</p></section>
    </div>
  </div>`;
  if(hasCircuit||tool.id==='ET27'){
    const work=document.querySelector('.work');
    const input=work.querySelector('.inputs');
    const learn=document.querySelector('.learn');
    const output=work.querySelector('.output');
    work.classList.add('compact-work');
    const side=document.createElement('div');
    side.className='work-side';
    work.prepend(side);
    side.append(input);
    if(hasCircuit){
      side.insertAdjacentHTML('beforeend','<section class="panel timer-circuit" id="timer-circuit"></section>');
      output.append(learn);
    }else{
      side.append(output.querySelector('.note'),learn);
    }
  }
  $('reset').onclick=()=>{charging=true;state=defaults(tool);fields()};
  fields();
}
function fields(){
  const visible=tool.fields.filter(f=>shown(f,state));
  $('fields').innerHTML=visible.map((f,i)=>{
    const name='f-'+f.id, val=state[f.id];
    let unit=tr(f.unit||'');
    if(tool.id==='ET20'&&f.id==='price') unit=state.currency+unit;
    if(['ET13','ET14'].includes(tool.id)&&['lo','hi','e'].includes(f.id))unit=state.unit||' ';
    const control=f.options?
      `${f.color?`<i class="swatch" style="background:${colors[val]}"></i>`:''}<select id="${name}">${Object.entries(choices(f,state)).map(([v,label])=>
        `<option value="${esc(v)}" ${v===val?'selected':''}>${esc(tr(label))}</option>`).join('')}</select>`:
      `<input type="text" autocomplete="off" spellcheck="false" id="${name}" inputmode="${f.text?'text':f.integer?'numeric':f.min<0?'text':'decimal'}" value="${esc(val)}" maxlength="${f.limit||32}">${unit?`<span class="unit">${esc(unit)}</span>`:''}`;
    return `<div class="field ${f.wide?'wide':''}"><label for="${name}">${esc(tr(f.label))}</label><div class="control">${control}</div></div>`;
  }).join('')+(tool.id==='ET19'?`<button id="swap">${icon('swap')}${tr('Đảo đơn vị|Swap units')}</button>`:'');
  for(const f of visible){
    const el=$('f-'+f.id);
    if(f.options) el.onchange=()=>{
      if(tool.id==='ET16'&&(f.id==='mode'||f.id==='table')){
        let off;
        try{off=run(tool,state).rows[0][1]}catch{}
        if(off!==undefined){
          const mode=f.id==='mode'?el.value:state.mode;
          const table=f.id==='table'?el.value:state.table;
          state.x=({ref:table+String(off+1).padStart(off>=9999?5:4,'0'),one:String(off+1),off:String(off),hex:formatBase(off,16,16)})[mode];
        }
      }
      if(tool.id==='ET15'&&f.id==='base'){
        try{state.x=formatBase(run(tool,state).word,el.value,state.bits)}catch{}
      }
      state[f.id]=el.value;
      if(tool.id==='ET19'&&f.id==='kind'){
        const list=Object.keys(choices(tool.fields[2],state));
        [state.from,state.to]=list;
      }
      if(tool.id==='ET07'&&f.id==='kind')state.unit=state.kind==='c'?'µF':'Ω';
      fields();
      $('f-'+f.id).focus({preventScroll:true});
    };
    else el.oninput=()=>{
      state[f.id]=el.value;
      if(f.id==='unit')document.querySelectorAll('#fields .unit').forEach(u=>{if(['f-lo','f-hi','f-e'].includes(u.previousElementSibling.id))u.textContent=state.unit});
      calculate();
    };
  }
  if($('swap')) $('swap').onclick=()=>{[state.from,state.to]=[state.to,state.from];fields()};
  calculate();
}
function print(n,unit){
  if(typeof n==='string') return n;
  if(tool.id==='ET15'||tool.id==='ET16')return String(n);
  const locale=lang==='vi'?'vi-VN':'en-US';
  if(n!==0&&(Math.abs(n)<0.0001||Math.abs(n)>=1e13))return n.toExponential(6).replace('.',lang==='vi'?',':'.');
  const price=tool.id==='ET20'&&unit===state.currency;
  const digits=tool.id==='ET19'?9:6;
  return n.toLocaleString(locale,price&&n>=0.01?{maximumFractionDigits:2}:{maximumSignificantDigits:digits});
}
function calculate(){
  const box=$('results');
  document.querySelectorAll('[aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
  $('bits').innerHTML='';
  const circuit=$('timer-circuit');
  if(circuit)circuit.replaceChildren();
  let res;
  try{res=run(tool,state)}catch(e){
    if(!(e instanceof RangeError))throw e;
    const el=$('f-'+e.field);
    el?.setAttribute('aria-invalid','true');
    el?.setAttribute('aria-describedby','error');
    const name=tool.fields.find(f=>f.id===e.field)?.label;
    box.innerHTML=`<div class="error" id="error"><h2>${icon('info')}${tr('Kiểm tra thông số|Check inputs')}</h2><p>${name?'<b>'+esc(tr(name))+'</b> · ':''}${esc(tr(e.message))}</p></div>`;
    return;
  }
  if(circuit){
    circuit.innerHTML=tool.id==='ET11'?timerCircuit():componentCircuit(res);
    circuit.querySelectorAll('[data-charge]').forEach(button=>button.onclick=()=>{
      charging=button.dataset.charge==='1';
      calculate();
      circuit.querySelector('[data-charge="'+button.dataset.charge+'"]').focus({preventScroll:true});
    });
  }
  if(res.word!==undefined){
    $('bits').innerHTML=`<div class="bitset">${res.rows[2][1].split('').map((v,i)=>{
      const bit=+state.bits-1-i;
      return `<button data-bit="${bit}" aria-pressed="${v==='1'}" aria-label="Bit ${bit}"><small>${bit}</small>${v}</button>`;
    }).join('')}</div>`;
    document.querySelectorAll('[data-bit]').forEach(b=>b.onclick=()=>{
      const j=b.dataset.bit;
      state.x=formatBase((res.word^2**j)>>>0,state.base,state.bits);
      $('f-x').value=state.x;calculate();
      document.querySelector('[data-bit="'+j+'"]').focus({preventScroll:true});
    });
  }
  // Highlight a derived value when the user has already supplied frequency.
  if(tool.id==='ET12'&&state.mode.includes('f')){
    const primary=state.mode==='fd'?2:4;
    res.rows.unshift(...res.rows.splice(primary,1));
  }
  const [[label,value,unit],...rest]=res.rows;
  const link=tool.id==='ET06'&&value>=1000?`<div class="pretty">= ${print(value/(value>=1e6?1e6:1e3))} ${value>=1e6?'M':'k'}Ω</div>`:'';
  box.innerHTML=`<div class="primary"><div>${esc(tr(label))}</div><div class="number"><strong>${esc(print(value,unit))}</strong> <span>${esc(unit)}</span></div>${link}</div>
    ${res.warning?`<p class="warn">${esc(tr(res.warning))}</p>`:''}
    ${rest.length?`<dl>${rest.map(([l,v,u])=>`<div><dt>${esc(tr(l))}</dt><dd>${esc(print(v,u))} ${esc(u)}</dd></div>`).join('')}</dl>`:''}
    ${diagram(res)}`;
}
const isFile=location.protocol==='file:';
let offline=isFile;
function offlineNotice(){
  if(offline)$('offline').innerHTML=icon('check')+tr('Sẵn sàng ngoại tuyến|Available offline');
}
render();
if(!isFile&&'serviceWorker' in navigator){
  navigator.serviceWorker.register(base+'sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline=true;offlineNotice()}).catch(()=>{});
}
})();
