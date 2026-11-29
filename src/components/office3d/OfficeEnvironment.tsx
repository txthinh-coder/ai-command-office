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
  wallTrim: string;
  workZonePad: string;
  loungeFloor: string;
  meetingRug: string;
  deskTop: string;
  deskLeg: string;
  partition: string;
  partitionGlass: string;
  chairColor: string;
  barWood: string;
  barBody: string;
  sofaColor: string;
  tableTop: string;
  gridColor: string;
}

const DARK_PALETTE: Palette = {
  floorBase: '#0B1D1D',
  floorTrim: '#061212',
  wallColor: '#0F2A29',
  wallTrim: '#006B68',
  workZonePad: '#102928',
  loungeFloor: '#27201A',
  meetingRug: '#0D2E2C',
  deskTop: '#1A3635',
  deskLeg: '#091818',
  partition: '#1D4240',
  partitionGlass: '#2DD4BF',
  chairColor: '#132827',
  barWood: '#784C2A',
  barBody: '#0F2A29',
  sofaColor: '#006B68',
  tableTop: '#244A48',
  gridColor: '#133533',
};

const LIGHT_PALETTE: Palette = {
  floorBase: '#F2F8F7',
  floorTrim: '#D3E5E3',
  wallColor: '#FFFFFF',
  wallTrim: '#006B68',
  workZonePad: '#EBF5F4',
  loungeFloor: '#EAD9C3',
  meetingRug: '#D9EEEC',
  deskTop: '#FFFFFF',
  deskLeg: '#476A68',
  partition: '#D7E8E6',
  partitionGlass: '#008A86',
  chairColor: '#005C59',
  barWood: '#B98352',
  barBody: '#FFFFFF',
  sofaColor: '#006B68',
  tableTop: '#FFFFFF',
  gridColor: '#D6E8E6',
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
  ctx.rotate(-Math.PI / 4); // 45-degree signature tilt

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

let cachedBidvFeatureWallTexture: THREE.CanvasTexture | null = null;
function getBidvFeatureWallTexture(): THREE.CanvasTexture {
  if (cachedBidvFeatureWallTexture) return cachedBidvFeatureWallTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep reflective BIDV Emerald Glass Feature Wall (like Photos 2 & 4!)
    const grad = ctx.createLinearGradient(0, 0, 1024, 360);
    grad.addColorStop(0, '#003C3A');
    grad.addColorStop(0.5, '#005A57');
    grad.addColorStop(1, '#003937');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 360);

    // Subtle world-map/tech dot shimmer
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let gx = 40; gx < 990; gx += 26) {
      for (let gy = 30; gy < 330; gy += 24) {
        ctx.beginPath();
        ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp White Glowing BIDV Wordmark
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 136px Inter, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIDV', 260, 152);

    // Golden 5-petal BIDV Apricot Blossom
    drawBidvScreenBlossom(ctx, 682, 128, 56, '#005A57');

    // Slogan underneath (exact from photo 4!)
    ctx.fillStyle = '#E0F5F3';
    ctx.font = '600 28px Inter, Segoe UI, sans-serif';
    ctx.fillText('Vững bước Tiên phong - Đồng hành Phát triển', 235, 258);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBidvFeatureWallTexture = tex;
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
    // Crisp White BIDV brand board
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 220);

    // Bottom BIDV emerald accent strip
    ctx.fillStyle = '#006B68';
    ctx.fillRect(0, 174, 512, 46);

    // Official BIDV Emerald wordmark
    ctx.fillStyle = '#006B68';
    ctx.font = 'bold 82px Inter, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIDV', 102, 102);

    // Golden 5-petal interlocking apricot blossom at upper-right 45-degree corner
    drawBidvScreenBlossom(ctx, 366, 76, 38, '#FFFFFF');

    // Subtitle on emerald strip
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

