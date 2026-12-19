// The website never requests microphone access. Speech runs in the Windows package.
(() => {
  const byId = id => document.getElementById(id);
  const guide = byId('webVoiceGuide');
  const button = byId('webVoice');
  function localize() {
    const en = byId('lang').value === 'en';
    const tr = (vi, english) => en ? english : vi;
    const home = byId('webHome');
    home.href = tr('../', '../../../en/products/mini-doc/');
    home.querySelector('span').textContent = tr('Trang chủ', 'Home');
    home.title = tr('Trang chủ Mini_Doc (mở thẻ mới)', 'Mini_Doc home (opens in a new tab)');
    home.setAttribute('aria-label', home.title);
    button.textContent = tr('🎙 Nhập giọng nói', '🎙 Voice typing');
    byId('voiceTitle').textContent = tr('Nhập giọng nói trên Windows', 'Voice typing on Windows');
    byId('voiceIntro').textContent = tr(
      'Bản web chỉ soạn văn bản. Hãy lưu tài liệu dưới dạng DOCX trước khi chuyển sang bản Windows.',
      'The web editor is for text editing only. Save your document as a DOCX file before switching to Windows.');
    byId('voiceStart').textContent = tr(
      'Tải và giải nén toàn bộ gói ZIP. Trên Windows 11 x64 đã cài Node.js 22 x64, chạy tệp sau và giữ cửa sổ lệnh mở.',
      'Download and extract the entire ZIP. On Windows 11 x64 with Node.js 22 x64, run the following file and keep the command window open.');
    byId('voiceWait').textContent = tr(
      'Mở lại DOCX, chọn ngôn ngữ và cho phép dùng micro. Gói đã có Whisper small. Bấm Dừng rồi đợi xử lý xong trước khi sửa trang hoặc đổi tài liệu.',
      'Reopen your DOCX, choose a language and allow microphone access. Whisper small is included. After pressing Stop, wait for processing to finish before editing or switching documents.');
    byId('voiceLink').textContent = tr('Tải bản có nhập giọng nói', 'Download for voice typing');
    byId('voiceLink').href = 'https://github.com/Electro-Industrial-Works/EIW-Automation-Releases/releases/download/Mini_Doc-RC1/Mini_Doc-RC1.zip';
    byId('voiceBack').textContent = tr('Tiếp tục soạn', 'Keep writing');
  }
  localize();
  byId('lang').addEventListener('change', localize);
  guide.addEventListener('keydown', event => event.stopPropagation());
  button.addEventListener('mousedown', event => event.preventDefault());
  button.addEventListener('click', () => {localize(); guide.showModal()});
})();
