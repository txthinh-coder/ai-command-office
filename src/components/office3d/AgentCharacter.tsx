import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AgentState } from '../../types/office';
import { getAgentTargetSpot } from './officeLayout';

interface AgentCharacterProps {
  agent: AgentState;
  isSelected: boolean;
  showBadges: boolean;
  onSelect: () => void;
}

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

/**
 * Draws the official BIDV 5-petal golden apricot blossom with inner 5-pointed star
 * tilted cleanly at the signature 45-degree upper-right angle.
 */
function drawBidvApricotBlossom(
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
    ctx.lineWidth = Math.max(1.2, radius * 0.1);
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
    if (i === 0) {
      ctx.moveTo(ox, oy);
    } else {
      ctx.lineTo(ox, oy);
    }
    ctx.quadraticCurveTo(ix * 1.15, iy * 1.15, ix, iy);
  }
  ctx.closePath();
  ctx.fillStyle = centerFill;
  ctx.fill();
  ctx.lineWidth = Math.max(1.3, radius * 0.1);
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.restore();
}

let cachedBidvChestTexture: THREE.CanvasTexture | null = null;
function getBidvChestTexture(): THREE.CanvasTexture {
  if (cachedBidvChestTexture) return cachedBidvChestTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 160, 64);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px Inter, Segoe UI, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('BIDV', 6, 38);
    drawBidvApricotBlossom(ctx, 128, 24, 17, '#006B68');
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBidvChestTexture = tex;
  return tex;
}

const BIDV_POLO = '#006B68';
const BIDV_POLO_DARK = '#005653';
const SKIN_TONE = '#F6CBAF';
const SKIN_EAR = '#ECBA99';
const CHEEK_BLUSH = '#F29C9C';
const HAIR_COLOR = '#1B1D23';
const PANTS_COLOR = '#202730';
const SHOE_COLOR = '#13171D';

