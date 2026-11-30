import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cable,
  Check,
  Cloud,
  CopyPlus,
  Cpu,
  Edit2,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  Monitor,
  Play,
  Plus,
  Router,
  Save,
  Send,
  Shield,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';

const STORAGE_KEY_PT_TOPOLOGY = 'bidv_packet_tracer_topology_v1';

interface CliTabSession {
  id: string;
  label: string;
  deviceId: string;
  mode: 'cmd' | 'cisco';
  lines: string[];
  history: string[];
  historyIdx: number;
  input: string;
}

const DEFAULT_CMD_BANNER = [
  'Microsoft Windows [Version 10.0.26300.9974]',
  '(c) Microsoft Corporation. All rights reserved.',
  '',
  'Gõ "help", "ping /?", "ping 10.10.10.21 -n 4", "ipconfig /all", "arp -a", "tracert 203.162.10.1", "netstat -an" hoặc chuyển sang Cisco IOS.',
];

type DeviceKind = 'wan' | 'router' | 'firewall' | 'core-switch' | 'switch' | 'pc' | 'server' | 'atm';

interface PtDevice {
  id: string;
  name: string;
  kind: DeviceKind;
  model?: string;
  portCount?: number;
  x: number;
  y: number;
  ip: string;
  mac: string;
  vlan: string;
  status: 'online' | 'warn' | 'offline';
}

const DEVICE_MODELS: Record<DeviceKind, Array<{ model: string; label: string; defaultPorts?: number }>> = {
  switch: [
    { model: 'Cisco Catalyst 9200L-24P-4G', label: 'Cisco Catalyst 9200L (24 Cổng PoE+)', defaultPorts: 24 },
    { model: 'Cisco Catalyst 9200L-48P-4G', label: 'Cisco Catalyst 9200L (48 Cổng PoE+)', defaultPorts: 48 },
    { model: 'Cisco Catalyst 9300-24T', label: 'Cisco Catalyst 9300 (24 Cổng Data)', defaultPorts: 24 },
    { model: 'Cisco Catalyst 9300-48P', label: 'Cisco Catalyst 9300 (48 Cổng PoE+)', defaultPorts: 48 },
    { model: 'Cisco Catalyst 2960-X 24TS', label: 'Cisco Catalyst 2960-X (24 Cổng)', defaultPorts: 24 },
    { model: 'Cisco Catalyst 3850-24P', label: 'Cisco Catalyst 3850 (24 Cổng)', defaultPorts: 24 },
  ],
  'core-switch': [
    { model: 'Cisco Catalyst 9300-24T', label: 'Cisco Catalyst 9300 Core (24 Cổng 10G)', defaultPorts: 24 },
    { model: 'Cisco Catalyst 9500-24Y4C', label: 'Cisco Catalyst 9500 High-Perf Core', defaultPorts: 24 },
  ],
  router: [
    { model: 'Cisco ISR C1121-8P', label: 'Cisco ISR C1121-8P (Chi nhánh BIDV - 8 LAN, 2 WAN)', defaultPorts: 8 },
    { model: 'Cisco ISR 4331', label: 'Cisco ISR 4331 (3 WAN Gigabit)', defaultPorts: 4 },
    { model: 'Cisco 2911', label: 'Cisco 2911 Integrated Services Router', defaultPorts: 3 },
  ],
  firewall: [
    { model: 'FortiGate 200F', label: 'Fortinet FortiGate 200F (HA Cluster)', defaultPorts: 18 },
    { model: 'FortiGate 100F', label: 'Fortinet FortiGate 100F Enterprise', defaultPorts: 14 },
  ],
  pc: [
    { model: 'PC Giao dịch viên (Win 11)', label: 'Máy trạm Giao dịch viên (GDV)' },
    { model: 'PC Kiểm soát viên (Win 11)', label: 'Máy trạm Kiểm soát viên (KSV)' },
    { model: 'PC Giám đốc Chi nhánh (Win 11)', label: 'Máy trạm Ban Giám đốc' },
    { model: 'PC Kế toán / Tín dụng', label: 'Máy trạm Kế toán - Tín dụng' },
  ],
  atm: [
    { model: 'ATM Diebold Nixdorf CS 5500', label: 'ATM Diebold Nixdorf CS 5500' },
    { model: 'ATM NCR SelfServ 6684', label: 'ATM NCR SelfServ 6684' },
    { model: 'ATM Nautilus Hyosung MoniMax', label: 'ATM Nautilus Hyosung' },
    { model: 'CRM Máy nạp rút tự động', label: 'CRM CDM/CRM Nạp rút tự động' },
  ],
  server: [
    { model: 'Dell PowerEdge R750', label: 'Dell PowerEdge R750 (Core Banking Cache)' },
    { model: 'HPE ProLiant DL380 Gen10', label: 'HPE ProLiant DL380 (Chi nhánh)' },
  ],
  wan: [
    { model: 'VNPT MetroNET Leased Line', label: 'Kênh truyền Leased Line VNPT 200Mbps' },
    { model: 'Viettel OfficeWAN Backup', label: 'Kênh truyền Viettel OfficeWAN 100Mbps' },
  ],
};

interface PtLink {
  id: string;
  from: string;
  to: string;
  fromPort: string;
  toPort: string;
  speed: string;
  linkType: 'wan' | 'trunk' | 'access';
}

const INITIAL_DEVICES: PtDevice[] = [
  { id: 'wan1', name: 'VNPT Leased Line', kind: 'wan', model: 'VNPT MetroNET Leased Line', x: 110, y: 75, ip: '203.162.10.1', mac: 'ISP-WAN-01', vlan: 'WAN', status: 'online' },
  { id: 'rtr1', name: 'RTR-BIDV-01', kind: 'router', model: 'Cisco ISR C1121-8P', portCount: 8, x: 270, y: 75, ip: '10.10.0.1', mac: '00:0C:29:AA:00:01', vlan: 'MGMT', status: 'online' },
  { id: 'fw1', name: 'FW-BIDV-200F', kind: 'firewall', model: 'FortiGate 200F', portCount: 18, x: 430, y: 75, ip: '10.10.0.2', mac: '00:09:0F:BB:00:02', vlan: 'SEC-HA', status: 'online' },
  { id: 'core1', name: 'SW-CORE-01', kind: 'core-switch', model: 'Cisco Catalyst 9300-24T', portCount: 24, x: 590, y: 75, ip: '10.10.1.1', mac: '68:CA:E4:CC:00:01', vlan: 'Trunk', status: 'online' },
  { id: 'sw1', name: 'SW-ACC-T1', kind: 'switch', model: 'Cisco Catalyst 9200L-24P-4G', portCount: 24, x: 380, y: 215, ip: '10.10.1.11', mac: '68:CA:E4:DD:00:11', vlan: 'VLAN 10/20/30', status: 'online' },
  { id: 'pc1', name: 'PC-GDV-01', kind: 'pc', model: 'PC Giao dịch viên (Win 11)', x: 120, y: 365, ip: '10.10.10.21', mac: '00:1A:2B:3C:4D:05', vlan: 'VLAN 10', status: 'online' },
  { id: 'pc2', name: 'PC-GDV-02', kind: 'pc', model: 'PC Giao dịch viên (Win 11)', x: 290, y: 365, ip: '10.10.10.22', mac: '00:1A:2B:3C:4D:06', vlan: 'VLAN 10', status: 'online' },
  { id: 'atm1', name: 'ATM-CN01-01', kind: 'atm', model: 'ATM Diebold Nixdorf CS 5500', x: 470, y: 365, ip: '10.10.20.11', mac: 'D4:BE:D9:88:11:14', vlan: 'VLAN 20 (ATM)', status: 'online' },
  { id: 'srv1', name: 'SRV-FILE-01', kind: 'server', model: 'Dell PowerEdge R750', x: 640, y: 365, ip: '10.10.30.10', mac: '90:B1:1C:44:22:02', vlan: 'VLAN 30', status: 'online' },
];

const INITIAL_LINKS: PtLink[] = [
  { id: 'l1', from: 'wan1', to: 'rtr1', fromPort: 'ISP-GE0', toPort: 'Gi0/0/0', speed: '200Mbps', linkType: 'wan' },
  { id: 'l2', from: 'rtr1', to: 'fw1', fromPort: 'Gi0/0/1', toPort: 'Port1', speed: '1Gbps', linkType: 'trunk' },
  { id: 'l3', from: 'fw1', to: 'core1', fromPort: 'Port2', toPort: 'Te1/0/1', speed: '10Gbps', linkType: 'trunk' },
  { id: 'l4', from: 'core1', to: 'sw1', fromPort: 'Te1/0/2', toPort: 'Gi1/0/24', speed: '10Gbps', linkType: 'trunk' },
  { id: 'l5', from: 'sw1', to: 'pc1', fromPort: 'Gi1/0/5', toPort: 'NIC0', speed: '1Gbps', linkType: 'access' },
  { id: 'l6', from: 'sw1', to: 'pc2', fromPort: 'Gi1/0/6', toPort: 'NIC0', speed: '1Gbps', linkType: 'access' },
  { id: 'l7', from: 'sw1', to: 'atm1', fromPort: 'Gi1/0/14', toPort: 'ETH0', speed: '100Mbps', linkType: 'access' },
  { id: 'l8', from: 'sw1', to: 'srv1', fromPort: 'Gi1/0/2', toPort: 'NIC1', speed: '1Gbps', linkType: 'access' },
];

