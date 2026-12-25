import Phaser from 'phaser';
import {
  CircuitTrack,
  CURB_WIDTH,
  ROAD_HALF_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './track';

export interface ProjectedPoint {
  visible: boolean;
  screenX: number;
  screenY: number;
  scale: number;
  depth: number;
}

export interface Mode7CameraState {
  camX: number;
  camY: number;
  camZ: number;
  camAngle: number;
  cosA: number;
  sinA: number;
  rightX: number;
  rightY: number;
  viewX: number;
  viewY: number;
  viewW: number;
  viewH: number;
  horizonY: number;
  focalScreen: number;
}

const GROUND_TEX_KEY = 'mode7_ground_tex';
const MAP_W = 1536;
const MAP_H = 1152;
const BUF_W = 384;
const BUF_H = 152;

export const HORIZON_NORM = 0.40;
export const FOCAL_NORM = 0.86;
export const CAM_HEIGHT = 46;
export const CAM_BACK_DIST = 96;

export interface Mode7SharedBuffers {
  mapPixels: Uint32Array;
  grassPixels: Uint32Array;
  grassW: number;
  grassH: number;
}

export class Mode7Renderer {
  private readonly scene: Phaser.Scene;
  private mapPixels: Uint32Array;
  private grassPixels: Uint32Array;
  private grassW: number;
  private grassH: number;
  private grassTileCanvas: HTMLCanvasElement | null = null;
  private theme:
    | 'meadow'
    | 'urban_slp'
    | 'cosmic_arcoiris'
    | 'chocolate_constanzo'
    | 'tienda_constanzo'
    | 'tianguis_fierreros' = 'meadow';
  private worldW: number = WORLD_WIDTH;
  private worldH: number = WORLD_HEIGHT;

  private readonly canvasTex: Phaser.Textures.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly imgData: ImageData;
  private readonly out32: Uint32Array;

  public readonly skySprite: Phaser.GameObjects.TileSprite;
  public readonly groundImage: Phaser.GameObjects.Image;

  private viewX = 0;
  private viewY = 0;
  private viewW = 1280;
  private viewH = 720;
  private horizonY = 288;
  private focalScreen = 619;

  private camX = 0;
  private camY = 0;
  private camZ = CAM_HEIGHT;
  private camAngle = 0;
  private cosA = 1;
  private sinA = 0;
  private rightX = 0;
  private rightY = 1;

  constructor(
    scene: Phaser.Scene,
    track: CircuitTrack,
    texKey = GROUND_TEX_KEY,
    shared?: Mode7SharedBuffers
  ) {
    this.scene = scene;
    this.theme = track.theme;
    this.worldW = track.worldWidth;
    this.worldH = track.worldHeight;

    if (shared) {
      this.mapPixels = shared.mapPixels;
      this.grassPixels = shared.grassPixels;
      this.grassW = shared.grassW;
      this.grassH = shared.grassH;
    } else {
      this.grassW = 128;
      this.grassH = 128;
      let gCanvas: HTMLCanvasElement | null = null;
      let loadedGrass = false;
      try {
        if (scene.textures.exists('grass_tile')) {
          const grassSrc = scene.textures.get('grass_tile').getSourceImage() as
            | HTMLImageElement
            | HTMLCanvasElement
            | undefined;
          if (grassSrc && (grassSrc.width || 0) > 32 && (grassSrc.height || 0) > 32) {
            const probeCanvas = document.createElement('canvas');
            probeCanvas.width = this.grassW;
            probeCanvas.height = this.grassH;
            const probeCtx = probeCanvas.getContext('2d')!;
            probeCtx.imageSmoothingEnabled = false;
            probeCtx.drawImage(grassSrc, 0, 0, this.grassW, this.grassH);
            const gData = probeCtx.getImageData(0, 0, this.grassW, this.grassH);
            this.grassPixels = new Uint32Array(gData.data.buffer);
            gCanvas = probeCanvas;
            loadedGrass = true;
          }
        }
      } catch {
        loadedGrass = false;
      }
      if (!loadedGrass || !gCanvas) {
        gCanvas = document.createElement('canvas');
        gCanvas.width = this.grassW;
        gCanvas.height = this.grassH;
        const gCtx = gCanvas.getContext('2d')!;
        gCtx.imageSmoothingEnabled = false;
        gCtx.fillStyle = '#388e3c';
        gCtx.fillRect(0, 0, this.grassW, this.grassH);
        gCtx.fillStyle = '#43a047';
        for (let ty = 0; ty < this.grassH; ty += 16) {
          for (let tx = 0; tx < this.grassW; tx += 16) {
            if (((tx + ty) / 16) % 2 === 0) gCtx.fillRect(tx, ty, 16, 16);
          }
        }
        const gData = gCtx.getImageData(0, 0, this.grassW, this.grassH);
        this.grassPixels = new Uint32Array(gData.data.buffer);
      }
      this.grassTileCanvas = gCanvas;

      this.mapPixels = this.bakeTrackMap(track, gCanvas);
    }

    if (scene.textures.exists(texKey)) {
      scene.textures.remove(texKey);
    }
    this.canvasTex = scene.textures.createCanvas(texKey, BUF_W, BUF_H)!;
    this.ctx = this.canvasTex.getContext();
    this.imgData = this.ctx.createImageData(BUF_W, BUF_H);
    this.out32 = new Uint32Array(this.imgData.data.buffer);

    const skyKey = this.getSkyKeyForTheme(track.theme);
    this.skySprite = scene.add
      .tileSprite(0, 0, 1280, 300, skyKey)
      .setOrigin(0, 0)
      .setDepth(1);

    this.groundImage = scene.add
      .image(0, 300, texKey)
      .setOrigin(0, 0)
      .setDepth(2);

    this.resize(scene.scale.width, scene.scale.height);
  }

  private getSkyKeyForTheme(
    theme:
      | 'meadow'
      | 'urban_slp'
      | 'cosmic_arcoiris'
      | 'chocolate_constanzo'
      | 'tienda_constanzo'
      | 'tianguis_fierreros'
  ): string {
    if (theme === 'urban_slp') return 'sky_slp_horizon';
    if (theme === 'cosmic_arcoiris') return 'sky_arcoiris_horizon';
    if (theme === 'chocolate_constanzo') return 'sky_constanzo_horizon';
    if (theme === 'tienda_constanzo') return 'sky_tienda_constanzo_horizon';
    if (theme === 'tianguis_fierreros') return 'sky_fierreros_horizon';
    return 'sky_horizon';
  }

  public rebuildTrack(track: CircuitTrack, shared?: Mode7SharedBuffers): void {
    this.theme = track.theme;
    this.worldW = track.worldWidth;
    this.worldH = track.worldHeight;
    if (shared) {
      this.mapPixels = shared.mapPixels;
      this.grassPixels = shared.grassPixels;
      this.grassW = shared.grassW;
      this.grassH = shared.grassH;
    } else if (this.grassTileCanvas) {
      this.mapPixels = this.bakeTrackMap(track, this.grassTileCanvas);
    }

    const skyKey = this.getSkyKeyForTheme(track.theme);
    if (this.scene.textures.exists(skyKey)) {
      this.skySprite.setTexture(skyKey);
    }
    this.setViewport(this.viewX, this.viewY, this.viewW, this.viewH);
  }

  public getSharedBuffers(): Mode7SharedBuffers {
    return {
      mapPixels: this.mapPixels,
      grassPixels: this.grassPixels,
      grassW: this.grassW,
      grassH: this.grassH,
    };
  }

  public setVisible(visible: boolean): void {
    this.skySprite.setVisible(visible);
    this.groundImage.setVisible(visible);
  }

  private bakeTrackMap(track: CircuitTrack, grassTileCanvas: HTMLCanvasElement): Uint32Array {
    const canvas = document.createElement('canvas');
    canvas.width = MAP_W;
    canvas.height = MAP_H;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const sx = MAP_W / track.worldWidth;
    const sy = MAP_H / track.worldHeight;
    const hw = track.roadHalfWidth;
    const isUrban = track.theme === 'urban_slp';
    const isCosmic = track.theme === 'cosmic_arcoiris';
    const isConstanzo = track.theme === 'chocolate_constanzo';
    const isTienda = track.theme === 'tienda_constanzo';
    const isFierreros = track.theme === 'tianguis_fierreros';

    // Fill background surface
    if (isCosmic) {
      // Deep starry cosmic space void
      ctx.fillStyle = '#060918';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
      // Subtle cosmic nebula glow washes
      const grad1 = ctx.createRadialGradient(MAP_W * 0.28, MAP_H * 0.32, 20, MAP_W * 0.28, MAP_H * 0.32, 340);
      grad1.addColorStop(0, 'rgba(139, 92, 246, 0.22)');
      grad1.addColorStop(1, 'rgba(6, 9, 24, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, MAP_W, MAP_H);

      const grad2 = ctx.createRadialGradient(MAP_W * 0.74, MAP_H * 0.65, 20, MAP_W * 0.74, MAP_H * 0.65, 360);
      grad2.addColorStop(0, 'rgba(6, 182, 212, 0.18)');
      grad2.addColorStop(1, 'rgba(6, 9, 24, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, MAP_W, MAP_H);

      // Twinkling pixel stars scattered across space
      let starSeed = 777123;
      const starRand = () => {
        starSeed = (starSeed * 1664525 + 1013904223) >>> 0;
        return starSeed / 4294967296;
      };
      const starColors = ['#ffffff', '#fef08a', '#bae6fd', '#f5d0fe'];
      for (let i = 0; i < 650; i++) {
        const rx = Math.floor(starRand() * MAP_W);
        const ry = Math.floor(starRand() * MAP_H);
        const sz = starRand() > 0.82 ? 3 : 2;
        ctx.fillStyle = starColors[i % starColors.length];
        ctx.fillRect(rx, ry, sz, sz);
      }
    } else if (isConstanzo) {
      // Warm vintage chocolate factory floor (creamy terracotta/caramel checkerboard tiles)
      ctx.fillStyle = '#c89b6e';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
      const tile = 32;
      for (let gy = 0; gy < MAP_H; gy += tile) {
        for (let gx = 0; gx < MAP_W; gx += tile) {
          const alt = ((gx / tile) + (gy / tile)) % 2 === 0;
          ctx.fillStyle = alt ? '#d6ad82' : '#b88656';
          ctx.fillRect(gx, gy, tile, tile);
        }
      }
      ctx.strokeStyle = 'rgba(78, 38, 18, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < MAP_W; gx += tile) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, MAP_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < MAP_H; gy += tile) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(MAP_W, gy);
        ctx.stroke();
      }
      // Large central melted chocolate reservoir pool inside the factory infield
      ctx.fillStyle = '#a16207';
      ctx.beginPath();
      ctx.ellipse(MAP_W * 0.5, MAP_H * 0.54, MAP_W * 0.16, MAP_H * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e2612';
      ctx.beginPath();
      ctx.ellipse(MAP_W * 0.5, MAP_H * 0.54, MAP_W * 0.148, MAP_H * 0.106, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c88d55';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(MAP_W * 0.48, MAP_H * 0.53, 32, 0.2, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(MAP_W * 0.54, MAP_H * 0.55, 22, 1.0, Math.PI * 1.9);
      ctx.stroke();
    } else if (isTienda) {
      // Classic Constanzo candy store cream-and-brown checkered tile floor
      ctx.fillStyle = '#f3e3c6';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
      const tile = 24;
      for (let gy = 0; gy < MAP_H; gy += tile) {
        for (let gx = 0; gx < MAP_W; gx += tile) {
          const alt = ((gx / tile) + (gy / tile)) % 2 === 0;
          ctx.fillStyle = alt ? '#f5e6cc' : '#a9754c';
          ctx.fillRect(gx, gy, tile, tile);
        }
      }
      ctx.strokeStyle = 'rgba(74, 42, 20, 0.24)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < MAP_W; gx += tile) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, MAP_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < MAP_H; gy += tile) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(MAP_W, gy);
        ctx.stroke();
      }
    } else if (isFierreros) {
      // Sun-baked San Luis Potosí tianguis ground (warm sandy earth + market flagstones)
      ctx.fillStyle = '#cbb89d';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
      const tile = 28;
      for (let gy = 0; gy < MAP_H; gy += tile) {
        for (let gx = 0; gx < MAP_W; gx += tile) {
          const alt = ((gx / tile) + (gy / tile)) % 2 === 0;
          ctx.fillStyle = alt ? '#d4c3aa' : '#c0ac8e';
          ctx.fillRect(gx, gy, tile, tile);
        }
      }
      ctx.strokeStyle = 'rgba(101, 82, 58, 0.15)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < MAP_W; gx += tile) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, MAP_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < MAP_H; gy += tile) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(MAP_W, gy);
        ctx.stroke();
      }
    } else if (isUrban) {
      ctx.fillStyle = '#c8bda8';
      ctx.fillRect(0, 0, MAP_W, MAP_H);
      ctx.strokeStyle = 'rgba(92, 76, 58, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < MAP_W; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, MAP_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < MAP_H; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(MAP_W, gy);
        ctx.stroke();
      }
      // Interior city block courtyard footprint matching mapa_maestro.jpg
      ctx.fillStyle = '#b4a892';
      ctx.beginPath();
      ctx.moveTo(1180 * sx, 640 * sy);
      ctx.lineTo(2340 * sx, 940 * sy);
      ctx.lineTo(2360 * sx, 2090 * sy);
      ctx.lineTo(1200 * sx, 2110 * sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5c8f35';
      ctx.beginPath();
      ctx.moveTo(1380 * sx, 920 * sy);
      ctx.lineTo(2140 * sx, 1100 * sy);
      ctx.lineTo(2160 * sx, 1840 * sy);
      ctx.lineTo(1400 * sx, 1860 * sy);
      ctx.closePath();
      ctx.fill();
    } else {
      const pattern = ctx.createPattern(grassTileCanvas, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, MAP_W, MAP_H);
      } else {
        ctx.fillStyle = '#388e3c';
        ctx.fillRect(0, 0, MAP_W, MAP_H);
      }
    }

    const pts = track.points;
    const n = pts.length;
    const strokeLoop = (widthWorld: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = widthWorld * ((sx + sy) * 0.5);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const px = pts[i].x * sx;
        const py = pts[i].y * sy;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };

    const strokeOffset = (offset: number, color: string, widthPx: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const px = (pts[i].x + pts[i].nx * offset) * sx;
        const py = (pts[i].y + pts[i].ny * offset) * sy;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };

    if (isCosmic) {
      // 1. Vivid horizontal rainbow-striped space highway with variable width,
      //    no-guardrail narrow sections, and open space chasm gaps!
      const rainbowColors = [
        '#ef4444', // red
        '#f97316', // orange
        '#facc15', // yellow
        '#22c55e', // green
        '#06b6d4', // cyan
        '#3b82f6', // blue
        '#a855f7', // violet
      ];
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        if (a.isGap || b.isGap) {
          // Chasm gap lip warning stripes at the exact takeoff / landing edges
          const prev = pts[(i - 1 + n) % n];
          if (!a.isGap && b.isGap) {
            ctx.strokeStyle = '#ff2e93';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo((a.x - a.nx * a.halfWidth) * sx, (a.y - a.ny * a.halfWidth) * sy);
            ctx.lineTo((a.x + a.nx * a.halfWidth) * sx, (a.y + a.ny * a.halfWidth) * sy);
            ctx.stroke();
          } else if (a.isGap && !b.isGap) {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo((b.x - b.nx * b.halfWidth) * sx, (b.y - b.ny * b.halfWidth) * sy);
            ctx.lineTo((b.x + b.nx * b.halfWidth) * sx, (b.y + b.ny * b.halfWidth) * sy);
            ctx.stroke();
          } else if (prev.isGap && a.isGap) {
            // Subtle floating space star dust inside the chasm
            ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(244, 114, 182, 0.35)';
            ctx.fillRect(a.x * sx - 1, a.y * sy - 1, 2, 2);
          }
          continue;
        }

        const hwA = a.halfWidth;
        const hwB = b.halfWidth;

        // Guardrails where present; sharp neon crimson/cyan danger trim on no-guardrail narrow sections
        if (a.hasGuardrail && b.hasGuardrail) {
          const rA = hwA + CURB_WIDTH;
          const rB = hwB + CURB_WIDTH;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo((a.x - a.nx * rA) * sx, (a.y - a.ny * rA) * sy);
          ctx.lineTo((a.x + a.nx * rA) * sx, (a.y + a.ny * rA) * sy);
          ctx.lineTo((b.x + b.nx * rB) * sx, (b.y + b.ny * rB) * sy);
          ctx.lineTo((b.x - b.nx * rB) * sx, (b.y - b.ny * rB) * sy);
          ctx.closePath();
          ctx.fill();
        } else {
          // Thin glowing crimson-white danger edge (no guardrail!)
          const rA = hwA + 6;
          const rB = hwB + 6;
          ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#f8fafc';
          ctx.beginPath();
          ctx.moveTo((a.x - a.nx * rA) * sx, (a.y - a.ny * rA) * sy);
          ctx.lineTo((a.x + a.nx * rA) * sx, (a.y + a.ny * rA) * sy);
          ctx.lineTo((b.x + b.nx * rB) * sx, (b.y + b.ny * rB) * sy);
          ctx.lineTo((b.x - b.nx * rB) * sx, (b.y - b.ny * rB) * sy);
          ctx.closePath();
          ctx.fill();
        }

        // Vivid rainbow road deck
        const baseColor = rainbowColors[i % rainbowColors.length];
        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.moveTo((a.x - a.nx * hwA) * sx, (a.y - a.ny * hwA) * sy);
        ctx.lineTo((a.x + a.nx * hwA) * sx, (a.y + a.ny * hwA) * sy);
        ctx.lineTo((b.x + b.nx * hwB) * sx, (b.y + b.ny * hwB) * sy);
        ctx.lineTo((b.x - b.nx * hwB) * sx, (b.y - b.ny * hwB) * sy);
        ctx.closePath();
        ctx.fill();

        // Crisp luminous neon white transverse speed line between bands
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo((a.x - a.nx * hwA) * sx, (a.y - a.ny * hwA) * sy);
        ctx.lineTo((a.x + a.nx * hwA) * sx, (a.y + a.ny * hwA) * sy);
        ctx.stroke();

        // Center luminous guide stripe
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(a.x * sx, a.y * sy);
        ctx.lineTo(b.x * sx, b.y * sy);
        ctx.stroke();

        // Sparkling star dots along golden guardrails
        if (a.hasGuardrail && i % 2 === 0) {
          for (const side of [-1, 1]) {
            const gx = (a.x + a.nx * side * (hwA + CURB_WIDTH * 0.55)) * sx;
            const gy = (a.y + a.ny * side * (hwA + CURB_WIDTH * 0.55)) * sy;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(gx - 2, gy - 2, 4, 4);
          }
        }
      }
    } else if (isConstanzo) {
      // 1. Flowing melted chocolate canals alongside both sides of the circuit (with brass banks!)
      strokeLoop((hw + CURB_WIDTH + 64) * 2, '#92400e'); // outer brass canal wall
      strokeLoop((hw + CURB_WIDTH + 56) * 2, '#4a210d'); // deep melted dark chocolate river
      strokeLoop((hw + CURB_WIDTH + 44) * 2, '#6b3216'); // glossy mid-stream chocolate
      // Creamy caramel swirl streaks flowing along the chocolate canals
      for (let i = 0; i < n; i += 2) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        for (const side of [-1, 1]) {
          const rSwirl = hw + CURB_WIDTH + 34 + (i % 4) * 4;
          ctx.strokeStyle = i % 4 === 0 ? 'rgba(253, 224, 71, 0.35)' : 'rgba(217, 155, 92, 0.48)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * rSwirl) * sx, (a.y + a.ny * side * rSwirl) * sy);
          ctx.lineTo((b.x + b.nx * side * rSwirl) * sx, (b.y + b.ny * side * rSwirl) * sy);
          ctx.stroke();
        }
      }
      strokeLoop((hw + CURB_WIDTH + 10) * 2, '#b45309'); // inner brass lip next to curbs
      strokeLoop((hw + CURB_WIDTH + 3) * 2, '#451a03');  // dark cocoa groove

      // 2. Wafer & candy-striped curbs (alternating cream wafer, Constanzo crimson, and golden caramel)
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const mod = i % 3;
        const baseColor = mod === 0 ? '#dc2626' : mod === 1 ? '#fef3c7' : '#d97706';
        const shadeColor = mod === 0 ? '#991b1b' : mod === 1 ? '#e7d5a8' : '#92400e';

        for (const side of [-1, 1]) {
          const r0 = hw;
          const rMid = hw + CURB_WIDTH * 0.68;
          const r1 = hw + CURB_WIDTH;

          ctx.fillStyle = shadeColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = baseColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
          ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 3. Rich chocolate-brown / cocoa racing surface with wafer edge trim
      strokeLoop(hw * 2, '#4a2511');
      strokeLoop((hw - 10) * 2, '#5c3018');
      strokeLoop((hw - 24) * 2, '#6b3a1e');
      strokeOffset(-(hw - 6), '#fde68a', 2.2);
      strokeOffset(hw - 6, '#fde68a', 2.2);
    } else if (isTienda) {
      // Indoor Constanzo store: red-and-white striped racing curbs framing the cream-and-brown checkered tile floor!
      // Subtle dark mahogany baseboard shadow strip directly under the continuous 3D store walls
      strokeOffset(-(hw + CURB_WIDTH + 24), 'rgba(54, 24, 8, 0.72)', 6);
      strokeOffset(hw + CURB_WIDTH + 24, 'rgba(54, 24, 8, 0.72)', 6);
      // Subtle dark wood/shadow outline just outside the curbs so the racing lane pops clearly
      strokeOffset(-(hw + CURB_WIDTH + 3), 'rgba(69, 26, 3, 0.45)', 3);
      strokeOffset(hw + CURB_WIDTH + 3, 'rgba(69, 26, 3, 0.45)', 3);

      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const isRed = i % 2 === 0;
        const baseColor = isRed ? '#dc2626' : '#f8fafc';
        const hiColor = isRed ? '#ef4444' : '#ffffff';
        const shadeColor = isRed ? '#991b1b' : '#cbd5e1';

        for (const side of [-1, 1]) {
          const r0 = hw;
          const rMid = hw + CURB_WIDTH * 0.68;
          const r1 = hw + CURB_WIDTH;

          ctx.fillStyle = shadeColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = baseColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
          ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = hiColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * (r0 + 3)) * sx, (a.y + a.ny * side * (r0 + 3)) * sy);
          ctx.lineTo((b.x + b.nx * side * (r0 + 3)) * sx, (b.y + b.ny * side * (r0 + 3)) * sy);
          ctx.stroke();
        }
      }

      // Faint subtle rubber tire tracks on the glossy tile racing groove
      strokeOffset(-40, 'rgba(69, 26, 3, 0.08)', 7);
      strokeOffset(40, 'rgba(69, 26, 3, 0.08)', 7);
    } else if (isFierreros) {
      // 1. Twin parallel railroad beds (gravel ballast + wooden ties + steel rails) on BOTH sides!
      strokeLoop((hw + CURB_WIDTH + 66) * 2, '#9a8b78'); // outer sandy market verge
      strokeLoop((hw + CURB_WIDTH + 58) * 2, '#78716c'); // crushed stone ballast gravel bed
      strokeLoop((hw + CURB_WIDTH + 50) * 2, '#8c847c'); // lighter center ballast gravel

      // Wooden railroad ties (durmientes) perpendicular to BOTH parallel tracks
      const railCenterOff = hw + CURB_WIDTH + 34;
      const tieHalf = 14;
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        for (let sub = 0; sub < 2; sub++) {
          const t = sub * 0.5;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          for (const side of [-1, 1]) {
            const innerR = railCenterOff - tieHalf;
            const outerR = railCenterOff + tieHalf;
            ctx.strokeStyle = '#5c3a21';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo((px + a.nx * side * innerR) * sx, (py + a.ny * side * innerR) * sy);
            ctx.lineTo((px + a.nx * side * outerR) * sx, (py + a.ny * side * outerR) * sy);
            ctx.stroke();
          }
        }
      }

      // Twin gleaming steel rails on BOTH left and right parallel railroad tracks
      const railHalfGauge = 8.5;
      for (const side of [-1, 1]) {
        const rInner = side * (railCenterOff - railHalfGauge);
        const rOuter = side * (railCenterOff + railHalfGauge);
        strokeOffset(rInner, '#334155', 3.4);
        strokeOffset(rInner, '#e2e8f0', 1.6);
        strokeOffset(rOuter, '#334155', 3.4);
        strokeOffset(rOuter, '#e2e8f0', 1.6);
      }

      // Inner gravel shoulder between asphalt curb and railroad bed
      strokeLoop((hw + CURB_WIDTH + 10) * 2, '#64748b');

      // 2. Colorful painted Mexican tianguis curbs (red, yellow, turquoise, orange, white)
      const fierrerosCurbBase = ['#ef4444', '#facc15', '#06b6d4', '#f97316', '#f8fafc'];
      const fierrerosCurbShade = ['#b91c1c', '#ca8a04', '#0e7490', '#c2410c', '#cbd5e1'];
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const ci = i % fierrerosCurbBase.length;
        const baseColor = fierrerosCurbBase[ci];
        const shadeColor = fierrerosCurbShade[ci];

        for (const side of [-1, 1]) {
          const r0 = hw;
          const rMid = hw + CURB_WIDTH * 0.68;
          const r1 = hw + CURB_WIDTH;

          ctx.fillStyle = shadeColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = baseColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
          ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 3. Sunlit Mexican street asphalt road running between the train tracks
      strokeLoop(hw * 2, '#334155');
      strokeLoop((hw - 10) * 2, '#3f4b5b');
      strokeLoop((hw - 24) * 2, '#475569');
      strokeOffset(-(hw - 6), '#f8fafc', 2.0);
      strokeOffset(hw - 6, '#f8fafc', 2.0);
    } else if (isUrban) {
      // Sunlit concrete sidewalks flanking both sides of Circuito Los Ángeles (IMAGEN 01–05)
      strokeLoop((hw + CURB_WIDTH + 74) * 2, '#9ca3af');
      strokeLoop((hw + CURB_WIDTH + 66) * 2, '#d8d4cc');
      // Subtle dark sidewalk-to-wall contact shadow line right under the continuous 3D street facades
      strokeOffset(-(hw + CURB_WIDTH + 54), 'rgba(30, 27, 24, 0.62)', 5);
      strokeOffset(hw + CURB_WIDTH + 54, 'rgba(30, 27, 24, 0.62)', 5);
      strokeLoop((hw + CURB_WIDTH + 6) * 2, '#4b5563');

      // Subtle concrete sidewalk slab expansion joints
      for (let i = 0; i < n; i += 2) {
        const p = pts[i];
        for (const side of [-1, 1]) {
          const rIn = hw + CURB_WIDTH + 6;
          const rOut = hw + CURB_WIDTH + 64;
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo((p.x + p.nx * side * rIn) * sx, (p.y + p.ny * side * rIn) * sy);
          ctx.lineTo((p.x + p.nx * side * rOut) * sx, (p.y + p.ny * side * rOut) * sy);
          ctx.stroke();
        }
      }

      // Crisp red-and-white racing curbs on BOTH sides (matching IMAGEN_01.jpeg)
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const isRed = i % 2 === 0;
        const baseColor = isRed ? '#dc2626' : '#f8fafc';
        const hiColor = isRed ? '#ef4444' : '#ffffff';
        const shadeColor = isRed ? '#991b1b' : '#cbd5e1';

        for (const side of [-1, 1]) {
          const r0 = hw;
          const rMid = hw + CURB_WIDTH * 0.68;
          const r1 = hw + CURB_WIDTH;

          ctx.fillStyle = shadeColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = baseColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
          ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = hiColor;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * (r0 + 3)) * sx, (a.y + a.ny * side * (r0 + 3)) * sy);
          ctx.lineTo((b.x + b.nx * side * (r0 + 3)) * sx, (b.y + b.ny * side * (r0 + 3)) * sy);
          ctx.stroke();
        }
      }

      // Sunlit medium-cool urban asphalt road
      strokeLoop(hw * 2, '#414b59');
      strokeLoop((hw - 10) * 2, '#4d5868');
      strokeLoop((hw - 24) * 2, '#586475');

      // White double-chevron arrows painted on the asphalt (IMAGEN_01.jpeg)
      const drawAsphaltChevronPair = (ptIdx: number, latOffset: number) => {
        const pt = pts[((ptIdx % n) + n) % n];
        for (let k = 0; k < 2; k++) {
          const alongShift = k * 24;
          const cx = pt.x + pt.nx * latOffset + pt.tx * alongShift;
          const cy = pt.y + pt.ny * latOffset + pt.ty * alongShift;
          const tipX = cx + pt.tx * 16;
          const tipY = cy + pt.ty * 16;
          const wingL_X = cx - pt.tx * 8 - pt.nx * 22;
          const wingL_Y = cy - pt.ty * 8 - pt.ny * 22;
          const wingR_X = cx - pt.tx * 8 + pt.nx * 22;
          const wingR_Y = cy - pt.ty * 8 + pt.ny * 22;

          ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'butt';
          ctx.lineJoin = 'miter';
          ctx.beginPath();
          ctx.moveTo(wingL_X * sx, wingL_Y * sy);
          ctx.lineTo(tipX * sx, tipY * sy);
          ctx.lineTo(wingR_X * sx, wingR_Y * sy);
          ctx.stroke();
        }
      };

      // Prominent start-straight chevrons on García Diego (Seg 1) + rhythmic straightaway chevrons
      const chevronDeltas = [2, 11, 20, 52, 82, 118, 162, 188];
      for (const delta of chevronDeltas) {
        drawAsphaltChevronPair(track.startIndex + delta, -46);
        drawAsphaltChevronPair(track.startIndex + delta, 46);
      }
    } else {
      strokeLoop((hw + CURB_WIDTH + 34) * 2, '#2f7d32');
      strokeLoop((hw + CURB_WIDTH + 22) * 2, '#a38258');
      strokeLoop((hw + CURB_WIDTH + 14) * 2, '#b69468');
      strokeLoop((hw + CURB_WIDTH + 3) * 2, '#3b2e1e');

      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        const isRed = i % 2 === 0;
        const baseColor = isRed ? '#dc2626' : '#f1f5f9';
        const hiColor = isRed ? '#ef4444' : '#ffffff';
        const shadeColor = isRed ? '#991b1b' : '#cbd5e1';

        for (const side of [-1, 1]) {
          const r0 = hw;
          const rMid = hw + CURB_WIDTH * 0.68;
          const r1 = hw + CURB_WIDTH;

          ctx.fillStyle = shadeColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = baseColor;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
          ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
          ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = hiColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo((a.x + a.nx * side * (r0 + 3)) * sx, (a.y + a.ny * side * (r0 + 3)) * sy);
          ctx.lineTo((b.x + b.nx * side * (r0 + 3)) * sx, (b.y + b.ny * side * (r0 + 3)) * sy);
          ctx.stroke();
        }
      }

      strokeLoop(hw * 2, '#374151');
      strokeLoop((hw - 9) * 2, '#4b5563');
      strokeLoop((hw - 22) * 2, '#566274');
    }

    if (!isCosmic && !isTienda) {
      // Worn rubber racing-line grooves
      strokeOffset(-42, 'rgba(30, 41, 59, 0.24)', 9);
      strokeOffset(42, 'rgba(30, 41, 59, 0.24)', 9);
      strokeOffset(-28, 'rgba(203, 213, 225, 0.08)', 4);
      strokeOffset(28, 'rgba(203, 213, 225, 0.08)', 4);

      let grainSeed = 133791;
      const grainRand = () => {
        grainSeed = (grainSeed * 1664525 + 1013904223) >>> 0;
        return grainSeed / 4294967296;
      };
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        if (i % 2 === 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo((p.x - p.nx * (hw - 14)) * sx, (p.y - p.ny * (hw - 14)) * sy);
          ctx.lineTo((p.x + p.nx * (hw - 14)) * sx, (p.y + p.ny * (hw - 14)) * sy);
          ctx.stroke();
        }
        for (let g = 0; g < 10; g++) {
          const lat = (grainRand() * 2 - 1) * (hw - 12);
          const along = (grainRand() - 0.5) * 44;
          const gx = (p.x + p.nx * lat + p.tx * along) * sx;
          const gy = (p.y + p.ny * lat + p.ty * along) * sy;
          ctx.fillStyle = grainRand() > 0.5 ? 'rgba(226, 232, 240, 0.14)' : 'rgba(15, 23, 42, 0.2)';
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // Crisp white edge lines
      strokeOffset(-(hw - 6), '#f8fafc', 3);
      strokeOffset(hw - 6, '#f8fafc', 3);

      // Golden dashed centerline (skipped on Circuito Los Ángeles urban asphalt which uses white chevrons)
      if (!isUrban) {
        for (let i = 0; i < n; i += 2) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(a.x * sx, a.y * sy);
          ctx.lineTo(b.x * sx, b.y * sy);
          ctx.stroke();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(a.x * sx, a.y * sy);
          ctx.lineTo(b.x * sx, b.y * sy);
          ctx.stroke();
        }
      }
    }

    // Segment 6 Yellow Pedestrian Crosswalk (Circuito Los Ángeles)
    if (isUrban) {
      const cwIdx = (track.startIndex + 114) % n;
      const cwPt = pts[cwIdx];
      const cwStripes = 7;
      const cwLen = 34;
      const cwSpan = (hw - 8) * 2;
      const stripePitch = cwSpan / cwStripes;
      const stripeW = stripePitch * 0.56;
      ctx.fillStyle = '#facc15';
      for (let s = 0; s < cwStripes; s++) {
        const latCenter = -(hw - 8) + (s + 0.5) * stripePitch;
        const lat0 = latCenter - stripeW * 0.5;
        const lat1 = latCenter + stripeW * 0.5;
        const along0 = -cwLen * 0.5;
        const along1 = cwLen * 0.5;
        ctx.beginPath();
        ctx.moveTo((cwPt.x + cwPt.tx * along0 + cwPt.nx * lat0) * sx, (cwPt.y + cwPt.ty * along0 + cwPt.ny * lat0) * sy);
        ctx.lineTo((cwPt.x + cwPt.tx * along1 + cwPt.nx * lat0) * sx, (cwPt.y + cwPt.ty * along1 + cwPt.ny * lat0) * sy);
        ctx.lineTo((cwPt.x + cwPt.tx * along1 + cwPt.nx * lat1) * sx, (cwPt.y + cwPt.ty * along1 + cwPt.ny * lat1) * sy);
        ctx.lineTo((cwPt.x + cwPt.tx * along0 + cwPt.nx * lat1) * sx, (cwPt.y + cwPt.ty * along0 + cwPt.ny * lat1) * sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Floor Boost Pads (Aceleradores en el piso) — glowing neon chevron pads on the track surface
    for (const pad of track.boostPads) {
      const hl = pad.halfLen;
      const hwPad = pad.halfWidth;
      const toMap = (along: number, lat: number): [number, number] => [
        (pad.x + pad.tx * along + pad.nx * lat) * sx,
        (pad.y + pad.ty * along + pad.ny * lat) * sy,
      ];

      // Outer luminous aura
      ctx.fillStyle = pad.mega ? 'rgba(250, 204, 21, 0.45)' : 'rgba(34, 211, 238, 0.38)';
      ctx.beginPath();
      const [ax0, ay0] = toMap(-hl - 6, -hwPad - 6);
      const [ax1, ay1] = toMap(hl + 6, -hwPad - 6);
      const [ax2, ay2] = toMap(hl + 6, hwPad + 6);
      const [ax3, ay3] = toMap(-hl - 6, hwPad + 6);
      ctx.moveTo(ax0, ay0);
      ctx.lineTo(ax1, ay1);
      ctx.lineTo(ax2, ay2);
      ctx.lineTo(ax3, ay3);
      ctx.closePath();
      ctx.fill();

      // Dark metallic recessed pad housing (gives high contrast even on rainbow road!)
      ctx.fillStyle = '#0b1220';
      ctx.beginPath();
      const [bx0, by0] = toMap(-hl, -hwPad);
      const [bx1, by1] = toMap(hl, -hwPad);
      const [bx2, by2] = toMap(hl, hwPad);
      const [bx3, by3] = toMap(-hl, hwPad);
      ctx.moveTo(bx0, by0);
      ctx.lineTo(bx1, by1);
      ctx.lineTo(bx2, by2);
      ctx.lineTo(bx3, by3);
      ctx.closePath();
      ctx.fill();

      // Glowing side rails on the pad
      ctx.strokeStyle = pad.mega ? '#fde047' : '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Three layered glowing neon chevrons pointing forward (>>>)
      const chevColors = pad.mega
        ? ['#ff2e93', '#f97316', '#fde047']
        : ['#06b6d4', '#4ade80', '#fde047'];
      const chevOffsets = [-hl * 0.56, 0, hl * 0.56];
      for (let c = 0; c < 3; c++) {
        const baseA = chevOffsets[c];
        const tipA = baseA + hl * 0.34;
        const tailA = baseA - hl * 0.16;
        const innerTipA = baseA + hl * 0.16;
        const wSpan = hwPad * 0.78;
        const [pL0x, pL0y] = toMap(tailA, -wSpan);
        const [pTipX, pTipY] = toMap(tipA, 0);
        const [pR0x, pR0y] = toMap(tailA, wSpan);
        const [pR1x, pR1y] = toMap(tailA - hl * 0.12, wSpan);
        const [pInX, pInY] = toMap(innerTipA, 0);
        const [pL1x, pL1y] = toMap(tailA - hl * 0.12, -wSpan);

        ctx.fillStyle = chevColors[c];
        ctx.beginPath();
        ctx.moveTo(pL0x, pL0y);
        ctx.lineTo(pTipX, pTipY);
        ctx.lineTo(pR0x, pR0y);
        ctx.lineTo(pR1x, pR1y);
        ctx.lineTo(pInX, pInY);
        ctx.lineTo(pL1x, pL1y);
        ctx.closePath();
        ctx.fill();

        // Crisp white hot core line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const [wLx, wLy] = toMap(tailA - hl * 0.04, -wSpan * 0.65);
        const [wTx, wTy] = toMap(tipA - hl * 0.05, 0);
        const [wRx, wRy] = toMap(tailA - hl * 0.04, wSpan * 0.65);
        ctx.moveTo(wLx, wLy);
        ctx.lineTo(wTx, wTy);
        ctx.lineTo(wRx, wRy);
        ctx.stroke();
      }
    }

    // Jump Ramp launch decks baked onto the floor (paired with 3D holographic ramp rails!)
    for (const ramp of track.jumpRamps) {
      const hl = ramp.halfLen;
      const hwR = ramp.halfWidth;
      const toMap = (along: number, lat: number): [number, number] => [
        (ramp.x + ramp.tx * along + ramp.nx * lat) * sx,
        (ramp.y + ramp.ty * along + ramp.ny * lat) * sy,
      ];

      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      const [rx0, ry0] = toMap(-hl, -hwR);
      const [rx1, ry1] = toMap(hl, -hwR);
      const [rx2, ry2] = toMap(hl, hwR);
      const [rx3, ry3] = toMap(-hl, hwR);
      ctx.moveTo(rx0, ry0);
      ctx.lineTo(rx1, ry1);
      ctx.lineTo(rx2, ry2);
      ctx.lineTo(rx3, ry3);
      ctx.closePath();
      ctx.fill();

      // Vibrant launch stripes (magenta -> gold -> cyan toward the takeoff lip)
      const bands = ['#a855f7', '#ec4899', '#f97316', '#fde047', '#22d3ee'];
      for (let b = 0; b < bands.length; b++) {
        const a0 = -hl + (b / bands.length) * (hl * 2);
        const a1 = -hl + ((b + 1) / bands.length) * (hl * 2);
        ctx.fillStyle = bands[b];
        ctx.beginPath();
        const [x0, y0] = toMap(a0, -hwR * 0.92);
        const [x1, y1] = toMap(a1, -hwR * 0.92);
        const [x2, y2] = toMap(a1, hwR * 0.92);
        const [x3, y3] = toMap(a0, hwR * 0.92);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
      }

      // Bold white takeoff lip highlight
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      const [lx0, ly0] = toMap(hl, -hwR);
      const [lx1, ly1] = toMap(hl, hwR);
      ctx.moveTo(lx0, ly0);
      ctx.lineTo(lx1, ly1);
      ctx.stroke();
    }

    // Checkered Start / Finish Line
    const sf = pts[track.startIndex];
    const rows = 3;
    const cols = isCosmic ? 18 : 14;
    const cellW = 14;
    const cellH = (hw * 2) / cols;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isWhite = (r + c) % 2 === 0;
        const along0 = (r - rows / 2) * cellW;
        const along1 = along0 + cellW;
        const lat0 = -hw + c * cellH;
        const lat1 = lat0 + cellH;

        ctx.fillStyle = isWhite ? '#ffffff' : '#111827';
        ctx.beginPath();
        ctx.moveTo((sf.x + sf.tx * along0 + sf.nx * lat0) * sx, (sf.y + sf.ty * along0 + sf.ny * lat0) * sy);
        ctx.lineTo((sf.x + sf.tx * along1 + sf.nx * lat0) * sx, (sf.y + sf.ty * along1 + sf.ny * lat0) * sy);
        ctx.lineTo((sf.x + sf.tx * along1 + sf.nx * lat1) * sx, (sf.y + sf.ty * along1 + sf.ny * lat1) * sy);
        ctx.lineTo((sf.x + sf.tx * along0 + sf.nx * lat1) * sx, (sf.y + sf.ty * along0 + sf.ny * lat1) * sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Starting grid boxes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.5;
    for (let slotIdx = 0; slotIdx < 8; slotIdx++) {
      const back = 48 + slotIdx * 38;
      const lat = slotIdx % 2 === 0 ? -52 : 52;
      const cx = sf.x - sf.tx * back + sf.nx * lat;
      const cy = sf.y - sf.ty * back + sf.ny * lat;
      const fx = sf.tx * 20;
      const fy = sf.ty * 20;
      const rx = sf.nx * 20;
      const ry = sf.ny * 20;
      ctx.beginPath();
      ctx.moveTo((cx + fx - rx) * sx, (cy + fy - ry) * sy);
      ctx.lineTo((cx + fx + rx) * sx, (cy + fy + ry) * sy);
      ctx.lineTo((cx - fx * 0.4 + rx) * sx, (cy - fy * 0.4 + ry) * sy);
      ctx.stroke();
    }

    const data = ctx.getImageData(0, 0, MAP_W, MAP_H);
    return new Uint32Array(data.data.buffer);
  }

  public resize(width: number, height: number): void {
    this.setViewport(0, 0, width, height);
  }

  public setViewport(x: number, y: number, width: number, height: number): void {
    this.viewX = Math.round(x);
    this.viewY = Math.round(y);
    this.viewW = Math.max(1, Math.round(width));
    this.viewH = Math.max(1, Math.round(height));
    this.horizonY = this.viewY + Math.round(this.viewH * HORIZON_NORM);
    const maxFocalForWidth = this.viewW * 0.62;
    this.focalScreen = Math.min(
      Math.max(this.viewH * FOCAL_NORM, this.viewW * 0.34),
      maxFocalForWidth
    );

    // Fit sky panorama cleanly above the horizon (with 2px overlap so there's never a seam)
    const skyH = this.horizonY - this.viewY + 2;
    this.skySprite.setPosition(this.viewX, this.viewY);
    this.skySprite.setSize(this.viewW, skyH);
    const skySrc = this.skySprite.texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    const rawTexH = skySrc?.height || 0;
    const texH = rawTexH > 64 ? rawTexH : 1024;
    const skyScale = skyH / texH;
    this.skySprite.setTileScale(skyScale, skyScale);

    // Fit Mode-7 ground image from horizon to bottom edge of this viewport
    const groundH = Math.max(1, this.viewY + this.viewH - this.horizonY);
    this.groundImage.setPosition(this.viewX, this.horizonY);
    this.groundImage.setDisplaySize(this.viewW, groundH);
  }

  public getHorizonY(): number {
    return this.horizonY;
  }

  public getViewSize(): { width: number; height: number } {
    return { width: this.viewW, height: this.viewH };
  }

  public getViewport(): { x: number; y: number; width: number; height: number } {
    return { x: this.viewX, y: this.viewY, width: this.viewW, height: this.viewH };
  }

  public getCameraState(): Mode7CameraState {
    return {
      camX: this.camX,
      camY: this.camY,
      camZ: this.camZ,
      camAngle: this.camAngle,
      cosA: this.cosA,
      sinA: this.sinA,
      rightX: this.rightX,
      rightY: this.rightY,
      viewX: this.viewX,
      viewY: this.viewY,
      viewW: this.viewW,
      viewH: this.viewH,
      horizonY: this.horizonY,
      focalScreen: this.focalScreen,
    };
  }

  public renderGround(camX: number, camY: number, camAngle: number, camZ = CAM_HEIGHT): void {
    this.camX = camX;
    this.camY = camY;
    this.camZ = camZ;
    this.camAngle = camAngle;
    this.cosA = Math.cos(camAngle);
    this.sinA = Math.sin(camAngle);
    this.rightX = -this.sinA;
    this.rightY = this.cosA;

    // Scroll sky panorama smoothly with camera heading
    const skyTexW = this.skySprite.texture.getSourceImage().width || 2048;
    const normAngle = ((camAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    this.skySprite.tilePositionX = (normAngle / (Math.PI * 2)) * skyTexW * 2;

    // Compute buffer-space focal lengths matching screen-space projection exactly!
    const groundScreenH = Math.max(1, this.viewY + this.viewH - this.horizonY);
    const scaleYBufToScreen = groundScreenH / BUF_H;
    const scaleXBufToScreen = this.viewW / BUF_W;
    const halfBufW = BUF_W * 0.5;

    const mapScaleX = MAP_W / this.worldW;
    const mapScaleY = MAP_H / this.worldH;
    const worldW = this.worldW;
    const worldH = this.worldH;
    const isCosmic = this.theme === 'cosmic_arcoiris';
    const isUrban = this.theme === 'urban_slp';
    const isConstanzo = this.theme === 'chocolate_constanzo';
    const isTienda = this.theme === 'tienda_constanzo';
    const isFierreros = this.theme === 'tianguis_fierreros';

    const mapPixels = this.mapPixels;
    const grassPixels = this.grassPixels;
    const grassMaskX = this.grassW - 1;
    const grassMaskY = this.grassH - 1;
    const grassW = this.grassW;
    const out32 = this.out32;

    const hazeR = isCosmic ? 28 : isTienda ? 236 : isConstanzo ? 175 : 185;
    const hazeG = isCosmic ? 18 : isTienda ? 218 : isConstanzo ? 118 : 232;
    const hazeB = isCosmic ? 58 : isTienda ? 188 : isConstanzo ? 68 : 248;

    for (let y = 0; y < BUF_H; y++) {
      // Screen-space vertical offset below horizon for this scanline
      const dyScreen = (y + 0.85) * scaleYBufToScreen;
      const dist = (camZ * this.focalScreen) / dyScreen;

      // World step per horizontal buffer pixel
      const worldPerBufX = (dist * scaleXBufToScreen) / this.focalScreen;
      const stepX = this.rightX * worldPerBufX;
      const stepY = this.rightY * worldPerBufX;

      let wx = camX + this.cosA * dist - stepX * halfBufW;
      let wy = camY + this.sinA * dist - stepY * halfBufW;

      const rowOff = y * BUF_W;

      // Subtle horizon atmospheric haze for the top 7 scanlines
      const haze = y < 7 ? (7 - y) / 14 : 0;

      for (let x = 0; x < BUF_W; x++) {
        let color: number;
        if (wx >= 0 && wx < worldW && wy >= 0 && wy < worldH) {
          const mx = (wx * mapScaleX) | 0;
          const my = (wy * mapScaleY) | 0;
          color = mapPixels[my * MAP_W + mx];
        } else if (isCosmic) {
          // Deep starry space void outside world bounds
          const h = (((wx * 0.12) | 0) * 73856093) ^ (((wy * 0.12) | 0) * 19349663);
          color = (h & 255) === 0 ? 0xffeef9ff : 0xff180906;
        } else if (isTienda) {
          // Cream-and-brown checkered indoor store tile continuation (ABGR)
          const alt = (((wx * 0.018) | 0) + ((wy * 0.018) | 0)) & 1;
          color = alt ? 0xffcce6f5 : 0xff4c75a9;
        } else if (isConstanzo) {
          color = 0xff5686b8; // warm factory terracotta #b88656 in ABGR
        } else if (isFierreros) {
          color = 0xff9db8cb; // sun-baked SLP tianguis earth #cbb89d in ABGR
        } else if (isUrban) {
          color = 0xff9cb3c2; // warm urban stone #c2b39c in ABGR
        } else {
          const gx = ((wx * 0.45) | 0) & grassMaskX;
          const gy = ((wy * 0.45) | 0) & grassMaskY;
          color = grassPixels[gy * grassW + gx];
        }

        if (haze > 0) {
          const r = color & 0xff;
          const g = (color >> 8) & 0xff;
          const b = (color >> 16) & 0xff;
          const nr = (r + (hazeR - r) * haze) | 0;
          const ng = (g + (hazeG - g) * haze) | 0;
          const nb = (b + (hazeB - b) * haze) | 0;
          color = 0xff000000 | (nb << 16) | (ng << 8) | nr;
        }

        out32[rowOff + x] = color;
        wx += stepX;
        wy += stepY;
      }
    }

    this.ctx.putImageData(this.imgData, 0, 0);
    this.canvasTex.refresh();
  }

  public project(wx: number, wy: number, wz = 0): ProjectedPoint {
    const rx = wx - this.camX;
    const ry = wy - this.camY;
    const depth = rx * this.cosA + ry * this.sinA;

    if (depth <= 12 || depth > 2400) {
      return { visible: false, screenX: -9999, screenY: -9999, scale: 0, depth };
    }

    const lat = rx * this.rightX + ry * this.rightY;
    const invDepth = this.focalScreen / depth;
    const screenX = this.viewX + this.viewW * 0.5 + lat * invDepth;
    const screenY = this.horizonY + (this.camZ - wz) * invDepth;

    // Cull sprites far outside horizontal viewport
    const margin = Math.max(180, 260 * (invDepth / 6));
    if (screenX < this.viewX - margin || screenX > this.viewX + this.viewW + margin) {
      return { visible: false, screenX, screenY, scale: invDepth, depth };
    }

    return {
      visible: true,
      screenX,
      screenY,
      scale: invDepth,
      depth,
    };
  }

  public destroy(): void {
    this.skySprite.destroy();
    this.groundImage.destroy();
  }
}
