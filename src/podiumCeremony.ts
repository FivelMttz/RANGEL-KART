import { RACERS, type StandingEntry } from './types';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
  spin: number;
  wobble: number;
}

interface ChampagneDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  foam: boolean;
}

interface CorkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
}

interface SparkleParticle {
  nx: number;
  ny: number;
  phase: number;
  speed: number;
  size: number;
  color: string;
}

interface ImgRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PodiumSlot {
  rank: 1 | 2 | 3;
  cx: number;
  deckY: number;
  kartSize: number;
  badgeX: number;
  badgeY: number;
  entry: StandingEntry | undefined;
}

const PODIUM_BG_SRC = 'assets/backgrounds/podium_la_tipica.jpg';
const COPA_CAJETA_SRC = 'assets/sprites/copa_cajeta_trophy.png';

const CONFETTI_COLORS = [
  '#fde047',
  '#ef4444',
  '#38bdf8',
  '#4ade80',
  '#f472b6',
  '#ffffff',
  '#fb923c',
];

const SPARKLE_COLORS = ['#fef08a', '#ffffff', '#fde047', '#7dd3fc', '#f9a8d4'];

export interface PodiumCeremonyOptions {
  awardedCopaCajeta?: boolean;
}

export class PodiumCeremony {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private topThree: StandingEntry[] = [];
  private awardedCopaCajeta = false;
  private readonly imgCache = new Map<string, HTMLImageElement>();
  private readonly confetti: ConfettiPiece[] = [];
  private readonly drops: ChampagneDrop[] = [];
  private readonly corks: CorkParticle[] = [];
  private readonly sparkles: SparkleParticle[] = [];
  private sprayCooldowns = [0.25, 1.35, 2.0];
  private sprayTimers = [1.4, 0, 0];
  private logicalW = 420;
  private logicalH = 600;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.preloadImage(PODIUM_BG_SRC);
    this.preloadImage(COPA_CAJETA_SRC);
    this.initSparkles();
  }

  private preloadImage(src: string): HTMLImageElement {
    let img = this.imgCache.get(src);
    if (!img) {
      img = new Image();
      img.src = src;
      this.imgCache.set(src, img);
    }
    return img;
  }

  private resolveKartSpritePath(entry: StandingEntry): string {
    if (entry.kartFrontPath) return entry.kartFrontPath;
    const racer = RACERS.find((r) => r.id === entry.id);
    if (racer?.angles.frontPath) return racer.angles.frontPath;
    return entry.iconPath;
  }

  private syncCanvasSize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(220, Math.round(rect.width || 420));
    const cssH = Math.max(200, Math.round(rect.height || 580));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.logicalW = cssW;
      this.logicalH = cssH;
      this.initConfetti();
    } else {
      this.logicalW = cssW;
      this.logicalH = cssH;
    }
  }

  public start(standings: StandingEntry[], options?: PodiumCeremonyOptions): void {
    this.stop();
    this.topThree = standings.slice(0, 3);
    this.awardedCopaCajeta = Boolean(options?.awardedCopaCajeta);
    this.preloadImage(PODIUM_BG_SRC);
    if (this.awardedCopaCajeta) {
      this.preloadImage(COPA_CAJETA_SRC);
    }
    for (const entry of this.topThree) {
      this.preloadImage(this.resolveKartSpritePath(entry));
      if (entry.iconPath) this.preloadImage(entry.iconPath);
    }
    this.syncCanvasSize();
    this.elapsed = 0;
    this.lastTs = performance.now();
    this.drops.length = 0;
    this.corks.length = 0;
    this.sprayCooldowns = [0.2, 1.25, 2.05];
    this.sprayTimers = [1.45, 0, 0];
    this.initConfetti();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.syncCanvasSize();
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.render();
    this.rafId = window.requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private initSparkles(): void {
    this.sparkles.length = 0;
    const spots: Array<[number, number]> = [
      [0.37, 0.56],
      [0.63, 0.56],
      [0.5, 0.51],
      [0.19, 0.62],
      [0.81, 0.62],
      [0.32, 0.67],
      [0.68, 0.68],
      [0.44, 0.61],
      [0.56, 0.61],
      [0.25, 0.58],
      [0.75, 0.59],
      [0.5, 0.72],
    ];
    for (let i = 0; i < spots.length; i++) {
      this.sparkles.push({
        nx: spots[i][0],
        ny: spots[i][1],
        phase: i * 1.15,
        speed: 3.4 + (i % 4) * 0.85,
        size: 3.5 + (i % 3) * 1.8,
        color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
      });
    }
  }

  private initConfetti(): void {
    this.confetti.length = 0;
    const w = this.logicalW;
    const h = this.logicalH;
    for (let i = 0; i < 64; i++) {
      this.confetti.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 24,
        vy: 34 + Math.random() * 52,
        size: 4.5 + Math.random() * 4.5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        phase: Math.random() * Math.PI * 2,
        spin: 3.5 + Math.random() * 5.2,
        wobble: 16 + Math.random() * 22,
      });
    }
  }

  private getImageRect(w: number, h: number): ImgRect {
    const bgImg = this.preloadImage(PODIUM_BG_SRC);
    const natW = bgImg.naturalWidth > 0 ? bgImg.naturalWidth : 768;
    const natH = bgImg.naturalHeight > 0 ? bgImg.naturalHeight : 1305;
    const scale = Math.min(w / natW, h / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    return {
      x: (w - drawW) * 0.5,
      y: (h - drawH) * 0.5,
      w: drawW,
      h: drawH,
    };
  }

  private getSlotLayout(imgRect: ImgRect): PodiumSlot[] {
    // Normalized coordinates calibrated directly to podium_la_tipica.jpg (768x1305):
    // - 2nd place (left "2" block): center x=0.275, top deck y=0.742
    // - 1st place (center "1" block): center x=0.500, top deck y=0.720
    // - 3rd place (right "3" block): center x=0.725, top deck y=0.760
    const { x, y, w, h } = imgRect;
    return [
      {
        rank: 2,
        cx: x + w * 0.275,
        deckY: y + h * 0.746,
        kartSize: w * 0.285,
        badgeX: x + w * 0.215,
        badgeY: y + h * 0.948,
        entry: this.topThree[1],
      },
      {
        rank: 1,
        cx: x + w * 0.5,
        deckY: y + h * 0.722,
        kartSize: w * 0.335,
        badgeX: x + w * 0.5,
        badgeY: y + h * 0.948,
        entry: this.topThree[0],
      },
      {
        rank: 3,
        cx: x + w * 0.725,
        deckY: y + h * 0.764,
        kartSize: w * 0.275,
        badgeX: x + w * 0.785,
        badgeY: y + h * 0.948,
        entry: this.topThree[2],
      },
    ];
  }

  private update(dt: number): void {
    this.elapsed += dt;
    const w = this.logicalW;
    const h = this.logicalH;
    const imgRect = this.getImageRect(w, h);
    const scaleFactor = Math.max(0.55, imgRect.h / 560);

    // Confetti physics
    for (const c of this.confetti) {
      c.phase += c.spin * dt;
      c.x += (c.vx + Math.sin(c.phase * 0.7) * c.wobble) * dt;
      c.y += c.vy * dt;
      if (c.y > h + 12) {
        c.y = -10;
        c.x = Math.random() * w;
      }
      if (c.x < -16) c.x = w + 12;
      if (c.x > w + 16) c.x = -12;
    }

    // Champagne pops & celebratory foam spray for top 3 finishers
    const slots = this.getSlotLayout(imgRect);
    const rankOrder: Array<0 | 1 | 2> = [0, 1, 2];
    for (const idx of rankOrder) {
      const slot = slots.find((s) => s.rank === idx + 1);
      if (!slot || !slot.entry) continue;

      this.sprayCooldowns[idx] -= dt;
      if (this.sprayCooldowns[idx] <= 0) {
        this.sprayTimers[idx] = idx === 0 ? 1.45 : 0.85;
        this.sprayCooldowns[idx] = idx === 0 ? 2.5 : 3.4;

        // Pop the cork!
        const dir = idx === 1 ? -1 : 1;
        const nozzleX = slot.cx + dir * slot.kartSize * 0.36;
        const nozzleY = slot.deckY - slot.kartSize * 0.62;
        this.corks.push({
          x: nozzleX,
          y: nozzleY,
          vx: dir * (58 + Math.random() * 42) * scaleFactor,
          vy: -(160 + Math.random() * 40) * scaleFactor,
          rot: 0,
          vrot: dir * 12,
          life: 1.15,
        });
      }

      if (this.sprayTimers[idx] > 0) {
        this.sprayTimers[idx] = Math.max(0, this.sprayTimers[idx] - dt);
        const dir =
          idx === 1 ? -1 : idx === 2 ? 1 : Math.sin(this.elapsed * 3.8) >= 0 ? 1 : -1;
        const bounce =
          Math.abs(Math.sin(this.elapsed * (idx === 0 ? 6.2 : 5.0) + idx * 1.4)) *
          (idx === 0 ? 7 : 4.5) *
          scaleFactor;
        const nozzleX = slot.cx + dir * slot.kartSize * 0.36;
        const nozzleY = slot.deckY - slot.kartSize * 0.58 - bounce;
        const burstCount = idx === 0 ? 3 : 2;
        for (let b = 0; b < burstCount; b++) {
          const speed = ((idx === 0 ? 130 : 98) + Math.random() * 72) * scaleFactor;
          const baseAng = dir > 0 ? -0.95 : -Math.PI + 0.95;
          const ang = baseAng + (Math.random() - 0.5) * 0.44;
          this.drops.push({
            x: nozzleX,
            y: nozzleY,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            r: (1.8 + Math.random() * 2.4) * scaleFactor,
            life: 0.65 + Math.random() * 0.32,
            maxLife: 0.97,
            foam: Math.random() < 0.58,
          });
        }
      }
    }

    // Update champagne spray droplets
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.drops.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 290 * scaleFactor * dt;
      d.vx *= 0.985;
    }

    // Update popped corks
    for (let i = this.corks.length - 1; i >= 0; i--) {
      const c = this.corks[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.corks.splice(i, 1);
        continue;
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 350 * scaleFactor * dt;
      c.rot += c.vrot * dt;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const w = this.logicalW;
    const h = this.logicalH;
    const scaleX = this.canvas.width / w;
    const scaleY = this.canvas.height / h;

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    // 1. Warm fallback backdrop + softly blurred side-fill from the La Típica scene
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#3b1d0e');
    bgGrad.addColorStop(0.5, '#6b122c');
    bgGrad.addColorStop(1, '#18141c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const bgImg = this.preloadImage(PODIUM_BG_SRC);
    const imgRect = this.getImageRect(w, h);

    if (bgImg.complete && bgImg.naturalWidth > 0) {
      // Soft ambient cover fill for any left/right side margins
      if (imgRect.x > 1 || imgRect.y > 1) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        const coverScale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
        const cw = bgImg.naturalWidth * coverScale;
        const ch = bgImg.naturalHeight * coverScale;
        ctx.filter = 'blur(12px) brightness(0.45)';
        ctx.drawImage(bgImg, (w - cw) * 0.5, (h - ch) * 0.5, cw, ch);
        ctx.restore();
      }

      // Main crisp, uncropped La Típica + 1-2-3 podium background
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(bgImg, imgRect.x, imgRect.y, imgRect.w, imgRect.h);
      ctx.restore();

      // Subtle side edge shadow framing the photo inside wider containers
      if (imgRect.x > 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(imgRect.x, 0);
        ctx.lineTo(imgRect.x, h);
        ctx.moveTo(imgRect.x + imgRect.w, 0);
        ctx.lineTo(imgRect.x + imgRect.w, h);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Gentle golden celebration sparkles around the podium & trophies
    this.drawSparkles(ctx, imgRect);

    // 2b. When the player wins a Cup tournament, present the gleaming COPA CAJETA above 1st place!
    if (this.awardedCopaCajeta) {
      this.drawCopaCajetaSpotlight(ctx, imgRect);
    }

    // 3. Winning racers IN THEIR KARTS on the 1, 2, 3 podium platforms (2nd, 3rd, then 1st on top)
    const slots = this.getSlotLayout(imgRect);
    const drawOrder = [slots[0], slots[2], slots[1]];
    for (const slot of drawOrder) {
      this.drawKartOnPodium(ctx, slot, imgRect);
    }

    // 4. Racer name badges neatly along the checkered floor beneath each podium column
    for (const slot of drawOrder) {
      this.drawWinnerBadge(ctx, slot, imgRect);
    }

    // 5. Champagne spray foam & popped corks
    for (const d of this.drops) {
      const alpha = Math.max(0, Math.min(1, d.life / (d.maxLife * 0.55)));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = d.foam ? '#ffffff' : '#fef08a';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const c of this.corks) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-4, -3, 8, 6);
      ctx.strokeRect(-4, -3, 8, 6);
      ctx.restore();
    }

    // 6. Foreground tumbling confetti
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.phase * 0.6);
      const scaleYConf = Math.max(0.25, Math.abs(Math.cos(c.phase)));
      ctx.fillStyle = c.color;
      ctx.fillRect(
        -c.size * 0.5,
        -c.size * 0.35 * scaleYConf,
        c.size,
        c.size * 0.7 * scaleYConf
      );
      ctx.restore();
    }

    // 7. Compact festive top ribbon in the upper wooden beam area (never covers "La Típica")
    const ribbonFontSize = Math.max(10, Math.min(14, Math.round(imgRect.w * 0.044)));
    ctx.save();
    ctx.font = `700 ${ribbonFontSize}px Silkscreen, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const titleText = this.awardedCopaCajeta ? '★ ¡COPA CAJETA! ★' : '★ ¡PREMIACIÓN! ★';
    const textW = ctx.measureText(titleText).width;
    const pillW = textW + 18;
    const pillH = ribbonFontSize + 10;
    const pillX = w * 0.5 - pillW * 0.5;
    const pillY = Math.max(5, imgRect.y + imgRect.h * 0.018);

    ctx.fillStyle = this.awardedCopaCajeta
      ? 'rgba(120, 53, 15, 0.90)'
      : 'rgba(15, 23, 42, 0.78)';
    this.fillRoundedRect(ctx, pillX, pillY, pillW, pillH, 6);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = this.awardedCopaCajeta ? 2 : 1.5;
    this.strokeRoundedRect(ctx, pillX, pillY, pillW, pillH, 6);

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#090d16';
    ctx.strokeText(titleText, w * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.fillStyle = '#fde047';
    ctx.fillText(titleText, w * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();

    ctx.restore();
  }

  private drawCopaCajetaSpotlight(ctx: CanvasRenderingContext2D, imgRect: ImgRect): void {
    const trophyImg = this.preloadImage(COPA_CAJETA_SRC);
    const cx = imgRect.x + imgRect.w * 0.5;
    const unit = Math.max(0.55, imgRect.h / 560);
    const bob = Math.sin(this.elapsed * 3.1) * 4.2 * unit;
    const cy = imgRect.y + imgRect.h * 0.395 + bob;
    const trophySize = imgRect.w * 0.42;

    // Smooth pop-in scale on first 0.65s
    const t = Math.min(1, this.elapsed / 0.65);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const popScale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);

    // Radiant rotating golden sunburst rays behind the Copa Cajeta
    ctx.save();
    ctx.translate(cx, cy);
    const glowR = trophySize * 0.76 * popScale;
    const halo = ctx.createRadialGradient(0, 0, glowR * 0.1, 0, 0, glowR);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
    halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.32)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.elapsed * 0.55);
    const rayCount = 12;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
    for (let i = 0; i < rayCount; i++) {
      const a0 = (i / rayCount) * Math.PI * 2;
      const a1 = a0 + (Math.PI / rayCount) * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, glowR * 0.96, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (trophyImg.complete && trophyImg.naturalWidth > 0) {
      const drawSize = trophySize * popScale;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(this.elapsed * 2.1) * 0.035);
      ctx.imageSmoothingEnabled = true;
      ctx.shadowColor = 'rgba(253, 224, 71, 0.85)';
      ctx.shadowBlur = 14 * unit;
      ctx.drawImage(trophyImg, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.restore();
    }
  }

  private drawSparkles(ctx: CanvasRenderingContext2D, imgRect: ImgRect): void {
    const unit = Math.max(0.55, imgRect.h / 560);
    for (const sp of this.sparkles) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * sp.speed + sp.phase);
      if (pulse < 0.2) continue;
      const sx = imgRect.x + sp.nx * imgRect.w;
      const sy = imgRect.y + sp.ny * imgRect.h;
      const r = sp.size * unit * (0.55 + pulse * 0.65);

      ctx.save();
      ctx.globalAlpha = 0.35 + pulse * 0.6;
      ctx.fillStyle = sp.color;
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.28, -r * 0.28);
      ctx.lineTo(r, 0);
      ctx.lineTo(r * 0.28, r * 0.28);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.28, r * 0.28);
      ctx.lineTo(-r, 0);
      ctx.lineTo(-r * 0.28, -r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawKartOnPodium(
    ctx: CanvasRenderingContext2D,
    slot: PodiumSlot,
    imgRect: ImgRect
  ): void {
    const { rank, cx, deckY, kartSize, entry } = slot;
    if (!entry) return;

    const unit = Math.max(0.55, imgRect.h / 560);
    const bounceSpeed = rank === 1 ? 6.2 : 5.0;
    const bounceAmp = (rank === 1 ? 6.5 : 4.2) * unit;
    const bounce = Math.abs(Math.sin(this.elapsed * bounceSpeed + rank * 1.4)) * bounceAmp;
    const rockAngle = Math.sin(this.elapsed * (bounceSpeed * 0.5) + rank) * 0.032;

    // Grounded contact shadow on the podium platform top deck
    const shadowScale = 1 - bounce / Math.max(24, kartSize * 0.45);
    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.56)';
    ctx.beginPath();
    ctx.ellipse(
      cx,
      deckY + 1,
      kartSize * 0.42 * shadowScale,
      Math.max(3.5, kartSize * 0.085) * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // Subtle golden aura behind 1st place kart
    if (rank === 1) {
      const auraGrad = ctx.createRadialGradient(
        cx,
        deckY - kartSize * 0.45,
        kartSize * 0.08,
        cx,
        deckY - kartSize * 0.45,
        kartSize * 0.65
      );
      auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
      auraGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, deckY - kartSize * 0.45, kartSize * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw the winning racer IN THEIR KART (front view) sitting on the platform
    const kartSrc = this.resolveKartSpritePath(entry);
    const kartImg = this.preloadImage(kartSrc);
    if (kartImg.complete && kartImg.naturalWidth > 0) {
      ctx.save();
      // Slight overlap (+3% of kartSize) so tires sit squarely on the platform surface
      const pivotY = deckY + kartSize * 0.035 - bounce;
      ctx.translate(cx, pivotY);
      ctx.rotate(rockAngle);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(kartImg, -kartSize * 0.5, -kartSize, kartSize, kartSize);
      ctx.restore();
    }

    // Champion golden crown gently floating above 1st place winner
    if (rank === 1) {
      const crownScale = Math.max(0.6, Math.min(1.1, kartSize / 110));
      const crownY =
        deckY - kartSize - 6 * crownScale - bounce + Math.sin(this.elapsed * 5.2) * 2.2 * unit;
      ctx.save();
      ctx.translate(cx, crownY);
      ctx.scale(crownScale, crownScale);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, 7);
      ctx.lineTo(-15, -4);
      ctx.lineTo(-5, 2);
      ctx.lineTo(0, -8);
      ctx.lineTo(5, 2);
      ctx.lineTo(15, -4);
      ctx.lineTo(13, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawWinnerBadge(
    ctx: CanvasRenderingContext2D,
    slot: PodiumSlot,
    imgRect: ImgRect
  ): void {
    const { rank, badgeY, entry } = slot;
    if (!entry) return;

    const borderColor =
      rank === 1 ? '#fde047' : rank === 2 ? '#cbd5e1' : '#fb923c';
    const rankColor =
      rank === 1 ? '#fde047' : rank === 2 ? '#e2e8f0' : '#fdba74';

    const spanW = Math.max(imgRect.w, this.logicalW - 12);
    const spanLeft = (this.logicalW - spanW) * 0.5;
    const badgeX =
      rank === 2
        ? spanLeft + spanW * 0.175
        : rank === 1
          ? spanLeft + spanW * 0.5
          : spanLeft + spanW * 0.825;

    const fontSize = Math.max(7, Math.min(11, Math.round(spanW * 0.03)));
    const maxPillW = spanW * 0.315;
    const rawName = entry.name.toUpperCase();
    const label = `${rank}° ${rawName}`;

    ctx.save();
    ctx.font = `700 ${fontSize}px Silkscreen, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let displayLabel = label;
    while (displayLabel.length > 4 && ctx.measureText(displayLabel).width > maxPillW - 8) {
      displayLabel = displayLabel.slice(0, -1);
    }

    const textW = ctx.measureText(displayLabel).width;
    const pillW = Math.min(maxPillW, Math.max(spanW * 0.22, textW + 10));
    const pillH = fontSize + 8;
    const px = badgeX - pillW * 0.5;
    const py = badgeY - pillH * 0.5;

    ctx.fillStyle = entry.isPlayer ? 'rgba(185, 28, 28, 0.92)' : 'rgba(9, 13, 22, 0.88)';
    this.fillRoundedRect(ctx, px, py, pillW, pillH, 4);
    ctx.strokeStyle = entry.isPlayer ? '#fde047' : borderColor;
    ctx.lineWidth = entry.isPlayer ? 2 : 1.5;
    this.strokeRoundedRect(ctx, px, py, pillW, pillH, 4);

    ctx.fillStyle = entry.isPlayer ? '#fef08a' : rankColor;
    ctx.fillText(displayLabel, badgeX, badgeY + 0.5);
    ctx.restore();
  }

  private fillRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  private strokeRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.stroke();
  }
}
