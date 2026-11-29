import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AgentState } from '../../types/office';
import { getAgentTargetSpot } from './officeLayout';

interface AgentCharacterProps {
  agent: AgentState;
  agentIndex: number;
  totalAgents: number;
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
 * Generates the iconic BIDV Emerald Necktie + Golden 5-Petal Apricot Blossom texture
 * matching the BIDV Smart Banking AI Robot mascot.
 */
let cachedTieTexture: THREE.CanvasTexture | null = null;
function getBidvRobotTieTexture(): THREE.CanvasTexture {
  if (cachedTieTexture) return cachedTieTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 160);

    // Emerald necktie knot
    ctx.fillStyle = '#007B77';
    ctx.beginPath();
    ctx.moveTo(42, 8);
    ctx.lineTo(86, 8);
    ctx.lineTo(76, 36);
    ctx.lineTo(52, 36);
    ctx.closePath();
    ctx.fill();

    // Main emerald tie blade
    ctx.fillStyle = '#006B68';
    ctx.beginPath();
    ctx.moveTo(52, 36);
    ctx.lineTo(76, 36);
    ctx.lineTo(94, 114);
    ctx.lineTo(64, 152);
    ctx.lineTo(34, 114);
    ctx.closePath();
    ctx.fill();

    // Subtle bright teal border
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Official BIDV 5-petal golden apricot flower with inner 5-pointed star (45 deg tilt)
    const cx = 64;
    const cy = 96;
    const r = 20;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    const step = (Math.PI * 2) / 5;

    for (let i = 0; i < 5; i += 1) {
      const a = i * step;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, r * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFC62F';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    }

    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const oa = i * step;
      const ma = oa + step * 0.5;
      const ox = Math.cos(oa) * r * 0.64;
      const oy = Math.sin(oa) * r * 0.64;
      const ix = Math.cos(ma) * r * 0.34;
      const iy = Math.sin(ma) * r * 0.34;
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
      ctx.quadraticCurveTo(ix * 1.15, iy * 1.15, ix, iy);
    }
    ctx.closePath();
    ctx.fillStyle = '#006B68';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTieTexture = tex;
  return tex;
}

const ROBOT_WHITE = '#F8FCFC';
const BIDV_EMERALD = '#006B68';
const BIDV_TEAL_BRIGHT = '#009E97';
const BIDV_VISOR = '#004A47';
const BIDV_GOLD = '#FFC62F';
const EYE_CYAN = '#B5FFFF';

