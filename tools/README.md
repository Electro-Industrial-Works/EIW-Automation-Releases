# Cập nhật danh mục EIW

1. Thêm URL công khai chính tắc vào `sitemap.xml` khi xuất bản bài hoặc công cụ mới. Với PDF Electronics Lab, dùng liên kết trên trang thư viện có `hreflang` và `aria-label` như các tài liệu hiện có.
2. Commit nội dung trước để công cụ lấy được thời điểm cập nhật từ lịch sử Git. Chạy `py tools/build_discovery.py` từ thư mục website.
3. Chạy `py tools/build_discovery.py --check`. Đưa hai trang danh mục, `updates.xml` và `sitemap.txt` đã tạo vào commit xuất bản.

Danh mục VI/EN hỗ trợ tra cứu theo tiêu đề, mô tả và mã bài. Nguồn Atom chứa tối đa 30 mục mới cập nhật. Ngày được lấy từ lần sửa gần nhất trong lịch sử Git, hiển thị theo UTC+7.
