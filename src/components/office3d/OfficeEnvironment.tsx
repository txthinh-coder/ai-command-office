import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AgentState, OfficeTheme } from '../../types/office';
import { buildCubiclePlacements, CubiclePlacement } from './officeLayout';

interface OfficeEnvironmentProps {
  theme: OfficeTheme;
  agents: AgentState[];
  showZoneLabels: boolean;
}

interface Palette {
  floorBase: string;
  floorTrim: string;
  wallColor: string;
  wallPanelLine: string;
  columnColor: string;
  bronzeTrim: string;
  workCarpet: string;
  loungeFloor: string;
  meetingRug: string;
  deskTop: string;
  deskBody: string;
  partitionGlass: string;
  chairColor: string;
  barWood: string;
  barBody: string;
  sofaSeat: string;
  sofaBack: string;
  tableTop: string;
  ceilingBody: string;
  ledGreen: string;
  ledWarm: string;
}

const DARK_PALETTE: Palette = {
  floorBase: '#182022',
  floorTrim: '#0D1314',
  wallColor: '#25282B',
  wallPanelLine: '#1A1D20',
  columnColor: '#363330',
  bronzeTrim: '#8E6B53',
  workCarpet: '#1E2428',
  loungeFloor: '#2B231D',
  meetingRug: '#1C2829',
  deskTop: '#2D373B',
  deskBody: '#1B2226',
  partitionGlass: '#5EEAD4',
  chairColor: '#14191D',
  barWood: '#784C2A',
  barBody: '#1E2528',
  sofaSeat: '#5C5749',
  sofaBack: '#8C4320',
  tableTop: '#263437',
  ceilingBody: '#1E2426',
  ledGreen: '#10B981',
  ledWarm: '#FDE68A',
};

const LIGHT_PALETTE: Palette = {
  floorBase: '#ECEFF1',
  floorTrim: '#CFD6DA',
  wallColor: '#A9A19A',
  wallPanelLine: '#928A83',
  columnColor: '#B7ACA2',
  bronzeTrim: '#7D5E49',
  workCarpet: '#51575F',
  loungeFloor: '#DFCCB6',
  meetingRug: '#4B525A',
  deskTop: '#F8FAFC',
  deskBody: '#CBD5E1',
  partitionGlass: '#CFE8E5',
  chairColor: '#272C33',
  barWood: '#B57F4E',
  barBody: '#F4F2EF',
  sofaSeat: '#BEB494',
  sofaBack: '#9E4B23',
  tableTop: '#F8FAFC',
  ceilingBody: '#F4F5F6',
  ledGreen: '#00C982',
  ledWarm: '#FEF08A',
};

function drawBidvScreenBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  centerFill: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 4);

  const petalCount = 5;
  const step = (Math.PI * 2) / petalCount;

  for (let i = 0; i < petalCount; i += 1) {
    const angle = i * step;
    const px = Math.cos(angle) * radius * 0.56;
    const py = Math.sin(angle) * radius * 0.56;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = '#FBC02D';
    ctx.fill();
    ctx.lineWidth = radius * 0.095;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  ctx.beginPath();
  for (let i = 0; i < petalCount; i += 1) {
    const outerAngle = i * step;
    const midAngle = outerAngle + step * 0.5;
    const ox = Math.cos(outerAngle) * radius * 0.66;
    const oy = Math.sin(outerAngle) * radius * 0.66;
    const ix = Math.cos(midAngle) * radius * 0.34;
    const iy = Math.sin(midAngle) * radius * 0.34;
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.quadraticCurveTo(ix * 1.15, iy * 1.15, ix, iy);
  }
  ctx.closePath();
  ctx.fillStyle = centerFill;
  ctx.fill();
  ctx.lineWidth = radius * 0.095;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.restore();
}

let cachedCounterHeaderTex: THREE.CanvasTexture | null = null;
function getCounterHeaderTexture(): THREE.CanvasTexture {
  if (cachedCounterHeaderTex) return cachedCounterHeaderTex;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#181C20';
    ctx.fillRect(0, 0, 1024, 140);

    // Subtle metallic border
    ctx.strokeStyle = '#333B42';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 1016, 132);

    // Center title plate (inspired by "KHU VỰC QUẦY TƯ VẤN KHÁCH HÀNG")
    ctx.fillStyle = '#0F1317';
    ctx.fillRect(320, 18, 384, 104);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 24px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KHU VỰC QUẦY XỬ LÝ AI', 512, 56);
    ctx.fillStyle = '#5EEAD4';
    ctx.font = '600 15px Inter, Segoe UI, sans-serif';
    ctx.fillText('BIDV SMART BRANCH • CONSULTATION DESKS', 512, 92);

    // Glowing illuminated counter numbers 1, 2, 3, 4
    const positions = [90, 265, 760, 935];
    ctx.font = 'bold 64px Inter, Segoe UI, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = '#99F6E4';
    ctx.shadowBlur = 14;
    positions.forEach((px, idx) => {
      ctx.fillText(String(idx + 1), px, 74);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCounterHeaderTex = tex;
  return tex;
}

let cachedKioskTexture: THREE.CanvasTexture | null = null;
function getKioskTexture(): THREE.CanvasTexture {
  if (cachedKioskTexture) return cachedKioskTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 512);

    // Top banner
    ctx.fillStyle = '#006B68';
    ctx.fillRect(20, 20, 216, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KIOSK CẤP SỐ THỨ TỰ', 128, 36);

    // Touchscreen bezel
    ctx.fillStyle = '#111827';
    ctx.fillRect(28, 68, 200, 152);
    ctx.fillStyle = '#0B3B3A';
    ctx.fillRect(36, 76, 184, 136);
    ctx.fillStyle = '#5EEAD4';
    ctx.font = 'bold 15px Inter, Segoe UI, sans-serif';
    ctx.fillText('CHỌN DỊCH VỤ AI', 128, 128);
    ctx.fillStyle = '#FFC62F';
    ctx.font = '600 12px Inter, Segoe UI, sans-serif';
    ctx.fillText('Chạm để lấy phiếu', 128, 160);

    // Ticket slot
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(46, 246, 58, 16);
    ctx.fillStyle = '#111827';
    ctx.fillRect(156, 244, 52, 46);

    // BIDV wordmark + blossom
    ctx.fillStyle = '#006B68';
    ctx.font = 'bold 42px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BIDV', 44, 384);
    drawBidvScreenBlossom(ctx, 186, 374, 18, '#F8FAFC');

    ctx.fillStyle = '#475569';
    ctx.font = '600 10px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NGÂN HÀNG TMCP ĐẦU TƯ & PHÁT TRIỂN VN', 128, 424);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedKioskTexture = tex;
  return tex;
}

