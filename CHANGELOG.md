# Nhật ký Chỉnh sửa Dự án — AI Command Office (BIDV)

> Tệp này lưu lại toàn bộ lịch sử chỉnh sửa mã nguồn chi tiết của dự án `ai-command-office` (mới nhất nằm ở trên cùng).

---

## [2026-11-30 16:35] — Tự động đồng bộ danh sách Model AI & Hiển thị giới hạn Quota lên Dashboard Token

### Nguyên nhân / Mục tiêu
- Trước đây bảng "Chi tiết Token & Thời gian hồi phục từng Model" chỉ hiển thị các model đã từng được gọi ít nhất 1 lần và không hiển thị định mức giới hạn của từng model.
- Bổ sung cơ chế tự động đồng bộ toàn bộ danh sách `AI_MODELS` sang Dashboard Token: mỗi khi có model mới được thêm vào `src/types/office.ts`, Dashboard tự động cập nhật hiển thị model đó cùng nhà cung cấp và giới hạn gói API tương ứng.

### Chi tiết thay đổi theo tệp
- **`src/components/SettingsUsageModal.tsx`**
  - Import `AI_MODELS` trực tiếp từ `src/types/office.ts`.
  - Bổ sung hàm `inferModelMeta()` tự động nhận diện Provider và định mức giới hạn gói (`Free: 15 RPM / 1.000 RPD`, `Free: 0 req/ngày • Paid OK` cho Video, `Không giới hạn (Offline)` cho Local Ollama, v.v.).
  - Cập nhật `byModelMap` tự động nạp toàn bộ `AI_MODELS` làm danh sách gốc, sau đó gộp (merge) dữ liệu `usageRecords` thực tế.
  - Bổ sung cột **Giới hạn / Gói** và nhãn **Tự động đồng bộ (`15 Model`)** trên bảng thống kê.

### Kiểm thử / Build
- Typecheck `npx tsc -b`: **Hoàn thành (0 lỗi)**.

---

## [2026-11-30 15:45] — Sửa lỗi 404 Model 'gemini-omni-1.2-flash' not found (`v1beta`) & Bổ sung dự phòng tự động cho Video-Bot

### Nguyên nhân / Mục tiêu
1. Khi chạy bước 2 có Robot xử lý Video (Video-Bot), hệ thống báo lỗi: `404 Model 'gemini-omni-1.2-flash' not found. If this model or capability is only available in v1beta, set the API version to 'v1beta'`.
   - **Nguyên nhân:** SDK `@google/genai` mặc định trỏ về endpoint `v1` của Gemini Developer API. Mô hình đa phương thức tạo/sửa video `gemini-omni-1.2-flash` được quản lý trên endpoint `v1beta`. Khi khởi tạo `new GoogleGenAI({ apiKey })` mà không truyền `apiVersion: 'v1beta'`, yêu cầu bị gửi tới `v1` và gây lỗi 404.
2. Tránh làm gián đoạn luồng công việc nhiều bước (Multi-Agent Workflow) nếu tài khoản người dùng chưa được cấp quyền tạo video trực tiếp hoặc bị hạn chế theo vùng địa lý.

### Chi tiết thay đổi theo tệp
- **`server/aiMiddleware.ts`**
  - Khởi tạo `@google/genai` với cấu hình chuẩn `new GoogleGenAI({ apiKey: effectiveKey, apiVersion: 'v1beta' })`.
  - Bổ sung ánh xạ đầy đủ cho `gemini-omni-1.2-flash`, `gemini-omni-1.1-flash`, `Gemini Omni 1.2 Flash` trong `GEMINI_MODEL_ID_MAP` và `GEMINI_VIDEO_MODELS`.
  - Thiết lập cơ chế tự động thử lại danh sách mô hình video (`gemini-omni-1.2-flash` -> `gemini-omni-1.1-flash`).
  - Thêm cơ chế **Graceful Fallback tự động**: Nếu API tạo video trực tiếp không khả dụng hoặc bị giới hạn quota/vùng, robot sẽ không báo lỗi sập quy trình mà tự động chuyển giao hoàn tất toàn bộ **Kịch bản phân cảnh Video (Storyboard), góc máy, lời thoại và Prompt AI chi tiết** bằng `gemini-4-neon` / `gemini-3.5-flash-lite`.
