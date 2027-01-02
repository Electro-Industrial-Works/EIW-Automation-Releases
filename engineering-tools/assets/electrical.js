'use strict';
(() => {
const {add,pos,num,select,check,result,positiveSeries,fitsComputed}=EIW;
const phase=()=>select('ph','Nguồn AC|AC supply',3,{1:'1 pha|Single phase',3:'3 pha cân bằng|Balanced three-phase'});
const k=ph=>ph==='3'?Math.sqrt(3):1;
const volt='Điện áp nguồn U|Supply voltage U', current='Dòng dây I|Line current I', power='Công suất tác dụng P|Active power P', factor='Hệ số công suất cos φ|Power factor cos φ';
const voltage=()=>pos('u',volt,'V',380,0,1e6);
const pf=()=>pos('pf',factor,'',0.85,0,1);
const hide=(f,key)=>({...f,when:d=>d.solve!==key});
const ac='Dùng giá trị hiệu dụng. Với 3 pha cân bằng, U là điện áp dây và I là dòng dây.|Use RMS values. For a balanced three-phase load use line-to-line voltage and line current.';
add(0,'Dòng điện động cơ|Motor current','Tính dòng định mức của động cơ 1 pha hoặc 3 pha.|Estimate full-load current for single- or three-phase motors.','motor ampere dong co hieu suat eta kW A',
  [phase(),pos('p','Công suất trục P₂|Shaft output P₂','kW',7.5),voltage(),pos('eff','Hiệu suất η|Efficiency η','%',90,0,100),pf()],
  'I = 1000 P₂ / (k U η cos φ)   ·   P₁ = P₂ / η',
  'Chia công suất trục cho hiệu suất ở dạng thập phân để tìm công suất điện. k = 1 hoặc √3 cho 1 hoặc 3 pha.|Divide shaft power by fractional efficiency for electrical input power. k = 1 or √3 for one or three phases.',
  'Động cơ 7,5 kW, 3 pha 380 V, η = 90%, cos φ = 0,85 cần khoảng 14,90 A.|A 7.5 kW motor at 380 V three-phase, 90% efficiency and 0.85 power factor draws about 14.90 A.',
  'Chỉ ước tính ở tải định mức, không tính dòng khởi động. Dùng điện áp dây cho 3 pha. Đối chiếu nhãn động cơ.|Full load only. Starting current is excluded. Use line-to-line voltage for three phases. Check the motor nameplate.',
  ({p,eff,pf,u,ph})=>{
    const input=p*100/eff;
    return result([[current,1000*input/(k(ph)*u*pf),'A'],['Công suất điện P₁|Input power P₁',input,'kW'],['Công suất biểu kiến S|Apparent power S',input/pf,'kVA']]);
  });
add(0,'Công suất, điện áp và dòng điện|Power, voltage & current','Tìm P, U, I hoặc hệ số công suất cos φ của tải AC.|Solve for P, U, I or power factor in an AC circuit.','kW V A cos phi watt kVA kva power factor',
  [phase(),select('solve','Đại lượng cần tìm|Solve for','p',{p:power,u:volt,i:current,pf:factor}),
   hide(pos('p',power,'kW',5),'p'),hide(voltage(),'u'),hide(pos('i',current,'A',10),'i'),hide(pf(),'pf')],
  'P = k U I cos φ / 1000   ·   S = k U I / 1000',
  'P tính bằng kW, S bằng kVA. Chọn đại lượng chưa biết để giải ngược. k bằng 1 cho 1 pha và √3 cho 3 pha.|P is in kW and S in kVA. Select the unknown to rearrange the equation. k is 1 for single phase and √3 for three phases.',
  'Tải 1 pha 220 V, 10 A, cos φ = 0,8 tiêu thụ 1,76 kW.|A 220 V single-phase load drawing 10 A at a power factor of 0.8 uses 1.76 kW.',
  ac,({ph,solve,p,u,i,pf})=>{
    const a=k(ph)/1000;
    if(solve==='p') p=a*u*i*pf;
    if(solve==='i') i=p/(a*u*pf);
    if(solve==='u') u=p/(a*i*pf);
    if(solve==='pf') pf=p/(a*u*i);
    check(pf<=1+1e-12,'P vượt công suất biểu kiến. Kiểm tra P, U, I và số pha.|P exceeds apparent power. Check P, U, I and phase count.','p');
    const values={p:[power,p,'kW'],u:[volt,u,'V'],i:[current,i,'A'],pf:[factor,Math.min(pf,1),'']};
    return result([values[solve],['Công suất biểu kiến S|Apparent power S',a*u*i,'kVA']]);
  });

// Numerical subset of Electrical Installation Guide, figure G20. See README for assumptions.
const areas=[1.5,2.5,4,6,10,16,25,35,50,70,95,120];
const amps={
  CuB2:[15,20,27,34,46,62,80,99,118,149,179,206], CuC:[17.5,24,32,41,57,76,96,119,144,184,223,259],
  AlB2:[null,15.5,21,27,36,48,62,77,92,116,139,160], AlC:[null,18.5,25,32,44,59,73,90,110,140,170,197]
};
const metal=()=>select('metal','Vật liệu|Conductor','Cu',{Cu:'Đồng (Cu)|Copper (Cu)',Al:'Nhôm (Al)|Aluminium (Al)'});
add(0,'Tiết diện dây dẫn|Cable cross-section','Tra tiết diện dây đồng hoặc nhôm theo dòng tải và cách lắp đặt.|Size copper or aluminium conductors by load and installation.','chon day cap cable wire mm2 pvc ampacity',
  [pos('i','Dòng thiết kế Iᵦ|Design current Iᵦ','A',32),metal(),select('method','Cách lắp đặt|Installation','B2',{B2:'B2 · Cáp nhiều lõi trong ống trên tường|B2 · Multicore in conduit on wall',C:'C · Cáp cố định trực tiếp trên tường|C · Cable clipped directly to wall'},{wide:true}),
  pos('kt','Hệ số nhiệt độ kₜ|Temperature factor kₜ','',1,0,1.5),pos('kg','Hệ số nhóm cáp kɢ|Grouping factor kɢ','',1,0,1)],
  'Iᵣₑq = Iᵦ / (kₜ × kɢ)   ·   I𝓏 = Iᵦₐₛₑ × kₜ × kɢ',
  'Tra dòng cơ sở nhỏ nhất ≥ Iᵣₑq trong bảng G20, Electrical Installation Guide. PVC 70 °C, 3 dây mang tải, không khí 30 °C. Hệ số 1 giả định điều kiện gốc, một mạch.|Find the first base rating ≥ Iᵣₑq in Electrical Installation Guide G20. PVC 70 °C, three loaded conductors, 30 °C air. Factors of 1 assume reference conditions and a single circuit.',
  'Tải 32 A, đồng B2 và hai hệ số bằng 1 cho tiết diện tham khảo 6 mm² (34 A).|A 32 A load, copper B2 and unity factors give a reference size of 6 mm² (34 A).',
  'Chỉ sàng lọc theo dòng. Nhập hệ số đúng theo tài liệu lắp đặt. Kiểm tra bảng cáp thực, sụt áp, ngắn mạch, sóng hài, bảo vệ và quy chuẩn địa phương trước khi chọn.|Current screening only. Enter documented correction factors. Verify cable data, voltage drop, faults, harmonics, protection and local rules before selection.',
  ({i,metal,method,kt,kg})=>{
    const table=amps[metal+method], req=i/(kt*kg), idx=table.findIndex(a=>a!==null&&a*kt*kg>=i*(1-1e-14));
    const rows=[['Dòng cơ sở yêu cầu|Required base rating',req,'A']];
    if(idx<0) return result(rows,'Vượt bảng đến 120 mm². Không có đề xuất tiết diện.|Outside the table up to 120 mm². No size suggested.');
    return result([['Tiết diện tham khảo|Reference cross-section',areas[idx],'mm²'],...rows,['Dòng tra bảng|Base rating',table[idx],'A'],['Dòng sau hiệu chỉnh|Corrected rating',table[idx]*kt*kg,'A']]);
  });
add(0,'Sụt áp đường dây|Voltage drop','Ước tính sụt áp và điện áp cuối đường dây AC hoặc DC.|Estimate voltage drop and receiving voltage for AC or DC.','voltage drop loss ton that dien ap delta cable',
  [select('ph','Loại nguồn|Supply','3',{dc:'Một chiều DC|DC',1:'AC 1 pha|Single-phase AC',3:'AC 3 pha|Three-phase AC'}),voltage(),num('i',current,'A',32),num('l','Chiều dài một chiều|One-way length','m',50),
    pos('s','Tiết diện mỗi dây|Area per conductor','mm²',10),pos('rho','Điện trở suất làm việc ρ|Operating resistivity ρ','Ω·mm²/m',0.0237,0,1),
    {...pf(),when:d=>d.ph!=='dc'},num('x','Điện kháng X|Reactance X','Ω/km',0.08,0,100,{when:d=>d.ph!=='dc'})],
  'ΔU ≈ k I L (ρ cos φ / S + X sin φ / 1000)   ·   Δ% = 100 ΔU / U',
  'L tính bằng m. k = 2 cho DC hoặc 1 pha, √3 cho 3 pha cân bằng. DC dùng cos φ = 1, X = 0. Ví dụ ρ cho XLPE nóng là 0,0237 (Cu) hoặc 0,0376 (Al).|L in metres. k = 2 for DC or single phase and √3 for balanced three phase. DC uses unity power factor and zero X. Hot XLPE examples for ρ are 0.0237 (Cu) or 0.0376 (Al).',
  'Mạch DC 24 V, 10 A, 10 m, 2,5 mm² và ρ = 0,0175 sụt 1,4 V.|A 24 V DC circuit at 10 A over 10 m with 2.5 mm² and ρ = 0.0175 drops 1.4 V.',
  'Xấp xỉ ở tải ổn định, AC trễ pha, dây đi và về giống nhau. Nhập ρ và X theo cáp thực. Sai số có thể lớn khi sụt áp cao.|Steady load, lagging AC and equal outgoing and return conductors. Use actual cable ρ and X. Large drops may invalidate this approximation.',
  ({ph,u,i,l,s,rho,pf=1,x=0})=>{
    const drop=(ph==='3'?Math.sqrt(3):2)*i*l*(rho*pf/s+x*Math.sqrt(1-pf*pf)/1000);
    check(drop<u,'Sụt áp ≥ điện áp nguồn. Mô hình không còn phù hợp, hãy kiểm tra dữ liệu.|Drop reaches or exceeds supply voltage. Model invalid, check inputs.');
    return result([['Độ sụt áp ΔU|Voltage drop ΔU',drop,'V'],['Tỷ lệ sụt áp|Relative drop',100*drop/u,'%'],['Điện áp cuối đường dây|Receiving voltage',u-drop,'V']]);
  });
add(0,'CB, contactor và relay nhiệt|Breaker, contactor & overload','Ước tính cấp dòng thiết bị cho động cơ khởi động trực tiếp.|Screen device ratings for direct-on-line motor starting.','aptomat breaker khoi dong tu bao ve qua tai thermal relay rơ le ac-3',
  [pos('i','Dòng trên nhãn động cơ|Motor nameplate current','A',14.9),pos('iz','Dòng cáp sau hiệu chỉnh I𝓏|Corrected cable rating I𝓏','A',27),num('kb','Hệ số dự tính CB|Breaker multiplier','',1.25,1,5),num('kc','Hệ số dự tính AC-3|AC-3 multiplier','',1.1,1,5)],
  'I*CB = kᵦ Iₙ   ·   I*AC-3 = k꜀ Iₙ   ·   Iᵣ ≈ Iₙ',
  'Làm tròn lên theo dãy dòng minh họa. Chỉ hiện cấp CB khi không vượt I𝓏. Relay lắp trên dây nguồn cần dải chỉnh chứa dòng nhãn. Hệ số mặc định chỉ để minh họa.|Round up in illustrative series. Display a breaker size only up to I𝓏. A line-mounted overload range should include nameplate current. Default multipliers are examples only.',
  'Động cơ 12 A, hệ số 1,25 và 1,1, cáp 25 A cho mốc CB 15 A → 16 A, AC-3 13,2 A → 18 A và relay chứa 12 A.|For 12 A, factors 1.25 and 1.1 and cable rating 25 A, CB target 15 A → 16 A, AC-3 13.2 A → 18 A. Overload range includes 12 A.',
  'Không dùng để quyết định lắp đặt. Xác minh điện áp, công suất AC-3, dòng và thời gian khởi động, đặc tuyến, khả năng cắt, cấp tác động relay và bảng phối hợp của hãng.|Do not install on this basis. Verify voltage, AC-3 motor power, starting current and duration, trip curve, breaking capacity, overload class and manufacturer coordination tables.',
  ({i,iz,kb,kc})=>{
    const b=positiveSeries(i*kb,[1,2,4,6,10,16,20,25,32,40,50,63,80,100,125,160,200,250,320,400,500,630],fitsComputed);
    const c=positiveSeries(i*kc,[6,9,12,18,25,32,38,40,50,65,80,95,115,150,185,225,265,330,400,500,630],fitsComputed);
    const rows=[['Dòng dự tính cho CB|Breaker target',i*kb,'A'],['Dòng dự tính cho AC-3|AC-3 target',i*kc,'A']];
    if(b&&b<=iz) rows.push(['Cấp CB tham khảo|Reference breaker rating',b,'A']);
    if(c) rows.push(['Contactor AC-3 tham khảo|Reference AC-3 rating',c,'A']);
    rows.push(['Dòng cần nằm trong dải relay|Current to include in relay range',i,'A']);
    return result(rows,i>iz?'Dòng động cơ vượt dòng cáp. Không đề xuất CB.|Motor current exceeds cable rating. No breaker suggested.':b>iz?'Cấp CB kế tiếp vượt dòng cáp. Không đề xuất CB.|Next breaker rating exceeds cable rating. No breaker suggested.':!b||!c?'Một hoặc nhiều dòng vượt dãy tham khảo. Cần tra bảng hãng.|One or more targets exceed the example series. Check manufacturer data.':'');
  });
})();
