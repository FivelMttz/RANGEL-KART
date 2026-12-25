import Phaser from 'phaser';
import type { Mode7CameraState } from './mode7';
import { CURB_WIDTH, type CircuitTrack } from './track';

export type SlpWallTextureKey =
  | 'slp_wall_seg1_left'
  | 'slp_wall_seg1_right'
  | 'slp_wall_seg2_left'
  | 'slp_wall_seg2_right'
  | 'slp_wall_seg3_left'
  | 'slp_wall_seg4_left'
  | 'slp_wall_seg4_right'
  | 'slp_wall_seg5_left'
  | 'slp_wall_seg5_right'
  | 'slp_wall_seg6_right'
  | 'slp_wall_seg7_left'
  | 'slp_wall_seg7_right'
  | 'slp_wall_seg8_left'
  | 'slp_wall_seg8_right'
  | 'slp_wall_seg9_left'
  | 'slp_wall_seg9_right';

export const SLP_WALL_TEXTURE_LIST: ReadonlyArray<{ key: SlpWallTextureKey; path: string }> = [
  { key: 'slp_wall_seg1_left', path: 'assets/backgrounds/slp_wall_seg1_left.png' },
  { key: 'slp_wall_seg1_right', path: 'assets/backgrounds/slp_wall_seg1_right.png' },
  { key: 'slp_wall_seg2_left', path: 'assets/backgrounds/slp_wall_seg2_left.png' },
  { key: 'slp_wall_seg2_right', path: 'assets/backgrounds/slp_wall_seg2_right.png' },
  { key: 'slp_wall_seg3_left', path: 'assets/backgrounds/slp_wall_seg3_left.png' },
  { key: 'slp_wall_seg4_left', path: 'assets/backgrounds/slp_wall_seg4_left.png' },
  { key: 'slp_wall_seg4_right', path: 'assets/backgrounds/slp_wall_seg4_right.png' },
  { key: 'slp_wall_seg5_left', path: 'assets/backgrounds/slp_wall_seg5_left.png' },
  { key: 'slp_wall_seg5_right', path: 'assets/backgrounds/slp_wall_seg5_right.png' },
  { key: 'slp_wall_seg6_right', path: 'assets/backgrounds/slp_wall_seg6_right.png' },
  { key: 'slp_wall_seg7_left', path: 'assets/backgrounds/slp_wall_seg7_left.png' },
  { key: 'slp_wall_seg7_right', path: 'assets/backgrounds/slp_wall_seg7_right.png' },
  { key: 'slp_wall_seg8_left', path: 'assets/backgrounds/slp_wall_seg8_left.png' },
  { key: 'slp_wall_seg8_right', path: 'assets/backgrounds/slp_wall_seg8_right.png' },
  { key: 'slp_wall_seg9_left', path: 'assets/backgrounds/slp_wall_seg9_left.png' },
  { key: 'slp_wall_seg9_right', path: 'assets/backgrounds/slp_wall_seg9_right.png' },
];

export interface SlpWallSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  u0: number;
  u1: number;
  nx: number;
  ny: number;
  side: -1 | 1;
  texKey: SlpWallTextureKey;
  height: number;
}

/**
 * Lateral distance beyond the outer edge of the red-and-white curb where the continuous
 * street facade walls stand. Leaves ~54 world units of concrete sidewalk for parked cars,
 * food carts, trees, and utility poles.
 */
export const SLP_WALL_OFFSET_EXTRA = 54;
export const SLP_WALL_HEIGHT = 160;

const NEAR_Z = 14;
const MAX_WALL_DEPTH = 2150;
const WALL_TILE_WORLD_LEN = SLP_WALL_HEIGHT * 4; // 4:1 strip aspect ratio -> 640 world units per full block cycle

/**
 * Maps a track point progress fraction [0..1) and street side (-1 left, +1 right)
 * to the matching San Luis Potosí neighborhood facade strip (IMAGEN 01..10 complete master loop).
 */
