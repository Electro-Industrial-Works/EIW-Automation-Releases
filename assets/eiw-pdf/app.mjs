import * as pdfjs from './vendor/pdf.min.mjs';
const {PDFDocument,PDFName,PDFDict,PDFArray,PDFRawStream,degrees}=globalThis.PDFLib;
pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
const $=id=>document.getElementById(id), t=(vi,en)=>document.documentElement.lang==='vi'?vi:en,tool=document.body.dataset.tool;
const vendor=new URL('./vendor/',import.meta.url).href;
const pageMode=['split','organize','pdf-to-image'].includes(tool),imageMode=tool==='image-to-pdf',singleMode=['split','pdf-to-image','compress'].includes(tool);
const MAX_BYTES=100*1024*1024,MAX_PAGES=300,MAX_PIXELS=16000000;
let items=[],sources=[],history=[],busy=false,serial=0,observer=null,resultUrls=[],previewQueue=Promise.resolve();
let refs={};
function el(tag,txt,attrs={}){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='onClick')e.addEventListener('click',v);else if(k==='checked')e.checked=v;else e.setAttribute(k,v)}return e}
function status(msg,type=''){const s=$('status');s.className='status '+type;s.textContent=msg}
function size(n){return n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB'}
function errMessage(e){console.warn(e);return e?.name==='PasswordException'||/encrypted|password/i.test(e?.message||'')?t('PDF có mật khẩu hoặc mã hóa. Hãy dùng bản không khóa.','Password-protected or encrypted PDF. Use an unlocked copy.'):t('Không thể xử lý tệp. Kiểm tra định dạng, dung lượng hoặc cấu trúc PDF.','Unable to process the file. Check its format, size or PDF structure.')}
function checkBytes(total){if(total>MAX_BYTES)throw new Error(t('Tổng dung lượng vượt giới hạn 100 MB.','Total size exceeds the 100 MB limit.'))}
function checkPages(n){if(n>MAX_PAGES)throw new Error(t('Vượt giới hạn 300 trang của bản web.','The web version supports up to 300 pages.'))}
function controlledError(message){const x=new Error(message);x.userMessage=true;throw x}
function handleError(e){status(e.userMessage?e.message:errMessage(e),'error')}
function freeResults(){resultUrls.forEach(URL.revokeObjectURL);resultUrls=[];$('result').replaceChildren();$('result').hidden=true}
function addDownload(bytes,name,mime){const blob=bytes instanceof Blob?bytes:new Blob([bytes],{type:mime});const url=URL.createObjectURL(blob);resultUrls.push(url);const a=el('a',t('Tải ','Download ')+name+' ('+size(blob.size)+')',{class:'button primary',href:url,download:name});$('result').append(a);$('result').hidden=false}
function sync(){let ok=items.length>0;if(tool==='split'||tool==='pdf-to-image')ok=items.some(x=>x.selected);if(tool!=='pdf-to-image'&&items.some(x=>x.src.special))ok=false;$('run').disabled=busy||!ok;$('reset').disabled=busy;for(const id of ['pick','insert','all','none','delete','undo'])$(id).disabled=busy||(id==='undo'&&!history.length)||(id==='delete'&&!items.some(x=>x.selected));$('file').disabled=busy;$('insert-file').disabled=busy}
function setBusy(v){busy=v;sync();for(const b of $('items').querySelectorAll('button'))b.disabled=v;for(const c of $('options').querySelectorAll('input,select,button'))c.disabled=v}
function snapshot(){history.push(items.map(x=>({...x})));if(history.length>30)history.shift()}
function applySelection(fn){if(busy)return;items.forEach(x=>{x.selected=fn(x)});refreshSelection()}
function refreshSelection(){freeResults();for(const card of $('items').querySelectorAll('.item')){const x=items.find(i=>String(i.id)===card.dataset.id);if(x){card.classList.toggle('selected',!!x.selected);card.querySelector('.thumb')?.setAttribute('aria-pressed',String(!!x.selected))}}sync()}
function changed(){freeResults();pruneSources();renderItems();showSpecial()}
function moveAt(from,to){if(busy||from===to||from<0||to<0||to>=items.length)return;snapshot();const [x]=items.splice(from,1);items.splice(to,0,x);changed()}
function rotateItem(x,angle){if(busy)return;snapshot();x.rotation=((x.rotation||0)+angle+360)%360;changed()}
function removeItem(id){if(busy)return;if(pageMode&&items.length===1){status(t('Giữ ít nhất một trang.','Keep at least one page.'),'error');return}snapshot();items=items.filter(x=>x.id!==id);changed()}
function setOption(name,label,choices,selected){const wrap=el('label',label);const s=el('select',undefined,{id:name});choices.forEach(([v,l])=>{const o=el('option',l,{value:v});s.append(o)});s.value=selected;s.addEventListener('change',freeResults);wrap.append(s);$('options').append(wrap);refs[name]=s;return s}
const pagePresets = {
 high: { dpi: 150, quality: .86 },
 medium: { dpi: 120, quality: .72 },
 small: { dpi: 84, quality: .52 },
};
function initCompressionOptions(){
 const options=$('options');
 const modeLabel=el('label',t('Kiểu nén','Compression'));
 const mode=el('select',undefined,{id:'mode','aria-describedby':'compression-hint'});
 mode.append(el('option',t('Tối ưu cấu trúc (giữ chữ)','Structure optimization (keep text)'),{value:'structure'}));
 function group(label,presets){
  const optgroup=el('optgroup',undefined,{label});
  for(const [value,title] of presets)optgroup.append(el('option',title,{value}));
  mode.append(optgroup);
 }
 group(t('Chuyển cả trang thành ảnh','Convert whole pages to images'),[
  ['high',t('JPEG · Chất lượng cao','JPEG · High quality')],
  ['medium',t('JPEG · Cân bằng','JPEG · Balanced')],
  ['small',t('JPEG · Dung lượng nhỏ','JPEG · Small size')],
  ['custom',t('Tùy chỉnh DPI và chất lượng','Custom DPI and quality')],
  ['bitonal',t('Đen trắng 1-bit','1-bit black and white')],
 ]);
 modeLabel.append(mode);
 options.append(modeLabel);
 refs.mode=mode;

 const parameters=el('fieldset',undefined,{class:'compression-parameters',id:'compression-parameters',hidden:'hidden'});
 parameters.append(el('legend',t('Thông số ảnh trang','Page image settings')));
 const parameterFields=el('div',undefined,{class:'compression-fields'});
 parameters.append(parameterFields);
 function number(id,label,min,max,initial){
  const wrap=el('label',label);
  const control=el('input',undefined,{id,type:'number',min,max,step:1,value:initial,required:'required',inputmode:'numeric'});
  wrap.append(control);
  parameterFields.append(wrap);
  return {wrap,control};
 }
 function checkbox(id,label,parent){
  const wrap=el('label',undefined,{class:'check'});
  const control=el('input',undefined,{id,type:'checkbox'});
  wrap.append(control,document.createTextNode(label));
  parent.append(wrap);
  return {wrap,control};
 }
 const dpi=number('compression-dpi',t('DPI (30–300)','DPI (30–300)'),30,300,72);
 const quality=number('compression-quality',t('Chất lượng JPEG (1–95)','JPEG quality (1–95)'),1,95,30);
 const threshold=number('compression-threshold',t('Ngưỡng đen trắng (1–254)','Black and white threshold (1–254)'),1,254,170);
 const bitonal=checkbox('compression-bitonal',t('Đen trắng 1-bit','1-bit black and white'),parameterFields);
 const hint=el('p',undefined,{id:'compression-hint',class:'compression-hint muted'});
 options.append(parameters,hint);
 const consent=checkbox('lossy',t('Tôi đồng ý chuyển toàn bộ trang thành ảnh và mất lớp chữ, liên kết.',
  'I agree to convert whole pages to images and lose searchable text and links.'),options);
 consent.wrap.id='lossy-wrap';
 refs.compression={dpi:dpi.control,quality:quality.control,threshold:threshold.control,bitonal:bitonal.control};

 function refresh(){
  const selected=mode.value;
  const custom=selected==='custom';
  const binary=selected==='bitonal'||(custom&&bitonal.control.checked);
  const copiesImages=custom||selected==='bitonal'||Object.hasOwn(pagePresets,selected);
  parameters.hidden=!custom&&selected!=='bitonal';
  dpi.wrap.hidden=!custom;
  quality.wrap.hidden=!custom||binary;
  bitonal.wrap.hidden=!custom;
  threshold.wrap.hidden=!binary;
  consent.wrap.hidden=!copiesImages;
  if(binary){
   hint.textContent=(custom?'':'150 DPI · ')+t('Trang thành ảnh hai màu. Mức sáng dưới ngưỡng thành đen, phần còn lại thành trắng.',
    'Pages become two-color images. Pixels below the threshold become black, and the rest become white.');
  }else if(copiesImages){
   hint.textContent=t('Chế độ này tạo ảnh toàn trang. Chi tiết và màu sắc có thể thay đổi.',
    'This mode creates a whole-page image. Detail and color may change.');
  }else{
   hint.textContent=t('Giữ lớp chữ và chất lượng ảnh gốc.','Preserves text and original image quality.');
  }
 }
 function modeChanged(){consent.control.checked=false;freeResults();refresh()}
 mode.addEventListener('change',modeChanged);
 bitonal.control.addEventListener('change',modeChanged);
 consent.control.addEventListener('change',freeResults);
 for(const field of [dpi,quality,threshold])field.control.addEventListener('input',freeResults);
 refresh();
}
function initOptions(){
 if(pageMode){
   const label=el('label',t('Chọn trang bằng số','Select by page numbers'),{class:'range'});const input=el('input',undefined,{id:'range',type:'text',placeholder:'1, 3-5'});label.append(input);$('options').append(label);const apply=el('button',t('Áp dụng','Apply'),{id:'apply-range',onClick:()=>{if(busy)return;try{const selected=parseRange(input.value,items.length);applySelection(x=>selected.has(items.indexOf(x)+1));status(t('Đã cập nhật lựa chọn.','Selection updated.'))}catch(e){status(e.message,'error')}}});$('options').append(apply);
 }
 if(imageMode){setOption('paper',t('Khổ giấy','Paper size'),[['a4','A4'],['letter','Letter'],['original',t('Theo ảnh','Fit image')]],'a4');setOption('orientation',t('Chiều giấy','Orientation'),[['auto',t('Tự động','Auto')],['portrait',t('Dọc','Portrait')],['landscape',t('Ngang','Landscape')]],'auto')}
 if(tool==='pdf-to-image'){setOption('format',t('Định dạng ảnh','Image format'),[['png','PNG'],['jpg','JPG']],'png');setOption('dpi',t('Độ phân giải','Resolution'),[['96','96 DPI'],['150','150 DPI'],['300','300 DPI']],'150')}
 if(tool==='compress')initCompressionOptions();
}
function parseRange(s,n){const out=new Set();if(!s.trim())throw new Error(t('Hãy nhập số trang, ví dụ 1,3-5.','Enter page numbers, e.g. 1,3-5.'));for(const raw of s.split(',')){const m=raw.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw new Error(t('Phạm vi trang không hợp lệ.','Invalid page range.'));const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<a||b>n)throw new Error(t('Số trang nằm ngoài tài liệu.','Page number outside document.'));for(let i=a;i<=b;i++)out.add(i)}return out}
function specialPDF(doc){
 const has=(dict,keys)=>keys.some(key=>dict.has(PDFName.of(key)));
 if(has(doc.catalog,['AcroForm','Perms','OCProperties','Collection']))return true;
 const pending=doc.context.enumerateIndirectObjects().map(([,object])=>object);
 const seen=new Set();
 while(pending.length){
  const object=pending.pop(),dict=object instanceof PDFRawStream?object.dict:object;
  if(!(dict instanceof PDFArray||dict instanceof PDFDict)||seen.has(dict))continue;
  seen.add(dict);
  if(dict instanceof PDFArray){for(const child of dict.asArray())pending.push(child);continue}
  if(has(dict,['ByteRange','XFA','JS','JavaScript','AA','EmbeddedFiles'])||(object instanceof PDFRawStream&&has(dict,['F'])))return true;
  for(const key of ['Type','Subtype','FT','S']){
   const value=dict.get(PDFName.of(key));
   if(value instanceof PDFName&&['/Sig','/EmbeddedFile','/RichMedia','/JavaScript','/Launch','/SubmitForm','/GoToR','/FileAttachment','/Movie','/Sound','/3D','/Screen'].includes(value.toString()))return true;
  }
  for(const child of dict.values())pending.push(child);
 }
 return false;
}
function showSpecial(){
 const notice=$('special');
 notice.hidden=!items.some(x=>x.src.special);
 notice.textContent=tool==='pdf-to-image'
  ?t('Ảnh chỉ giữ phần nhìn thấy. Chữ ký và biểu mẫu tương tác không đi theo ảnh.','Only the visible page is exported. Images cannot retain signature validity or interactive forms.')
  :t('Có chữ ký, biểu mẫu hoặc nội dung đặc biệt. Công cụ chặn xuất PDF chỉnh sửa để bảo vệ tài liệu.','This PDF contains signatures, forms or special content. Editing export is blocked to protect the document.');
}
async function openPDF(file){
 const bytes=new Uint8Array(await file.arrayBuffer());
 const doc=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
 const count=doc.getPageCount();
 if(!count)controlledError(t('PDF không có trang.','The PDF has no pages.'));
 checkPages(count);
 const special=specialPDF(doc);
 const task=pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false,enableScripting:false,cMapUrl:vendor+'cmaps/',
  cMapPacked:true,standardFontDataUrl:vendor+'standard_fonts/',wasmUrl:vendor+'wasm/',iccUrl:vendor+'iccs/',
  enableXfa:false,stopAtErrors:true});
 try{return {id:++serial,name:file.name,size:file.size,bytes,doc,pdf:await task.promise,task,count,special}}
 catch(error){await task.destroy().catch(()=>{});throw error}
}
async function openImage(file){const bytes=new Uint8Array(await file.arrayBuffer());const bitmap=await createImageBitmap(file);const w=bitmap.width,h=bitmap.height;if(w*h>MAX_PIXELS){bitmap.close();controlledError(t('Ảnh vượt 16 megapixel; hãy giảm kích thước ảnh trước.','Image exceeds 16 megapixels; resize it first.'))}return {id:++serial,name:file.name,size:file.size,bytes,bitmap,w,h,type:file.type}}
function currentBytes(){return sources.reduce((sum,s)=>sum+s.size,0)}
async function importFiles(fs,inserting=false){if(busy||!fs.length)return;setBusy(true);status(t('Đang đọc tệp…','Reading files…'));const loaded=[];try{
 const files=[...fs];if(singleMode&&files.length>1)controlledError(t('Tiện ích này chỉ nhận một PDF mỗi lần.','This tool accepts one PDF at a time.'));
 const replacement=singleMode&&!inserting; if(currentBytes()+files.reduce((s,f)=>s+f.size,0)-(replacement?currentBytes():0)>MAX_BYTES)controlledError(t('Tổng dung lượng vượt giới hạn 100 MB.','Total file size exceeds 100 MB.'));
 if(files.length+items.length-(replacement?items.length:0)>MAX_PAGES)checkPages(MAX_PAGES+1);
 let imagePixels=imageMode?sources.reduce((sum,source)=>sum+source.w*source.h,0):0;
 for(const f of files){
  if(!f.size)controlledError(t('Tệp trống.','Empty file.'));
  if(imageMode?!/\.(png|jpe?g|webp)$/i.test(f.name):!/\.pdf$/i.test(f.name))controlledError(t('Định dạng tệp không phù hợp.','Unsupported file format.'));
  const source=imageMode?await openImage(f):await openPDF(f);
  loaded.push(source);
  if(imageMode){
   imagePixels+=source.w*source.h;
   if(imagePixels>64000000)controlledError(t('Tổng ảnh vượt 64 megapixel. Chọn ít ảnh hơn hoặc làm mới phiên.','Combined images exceed 64 megapixels. Choose fewer images or reset the session.'));
  }
 }
 const total=loaded.reduce((s,d)=>s+(d.count||1),0)+(replacement?0:items.reduce((s,x)=>s+(tool==='merge'||tool==='compress'?x.src.count:1),0));if(total>MAX_PAGES)controlledError(t('Vượt giới hạn 300 trang.','Page limit of 300 exceeded.'));
 if(replacement){clearState();}else if(items.length)snapshot();
 sources.push(...loaded);const added=[];for(const src of loaded){if(pageMode){for(let i=0;i<src.count;i++)added.push({id:++serial,src,index:i,rotation:0,selected:tool!=='organize'})}else added.push({id:++serial,src,index:0,rotation:0,selected:false})}
 if(inserting){const last=items.reduce((i,x,j)=>x.selected?j:i,-1);items.splice(last<0?items.length:last+1,0,...added)}else items.push(...added);
 if(tool==='compress')$('lossy').checked=false;
 changed();status(t('Đã tải ','Loaded ')+total+t(' trang / ảnh.',' pages / images.'));
 }catch(e){for(const s of loaded){if(!sources.includes(s))releaseSource(s)}handleError(e)}finally{setBusy(false);$('file').value='';$('insert-file').value=''}}