export const AgentCharacter: React.FC<AgentCharacterProps> = ({
  agent,
  agentIndex,
  totalAgents,
  isSelected,
  showBadges,
  onSelect,
}) => {
  const initialSpot = useMemo(
    () => getAgentTargetSpot(agentIndex, totalAgents, agent.zone),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const tieTex = useMemo(() => getBidvRobotTieTexture(), []);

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

    const targetSpot = getAgentTargetSpot(agentIndex, totalAgents, agent.zone);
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

    // Smooth lively AI Robot hover-bob & cheerful motion
    if (bodyRef.current) {
      if (isMoving) {
        bodyRef.current.position.y = 0.04 + Math.abs(Math.sin(t * 12)) * 0.1;
        bodyRef.current.rotation.z = Math.sin(t * 12) * 0.06;
        bodyRef.current.rotation.x = 0.07;
      } else if (agent.status === 'working' && agent.zone === 'desk') {
        bodyRef.current.position.y = 0.02 + Math.sin(t * 6) * 0.02;
        bodyRef.current.rotation.z = 0;
        bodyRef.current.rotation.x = 0.08;
      } else {
        bodyRef.current.position.y = 0.04 + Math.sin(t * 2.6) * 0.045;
        bodyRef.current.rotation.z = Math.sin(t * 1.4) * 0.03;
        bodyRef.current.rotation.x = 0;
      }
    }

    if (headRef.current) {
      if (agent.status === 'working' && agent.zone === 'desk') {
        headRef.current.rotation.x = 0.08 + Math.sin(t * 4.5) * 0.04;
        headRef.current.rotation.y = Math.sin(t * 2.4) * 0.09;
      } else if (!isMoving) {
        headRef.current.rotation.x = Math.sin(t * 1.6) * 0.04;
        headRef.current.rotation.y = Math.sin(t * 1.1) * 0.16;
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
        const swing = Math.sin(t * 12) * 0.52;
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
        leftArmRef.current.rotation.x = -swing * 0.85;
        rightArmRef.current.rotation.x = swing * 0.85;
      } else if (agent.status === 'working' && agent.zone === 'desk') {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = -0.9 + Math.sin(t * 15) * 0.16;
        rightArmRef.current.rotation.x = -0.9 + Math.cos(t * 15) * 0.16;
      } else if (agent.zone === 'lounge') {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
        leftArmRef.current.rotation.x = Math.sin(t * 2) * 0.08;
        rightArmRef.current.rotation.x = -0.72 + Math.sin(t * 2.6) * 0.16;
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
      {/* Soft cyan-emerald floor shadow */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#004D4A" transparent opacity={0.2} />
      </mesh>

      {/* Selection / Working Aura Ring */}
      {(isSelected || isWorking) && (
        <mesh ref={auraRef} position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.6, 28]} />
          <meshBasicMaterial
            color={isWorking ? '#F59E0B' : '#008A85'}
            transparent
            opacity={isWorking ? 0.92 : 0.78}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* ========= BIDV SMART BANKING AI ROBOT MASCOT ========= */}
      <group ref={bodyRef}>
        {/* Cute Glossy White Robot Legs + BIDV Emerald Glowing Feet */}
        <group ref={leftLegRef} position={[-0.14, 0.36, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.12, 10, 16]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.22} metalness={0.08} />
          </mesh>
          <mesh position={[0, -0.28, 0.03]} scale={[1.05, 0.68, 1.32]} castShadow>
            <sphereGeometry args={[0.108, 16, 12]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.2} metalness={0.1} />
          </mesh>
          {/* Glowing Emerald Foot Sole Ring */}
          <mesh position={[0, -0.32, 0.04]} scale={[0.92, 0.32, 1.1]}>
            <sphereGeometry args={[0.095, 14, 10]} />
            <meshStandardMaterial
              color={BIDV_TEAL_BRIGHT}
              emissive={BIDV_TEAL_BRIGHT}
              emissiveIntensity={0.65}
              roughness={0.25}
            />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.14, 0.36, 0]}>
          <mesh position={[0, -0.14, 0]} castShadow>
            <capsuleGeometry args={[0.09, 0.12, 10, 16]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.22} metalness={0.08} />
          </mesh>
          <mesh position={[0, -0.28, 0.03]} scale={[1.05, 0.68, 1.32]} castShadow>
            <sphereGeometry args={[0.108, 16, 12]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.2} metalness={0.1} />
          </mesh>
          <mesh position={[0, -0.32, 0.04]} scale={[0.92, 0.32, 1.1]}>
            <sphereGeometry args={[0.095, 14, 10]} />
            <meshStandardMaterial
              color={BIDV_TEAL_BRIGHT}
              emissive={BIDV_TEAL_BRIGHT}
              emissiveIntensity={0.65}
              roughness={0.25}
            />
          </mesh>
        </group>

        {/* Glossy White Rounded Robot Torso */}
        <mesh position={[0, 0.72, 0]} scale={[1.06, 1.05, 0.94]} castShadow>
          <capsuleGeometry args={[0.255, 0.19, 14, 24]} />
          <meshStandardMaterial color={ROBOT_WHITE} roughness={0.2} metalness={0.08} />
        </mesh>

        {/* BIDV Emerald Collar Ring Around Robot Neck */}
        <mesh position={[0, 0.985, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.185, 0.036, 12, 24]} />
          <meshStandardMaterial color={BIDV_EMERALD} roughness={0.35} />
        </mesh>

        {/* Iconic BIDV Emerald Necktie with Golden Apricot Blossom on Chest */}
        <mesh position={[0, 0.76, 0.25]} rotation={[-0.08, 0, 0]}>
          <planeGeometry args={[0.22, 0.28]} />
          <meshBasicMaterial map={tieTex} transparent />
        </mesh>

        {/* Cute Glossy White Robot Arms with Emerald Shoulder Rings */}
        <group ref={leftArmRef} position={[-0.31, 0.87, 0]}>
          {/* Emerald shoulder joint ring */}
          <mesh position={[0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.088, 0.024, 10, 18]} />
            <meshStandardMaterial color={BIDV_EMERALD} roughness={0.35} />
          </mesh>
          {/* Rounded white robot arm */}
          <mesh position={[-0.06, -0.14, 0]} rotation={[0, 0, -0.35]} castShadow>
            <capsuleGeometry args={[0.072, 0.19, 10, 16]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.22} metalness={0.08} />
          </mesh>
          <mesh position={[-0.12, -0.27, 0.01]} castShadow>
            <sphereGeometry args={[0.076, 14, 14]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.2} />
          </mesh>
        </group>

        <group ref={rightArmRef} position={[0.31, 0.87, 0]}>
          <mesh position={[-0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.088, 0.024, 10, 18]} />
            <meshStandardMaterial color={BIDV_EMERALD} roughness={0.35} />
          </mesh>
          <mesh position={[0.06, -0.14, 0]} rotation={[0, 0, 0.35]} castShadow>
            <capsuleGeometry args={[0.072, 0.19, 10, 16]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.22} metalness={0.08} />
          </mesh>
          <mesh position={[0.12, -0.27, 0.01]} castShadow>
            <sphereGeometry args={[0.076, 14, 14]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.2} />
          </mesh>

          {/* Cute Frothy Golden Beer Mug held while chilling in Beer Lounge */}
          {isChillingWithBeer && (
            <group position={[0.13, -0.28, 0.11]} rotation={[0.72, 0, 0]}>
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

        {/* ========= ICONIC BIDV AI ROBOT HELMET HEAD ========= */}
        <group ref={headRef} position={[0, 1.38, 0]}>
          {/* Glossy Pure-White Oversized Helmet Sphere */}
          <mesh scale={[1.16, 1.0, 1.02]} castShadow>
            <sphereGeometry args={[0.375, 28, 24]} />
            <meshStandardMaterial color={ROBOT_WHITE} roughness={0.18} metalness={0.1} />
          </mesh>

          {/* Signature Glowing Golden Forehead Crown Arc (matching BIDV Robot image!) */}
          <mesh
            position={[0, 0.19, 0.215]}
            rotation={[-0.35, 0, 0]}
            scale={[1.28, 0.62, 0.65]}
          >
            <sphereGeometry args={[0.215, 22, 16]} />
            <meshStandardMaterial
              color={BIDV_GOLD}
              emissive="#F59E0B"
              emissiveIntensity={0.42}
              roughness={0.25}
            />
          </mesh>

          {/* Recessed Glossy Dark-Emerald Face Visor Screen */}
          <mesh position={[0, -0.025, 0.155]} scale={[1.12, 0.86, 0.82]}>
            <sphereGeometry args={[0.315, 24, 20]} />
            <meshStandardMaterial
              color={BIDV_VISOR}
              emissive="#003634"
              emissiveIntensity={0.35}
              roughness={0.12}
              metalness={0.25}
            />
          </mesh>

          {/* Bright Cyan-Teal Glowing Rim Framing the Visor */}
          <mesh position={[0, -0.025, 0.355]} scale={[1.16, 0.86, 1]}>
            <torusGeometry args={[0.24, 0.015, 10, 28]} />
            <meshStandardMaterial
              color="#2DD4BF"
              emissive="#14B8A6"
              emissiveIntensity={isWorking ? 1.4 : 0.7}
            />
          </mesh>

          {/* Big Cute Glowing Cyan-White Oval Robot Eyes */}
          {[-0.125, 0.125].map((ex, i) => (
            <group key={i} position={[ex, 0.015, 0.388]}>
              {/* Outer soft cyan halo */}
              <mesh scale={[1.0, 1.28, 0.35]}>
                <sphereGeometry args={[0.068, 16, 16]} />
                <meshStandardMaterial
                  color={isWorking ? '#FFE082' : '#5EEAD4'}
                  emissive={isWorking ? '#F59E0B' : '#2DD4BF'}
                  emissiveIntensity={1.25}
                />
              </mesh>
              {/* Bright white glowing core */}
              <mesh position={[0, 0, 0.014]} scale={[0.78, 1.06, 0.35]}>
                <sphereGeometry args={[0.056, 14, 14]} />
                <meshBasicMaterial color={isWorking ? '#FFFBEB' : EYE_CYAN} />
              </mesh>
            </group>
          ))}

          {/* Happy Glowing White Curved Robot Smile (D-shape) */}
          <mesh position={[0, -0.105, 0.398]} rotation={[0.1, 0, Math.PI]}>
            <torusGeometry args={[0.052, 0.018, 10, 18, Math.PI]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>

          {/* Iconic Yellow + Emerald Side Ear-Pods / Headphones */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * 0.425, -0.01, 0.01]}
              rotation={[0, 0, side * 0.14]}
            >
              {/* Golden Yellow Outer Ear-Cup */}
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.135, 0.15, 0.085, 18]} />
                <meshStandardMaterial
                  color={BIDV_GOLD}
                  emissive="#F59E0B"
                  emissiveIntensity={0.25}
                  roughness={0.28}
                />
              </mesh>
              {/* Emerald Teal Glowing Inner Ear Cap */}
              <mesh position={[side * 0.045, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.098, 0.108, 0.04, 18]} />
                <meshStandardMaterial
                  color={BIDV_TEAL_BRIGHT}
                  emissive={BIDV_TEAL_BRIGHT}
                  emissiveIntensity={isWorking ? 1.2 : 0.55}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Floating HTML Nameplate Badge (White & BIDV Emerald Green) */}
      {showBadges && (
        <Html position={[0, 2.28, 0]} center zIndexRange={[25, 0]}>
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
