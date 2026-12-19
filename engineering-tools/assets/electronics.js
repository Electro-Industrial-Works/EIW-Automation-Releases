'use strict';
(() => {
const {add,pos,num,select,check,parse,result}=EIW;
const colors=['Đen|Black','Nâu|Brown','Đỏ|Red','Cam|Orange','Vàng|Yellow','Lục|Green','Lam|Blue','Tím|Violet','Xám|Grey','Trắng|White','Nhũ vàng|Gold','Nhũ bạc|Silver'];
const tolerance={1:1,2:2,5:0.5,6:0.25,7:0.1,8:0.05,10:5,11:10};
const labels=(indices,suffix)=>Object.fromEntries(indices.map(i=>[i,colors[i].split('|').map(n=>n+'  '+suffix(i)).join('|')]));
const all=colors.map((_,i)=>i), digits=all.slice(0,10), exponent=i=>i<10?i:9-i;
const band=(id,title,v,list,fmt=i=>i,extra={})=>select(id,title,v,labels(list,fmt),{color:true,...extra});
add(1,'Mã màu điện trở|Resistor colour code','Đọc giá trị và sai số của điện trở 4 hoặc 5 vòng màu.|Decode resistance and tolerance from four or five bands.','vach mau resistor color code ohm Ω',
  [select('bands','Số vòng màu|Bands',4,{4:'4 vòng|4 bands',5:'5 vòng|5 bands'}),
   band('a','Chữ số thứ nhất|First digit',4,digits.slice(1)),band('b','Chữ số thứ hai|Second digit',7,digits),
   band('c','Chữ số thứ ba|Third digit',0,digits,i=>i,{when:d=>d.bands==='5'}),
   band('mult','Hệ số nhân|Multiplier',2,all,i=>'× '+10**exponent(i)),
   band('tol','Sai số|Tolerance',10,Object.keys(tolerance),i=>'±'+tolerance[i]+'%')],
  'R = N × 10ⁿ   ·   Rₘᵢₙ, Rₘₐₓ = R (1 ± δ/100)',
  'Ghép 2 hoặc 3 chữ số thành N. Vòng kế tiếp cho hệ số nhân, vòng cuối là sai số δ.|Join two or three digits to get N. The next band gives the multiplier and the last gives tolerance δ.',
  'Vàng, tím, đỏ, nhũ vàng cho 47 × 100 = 4,7 kΩ ±5%.|Yellow, violet, red and gold give 47 × 100 = 4.7 kΩ ±5%.',
  'Đọc từ đầu đối diện vòng sai số. Chỉ xét mã thông dụng, không áp dụng cho điện trở 0 Ω hay mã nhiệt độ.|Read from the end opposite the tolerance band. Common codes only, excluding zero-ohm links and temperature bands.',
  ({a,b,c='',mult,tol})=>{
    const r=Number(a+b+c)*10**exponent(Number(mult)), t=tolerance[tol];
    return result([['Điện trở danh định|Nominal resistance',r,'Ω'],['Sai số|Tolerance',t,'%'],['Nhỏ nhất|Minimum',r*(1-t/100),'Ω'],['Lớn nhất|Maximum',r*(1+t/100),'Ω']]);
  });
const componentUnits={r:['Ω','kΩ','MΩ'],c:['pF','nF','µF','mF','F']};
add(1,'Điện trở và tụ điện|Resistors & capacitors','Tính giá trị tương đương khi mắc nối tiếp hoặc song song.|Find the equivalent value of series or parallel components.','R C capacitors resistors equivalent dien dung',
  [select('kind','Linh kiện|Component','r',{r:'Điện trở|Resistor',c:'Tụ điện|Capacitor'}),
   select('mode','Cách mắc|Connection','parallel',{series:'Nối tiếp|Series',parallel:'Song song|Parallel'}),
   select('unit','Đơn vị chung|Shared unit','Ω',d=>Object.fromEntries(componentUnits[d.kind].map(k=>[k,k]))),
   {id:'list',label:'Giá trị, cách nhau bằng dấu chấm phẩy|Values separated by semicolons',value:'1000; 2200; 4700',text:true,wide:true,limit:640}],
  'A = Σ xᵢ   ·   B = 1 / Σ(1/xᵢ)',
  'A dùng cho điện trở nối tiếp và tụ song song. B dùng cho điện trở song song và tụ nối tiếp.|Use A for series resistors and parallel capacitors. Use B for parallel resistors and series capacitors.',
  'Hai điện trở 100 Ω và 300 Ω mắc song song cho 75 Ω.|A 100 Ω and a 300 Ω resistor in parallel give 75 Ω.',
  'Nhập 2 đến 20 linh kiện lý tưởng, cùng đơn vị. Dùng dấu chấm phẩy để tách các số. Bỏ qua sai số và tổn hao.|Enter 2 to 20 ideal components in the same unit, separated by semicolons. Tolerances and losses are excluded.',
  ({kind,mode,unit,list})=>{
    const items=list.split(';');
    check(items.length>=2&&items.length<=20,'Nhập 2–20 số, cách nhau bằng dấu chấm phẩy.|Enter 2–20 values separated by semicolons.','list');
    const values=items.map(str=>parse(str,pos('list'))), sum=values.reduce((a,x)=>a+x,0), inv=1/values.reduce((a,x)=>a+1/x,0);
    const series=kind==='r'?sum:inv, parallel=kind==='r'?inv:sum;
    const rows=[['Nối tiếp|Series',series,unit],['Song song|Parallel',parallel,unit]];
    return result(mode==='series'?rows:rows.reverse());
  });
const supply=()=>pos('v','Điện áp nguồn|Supply voltage','V',12);
add(1,'Mạch phân áp|Voltage divider','Tính điện áp đầu ra có tải hoặc không tải.|Calculate loaded or unloaded output voltage.','divider chia ap R1 R2 vout',
  [supply(),select('mode','Điều kiện tải|Load','open',{open:'Không tải|Unloaded',load:'Có tải|Loaded'}),
   pos('r1','Điện trở R₁|Resistor R₁','kΩ',10),pos('r2','Điện trở R₂|Resistor R₂','kΩ',5),
   pos('rl','Điện trở tải Rʟ|Load resistance Rʟ','kΩ',10,0,1e12,{when:d=>d.mode==='load'})],
  'Uₒ = Uᵢ Rₑ / (R₁ + Rₑ)   ·   I = Uᵢ / (R₁ + Rₑ)',
  'R₁ nối với nguồn, R₂ nối về 0 V. Rₑ bằng R₂ khi hở tải, hoặc R₂ song song Rʟ khi có tải.|R₁ connects to the supply and R₂ to 0 V. Rₑ is R₂ alone or R₂ in parallel with the load Rʟ.',
  'Với 12 V, R₁ = 10 kΩ, R₂ = 5 kΩ, điện áp ra không tải là 4 V.|At 12 V with R₁ = 10 kΩ and R₂ = 5 kΩ the open-circuit output is 4 V.',
  'Mạch DC thuần trở. Kiểm tra công suất điện trở và trở kháng đầu vào của thiết bị đo.|Resistive DC circuit. Check resistor dissipation and meter input impedance.',
  ({v,r1,r2,rl})=>{
    const re=rl?1/(1/r2+1/rl):r2, i=v/(r1+re);
    return result([['Điện áp ra|Output voltage',i*re,'V'],['Dòng nguồn|Supply current',i,'mA'],['Trở nhánh dưới Rₑ|Lower resistance Rₑ',re,'kΩ'],['Công suất R₁|R₁ dissipation',i*i*r1,'mW']]);
  });
const e12=[10,12,15,18,22,27,33,39,47,56,68,82,100];
add(1,'Điện trở hạn dòng LED|LED series resistor','Tính điện trở, mức E12 và công suất tỏa nhiệt cho chuỗi LED.|Find a resistor, E12 value and dissipation for a string of LEDs.','light emitting diode han dong led resistor',
  [supply(),pos('vf','Áp thuận mỗi LED|Forward voltage per LED','V',2),
  num('count','Số LED nối tiếp|LEDs in series','',3,1,1000,{integer:true}),pos('ma','Dòng mong muốn|Target current','mA',20,0,10000)],
  'R = (U − N Vꜰ) / I   ·   P = I² R',
  'Đổi mA sang A. Chọn giá trị E12 bằng hoặc cao hơn R rồi tính lại dòng và công suất trên điện trở.|Convert mA to A. Round R up to an E12 value and recalculate current and resistor dissipation.',
  'Nguồn 12 V, 3 LED 2 V, 20 mA cần 300 Ω. Dùng 330 Ω cho khoảng 18,18 mA.|At 12 V with three 2 V LEDs and 20 mA the target is 300 Ω. Using 330 Ω gives about 18.18 mA.',
  'Chỉ cho một chuỗi DC với Vꜰ xấp xỉ cố định. Xét sai số nguồn, Vꜰ, nhiệt độ và công suất dự phòng trước khi lắp.|One DC string with approximately fixed forward voltage. Check supply and Vꜰ tolerances, temperature and power headroom.',
  ({v,count,vf,ma})=>{
    const delta=v-count*vf;
    check(delta>0,'Nguồn phải lớn hơn tổng áp thuận của các LED.|Supply must exceed the total LED forward voltage.','v');
    const r=delta*1000/ma, scale=10**(Math.floor(Math.log10(r))-1), std=e12.find(n=>n*scale>=r*(1-1e-14))*scale;
    return result([['Điện trở tính toán|Calculated resistance',r,'Ω'],['Giá trị E12|E12 value',std,'Ω'],['Dòng với E12|Current with E12',delta*1000/std,'mA'],['Công suất trên E12|E12 dissipation',delta*delta/std,'W']]);
  });
const cap=()=>pos('c','Điện dung C|Capacitance C','µF',0.1);
add(1,'Hằng số thời gian RC|RC time constant','Tính thời gian nạp, xả và tần số cắt của mạch RC.|Find charge and discharge times and RC cutoff frequency.','filter low pass high pass loc thong thap cao tau fc',
  [pos('r','Điện trở R|Resistance R','kΩ',10),cap()],
  'τ = R C   ·   f꜀ = 1 / (2π τ)',
  'R tính bằng Ω, C bằng F. Sau 1τ, tụ nạp được 63,2% bước áp hoặc còn 36,8% khi xả.|Use Ω and F. After one τ, charge reaches 63.2% of a step or decays to 36.8% during discharge.',
  'R = 10 kΩ và C = 0,1 µF cho τ = 1 ms và f꜀ ≈ 159,15 Hz.|10 kΩ and 0.1 µF give τ = 1 ms and f꜀ ≈ 159.15 Hz.',
  'Mạch RC bậc nhất lý tưởng, bỏ qua trở kháng nguồn và tải ngoài.|Ideal first-order RC circuit, excluding source impedance and external loading.',
  ({r,c})=>result([['Hằng số thời gian τ|Time constant τ',r*c,'ms'],['Tần số cắt −3 dB|−3 dB cutoff',1000/(2*Math.PI*r*c),'Hz'],['Nạp 99,3% (5τ)|99.3% charge (5τ)',5*r*c,'ms']]));
const high='Độ rộng xung cao|High time',low='Thời gian mức thấp|Low time',freq='Tần số f|Frequency f',period='Chu kỳ T|Period T',duty='Hệ số lấp đầy D|Duty cycle D';
const pulse=(t,h)=>result([[freq,1000/t,'Hz'],[period,t,'ms'],[high,h,'ms'],[low,t-h,'ms'],[duty,100*h/t,'%']],'',{duty:h/t});
add(1,'Tạo xung NE555|NE555 timer','Tính thời gian và tần số ở chế độ Astable hoặc Monostable.|Calculate astable timing and monostable pulse width.','555 timer dao dong da hai don on xung',
  [select('mode','Chế độ|Mode','ast',{ast:'Astable · Đa hài|Astable',mono:'Monostable · Đơn ổn|Monostable'}),
   pos('a','Điện trở Rᴀ|Resistor Rᴀ','kΩ',10),pos('b','Điện trở Rʙ|Resistor Rʙ','kΩ',47,0,1e12,{when:d=>d.mode==='ast'}),cap()],
  'tʜ ≈ 0.693 (Rᴀ + Rʙ) C   ·   tʟ ≈ 0.693 Rʙ C   ·   tₘ ≈ 1.1 Rᴀ C',
  'Đa hài có T = tʜ + tʟ và f = 1/T. Đơn ổn chỉ tạo một xung tₘ sau kích. kΩ nhân µF cho ms.|Astable period is tʜ + tʟ with f = 1/T. Monostable gives one pulse tₘ per trigger. kΩ times µF gives ms.',
  'Đơn ổn với 10 kΩ và 0,1 µF tạo xung khoảng 1,1 ms.|A 10 kΩ and 0.1 µF monostable gives about 1.1 ms.',
  'Mạch NE555 cơ bản không diode. Dung sai, rò tụ và giới hạn IC ảnh hưởng kết quả. Kiểm tra datasheet của linh kiện.|Basic NE555 without steering diodes. Tolerances, leakage and IC limits affect timing. Check the component datasheet.',
  ({mode,a,b,c})=>mode==='ast'?pulse(.693*(a+2*b)*c,.693*(a+b)*c):result([[high,1.1*a*c,'ms']]));
add(1,'Tần số và Duty Cycle|Frequency & duty cycle','Quy đổi tần số, chu kỳ, độ rộng xung và tỷ lệ mức cao.|Convert pulse frequency, period, high time and duty cycle.','PWM Hz period pulse ton toff he so lap day',
  [select('mode','Cặp thông số đã biết|Known pair','fd',{fd:'f + D',td:'T + D',fh:'f + tʜ',th:'T + tʜ',hl:'tʜ + tʟ',hd:'tʜ + D'},{wide:true}),
   pos('f',freq,'Hz',1000,0,1e12,{when:d=>d.mode.includes('f')}),pos('t',period,'ms',1,0,1e12,{when:d=>d.mode.includes('t')}),
   num('h',high,'ms',0.4,0,1e12,{when:d=>d.mode.includes('h')}),num('l',low,'ms',0.6,0,1e12,{when:d=>d.mode.includes('l')}),
   num('d',duty,'%',40,0,100,{when:d=>d.mode.includes('d')})],
  'T = 1 / f = tʜ + tʟ   ·   D = 100 tʜ / T',
  'Chu kỳ tính bằng giây khi f tính bằng Hz. Chọn cặp thông số đã biết để suy ra các giá trị còn lại.|Use seconds for T and hertz for f. Select a known pair to derive the remaining quantities.',
  'PWM 1 kHz ở 40% có chu kỳ 1 ms, mức cao 0,4 ms và mức thấp 0,6 ms.|A 1 kHz PWM at 40% has a 1 ms period with 0.4 ms high and 0.6 ms low.',
  'Xung chữ nhật lý tưởng. Ở 0% hoặc 100%, tần số chỉ là tần số đặt của bộ tạo xung.|Ideal rectangular pulses. At 0% or 100%, frequency denotes the generator setting only.',
  ({mode,f,t,h,l,d})=>{
    if(mode==='hd') check(d>0&&h>0,'Cần D và tʜ lớn hơn 0 để tìm chu kỳ.|D and high time must be positive to infer the period.');
    const total=f?1000/f:t??(mode==='hl'?h+l:h*100/d), on=h??(total*(d/100));
    check(total>0&&on<=total*(1+1e-14),'Chu kỳ phải dương và không nhỏ hơn độ rộng xung.|The period must be positive and at least as long as high time.');
    return pulse(total,Math.min(total,on));
  });
})();

