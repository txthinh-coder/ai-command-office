import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  HelpCircle,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';
import { TeamPresetId } from '../types/office';

type HelpTabId = 'framework' | 'templates' | 'models' | 'troubleshoot';

const MODEL_GUIDE: Array<{
  group: string;
  items: Array<{ name: string; use: string; note: string }>;
}> = [
  {
    group: 'Gemini (cần Gemini API Key)',
    items: [
      { name: 'Gemini 4 Neon', use: 'Bước 1: phân tích yêu cầu, thiết kế giải pháp, đặc tả', note: 'Mạnh nhất trong nhóm, tốn quota nhất. Chỉ dùng cho 1 bước đầu.' },
      { name: 'Gemini 4 Carbon', use: 'Rà soát mạng, bảo mật, kiểm toán cấu hình', note: 'Cân bằng giữa chất lượng suy luận và chi phí.' },
      { name: 'Gemini 4 Argon', use: 'Viết script, playbook, code HTML/JS', note: 'Hợp bước lập trình/xuất file chạy được.' },
      { name: 'Gemini 4 Hydrogen (Free)', use: 'Việc tầm trung: báo cáo, tài liệu, tổng hợp', note: 'Miễn phí, giới hạn lượt/ngày.' },
      { name: 'Gemini 3.5 Flash-Lite (Free)', use: 'Tóm tắt, kiểm tra nhanh, bước QA cuối, chat', note: 'Nhanh và rẻ nhất; không hợp phân tích sâu.' },
      { name: 'Gemini Nano Banana 2.1', use: 'Tạo ảnh chất lượng cao (poster, minh họa slide)', note: 'Chỉ trả ảnh, không viết văn bản dài.' },
      { name: 'Gemini 3.1 Flash-Lite Image', use: 'Tạo ảnh nhanh, phác thảo ý tưởng', note: 'Nhanh hơn, chi tiết thấp hơn Nano Banana.' },
      { name: 'Gemini Omni 1.2 Flash', use: 'Chuyển video người thật sang hoạt họa, tạo/sửa video', note: 'Đính kèm .mp4/.webm/.mov. Tốn quota nhất, chỉ dùng khi cần video.' },
    ],
  },
  {
    group: 'Miễn phí ngoài Gemini',
    items: [
      { name: 'Groq Free - GPT-OSS 120B', use: 'Thay thế Gemini 4 Neon cho bước phân tích/lập kế hoạch', note: 'Phản hồi rất nhanh, giới hạn token/phút.' },
      { name: 'Groq Free - GPT-OSS 20B', use: 'Việc nhẹ: định dạng lại, tóm tắt, chat', note: 'Nhanh, chất lượng vừa phải.' },
      { name: 'NVIDIA NIM Free - Llama 3.3 70B', use: 'Viết tài liệu, báo cáo, kịch bản tiếng Việt', note: 'Ổn định; nếu model bị gỡ sẽ tự dò model thay thế.' },
      { name: 'Cloudflare - GLM-4.7-Flash', use: 'Code ngắn, xử lý văn bản nhanh', note: 'Cần Account ID + API Token Cloudflare.' },
      { name: 'Cloudflare - Gemma 4 26B', use: 'Tổng hợp, trả lời câu hỏi, chat', note: 'Hạn mức miễn phí theo ngày.' },
      { name: 'OpenRouter Free (Auto)', use: 'Dự phòng khi các nguồn khác hết lượt', note: 'Tự chọn model free nên chất lượng không đồng đều.' },
      { name: 'Local Ollama - Qwen2.5', use: 'Xử lý dữ liệu nhạy cảm (cấu hình thật, log nội bộ)', note: '0 token cloud, dữ liệu không ra khỏi máy. KHÔNG dùng cho bước xuất HTML/web: model nhỏ thường trả lời bằng văn bản thay vì viết code.' },
    ],
  },
];

interface PromptTemplateItem {
  id: string;
  title: string;
  badge: string;
  recommendedRobots: 1 | 2 | 3;
  presetId?: TeamPresetId;
  summary: string;
  prompt: string;
}

