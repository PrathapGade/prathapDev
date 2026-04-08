import type { VisitorSilhouette } from '@/lib/spatial-visitor-prefs';

/** Bundled Mixamo soldier (human mesh + idle / walk / run). Add `public/models/soldier.glb` or set env URLs for full-body people. */
export const SPATIAL_DEFAULT_HUMAN_GLB = '/models/soldier.glb';

/**
 * Visitor model: optional Ready Player Me (or any) full-body `.glb` per silhouette.
 * Example: `https://models.readyplayer.me/<id>.glb?quality=medium`
 */
export function spatialHumanModelForVisitor(s: VisitorSilhouette): string {
  const fem = process.env.NEXT_PUBLIC_SPATIAL_AVATAR_FEMININE_URL;
  const mas = process.env.NEXT_PUBLIC_SPATIAL_AVATAR_MASCULINE_URL;
  const neu = process.env.NEXT_PUBLIC_SPATIAL_AVATAR_NEUTRAL_URL;
  if (s === 'feminine' && fem) return fem;
  if (s === 'masculine' && mas) return mas;
  if (s === 'neutral' && neu) return neu;
  return SPATIAL_DEFAULT_HUMAN_GLB;
}

/** Greeters / audience — override with your own `.glb` if needed. */
export function spatialNpcHumanGlb(): string {
  return process.env.NEXT_PUBLIC_SPATIAL_NPC_MODEL_URL || SPATIAL_DEFAULT_HUMAN_GLB;
}