const CubicleUnit: React.FC<{
  placement: CubiclePlacement;
  agent: AgentState | undefined;
  palette: Palette;
  isDark?: boolean;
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
    // Fun animated virtual task-loading bars on the monitor screen when robot sits at desk!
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
      {/* Cubicle Floor Pad */}
      <mesh position={[0, 0.015, 0.28]} receiveShadow>
        <boxGeometry args={[3.25, 0.02, 2.9]} />
        <meshStandardMaterial
          color={
            isWorking
              ? '#D4EFEA'
              : palette.workZonePad
          }
          roughness={0.85}
        />
      </mesh>

      {/* Back Partition (-Z) */}
      <mesh position={[0, 0.72, -0.78]} castShadow receiveShadow>
        <boxGeometry args={[3.15, 1.44, 0.1]} />
        <meshStandardMaterial color={palette.partition} roughness={0.7} />
      </mesh>
      {/* Back Partition Frosted Emerald Glass Top Strip */}
      <mesh position={[0, 1.56, -0.78]}>
        <boxGeometry args={[3.05, 0.24, 0.05]} />
        <meshStandardMaterial
          color={palette.partitionGlass}
          transparent
          opacity={0.32}
          roughness={0.2}
        />
      </mesh>
      {/* BIDV Emerald / Gold Accent Strip on Back Partition */}
      <mesh position={[0, 1.38, -0.72]}>
        <boxGeometry args={[2.9, 0.055, 0.02]} />
        <meshStandardMaterial
          color={isWorking ? '#FFC62F' : '#006B68'}
          emissive={isWorking ? '#F59E0B' : '#006B68'}
          emissiveIntensity={isWorking ? 1.15 : 0.25}
        />
      </mesh>

      {/* Left Partition (-X) */}
      <mesh position={[-1.55, 0.65, 0.15]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 1.3, 1.9]} />
        <meshStandardMaterial color={palette.partition} roughness={0.7} />
      </mesh>

      {/* Desk Top */}
      <mesh position={[0, 0.76, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.08, 1.05]} />
        <meshStandardMaterial color={palette.deskTop} roughness={0.45} />
      </mesh>
      {/* Desk Legs */}
      {[
        [-1.12, 0.37, -0.6],
        [1.12, 0.37, -0.6],
        [-1.12, 0.37, 0.24],
        [1.12, 0.37, 0.24],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} castShadow>
          <boxGeometry args={[0.08, 0.74, 0.08]} />
          <meshStandardMaterial color={palette.deskLeg} roughness={0.55} />
        </mesh>
      ))}

      {/* Monitor Stand & Wide Monitor */}
      <mesh position={[0, 0.85, -0.45]}>
        <boxGeometry args={[0.38, 0.04, 0.26]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.0, -0.49]}>
        <boxGeometry args={[0.08, 0.28, 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.24, -0.45]} castShadow>
        <boxGeometry args={[1.18, 0.6, 0.06]} />
        <meshStandardMaterial color="#182226" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.24, -0.415]}>
        <planeGeometry args={[1.08, 0.5]} />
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
            color="#05070A"
            emissive="#000000"
            emissiveIntensity={0}
            roughness={0.22}
            metalness={0.15}
          />
        )}
      </mesh>

      {/* Animated Virtual Task Loading HUD Overlay on Active Monitor */}
      {isAtDesk && (
        <group position={[0, 1.24, -0.408]}>
          <mesh ref={line1Ref} position={[-0.22, 0.15, 0]}>
            <planeGeometry args={[0.42, 0.028]} />
            <meshBasicMaterial color={isWorking ? '#FFC62F' : '#5EEAD4'} transparent opacity={0.9} />
          </mesh>
          <mesh ref={line2Ref} position={[-0.25, 0.095, 0]}>
            <planeGeometry args={[0.36, 0.024]} />
            <meshBasicMaterial color="#99F6E4" transparent opacity={0.8} />
          </mesh>
          <mesh ref={line3Ref} position={[-0.2, 0.045, 0]}>
            <planeGeometry args={[0.44, 0.024]} />
            <meshBasicMaterial color="#2DD4BF" transparent opacity={0.78} />
          </mesh>
          <mesh position={[0, -0.175, 0]}>
            <planeGeometry args={[0.88, 0.046]} />
            <meshBasicMaterial color="#042F2E" transparent opacity={0.82} />
          </mesh>
          <mesh ref={progressBarRef} position={[-0.44, -0.175, 0.002]}>
            <planeGeometry args={[0.88, 0.036]} />
            <meshBasicMaterial color={isWorking ? '#FFC62F' : '#2DD4BF'} />
          </mesh>
        </group>
      )}

      {/* Keyboard & Mouse */}
      <mesh position={[0, 0.815, 0.02]}>
        <boxGeometry args={[0.68, 0.025, 0.22]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} />
      </mesh>
      <mesh position={[0.48, 0.815, 0.04]}>
        <boxGeometry args={[0.1, 0.025, 0.14]} />
        <meshStandardMaterial color="#374151" roughness={0.4} />
      </mesh>

      {/* Desk Status Lamp */}
      <group position={[0.96, 0.8, -0.35]}>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.12, 0.14, 0.06, 12]} />
          <meshStandardMaterial color="#00524F" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.26, 8]} />
          <meshStandardMaterial color="#64748b" roughness={0.3} />
        </mesh>
        <mesh ref={lampRef} position={[0, 0.34, 0]}>
          <sphereGeometry args={[0.11, 14, 14]} />
          <meshStandardMaterial
            color={isWorking ? '#FFC62F' : '#00A39B'}
            emissive={isWorking ? '#F59E0B' : '#008A85'}
            emissiveIntensity={isWorking ? 1.8 : 0.25}
            roughness={0.2}
          />
        </mesh>
        <mesh
          ref={ringRef}
          position={[0, 0.34, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          visible={false}
        >
          <ringGeometry args={[0.15, 0.23, 20]} />
          <meshBasicMaterial
            color="#FFC62F"
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Office Swivel Chair */}
      <group position={[0, 0, 0.92]}>
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.32, 0.36, 0.06, 8]} />
          <meshStandardMaterial color="#1f2937" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.32, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[0.66, 0.1, 0.64]} />
          <meshStandardMaterial color={palette.chairColor} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.82, 0.28]} castShadow>
          <boxGeometry args={[0.62, 0.68, 0.1]} />
          <meshStandardMaterial color={palette.chairColor} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.96, 0.22]}>
          <boxGeometry args={[0.5, 0.065, 0.03]} />
          <meshStandardMaterial color="#FFC62F" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
};