let cachedPosterTexture: THREE.CanvasTexture | null = null;
function getDigitalPosterTexture(): THREE.CanvasTexture {
  if (cachedPosterTexture) return cachedPosterTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, '#0284C7');
    grad.addColorStop(0.55, '#0EA5E9');
    grad.addColorStop(1, '#006B68');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px Inter, Segoe UI, sans-serif';
    ctx.fillText('BIDV', 26, 54);
    drawBidvScreenBlossom(ctx, 128, 44, 14, '#0284C7');

    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 22px Inter, Segoe UI, sans-serif';
    ctx.fillText('SMART BANKING', 26, 130);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 16px Inter, Segoe UI, sans-serif';
    ctx.fillText('AI Command Office', 26, 166);
    ctx.fillText('Vận hành Thông minh', 26, 194);

    // Decorative glowing card shape
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(26, 232, 204, 112);
    ctx.fillStyle = '#FFC62F';
    ctx.fillRect(42, 254, 48, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 13px Inter, Segoe UI, sans-serif';
    ctx.fillText('An toàn • Chính xác', 42, 294);
    ctx.fillText('Tối ưu Hiệu suất', 42, 318);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPosterTexture = tex;
  return tex;
}

let cachedBidvWallTexture: THREE.CanvasTexture | null = null;
function getBidvScreenTexture(): THREE.CanvasTexture {
  if (cachedBidvWallTexture) return cachedBidvWallTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 220);

    ctx.fillStyle = '#006B68';
    ctx.fillRect(0, 174, 512, 46);

    ctx.fillStyle = '#006B68';
    ctx.font = 'bold 82px Inter, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIDV', 102, 102);

    drawBidvScreenBlossom(ctx, 366, 76, 38, '#FFFFFF');

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px Inter, Segoe UI, sans-serif';
    ctx.fillText('AI COMMAND OFFICE • TTCNTT', 108, 198);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBidvWallTexture = tex;
  return tex;
}

let cachedBidvMonitorTexture: THREE.Texture | null = null;
function getBidvMonitorTexture(): THREE.Texture {
  if (cachedBidvMonitorTexture) return cachedBidvMonitorTexture;
  const loader = new THREE.TextureLoader();
  const tex = loader.load('/bidv-screen.jpg');
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBidvMonitorTexture = tex;
  return tex;
}

let cachedBeerSignTexture: THREE.CanvasTexture | null = null;
function getBeerSignTexture(): THREE.CanvasTexture {
  if (cachedBeerSignTexture) return cachedBeerSignTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = '#006B68';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = '#005C59';
    ctx.font = 'bold 31px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍺 PHÒNG NGHỈ UỐNG BIA', 256, 50);

    ctx.fillStyle = '#006B68';
    ctx.font = '600 17px Inter, Segoe UI, sans-serif';
    ctx.fillText('BIDV SMART BRANCH • KHU GIẢI LAO AI', 256, 90);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBeerSignTexture = tex;
  return tex;
}

// Architectural Square Taupe Column with Bronze Cap & Plinth (signature of Photos 1 & 2)
const TaupeColumn: React.FC<{
  position: [number, number, number];
  palette: Palette;
}> = ({ position, palette }) => (
  <group position={position}>
    {/* Bronze Base Plinth */}
    <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.92, 0.2, 0.92]} />
      <meshStandardMaterial
        color={palette.bronzeTrim}
        metalness={0.35}
        roughness={0.4}
      />
    </mesh>
    {/* Warm Taupe Cladded Pillar Shaft */}
    <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.86, 4.0, 0.86]} />
      <meshStandardMaterial color={palette.columnColor} roughness={0.62} />
    </mesh>
    {/* Subtle Panel Reveal Bands */}
    {[1.25, 2.55, 3.6].map((ry) => (
      <mesh key={ry} position={[0, ry, 0]}>
        <boxGeometry args={[0.875, 0.02, 0.875]} />
        <meshStandardMaterial color={palette.wallPanelLine} roughness={0.8} />
      </mesh>
    ))}
    {/* Bronze Top Crown */}
    <mesh position={[0, 4.28, 0]}>
      <boxGeometry args={[0.92, 0.16, 0.92]} />
      <meshStandardMaterial
        color={palette.bronzeTrim}
        metalness={0.35}
        roughness={0.4}
      />
    </mesh>
  </group>
);