export const AgentCharacter: React.FC<AgentCharacterProps> = ({
  agent,
  isSelected,
  showBadges,
  onSelect,
}) => {
  const initialSpot = useMemo(
    () => getAgentTargetSpot(agent.id, agent.zone),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const chestLogoTex = useMemo(() => getBidvChestTexture(), []);

  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);

  const currentPos = useRef(
    new THREE.Vector3(initialSpot.position[0], 0, initialSpot.position[2])
  );
  const currentRotY = useRef(initialSpot.rotationY);
  const phaseOffset = useMemo(() => agent.stepOrder * 1.13, [agent.stepOrder]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime() + phaseOffset;

    const targetSpot = getAgentTargetSpot(agent.id, agent.zone);
    const tx = targetSpot.position[0];
    const tz = targetSpot.position[2];

    const dx = tx - currentPos.current.x;
    const dz = tz - currentPos.current.z;
    const dist = Math.hypot(dx, dz);

    const moveFactor = 1 - Math.exp(-delta * 4.4);
    if (dist > 0.015) {
      currentPos.current.x += dx * moveFactor;
      currentPos.current.z += dz * moveFactor;
    } else {
      currentPos.current.x = tx;
      currentPos.current.z = tz;
    }

    const isMoving = dist > 0.09;
    const desiredRotY = isMoving ? Math.atan2(dx, dz) : targetSpot.rotationY;
    currentRotY.current = lerpAngle(
      currentRotY.current,
      desiredRotY,
      1 - Math.exp(-delta * 9)
    );

    if (rootRef.current) {
      rootRef.current.position.set(currentPos.current.x, 0, currentPos.current.z);
      rootRef.current.rotation.y = currentRotY.current;
    }

    // Cute lively chibi bounce & idle sway
    if (bodyRef.current) {
      if (isMoving) {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 12)) * 0.11;
        bodyRef.current.rotation.z = Math.sin(t * 12) * 0.06;
        bodyRef.current.rotation.x = 0.06;
      } else if (agent.status === 'working' && agent.zone === 'desk') {
        bodyRef.current.position.y = Math.sin(t * 6) * 0.015;
        bodyRef.current.rotation.z = 0;
        bodyRef.current.rotation.x = 0.08;
      } else {
        bodyRef.current.position.y = Math.sin(t * 2.4) * 0.025;
        bodyRef.current.rotation.z = Math.sin(t * 1.2) * 0.025;
        bodyRef.current.rotation.x = 0;
      }
    }

    if (headRef.current) {
      if (agent.status === 'working' && agent.zone === 'desk') {
        headRef.current.rotation.x = 0.1 + Math.sin(t * 4.5) * 0.04;
        headRef.current.rotation.y = Math.sin(t * 2.4) * 0.08;
      } else if (!isMoving) {
        headRef.current.rotation.x = Math.sin(t * 1.6) * 0.03;
        headRef.current.rotation.y = Math.sin(t * 1.1) * 0.14;
      } else {
        headRef.current.rotation.x = 0;
        headRef.current.rotation.y = 0;
      }
    }

    if (
      leftArmRef.current &&
      rightArmRef.current &&
      leftLegRef.current &&
      rightLegRef.current
    ) {
      if (isMoving) {
        const swing = Math.sin(t * 12) * 0.58;
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
        leftArmRef.current.rotation.x = -swing * 0.85;
        rightArmRef.current.rotation.x = swing * 0.85;
      } else if (agent.status === 'working' && agent.zone === 'desk') {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = -0.92 + Math.sin(t * 15) * 0.16;
        rightArmRef.current.rotation.x = -0.92 + Math.cos(t * 15) * 0.16;
      } else if (agent.zone === 'lounge') {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = Math.sin(t * 1.8) * 0.06;
        // Cheerful gentle beer-mug toast lift while relaxing in Beer Lounge
        rightArmRef.current.rotation.x = -0.68 + Math.sin(t * 2.6) * 0.16;
      } else {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = Math.sin(t * 2.0) * 0.08;
        rightArmRef.current.rotation.x = -Math.sin(t * 2.0) * 0.08;
      }
    }

    if (auraRef.current) {
      if (agent.status === 'working') {
        const pulse = 1 + Math.sin(t * 6) * 0.14;
        auraRef.current.scale.set(pulse, pulse, 1);
      } else {
        auraRef.current.scale.set(1, 1, 1);
      }
    }
  });

  const isWorking = agent.status === 'working';
  const isChillingWithBeer = !isWorking && agent.zone === 'lounge';

  return (
    <group
      ref={rootRef}
      position={[initialSpot.position[0], 0, initialSpot.position[2]]}
      rotation={[0, initialSpot.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Soft floor shadow */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#0b2928" transparent opacity={0.22} />
      </mesh>

      {/* Selection / Working Aura Ring */}
      {(isSelected || isWorking) && (
        <mesh ref={auraRef} position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.59, 28]} />
          <meshBasicMaterial
            color={isWorking ? '#F59E0B' : '#006B68'}
            transparent
            opacity={isWorking ? 0.9 : 0.72}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* ========= CUTE SMOOTH CHIBI BIDV SPECIALIST (100% Rounded Organic Forms) ========= */}
      <group ref={bodyRef}>
        {/* Short Cute Chibi Legs + Rounded Dress Shoes */}
        <group ref={leftLegRef} position={[-0.125, 0.42, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.092, 0.18, 10, 16]} />
            <meshStandardMaterial color={PANTS_COLOR} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.35, 0.045]} scale={[1, 0.72, 1.38]} castShadow>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshStandardMaterial color={SHOE_COLOR} roughness={0.45} />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.125, 0.42, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.092, 0.18, 10, 16]} />
            <meshStandardMaterial color={PANTS_COLOR} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.35, 0.045]} scale={[1, 0.72, 1.38]} castShadow>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshStandardMaterial color={SHOE_COLOR} roughness={0.45} />
          </mesh>
        </group>

        {/* Rounded Chibi Hip / Trouser Base + Belt */}
        <mesh position={[0, 0.48, 0]} scale={[1.05, 0.78, 0.92]} castShadow>
          <sphereGeometry args={[0.24, 20, 16]} />
          <meshStandardMaterial color={PANTS_COLOR} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.228, 0.032, 10, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.42} />
        </mesh>
        {/* Rounded metallic belt buckle */}
        <mesh position={[0, 0.55, 0.242]} scale={[1.3, 0.9, 0.5]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.65} roughness={0.22} />
        </mesh>

        {/* Plump Rounded Chibi BIDV Emerald Polo Torso */}
        <mesh position={[0, 0.82, 0]} scale={[1.04, 1.05, 0.9]} castShadow>
          <capsuleGeometry args={[0.235, 0.22, 12, 20]} />
          <meshStandardMaterial color={BIDV_POLO} roughness={0.55} />
        </mesh>

        {/* Smooth Rounded Polo Collar */}
        <mesh position={[0, 1.05, 0.01]} rotation={[Math.PI / 2 + 0.14, 0, 0]}>
          <torusGeometry args={[0.155, 0.04, 12, 24]} />
          <meshStandardMaterial color={BIDV_POLO_DARK} roughness={0.5} />
        </mesh>
        {/* Cute rounded front buttons */}
        <mesh position={[0, 0.96, 0.22]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.9, 0.228]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} />
        </mesh>

        {/* Official BIDV Chest Emblem (with 45-deg golden apricot blossom) */}
        <mesh position={[0.115, 0.88, 0.222]} rotation={[0, 0.34, 0]}>
          <planeGeometry args={[0.175, 0.07]} />
          <meshBasicMaterial map={chestLogoTex} transparent />
        </mesh>

        {/* Stubby Cute Rounded Chibi Arms (Emerald Polo Short Sleeve + White Trim + Skin Arm/Hand) */}
        <group ref={leftArmRef} position={[-0.29, 0.96, 0]}>
          <mesh position={[-0.02, -0.05, 0]} rotation={[0, 0, -0.22]} castShadow>
            <capsuleGeometry args={[0.085, 0.09, 10, 14]} />
            <meshStandardMaterial color={BIDV_POLO} roughness={0.55} />
          </mesh>
          <mesh
            position={[-0.04, -0.14, 0]}
            rotation={[Math.PI / 2, -0.22, 0]}
          >
            <torusGeometry args={[0.076, 0.015, 8, 18]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
          <mesh position={[-0.055, -0.24, 0]} rotation={[0, 0, -0.1]} castShadow>
            <capsuleGeometry args={[0.062, 0.11, 10, 14]} />
            <meshStandardMaterial color={SKIN_TONE} roughness={0.55} />
          </mesh>
          <mesh position={[-0.065, -0.34, 0.015]} castShadow>
            <sphereGeometry args={[0.078, 14, 14]} />
            <meshStandardMaterial color={SKIN_TONE} roughness={0.55} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.29, 0.96, 0]}>
          <mesh position={[0.02, -0.05, 0]} rotation={[0, 0, 0.22]} castShadow>
            <capsuleGeometry args={[0.085, 0.09, 10, 14]} />
            <meshStandardMaterial color={BIDV_POLO} roughness={0.55} />
          </mesh>
          <mesh
            position={[0.04, -0.14, 0]}
            rotation={[Math.PI / 2, 0.22, 0]}
          >
            <torusGeometry args={[0.076, 0.015, 8, 18]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
          <mesh position={[0.055, -0.24, 0]} rotation={[0, 0, 0.1]} castShadow>
            <capsuleGeometry args={[0.062, 0.11, 10, 14]} />
            <meshStandardMaterial color={SKIN_TONE} roughness={0.55} />
          </mesh>
          <mesh position={[0.065, -0.34, 0.015]} castShadow>
            <sphereGeometry args={[0.078, 14, 14]} />
            <meshStandardMaterial color={SKIN_TONE} roughness={0.55} />
          </mesh>
          {/* Cute Frothy Golden Beer Mug held while chilling in Beer Lounge */}
          {isChillingWithBeer && (
            <group position={[0.07, -0.35, 0.11]} rotation={[0.68, 0, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.055, 0.048, 0.13, 12]} />
                <meshStandardMaterial color="#F59E0B" roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.112, 0]}>
                <cylinderGeometry args={[0.058, 0.055, 0.036, 12]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
              </mesh>
              <mesh position={[0.018, 0.132, 0.01]}>
                <sphereGeometry args={[0.028, 8, 8]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
              </mesh>
              <mesh position={[0.062, 0.045, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.032, 0.01, 8, 12, Math.PI]} />
                <meshStandardMaterial color="#FEF3C7" roughness={0.3} />
              </mesh>
            </group>
          )}
        </group>

        {/* Short Soft Neck */}
        <mesh position={[0, 1.09, 0]}>
          <capsuleGeometry args={[0.085, 0.06, 8, 14]} />
          <meshStandardMaterial color={SKIN_TONE} roughness={0.55} />
        </mesh>

        {/* ========= BIG ADORABLE CHIBI HEAD (Smooth Pixar Proportions) ========= */}
        <group ref={headRef} position={[0, 1.44, 0]}>
          {/* Plump Smooth Chibi Face Sphere */}
          <mesh scale={[1.06, 0.99, 0.98]} castShadow>
            <sphereGeometry args={[0.355, 28, 24]} />
            <meshStandardMaterial color={SKIN_TONE} roughness={0.52} />
          </mesh>

          {/* Soft Cute Chubby Cheek Contours */}
          <mesh position={[-0.2, -0.085, 0.265]} scale={[1.15, 0.72, 0.32]}>
            <sphereGeometry args={[0.07, 14, 12]} />
            <meshStandardMaterial
              color={CHEEK_BLUSH}
              transparent
              opacity={0.45}
              roughness={0.7}
            />
          </mesh>
          <mesh position={[0.2, -0.085, 0.265]} scale={[1.15, 0.72, 0.32]}>
            <sphereGeometry args={[0.07, 14, 12]} />
            <meshStandardMaterial
              color={CHEEK_BLUSH}
              transparent
              opacity={0.45}
              roughness={0.7}
            />
          </mesh>

          {/* Cute Rounded Ears */}
          <mesh position={[-0.365, -0.02, -0.01]} scale={[0.52, 0.88, 0.68]}>
            <sphereGeometry args={[0.09, 14, 12]} />
            <meshStandardMaterial color={SKIN_EAR} roughness={0.55} />
          </mesh>
          <mesh position={[0.365, -0.02, -0.01]} scale={[0.52, 0.88, 0.68]}>
            <sphereGeometry args={[0.09, 14, 12]} />
            <meshStandardMaterial color={SKIN_EAR} roughness={0.55} />
          </mesh>

          {/* Glossy Sculpted Chibi Swept-Back Hair (100% Smooth Organic Spheres & Capsules) */}
          <mesh position={[0, 0.085, -0.05]} scale={[1.09, 1.0, 1.06]} castShadow>
            <sphereGeometry
              args={[0.36, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.64]}
            />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.42} />
          </mesh>
          {/* Main Front Quiff Wave (matching BIDV reference hairstyle) */}
          <mesh
            position={[-0.06, 0.285, 0.155]}
            rotation={[0.2, 0.22, 0.16]}
            scale={[1.42, 0.72, 0.96]}
            castShadow
          >
            <sphereGeometry args={[0.185, 20, 16]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.38} />
          </mesh>
          <mesh
            position={[0.16, 0.245, 0.12]}
            rotation={[0.12, -0.28, -0.22]}
            scale={[1.1, 0.65, 0.88]}
            castShadow
          >
            <sphereGeometry args={[0.155, 18, 14]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.38} />
          </mesh>
          {/* Soft Back & Side Hair Volume */}
          <mesh position={[0, -0.01, -0.175]} scale={[1.06, 0.96, 0.78]} castShadow>
            <sphereGeometry args={[0.295, 20, 16]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.46} />
          </mesh>
          {/* Smooth Capsule Sideburns (no boxes!) */}
          <mesh position={[-0.33, 0.06, 0.055]} rotation={[0.1, 0, -0.08]}>
            <capsuleGeometry args={[0.048, 0.14, 8, 12]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.48} />
          </mesh>
          <mesh position={[0.33, 0.06, 0.055]} rotation={[0.1, 0, 0.08]}>
            <capsuleGeometry args={[0.048, 0.14, 8, 12]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.48} />
          </mesh>

          {/* Big Sparkling Chibi Eyes */}
          {[-0.122, 0.122].map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.312]}>
              {/* White Sclera */}
              <mesh scale={[1.02, 1.18, 0.42]}>
                <sphereGeometry args={[0.068, 16, 16]} />
                <meshStandardMaterial color="#ffffff" roughness={0.18} />
              </mesh>
              {/* Glossy Dark Iris */}
              <mesh position={[0, -0.004, 0.022]} scale={[1, 1.14, 0.48]}>
                <sphereGeometry args={[0.048, 16, 16]} />
                <meshStandardMaterial color="#181920" roughness={0.1} />
              </mesh>
              {/* Main Big Sparkle */}
              <mesh position={[0.016, 0.02, 0.042]}>
                <sphereGeometry args={[0.015, 10, 10]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              {/* Secondary Mini Sparkle */}
              <mesh position={[-0.014, -0.016, 0.041]}>
                <sphereGeometry args={[0.008, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}

          {/* Smooth Curved Eyebrows (Capsules, not boxes!) */}
          <mesh
            position={[-0.125, 0.125, 0.318]}
            rotation={[0, -0.18, Math.PI / 2 + 0.12]}
          >
            <capsuleGeometry args={[0.016, 0.082, 8, 12]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.5} />
          </mesh>
          <mesh
            position={[0.125, 0.125, 0.318]}
            rotation={[0, 0.18, Math.PI / 2 - 0.12]}
          >
            <capsuleGeometry args={[0.016, 0.082, 8, 12]} />
            <meshStandardMaterial color={HAIR_COLOR} roughness={0.5} />
          </mesh>

          {/* Cute Little Button Nose */}
          <mesh position={[0, -0.045, 0.352]} scale={[0.9, 0.85, 0.9]}>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshStandardMaterial color={SKIN_EAR} roughness={0.55} />
          </mesh>

          {/* Cheerful Chibi Smile */}
          <mesh position={[0, -0.12, 0.328]} rotation={[0.12, 0, Math.PI]}>
            <torusGeometry args={[0.062, 0.015, 10, 18, Math.PI]} />
            <meshStandardMaterial color="#C76A5E" roughness={0.45} />
          </mesh>
        </group>
      </group>

      {/* Floating HTML Nameplate Badge (White & BIDV Emerald Green) */}
      {showBadges && (
        <Html position={[0, 2.34, 0]} center zIndexRange={[25, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`group flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-md backdrop-blur-md transition-all whitespace-nowrap ${
              isWorking
                ? 'border-amber-400 bg-white/95 text-[#004D4A] ring-2 ring-amber-400/45 scale-105'
                : isSelected
                ? 'border-[#006B68] bg-[#006B68] text-white ring-2 ring-[#006B68]/30 scale-105'
                : 'border-[#B8D8D5] bg-white/92 text-[#0F2F2E] hover:border-[#006B68]'
            }`}
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              {isWorking && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-85" />
              )}
              <span
                className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                  isWorking
                    ? 'bg-orange-500 shadow-[0_0_8px_#f97316]'
                    : isSelected
                    ? 'bg-[#FFC62F]'
                    : 'bg-[#00A39B]'
                }`}
              />
            </span>
            <span>{agent.name}</span>
            {isWorking && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-700">
                Đang chạy
              </span>
            )}
          </button>
        </Html>
      )}
    </group>
  );
};
