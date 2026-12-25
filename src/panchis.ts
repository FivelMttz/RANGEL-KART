import type Phaser from 'phaser';
import type { Mode7Renderer } from './mode7';
import type { CircuitTrack, PanchisSpawn } from './track';

export type PanchisState = 'CHARGING' | 'IDLE' | 'ALERT' | 'CHASE' | 'COOLDOWN' | 'STUNNED';

/** World-space sprite height scalar for Mode 7 projection (karts are 22.5; Giant Panchis is ~3.4x a kart / ~2.24x old size). */
export const PANCHIS_WORLD_SCALE = 76;

export interface PanchisKartView {
  id: string;
  x: number;
  y: number;
  jumpZ: number;
  lap: number;
  isPlayer: boolean;
  playerSlot?: 1 | 2;
  starTimer: number;
  boostTimer: number;
  rescueTimer: number;
  stunTimer: number;
}

export interface PanchisCallbacks {
  onBark: (x: number, y: number, isNearPlayer: boolean) => void;
  onChainSnap: (x: number, y: number) => void;
  onAnchor?: (x: number, y: number, isNearPlayer: boolean) => void;
  onHitKartNormal: (kartIndex: number, panchisX: number, panchisY: number) => void;
  onHitKartInvincible: (kartIndex: number, panchisX: number, panchisY: number) => void;
  onSpawnParticle: (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    color: number,
    life: number
  ) => void;
}

export interface PanchisEntity {
  id: string;
  isItemDeployed: boolean;
  ownerId?: string;
  ownerGraceTimer: number;
  lifeTimer: number; // <0 for persistent hazards
  anchored: boolean; // false while charging forward; true once planted with post & chain
  chargeTimer: number;
  chargeTrackIndex: number;
  chargeSegDist: number;
  chargeLatOffset: number;
  chargeBarkTimer: number;
  chargeDustTimer: number;
  postX: number;
  postY: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  facingFlip: boolean;
  state: PanchisState;
  stateTimer: number;
  chainMaxLen: number;
  chainSnapped: boolean;
  targetKartIndex: number;
  hopPhase: number;
  barkTextTimer: number;
  hitCooldowns: Map<string, number>;
  // 1P Phaser display objects (managed by RaceScene)
  sprite?: Phaser.GameObjects.Image;
  shadow?: Phaser.GameObjects.Ellipse;
  alertText?: Phaser.GameObjects.Text;
}

const DETECT_RADIUS_TRACK = 270;
const DETECT_RADIUS_ITEM = 290;
const HIT_RADIUS = 64;
const CHARGE_HIT_RADIUS = 74;
const CHARGE_DURATION = 2.75;
const CHARGE_SPEED = 660;
const ALERT_DURATION = 0.4;
const FREE_CHASE_DURATION = 4.0;
const CHAIN_LUNGE_DURATION = 1.05;
const COOLDOWN_DURATION = 1.5;
const STUNNED_DURATION = 3.0;

export function createTrackPanchis(spawn: PanchisSpawn, idx: number): PanchisEntity {
  return {
    id: `panchis_track_${idx}`,
    isItemDeployed: false,
    ownerGraceTimer: 0,
    lifeTimer: -1,
    anchored: true,
    chargeTimer: 0,
    chargeTrackIndex: spawn.trackIndex,
    chargeSegDist: 0,
    chargeLatOffset: 0,
    chargeBarkTimer: 0,
    chargeDustTimer: 0,
    postX: spawn.postX,
    postY: spawn.postY,
    x: spawn.postX,
    y: spawn.postY,
    z: 0,
    vx: 0,
    vy: 0,
    facingFlip: spawn.side > 0,
    state: 'IDLE',
    stateTimer: 0,
    chainMaxLen: spawn.chainMaxLen,
    chainSnapped: false,
    targetKartIndex: -1,
    hopPhase: idx * 1.7,
    barkTextTimer: 0,
    hitCooldowns: new Map<string, number>(),
  };
}

