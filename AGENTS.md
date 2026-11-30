# Project Rules — AI Command Office (BIDV)

## Nhật ký chỉnh sửa bắt buộc (`CHANGELOG.md`)
- Mỗi khi thực hiện chỉnh sửa mã nguồn trong dự án này (thêm tính năng, sửa lỗi, đổi cấu hình, refactor...), **BẮT BUỘC** cập nhật file `CHANGELOG.md` tại thư mục gốc của dự án trước khi kết thúc tác vụ.
- Luôn chèn mục mới nhất lên **trên cùng** (ngay dưới dòng mô tả đầu file), theo định dạng:
  - Tiêu đề: `## [YYYY-MM-DD HH:mm] — Tóm tắt ngắn gọn thay đổi`
  - **Nguyên nhân / Mục tiêu**
  - **Chi tiết thay đổi theo tệp** (liệt kê rõ từng file đã sửa/tạo/xóa và nội dung chính)
  - **Kiểm thử / Build** (kết quả chạy `tsc` / `vite build` / kiểm tra thực tế)
- Viết bằng tiếng Việt rõ ràng, súc tích, không ghi lộ API key hay mã `APP_ACCESS_PIN` vào nhật ký.

## Bảo mật mã PIN (`APP_ACCESS_PIN`)
- Không khóa màn hình truy cập ứng dụng bằng mã PIN; người dùng vào web sử dụng bình thường.
- Chỉ yêu cầu nhập `APP_ACCESS_PIN` (qua popup Login PIN Access) khi bấm **Hiện key** hoặc **Export** API Key.
- Không thêm lại UI hoặc API đổi `APP_ACCESS_PIN`; mã PIN luôn được chỉnh trực tiếp trong file `.env` trên máy chủ và server đọc động từ `.env`.

## Giao diện Điện thoại & Máy tính
- Giữ cơ chế chuyển đổi riêng giữa chế độ **Điện thoại (`mobile`)** và **Máy tính (`desktop`)** (`uiLayoutMode`), dùng `h-[100dvh]` và thanh Bottom Tab Bar cho mobile.
- Duy trì cấu hình PWA (`manifest.webmanifest`, `viewport-fit=cover`) để hỗ trợ chạy toàn màn hình trên điện thoại.

## Chuẩn AI Prompt & Tệp kết quả đầu ra
- Luôn tiêm ngày/năm hiện tại thực tế từ hệ thống máy chủ vào `systemInstruction` của AI (tránh lỗi AI tự điền năm cũ như `© 2025`).
- Cấm AI sinh nút tải/xuất giả bằng `alert(...)` trong mã HTML kết quả; mọi nút xuất dữ liệu phải tải file thật (`Blob`) hoặc dùng `window.print()`.
- Tôn trọng định dạng tệp đầu ra của từng bước (`.mp4` định tuyến sang model video và copy vào thư mục `projects/<folder>/`; `.png` định tuyến sang model tạo ảnh).