function renderDeviceIcon(kind: DeviceKind) {
  switch (kind) {
    case 'wan':
      return <Cloud className="h-5 w-5 text-sky-600" />;
    case 'router':
      return <Router className="h-5 w-5 text-[#006B68]" />;
    case 'firewall':
      return <Shield className="h-5 w-5 text-rose-600" />;
    case 'core-switch':
    case 'switch':
      return <Cpu className="h-5 w-5 text-emerald-700" />;
    case 'server':
      return <HardDrive className="h-5 w-5 text-indigo-700" />;
    case 'atm':
      return <Monitor className="h-5 w-5 text-amber-600" />;
    default:
      return <Monitor className="h-5 w-5 text-[#005B58]" />;
  }
}

function loadSavedTopology(): { devices: PtDevice[]; links: PtLink[] } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PT_TOPOLOGY);
    if (!raw) {
      return {
        devices: INITIAL_DEVICES.map((d) => ({ ...d })),
        links: INITIAL_LINKS.map((l) => ({ ...l })),
      };
    }
    const parsed = JSON.parse(raw) as {
      devices?: PtDevice[];
      links?: PtLink[];
    };
    if (Array.isArray(parsed.devices) && parsed.devices.length > 0) {
      return {
        devices: parsed.devices,
        links: Array.isArray(parsed.links) ? parsed.links : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    devices: INITIAL_DEVICES.map((d) => ({ ...d })),
    links: INITIAL_LINKS.map((l) => ({ ...l })),
  };
}

