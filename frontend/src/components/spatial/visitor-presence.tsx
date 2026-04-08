'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { spatialHumanModelForVisitor } from '@/lib/spatial-human-models';
import type { VisitorSilhouette } from '@/lib/spatial-visitor-prefs';
import { VisitorFigure } from './spatial-avatar-fallback';

/**
 * Full-body animated avatar that follows the camera orbit; walk cycle when the view moves.
 */
export function VisitorPresence(props: { silhouette: VisitorSilhouette }) {
  const group = useRef<THREE.Group>(null);
  const prevCam = useRef(new THREE.Vector3());
  const moveBlend = useRef(0);
  const modelUrl = spatialHumanModelForVisitor(props.silhouette);

  useFrame(({ camera }) => {
    const cam = camera.position;
    const deltaMove = cam.distanceTo(prevCam.current);
    prevCam.current.copy(cam);

    const moving = deltaMove > 0.0015;
    moveBlend.current = THREE.MathUtils.lerp(moveBlend.current, moving ? 1 : 0, 0.1);

    const angle = Math.atan2(cam.x, cam.z);
    const r = 4.35;
    const x = Math.sin(angle) * r;
    const z = Math.cos(angle) * r;
    const t = performance.now() * 0.001;
    const idleSway = Math.sin(t * 0.7) * 0.012 * (1 - moveBlend.current);

    if (group.current) {
      group.current.position.set(x, 0.02, z);
      group.current.rotation.y = angle + Math.PI;
      group.current.rotation.z = idleSway;
    }
  });

  return (
    <group ref={group}>
      <VisitorFigure silhouette={props.silhouette} modelUrl={modelUrl} moveBlendRef={moveBlend} />
    </group>
  );
}