export function createItemPanchis(
  startX: number,
  startY: number,
  track: CircuitTrack,
  ownerId: string,
  seqId: number
): PanchisEntity {
  const q = track.query(startX, startY);
  const maxLat = Math.max(16, q.halfWidth - 28);
  const latOffset = Math.max(-maxLat, Math.min(maxLat, q.signedOffset));
  return {
    id: `panchis_item_${seqId}`,
    isItemDeployed: true,
    ownerId,
    ownerGraceTimer: 2.2,
    lifeTimer: -1, // persistent chained guard-pug after forward charge
    anchored: false,
    chargeTimer: CHARGE_DURATION,
    chargeTrackIndex: q.index,
    chargeSegDist: 0,
    chargeLatOffset: latOffset,
    chargeBarkTimer: 0.45,
    chargeDustTimer: 0,
    postX: startX,
    postY: startY,
    x: startX,
    y: startY,
    z: 16,
    vx: 0,
    vy: 0,
    facingFlip: false,
    state: 'CHARGING',
    stateTimer: CHARGE_DURATION,
    chainMaxLen: Math.min(200, q.halfWidth + 52),
    chainSnapped: false,
    targetKartIndex: -1,
    hopPhase: Math.random() * Math.PI * 2,
    barkTextTimer: 0.9,
    hitCooldowns: new Map<string, number>(),
  };
}

/**
 * Advances Panchis FSM (IDLE -> ALERT -> CHASE/LUNGE -> COOLDOWN, plus STUNNED)
 * and resolves normal vs invincible/turbo collisions.
 * Returns true if the entity should be removed (expired item-deployed Panchis).
 */