function pickSlpWallTexture(frac: number, side: -1 | 1): SlpWallTextureKey {
  // Segment 1: García Diego Start/Finish (IMAGEN 01) — includes grid behind start line
  if (frac < 0.135 || frac >= 0.945) {
    return side === -1 ? 'slp_wall_seg1_left' : 'slp_wall_seg1_right';
  }
  // Segment 2: Primera curva onto Leona Vicario (IMAGEN 02)
  if (frac < 0.215) {
    return side === -1 ? 'slp_wall_seg2_left' : 'slp_wall_seg2_right';
  }
  // Segment 3: Leona Vicario straight (IMAGEN 03)
  if (frac < 0.325) {
    return side === -1 ? 'slp_wall_seg3_left' : 'slp_wall_seg2_right';
  }
  // Segment 4: Leona Vicario GP mid-block (IMAGEN 04)
  if (frac < 0.435) {
    return side === -1 ? 'slp_wall_seg4_left' : 'slp_wall_seg4_right';
  }
  // Segment 5: Leona Vicario north corner onto Ignacio Martínez (IMAGEN 05)
  if (frac < 0.525) {
    return side === -1 ? 'slp_wall_seg5_left' : 'slp_wall_seg5_right';
  }
  // Segment 6: Ignacio Martínez intersection (yellow crosswalk, ALTO right, red/white brick building right)
  if (frac < 0.64) {
    return side === -1 ? 'slp_wall_seg4_left' : 'slp_wall_seg6_right';
  }
  // Segment 7: Ignacio Mora GP (red-brown bougainvillea wall & yellow/cream house left; white modern house right)
  if (frac < 0.745) {
    return side === -1 ? 'slp_wall_seg7_left' : 'slp_wall_seg7_right';
  }
  // Segment 8: Albino García / Tomasa GP (red brick apartments & salmon house left; cheering crowd + stone wall right)
  if (frac < 0.85) {
    return side === -1 ? 'slp_wall_seg8_left' : 'slp_wall_seg8_right';
  }
  // Segments 9–10: Tomasa Estévez GP (white walls w/ metal/blue gates left; white/green-trimmed houses right)
  return side === -1 ? 'slp_wall_seg9_left' : 'slp_wall_seg9_right';
}

/**
 * Builds two smooth, continuous closed polylines of 3D vertical street facade walls
 * lining the left and right sidewalks of Circuito Los Ángeles (zero bare desert gaps).
 */
export function buildSlpWallSegments(track: CircuitTrack): SlpWallSegment[] {
  if (track.theme !== 'urban_slp' || track.points.length < 4) return [];

  const pts = track.points;
  const n = pts.length;
  const wallOffset = track.roadHalfWidth + CURB_WIDTH + SLP_WALL_OFFSET_EXTRA;
  const minClearance = track.roadHalfWidth + CURB_WIDTH + 42;
  const segments: SlpWallSegment[] = [];

  for (const side of [-1, 1] as const) {
    // 1. Initial offset polyline along sidewalk edge
    const ring: Array<{ x: number; y: number }> = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      ring[i] = {
        x: p.x + p.nx * side * wallOffset,
        y: p.y + p.ny * side * wallOffset,
      };
    }

    // 2. Laplacian smoothing so inside 90-degree corners don't fold or pinch onto the curb
    for (let pass = 0; pass < 3; pass++) {
      const nextRing: Array<{ x: number; y: number }> = new Array(n);
      for (let i = 0; i < n; i++) {
        const prev = ring[(i - 1 + n) % n];
        const curr = ring[i];
        const next = ring[(i + 1) % n];
        let sx = prev.x * 0.24 + curr.x * 0.52 + next.x * 0.24;
        let sy = prev.y * 0.24 + curr.y * 0.52 + next.y * 0.24;

        const p = pts[i];
        const dx = sx - p.x;
        const dy = sy - p.y;
        const lat = dx * p.nx * side + dy * p.ny * side;
        if (lat < minClearance) {
          const push = minClearance - lat;
          sx += p.nx * side * push;
          sy += p.ny * side * push;
        }
        nextRing[i] = { x: sx, y: sy };
      }
      for (let i = 0; i < n; i++) {
        ring[i] = nextRing[i];
      }
    }

    // 3. Emit contiguous wall segments starting 10 points behind startIndex so Segment 1
    // flows seamlessly from behind the starting grid past the Start/Finish line with zero seam.
    let accumS = 0;
    let prevTex: SlpWallTextureKey | null = null;
    const gridBackOffset = 10;
    for (let step = 0; step < n; step++) {
      const i = (track.startIndex - gridBackOffset + step + n) % n;
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 3) continue;

      // Inward-facing normal (points toward the street)
      let nx = -dy / len;
      let ny = dx / len;
      const midP = pts[i];
      const toRoadX = midP.x - (a.x + b.x) * 0.5;
      const toRoadY = midP.y - (a.y + b.y) * 0.5;
      if (nx * toRoadX + ny * toRoadY < 0) {
        nx = -nx;
        ny = -ny;
      }

      const relFromStart = (i - track.startIndex + n) % n;
      const frac = relFromStart / n;
      const texKey = pickSlpWallTexture(frac, side);
      if (texKey !== prevTex) {
        accumS = 0;
        prevTex = texKey;
      }

      const tileLen = texKey === 'slp_wall_seg1_left' ? 1180 : WALL_TILE_WORLD_LEN;
      const u0 = accumS / tileLen;
      accumS += len;
      const u1 = accumS / tileLen;

      segments.push({
        x0: a.x,
        y0: a.y,
        x1: b.x,
        y1: b.y,
        u0,
        u1,
        nx,
        ny,
        side,
        texKey,
        height: SLP_WALL_HEIGHT,
      });
    }
  }

  return segments;
}

