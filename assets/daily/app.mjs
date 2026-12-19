const $=s=>document.querySelector(s), t=(vi,en)=>document.documentElement.lang==='vi'?vi:en;
const tool=document.body.dataset.tool;
const modes={
  image:{image:t('Nén và đổi cỡ','Resize & convert'),bg:t('Xóa nền','Remove background')},
  'word-pdf':{word:'PDF → DOCX',pdf:'DOCX → PDF'},
  ocr:{ocr:'OCR'}
}[tool];
const assets=new URL('../eiw-pdf/vendor/',import.meta.url).href;
const cdn='https://cdn.jsdelivr.net/npm/';
const libs=new Map();
function load(path){
  if(!libs.has(path))libs.set(path,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=path.startsWith('https:')||path.startsWith('http:')?path:cdn+path;
    script.onload=resolve;
    script.onerror=()=>{libs.delete(path);reject(Error(t('Không tải được thư viện. Kiểm tra kết nối.','Library unavailable. Check your connection.')))};
    document.head.append(script);
  }));
  return libs.get(path);
}
function add(parent,tag,text){
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  parent.append(node);
  return node;
}
function status(text='',error=false){
  $('#status').textContent=text;
  $('#status').classList.toggle('error',error);
}
let mode,files=[],urls=[],busy=false;
const results=$('#results'),input=$('#input'),drop=$('#drop'),run=$('#run');
const base=f=>f.name.replace(/\.[^.]+$/,'');
function clearResults(){
  results.replaceChildren();
  for(const url of urls)URL.revokeObjectURL(url);
  urls=[];
  status();
}
function output(name,blob,info=''){
  if(!blob?.size)throw Error(t('Không tạo được tệp.','Could not create file.'));
  const url=URL.createObjectURL(blob);
  urls.push(url);
  const row=add(results,'div');row.className='result';
  if(blob.type.startsWith('image/')){const img=add(row,'img');img.alt='';img.src=url}
  const text=add(row,'span',name);
  add(text,'br');add(text,'small',info+(info?' · ':'')+Math.ceil(blob.size/1024)+' KB');
  const link=add(row,'a',t('Tải về','Download'));link.download=name;link.href=url;
  return url;
}
function offerZip(){
  const links=[...results.querySelectorAll('a[download]')];
  if(links.length<2)return;
  const btn=add(results,'button',t('Tải tất cả (.zip)','Download all (.zip)'));
  btn.onclick=async()=>{
    btn.disabled=true;
    try{
      await load('jszip@3.10.1/dist/jszip.min.js');
      const zip=new window.JSZip();
      for(const [i,link] of links.entries()){
        const data=await (await fetch(link.href)).blob();
        zip.file((i+1)+'-'+link.download,data);
      }
      const blob=await zip.generateAsync({type:'blob'});
      if(!btn.isConnected)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='EIW.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(e){if(btn.isConnected)status(e.message,true)}
    finally{btn.disabled=false}
  };
}
function option(id,label,values){
  const el=add($('#options'),'label',label);
  const field=add(el,typeof values==='string'?'input':'select');
  field.id=id;
  if(typeof values==='string')field.type=values;
  else for(const [v,name] of Object.entries(values))add(field,'option',name).value=v;
  return field;
}
function pick(list){
  if(busy)return;
  clearResults();
  files=[...list].filter(f=>input.accept.split(',').some(ext=>f.name.toLowerCase().endsWith(ext)));
  $('#files').textContent=files.map(f=>f.name).join(' · ');
  if(files.length!==list.length)status(t('Đã bỏ qua tệp không đúng định dạng.','Unsupported files skipped.'),true);
  run.disabled=!files.length;
  input.value='';
}
function switchMode(key){
  mode=key;pick([]);
  for(const b of $('#modes').children)b.setAttribute('aria-pressed',String(b.dataset.mode===key));
  const images='.jpg,.jpeg,.png,.webp';
  input.accept={word:'.pdf',pdf:'.docx',image:images,bg:images,ocr:images+',.pdf'}[key];
  $('#types').textContent=input.accept.toUpperCase().replaceAll('.','').replaceAll(',',' · ');
  $('#options').replaceChildren();
  $('#hint').textContent={
    image:t('Giữ tỷ lệ ảnh. JPEG dùng nền trắng. PNG không áp dụng mức chất lượng.','Aspect ratio is preserved. JPEG uses white behind transparency. PNG ignores quality.'),
    bg:t('Lần đầu cần tải mô hình AI. Kiểm tra viền đối tượng sau khi tách.','The AI model downloads on first use. Check the edges after removal.'),
    word:t('Chỉ lấy văn bản, không giữ nguyên bảng, ảnh hay bố cục nhiều cột. Với bản quét, hãy dùng OCR.','Text only. Tables, images and columns are not preserved. Use OCR for scans.'),
    pdf:t('Xuất PDF dạng ảnh A4. Phông chữ, bố cục và ngắt trang có thể thay đổi. Không hỗ trợ tệp .doc cũ.','Exports A4 image pages. Fonts, layout and page breaks can change. Legacy .doc is unsupported.'),
    ocr:t('Chọn ngôn ngữ của tài liệu. Kiểm tra lại số và dấu tiếng Việt trước khi sử dụng.','Select the document language. Check numbers and accents before using the text.')
  }[key];
  if(key==='ocr'){
    option('lang',t('Ngôn ngữ nhận dạng','Recognition language'),{vie:'Tiếng Việt','vie+eng':'Tiếng Việt + English',eng:'English'}).value=t('vie','eng');
  }else if(key==='bg'){
    const credit=add($('#hint'),'a','IMG.LY');
    credit.href='https://github.com/imgly/background-removal-js';
    credit.style.marginLeft='6px';
    const bg=option('bg',t('Nền mới','Background'),{none:t('Trong suốt','Transparent'),color:t('Màu đặc','Solid colour')});
    const color=option('color',t('Màu','Colour'),'color');color.value='#ffffff';
    bg.onchange=()=>color.parentElement.hidden=bg.value==='none';bg.onchange();
  }else if(key==='image'){
    const fmt=option('fmt',t('Định dạng','Format'),{same:t('Như gốc','Original'),jpeg:'JPEG',png:'PNG',webp:'WebP'});
    const size=option('size',t('Kích thước','Resize'),{none:t('Như gốc','Original'),max:t('Cạnh dài tối đa (px)','Longest side limit (px)'),w:t('Rộng (px)','Width (px)'),h:t('Cao (px)','Height (px)'),pct:t('Tỷ lệ (%)','Scale (%)')});
    const val=option('val',t('Giá trị','Value'),'number');val.min=1;
    size.onchange=()=>{val.parentElement.hidden=size.value==='none';val.value=size.value==='pct'?50:1600};size.onchange();
    const q=option('quality',t('Chất lượng (%)','Quality (%)'),'number');q.value=85;q.min=1;q.max=100;
    fmt.onchange=()=>q.parentElement.hidden=fmt.value==='png';fmt.onchange();
  }
  run.textContent={ocr:t('Nhận dạng chữ','Extract text'),image:t('Xử lý ảnh','Process images'),bg:modes.bg,word:t('Tạo DOCX','Create DOCX'),pdf:t('Tạo PDF','Create PDF')}[mode];
}
if(tool!=='ocr')for(const [key,name] of Object.entries(modes)){
  const b=add($('#modes'),'button',name);b.dataset.mode=key;b.onclick=()=>switchMode(key);
}
switchMode(Object.keys(modes)[0]);
$('fieldset').disabled=false;
$('#clear').onclick=()=>pick([]);
input.onchange=()=>pick(input.files);
drop.onclick=()=>input.click();
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');pick(e.dataTransfer.files)};

function canvas(w,h){
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>16000000||Math.max(w,h)>16384)
    throw Error(t('Kích thước không hợp lệ hoặc vượt 16 triệu điểm ảnh.','Invalid dimensions or more than 16 megapixels.'));
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c;
}
const encode=(c,type='image/png',q)=>new Promise((resolve,reject)=>c.toBlob(blob=>{
  if(blob?.type===type)resolve(blob);
  else reject(Error(t('Trình duyệt không hỗ trợ định dạng này.','Unsupported output format.')));
},type,q));
async function image(f){
  const remove=mode==='bg';
  let src=f;
  if(remove){
    status(t('Đang tải mô hình và tách nền…','Loading model and removing background…'));
    const lib=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
    src=await lib.removeBackground(f,{model:'small',proxyToWorker:false,progress:(key,n,total)=>{
      if(total>0)status((key.startsWith('fetch')?t('Tải mô hình','Loading model'):t('Tách nền','Removing background'))+' · '+Math.round(n*100/total)+'%');
    }});
  }
  const bmp=await createImageBitmap(src);
  try{
    const {width:w,height:h}=bmp;
    const key=remove?'none':$('#size').value;
    const v=key==='none'?1:Number($('#val').value);
    if(!Number.isSafeInteger(v)||v<1)throw Error(t('Nhập số nguyên dương.','Enter a positive integer.'));
    const scale={none:1,max:Math.min(1,v/Math.max(w,h)),pct:v/100,w:v/w,h:v/h}[key];
    const c=canvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
    const type=remove?'image/png':$('#fmt').value==='same'?(/\.jpe?g$/i.test(f.name)?'image/jpeg':'image/'+f.name.split('.').pop().toLowerCase()):'image/'+$('#fmt').value;
    const q=type==='image/png'?100:Number($('#quality').value);
    if(!(q>=1&&q<=100))throw Error(t('Chất lượng phải từ 1 đến 100.','Quality must be 1–100.'));
    const ctx=c.getContext('2d');
    if(type==='image/jpeg'||(remove&&$('#bg').value==='color')){
      ctx.fillStyle=remove?$('#color').value:'#fff';ctx.fillRect(0,0,c.width,c.height);
    }
    ctx.imageSmoothingQuality='high';ctx.drawImage(bmp,0,0,c.width,c.height);
    const blob=await encode(c,type,q/100);
    output(base(f)+(remove?'-bg':'-eiw')+'.'+type.split('/')[1].replace('jpeg','jpg'),blob,w+'×'+h+' → '+c.width+'×'+c.height+' px · '+Math.ceil(f.size/1024)+' KB →');
  }finally{bmp.close()}
}
async function readPdf(f,fn){
  const pdfjs=await import(assets+'pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=assets+'pdf.worker.min.mjs';
  const task=pdfjs.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,enableXfa:false,cMapUrl:assets+'cmaps/',cMapPacked:true,standardFontDataUrl:assets+'standard_fonts/',wasmUrl:assets+'wasm/',iccUrl:assets+'iccs/'});
  try{
    const pdf=await task.promise;
    for(let n=1;n<=pdf.numPages;n++){
      status(f.name+' · '+n+'/'+pdf.numPages);
      const page=await pdf.getPage(n);
      try{await fn(page,n,pdf.numPages)}finally{page.cleanup()}
    }
  }finally{await task.destroy()}
}
async function word(f){
  await load('docx@8.5.0/build/index.umd.js');
  const D=window.docx,kids=[];
  let empty=0,found=false;
  await readPdf(f,async(page,n)=>{
    const {items}=await page.getTextContent();
    const lines=[];let prev=null;
    for(const item of items){
      if(!item.str)continue;
      const [,,,,x,y]=item.transform;
      if(!prev||prev.hasEOL||Math.abs(y-prev.transform[5])>Math.max(1,item.height*.5))lines.push('');
      else if(x-prev.transform[4]-prev.width>item.height*.15)lines[lines.length-1]+=' ';
      lines[lines.length-1]+=item.str;prev=item;
    }
    if(!lines.join('').trim())empty++;else found=true;
    if(!lines.length)lines.push('');
    lines.forEach((text,i)=>kids.push(new D.Paragraph({text,pageBreakBefore:n>1&&i===0,spacing:{after:60}})));
  });
  if(!found)throw Error(t('PDF không có lớp chữ. Hãy dùng OCR.','No text layer. Use OCR.'));
  const doc=new D.Document({sections:[{children:kids}]});
  output(base(f)+'.docx',await D.Packer.toBlob(doc),empty?empty+t(' trang không có chữ, cần OCR',' pages without text, use OCR'):'');
}

