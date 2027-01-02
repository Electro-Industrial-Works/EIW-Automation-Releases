'use strict';
/* EIW Engineering Tools - bổ sung nhóm Điện công nghiệp.
   QUAN TRỌNG: ID công cụ (ETxx) được gán tự động theo thứ tự add().
   Tệp này phải được nạp SAU mechanics.js để không làm lệch ID ET01-ET20 hiện có. */
(() => {
const {add,pos,num,select,check,result,positiveSeries,fitsComputed,local}=EIW;
const phase=()=>select('ph','Nguồn AC|AC supply',3,{1:'1 pha|Single phase',3:'3 pha cân bằng|Balanced three-phase'});
const k=ph=>ph==='3'?Math.sqrt(3):1;
const tan=pf=>Math.sqrt(Math.max(0,1-pf*pf))/pf;

/* ---- 1. Bù công suất phản kháng ---- */
add(0,'Bù công suất phản kháng|Power factor correction','Tính dung lượng tụ bù kVAr để nâng cos φ lên giá trị mục tiêu.|Find the capacitor kVAr needed to raise power factor to a target.','tu bu cos phi power factor correction capacitor kvar bu cong suat phan khang',
  [phase(),pos('p','Công suất tác dụng P|Active power P','kW',100),pos('u','Điện áp U (3 pha dùng áp dây)|Voltage U (line-to-line for 3 phases)','V',380,0,1e6),
   pos('pf1','cos φ hiện tại|Present cos φ','',0.8,0,1),pos('pf2','cos φ mục tiêu|Target cos φ','',0.95,0,1)],
  'Q꜀ = P (tan φ₁ − tan φ₂)   ·   I = 1000 P / (k U cos φ)',
  'Q꜀ là công suất phản kháng cần bù (kVAr). Dòng dây trước và sau khi bù cho biết mức giảm tải cho dây, CB và biến áp. k = 1 hoặc √3.|Q꜀ is the reactive power to supply (kVAr). Line currents before and after show the relief on cables, breakers and the transformer. k = 1 or √3.',
  'P = 100 kW, 380 V 3 pha, nâng cos φ từ 0,80 lên 0,95 cần khoảng 42,13 kVAr. Dòng giảm từ 189,9 A xuống 159,9 A.|P = 100 kW at 380 V three-phase, raising cos φ from 0.80 to 0.95 needs about 42.13 kVAr. Current drops from 189.9 A to 159.9 A.',
  'Áp dụng cho tải cảm ổn định, dạng sóng hình sin. Cấp tụ chỉ để so sánh tại điện áp làm việc. Kiểm tra thay đổi tải, sóng hài, cộng hưởng và nguy cơ bù dư với kỹ sư điện.|Steady inductive load and sinusoidal waveforms only. Bank sizes are illustrative at operating voltage. Have an electrical engineer assess load variation, harmonics, resonance and overcompensation.',
  ({ph,p,u,pf1,pf2})=>{
    check(pf2>pf1,'cos φ mục tiêu phải lớn hơn cos φ hiện tại.|Target cos φ must be greater than the present value.','pf2');
    const q=p*(tan(pf1)-tan(pf2)), a=k(ph)*u;
    const i1=1000*p/(a*pf1), i2=1000*p/(a*pf2);
    const rows=[['Dung lượng bù cần thiết Q꜀|Required correction Q꜀',q,'kVAr']];
    const step=positiveSeries(q,[2.5,5,7.5,10,12.5,15,20,25,30,40,50,60,75,100,125,150,200,250,300,400,500,600],fitsComputed);
    const bank=step!==undefined && fitsComputed(step,p*tan(pf1))?step:null;
    if(bank) rows.push(['Cấp tụ bù tham khảo (làm tròn lên)|Reference bank size (rounded up)',bank,'kVAr']);
    rows.push(['Công suất biểu kiến trước bù|Apparent power before',p/pf1,'kVA'],['Công suất biểu kiến mục tiêu|Target apparent power',p/pf2,'kVA'],
      ['Dòng dây trước bù|Line current before',i1,'A'],['Dòng dây tại cos φ mục tiêu|Line current at target PF',i2,'A'],['Dòng giảm tại mục tiêu|Current reduction at target',100*(1-i2/i1),'%']);
    if(bank) rows.push(['cos φ với cấp tụ tham khảo|Power factor with reference bank',p/Math.hypot(p,p*tan(pf1)-bank),'']);
    return result(rows,bank?'':step?'Cấp làm tròn lên sẽ bù dư. Cần cấp nhỏ hơn hoặc điều chỉnh tự động.|Rounding up would overcompensate. A finer step or automatic control is needed.':'Q꜀ vượt dãy tham khảo. Chia thành nhiều bộ tụ.|Q꜀ exceeds the example series. Split into several banks.');
  });

/* ---- 2. Công suất biến áp ---- */
add(0,'Công suất biến áp|Transformer sizing','Ước tính kVA biến áp từ tổng tải, hệ số sử dụng, đồng thời và dự phòng.|Estimate transformer kVA from connected load, utilisation, coincidence and growth.','bien ap transformer kva may bien ap chon cong suat he so dong thoi',
  [pos('p','Tổng công suất lắp đặt P|Total installed power P','kW',200),pos('ku','Hệ số sử dụng kᵤ|Utilisation factor kᵤ','',0.75,0,1),pos('ks','Hệ số đồng thời kₛ|Coincidence factor kₛ','',0.8,0,1),
   pos('pf',"Hệ số công suất cos φ|Power factor cos φ",'',0.85,0,1),num('g','Dự phòng phát triển|Growth reserve','%',20,0,200)],
  'P꜀ = P kᵤ kₛ   ·   S = P꜀ / cos φ   ·   Sₙ ≥ S (1 + g/100)',
  'P꜀ là công suất tính toán. S là công suất biểu kiến cần cấp. Sₙ chọn từ dãy biến áp tham khảo gần nhất không nhỏ hơn S có dự phòng. Nhập số tổng hợp cho cả nhóm tải.|P꜀ is the design demand. S is the apparent power to supply. Sₙ is the nearest example size not below S plus reserve. Enter aggregated values for the whole load group.',
  'P = 200 kW, kᵤ = 0,75, kₛ = 0,8, cos φ = 0,85, dự phòng 20% cho S = 141,2 kVA, 169,4 kVA có dự phòng, chọn 200 kVA.|P = 200 kW, kᵤ = 0.75, kₛ = 0.8, cos φ = 0.85 and 20% reserve give S = 141.2 kVA, 169.4 kVA with reserve, so choose 200 kVA.',
  'Chỉ ước tính sơ bộ. Chưa tính dòng khởi động động cơ lớn, tải méo hài, nhiệt độ môi trường, tổn thất không tải và điều kiện của đơn vị điện lực. Xác nhận với nhà sản xuất và quy định địa phương.|Preliminary only. Large motor starting, harmonic loads, ambient temperature, no-load losses and utility requirements are excluded. Confirm with the manufacturer and local rules.',
  ({p,ku,ks,pf,g})=>{
    const pc=p*ku*ks, s=pc/pf, sr=s*(1+g/100);
    const sn=positiveSeries(sr*(1-4*Number.EPSILON),[25,50,63,75,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500]);
    const rows=[['Công suất tính toán P꜀|Design demand P꜀',pc,'kW'],['Công suất biểu kiến S|Apparent power S',s,'kVA'],['S có dự phòng|S with reserve',sr,'kVA']];
    if(sn) rows.push(['Biến áp tham khảo Sₙ|Reference transformer Sₙ',sn,'kVA'],['Mức mang tải hiện tại|Present loading',100*s/sn,'%']);
    return result(rows,sn?'':'Vượt dãy 2500 kVA. Cần chia nhiều máy hoặc tra hãng.|Above 2500 kVA. Split across units or check the manufacturer.');
  });

/* ---- 3. Khởi động sao-tam giác ---- */
add(0,'Khởi động sao-tam giác|Star-delta starting','So sánh dòng và mô-men lúc khởi động trực tiếp và khởi động ở sao.|Compare line current and torque for direct-on-line and star starting.','sao tam giac star delta khoi dong dong co contactor y delta',
  [pos('i','Dòng định mức động cơ Iₙ|Motor rated current Iₙ','A',15),pos('ilr','Bội số dòng khởi động trực tiếp Iₗᵣ/Iₙ|DOL current ratio Iₗᵣ/Iₙ','',6,0,20),
   pos('tst','Bội số mô-men khởi động trực tiếp Tₛₜ/Tₙ|DOL torque ratio Tₛₜ/Tₙ','',1.5,0,10),num('tl','Mô-men cản lúc khởi động|Load torque at start','% Tₙ',30,0,300)],
  'I_Y = I_DOL / 3   ·   T_Y = T_DOL / 3',
  'Lúc khởi động ở sao, điện áp cuộn dây bằng điện áp dây chia √3. Dòng dây và mô-men xấp xỉ một phần ba so với khởi động trực tiếp ở tam giác. Dùng tỷ số dòng và mô-men từ nhà sản xuất.|At star starting, winding voltage is line voltage divided by √3. Line current and torque are about one third of direct starting in delta. Use manufacturer data for both ratios.',
  'Iₙ = 15 A, Iₗᵣ/Iₙ = 6, Tₛₜ/Tₙ = 1,5: dòng khởi động giảm từ 90 A còn 30 A, mô-men sao 0,5 Tₙ. Mỗi cực contactor sao lúc đầu dẫn khoảng 30 A.|Iₙ = 15 A, Iₗᵣ/Iₙ = 6, Tₛₜ/Tₙ = 1.5: starting current falls from 90 A to 30 A and star torque is 0.5 Tₙ. Each star contactor pole initially carries about 30 A.',
  'Động cơ phải đấu tam giác ở điện áp lưới (ví dụ 380/660 V đấu Δ ở 380 V). Tải có mô-men cản lớn lúc đầu (máy nén, băng tải đầy) có thể không tăng tốc ở sao. Chuyển sao sang tam giác gây xung dòng nhất thời. Đây là dòng làm việc, không phải định mức chọn contactor. Tra bảng phối hợp của hãng theo sơ đồ thực tế.|The motor must be delta-connected at the line voltage (for example 380/660 V in delta at 380 V). High breakaway loads may not accelerate in star. The star to delta changeover causes a current transient. Operating currents are not contactor ratings. Use manufacturer coordination tables for the actual wiring.',
  ({i,ilr,tst,tl})=>{
    const ty=tst/3, tload=tl/100;
    const rows=[['Dòng khởi động trực tiếp|DOL starting current',i*ilr,'A'],['Dòng dây lúc khởi động ở sao|Starting line current in star',i*ilr/3,'A'],
      ['Mô-men khởi động ở sao|Star starting torque',ty,'× Tₙ'],['Mô-men cản|Load torque',tload,'× Tₙ'],
      ['Dòng mỗi cuộn khi chạy Δ định mức|Winding current at rated delta load',i/Math.sqrt(3),'A'],['Dòng mỗi cực contactor sao lúc khởi động|Initial current per star contactor pole',i*ilr/3,'A']];
    return result(rows,ty<=tload?'Mô-men ở sao không thắng được mô-men cản, động cơ có thể không khởi động.|Star torque does not exceed load torque, so the motor may not start.':'');
  });

/* ---- 4. Dòng ngắn mạch ---- */
add(0,'Dòng ngắn mạch ước tính|Short-circuit current','Ước tính dòng ngắn mạch 3 pha tại thứ cấp biến áp và tại tải cuối cáp.|Estimate three-phase fault current at the transformer secondary and at the cable end.','ngan mach short circuit fault current isc bien ap kA kha nang cat cb',
  [pos('s','Công suất biến áp Sₙ|Transformer rating Sₙ','kVA',630),pos('u','Điện áp thứ cấp không tải U₂₀|No-load secondary voltage U₂₀','V',400,0,1e5),pos('uk','Điện áp ngắn mạch Uₖ|Short-circuit voltage Uₖ','%',4,0,100),
   num('l','Chiều dài cáp|Cable length','m',50,0,1e5),pos('a','Tiết diện mỗi dây pha|Area per phase conductor','mm²',95),
   pos('rho','Điện trở suất ρ|Resistivity ρ','Ω·mm²/m',0.018,0,1),num('x','Điện kháng cáp X|Cable reactance X','Ω/km',0.08,0,100)],
  'Zₜ = (Uₖ/100) U₂₀² / (1000 Sₙ)   ·   Z = √(R꜀² + (Zₜ + X꜀)²)   ·   I_sc = U₂₀ / (√3 Z)',
  'Giả thiết nguồn cao áp vô hạn và tổng trở biến áp thuần cảm. U₂₀ là điện áp dây. Điện trở suất phải tương ứng với vật liệu và nhiệt độ dây. Kết quả không phải giới hạn cực đại hay cực tiểu.|Assumes an infinite upstream supply and purely reactive transformer impedance. U₂₀ is line-to-line voltage. Use resistivity at the conductor temperature. This is neither a maximum nor a minimum bound.',
  'Biến áp 630 kVA, 400 V, Uₖ = 4% cho dòng ngắn mạch ở thanh cái khoảng 22,73 kA. Qua cáp 50 m, 95 mm² còn khoảng 13,56 kA.|A 630 kVA, 400 V, Uₖ = 4% transformer gives about 22.73 kA at the busbar. After 50 m of 95 mm² cable it is about 13.56 kA.',
  'Chỉ tính ngắn mạch 3 pha cân bằng, một cáp một dây pha. Chưa tính ngắn mạch pha-đất, pha-trung tính, đóng góp của động cơ, nhiều cáp song song, thanh cái và tiêu chuẩn IEC 60909. Kiểm tra lại bằng phần mềm hoặc tính toán chi tiết trước khi chọn CB.|Balanced three-phase fault with one cable per phase only. Phase-earth and phase-neutral faults, motor contribution, parallel cables, busbars and IEC 60909 are excluded. Verify with detailed calculation before selecting breakers.',
  ({s,u,uk,l,a,rho,x})=>{
    const zt=(uk/100)*u*u/(1000*s), rc=rho*l/a, xc=x*l/1000;
    const z=Math.hypot(rc,zt+xc);
    const i0=u/(Math.sqrt(3)*zt)/1000, i1=u/(Math.sqrt(3)*z)/1000;
    return result([['Dòng định mức thứ cấp|Rated secondary current',1000*s/(Math.sqrt(3)*u),'A'],['Dòng ngắn mạch tại thứ cấp|Fault current at secondary',i0,'kA'],
      ['Tổng trở đến điểm sự cố|Impedance to fault point',1000*z,'mΩ'],['Dòng ngắn mạch tại cuối cáp|Fault current at cable end',i1,'kA']],
      'Ước tính sơ bộ. Không dùng riêng kết quả này để chọn CB.|Preliminary estimate. Do not use this result alone to select a breaker.');
  });

/* ---- 5. Tổn thất đường dây ---- */
add(0,'Tổn thất công suất đường dây|Line power loss','Ước tính công suất, điện năng và chi phí tổn thất trên dây dẫn.|Estimate conductor power loss, annual energy and cost.','ton that duong day power loss i2r cable dien nang kwh',
  [select('ph','Loại nguồn|Supply','3',{dc:'Một chiều DC|DC',1:'AC 1 pha|Single-phase AC',3:'AC 3 pha cân bằng|Balanced three-phase AC'}),pos('u','Điện áp tại tải (3 pha dùng áp dây)|Load voltage (line-to-line for 3 phases)','V',380,0,1e6),pos('i','Dòng tải I|Load current I','A',50),
   num('l','Chiều dài một chiều|One-way length','m',100,0,1e6),pos('s','Tiết diện mỗi dây|Area per conductor','mm²',16),pos('rho','Điện trở suất làm việc ρ|Operating resistivity ρ','Ω·mm²/m',0.0237,0,1),
   {...pos('pf','Hệ số công suất cos φ|Power factor cos φ','',0.85,0,1),when:d=>d.ph!=='dc'},
   num('h','Giờ chạy mỗi năm|Operating hours per year','h',2000,0,8760),num('price','Đơn giá điện|Energy price','VND/kWh',2000,0,1e6)],
  'R = ρ L / S   ·   ΔP = n I² R (n = 2 DC/1φ, n = 3 AC 3φ)',
  'R là điện trở một dây. Tổn thất trên dây pha và dây về cộng lại. % tổn thất so với công suất truyền tại tải. Đơn giá nhập theo hóa đơn thực tế.|R is the resistance of one conductor. Outgoing and return losses add. The percentage is relative to power delivered. Enter the energy price from your bill.',
  '3 pha 380 V, 50 A, 100 m, 16 mm², ρ = 0,0237, cos φ = 0,85: tổn thất khoảng 1,11 kW (3,97%), 2 222 kWh mỗi năm ở 2000 giờ.|Three-phase 380 V, 50 A, 100 m, 16 mm², ρ = 0.0237, cos φ = 0.85 loses about 1.11 kW (3.97%), 2,222 kWh per year at 2000 hours.',
  'Tải ổn định, không tính tổn thất do điện kháng, sóng hài, hiệu ứng bề mặt và nhiệt độ thay đổi. Chi phí chỉ cho một đơn giá, không theo bậc thang hay giờ cao điểm.|Steady load only. Reactance, harmonics, skin effect and temperature change are excluded. Cost uses one flat price, not tiered or time-of-use tariffs.',
  ({ph,u,i,l,s,rho,pf=1,h,price})=>{
    const r=rho*l/s, n=ph==='3'?3:2, loss=n*i*i*r;
    const pt=(ph==='dc'?1:(ph==='3'?Math.sqrt(3):1))*u*i*pf/1000;
    const kwh=loss/1000*h;
    return result([['Điện trở một dây R|Resistance per conductor R',r,'Ω'],['Tổn thất công suất ΔP|Power loss ΔP',loss,'W'],['Công suất truyền tại tải|Delivered power',pt,'kW'],
      ['Tỷ lệ tổn thất|Relative loss',100*loss/1000/pt,'%'],['Điện năng tổn thất mỗi năm|Energy lost per year',kwh,'kWh'],['Chi phí tổn thất mỗi năm|Annual cost of loss',kwh*price,'VND']]);
  });

/* ---- 6. Điện năng và tiền điện ---- */
add(0,'Tiền điện theo tháng và năm|Monthly & annual electricity cost','Ước tính kWh và chi phí điện của thiết bị theo giờ chạy.|Estimate a load’s kWh consumption and electricity cost.','tien dien kwh dien nang tieu thu cost energy bill thiet bi',
  [pos('p','Công suất điện đầu vào P|Electrical input power P','kW',2.2),pos('lf','Hệ số tải trung bình|Average load factor','%',80,0,100),pos('hd','Giờ chạy mỗi ngày|Hours per day','h',8,0,24),
   pos('d','Số ngày chạy mỗi tháng|Operating days per month','d',26,0,31,{integer:true}),pos('price','Đơn giá điện|Energy price','VND/kWh',2000,0,1e6)],
  'E = P × (LF / 100) × h × d   ·   C = E × r',
  'LF là hệ số tải, h là số giờ mỗi ngày, d là số ngày trong tháng, r là đơn giá. Hệ số tải là tỷ lệ công suất trung bình so với công suất ghi trên nhãn. Dùng cho thiết bị chạy đều. Đơn giá nhập theo hóa đơn thực tế.|LF is load factor, h is hours per day, d is days per month and r is the unit price. Load factor is average power as a fraction of nameplate power. Suited to steady equipment. Enter the energy price from your bill.',
  'Thiết bị tiêu thụ 2,2 kW, tải 80%, 8 giờ mỗi ngày, 26 ngày mỗi tháng và đơn giá 2000 VND/kWh dùng khoảng 366,1 kWh, tiền điện 732 160 VND mỗi tháng.|A device rated at 2.2 kW input at 80% load, 8 hours a day, 26 days a month and 2000 VND/kWh uses about 366.1 kWh, costing 732,160 VND per month.',
  'Dùng công suất điện đầu vào, không dùng công suất cơ trên trục. Chi phí năm giả định 12 tháng giống nhau, giới hạn 365 ngày. Dùng một đơn giá duy nhất. Điện giá bậc thang, giờ cao điểm, công suất phản kháng và thuế cần tính riêng. Kết quả chỉ để ước tính.|Use electrical input, not motor shaft output. Annual cost assumes 12 similar months capped at 365 days. One flat price only. Tiered tariffs, peak hours, reactive power charges and taxes are excluded. Results are estimates.',
  ({p,lf,hd,d,price})=>{
    const day=p*lf/100*hd, month=day*d;
    return result([['Điện năng mỗi ngày|Energy per day',day,'kWh'],['Điện năng mỗi tháng|Energy per month',month,'kWh'],['Tiền điện mỗi tháng|Cost per month',month*price,'VND'],['Tiền điện mỗi năm|Cost per year',day*Math.min(365,d*12)*price,'VND']]);
  });
/* ---- 7. Mã lỗi biến tần ---- */
const isEn=()=>typeof document!=='undefined'&&/^en/i.test(document.documentElement.lang||'');
const T=s=>local(s,isEn()?'en':'vi');
const brands={mit:'Mitsubishi (FR-D700/E700/A700)',sie:'Siemens (MM4/V20/G120)',abb:'ABB (ACS355/ACS550)',del:'Delta (VFD-E/EL)',sch:'Schneider (ATV312)'};
const SIE_OC='MM4: F0001 · V20: F1 · G120: F30001';
const faults={
 oca:{n:'Quá dòng khi tăng tốc|Overcurrent during acceleration',
  c:'Thời gian tăng tốc quá ngắn; tải quán tính lớn hoặc kẹt cơ khí; biến tần nhỏ hơn động cơ; tăng mô-men (boost) quá cao; cáp ra hoặc cuộn dây động cơ bị chạm hoặc ngắn mạch.|Acceleration time too short; high inertia or mechanical jam; drive smaller than the motor; torque boost too high; shorted or grounded output cable or motor winding.',
  k:'Đối chiếu thời gian tăng tốc, tải khởi động và dòng định mức.|Review ramp time, starting load and rated current.',
  m:{mit:'E.OC1',sie:SIE_OC,abb:'1 (OVERCURRENT)',del:'ocA',sch:'OCF'}},
 ocn:{n:'Quá dòng khi chạy ổn định|Overcurrent at constant speed',
  c:'Tải tăng đột ngột hoặc kẹt cơ khí; bơm, hộp số, dây đai hỏng; nguồn sụt áp; thông số động cơ nhập sai.|Sudden load increase or mechanical jam; failing pump, gearbox or belt; supply sag; wrong motor data entered.',
  k:'Đối chiếu lịch sử dòng tải, dữ liệu nhãn máy và cảnh báo cơ khí.|Compare load current history, nameplate data and mechanical alarms.',
  m:{mit:'E.OC2',sie:SIE_OC,abb:'1 (OVERCURRENT)',del:'ocn',sch:'OCF'}},
 ocd:{n:'Quá dòng khi giảm tốc|Overcurrent during deceleration',
  c:'Thời gian giảm tốc quá ngắn so với quán tính của tải; tải kéo ngược động cơ.|Deceleration time too short for the load inertia; load driving the motor.',
  k:'Xem thời gian giảm tốc và quán tính tải theo hồ sơ máy.|Review deceleration time and documented inertia.',
  m:{mit:'E.OC3',sie:SIE_OC,abb:'1 (OVERCURRENT)',del:'ocd',sch:'OCF'}},
 ov:{n:'Quá áp DC bus|DC bus overvoltage',
  c:'Giảm tốc quá nhanh sinh năng lượng tái sinh; tải quán tính lớn hoặc kéo ngược (cẩu, quạt tự quay); điện áp nguồn cao; thiếu hoặc hỏng điện trở hãm.|Fast deceleration regenerates energy; high inertia or overhauling load (hoist, windmilling fan); high supply voltage; missing or failed braking resistor.',
  k:'Xem nhật ký điện áp, chu kỳ giảm tốc và thông số bộ hãm.|Review voltage logs, deceleration cycles and brake specifications.',
  m:{mit:'E.OV1 / E.OV2 / E.OV3',sie:'MM4: F0002 · V20: F2 · G120: F30002',abb:'2 (DC OVERVOLT)',del:'ov',sch:'ObF / OSF'}},
 uv:{n:'Thấp áp DC bus|DC bus undervoltage',
  c:'Nguồn thấp hoặc sụt áp khi tải khác khởi động; mất pha thoáng qua; tiếp xúc kém ở CB, contactor, cầu đấu; tụ DC lão hóa.|Low supply or sag when other loads start; momentary phase loss; poor contact at breaker, contactor or terminals; aged DC capacitors.',
  k:'Đối chiếu thời điểm lỗi với lịch sử mất nguồn hoặc sụt áp.|Compare fault times with recorded outages or voltage dips.',
  m:{mit:'D700: UV · A700: E.UVT',sie:'MM4: F0003 · V20: F3 · G120: F30003',abb:'6 (DC UNDERVOLT)',del:'Lv',sch:'USF'}},
 inv_ot:{n:'Quá nhiệt biến tần|Drive overtemperature',
  c:'Quạt làm mát hỏng hoặc bám bụi; tủ kín thiếu thông gió; nhiệt độ môi trường cao; tần số đóng cắt (carrier) cao; quá tải kéo dài.|Failed or dusty cooling fan; poor cabinet ventilation; high ambient temperature; high carrier frequency; prolonged overload.',
  k:'Xem cảnh báo quạt, nhiệt độ tủ và yêu cầu thông gió của hãng.|Review fan alarms, cabinet temperature and ventilation requirements.',
  m:{mit:'E.FIN',sie:'MM4: F0004 · V20: F4 · G120: F30004',abb:'3 (DEV OVERTEMP)',del:'oH1',sch:'OHF'}},
 inv_ol:{n:'Quá tải biến tần|Drive overload',
  c:'Tải vượt dòng định mức kéo dài; biến tần chọn nhỏ; tăng giảm tốc quá thường xuyên.|Sustained load above rated current; undersized drive; frequent acceleration and deceleration.',
  k:'So sánh lịch sử tải với đường đặc tính quá tải của biến tần.|Compare load history with the drive overload curve.',
  m:{mit:'E.THT',sie:'MM4: F0005 · V20: F5 · G120: F30005',abb:'—',del:'oL',sch:'—'}},
 mot_ol:{n:'Quá tải hoặc quá nhiệt động cơ|Motor overload or overtemperature',
  c:'Tải nặng; chạy tốc độ thấp lâu khi quạt tự làm mát yếu; cài dòng bảo vệ nhiệt điện tử sai; cảm biến nhiệt PTC báo; mất cân bằng dòng ba pha.|Heavy load; long low-speed running with weak self-cooling; wrong electronic thermal setting; PTC sensor trip; unbalanced phase currents.',
  k:'Đối chiếu dòng bảo vệ với nhãn động cơ và xem lịch sử nhiệt độ.|Review motor protection settings against nameplate data and temperature logs.',
  m:{mit:'E.THM',sie:'MM4: F0011 · V20: F11 · G120: F07011',abb:'9 (MOT OVERTEMP)',del:'oL1',sch:'OLF'}},
 gnd:{n:'Chạm đất đầu ra|Output ground fault',
  c:'Cách điện cuộn dây hoặc cáp ra suy giảm, ẩm; cáp quá dài tạo dòng rò điện dung; hỏng IGBT.|Degraded or damp winding or cable insulation; very long cable causing capacitive leakage; failed IGBT.',
  k:'Ngừng sử dụng và chuyển cho kỹ thuật viên kiểm tra cách điện theo sổ tay hãng.|Stop use and refer insulation checks to a qualified technician using the drive manual.',
  m:{mit:'E.GF',sie:'G120: F30021',abb:'16 (EARTH FAULT)',del:'GFF',sch:'SCF'}},
 short:{n:'Ngắn mạch đầu ra|Output short circuit',
  c:'Ngắn mạch giữa các pha ở cáp hoặc động cơ; đấu nối U-V-W sai hoặc chạm nhau; hỏng IGBT.|Phase-to-phase short in the cable or motor; U-V-W wired wrong or touching; failed IGBT.',
  k:'Không khởi động lại trước khi kỹ thuật viên xác định và xử lý nguyên nhân.|Do not restart until a qualified technician identifies and clears the cause.',
  m:{mit:'E.OC1 / E.OC2 / E.OC3',sie:'—',abb:'4 (SHORT CIRC)',del:'—',sch:'SCF'}},
 inph:{n:'Mất pha đầu vào|Input phase loss',
  c:'Đứt cầu chì; CB hoặc contactor hỏng tiếp điểm; lỏng đầu nối; nguồn mất cân bằng.|Blown fuse; failed breaker or contactor contact; loose terminal; unbalanced supply.',
  k:'Xem lịch sử cảnh báo nguồn ba pha và tình trạng bảo vệ đầu vào.|Review three-phase supply alarms and input protection status.',
  m:{mit:'E.ILF',sie:'G120: F30011',abb:'22 (SUPPLY PHASE)',del:'—',sch:'PHF'}},
 outph:{n:'Mất pha đầu ra|Output phase loss',
  c:'Cáp ra đứt hoặc lỏng; cuộn dây động cơ hở mạch; contactor đầu ra mở khi đang chạy.|Broken or loose output cable; open motor winding; output contactor opened while running.',
  k:'Đối chiếu cảnh báo đầu ra với nhật ký tải và cấu hình động cơ.|Review output alarms against load logs and motor configuration.',
  m:{mit:'E.LF',sie:'—',abb:'—',del:'—',sch:'OPF'}}
};
const faultOpts=Object.fromEntries(Object.entries(faults).map(([id,f])=>[id,f.n]));
add(0,'Mã lỗi biến tần|Inverter fault codes','Tra nguyên nhân, cách kiểm tra và mã tương ứng của các lỗi biến tần thường gặp.|Look up causes, checks and typical codes for common drive faults.','ma loi bien tan inverter fault code vfd mitsubishi siemens abb delta schneider ocf ocA E.OC1 F0001 xu ly su co',
  [select('fault','Loại lỗi|Fault type','oca',faultOpts,{wide:true}),
   select('brand','Hãng|Brand','all',{all:'Tất cả hãng|All brands',...brands})],
  'Loại lỗi → nguyên nhân thường gặp → cách kiểm tra → mã theo hãng|Fault type → likely causes → checks → brand code',
  'Chọn loại lỗi theo hiện tượng, công cụ trả về nguyên nhân thường gặp, cách kiểm tra và mã tương ứng của một số dòng biến tần phổ biến. Dấu — nghĩa là chưa có mã riêng đã xác nhận, hãy tra sổ tay.|Pick the fault type and the tool returns likely causes, checks and the matching code on several common drive families. A dash means no confirmed dedicated code, so use the manual.',
  'Chọn "Quá dòng khi tăng tốc" cho Mitsubishi sẽ ra mã E.OC1 cùng các bước kiểm tra thời gian tăng tốc, cáp ra và cách điện động cơ.|Choosing "Overcurrent during acceleration" for Mitsubishi returns E.OC1 with checks on ramp time, output cable and motor insulation.',
  'Mã có thể khác theo model và firmware. Tra sổ tay đúng model. Chỉ nhân viên đủ chuyên môn mới được can thiệp sau khi cô lập nguồn, khóa nguồn và xác nhận hết điện áp nguy hiểm theo hướng dẫn hãng.|Codes vary by model and firmware. Consult the exact manual. Only qualified personnel may service equipment after isolation, lockout and verification of absence of hazardous voltage per manufacturer instructions.',
  ({fault,brand})=>{
    const f=faults[fault];
    const rows=[['Tên lỗi|Fault',T(f.n),''],['Nguyên nhân thường gặp|Likely causes',T(f.c),''],['Cách kiểm tra|What to check',T(f.k),'']];
    for(const [id,name] of Object.entries(brands)) if(brand==='all'||brand===id) rows.push([name,f.m[id],'']);
    return result(rows,'Mã tham khảo theo dòng máy. Đối chiếu sổ tay đúng model trước khi xử lý.|Example codes by family. Verify the exact model manual before troubleshooting.');
  });

/* ---- 8. Dây nối đất PE và trung tính N ---- */
const sizes=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240,300,400,500,630];
const kfac={CuPVC:143,CuXLPE:176,AlPVC:95,AlXLPE:116};
add(0,'Dây nối đất PE và trung tính N|PE and neutral conductor size','Chọn tiết diện dây PE và N theo dây pha và kiểm tra bằng dòng sự cố.|Size PE and N conductors from the phase conductor and check against fault current.','day noi dat pe trung tinh neutral earth protective conductor tiet dien iec 60364 adiabatic',
  [select('ph','Hệ thống|System','3',{1:'1 pha (pha và trung tính)|Single phase (phase and neutral)',3:'3 pha 4 dây|Three-phase four-wire'}),
   pos('s','Tiết diện dây pha S|Phase conductor area S','mm²',50),
   select('metal','Vật liệu|Conductor','Cu',{Cu:'Đồng (Cu)|Copper (Cu)',Al:'Nhôm (Al)|Aluminium (Al)'}),
   select('ins','Cách điện|Insulation','PVC',{PVC:'PVC|PVC',XLPE:'XLPE|XLPE'}),
   select('harm','Hài bậc 3 trong dòng pha|Third harmonic in phase current','low',{low:'Dưới 15% (tải cân bằng, ít hài)|Below 15% (balanced, low harmonics)',mid:'15% đến 33%|15% to 33%',high:'Trên 33%|Above 33%'},{when:d=>d.ph==='3',wide:true}),
   pos('ik','Dòng sự cố chạm đất Ik|Earth-fault current Ik','kA',5,0,1000),pos('t','Thời gian cắt của bảo vệ t|Protective device clearing time t','s',0.4,0,5)],
  'S_PE ≥ Iₖ × √t / k   (Iₖ in A)   ·   S ≤ 16 → S · 16 < S ≤ 35 → 16 · S > 35 → S/2',
  'PE riêng cùng vật liệu với pha, không bó chung, nhiệt độ đầu 30 °C. So sánh tiết diện theo bảng, theo nhiệt và mốc cơ học tham khảo 4 mm² Cu hoặc 16 mm² Al. Dùng N bằng pha làm mốc, không tự giảm N. Kiểm tra dòng cho phép và bảo vệ theo cách lắp.|Separate unbundled PE of the phase material, initially at 30 °C. Compare tabulated, thermal and reference mechanical areas of 4 mm² Cu or 16 mm² Al. Use a full-size neutral as a baseline. Verify ampacity and protection for the installation.',
  'Dây pha 50 mm² đồng, 3 pha, hài thấp: PE theo bảng 25 mm², N tham khảo 50 mm². Với Ik = 5 kA, 0,4 s, PVC cần tối thiểu 22,1 mm² nên chọn PE 25 mm².|A 50 mm² copper phase conductor, three-phase, low harmonics: table PE is 25 mm² and the neutral baseline is 50 mm². With Ik = 5 kA, 0.4 s and PVC the minimum is 22.1 mm², so choose PE 25 mm².',
  'Chỉ áp dụng khi PE cùng vật liệu với dây pha và là dây riêng (không nằm trong cáp nhiều lõi). Sóng hài bậc 3 trên 33% có thể cần N lớn hơn pha. Chưa xét tổng trở vòng sự cố, hệ thống TT/IT, nối đẳng thế, ăn mòn và quy định địa phương.|Valid for PE of the same material as the phase conductor, as a separate conductor. Third harmonics above 33% may require N larger than the phase. Fault-loop impedance, TT/IT systems, equipotential bonding, corrosion and local rules are excluded.',
  ({ph,s,metal,ins,harm='low',ik,t})=>{
    const peTable=s<=16?s:(s<=35?16:s/2);
    const peCalc=Math.sqrt(ik*ik*1e6*t)/kfac[metal+ins];
    const pe=positiveSeries(Math.max(peTable,peCalc,metal==="Cu"?4:16),sizes);
    const n=ph==='3'&&harm==='high'?null:positiveSeries(s,sizes);
    const rows=[['PE tối thiểu theo bảng|PE minimum by table',peTable,'mm²'],['PE tối thiểu theo dòng sự cố|PE minimum by fault current',peCalc,'mm²']];
    if(pe) rows.push(['PE tham khảo|Reference PE area',pe,'mm²']);
    if(n) rows.push(['N tham khảo, chưa kiểm tra tải|Neutral baseline, ampacity unchecked',n,'mm²']);
    const w=[];
    if(!pe||s>630) w.push('Vượt dãy tiết diện tham khảo, cần tính riêng.|Beyond the reference sizes, calculate separately.');
    if(ph==='3'&&harm==='mid') w.push('Kiểm tra giảm tải cáp do dòng trung tính.|Check cable derating for neutral current.');
    if(ph==='3'&&harm==='high') w.push('Sóng hài trên 33%: N có thể phải lớn hơn dây pha, tra tiêu chuẩn.|Harmonics above 33%: N may need to exceed the phase conductor, check the standard.');
    return result(rows,w.length?w.map(x=>x.split('|')[0]).join(' ')+'|'+w.map(x=>x.split('|')[1]).join(' '):'');
  });
})();