- **`src/components/tools/PacketTracerTab.tsx`**
  - Hoàn tất tính năng chỉnh sửa cáp nối/cổng kết nối trực tiếp trên dây cáp (HTML badge) và ô nhập cổng / danh sách chọn cổng trong Inspector.
  - Hỗ trợ đổi linh hoạt giữa 24 Cổng và 48 Cổng trên mặt trước Switch; bổ sung các model thiết bị Cisco Catalyst 9200 (24P), Catalyst 9300 (48P) và Router ISR C1121-8P.
- **`dist-server/prodServer.cjs`**
  - Đóng gói cập nhật bundle máy chủ sản xuất đồng bộ mã nguồn mới.

### Kiểm thử / Build
- Typecheck `npx tsc -b`: **Hoàn thành thành công (0 lỗi)**.
- Build server `npm run build:server`: **Thành công (dist-server/prodServer.cjs 2.0 MB)**.

---

## [2026-11-30 11:50] — Thiết lập quy tắc dự án (`AGENTS.md`) & quy tắc nhật ký toàn cục

### Nguyên nhân / Mục tiêu
- Lưu vĩnh viễn các ràng buộc kiến trúc của dự án `ai-command-office` và thói quen tự động cập nhật `CHANGELOG.md` sau mỗi đợt chỉnh sửa mã nguồn.

### Chi tiết thay đổi theo tệp
- **`AGENTS.md`**: Bổ sung quy tắc bảo mật `APP_ACCESS_PIN` (chỉ hỏi khi xem/xuất key, chỉnh trực tiếp trong `.env`), chế độ giao diện Điện thoại/Máy tính + PWA, chuẩn tiêm thời gian thực cho AI prompt và đầu ra Media/Video.
- **`CHANGELOG.md`**: Khởi tạo và cập nhật nhật ký lịch sử chỉnh sửa của dự án.
- **`~/.gemini/config/rules/auto-changelog.md`** *(Global Rule)*: Áp dụng quy tắc tự động ghi `CHANGELOG.md` cho mọi dự án trên máy.

### Kiểm thử / Build
- Đã kiểm tra cấu trúc file Markdown và YAML frontmatter (`trigger: always_on`) hợp lệ theo chuẩn Antigravity.

---

## [2026-11-30 11:30] — Sửa lỗi năm `© 2025`, hoàn thiện luồng xuất Video `.mp4` / Ảnh `.png` & cho phép đổi định dạng tệp kết quả từng bước

### Nguyên nhân / Mục tiêu
1. Các trang HTML do AI tạo hiển thị footer `© 2025` dù hệ thống đang ở năm `2026` vì `systemInstruction` chưa truyền thời gian thực của máy chủ cho AI.
2. Khi giao nhiệm vụ tạo video/ảnh bìa, AI Tự chia việc (`/api/auto-plan`) vẫn sinh `Frontend-Bot` xuất `index.html` có nút bấm giả `alert("Đã tải xuống cấu hình Cover Art và Script...")` thay vì xuất file `.mp4`/`.png` thật; đồng thời `/api/projects/save` chưa đóng gói tệp `.mp4` vào thư mục dự án.
3. Cho phép người dùng chủ động đổi định dạng tệp kết quả của từng bước ngay trên sơ đồ/thẻ quy trình.