// Copy only formatting and embedded raster images from the inert template.
function copyContent(src,dst){
  for(const child of src.childNodes){
    if(child.nodeType===3){dst.append(child.data);continue}
    const tag=child.localName;
    if(tag==='img'){
      const url=child.getAttribute('src')||'';
      if(/^data:image\/(png|jpeg|gif|webp);base64,/i.test(url)){
        const img=add(dst,'img');img.src=url;img.style.cssText='max-width:100%;max-height:940px;object-fit:contain';
      }
    }else if(tag){
      let el=dst;
      if(/^(p|h[1-6]|strong|b|i|em|u|ul|ol|li|br|sup|sub|table|thead|tbody|tr|th|td)$/.test(tag)){
        el=add(dst,tag);
        if(tag==='table')el.style.cssText='border-collapse:collapse;width:100%;table-layout:fixed';
        if(/^t[dh]$/.test(tag))el.style.cssText='padding:4px;border:1px solid #777';
      }
      copyContent(child,el);
    }
  }
}
async function pdf(f){
  await Promise.all([load('mammoth@1.11.0/mammoth.browser.min.js'),load('html2canvas@1.4.1/dist/html2canvas.min.js'),load(assets+'pdf-lib.js')]);
  const {value,messages}=await window.mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()},{externalFileAccess:false});
  const temp=document.createElement('template');temp.innerHTML=value;
  const el=document.createElement('div');
  el.style.cssText='position:absolute;left:-10000px;top:0;width:700px;background:white;color:black;font:17px/1.45 "Times New Roman",serif;overflow-wrap:anywhere;display:flow-root';
  copyContent(temp.content,el);
  if(!el.textContent.trim()&&!el.querySelector('img'))throw Error(t('Không có nội dung hỗ trợ.','No supported content.'));
  document.body.append(el);
  try{
    await Promise.all([...el.querySelectorAll('img')].map(img=>img.decode()));
    const doc=await window.PDFLib.PDFDocument.create();
    const top=el.getBoundingClientRect().top,blocks=[];
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let node;node=walker.nextNode();){
      const range=document.createRange();range.selectNodeContents(node);
      for(const rect of range.getClientRects())blocks.push([rect.top-top,rect.bottom-top]);
    }
    for(const img of el.querySelectorAll('img')){
      const rect=img.getBoundingClientRect();blocks.push([rect.top-top,rect.bottom-top]);
    }
    const width=595.28,height=841.89,scale=(width-80)/700,limit=Math.floor((height-80)/scale);
    for(let y=0;y<el.scrollHeight;){
      let end=Math.min(y+limit,el.scrollHeight);
      for(const [a,b] of blocks)if(a<end&&b>end&&a>y+1)end=Math.floor(a);
      const c=await window.html2canvas(el,{x:0,y,width:700,height:end-y,scale:2,logging:false,backgroundColor:'#fff'});
      const jpg=await doc.embedJpg(await (await encode(c,'image/jpeg',.95)).arrayBuffer());
      const h=(end-y)*scale;
      doc.addPage([width,height]).drawImage(jpg,{x:40,y:height-40-h,width:width-80,height:h});
      c.width=0;y=end;
    }
    output(base(f)+'.pdf',new Blob([await doc.save()],{type:'application/pdf'}),messages.length?t('Kiểm tra lại định dạng và nội dung','Review formatting and content'):'');
  }finally{el.remove()}
}
async function recognise(f,worker,text){
  async function extract(src,name){
    const {data}=await worker.recognize(src);
    text.value+=(text.value?'\n\n':'')+'=== '+name+' ===\n'+(data.text.trim()||t('[Không nhận dạng được chữ]','[No text recognised]'));
  }
  if(!/\.pdf$/i.test(f.name))return extract(f,f.name);
  await readPdf(f,async(page,n,total)=>{
    const {width,height}=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:Math.min(2.5,4096/Math.max(width,height),Math.sqrt(12000000/(width*height)))});
    const c=canvas(Math.ceil(viewport.width),Math.ceil(viewport.height));
    await page.render({canvasContext:c.getContext('2d'),viewport}).promise;
    await extract(c,f.name+' · '+n+'/'+total);c.width=0;
  });
}
function textResults(){
  const text=add(results,'textarea');text.setAttribute('aria-label',t('Kết quả OCR','OCR results'));
  const copy=add(results,'button',t('Sao chép','Copy'));
  const save=add(results,'button',t('Lưu TXT','Save TXT'));
  save.style.marginLeft='8px';
  copy.disabled=save.disabled=true;
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(text.value);status(t('Đã sao chép.','Copied.'))}
    catch{text.select();status(t('Hãy sao chép phần đã chọn.','Copy the selected text manually.'))}
  };
  save.onclick=()=>{
    const a=document.createElement('a');a.download='EIW-OCR.txt';
    a.href=URL.createObjectURL(new Blob(['\ufeff',text.value],{type:'text/plain;charset=utf-8'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  return text;
}
run.onclick=async()=>{
  if(busy||!files.length)return;
  busy=true;clearResults();$('fieldset').disabled=true;
  let worker,text;
  const errors=[];
  try{
    if(mode==='ocr'){
      status(t('Đang tải dữ liệu OCR…','Loading OCR data…'));
      await load('tesseract.js@6.0.1/dist/tesseract.min.js');
      worker=await window.Tesseract.createWorker($('#lang').value,1,{logger:m=>{
        if(m.status==='recognizing text')status('OCR · '+Math.round(m.progress*100)+'%');
      }});
      text=textResults();text.readOnly=true;
    }
    for(const [i,f] of files.entries()){
      status((i+1)+'/'+files.length+' · '+f.name);
      try{
        if(mode==='ocr')await recognise(f,worker,text);
        else if(mode==='word')await word(f);
        else if(mode==='pdf')await pdf(f);
        else await image(f);
      }catch(e){errors.push(f.name+' — '+e.message)}
    }
    offerZip();
    status(errors.length?errors.join(' · '):t('Đã xử lý xong.','Done.'),!!errors.length);
  }catch(e){status(t('Không thể xử lý. ','Processing failed. ')+e.message,true)}
  finally{
    if(text){
      text.readOnly=false;
      results.querySelectorAll('button').forEach(b=>b.disabled=!text.value);
    }
    busy=false;$('fieldset').disabled=false;
    if(worker)await worker.terminate();
  }
};