// Standalone HTML tools keep their published IDs independently of add() order.
EIW.catalog.push(...[
  {
    "id": "ET36",
    "group": 2,
    "title": "Tính PID cơ bản (Ziegler-Nichols)|Basic PID tuning (Ziegler-Nichols)",
    "desc": "Nhập Ku, Pu để tính Kp, Ti, Td theo Ziegler-Nichols và các luật liên quan.|Calculate PID parameters from ultimate gain and oscillation period and compare tuning rules.",
    "keywords": "PID Ku Pu Tyreus Luyben",
    "fields": []
  },
  {
    "id": "ET37",
    "group": 2,
    "title": "Tính thời gian, tần số encoder và tốc độ|Encoder time, frequency and speed calculator",
    "desc": "Quy đổi xung/vòng sang vòng/phút, mm/s, tần số và độ phân giải encoder; kiểm tra giới hạn HSC của PLC.|Convert encoder pulses to frequency, shaft speed, linear speed and resolution.",
    "keywords": "PPR CPR HSC rpm",
    "fields": []
  },
  {
    "id": "ET38",
    "group": 2,
    "title": "Quy đổi kiểu dữ liệu PLC (INT, DINT, REAL, WORD)|PLC data type converter (INT, DINT, REAL, WORD)",
    "desc": "Quy đổi và đối chiếu kiểu dữ liệu INT, DINT, REAL, WORD giữa Siemens, Omron, Mitsubishi.|Interpret PLC integer and floating-point bit patterns and Modbus byte order.",
    "keywords": "IEEE754 BCD byte Modbus",
    "fields": []
  },
  {
    "id": "ET39",
    "group": 2,
    "title": "Bảng đối chiếu địa chỉ I/O theo hãng|I/O address cross-reference by vendor",
    "desc": "Đối chiếu và đổi địa chỉ ngõ vào/ra giữa Siemens, Mitsubishi, Omron, Schneider, LS, Allen-Bradley, Panasonic, CODESYS.|Compare illustrative PLC input and output addresses by point number across vendors.",
    "keywords": "I/O FX S7 PLC CIO",
    "fields": []
  },
  {
    "id": "ET40",
    "group": 2,
    "title": "Tính CRC Modbus RTU|Modbus RTU CRC calculator",
    "desc": "Tính và kiểm tra CRC-16 Modbus RTU, LRC Modbus ASCII và tạo khung yêu cầu đọc/ghi.|Calculate and verify Modbus RTU CRC, calculate ASCII LRC and build example request frames.",
    "keywords": "CRC16 LRC Modbus ASCII RTU",
    "fields": []
  }
]);
EIW.catalog.push({
  "id": "ET42",
  "group": 3,
  "title": "Băng tải: tốc độ, công suất, năng suất|Conveyor: speed, power, capacity",
  "desc": "Tính tốc độ băng tải, năng suất (t/h), lực kéo, công suất động cơ và lực căng băng.|Estimate conveyor speed, capacity, effective pull, motor power and belt tension.",
  "keywords": "belt conveyor bang tai pulley drum motor torque",
  "fields": []
});