// Modern Sleek Consultation Desk (inspired by white/grey desks & dark chairs in Photos 1 & 2)
const ConsultationDeskUnit: React.FC<{
  placement: CubiclePlacement;
  agent: AgentState | undefined;
  palette: Palette;
}> = ({ placement, agent, palette }) => {
  const lampRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const progressBarRef = useRef<THREE.Mesh>(null);
  const line1Ref = useRef<THREE.Mesh>(null);
  const line2Ref = useRef<THREE.Mesh>(null);
  const line3Ref = useRef<THREE.Mesh>(null);
  const monitorTex = useMemo(() => getBidvMonitorTexture(), []);
  const isAtDesk = agent?.zone === 'desk';
  const isWorking = agent?.status === 'working';
  const phase = (agent?.stepOrder ?? 1) * 0.9;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase;
    if (lampRef.current) {
      const mat = lampRef.current.material as THREE.MeshStandardMaterial;
      if (isWorking) {
        mat.emissiveIntensity = 1.6 + Math.sin(t * 7) * 0.55;
      } else if (isAtDesk) {
        mat.emissiveIntensity = 0.65 + Math.sin(t * 3) * 0.15;
      } else {
        mat.emissiveIntensity = 0.15;
      }
    }
    if (ringRef.current) {
      ringRef.current.visible = isWorking;
      if (isWorking) {
        const s = 1 + Math.sin(t * 5) * 0.16;
        ringRef.current.scale.set(s, s, 1);
      }
    }
    if (isAtDesk && progressBarRef.current) {
      const speed = isWorking ? 0.55 : 0.28;
      const pct = 0.12 + ((t * speed) % 0.88);
      progressBarRef.current.scale.x = pct;
      progressBarRef.current.position.x = -0.44 + 0.44 * pct;
    }
    if (isAtDesk && line1Ref.current && line2Ref.current && line3Ref.current) {
      const spd = isWorking ? 4.5 : 2.1;
      line1Ref.current.scale.x = 0.35 + (Math.sin(t * spd) * 0.5 + 0.5) * 0.65;
      line2Ref.current.scale.x = 0.25 + (Math.cos(t * spd * 1.2) * 0.5 + 0.5) * 0.72;
      line3Ref.current.scale.x = 0.3 + (Math.sin(t * spd * 0.85 + 1.4) * 0.5 + 0.5) * 0.68;
    }
  });

  const [x, , z] = placement.deskPos;

  return (
    <group position={[x, 0, z]} scale={placement.scale}>
      {/* Sleek Modern White & Light-Grey Consultation Desk Body */}
      <mesh position={[0, 0.76, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.08, 1.06]} />
        <meshStandardMaterial color={palette.deskTop} roughness={0.32} />
      </mesh>
      {/* Angled Modesty Front Panel */}
      <mesh position={[0, 0.38, -0.66]} castShadow receiveShadow>
        <boxGeometry args={[2.45, 0.72, 0.08]} />
        <meshStandardMaterial color={palette.deskBody} roughness={0.48} />
      </mesh>
      {/* Solid Sculpted White Side Panels (matching Photo 2 consultation desks) */}
      <mesh position={[-1.22, 0.38, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.74, 1.02]} />
        <meshStandardMaterial color={palette.deskTop} roughness={0.38} />
      </mesh>
      <mesh position={[1.22, 0.38, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.74, 1.02]} />
        <meshStandardMaterial color={palette.deskTop} roughness={0.38} />
      </mesh>
      {/* Subtle Bronze/Emerald Accent Trim on Front Desk Edge */}
      <mesh position={[0, 0.66, -0.71]}>
        <boxGeometry args={[2.35, 0.045, 0.02]} />
        <meshStandardMaterial
          color={isWorking ? '#FFC62F' : palette.bronzeTrim}
          emissive={isWorking ? '#F59E0B' : '#000000'}
          emissiveIntensity={isWorking ? 1.1 : 0}
          metalness={0.3}
          roughness={0.35}
        />
      </mesh>

      {/* Curved Frosted Glass Privacy Divider on Side (inspired by Photo 1 counters) */}
      <mesh position={[-1.28, 1.08, -0.18]}>
        <boxGeometry args={[0.04, 0.56, 0.96]} />
        <meshStandardMaterial
          color={palette.partitionGlass}
          transparent
          opacity={0.42}
          roughness={0.18}
        />
      </mesh>

      {/* Monitor Stand & Wide Monitor */}
      <mesh position={[0, 0.84, -0.44]}>
        <boxGeometry args={[0.38, 0.04, 0.24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.99, -0.48]}>
        <boxGeometry args={[0.08, 0.28, 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.22, -0.44]} castShadow>
        <boxGeometry args={[1.16, 0.58, 0.06]} />
        <meshStandardMaterial color="#161C20" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.22, -0.405]}>
        <planeGeometry args={[1.06, 0.48]} />
        {isAtDesk ? (
          <meshStandardMaterial
            map={monitorTex}
            emissiveMap={monitorTex}
            emissive="#FFFFFF"
            emissiveIntensity={isWorking ? 0.95 : 0.72}
            roughness={0.18}
          />
        ) : (
          <meshStandardMaterial
            color="#070B0E"
            emissive="#000000"
            emissiveIntensity={0}
            roughness={0.2}
            metalness={0.15}
          />
        )}
      </mesh>

      {/* Animated Task HUD Overlay on Active Monitor */}
      {isAtDesk && (
        <group position={[0, 1.22, -0.398]}>
          <mesh ref={line1Ref} position={[-0.22, 0.14, 0]}>
            <planeGeometry args={[0.42, 0.026]} />
            <meshBasicMaterial color={isWorking ? '#FFC62F' : '#5EEAD4'} transparent opacity={0.9} />
          </mesh>
          <mesh ref={line2Ref} position={[-0.25, 0.09, 0]}>
            <planeGeometry args={[0.36, 0.022]} />
            <meshBasicMaterial color="#99F6E4" transparent opacity={0.8} />
          </mesh>
          <mesh ref={line3Ref} position={[-0.2, 0.04, 0]}>
            <planeGeometry args={[0.44, 0.022]} />
            <meshBasicMaterial color="#2DD4BF" transparent opacity={0.78} />
          </mesh>
          <mesh position={[0, -0.17, 0]}>
            <planeGeometry args={[0.88, 0.044]} />
            <meshBasicMaterial color="#042F2E" transparent opacity={0.82} />
          </mesh>
          <mesh ref={progressBarRef} position={[-0.44, -0.17, 0.002]}>
            <planeGeometry args={[0.88, 0.034]} />
            <meshBasicMaterial color={isWorking ? '#FFC62F' : '#2DD4BF'} />
          </mesh>
        </group>
      )}

      {/* Keyboard & Mouse */}
      <mesh position={[0, 0.815, 0.02]}>
        <boxGeometry args={[0.66, 0.024, 0.22]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} />
      </mesh>
      <mesh position={[0.48, 0.815, 0.04]}>
        <boxGeometry args={[0.1, 0.024, 0.14]} />
        <meshStandardMaterial color="#374151" roughness={0.4} />
      </mesh>

      {/* Desk Status Beacon Lamp */}
      <group position={[0.94, 0.8, -0.35]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.11, 0.13, 0.06, 12]} />
          <meshStandardMaterial color="#272C33" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.24, 8]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} />
        </mesh>
        <mesh ref={lampRef} position={[0, 0.32, 0]}>
          <sphereGeometry args={[0.1, 14, 14]} />
          <meshStandardMaterial
            color={isWorking ? '#FFC62F' : '#00B884'}
            emissive={isWorking ? '#F59E0B' : '#00A376'}
            emissiveIntensity={isWorking ? 1.8 : 0.3}
            roughness={0.2}
          />
        </mesh>
        <mesh
          ref={ringRef}
          position={[0, 0.32, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.14, 0.22, 20]} />
          <meshBasicMaterial
            color="#FFC62F"
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Dark Charcoal Ergonomic Swivel Chair (matching Photos 1 & 2) */}
      <group position={[0, 0, 0.92]}>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.3, 0.34, 0.06, 10]} />
          <meshStandardMaterial color="#111827" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.32, 8]} />
          <meshStandardMaterial color="#374151" />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.64, 0.1, 0.62]} />
          <meshStandardMaterial color={palette.chairColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.82, 0.27]} castShadow>
          <boxGeometry args={[0.58, 0.68, 0.1]} />
          <meshStandardMaterial color={palette.chairColor} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
};

