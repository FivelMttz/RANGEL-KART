import Phaser from 'phaser';
import type { Mode7CameraState } from './mode7';
import { CURB_WIDTH, type CircuitTrack } from './track';

export interface TiendaWallSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  u0: number;
  u1: number;
  nx: number;
  ny: number;
  side: -1 | 1;
}

export const TIENDA_WALL_OFFSET_EXTRA = 24;
export const TIENDA_WALL_HEIGHT = 136;

const NEAR_Z = 14;
const MAX_WALL_DEPTH = 1950;
const WALL_TILE_WORLD_LEN = TIENDA_WALL_HEIGHT * 4; // 4:1 wall strip aspect ratio -> 544 world units per full bay cycle

/**
 * Builds two smooth, continuous closed polylines of 3D vertical wall segments
 * lining the left and right sides of the Tienda Constanzo indoor track corridor.
 */
export function buildTiendaWallSegments(track: CircuitTrack): TiendaWallSegment[] {
  if (track.theme !== 'tienda_constanzo' || track.points.length < 4) return [];

  const pts = track.points;
  const n = pts.length;
  const wallOffset = track.roadHalfWidth + CURB_WIDTH + TIENDA_WALL_OFFSET_EXTRA;
  const minClearance = track.roadHalfWidth + CURB_WIDTH + 16;
  const segments: TiendaWallSegment[] = [];

  for (const side of [-1, 1] as const) {
    // 1. Initial offset polyline
    const ring: Array<{ x: number; y: number }> = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      ring[i] = {
        x: p.x + p.nx * side * wallOffset,
        y: p.y + p.ny * side * wallOffset,
      };
    }

    // 2. Laplacian smoothing to eliminate tight inside-corner pinches while keeping road clearance
    for (let pass = 0; pass < 3; pass++) {
      const nextRing: Array<{ x: number; y: number }> = new Array(n);
      for (let i = 0; i < n; i++) {
        const prev = ring[(i - 1 + n) % n];
        const curr = ring[i];
        const next = ring[(i + 1) % n];
        let sx = prev.x * 0.24 + curr.x * 0.52 + next.x * 0.24;
        let sy = prev.y * 0.24 + curr.y * 0.52 + next.y * 0.24;

        // Enforce minimum lateral distance from track centerline so wall never overlaps curb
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

    // 3. Emit contiguous wall segments with continuous UV tiling
    // Offset the right wall's UV phase by 0.45 so left and right walls show varied bays across from each other
    let accumS = side === 1 ? WALL_TILE_WORLD_LEN * 0.45 : 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 3) continue;

      // Inward-facing normal (points toward the road)
      let nx = -dy / len;
      let ny = dx / len;
      const midP = pts[i];
      const toRoadX = midP.x - (a.x + b.x) * 0.5;
      const toRoadY = midP.y - (a.y + b.y) * 0.5;
      if (nx * toRoadX + ny * toRoadY < 0) {
        nx = -nx;
        ny = -ny;
      }

      const u0 = accumS / WALL_TILE_WORLD_LEN;
      accumS += len;
      const u1 = accumS / WALL_TILE_WORLD_LEN;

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
      });
    }
  }

  return segments;
}

/**
 * Draws the warm cream indoor store ceiling, subtle wooden ceiling rafters,
 * and hanging black dome pendant lamps above the horizon line.
 */
