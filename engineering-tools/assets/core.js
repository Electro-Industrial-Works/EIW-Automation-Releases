/* Plain scripts let the complete directory run over file:// as well as HTTPS. */
'use strict';
globalThis.EIW = (() => {
  const catalog = [];
  const groups = [
    'Điện công nghiệp|Industrial electrical',
    'Điện tử|Electronics',
    'PLC và tự động hóa|PLC & automation',
    'Cơ khí và chuyển đổi|Mechanics & conversions'
  ];
  const local = (s,lang) => String(s).split('|')[lang==='en'?1:0] ?? String(s).split('|')[0];
  const num = (id,label,unit,value,min=0,max=1e12,extra={}) =>
    ({id,label,unit,value:String(value),min,max,...extra});
  const pos = (...args) => ({...num(...args),positive:true});
  const select = (id,label,value,options,extra={}) => ({id,label,value:String(value),options,...extra});
  const choices = (field,state) => typeof field.options==='function'?field.options(state):field.options;
  const shown = (field,state) => !field.when || field.when(state);
  const defaults = tool => Object.fromEntries(tool.fields.map(f=>[f.id,f.value]));
  const add = (group,title,desc,keywords,fields,formula,guide,example,limits,solve) => {
    const id='ET'+String(catalog.length+1).padStart(2,'0');
    catalog.push({id, group, title,desc,keywords,fields,formula,guide,example,limits,solve});
  };
  function check(ok,message,field) {
    if(!ok) throw Object.assign(new RangeError(message),{field});
  }
  function parse(raw,field) {
    let str=String(raw??'').trim();
    check(/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[Ee][+-]?\d+)?$/.test(str) && str.length<=32,
      'Nhập một số hợp lệ, dùng dấu phẩy hoặc chấm thập phân.|Enter a number using a decimal point or comma.',field.id);
    const v=Number(str.replace(',','.'));
    check(Number.isFinite(v) && (v===0?!/[1-9]/.test(str.split(/[Ee]/)[0]):Math.abs(v)>=1e-12),
      'Số khác 0 cần có độ lớn từ 10⁻¹².|Nonzero magnitudes must be at least 10⁻¹².',field.id);
    check(!field.positive||v>0,'Giá trị phải lớn hơn 0.|Value must be greater than zero.',field.id);
    check(v>=field.min && v<=field.max,
      `Ngoài giới hạn ${field.min} … ${field.max}.|Outside range ${field.min} … ${field.max}.`,field.id);
    check(!field.integer||Number.isSafeInteger(v),'Cần nhập số nguyên.|Enter a whole number.',field.id);
    return v;
  }
  function run(tool,raw) {
    const data={};
    for(const f of tool.fields) {
      if(!shown(f,raw)) continue;
      const str=String(raw[f.id]??'').trim();
      if(f.options) {
        check(Object.hasOwn(choices(f,raw),str),'Chọn một giá trị trong danh sách.|Choose a value from the list.',f.id);
        data[f.id]=str;
      } else data[f.id]=f.text ? str : parse(str,f);
    }
    const result=tool.solve(data);
    for(const [,value] of result.rows) check(typeof value==='string'||Number.isFinite(value),
        'Kết quả vượt miền tính toán.|Result outside numerical range.');
    return result;
  }
  const result=(rows,warning='',extra={})=>({rows,warning,...extra});
  const signed=(id,label,unit,v)=>num(id,label,unit,v,-1e12);
  // Only use this tolerance for computed positive targets, never for an entered cable limit.
  const fitsComputed = (target,limit) => target<=limit || target-limit<=4*Number.EPSILON*limit;
  const positiveSeries = (target,series,fits=(value,limit)=>value<=limit) =>
    series.find(limit=>fits(target,limit));
  return {catalog,groups,local,num,pos,select,choices,shown,defaults,add,check,parse,run,result,signed,positiveSeries,fitsComputed};
})();