export const PacketTracerTab: React.FC = () => {
  const addTaskAttachments = useOfficeStore((s) => s.addTaskAttachments);
  const setTaskInput = useOfficeStore((s) => s.setTaskInput);

  const initialTopo = useMemo(() => loadSavedTopology(), []);
  const [devices, setDevices] = useState<PtDevice[]>(initialTopo.devices);
  const [links, setLinks] = useState<PtLink[]>(initialTopo.links);
  const [selectedId, setSelectedId] = useState<string>(
    initialTopo.devices.find((d) => d.id === 'pc1')?.id ||
      initialTopo.devices[0]?.id ||
      'pc1'
  );
  const [ptNotice, setPtNotice] = useState<string | null>(null);
  const openFileRef = useRef<HTMLInputElement>(null);

  const flashNotice = (msg: string) => {
    setPtNotice(msg);
    window.setTimeout(() => {
      setPtNotice((curr) => (curr === msg ? null : curr));
    }, 3400);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_PT_TOPOLOGY,
        JSON.stringify({ devices, links })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [devices, links]);
  const [cableMode, setCableMode] = useState(false);
  const [cableSourceId, setCableSourceId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [pingAnim, setPingAnim] = useState<{ from: PtDevice; to: PtDevice } | null>(null);
  const [panelTab, setPanelTab] = useState<'inspect' | 'cli'>('inspect');
  const [cliTabs, setCliTabs] = useState<CliTabSession[]>([
    {
      id: 'cli-tab-1',
      label: 'CMD #1',
      deviceId: 'pc1',
      mode: 'cmd',
      lines: DEFAULT_CMD_BANNER,
      history: [],
      historyIdx: -1,
      input: '',
    },
  ]);
  const [activeCliTabId, setActiveCliTabId] = useState<string>('cli-tab-1');
  const cliTabCounterRef = useRef<number>(2);
  const [sentNotice, setSentNotice] = useState(false);

  const activeCliTab = useMemo(
    () => cliTabs.find((t) => t.id === activeCliTabId) ?? cliTabs[0],
    [cliTabs, activeCliTabId]
  );

  const updateActiveCliTab = (
    updater: (tab: CliTabSession) => CliTabSession
  ) => {
    setCliTabs((prev) =>
      prev.map((t) => (t.id === activeCliTab.id ? updater(t) : t))
    );
  };

  const handleAddCliTab = (duplicateCurrent = false) => {
    const seq = cliTabCounterRef.current;
    cliTabCounterRef.current += 1;
    const newId = `cli-tab-${Date.now()}-${seq}`;
    const dev = selectedDevice ?? devices[0];
    const mode: 'cmd' | 'cisco' = duplicateCurrent
      ? activeCliTab.mode
      : dev?.kind === 'switch' || dev?.kind === 'core-switch' || dev?.kind === 'router'
      ? 'cisco'
      : 'cmd';
    const newTab: CliTabSession = duplicateCurrent
      ? {
          ...activeCliTab,
          id: newId,
          label: `${mode === 'cmd' ? 'CMD' : 'IOS'} #${seq}`,
          input: '',
          historyIdx: -1,
        }
      : {
          id: newId,
          label: `${mode === 'cmd' ? 'CMD' : 'IOS'} #${seq}`,
          deviceId: dev?.id || 'pc1',
          mode,
          lines:
            mode === 'cmd'
              ? [
                  'Microsoft Windows [Version 10.0.26300.9974]',
                  '(c) Microsoft Corporation. All rights reserved.',
                  `[Tab mới kết nối tới ${dev?.name || 'PC-GDV-01'} (${dev?.ip || '10.10.10.21'})]`,
                ]
              : [
                  `Cisco IOS XE Software — ${dev?.name || 'SW-ACC-T1'} (${dev?.ip || '10.10.1.11'})`,
                  'Gõ "show mac address-table", "show ip arp", "show int status", "ping <ip>".',
                ],
          history: [],
          historyIdx: -1,
          input: '',
        };
    setCliTabs((prev) => [...prev, newTab]);
    setActiveCliTabId(newId);
    setPanelTab('cli');
  };

  const handleCloseCliTab = (tabId: string) => {
    if (cliTabs.length <= 1) return;
    const remaining = cliTabs.filter((t) => t.id !== tabId);
    setCliTabs(remaining);
    if (activeCliTabId === tabId) {
      setActiveCliTabId(remaining[remaining.length - 1].id);
    }
  };

  const canvasRef = useRef<HTMLDivElement>(null);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) ?? devices[0],
    [devices, selectedId]
  );

  const connectedLinks = useMemo(
    () =>
      links.filter(
        (l) => l.from === selectedDevice?.id || l.to === selectedDevice?.id
      ),
    [links, selectedDevice]
  );

  // Switch đang được theo dõi trên mặt trước (ưu tiên thiết bị đang chọn hoặc Switch kết nối trực tiếp)
  const activeSwitch = useMemo(() => {
    if (selectedDevice && (selectedDevice.kind === 'switch' || selectedDevice.kind === 'core-switch')) {
      return selectedDevice;
    }
    if (selectedDevice) {
      const conn = links.find((l) => l.from === selectedDevice.id || l.to === selectedDevice.id);
      if (conn) {
        const peerId = conn.from === selectedDevice.id ? conn.to : conn.from;
        const peer = devices.find((d) => d.id === peerId);
        if (peer && (peer.kind === 'switch' || peer.kind === 'core-switch')) {
          return peer;
        }
      }
    }
    return devices.find((d) => d.kind === 'switch') || devices.find((d) => d.kind === 'core-switch') || devices[0];
  }, [devices, links, selectedDevice]);

  const activeSwitchPortCount = activeSwitch?.portCount || (activeSwitch?.model?.includes('48') ? 48 : 24);

  // Ánh xạ từng cổng Switch (1 .. 24 hoặc 48) sang thiết bị và liên kết
  const switchPortMap = useMemo(() => {
    const map = new Map<number, { device: PtDevice; link: PtLink; portStr: string }>();
    if (!activeSwitch) return map;
    links.forEach((l) => {
      if (l.from !== activeSwitch.id && l.to !== activeSwitch.id) return;
      const isFromSwitch = l.from === activeSwitch.id;
      const switchPort = isFromSwitch ? l.fromPort : l.toPort;
      const peerId = isFromSwitch ? l.to : l.from;
      const peerDev = devices.find((d) => d.id === peerId);
      if (!peerDev) return;
      const m = switchPort.match(/(\d+)$/);
      if (m) {
        map.set(Number(m[1]), { device: peerDev, link: l, portStr: switchPort });
      }
    });
    return map;
  }, [devices, links, activeSwitch]);

  // Trạng thái chỉnh sửa cổng trực tiếp trên dây cáp (trên sơ đồ)
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editingPortInput, setEditingPortInput] = useState<string>('');

  // Mở popup sửa cổng cáp
  const startEditLinkOnCanvas = (l: PtLink) => {
    const devFrom = devices.find((d) => d.id === l.from);
    const devTo = devices.find((d) => d.id === l.to);
    const isFromNet = devFrom?.kind === 'switch' || devFrom?.kind === 'core-switch' || devFrom?.kind === 'router';
    const isToNet = devTo?.kind === 'switch' || devTo?.kind === 'core-switch' || devTo?.kind === 'router';
    const currentPort = isFromNet && !isToNet ? l.fromPort : isToNet && !isFromNet ? l.toPort : l.fromPort;
    setEditingLinkId(l.id);
    setEditingPortInput(currentPort);
  };

  // Áp dụng đổi cổng cáp (cập nhật đúng phía thiết bị Switch/Router)
  const applyLinkPortChange = (linkId: string, newPortStr: string) => {
    const cleanPort = newPortStr.trim();
    if (!cleanPort) return;
    setLinks((prev) =>
      prev.map((l) => {
        if (l.id !== linkId) return l;
        const devFrom = devices.find((d) => d.id === l.from);
        const devTo = devices.find((d) => d.id === l.to);
        const isFromNet = devFrom?.kind === 'switch' || devFrom?.kind === 'core-switch' || devFrom?.kind === 'router';
        const isToNet = devTo?.kind === 'switch' || devTo?.kind === 'core-switch' || devTo?.kind === 'router';

        if (isFromNet && !isToNet) {
          return { ...l, fromPort: cleanPort };
        } else if (isToNet && !isFromNet) {
          return { ...l, toPort: cleanPort };
        } else {
          return { ...l, fromPort: cleanPort };
        }
      })
    );
    setEditingLinkId(null);
    flashNotice(`✓ Đã đổi cổng đấu nối thành ${cleanPort}`);
  };

  // Cập nhật trường bất kỳ của một đường cáp
  const updateLinkField = (
    linkId: string,
    field: keyof PtLink,
    value: string
  ) => {
    setLinks((prev) =>
      prev.map((l) => (l.id === linkId ? { ...l, [field]: value } : l))
    );
  };

  // Xóa 1 đường cáp
  const handleRemoveLink = (linkId: string) => {
    setLinks((prev) => prev.filter((l) => l.id !== linkId));
    setEditingLinkId(null);
    flashNotice('✓ Đã gỡ dây cáp nối');
  };

  // Click vào cổng trên mặt trước Switch (24 hoặc 48 cổng)
  const handleFaceplatePortClick = (portNum: number) => {
    if (!activeSwitch) return;
    const targetPortStr = `Gi1/0/${portNum}`;

    // Nếu đang chọn một thiết bị đầu cuối (PC, ATM, Server) khác với Switch:
    if (selectedDevice && selectedDevice.id !== activeSwitch.id) {
      const existingLink = links.find(
        (l) =>
          (l.from === selectedDevice.id && l.to === activeSwitch.id) ||
          (l.to === selectedDevice.id && l.from === activeSwitch.id)
      );

      if (existingLink) {
        const isFromSwitch = existingLink.from === activeSwitch.id;
        setLinks((prev) =>
          prev.map((l) =>
            l.id === existingLink.id
              ? isFromSwitch
                ? { ...l, fromPort: targetPortStr }
                : { ...l, toPort: targetPortStr }
              : l
          )
        );
        flashNotice(`✓ Đã đổi cổng nối ${selectedDevice.name} sang ${targetPortStr} trên ${activeSwitch.name}`);
      } else {
        const newLink: PtLink = {
          id: `l-${Date.now()}`,
          from: activeSwitch.id,
          to: selectedDevice.id,
          fromPort: targetPortStr,
          toPort: 'NIC0',
          speed: '1Gbps',
          linkType: 'access',
        };
        setLinks((prev) => [...prev, newLink]);
        flashNotice(`✓ Đã cắm ${selectedDevice.name} vào cổng ${targetPortStr} trên ${activeSwitch.name}`);
      }
      return;
    }

    // Nếu bấm vào cổng đã có thiết bị: chuyển sang chọn thiết bị đó
    const entry = switchPortMap.get(portNum);
    if (entry) {
      setSelectedId(entry.device.id);
      flashNotice(`Đang chọn: ${entry.device.name} (cổng ${entry.portStr})`);
    }
  };

  // 1-Click cắm máy đang chọn vào cổng trống đầu tiên của Switch
  const handleConnectSelectedToSwitch = () => {
    if (!selectedDevice || !activeSwitch || selectedDevice.id === activeSwitch.id) return;
    const usedPorts = new Set(switchPortMap.keys());
    let freePort = 1;
    for (let p = 1; p <= activeSwitchPortCount; p += 1) {
      if (!usedPorts.has(p) && p !== 23 && p !== 24 && p !== 47 && p !== 48) {
        freePort = p;
        break;
      }
    }
    const targetPortStr = `Gi1/0/${freePort}`;
    const newLink: PtLink = {
      id: `l-${Date.now()}`,
      from: activeSwitch.id,
      to: selectedDevice.id,
      fromPort: targetPortStr,
      toPort: 'NIC0',
      speed: '1Gbps',
      linkType: 'access',
    };
    setLinks((prev) => [...prev, newLink]);
    flashNotice(`✓ Đã cắm ${selectedDevice.name} vào cổng ${targetPortStr} trên ${activeSwitch.name}`);
  };

  // Đổi cấu hình số cổng (24P / 48P) cho Switch
  const handleToggleSwitchPortCount = (switchId: string, count: 24 | 48) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === switchId
          ? {
              ...d,
              portCount: count,
              model: count === 48 ? 'Cisco Catalyst 9300-48P' : 'Cisco Catalyst 9200L-24P-4G',
            }
          : d
      )
    );
    flashNotice(`✓ Đã chuyển ${activeSwitch?.name} sang ${count} Cổng (${count === 48 ? 'Catalyst 9300-48P' : 'Catalyst 9200-24P'})`);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(48, Math.min(rect.width - 48, e.clientX - rect.left));
    const y = Math.max(36, Math.min(rect.height - 36, e.clientY - rect.top));
    setDevices((prev) =>
      prev.map((d) => (d.id === draggingId ? { ...d, x, y } : d))
    );
  };

  const handleDeviceClick = (dev: PtDevice) => {
    if (cableMode) {
      if (!cableSourceId) {
        setCableSourceId(dev.id);
      } else if (cableSourceId !== dev.id) {
        const devA = devices.find((d) => d.id === cableSourceId);
        const devB = dev;
        const isANet = devA?.kind === 'switch' || devA?.kind === 'core-switch' || devA?.kind === 'router';
        const isBNet = devB?.kind === 'switch' || devB?.kind === 'core-switch' || devB?.kind === 'router';

        // Tìm cổng trống tiếp theo
        const usedPorts = new Set(switchPortMap.keys());
        let freePort = 1;
        for (let p = 1; p <= (activeSwitchPortCount || 24); p += 1) {
          if (!usedPorts.has(p) && p !== 23 && p !== 24 && p !== 47 && p !== 48) {
            freePort = p;
            break;
          }
        }

        const newLink: PtLink = {
          id: `l-${Date.now()}`,
          from: isBNet && !isANet ? devB.id : cableSourceId,
          to: isBNet && !isANet ? cableSourceId : devB.id,
          fromPort: `Gi1/0/${freePort}`,
          toPort: 'NIC0',
          speed: '1Gbps',
          linkType: isANet && isBNet ? 'trunk' : 'access',
        };
        setLinks((prev) => [...prev, newLink]);
        setCableSourceId(null);
        setCableMode(false);
        flashNotice(`✓ Đã nối cáp giữa ${devA?.name} và ${devB.name} (cổng Gi1/0/${freePort})`);
      }
      return;
    }
    setSelectedId(dev.id);
  };

  // Thêm thiết bị mới (PC, ATM, Switch 9200-24, Switch 9300-48, Router 1121)
  const handleAddDeviceWithModel = (
    kind: DeviceKind,
    customName?: string,
    modelName?: string,
    portCount?: number
  ) => {
    const idx = devices.length + 1;
    let prefix = 'DEV';
    let defaultModel = modelName;
    let defaultPorts = portCount;
    let vlan = 'VLAN 10';

    if (kind === 'pc') {
      prefix = 'PC-NEW';
      defaultModel = defaultModel || 'PC Giao dịch viên (Win 11)';
    } else if (kind === 'atm') {
      prefix = 'ATM-NEW';
      defaultModel = defaultModel || 'ATM Diebold Nixdorf CS 5500';
      vlan = 'VLAN 20 (ATM)';
    } else if (kind === 'switch') {
      prefix = defaultPorts === 48 ? 'SW-9300' : 'SW-9200';
      defaultModel = defaultModel || (defaultPorts === 48 ? 'Cisco Catalyst 9300-48P' : 'Cisco Catalyst 9200L-24P-4G');
      defaultPorts = defaultPorts || 24;
      vlan = 'Trunk / Access';
    } else if (kind === 'router') {
      prefix = 'RTR-1121';
      defaultModel = defaultModel || 'Cisco ISR C1121-8P';
      defaultPorts = defaultPorts || 8;
      vlan = 'MGMT / WAN';
    }

    const newDev: PtDevice = {
      id: `${kind}-${Date.now()}`,
      name: customName || `${prefix}-${String(idx).padStart(2, '0')}`,
      kind,
      model: defaultModel,
      portCount: defaultPorts,
      x: 140 + ((idx * 95) % 520),
      y: kind === 'pc' || kind === 'atm' ? 360 : kind === 'router' ? 75 : 210,
      ip: `10.10.${kind === 'atm' ? 20 : kind === 'router' ? 0 : 10}.${30 + idx}`,
      mac: `00:1A:2B:99:${String(idx).padStart(2, '0')}:${String(idx + 10).padStart(2, '0')}`,
      vlan,
      status: 'online',
    };
    setDevices((prev) => [...prev, newDev]);
    setSelectedId(newDev.id);
    flashNotice(`✓ Đã thêm ${newDev.name} (${newDev.model || kind})`);
  };

  const handleAutoArrange = () => {
    const width = Math.max(680, canvasRef.current?.clientWidth || 780);
    const tierOrder: Record<DeviceKind, number> = {
      wan: 0,
      router: 1,
      firewall: 2,
      'core-switch': 3,
      switch: 4,
      pc: 5,
      atm: 6,
      server: 7,
    };

    const topTier = devices
      .filter((d) =>
        d.kind === 'wan' ||
        d.kind === 'router' ||
        d.kind === 'firewall' ||
        d.kind === 'core-switch'
      )
      .sort((a, b) => tierOrder[a.kind] - tierOrder[b.kind]);

    const midTier = devices.filter((d) => d.kind === 'switch');
    const bottomTier = devices
      .filter((d) => d.kind === 'pc' || d.kind === 'atm' || d.kind === 'server')
      .sort((a, b) => tierOrder[a.kind] - tierOrder[b.kind]);

    const posMap = new Map<string, { x: number; y: number }>();

    const placeRow = (items: PtDevice[], y: number, maxSpacing = 170) => {
      if (items.length === 0) return;
      const usableW = Math.max(300, width - 140);
      const step =
        items.length === 1
          ? 0
          : Math.min(maxSpacing, usableW / (items.length - 1));
      const totalSpan = step * (items.length - 1);
      const startX = width / 2 - totalSpan / 2;
      items.forEach((dev, idx) => {
        posMap.set(dev.id, {
          x: Math.round(startX + idx * step),
          y,
        });
      });
    };

    placeRow(topTier, 72, 165);
    placeRow(midTier, 210, 185);
    if (bottomTier.length <= 6) {
      placeRow(bottomTier, 355, 160);
    } else {
      const half = Math.ceil(bottomTier.length / 2);
      placeRow(bottomTier.slice(0, half), 330, 145);
      placeRow(bottomTier.slice(half), 430, 145);
    }

    setDevices((prev) =>
      prev.map((d) => {
        const nextPos = posMap.get(d.id);
        return nextPos ? { ...d, x: nextPos.x, y: nextPos.y } : d;
      })
    );
  };

  const handleResetLayout = () => {
    setCableMode(false);
    setCableSourceId(null);
    handleAutoArrange();
    flashNotice(
      `✓ Đã Reset Layout gọn gàng cho toàn bộ ${devices.length} thiết bị (giữ nguyên mọi PC/ATM/Switch đã thêm)!`
    );
  };

  const handleSaveTopologyFile = () => {
    const payload = {
      format: 'bidv-packet-tracer-v1',
      savedAt: new Date().toLocaleString('vi-VN'),
      devices,
      links,
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `bidv_topology_${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice(
      `💾 Đã lưu sơ đồ (${devices.length} thiết bị, ${links.length} dây nối) ra tệp bidv_topology_${dateStamp}.json`
    );
  };

  const handleOpenTopologyFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as {
        devices?: PtDevice[];
        links?: PtLink[];
      };
      if (!Array.isArray(parsed.devices) || parsed.devices.length === 0) {
        throw new Error('File JSON không chứa danh sách thiết bị (devices) hợp lệ.');
      }
      setDevices(parsed.devices);
      setLinks(Array.isArray(parsed.links) ? parsed.links : []);
      setSelectedId(parsed.devices[0].id);
      setCableMode(false);
      setCableSourceId(null);
      flashNotice(
        `📂 Đã nạp sơ đồ "${file.name}" (${parsed.devices.length} thiết bị, ${(parsed.links ?? []).length} dây nối)!`
      );
    } catch (err) {
      flashNotice(
        `⚠️ Không thể mở tệp "${file.name}": ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  };

  const handleUpdateSelectedDeviceField = (
    field: 'name' | 'ip' | 'mac' | 'vlan',
    value: string
  ) => {
    if (!selectedDevice) return;
    setDevices((prev) =>
      prev.map((d) =>
        d.id === selectedDevice.id ? { ...d, [field]: value } : d
      )
    );
  };

  const handleSimulatePing = () => {
    const src = selectedDevice;
    const dst = devices.find((d) => d.kind === 'wan') ?? devices[0];
    if (!src || !dst || src.id === dst.id) return;
    setPingAnim({ from: src, to: dst });
    updateActiveCliTab((tab) => ({
      ...tab,
      lines: [
        ...tab.lines.slice(-40),
        `${src.name}# ping ${dst.ip}`,
        `Sending 4 ICMP Echos to ${dst.ip} (${dst.name}): !!!!`,
        `Success rate is 100 percent (4/4), round-trip min/avg/max = 4/6/9 ms`,
      ],
    }));
    window.setTimeout(() => setPingAnim(null), 1800);
  };

  const cliTargetDevice = useMemo(
    () =>
      devices.find((d) => d.id === activeCliTab.deviceId) ??
      selectedDevice ??
      devices[0],
    [devices, activeCliTab.deviceId, selectedDevice]
  );

  const executeCliCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    const cliMode = activeCliTab.mode;
    const hostDev = cliTargetDevice;
    const lower = cmd.toLowerCase();
    const promptPrefix =
      cliMode === 'cmd'
        ? `C:\\Users\\${hostDev?.name || 'msi'}>`
        : `${hostDev?.name || 'SW-ACC-T1'}#`;
    const out: string[] = [`${promptPrefix} ${cmd}`];

    if (lower === 'clear' || lower === 'cls') {
      updateActiveCliTab((tab) => ({
        ...tab,
        history: [cmd, ...tab.history.slice(0, 29)],
        historyIdx: -1,
        lines:
          cliMode === 'cmd'
            ? [
                'Microsoft Windows [Version 10.0.26300.9974]',
                '(c) Microsoft Corporation. All rights reserved.',
              ]
            : [],
      }));
      return;
    }

    if (lower === 'help') {
      out.push(
        '=== Lệnh Windows CMD & Cisco CLI hỗ trợ (Chế độ Chỉ đọc) ===',
        '  ping /?                 — Xem toàn bộ tham số lệnh ping Windows',
        '  ping <IP> [-n 4] [-a]   — Ping thiết bị trên sơ đồ (kèm thống kê)',
        '  ipconfig [/all]         — Xem IP, MAC, Subnet, Gateway máy đang chọn',
        '  arp -a                  — Bảng ánh xạ IP <-> MAC toàn chi nhánh',
        '  tracert <IP>            — Dò tuyến đường qua Switch → FW → Router → WAN',
        '  nslookup <host/IP>      — Phân giải tên miền / hostname nội bộ',
        '  netstat -an             — Xem cổng kết nối TCP/UDP đang mở',
        '  route print             — Xem bảng định tuyến chi nhánh',
        '  show mac address-table  — Bảng MAC theo từng Port Switch (Cisco IOS)',
        '  show int status         — Trạng thái cổng Switch 24-Port (Cisco IOS)',
        '  cls / clear             — Xóa màn hình terminal'
      );
    } else if (lower === 'help ping') {
      out.push('This command is not supported by the help utility.  Try "ping /?".');
    } else if (lower === 'ping /?' || lower === 'ping -h') {
      out.push(
        '',
        'Usage: ping [-t] [-a] [-n count] [-l size] [-f] [-i TTL] [-v TOS]',
        '            [-r count] [-s count] [[-j host-list] | [-k host-list]]',
        '            [-w timeout] [-R] [-S srcaddr] [-c compartment] [-p]',
        '            [-4] [-6] target_name',
        '',
        'Options:',
        '    -t             Ping the specified host until stopped.',
        '    -a             Resolve addresses to hostnames.',
        '    -n count       Number of echo requests to send.',
        '    -l size        Send buffer size.',
        '    -f             Set Don\'t Fragment flag in packet (IPv4-only).',
        '    -i TTL         Time To Live.',
        '    -w timeout     Timeout in milliseconds to wait for each reply.',
        '    -4 / -6        Force using IPv4 / IPv6.'
      );
    } else if (lower.startsWith('ping')) {
      const parts = cmd.split(/\s+/);
      const countIdx = parts.findIndex((p) => p.toLowerCase() === '-n');
      const count =
        countIdx >= 0 && parts[countIdx + 1]
          ? Math.max(1, Math.min(8, Number(parts[countIdx + 1]) || 4))
          : 4;
      const sizeIdx = parts.findIndex((p) => p.toLowerCase() === '-l');
      const bytes =
        sizeIdx >= 0 && parts[sizeIdx + 1]
          ? Math.max(32, Math.min(65500, Number(parts[sizeIdx + 1]) || 32))
          : 32;
      const targetToken =
        parts
          .slice(1)
          .find(
            (p, idx) =>
              !p.startsWith('-') &&
              parts[idx]?.toLowerCase() !== '-n' &&
              parts[idx]?.toLowerCase() !== '-l'
          ) || '10.10.0.1';
      const found = devices.find(
        (d) =>
          d.ip === targetToken ||
          d.name.toLowerCase() === targetToken.toLowerCase()
      );
      if (found) {
        out.push(
          '',
          `Pinging ${found.name} [${found.ip}] with ${bytes} bytes of data:`
        );
        for (let i = 0; i < count; i += 1) {
          out.push(
            `Reply from ${found.ip}: bytes=${bytes} time=${2 + (i % 4)}ms TTL=64`
          );
        }
        out.push(
          '',
          `Ping statistics for ${found.ip}:`,
          `    Packets: Sent = ${count}, Received = ${count}, Lost = 0 (0% loss),`,
          `Approximate round trip times in milli-seconds:`,
          `    Minimum = 2ms, Maximum = 5ms, Average = 3ms`
        );
      } else {
        out.push(
          '',
          `Pinging ${targetToken} with ${bytes} bytes of data:`,
          'Request timed out.',
          'Request timed out.',
          `Ping statistics for ${targetToken}: Sent = 2, Received = 0, Lost = 2 (100% loss)`
        );
      }
    } else if (lower.startsWith('ipconfig')) {
      const dev = hostDev ?? devices[0];
      const isAll = lower.includes('/all');
      out.push(
        '',
        'Windows IP Configuration',
        '',
        `   Host Name . . . . . . . . . . . . : ${dev.name}`,
        `   Ethernet adapter BIDV-LAN (${dev.vlan}):`,
        isAll ? `   Physical Address. . . . . . . . . : ${dev.mac}` : '',
        `   IPv4 Address. . . . . . . . . . . : ${dev.ip}`,
        '   Subnet Mask . . . . . . . . . . . : 255.255.255.0',
        '   Default Gateway . . . . . . . . . : 10.10.0.1',
        isAll ? '   DNS Servers . . . . . . . . . . . : 10.10.30.10 (BIDV-DNS)' : ''
      );
    } else if (lower.startsWith('arp') || lower.includes('show ip arp')) {
      out.push('', 'Interface: 10.10.10.1 --- 0x4');
      out.push('  Internet Address      Physical Address      Type        Device');
      devices
        .filter((d) => d.kind !== 'wan')
        .forEach((d) => {
          out.push(
            `  ${d.ip.padEnd(22)}${d.mac.padEnd(22)}dynamic     ${d.name} (${d.vlan})`
          );
        });
    } else if (lower.startsWith('tracert')) {
      const target = cmd.split(/\s+/)[1] || '203.162.10.1';
      out.push(
        '',
        `Tracing route to ${target} over a maximum of 30 hops:`,
        '  1    <1 ms    <1 ms    <1 ms  SW-ACC-T1 [10.10.1.11]',
        '  2     1 ms     1 ms     1 ms  SW-CORE-01 [10.10.1.1]',
        '  3     2 ms     2 ms     2 ms  FW-BIDV-200F [10.10.0.2]',
        '  4     3 ms     3 ms     4 ms  RTR-BIDV-01 [10.10.0.1]',
        `  5     6 ms     6 ms     7 ms  VNPT-LL-GW [${target}]`,
        'Trace complete.'
      );
    } else if (lower.startsWith('nslookup')) {
      const q = cmd.split(/\s+/)[1] || 'PC-GDV-01';
      const found = devices.find(
        (d) => d.name.toLowerCase() === q.toLowerCase() || d.ip === q
      );
      out.push(
        'Server:  dns.bidv.local',
        'Address:  10.10.30.10',
        found
          ? `Name:    ${found.name}.bidv.local\nAddress: ${found.ip} (MAC: ${found.mac})`
          : `*** dns.bidv.local can't find ${q}: Non-existent domain`
      );
    } else if (lower.startsWith('netstat')) {
      out.push(
        'Active Connections',
        '  Proto  Local Address          Foreign Address        State',
        `  TCP    ${hostDev?.ip || '10.10.10.21'}:445    0.0.0.0:0              LISTENING (SMB/PDQ)`,
        `  TCP    ${hostDev?.ip || '10.10.10.21'}:5900   0.0.0.0:0              LISTENING (VNC-RO)`,
        `  TCP    ${hostDev?.ip || '10.10.10.21'}:51204  10.10.30.10:443        ESTABLISHED`
      );
    } else if (lower.startsWith('route')) {
      out.push(
        'IPv4 Route Table',
        'Network Destination   Netmask          Gateway       Interface',
        '          0.0.0.0          0.0.0.0        10.10.0.1   10.10.10.21',
        '       10.10.10.0    255.255.255.0          On-link   10.10.10.21',
        '       10.10.20.0    255.255.255.0        10.10.0.2   ATM-Isolated'
      );
    } else if (lower === 'hostname') {
      out.push(hostDev?.name || 'PC-GDV-01');
    } else if (lower.includes('mac')) {
      out.push('Vlan    Mac Address       Type        Ports       Device');
      out.push('----    -----------       --------    -----       ------');
      switchPortMap.forEach(({ device, link }, portNum) => {
        out.push(
          `${device.vlan.slice(0, 7).padEnd(8)}${device.mac.padEnd(18)}DYNAMIC     Gi1/0/${String(portNum).padEnd(6)}${device.name} (${link.speed})`
        );
      });
    } else if (lower.includes('int')) {
      out.push('Port       Name             Status       Vlan       Speed');
      switchPortMap.forEach(({ device, link }, portNum) => {
        out.push(
          `Gi1/0/${String(portNum).padEnd(5)}${device.name.padEnd(17)}connected    ${device.vlan.slice(0, 10).padEnd(11)}${link.speed}`
        );
      });
    } else {
      out.push(
        `'${cmd}' is not recognized as an internal or external command. Gõ "help" hoặc "ping /?".`
      );
    }
    updateActiveCliTab((tab) => ({
      ...tab,
      history: [cmd, ...tab.history.slice(0, 29)],
      historyIdx: -1,
      lines: [...tab.lines.slice(-70), ...out.filter(Boolean)],
    }));
  };

  const handleRunCli = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = activeCliTab.input.trim();
    if (!cmd) return;
    updateActiveCliTab((tab) => ({ ...tab, input: '' }));
    executeCliCommand(cmd);
  };

  const handleSendTopologyToAI = () => {
    const jsonPayload = JSON.stringify(
      {
        source: 'Cisco Packet Tracer Mini (BIDV AI Command Office)',
        exportedAt: new Date().toLocaleString('vi-VN'),
        devices,
        links,
      },
      null,
      2
    );
    addTaskAttachments([
      {
        id: `pt-${Date.now()}`,
        name: 'packet_tracer_topology.json',
        mimeType: 'application/json',
        size: jsonPayload.length,
        kind: 'text',
        textContent: jsonPayload,
      },
    ]);
    setTaskInput(
      'Phân tích sơ đồ mạng từ packet_tracer_topology.json đính kèm: kiểm tra ánh xạ Switch Port <-> MAC <-> IP, đánh giá an toàn phân vùng ATM và xuất báo cáo + giao diện sơ đồ.'
    );
    setSentNotice(true);
    window.setTimeout(() => setSentNotice(false), 2600);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#F2F8F7] text-[#0F2F2E]">
      {/* Top Packet Tracer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE4E2] bg-white px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[#006B68] px-2 py-0.5 text-[11px] font-black text-[#FFC62F]">
            CISCO PACKET TRACER MINI
          </span>
          <span className="hidden xl:inline text-[11px] text-slate-500">
            Kéo-thả thiết bị • Nối cáp Switch Port • Giả lập Cisco CLI &amp; Ping
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleAddDeviceWithModel('pc')}
            className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-[#F7FBFB] px-2 py-1 text-[10.5px] font-bold text-[#005B58] hover:bg-[#E6F4F3]"
            title="Thêm máy trạm PC giao dịch viên"
          >
            <Plus className="h-3 w-3" />
            <span>PC</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddDeviceWithModel('atm')}
            className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[10.5px] font-bold text-amber-800 hover:bg-amber-100"
            title="Thêm máy ATM/CRM BIDV"
          >
            <Plus className="h-3 w-3" />
            <span>ATM</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddDeviceWithModel('switch', undefined, 'Cisco Catalyst 9200L-24P-4G', 24)}
            className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-[#F7FBFB] px-2 py-1 text-[10.5px] font-bold text-[#005B58] hover:bg-[#E6F4F3]"
            title="Thêm Switch Cisco Catalyst 9200L (24 Cổng PoE+)"
          >
            <Plus className="h-3 w-3" />
            <span>SW 9200 (24P)</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddDeviceWithModel('switch', undefined, 'Cisco Catalyst 9300-48P', 48)}
            className="flex items-center gap-1 rounded-md border border-teal-300 bg-teal-50 px-2 py-1 text-[10.5px] font-bold text-teal-800 hover:bg-teal-100"
            title="Thêm Switch Cisco Catalyst 9300 (48 Cổng PoE+)"
          >
            <Plus className="h-3 w-3" />
            <span>SW 9300 (48P)</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddDeviceWithModel('router', undefined, 'Cisco ISR C1121-8P', 8)}
            className="flex items-center gap-1 rounded-md border border-indigo-300 bg-indigo-50 px-2 py-1 text-[10.5px] font-bold text-indigo-800 hover:bg-indigo-100"
            title="Thêm Router Cisco ISR C1121-8P Chi nhánh"
          >
            <Plus className="h-3 w-3" />
            <span>Router 1121</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCableMode((v) => !v);
              setCableSourceId(null);
            }}
            className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-bold transition ${
              cableMode
                ? 'border-amber-400 bg-[#FFC62F] text-[#004D4A]'
                : 'border-[#B8D8D5] bg-white text-[#006B68] hover:bg-[#E6F4F3]'
            }`}
          >
            <Cable className="h-3 w-3" />
            <span>
              {cableMode
                ? cableSourceId
                  ? 'Chọn máy đích...'
                  : 'Chọn máy nguồn...'
                : 'Nối cáp'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleResetLayout}
            className="flex items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2 py-1 text-[10.5px] font-bold text-sky-800 hover:bg-sky-100"
            title="Căn chỉnh lại bố cục sơ đồ (KHÔNG xóa các PC/ATM/Switch bạn đã thêm)"
          >
            <LayoutGrid className="h-3 w-3" />
            <span>Reset Layout</span>
          </button>
          <button
            type="button"
            onClick={handleSaveTopologyFile}
            className="flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100"
            title="Lưu toàn bộ sơ đồ hiện tại ra tệp .json"
          >
            <Save className="h-3 w-3" />
            <span>Lưu file</span>
          </button>
          <button
            type="button"
            onClick={() => openFileRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[10.5px] font-bold text-amber-800 hover:bg-amber-100"
            title="Mở và nạp lại tệp sơ đồ .json đã lưu"
          >
            <FolderOpen className="h-3 w-3" />
            <span>Mở file</span>
          </button>
          <input
            ref={openFileRef}
            type="file"
            accept=".json"
            onChange={handleOpenTopologyFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleSimulatePing}
            className="flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-emerald-700"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Ping WAN</span>
          </button>
          <button
            type="button"
            onClick={handleSendTopologyToAI}
            className="flex items-center gap-1 rounded-md bg-[#006B68] px-2.5 py-1 text-[10.5px] font-bold text-[#FFC62F] shadow-xs hover:bg-[#005552]"
          >
            <Send className="h-3 w-3" />
            <span>{sentNotice ? '✓ Đã gửi cho AI!' : 'Gửi AI kiểm tra'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Interactive Canvas (Top) + Inspector/Switch 24P/CLI (Bottom) */}
      {ptNotice && (
        <div className="flex items-center justify-between border-b border-emerald-200 bg-emerald-50 px-3.5 py-1 text-[11px] font-semibold text-emerald-800">
          <span>{ptNotice}</span>
          <button
            type="button"
            onClick={() => setPtNotice(null)}
            className="text-emerald-600 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
        {/* Interactive Topology Canvas */}
        <div
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDraggingId(null)}
          onPointerLeave={() => setDraggingId(null)}
          className="relative flex-1 min-h-[260px] overflow-hidden bg-white select-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(0,107,104,0.16) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* SVG Cables (Only Lines & Ping Animation) */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {links.map((l) => {
              const a = devices.find((d) => d.id === l.from);
              const b = devices.find((d) => d.id === l.to);
              if (!a || !b) return null;
              const isHighlighted = selectedId === a.id || selectedId === b.id;
              return (
                <line
                  key={l.id}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={
                    isHighlighted
                      ? '#F59E0B'
                      : l.linkType === 'wan'
                      ? '#0284C7'
                      : l.linkType === 'trunk'
                      ? '#006B68'
                      : '#64748B'
                  }
                  strokeWidth={isHighlighted ? 3.2 : 2}
                  strokeDasharray={l.linkType === 'wan' ? '6 4' : undefined}
                />
              );
            })}
            {pingAnim && (
              <circle r="8" fill="#FFC62F" stroke="#004D4A" strokeWidth="2">
                <animate
                  attributeName="cx"
                  from={pingAnim.from.x}
                  to={pingAnim.to.x}
                  dur="0.85s"
                  repeatCount="2"
                />
                <animate
                  attributeName="cy"
                  from={pingAnim.from.y}
                  to={pingAnim.to.y}
                  dur="0.85s"
                  repeatCount="2"
                />
              </circle>
            )}
          </svg>

          {/* HTML Interactive Badges on Cables with Inline Quick-Edit */}
          {links.map((l) => {
            const a = devices.find((d) => d.id === l.from);
            const b = devices.find((d) => d.id === l.to);
            if (!a || !b) return null;
            const isHighlighted = selectedId === a.id || selectedId === b.id;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const isEditing = editingLinkId === l.id;

            const devFrom = a;
            const devTo = b;
            const isFromNet = devFrom.kind === 'switch' || devFrom.kind === 'core-switch' || devFrom.kind === 'router';
            const isToNet = devTo.kind === 'switch' || devTo.kind === 'core-switch' || devTo.kind === 'router';
            const displayPort = isFromNet && !isToNet ? l.fromPort : isToNet && !isFromNet ? l.toPort : l.fromPort;

            return (
              <div
                key={`badge-${l.id}`}
                style={{
                  left: `${mx}px`,
                  top: `${my}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-20"
              >
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startEditLinkOnCanvas(l);
                    }}
                    title={`Cáp ${a.name} ↔ ${b.name} (${displayPort}) — Bấm để đổi cổng hoặc xóa cáp`}
                    className={`flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold shadow-xs transition hover:scale-110 cursor-pointer ${
                      isHighlighted
                        ? 'border border-[#B45309] bg-[#FFC62F] text-[#004D4A] ring-2 ring-amber-400'
                        : 'border border-slate-300 bg-white/95 text-slate-700 hover:border-[#006B68] hover:text-[#006B68]'
                    }`}
                  >
                    <span>{displayPort}</span>
                    <Edit2 className="h-2.5 w-2.5 opacity-70" />
                  </button>
                ) : (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex flex-col gap-1.5 rounded-lg border-2 border-[#006B68] bg-white p-2 shadow-xl w-52 text-[10px]"
                  >
                    <div className="flex items-center justify-between font-bold text-[#006B68]">
                      <span>Đổi cổng nối cáp</span>
                      <button
                        type="button"
                        onClick={() => setEditingLinkId(null)}
                        className="text-slate-400 hover:text-slate-700 text-xs"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="text-slate-500 font-mono text-[9px] truncate">
                      {a.name} ↔ {b.name}
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editingPortInput}
                        onChange={(e) => setEditingPortInput(e.target.value)}
                        placeholder="VD: Gi1/0/12"
                        className="w-full rounded border border-[#CCE3E1] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#004D4A] outline-none focus:border-[#006B68]"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => applyLinkPortChange(l.id, editingPortInput)}
                        className="rounded bg-[#006B68] px-2 py-0.5 font-bold text-white hover:bg-[#005552]"
                        title="Lưu cổng"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100">
                      <select
                        onChange={(e) => {
                          if (e.target.value) {
                            setEditingPortInput(e.target.value);
                            applyLinkPortChange(l.id, e.target.value);
                          }
                        }}
                        className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[9px] font-mono text-slate-700 outline-none"
                      >
                        <option value="">-- Chọn cổng nhanh --</option>
                        {Array.from({ length: activeSwitchPortCount || 24 }, (_, idx) => `Gi1/0/${idx + 1}`).map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(l.id)}
                        className="flex items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold text-rose-600 hover:bg-rose-50"
                        title="Gỡ dây cáp này"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                        <span>Gỡ</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Draggable Network Devices */}
          {devices.map((dev) => {
            const isSel = dev.id === selectedId;
            const isCableSrc = dev.id === cableSourceId;
            return (
              <div
                key={dev.id}
                onPointerDown={(e) => {
                  if (!cableMode) {
                    e.stopPropagation();
                    setDraggingId(dev.id);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeviceClick(dev);
                }}
                style={{
                  left: `${dev.x}px`,
                  top: `${dev.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute flex w-[112px] cursor-grab flex-col items-center rounded-xl border-2 bg-white px-2 py-1.5 shadow-sm transition active:cursor-grabbing ${
                  isCableSrc
                    ? 'border-amber-500 ring-2 ring-amber-400'
                    : isSel
                    ? 'border-[#006B68] bg-[#EBF7F6] ring-2 ring-[#FFC62F]'
                    : 'border-[#CCE3E1] hover:border-[#006B68]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {renderDeviceIcon(dev.kind)}
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                </div>
                <div className="mt-1 truncate text-[10.5px] font-bold text-[#0F2F2E] max-w-full">
                  {dev.name}
                </div>
                <div className="font-mono text-[9px] text-slate-500">
                  {dev.ip}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Panel: Switch 24-Port Faceplate + Inspector OR Cisco CLI */}
        <div className="flex h-[240px] shrink-0 flex-col border-t-2 border-[#006B68]/30 bg-[#F7FBFB]">
          <div className="flex items-center justify-between border-b border-[#D4E7E5] bg-white px-3 py-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPanelTab('inspect')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  panelTab === 'inspect'
                    ? 'bg-[#006B68] text-white'
                    : 'text-[#005B58] hover:bg-[#E6F4F3]'
                }`}
              >
                🔍 Chi tiết MAC / Mặt trước Switch 24-Port
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('cli')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  panelTab === 'cli'
                    ? 'bg-[#006B68] text-white'
                    : 'text-[#005B58] hover:bg-[#E6F4F3]'
                }`}
              >
                <Terminal className="h-3 w-3" />
                <span>Windows CMD / Cisco CLI</span>
              </button>
              {panelTab === 'cli' && (
                <div className="ml-1 flex items-center gap-1">
                  <div className="flex items-center rounded border border-[#CCE3E1] bg-[#F4FAFA] p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveCliTab((tab) => ({ ...tab, mode: 'cmd' }))
                      }
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        activeCliTab.mode === 'cmd'
                          ? 'bg-[#0C0C0C] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Windows CMD
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveCliTab((tab) => ({ ...tab, mode: 'cisco' }))
                      }
                      className={`rounded px-1.5 py-0.5 font-bold ${
                        activeCliTab.mode === 'cisco'
                          ? 'bg-[#006B68] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Cisco IOS
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddCliTab(false)}
                    className="flex items-center gap-0.5 rounded border border-[#006B68] bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-bold text-[#005B58] hover:bg-[#006B68] hover:text-white"
                    title="Mở thêm 1 tab CMD độc lập mới cho thiết bị đang chọn"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tab CMD mới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddCliTab(true)}
                    className="flex items-center gap-0.5 rounded border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-[#E6F4F3] hover:text-[#006B68]"
                    title="Nhân đôi tab CMD hiện tại sang tab tiếp theo"
                  >
                    <CopyPlus className="h-3 w-3" />
                    <span>Nhân tab</span>
                  </button>
                </div>
              )}
            </div>

            {selectedDevice && selectedDevice.kind !== 'wan' && (
              <button
                type="button"
                onClick={() => {
                  if (devices.length <= 2) return;
                  setDevices((prev) =>
                    prev.filter((d) => d.id !== selectedDevice.id)
                  );
                  setLinks((prev) =>
                    prev.filter(
                      (l) =>
                        l.from !== selectedDevice.id &&
                        l.to !== selectedDevice.id
                    )
                  );
                  setSelectedId(devices[0].id);
                }}
                className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50"
                title="Xóa thiết bị đang chọn khỏi sơ đồ"
              >
                <Trash2 className="h-3 w-3" />
                <span>Xóa thiết bị</span>
              </button>
            )}
          </div>

          {panelTab === 'inspect' ? (
            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 md:grid-cols-2">
              {/* Left: Device Details & Exact Switch Port (Inline Editable) */}
              {selectedDevice && (
                <div className="rounded-xl border border-[#CCE3E1] bg-white p-2.5 text-xs">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={selectedDevice.name}
                      onChange={(e) =>
                        handleUpdateSelectedDeviceField('name', e.target.value)
                      }
                      className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 font-bold text-[#006B68] outline-none hover:border-[#CCE3E1] focus:border-[#006B68] focus:bg-[#F7FBFB]"
                      title="Nhấp để sửa tên thiết bị"
                    />
                    <input
                      type="text"
                      value={selectedDevice.vlan}
                      onChange={(e) =>
                        handleUpdateSelectedDeviceField('vlan', e.target.value)
                      }
                      className="w-28 rounded-full bg-[#FFC62F] px-2 py-0.5 text-center font-mono text-[10px] font-extrabold text-[#004D4A] outline-none"
                      title="Nhấp để sửa VLAN"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-y-1.5 text-[11px] items-center">
                    <span className="text-slate-500">Model thiết bị:</span>
                    <select
                      value={selectedDevice.model || ''}
                      onChange={(e) => {
                        const newModel = e.target.value;
                        const modelInfo = (DEVICE_MODELS[selectedDevice.kind] || []).find((m) => m.model === newModel);
                        setDevices((prev) =>
                          prev.map((d) =>
                            d.id === selectedDevice.id
                              ? {
                                  ...d,
                                  model: newModel,
                                  portCount: modelInfo?.defaultPorts || d.portCount,
                                }
                              : d
                          )
                        );
                        flashNotice(`✓ Đã đổi model sang: ${newModel}`);
                      }}
                      className="rounded border border-[#CCE3E1] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#006B68] outline-none focus:border-[#006B68]"
                    >
                      {(DEVICE_MODELS[selectedDevice.kind] || []).map((m) => (
                        <option key={m.model} value={m.model}>
                          {m.label}
                        </option>
                      ))}
                    </select>

                    <span className="text-slate-500">Địa chỉ IP:</span>
                    <input
                      type="text"
                      value={selectedDevice.ip}
                      onChange={(e) =>
                        handleUpdateSelectedDeviceField('ip', e.target.value)
                      }
                      className="rounded border border-transparent px-1 font-mono font-bold outline-none hover:border-[#CCE3E1] focus:border-[#006B68] focus:bg-[#F7FBFB]"
                    />
                    <span className="text-slate-500">Địa chỉ MAC:</span>
                    <input
                      type="text"
                      value={selectedDevice.mac}
                      onChange={(e) =>
                        handleUpdateSelectedDeviceField('mac', e.target.value)
                      }
                      className="rounded border border-transparent px-1 font-mono font-bold text-[#006B68] outline-none hover:border-[#CCE3E1] focus:border-[#006B68] focus:bg-[#F7FBFB]"
                    />
                    <span className="text-slate-500 self-start pt-0.5">Cổng đấu nối:</span>
                    <div className="flex flex-col gap-1.5">
                      {connectedLinks.length === 0 ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-700">Chưa nối cáp</span>
                          {activeSwitch && selectedDevice.id !== activeSwitch.id && (
                            <button
                              type="button"
                              onClick={handleConnectSelectedToSwitch}
                              className="rounded bg-[#006B68] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#005552]"
                            >
                              + Cắm vào {activeSwitch.name}
                            </button>
                          )}
                        </div>
                      ) : (
                        connectedLinks.map((l) => {
                          const isFrom = l.from === selectedDevice.id;
                          const peerId = isFrom ? l.to : l.from;
                          const peer = devices.find((d) => d.id === peerId);
                          const isPeerSwitch = peer?.kind === 'switch' || peer?.kind === 'core-switch';
                          const side: 'fromPort' | 'toPort' = isFrom ? 'toPort' : 'fromPort';
                          const peerPort = l[side];
                          const peerPortCount = peer?.portCount || (peer?.model?.includes('48') ? 48 : 24);

                          return (
                            <div key={l.id} className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate font-mono font-bold text-slate-700">
                                {peer?.name || peerId}:
                              </span>
                              {/* Ô gõ trực tiếp tên cổng */}
                              <input
                                type="text"
                                value={peerPort}
                                onChange={(e) => updateLinkField(l.id, side, e.target.value)}
                                placeholder="VD: Gi1/0/11"
                                className="w-24 rounded border border-[#CCE3E1] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-amber-700 outline-none focus:border-[#006B68] focus:bg-[#F7FBFB]"
                                title="Gõ trực tiếp tên cổng (VD: Gi1/0/11)"
                              />
                              {/* Dropdown chọn nhanh cổng Switch */}
                              {isPeerSwitch && (
                                <select
                                  value={peerPort}
                                  onChange={(e) => updateLinkField(l.id, side, e.target.value)}
                                  className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[9.5px] text-slate-600 outline-none hover:border-[#006B68]"
                                  title="Chọn nhanh danh sách cổng Switch"
                                >
                                  {Array.from({ length: peerPortCount }, (_, idx) => `Gi1/0/${idx + 1}`).map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                  ))}
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveLink(l.id)}
                                className="text-slate-400 hover:text-rose-600"
                                title="Gỡ cáp này"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Right: Interactive 24-Port or 48-Port Switch Faceplate */}
              <div className="rounded-xl border border-[#1E4B48] bg-[#092120] p-2.5 text-white flex flex-col justify-between">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-teal-100">
                  <div className="flex items-center gap-1.5">
                    <b>{activeSwitch?.name || 'Switch'}</b>
                    <span className="rounded bg-teal-900/80 px-1.5 py-0.5 font-mono text-[9px] text-[#FFC62F]">
                      {activeSwitch?.model || 'Catalyst 9200L'}
                    </span>
                    {activeSwitch && (activeSwitch.kind === 'switch' || activeSwitch.kind === 'core-switch') && (
                      <div className="flex items-center rounded border border-teal-700 bg-teal-950 p-0.5 text-[9px]">
                        <button
                          type="button"
                          onClick={() => handleToggleSwitchPortCount(activeSwitch.id, 24)}
                          className={`rounded px-1.5 py-0.5 font-bold ${
                            activeSwitchPortCount === 24
                              ? 'bg-[#FFC62F] text-[#004D4A]'
                              : 'text-teal-200 hover:text-white'
                          }`}
                        >
                          24 Cổng
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSwitchPortCount(activeSwitch.id, 48)}
                          className={`rounded px-1.5 py-0.5 font-bold ${
                            activeSwitchPortCount === 48
                              ? 'bg-[#FFC62F] text-[#004D4A]'
                              : 'text-teal-200 hover:text-white'
                          }`}
                        >
                          48 Cổng
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="text-[9px]">🟢 Active • 🔵 Trunk • 🟡 Đang chọn</span>
                </div>
                <div
                  className={`grid gap-1 overflow-y-auto max-h-[145px] pr-0.5 ${
                    activeSwitchPortCount === 48 ? 'grid-cols-12' : 'grid-cols-12'
                  }`}
                >
                  {Array.from({ length: activeSwitchPortCount || 24 }, (_, idx) => idx + 1).map((p) => {
                    const entry = switchPortMap.get(p);
                    const isTrunk =
                      activeSwitchPortCount === 48
                        ? p === 47 || p === 48
                        : p === 23 || p === 24;
                    const isSel = entry?.device.id === selectedId;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleFaceplatePortClick(p)}
                        title={
                          entry
                            ? `Gi1/0/${p} → ${entry.device.name} (${entry.device.mac})`
                            : isTrunk
                            ? `Gi1/0/${p} (Uplink Trunk)`
                            : `Gi1/0/${p} (Trống) — Click để chuyển cáp của máy đang chọn sang cổng này`
                        }
                        className={`flex flex-col items-center rounded border py-0.5 font-mono text-[8.5px] font-bold transition ${
                          isSel
                            ? 'border-[#FFC62F] bg-[#FFC62F] text-[#004D4A] scale-105'
                            : isTrunk
                            ? 'border-sky-400 bg-sky-900/60 text-sky-200'
                            : entry
                            ? 'border-emerald-400 bg-emerald-900/60 text-emerald-200 hover:bg-emerald-800'
                            : 'border-slate-700 bg-slate-900/60 text-slate-500 hover:border-[#FFC62F] hover:text-[#FFC62F]'
                        }`}
                      >
                        <span>{p}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col bg-[#0C0C0C] font-mono text-[11.5px] text-[#CCCCCC] min-h-0">
              {/* Windows Terminal Multi-Tab Strip */}
              <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-800 bg-[#141414] px-2 pt-1 text-[10px]">
                {cliTabs.map((tab) => {
                  const isAct = tab.id === activeCliTab.id;
                  const host = devices.find((d) => d.id === tab.deviceId);
                  return (
                    <div
                      key={tab.id}
                      onClick={() => setActiveCliTabId(tab.id)}
                      className={`group flex cursor-pointer items-center gap-1.5 rounded-t-md border-x border-t px-2.5 py-1 transition whitespace-nowrap ${
                        isAct
                          ? 'border-zinc-700 bg-[#0C0C0C] font-bold text-white'
                          : 'border-transparent bg-[#1E1E1E] text-zinc-400 hover:bg-[#262626] hover:text-zinc-200'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          tab.mode === 'cmd' ? 'bg-amber-400' : 'bg-emerald-400'
                        }`}
                      />
                      <span>
                        {tab.label} • {host?.name || 'PC'}
                      </span>
                      {cliTabs.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseCliTab(tab.id);
                          }}
                          className="ml-0.5 rounded p-0.5 text-zinc-500 hover:bg-zinc-700 hover:text-white"
                          title="Đóng tab này"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleAddCliTab(false)}
                  className="mb-0.5 flex items-center gap-0.5 rounded px-1.5 py-0.5 font-bold text-zinc-400 hover:bg-zinc-800 hover:text-amber-300"
                  title="Tạo tab CMD mới cho thiết bị đang chọn"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              {/* Quick Windows CMD / Cisco Command Bar */}
              <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800 bg-[#1B1B1B] px-2.5 py-1 text-[10px]">
                <span className="font-bold text-zinc-400">Lệnh nhanh:</span>
                {(activeCliTab.mode === 'cmd'
                  ? [
                      'ping /?',
                      `ping ${cliTargetDevice?.ip || '10.10.10.21'} -n 4`,
                      'ipconfig /all',
                      'arp -a',
                      'tracert 203.162.10.1',
                      'netstat -an',
                      'cls',
                    ]
                  : [
                      'show mac address-table',
                      'show ip arp',
                      'show int status',
                      'ping 10.10.10.21',
                      'clear',
                    ]
                ).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => executeCliCommand(q)}
                    className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-200 hover:border-amber-400 hover:text-amber-300"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 whitespace-pre-wrap">
                {activeCliTab.lines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
              <form
                onSubmit={handleRunCli}
                className="flex items-center gap-1.5 border-t border-zinc-800 bg-[#121212] px-3 py-1.5"
              >
                <span className="font-bold text-white">
                  {activeCliTab.mode === 'cmd'
                    ? `C:\\Users\\${cliTargetDevice?.name || 'msi'}>`
                    : `${cliTargetDevice?.name || 'SW-ACC-T1'}#`}
                </span>
                <input
                  type="text"
                  value={activeCliTab.input}
                  onChange={(e) =>
                    updateActiveCliTab((tab) => ({
                      ...tab,
                      input: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (
                      e.key === 'ArrowUp' &&
                      activeCliTab.history.length > 0
                    ) {
                      e.preventDefault();
                      const next = Math.min(
                        activeCliTab.history.length - 1,
                        activeCliTab.historyIdx + 1
                      );
                      updateActiveCliTab((tab) => ({
                        ...tab,
                        historyIdx: next,
                        input: tab.history[next],
                      }));
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      const next = activeCliTab.historyIdx - 1;
                      if (next < 0) {
                        updateActiveCliTab((tab) => ({
                          ...tab,
                          historyIdx: -1,
                          input: '',
                        }));
                      } else {
                        updateActiveCliTab((tab) => ({
                          ...tab,
                          historyIdx: next,
                          input: tab.history[next],
                        }));
                      }
                    }
                  }}
                  placeholder={
                    activeCliTab.mode === 'cmd'
                      ? 'ping /? | ipconfig /all | arp -a | tracert 203.162.10.1 (↑/↓ lịch sử)'
                      : 'show mac address-table | show ip arp | show int status'
                  }
                  className="flex-1 bg-transparent text-xs text-white outline-none placeholder-zinc-600"
                />
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
