import Phaser from 'phaser';
import type { Mode7Renderer } from './mode7';
import type { CircuitTrack } from './track';
import { resolveKartPerspective, type RacerAngleSet } from './types';
import { draw3DItemBoxCanvas } from './itemBox3D';
import { buildTangamangaArchSplitItem } from './tangamangaArch';
import {
  createTiendaWallScratch,
  renderTiendaWallsToContext,
  type TiendaWallSegment,
} from './tiendaWalls';
import {
  createSlpWallScratch,
  renderSlpWallsToContext,
  type SlpWallSegment,
  type SlpWallTextureKey,
} from './slpWalls';
import {
  drawBoostPadCanvas,
  drawCosmicHazardCanvas,
  drawJumpRampCanvas,
  drawSpeedLinesCanvas,
  type LiveCosmicHazard,
} from './cosmicSetpieces';
import { drawPanchisCanvas, type PanchisEntity } from './panchis';

export interface SplitBillboardTree {
  x: number;
  y: number;
  scale: number;
  texKey: string;
}

export interface SplitBillboardScenery {
  x: number;
  y: number;
  worldH: number;
  texH: number;
  texKey: string;
  flipX?: boolean;
  shadowW: number;
  shadowH: number;
  maxDepth: number;
}

export interface SplitBillboardItemBox {
  x: number;
  y: number;
  respawnTimer: number;
  phase: number;
}

export interface SplitBillboardMud {
  kind?: 'mud' | 'wrapper' | 'chocolate_puddle';
  x: number;
  y: number;
}

export interface SplitBillboardProjectile {
  kind: 'acorn' | 'book';
  x: number;
  y: number;
  z: number;
}

export interface SplitBillboardKart {
  x: number;
  y: number;
  angle: number;
  speed: number;
  steerVisual: number;
  visualSlip: number;
  spinAngle: number;
  hopTimer: number;
  jumpZ?: number;
  overGap?: boolean;
  offRoad: boolean;
  stunTimer: number;
  shieldTimer: number;
  starTimer: number;
  shrinkTimer: number;
  shrinkScale: number;
  isMoto: boolean;
  isFocusPlayer: boolean;
  rescueZ?: number;
  rescueTimer?: number;
  rescueFlashTimer?: number;
  rescueFallMode?: boolean;
  rescueRepositioned?: boolean;
  angles: RacerAngleSet;
}

export interface SplitBillboardParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

export interface SplitLightningBolt {
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  seed: number;
}

export interface SplitSceneData {
  track: CircuitTrack;
  elapsedClock: number;
  phase: string;
  lastCountdownStep: number;
  tiendaWalls?: TiendaWallSegment[];
  slpWalls?: SlpWallSegment[];
  trees: SplitBillboardTree[];
  scenery: SplitBillboardScenery[];
  itemBoxes: SplitBillboardItemBox[];
  mudHazards: SplitBillboardMud[];
  projectiles: SplitBillboardProjectile[];
  karts: SplitBillboardKart[];
  particles: SplitBillboardParticle[];
  cosmicHazards?: LiveCosmicHazard[];
  panchisEntities?: PanchisEntity[];
  speedLineIntensity?: number;
  lightningFlashAlpha?: number;
  lightningBolts?: SplitLightningBolt[];
}

interface DrawItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const SPLIT_TEX_KEY = 'split_billboard_overlay';

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function angleDiff(target: number, current: number): number {
  return wrapAngle(target - current);
}

/**
 * Renders depth-sorted, viewport-clipped 2.5D billboards, start/finish archway, and particles
 * for 2-player local split-screen without duplicating hundreds of Phaser GameObjects.
 */
export class SplitBillboardRenderer {
  private readonly scene: Phaser.Scene;
  private canvasTex: Phaser.Textures.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private overlayImage: Phaser.GameObjects.Image;
  private texW = 960;
  private texH = 540;
  private screenW = 1280;
  private screenH = 720;
  private readonly imgCache = new Map<string, HTMLImageElement | HTMLCanvasElement>();
  private readonly tiendaWallScratch = createTiendaWallScratch(200);
  private readonly slpWallScratch = createSlpWallScratch(200);

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    if (scene.textures.exists(SPLIT_TEX_KEY)) {
      scene.textures.remove(SPLIT_TEX_KEY);
    }
    this.canvasTex = scene.textures.createCanvas(SPLIT_TEX_KEY, this.texW, this.texH)!;
    this.ctx = this.canvasTex.getContext();
    this.ctx.imageSmoothingEnabled = false;

