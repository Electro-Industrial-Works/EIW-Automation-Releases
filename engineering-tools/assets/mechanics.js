'use strict';
(() => {
const {add,select,pos,num,signed,check,result}=EIW;
const torque='Mô-men M|Torque M', speed='Tốc độ quay n|Shaft speed n', power='Công suất trục P|Shaft power P';
add(3,'Mô-men và công suất trục|Torque & shaft power','Tính mô-men, công suất cơ hoặc tốc độ quay của trục.|Solve for torque, mechanical power or rotational speed.','torque motor rpm Nm moment vong phut',
  [select('solve','Đại lượng cần tìm|Solve for','m',{m:torque,n:speed,p:power},{wide:true}),
    ...[pos('p',power,'kW',7.5),pos('n',speed,'rpm',1500),pos('m',torque,'N·m',50)].map(f=>({...f,when:d=>d.solve!==f.id}))],
  'P = 2π n M / 60 000   ·   ω = 2π n / 60',
  'P tính bằng kW, tốc độ n bằng vòng/phút, mô-men M bằng N·m. Chọn đại lượng cần tính để giải ngược.|Use kW, revolutions per minute and N·m. Choose the unknown to rearrange the equation.',
  'Động cơ 7,5 kW ở 1500 vòng/phút tạo mô-men khoảng 47,75 N·m.|A 7.5 kW shaft at 1500 rpm produces about 47.75 N·m.',
  'Dùng độ lớn dương ở trạng thái ổn định. Công suất cơ đã trừ tổn hao động cơ.|Use positive magnitudes at steady state. Shaft power already excludes motor losses.',
  ({solve,p,n,m})=>{
    const k=2*Math.PI/60000;
    if(solve==='m') m=p/(k*n);
    if(solve==='n') n=p/(k*m);
    if(solve==='p') p=k*n*m;
    return result([({m:[torque,m,'N·m'],n:[speed,n,'rpm'],p:[power,p,'kW']})[solve],['Tốc độ góc ω|Angular velocity ω',n*2*Math.PI/60,'rad/s']]);
  });
const ratio='Tỷ số truyền i|Gear ratio i',out='Tốc độ đầu ra|Output speed';
add(3,'Tỷ số truyền và tốc độ|Gear ratio & speed','Tính tốc độ đầu ra theo số răng, đường kính hoặc tỷ số truyền.|Use tooth counts, diameters or gear ratio to find output speed.','gearbox pulley belt hop so banh rang puly day dai giam toc',
  [select('mode','Thông số đã biết|Known values','gear',{gear:'Số răng|Tooth counts',belt:'Đường kính puly|Pulley diameters',ratio:ratio,rpm:'Hai tốc độ|Both speeds'}),
    pos('n','Tốc độ đầu vào|Input speed','rpm',1500),
    ...['gear','belt'].flatMap((mode,i)=>[1,2].map(j=>pos(mode+j,j===1?'Chủ động|Driver':'Bị động|Driven',i?'mm':'răng|teeth',j===1?20:60,0,1e6,{when:d=>d.mode===mode,integer:!i}))),
    pos('i',ratio,'',3,0,1e6,{when:d=>d.mode==='ratio'}),pos('o',out,'rpm',500,0,1e12,{when:d=>d.mode==='rpm'})],
  'i = n₁ / n₂ = Z₂ / Z₁ = D₂ / D₁   ·   n₂ = n₁ / i',
  'Chỉ số 1 là trục chủ động, 2 là trục bị động. Z là số răng, D là đường kính làm việc. i > 1 là giảm tốc.|Index 1 indicates the driver and 2 the driven shaft. Z is tooth count and D is pitch diameter. A ratio above 1 reduces speed.',
  'Bánh 20 răng dẫn bánh 60 răng ở đầu vào 1500 vòng/phút cho i = 3 và đầu ra 500 vòng/phút.|A 20-tooth driver and 60-tooth output at 1500 rpm input give a ratio of 3 and 500 rpm output.',
  'Một cấp truyền lý tưởng, bỏ qua trượt đai và chiều quay.|One ideal stage. Belt slip and direction of rotation are excluded.',
  d=>{
    const i=d.mode==='ratio'?d.i:d.mode==='rpm'?d.n/d.o:d[d.mode+2]/d[d.mode+1];
    const rows=[[out,d.n/i,'rpm'],[ratio,i,'']];
    return result(d.mode==='rpm'?rows.reverse():rows);
  });
const sets={
  pressure:{bar:1e5,Pa:1,kPa:1e3,MPa:1e6,psi:6894.757293168,atm:101325,'kgf/cm²':98066.5},
  temp:{'°C':1,'°F':1,K:1},
  length:{mm:0.001,cm:0.01,m:1,km:1000,in:0.0254,ft:0.3048,yd:0.9144,mi:1609.344},
  power:{kW:1000,W:1,MW:1e6,'hp (mech)':745.69987158227,PS:735.49875},
  energy:{kWh:3.6e6,Wh:3600,J:1,kJ:1000,MJ:1e6,MWh:3.6e9,'kcal (th)':4184},
  flow:{'L/min':1/60000,'m³/h':1/3600,'L/s':0.001,'L/h':1/3600000,'m³/s':1,'US gal/min':0.003785411784/60}
};
const units=d=>Object.fromEntries(Object.keys(sets[d.kind]).map(u=>[u,u]));
const toK=(x,u)=>u==='°C'?x+273.15:u==='°F'?(x+459.67)/1.8:x;
const fromK=(x,u)=>u==='°C'?x-273.15:u==='°F'?x*1.8-459.67:x;
add(3,'Quy đổi đơn vị kỹ thuật|Engineering unit converter','Đổi áp suất, nhiệt độ, chiều dài, công suất, năng lượng và lưu lượng.|Convert pressure, temperature, length, power, energy and flow.','pressure bar psi Pa MPa temperature C F K length mm inch feet power hp kW W energy kWh joule flow L/min m3/h',
  [select('kind','Đại lượng|Quantity','pressure',{pressure:'Áp suất|Pressure',temp:'Nhiệt độ|Temperature',length:'Chiều dài|Length',power:'Công suất|Power',energy:'Năng lượng|Energy',flow:'Lưu lượng thể tích|Volume flow'}),
    signed('x','Giá trị|Value','',1),select('from','Từ đơn vị|From','bar',units),select('to','Sang đơn vị|To','Pa',units)],
  'y = x k₁ / k₂   ·   K = °C + 273.15 = (°F + 459.67) / 1.8',
  'Đổi về đơn vị cơ sở rồi chia cho hệ số đích. Nhiệt độ dùng thang tuyệt đối Kelvin làm trung gian.|Convert through a base unit using the two scale factors. Temperature uses the absolute kelvin scale.',
  '1 bar = 100 000 Pa ≈ 14,5038 psi. 60 L/min = 3,6 m³/h.|1 bar = 100,000 Pa ≈ 14.5038 psi. 60 L/min = 3.6 m³/h.',
  'Áp suất giữ cùng mốc quy chiếu. hp là mã lực cơ, PS là mã lực mét. Không đổi giữa lưu lượng khối và thể tích.|Pressure reference is unchanged. hp denotes mechanical horsepower and PS metric horsepower. Volume flow only.',
  ({kind,x,from,to})=>{
    const set=sets[kind], temp=kind==='temp', si=temp?toK(x,from):x*set[from];
    check(!temp||si>=0,'Nhiệt độ thấp hơn 0 K.|Temperature is below absolute zero.','x');
    check(kind!=='length'||x>=0,'Chiều dài không thể âm.|Length cannot be negative.','x');
    const convert=u=>u===from?x:temp?fromK(si,u):si/set[u];
    return result([['Giá trị quy đổi|Converted value',convert(to),to],...Object.keys(set).filter(u=>u!==to&&u!==from).map(u=>[u,convert(u),''])]);
  });
add(3,'Điện năng và chi phí|Energy use & cost','Ước tính điện năng tiêu thụ và tiền điện theo thời gian sử dụng.|Estimate electricity use and cost from operating hours.','kWh tien dien electricity cost tariff bill gia dien vnd',
  [pos('p','Công suất điện mỗi thiết bị|Input power per device','W',1500),num('count','Số thiết bị|Number of devices','',1,1,1000000,{integer:true}),
    num('hours','Số giờ mỗi ngày|Hours per day','h',4,0,24),num('days','Số ngày sử dụng|Operating days','ngày|days',30,1,3660,{integer:true}),
    num('load','Mức tải trung bình|Average load','%',100,0,100),num('price','Đơn giá điện|Energy rate','/kWh',2500,0,1e8),
    select('currency','Đơn vị tiền|Currency','VND',{VND:'VND',USD:'USD',EUR:'EUR',THB:'THB'})],
  'E = (P / 1000) × N × h × d × k   ·   C = E × r',
  'Nhân kW với số thiết bị, giờ mỗi ngày, số ngày và tỷ lệ tải dạng thập phân. Nhân kWh với đơn giá đã nhập.|Multiply kW by device count, hours per day, days and fractional load. Multiply kWh by the entered rate.',
  'Máy 1500 W chạy đủ tải 4 giờ/ngày trong 30 ngày dùng 180 kWh. Với 2500 VND/kWh, chi phí là 450 000 VND.|A 1500 W appliance at full load for 4 h/day over 30 days uses 180 kWh. At 2500 VND/kWh this costs 450,000 VND.',
  'Đơn giá minh họa cố định. Không tính bậc thang, phí, thuế hoặc tỷ giá. Đổi tiền tệ chỉ đổi nhãn, cần nhập lại đơn giá.|Illustrative flat rate. Excludes tiers, fees, taxes and exchange rates. Changing currency only relabels the rate, so enter a new price.',
  ({p,count,hours,days,load,price,currency})=>{
    const daily=p/1000*count*hours*(load/100);
    return result([['Tổng chi phí ước tính|Estimated cost',daily*days*price,currency],['Tổng điện năng|Total energy',daily*days,'kWh'],['Điện năng mỗi ngày|Daily energy',daily,'kWh'],['Chi phí mỗi ngày|Daily cost',daily*price,currency]]);
  });
})();
