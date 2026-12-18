'use strict';
(() => {
const {add,select,num,signed,check,result}=EIW;
const eng='Giá trị kỹ thuật|Engineering value', percent='Tỷ lệ dải đo|Span position';
const unit={id:'unit',label:'Đơn vị kỹ thuật|Engineering unit',value:'bar',text:true,limit:16};
function eu(s) {
  check(/^[\p{L}\p{N}°%/·.⁻^ _-]{1,16}$/u.test(s),'Nhập đơn vị ngắn, ví dụ °C, bar hoặc m³/h.|Enter a short unit such as °C, bar or m³/h.','unit');
  return s;
}
const outside=t=>t<0||t>1?'Ngoài dải. Kết quả ngoại suy tuyến tính, không cắt ngưỡng.|Out of range. Results are linear extrapolations without clamping.':'';
function ratio(x,a,b,key) {
  check(a!==b,'Hai đầu dải phải khác nhau.|Range endpoints must differ.',key);
  return (x-a)/(b-a);
}
const range=()=>[signed('lo','Giá trị tại 0%|Value at 0%','',0),signed('hi','Giá trị tại 100%|Value at 100%','',100)];
add(2,'Tín hiệu Analog|Analog signals','Quy đổi hai chiều giữa 4–20 mA, 0–10 V và đại lượng kỹ thuật.|Convert between 4–20 mA, 0–10 V and engineering values.','sensor cam bien transmitter transducer plc 4-20mA 0-10V',
  [select('mode','Giá trị đã biết|Known value','ma',{ma:'Dòng 4–20 mA|Current 4–20 mA',v:'Áp 0–10 V|Voltage 0–10 V',e:eng}),
   signed('ma','Dòng tín hiệu|Signal current','mA',12),signed('v','Điện áp tín hiệu|Signal voltage','V',5),signed('e',eng,'',50),...range(),unit].map(f=>['ma','v','e'].includes(f.id)?{...f,when:d=>f.id===d.mode}:f),
  't = (I − 4)/16 = U/10 = (E − E₀)/(E₁ − E₀)',
  't là vị trí tương đối trên thang tuyến tính. E₀, E₁ ứng với 4 và 20 mA hoặc 0 và 10 V.|t is the fractional position on a linear span. E₀ and E₁ correspond to 4 and 20 mA or 0 and 10 V.',
  'Cảm biến 0–100 bar ở 12 mA tương ứng 50 bar hay 5 V.|A 0–100 bar transmitter at 12 mA indicates 50 bar or 5 V.',
  'Cho phép dải đảo. Giá trị ngoài dải có thể báo lỗi cảm biến. Không giả định hai ngõ tín hiệu có thể đấu trực tiếp.|Reversed spans are allowed. Out-of-range readings may indicate a sensor fault. The two signals are not electrically interchangeable.',
  ({mode,ma,v,e,lo,hi,unit})=>{
    const t=mode==='ma'?(ma-4)/16:mode==='v'?v/10:ratio(e,lo,hi,'hi');
    check(hi!==lo,'Hai đầu dải phải khác nhau.|Range endpoints must differ.','hi');
    const rows={e:[eng,lo+t*(hi-lo),eu(unit)],ma:['Dòng tín hiệu|Signal current',4+16*t,'mA'],v:['Điện áp tín hiệu|Signal voltage',10*t,'V']};
    return result([...Object.keys(rows).filter(key=>key!==mode).map(key=>rows[key]),[percent,100*t,'%']],outside(t));
  });
add(2,'Analog Scaling PLC|PLC analog scaling','Chuyển đổi Raw Value và Engineering Value theo dải tùy chỉnh.|Scale raw PLC counts to engineering units or back.','scale raw count plc 27648 4095 32767 adc',
  [select('mode','Chiều quy đổi|Direction','raw',{raw:'Raw → Engineering',e:'Engineering → Raw'}),
   {...signed('x','Giá trị Raw|Raw value','',13824),when:d=>d.mode==='raw'},
   {...signed('e',eng,'',50),when:d=>d.mode==='e'},
   signed('a','Raw tại 0%|Raw at 0%','',0),signed('b','Raw tại 100%|Raw at 100%','',27648),...range(),unit],
  't = (Raw − R₀)/(R₁ − R₀)   ·   E = E₀ + t (E₁ − E₀)',
  'Nội suy giữa hai điểm hiệu chuẩn. Chiều ngược dùng t = (E − E₀)/(E₁ − E₀) rồi tìm Raw.|Interpolate between two calibration points. In reverse use t = (E − E₀)/(E₁ − E₀) to find Raw.',
  'Với 0–27648 ứng với 0–100 bar, Raw 13824 cho 50 bar.|When 0–27648 maps to 0–100 bar, raw 13824 gives 50 bar.',
  'Xác nhận cấu hình module và mã báo lỗi. Raw ngược là số thực, cần xét cách làm tròn của PLC.|Confirm module configuration and fault codes. Reverse output is fractional, so check PLC rounding rules.',
  ({mode,x,e,a,b,lo,hi,unit})=>{
    eu(unit);
    const raw=mode==='raw', t=ratio(raw?x:e,raw?a:lo,raw?b:hi,raw?'b':'hi');
    check(a!==b&&lo!==hi,'Mỗi dải cần hai đầu khác nhau.|Each span needs distinct endpoints.',a===b?'b':'hi');
    return result([raw?[eng,lo+t*(hi-lo),unit]:['Giá trị Raw|Raw value',a+t*(b-a),''],[percent,100*t,'%']],outside(t));
  });
const format=(n,base,bits)=>n.toString(+base).toUpperCase().padStart(base==2?bits:base==16?bits/4:1,'0');
EIW.formatBase=format;
add(2,'BIN, DEC, HEX và bit|BIN, DEC, HEX & bits','Đổi hệ đếm và bật tắt từng bit của từ 8, 16 hoặc 32 bit.|Convert bases and toggle individual bits in 8-, 16- or 32-bit words.','binary decimal hexadecimal bit mask nhi phan thap luc phan word dword',
  [select('bits','Độ rộng|Word length',16,{8:'8 bit',16:'16 bit',32:'32 bit'}),select('base','Hệ đếm đầu vào|Input base',10,{2:'BIN · 2',10:'DEC · 10',16:'HEX · 16'}),
   {id:'x',label:'Giá trị không dấu|Unsigned value',text:true,value:'165',wide:true,limit:40}],
  'N = Σ bᵢ × 2ⁱ   ·   0 ≤ N < 2ⁿ',
  'Bit 0 là bit thấp nhất. Bấm vào từng bit để đảo trạng thái. Mỗi chữ số HEX biểu diễn 4 bit.|Bit 0 is the least significant. Toggle a bit to change its state. Each HEX digit represents four bits.',
  '165 DEC = A5 HEX = 10100101 BIN ở độ rộng 8 bit.|165 DEC = A5 HEX = 10100101 BIN in an 8-bit word.',
  'Số nguyên không dấu. BIN và HEX có thể bắt đầu bằng 0b và 0x tương ứng. Không xử lý số bù hai.|Unsigned integers. BIN and HEX allow 0b and 0x respectively. Two’s complement is excluded.',
  ({base,bits,x})=>{
    const re={2:/^(?:0b)?[01]+$/i,10:/^\d+$/,16:/^(?:0x)?[\da-f]+$/i};
    check(re[base].test(x),'Chữ số không hợp lệ trong hệ đã chọn.|Invalid digit for the selected base.','x');
    const n=parseInt(x.replace(base==='2'?/^0b/i:base==='16'?/^0x/i:/^$/, ''),+base);
    check(n<2**bits,'Vượt độ rộng từ đã chọn.|Value exceeds word length.','x');
    return result([['DEC',n,''],['HEX',format(n,16,bits),''],['BIN',format(n,2,bits),'']],'',{word:n});
  });
const tables={0:'0 · Coils',1:'1 · Discrete Inputs',3:'3 · Input Registers',4:'4 · Holding Registers'};
add(2,'Địa chỉ Modbus|Modbus addresses','Quy đổi địa chỉ tham chiếu, offset và mã hàm đọc.|Map reference numbers, protocol offsets and read function codes.','40001 400001 register thanh ghi coil RS485 TCP RTU PDU 0-based 1-based',
  [select('table','Vùng dữ liệu|Data table',4,tables),select('mode','Kiểu địa chỉ nhập|Address format','ref',{ref:'Tham chiếu 5/6 số|5/6-digit reference',off:'Offset DEC (0-based)',hex:'Offset HEX (0-based)',one:'Số thứ tự (1-based)|Position (1-based)'}),
   {id:'x',label:'Địa chỉ|Address',value:'40001',text:true,wide:true,limit:12}],
  'Offset = N − 1   ·   Ref = prefix + pad(N, 4/5)',
  'N là số thứ tự từ 1. Ghép tiền tố vùng với 4 hoặc 5 chữ số của N. Offset là địa chỉ truyền trong PDU.|N starts at 1. Concatenate the table prefix with a 4- or 5-digit position. Offset is the PDU address.',
  'Holding Register 40001 hoặc 400001 có offset 0, đọc bằng FC03.|Holding register 40001 or 400001 has offset 0 and uses FC03 for reading.',
  'Quy ước tham chiếu tùy hãng. Giữ cả số 0 đầu vùng coil. Xác nhận cách đánh số và dải hỗ trợ trong tài liệu thiết bị.|Reference notation is vendor-specific. Keep leading zeros for coils. Verify indexing and supported ranges in the device manual.',
  ({table,mode,x})=>{
    if(mode==='ref') check(/^\d{5,6}$/.test(x)&&x[0]===table,'Cần 5 hoặc 6 chữ số với tiền tố đúng vùng đã chọn.|Enter 5 or 6 digits with the selected table prefix.','x');
    else check((mode==='hex'?/^(0x)?[\da-f]{1,4}$/i:/^\d{1,5}$/).test(x),'Định dạng địa chỉ không hợp lệ.|Invalid address format.','x');
    const n=mode==='ref'?Number(x.slice(1)):mode==='hex'?parseInt(x,16)+1:Number(x)+(mode==='off'?1:0);
    check(n>=1&&n<=65536,'Số thứ tự 1–65536, offset 0–65535.|Position 1–65536, offset 0–65535.','x');
    const rows=[['Offset PDU (DEC)',n-1,''],['Offset PDU (HEX)','0x'+format(n-1,16,16),''],['Số thứ tự|Position',n,'']];
    if(n<=9999) rows.push(['Tham chiếu 5 số|5-digit reference',table+String(n).padStart(4,'0'),'']);
    rows.push(['Tham chiếu 6 số|6-digit reference',table+String(n).padStart(5,'0'),''],['Hàm đọc|Read function',({0:'FC01',1:'FC02',3:'FC04',4:'FC03'})[table],'']);
    return result(rows);
  });
})();