// Modular Beige/Olive Sofa Island with Terracotta Backrests & Plants (Photo 1 signature!)
const LobbySofaIsland: React.FC<{
  position: [number, number, number];
  palette: Palette;
}> = ({ position, palette }) => (
  <group position={position}>
    {/* Recessed Dark Base Plinth */}
    <mesh position={[0, 0.07, 0]} receiveShadow>
      <boxGeometry args={[4.5, 0.14, 1.5]} />
      <meshStandardMaterial color="#2D2B28" roughness={0.8} />
    </mesh>
    {/* Main Beige-Olive Cushioned Modular Bench */}
    <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.7, 0.36, 1.66]} />
      <meshStandardMaterial color={palette.sofaSeat} roughness={0.72} />
    </mesh>
    {/* Two Side-Table Armrest Inserts */}
    {[-0.95, 0.95].map((tx) => (
      <mesh key={tx} position={[tx, 0.52, 0]} castShadow>
        <boxGeometry args={[0.42, 0.12, 1.56]} />
        <meshStandardMaterial color="#8E867B" roughness={0.55} />
      </mesh>
    ))}
    {/* Terracotta / Cognac Backrest Blocks (Photo 1 iconic color contrast!) */}
    {[-1.65, 0, 1.65].map((bx, i) => (
      <mesh key={bx} position={[bx, 0.68, 0]} castShadow>
        <boxGeometry args={[i === 1 ? 1.15 : 0.78, 0.44, 0.56]} />
        <meshStandardMaterial color={palette.sofaBack} roughness={0.65} />
      </mesh>
    ))}
    {/* Potted Indoor Plants Nestled Along Center Spine */}
    {[-1.65, -0.35, 0.35, 1.65].map((px) => (
      <group key={px} position={[px, 0.94, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <dodecahedronGeometry args={[0.19, 0]} />
          <meshStandardMaterial color="#15803D" roughness={0.75} />
        </mesh>
        <mesh position={[0.09, 0.19, 0.04]} castShadow>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial color="#22C55E" roughness={0.75} />
        </mesh>
      </group>
    ))}
  </group>
);

const PottedPlant: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.26, 0.2, 0.48, 10]} />
      <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.46, 0]}>
      <cylinderGeometry args={[0.23, 0.23, 0.05, 10]} />
      <meshStandardMaterial color="#3f2b1d" roughness={1} />
    </mesh>
    <mesh position={[0, 0.78, 0]} castShadow>
      <dodecahedronGeometry args={[0.38, 0]} />
      <meshStandardMaterial color="#006B68" roughness={0.75} />
    </mesh>
    <mesh position={[0.16, 1.05, 0.1]} castShadow>
      <dodecahedronGeometry args={[0.26, 0]} />
      <meshStandardMaterial color="#10B981" roughness={0.75} />
    </mesh>
    <mesh position={[-0.14, 0.96, -0.1]} castShadow>
      <dodecahedronGeometry args={[0.24, 0]} />
      <meshStandardMaterial color="#059669" roughness={0.75} />
    </mesh>
  </group>
);

const BeerMug: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.085, 0]} castShadow>
      <cylinderGeometry args={[0.068, 0.058, 0.16, 12]} />
      <meshStandardMaterial color="#F59E0B" roughness={0.22} metalness={0.08} />
    </mesh>
    <mesh position={[0, 0.175, 0]}>
      <cylinderGeometry args={[0.072, 0.068, 0.045, 12]} />
      <meshStandardMaterial color="#FFFDF7" roughness={0.85} />
    </mesh>
    <mesh position={[0.025, 0.2, 0.015]}>
      <sphereGeometry args={[0.038, 10, 10]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
    </mesh>
    <mesh position={[-0.026, 0.198, -0.01]}>
      <sphereGeometry args={[0.034, 10, 10]} />
      <meshStandardMaterial color="#FFFDF7" roughness={0.85} />
    </mesh>
    <mesh position={[0.078, 0.09, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.042, 0.012, 8, 14, Math.PI]} />
      <meshStandardMaterial color="#FEF3C7" roughness={0.25} />
    </mesh>
  </group>
);