export interface SlpWallScratch {
  numCols: number;
  colDepth: Float32Array;
  colU: Float32Array;
  colTopY: Float32Array;
  colBotY: Float32Array;
  colTexIdx: Int16Array;
}

export function createSlpWallScratch(numCols: number): SlpWallScratch {
  return {
    numCols,
    colDepth: new Float32Array(numCols),
    colU: new Float32Array(numCols),
    colTopY: new Float32Array(numCols),
    colBotY: new Float32Array(numCols),
    colTexIdx: new Int16Array(numCols),
  };
}

const TEX_KEY_TO_INDEX: Record<SlpWallTextureKey, number> = {
  slp_wall_seg1_left: 0,
  slp_wall_seg1_right: 1,
  slp_wall_seg2_left: 2,
  slp_wall_seg2_right: 3,
  slp_wall_seg3_left: 4,
  slp_wall_seg4_left: 5,
  slp_wall_seg4_right: 6,
  slp_wall_seg5_left: 7,
  slp_wall_seg5_right: 8,
  slp_wall_seg6_right: 9,
  slp_wall_seg7_left: 10,
  slp_wall_seg7_right: 11,
  slp_wall_seg8_left: 12,
  slp_wall_seg8_right: 13,
  slp_wall_seg9_left: 14,
  slp_wall_seg9_right: 15,
};

const INDEX_TO_TEX_KEY: readonly SlpWallTextureKey[] = [
  'slp_wall_seg1_left',
  'slp_wall_seg1_right',
  'slp_wall_seg2_left',
  'slp_wall_seg2_right',
  'slp_wall_seg3_left',
  'slp_wall_seg4_left',
  'slp_wall_seg4_right',
  'slp_wall_seg5_left',
  'slp_wall_seg5_right',
  'slp_wall_seg6_right',
  'slp_wall_seg7_left',
  'slp_wall_seg7_right',
  'slp_wall_seg8_left',
  'slp_wall_seg8_right',
  'slp_wall_seg9_left',
  'slp_wall_seg9_right',
];

/**
 * Renders the continuous outdoor 3D street facade walls of Circuito Los Ángeles onto `ctx`
 * inside `(destX, destY, destW, destH)`, leaving the sunlit blue sky unobstructed above rooftops
 * and populating `scratch.colDepth` as a 1D column Z-buffer for sprite/kart occlusion.
 */
