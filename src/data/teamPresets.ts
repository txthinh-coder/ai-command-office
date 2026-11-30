import { AIModel, TeamPresetId } from '../types/office';

export interface TeamAgentBlueprint {
  id: string;
  name: string;
  role: string;
  note: string;
  outputFile: string;
  preferHeavyModel?: boolean;
  isImageModel?: boolean;
  isVideoModel?: boolean;
}

export interface TeamPresetDefinition {
  id: TeamPresetId;
  shortLabel: string;
  name: string;
  badge: string;
  defaultCount: 1 | 2 | 3 | 4 | 6;
  defaultPrompt: string;
  description: string;
  buildTeam: (count: 1 | 2 | 3 | 4 | 6) => TeamAgentBlueprint[];
}

export const TEAM_PRESETS: TeamPresetDefinition[] = [
  {
    id: 'netops-topology',
    shortLabel: '🔌 Team Network',
    name: '🔌 Team Network — Sơ đồ Kênh truyền, Switch Port & MAC',
    badge: 'topology.html',
    defaultCount: 3,
    defaultPrompt:
      'Thiết kế giao diện sơ đồ mạng chi nhánh theo chuỗi Kênh truyền thuê ngoài (VNPT/Viettel) → Router → Firewall → Core Switch → Access Switch → Máy trạm/ATM/Server; click máy trạm bất kỳ hiển thị ngay MAC-address, IP, VLAN và phát sáng đúng cổng Switch đang cắm (kèm mặt trước Switch 24 cổng, nguồn dữ liệu, last_seen và mức độ tin cậy)',
    description:
      'Truy vết đấu nối Kênh truyền → Router → Firewall → Switch → Máy trạm (MAC/Port Mapping) & xuất giao diện tương tác.',
    buildTeam: (count) => {
      if (count === 1) {
        return [
          {
            id: 'netops-solo',
            name: 'NetOps-Fullstack',
            role: 'Kiến trúc Mạng & Topology UI',
            note: 'Tuân thủ nguyên tắc CHỈ ĐỌC (không tự thay đổi cấu hình, không remote ATM). Phân tích dữ liệu ARP/MAC/LLDP/kênh truyền (nếu thiếu ghi rõ "Chưa xác minh" hoặc dùng dữ liệu mẫu đánh dấu rõ) và xuất TRỌN VẸN 1 tệp network_topology_map.html gồm: sơ đồ Kênh truyền thuê ngoài → Router → Firewall → Core Switch → Access Switch → Máy trạm/ATM/Server, mặt trước Switch 24 cổng tương tác (🟢 Connected, 🔵 Uplink, 🔴 Lỗi, ⚪ Trống); khi click bất kỳ máy trạm nào hiển thị chi tiết MAC-address, IP, VLAN, đúng Switch & Port đang cắm, last_seen, nguồn đối chiếu & độ tin cậy.',
            outputFile: 'network_topology_map.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) {
        return [
          {
            id: 'netops-mapper',
            name: 'NetOps-Lead',
            role: 'Truy vết Port & Kênh truyền',
            note: 'Chế độ CHỈ ĐỌC. Phân tích dữ liệu kênh truyền thuê ngoài (VNPT/Viettel/FPT), Router, Firewall, bảng MAC/ARP/LLDP để ánh xạ chính xác: Switch_Name | Port | VLAN | MAC | IP | Hostname | Loại (PC/Server/ATM) | last_seen | Nguồn | Độ tin cậy (Cao/Trung bình/Thấp/Chưa xác minh). Không tự suy đoán dữ liệu thiếu.',
            outputFile: 'port_mapping.json',
            preferHeavyModel: true,
          },
          {
            id: 'topology-ui',
            name: 'Topology-UI-Lead',
            role: 'Thiết kế Giao diện Sơ đồ Mạng',
            note: 'Dựa trên port_mapping.json, xuất TRỌN VẸN tệp network_topology_map.html tương tác: (1) Sơ đồ phân tầng Kênh truyền thuê ngoài → Router → Firewall → Core Switch → Access Switch → Máy trạm/Server/ATM; (2) Mặt trước Switch 24 cổng clickable theo màu trạng thái; (3) Click vào máy trạm bất kỳ lập tức hiện MAC, IP, VLAN, cổng Switch đang cắm, last_seen, độ tin cậy và phát sáng đúng cổng trên Switch; (4) Lọc theo chi nhánh/VLAN/tìm kiếm MAC hoặc IP.',
            outputFile: 'network_topology_map.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 3) {
        return [
          {
            id: 'netops-mapper',
            name: 'NetOps-Lead',
            role: 'Phân tích Router/Switch/WAN',
            note: 'Chế độ CHỈ ĐỌC. Đối chiếu show mac address-table, show ip arp, LLDP/CDP và trạng thái kênh truyền thuê ngoài (VNPT/Viettel/FPT) để xuất bảng ánh xạ IP ↔ MAC ↔ Switch ↔ Port ↔ VLAN kèm nguồn dữ liệu và last_seen.',
            outputFile: 'port_mapping.json',
            preferHeavyModel: true,
          },
          {
            id: 'verifier-qa',
            name: 'Verifier-QA',
            role: 'Kiểm chứng & Độ tin cậy',
            note: 'Kiểm tra chéo ánh xạ thiết bị (phân biệt Online / Offline / Dữ liệu cũ, cảnh báo IP Phone/AP trung gian, phân vùng riêng ATM, gắn nhãn Độ tin cậy: Cao/Trung bình/Thấp/Chưa xác minh) và phát hiện port flapping/lỗi cấu hình.',
            outputFile: 'topology_verification.md',
          },
          {
            id: 'topology-ui',
            name: 'Topology-UI-Lead',
            role: 'Xuất Giao diện Sơ đồ Mạng',
            note: 'Tổng hợp thành tệp network_topology_map.html hoàn chỉnh: sơ đồ tương tác Kênh truyền thuê ngoài → Router → Firewall → Core Switch → Access Switch → Máy trạm/ATM/Server + bảng Switch 24 port trực quan. Click vào từng máy trạm hiện chi tiết MAC-address đang cắm ở cổng Switch nào, nút sao chép kết nối VNC (chỉ khi có ticket) và bộ lọc tìm kiếm nhanh.',
            outputFile: 'network_topology_map.html',
            preferHeavyModel: true,
          },
        ];
      }
      const four: TeamAgentBlueprint[] = [
        {
          id: 'netops-mapper',
          name: 'NetOps-Lead',
          role: 'Ánh xạ Switch Port & MAC',
          note: 'Chế độ CHỈ ĐỌC. Ánh xạ MAC ↔ IP ↔ Hostname ↔ Switch ↔ Port ↔ VLAN từ bảng MAC/ARP/DHCP/LLDP, nêu rõ nguồn & last_seen.',
          outputFile: 'port_mapping.json',
          preferHeavyModel: true,
        },
        {
          id: 'wan-hunter',
          name: 'Log-Hunter',
          role: 'Giám sát Kênh truyền & Log',
          note: 'Phân tích trạng thái kênh truyền thuê ngoài (VNPT/Viettel/FPT), latency, packet loss, downtime và cảnh báo port flapping/CRC error.',
          outputFile: 'wan_port_health.json',
        },
        {
          id: 'sec-verifier',
          name: 'Sec-Verifier',
          role: 'Kiểm chứng & An toàn Port',
          note: 'Kiểm chứng độ tin cậy ánh xạ, phát hiện cổng trống chưa shutdown hoặc thiếu port-security, đảm bảo phân vùng riêng ATM và chỉ đề xuất (không tự thay đổi cấu hình).',
          outputFile: 'port_security_audit.md',
        },
        {
          id: 'topology-ui',
          name: 'Topology-UI-Lead',
          role: 'Xuất Sơ đồ Mạng HTML5',
          note: 'Xuất tệp network_topology_map.html hoàn chỉnh: sơ đồ Kênh truyền thuê ngoài → Router → Firewall → Switch → Máy trạm/ATM/Server + mặt trước Switch 24 cổng clickable + panel chi tiết MAC/Port/VLAN/Độ tin cậy khi click máy trạm.',
          outputFile: 'network_topology_map.html',
          preferHeavyModel: true,
        },
      ];
      if (count === 4) return four;
      return [
        four[0],
        four[1],
        {
          id: 'ansible-readonly',
          name: 'Ansible-Dev',
          role: 'Sao lưu & So sánh Cấu hình',
          note: 'Tạo bản so sánh cấu hình (diff) chỉ đọc và đề xuất change plan + phương án rollback cần phê duyệt (không tự áp dụng).',
          outputFile: 'config_diff_proposal.yaml',
        },
        four[2],
        {
          id: 'helpdesk-vnc',
          name: 'Helpdesk-VNC',
          role: 'Chuẩn bị Hỗ trợ VNC',
          note: 'Lập checklist hỗ trợ end-user gắn mã ticket, xác nhận người dùng và ghi nhận nhật ký phiên VNC (không truy cập ATM).',
          outputFile: 'vnc_support_matrix.json',
        },
        four[3],
      ];
    },
  },
  {
    id: 'it-report',
    shortLabel: '📊 Team Report',
    name: '📊 Team Report — Kiểm kê Thiết bị, Kênh truyền & Rà soát Phần mềm',
    badge: 'report.html',
    defaultCount: 3,
    defaultPrompt:
      'Lập báo cáo thống kê tổng hợp chi nhánh gồm: (1) Số lượng thiết bị Router, Switch, Server, Máy trạm, ATM (Online/Offline/Cảnh báo/Chưa có dữ liệu mới kèm last_seen); (2) Thống kê kênh truyền thuê ngoài (VNPT/Viettel/FPT uptime, latency, packet loss, gián đoạn); (3) Rà soát phần mềm máy trạm theo 3 nhóm Được phép / Cần xác minh / Không có trong danh sách được phép — ghi rõ nguồn dữ liệu & mức độ tin cậy',
    description:
      'Báo cáo thống kê thiết bị mạng/PC/ATM, SLA kênh truyền và rà soát tuân thủ phần mềm theo đúng chuẩn 10 mục.',
    buildTeam: (count) => {
      if (count === 1) {
        return [
          {
            id: 'report-solo',
            name: 'Report-Director',
            role: 'Tổng hợp Báo cáo IT/Network',
            note: 'Xuất TRỌN VẸN 1 tệp branch_it_report.html dạng Dashboard Báo cáo Chi nhánh (đủ 10 mục chuẩn: Tổng quan, Kiểm kê Router/Switch/Server/PC/ATM phân biệt Offline vs Dữ liệu cũ, SLA Kênh truyền thuê ngoài, Rà soát phần mềm 3 nhóm Được phép / Cần xác minh / Không có trong danh sách — tuyệt đối không tự kết luận vi phạm bản quyền, nêu rõ nguồn, thời điểm cập nhật & mức độ tin cậy, có nút In/Xuất báo cáo).',
            outputFile: 'branch_it_report.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) {
        return [
          {
            id: 'data-auditor',
            name: 'Audit-Collector',
            role: 'Thống kê Thiết bị, WAN & PM',
            note: 'Tổng hợp số liệu kiểm kê (Router, Switch, Server, PC, ATM theo Online/Offline/Cảnh báo/Dữ liệu cũ), thống kê kênh truyền thuê ngoài (uptime, latency, packet loss, sự cố) và đối chiếu danh sách phần mềm theo 3 trạng thái: Được phép / Cần xác minh / Không có trong danh sách được phép (nêu rõ nguồn & độ tin cậy).',
            outputFile: 'branch_audit_data.json',
            preferHeavyModel: true,
          },
          {
            id: 'report-builder',
            name: 'Report-Builder',
            role: 'Xuất Dashboard Báo cáo HTML',
            note: 'Chuyển toàn bộ số liệu thành Dashboard Báo cáo Thống kê trực quan branch_it_report.html (thẻ KPI 5 loại thiết bị, biểu đồ tỷ lệ, bảng kênh truyền WAN SLA, bảng rà soát phần mềm có ô tìm kiếm/lọc trạng thái, bảng nguồn dữ liệu & kiến nghị tiếp theo, nút In báo cáo trình ký).',
            outputFile: 'branch_it_report.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 3) {
        return [
          {
            id: 'asset-wan-analyst',
            name: 'Asset-WAN-Lead',
            role: 'Kiểm kê Thiết bị & Kênh truyền',
            note: 'Thống kê chi tiết số lượng Router, Switch, Máy chủ, Máy trạm và ATM (phân biệt rõ Online / Offline / Cảnh báo / Chưa có dữ liệu mới kèm last_seen) và thống kê các kênh truyền thuê ngoài (nhà cung cấp, băng thông, uptime, latency, packet loss, lịch sử gián đoạn, nguồn dữ liệu).',
            outputFile: 'asset_wan_stats.json',
            preferHeavyModel: true,
          },
          {
            id: 'software-auditor',
            name: 'Sec-Auditor',
            role: 'Rà soát Phần mềm Máy trạm',
            note: 'Đối chiếu danh sách phần mềm cài trên máy trạm với danh mục được phép. Phân loại chính xác thành 3 nhóm: Được phép | Cần xác minh | Không có trong danh sách được phép. Tuyệt đối KHÔNG tự kết luận vi phạm bản quyền nếu thiếu bằng chứng cấp phép; ghi rõ thiết bị, phiên bản, ngày thu thập và nguồn.',
            outputFile: 'software_audit.json',
          },
          {
            id: 'report-builder',
            name: 'Arch-Reporter',
            role: 'Tổng hợp Báo cáo Thống kê',
            note: 'Hợp nhất toàn bộ số liệu thành tệp branch_it_report.html hoàn chỉnh theo mẫu báo cáo 10 mục chuẩn BIDV (thẻ KPI thiết bị, bảng kênh truyền WAN, bảng rà soát phần mềm có lọc/tìm kiếm, mục nguồn & dữ liệu còn thiếu, đề xuất ưu tiên & nút In/Xuất báo cáo).',
            outputFile: 'branch_it_report.html',
            preferHeavyModel: true,
          },
        ];
      }
      const four: TeamAgentBlueprint[] = [
        {
          id: 'asset-inventory',
          name: 'Asset-Counter',
          role: 'Kiểm kê Thiết bị Chi nhánh',
          note: 'Tổng hợp số lượng Router, Switch, Server, Máy trạm, ATM theo trạng thái Online/Offline/Cảnh báo/Dữ liệu cũ, kèm last_seen và nguồn kiểm kê.',
          outputFile: 'device_inventory.json',
          preferHeavyModel: true,
        },
        {
          id: 'wan-analyst',
          name: 'Log-Hunter',
          role: 'Báo cáo Kênh truyền WAN',
          note: 'Tổng hợp trạng thái kênh truyền thuê ngoài (VNPT/Viettel/FPT), uptime %, latency, packet loss, jitter, số lần gián đoạn và ticket liên quan.',
          outputFile: 'wan_sla_report.json',
        },
        {
          id: 'software-auditor',
          name: 'Sec-Auditor',
          role: 'Rà soát Tuân thủ Phần mềm',
          note: 'Rà soát phần mềm trên máy trạm end-user theo 3 trạng thái: Được phép, Cần xác minh, Không có trong danh sách được phép (không kết luận vi phạm bản quyền nếu thiếu bằng chứng).',
          outputFile: 'software_audit.json',
        },
        {
          id: 'report-builder',
          name: 'Arch-Reporter',
          role: 'Xuất Báo cáo Dashboard HTML',
          note: 'Tổng hợp toàn bộ thành Dashboard báo cáo thống kê branch_it_report.html có bộ lọc, biểu đồ, mức độ tin cậy, danh mục dữ liệu còn thiếu và nút In báo cáo trình ký.',
          outputFile: 'branch_it_report.html',
          preferHeavyModel: true,
        },
      ];
      if (count === 4) return four;
      return [
        four[0],
        four[1],
        four[2],
        {
          id: 'qa-verifier',
          name: 'Verifier-QA',
          role: 'Kiểm chứng Chéo Số liệu',
          note: 'Đối chiếu số liệu giữa kiểm kê, giám sát và báo cáo để gắn nhãn Độ tin cậy (Cao/Trung bình/Thấp/Chưa xác minh) và liệt kê phần dữ liệu còn thiếu/cũ.',
          outputFile: 'data_confidence_qa.md',
        },
        {
          id: 'ticket-vnc-summary',
          name: 'Helpdesk-VNC',
          role: 'Thống kê Ticket & VNC',
          note: 'Tổng hợp số lượng ticket hỗ trợ end-user, trạng thái xử lý và nhật ký phiên VNC trong kỳ báo cáo.',
          outputFile: 'ticket_vnc_summary.json',
        },
        four[3],
      ];
    },
  },
  {
    id: 'pdq-deploy',
    shortLabel: '📦 Team PDQ Deploy',
    name: '📦 Team Nghiên cứu Deploy PDQ lên Máy trạm End-User',
    badge: 'pdq_plan.html',
    defaultCount: 3,
    defaultPrompt:
      'Nghiên cứu giải pháp và lập kế hoạch triển khai PDQ Deploy & PDQ Inventory lên máy trạm end-user theo chi nhánh: điều kiện mạng/AD/SMB/WinRM/LAPS, tách biệt hoàn toàn máy ATM, đóng gói phần mềm silent (MSI/EXE + PowerShell), kịch bản thử nghiệm Pilot 5%, quy trình phê duyệt Change Request và phương án Rollback an toàn',
    description:
      'Nghiên cứu kiến trúc PDQ Deploy & Inventory, đóng gói silent MSI/EXE, kiểm chứng bảo mật và lộ trình triển khai end-user.',
    buildTeam: (count) => {
      if (count === 1) {
        return [
          {
            id: 'pdq-solo',
            name: 'PDQ-Specialist',
            role: 'Chuyên gia PDQ Deploy & Inventory',
            note: 'Nghiên cứu toàn diện và xuất tệp pdq_deploy_blueprint.html tương tác gồm: (1) Kiến trúc PDQ Deploy/Inventory (Agentless SMB 445, AD OU, Service Account quyền tối thiểu, LAPS, cổng Firewall, quy tắc CẤM đẩy tự động xuống ATM); (2) Thư viện gói cài đặt silent (MSI/EXE/PowerShell) + script gỡ/rollback; (3) Lộ trình Pilot → Chi nhánh và checklist phê duyệt Change Request.',
            outputFile: 'pdq_deploy_blueprint.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) {
        return [
          {
            id: 'pdq-architect',
            name: 'PDQ-Architect',
            role: 'Kiến trúc & Bảo mật PDQ',
            note: 'Nghiên cứu yêu cầu hạ tầng triển khai PDQ Deploy & PDQ Inventory tại chi nhánh ngân hàng: Active Directory/OU, Firewall/Ports (TCP 445 SMB, TCP 135 RPC, ICMP, WinRM), tài khoản Deploy (least-privilege + LAPS, không hardcode mật khẩu), phân vùng loại trừ tuyệt đối nhóm ATM/Server quan trọng, và bộ silent switch + script PowerShell kiểm tra/rollback.',
            outputFile: 'pdq_architecture_scripts.md',
            preferHeavyModel: true,
          },
          {
            id: 'pdq-portal',
            name: 'PDQ-Rollout-Lead',
            role: 'Cẩm nang & Mô phỏng Triển khai',
            note: 'Tổng hợp thành cổng nghiên cứu & điều phối tương tác pdq_deploy_blueprint.html: Checklist điều kiện mạng/AD có tick kiểm tra, danh mục gói cài đặt silent kèm nút copy lệnh PowerShell/MSI, kế hoạch triển khai từng đợt (Pilot → Wave 1 → Toàn chi nhánh ngoài giờ giao dịch) và quy trình Rollback có phê duyệt.',
            outputFile: 'pdq_deploy_blueprint.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 3) {
        return [
          {
            id: 'pdq-architect',
            name: 'PDQ-Architect',
            role: 'Nghiên cứu Kiến trúc PDQ',
            note: 'Phân tích kiến trúc PDQ Deploy & PDQ Inventory (Central Server vs Console), điều kiện kết nối chi nhánh (SMB 445, DNS, Admin$, băng thông WAN dùng Pull vs Push), đồng bộ AD OU, quy tắc loại trừ ATM & bảo mật tài khoản Service Account/LAPS.',
            outputFile: 'pdq_architecture.md',
            preferHeavyModel: true,
          },
          {
            id: 'pdq-packager',
            name: 'Ansible-PDQ-Dev',
            role: 'Đóng gói Silent & PowerShell',
            note: 'Biên soạn mẫu gói cài đặt chuẩn PDQ: tham số silent MSI/EXE (/qn /norestart), bước Pre-check (dung lượng ổ đĩa, phiên bản cũ, tiến trình đang chạy), Post-verify (kiểm tra Registry/Version) và kịch bản Uninstall/Rollback an toàn (chỉ xuất script mẫu, không tự chạy).',
            outputFile: 'pdq_packages.ps1',
          },
          {
            id: 'pdq-portal',
            name: 'PDQ-QA-Lead',
            role: 'Kiểm chứng & Xuất Cẩm nang HTML',
            note: 'Kiểm chứng rủi ro bảo mật/gián đoạn giờ giao dịch và tổng hợp thành tệp pdq_deploy_blueprint.html tương tác đầy đủ: sơ đồ luồng PDQ, bảng Firewall/Port, bộ tạo gói silent + copy script, kế hoạch Pilot/Rollback và mẫu Change Request trình duyệt.',
            outputFile: 'pdq_deploy_blueprint.html',
            preferHeavyModel: true,
          },
        ];
      }
      const four: TeamAgentBlueprint[] = [
        {
          id: 'pdq-architect',
          name: 'PDQ-Architect',
          role: 'Kiến trúc & Hạ tầng PDQ',
          note: 'Thiết kế kiến trúc PDQ Deploy & PDQ Inventory qua WAN chi nhánh (Push vs Pull repository, AD sync, SMB/DNS/WinRM).',
          outputFile: 'pdq_architecture.md',
          preferHeavyModel: true,
        },
        {
          id: 'pdq-security',
          name: 'Sec-Auditor',
          role: 'An toàn Thông tin & Phân quyền',
          note: 'Đánh giá rủi ro bảo mật (credential vault, LAPS, giới hạn scope OU, chặn tuyệt đối deploy lên ATM/Core Server, đối chiếu whitelist phần mềm sau cài).',
          outputFile: 'pdq_security_policy.md',
        },
        {
          id: 'pdq-packager',
          name: 'Ansible-PDQ-Dev',
          role: 'Đóng gói Silent & Rollback',
          note: 'Viết template gói MSI/EXE silent, PowerShell pre-check/post-check và kịch bản rollback tự động khi lỗi mã thoát (exit code).',
          outputFile: 'pdq_packages.ps1',
        },
        {
          id: 'pdq-portal',
          name: 'PDQ-Rollout-Lead',
          role: 'Cẩm nang & Dashboard PDQ HTML',
          note: 'Xuất tệp pdq_deploy_blueprint.html tương tác gồm checklist hạ tầng, thư viện gói silent, lộ trình Pilot 5% → Wave → Toàn chi nhánh và mẫu Change Request.',
          outputFile: 'pdq_deploy_blueprint.html',
          preferHeavyModel: true,
        },
      ];
      if (count === 4) return four;
      return [
        four[0],
        four[1],
        four[2],
        {
          id: 'pdq-inventory-sync',
          name: 'Inventory-Analyst',
          role: 'Đồng bộ PDQ Inventory & Báo cáo',
          note: 'Thiết kế Dynamic Collections (nhóm máy thiếu bản vá, phần mềm chưa chuẩn) để đồng bộ dữ liệu sang báo cáo rà soát phần mềm chi nhánh.',
          outputFile: 'pdq_collections.json',
        },
        {
          id: 'pdq-helpdesk',
          name: 'Helpdesk-VNC',
          role: 'Xử lý Lỗi End-User & VNC',
          note: 'Lập hướng dẫn xử lý các mã lỗi phổ biến khi deploy (Access Denied, Error 1603/1618, máy ngủ/offline) và quy trình thông báo người dùng.',
          outputFile: 'pdq_troubleshooting.md',
        },
        four[3],
      ];
    },
  },
  {
    id: 'web-studio',
    shortLabel: '🌐 Web Studio',
    name: '🌐 Web UI Studio (Xuất index.html)',
    badge: 'index.html',
    defaultCount: 2,
    defaultPrompt:
      'Thiết kế trang web hiện đại đầy đủ bố cục, bộ lọc tương tác, danh sách thẻ và hiệu ứng trực quan giống ảnh đính kèm',
    description:
      'Đội ngũ phân tích ảnh mẫu và tự động xuất trọn vẹn 1 trang web HTML5 hoàn chỉnh chạy thử ngay.',
    buildTeam: (count) => {
      if (count === 1) {
        return [
          {
            id: 'web-fullstack',
            name: 'Web-Fullstack',
            role: 'Thiết kế & Lập trình Web',
            note: 'Phân tích ảnh giao diện mẫu (nếu có) và xuất TRỌN VẸN 1 tệp index.html duy nhất đầy đủ bố cục, màu sắc, hiệu ứng neon/glassmorphism, dữ liệu mẫu tiếng Việt và JavaScript tương tác hoạt động thật.',
            outputFile: 'index.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) {
        return [
          {
            id: 'ui-analyst',
            name: 'UI-Analyst',
            role: 'Phân tích Ảnh & Bố cục',
            note: 'Phân tích chi tiết ảnh giao diện mẫu & yêu cầu: bảng màu hex, bố cục các cột, thanh điều hướng, các thẻ dữ liệu, biểu đồ và bộ lọc tương tác cần có (design_spec.md).',
            outputFile: 'design_spec.md',
            preferHeavyModel: true,
          },
          {
            id: 'web-builder',
            name: 'Web-Builder',
            role: 'Lắp ráp Trang Web HTML5',
            note: 'Dựa trên bản thiết kế bước 1 và ảnh mẫu, xuất TRỌN VẸN 1 tệp index.html hoàn chỉnh (HTML5 + CSS nội tuyến + JS tương tác bộ lọc/tìm kiếm/tab/canvas) sẵn sàng chạy Demo toàn màn hình.',
            outputFile: 'index.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 3) {
        return [
          {
            id: 'ui-analyst',
            name: 'UI-Analyst',
            role: 'Phân tích UI & Layout',
            note: 'Phân tích ảnh mẫu & yêu cầu thành bản đặc tả màu sắc, font chữ, lưới bố cục 3 cột và các widget tương tác.',
            outputFile: 'design_spec.md',
            preferHeavyModel: true,
          },
          {
            id: 'content-data',
            name: 'Content-Data',
            role: 'Dữ liệu & Nội dung Web',
            note: 'Tạo kho dữ liệu JSON mẫu tiếng Việt đầy đủ (bài viết, chỉ số, xu hướng, bộ lọc, mốc thời gian) để gắn vào trang web.',
            outputFile: 'mock_data.json',
          },
          {
            id: 'web-integrator',
            name: 'Web-Integrator',
            role: 'Tổng hợp index.html',
            note: 'Kết hợp thiết kế UI và dữ liệu JSON thành 1 tệp index.html hoàn chỉnh duy nhất với CSS đẹp mắt, hiệu ứng mượt và JavaScript tương tác đầy đủ.',
            outputFile: 'index.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 4) {
        return [
          {
            id: 'ui-analyst',
            name: 'UI-Analyst',
            role: 'Phân tích Ảnh & UI',
            note: 'Phân tích ảnh mẫu thành đặc tả chi tiết: màu nền, accent neon, bố cục header/sidebar/main/right panel.',
            outputFile: 'design_spec.md',
            preferHeavyModel: true,
          },
          {
            id: 'content-data',
            name: 'Content-Data',
            role: 'Biên tập Dữ liệu',
            note: 'Tạo bộ dữ liệu mẫu JSON thực tế cho toàn bộ thẻ tin tức, bộ lọc, xu hướng và thống kê.',
            outputFile: 'mock_data.json',
          },
          {
            id: 'frontend-dev',
            name: 'Frontend-Dev',
            role: 'Thiết kế CSS & Khung UI',
            note: 'Xây dựng hệ thống CSS, glassmorphism, gradient, responsive grid và các component giao diện chủ đạo.',
            outputFile: 'styles_blueprint.css',
          },
          {
            id: 'web-integrator',
            name: 'Web-Integrator',
            role: 'Hoàn thiện index.html',
            note: 'Hợp nhất toàn bộ layout, CSS, dữ liệu và lập trình JS tương tác (tìm kiếm, lọc, chuyển tab, canvas/SVG) thành 1 tệp index.html hoàn chỉnh chạy ngay.',
            outputFile: 'index.html',
            preferHeavyModel: true,
          },
        ];
      }
      return [
        {
          id: 'ui-analyst',
          name: 'UI-Analyst',
          role: 'Phân tích Ảnh Mẫu',
          note: 'Phân tích ảnh giao diện mẫu: bảng màu, typography, bố cục từng khu vực và trải nghiệm người dùng.',
          outputFile: 'design_spec.md',
          preferHeavyModel: true,
        },
        {
          id: 'ux-architect',
          name: 'UX-Architect',
          role: 'Kiến trúc Giao diện',
          note: 'Thiết kế cấu trúc cây DOM, luồng lọc dữ liệu, tương tác click/hover và responsive cho mọi màn hình.',
          outputFile: 'ux_architecture.md',
        },
        {
          id: 'content-data',
          name: 'Content-Data',
          role: 'Tạo Dữ liệu Mẫu',
          note: 'Sinh dữ liệu JSON tiếng Việt phong phú cho các thẻ bài, chỉ số, bảng xếp hạng và bộ lọc.',
          outputFile: 'mock_data.json',
        },
        {
          id: 'css-designer',
          name: 'CSS-Designer',
          role: 'Thiết kế Hiệu ứng CSS',
          note: 'Định nghĩa biến màu, hiệu ứng kính mờ, viền phát sáng neon, đổ bóng và animation mượt mà.',
          outputFile: 'theme_styles.css',
        },
        {
          id: 'js-interactive',
          name: 'JS-Interactive',
          role: 'Lập trình Tương tác',
          note: 'Viết logic JS cho thanh tìm kiếm, bộ lọc đa tiêu chí, thanh trượt, chuyển chế độ xem và biểu đồ động.',
          outputFile: 'interactions.js',
        },
        {
          id: 'web-integrator',
          name: 'Web-Integrator',
          role: 'Tổng hợp index.html',
          note: 'Tổng hợp toàn bộ thiết kế, dữ liệu, CSS và JS thành 1 tệp index.html hoàn chỉnh duy nhất sẵn sàng chạy Demo trực tiếp.',
          outputFile: 'index.html',
          preferHeavyModel: true,
        },
      ];
    },
  },
  {
    id: 'game-studio',
    shortLabel: '🎮 Game Studio',
    name: '🎮 Game HTML5 Studio (Xuất game.html)',
    badge: 'game.html',
    defaultCount: 2,
    defaultPrompt:
      'Tạo game bắn phi thuyền không gian HTML5 có điểm số, nhiều màn chơi, âm thanh WebAudio và hiệu ứng đẹp mắt',
    description:
      'Thiết kế luật chơi và xuất trọn vẹn 1 game HTML5 Canvas chơi trực tiếp trên trình duyệt.',
    buildTeam: (count) => {
      if (count === 1) {
        return [
          {
            id: 'game-solo',
            name: 'Game-Creator',
            role: 'Thiết kế & Code Game',
            note: 'Thiết kế và lập trình trọn vẹn 1 game HTML5 Canvas (game.html) có đồ họa sắc nét, điều khiển bàn phím/chuột, âm thanh WebAudio, điểm số và nút chơi lại.',
            outputFile: 'game.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) {
        return [
          {
            id: 'game-designer',
            name: 'Game-Designer',
            role: 'Thiết kế Luật chơi',
            note: 'Thiết kế cơ chế gameplay, điều khiển, hệ thống điểm, tăng độ khó, hiệu ứng hình ảnh và HUD (game_design.md).',
            outputFile: 'game_design.md',
            preferHeavyModel: true,
          },
          {
            id: 'game-coder',
            name: 'Game-Coder',
            role: 'Lập trình HTML5 Canvas',
            note: 'Lập trình trọn vẹn game.html hoàn chỉnh chạy mượt 60fps trên Canvas, đầy đủ màn hình Start, HUD điểm/mạng, hiệu ứng hạt, âm thanh WebAudio và Game Over.',
            outputFile: 'game.html',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 3) {
        return [
          {
            id: 'game-designer',
            name: 'Game-Designer',
            role: 'Thiết kế Gameplay',
            note: 'Lập tài liệu luật chơi, nhân vật, kẻ địch, vật phẩm thưởng và đường cong độ khó.',
            outputFile: 'game_design.md',
            preferHeavyModel: true,
          },
          {
            id: 'level-balancer',
            name: 'Level-Artist',
            role: 'Màn chơi & Đồ họa',
            note: 'Thiết kế bảng màu, sprite vẽ bằng Canvas/SVG, hiệu ứng nổ/hạt và cấu hình các màn chơi (levels.json).',
            outputFile: 'levels.json',
          },
          {
            id: 'game-coder',
            name: 'Game-Coder',
            role: 'Xuất game.html hoàn chỉnh',
            note: 'Hợp nhất thiết kế thành tệp game.html duy nhất chơi mượt ngay trên trình duyệt với điều khiển nhạy, âm thanh và lưu điểm cao.',
            outputFile: 'game.html',
            preferHeavyModel: true,
          },
        ];
      }
      const four: TeamAgentBlueprint[] = [
        {
          id: 'game-designer',
          name: 'Game-Designer',
          role: 'Thiết kế Gameplay',
          note: 'Lập đặc tả luật chơi, điều khiển và cơ chế thắng/thua.',
          outputFile: 'game_design.md',
          preferHeavyModel: true,
        },
        {
          id: 'level-artist',
          name: 'Level-Artist',
          role: 'Màn chơi & Hiệu ứng',
          note: 'Thiết kế các màn chơi, thông số vật thể và bảng màu đồ họa.',
          outputFile: 'levels.json',
        },
        {
          id: 'sound-hud',
          name: 'UI-Audio-Dev',
          role: 'HUD & Âm thanh',
          note: 'Thiết kế giao diện HUD, bảng điểm và hiệu ứng âm thanh tổng hợp WebAudio.',
          outputFile: 'audio_hud_spec.md',
        },
        {
          id: 'game-coder',
          name: 'Game-Coder',
          role: 'Hoàn thiện game.html',
          note: 'Tổng hợp toàn bộ thành 1 tệp game.html duy nhất hoàn chỉnh, chạy mượt 60fps ngay khi mở.',
          outputFile: 'game.html',
          preferHeavyModel: true,
        },
      ];
      if (count === 4) return four;
      return [
        ...four.slice(0, 3),
        {
          id: 'physics-dev',
          name: 'Physics-Dev',
          role: 'Va chạm & Vật lý',
          note: 'Thiết kế vòng lặp cập nhật vị trí, kiểm tra va chạm và chuyển động mượt.',
          outputFile: 'physics_logic.js',
        },
        {
          id: 'qa-playtester',
          name: 'QA-Playtester',
          role: 'Cân bằng & Chống lỗi',
          note: 'Liệt kê các lỗi biên cần tránh (resize, mất focus, reset trạng thái sạch).',
          outputFile: 'qa_checklist.md',
        },
        four[3],
      ];
    },
  },
  {
    id: 'media-studio',
    shortLabel: '🎬 Media & Ảnh',
    name: '🎬 Kịch bản Video & Tạo Ảnh AI',
    badge: 'storyboard',
    defaultCount: 3,
    defaultPrompt:
      'Tạo kịch bản video ngắn 60 giây giới thiệu hệ thống AI Agent đa nhân viên kèm ảnh bìa minh họa cực đẹp',
    description:
      'Lên kịch bản, phân cảnh quay dựng và tạo ảnh minh họa/thumbnail AI thật.',
    buildTeam: (count) => {
      if (count === 1) {
        return [
          {
            id: 'media-director',
            name: 'Media-Director',
            role: 'Đạo diễn & Biên kịch',
            note: 'Viết trọn vẹn kịch bản video ngắn gồm lời thoại, phân cảnh từng giây, góc máy và prompt tạo ảnh/video.',
            outputFile: 'storyboard_final.md',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) {
        return [
          {
            id: 'script-writer',
            name: 'Script-Writer',
            role: 'Biên kịch Nội dung',
            note: 'Viết kịch bản lời thoại hấp dẫn, móc câu 3 giây đầu và phân cảnh chi tiết (storyboard_final.md).',
            outputFile: 'storyboard_final.md',
            preferHeavyModel: true,
          },
          {
            id: 'visual-artist',
            name: 'Visual-Artist',
            role: 'Tạo Ảnh Minh họa AI',
            note: 'Tạo hình ảnh thumbnail/poster cực đẹp minh họa cho nội dung kịch bản.',
            outputFile: 'poster_cover.png',
            isImageModel: true,
          },
        ];
      }
      const base3: TeamAgentBlueprint[] = [
        {
          id: 'content-strategist',
          name: 'Content-Lead',
          role: 'Ý tưởng & Thông điệp',
          note: 'Xác định góc nhìn hấp dẫn, đối tượng khán giả, hook 3 giây đầu và dàn ý chính.',
          outputFile: 'concept_brief.md',
          preferHeavyModel: true,
        },
        {
          id: 'script-writer',
          name: 'Script-Director',
          role: 'Kịch bản & Phân cảnh',
          note: 'Viết kịch bản hoàn chỉnh theo bảng timeline từng giây: Hình ảnh, Lời bình, Phụ đề và Nhạc nền.',
          outputFile: 'storyboard_final.md',
        },
        {
          id: 'visual-artist',
          name: 'Visual-Artist',
          role: 'Tạo Ảnh Bìa AI',
          note: 'Tạo hình ảnh bìa/poster chất lượng cao dựa trên kịch bản đã chốt.',
          outputFile: 'poster_cover.png',
          isImageModel: true,
        },
      ];
      if (count === 3) return base3;
      if (count === 4) {
        return [
          ...base3.slice(0, 2),
          {
            id: 'prompt-engineer',
            name: 'Prompt-Studio',
            role: 'Prompt Video/Ảnh',
            note: 'Viết bộ prompt tiếng Anh chuẩn điện ảnh cho từng phân cảnh để đưa vào công cụ dựng video AI.',
            outputFile: 'scene_prompts.json',
          },
          base3[2],
        ];
      }
      return [
        ...base3.slice(0, 2),
        {
          id: 'voice-editor',
          name: 'Voice-Editor',
          role: 'Biên tập Lời thoại',
          note: 'Tối ưu nhịp đọc, nhấn nhá giọng thuyết minh và thời lượng khớp 60 giây.',
          outputFile: 'voiceover.txt',
        },
        {
          id: 'prompt-engineer',
          name: 'Prompt-Studio',
          role: 'Prompt Phân cảnh',
          note: 'Tạo prompt hình ảnh/video chi tiết cho từng cảnh quay.',
          outputFile: 'scene_prompts.json',
        },
        {
          id: 'social-packager',
          name: 'Social-SEO',
          role: 'Tiêu đề & Hashtag',
          note: 'Đề xuất tiêu đề thu hút, mô tả và bộ hashtag tối ưu lượt xem.',
          outputFile: 'publish_kit.md',
        },
        base3[2],
      ];
    },
  },
  {
    id: 'infra-auto',
    shortLabel: '🛠️ DevOps BIDV',
    name: '🛠️ Infra Automation & Audit Suite',
    badge: 'DevOps',
    defaultCount: 6,
    defaultPrompt: 'Kiểm tra cấu hình hệ thống và xuất script tự động hóa',
    description:
      'Đội ngũ kỹ sư hạ tầng, bảo mật, Ansible và QA kiểm thử chuẩn BIDV TTCNTT.',
    buildTeam: (count) => {
      const full6: TeamAgentBlueprint[] = [
        {
          id: 'arch-lead',
          name: 'Arch-Lead',
          role: 'Kiến trúc sư trưởng',
          note: 'Tiếp nhận yêu cầu, phân tích giải pháp tổng thể và xuất bản đặc tả kỹ thuật (spec.md).',
          outputFile: 'spec.md',
          preferHeavyModel: true,
        },
        {
          id: 'netops-lead',
          name: 'NetOps-Lead',
          role: 'Điều phối hạ tầng',
          note: 'Kiểm tra sơ đồ mạng, VLAN, tường lửa và chuẩn hóa cấu hình máy chủ (net_topology.yaml).',
          outputFile: 'net_topology.yaml',
        },
        {
          id: 'ansible-dev',
          name: 'Ansible-Dev',
          role: 'Lập trình tự động',
          note: 'Viết mã kịch bản tự động hóa triển khai cấu hình hàng loạt an toàn (deploy_playbook.yml).',
          outputFile: 'deploy_playbook.yml',
          preferHeavyModel: true,
        },
        {
          id: 'sec-auditor',
          name: 'Sec-Auditor',
          role: 'Kiểm toán bảo mật',
          note: 'Đánh giá tuân thủ tiêu chuẩn an toàn thông tin, quét lỗ hổng và xuất audit_report.json.',
          outputFile: 'audit_report.json',
        },
        {
          id: 'verifier-qa',
          name: 'Verifier-QA',
          role: 'Kiểm thử chất lượng',
          note: 'Chạy kiểm thử giả lập (dry-run), đối chiếu kết quả đầu ra và xác nhận đạt chuẩn QA.',
          outputFile: 'qa_verification.xml',
        },
        {
          id: 'log-hunter',
          name: 'Log-Hunter',
          role: 'Phân tích nhật ký',
          note: 'Thu thập nhật ký vận hành, phát hiện cảnh báo bất thường và tổng hợp báo cáo bàn giao.',
          outputFile: 'telemetry_digest.log',
        },
      ];
      if (count === 6) return full6;
      if (count === 1) {
        return [
          {
            id: 'devops-solo',
            name: 'DevOps-Lead',
            role: 'Kỹ sư Hạ tầng Tổng hợp',
            note: 'Phân tích yêu cầu, kiểm tra bảo mật và xuất trực tiếp kịch bản triển khai tự động hóa hoàn chỉnh.',
            outputFile: 'deploy_playbook.yml',
            preferHeavyModel: true,
          },
        ];
      }
      if (count === 2) return [full6[0], full6[2]];
      if (count === 3) return [full6[0], full6[2], full6[3]];
      return [full6[0], full6[1], full6[2], full6[3]];
    },
  },
];

export function pickOptimalModelForBlueprint(
  bp: TeamAgentBlueprint,
  index: number,
  avail: { hasGemini: boolean; hasGroq: boolean; hasOpenRouter: boolean }
): AIModel {
  if (bp.isVideoModel && avail.hasGemini) {
    return 'Gemini Omni 1.2 Flash (Video / Hoạt họa)';
  }
  if (bp.isImageModel && avail.hasGemini) {
    return 'Gemini Nano Banana 2.1 (Tạo Ảnh)';
  }
  const heavyModel: AIModel = avail.hasGemini
    ? 'Gemini 4 Neon'
    : avail.hasGroq
    ? 'Groq Free - GPT-OSS 120B'
    : avail.hasOpenRouter
    ? 'OpenRouter Free (Auto)'
    : 'Local Ollama - Qwen2.5';

  if (bp.preferHeavyModel) return heavyModel;

  const lightPool: AIModel[] = [];
  if (avail.hasGemini) lightPool.push('Gemini 3.5 Flash-Lite (Free)');
  if (avail.hasGroq) lightPool.push('Groq Free - GPT-OSS 20B');
  if (avail.hasOpenRouter) lightPool.push('OpenRouter Free (Auto)');
  if (lightPool.length === 0) lightPool.push('Local Ollama - Qwen2.5');

  return lightPool[index % lightPool.length];
}