const PROMPT_TEMPLATES: PromptTemplateItem[] = [
  {
    id: 'netops-review',
    title: 'Rà soát cấu hình Router / Switch (Chỉ đọc)',
    badge: 'NetOps • 2 Robot',
    recommendedRobots: 2,
    presetId: 'netops-topology',
    summary: 'Đối chiếu cấu hình cũ/mới đã ẩn danh, tìm xung đột VLAN/port thừa và sinh kịch bản hoàn tác.',
    prompt:
      '[MỤC TIÊU] Rà soát tệp cấu hình Router/Switch (đã ẩn danh IP thật và mật khẩu) trước khi cập nhật quy hoạch.\n' +
      '[BỐI CẢNH] Môi trường chi nhánh ngân hàng (chế độ CHỈ ĐỌC, tuyệt đối không tự đẩy lệnh).\n' +
      '[ĐẦU RA] 1) Bảng kiểm tra cổng mở thừa, xung đột VLAN/ACL; 2) Danh sách lệnh cập nhật an toàn; 3) Kịch bản hoàn tác (rollback) nếu phát sinh sự cố.\n' +
      '[RÀNG BUỘC] Không suy đoán thông số thiếu — nếu thiếu dữ liệu ghi rõ "[Cần bổ sung]".',
  },
  {
    id: 'pdq-deploy',
    title: 'Đóng gói PDQ Deploy & Lọc PDQ Inventory',
    badge: 'Đầu cuối • 2 Robot',
    recommendedRobots: 2,
    presetId: 'pdq-deploy',
    summary: 'Soạn câu lệnh cài đặt thầm lặng (silent install), tiêu chí lọc máy thiếu bản vá và checklist test cô lập.',
    prompt:
      '[MỤC TIÊU] Lập kế hoạch triển khai cập nhật phần mềm hàng loạt cho máy trạm bằng PDQ Deploy & PDQ Inventory.\n' +
      '[BỐI CẢNH] Nhóm máy trạm Windows văn phòng (LOẠI TRỪ hoàn toàn phân vùng ATM).\n' +
      '[ĐẦU RA] 1) Điều kiện lọc máy thiếu bản vá/ổ cứng < 10GB trên PDQ Inventory; 2) Tham số cài đặt thầm lặng & mã thoát (exit code); 3) Checklist chạy thử trên 2 máy test trước khi đẩy diện rộng.\n' +
      '[RÀNG BUỘC] Trình bày từng bước rõ ràng cho người không chuyên lập trình kiểm tra được ngay.',
  },
  {
    id: 'branch-report',
    title: 'Lập Báo cáo Tiến độ CNTT (Tuần / Tháng / Quý)',
    badge: 'Báo cáo • 2 Robot',
    recommendedRobots: 2,
    presetId: 'it-report',
    summary: 'Tổng hợp số liệu sự cố từ file Excel/CSV đính kèm thành bảng phân tích, nhận định và đề xuất gửi lãnh đạo.',
    prompt:
      '[MỤC TIÊU] Phân tích bảng dữ liệu hỗ trợ CNTT đính kèm và xuất báo cáo tiến độ chuyên nghiệp gửi lãnh đạo.\n' +
      '[BỐI CẢNH] Dữ liệu đã ẩn danh thông tin cá nhân, gồm các nhóm lỗi đầu cuối, mạng, phần mềm nghiệp vụ.\n' +
      '[ĐẦU RA] 1) Bảng thống kê tỷ lệ nhóm lỗi lặp lại cao nhất; 2) Nhận định ngắn gọn nguyên nhân gốc; 3) 3 đề xuất hành động ưu tiên kỳ tới + công thức Excel gợi ý.\n' +
      '[RÀNG BUỘC] Số liệu phải khớp 100% file đính kèm, không tự bịa phần trăm.',
  },
  {
    id: 'video-sop',
    title: 'Kịch bản Video & Tài liệu Tự Xử Lý Lỗi Đầu Cuối',
    badge: 'Truyền thông • 2 Robot',
    recommendedRobots: 2,
    presetId: 'media-studio',
    summary: 'Chuyển quy trình xử lý lỗi kỹ thuật thành kịch bản video 60–90 giây dễ hiểu cho cán bộ không chuyên IT.',
    prompt:
      '[MỤC TIÊU] Viết kịch bản video ngắn (60–90 giây) và bản hướng dẫn 1 trang cho cán bộ chi nhánh tự xử lý lỗi phổ biến (máy in / chứng thư số / mạng nội bộ).\n' +
      '[BỐI CẢNH] Người xem không chuyên CNTT, cần làm theo từng bước trực quan để giảm tải yêu cầu hỗ trợ qua VNC Viewer.\n' +
      '[ĐẦU RA] 1) Bảng kịch bản 3 cột (Cảnh quay / Lời thoại / Chữ hiển thị Canva); 2) Checklist 5 bước tự kiểm tra trước khi gọi IT.\n' +
      '[RÀNG BUỘC] Tiếng Việt tự nhiên, hạn chế thuật ngữ tiếng Anh khó hiểu.',
  },
  {
    id: 'web-dashboard',
    title: 'Tạo Web / Dashboard HTML5 Tương Tác Chạy Ngay',
    badge: 'Web UI • 2 Robot',
    recommendedRobots: 2,
    presetId: 'web-studio',
    summary: 'Xây dựng 1 file HTML5 trọn vẹn có lọc, tìm kiếm, biểu đồ và giao diện hiện đại (có thể kèm ảnh mẫu).',
    prompt:
      '[MỤC TIÊU] Tạo ứng dụng web 1 file HTML5 hoàn chỉnh (index.html) chạy trực tiếp không cần cài đặt.\n' +
      '[BỐI CẢNH] Giao diện sáng, gọn, tông xanh ngọc BIDV (#006B68) kết hợp điểm nhấn vàng (#FFC62F), bám sát ảnh mẫu nếu có đính kèm.\n' +
      '[ĐẦU RA] Đầy đủ tính năng lọc, tìm kiếm, xem chi tiết khi click, dữ liệu minh họa rõ ràng (ghi chú dữ liệu mẫu) và responsive.\n' +
      '[RÀNG BUỘC] Không viết placeholder sơ sài; toàn bộ CSS/JS nằm gọn trong 1 file HTML chạy mượt ngay.',
  },
];