function drawStoreCeiling(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  camAngle: number
): void {
  const ceilH = Math.max(2, Math.ceil(horizonY) + 2);

  // Warm cream plaster ceiling gradient
  const grad = ctx.createLinearGradient(0, 0, 0, ceilH);
  grad.addColorStop(0, '#d8be98');
  grad.addColorStop(0.55, '#ead4b2');
  grad.addColorStop(1, '#f3e2c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, ceilH);

  // Subtle horizontal ceiling trim molding near the horizon
  ctx.fillStyle = '#c4a478';
  ctx.fillRect(0, ceilH - 3, w, 3);

  // Scrolling wooden ceiling beams & hanging black dome pendant lamps
  const normAngle = ((camAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const scrollPx = (normAngle / (Math.PI * 2)) * w * 3;
  const beamSpacing = Math.max(64, w * 0.22);
  const firstIdx = Math.floor(scrollPx / beamSpacing) - 1;
  const count = Math.ceil(w / beamSpacing) + 3;

  for (let i = 0; i < count; i++) {
    const idx = firstIdx + i;
    const bx = idx * beamSpacing - scrollPx;

    // Angled wooden ceiling beam converging gently toward horizon center and tucking behind the 3D walls
    const topX = bx;
    const botX = w * 0.5 + (bx - w * 0.5) * 0.42;
    ctx.strokeStyle = '#6f4222';
    ctx.lineWidth = Math.max(3, w * 0.013);
    ctx.beginPath();
    ctx.moveTo(topX, 0);
    ctx.lineTo(botX, ceilH);
    ctx.stroke();

    ctx.strokeStyle = '#925b33';
    ctx.lineWidth = Math.max(1.2, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(topX - 1, 0);
    ctx.lineTo(botX - 1, ceilH);
    ctx.stroke();

    // Hanging black industrial dome pendant lamp centered between beams
    const lampX = bx + beamSpacing * 0.5;
    if (lampX < -40 || lampX > w + 40) continue;

    const isNearRow = ((idx % 2) + 2) % 2 === 0;
    const cordLen = isNearRow ? ceilH * 0.34 : ceilH * 0.48;
    const domeW = isNearRow ? Math.max(18, w * 0.056) : Math.max(12, w * 0.036);
    const domeH = domeW * 0.42;

    // Soft warm golden light glow beneath the lamp
    const glowR = domeW * 1.45;
    const glow = ctx.createRadialGradient(lampX, cordLen + domeH, 1, lampX, cordLen + domeH, glowR);
    glow.addColorStop(0, 'rgba(255, 244, 196, 0.55)');
    glow.addColorStop(0.5, 'rgba(253, 224, 138, 0.18)');
    glow.addColorStop(1, 'rgba(253, 224, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - glowR, cordLen, glowR * 2, glowR * 1.4);

    // Ceiling mount & vertical cord
    ctx.fillStyle = '#292524';
    ctx.fillRect(lampX - 2.5, 0, 5, 3);
    ctx.fillRect(lampX - 1, 0, 2, cordLen);

    // Dome shade
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(lampX - domeW * 0.22, cordLen);
    ctx.lineTo(lampX + domeW * 0.22, cordLen);
    ctx.lineTo(lampX + domeW * 0.5, cordLen + domeH);
    ctx.lineTo(lampX - domeW * 0.5, cordLen + domeH);
    ctx.closePath();
    ctx.fill();

    // Subtle metallic highlight on dome
    ctx.fillStyle = '#57534e';
    ctx.fillRect(lampX - domeW * 0.18, cordLen + 2, domeW * 0.14, Math.max(2, domeH * 0.5));

    // Glowing warm bulb rim underneath dome
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(lampX - domeW * 0.42, cordLen + domeH - 1.5, domeW * 0.84, Math.max(2, domeH * 0.22));
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(lampX - domeW * 0.2, cordLen + domeH - 1, domeW * 0.4, Math.max(1.5, domeH * 0.18));
  }
}

export interface TiendaWallScratch {
  numCols: number;
  colDepth: Float32Array;
  colU: Float32Array;
  colTopY: Float32Array;
  colBotY: Float32Array;
  colShade: Float32Array;
}

export function createTiendaWallScratch(numCols: number): TiendaWallScratch {
  return {
    numCols,
    colDepth: new Float32Array(numCols),
    colU: new Float32Array(numCols),
    colTopY: new Float32Array(numCols),
    colBotY: new Float32Array(numCols),
    colShade: new Float32Array(numCols),
  };
}

/**
 * Renders the enclosed Tienda Constanzo ceiling + 3D perspective-projected store walls
 * onto `ctx` inside the rectangle `(destX, destY, destW, destH)`, populating `scratch.colDepth`
 * as a 1D Z-buffer for sprite/kart occlusion.
 */
export function renderTiendaWallsToContext(
  ctx: CanvasRenderingContext2D,
  cam: Mode7CameraState,
  segments: TiendaWallSegment[],
  wallImg: HTMLImageElement | HTMLCanvasElement | null,
  scratch: TiendaWallScratch,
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
  const colShade = scratch.colShade;

  for (let c = 0; c < numCols; c++) {
    colDepth[c] = Infinity;
  }

  const sxScale = destW / Math.max(1, cam.viewW);
  const syScale = destH / Math.max(1, cam.viewH);
  const bufHorizonY = (cam.horizonY - cam.viewY) * syScale;
  const halfCols = numCols * 0.5;
  const focalCols = cam.focalScreen * (numCols / Math.max(1, cam.viewW));
  const focalY = cam.focalScreen * syScale;
  const camZ = cam.camZ;
  const topRelZ = camZ - TIENDA_WALL_HEIGHT;

  // 1. Draw warm cream indoor ceiling + rafters + hanging pendant lamps above horizon
  ctx.save();
  ctx.translate(destX, destY);
  drawStoreCeiling(ctx, destW, bufHorizonY, cam.camAngle);

  // 2. Rasterize all 3D wall segments into the 1D column Z-buffer (zero overdraw!)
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

    // Gentle directional wall shading so corners and bays have tactile 3D depth
    const shade = 0.86 + 0.14 * Math.abs(seg.nx * 0.65 + seg.ny * 0.76);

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
      colShade[c] = shade;
    }
  }

  // 3. Draw winning column slices (at most `numCols` drawImage calls total!)
  const stripW = destW / numCols;
  const texW = wallImg ? wallImg.width || 2048 : 0;
  const texH = wallImg ? wallImg.height || 512 : 0;

  for (let c = 0; c < numCols; c++) {
    const depth = colDepth[c];
    if (depth >= MAX_WALL_DEPTH) continue;

    const x = c * stripW;
    const topY = colTopY[c];
    const botY = colBotY[c];
    const h = botY - topY;
    if (h <= 0.5) continue;

    if (wallImg && texW > 0 && texH > 0) {
      let u = colU[c] % 1;
      if (u < 0) u += 1;
      const srcX = Math.min(texW - 2, Math.floor(u * texW));
      ctx.drawImage(wallImg, srcX, 0, 2, texH, x, topY, stripW + 0.65, h);
    } else {
      // Fallback warm cream & wood wainscot if image is still decoding
      ctx.fillStyle = '#ecd8b6';
      ctx.fillRect(x, topY, stripW + 0.65, h * 0.62);
      ctx.fillStyle = '#7c4724';
      ctx.fillRect(x, topY + h * 0.62, stripW + 0.65, h * 0.38);
    }

    // Subtle dark wood ceiling crown & floor baseboard shadow lines
    const trimH = Math.max(1.2, Math.min(4, h * 0.025));
    ctx.fillStyle = 'rgba(54, 26, 10, 0.55)';
    ctx.fillRect(x, topY, stripW + 0.65, trimH);
    ctx.fillRect(x, botY - trimH, stripW + 0.65, trimH + 0.8);

    // Subtle directional shading & warm indoor distance depth haze
    const distFog = depth > 620 ? Math.min(0.36, ((depth - 620) / (MAX_WALL_DEPTH - 620)) * 0.36) : 0;
    const shadeDark = 1 - colShade[c];
    if (shadeDark > 0.02) {
      ctx.fillStyle = `rgba(48, 22, 8, ${shadeDark.toFixed(3)})`;
      ctx.fillRect(x, topY, stripW + 0.65, h);
    }
    if (distFog > 0.01) {
      ctx.fillStyle = `rgba(238, 218, 186, ${distFog.toFixed(3)})`;
      ctx.fillRect(x, topY, stripW + 0.65, h);
    }
  }

  ctx.restore();
}

const TIENDA_WALLS_TEX_KEY = 'tienda_walls_layer_tex';
const BUF_W = 480;
const BUF_H = 270;
const NUM_COLS = 240;

/**
 * Single-player Phaser layer that renders the enclosed 3D Tienda Constanzo store walls & ceiling
 * directly between the Mode-7 ground/sky (depths 1..2) and all 3D sprites/karts (depths 20..9020).
 */
export class TiendaWallLayer {
  private readonly scene: Phaser.Scene;
  private readonly canvasTex: Phaser.Textures.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  public readonly image: Phaser.GameObjects.Image;
  public segments: TiendaWallSegment[] = [];
  private readonly scratch = createTiendaWallScratch(NUM_COLS);
  private viewX = 0;
  private viewY = 0;
  private viewW = 1280;
  private viewH = 720;
  private active = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    if (scene.textures.exists(TIENDA_WALLS_TEX_KEY)) {
      scene.textures.remove(TIENDA_WALLS_TEX_KEY);
    }
    this.canvasTex = scene.textures.createCanvas(TIENDA_WALLS_TEX_KEY, BUF_W, BUF_H)!;
    this.ctx = this.canvasTex.getContext();
    this.ctx.imageSmoothingEnabled = false;

    this.image = scene.add
      .image(0, 0, TIENDA_WALLS_TEX_KEY)
      .setOrigin(0, 0)
      .setDepth(3)
      .setVisible(false);

    this.setViewport(0, 0, scene.scale.width, scene.scale.height);
  }

  public rebuildForTrack(track: CircuitTrack): void {
    this.segments = buildTiendaWallSegments(track);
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

    let wallImg: HTMLImageElement | HTMLCanvasElement | null = null;
    if (this.scene.textures.exists('tienda_constanzo_wall_strip')) {
      wallImg = this.scene.textures
        .get('tienda_constanzo_wall_strip')
        .getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    }

    renderTiendaWallsToContext(
      this.ctx,
      cam,
      this.segments,
      wallImg,
      this.scratch,
      0,
      0,
      BUF_W,
      BUF_H
    );
    this.canvasTex.refresh();
  }

  /**
   * Returns true if a 3D world point at `(screenX, depth)` is occluded behind a closer store wall.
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