// IDs are explicit so skipped duplicates never renumber existing tools.
EIW.extraElectronics = (() => {
const {pos,num,select,check,result}=EIW;
const tools=[];
function add(id,title,desc,keywords,fields,formula,guide,example,limits,solve){
  tools.push({id,group:1,title,desc,keywords,fields,formula,guide,example,limits,solve});
}
/* Dãy giá trị chuẩn */
const E24=[1.0,1.1,1.2,1.3,1.5,1.6,1.8,2.0,2.2,2.4,2.7,3.0,3.3,3.6,3.9,4.3,4.7,5.1,5.6,6.2,6.8,7.5,8.2,9.1];
const E6=[1.0,1.5,2.2,3.3,4.7,6.8];
const decade=v=>{const e=Math.floor(Math.log10(v)+1e-12);return [e,v/10**e];};
const up=(v,series)=>{const [e,m]=decade(v);const x=series.find(s=>s>=m*(1-8*Number.EPSILON));return (x===undefined?10:x)*10**e;};
const nearest=(v,series)=>{const [e,m]=decade(v);let best=series[0],d=Infinity;for(const c of [...series,10]){const k=Math.abs(c-m);if(k<d){d=k;best=c;}}return best*10**e;};

/* ---- 2. Bộ lọc RC/LC ---- */
add('ET30','Bộ lọc RC và LC|RC & LC filters','Tính tần số cắt, độ suy hao và góc pha của bộ lọc RC hoặc LC.|Find cut-off frequency, attenuation and phase of RC or LC filters.','bo loc rc lc low pass high pass thap qua cao qua tan so cat cutoff suy hao db filter',
  [select('type','Loại bộ lọc|Filter type','lpf',{lpf:'RC thông thấp|RC low-pass',hpf:'RC thông cao|RC high-pass',lc:'LC thông thấp (có tải R)|LC low-pass (with load R)'},{wide:true}),
   pos('r','Điện trở R (LC: điện trở tải)|Resistor R (LC: load resistor)','Ω',10000),pos('c','Tụ điện C|Capacitor C','nF',10),
   {...pos('l','Cuộn cảm L|Inductor L','mH',10),when:d=>d.type==='lc'},
   pos('f','Tần số cần xét f|Frequency of interest f','Hz',1000)],
  'RC: x = 2πfRC · LPF = 1/√(1 + x²) · HPF = x/√(1 + x²) · LC: f₀ = 1/(2π√(LC)), Q = R√(C/L)',
  'RC có tần số cắt 1/(2πRC). Với LC, f₀ là tần số riêng. Tần số cắt tại −3,01 dB phụ thuộc Q. Tại f₀, tỷ số biên độ bằng Q.|RC cutoff is 1/(2πRC). For LC, f₀ is the natural frequency. The −3.01 dB cutoff depends on Q. The magnitude at f₀ equals Q.',
  'RC thông thấp với R = 10 kΩ, C = 10 nF có fc ≈ 1591,5 Hz. Ở 1000 Hz tín hiệu suy hao khoảng 1,45 dB và trễ pha 32,1°.|An RC low-pass with R = 10 kΩ and C = 10 nF has fc ≈ 1591.5 Hz. At 1000 Hz it attenuates by about 1.45 dB with a 32.1° phase lag.',
  'Bộ lọc không tải (RC) hoặc tải thuần trở (LC), linh kiện lý tưởng. Chưa tính nội trở nguồn, ESR của tụ, điện trở cuộn dây và độ lệch do dung sai.|Unloaded RC or resistive-load LC with ideal parts. Source resistance, capacitor ESR, inductor resistance and tolerance are excluded.',
  ({type,r,c,l=0,f})=>{
    const C=c*1e-9;
    if(type==='lc'){
      const L=l*1e-3, f0=1/(2*Math.PI*Math.sqrt(L*C)), x=f/f0, q=r*Math.sqrt(C/L);
      const mag=1/Math.hypot(1-x*x,x/q), ph=-Math.atan2(x/q,1-x*x)*180/Math.PI;
      // Solve (1-x²)² + x²/Q² = 2 without cancellation for small Q.
      const a=1/(q*q)-2, h=Math.hypot(a,2);
      const fc=f0*Math.sqrt(a>0?2/(h+a):(h-a)/2);
      return result([['Tần số cắt −3 dB|Cutoff −3 dB',fc,'Hz'],['Tần số riêng f₀|Natural frequency f₀',f0,'Hz'],['Trở kháng đặc tính Z₀|Characteristic impedance Z₀',Math.sqrt(L/C),'Ω'],['Hệ số phẩm chất Q|Quality factor Q',q,''],
        ['Độ lợi tại f|Gain at f',20*Math.log10(mag),'dB'],['Tỷ số biên độ|Amplitude ratio',mag,''],['Góc pha tại f|Phase at f',ph,'°']],
        q>Math.SQRT1_2?'Q > 1/√2 nên có đỉnh độ lợi dưới f₀.|Q > 1/√2 produces a gain peak below f₀.':'');
    }
    const fc=1/(2*Math.PI*r*C), x=f/fc;
    const mag=type==='lpf'?1/Math.sqrt(1+x*x):x/Math.sqrt(1+x*x);
    const ph=type==='lpf'?-Math.atan(x)*180/Math.PI:Math.atan(1/x)*180/Math.PI;
    return result([['Tần số cắt fc|Cut-off frequency fc',fc,'Hz'],['Hằng số thời gian τ = RC|Time constant τ = RC',r*C*1000,'ms'],
      ['Độ lợi tại f|Gain at f',20*Math.log10(mag),'dB'],['Tỷ số biên độ|Amplitude ratio',mag,''],['Góc pha tại f|Phase at f',ph,'°']]);
  });

/* ---- 3. Op-amp ---- */
add('ET31','Khuếch đại Op-amp|Op-amp amplifier','Chọn điện trở cho mạch khuếch đại đảo, không đảo hoặc cộng đảo theo độ lợi mong muốn.|Choose resistors for inverting, non-inverting or summing amplifiers from the target gain.','op amp khuech dai dao khong dao cong opamp gain lm358 tl081 dien tro do loi',
  [select('cfg','Cấu hình|Configuration','inv',{inv:'Khuếch đại đảo|Inverting',noninv:'Khuếch đại không đảo|Non-inverting',sum:'Cộng đảo hai ngõ vào|Inverting summer, two inputs'},{wide:true}),
   {...pos('g','Độ lớn hệ số khuếch đại|Target gain magnitude','',10,0,1e4),when:d=>d.cfg!=='sum'},
   {...pos('g1','Độ lợi ngõ vào V₁ (lần)|Gain for V₁ (times)','',2,0,1e4),when:d=>d.cfg==='sum'},
   {...pos('g2','Độ lợi ngõ vào V₂ (lần)|Gain for V₂ (times)','',5,0,1e4),when:d=>d.cfg==='sum'},
   pos('rb','Điện trở cơ sở (Rin, Rg hoặc Rf)|Base resistance (Rin, Rg or Rf)','kΩ',10),
   pos('vin','Biên độ ngõ vào|Input amplitude','V',0.1),pos('rail','Điện áp nguồn ±|Supply rail ±','V',12),pos('gbw','Tích độ lợi-băng thông GBW|Gain-bandwidth product GBW','MHz',1)],
  'Vₒ = −(Rf/Rᵢₙ) Vᵢ   ·   Vₒ = (1 + Rf/R_g) Vᵢ   ·   Vₒ = −Rf (V₁/R₁ + V₂/R₂)',
  'Nhập độ lớn hệ số khuếch đại. Mạch cộng giả định hai tín hiệu cùng pha và cùng biên độ. Băng thông ước tính bằng GBW chia cho độ lợi nhiễu.|Enter gain magnitudes. The summer assumes equal amplitudes and in-phase inputs. Bandwidth is estimated as GBW divided by noise gain.',
  'Mạch đảo độ lợi 10 với Rᵢₙ = 10 kΩ cần Rf = 100 kΩ. Với GBW 1 MHz băng thông khoảng 91 kHz.|An inverting stage with gain 10 and Rᵢₙ = 10 kΩ needs Rf = 100 kΩ. With 1 MHz GBW the bandwidth is about 91 kHz.',
  'Op-amp lý tưởng, không tính điện áp offset, dòng phân cực, tốc độ biến thiên điện áp (slew rate) và dải điện áp ra thực. Op-amp không rail-to-rail thường chỉ ra được cách nguồn khoảng 1 đến 2 V.|Ideal op-amp: offset, bias current, slew rate and real output swing are excluded. Non rail-to-rail op-amps typically swing within 1 to 2 V of the supply.',
  ({cfg,g=0,g1=0,g2=0,rb,vin,rail,gbw})=>{
    let rows,gain,ng,vo;
    if(cfg==='inv'){
      const rf=g*rb, rf2=nearest(rf,E24); gain=rf2/rb; ng=1+gain; vo=gain*vin;
      rows=[['Rᵢₙ (chọn)|Rᵢₙ (chosen)',rb,'kΩ'],['Rf tính được|Rf required',rf,'kΩ'],['Rf chuẩn E24|Rf nearest E24',rf2,'kΩ'],['Độ lợi thực (đảo dấu)|Real gain (inverting)',-gain,'×']];
    } else if(cfg==='noninv'){
      check(g>=1,'Độ lợi không đảo phải từ 1 trở lên.|Non-inverting gain must be 1 or more.','g');
      if(g===1) { gain=1; ng=1; vo=vin; rows=[['Rf|Rf',0,'kΩ'],['R_g|R_g','∞','']]; }
      else {
        const rf=(g-1)*rb, rf2=nearest(rf,E24); gain=1+rf2/rb; ng=gain; vo=gain*vin;
        rows=[['R_g (chọn)|R_g (chosen)',rb,'kΩ'],['Rf tính được|Rf required',rf,'kΩ'],['Rf chuẩn E24|Rf nearest E24',rf2,'kΩ'],['Độ lợi thực|Real gain',gain,'×']];
      }
    } else {
      const r1=rb/g1, r2=rb/g2, r1s=nearest(r1,E24), r2s=nearest(r2,E24), ga=rb/r1s, gb=rb/r2s;
      gain=ga+gb; ng=1+gain; vo=gain*vin;
      rows=[['Rf (chọn)|Rf (chosen)',rb,'kΩ'],['R₁ chuẩn E24|R₁ nearest E24',r1s,'kΩ'],['R₂ chuẩn E24|R₂ nearest E24',r2s,'kΩ'],['Độ lợi V₁ thực (đảo dấu)|Real gain V₁ (inverting)',-ga,'×'],['Độ lợi V₂ thực (đảo dấu)|Real gain V₂ (inverting)',-gb,'×']];
    }
    rows.push(['Băng thông ước tính|Estimated bandwidth',gbw*1000/ng,'kHz'],['Biên độ ra lý tưởng|Ideal output amplitude',vo,'V']);
    return result(rows,vo>=rail?'Biên độ lý tưởng chạm hoặc vượt nguồn. Kiểm tra giới hạn điện áp ra của IC.|Ideal amplitude reaches or exceeds the rail. Check the IC output swing.':vo>rail-1.5?'Biên độ cách nguồn dưới 1,5 V. Khả năng cắt xén phụ thuộc IC và tải.|Less than 1.5 V of headroom. Clipping depends on the IC and load.':'');
  });

/* ---- 5. Tụ lọc nguồn và gợn sóng ---- */
add('ET33','Tụ lọc nguồn và gợn sóng|Smoothing capacitor & ripple','Tính điện dung tụ lọc sau chỉnh lưu hoặc gợn sóng khi biết tụ.|Size the smoothing capacitor after a rectifier, or find the ripple for a given capacitor.','tu loc nguon gon song ripple chinh luu cau smoothing capacitor bridge rectifier dien dung',
  [select('solve','Cần tìm|Solve for','c',{c:'Điện dung C từ gợn sóng cho phép|Capacitance C from allowed ripple',r:'Gợn sóng từ tụ C đã có|Ripple from an existing C'},{wide:true}),
   select('rect','Kiểu chỉnh lưu|Rectifier','bridge',{bridge:'Cầu 4 diode (toàn sóng)|Bridge, 4 diodes (full-wave)',half:'Nửa sóng 1 diode|Half-wave, 1 diode'}),
   pos('vrms','Điện áp xoay chiều hiệu dụng sau biến áp|Transformer secondary AC (RMS)','V',12),num('drop','Sụt áp mỗi diode|Drop per diode','V',0.7,0,5),
   pos('i','Dòng tải|Load current','mA',500),pos('f','Tần số lưới điện|Mains frequency','Hz',50),
   {...pos('dv','Gợn sóng đỉnh-đỉnh cho phép|Allowed peak-to-peak ripple','V',1),when:d=>d.solve==='c'},
   {...pos('c','Điện dung C hiện có|Existing capacitance C','µF',4700),when:d=>d.solve==='r'}],
  'ΔV ≈ I/(m f C) · C ≈ I/(m f ΔV) · Vpk ≈ √2 Vrms − n VD',
  'm là số xung nạp mỗi chu kỳ lưới. Vₚₖ là đỉnh sau diode, n là số diode dẫn (2 với cầu, 1 với nửa sóng). Điện áp thấp nhất Vₘᵢₙ phải cao hơn điện áp tối thiểu mạch ổn áp phía sau cần.|m is the charge pulses per mains cycle. Vₚₖ is the peak after the diodes and n the diodes in conduction (2 for a bridge, 1 for half-wave). The minimum voltage Vₘᵢₙ must stay above what the regulator needs.',
  '12 V AC, tải 500 mA, 50 Hz, cầu diode, gợn sóng 1 V đỉnh-đỉnh cần khoảng 5000 µF (chọn chuẩn 6800 µF), Vₚₖ ≈ 15,57 V.|12 V AC, 500 mA, 50 Hz, bridge, 1 V peak-to-peak ripple needs about 5000 µF (standard 6800 µF) and Vₚₖ ≈ 15.57 V.',
  'Khi tìm C, điện áp tính theo gợn đặt trước, gợn với tụ E6 được ghi riêng. Giả sử tải dòng không đổi và gợn nhỏ. Chưa xét ESR, dòng gợn cho phép, dung sai và điện áp không tải. Kiểm tra các thông số này trước khi chọn tụ.|When sizing C, voltages use the target ripple. Ripple with the E6 capacitor is shown separately. Assumes constant current and small ripple. Check ESR, ripple current rating, tolerances and no-load voltage before selecting a capacitor.',
  ({solve,rect,vrms,drop,i,f,dv=0,c=0})=>{
    const m=rect==='bridge'?2:1, nd=rect==='bridge'?2:1, I=i/1000;
    const vpk=Math.SQRT2*vrms-nd*drop;
    check(vpk>0,'Điện áp đỉnh sau diode không dương. Kiểm tra điện áp và sụt áp diode.|Peak voltage after the diodes is not positive. Check voltage and diode drop.','vrms');
    let ripple, cuf;
    if(solve==='c'){ ripple=dv; cuf=I/(m*f*dv)*1e6; }
    else { cuf=c; ripple=I/(m*f*c*1e-6); }
    check(ripple<vpk,'Gợn sóng lớn hơn điện áp đỉnh, tụ quá nhỏ so với tải.|Ripple exceeds the peak voltage; the capacitor is too small for the load.',solve==='c'?'dv':'c');
    const vdc=vpk-ripple/2;
    const rows=[];
    if(solve==='c') rows.push(['Điện dung cần thiết C|Required capacitance C',cuf,'µF'],['Giá trị chuẩn E6 (làm tròn lên)|Standard E6 value (rounded up)',up(cuf,E6),'µF']);
    else rows.push(['Gợn sóng đỉnh-đỉnh ΔV|Peak-to-peak ripple ΔV',ripple,'V']);
    rows.push(['Điện áp đỉnh Vₚₖ|Peak voltage Vₚₖ',vpk,'V'],['Điện áp thấp nhất Vₘᵢₙ|Minimum voltage Vₘᵢₙ',vpk-ripple,'V'],['Điện áp một chiều trung bình|Average DC voltage',vdc,'V'],
      ['Gợn sóng so với điện áp DC|Ripple relative to DC',100*ripple/vdc,'%'],['Tần số gợn sóng|Ripple frequency',m*f,'Hz'],['Mốc tham khảo 1,25 × Vpk|Reference level 1.25 × Vpk',1.25*vpk,'V']);
    if(solve==='c')rows.push(['Gợn với tụ E6|Ripple with E6 capacitor',I*1e6/(m*f*rows[1][1]),'V']);
    return result(rows,ripple>0.2*vpk?'Gợn vượt 20% điện áp đỉnh. Mô hình gợn nhỏ có thể sai lệch đáng kể.|Ripple exceeds 20% of peak. The small-ripple model may be inaccurate.':'');
  });

/* ---- 6. Buck / Boost ---- */
add('ET34','Nguồn xung buck và boost|Buck & boost converter','Tính duty, cuộn cảm và tụ ra cho mạch buck hoặc boost cơ bản.|Find duty cycle, inductor and output capacitor for a basic buck or boost converter.','nguon xung buck boost dc dc converter cuon cam inductor duty smps giam ap tang ap',
  [select('topo','Kiểu mạch|Topology','buck',{buck:'Buck (giảm áp)|Buck (step-down)',boost:'Boost (tăng áp)|Boost (step-up)'}),
   pos('vin','Điện áp vào Vᵢₙ|Input voltage Vᵢₙ','V',12),pos('vout','Điện áp ra Vₒᵤₜ|Output voltage Vₒᵤₜ','V',5),pos('iout','Dòng ra Iₒᵤₜ|Output current Iₒᵤₜ','A',2),
   pos('fsw','Tần số đóng cắt f_sw|Switching frequency f_sw','kHz',100),pos('ripple','Gợn sóng dòng cuộn cảm|Inductor ripple current','% dòng|% of current',30,0,200),
   pos('dv','Gợn sóng điện áp ra cho phép (đỉnh-đỉnh)|Allowed output ripple (p-p)','mV',50),pos('eta','Hiệu suất ước tính η|Estimated efficiency η','%',90,0,100)],
  'Buck: D = Vₒ / Vᵢ   ·   L = Vₒ (1 − D) / (ΔIₗ f)   ·   C = ΔIₗ / (8 f ΔVₒ)   ·   Boost: D = 1 − Vᵢ / Vₒ   ·   L = Vᵢ D / (ΔIₗ f)   ·   C = Iₒ D / (f ΔVₒ)',
  'D là duty lý tưởng trong chế độ dòng liên tục. Dòng vào ước tính có tính hiệu suất. ΔI là gợn đỉnh-đỉnh theo tỷ lệ dòng ra với buck, dòng vào ước tính với boost.|D is ideal CCM duty. Estimated input current includes efficiency. Peak-to-peak ripple is a fraction of output current for buck or estimated input current for boost.',
  'Buck 12 V xuống 5 V, 2 A, 100 kHz, gợn sóng 30%, 50 mV cho duty 41,7%, L ≈ 48,6 µH, C ≈ 15 µF, dòng đỉnh cuộn cảm 2,3 A.|A 12 V to 5 V, 2 A buck at 100 kHz with 30% ripple and 50 mV needs duty 41.7%, L ≈ 48.6 µH, C ≈ 15 µF and a 2.3 A inductor peak.',
  'Chỉ là ước tính ban đầu. Chưa tính ESR của tụ (thường quyết định gợn sóng thực), sụt áp diode và MOSFET, chế độ gián đoạn, ổn định vòng điều khiển và nhiệt. Hãy mô phỏng và thử nghiệm trước khi chế tạo.|Initial estimate only. Capacitor ESR (often dominant in real ripple), diode and MOSFET drops, discontinuous mode, loop stability and thermal design are excluded. Simulate and test before building.',
  ({topo,vin,vout,iout,fsw,ripple,dv,eta})=>{
    check(ripple<200,'Gợn phải dưới 200% để dòng cuộn cảm liên tục.|Ripple must be below 200% for continuous conduction.','ripple');
    const f=fsw*1000, V=dv/1000, e=eta/100;
    if(topo==='buck') check(vout<vin,'Buck cần Vₒᵤₜ nhỏ hơn Vᵢₙ.|A buck needs Vₒᵤₜ below Vᵢₙ.','vout');
    else check(vout>vin,'Boost cần Vₒᵤₜ lớn hơn Vᵢₙ.|A boost needs Vₒᵤₜ above Vᵢₙ.','vout');
    const iin=vout*iout/(vin*e);
    let d,dil,L,C,ipk,vsw;
    if(topo==='buck'){ d=vout/vin; dil=ripple/100*iout; L=vout*(1-d)/(dil*f); C=dil/(8*f*V); ipk=iout+dil/2; vsw=vin; }
    else { d=1-vin/vout; dil=ripple/100*iin; L=vin*d/(dil*f); C=iout*d/(f*V); ipk=iin+dil/2; vsw=vout; }
    const Lu=L*1e6;
    check(d>0&&d<1&&Lu>0,'Tỷ số điện áp ngoài phạm vi tính.|Voltage ratio outside numerical range.','vout');
    return result([['Duty lý tưởng D|Ideal duty cycle D',100*d,'%'],['Cuộn cảm L tính được|Required inductance L',Lu,'µH'],['Cuộn cảm chuẩn E6 (làm tròn lên)|Standard E6 inductor (rounded up)',up(Lu,E6),'µH'],
      ['Gợn sóng dòng cuộn cảm ΔIₗ|Inductor ripple ΔIₗ',dil,'A'],['Dòng đỉnh cuộn cảm|Inductor peak current',ipk,'A'],['Dòng vào trung bình|Average input current',iin,'A'],
      ['Tụ ra tối thiểu C|Minimum output capacitor C',C*1e6,'µF'],['Ứng suất áp lý tưởng, chưa kể xung quá áp|Ideal voltage stress, excluding spikes',vsw,'V']],
      d>0.9||d<0.1?'Duty quá cực đoan (dưới 10% hoặc trên 90%), mạch khó ổn định. Cân nhắc kiểu mạch khác.|Extreme duty cycle (below 10% or above 90%) is hard to regulate. Consider another topology.':'');
  });

/* ---- 7. LED và nhiều LED ---- */
add('ET35','Điện trở cho nhiều nhánh LED|Parallel LED strings','Tính điện trở E24 cho từng nhánh LED, tổng dòng và công suất nguồn.|Calculate an E24 resistor for each LED string, total current and supply power.','led dien tro han dong nhieu led noi tiep song song series parallel current limiting resistor',
  [pos('vs','Điện áp nguồn|Supply voltage','V',12),pos('vf','Điện áp thuận mỗi LED Vf|Forward voltage per LED Vf','V',2),pos('il','Dòng mỗi LED If|Current per LED If','mA',20),
   pos('ns','Số LED nối tiếp trong mỗi nhánh|LEDs in series per string','',3,1,100,{integer:true}),pos('np','Số nhánh song song (mỗi nhánh một điện trở)|Parallel strings (one resistor each)','',2,1,1000,{integer:true})],
  'R = (Vₛ − nₛ Vf) / If   ·   I = (Vₛ − nₛ Vf) / R_E24   ·   P = I² R_E24   ·   I_total = nₚ I',
  'Mỗi nhánh nối tiếp có một điện trở riêng. Nhiều nhánh song song mỗi nhánh một điện trở cho dòng đều hơn là nhiều LED song song chung một điện trở. Điện trở chuẩn E24 được làm tròn lên để dòng danh định không vượt giá trị đặt.|Each series string has its own resistor. Several parallel strings each with a resistor share current better than parallel LEDs on one resistor. The E24 resistor is rounded up so nominal current does not exceed the target.',
  'Nguồn 12 V, LED 2 V, 20 mA, 3 LED nối tiếp, 2 nhánh cần R = 300 Ω mỗi nhánh (0,12 W), tổng dòng 40 mA.|A 12 V supply, 2 V LEDs at 20 mA, 3 in series and 2 strings need 300 Ω per string (0.12 W) and 40 mA total.',
  'Vf thay đổi theo dòng, nhiệt độ và loại LED (đỏ khoảng 2 V, trắng và xanh khoảng 3 V trở lên), hãy lấy theo datasheet. Điện trở không phù hợp cho LED công suất lớn, hãy dùng bộ điều khiển dòng không đổi.|Vf varies with current, temperature and LED colour (red about 2 V, white and blue about 3 V or more), so take it from the datasheet. A resistor is unsuitable for high-power LEDs; use a constant-current driver.',
  ({vs,vf,il:ic,ns,np})=>{
    const vd=vs-ns*vf;
    check(vd>0,'Điện áp nguồn phải lớn hơn tổng Vf của các LED nối tiếp.|Supply must exceed the total forward voltage of the LEDs in series.','vs');
    const I=ic/1000, R=vd/I, Rs=up(R,E24), Ia=vd/Rs;
    return result([['Điện trở tính được R|Required resistor R',R,'Ω'],['Điện trở chuẩn E24 (làm tròn lên)|Standard E24 resistor (rounded up)',Rs,'Ω'],['Dòng thực mỗi LED|Actual current per LED',Ia*1000,'mA'],
      ['Công suất tỏa trên mỗi điện trở|Power in each resistor',vd*Ia,'W'],['Công suất điện trở nên chọn (≥ 2 lần)|Suggested resistor rating (≥ 2×)',2*vd*Ia,'W'],
      ['Tổng dòng từ nguồn|Total supply current',np*Ia*1000,'mA'],['Tổng công suất từ nguồn|Total supply power',vs*np*Ia,'W'],['Phần điện áp nguồn dành cho LED|Supply share used by LEDs',100*ns*vf/vs,'%']],
      vd<1||vd/vs<0.15?'Điện áp rơi trên điện trở rất nhỏ, dòng LED sẽ thay đổi mạnh theo điện áp nguồn và Vf. Cân nhắc bộ điều khiển dòng.|The voltage across the resistor is very small, so LED current will swing with supply and Vf. Consider a current driver.':'');
  });
return tools;
})();