const PottedPlant: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.26, 0.2, 0.48, 10]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.5} />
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
    {/* Golden Beer Body */}
    <mesh position={[0, 0.085, 0]} castShadow>
      <cylinderGeometry args={[0.068, 0.058, 0.16, 12]} />
      <meshStandardMaterial color="#F59E0B" roughness={0.22} metalness={0.08} />
    </mesh>
    {/* Creamy White Foam Top */}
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
    {/* Glass Mug Handle */}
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
    {/* Bulge center */}
    <mesh position={[0, 0.44, 0]} scale={[1.08, 0.68, 1.08]}>
      <sphereGeometry args={[0.33, 14, 12]} />
      <meshStandardMaterial color="#9A6533" roughness={0.78} />
    </mesh>
    {/* Iron Hoops */}
    {[0.18, 0.44, 0.7].map((hy, i) => (
      <mesh key={i} position={[0, hy, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[hy === 0.44 ? 0.355 : 0.335, 0.02, 8, 18]} />
        <meshStandardMaterial color="#1F2937" metalness={0.55} roughness={0.4} />
      </mesh>
    ))}
    {/* Brass Tap Spigot */}
    <mesh position={[0, 0.34, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.025, 0.025, 0.14, 8]} />
      <meshStandardMaterial color="#EAB308" metalness={0.75} roughness={0.25} />
    </mesh>
  </group>
);