### Chi tiết thay đổi theo tệp
- **`server/aiMiddleware.ts`**
  - Thêm hàm `getCurrentDateContext()` tự động tiêm ngày/tháng/năm thực tế của máy chủ vào `systemInstruction` của `/api/agent-run`, `/api/agent-chat` và `/api/auto-plan`, bắt buộc dùng năm hiện tại (`© 2026`) và cấm dùng năm cũ (2024/2025).
  - Cập nhật `/api/auto-plan`: bổ sung quy tắc bắt buộc xuất `.mp4` cho yêu cầu video/clip/hoạt họa và `.png` cho yêu cầu ảnh bìa/poster, không tạo `index.html` thay cho media.
  - Cập nhật `/api/agent-run`: nhận diện định dạng đầu ra `.mp4`/`.webm`/`.mov` và `.png`/`.jpg`/`.webp` để tự định tuyến sang model `Gemini Omni 1.2 Flash (Video / Hoạt họa)` hoặc `Gemini Nano Banana 2.1 (Tạo Ảnh)` khi có `GEMINI_API_KEY`; bổ sung prompt chuyên biệt cho video và chỉ thị cấm tạo nút tải giả dùng `alert(...)` trong mã HTML.
  - Cập nhật `/api/projects/save` & `SaveProjectPayload`: bổ sung trường `videoUrl`, tự động copy tệp `.mp4` từ `projects/omni-videos/` vào thẳng thư mục dự án xuất ra và ưu tiên nhận diện `.mp4` làm tệp chính khi không có web demo.
- **`src/data/teamPresets.ts`**
  - Thêm thuộc tính `isVideoModel?: boolean` vào `TeamAgentBlueprint` và hỗ trợ tự chọn `Gemini Omni 1.2 Flash (Video / Hoạt họa)` trong `pickOptimalModelForBlueprint`.
- **`src/store/useOfficeStore.ts`**
  - Cập nhật `autoPlanTeam`: tự nhận diện đuôi `.mp4`/`.webm`/`.mov` để gán model tạo video.
  - Cập nhật `saveCompletedProjectToDisk`: gửi kèm `videoUrl` lên `/api/projects/save`.
  - Cập nhật `updateAgentProfile`: tự động chuyển đổi model của Robot khi người dùng đổi đuôi tệp đầu ra sang `.mp4` (Video) hoặc `.png`/`.jpg` (Ảnh).
- **`src/components/workflow/AgentNode.tsx`** & **`src/components/workflow/WorkflowEditor.tsx`**
  - Cho phép bấm trực tiếp vào tên tệp đầu ra ở góc dưới phải của từng Node (PC & Mobile) để sửa tên hoặc chọn nhanh đuôi file (`.mp4`, `.png`, `.html`, `.md`, `.csv`, `.json`).
  - Hiển thị biểu tượng Video (`Film`) cho các artifact có `videoUrl`.

### Kiểm thử / Build
- Chạy `npm run build:online` (`tsc -b && vite build && npm run build:server`): **Thành công (0 lỗi)**.

---

## [2026-11-30 09:15] — Giao diện Điện thoại / Máy tính riêng, hỗ trợ PWA & chỉ yêu cầu mã PIN Access khi bấm "Hiện key"

### Mục tiêu
1. Tắt màn hình khóa mã PIN khi truy cập web; bỏ hẳn khung đổi mã PIN trên UI để chỉnh trực tiếp `APP_ACCESS_PIN` trong file `.env` trên máy chủ; chỉ bật khung đăng nhập mã PIN Access khi người dùng bấm **Hiện key** (hoặc **Export Key**) trong mục cấu hình API.
2. Khắc phục tình trạng cắt chữ, đè nhãn, chật khung khi mở web trên điện thoại; thêm nút chuyển đổi riêng giữa chế độ **Điện thoại (`ĐThoại`)** và **Máy tính (`PC`)** cùng cấu hình PWA toàn màn hình.