    this.overlayImage = scene.add
      .image(0, 0, SPLIT_TEX_KEY)
      .setOrigin(0, 0)
      .setDepth(5000)
      .setVisible(false);

    this.resize(scene.scale.width, scene.scale.height);
  }

  public setVisible(visible: boolean): void {
    this.overlayImage.setVisible(visible);
  }

  public resize(width: number, height: number): void {
    this.screenW = Math.max(320, Math.round(width));
    this.screenH = Math.max(240, Math.round(height));
    const scale = Math.min(1, 960 / this.screenW, 540 / this.screenH);
    const nextW = Math.max(320, Math.round(this.screenW * scale));
    const nextH = Math.max(240, Math.round(this.screenH * scale));
    if (nextW !== this.texW || nextH !== this.texH) {
      this.texW = nextW;
      this.texH = nextH;
      this.canvasTex.setSize(this.texW, this.texH);
      this.ctx = this.canvasTex.getContext();
      this.ctx.imageSmoothingEnabled = false;
    }
    this.overlayImage.setPosition(0, 0).setDisplaySize(this.screenW, this.screenH);
  }

  private getSourceImg(key: string): HTMLImageElement | HTMLCanvasElement | null {
    let img = this.imgCache.get(key);
    if (!img && this.scene.textures.exists(key)) {
      img = this.scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
      if (img) this.imgCache.set(key, img);
    }
    return img ?? null;
  }

  public render(
    m7Top: Mode7Renderer,
    camAngleTop: number,
    m7Bot: Mode7Renderer,
    camAngleBot: number,
    dataTop: SplitSceneData,
    dataBot: SplitSceneData
  ): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.texW, this.texH);

    const sx = this.texW / this.screenW;
    const sy = this.texH / this.screenH;

    this.renderViewport(ctx, m7Top, camAngleTop, dataTop, sx, sy);
    this.renderViewport(ctx, m7Bot, camAngleBot, dataBot, sx, sy);

    this.canvasTex.refresh();
  }

  private renderViewport(
    ctx: CanvasRenderingContext2D,
    m7: Mode7Renderer,
    camAngle: number,
    data: SplitSceneData,
    sx: number,
    sy: number
  ): void {
    const vp = m7.getViewport();
    ctx.save();
    ctx.beginPath();
    ctx.rect(vp.x * sx, vp.y * sy, vp.width * sx, vp.height * sy);
    ctx.clip();

    // 0. Enclosed 3D Tienda Constanzo store walls & ceiling, or Circuito Los Ángeles continuous street walls
    const hasTiendaWalls =
      data.track.theme === 'tienda_constanzo' &&
      Boolean(data.tiendaWalls && data.tiendaWalls.length > 0);
    const hasSlpWalls =
      data.track.theme === 'urban_slp' &&
      Boolean(data.slpWalls && data.slpWalls.length > 0);
    if (hasTiendaWalls && data.tiendaWalls) {
      const wallImg = this.getSourceImg('tienda_constanzo_wall_strip');
      renderTiendaWallsToContext(
        ctx,
        m7.getCameraState(),
        data.tiendaWalls,
        wallImg,
        this.tiendaWallScratch,
        vp.x * sx,
        vp.y * sy,
        vp.width * sx,
        vp.height * sy
      );
    } else if (hasSlpWalls && data.slpWalls) {
      renderSlpWallsToContext(
        ctx,
        m7.getCameraState(),
        data.slpWalls,
        (key: SlpWallTextureKey) => this.getSourceImg(key),
        this.slpWallScratch,
        vp.x * sx,
        vp.y * sy,
        vp.width * sx,
        vp.height * sy
      );
    }
    const isWallOccluded = (screenX: number, depth: number): boolean => {
      if (hasTiendaWalls) {
        const norm = (screenX - vp.x) / Math.max(1, vp.width);
        const col = Math.floor(norm * this.tiendaWallScratch.numCols);
        if (col < 0 || col >= this.tiendaWallScratch.numCols) return false;
        return depth > this.tiendaWallScratch.colDepth[col] + 24;
      }
      if (hasSlpWalls) {
        const norm = (screenX - vp.x) / Math.max(1, vp.width);
        const col = Math.floor(norm * this.slpWallScratch.numCols);
        if (col < 0 || col >= this.slpWallScratch.numCols) return false;
        return depth > this.slpWallScratch.colDepth[col] + 24;
      }
      return false;
    };

    const items: DrawItem[] = [];

    // 1. Start / Finish Archway (iconic Parque Tangamanga entrance arch on meadow track)
    const hw = data.track.roadHalfWidth;
    if (data.track.theme === 'meadow') {
      const tangaItem = buildTangamangaArchSplitItem(
        m7,
        data.track,
        data.phase,
        data.lastCountdownStep,
        sx,
        sy
      );
      if (tangaItem) {
        items.push(tangaItem);
      }
    } else {
      const sf = data.track.points[data.track.startIndex];
      const leftX = sf.x - sf.nx * (hw + 24);
      const leftY = sf.y - sf.ny * (hw + 24);
      const rightX = sf.x + sf.nx * (hw + 24);
      const rightY = sf.y + sf.ny * (hw + 24);
      const pL = m7.project(leftX, leftY, 0);
      const pR = m7.project(rightX, rightY, 0);
      const pLTop = m7.project(leftX, leftY, 84);
      const pRTop = m7.project(rightX, rightY, 84);
      if ((pL.visible || pR.visible) && pL.depth > 28 && pR.depth > 28 && pL.depth <= 1750 && pR.depth <= 1750) {
        const avgDepth = (pL.depth + pR.depth) * 0.5;
        items.push({
          depth: avgDepth,
          draw: (c) => {
            const lx = pL.screenX * sx;
            const ly = pL.screenY * sy;
            const lty = pLTop.screenY * sy;
            const rx = pR.screenX * sx;
            const ry = pR.screenY * sy;
            const rty = pRTop.screenY * sy;
            const pwL = Math.max(3, Math.min(24, pL.scale * 13 * sx));
            const pwR = Math.max(3, Math.min(24, pR.scale * 13 * sx));
            const avgScale = (pL.scale + pR.scale) * 0.5;
            const bannerH = Math.max(5, Math.min(34, avgScale * 18 * sy));

            c.fillStyle = '#0f172a';
            c.fillRect(lx - pwL * 0.6, lty, pwL * 1.2, Math.max(2, ly - lty));
            c.fillRect(rx - pwR * 0.6, rty, pwR * 1.2, Math.max(2, ry - rty));
            c.fillStyle =
              data.track.theme === 'cosmic_arcoiris'
                ? '#facc15'
                : data.track.theme === 'chocolate_constanzo'
                ? '#d97706'
                : data.track.theme === 'tienda_constanzo'
                ? '#b91c1c'
                : data.track.theme === 'tianguis_fierreros'
                ? '#16a34a'
                : '#dc2626';
            c.fillRect(lx - pwL * 0.35, lty, pwL * 0.7, Math.max(2, ly - lty));
            c.fillRect(rx - pwR * 0.35, rty, pwR * 0.7, Math.max(2, ry - rty));

            const segs = 10;
            for (let i = 0; i < segs; i++) {
              const t0 = i / segs;
              const t1 = (i + 1) / segs;
              const x0 = lx + (rx - lx) * t0;
              const y0 = lty + (rty - lty) * t0;
              const x1 = lx + (rx - lx) * t1;
              const y1 = lty + (rty - lty) * t1;
              c.fillStyle =
                data.track.theme === 'chocolate_constanzo'
                  ? i % 2 === 0
                    ? '#fde047'
                    : '#78350f'
                  : data.track.theme === 'tienda_constanzo'
                  ? i % 2 === 0
                    ? '#dc2626'
                    : '#fef3c7'
                  : data.track.theme === 'tianguis_fierreros'
                  ? ['#ef4444', '#facc15', '#06b6d4', '#ec4899', '#22c55e'][i % 5]
                  : i % 2 === 0
                  ? '#facc15'
                  : '#111827';
              c.beginPath();
              c.moveTo(x0, y0);
              c.lineTo(x1, y1);
              c.lineTo(x1, y1 + bannerH);
              c.lineTo(x0, y0 + bannerH);
              c.closePath();
              c.fill();
            }
          },
        });
      }
    }

    // 1b. Glowing neon rainbow rings/arches over Autopista Arcoíris
    if (data.track.rainbowArches.length > 0) {
      const neonBands = ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
      for (const arch of data.track.rainbowArches) {
        const pt = data.track.points[arch.index];
        if (!pt) continue;
        const pCenter = m7.project(pt.x, pt.y, 0);
        if (!pCenter.visible || pCenter.depth <= 34 || pCenter.depth > 2000) continue;
        const segCount = 12;
        const pts2d: Array<{ x: number; y: number }> = [];
        let ok = true;
        for (let s = 0; s <= segCount; s++) {
          const theta = (s / segCount) * Math.PI;
          const lat = -Math.cos(theta) * (hw + 22);
          const wz = Math.sin(theta) * 116;
          const pr = m7.project(pt.x + pt.nx * lat, pt.y + pt.ny * lat, wz);
          if (pr.depth <= 20) {
            ok = false;
            break;
          }
          pts2d.push({ x: pr.screenX * sx, y: pr.screenY * sy });
        }
        if (!ok || pts2d.length < 2) continue;
        const lineBaseW = Math.max(2, Math.min(14, pCenter.scale * 7 * sx));
        items.push({
          depth: pCenter.depth,
          draw: (c) => {
            c.save();
            c.lineCap = 'round';
            c.lineJoin = 'round';
            for (let b = 0; b < neonBands.length; b++) {
              c.strokeStyle = neonBands[b];
              c.lineWidth = Math.max(1.5, lineBaseW * (1 - b * 0.14));
              c.beginPath();
              const yOff = (b - 2) * (lineBaseW * 0.42);
              for (let k = 0; k < pts2d.length; k++) {
                if (k === 0) c.moveTo(pts2d[k].x, pts2d[k].y + yOff);
                else c.lineTo(pts2d[k].x, pts2d[k].y + yOff);
              }
              c.stroke();
            }
            c.restore();
          },
        });
      }
    }

    // 1c. Overhead utility power lines across Circuito Los Ángeles
    if (data.track.powerLines.length > 0) {
      for (const span of data.track.powerLines) {
        const pMid = m7.project((span.x0 + span.x1) * 0.5, (span.y0 + span.y1) * 0.5, span.z);
        if (!pMid.visible || pMid.depth <= 28 || pMid.depth > 1850) continue;
        const segs = 8;
        const pts2d: Array<{ x: number; y: number }> = [];
        let ok = true;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const wx = span.x0 + (span.x1 - span.x0) * t;
          const wy = span.y0 + (span.y1 - span.y0) * t;
          const wz = span.z - Math.sin(t * Math.PI) * span.sag;
          const pr = m7.project(wx, wy, wz);
          if (pr.depth <= 18) {
            ok = false;
            break;
          }
          pts2d.push({ x: pr.screenX * sx, y: pr.screenY * sy });
        }
        if (!ok || pts2d.length < 2) continue;
        const lineW = Math.max(1, Math.min(2.4, pMid.scale * 0.55 * sx));
        items.push({
          depth: pMid.depth,
          draw: (c) => {
            c.save();
            c.strokeStyle = 'rgba(15, 23, 42, 0.85)';
            c.lineWidth = lineW;
            c.beginPath();
            for (let k = 0; k < pts2d.length; k++) {
              if (k === 0) c.moveTo(pts2d[k].x, pts2d[k].y);
              else c.lineTo(pts2d[k].x, pts2d[k].y);
            }
            c.stroke();
            c.restore();
          },
        });
      }
    }

    // 2. Trees (with smooth horizon fade-in & subtle wind sway)
    for (let ti = 0; ti < data.trees.length; ti++) {
      const tree = data.trees[ti];
      const p = m7.project(tree.x, tree.y, 0);
      if (!p.visible || p.depth > 1950 || isWallOccluded(p.screenX, p.depth)) continue;
      const img = this.getSourceImg(tree.texKey);
      if (!img) continue;
      const worldH = 158 * tree.scale;
      const sc = (p.scale * worldH) / 256;
      const dw = (img.width || 256) * sc * sx;
      const dh = (img.height || 256) * sc * sy;
      const dx = p.screenX * sx;
      const dy = p.screenY * sy;
      const alpha = p.depth > 1520 ? Math.max(0, 1 - (p.depth - 1520) / 430) : 1;
      items.push({
        depth: p.depth,
        draw: (c) => {
          c.save();
          c.globalAlpha = alpha;
          c.fillStyle = 'rgba(11, 26, 11, 0.36)';
          c.beginPath();
          c.ellipse(dx, dy - 1, Math.max(2, dw * 0.38), Math.max(1, dh * 0.11), 0, 0, Math.PI * 2);
          c.fill();
          c.drawImage(img, dx - dw * 0.5, dy - dh * 0.96, dw, dh);
          c.restore();
        },
      });
    }

    // 3. Scenery props (houses, walls, streetlights, grandstands, bushes, chevrons, turn signs)
    for (let pi = 0; pi < data.scenery.length; pi++) {
      const prop = data.scenery[pi];
      const floatZ =
        prop.texKey === 'prop_cosmic_crystal'
          ? 12 + Math.sin(data.elapsedClock * 2.4 + pi * 1.1) * 7
          : 0;
      const p = m7.project(prop.x, prop.y, floatZ);
      if (!p.visible || p.depth > prop.maxDepth || isWallOccluded(p.screenX, p.depth)) continue;
      const img = this.getSourceImg(prop.texKey);
      if (!img) continue;
      const sc = (p.scale * prop.worldH) / prop.texH;
      const dw = (img.width || 256) * sc * sx;
      const dh = (img.height || 256) * sc * sy;
      const dx = p.screenX * sx;
      const dy = p.screenY * sy;
      const fadeStart = prop.maxDepth * 0.78;
      const alpha = p.depth > fadeStart ? Math.max(0, 1 - (p.depth - fadeStart) / (prop.maxDepth - fadeStart)) : 1;
      items.push({
        depth: p.depth,
        draw: (c) => {
          c.save();
          c.globalAlpha = alpha;
          if (prop.flipX) {
            c.translate(dx, dy);
            c.scale(-1, 1);
            c.drawImage(img, -dw * 0.5, -dh * 0.96, dw, dh);
          } else {
            c.drawImage(img, dx - dw * 0.5, dy - dh * 0.96, dw, dh);
          }
          c.restore();
        },
      });
    }

    // 4. 3D Rotating Item boxes
    for (const box of data.itemBoxes) {
      if (box.respawnTimer > 0) continue;
      const bobZ = 10 + Math.sin(box.phase) * 3.8;
      const pGround = m7.project(box.x, box.y, 0);
      const pBox = m7.project(box.x, box.y, bobZ);
      if (!pBox.visible || pBox.depth > 1550 || isWallOccluded(pBox.screenX, pBox.depth)) continue;
      const radiusPx = pBox.scale * 9.8 * Math.min(sx, sy);
      const dx = pBox.screenX * sx;
      const dy = pBox.screenY * sy;
      const gx = pGround.screenX * sx;
      const gy = pGround.screenY * sy;
      items.push({
        depth: pBox.depth,
        draw: (c) => {
          c.fillStyle = 'rgba(11, 18, 32, 0.36)';
          c.beginPath();
          c.ellipse(gx, gy - 1, Math.max(2, radiusPx * 1.1), Math.max(1, radiusPx * 0.34), 0, 0, Math.PI * 2);
          c.fill();
          draw3DItemBoxCanvas(c, dx, dy, radiusPx, box.phase);
        },
      });
    }

    // 5. Mud, crumpled chocolate wrapper, & melted chocolate puddle hazards
    for (const m of data.mudHazards) {
      const p = m7.project(m.x, m.y, 0);
      if (!p.visible || p.depth > 1450 || isWallOccluded(p.screenX, p.depth)) continue;
      const isWrapper = m.kind === 'wrapper';
      const isPuddle = m.kind === 'chocolate_puddle';
      const img = this.getSourceImg(
        isPuddle ? 'prop_tienda_puddle' : isWrapper ? 'item_wrapper' : 'item_mud'
      );
      if (!img) continue;
      const sc = (p.scale * (isPuddle ? 30 : isWrapper ? 19 : 26)) / 256;
      const dw = (img.width || 256) * sc * sx;
      const dh = (img.height || (isPuddle ? 128 : 256)) * sc * (isPuddle ? 0.62 : isWrapper ? 0.86 : 0.45) * sy;
      const dx = p.screenX * sx;
      const dy = p.screenY * sy;
      items.push({
        depth: p.depth + 0.5,
        draw: (c) => {
          c.drawImage(img, dx - dw * 0.5, dy - dh * 0.72, dw, dh);
        },
      });
    }

    // 6. Projectiles (flapping open book & acorn)
    const bookFlapKey =
      Math.floor(data.elapsedClock * 10) % 2 === 0 ? 'item_book_open1' : 'item_book_open2';
    for (const proj of data.projectiles) {
      const p = m7.project(proj.x, proj.y, proj.z);
      if (!p.visible || p.depth > 1600 || isWallOccluded(p.screenX, p.depth)) continue;
      const texKey = proj.kind === 'book' ? bookFlapKey : 'item_acorn';
      const img = this.getSourceImg(texKey);
      if (!img) continue;
      const worldSz = proj.kind === 'book' ? 23 : 16;
      const sc = (p.scale * worldSz) / 256;
      const dw = (img.width || 256) * sc * sx;
      const dh = (img.height || 256) * sc * sy;
      const dx = p.screenX * sx;
      const dy = p.screenY * sy;
      items.push({
        depth: p.depth,
        draw: (c) => {
          c.drawImage(img, dx - dw * 0.5, dy - dh * 0.5, dw, dh);
        },
      });
    }

    // 6a. Animated floor boost pad chevrons (drawn flat on ground beneath karts)
    if (data.track.boostPads.length > 0) {
      for (const pad of data.track.boostPads) {
        drawBoostPadCanvas(ctx, m7, pad, data.elapsedClock, sx, sy);
      }
    }

    // 6b. 3D Holographic Jump Ramps (Autopista Arcoíris)
    if (data.track.jumpRamps.length > 0) {
      for (const ramp of data.track.jumpRamps) {
        const pMid = m7.project(ramp.x, ramp.y, 6);
        if (!pMid.visible || pMid.depth <= 26 || pMid.depth > 2050) continue;
        items.push({
          depth: pMid.depth + 2,
          draw: (c) => {
            drawJumpRampCanvas(c, m7, ramp, data.elapsedClock, sx, sy);
          },
        });
      }
    }

    // 6c. Spectacular Cosmic Hazards (orbiting star barriers, neon laser gates, meteor crystals)
    if (data.cosmicHazards && data.cosmicHazards.length > 0) {
      const crystalImg = this.getSourceImg('prop_cosmic_crystal');
      for (const h of data.cosmicHazards) {
        const p = m7.project(h.x, h.y, h.z);
        if (!p.visible || p.depth <= 22 || p.depth > 1900) continue;
        items.push({
          depth: p.depth,
          draw: (c) => {
            drawCosmicHazardCanvas(c, m7, h, data.elapsedClock, sx, sy, crystalImg);
          },
        });
      }
    }

    // 6d. Giant Panchis (SNES Black Pug guard dog hazard & deployed charging item)
    if (data.panchisEntities && data.panchisEntities.length > 0) {
      const pugImg = this.getSourceImg('prop_panchis_pug');
      for (const pan of data.panchisEntities) {
        const p = m7.project(pan.x, pan.y, pan.z);
        if (!p.visible || p.depth <= 20 || p.depth > 1950) continue;
        items.push({
          depth: p.depth,
          draw: (c) => {
            drawPanchisCanvas(c, m7, pan, data.elapsedClock, sx, sy, pugImg);
          },
        });
      }
    }

    // 7. Karts
    const rainbowCss = ['#ff3b30', '#ff9500', '#ffe600', '#34c759', '#38bdf8', '#c084fc'];
    for (const k of data.karts) {
      const hopZ = k.hopTimer > 0 ? Math.sin((k.hopTimer / 0.16) * Math.PI) * 14 : 0;
      const jumpZ = k.jumpZ ?? 0;
      const rumbleZ =
        jumpZ > 1
          ? 0
          : k.offRoad && Math.abs(k.speed) > 60
          ? Math.abs(Math.sin(data.elapsedClock * 32)) * 2.2
          : Math.abs(k.speed) > 100
          ? Math.abs(Math.sin(data.elapsedClock * 20)) * 0.7
          : 0;

      const rescueZ = k.rescueZ ?? 0;
      const totalZ = hopZ + rumbleZ + jumpZ + rescueZ;
      const pGround = m7.project(k.x, k.y, 0);
      const pKart = m7.project(k.x, k.y, totalZ);
      if (!pKart.visible || pKart.depth > 1750) continue;
      if (!k.isFocusPlayer && isWallOccluded(pKart.screenX, pKart.depth)) continue;

      const steerYaw = k.stunTimer > 0 ? 0 : k.steerVisual * 0.52 + k.visualSlip * 1.25;
      const visualHeading = wrapAngle(k.angle + steerYaw + k.spinAngle);
      const relAngle = angleDiff(visualHeading, camAngle);
      const persp = resolveKartPerspective(k.angles, relAngle);
      const img = this.getSourceImg(persp.textureKey);
      if (!img) continue;

      const starPulse = k.starTimer > 0 ? 1.05 + Math.sin(data.elapsedClock * 24) * 0.045 : 1.0;
      const sc = (pKart.scale * 22.5 * starPulse * k.shrinkScale) / 256;
      const dw = (img.width || 256) * sc * sx;
      const dh = (img.height || 256) * sc * (k.hopTimer > 0 || jumpZ > 4 ? 1.06 : 1.0) * sy;
      const driftShiftX = k.isFocusPlayer ? k.visualSlip * 22 * sx : 0;
      const dx = pKart.screenX * sx + driftShiftX;
      const dy = pKart.screenY * sy;
      const gx = pGround.screenX * sx + driftShiftX;
      const gy = pGround.screenY * sy;
      const shieldImg = k.shieldTimer > 0 ? this.getSourceImg('item_shield') : null;
      const isStar = k.starTimer > 0;
      const starColor = rainbowCss[Math.floor(data.elapsedClock * 16) % rainbowCss.length];
      let kartAlpha = 1;
      if ((k.rescueTimer ?? 0) > 0 && !k.rescueRepositioned && k.rescueFallMode) {
        kartAlpha = Math.max(0.25, 1 + rescueZ / 42);
      } else if ((k.rescueTimer ?? 0) > 0 || (k.rescueFlashTimer ?? 0) > 0) {
        kartAlpha = Math.sin(data.elapsedClock * 28) > 0 ? 1 : 0.45;
      }
      const elevZ = Math.max(0, rescueZ + jumpZ);
      const shadowScale = elevZ > 0 ? Math.max(0.25, 1 - elevZ / 95) : 1;
      const showShadow = rescueZ > -2 && !k.overGap;

      items.push({
        depth: pKart.depth,
        draw: (c) => {
          // Ground shadow (hide if falling below track or soaring over a chasm gap)
          if (showShadow) {
            c.fillStyle = `rgba(11, 18, 32, ${(0.42 * shadowScale).toFixed(3)})`;
            c.beginPath();
            c.ellipse(
              gx,
              gy - 1,
              Math.max(2, dw * (k.isMoto ? 0.3 : 0.42) * shadowScale),
              Math.max(1, dh * 0.11 * shadowScale),
              0,
              0,
              Math.PI * 2
            );
            c.fill();
          }

          if (isStar) {
            c.save();
            c.fillStyle = starColor;
            c.globalAlpha = 0.35;
            c.beginPath();
            c.ellipse(dx, dy - dh * 0.45, dw * 0.62, dh * 0.56, 0, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = '#ffffff';
            c.lineWidth = Math.max(1.5, dw * 0.045);
            c.globalAlpha = 0.85;
            c.stroke();
            c.restore();
          }

          c.save();
          c.globalAlpha = kartAlpha;
          if (persp.flipX) {
            c.translate(dx, dy);
            c.scale(-1, 1);
            c.drawImage(img, -dw * 0.5, -dh * 0.94, dw, dh);
          } else {
            c.drawImage(img, dx - dw * 0.5, dy - dh * 0.94, dw, dh);
          }
          c.restore();

          if (isStar) {
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.fillStyle = starColor;
            c.globalAlpha = 0.28;
            c.beginPath();
            c.ellipse(dx, dy - dh * 0.48, dw * 0.44, dh * 0.44, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }

          if (shieldImg) {
            const pulse = 1.22 + Math.sin(data.elapsedClock * 10) * 0.06;
            const sw = dw * pulse;
            const sh = dh * pulse;
            c.save();
            c.globalAlpha = 0.62;
            c.drawImage(shieldImg, dx - sw * 0.5, dy - dh * 0.48 - sh * 0.5, sw, sh);
            c.restore();
          }
        },
      });
    }

    // Painter's algorithm: farthest depth first
    items.sort((a, b) => b.depth - a.depth);
    for (const item of items) {
      item.draw(ctx);
    }

    // 8. Projected particles on top
    for (const pt of data.particles) {
      const p = m7.project(pt.x, pt.y, pt.z);
      if (!p.visible || p.depth > 1350) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const sz = Math.max(2, p.scale * pt.size * 0.45 * sx);
      const r = (pt.color >> 16) & 0xff;
      const g = (pt.color >> 8) & 0xff;
      const b = pt.color & 0xff;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
      ctx.fillRect(p.screenX * sx - sz * 0.5, p.screenY * sy - sz * 0.5, sz, sz);
    }

    // 8b. Radial boost / jump speed lines for this viewport
    if (data.speedLineIntensity && data.speedLineIntensity > 0.02) {
      drawSpeedLinesCanvas(
        ctx,
        vp.x * sx,
        vp.y * sy,
        vp.width * sx,
        vp.height * sy,
        data.speedLineIntensity,
        data.elapsedClock
      );
    }

    // 9. Lightning bolts & screen flash overlay
    if (data.lightningBolts && data.lightningBolts.length > 0) {
      const topY = vp.y * sy;
      for (const bolt of data.lightningBolts) {
        const p = m7.project(bolt.x, bolt.y, 6);
        if (!p.visible || p.depth > 1750) continue;
        const bx = p.screenX * sx;
        const by = p.screenY * sy;
        const lifeT = Math.max(0, Math.min(1, bolt.timer / Math.max(0.01, bolt.maxTimer)));
        const segs = 7;
        const jitter = Math.max(6, Math.min(26, p.scale * 14 * sx));
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // Outer golden electric glow
        ctx.strokeStyle = `rgba(250, 204, 21, ${(lifeT * 0.9).toFixed(2)})`;
        ctx.lineWidth = Math.max(3, Math.min(12, p.scale * 6 * sx));
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const jag = s === 0 || s === segs ? 0 : Math.sin(bolt.seed + s * 2.7 + data.elapsedClock * 40) * jitter;
          const px = bx + jag;
          const py = topY + (by - topY) * frac;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        // Inner white-cyan core
        ctx.strokeStyle = `rgba(240, 253, 255, ${lifeT.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, Math.min(5, p.scale * 2.5 * sx));
        ctx.stroke();
        ctx.restore();
      }
    }

    if (data.lightningFlashAlpha && data.lightningFlashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(254, 249, 195, ${Math.min(0.75, data.lightningFlashAlpha).toFixed(3)})`;
      ctx.fillRect(vp.x * sx, vp.y * sy, vp.width * sx, vp.height * sy);
      ctx.restore();
    }

    ctx.restore();
  }

  public destroy(): void {
    this.overlayImage.destroy();
  }
}