let cachedBeerSignTexture: THREE.CanvasTexture | null = null;
function getBeerSignTexture(): THREE.CanvasTexture {
  if (cachedBeerSignTexture) return cachedBeerSignTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Clean white background with subtle warm ivory gradient
    const grad = ctx.createLinearGradient(0, 0, 512, 128);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, '#FFFDF2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);

    ctx.save();
    // Golden border frame
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);

    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 480, 96);

    // Bold golden yellow title on white background
    ctx.fillStyle = '#D97706';
    ctx.shadowColor = 'rgba(250, 204, 21, 0.55)';
    ctx.shadowBlur = 6;
    ctx.font = 'bold 31px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍺 PHÒNG NGHỈ UỐNG BIA 🍺', 256, 49);

    ctx.fillStyle = '#CA8A04';
    ctx.shadowBlur = 0;
    ctx.font = '700 17px Inter, Segoe UI, sans-serif';
    ctx.fillText('BIDV GOLDEN PUB • NẠP NĂNG LƯỢNG AI', 256, 91);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBeerSignTexture = tex;
  return tex;
}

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
      <meshStandardMaterial color={palette.tableTop} roughness={0.35} />
    </mesh>
    {/* Frothy Golden Beer Mugs on Pub Table */}
    <BeerMug position={[-0.28, 0.77, 0.14]} scale={1.15} />
    <BeerMug position={[0.26, 0.77, -0.16]} scale={1.15} />
    <BeerMug position={[0.14, 0.77, 0.28]} scale={1.0} />
    {/* Bowl of Roasted Peanuts / Snacks in Center */}
    <mesh position={[-0.04, 0.805, -0.02]}>
      <cylinderGeometry args={[0.15, 0.11, 0.07, 14]} />
      <meshStandardMaterial color="#006B68" roughness={0.4} />
    </mesh>
    <mesh position={[-0.04, 0.84, -0.02]} scale={[1, 0.45, 1]}>
      <sphereGeometry args={[0.12, 12, 10]} />
      <meshStandardMaterial color="#D97706" roughness={0.85} />
    </mesh>
    {/* Paired round pub stools */}
    {[-0.88, 0.88].map((dx, i) => (
      <group key={i} position={[dx, 0, 0]}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.05, 0.22, 0.44, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.46, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.08, 14]} />
          <meshStandardMaterial color={palette.sofaColor} roughness={0.65} />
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
  const bidvFeatureWallTex = useMemo(() => getBidvFeatureWallTexture(), []);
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
      {/* Main Architectural Diorama Floor Slab */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[22.4, 0.5, 14.4]} />
        <meshStandardMaterial color={palette.floorTrim} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.01, 0]} receiveShadow>
        <boxGeometry args={[22.0, 0.04, 14.0]} />
        <meshStandardMaterial color={palette.floorBase} roughness={0.85} />
      </mesh>

      {/* Architectural Floor Grid */}
      <gridHelper
        args={[22, 22, palette.gridColor, palette.gridColor]}
        position={[0, 0.015, 0]}
        scale={[1, 1, 14 / 22]}
      />

      {/* Low Back Walls (Clean White with BIDV Emerald Top Trim) */}
      <mesh position={[0, 1.25, -6.95]} receiveShadow>
        <boxGeometry args={[22.2, 2.5, 0.2]} />
        <meshStandardMaterial color={palette.wallColor} roughness={0.75} />
      </mesh>
      <mesh position={[-11.0, 1.25, 0]} receiveShadow>
        <boxGeometry args={[0.2, 2.5, 14.1]} />
        <meshStandardMaterial color={palette.wallColor} roughness={0.75} />
      </mesh>
      {/* BIDV Emerald Top Trim Strips on Walls */}
      <mesh position={[0, 2.52, -6.95]}>
        <boxGeometry args={[22.25, 0.1, 0.24]} />
        <meshStandardMaterial color={palette.wallTrim} roughness={0.45} />
      </mesh>
      <mesh position={[-11.0, 2.52, 0]}>
        <boxGeometry args={[0.24, 0.1, 14.15]} />
        <meshStandardMaterial color={palette.wallTrim} roughness={0.45} />
      </mesh>

      {/* Central Walkway BIDV Emerald Divider Strip */}
      <mesh position={[3.15, 0.018, 0]}>
        <boxGeometry args={[0.14, 0.01, 13.0]} />
        <meshStandardMaterial
          color="#006B68"
          emissive={isDark ? '#008A85' : '#000000'}
          emissiveIntensity={isDark ? 0.5 : 0}
        />
      </mesh>

      {/* ================= ZONE 1: CLEAN ISOMETRIC CUBICLES + BIDV FEATURE WALL ================= */}
      {/* Clean BIDV Emerald Glass Feature Wall on Back Wall (subtle upgrade, zero visual clutter!) */}
      <group position={[-3.7, 1.38, -6.78]}>
        <mesh>
          <boxGeometry args={[7.2, 1.9, 0.1]} />
          <meshStandardMaterial color="#003E3C" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <planeGeometry args={[6.9, 1.72]} />
          <meshBasicMaterial map={bidvFeatureWallTex} />
        </mesh>
      </group>

      {cubiclePlacements.map((placement) => (
        <CubicleUnit
          key={placement.agentId}
          placement={placement}
          agent={agents.find((a) => a.id === placement.agentId)}
          palette={palette}
          isDark={isDark}
        />
      ))}

      {/* ================= ZONE 2: PHÒNG NGHỈ UỐNG BIA (CLEAN NEON ACCENT) ================= */}
      <group>
        {/* Keep clean warm wood/cream lounge floor harmonizing with white BIDV office */}
        <mesh position={[7.2, 0.018, -2.95]} receiveShadow>
          <boxGeometry args={[6.9, 0.03, 7.2]} />
          <meshStandardMaterial color={palette.loungeFloor} roughness={0.8} />
        </mesh>
        {/* Warm Gold Accent Floor Line matching BIDV Golden Pub */}
        <mesh position={[7.2, 0.036, 0.65]}>
          <boxGeometry args={[6.9, 0.012, 0.045]} />
          <meshStandardMaterial
            color="#FFC62F"
            emissive="#F59E0B"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Glowing "PHÒNG NGHỈ UỐNG BIA" Back Wall Sign (White & Gold) */}
        <group position={[7.0, 1.88, -6.78]}>
          <mesh>
            <boxGeometry args={[3.5, 0.9, 0.08]} />
            <meshStandardMaterial color="#D97706" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[3.36, 0.78]} />
            <meshBasicMaterial map={beerSignTex} />
          </mesh>
        </group>

        {/* Craft Draft Beer Bar Counter */}
        <group position={[6.85, 0, -5.55]}>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 1.0, 0.98]} />
            <meshStandardMaterial color={palette.barBody} roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.04, 0.05]} castShadow>
            <boxGeometry args={[4.38, 0.1, 1.16]} />
            <meshStandardMaterial color={palette.barWood} roughness={0.42} />
          </mesh>
          {/* Warm Gold LED Strip Under Bar Lip */}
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
            {/* Stainless Drip Tray */}
            <mesh position={[0, 0.02, 0.18]}>
              <boxGeometry args={[0.92, 0.04, 0.28]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.25} />
            </mesh>
            {/* Vertical Brass Column */}
            <mesh position={[0, 0.28, 0]} castShadow>
              <cylinderGeometry args={[0.095, 0.12, 0.56, 14]} />
              <meshStandardMaterial color="#EAB308" metalness={0.8} roughness={0.22} />
            </mesh>
            {/* Horizontal Brass T-Bar */}
            <mesh position={[0, 0.54, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.068, 0.068, 0.78, 12]} />
              <meshStandardMaterial color="#EAB308" metalness={0.8} roughness={0.22} />
            </mesh>
            {/* 3 Draft Beer Tap Handles */}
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
            {/* Freshly poured beer mugs under taps */}
            <BeerMug position={[-0.24, 0.04, 0.19]} scale={1.08} />
            <BeerMug position={[0.24, 0.04, 0.19]} scale={1.08} />
          </group>

          {/* Extra Frothy Beer Mugs & Pitcher on Bar Counter */}
          <BeerMug position={[-1.45, 1.09, 0.15]} scale={1.15} />
          <BeerMug position={[-1.15, 1.09, -0.02]} scale={1.15} />
          <BeerMug position={[1.15, 1.09, 0.16]} scale={1.18} />
          <BeerMug position={[1.52, 1.09, 0.02]} scale={1.12} />

          {/* Pub Bar Stools */}
          {[-1.3, 0, 1.3].map((sx, idx) => (
            <group key={idx} position={[sx, 0, 0.94]}>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.04, 0.22, 0.68, 10]} />
                <meshStandardMaterial color="#475569" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.7, 0]} castShadow>
                <cylinderGeometry args={[0.24, 0.24, 0.08, 14]} />
                <meshStandardMaterial color="#D97706" roughness={0.55} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Chilled Glass Beer Fridge (Right of Bar) */}
        <group position={[9.75, 0, -5.65]}>
          <mesh position={[0, 0.92, 0]} castShadow>
            <boxGeometry args={[0.92, 1.84, 0.82]} />
            <meshStandardMaterial color="#00524F" roughness={0.45} />
          </mesh>
          {/* Cool glowing interior */}
          <mesh position={[0, 0.95, 0.38]}>
            <planeGeometry args={[0.74, 1.48]} />
            <meshStandardMaterial
              color="#BAE6FD"
              emissive="#38BDF8"
              emissiveIntensity={isDark ? 0.65 : 0.32}
            />
          </mesh>
          {/* Rows of chilled green & amber beer bottles inside */}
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
          {/* Glass Door Overlay */}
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

        {/* Oak Craft Beer Barrels (Left of Bar) */}
        <OakBeerBarrel position={[4.25, 0, -5.55]} rotationY={0.35} />
        <OakBeerBarrel position={[4.25, 0, -4.65]} rotationY={0.7} />

        {/* Two Round Pub Tables with Beer Mugs & Peanuts */}
        <RoundLoungeTable position={[5.9, 0, -2.1]} palette={palette} />
        <RoundLoungeTable position={[8.5, 0, -0.85]} palette={palette} />

        {/* BIDV Emerald Lounge Sofa */}
        <group position={[9.85, 0, -3.1]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <boxGeometry args={[2.1, 0.42, 0.85]} />
            <meshStandardMaterial color={palette.sofaColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.65, -0.32]} castShadow>
            <boxGeometry args={[2.1, 0.56, 0.22]} />
            <meshStandardMaterial color={palette.sofaColor} roughness={0.75} />
          </mesh>
          <mesh position={[-0.95, 0.48, 0]} castShadow>
            <boxGeometry args={[0.2, 0.4, 0.85]} />
            <meshStandardMaterial color={palette.sofaColor} roughness={0.75} />
          </mesh>
          <mesh position={[0.95, 0.48, 0]} castShadow>
            <boxGeometry args={[0.2, 0.4, 0.85]} />
            <meshStandardMaterial color={palette.sofaColor} roughness={0.75} />
          </mesh>
        </group>

        {/* Potted Plants */}
        <PottedPlant position={[-10.2, 0, -5.8]} scale={1.15} />
        <PottedPlant position={[-10.2, 0, 5.7]} scale={0.95} />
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
            <meshStandardMaterial color={palette.deskTop} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.79, 0]}>
            <boxGeometry args={[2.6, 0.015, 0.16]} />
            <meshStandardMaterial color="#006B68" roughness={0.4} />
          </mesh>
          <mesh position={[-1.2, 0.36, 0]} castShadow>
            <boxGeometry args={[0.22, 0.72, 0.75]} />
            <meshStandardMaterial color={palette.deskLeg} />
          </mesh>
          <mesh position={[1.2, 0.36, 0]} castShadow>
            <boxGeometry args={[0.22, 0.72, 0.75]} />
            <meshStandardMaterial color={palette.deskLeg} />
          </mesh>
        </group>

        {/* Meeting Room Chairs */}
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
            <meshStandardMaterial color="#004D4A" roughness={0.4} />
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
          <Html position={[-3.2, 0.08, 6.25]} center zIndexRange={[5, 0]}>
            <div className="pointer-events-none select-none rounded-full border border-[#006B68]/40 bg-white/95 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005C59] shadow-sm backdrop-blur-sm whitespace-nowrap">
              Nô Lệ Cho Tư Bản ({atDeskCount}/{agents.length})
            </div>
          </Html>
          <Html position={[7.6, 0.08, -6.75]} center zIndexRange={[5, 0]}>
            <div
              className="pointer-events-none select-none rounded-full border-2 border-[#FFC62F] bg-white/95 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#D97706] shadow-sm backdrop-blur-sm whitespace-nowrap"
              style={{
                boxShadow: '0 2px 10px rgba(245,158,11,0.28)',
              }}
            >
              🍺 Phòng Nghỉ Uống Bia ({inLoungeCount})
            </div>
          </Html>
          <Html position={[9.4, 0.08, 6.25]} center zIndexRange={[5, 0]}>
            <div className="pointer-events-none select-none rounded-full border border-[#006B68]/35 bg-white/90 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005C59] shadow-sm backdrop-blur-sm whitespace-nowrap">
              Phòng Họp ({inMeetingCount})
            </div>
          </Html>
        </>
      )}
    </group>
  );
};