### Chi tiết thay đổi theo tệp
- **`server/aiMiddleware.ts`**
  - Gỡ global PIN gate chặn toàn bộ `/api/*` để truy cập web không bị khóa.
  - Thêm hàm `getCurrentAccessPin()` đọc động `APP_ACCESS_PIN` trực tiếp từ file `.env` trên đĩa (fallback `process.env.APP_ACCESS_PIN`), có hiệu lực ngay khi sửa `.env` mà không cần restart.
  - Tắt hoàn toàn khả năng đổi `APP_ACCESS_PIN` qua `/api/save-env`; giữ nguyên `APP_ACCESS_PIN` từ `.env` khi lưu các API Key khác.
  - Giữ chặt xác thực `X-Reveal-Pin` cho endpoint `/api/export-env-keys`.
- **`src/App.tsx`**
  - Gỡ `<PinLockOverlay />` khỏi giao diện chính.
  - Dùng `h-[100dvh]` và tách 2 bố cục rõ ràng theo `uiLayoutMode`:
    - `mobile`: 1 màn hình toàn phần + thanh **Bottom Tab Bar** 5 tab (`Sảnh`, `Điều phối`, `Chat AI`, `Quy trình`, `Log`) hỗ trợ `safe-area-inset-bottom`.
    - `desktop`: bố cục 3 cột kéo giãn kích thước như cũ.
- **`src/components/ApiConfigModal.tsx`** & **`src/store/useOfficeStore.ts`**
  - Xóa khối UI đổi mã PIN (`Đổi PIN mới / Lưu PIN`).
  - Thêm **Popup Login mã PIN Access** chỉ mở khi bấm nút **Hiện key** hoặc **Export `.json`/`.env`**. Khi xác thực đúng PIN, tự gọi `/api/export-env-keys` để hiển thị key thật đang lưu trong `.env` (hoạt động cả trên điện thoại/trình duyệt mới).
  - Bảo vệ các key trong `.env` không bị ghi đè rỗng khi lưu cấu hình ở trạng thái chưa mở khóa `showSecrets`.
- **`src/types/office.ts`** & **`src/store/useOfficeStore.ts`**
  - Bổ sung kiểu `UiLayoutMode` (`'desktop' | 'mobile'`) và `MobileTab`, tự động nhận diện điện thoại (kể cả xoay ngang) và lưu lựa chọn thủ công vào `localStorage`.
- **`src/components/Header.tsx`**
  - Thêm nút chuyển đổi **`ĐThoại` ↔ `PC`** ngay trên thanh Header.
  - Tạo Header rút gọn riêng cho chế độ Mobile kèm Menu trượt (`☰`) gom các công cụ phụ (`Packet Tracer`, `Excel / Word`, `Silicon Lab`, `Demo/AI Thật`, `Cài đặt`, `Hướng dẫn`, `Sáng/Tối`).
- **`src/components/sidebar/ControlSidebar.tsx`** & **`src/components/sidebar/AgentChatTab.tsx`**
  - Tách riêng phần `Điều phối` và `Log` toàn màn hình ở chế độ Mobile (`mobileSection`).
  - Thu gọn bộ chọn Chuyên viên AI trong Chat thành dải chip cuộn ngang 1 dòng ở chế độ Mobile.
- **`src/components/office3d/OfficeScene.tsx`**, **`src/components/office2d/Office2DView.tsx`**, **`src/components/workflow/WorkflowEditor.tsx`**
  - Rút gọn HUD Sảnh 3D/2D và cho phép thanh công cụ đáy cuộn ngang trên Mobile.
  - Bổ sung chế độ **Thẻ dọc (Vertical Stepper)** mặc định cho màn hình Quy trình trên điện thoại (kèm nút chuyển sang Sơ đồ Canvas).
- **`index.html`**, **`public/manifest.webmanifest`**, **`server/prodServer.ts`**
  - Thêm cấu hình PWA (`display: standalone`, `viewport-fit=cover`, `theme-color`) và MIME type `.webmanifest` để thêm vào màn hình chính điện thoại chạy toàn màn hình.

### Kiểm thử / Build
- Chạy `npm run build:online` (`tsc -b && vite build && npm run build:server`): **Thành công (0 lỗi)**.
