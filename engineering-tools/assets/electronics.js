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