function releaseSource(source){source.bitmap?.close();source.task?.destroy().catch(()=>{})}
function pruneSources(){
 const retained=new Set(items.map(x=>x.src));
 for(const state of history)for(const item of state)retained.add(item.src);
 for(const source of sources)if(!retained.has(source))releaseSource(source);
 sources=sources.filter(source=>retained.has(source));
}
function clearState(){for(const s of sources)releaseSource(s);items=[];sources=[];history=[];freeResults();showSpecial()}
function thumbDraw(item,target){previewQueue=previewQueue.catch(()=>{}).then(async()=>{if(!target.isConnected)return;try{const c=document.createElement('canvas');let w,h;if(imageMode){const scale=Math.min(1,200/item.src.w,180/item.src.h);w=Math.max(1,Math.round(item.src.w*scale));h=Math.max(1,Math.round(item.src.h*scale));c.width=w;c.height=h;c.getContext('2d').drawImage(item.src.bitmap,0,0,w,h)}else{const page=await item.src.pdf.getPage(item.index+1);const r=(page.rotate+item.rotation)%360;const v=page.getViewport({scale:1,rotation:r});const viewport=page.getViewport({scale:Math.min(200/v.width,180/v.height),rotation:r});c.width=Math.max(1,Math.ceil(viewport.width));c.height=Math.max(1,Math.ceil(viewport.height));await page.render({canvas:c,canvasContext:c.getContext('2d'),viewport}).promise;}if(target.isConnected)target.replaceChildren(c)}catch(e){if(target.isConnected)target.textContent=t('Không xem trước được','Preview unavailable')}})}
async function openPreview(x){
 const dlg=el('dialog',undefined,{class:'page-preview'}),head=el('div',undefined,{class:'preview-head'}),body=el('div',t('Đang tải…','Loading…'),{class:'preview-body'});
 head.append(el('strong',x.src.name+' · '+t('Trang ','Page ')+(x.index+1)),button(t('Đóng','Close'),()=>dlg.close()));dlg.append(head,body);document.body.append(dlg);
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();
 try{const p=await x.src.pdf.getPage(x.index+1);const rot=(p.rotate+x.rotation)%360,v=p.getViewport({scale:1,rotation:rot}),scale=Math.min(1.8,900/v.width,1400/v.height);const viewport=p.getViewport({scale,rotation:rot}),cv=document.createElement('canvas');cv.width=Math.ceil(viewport.width);cv.height=Math.ceil(viewport.height);await p.render({canvas:cv,canvasContext:cv.getContext('2d'),viewport}).promise;if(dlg.isConnected)body.replaceChildren(cv)}catch(e){if(dlg.isConnected)body.textContent=t('Không xem trước được.','Preview unavailable.')}
}
function button(label,fn,title){return el('button',label,{type:'button',title:title||label,'aria-label':title||label,onClick:fn})}
function dragHandlers(node,id){node.draggable=true;node.addEventListener('dragstart',e=>{if(busy){e.preventDefault();return}e.dataTransfer.setData('application/x-eiw-item',String(id));e.dataTransfer.effectAllowed='move'});node.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('application/x-eiw-item'))e.preventDefault()});node.addEventListener('drop',e=>{const raw=e.dataTransfer.getData('application/x-eiw-item');if(!raw)return;e.preventDefault();e.stopPropagation();moveAt(items.findIndex(x=>String(x.id)===raw),items.findIndex(x=>x.id===id))})}
function renderItems(){const root=$('items');root.replaceChildren();observer?.disconnect();observer=null;if(!items.length){root.className='empty';root.textContent=t('Chưa có tệp.','No files yet.');sync();return}
 if(tool==='merge'||tool==='compress'){root.className='file-list';items.forEach((x,i)=>{const row=el('div',undefined,{class:'file-row'});row.append(el('span',(i+1)+'. '+x.src.name+' · '+x.src.count+t(' trang · ',' pages · ')+size(x.src.size)));if(tool==='merge'){row.append(button('↑',()=>moveAt(i,i-1),t('Lên','Move up')),button('↓',()=>moveAt(i,i+1),t('Xuống','Move down')),button('×',()=>removeItem(x.id),t('Bỏ tệp','Remove file')));dragHandlers(row,x.id)}root.append(row)});sync();return}
 root.className='items';
 observer=new IntersectionObserver(entries=>{for(const ent of entries){if(ent.isIntersecting){observer?.unobserve(ent.target);const x=items.find(x=>String(x.id)===ent.target.dataset.id);if(x)thumbDraw(x,ent.target)}}},{root:null,rootMargin:'350px'});
 items.forEach((x,i)=>{const card=el('article',undefined,{class:'item'+(x.selected?' selected':''),'data-id':x.id}),th=el('button',t('Đang tải…','Loading…'),{class:'thumb','data-id':x.id,type:'button','aria-label':t('Trang ','Page ')+(i+1),'aria-pressed':String(!!x.selected),onClick:()=>{if(busy||!pageMode)return;x.selected=!x.selected;refreshSelection()}});if(imageMode)th.disabled=true;
 card.append(th,el('div',imageMode?(i+1)+'. '+x.src.name:t('Trang ','Page ')+(i+1)+' · '+x.src.name+' / '+(x.index+1),{class:'item-info'}));const actions=el('div',undefined,{class:'item-actions'});
 if(pageMode)actions.append(button(t('Xem','Preview'),()=>openPreview(x),t('Xem lớn trang','Preview page')));
 if(tool==='organize'||imageMode){actions.append(button('↑',()=>moveAt(i,i-1),t('Lên','Move up')),button('↓',()=>moveAt(i,i+1),t('Xuống','Move down')))}if(tool==='organize')actions.append(button('↶',()=>rotateItem(x,-90),t('Xoay trái','Rotate left')),button('↷',()=>rotateItem(x,90),t('Xoay phải','Rotate right')));if(tool==='organize'||imageMode)actions.append(button('×',()=>removeItem(x.id),t('Xóa','Remove')));
 card.append(actions);if(tool==='organize'||imageMode)dragHandlers(card,x.id);root.append(card);observer.observe(th);
 });sync()
}
async function copyPDF(list){
 const out=await PDFDocument.create(),groups=new Map(),pages=new Map();
 for(const item of list){if(!groups.has(item.src))groups.set(item.src,[]);groups.get(item.src).push(item)}
 for(const [source,group] of groups){
  const copied=await out.copyPages(source.doc,group.map(item=>item.index));
  group.forEach((item,i)=>{
   const page=copied[i];
   if(item.rotation)page.setRotation(degrees((page.getRotation().angle+item.rotation+360)%360));
   pages.set(item,page);
  });
 }
 for(const item of list)out.addPage(pages.get(item));
 return out.save({useObjectStreams:true,addDefaultPage:false});
}
async function renderPage(src,index,dpi){const p=await src.pdf.getPage(index+1),v=p.getViewport({scale:dpi/72});const w=Math.max(1,Math.round(v.width)),h=Math.max(1,Math.round(v.height));if(!Number.isFinite(w*h)||w*h>MAX_PIXELS||Math.max(w,h)>8192)controlledError(t('Trang quá lớn tại DPI này. Chọn DPI thấp hơn.','Page is too large at this DPI. Choose a lower DPI.'));const c=document.createElement('canvas');c.width=w;c.height=h;try{await p.render({canvas:c,canvasContext:c.getContext('2d',{alpha:false}),viewport:v,background:'white'}).promise;return {canvas:c,base:p.getViewport({scale:1})}}finally{p.cleanup()}}
function canvasBlob(c,type,quality){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Canvas export failed')),type,quality))}
async function imagePDF(){const out=await PDFDocument.create();for(let i=0;i<items.length;i++){const s=items[i].src;status(t('Đang xử lý ảnh ','Processing image ')+(i+1)+' / '+items.length);let img;if(/\.png$/i.test(s.name)){img=await out.embedPng(s.bytes)}else{const c=document.createElement('canvas');c.width=s.w;c.height=s.h;const ctx=c.getContext('2d');ctx.drawImage(s.bitmap,0,0);img=await out.embedPng(new Uint8Array(await (await canvasBlob(c,'image/png')).arrayBuffer()));c.width=c.height=1;}
 let w,h;const paper=refs.paper.value,o=refs.orientation.value;if(paper==='original'){w=s.w*.75;h=s.h*.75}else{[w,h]=paper==='a4'?[595.276,841.89]:[612,792];if(o==='landscape'||(o==='auto'&&s.w>s.h))[w,h]=[h,w]}if(w>14400||h>14400)controlledError(t('Kích thước trang quá lớn.','Page size is too large.'));const p=out.addPage([w,h]);const d=paper==='original'?0:18;const scale=Math.min((w-2*d)/s.w,(h-2*d)/s.h);const iw=s.w*scale,ih=s.h*scale;p.drawImage(img,{x:(w-iw)/2,y:(h-ih)/2,width:iw,height:ih})}return out.save({useObjectStreams:true})}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let x=i;for(let j=0;j<8;j++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x>>>0});
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function withDensity(bytes,format,dpi){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(format==='jpg'){
  const jfif=bytes[2]===255&&bytes[3]===224&&bytes[6]===74&&bytes[7]===70&&bytes[8]===73&&bytes[9]===70&&bytes[10]===0;
  if(jfif){bytes[13]=1;view.setUint16(14,dpi);view.setUint16(16,dpi);return bytes}
  const segment=new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,0,0,0,0,0,0]);
  const header=new DataView(segment.buffer);
  header.setUint16(12,dpi);header.setUint16(14,dpi);
  const result=new Uint8Array(bytes.length+segment.length);
  result.set(bytes.subarray(0,2));result.set(segment,2);result.set(bytes.subarray(2),20);
  return result;
 }
 const chunk=new Uint8Array([0,0,0,9,112,72,89,115,0,0,0,0,0,0,0,0,1,0,0,0,0]);
 const density=Math.round(dpi/.0254);
 const header=new DataView(chunk.buffer);
 header.setUint32(8,density);header.setUint32(12,density);header.setUint32(17,crc32(chunk.subarray(4,17)));
 const result=new Uint8Array(bytes.length+chunk.length);
 result.set(bytes.subarray(0,33));result.set(chunk,33);
 let offset=54;
 for(let at=33;at+12<=bytes.length;){
  const end=at+12+view.getUint32(at);
  if(view.getUint32(at+4)!==0x70485973){result.set(bytes.subarray(at,end),offset);offset+=end-at}
  at=end;
 }
 return result.subarray(0,offset);
}
function zipStore(entries){let pos=0,central=0;const parts=[],dirs=[];for(const [name,data] of entries){const str=new TextEncoder().encode(name),crc=crc32(data),h=new Uint8Array(30+str.length),d=new DataView(h.buffer);d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,0x800,true);d.setUint32(14,crc,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,str.length,true);h.set(str,30);parts.push(h,data);const ch=new Uint8Array(46+str.length),v=new DataView(ch.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,str.length,true);v.setUint32(42,pos,true);ch.set(str,46);dirs.push(ch);central+=ch.length;pos+=h.length+data.length}const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,central,true);v.setUint32(16,pos,true);return new Blob([...parts,...dirs,end],{type:'application/zip'})}
async function exportImages(){
 const selection=items.filter(x=>x.selected),format=refs.format.value,dpi=+refs.dpi.value,entries=[];
 const type=format==='jpg'?'image/jpeg':'image/png';
 let total=0;
 for(let i=0;i<selection.length;i++){
  const x=selection[i];
  status(t('Đang xuất trang ','Exporting page ')+(i+1)+' / '+selection.length);
  const {canvas}=await renderPage(x.src,x.index,dpi);
  try{
   const encoded=new Uint8Array(await (await canvasBlob(canvas,type,.92)).arrayBuffer());
   const bytes=withDensity(encoded,format,dpi);
   total+=bytes.length;
   if(total>MAX_BYTES)controlledError(t('Ảnh xuất vượt 100 MB. Chọn ít trang hoặc DPI thấp hơn.','Exported images exceed 100 MB. Choose fewer pages or lower DPI.'));
   entries.push(['page-'+String(x.index+1).padStart(3,'0')+'.'+format,bytes]);
  }finally{canvas.width=canvas.height=1}
 }
 if(entries.length===1)addDownload(entries[0][1],entries[0][0],type);
 else addDownload(zipStore(entries),'EIW-PDF-images.zip','application/zip');
}
function pageCompressionSettings(mode){
 const fields=refs.compression;
 function integer(control,min,max,label){
  const value=control.valueAsNumber;
  if(!Number.isInteger(value)||value<min||value>max){
   controlledError(t(label+' phải là số nguyên từ '+min+' đến '+max+'.',
    label+' must be an integer from '+min+' to '+max+'.'));
  }
  return value;
 }
 if(mode==='bitonal'||mode==='custom'){
  const binary=mode==='bitonal'||fields.bitonal.checked;
  return {
   dpi:mode==='bitonal'?150:integer(fields.dpi,30,300,'DPI'),
   threshold:binary?integer(fields.threshold,1,254,t('Ngưỡng đen trắng','Black and white threshold')):null,
   quality:binary?null:integer(fields.quality,1,95,t('Chất lượng JPEG','JPEG quality'))/100,
  };
 }
 return {...pagePresets[mode],threshold:null};
}
async function compress(){
 const src=items[0].src,mode=refs.mode.value;
 const explicit=mode==='custom'||mode==='bitonal';
 let out,bitonal=false;
 if(mode==='structure'){
  out=await src.doc.save({useObjectStreams:true,updateFieldAppearances:false,addDefaultPage:false});
 }else{
  if(!$('lossy').checked)controlledError(t('Hãy xác nhận chuyển trang thành ảnh trước khi nén.',
   'Confirm conversion to page images before compressing.'));
  const settings=pageCompressionSettings(mode);
  bitonal=settings.threshold!==null;
  const {compressPages}=await import('./compression.mjs');
  out=await compressPages(src,settings,renderPage,canvasBlob,checkBytes,(page,total)=>{
   status(t('Đang nén trang ','Compressing page ')+page+' / '+total);
  });
 }
 const compare=size(src.size)+' → '+size(out.length);
 if(out.length>=src.size&&!explicit){
  addDownload(src.bytes,'EIW-original-copy.pdf','application/pdf');
  const attempt=t('Dung lượng thử nén: ','Compression attempt: ')+compare;
  status(t('Không giảm dung lượng. Bản tải là bản sao nguyên gốc. ',
   'No size reduction. The download is a copy of the original. ')+attempt);
  return;
 }
 const output=bitonal?'EIW-black-white-1bit.pdf':mode==='custom'?'EIW-custom.pdf':'EIW-compressed.pdf';
 addDownload(out,output,'application/pdf');
 const percent=(out.length/src.size-1)*100;
 const change=percent===0?t('Cùng dung lượng','Same size'):
  (percent<0?t('Giảm ','Reduced by '):t('Tăng ','Increased by '))+Math.abs(percent).toFixed(1)+'%';
 status(compare+' · '+change,percent>0?'':'ok');
}
async function run(){if($('run').disabled)return;setBusy(true);freeResults();status(t('Đang xử lý…','Processing…'));try{if(tool==='compress'){await compress();return}if(tool==='pdf-to-image'){await exportImages();status(t('Đã tạo ảnh. Bấm tải kết quả.','Images ready. Download the result.'),'ok');return}let bytes;if(imageMode)bytes=await imagePDF();else{let selected=tool==='merge'?items.flatMap(x=>Array.from({length:x.src.count},(_,i)=>({...x,index:i}))):tool==='split'?items.filter(x=>x.selected):items;if(!selected.length)controlledError(t('Hãy chọn ít nhất một trang.','Select at least one page.'));bytes=await copyPDF(selected)}addDownload(bytes,'EIW-'+tool+'.pdf','application/pdf');status(t('Đã tạo PDF. Bấm tải và kiểm tra tệp kết quả.','PDF ready. Download and verify the result.')+' '+size(bytes.length),'ok')}catch(e){handleError(e)}finally{setBusy(false)}}
$('file').accept=imageMode?'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp':'application/pdf,.pdf';$('file').multiple=!singleMode;
$('pick').addEventListener('click',()=>$('file').click());$('file').addEventListener('change',e=>importFiles(e.target.files));$('insert-file').addEventListener('change',e=>importFiles(e.target.files,true));
$('drop').addEventListener('dragover',e=>{e.preventDefault();if(!busy)$('drop').classList.add('drag')});$('drop').addEventListener('dragleave',()=>$('drop').classList.remove('drag'));$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('drag');if(e.dataTransfer.files.length)importFiles(e.dataTransfer.files)});
window.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});window.addEventListener('drop',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});
$('run').addEventListener('click',run);$('reset').addEventListener('click',()=>{if(busy)return;clearState();renderItems();status(t('Hãy chọn tệp để bắt đầu.','Choose files to get started.'))});
$('undo').addEventListener('click',()=>{if(busy||!history.length)return;items=history.pop();changed();status(t('Đã hoàn tác.','Undo complete.'))});
$('all').addEventListener('click',()=>applySelection(()=>true));$('none').addEventListener('click',()=>applySelection(()=>false));
$('delete').addEventListener('click',()=>{
 if(busy||!items.some(x=>x.selected))return;
 const remaining=items.filter(x=>!x.selected);
 if(!remaining.length){status(t('Giữ ít nhất một trang.','Keep at least one page.'),'error');return}
 snapshot();items=remaining;
 if(tool==='split')items.forEach(x=>{x.selected=true});
 changed();
});
$('insert').addEventListener('click',()=>$('insert-file').click());
if(pageMode){$('all').hidden=$('none').hidden=false}if(tool==='organize'||tool==='split'||tool==='merge'||imageMode)$('undo').hidden=false;if(tool==='organize'||tool==='split'){$('delete').hidden=false;$('delete').textContent=t('Bỏ trang đã chọn','Remove selected pages')}if(tool==='organize')$('insert').hidden=false;
$('file-hint').textContent=(imageMode?'JPG, PNG, WebP':'PDF')+' · '+t('Tối đa 100 MB, 300 trang/ảnh','Up to 100 MB, 300 pages/images');
if(tool==='split')$('run').textContent=t('Trích xuất trang đã chọn','Extract selected pages');if(tool==='organize')$('run').textContent=t('Lưu toàn bộ trang còn lại','Save all remaining pages');if(tool==='compress')$('run').textContent=t('Nén PDF','Compress PDF');
initOptions();renderItems();window.addEventListener('pagehide',()=>{for(const u of resultUrls)URL.revokeObjectURL(u)});
