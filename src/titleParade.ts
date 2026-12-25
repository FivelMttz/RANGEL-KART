import Phaser from 'phaser';
import {
  RACERS,
  getRacerOutfit,
  resolveKartPerspective,
  type RacerAngleSet,
  type RacerConfig,
} from './types';

interface ParadeKart {
  config: RacerConfig;
  angles: RacerAngleSet;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  shieldSprite: Phaser.GameObjects.Image;
  iconSprite: Phaser.GameObjects.Image;
  x: number;
  laneFloat: number; // Continuous 0.0 (upper lane) .. 2.0 (lower lane)
  targetLane: number; // 0, 1, or 2
  laneChangeCooldown: number;
  baseSpeed: number;
  speed: number;
  paceFreq: number;
  pacePhase: number;
  bobPhase: number;
  wheelPhase: number;
  driftTimer: number;
  driftDir: number; // -1 drifting up, +1 drifting down
  draftTimer: number;
  stunTimer: number;
  hopTimer: number;
  boostTimer: number;
  shieldTimer: number;
  iconTimer: number;
  spinAngle: number;
  turnYaw: number;
  leanAngle: number;
}

interface ParadeAcorn {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  laneFloat: number;
  ownerId: string;
  life: number;
}

interface ParadeMud {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  laneFloat: number;
  ownerId: string;
  graceTimer: number;
  life: number;
}

type ParticleKind = 'spark' | 'smoke' | 'dust' | 'flame' | 'streak';

interface ParadeParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  length: number;
  color: number;
  life: number;
  maxLife: number;
}

interface ParadeCloud {
  x: number;
  yNorm: number;
  w: number;
  h: number;
  speed: number;
}

export class TitleParade {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly skyFillGfx: Phaser.GameObjects.Graphics;
  private readonly houseBg: Phaser.GameObjects.Image;
  private readonly roadFxGfx: Phaser.GameObjects.Graphics;
  private readonly fxGfx: Phaser.GameObjects.Graphics;

  private readonly clouds: ParadeCloud[] = [];
  private readonly karts: ParadeKart[] = [];
  private readonly acorns: ParadeAcorn[] = [];
  private readonly muds: ParadeMud[] = [];
  private readonly particles: ParadeParticle[] = [];

  private width = 1280;
  private height = 720;
  private bgTopY = 0;
  private bgDisplayH = 720;
  private visible = false;
  private elapsed = 0;
  private eventCooldown = 1.25;
  private nextEventIndex = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(10000).setVisible(false);

    // 1. Sky fill behind the house scene (used on tall portrait screens above the image top edge)
    this.skyFillGfx = scene.add.graphics();
    this.container.add(this.skyFillGfx);

    // 2. User's pixel-art house & neighborhood street background
    this.houseBg = scene.add.image(0, 0, 'title_house_bg').setOrigin(0.5, 1.0);
    this.container.add(this.houseBg);

    // 3. Under-wheel motion lines, skid streaks & road dust layer
    this.roadFxGfx = scene.add.graphics();
    this.container.add(this.roadFxGfx);

    // Subtle drifting pixel clouds for the upper sky on tall portrait screens
    this.clouds = [
      { x: 60, yNorm: 0.08, w: 84, h: 22, speed: 12 },
      { x: 240, yNorm: 0.16, w: 98, h: 26, speed: 9 },
      { x: 420, yNorm: 0.11, w: 76, h: 20, speed: 15 },
    ];

    // 4. All visible racers in a lively, dynamic 3-lane race pack across the street
    const visibleRacers = RACERS.filter((r) => !r.hidden);
    visibleRacers.forEach((cfg, idx) => {
      this.appendKart(cfg, idx);
    });

    // 5. Foreground particles (drift sparks, tire smoke, boost flames, speed streaks, hit stars)
    this.fxGfx = scene.add.graphics();
    this.container.add(this.fxGfx);