export function updatePanchisEntity(
  p: PanchisEntity,
  dt: number,
  elapsedClock: number,
  track: CircuitTrack,
  karts: PanchisKartView[],
  playing: boolean,
  cb: PanchisCallbacks
): boolean {
  p.hopPhase += dt;
  if (p.ownerGraceTimer > 0) p.ownerGraceTimer = Math.max(0, p.ownerGraceTimer - dt);
  if (p.barkTextTimer > 0) p.barkTextTimer = Math.max(0, p.barkTextTimer - dt);

  for (const [kId, t] of p.hitCooldowns.entries()) {
    if (t - dt <= 0) p.hitCooldowns.delete(kId);
    else p.hitCooldowns.set(kId, t - dt);
  }

  if (p.isItemDeployed && p.lifeTimer >= 0) {
    p.lifeTimer -= dt;
    if (p.lifeTimer <= 0) {
      for (let s = 0; s < 8; s++) {
        const ang = (Math.PI * 2 * s) / 8;
        cb.onSpawnParticle(p.x, p.y, 12, Math.cos(ang) * 75, Math.sin(ang) * 75, 36, 4.0, 0xfef08a, 0.3);
      }
      return true;
    }
  }

  const findNearestTarget = (maxRadius: number): { index: number; dist: number } => {
    let bestIdx = -1;
    let bestDist = maxRadius;
    for (let i = 0; i < karts.length; i++) {
      const k = karts[i];
      if (k.rescueTimer > 0) continue;
      if (p.ownerId && k.id === p.ownerId && p.ownerGraceTimer > 0) continue;
      if (p.hitCooldowns.has(k.id)) continue;
      const d = Math.hypot(k.x - p.x, k.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return { index: bestIdx, dist: bestDist };
  };

  // --- FSM State Machine ---
  if (p.state === 'CHARGING') {
    p.chargeTimer -= dt;
    p.stateTimer = Math.max(0, p.chargeTimer);

    const pts = track.points;
    const n = pts.length;
    if (n > 1) {
      let advance = CHARGE_SPEED * dt;
      let idx = ((p.chargeTrackIndex % n) + n) % n;
      let segDist = p.chargeSegDist + advance;
      let guard = 0;
      while (guard < n) {
        const curr = pts[idx];
        const nextIdx = (idx + 1) % n;
        const next = pts[nextIdx];
        const segLen = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
        if (segDist >= segLen) {
          segDist -= segLen;
          idx = nextIdx;
          guard++;
        } else {
          break;
        }
      }
      p.chargeTrackIndex = idx;
      p.chargeSegDist = segDist;

      const curr = pts[idx];
      const next = pts[(idx + 1) % n];
      const segLen = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
      const frac = Math.max(0, Math.min(1, segDist / segLen));
      const cx = curr.x + (next.x - curr.x) * frac;
      const cy = curr.y + (next.y - curr.y) * frac;
      const nx = curr.nx + (next.nx - curr.nx) * frac;
      const ny = curr.ny + (next.ny - curr.ny) * frac;
      const nLen = Math.hypot(nx, ny) || 1;
      const unx = nx / nLen;
      const uny = ny / nLen;
      const tx = curr.tx + (next.tx - curr.tx) * frac;
      const ty = curr.ty + (next.ty - curr.ty) * frac;
      const tLen = Math.hypot(tx, ty) || 1;
      const utx = tx / tLen;
      const uty = ty / tLen;

      // Gently steer laterally toward a rival kart directly ahead so Giant Panchis bowls through traffic
      let desiredLat = 0;
      let bestAhead = 380;
      for (let i = 0; i < karts.length; i++) {
        const k = karts[i];
        if (k.rescueTimer > 0 || (p.ownerId && k.id === p.ownerId) || p.hitCooldowns.has(k.id)) continue;
        const dx = k.x - p.x;
        const dy = k.y - p.y;
        const ahead = dx * utx + dy * uty;
        const side = dx * unx + dy * uny;
        if (ahead > -10 && ahead < bestAhead && Math.abs(side) < curr.halfWidth) {
          bestAhead = ahead;
          desiredLat = side + p.chargeLatOffset;
        }
      }
      const maxLat = Math.max(16, curr.halfWidth - 28);
      desiredLat = Math.max(-maxLat, Math.min(maxLat, desiredLat));
      const latDelta = desiredLat - p.chargeLatOffset;
      const latStep = Math.sign(latDelta) * Math.min(Math.abs(latDelta), 195 * dt);
      p.chargeLatOffset = Math.max(-maxLat, Math.min(maxLat, p.chargeLatOffset + latStep));

      const prevX = p.x;
      const prevY = p.y;
      p.x = cx + unx * p.chargeLatOffset;
      p.y = cy + uny * p.chargeLatOffset;
      p.vx = (p.x - prevX) / Math.max(0.001, dt);
      p.vy = (p.y - prevY) / Math.max(0.001, dt);
      p.z = Math.abs(Math.sin(elapsedClock * 16 + p.hopPhase)) * 18;
      p.facingFlip = Math.sin(elapsedClock * 11 + p.hopPhase) > 0;

      // Energetic paw-stomp dust clouds while Giant Panchis charges forward
      p.chargeDustTimer -= dt;
      if (p.chargeDustTimer <= 0) {
        p.chargeDustTimer = 0.055;
        for (let d = 0; d < 2; d++) {
          const sideOff = (d === 0 ? -1 : 1) * (14 + Math.random() * 14);
          cb.onSpawnParticle(
            p.x - utx * 20 + unx * sideOff,
            p.y - uty * 20 + uny * sideOff,
            4,
            -utx * (75 + Math.random() * 45) + (Math.random() - 0.5) * 40,
            -uty * (75 + Math.random() * 45) + (Math.random() - 0.5) * 40,
            26 + Math.random() * 24,
            6.8,
            d === 0 ? 0xd6b588 : 0xfef08a,
            0.34
          );
        }
      }

      // Periodic energetic barks during forward stampede
      p.chargeBarkTimer -= dt;
      if (p.chargeBarkTimer <= 0) {
        p.chargeBarkTimer = 0.65;
        p.barkTextTimer = 0.45;
        const nearPlayer = karts.some(
          (k) => k.isPlayer && Math.hypot(k.x - p.x, k.y - p.y) < 820
        );
        cb.onBark(p.x, p.y, nearPlayer);
      }

      // Knock down EVERY rival kart Giant Panchis touches during the charge (without stopping!)
      if (playing) {
        for (let i = 0; i < karts.length; i++) {
          const k = karts[i];
          if (k.rescueTimer > 0 || k.jumpZ > 26) continue;
          if (p.ownerId && k.id === p.ownerId) continue;
          if (p.hitCooldowns.has(k.id)) continue;

          if (Math.hypot(k.x - p.x, k.y - p.y) < CHARGE_HIT_RADIUS) {
            p.hitCooldowns.set(k.id, 1.8);
            if (k.starTimer > 0) {
              cb.onHitKartInvincible(i, p.x, p.y);
            } else {
              cb.onHitKartNormal(i, p.x, p.y);
              // Extra giant impact shockwave particles
              for (let s = 0; s < 8; s++) {
                const ang = (Math.PI * 2 * s) / 8;
                cb.onSpawnParticle(
                  k.x,
                  k.y,
                  16,
                  Math.cos(ang) * (120 + Math.random() * 45),
                  Math.sin(ang) * (120 + Math.random() * 45),
                  56 + Math.random() * 24,
                  6.2,
                  s % 2 === 0 ? 0xfb923c : 0xfef08a,
                  0.42
                );
              }
            }
          }
        }
      }

      // Finish charge and plant anchor post on solid track
      if (p.chargeTimer <= 0 && !curr.isGap) {
        p.postX = p.x;
        p.postY = p.y;
        p.anchored = true;
        p.chainSnapped = false;
        p.chainMaxLen = Math.min(200, curr.halfWidth + 52);
        p.state = 'IDLE';
        p.stateTimer = 0;
        p.z = 0;
        p.vx = 0;
        p.vy = 0;
        p.barkTextTimer = 0.85;
        // Ground-slam anchor ring particles
        for (let s = 0; s < 14; s++) {
          const ang = (Math.PI * 2 * s) / 14;
          cb.onSpawnParticle(
            p.postX,
            p.postY,
            10,
            Math.cos(ang) * (105 + Math.random() * 40),
            Math.sin(ang) * (105 + Math.random() * 40),
            44 + Math.random() * 26,
            6.5,
            s % 3 === 0 ? 0xfacc15 : s % 3 === 1 ? 0xd6b588 : 0xef4444,
            0.46
          );
        }
        const nearPlayer = karts.some(
          (k) => k.isPlayer && Math.hypot(k.x - p.postX, k.y - p.postY) < 820
        );
        cb.onAnchor?.(p.postX, p.postY, nearPlayer);
      }
    }
    return false;
  }

  if (p.state === 'STUNNED') {
    p.stateTimer -= dt;
    p.z = Math.max(0, p.z - 42 * dt);
    if (Math.random() < 0.25) {
      const ang = elapsedClock * 7 + p.hopPhase;
      cb.onSpawnParticle(
        p.x + Math.cos(ang) * 28,
        p.y + Math.sin(ang) * 28,
        38,
        0,
        0,
        14,
        4.6,
        0xfde047,
        0.24
      );
    }
    if (p.stateTimer <= 0) {
      p.state = 'COOLDOWN';
      p.stateTimer = 0.6;
      p.chainSnapped = false;
    }
    return false;
  }

  if (p.state === 'IDLE') {
    // Anchored to post with playful idle small hops
    const homeDist = Math.hypot(p.x - p.postX, p.y - p.postY);
    if (homeDist > 12) {
      const toX = p.postX - p.x;
      const toY = p.postY - p.y;
      const step = Math.min(homeDist, 220 * dt);
      p.x += (toX / homeDist) * step;
      p.y += (toY / homeDist) * step;
      p.z = Math.abs(Math.sin(elapsedClock * 9 + p.hopPhase)) * 9;
    } else {
      const pace = Math.sin(elapsedClock * 2.2 + p.hopPhase) * 12;
      p.x = p.postX + pace;
      p.y = p.postY;
      p.z = Math.abs(Math.sin(elapsedClock * 5.2 + p.hopPhase)) * 8;
    }

    if (playing) {
      const detectR = p.isItemDeployed ? DETECT_RADIUS_ITEM : DETECT_RADIUS_TRACK;
      const target = findNearestTarget(detectR);
      if (target.index >= 0) {
        p.state = 'ALERT';
        p.stateTimer = ALERT_DURATION;
        p.targetKartIndex = target.index;
        p.barkTextTimer = 0.6;
        const tk = karts[target.index];
        p.facingFlip = tk.x < p.x;
        const nearPlayer = karts.some(
          (k) => k.isPlayer && Math.hypot(k.x - p.x, k.y - p.y) < 700
        );
        cb.onBark(p.x, p.y, nearPlayer);
      }
    }
  } else if (p.state === 'ALERT') {
    // Telegraph: show ! ¡BARK! for 0.4s before lunging
    p.stateTimer -= dt;
    p.z = Math.abs(Math.sin(elapsedClock * 18)) * 12;
    const tk = karts[p.targetKartIndex];
    if (tk) {
      p.facingFlip = tk.x < p.x;
    }
    if (p.stateTimer <= 0) {
      const targetLap = tk ? tk.lap : 1;
      // Lap 1: tethered chain lunge (12% rare chance to snap!). Lap 2+: chain snaps!
      const shouldSnap = targetLap >= 2 || Math.random() < 0.12;
      p.state = 'CHASE';
      p.chainSnapped = shouldSnap;
      p.stateTimer = shouldSnap ? FREE_CHASE_DURATION : CHAIN_LUNGE_DURATION;

      if (shouldSnap) {
        cb.onChainSnap(p.x, p.y);
        // Metallic broken chain links + sparks burst!
        for (let s = 0; s < 12; s++) {
          const ang = (Math.PI * 2 * s) / 12;
          const midX = (p.postX + p.x) * 0.5;
          const midY = (p.postY + p.y) * 0.5;
          cb.onSpawnParticle(
            midX,
            midY,
            16,
            Math.cos(ang) * (105 + Math.random() * 55),
            Math.sin(ang) * (105 + Math.random() * 55),
            54 + Math.random() * 30,
            5.6,
            s % 3 === 0 ? 0xfde047 : s % 3 === 1 ? 0x94a3b8 : 0xef4444,
            0.44
          );
        }
      }
    }
  } else if (p.state === 'CHASE') {
    p.stateTimer -= dt;
    // Re-acquire nearest kart during free chase so Panchis stays dangerous
    let tk = karts[p.targetKartIndex];
    if (p.chainSnapped || !tk || tk.rescueTimer > 0) {
      const nearest = findNearestTarget(560);
      if (nearest.index >= 0) {
        p.targetKartIndex = nearest.index;
        tk = karts[nearest.index];
      }
    }

    const chaseSpeed = p.chainSnapped ? 410 : 375;
    if (tk) {
      const dx = tk.x - p.x;
      const dy = tk.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      p.vx = (dx / dist) * chaseSpeed;
      p.vy = (dy / dist) * chaseSpeed;
      p.facingFlip = dx < 0;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.abs(Math.sin(elapsedClock * 13 + p.hopPhase)) * 15;

    if (!p.chainSnapped) {
      // Tethered lunge: stop at chain max length and return to post
      const distFromPost = Math.hypot(p.x - p.postX, p.y - p.postY);
      if (distFromPost >= p.chainMaxLen) {
        const nx = (p.x - p.postX) / distFromPost;
        const ny = (p.y - p.postY) / distFromPost;
        p.x = p.postX + nx * p.chainMaxLen;
        p.y = p.postY + ny * p.chainMaxLen;
        p.state = 'COOLDOWN';
        p.stateTimer = COOLDOWN_DURATION;
      }
    } else {
      // Free chase: clamp within track bounds
      const q = track.query(p.x, p.y);
      const maxLat = q.halfWidth + 42;
      if (q.dist > maxLat && !q.isGap) {
        const pt = track.points[q.index];
        const sgn = Math.sign(q.signedOffset) || 1;
        p.x = pt.x + pt.nx * sgn * maxLat;
        p.y = pt.y + pt.ny * sgn * maxLat;
      }
    }

    if (p.stateTimer <= 0) {
      p.state = 'COOLDOWN';
      p.stateTimer = COOLDOWN_DURATION;
    }
  } else if (p.state === 'COOLDOWN') {
    // Rest panting for 1.5s, then return to post
    p.stateTimer -= dt;
    p.z = Math.abs(Math.sin(elapsedClock * 4.5)) * 3.5;
    if (Math.random() < 0.14) {
      cb.onSpawnParticle(p.x, p.y, 26, (Math.random() - 0.5) * 34, (Math.random() - 0.5) * 34, 26, 3.8, 0xe2e8f0, 0.24);
    }
    if (p.stateTimer <= 0) {
      const distHome = Math.hypot(p.postX - p.x, p.postY - p.y);
      if (distHome > 18) {
        const step = Math.min(distHome, 290 * dt);
        p.x += ((p.postX - p.x) / distHome) * step;
        p.y += ((p.postY - p.y) / distHome) * step;
        p.z = Math.abs(Math.sin(elapsedClock * 10)) * 9;
      } else {
        p.x = p.postX;
        p.y = p.postY;
        p.chainSnapped = false;
        p.state = 'IDLE';
      }
    }
  }

  // --- Kart Collision Check (anchored guard states) ---
  if (playing && (p.state === 'IDLE' || p.state === 'ALERT' || p.state === 'CHASE')) {
    for (let i = 0; i < karts.length; i++) {
      const k = karts[i];
      if (k.rescueTimer > 0 || k.jumpZ > 24) continue;
      if (p.ownerId && k.id === p.ownerId && p.ownerGraceTimer > 0) continue;
      if (p.hitCooldowns.has(k.id)) continue;

      if (Math.hypot(k.x - p.x, k.y - p.y) < HIT_RADIUS) {
        p.hitCooldowns.set(k.id, 2.2);
        const isInvincibleOrTurbo = k.starTimer > 0 || k.boostTimer > 0;
        if (isInvincibleOrTurbo) {
          p.state = 'STUNNED';
          p.stateTimer = STUNNED_DURATION;
          p.z = 22;
          cb.onHitKartInvincible(i, p.x, p.y);
        } else {
          cb.onHitKartNormal(i, p.x, p.y);
          p.state = 'COOLDOWN';
          p.stateTimer = COOLDOWN_DURATION;
        }
        break;
      }
    }
  }

  return false;
}

/**
 * Draws the anchor post and metallic chain links for Giant Panchis on Phaser Graphics (1P).
 */
export function drawPanchisChainPhaser(
  gfx: Phaser.GameObjects.Graphics,
  m7: Mode7Renderer,
  entities: PanchisEntity[]
): void {
  for (const p of entities) {
    if (!p.anchored) continue;
    const pPostBase = m7.project(p.postX, p.postY, 0);
    const pPostTop = m7.project(p.postX, p.postY, 36);
    if (pPostBase.visible && pPostBase.depth > 20 && pPostBase.depth <= 1950 && pPostTop.depth > 18) {
      const pw = Math.max(4, Math.min(22, pPostBase.scale * 8.5));
      // Heavy iron/wooden stake post
      gfx.fillStyle(0x1e293b, 0.96);
      gfx.fillRect(pPostBase.screenX - pw * 0.65, pPostTop.screenY, pw * 1.3, Math.max(5, pPostBase.screenY - pPostTop.screenY));
      gfx.fillStyle(p.isItemDeployed ? 0xef4444 : 0xb45309, 0.96);
      gfx.fillRect(pPostBase.screenX - pw * 0.4, pPostTop.screenY, pw * 0.8, Math.max(4, pPostBase.screenY - pPostTop.screenY));
      // Iron ring cap
      gfx.fillStyle(0xfacc15, 0.98);
      gfx.fillCircle(pPostTop.screenX, pPostTop.screenY, pw * 0.72);
    }

    if (p.chainSnapped) continue;

    // 7 heavy metallic chain links connecting post to Giant Panchis collar!
    const links = 7;
    for (let l = 1; l <= links; l++) {
      const t = l / (links + 1);
      const lx = p.postX + (p.x - p.postX) * t;
      const ly = p.postY + (p.y - p.postY) * t;
      const sag = Math.sin(t * Math.PI) * 7;
      const lz = Math.max(3, 20 * (1 - t) + (p.z + 24) * t - sag);
      const pr = m7.project(lx, ly, lz);
      if (!pr.visible || pr.depth <= 18 || pr.depth > 1900) continue;
      const r = Math.max(3, Math.min(16, pr.scale * 6.0));
      gfx.fillStyle(0x0f172a, 0.95);
      gfx.fillCircle(pr.screenX, pr.screenY, r * 1.15);
      gfx.fillStyle(l % 2 === 0 ? 0x94a3b8 : 0x64748b, 0.96);
      gfx.fillCircle(pr.screenX, pr.screenY, r * 0.78);
      gfx.fillStyle(0xf8fafc, 0.85);
      gfx.fillCircle(pr.screenX - r * 0.25, pr.screenY - r * 0.25, r * 0.28);
    }
  }
}

/**
 * Draws one Giant Panchis entity (post, chain, shadow, pug sprite, and callout) on Canvas2D (2P split-screen).
 */
export function drawPanchisCanvas(
  ctx: CanvasRenderingContext2D,
  m7: Mode7Renderer,
  p: PanchisEntity,
  elapsedClock: number,
  sx: number,
  sy: number,
  pugImg: HTMLImageElement | HTMLCanvasElement | null
): void {
  // 1. Anchor post & 2. Chain links (only once anchored)
  if (p.anchored) {
    const pPostBase = m7.project(p.postX, p.postY, 0);
    const pPostTop = m7.project(p.postX, p.postY, 36);
    if (pPostBase.visible && pPostBase.depth > 20 && pPostBase.depth <= 1900 && pPostTop.depth > 18) {
      const pw = Math.max(3.5, Math.min(18, pPostBase.scale * 7.8 * sx));
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(
        pPostBase.screenX * sx - pw * 0.65,
        pPostTop.screenY * sy,
        pw * 1.3,
        Math.max(4, (pPostBase.screenY - pPostTop.screenY) * sy)
      );
      ctx.fillStyle = p.isItemDeployed ? '#ef4444' : '#b45309';
      ctx.fillRect(
        pPostBase.screenX * sx - pw * 0.4,
        pPostTop.screenY * sy,
        pw * 0.8,
        Math.max(3, (pPostBase.screenY - pPostTop.screenY) * sy)
      );
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(pPostTop.screenX * sx, pPostTop.screenY * sy, pw * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!p.chainSnapped) {
      const links = 7;
      for (let l = 1; l <= links; l++) {
        const t = l / (links + 1);
        const lx = p.postX + (p.x - p.postX) * t;
        const ly = p.postY + (p.y - p.postY) * t;
        const sag = Math.sin(t * Math.PI) * 7;
        const lz = Math.max(3, 20 * (1 - t) + (p.z + 24) * t - sag);
        const pr = m7.project(lx, ly, lz);
        if (!pr.visible || pr.depth <= 18 || pr.depth > 1900) continue;
        const r = Math.max(2.6, Math.min(14, pr.scale * 5.5 * sx));
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(pr.screenX * sx, pr.screenY * sy, r * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = l % 2 === 0 ? '#94a3b8' : '#64748b';
        ctx.beginPath();
        ctx.arc(pr.screenX * sx, pr.screenY * sy, r * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. Giant Pug sprite & shadow
  const pG = m7.project(p.x, p.y, 0);
  const pBody = m7.project(p.x, p.y, p.z);
  if (!pBody.visible || pBody.depth <= 20 || pBody.depth > 1950 || !pugImg) return;

  const sc = (pBody.scale * PANCHIS_WORLD_SCALE) / 256;
  const isCharging = p.state === 'CHARGING';
  const gallopStretch = isCharging ? 1 + Math.sin(elapsedClock * 20 + p.hopPhase) * 0.1 : 1;
  const breath = p.state === 'COOLDOWN' ? 1 + Math.sin(elapsedClock * 12) * 0.07 : gallopStretch;
  const dw = (pugImg.width || 256) * sc * (isCharging ? 2 - gallopStretch : 1) * sx;
  const dh = (pugImg.height || 256) * sc * breath * sy;
  const dx = pBody.screenX * sx;
  const dy = pBody.screenY * sy;
  const tilt = isCharging
    ? Math.sin(elapsedClock * 18 + p.hopPhase) * 0.14
    : p.state === 'CHASE'
    ? Math.sin(elapsedClock * 15 + p.hopPhase) * 0.09
    : 0;

  ctx.save();
  if (pG.visible) {
    const elevScale = Math.max(0.45, 1 - p.z / 75);
    ctx.fillStyle = `rgba(11, 18, 32, ${(0.44 * elevScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      pG.screenX * sx,
      pG.screenY * sy - 1,
      Math.max(4, dw * 0.44 * elevScale),
      Math.max(2, dh * 0.14 * elevScale),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  if (p.state === 'STUNNED') {
    ctx.globalAlpha = Math.sin(elapsedClock * 24) > 0 ? 0.95 : 0.55;
  }
  ctx.translate(dx, dy);
  if (tilt !== 0) ctx.rotate(tilt);
  if (p.facingFlip) ctx.scale(-1, 1);
  ctx.drawImage(pugImg, -dw * 0.5, -dh * 0.94, dw, dh);
  ctx.restore();

  // 4. Floating callout (! ¡BARK!, ¡GUAU! ¡A UN LADO!, or ★ ATURDIDO ★)
  if (p.state === 'ALERT' || p.barkTextTimer > 0 || p.state === 'STUNNED' || isCharging) {
    const label =
      p.state === 'STUNNED'
        ? '★ ATURDIDO ★'
        : isCharging
        ? '¡GUAU! ¡A UN LADO!'
        : '! ¡BARK!';
    const fontPx = Math.max(10, Math.min(22, Math.round(dw * 0.22)));
    ctx.save();
    ctx.font = `bold ${fontPx}px Silkscreen, monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(label, dx, dy - dh - 4);
    ctx.fillStyle = p.state === 'STUNNED' ? '#fde047' : isCharging ? '#fb923c' : '#ff4d6d';
    ctx.fillText(label, dx, dy - dh - 4);
    ctx.restore();
  }
}
