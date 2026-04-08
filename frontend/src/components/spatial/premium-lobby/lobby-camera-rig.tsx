'use client';

import { useThree, useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type OrbitLike = {
  enabled: boolean;
  target: THREE.Vector3;
  update: () => void;
};

/** One cinematic ease-in on first lobby view after the visitor enters; then OrbitControls take over. */
export function LobbyCameraRig(props: { active: boolean; darkVenue: boolean; durationSec?: number }) {
  const { camera, controls } = useThree();
  const oc = controls as OrbitLike | null;
  const t = useRef(0);
  const phase = useRef<'idle' | 'running' | 'done'>('idle');
  const introHasPlayed = useRef(false);
  const fromPos = useRef(new THREE.Vector3(0, 13.5, 24.5));
  const toPos = useRef(new THREE.Vector3());
  const fromTarget = useRef(new THREE.Vector3(0, 3.2, -5.5));
  const toTarget = useRef(new THREE.Vector3());
  const tmpP = useRef(new THREE.Vector3());
  const tmpT = useRef(new THREE.Vector3());
  const dur = props.durationSec ?? 3.65;

  useEffect(() => {
    toPos.current.set(0, props.darkVenue ? 5.45 : 5.85, 13.2);
    toTarget.current.set(0, 2.15, -4.2);
  }, [props.darkVenue]);

  useEffect(() => {
    if (!props.active) {
      phase.current = 'idle';
      t.current = 0;
      return;
    }
    if (introHasPlayed.current) {
      phase.current = 'done';
      camera.position.copy(toPos.current);
      if (oc) {
        oc.target.copy(toTarget.current);
        oc.enabled = true;
        oc.update();
      }
      return;
    }
    phase.current = 'running';
    t.current = 0;
    camera.position.copy(fromPos.current);
    if (oc) {
      oc.target.copy(fromTarget.current);
      oc.enabled = false;
      oc.update();
    }
  }, [props.active, camera, oc]);

  useFrame((_, delta) => {
    if (!props.active || phase.current !== 'running') return;
    t.current += delta;
    const u = Math.min(1, t.current / dur);
    const ease = 1 - Math.pow(1 - u, 3);
    tmpP.current.lerpVectors(fromPos.current, toPos.current, ease);
    tmpT.current.lerpVectors(fromTarget.current, toTarget.current, ease);
    camera.position.copy(tmpP.current);
    if (oc) {
      oc.target.copy(tmpT.current);
      oc.update();
    }
    if (u >= 1) {
      phase.current = 'done';
      introHasPlayed.current = true;
      if (oc) oc.enabled = true;
    }
  });

  return null;
}