const OakBeerBarrel: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.32, 0.32, 0.88, 14]} />
      <meshStandardMaterial color="#8B5A2B" roughness={0.78} />
    </mesh>
    <mesh position={[0, 0.44, 0]} scale={[1.08, 0.68, 1.08]}>
      <sphereGeometry args={[0.33, 14, 12]} />
      <meshStandardMaterial color="#9A6533" roughness={0.78} />
    </mesh>
    {[0.18, 0.44, 0.7].map((hy, i) => (
      <mesh key={i} position={[0, hy, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[hy === 0.44 ? 0.355 : 0.335, 0.02, 8, 18]} />
        <meshStandardMaterial color="#1F2937" metalness={0.55} roughness={0.4} />
      </mesh>
    ))}
    <mesh position={[0, 0.34, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.025, 0.025, 0.14, 8]} />
      <meshStandardMaterial color="#EAB308" metalness={0.75} roughness={0.25} />
    </mesh>
  </group>
);

const RoundLoungeTable: React.FC<{
  position: [number, number, number];
  palette: Palette;
}> = ({ position, palette }) => (
  <group position={position}>
    <mesh position={[0, 0.04, 0]}>
      <cylinderGeometry args={[0.32, 0.36, 0.08, 14]} />
      <meshStandardMaterial color="#475569" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.38, 0]}>
      <cylinderGeometry args={[0.06, 0.06, 0.66, 10]} />
      <meshStandardMaterial color="#64748b" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.7, 0.7, 0.07, 20]} />
      <meshStandardMaterial color={palette.tableTop} roughness={0.32} />
    </mesh>
    <BeerMug position={[-0.28, 0.77, 0.14]} scale={1.15} />
    <BeerMug position={[0.26, 0.77, -0.16]} scale={1.15} />
    <BeerMug position={[0.14, 0.77, 0.28]} scale={1.0} />
    <mesh position={[-0.04, 0.805, -0.02]}>
      <cylinderGeometry args={[0.15, 0.11, 0.07, 14]} />
      <meshStandardMaterial color="#006B68" roughness={0.4} />
    </mesh>
    <mesh position={[-0.04, 0.84, -0.02]} scale={[1, 0.45, 1]}>
      <sphereGeometry args={[0.12, 12, 10]} />
      <meshStandardMaterial color="#D97706" roughness={0.85} />
    </mesh>
    {[-0.88, 0.88].map((dx, i) => (
      <group key={i} position={[dx, 0, 0]}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.05, 0.22, 0.44, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.46, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.08, 14]} />
          <meshStandardMaterial color={palette.chairColor} roughness={0.65} />
        </mesh>
      </group>
    ))}
  </group>
);

