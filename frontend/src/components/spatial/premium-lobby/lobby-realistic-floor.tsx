'use client';

import { useEffect, useState } from 'react';
import { MeshReflectorMaterial } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const MARBLE_1K = {
  map: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_01/marble_01_diff_1k.jpg',
  normalMap: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_01/marble_01_nor_gl_1k.jpg',
  roughnessMap: 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/marble_01/marble_01_rough_1k.jpg',
} as const;

const FLOOR_RADIUS = 31;
const FLOOR_SEGMENTS = 96;
const UV_REPEAT = 14;

type MarbleMaps = {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
};

/** Immediate fallback — polished stone without network textures. */
function MarbleFloorBasic() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <circleGeometry args={[FLOOR_RADIUS, FLOOR_SEGMENTS]} />
      <meshPhysicalMaterial
        color="#ebeae8"
        metalness={0.22}
        roughness={0.14}
        clearcoat={0.65}
        clearcoatRoughness={0.18}
        reflectivity={0.55}
        envMapIntensity={1.05}
      />
    </mesh>
  );
}

function ReflectorMarbleFloor({ maps }: { maps: MarbleMaps }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <circleGeometry args={[FLOOR_RADIUS, FLOOR_SEGMENTS]} />
      <MeshReflectorMaterial
        blur={[48, 48]}
        resolution={512}
        mixBlur={0.28}
        mixStrength={0.72}
        mirror={0.22}
        depthScale={0.65}
        minDepthThreshold={0.72}
        maxDepthThreshold={1.18}
        distortion={0.85}
        mixContrast={1.05}
        map={maps.map}
        normalMap={maps.normalMap}
        roughnessMap={maps.roughnessMap}
        roughness={1}
        metalness={0.12}
        color="#ffffff"
        envMapIntensity={1.12}
      />
    </mesh>
  );
}

/**
 * Polished lobby floor: real-time reflections + optional PBR marble maps from Poly Haven.
 * Falls back to a physical material if textures fail to load (offline / CORS / blockers).
 */
export function LobbyMarbleFloor() {
  const gl = useThree((s) => s.gl);
  const [maps, setMaps] = useState<MarbleMaps | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    (async () => {
      try {
        const [map, normalMap, roughnessMap] = await Promise.all([
          loader.loadAsync(MARBLE_1K.map),
          loader.loadAsync(MARBLE_1K.normalMap),
          loader.loadAsync(MARBLE_1K.roughnessMap),
        ]);
        if (cancelled) {
          map.dispose();
          normalMap.dispose();
          roughnessMap.dispose();
          return;
        }
        const maxA = Math.min(12, gl.capabilities.getMaxAnisotropy());
        for (const t of [map, normalMap, roughnessMap]) {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(UV_REPEAT, UV_REPEAT);
          t.anisotropy = maxA;
        }
        map.colorSpace = THREE.SRGBColorSpace;
        setMaps({ map, normalMap, roughnessMap });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [gl]);

  useEffect(() => {
    return () => {
      maps?.map.dispose();
      maps?.normalMap.dispose();
      maps?.roughnessMap.dispose();
    };
  }, [maps]);

  return (
    <group>
      {maps && !failed ? <ReflectorMarbleFloor maps={maps} /> : <MarbleFloorBasic />}
    </group>
  );
}
