import type { Bounds } from '../model/graph';

export const MIN_ZOOM = 0.3;
export const MAX_ZOOM = 2.5;

export const clampZoom = (s: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, s));

export interface Camera {
  /** Screen position of canvas point (0, 0). */
  ox: number;
  oy: number;
  scale: number;
}

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** Camera that shows `bounds` centred in a `width` x `height` viewport. */
export function fitCamera(
  bounds: Bounds | null,
  width: number,
  height: number,
  insets: Insets = { top: 0, bottom: 0, left: 0, right: 0 },
  maxScale = 1.2,
): Camera {
  const w = Math.max(1, width - insets.left - insets.right);
  const h = Math.max(1, height - insets.top - insets.bottom);
  const cxScreen = insets.left + w / 2;
  const cyScreen = insets.top + h / 2;
  if (!bounds) return { ox: cxScreen, oy: cyScreen, scale: 1 };
  const bw = Math.max(1, bounds.maxX - bounds.minX);
  const bh = Math.max(1, bounds.maxY - bounds.minY);
  const scale = clampZoom(Math.min(w / bw, h / bh, maxScale));
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  return { ox: cxScreen - cx * scale, oy: cyScreen - cy * scale, scale };
}

/** Zoom by `factor`, keeping the screen point (fx, fy) still. */
export function zoomAround(cam: Camera, factor: number, fx: number, fy: number): Camera {
  'worklet';
  const scale = Math.max(0.3, Math.min(2.5, cam.scale * factor));
  const k = scale / cam.scale;
  return { scale, ox: fx - (fx - cam.ox) * k, oy: fy - (fy - cam.oy) * k };
}

export function screenToWorld(cam: Camera, sx: number, sy: number) {
  'worklet';
  return { x: (sx - cam.ox) / cam.scale, y: (sy - cam.oy) / cam.scale };
}
