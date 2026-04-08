'use client';

import { Component, type ErrorInfo, type MutableRefObject, type ReactNode, Suspense } from 'react';
import type { VisitorSilhouette } from '@/lib/spatial-visitor-prefs';
import { AbstractFigure } from './figures/abstract-figure';
import { GltfSkinnedAvatar } from './gltf-skinned-avatar';

type EBProps = { children: ReactNode; fallback: ReactNode };

type EBState = { failed: boolean };

/** Catches useGLTF / skinned mesh load errors so the hall still shows human silhouettes. */
export class SpatialAvatarErrorBoundary extends Component<EBProps, EBState> {
  state: EBState = { failed: false };

  static getDerivedStateFromError(): EBState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[spatial] GLB avatar failed, using figure fallback:', error?.message, info?.componentStack?.slice(0, 200));
    }
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

const SUITS = ['slate', 'navy', 'frost', 'charcoal', 'wine'] as const;
const SILS: VisitorSilhouette[] = ['neutral', 'feminine', 'masculine'];

export function SpatialNpcFigure(props: {
  position: [number, number, number];
  rotationY?: number;
  /** Distinct look per NPC. */
  npcIndex?: number;
  gltfScale?: number;
  /** AbstractFigure scale when GLB missing or loading (~0.9–1.05 matches hall). */
  figureScale?: number;
  url: string;
}) {
  const i = props.npcIndex ?? 0;
  const suit = SUITS[i % SUITS.length];
  const silhouette = SILS[i % SILS.length];
  const figScale = props.figureScale ?? 0.94;
  const gltfScale = props.gltfScale ?? 0.032;

  const fallback = (
    <AbstractFigure
      position={props.position}
      rotationY={props.rotationY}
      scale={figScale}
      suit={suit}
      silhouette={silhouette}
    />
  );

  return (
    <SpatialAvatarErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GltfSkinnedAvatar
          url={props.url}
          position={props.position}
          rotationY={props.rotationY}
          scale={gltfScale}
          moveBlend={0}
          enableWalk={false}
          appearanceSeed={i * 19 + 3}
        />
      </Suspense>
    </SpatialAvatarErrorBoundary>
  );
}

export function VisitorFigure(props: {
  silhouette: VisitorSilhouette;
  modelUrl: string;
  moveBlendRef: MutableRefObject<number>;
}) {
  const fallback = (
    <AbstractFigure position={[0, 0, 0]} rotationY={0} scale={1.02} suit="navy" silhouette={props.silhouette} />
  );

  return (
    <SpatialAvatarErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GltfSkinnedAvatar
          url={props.modelUrl}
          position={[0, 0, 0]}
          rotationY={0}
          scale={0.036}
          moveBlendRef={props.moveBlendRef}
        />
      </Suspense>
    </SpatialAvatarErrorBoundary>
  );
}
