# AI Command Office

**AI AGENT OFFICE** — "Văn phòng AI" chạy trên web để giao việc cho các Agent AI thực thi theo quy trình nhiều bước và xuất ra tệp kết quả thật (`.html`, `.md`, `.json`, `.csv`, `.png`, `.mp4`…).

**Công nghệ:** React 18 · Vite · Zustand · Three.js (React Three Fiber) · React Flow (`@xyflow/react`) · Tailwind CSS · Backend Node middleware tích hợp vào Vite (`server/aiMiddleware.ts`).

---

## Mục lục
1. [Màn hình Làm việc](#1-màn-hình-làm-việc-mặc-định)
2. [Quy trình (Workflow / DAG)](#2-quy-trình-workflow--dag)
3. [Quản lý Agent](#3-quản-lý-agent)
4. [Sảnh văn phòng 3D / 2D](#4-sảnh-văn-phòng-3d--2d)
5. [Kết quả & Dự án](#5-kết-quả--dự-án)
6. [Packet Tracer mô phỏng](#6-packet-tracer-mô-phỏng)
7. [AI & Model](#7-ai--model)
8. [Cấu hình API & Bảo mật](#8-cấu-hình-api--bảo-mật)
9. [Theo dõi Token & Quota](#9-theo-dõi-token--quota)
10. [Nhật ký (Log)](#10-nhật-ký-log)
11. [Giao diện Điện thoại & PWA](#11-giao-diện-điện-thoại--pwa)
12. [Cài đặt, chạy & triển khai](#12-cài-đặt-chạy--triển-khai)

---

## 1. Màn hình Làm việc (mặc định)
- Bố cục Desktop **2 cột**: Khung Giao việc (`ControlSidebar`) ↔ Khung Chat AI (`AgentChatTab`), có thể kéo giãn kích thước.
- **6 mẫu đầu việc chọn nhanh** (`src/data/teamPresets.ts`):
  - ✨ Trợ lý Đa năng
  - 🔌 Sơ đồ Mạng
  - 📊 Báo cáo CNTT
  - 📦 PDQ Deploy
  - 🛠️ DevOps / Playbook
  - 🌐 Web / Dashboard
- Luồng chạy 1 bước (`AI-Assistant`), tùy chọn bật thêm **bước Kiểm chứng QA** (`QA-Verifier`).
- Chọn **1 Model AI chung** qua dropdown.
- **Đính kèm tệp**: ảnh, PDF, video, text/HTML, **Excel** (`.xlsx/.xls/.xlsm/.ods` → CSV từng sheet) và **Word** (`.docx` qua mammoth), giữ tối đa 120.000 ký tự/tệp.
- **Chat AI** với từng Agent; AI nhận được cả tệp đính kèm khi giao việc và artifact mới nhất (tối đa 16.000 ký tự).

## 2. Quy trình (Workflow / DAG)
- Trình chỉnh sửa sơ đồ node Agent (`WorkflowEditor`, `AgentNode`); kết quả bước trước tự động làm ngữ cảnh cho bước sau.
- Bắt đầu / dừng / **chạy lại từ một bước** / chạy riêng 1 Agent / **khóa Agent** (bỏ qua bước).
- Sửa tên hoặc đuôi tệp đầu ra ngay trên node (`.mp4`, `.png`, `.html`, `.md`, `.csv`, `.json`) — tự chuyển model Video/Ảnh tương ứng.
- **Kiểm chứng bàn giao (Evidence)**: trạng thái `passed` / `passed_with_notes` / `blocked`, checklist, mục còn thiếu, ghi chú bàn giao, thông tin dùng model dự phòng (fallback).
- **Tổng kết lần chạy** (Run Summary): trạng thái và token vào/ra của từng bước.
- Mobile mặc định hiển thị dạng **Thẻ dọc (Vertical Stepper)**, có thể chuyển sang Canvas.

## 3. Quản lý Agent
- Thêm / xóa Agent, sửa hồ sơ (tên, vai trò, ghi chú, màu), đổi model, ghi chú nhóm, khôi phục Agent mặc định (`AgentManagerTab`).
- **Đội Agent tuần hoàn** (`src/data/periodicAgents.ts`) gồm 6 nhóm:
  | Nhóm | Phụ trách |
  |---|---|
  | C · Carbon Core | Kiến trúc, Điều phối, QA & Review |
  | Si · Silicon NetOps | Sơ đồ mạng, Cisco IOS, Switch/Firewall & AST |
  | Fe · Iron Backend & PDQ | Ansible, PDQ Deploy, PowerShell, DB & Infra |
  | Xe · Xenon AI & Report | Báo cáo Excel/Word, Log & Audit |
  | Li · Lithium End-User | Máy trạm Windows, Group Policy, Helpdesk |
  | Ne · Neon Web & UI | HTML5, Dashboard, Game & E2E |
- **AI Tự chia việc** (`/api/auto-plan`): tự lập đội và chia bước, hiển thị model phụ trách và số token tiêu thụ.
- Xuất / nạp snapshot trạng thái văn phòng (`office_state.json`).

## 4. Sảnh văn phòng 3D / 2D
- Văn phòng 3D (React Three Fiber) với nhân vật Agent di chuyển giữa khu bàn làm việc và phòng họp theo trạng thái.
- Chế độ 2D nhẹ, giao diện Sáng / Tối, bật/tắt nhãn tên, reset camera, gọi tất cả Agent về bàn.

## 5. Kết quả & Dự án
- **Trình xem Artifact** (`ArtifactViewerModal`): xem mã nguồn, sửa & lưu nội dung, sao chép, tải tệp, **chạy thử HTML/Game**, mở tab mới, tải ảnh `.png` / video `.mp4`.
- Tự động lưu dự án vào `projects/<Tên>_<thời gian>/` (`/api/projects/save`, kể cả copy `.mp4`); mở thư mục dự án hoặc mở demo trực tiếp.
- `projects/Examples_Showcase/` chứa 5 ví dụ mẫu: sơ đồ mạng, báo cáo CNTT chi nhánh, dashboard DevOps, PDQ blueprint, slide pipeline AI.

## 6. Packet Tracer mô phỏng
- Thêm thiết bị: Router **Cisco ISR C1121-8P**, Switch **Catalyst 9200L (24P PoE+)** / **9300 (48P PoE+)**, PC giao dịch viên, máy **ATM/CRM BIDV**.
- Nối / gỡ cáp, sửa cổng trực tiếp trên dây hoặc trong Inspector, sửa tên thiết bị & VLAN, đổi mặt trước Switch 24 ↔ 48 cổng.
- Tự căn chỉnh bố cục (không xóa thiết bị đã thêm); **lưu / nạp sơ đồ `.json`**.
- **CMD mô phỏng nhiều tab**: `ping`, `tracert`, `ipconfig`, `ipconfig /all`, `arp -a`, `show mac address-table`, `show ip arp`, `show int status`, `help`.

## 7. AI & Model
- Hai chế độ: **Demo** (0 token, dùng mẫu HTML dựng sẵn) và **AI Thật**.
- Nhà cung cấp hỗ trợ:
  - **Google Gemini**: Gemini 4 Neon, Gemini 4 Hydrogen, Gemini 3.5 Flash-Lite, Nano Banana 2.1 (tạo ảnh), Omni 1.2 Flash (tạo video)
  - **Groq** GPT-OSS 120B · **NVIDIA NIM** Llama 3.3 70B · **Cloudflare Workers AI** GLM-4.7-Flash · **OpenRouter** Free (Auto)
  - **Local Ollama** Qwen2.5 (offline)
- Tự định tuyến sang model Ảnh/Video theo đuôi tệp đầu ra; nếu không tạo được video sẽ **fallback** sang viết kịch bản phân cảnh (storyboard) chi tiết.
- Tiêm ngày/năm thực của máy chủ vào `systemInstruction`; cấm AI sinh nút tải giả bằng `alert(...)` (mọi nút xuất phải tải file thật qua `Blob` hoặc `window.print()`).
- Chế độ ngữ cảnh `compact` / `full`, preset **Hybrid Token Saver**.
- Quét cấu trúc mã nguồn thư mục (`/api/scan-ast`).

## 8. Cấu hình API & Bảo mật
- Nhập / lưu API Key vào `.env`, kiểm tra kết nối (`/api/test-connection`), đặt **ngày hết hạn key** để được nhắc nhở.
- Mã `APP_ACCESS_PIN` **chỉ được yêu cầu khi bấm "Hiện key" hoặc "Export"** (`.json` / `.env`); PIN được đọc động từ `.env` trên máy chủ, không có UI đổi PIN.
- Mã hóa / giải mã `.env`: `npm run env:encrypt` / `npm run env:decrypt` (hoặc `encrypt-env.bat` / `decrypt-env.bat`).

## 9. Theo dõi Token & Quota
- Dashboard (`SettingsUsageModal`): token theo từng model / nhà cung cấp, giới hạn gói, thời gian hồi phục (5 giờ / tuần), tự động đồng bộ danh sách model.
- Cài ngưỡng giới hạn, **tự động NGỪNG mọi lệnh gọi Cloud API khi chạm 100%**, reset bộ đếm.

## 10. Nhật ký (Log)
- Nhật ký hoạt động thời gian thực, tự động lưu vào `logs/` theo ngày, theo phiên và theo từng Agent (`logs/agents/*.log`).
- Xuất log, mở tệp / thư mục log, xóa log.

## 11. Giao diện Điện thoại & PWA
- Nút chuyển **ĐThoại ↔ PC** (tự nhận diện điện thoại, kể cả xoay ngang; lựa chọn lưu trong `localStorage`).
- Mobile dùng Bottom Tab Bar: Giao việc · Chat AI · Kết quả · Quy trình · Sảnh, kèm menu ☰ công cụ phụ.
- Hỗ trợ **PWA** (`manifest.webmanifest`, `viewport-fit=cover`) để thêm vào màn hình chính và chạy toàn màn hình.
- Màn hình **Hướng dẫn sử dụng** tích hợp (`HelpGuideModal`).

## 12. Cài đặt, chạy & triển khai

### Cấu hình môi trường
Sao chép `.env.example` thành `.env` và điền các key cần dùng:
```
GEMINI_API_KEY=
GROQ_API_KEY=
NVIDIA_API_KEY=
OPENROUTER_API_KEY=
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
APP_ACCESS_PIN=
OLLAMA_BASE_URL=
OLLAMA_MODEL=
```

### Lệnh
| Mục đích | Lệnh |
|---|---|
| Cài đặt | `npm install` |
| Chạy dev (cổng 5173) | `npm run dev` hoặc `start-dashboard.bat` (dừng: `stop-dashboard.bat`) |
| Build frontend | `npm run build` |
| Build frontend + server production | `npm run build:online` |
| Chạy production | `npm start` (`dist-server/prodServer.cjs`) |
| Đóng gói `.exe` | `npm run build:exe` (xuất ra `release/`) |

### Triển khai online
- `Dockerfile` — đóng gói container.
- `render.yaml` — triển khai Render (gói free): `npm ci && npm run build:online` → `npm start`.

---

## Cấu trúc thư mục chính
```
server/        aiMiddleware.ts (API proxy AI), prodServer.ts (server production)
src/
  components/  Header, ApiConfigModal, SettingsUsageModal, ArtifactViewerModal, HelpGuideModal
    sidebar/   ControlSidebar, AgentChatTab, AgentManagerTab
    workflow/  WorkflowEditor, AgentNode
    office3d/  OfficeScene, OfficeEnvironment, AgentCharacter
    office2d/  Office2DView
    tools/     PacketTracerTab
  data/        teamPresets, periodicAgents, demoHtmlTemplates
  store/       useOfficeStore.ts (Zustand)
  types/       office.ts
  utils/       attachments, apiKeyExpiry, authSession
scripts/       build-exe, build-server, env-crypto
projects/      Kết quả dự án do Agent xuất ra
logs/          Nhật ký hoạt động
```

> Lịch sử thay đổi chi tiết xem tại [CHANGELOG.md](./CHANGELOG.md). Quy tắc dự án xem tại [AGENTS.md](./AGENTS.md).
