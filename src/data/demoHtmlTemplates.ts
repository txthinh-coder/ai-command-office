function escHtml(s: string): string {
  return (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildNetworkTopologyHtml(prompt: string): string {
  const safePrompt = escHtml(prompt);
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BIDV Network Topology & Switch Port/MAC Mapper</title>
<style>
  :root { --emerald:#006B68; --emerald-dark:#004D4A; --gold:#FFC62F; --bg:#061A1A; --card:#0C2626; --border:#174745; --text:#E7F5F4; --muted:#8FB8B5; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:radial-gradient(circle at top,#0B2E2D 0%,#051515 70%); color:var(--text); min-height:100vh; }
  header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; padding:14px 20px; background:linear-gradient(90deg,#004D4A,#006B68); border-bottom:2px solid var(--gold); }
  .brand { display:flex; align-items:center; gap:10px; }
  .badge-gold { background:var(--gold); color:#003C3A; font-weight:800; font-size:11px; padding:3px 9px; border-radius:999px; }
  .badge-ro { background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.28); font-size:11px; padding:3px 10px; border-radius:999px; }
  .toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:10px; padding:10px 20px; background:#092020; border-bottom:1px solid var(--border); }
  .toolbar input, .toolbar select { background:#051717; color:var(--text); border:1px solid var(--border); border-radius:8px; padding:7px 11px; font-size:12px; outline:none; }
  .toolbar input:focus, .toolbar select:focus { border-color:var(--gold); }
  .main { display:grid; grid-template-columns:1fr 350px; gap:16px; padding:16px 20px; }
  @media (max-width:1020px) { .main { grid-template-columns:1fr; } }
  .panel { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:14px; }
  .panel h3 { margin:0 0 10px; font-size:13px; color:var(--gold); text-transform:uppercase; letter-spacing:0.5px; display:flex; align-items:center; justify-content:space-between; }
  /* Topology Chain */
  .chain { display:grid; grid-template-columns:repeat(5,minmax(130px,1fr)); gap:10px; align-items:stretch; }
  @media (max-width:900px) { .chain { grid-template-columns:repeat(2,1fr); } }
  .tier { background:#081D1D; border:1px solid #1A4E4B; border-radius:12px; padding:10px; position:relative; }
  .tier-title { font-size:10px; font-weight:800; color:var(--muted); text-transform:uppercase; margin-bottom:7px; }
  .net-node { background:#0E2F2E; border:1px solid #226662; border-radius:9px; padding:8px; margin-bottom:7px; cursor:pointer; transition:all .15s; }
  .net-node:last-child { margin-bottom:0; }
  .net-node:hover, .net-node.active { border-color:var(--gold); box-shadow:0 0 0 2px rgba(255,198,47,0.3); transform:translateY(-1px); }
  .node-name { font-weight:700; font-size:12px; display:flex; align-items:center; justify-content:space-between; gap:4px; }
  .node-meta { font-size:10.5px; color:var(--muted); margin-top:3px; font-family:ui-monospace,monospace; }
  .dot { width:8px; height:8px; border-radius:50%; display:inline-block; }
  .dot-ok { background:#10B981; box-shadow:0 0 6px #10B981; }
  .dot-warn { background:#F59E0B; box-shadow:0 0 6px #F59E0B; }
  .dot-err { background:#EF4444; box-shadow:0 0 6px #EF4444; }
  /* Switch 24-Port Faceplate */
  .switch-chassis { background:linear-gradient(180deg,#122D2D,#081A1A); border:2px solid #2A6360; border-radius:12px; padding:12px; margin-top:12px; }
  .switch-hdr { display:flex; justify-content:space-between; align-items:center; font-size:11px; margin-bottom:8px; color:#BEE7E4; }
  .port-grid { display:grid; grid-template-columns:repeat(12,1fr); gap:6px; }
  @media (max-width:760px) { .port-grid { grid-template-columns:repeat(6,1fr); } }
  .port { border-radius:6px; padding:6px 4px; text-align:center; cursor:pointer; border:1.5px solid #254F4D; background:#0A1F1F; transition:all .15s; user-select:none; }
  .port .pnum { font-size:9.5px; font-weight:800; font-family:ui-monospace,monospace; }
  .port .pled { width:8px; height:8px; border-radius:50%; margin:3px auto 0; }
  .port.connected { border-color:#10B981; background:#092D24; }
  .port.connected .pled { background:#10B981; }
  .port.uplink { border-color:#38BDF8; background:#082538; }
  .port.uplink .pled { background:#38BDF8; }
  .port.error { border-color:#EF4444; background:#381216; }
  .port.error .pled { background:#EF4444; }
  .port.empty { opacity:0.5; }
  .port.empty .pled { background:#64748B; }
  .port.selected { border-color:var(--gold) !important; background:#3A2F08 !important; box-shadow:0 0 12px rgba(255,198,47,0.75); transform:scale(1.08); }
  /* Endpoints Grid */
  .ep-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(195px,1fr)); gap:9px; margin-top:10px; }
  .ep-card { background:#081F1F; border:1.5px solid #1C524F; border-radius:10px; padding:9px; cursor:pointer; transition:all .15s; }
  .ep-card:hover { border-color:#5EEAD4; }
  .ep-card.selected { border-color:var(--gold); background:#172F2A; box-shadow:0 0 0 2px rgba(255,198,47,0.35); }
  .ep-top { display:flex; align-items:center; justify-content:space-between; font-size:12px; font-weight:700; }
  .ep-type { font-size:9.5px; padding:2px 6px; border-radius:999px; background:#0F3B39; color:#8CF3E8; }
  .ep-type.atm { background:#451A03; color:#FCD34D; }
  .ep-sub { font-size:10.5px; color:var(--muted); margin-top:4px; font-family:ui-monospace,monospace; line-height:1.45; }
  .port-pill { display:inline-block; margin-top:5px; background:var(--gold); color:#003C3A; font-weight:800; font-size:10px; padding:2px 7px; border-radius:6px; font-family:ui-monospace,monospace; }
  /* Inspector */
  .kv { display:flex; justify-content:space-between; gap:8px; padding:7px 0; border-bottom:1px solid #143B3A; font-size:12px; }
  .kv span:first-child { color:var(--muted); }
  .kv span:last-child { font-weight:700; text-align:right; font-family:ui-monospace,monospace; }
  .path-box { margin:10px 0; padding:9px; border-radius:10px; background:#071A1A; border:1px dashed var(--gold); font-size:11px; line-height:1.55; color:#FFE699; }
  .btn-row { display:flex; flex-wrap:wrap; gap:7px; margin-top:12px; }
  .btn { flex:1; min-width:120px; border:none; border-radius:8px; padding:8px 10px; font-size:11.5px; font-weight:700; cursor:pointer; }
  .btn-gold { background:var(--gold); color:#003C3A; }
  .btn-teal { background:#0F4A47; color:#E6F7F6; border:1px solid #2A7974; }
  .btn:disabled { opacity:0.45; cursor:not-allowed; }
  .legend { display:flex; flex-wrap:wrap; gap:10px; font-size:10.5px; color:var(--muted); margin-top:8px; }
  .notice { margin-top:10px; padding:8px 10px; border-radius:8px; background:#1F1707; border:1px solid #854D0E; color:#FDE68A; font-size:10.5px; line-height:1.45; }
</style>
</head>
<body>
<header>
  <div class="brand">
    <span class="badge-gold">BIDV NETOPS</span>
    <div>
      <div style="font-weight:800;font-size:15px;">Sơ đồ Kênh truyền → Router → Firewall → Switch → Máy trạm (MAC/Port Map)</div>
      <div style="font-size:11px;opacity:0.86;">Yêu cầu: ${safePrompt}</div>
    </div>
  </div>
  <div class="badge-ro">🔒 Chế độ CHỈ ĐỌC • Dữ liệu mẫu kiểm chứng</div>
</header>

<div class="toolbar">
  <select id="branchSel">
    <option value="CN-HCM">Chi nhánh TP.HCM (CN-01)</option>
    <option value="CN-HN">Chi nhánh Hà Nội (CN-02)</option>
  </select>
  <select id="switchSel">
    <option value="SW-ACC-T1">Access Switch: SW-ACC-T1 (Tầng 1 — PGD & ATM)</option>
    <option value="SW-ACC-T2">Access Switch: SW-ACC-T2 (Tầng 2 — Kế toán & Server)</option>
  </select>
  <input id="searchBox" type="text" placeholder="🔍 Tìm tên máy, IP, MAC hoặc cổng (VD: Gi1/0/5, ATM, 00:1A)..." style="flex:1;min-width:220px;" />
</div>

<div class="main">
  <div style="display:flex;flex-direction:column;gap:14px;">
    <!-- 1. Layered Network Architecture -->
    <div class="panel">
      <h3><span>1. Chuỗi kết nối Kênh truyền thuê ngoài → Thiết bị mạng</span><span style="font-size:10.5px;color:#8FB8B5;text-transform:none;">Cập nhật: SNMPv3 + LLDP + MAC Table</span></h3>
      <div class="chain">
        <div class="tier">
          <div class="tier-title">1. Kênh truyền thuê ngoài</div>
          <div class="net-node active" onclick="showInfra('VNPT-LL-200M','Kênh truyền chính','200 Mbps • Uptime 99.98% • Ping 6.2ms','Đang hoạt động (Primary)','Zabbix WAN SLA')">
            <div class="node-name"><span>VNPT Leased Line</span><span class="dot dot-ok"></span></div>
            <div class="node-meta">200 Mbps • 6.2 ms</div>
          </div>
          <div class="net-node" onclick="showInfra('VIETTEL-LL-100M','Kênh truyền dự phòng','100 Mbps • Uptime 99.91% • Ping 9.4ms','Standby sẵn sàng','Zabbix WAN SLA')">
            <div class="node-name"><span>Viettel Backup</span><span class="dot dot-ok"></span></div>
            <div class="node-meta">100 Mbps • 9.4 ms</div>
          </div>
        </div>
        <div class="tier">
          <div class="tier-title">2. Router Biên</div>
          <div class="net-node" onclick="showInfra('RTR-BIDV-01','Cisco ISR 4431','IP: 10.10.0.1 • BGP/OSPF Up','Online • CPU 18%','SNMPv3 Read-Only')">
            <div class="node-name"><span>RTR-BIDV-01</span><span class="dot dot-ok"></span></div>
            <div class="node-meta">10.10.0.1 • Gi0/0/0-1</div>
          </div>
        </div>
        <div class="tier">
          <div class="tier-title">3. Firewall</div>
          <div class="net-node" onclick="showInfra('FW-BIDV-01','FortiGate 200F (HA)','IP: 10.10.0.2 • Zone LAN/ATM/DMZ','Online • 0 Critical','FortiManager RO')">
            <div class="node-name"><span>FW-BIDV-01</span><span class="dot dot-ok"></span></div>
            <div class="node-meta">10.10.0.2 • HA Active</div>
          </div>
        </div>
        <div class="tier">
          <div class="tier-title">4. Core Switch</div>
          <div class="net-node" onclick="showInfra('SW-CORE-01','Cisco C9500-24Y4C','IP: 10.10.1.1 • Trunk 10G tới Access','Online • 4 VLAN','LLDP + SNMPv3')">
            <div class="node-name"><span>SW-CORE-01</span><span class="dot dot-ok"></span></div>
            <div class="node-meta">10.10.1.1 • 10G Trunk</div>
          </div>
        </div>
        <div class="tier">
          <div class="tier-title">5. Access Switch</div>
          <div class="net-node active" id="swCardT1" onclick="selectSwitch('SW-ACC-T1')">
            <div class="node-name"><span>SW-ACC-T1</span><span class="dot dot-ok"></span></div>
            <div class="node-meta">10.10.1.11 • 24 Port</div>
          </div>
          <div class="net-node" id="swCardT2" onclick="selectSwitch('SW-ACC-T2')">
            <div class="node-name"><span>SW-ACC-T2</span><span class="dot dot-warn"></span></div>
            <div class="node-meta">10.10.1.12 • 1 Port Flap</div>
          </div>
        </div>
      </div>

      <!-- 2. Interactive 24-Port Switch Faceplate -->
      <div class="switch-chassis">
        <div class="switch-hdr">
          <b id="swTitle">Mặt trước Switch SW-ACC-T1 (Cisco C9200L-24P) — Nhấp cổng bất kỳ để xem thiết bị</b>
          <span>VLAN 10: PC | VLAN 20: ATM | VLAN 30: Server</span>
        </div>
        <div class="port-grid" id="portGrid"></div>
        <div class="legend">
          <span>🟢 Connected (PC/Server/ATM)</span>
          <span>🔵 Uplink / Trunk (Gi1/0/23-24)</span>
          <span>🔴 Cảnh báo (Flapping / CRC)</span>
          <span>⚪ Trống (Notconnect)</span>
          <span>🟡 Đang chọn</span>
        </div>
      </div>
    </div>

    <!-- 3. Clickable Workstations / ATM / Servers -->
    <div class="panel">
      <h3><span>2. Danh sách Máy trạm / Server / ATM — Nhấp vào máy bất kỳ để định vị cổng Switch &amp; MAC</span><span id="epCount" style="font-size:11px;color:#8FB8B5;"></span></h3>
      <div class="ep-grid" id="epGrid"></div>
    </div>
  </div>

  <!-- Right Inspector Panel -->
  <aside class="panel" id="inspector">
    <h3><span>🔍 Chi tiết Thiết bị &amp; Cổng Đấu nối</span></h3>
    <div id="inspectorBody"></div>
  </aside>
</div>

<script>
const ENDPOINTS = [
  { id:'pc1', switchId:'SW-ACC-T1', portNum:5, port:'Gi1/0/5', status:'connected', name:'PC-GDV-01', type:'PC Máy trạm', vlan:'VLAN 10 (GDV)', ip:'10.10.10.21', mac:'00:1A:2B:3C:4D:05', speed:'1 Gbps', user:'Nguyễn Văn An (PGD)', lastSeen:'2 phút trước', source:'MAC Table + DHCP + AD', confidence:'Cao', note:'Ánh xạ trực tiếp 1 MAC trên cổng.' },
  { id:'pc2', switchId:'SW-ACC-T1', portNum:6, port:'Gi1/0/6', status:'connected', name:'PC-GDV-02', type:'PC Máy trạm', vlan:'VLAN 10 (GDV)', ip:'10.10.10.22', mac:'00:1A:2B:3C:4D:06', speed:'1 Gbps', user:'Trần Thị Bình (PGD)', lastSeen:'1 phút trước', source:'MAC Table + DHCP + GLPI', confidence:'Cao', note:'Cắm trực tiếp vào Switch.' },
  { id:'pc3', switchId:'SW-ACC-T1', portNum:9, port:'Gi1/0/9', status:'connected', name:'PC-TD-04', type:'PC Máy trạm', vlan:'VLAN 12 (Tín dụng)', ip:'10.10.12.44', mac:'3C:52:82:19:AA:09', speed:'100 Mbps', user:'Lê Hoàng Nam', lastSeen:'5 phút trước', source:'MAC Table + ARP (qua IP Phone)', confidence:'Trung bình', note:'Đi qua IP Phone trung gian (2 MAC học trên port).' },
  { id:'atm1', switchId:'SW-ACC-T1', portNum:14, port:'Gi1/0/14', status:'connected', name:'ATM-CN01-01', type:'ATM (Phân vùng riêng)', vlan:'VLAN 20 (ATM-Isolated)', ip:'10.10.20.11', mac:'D4:BE:D9:88:11:14', speed:'100 Mbps', user:'Sảnh chính Chi nhánh', lastSeen:'30 giây trước', source:'SNMPv3 + ARP + Inventory', confidence:'Cao', isAtm:true, note:'ATM phân vùng riêng biệt — CHỈ GIÁM SÁT, không remote VNC.' },
  { id:'pc4', switchId:'SW-ACC-T1', portNum:18, port:'Gi1/0/18', status:'error', name:'PC-KSV-03', type:'PC Máy trạm', vlan:'VLAN 10 (GDV)', ip:'10.10.10.35', mac:'8C:EC:4B:77:01:18', speed:'1 Gbps (Flap)', user:'Phạm Minh Châu', lastSeen:'14 phút trước', source:'Syslog + MAC Table', confidence:'Trung bình', note:'Phát hiện Port Flapping (3 lần/10 phút) & CRC errors — cần kiểm tra dây patch cord.' },
  { id:'srv1', switchId:'SW-ACC-T2', portNum:2, port:'Gi1/0/2', status:'connected', name:'SRV-FILE-CN01', type:'Máy chủ (Server)', vlan:'VLAN 30 (Server)', ip:'10.10.30.10', mac:'90:B1:1C:44:22:02', speed:'1 Gbps', user:'Phòng Máy chủ', lastSeen:'15 giây trước', source:'SNMPv3 + LLDP + NetBox', confidence:'Cao', note:'Máy chủ lưu trữ chi nhánh hoạt động ổn định.' },
  { id:'pc5', switchId:'SW-ACC-T2', portNum:7, port:'Gi1/0/7', status:'connected', name:'PC-KT-01', type:'PC Máy trạm', vlan:'VLAN 15 (Kế toán)', ip:'10.10.15.18', mac:'54:BF:64:12:9C:07', speed:'1 Gbps', user:'Vũ Thị Hương', lastSeen:'3 phút trước', source:'MAC Table + DHCP', confidence:'Cao', note:'Hoạt động bình thường.' },
  { id:'pc6', switchId:'SW-ACC-T2', portNum:12, port:'Gi1/0/12', status:'error', name:'PC-KT-05', type:'PC Máy trạm', vlan:'VLAN 15 (Kế toán)', ip:'10.10.15.29', mac:'A4:BB:6D:91:00:12', speed:'Down / Flap', user:'Chưa xác minh', lastSeen:'4 giờ trước (Dữ liệu cũ)', source:'ARP Cache cũ', confidence:'Thấp', note:'Phân biệt Offline vs Dữ liệu cũ — cần kiểm tra trực tiếp trạng thái nguồn máy.' },
];

let currentSwitch = 'SW-ACC-T1';
let selectedEpId = 'pc1';

function selectSwitch(swId) {
  currentSwitch = swId;
  document.getElementById('switchSel').value = swId;
  document.getElementById('swCardT1').classList.toggle('active', swId === 'SW-ACC-T1');
  document.getElementById('swCardT2').classList.toggle('active', swId === 'SW-ACC-T2');
  const firstOnSw = ENDPOINTS.find(e => e.switchId === swId);
  if (firstOnSw) selectedEpId = firstOnSw.id;
  renderAll();
}

function selectEndpoint(id) {
  const ep = ENDPOINTS.find(e => e.id === id);
  if (!ep) return;
  currentSwitch = ep.switchId;
  document.getElementById('switchSel').value = currentSwitch;
  selectedEpId = id;
  renderAll();
}

function showInfra(name, model, metrics, status, source) {
  document.getElementById('inspectorBody').innerHTML =
    '<div class="kv"><span>Thiết bị mạng</span><span>' + name + '</span></div>' +
    '<div class="kv"><span>Model / Loại</span><span>' + model + '</span></div>' +
    '<div class="kv"><span>Trạng thái</span><span style="color:#34D399">' + status + '</span></div>' +
    '<div class="kv"><span>Thông số</span><span>' + metrics + '</span></div>' +
    '<div class="kv"><span>Nguồn dữ liệu</span><span>' + source + '</span></div>' +
    '<div class="notice">🔒 Mặc định CHỈ ĐỌC. Mọi thay đổi cấu hình cần Change Request được phê duyệt, bản diff và phương án rollback.</div>';
}

function copyVnc(ip, name) {
  const txt = 'vnc://' + ip + '  # Ticket hỗ trợ ' + name;
  navigator.clipboard && navigator.clipboard.writeText(txt).catch(()=>{});
  alert('Đã sao chép đường dẫn hỗ trợ (chỉ dùng khi có Ticket & xác nhận người dùng):\\n' + txt);
}

function renderAll() {
  const q = (document.getElementById('searchBox').value || '').trim().toLowerCase();
  document.getElementById('swTitle').textContent =
    'Mặt trước Switch ' + currentSwitch + ' (24 Port) — Nhấp cổng bất kỳ để xem máy đang cắm';

  const swEps = ENDPOINTS.filter(e => e.switchId === currentSwitch);
  const selectedEp = ENDPOINTS.find(e => e.id === selectedEpId);

  // Render 24 ports
  const portGrid = document.getElementById('portGrid');
  portGrid.innerHTML = '';
  for (let p = 1; p <= 24; p++) {
    const ep = swEps.find(e => e.portNum === p);
    const isUplink = p === 23 || p === 24;
    const cls = isUplink ? 'uplink' : ep ? ep.status : 'empty';
    const isSel = selectedEp && selectedEp.switchId === currentSwitch && selectedEp.portNum === p;
    const div = document.createElement('div');
    div.className = 'port ' + cls + (isSel ? ' selected' : '');
    div.title = isUplink ? 'Gi1/0/' + p + ' (Uplink Trunk → SW-CORE-01)' : ep ? ('Gi1/0/' + p + ' → ' + ep.name + ' (' + ep.mac + ')') : ('Gi1/0/' + p + ' (Trống)');
    div.innerHTML = '<div class="pnum">' + p + '</div><div class="pled"></div>';
    div.onclick = () => {
      if (ep) { selectEndpoint(ep.id); }
      else if (isUplink) { showInfra(currentSwitch + ' • Gi1/0/' + p, 'Cổng Uplink SFP+ 10G', 'Trunk VLAN 10,12,15,20,30 → SW-CORE-01', 'Connected (Trunk)', 'LLDP Neighbor'); }
      else { showInfra(currentSwitch + ' • Gi1/0/' + p, 'Cổng Access trống', 'Không có MAC học được • Trạng thái Notconnect', 'Empty / Nên shutdown', 'SNMPv3 Interface'); }
    };
    portGrid.appendChild(div);
  }

  // Render Endpoints list
  const filtered = ENDPOINTS.filter(e => !q || (e.name + e.ip + e.mac + e.port + e.switchId + e.vlan + e.user).toLowerCase().includes(q));
  document.getElementById('epCount').textContent = filtered.length + ' thiết bị';
  const epGrid = document.getElementById('epGrid');
  epGrid.innerHTML = '';
  filtered.forEach(ep => {
    const card = document.createElement('div');
    card.className = 'ep-card' + (ep.id === selectedEpId ? ' selected' : '');
    card.onclick = () => selectEndpoint(ep.id);
    card.innerHTML =
      '<div class="ep-top"><span>' + ep.name + '</span><span class="ep-type' + (ep.isAtm ? ' atm' : '') + '">' + (ep.isAtm ? 'ATM' : ep.type.split(' ')[0]) + '</span></div>' +
      '<div class="ep-sub">IP: ' + ep.ip + '<br/>MAC: ' + ep.mac + '<br/>' + ep.vlan + '</div>' +
      '<span class="port-pill">🔌 ' + ep.switchId + ' • ' + ep.port + '</span>';
    epGrid.appendChild(card);
  });

  // Render Inspector for selected endpoint
  if (selectedEp) {
    const confColor = selectedEp.confidence === 'Cao' ? '#34D399' : selectedEp.confidence === 'Trung bình' ? '#FBBF24' : '#F87171';
    document.getElementById('inspectorBody').innerHTML =
      '<div class="path-box"><b>Đường đấu nối vật lý đã xác minh:</b><br/>VNPT Leased Line → RTR-BIDV-01 → FW-BIDV-01 → SW-CORE-01 → <b>' + selectedEp.switchId + ' [' + selectedEp.port + ']</b> → <b>' + selectedEp.name + '</b></div>' +
      '<div class="kv"><span>Tên thiết bị</span><span>' + selectedEp.name + '</span></div>' +
      '<div class="kv"><span>Loại thiết bị</span><span>' + selectedEp.type + '</span></div>' +
      '<div class="kv"><span>Địa chỉ MAC</span><span style="color:#FFC62F">' + selectedEp.mac + '</span></div>' +
      '<div class="kv"><span>Địa chỉ IP</span><span>' + selectedEp.ip + '</span></div>' +
      '<div class="kv"><span>Switch đang cắm</span><span style="color:#5EEAD4">' + selectedEp.switchId + '</span></div>' +
      '<div class="kv"><span>Cổng Switch (Port)</span><span style="color:#FFC62F">' + selectedEp.port + ' (' + selectedEp.speed + ')</span></div>' +
      '<div class="kv"><span>VLAN</span><span>' + selectedEp.vlan + '</span></div>' +
      '<div class="kv"><span>Người dùng / Vị trí</span><span>' + selectedEp.user + '</span></div>' +
      '<div class="kv"><span>Lần cuối thấy</span><span>' + selectedEp.lastSeen + '</span></div>' +
      '<div class="kv"><span>Nguồn đối chiếu</span><span>' + selectedEp.source + '</span></div>' +
      '<div class="kv"><span>Mức độ tin cậy</span><span style="color:' + confColor + '">' + selectedEp.confidence + '</span></div>' +
      '<div class="notice">📝 ' + selectedEp.note + '</div>' +
      '<div class="btn-row">' +
        (selectedEp.isAtm
          ? '<button class="btn btn-teal" disabled>🔒 ATM phân vùng riêng — Cấm VNC</button>'
          : '<button class="btn btn-gold" onclick="copyVnc(\\'' + selectedEp.ip + '\\',\\'' + selectedEp.name + '\\')">🖥️ Kết nối VNC (có Ticket)</button>') +
      '</div>';
  }
}

document.getElementById('switchSel').addEventListener('change', (e) => selectSwitch(e.target.value));
document.getElementById('searchBox').addEventListener('input', renderAll);
renderAll();
</script>
</body>
</html>`;
}

export function buildBranchReportHtml(prompt: string): string {
  const safePrompt = escHtml(prompt);
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Báo cáo Thống kê IT/Network Chi nhánh — BIDV</title>
<style>
  :root { --emerald:#006B68; --dark:#004D4A; --gold:#FFC62F; --bg:#F2F8F7; --text:#0F2F2E; --border:#CBE2DF; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--text); }
  header { background:linear-gradient(90deg,#004D4A,#006B68); color:#fff; padding:16px 24px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; border-bottom:3px solid var(--gold); }
  .wrap { max-width:1200px; margin:18px auto; padding:0 18px 36px; display:flex; flex-direction:column; gap:16px; }
  .kpi-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:12px; }
  @media (max-width:900px) { .kpi-grid { grid-template-columns:repeat(2,1fr); } }
  .kpi { background:#fff; border:1px solid var(--border); border-top:4px solid var(--emerald); border-radius:12px; padding:13px; box-shadow:0 2px 6px rgba(0,107,104,0.06); }
  .kpi .lbl { font-size:11px; font-weight:700; color:#4D6B6A; text-transform:uppercase; }
  .kpi .num { font-size:24px; font-weight:900; color:var(--emerald); margin:4px 0; }
  .kpi .sub { font-size:11px; color:#5A7574; }
  .card { background:#fff; border:1px solid var(--border); border-radius:14px; padding:16px; box-shadow:0 2px 8px rgba(0,107,104,0.05); }
  .card h2 { margin:0 0 12px; font-size:14px; color:var(--emerald); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th { background:#EAF5F4; color:var(--dark); text-align:left; padding:9px 10px; font-size:11px; text-transform:uppercase; border-bottom:1.5px solid var(--border); }
  td { padding:8px 10px; border-bottom:1px solid #E5F1F0; }
  .pill { display:inline-block; padding:2px 8px; border-radius:999px; font-size:10.5px; font-weight:700; }
  .p-ok { background:#DCFCE7; color:#166534; }
  .p-warn { background:#FEF3C7; color:#92400E; }
  .p-bad { background:#FEE2E2; color:#991B1B; }
  .p-stale { background:#E2E8F0; color:#334155; }
  .filters { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .fbtn { border:1px solid var(--border); background:#fff; color:var(--dark); padding:5px 10px; border-radius:999px; font-size:11px; font-weight:700; cursor:pointer; }
  .fbtn.active { background:var(--emerald); color:#fff; border-color:var(--emerald); }
  .btn-print { background:var(--gold); color:#003C3A; border:none; border-radius:8px; padding:8px 14px; font-weight:800; font-size:12px; cursor:pointer; }
  .meta-box { background:#FFFBEB; border:1px solid #FCD34D; border-radius:10px; padding:10px 14px; font-size:11.5px; color:#78350F; line-height:1.55; }
  @media print { .no-print { display:none !important; } body { background:#fff; } }
</style>
</head>
<body>
<header>
  <div>
    <div style="font-size:11px;font-weight:800;color:#FFC62F;letter-spacing:0.6px;">BIDV TTCNTT • BÁO CÁO THỐNG KÊ IT / NETWORK CHI NHÁNH</div>
    <h1 style="margin:3px 0 2px;font-size:18px;">Kiểm kê Thiết bị • Kênh truyền WAN • Rà soát Phần mềm</h1>
    <div style="font-size:11.5px;opacity:0.88;">Phạm vi: ${safePrompt}</div>
  </div>
  <button class="btn-print no-print" onclick="window.print()">🖨️ In / Xuất PDF trình ký</button>
</header>

<div class="wrap">
  <!-- 1. Asset Counter Cards -->
  <div class="kpi-grid">
    <div class="kpi"><div class="lbl">Router &amp; Firewall</div><div class="num">4 / 4</div><div class="sub">🟢 4 Online • 0 Offline</div></div>
    <div class="kpi"><div class="lbl">Switch (Core &amp; Access)</div><div class="num">11 / 12</div><div class="sub">🟢 11 Online • 🟡 1 Port Flap</div></div>
    <div class="kpi"><div class="lbl">Máy chủ (Server)</div><div class="num">6 / 6</div><div class="sub">🟢 6 Online • Độ tin cậy: Cao</div></div>
    <div class="kpi"><div class="lbl">Máy trạm (PC)</div><div class="num">118 / 126</div><div class="sub">🟢 118 On • ⚫ 5 Off • ⏳ 3 Dữ liệu cũ</div></div>
    <div class="kpi" style="border-top-color:#D99B00;"><div class="lbl">Cây ATM (Phân vùng riêng)</div><div class="num">14 / 14</div><div class="sub">🟢 14 Online • Chỉ giám sát RO</div></div>
  </div>

  <!-- 2. WAN Leased Line SLA Table -->
  <div class="card">
    <h2><span>📡 Thống kê Kênh truyền Hệ thống mạng (WAN / Leased Line)</span><span class="pill p-ok">Nguồn: Zabbix + Router SLA • Độ tin cậy: Cao</span></h2>
    <table>
      <thead>
        <tr><th>Mã kênh</th><th>Nhà cung cấp</th><th>Băng thông</th><th>Uptime tháng</th><th>Latency</th><th>Packet Loss</th><th>Gián đoạn</th><th>Trạng thái</th></tr>
      </thead>
      <tbody>
        <tr><td><b>LL-CN01-PRI</b></td><td>VNPT Leased Line</td><td>200 Mbps</td><td><b>99.98%</b></td><td>6.2 ms</td><td>0.00%</td><td>0 lần</td><td><span class="pill p-ok">Hoạt động tốt</span></td></tr>
        <tr><td><b>LL-CN01-BKP</b></td><td>Viettel MPLS Backup</td><td>100 Mbps</td><td><b>99.91%</b></td><td>9.4 ms</td><td>0.02%</td><td>1 lần (3 phút)</td><td><span class="pill p-ok">Dự phòng sẵn sàng</span></td></tr>
        <tr><td><b>FTTH-PGD02</b></td><td>FPT Business FTTH</td><td>150 Mbps</td><td><b>99.45%</b></td><td>18.7 ms</td><td>0.40%</td><td>2 lần (14 phút)</td><td><span class="pill p-warn">Cảnh báo độ trễ</span></td></tr>
      </tbody>
    </table>
  </div>

  <!-- 3. Software Compliance Audit -->
  <div class="card">
    <h2>
      <span>🛡️ Rà soát Phần mềm trên Máy trạm End-User</span>
      <div class="filters no-print">
        <button class="fbtn active" onclick="setFilter('all',this)">Tất cả</button>
        <button class="fbtn" onclick="setFilter('allowed',this)">Được phép</button>
        <button class="fbtn" onclick="setFilter('verify',this)">Cần xác minh</button>
        <button class="fbtn" onclick="setFilter('unlisted',this)">Ngoài danh sách</button>
      </div>
    </h2>
    <table>
      <thead>
        <tr><th>Phần mềm</th><th>Phiên bản</th><th>Máy trạm cài đặt</th><th>Ngày thu thập</th><th>Nguồn kiểm kê</th><th>Trạng thái đối chiếu</th></tr>
      </thead>
      <tbody id="swBody"></tbody>
    </table>
    <div class="meta-box" style="margin-top:12px;">
      ⚠️ <b>Nguyên tắc kiểm toán:</b> Không tự kết luận phần mềm "Không có trong danh sách được phép" là vi phạm bản quyền nếu chưa có hồ sơ cấp phép/phê duyệt từ bộ phận chuyên trách. Các mục <b>Cần xác minh</b> và <b>Ngoài danh sách</b> được chuyển đầu mối ATTT xác minh trực tiếp.
    </div>
  </div>

  <!-- 4. Sources & Missing Data -->
  <div class="card">
    <h2><span>📋 Nguồn dữ liệu, Dữ liệu còn thiếu &amp; Đề xuất tiếp theo</span></h2>
    <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.7;">
      <li><b>Nguồn đã đối chiếu:</b> SNMPv3 Read-Only (thiết bị mạng), Zabbix WAN SLA (kênh truyền), GLPI / PDQ Inventory (kiểm kê máy trạm &amp; phần mềm).</li>
      <li><b>Dữ liệu còn thiếu / đã cũ:</b> 3 máy trạm có <code>last_seen &gt; 7 ngày</code> (cần phân biệt máy nghỉ phép/tắt nguồn với mất agent kiểm kê — <b>Chưa xác minh</b>).</li>
      <li><b>Đề xuất ưu tiên:</b> (1) Kiểm tra dây patch cord cổng <code>Gi1/0/18</code> báo Flap; (2) Mở ticket nhà mạng FPT kiểm tra suy hao kênh <code>FTTH-PGD02</code>; (3) Xác minh 2 phần mềm ngoài danh mục được phép với bộ phận ATTT.</li>
    </ul>
  </div>
</div>

<script>
const SW_ROWS = [
  { name:'Google Chrome Enterprise', ver:'131.0.6778', pcs:'118 máy (Toàn CN)', date:'Hôm nay 17:30', src:'PDQ Inventory', status:'allowed', label:'Được phép' },
  { name:'BIDV SmartPKI Client', ver:'3.4.2', pcs:'94 máy (PGD & KT)', date:'Hôm nay 17:30', src:'GLPI Agent', status:'allowed', label:'Được phép' },
  { name:'UltraVNC Viewer (Approved)', ver:'1.4.3', pcs:'4 máy (IT Support)', date:'Hôm nay 17:30', src:'PDQ Inventory', status:'allowed', label:'Được phép' },
  { name:'AnyDesk Portable', ver:'8.0.10', pcs:'PC-TD-07, PC-KT-04', date:'Hôm nay 16:45', src:'PDQ Inventory', status:'unlisted', label:'Không có trong danh sách được phép' },
  { name:'WinRAR', ver:'6.24 (Trial)', pcs:'12 máy (Kế toán/TD)', date:'Hôm nay 16:45', src:'GLPI Agent', status:'verify', label:'Cần xác minh' },
  { name:'PDF24 Creator', ver:'11.19.0', pcs:'PC-GDV-09', date:'2 ngày trước', src:'OCS Inventory', status:'verify', label:'Cần xác minh' },
];
function setFilter(f, btn) {
  document.querySelectorAll('.fbtn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const rows = f === 'all' ? SW_ROWS : SW_ROWS.filter(r => r.status === f);
  document.getElementById('swBody').innerHTML = rows.map(r => {
    const cls = r.status === 'allowed' ? 'p-ok' : r.status === 'verify' ? 'p-warn' : 'p-bad';
    return '<tr><td><b>' + r.name + '</b></td><td><code>' + r.ver + '</code></td><td>' + r.pcs + '</td><td>' + r.date + '</td><td>' + r.src + '</td><td><span class="pill ' + cls + '">' + r.label + '</span></td></tr>';
  }).join('');
}
setFilter('all');
</script>
</body>
</html>`;
}

export function buildPdqDeployHtml(prompt: string): string {
  const safePrompt = escHtml(prompt);
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Nghiên cứu & Kế hoạch Deploy PDQ lên Máy trạm End-User</title>
<style>
  :root { --emerald:#006B68; --dark:#004D4A; --gold:#FFC62F; --bg:#F4FAFA; --text:#0F2F2E; --border:#CBE2DF; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--text); }
  header { background:linear-gradient(90deg,#004D4A,#006B68); color:#fff; padding:16px 24px; border-bottom:3px solid var(--gold); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; }
  .wrap { max-width:1180px; margin:18px auto; padding:0 18px 36px; display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  @media (max-width:920px) { .wrap { grid-template-columns:1fr; } }
  .full { grid-column:1 / -1; }
  .card { background:#fff; border:1px solid var(--border); border-radius:14px; padding:16px; box-shadow:0 2px 8px rgba(0,107,104,0.05); }
  .card h2 { margin:0 0 10px; font-size:14px; color:var(--emerald); display:flex; align-items:center; justify-content:space-between; }
  .chk-item { display:flex; align-items:flex-start; gap:9px; padding:7px 8px; border-radius:8px; border:1px solid #E2F0EE; margin-bottom:7px; font-size:12px; cursor:pointer; }
  .chk-item:hover { background:#F4FAFA; }
  .bar-bg { height:8px; background:#DCEEEB; border-radius:999px; overflow:hidden; margin-bottom:10px; }
  .bar-fill { height:100%; background:linear-gradient(90deg,#006B68,#FFC62F); width:0%; transition:width .25s; }
  pre { background:#071F1E; color:#D8F5F2; padding:12px; border-radius:10px; overflow:auto; font-size:11.5px; line-height:1.5; margin:8px 0 0; }
  .tabs { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
  .tbtn { border:1px solid var(--border); background:#F4FAFA; color:var(--dark); border-radius:8px; padding:6px 10px; font-size:11.5px; font-weight:700; cursor:pointer; }
  .tbtn.active { background:var(--emerald); color:#fff; border-color:var(--emerald); }
  .btn-copy { background:var(--gold); color:#003C3A; border:none; border-radius:7px; padding:5px 10px; font-size:11px; font-weight:800; cursor:pointer; }
  .phases { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  @media (max-width:800px) { .phases { grid-template-columns:repeat(2,1fr); } }
  .phase { background:#F7FBFB; border:1px solid var(--border); border-top:4px solid var(--emerald); border-radius:10px; padding:10px; font-size:11.5px; }
  .warn { background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:10px 12px; border-radius:10px; font-size:11.5px; margin-top:8px; }
</style>
</head>
<body>
<header>
  <div>
    <div style="font-size:11px;font-weight:800;color:#FFC62F;">BIDV IT ENDPOINT ENGINEERING • PDQ DEPLOY &amp; INVENTORY</div>
    <h1 style="margin:3px 0 2px;font-size:18px;">Cẩm nang Nghiên cứu &amp; Triển khai PDQ lên Máy trạm End-User</h1>
    <div style="font-size:11.5px;opacity:0.88;">${safePrompt}</div>
  </div>
  <span style="background:#FFC62F;color:#003C3A;padding:4px 11px;border-radius:999px;font-size:11px;font-weight:800;">Agentless • Chỉ triển khai khi có CR duyệt</span>
</header>

<div class="wrap">
  <!-- Checklist -->
  <div class="card">
    <h2><span>1. Checklist Điều kiện Hạ tầng &amp; Bảo mật</span><span id="pctLbl" style="font-size:12px;">0%</span></h2>
    <div class="bar-bg"><div class="bar-fill" id="barFill"></div></div>
    <div id="chkList"></div>
    <div class="warn">🚫 <b>Cổng an toàn ATM:</b> Bắt buộc tạo nhóm Exclusion (Loại trừ) cho toàn bộ OU/Subnet của <b>ATM &amp; Core Server</b>. Tuyệt đối KHÔNG đẩy gói tự động PDQ xuống ATM.</div>
  </div>

  <!-- Silent Package Script Builder -->
  <div class="card">
    <h2><span>2. Thư viện Gói Silent MSI/EXE &amp; PowerShell</span><button class="btn-copy" onclick="copyCode()">📋 Copy Script</button></h2>
    <div class="tabs">
      <button class="tbtn active" onclick="showPkg('chrome',this)">Chrome MSI</button>
      <button class="tbtn" onclick="showPkg('precheck',this)">Pre-Check PS1</button>
      <button class="tbtn" onclick="showPkg('rollback',this)">Rollback / Gỡ cài</button>
      <button class="tbtn" onclick="showPkg('firewall',this)">Ma trận Port FW</button>
    </div>
    <pre id="codeBox"></pre>
  </div>

  <!-- Phased Rollout -->
  <div class="card full">
    <h2><span>3. Lộ trình Triển khai An toàn (Ngoài giờ giao dịch) &amp; Phê duyệt Change Request</span></h2>
    <div class="phases">
      <div class="phase"><b>Bước 1 • Lab IT (2–3 PC)</b><br/>Kiểm thử cài silent, mã thoát <code>0 / 3010</code>, đối chiếu PDQ Inventory nhận đúng version mới và test script Rollback.</div>
      <div class="phase"><b>Bước 2 • Pilot 5% (5–10 PC)</b><br/>Đẩy thử nhóm tình nguyện ngoài giờ giao dịch (17:30–19:00), theo dõi ticket Helpdesk trong 24 giờ.</div>
      <div class="phase"><b>Bước 3 • Wave theo Chi nhánh</b><br/>Bật chế độ <b>Pull Mode (DFS/Share nội chi nhánh)</b> để không nghẽn kênh truyền WAN khi đẩy đồng loạt.</div>
      <div class="phase" style="border-top-color:#D99B00;"><b>Bước 4 • Hậu kiểm &amp; Báo cáo</b><br/>PDQ Inventory quét lại danh sách phần mềm, xuất báo cáo tỷ lệ thành công/lỗi (1603/Offline) và đóng CR.</div>
    </div>
  </div>
</div>

<script>
const CHECKS = [
  'Mở TCP 445 (SMB), TCP 135 (RPC) & ICMP từ PDQ Server tới Subnet máy trạm End-User',
  'Cấp Service Account riêng (quyền tối thiểu / kết hợp LAPS), lưu mật khẩu trong Vault — không hardcode',
  'Bật File & Printer Sharing + Admin$ share qua GPO cho đúng OU máy trạm chi nhánh',
  'Thiết lập chế độ Pull Repository cho chi nhánh xa để tiết kiệm băng thông WAN',
  'Cấu hình Exclusion List chặn tuyệt đối OU ATM và Máy chủ nghiệp vụ lõi',
  'Có phiếu Change Request phê duyệt + Phương án Rollback đã test thành công trên Lab'
];
const PKGS = {
  chrome: '# Gói PDQ Deploy: Google Chrome Enterprise (Silent MSI)\\nmsiexec.exe /i "GoogleChromeStandaloneEnterprise64.msi" /qn /norestart ALLUSERS=1\\n# Mã thoát hợp lệ trong PDQ: 0, 1641, 3010',
  precheck: '# Bước 1 (PowerShell Pre-Check) trước khi cài đặt\\n$freeGB = [math]::Round((Get-PSDrive C).Free / 1GB, 2)\\nif ($freeGB -lt 5) { Write-Error "Ổ C còn dưới 5GB ($freeGB GB)"; exit 50 }\\nif ($env:COMPUTERNAME -like "ATM*") { Write-Error "Chặn an toàn: Không deploy lên ATM!"; exit 99 }\\nWrite-Output "Pre-check OK — Free Disk: $freeGB GB"',
  rollback: '# Kịch bản Rollback tự động khi gói cài gặp lỗi\\n$app = Get-CimInstance Win32_Product | Where-Object { $_.Name -like "*TenPhanMem*" }\\nif ($app) { msiexec.exe /x $app.IdentifyingNumber /qn /norestart }\\nWrite-Output "Đã thực thi gỡ cài đặt Rollback"',
  firewall: '# Ma trận cổng Firewall cần mở (PDQ Server -> End-User Subnet)\\n- TCP 445  : SMB / Admin$ (Copy bộ cài & chạy dịch vụ PDQ Runner)\\n- TCP 135  : RPC Endpoint Mapper (WMI / PDQ Inventory Scan)\\n- ICMP     : Ping kiểm tra Online trước khi đẩy gói\\n- DNS 53   : Phân giải Hostname <-> IP chính xác (tránh đẩy nhầm máy)\\n- CHẶN     : Không mở các cổng này từ PDQ sang VLAN 20 (ATM)'
};
function renderChecks() {
  const box = document.getElementById('chkList');
  box.innerHTML = CHECKS.map((t, i) => '<label class="chk-item"><input type="checkbox" onchange="updateBar()" ' + (i < 2 ? 'checked' : '') + ' /><span>' + t + '</span></label>').join('');
  updateBar();
}
function updateBar() {
  const all = document.querySelectorAll('#chkList input[type=checkbox]');
  const done = Array.from(all).filter(c => c.checked).length;
  const pct = Math.round((done / all.length) * 100);
  document.getElementById('barFill').style.width = pct + '%';
  document.getElementById('pctLbl').textContent = done + '/' + all.length + ' (' + pct + '%)';
}
let currentCode = PKGS.chrome;
function showPkg(key, btn) {
  currentCode = PKGS[key];
  document.getElementById('codeBox').textContent = currentCode;
  document.querySelectorAll('.tbtn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}
function copyCode() {
  navigator.clipboard && navigator.clipboard.writeText(currentCode).catch(()=>{});
  alert('Đã sao chép script vào clipboard!');
}
renderChecks();
showPkg('chrome');
</script>
</body>
</html>`;
}