export const HelpGuideModal: React.FC = () => {
  const isOpen = useOfficeStore((s) => s.isHelpModalOpen);
  const setHelpModalOpen = useOfficeStore((s) => s.setHelpModalOpen);
  const setTaskInput = useOfficeStore((s) => s.setTaskInput);
  const setContextMode = useOfficeStore((s) => s.setContextMode);
  const applyTeamPreset = useOfficeStore((s) => s.applyTeamPreset);
  const setSidebarTab = useOfficeStore((s) => s.setSidebarTab);
  const isRunning = useOfficeStore((s) => s.workflow.isRunning);

  const [activeTab, setActiveTab] = useState<HelpTabId>('framework');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleApplyTemplate = (tpl: PromptTemplateItem) => {
    setTaskInput(tpl.prompt);
    setContextMode('full');
    if (!isRunning && tpl.presetId) {
      applyTeamPreset(tpl.presetId, tpl.recommendedRobots);
    }
    setSidebarTab('control');
    setHelpModalOpen(false);
  };

  const handleCopyPrompt = (tpl: PromptTemplateItem) => {
    void navigator.clipboard?.writeText(tpl.prompt);
    setCopiedId(tpl.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#041E1D]/60 p-4 backdrop-blur-xs"
      onClick={() => setHelpModalOpen(false)}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#B8D8D5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#005552] bg-gradient-to-r from-[#005B58] via-[#006B68] to-[#007B77] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/30">
              <HelpCircle className="h-4.5 w-4.5 text-[#FFC62F]" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                Hướng dẫn Phân giao Công việc cho Robot AI
              </h2>
              <p className="text-[11px] text-teal-100/90">
                Quy tắc viết yêu cầu rõ ràng, chọn đội hình &amp; tối ưu độ chính xác đầu ra
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHelpModalOpen(false)}
            className="rounded-lg p-1.5 text-teal-100 transition hover:bg-white/15 hover:text-white"
            aria-label="Đóng hướng dẫn"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#D4E7E5] bg-[#F2F8F7] px-5 py-2">
          {(
            [
              {
                id: 'framework' as HelpTabId,
                label: '1. Công thức Giao việc chuẩn',
                icon: <BookOpen className="h-3.5 w-3.5" />,
              },
              {
                id: 'templates' as HelpTabId,
                label: '2. Mẫu lệnh 1-Click',
                icon: <Sparkles className="h-3.5 w-3.5" />,
              },
              {
                id: 'models' as HelpTabId,
                label: '3. Chọn Model',
                icon: <Layers className="h-3.5 w-3.5" />,
              },
              {
                id: 'troubleshoot' as HelpTabId,
                label: '4. Khắc phục AI chưa chuẩn',
                icon: <Wrench className="h-3.5 w-3.5" />,
              },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-[#006B68] text-white shadow-xs'
                    : 'text-[#005B58] hover:bg-white'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs leading-relaxed text-[#0F2F2E]">
          {activeTab === 'framework' && (
            <>
              {/* 4-Part Prompt Formula */}
              <div className="rounded-xl border border-[#CFE4E2] bg-[#F7FBFB] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[#006B68]">
                  <Layers className="h-4 w-4" />
                  <span>Công thức 4 phần giúp Robot AI trả lời chính xác gấp 3 lần</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#DCEEEB] bg-white p-2.5">
                    <div className="font-bold text-[#006B68]">1. [MỤC TIÊU] — Làm việc gì?</div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Nêu rõ kết quả cuối cần dùng ngay (VD: &ldquo;Tạo bảng lọc PDQ Inventory&rdquo;, không viết chung chung &ldquo;giúp làm PDQ&rdquo;).
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DCEEEB] bg-white p-2.5">
                    <div className="font-bold text-[#006B68]">2. [BỐI CẢNH &amp; FILE] — Dữ liệu nào?</div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Đính kèm file log/Excel/ảnh mẫu (đã ẩn danh IP &amp; thông tin nhạy cảm). Không có dữ liệu mẫu, AI sẽ buộc phải đoán.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DCEEEB] bg-white p-2.5">
                    <div className="font-bold text-[#006B68]">3. [ĐẦU RA] — Định dạng gì?</div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Chỉ rõ cần bảng mấy cột, danh sách lệnh, kịch bản rollback hay 1 file HTML chạy ngay.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DCEEEB] bg-white p-2.5">
                    <div className="font-bold text-[#006B68]">4. [RÀNG BUỘC] — Cấm làm gì?</div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      VD: &ldquo;Chỉ đọc, không đẩy lệnh lên ATM&rdquo;, &ldquo;Thiếu dữ liệu phải ghi [Cần bổ sung], cấm tự bịa số&rdquo;.
                    </p>
                  </div>
                </div>
              </div>

              {/* Bad vs Good Comparison */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Giao việc mơ hồ (Kết quả yếu)</span>
                  </div>
                  <p className="rounded-lg bg-white/90 p-2 font-mono text-[11px] text-rose-900">
                    &ldquo;Kiểm tra cấu hình mạng và làm báo cáo giúp mình.&rdquo;
                  </p>
                  <p className="mt-1.5 text-[11px] text-rose-800/90">
                    → Robot không biết thiết bị nào, thiếu dữ liệu thật nên viết lý thuyết sáo rỗng.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Giao việc chuẩn (Kết quả sát thực tế)</span>
                  </div>
                  <p className="rounded-lg bg-white/90 p-2 font-mono text-[11px] text-emerald-950">
                    &ldquo;Đọc file cấu hình Switch đính kèm (đã ẩn IP). Liệt kê cổng chưa gán VLAN, kiểm tra port mở thừa và xuất bảng lệnh hoàn tác.&rdquo;
                  </p>
                  <p className="mt-1.5 text-[11px] text-emerald-900/90">
                    → Robot bám sát file đầu vào, trả ra đúng bảng việc áp dụng được ngay.
                  </p>
                </div>
              </div>

              {/* Optimal Squad Strategy */}
              <div className="rounded-xl border border-[#CFE4E2] bg-white p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[#006B68]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Cách chọn số Robot &amp; cài đặt trong Bảng Điều Phối</span>
                </div>
                <ul className="space-y-1.5 text-[11.5px] text-slate-700">
                  <li>
                    • <strong>Dùng 1–2 Robot cho 80% tác vụ hằng ngày:</strong> Ít bước chuyền tay giúp tránh &ldquo;tam sao thất bản&rdquo; và tiết kiệm 60–70% token. Chỉ dùng 3–4 Robot cho dự án nhiều công đoạn (Phân tích → Lập trình → Kiểm toán).
                  </li>
                  <li>
                    • <strong>Phân tầng Model thông minh:</strong> Bước 1 (Phân tích / Kiến trúc) chọn model mạnh (như <code>Gemini 4 Neon</code>, <code>GPT-OSS 120B</code>, <code>Llama 3.3 70B</code>); bước tổng hợp hoặc kiểm tra phụ dùng model nhẹ/Free.
                  </li>
                  <li>
                    • <strong>Chọn &ldquo;Ngữ cảnh: Đầy đủ&rdquo; khi cần chính xác cao:</strong> Đảm bảo Robot bước sau đọc trọn vẹn kết quả các bước trước thay vì chỉ đọc tóm tắt.
                  </li>
                  <li>
                    • <strong>Tận dụng nút &ldquo;Khóa 🔒&rdquo; &amp; &ldquo;Chạy riêng&rdquo;:</strong> Khi Bước 1 đã chuẩn nhưng Bước 2 chưa ưng ý, hãy bấm <strong>Khóa Bước 1</strong>, sửa ghi chú nhiệm vụ của Bước 2 rồi bấm <strong>Chạy riêng</strong> (tốn 0 token cho Bước 1).
                  </li>
                </ul>
              </div>
            </>
          )}

          {activeTab === 'templates' && (
            <div className="space-y-2.5">
              <p className="text-[11.5px] text-slate-600">
                Chọn 1 mẫu dưới đây và bấm <strong>Dùng mẫu này</strong> — hệ thống sẽ tự điền cấu trúc chuẩn vào <strong>Khung Giao Việc</strong>, bật <strong>Ngữ cảnh: Đầy đủ</strong> và chỉnh đội hình Robot gọn tối ưu:
              </p>
              {PROMPT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-[#CFE4E2] bg-[#F7FBFB] p-3 transition hover:border-[#006B68]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-[#005B58]">
                          {tpl.title}
                        </span>
                        <span className="rounded-full bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-bold text-[#006B68]">
                          {tpl.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">{tpl.summary}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(tpl)}
                        className="flex items-center gap-1 rounded-lg border border-[#B8D8D5] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                      >
                        <ClipboardCopy className="h-3 w-3" />
                        <span>{copiedId === tpl.id ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyTemplate(tpl)}
                        className="flex items-center gap-1 rounded-lg bg-[#006B68] px-2.5 py-1 text-[10.5px] font-bold text-white shadow-xs hover:bg-[#005552]"
                      >
                        <Play className="h-3 w-3 fill-current text-[#FFC62F]" />
                        <span>Dùng mẫu này</span>
                      </button>
                    </div>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-[#DCEEEB] bg-white p-2 font-mono text-[10.5px] leading-relaxed text-slate-700">
                    {tpl.prompt}
                  </pre>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'models' && (
            <div className="space-y-3">
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                Nguyên tắc tiết kiệm: chỉ bước 1 dùng model mạnh, các bước sau dùng model Free/nhẹ (nút <strong>Hybrid</strong> làm tự động). Mức mạnh/yếu của Gemini 4 Neon/Carbon/Argon ở đây theo cách app phân vai mặc định, chưa phải benchmark chính thức.
              </p>
              {MODEL_GUIDE.map((g) => (
                <div key={g.group}>
                  <div className="mb-1 text-xs font-extrabold text-[#006B68]">{g.group}</div>
                  <table className="w-full border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#E6F4F3] text-left text-[#005B58]">
                        <th className="border border-[#DCEEEB] px-2 py-1">Model</th>
                        <th className="border border-[#DCEEEB] px-2 py-1">Nên dùng cho</th>
                        <th className="border border-[#DCEEEB] px-2 py-1">Lưu ý</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.items.map((m) => (
                        <tr key={m.name} className="align-top">
                          <td className="border border-[#DCEEEB] px-2 py-1 font-bold">{m.name}</td>
                          <td className="border border-[#DCEEEB] px-2 py-1">{m.use}</td>
                          <td className="border border-[#DCEEEB] px-2 py-1 text-slate-600">{m.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'troubleshoot' && (
            <div className="space-y-2.5">
              {[
                {
                  symptom: '1. Robot trả lời mẫu cố định, không theo yêu cầu mới',
                  cause: 'Hệ thống đang ở chế độ "Demo" (mô phỏng) ở góc trên bên phải Header.',
                  fix: 'Chuyển sang nút "AI Thật" (màu vàng) và kiểm tra đã nhập ít nhất 1 API Key trong mục "API Key".',
                },
                {
                  symptom: '2. Nội dung trả về quá sơ sài, chung chung',
                  cause: 'Yêu cầu quá ngắn (1 câu) hoặc đang chọn model quá nhỏ (Flash-Lite / model 3B–8B) cho tác vụ phân tích sâu.',
                  fix: 'Dùng công thức 4 phần ở Tab 1, đính kèm dữ liệu/ảnh mẫu và nâng model Bước 1 lên Gemini 4 / Groq 120B / Llama 3.3 70B.',
                },
                {
                  symptom: '3. Robot bước sau làm lệch ý so với Robot bước đầu',
                  cause: 'Đội hình quá dài (5–6 Robot) hoặc đang để "Ngữ cảnh: Gọn" khiến bước sau bị thiếu thông tin bước 1.',
                  fix: 'Giảm xuống 2–3 Robot bằng thanh "Số Robot", bật "Ngữ cảnh: Đầy đủ" và chỉnh rõ mục "Ghi chú diễn giải" của từng Robot.',
                },
                {
                  symptom: '4. Muốn sửa riêng 1 kết quả nhưng sợ chạy lại tốn token',
                  cause: 'Bấm "Giao Việc & Chạy" sẽ chạy lại cả dây chuyền nếu chưa khóa bước đã đạt.',
                  fix: 'Bấm nút "Khóa" trên các Robot đã làm tốt, sửa yêu cầu hoặc chat trực tiếp với Robot cần chỉnh, rồi bấm "Chạy riêng".',
                },
                {
                  symptom: '5. Nguyên tắc bảo mật dữ liệu ngân hàng trước khi đính kèm',
                  cause: 'Dán thẳng file cấu hình thật chứa IP nội bộ, mật khẩu mã hóa hoặc dữ liệu khách hàng lên AI Cloud.',
                  fix: 'Luôn thay IP thật bằng IP giả (VD: 10.X.X.1), xóa mật khẩu/tên khách hàng trước khi đính kèm — hoặc dùng Local Ollama khi xử lý dữ liệu nhạy cảm.',
                },
              ].map((item) => (
                <div
                  key={item.symptom}
                  className="rounded-xl border border-[#DCEEEB] bg-[#F7FBFB] p-3"
                >
                  <div className="font-extrabold text-[#005B58]">{item.symptom}</div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    <span className="font-bold text-rose-700">Nguyên nhân: </span>
                    {item.cause}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-700">
                    <span className="font-bold text-emerald-700">Cách khắc phục: </span>
                    {item.fix}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#D4E7E5] bg-[#F7FBFB] px-5 py-2.5 text-[11px] text-slate-600">
          <span>
            Mẹo: Bấm nút <strong>?</strong> trên thanh trên cùng hoặc cạnh <strong>Khung Giao Việc</strong> bất cứ lúc nào để mở lại hướng dẫn này.
          </span>
          <button
            type="button"
            onClick={() => setHelpModalOpen(false)}
            className="rounded-lg bg-[#006B68] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#005552]"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
};
