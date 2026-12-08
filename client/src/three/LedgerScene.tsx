// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';

type SceneTones = { brand: string; brass: string; surface: string; surface2: string; rule: string };
type BoxProps = { size: [number, number, number]; position: [number, number, number]; color: string; roughness?: number; metalness?: number };

function Box({ size, position, color, roughness = 0.9, metalness = 0 }: BoxProps) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness}/>
  </mesh>;
}

function canUseScene() {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (device.connection?.saveData || (device.deviceMemory && device.deviceMemory <= 4)) return false;
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

function LedgerModel({ tones }: { tones: SceneTones }) {
  return <group rotation={[-0.12, -0.42, 0]} position={[0, -0.14, 0]}>
    <group rotation={[0.05, 0, -0.04]}>
      <Box size={[2.65, 0.32, 1.92]} position={[0, 0.03, 0]} color={tones.brand}/>
      <Box size={[2.42, 0.1, 1.68]} position={[0, 0.21, 0]} color={tones.surface} roughness={0.96}/>
      <Box size={[2.36, 0.08, 1.62]} position={[0, 0.3, 0]} color={tones.surface2} roughness={0.96}/>
      <Box size={[0.16, 0.42, 1.94]} position={[-1.18, 0.07, 0]} color={tones.brand}/>
      <Box size={[0.2, 0.11, 1.98]} position={[0.87, 0.23, 0]} color={tones.brass} roughness={0.36} metalness={0.68}/>
      <Box size={[0.31, 0.09, 0.34]} position={[0.87, 0.31, 0]} color={tones.brass} roughness={0.32} metalness={0.7}/>
    </group>
    <group position={[-0.08, 0.81, -0.14]} rotation={[-0.12, 0.05, 0.18]}>
      <Box size={[1.32, 0.055, 1.02]} position={[0, 0, 0]} color={tones.surface}/>
      <Box size={[0.58, 0.012, 0.035]} position={[-0.28, 0.034, -0.26]} color={tones.rule}/>
      <Box size={[0.94, 0.012, 0.024]} position={[0, 0.034, -0.08]} color={tones.rule}/>
      <Box size={[0.84, 0.012, 0.024]} position={[-0.05, 0.034, 0.1]} color={tones.rule}/>
      <Box size={[0.46, 0.012, 0.024]} position={[-0.24, 0.034, 0.29]} color={tones.rule}/>
    </group>
    <group position={[0.73, 0.57, 0.2]} rotation={[-0.08, 0.08, -0.18]}>
      <Box size={[0.94, 0.045, 0.72]} position={[0, 0, 0]} color={tones.surface}/>
      <Box size={[0.49, 0.01, 0.025]} position={[-0.18, 0.028, -0.16]} color={tones.rule}/>
      <Box size={[0.65, 0.01, 0.02]} position={[0, 0.028, 0.02]} color={tones.rule}/>
      <Box size={[0.52, 0.01, 0.02]} position={[-0.06, 0.028, 0.18]} color={tones.rule}/>
    </group>
  </group>;
}

export default function LedgerScene() {
  const [tones, setTones] = useState<SceneTones | null>(null);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(canUseScene());
    const root = getComputedStyle(document.documentElement);
    setTones({
      brand: root.getPropertyValue('--brand').trim(),
      brass: root.getPropertyValue('--brass').trim(),
      surface: root.getPropertyValue('--surface').trim(),
      surface2: root.getPropertyValue('--surface-2').trim(),
      rule: root.getPropertyValue('--rule-strong').trim(),
    });
  }, []);
  if (!enabled || !tones || Object.values(tones).some(value => !value)) return null;
  return <div className="ledger-scene" aria-hidden="true">
    <Canvas frameloop="demand" dpr={[1, 1.35]} camera={{ position: [3.35, 2.65, 4.5], fov: 35 }} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}>
      <ambientLight intensity={1.2}/>
      <directionalLight position={[3.5, 5, 4]} intensity={2.1}/>
      <directionalLight position={[-4, 2, -3]} intensity={0.55}/>
      <LedgerModel tones={tones}/>
    </Canvas>
  </div>;
}