    this.resize(scene.scale.width, scene.scale.height);
  }

  private appendKart(cfg: RacerConfig, idx: number): void {
    const spacing = 154;
    const outfit = getRacerOutfit(cfg, 0);
    const shadow = this.scene.add.ellipse(0, 0, 74, 18, 0x0b1220, 0.42);
    const sprite = this.scene.add.image(0, 0, outfit.angles.sideKey).setOrigin(0.5, 0.92);
    const shieldSprite = this.scene.add
      .image(0, 0, 'item_shield')
      .setOrigin(0.5, 0.5)
      .setAlpha(0.72)
      .setVisible(false);
    const iconSprite = this.scene.add
      .image(0, 0, 'item_berry')
      .setOrigin(0.5, 0.5)
      .setVisible(false);

    this.container.add([shadow, sprite, shieldSprite, iconSprite]);

    const lane = idx % 3;
    // Varied natural race speeds so faster karts actively catch & overtake slower ones
    const baseSpeed = 186 + ((idx * 37) % 5) * 14;
    this.karts.push({
      config: cfg,
      angles: outfit.angles,
      sprite,
      shadow,
      shieldSprite,
      iconSprite,
      x: 90 + idx * spacing,
      laneFloat: lane,
      targetLane: lane,
      laneChangeCooldown: 0.8 + (idx % 4) * 0.45,
      baseSpeed,
      speed: baseSpeed,
      paceFreq: 0.75 + (idx % 5) * 0.17,
      pacePhase: idx * 1.35,
      bobPhase: idx * 1.7,
      wheelPhase: idx * 2.1,
      driftTimer: 0,
      driftDir: 0,
      draftTimer: 0,
      stunTimer: 0,
      hopTimer: 0,
      boostTimer: 0,
      shieldTimer: 0,
      iconTimer: 0,
      spinAngle: 0,
      turnYaw: 0,
      leanAngle: 0,
    });
  }

  public addRacer(cfg: RacerConfig): void {
    if (this.karts.some((k) => k.config.id === cfg.id)) return;
    this.appendKart(cfg, this.karts.length);
  }

  public setRacerOutfit(racerId: string, outfitIndex: number): void {
    const kart = this.karts.find((k) => k.config.id === racerId);
    if (!kart) return;
    const outfit = getRacerOutfit(kart.config, outfitIndex);
    kart.angles = outfit.angles;
    kart.sprite.setTexture(outfit.angles.sideKey);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.container.setVisible(visible);
    if (!visible) {
      this.clearDynamicEntities();
    }
  }

  public isVisible(): boolean {
    return this.visible;
  }

  private clearDynamicEntities(): void {
    for (const a of this.acorns) a.sprite.destroy();
    this.acorns.length = 0;
    for (const m of this.muds) m.sprite.destroy();
    this.muds.length = 0;
    this.particles.length = 0;
    this.roadFxGfx.clear();
    this.fxGfx.clear();
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);

    const src = this.houseBg.texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement | undefined;
    const rawW = src?.width || 0;
    const rawH = src?.height || 0;
    const texW = rawW > 64 ? rawW : 1536;
    const texH = rawH > 64 ? rawH : 658;

    if (this.width >= this.height * 0.95) {
      // Desktop & landscape: cover the full viewport, anchored at the bottom so the street & house stay centered
      const scale = Math.max(this.width / texW, this.height / texH);
      this.bgDisplayH = texH * scale;
      this.bgTopY = this.height - this.bgDisplayH;
      this.houseBg.setOrigin(0.5, 1.0).setPosition(this.width * 0.5, this.height).setScale(scale);
    } else {
      // Portrait phone: show house "130" + stone wall + street cleanly in the lower half, sky above
      const targetH = Math.min(this.height, Math.max(this.height * 0.56, this.width * 0.85));
      const scale = targetH / texH;
      const displayW = texW * scale;
      this.bgDisplayH = texH * scale;
      this.bgTopY = this.height - this.bgDisplayH;
      const originX = displayW > this.width * 1.4 ? 0.36 : 0.5;
      this.houseBg.setOrigin(originX, 1.0).setPosition(this.width * 0.5, this.height).setScale(scale);
    }

    this.drawSkyFill();
  }

  private getRoadMetrics(): {
    roadTopY: number;
    roadBottomY: number;
    laneY: (laneFloat: number) => number;
    kartDisplaySize: number;
  } {
    // Asphalt street spans ~0.756..0.928 of title_house_bg.png
    const roadTopY = Math.round(this.bgTopY + this.bgDisplayH * 0.756);
    const roadBottomY = Math.round(this.bgTopY + this.bgDisplayH * 0.928);
    const topLaneY = this.bgTopY + this.bgDisplayH * 0.802;
    const botLaneY = this.bgTopY + this.bgDisplayH * 0.916;
    const kartDisplaySize = Math.round(Phaser.Math.Clamp(this.bgDisplayH * 0.146, 56, 118));
    return {
      roadTopY,
      roadBottomY,
      laneY: (lf: number) => topLaneY + (Phaser.Math.Clamp(lf, 0, 2) / 2) * (botLaneY - topLaneY),
      kartDisplaySize,
    };
  }

  private isLaneClear(
    self: ParadeKart,
    candidateLane: number,
    paradeSpan: number
  ): boolean {
    for (const other of this.karts) {
      if (other === self) continue;
      if (Math.abs(other.laneFloat - candidateLane) > 0.52) continue;
      let dx = other.x - self.x;
      if (dx > paradeSpan * 0.5) dx -= paradeSpan;
      if (dx < -paradeSpan * 0.5) dx += paradeSpan;
      if (Math.abs(dx) < 110) return false;
    }
    return true;
  }

  public update(dt: number): void {
    if (!this.visible) return;
    const stepDt = Math.min(dt, 0.05);
    this.elapsed += stepDt;

    const m = this.getRoadMetrics();

    // Update sky clouds when extra sky is visible above the house image (portrait mode)
    if (this.bgTopY > 4) {
      for (const c of this.clouds) {
        c.x -= c.speed * stepDt;
        if (c.x < -c.w - 40) {
          c.x = this.width + 60;
        }
      }
      this.drawSkyFill();
    }

    // Trigger periodic playful item throws / boosts
    this.eventCooldown -= stepDt;
    if (this.eventCooldown <= 0) {
      this.triggerPlayfulItemEvent(m);
      this.eventCooldown = 1.65 + (this.nextEventIndex % 3) * 0.35;
    }

    const paradeSpan = Math.max(this.width + 320, this.karts.length * 154);
    const wrapRight = paradeSpan - 140;

    // Clear under-wheel road effects for this frame
    this.roadFxGfx.clear();

    // Update karts with lively overtaking, drafting, drifting, suspension & wheel motion
    for (const k of this.karts) {
      const speedNorm = Phaser.Math.Clamp(k.speed / 240, 0.3, 1.85);
      k.bobPhase += stepDt * (16 + speedNorm * 10);
      k.wheelPhase += stepDt * (24 + speedNorm * 22);

      if (k.hopTimer > 0) k.hopTimer = Math.max(0, k.hopTimer - stepDt);
      if (k.boostTimer > 0) k.boostTimer = Math.max(0, k.boostTimer - stepDt);
      if (k.shieldTimer > 0) k.shieldTimer = Math.max(0, k.shieldTimer - stepDt);
      if (k.iconTimer > 0) k.iconTimer = Math.max(0, k.iconTimer - stepDt);
      if (k.driftTimer > 0) k.driftTimer = Math.max(0, k.driftTimer - stepDt);
      if (k.draftTimer > 0) k.draftTimer = Math.max(0, k.draftTimer - stepDt);
      if (k.laneChangeCooldown > 0) k.laneChangeCooldown = Math.max(0, k.laneChangeCooldown - stepDt);

      // Dynamic race-pace variation (natural surging & pack battles)
      const paceWave =
        Math.sin(this.elapsed * k.paceFreq + k.pacePhase) * 32 +
        Math.sin(this.elapsed * (k.paceFreq * 0.43) + k.pacePhase * 1.9) * 18;
      const desiredCruise = Math.max(150, k.baseSpeed + paceWave);

      if (k.stunTimer > 0) {
        k.stunTimer = Math.max(0, k.stunTimer - stepDt);
        k.speed = Phaser.Math.Linear(k.speed, k.baseSpeed * 0.28, Math.min(1, stepDt * 7));
        // Spin cleanly through all 8 volumetric perspectives
        k.spinAngle += stepDt * 14.5;
        if (k.stunTimer <= 0) {
          k.spinAngle = 0;
          k.boostTimer = 0.85;
          k.hopTimer = 0.24;
        }
      } else {
        k.spinAngle = Phaser.Math.Linear(k.spinAngle, 0, Math.min(1, stepDt * 12));

        // Check for a slower kart ahead in our lane -> draft & overtake!
        let blockingAhead: ParadeKart | null = null;
        let closestDx = 9999;
        for (const other of this.karts) {
          if (other === k) continue;
          if (Math.abs(other.laneFloat - k.laneFloat) > 0.48) continue;
          let dx = other.x - k.x;
          if (dx < -paradeSpan * 0.5) dx += paradeSpan;
          if (dx > paradeSpan * 0.5) dx -= paradeSpan;
          if (dx > 28 && dx < 185 && dx < closestDx) {
            closestDx = dx;
            blockingAhead = other;
          }
        }

        if (blockingAhead && (k.speed >= blockingAhead.speed - 8 || closestDx < 120)) {
          // Slipstream draft buildup
          k.draftTimer = Math.min(0.65, k.draftTimer + stepDt * 1.4);

          if (k.laneChangeCooldown <= 0) {
            // Pick a clear lane to pull out and overtake!
            const candidates =
              k.targetLane === 1
                ? [0, 2]
                : k.targetLane === 0
                ? [1, 2]
                : [1, 0];
            let chosen = -1;
            for (const cand of candidates) {
              if (this.isLaneClear(k, cand, paradeSpan)) {
                chosen = cand;
                break;
              }
            }
            if (chosen === -1) {
              chosen = candidates[0];
            }
            k.driftDir = chosen > k.laneFloat ? 1 : -1;
            k.targetLane = chosen;
            k.driftTimer = 0.58;
            k.hopTimer = 0.19;
            k.boostTimer = Math.max(k.boostTimer, 0.72);
            k.laneChangeCooldown = 1.4 + Math.random() * 0.9;
          }
        } else if (k.laneChangeCooldown <= 0 && k.x > 40 && k.x < this.width - 80 && Math.random() < stepDt * 0.22) {
          // Occasional lively racing-line weave + mini-drift
          const altLanes = [0, 1, 2].filter((l) => l !== k.targetLane);
          const pick = altLanes[Math.floor(Math.random() * altLanes.length)];
          if (this.isLaneClear(k, pick, paradeSpan)) {
            k.driftDir = pick > k.laneFloat ? 1 : -1;
            k.targetLane = pick;
            k.driftTimer = 0.46;
            k.laneChangeCooldown = 2.0 + Math.random() * 1.4;
          }
        }

        // Smooth lane interpolation + chassis yaw/lean into the overtake/drift
        const laneDiff = k.targetLane - k.laneFloat;
        const laneRate = k.driftTimer > 0 ? 4.4 : 2.8;
        k.laneFloat += laneDiff * Math.min(1, stepDt * laneRate);

        const targetYaw =
          Math.abs(laneDiff) > 0.06
            ? Phaser.Math.Clamp(laneDiff * 0.72, -0.58, 0.58)
            : k.driftTimer > 0
            ? k.driftDir * 0.34
            : 0;
        k.turnYaw = Phaser.Math.Linear(k.turnYaw, targetYaw, Math.min(1, stepDt * 9));

        const boostMul = k.boostTimer > 0 ? 1.48 : k.draftTimer > 0.15 ? 1.18 : 1.0;
        const targetSpd = desiredCruise * boostMul;
        k.speed = Phaser.Math.Linear(k.speed, targetSpd, Math.min(1, stepDt * 5.2));
      }

      k.x += k.speed * stepDt;
      if (k.x > wrapRight) {
        k.x -= paradeSpan;
        // Re-enter on a fresh lane for constant variety
        const freshLane = Math.floor(Math.random() * 3);
        k.targetLane = freshLane;
        k.laneFloat = freshLane;
      }

      const baseY = m.laneY(k.laneFloat);
      const laneScale = 0.84 + (k.laneFloat / 2) * 0.24; // Depth perspective: back lane smaller, front lane larger
      const dispSize = m.kartDisplaySize * laneScale;
      const sc = dispSize / 256;

      // Suspension bounce + hop arc + subtle chassis pitch/lean
      const hopPhase = k.hopTimer > 0 ? Math.sin((k.hopTimer / 0.26) * Math.PI) : 0;
      const hopOffset = hopPhase * (dispSize * 0.32);
      const suspensionBob =
        k.stunTimer <= 0
          ? Math.abs(Math.sin(k.bobPhase)) * (1.8 + speedNorm * 1.1) +
            Math.sin(k.bobPhase * 0.37) * 0.9
          : 0;
      const drawY = baseY - hopOffset - suspensionBob;

      // Subtle squash & stretch on hop/boost for lively arcade feel
      const squashX = 1 + (hopPhase > 0.05 ? -hopPhase * 0.06 : k.boostTimer > 0 ? 0.045 : 0);
      const squashY = 1 + (hopPhase > 0.05 ? hopPhase * 0.08 : k.boostTimer > 0 ? -0.03 : 0);

      // Chassis lean: nose lifts slightly on boost, tilts slightly during lateral drifts
      let targetLean = 0;
      if (k.stunTimer > 0) {
        targetLean = Math.sin(this.elapsed * 22) * 0.13;
      } else if (k.boostTimer > 0) {
        targetLean = -0.075 + k.turnYaw * 0.08;
      } else {
        targetLean = -0.015 * speedNorm + k.turnYaw * 0.11;
      }
      k.leanAngle = Phaser.Math.Linear(k.leanAngle, targetLean, Math.min(1, stepDt * 12));

      // Resolve volumetric 8-angle perspective (base cruising angle is +PI/2 = facing right)
      const viewAngle = Math.PI * 0.5 + k.spinAngle + k.turnYaw;
      const persp = resolveKartPerspective(k.angles, viewAngle);
      if (k.sprite.texture.key !== persp.textureKey) {
        k.sprite.setTexture(persp.textureKey);
      }
      k.sprite.setFlipX(persp.flipX);

      // Ground shadow reacts to hop height
      const shadowScale = 1 - hopPhase * 0.24;
      k.shadow
        .setPosition(k.x, baseY + 2)
        .setDisplaySize(dispSize * 0.84 * shadowScale, dispSize * 0.2 * shadowScale)
        .setAlpha(0.42 - hopPhase * 0.14);

      k.sprite
        .setPosition(k.x, drawY)
        .setScale(sc * squashX, sc * squashY)
        .setRotation(k.leanAngle);

      // Draw lively under-wheel rotation glints & road speed streaks when kart is on-screen
      if (k.x > -80 && k.x < this.width + 80 && k.stunTimer <= 0 && hopPhase < 0.25) {
        this.drawWheelSpinAndSkid(k, baseY, dispSize, speedNorm);
      }

      // Emit rich racing particles (on-screen only to keep frame budget lean)
      if (k.x > -60 && k.x < this.width + 60) {
        const rearX = k.x - dispSize * 0.4;
        const rearY = baseY - dispSize * 0.08;

        // 1. Turbo exhaust flames + slipstream wind streaks during boosts
        if (k.boostTimer > 0) {
          if (Math.random() < 0.85) {
            const flameCols = [0xff5722, 0xff9800, 0xffeb3b, 0xffffff];
            this.spawnParticle(
              'flame',
              rearX - 2,
              rearY - 4 + (Math.random() - 0.5) * 7,
              -170 - Math.random() * 110,
              (Math.random() - 0.5) * 26,
              Math.max(4, dispSize * 0.085),
              0,
              flameCols[Math.floor(Math.random() * flameCols.length)],
              0.24
            );
          }
          if (Math.random() < 0.45) {
            this.spawnParticle(
              'streak',
              k.x + (Math.random() - 0.3) * dispSize * 0.5,
              drawY - dispSize * (0.2 + Math.random() * 0.55),
              -360 - Math.random() * 180,
              0,
              2,
              18 + Math.random() * 24,
              0xe0f2fe,
              0.16
            );
          }
        }

        // 2. Drift sparks (cyan/orange/gold) + tire smoke during overtakes & lane-change drifts
        if (k.driftTimer > 0 && k.stunTimer <= 0) {
          if (Math.random() < 0.85) {
            const sparkCols = [0x38bdf8, 0xfacc15, 0xf97316, 0xffffff];
            this.spawnParticle(
              'spark',
              rearX + 4,
              baseY - 2,
              -150 - Math.random() * 110,
              -45 - Math.random() * 75,
              Math.max(3, dispSize * 0.055),
              0,
              sparkCols[Math.floor(Math.random() * sparkCols.length)],
              0.26
            );
          }
          if (Math.random() < 0.55) {
            this.spawnParticle(
              'smoke',
              rearX + 2,
              baseY - 3,
              -70 - Math.random() * 45,
              -16 - Math.random() * 18,
              Math.max(5, dispSize * 0.09),
              0,
              0xe2e8f0,
              0.38
            );
          }
        } else if (k.stunTimer <= 0 && Math.random() < 0.24 * speedNorm) {
          // 3. Subtle road dust & exhaust puffs at racing speed
          const dustCol = Math.random() < 0.55 ? 0xd6d3d1 : 0xf1f5f9;
          this.spawnParticle(
            'dust',
            rearX,
            baseY - 2 - Math.random() * 4,
            -80 - Math.random() * 45,
            -10 - Math.random() * 16,
            Math.max(3, dispSize * 0.06),
            0,
            dustCol,
            0.34
          );
        }

        // 4. Draft slipstream ribbons when closing in on a rival ahead
        if (k.draftTimer > 0.18 && Math.random() < 0.35) {
          this.spawnParticle(
            'streak',
            k.x + dispSize * 0.38,
            drawY - dispSize * (0.25 + Math.random() * 0.35),
            -260 - Math.random() * 90,
            0,
            2,
            14 + Math.random() * 16,
            0x7dd3fc,
            0.18
          );
        }
      }

      if (k.shieldTimer > 0) {
        const pulse = sc * (1.24 + Math.sin(this.elapsed * 10) * 0.07);
        k.shieldSprite
          .setVisible(true)
          .setPosition(k.x, drawY - dispSize * 0.42)
          .setScale(pulse);
      } else {
        k.shieldSprite.setVisible(false);
      }

      if (k.iconTimer > 0) {
        const popY = drawY - dispSize * 1.05 - Math.sin(this.elapsed * 12) * 3;
        k.iconSprite
          .setVisible(true)
          .setPosition(k.x, popY)
          .setScale(sc * 0.46);
      } else {
        k.iconSprite.setVisible(false);
      }
    }

    // Update thrown spinning acorns / books
    for (let i = this.acorns.length - 1; i >= 0; i--) {
      const a = this.acorns[i];
      a.life -= stepDt;
      a.x += a.vx * stepDt;
      a.y += a.vy * stepDt;
      a.vy += 420 * stepDt;
      const floorY = m.laneY(a.laneFloat) - m.kartDisplaySize * 0.22;
      if (a.y > floorY) {
        a.y = floorY;
        a.vy = -Math.abs(a.vy) * 0.45;
      }

      if (a.sprite.texture.key.startsWith('item_book')) {
        const flapKey = Math.floor(this.elapsed * 10) % 2 === 0 ? 'item_book_open1' : 'item_book_open2';
        if (a.sprite.texture.key !== flapKey) a.sprite.setTexture(flapKey);
        a.sprite.setPosition(a.x, a.y).setRotation(Math.sin(this.elapsed * 12) * 0.25);
      } else {
        a.sprite.setPosition(a.x, a.y).setRotation(this.elapsed * 15);
      }

      let hit = a.life <= 0 || a.x > this.width + 100;
      if (!hit) {
        for (const k of this.karts) {
          if (k.config.id === a.ownerId || k.stunTimer > 0) continue;
          const ky = m.laneY(k.laneFloat) - m.kartDisplaySize * 0.25;
          if (
            Math.abs(k.x - a.x) < m.kartDisplaySize * 0.42 &&
            Math.abs(ky - a.y) < m.kartDisplaySize * 0.55
          ) {
            this.hitKart(k, m, 0xfde047);
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        a.sprite.destroy();
        this.acorns.splice(i, 1);
      }
    }

    // Update dropped mud traps
    for (let i = this.muds.length - 1; i >= 0; i--) {
      const mud = this.muds[i];
      mud.life -= stepDt;
      if (mud.graceTimer > 0) mud.graceTimer -= stepDt;
      mud.y = m.laneY(mud.laneFloat) - 2;
      mud.sprite.setPosition(mud.x, mud.y);

      let hit = mud.life <= 0 || mud.x < -80 || mud.x > this.width + 80;
      if (!hit) {
        for (const k of this.karts) {
          if (k.config.id === mud.ownerId && mud.graceTimer > 0) continue;
          if (k.stunTimer > 0 || Math.abs(k.laneFloat - mud.laneFloat) > 0.45) continue;
          if (Math.abs(k.x - mud.x) < m.kartDisplaySize * 0.36) {
            this.hitKart(k, m, 0x8d6e63);
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        mud.sprite.destroy();
        this.muds.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= stepDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;
      if (p.kind === 'spark') {
        p.vy += 220 * stepDt;
      } else if (p.kind === 'smoke' || p.kind === 'dust') {
        p.vx *= 0.96;
        p.size += stepDt * 7;
      }
    }

    // Depth-sort continuously by Y (back lanes behind front lanes)
    this.sortParadeDepth();

    // Redraw particle trails
    this.drawParticles();
  }

  private drawWheelSpinAndSkid(
    k: ParadeKart,
    baseY: number,
    dispSize: number,
    speedNorm: number
  ): void {
    const g = this.roadFxGfx;
    const rearWheelX = k.x - dispSize * 0.25;
    const frontWheelX = k.x + dispSize * 0.24;
    const wheelY = baseY - dispSize * 0.03;

    // Animated wheel-spin motion glints (alternating spoke-flash arcs at wheel contact)
    const spokeA = Math.sin(k.wheelPhase) * 3.2;
    const spokeB = Math.cos(k.wheelPhase) * 3.2;
    g.fillStyle(0xffffff, 0.38);
    g.fillRect(Math.round(rearWheelX + spokeA - 2), Math.round(wheelY - 3), 4, 2);
    g.fillRect(Math.round(frontWheelX + spokeB - 2), Math.round(wheelY - 3), 4, 2);

    // Subtle ground speed-blur streaks trailing directly behind the rolling tires
    const streakLen = Math.round(10 + speedNorm * 14);
    const alpha = k.boostTimer > 0 ? 0.42 : 0.22;
    g.fillStyle(k.boostTimer > 0 ? 0xfde047 : 0xe2e8f0, alpha);
    g.fillRect(Math.round(rearWheelX - streakLen - 4), Math.round(baseY - 1), streakLen, 2);

    // Dark rubber skid mark beneath rear wheel during lane-change drifts
    if (k.driftTimer > 0) {
      g.fillStyle(0x1e293b, 0.45);
      g.fillRect(Math.round(rearWheelX - 24), Math.round(baseY), 24, 3);
    }
  }

  private sortParadeDepth(): void {
    // Base layers: skyFillGfx, houseBg, roadFxGfx
    this.container.bringToTop(this.roadFxGfx);

    const sortedKarts = [...this.karts].sort((a, b) => a.laneFloat - b.laneFloat);
    for (const mud of this.muds) {
      this.container.bringToTop(mud.sprite);
    }
    for (const k of sortedKarts) {
      this.container.bringToTop(k.shadow);
      this.container.bringToTop(k.sprite);
      this.container.bringToTop(k.shieldSprite);
      this.container.bringToTop(k.iconSprite);
    }
    for (const a of this.acorns) {
      this.container.bringToTop(a.sprite);
    }
    this.container.bringToTop(this.fxGfx);
  }

  private triggerPlayfulItemEvent(m: ReturnType<TitleParade['getRoadMetrics']>): void {
    const visibleKarts = this.karts.filter(
      (k) => k.x > 60 && k.x < this.width - 120 && k.stunTimer <= 0
    );
    if (visibleKarts.length === 0) return;

    const actionType = this.nextEventIndex % 4;
    this.nextEventIndex++;

    if (actionType === 0 || actionType === 2) {
      const sorted = [...visibleKarts].sort((a, b) => a.x - b.x);
      const thrower = sorted[0];
      const target = sorted.find((k) => k.x > thrower.x + 90) ?? sorted[sorted.length - 1];
      if (thrower && target && thrower !== target) {
        const startX = thrower.x + m.kartDisplaySize * 0.35;
        const startY = m.laneY(thrower.laneFloat) - m.kartDisplaySize * 0.48;
        const projKey = actionType === 2 ? 'item_book' : 'item_acorn';
        const sprite = this.scene.add
          .image(startX, startY, projKey)
          .setOrigin(0.5, 0.5)
          .setScale((m.kartDisplaySize * (actionType === 2 ? 0.44 : 0.38)) / 256);
        this.container.add(sprite);

        this.acorns.push({
          sprite,
          x: startX,
          y: startY,
          vx: thrower.speed + 290,
          vy: -155,
          laneFloat: target.laneFloat,
          ownerId: thrower.config.id,
          life: 2.2,
        });
        thrower.hopTimer = 0.22;
        thrower.turnYaw = 0.52;
      }
    } else if (actionType === 1) {
      const sorted = [...visibleKarts].sort((a, b) => b.x - a.x);
      const leader = sorted[0];
      if (leader) {
        const mx = leader.x - m.kartDisplaySize * 0.48;
        const my = m.laneY(leader.laneFloat) - 2;
        const sprite = this.scene.add
          .image(mx, my, 'item_mud')
          .setOrigin(0.5, 0.65)
          .setScale((m.kartDisplaySize * 0.45) / 256, (m.kartDisplaySize * 0.24) / 256);
        this.container.add(sprite);
        this.muds.push({
          sprite,
          x: mx,
          y: my,
          laneFloat: leader.laneFloat,
          ownerId: leader.config.id,
          graceTimer: 0.45,
          life: 4.0,
        });
        leader.turnYaw = -0.5;
      }
    } else {
      const racer = visibleKarts[this.nextEventIndex % visibleKarts.length];
      racer.boostTimer = 1.25;
      racer.hopTimer = 0.26;
      racer.turnYaw = 0.48;
      racer.iconSprite.setTexture('item_berry');
      racer.iconTimer = 0.9;

      const other = visibleKarts.find((k) => k !== racer);
      if (other && other.shieldTimer <= 0) {
        other.shieldTimer = 2.6;
      }
    }
  }

  private hitKart(
    k: ParadeKart,
    m: ReturnType<TitleParade['getRoadMetrics']>,
    burstColor: number
  ): void {
    const ky = m.laneY(k.laneFloat) - m.kartDisplaySize * 0.35;
    if (k.shieldTimer > 0) {
      k.shieldTimer = 0;
      k.hopTimer = 0.24;
      k.turnYaw = 0.65;
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        this.spawnParticle(
          'spark',
          k.x,
          ky,
          Math.cos(ang) * 110,
          Math.sin(ang) * 90 - 40,
          6,
          0,
          0x38bdf8,
          0.38
        );
      }
      return;
    }

    k.stunTimer = 0.88;
    k.spinAngle = 0;
    k.hopTimer = 0.34;
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10;
      this.spawnParticle(
        'spark',
        k.x,
        ky,
        Math.cos(ang) * (80 + Math.random() * 50),
        Math.sin(ang) * (70 + Math.random() * 40) - 55,
        Math.max(4, m.kartDisplaySize * 0.075),
        0,
        burstColor,
        0.42
      );
    }
  }

  private spawnParticle(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    length: number,
    color: number,
    life: number
  ): void {
    if (this.particles.length > 140) return;
    this.particles.push({ kind, x, y, vx, vy, size, length, color, life, maxLife: life });
  }

  private drawSkyFill(): void {
    const g = this.skyFillGfx;
    g.clear();

    // Base bright pixel-sky color matching the top edge of title_house_bg.png
    g.fillStyle(0x63d2ff, 1);
    g.fillRect(0, 0, this.width, this.height);

    // Subtle drifting pixel clouds in the extra upper sky on tall portrait screens
    if (this.bgTopY > 24) {
      for (const c of this.clouds) {
        const cy = Math.round(this.bgTopY * (0.22 + c.yNorm * 2.2));
        if (cy + c.h > this.bgTopY - 8) continue;
        const cx = Math.round(c.x);
        g.fillStyle(0xffffff, 0.92);
        g.fillRect(cx, cy, c.w, c.h);
        g.fillRect(cx + 12, cy - 8, c.w - 24, 10);
        g.fillRect(cx + 22, cy - 14, Math.round(c.w * 0.38), 7);
        g.fillStyle(0xdbeafe, 0.9);
        g.fillRect(cx + 4, cy + c.h - 5, c.w - 8, 5);
      }
    }
  }

  private drawParticles(): void {
    const g = this.fxGfx;
    g.clear();
    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'streak') {
        g.fillStyle(p.color, ratio * 0.72);
        g.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.length), Math.round(p.size));
      } else if (p.kind === 'smoke' || p.kind === 'dust') {
        const s = Math.round(p.size);
        g.fillStyle(p.color, ratio * 0.58);
        g.fillRect(Math.round(p.x - s * 0.5), Math.round(p.y - s * 0.5), s, s);
      } else {
        const s = Math.round(p.size);
        g.fillStyle(p.color, ratio);
        g.fillRect(Math.round(p.x - s * 0.5), Math.round(p.y - s * 0.5), s, s);
      }
    }
  }

  public destroy(): void {
    this.clearDynamicEntities();
    this.container.destroy(true);
  }
}
