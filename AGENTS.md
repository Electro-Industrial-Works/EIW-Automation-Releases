# EIW · Hướng dẫn cập nhật website

Mở **Electro-Industrial-Works/EIW-Automation-Releases**, nhánh **`gh-pages`**. Đây là cây website tĩnh phục vụ [GitHub Pages](https://electro-industrial-works.github.io/EIW-Automation-Releases/). Nhánh mặc định `main` chứa tài liệu phát hành.

1. Kiểm tra `git remote -v`, `git status -sb` và `git ls-files`. Ghi nhận thay đổi có sẵn và giữ nguyên phần của người dùng. Với bản lấy về một phần, tra `git show HEAD:tools/README.md` hoặc đường dẫn cần đọc trước khi kết luận thiếu tệp.
2. Tra đúng dòng bên dưới, đọc hướng dẫn cấp thư mục nếu có. Chốt trang đích, ngôn ngữ và phụ thuộc trực tiếp. Chỉ mở rộng khi có liên kết, tài nguyên dùng chung hoặc yêu cầu cụ thể.
3. Đường dẫn tính từ gốc repo. **VI + EN** nghĩa là đường dẫn đã ghi và cùng đường dẫn có thêm tiền tố `en/`. HTML tĩnh thường vừa là nguồn chỉnh sửa vừa là tệp xuất bản. Giữ nguyên URL, chữ hoa/thường, canonical, hreflang và cách chọn ngôn ngữ của từng trang.

## Bảng tra cứu

| Bộ phận | Đường dẫn thực tế trong repo (nguồn, VI/EN, bản xuất nếu có) | Tệp liên quan khi cập nhật | Kiểm tra tối thiểu |
|---|---|---|---|
| Trang chủ, menu | `index.html`, `en/index.html` | `assets/eiw-tools/portal.css`, `assets/eiw-tools/portal.js`, `assets/eiw-pdf/home.css` và CSS nội tuyến | Menu, neo, đổi ngôn ngữ, thẻ và nút trên điện thoại/máy tính |
| RelayWork · giới thiệu | `products/relaywork/index.html`, `en/products/relaywork/index.html` | `site.css`, `site.js`, thẻ trang chủ nếu cùng nội dung. Tải qua GitHub Releases và Microsoft Store | So lời giới thiệu VI/EN, nút tải, liên kết Help đúng ngôn ngữ |
| RelayWork · bản chạy và Help | `relaywork/EIW_RelayWork_2.4.html`, `relaywork/help/index.html` dùng chung VI/EN. Bản Store riêng trong `relaywork-store/` | `relaywork/README.md`, `relaywork/product.json`, `relaywork/help/available.js`, `relaywork-store/sw.js`. Git có cả `relaywork/Help/` và `relaywork/help/`, tránh ghi đè trên Windows | Mở đúng bản, thử Help với `#vi-home` và `#en-home`, kiểm tra ngoại tuyến nếu chạm bản chạy |
| PLCWork | VI + EN `products/plcwork/index.html`, `plcwork/help/index.html` | `site.css`, `site.js`, `plcwork/store-privacy/index.html`. Bộ cài nằm ngoài cây web, qua Releases/Store | Đúng phiên bản, tải, hướng dẫn và liên kết chéo |
| PLCLink | VI + EN `products/plclink/index.html`. Repo chỉ có trang giới thiệu sản phẩm | Thẻ trên hai trang chủ, gói ZIP ngoài cây web trên GitHub Releases | Link tải và mục thử nghiệm cộng đồng |
| Electronics Lab | Bài HTML độc lập dùng chung trong `electronics-lab/`. Mẫu `electronics-lab/EIW_Pulse_05_KeoDaiXung_NE555.html` | `electronics-lab/index.html`, `en/electronics-lab/index.html`, PDF trong `electronics-lab/docs/`, `sitemap.xml` | Kiểm tra Lab bên dưới, mở từ hai mục lục, tìm mã, thử mô phỏng, tải và mở ngoại tuyến |
| Engineering Tools | `engineering-tools/index.html`, `engineering-tools/catalog.json`, mẫu `engineering-tools/et11/index.html` | Logic, CSS trong `engineering-tools/assets/`, `engineering-tools/sw.js`, PDF trong `engineering-tools/docs/`. Trang chủ đếm mục đã phát hành | `?lang=vi`, `?lang=en`, lọc nhóm, đếm, phép tính mẫu, bộ nhớ đệm |
| Mini Tools · Mini_Doc | VI + EN `products/mini-doc/index.html`. ZIP trên Releases | Trình soạn thảo chung `products/mini-doc/editor/index.html`, `products/mini-doc/editor/web.js`, `products/mini-doc/editor/web.css`, tài nguyên `assets/mini-doc/web/` | Mở đúng ngôn ngữ, nhập tiếng Việt, lưu và mở lại DOCX |
| Tiện ích · QR, Két Mật Khẩu | VI + EN `products/qr-tools/index.html` chứa công cụ, `products/password-vault/index.html` chỉ giới thiệu | Thẻ trang chủ, `assets/password-vault/`. Tải két từ Releases của EIW-Password-Vault | Tạo và đọc QR mẫu, kiểm tra đích tải két |
| Tiện ích · ảnh, OCR, Word ↔ PDF | VI + EN `utilities/image/`, `utilities/ocr/`, `utilities/word-pdf/` | `assets/daily/app.mjs`, `assets/daily/style.css`, thư viện tải khi dùng | Chạy chức năng sửa bằng tệp mẫu, mở kết quả, thử tệp không hợp lệ |
| PDF Tools | VI + EN `pdf-tools/index.html`, mẫu `pdf-tools/merge/index.html` | `assets/eiw-pdf/app.mjs`, `assets/eiw-pdf/style.css`, `assets/eiw-pdf/vendor/` | Mở từ trang chủ, thử PDF mẫu và kiểm tra tệp xuất |
| Tài liệu, Knowledge Hub | VI + EN `knowledge/index.html`, mẫu `knowledge/rw01-start-stop-24vdc/index.html` | `assets/knowledge/library.js`, `assets/knowledge/article.css`, tài nguyên từng bài, liên kết Help/PDF trên trang chủ | Tìm/lọc, mở bài tương ứng VI/EN, kiểm tra tệp tải và liên kết về mục lục |
| Weekly Challenge | VI + EN `weekly-challenge/index.html`, `weekly-challenge/start-stop-restart-guard/index.html` | `assets/knowledge/weekly-challenge.css`, `assets/knowledge/article.css`, liên kết từ Knowledge Hub | Mở thử thách từ danh sách, đổi ngôn ngữ, thử liên kết bài liên quan |
| Giao diện dùng chung | `site.css`, `site.js`, `assets/eiw-tools/`, `assets/knowledge/` | Tra thẻ link/script và phiên bản tài nguyên trên trang sử dụng | Thử trang đại diện mỗi mẫu bị ảnh hưởng, menu, cuộn, nút Trang chủ |
| SEO, tìm kiếm, Atom | Sửa metadata HTML, `sitemap.xml` và khi cần `tools/build_discovery.py` | Tệp sinh tự động gồm `catalog/index.html`, `en/catalog/index.html`, `sitemap.txt`, `updates.xml` | Đối chiếu URL VI/EN và chạy kiểm tra danh mục khi thay đổi nguồn |
| Xuất bản GitHub Pages | Gốc `gh-pages`, `.nojekyll`. Xem [Actions](https://github.com/Electro-Industrial-Works/EIW-Automation-Releases/actions) | `.github/workflows/lab-home.yml` kiểm tra Lab. `.github/workflows/container.yml` kiểm thử và đóng gói container riêng | Xem kết quả Pages và các tác vụ liên quan đúng commit, kiểm tra URL công khai |

## Hai điểm bắt đầu

- **Thêm bài NE555 về tạo xung** — xem mẫu PULSE-05 trong bảng và mục `#topic-pulse` của hai mục lục Lab. Chủ đề là mục HTML, các bài nằm trực tiếp trong `electronics-lab/`. Chọn mã chưa dùng, giữ liên kết mở `#vi` và `#en` theo mẫu, liên kết tải HTML và thêm URL chính tắc vào sitemap. Không đưa bài vào danh mục Engineering Tools.
- **Sửa lời giới thiệu RelayWork** — mở hai tệp ở dòng giới thiệu, đối chiếu bản dịch và chỉ sửa ngôn ngữ được yêu cầu. Chỉ xét thẻ trang chủ nếu cần đồng bộ. Giữ nguyên bản chạy, Help và gói tải khi chỉ sửa lời giới thiệu.

## Kiểm tra và bàn giao

- Ưu tiên quy trình trong [tools/README.md](tools/README.md). Với bài Lab, chạy `python tools/lab_home.py --check` và `python -B tools/test_lab_home.py`. Nếu thiếu nút, xem hướng dẫn sửa, rà diff rồi kiểm tra lại. Hook cục bộ tùy máy. GitHub Actions có thể tạo thêm commit sửa nút.
- Khi cần cập nhật danh mục, commit nội dung trước để ghi nhận ngày, chạy `python tools/build_discovery.py` rồi `python tools/build_discovery.py --check`. Rà và commit các đầu ra liên quan. Không sửa tay tệp sinh tự động.
- Với sửa đổi cục bộ, thử đúng trang, chức năng và liên kết bị tác động. Với CSS, JavaScript, menu, mẫu hay cấu hình xuất bản dùng chung, tìm nơi sử dụng, ví dụ `git grep -l 'portal.js' -- index.html en/index.html` cho hai trang chủ. Mở rộng tìm kiếm tới các trang khác cùng dùng tài nguyên và thử mẫu đại diện. Giữ các kiểm thử bắt buộc của repo.
- Chạy `git diff --check`, stage đúng tệp, đọc `git diff --cached` và chạy `git diff --cached --check`. Tách thay đổi người dùng khỏi commit. Chỉ sửa Markdown thì kiểm tra đường dẫn và diff, không cần build hay GUI.
- **Bản xem trước** — gửi bản xem được và cách mở, không đẩy lên nhánh xuất bản. **Triển khai GitHub Pages** — khi được yêu cầu, push lên `gh-pages`, chờ Pages và xác minh bản công khai. Gửi URL đã kiểm tra cùng danh sách tệp cần chép lên eiwtools.com theo đường dẫn tương đối, kể cả tài nguyên và đầu ra thay đổi. Để người dùng tự chép.
- Báo cáo riêng **tĩnh**, **HTTP** và **thao tác trình duyệt**. Ghi PASS, FAIL hoặc SKIP kèm phạm vi và lý do bỏ qua. HTTP 200 không chứng minh chức năng hoạt động.