export function renderSlpWallsToContext(
  ctx: CanvasRenderingContext2D,
  cam: Mode7CameraState,
  segments: SlpWallSegment[],
  resolveTexture: (key: SlpWallTextureKey) => HTMLImageElement | HTMLCanvasElement | null,
  scratch: SlpWallScratch,
  destX: number,
  destY: number,
  destW: number,
  destH: number
): void {
  const numCols = scratch.numCols;
  const colDepth = scratch.colDepth;
  const colU = scratch.colU;
  const colTopY = scratch.colTopY;
  const colBotY = scratch.colBotY;
  const colTexIdx = scratch.colTexIdx;

  for (let c = 0; c < numCols; c++) {
    colDepth[c] = Infinity;
    colTexIdx[c] = -1;
  }

  const syScale = destH / Math.max(1, cam.viewH);
  const bufHorizonY = (cam.horizonY - cam.viewY) * syScale;
  const halfCols = numCols * 0.5;
  const focalCols = cam.focalScreen * (numCols / Math.max(1, cam.viewW));
  const focalY = cam.focalScreen * syScale;
  const camZ = cam.camZ;

  // 1. Rasterize all 3D street facade segments into the 1D column Z-buffer (zero overdraw)
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const rx0 = seg.x0 - cam.camX;
    const ry0 = seg.y0 - cam.camY;
    const rx1 = seg.x1 - cam.camX;
    const ry1 = seg.y1 - cam.camY;

    let d0 = rx0 * cam.cosA + ry0 * cam.sinA;
    let d1 = rx1 * cam.cosA + ry1 * cam.sinA;
    if (d0 <= NEAR_Z && d1 <= NEAR_Z) continue;
    if (d0 > MAX_WALL_DEPTH && d1 > MAX_WALL_DEPTH) continue;

    let l0 = rx0 * cam.rightX + ry0 * cam.rightY;
    let l1 = rx1 * cam.rightX + ry1 * cam.rightY;
    let u0 = seg.u0;
    let u1 = seg.u1;

    // Clip against near plane
    if (d0 < NEAR_Z) {
      const t = (NEAR_Z - d0) / (d1 - d0);
      d0 = NEAR_Z;
      l0 = l0 + (l1 - l0) * t;
      u0 = u0 + (u1 - u0) * t;
    } else if (d1 < NEAR_Z) {
      const t = (NEAR_Z - d1) / (d0 - d1);
      d1 = NEAR_Z;
      l1 = l1 + (l0 - l1) * t;
      u1 = u1 + (u0 - u1) * t;
    }

    let px0 = halfCols + (l0 * focalCols) / d0;
    let px1 = halfCols + (l1 * focalCols) / d1;

    if (px0 > px1) {
      const tmpP = px0;
      px0 = px1;
      px1 = tmpP;
      const tmpD = d0;
      d0 = d1;
      d1 = tmpD;
      const tmpU = u0;
      u0 = u1;
      u1 = tmpU;
    }

    if (px1 < 0 || px0 >= numCols) continue;
    const span = px1 - px0;
    if (span < 0.25) continue;

    const cStart = Math.max(0, Math.floor(px0));
    const cEnd = Math.min(numCols - 1, Math.ceil(px1));

    const invD0 = 1 / d0;
    const invD1 = 1 / d1;
    const uOverD0 = u0 * invD0;
    const uOverD1 = u1 * invD1;
    const topRelZ = camZ - seg.height;
    const texIdx = TEX_KEY_TO_INDEX[seg.texKey];

    for (let c = cStart; c <= cEnd; c++) {
      let t = (c + 0.5 - px0) / span;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;

      const invD = invD0 + (invD1 - invD0) * t;
      const depth = 1 / invD;
      if (depth > MAX_WALL_DEPTH || depth >= colDepth[c]) continue;

      colDepth[c] = depth;
      colU[c] = (uOverD0 + (uOverD1 - uOverD0) * t) * depth;
      colTopY[c] = bufHorizonY + topRelZ * focalY * invD;
      colBotY[c] = bufHorizonY + camZ * focalY * invD;
      colTexIdx[c] = texIdx;
    }
  }

  // 2. Resolve cached source images for this frame
  const texCache: Array<HTMLImageElement | HTMLCanvasElement | null> = INDEX_TO_TEX_KEY.map((k) =>
    resolveTexture(k)
  );

  // 3. Draw winning column slices directly (transparent top pixels preserve the real blue sky!)
  ctx.save();
  ctx.translate(destX, destY);

  const stripW = destW / numCols;
  for (let c = 0; c < numCols; c++) {
    const depth = colDepth[c];
    const texIdx = colTexIdx[c];
    if (depth >= MAX_WALL_DEPTH || texIdx < 0) continue;

    const x = c * stripW;
    const topY = colTopY[c];
    const botY = colBotY[c];
    const h = botY - topY;
    if (h <= 0.5) continue;

    const wallImg = texCache[texIdx];
    const texW = wallImg ? wallImg.width || 2048 : 0;
    const texH = wallImg ? wallImg.height || 512 : 0;

    // Gentle distance fade only near far clip plane so horizon buildings blend naturally
    const alpha = depth > 1750 ? Math.max(0, 1 - (depth - 1750) / (MAX_WALL_DEPTH - 1750)) : 1;
    if (alpha < 0.02) continue;

    if (alpha < 0.99) {
      ctx.globalAlpha = alpha;
    } else if (ctx.globalAlpha !== 1) {
      ctx.globalAlpha = 1;
    }

    if (wallImg && texW > 0 && texH > 0) {
      let u = texIdx === 0 ? Math.max(0, Math.min(0.998, colU[c])) : colU[c] % 1;
      if (u < 0) u += 1;
      if (texIdx === 1) {
        u = 1 - u;
      }
      const srcX = Math.min(texW - 2, Math.floor(u * texW));
      ctx.drawImage(wallImg, srcX, 0, 2, texH, x, topY, stripW + 0.65, h);
    } else {
      // Warm Mexican stucco fallback while decoding
      ctx.fillStyle = '#e7d5b8';
      ctx.fillRect(x, topY + h * 0.22, stripW + 0.65, h * 0.78);
    }

    // Crisp dark sidewalk-base contact shadow line grounding the building to the concrete sidewalk
    const baseShadowH = Math.max(1.2, Math.min(3.5, h * 0.022));
    ctx.fillStyle = 'rgba(28, 25, 23, 0.48)';
    ctx.fillRect(x, botY - baseShadowH, stripW + 0.65, baseShadowH + 0.8);
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

const SLP_WALLS_TEX_KEY = 'slp_walls_layer_tex';
const BUF_W = 480;
const BUF_H = 270;
const NUM_COLS = 240;

/**
 * Single-player Phaser layer that renders the continuous 3D outdoor street facade walls
 * of Circuito Los Ángeles directly between the Mode-7 sky/ground (depths 1..2) and all
 * 3D billboards/karts (depths 20..9020).
 */
export class SlpWallLayer {
  private readonly scene: Phaser.Scene;
  private readonly canvasTex: Phaser.Textures.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  public readonly image: Phaser.GameObjects.Image;
  public segments: SlpWallSegment[] = [];
  private readonly scratch = createSlpWallScratch(NUM_COLS);
  private viewX = 0;
  private viewY = 0;
  private viewW = 1280;
  private viewH = 720;
  private active = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    if (scene.textures.exists(SLP_WALLS_TEX_KEY)) {
      scene.textures.remove(SLP_WALLS_TEX_KEY);
    }
    this.canvasTex = scene.textures.createCanvas(SLP_WALLS_TEX_KEY, BUF_W, BUF_H)!;
    this.ctx = this.canvasTex.getContext();
    this.ctx.imageSmoothingEnabled = false;

    this.image = scene.add
      .image(0, 0, SLP_WALLS_TEX_KEY)
      .setOrigin(0, 0)
      .setDepth(3)
      .setVisible(false);

    this.setViewport(0, 0, scene.scale.width, scene.scale.height);
  }

  public rebuildForTrack(track: CircuitTrack): void {
    this.segments = buildSlpWallSegments(track);
    this.active = this.segments.length > 0;
    if (!this.active) {
      this.image.setVisible(false);
    }
  }

  public setViewport(x: number, y: number, width: number, height: number): void {
    this.viewX = Math.round(x);
    this.viewY = Math.round(y);
    this.viewW = Math.max(1, Math.round(width));
    this.viewH = Math.max(1, Math.round(height));
    this.image.setPosition(this.viewX, this.viewY).setDisplaySize(this.viewW, this.viewH);
  }

  public setVisible(visible: boolean): void {
    this.image.setVisible(visible && this.active);
  }

  public render(cam: Mode7CameraState): void {
    if (!this.active) {
      this.image.setVisible(false);
      return;
    }
    this.image.setVisible(true);
    this.ctx.clearRect(0, 0, BUF_W, BUF_H);

    renderSlpWallsToContext(
      this.ctx,
      cam,
      this.segments,
      (key) => {
        if (!this.scene.textures.exists(key)) return null;
        return this.scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      },
      this.scratch,
      0,
      0,
      BUF_W,
      BUF_H
    );
    this.canvasTex.refresh();
  }

  /**
   * Returns true if a 3D world point at `(screenX, depth)` is occluded behind a closer street wall.
   */
  public isOccluded(screenX: number, depth: number, tolerance = 24): boolean {
    if (!this.active) return false;
    const norm = (screenX - this.viewX) / Math.max(1, this.viewW);
    const col = Math.floor(norm * NUM_COLS);
    if (col < 0 || col >= NUM_COLS) return false;
    return depth > this.scratch.colDepth[col] + tolerance;
  }

  public destroy(): void {
    this.image.destroy();
  }
}