export const OfficeEnvironment: React.FC<OfficeEnvironmentProps> = ({
  theme,
  agents,
  showZoneLabels,
}) => {
  const isDark = theme === 'dark';
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const bidvScreenTex = useMemo(() => getBidvScreenTexture(), []);
  const counterHeaderTex = useMemo(() => getCounterHeaderTexture(), []);
  const kioskTex = useMemo(() => getKioskTexture(), []);
  const posterTex = useMemo(() => getDigitalPosterTexture(), []);
  const beerSignTex = useMemo(() => getBeerSignTexture(), []);
  const cubiclePlacements = useMemo(
    () => buildCubiclePlacements(agents.map((a) => a.id)),
    [agents]
  );
  const atDeskCount = agents.filter((a) => a.zone === 'desk').length;
  const inLoungeCount = agents.filter((a) => a.zone === 'lounge').length;
  const inMeetingCount = agents.filter((a) => a.zone === 'meeting').length;

  return (
    <group>
      {/* ================= GLOSSY MARBLE LOBBY FLOOR ================= */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[23.4, 0.5, 15.6]} />
        <meshStandardMaterial color={palette.floorTrim} roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.01, 0]} receiveShadow>
        <boxGeometry args={[23.0, 0.04, 15.2]} />
        <meshStandardMaterial
          color={palette.floorBase}
          roughness={0.22}
          metalness={0.08}
        />
      </mesh>

      {/* Subtle Large-Format Marble Tile Seam Lines */}
      <gridHelper
        args={[23, 12, isDark ? '#253236' : '#DCE2E5', isDark ? '#1E292C' : '#E2E7EA']}
        position={[0, 0.014, 0]}
        scale={[1, 1, 15.2 / 23]}
      />

      {/* ================= ARCHITECTURAL WARM TAUPE WALLS & GLASS ENTRANCE ================= */}
      {/* Back Wall (-Z) with Tall Interior Perspective Height (4.4m) */}
      <mesh position={[0, 2.2, -7.5]} receiveShadow>
        <boxGeometry args={[23.2, 4.4, 0.24]} />
        <meshStandardMaterial color={palette.wallColor} roughness={0.68} />
      </mesh>
      {/* Bronze Baseboard along Back Wall */}
      <mesh position={[0, 0.09, -7.36]}>
        <boxGeometry args={[23.0, 0.18, 0.04]} />
        <meshStandardMaterial color={palette.bronzeTrim} metalness={0.3} roughness={0.45} />
      </mesh>
      {/* Vertical Acoustic Wall Panel Grooves (Photo 2 taupe wall style) */}
      {[-9.5, -7.0, -4.5, -2.0, 0.5, 3.0, 5.5, 8.0, 10.2].map((gx) => (
        <mesh key={gx} position={[gx, 2.2, -7.36]}>
          <boxGeometry args={[0.035, 4.1, 0.025]} />
          <meshStandardMaterial color={palette.wallPanelLine} roughness={0.8} />
        </mesh>
      ))}

      {/* Left Wall (-X): Back Half Solid Taupe + Front Half Bright Glass Entrance (Photo 1!) */}
      <mesh position={[-11.5, 2.2, -3.5]} receiveShadow>
        <boxGeometry args={[0.24, 4.4, 8.1]} />
        <meshStandardMaterial color={palette.wallColor} roughness={0.68} />
      </mesh>
      {/* Bright Street-Facing Frosted Glass Entrance Panel on Front-Left */}
      <group position={[-11.5, 2.0, 3.8]}>
        <mesh>
          <boxGeometry args={[0.12, 3.9, 6.4]} />
          <meshStandardMaterial
            color={isDark ? '#1E3A3A' : '#E2F2F2'}
            transparent
            opacity={0.45}
            roughness={0.1}
            metalness={0.15}
          />
        </mesh>
        {/* Dark Aluminum Door Mullions */}
        {[-3.1, -1.1, 1.1, 3.1].map((mz) => (
          <mesh key={mz} position={[0, 0, mz]}>
            <boxGeometry args={[0.18, 4.0, 0.08]} />
            <meshStandardMaterial color="#334155" roughness={0.4} />
          </mesh>
        ))}
        {/* Frosted BIDV Mid-Glass Band */}
        <mesh position={[0.07, -0.35, 0]}>
          <boxGeometry args={[0.02, 0.62, 6.2]} />
          <meshStandardMaterial
            color="#FFFFFF"
            transparent
            opacity={0.55}
            roughness={0.4}
          />
        </mesh>
        {/* Green Illuminated EXIT Sign above Entrance */}
        <mesh position={[0.12, 1.82, 0]}>
          <boxGeometry args={[0.08, 0.22, 0.65]} />
          <meshStandardMaterial
            color="#10B981"
            emissive="#10B981"
            emissiveIntensity={1.2}
          />
        </mesh>
      </group>

      {/* ================= OPEN FLOATING CEILING COVE WITH BIDV GREEN LED STRIP ================= */}
      {/* Open center perimeter soffit at y=4.35 so Perspective view gets the iconic recessed ceiling glow while top-down overview remains unobstructed */}
      <group position={[0, 4.35, 0]}>
        {/* Back Soffit Beam */}
        <mesh position={[0, 0.12, -6.5]}>
          <boxGeometry args={[21.8, 0.24, 1.6]} />
          <meshStandardMaterial color={palette.ceilingBody} roughness={0.5} />
        </mesh>
        {/* Left Soffit Beam */}
        <mesh position={[-10.2, 0.12, 0]}>
          <boxGeometry args={[1.6, 0.24, 13.6]} />
          <meshStandardMaterial color={palette.ceilingBody} roughness={0.5} />
        </mesh>
        {/* Right Soffit Beam */}
        <mesh position={[10.2, 0.12, 0]}>
          <boxGeometry args={[1.6, 0.24, 13.6]} />
          <meshStandardMaterial color={palette.ceilingBody} roughness={0.5} />
        </mesh>
        {/* Glowing BIDV Signature Green LED Cove Strip Running Along Inner Perimeter */}
        <mesh position={[0, 0.0, -5.68]}>
          <boxGeometry args={[19.0, 0.065, 0.08]} />
          <meshStandardMaterial
            color={palette.ledGreen}
            emissive={palette.ledGreen}
            emissiveIntensity={1.45}
          />
        </mesh>
        <mesh position={[-9.38, 0.0, 0]}>
          <boxGeometry args={[0.08, 0.065, 11.4]} />
          <meshStandardMaterial
            color={palette.ledGreen}
            emissive={palette.ledGreen}
            emissiveIntensity={1.45}
          />
        </mesh>
        <mesh position={[9.38, 0.0, 0]}>
          <boxGeometry args={[0.08, 0.065, 11.4]} />
          <meshStandardMaterial
            color={palette.ledGreen}
            emissive={palette.ledGreen}
            emissiveIntensity={1.45}
          />
        </mesh>
        {/* Warm White Indirect Recessed Strip Above Green LED */}
        <mesh position={[0, 0.08, -5.66]}>
          <boxGeometry args={[19.0, 0.04, 0.06]} />
          <meshStandardMaterial
            color={palette.ledWarm}
            emissive={palette.ledWarm}
            emissiveIntensity={0.95}
          />
        </mesh>
      </group>

      {/* ================= SIGNATURE STRUCTURAL TAUPE COLUMNS (Photos 1 & 2) ================= */}
      <TaupeColumn position={[2.65, 0, -1.7]} palette={palette} />
      <TaupeColumn position={[2.65, 0, 4.65]} palette={palette} />

      {/* ================= ZONE 1: KHU VỰC QUẦY TƯ VẤN & XỬ LÝ AI (NÔ LỆ CHO TƯ BẢN) ================= */}
      {/* Charcoal-Grey Carpet Floor Zone Under Desks (Photo 2 contrast!) */}
      <mesh position={[-3.7, 0.018, -1.35]} receiveShadow>
        <boxGeometry args={[11.6, 0.025, 8.9]} />
        <meshStandardMaterial color={palette.workCarpet} roughness={0.92} />
      </mesh>

      {/* Overhead Matte-Black Steel Gantry Frame with Glowing Counter Numbers 1, 2, 3, 4 */}
      <group position={[-3.7, 3.15, -5.45]}>
        {/* Vertical Black Steel Supports */}
        {[-5.5, -1.8, 1.8, 5.5].map((sx) => (
          <mesh key={sx} position={[sx, 0.55, 0]}>
            <boxGeometry args={[0.06, 1.2, 0.06]} />
            <meshStandardMaterial color="#181C20" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {/* Horizontal Black Header Fascia */}
        <mesh>
          <boxGeometry args={[11.2, 0.58, 0.14]} />
          <meshStandardMaterial color="#161A1E" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[11.0, 0.52]} />
          <meshBasicMaterial map={counterHeaderTex} />
        </mesh>
      </group>

      {/* Wall-Mounted Black TV + Blue BIDV Digital Poster on Back Wall Behind Counters (Photo 2!) */}
      <group position={[-5.4, 2.05, -7.32]}>
        <mesh castShadow>
          <boxGeometry args={[2.5, 1.4, 0.08]} />
          <meshStandardMaterial color="#0F1419" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[2.36, 1.26]} />
          <meshStandardMaterial
            color="#0B1318"
            roughness={0.18}
            metalness={0.25}
          />
        </mesh>
      </group>
      <group position={[-1.4, 2.05, -7.32]}>
        <mesh castShadow>
          <boxGeometry args={[1.05, 1.56, 0.06]} />
          <meshStandardMaterial color="#0F172A" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.038]}>
          <planeGeometry args={[0.96, 1.46]} />
          <meshBasicMaterial map={posterTex} />
        </mesh>
      </group>

      {/* Consultation / AI Work Desks */}
      {cubiclePlacements.map((placement) => (
        <ConsultationDeskUnit
          key={placement.agentId}
          placement={placement}
          agent={agents.find((a) => a.id === placement.agentId)}
          palette={palette}
        />
      ))}

      {/* ================= FRONT LOBBY CENTERPIECE: SOFA ISLAND + BIDV TICKET KIOSK ================= */}
      <LobbySofaIsland position={[-2.8, 0, 5.45]} palette={palette} />

      {/* BIDV Ticket Kiosk ("KIOSK CẤP SỐ THỨ TỰ" — Photo 2 icon!) */}
      <group position={[-9.55, 0, 4.95]} rotation={[0, Math.PI * 0.22, 0]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.78, 0.08, 0.62]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.66, 1.72, 0.36]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.96, 0.186]}>
          <planeGeometry args={[0.6, 1.52]} />
          <meshBasicMaterial map={kioskTex} />
        </mesh>
      </group>

      {/* ================= ZONE 2: PHÒNG NGHỈ UỐNG BIA ================= */}
      <group>
        <mesh position={[7.2, 0.018, -3.1]} receiveShadow>
          <boxGeometry args={[6.9, 0.03, 7.2]} />
          <meshStandardMaterial color={palette.loungeFloor} roughness={0.78} />
        </mesh>
        <mesh position={[7.2, 0.036, 0.5]}>
          <boxGeometry args={[6.9, 0.012, 0.045]} />
          <meshStandardMaterial
            color="#FFC62F"
            emissive="#F59E0B"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Sign on Back Wall */}
        <group position={[7.0, 2.35, -7.32]}>
          <mesh>
            <boxGeometry args={[3.5, 0.9, 0.08]} />
            <meshStandardMaterial color={palette.bronzeTrim} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[3.36, 0.78]} />
            <meshBasicMaterial map={beerSignTex} />
          </mesh>
        </group>

        {/* Craft Draft Beer Bar Counter */}
        <group position={[6.85, 0, -5.7]}>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 1.0, 0.98]} />
            <meshStandardMaterial color={palette.barBody} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.04, 0.05]} castShadow>
            <boxGeometry args={[4.38, 0.1, 1.16]} />
            <meshStandardMaterial color={palette.barWood} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.95, 0.5]}>
            <boxGeometry args={[4.08, 0.055, 0.025]} />
            <meshStandardMaterial
              color="#FFC62F"
              emissive="#F59E0B"
              emissiveIntensity={0.85}
            />
          </mesh>

          {/* Golden Brass 3-Tap Draft Beer Tower */}
          <group position={[-0.25, 1.09, -0.05]}>
            <mesh position={[0, 0.02, 0.18]}>
              <boxGeometry args={[0.92, 0.04, 0.28]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.28, 0]} castShadow>
              <cylinderGeometry args={[0.095, 0.12, 0.56, 14]} />
              <meshStandardMaterial color="#EAB308" metalness={0.8} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.54, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.068, 0.068, 0.78, 12]} />
              <meshStandardMaterial color="#EAB308" metalness={0.8} roughness={0.22} />
            </mesh>
            {[-0.26, 0, 0.26].map((tx, idx) => (
              <group key={idx} position={[tx, 0.54, 0.09]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
                  <meshStandardMaterial color="#FACC15" metalness={0.8} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.11, 0.05]} rotation={[-0.25, 0, 0]}>
                  <capsuleGeometry args={[0.022, 0.13, 6, 10]} />
                  <meshStandardMaterial
                    color={idx === 1 ? '#006B68' : '#18181B'}
                    roughness={0.35}
                  />
                </mesh>
              </group>
            ))}
            <BeerMug position={[-0.24, 0.04, 0.19]} scale={1.08} />
            <BeerMug position={[0.24, 0.04, 0.19]} scale={1.08} />
          </group>

          <BeerMug position={[-1.45, 1.09, 0.15]} scale={1.15} />
          <BeerMug position={[-1.15, 1.09, -0.02]} scale={1.15} />
          <BeerMug position={[1.15, 1.09, 0.16]} scale={1.18} />
          <BeerMug position={[1.52, 1.09, 0.02]} scale={1.12} />

          {[-1.3, 0, 1.3].map((sx, idx) => (
            <group key={idx} position={[sx, 0, 0.94]}>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.04, 0.22, 0.68, 10]} />
                <meshStandardMaterial color="#475569" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.7, 0]} castShadow>
                <cylinderGeometry args={[0.24, 0.24, 0.08, 14]} />
                <meshStandardMaterial color={palette.sofaBack} roughness={0.55} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Chilled Glass Beer Fridge */}
        <group position={[9.8, 0, -5.8]}>
          <mesh position={[0, 0.92, 0]} castShadow>
            <boxGeometry args={[0.92, 1.84, 0.82]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.95, 0.38]}>
            <planeGeometry args={[0.74, 1.48]} />
            <meshStandardMaterial
              color="#BAE6FD"
              emissive="#38BDF8"
              emissiveIntensity={isDark ? 0.65 : 0.32}
            />
          </mesh>
          {[0.48, 0.92, 1.36].map((sy, rowIdx) =>
            [-0.22, 0, 0.22].map((bx, colIdx) => (
              <mesh key={`${rowIdx}-${colIdx}`} position={[bx, sy, 0.4]}>
                <cylinderGeometry args={[0.04, 0.055, 0.24, 8]} />
                <meshStandardMaterial
                  color={(rowIdx + colIdx) % 2 === 0 ? '#15803D' : '#D97706'}
                  roughness={0.25}
                />
              </mesh>
            ))
          )}
          <mesh position={[0, 0.95, 0.43]}>
            <boxGeometry args={[0.78, 1.54, 0.03]} />
            <meshStandardMaterial
              color="#E0F2FE"
              transparent
              opacity={0.32}
              roughness={0.1}
            />
          </mesh>
        </group>

        <OakBeerBarrel position={[4.25, 0, -5.7]} rotationY={0.35} />
        <OakBeerBarrel position={[4.25, 0, -4.8]} rotationY={0.7} />

        <RoundLoungeTable position={[5.9, 0, -2.1]} palette={palette} />
        <RoundLoungeTable position={[8.5, 0, -0.85]} palette={palette} />

        {/* Lounge Sofa Harmonized with Terracotta & Beige */}
        <group position={[9.9, 0, -3.1]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[2.1, 0.42, 0.85]} />
            <meshStandardMaterial color={palette.sofaSeat} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.65, -0.32]} castShadow>
            <boxGeometry args={[2.1, 0.56, 0.22]} />
            <meshStandardMaterial color={palette.sofaBack} roughness={0.7} />
          </mesh>
          <mesh position={[-0.95, 0.48, 0]} castShadow>
            <boxGeometry args={[0.2, 0.4, 0.85]} />
            <meshStandardMaterial color={palette.sofaSeat} roughness={0.75} />
          </mesh>
          <mesh position={[0.95, 0.48, 0]} castShadow>
            <boxGeometry args={[0.2, 0.4, 0.85]} />
            <meshStandardMaterial color={palette.sofaSeat} roughness={0.75} />
          </mesh>
        </group>

        <PottedPlant position={[-10.4, 0, -6.3]} scale={1.15} />
        <PottedPlant position={[10.2, 0, 6.2]} scale={1.0} />
      </group>

      {/* ================= ZONE 3: PHÒNG HỌP / MEETING AREA ================= */}
      <group>
        <mesh position={[7.1, 0.018, 3.95]} receiveShadow>
          <boxGeometry args={[6.7, 0.025, 4.9]} />
          <meshStandardMaterial color={palette.meetingRug} roughness={0.9} />
        </mesh>

        {/* Conference Table */}
        <group position={[7.0, 0, 3.95]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.7, 0.09, 1.38]} />
            <meshStandardMaterial color={palette.deskTop} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.79, 0]}>
            <boxGeometry args={[2.6, 0.015, 0.16]} />
            <meshStandardMaterial color="#006B68" roughness={0.4} />
          </mesh>
          <mesh position={[-1.2, 0.36, 0]} castShadow>
            <boxGeometry args={[0.22, 0.72, 0.75]} />
            <meshStandardMaterial color={palette.deskBody} />
          </mesh>
          <mesh position={[1.2, 0.36, 0]} castShadow>
            <boxGeometry args={[0.22, 0.72, 0.75]} />
            <meshStandardMaterial color={palette.deskBody} />
          </mesh>
        </group>

        {/* Meeting Room Dark Chairs */}
        {[-1.45, 0, 1.45].map((dx, i) => (
          <React.Fragment key={i}>
            <group position={[7.0 + dx, 0, 2.75]}>
              <mesh position={[0, 0.4, 0]} castShadow>
                <boxGeometry args={[0.54, 0.08, 0.52]} />
                <meshStandardMaterial color={palette.chairColor} roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.68, -0.22]} castShadow>
                <boxGeometry args={[0.52, 0.5, 0.08]} />
                <meshStandardMaterial color={palette.chairColor} roughness={0.7} />
              </mesh>
            </group>
            <group position={[7.0 + dx, 0, 5.15]}>
              <mesh position={[0, 0.4, 0]} castShadow>
                <boxGeometry args={[0.54, 0.08, 0.52]} />
                <meshStandardMaterial color={palette.chairColor} roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.68, 0.22]} castShadow>
                <boxGeometry args={[0.52, 0.5, 0.08]} />
                <meshStandardMaterial color={palette.chairColor} roughness={0.7} />
              </mesh>
            </group>
          </React.Fragment>
        ))}

        {/* BIDV Branded Presentation Display Stand */}
        <group position={[7.0, 0, 1.65]}>
          <mesh position={[-0.9, 0.7, 0]}>
            <boxGeometry args={[0.08, 1.4, 0.08]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0.9, 0.7, 0]}>
            <boxGeometry args={[0.08, 1.4, 0.08]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 1.42, 0]} castShadow>
            <boxGeometry args={[2.4, 1.08, 0.08]} />
            <meshStandardMaterial color="#181C20" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.42, 0.048]}>
            <planeGeometry args={[2.24, 0.94]} />
            <meshBasicMaterial map={bidvScreenTex} />
          </mesh>
        </group>
      </group>

      {/* Clean BIDV Zone Floor Labels */}
      {showZoneLabels && (
        <>
          <Html position={[-3.4, 0.14, 3.35]} center zIndexRange={[5, 0]}>
            <div className="pointer-events-none select-none rounded-full border border-[#006B68]/40 bg-white/95 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005C59] shadow-sm backdrop-blur-sm whitespace-nowrap">
              Nô Lệ Cho Tư Bản ({atDeskCount}/{agents.length})
            </div>
          </Html>
          <Html position={[7.2, 0.14, -6.95]} center zIndexRange={[5, 0]}>
            <div className="pointer-events-none select-none rounded-full border border-[#006B68]/35 bg-white/95 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005C59] shadow-sm backdrop-blur-sm whitespace-nowrap">
              🍺 Phòng Nghỉ Uống Bia ({inLoungeCount})
            </div>
          </Html>
          <Html position={[7.0, 0.14, 6.65]} center zIndexRange={[5, 0]}>
            <div className="pointer-events-none select-none rounded-full border border-[#006B68]/35 bg-white/95 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005C59] shadow-sm backdrop-blur-sm whitespace-nowrap">
              Phòng Họp ({inMeetingCount})
            </div>
          </Html>
        </>
      )}
    </group>
  );
};
