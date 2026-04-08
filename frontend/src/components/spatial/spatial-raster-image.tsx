'use client';

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { DoubleSide } from 'three';
import { resolveSpatialAssetUrl } from '@/lib/spatial-texture-url';

type Status = 'loading' | 'ready' | 'error';

/**
 * Loads images via HTMLImageElement + THREE.Texture — works for SVG/PNG/JPEG where TextureLoader fails on SVG GPU upload.
 */
export function SpatialRasterImage(props: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  /** World units: width, height. */
  size: [number, number];
  transparent?: boolean;
  toneMapped?: boolean;
}) {
  const [status, setStatus] = useState<Status>('loading');
  const [map, setMap] = useState<THREE.Texture | null>(null);
  const abs = resolveSpatialAssetUrl(props.url);

  useEffect(() => {
    if (!abs) {
      setMap((t) => {
        t?.dispose();
        return null;
      });
      setStatus('error');
      return;
    }

    setStatus('loading');
    setMap((t) => {
      t?.dispose();
      return null;
    });

    let cancelled = false;
    const img = new window.Image();
    if (!abs.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }

    const onLoad = () => {
      if (cancelled) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      setMap(tex);
      setStatus('ready');
    };

    const onError = () => {
      if (cancelled) return;
      setMap((t) => {
        t?.dispose();
        return null;
      });
      setStatus('error');
    };

    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
    img.src = abs;

    return () => {
      cancelled = true;
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
      setMap((t) => {
        t?.dispose();
        return null;
      });
    };
  }, [abs]);

  const rot = props.rotation ?? [0, 0, 0];

  if (status !== 'ready' || !map) {
    return (
      <mesh position={props.position} rotation={rot}>
        <planeGeometry args={props.size} />
        <meshStandardMaterial
          color={status === 'error' ? '#475569' : '#94a3b8'}
          metalness={0.06}
          roughness={0.55}
          emissive="#1e40af"
          emissiveIntensity={status === 'error' ? 0.02 : 0.06}
          transparent={props.transparent}
          opacity={props.transparent ? 0.85 : 1}
          side={DoubleSide}
        />
      </mesh>
    );
  }

  return (
    <mesh position={props.position} rotation={rot}>
      <planeGeometry args={props.size} />
      <meshStandardMaterial
        map={map}
        transparent={props.transparent ?? true}
        toneMapped={props.toneMapped ?? true}
        roughness={0.45}
        metalness={0.05}
        side={DoubleSide}
        depthWrite={!(props.transparent ?? true)}
      />
    </mesh>
  );
}
