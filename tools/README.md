# Cập nhật danh mục EIW

## Nút Trang chủ của Electronics Lab

- Trên máy đã cài `tools/lab_nav/pre-commit` vào `.git/hooks/pre-commit`, Git tự kiểm tra bài HTML mới hoặc sửa trong `electronics-lab/` và thêm nút VI/EN vào cùng commit. Nếu chỉ chọn một phần thay đổi của bài thiếu nút, công cụ dừng để tránh đưa phần chưa chọn vào commit.
- Khi đẩy lên `gh-pages`, GitHub Actions kiểm tra lại toàn bộ bài. Nếu thiếu nút, bot tạo commit bổ sung và yêu cầu Pages dựng lại. Bài có thể xuất hiện trước khi bot hoàn tất. Theo dõi mục Actions → Electronics Lab home navigation.
- Chạy `python tools/lab_home.py --check` để kiểm tra, bỏ `--check` để sửa. Chạy `python -B tools/test_lab_home.py` để thử gỡ và chèn lại nút trong bộ nhớ.
- Giữ mẫu thanh điều hướng và cơ chế đổi ngôn ngữ của bài hiện có. Với mẫu JavaScript chưa nhận diện hoặc nút trùng, kiểm tra sẽ báo lỗi để rà soát. Các trang index được bỏ qua.

## Cập nhật danh mục tìm kiếm

1. Thêm URL công khai chính tắc vào `sitemap.xml` khi xuất bản bài hoặc công cụ mới. Với PDF Electronics Lab, dùng liên kết trên trang thư viện có `hreflang` và `aria-label` như các tài liệu hiện có.
2. Commit nội dung trước để công cụ lấy được thời điểm cập nhật từ lịch sử Git. Chạy `py tools/build_discovery.py` từ thư mục website.
3. Chạy `py tools/build_discovery.py --check`. Đưa hai trang danh mục, `updates.xml` và `sitemap.txt` đã tạo vào commit xuất bản.

Danh mục VI/EN hỗ trợ tra cứu theo tiêu đề, mô tả và mã bài. Nguồn Atom chứa tối đa 30 mục mới cập nhật. Ngày được lấy từ lần sửa gần nhất trong lịch sử Git, hiển thị theo UTC+7.
