'use client';

import { useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import * as THREE from 'three';
import { clone as cloneSkinnedScene } from 'three/addons/utils/SkeletonUtils.js';

function pickIdleWalk(animations: THREE.AnimationClip[]) {
  const idle =
    animations.find((a) => /idle|stand|t-?pose/i.test(a.name)) ?? animations[0] ?? null;
  const walk =
    animations.find((a) => /walk/i.test(a.name)) ??
    animations.find((a) => /jog/i.test(a.name)) ??
    animations[Math.min(3, animations.length - 1)] ??
    null;
  return { idle, walk };
}

export type GltfSkinnedAvatarProps = {
  url: string;
  position?: [number, number, number];
  rotationY?: number;
  /** Scene units — Mixamo soldier is ~real-scale; ~0.034 matches prior abstract figures. */
  scale?: number;
  /** Direct 0–1 walk blend (camera-driven visitors). */
  moveBlend?: number;
  /** Or read blend each frame (avoids React re-renders). */
  moveBlendRef?: RefObject<number>;
  /** If false, idle only. */
  enableWalk?: boolean;
  castShadow?: boolean;
  /** Per-instance outfit tint so repeated GLBs don’t look cloned. */
  appearanceSeed?: number;
};

/**
 * Full-body skinned human from GLB (bundled `Soldier.glb` or Ready Player Me `.glb`).
 * Uses `SkeletonUtils.clone` so many instances can share one `useGLTF` cache.
 */
export function GltfSkinnedAvatar(props: GltfSkinnedAvatarProps) {
  const {
    url,
    position = [0, 0, 0],
    rotationY = 0,
    scale = 0.034,
    moveBlend = 0,
    moveBlendRef,
    enableWalk = true,
    castShadow = true,
    appearanceSeed = 0,
  } = props;

  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(url);
  const clone = useMemo(() => cloneSkinnedScene(scene) as THREE.Object3D, [scene]);

  useEffect(() => {
    clone.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = castShadow;
        m.receiveShadow = true;
      }
    });
  }, [clone, castShadow]);

  useEffect(() => {
    const seed = appearanceSeed;
    clone.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.material) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const raw of mats) {
        if (
          (raw instanceof THREE.MeshStandardMaterial || raw instanceof THREE.MeshPhysicalMaterial) &&
          raw.color
        ) {
          const c = raw.color.clone();
          c.offsetHSL(((seed * 17) % 12) * 0.028, 0, ((seed * 3) % 6) * 0.018 - 0.045);
          raw.color.copy(c);
        }
      }
    });
  }, [clone, appearanceSeed]);

  const { actions } = useAnimations(animations, group);
  const clips = useMemo(() => pickIdleWalk(animations), [animations]);
  const smoothBlend = useRef(0);

  useEffect(() => {
    const idleName = clips.idle?.name;
    const walkName = clips.walk?.name;
    if (idleName && actions[idleName]) {
      actions[idleName]!.reset().fadeIn(0.25).play();
    }
    if (enableWalk && walkName && actions[walkName] && walkName !== idleName) {
      actions[walkName]!.reset().fadeIn(0.25).play();
      actions[walkName]!.setEffectiveWeight(0);
    }
    return () => {
      Object.values(actions).forEach((a) => a?.fadeOut(0.2));
    };
  }, [actions, clips.idle?.name, clips.walk?.name, enableWalk]);

  useFrame((_s, dt) => {
    const raw = moveBlendRef ? moveBlendRef.current : moveBlend;
    const target = THREE.MathUtils.clamp(raw, 0, 1);
    smoothBlend.current = THREE.MathUtils.lerp(smoothBlend.current, target, 1 - Math.pow(0.002, dt * 60));
    const w = smoothBlend.current;

    const idleName = clips.idle?.name;
    const walkName = clips.walk?.name;
    if (idleName && actions[idleName]) {
      actions[idleName]!.setEffectiveWeight(1 - w);
    }
    if (enableWalk && walkName && actions[walkName]) {
      actions[walkName]!.setEffectiveWeight(walkName === idleName ? 0 : w);
    }
  });

  return (
    <group ref={group} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={clone} />
    </group>
  );
}

