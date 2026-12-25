import type Phaser from 'phaser';
import type { Mode7Renderer } from './mode7';
import type { BoostPad, CircuitTrack, CosmicHazardSpec, JumpRamp } from './track';

export interface LiveCosmicHazard {
  spec: CosmicHazardSpec;
  x: number;
  y: number;
  z: number;
  radius: number;
  /** For energy_gate: -1 blocks left half, +1 blocks right half; 0 when warning/switching */
  activeSide: -1 | 0 | 1;
  /** True during brief telegraph window right before switching sides */
  switching: boolean;
  /** Center point of the track at this hazard */
  trackX: number;
  trackY: number;
  nx: number;
  ny: number;
  halfWidth: number;
}

/**
 * Draws crisp animated scrolling neon chevrons on top of nearby floor boost pads (1P).
 */
export function drawBoostPadsPhaser(
  gfx: Phaser.GameObjects.Graphics,
  m7: Mode7Renderer,
  pads: BoostPad[],
  elapsedClock: number
): void {
  const phase = (elapsedClock * 3.2) % 1;
  for (const pad of pads) {
    const pMid = m7.project(pad.x, pad.y, 1);
    if (!pMid.visible || pMid.depth <= 24 || pMid.depth > 1650) continue;

    const hl = pad.halfLen;
    const hw = pad.halfWidth * 0.84;
    const lineW = Math.max(2, Math.min(8, pMid.scale * 3.6));
    const colors = pad.mega
      ? [0xff2e93, 0xf97316, 0xfde047]
      : [0x22d3ee, 0x4ade80, 0xfde047];

    for (let c = 0; c < 3; c++) {
      const t = ((c / 3) + phase) % 1;
      const tailA = -hl * 0.82 + t * (hl * 1.45);
      const tipA = tailA + hl * 0.34;
      const pL = m7.project(pad.x + pad.tx * tailA - pad.nx * hw, pad.y + pad.ty * tailA - pad.ny * hw, 1.5);
      const pT = m7.project(pad.x + pad.tx * tipA, pad.y + pad.ty * tipA, 1.5);
      const pR = m7.project(pad.x + pad.tx * tailA + pad.nx * hw, pad.y + pad.ty * tailA + pad.ny * hw, 1.5);
      if (pL.depth <= 18 || pT.depth <= 18 || pR.depth <= 18) continue;

      gfx.lineStyle(lineW * 1.35, colors[c], 0.92);
      gfx.beginPath();
      gfx.moveTo(pL.screenX, pL.screenY);
      gfx.lineTo(pT.screenX, pT.screenY);
      gfx.lineTo(pR.screenX, pR.screenY);
      gfx.strokePath();

      gfx.lineStyle(Math.max(1.2, lineW * 0.5), 0xffffff, 0.9);
      gfx.beginPath();
      gfx.moveTo(pL.screenX, pL.screenY);
      gfx.lineTo(pT.screenX, pT.screenY);
      gfx.lineTo(pR.screenX, pR.screenY);
      gfx.strokePath();
    }
  }
}

/**
 * Draws crisp animated scrolling neon chevrons for one floor boost pad on Canvas2D (2P split-screen).
 */
export function drawBoostPadCanvas(
  ctx: CanvasRenderingContext2D,
  m7: Mode7Renderer,
  pad: BoostPad,
  elapsedClock: number,
  sx: number,
  sy: number
): void {
  const phase = (elapsedClock * 3.2) % 1;
  const pMid = m7.project(pad.x, pad.y, 1);
  if (!pMid.visible || pMid.depth <= 24 || pMid.depth > 1650) return;

  const hl = pad.halfLen;
  const hw = pad.halfWidth * 0.84;
  const lineW = Math.max(1.5, Math.min(7, pMid.scale * 3.4 * sx));
  const colors = pad.mega
    ? ['#ff2e93', '#f97316', '#fde047']
    : ['#22d3ee', '#4ade80', '#fde047'];

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';
  for (let c = 0; c < 3; c++) {
    const t = ((c / 3) + phase) % 1;
    const tailA = -hl * 0.82 + t * (hl * 1.45);
    const tipA = tailA + hl * 0.34;
    const pL = m7.project(pad.x + pad.tx * tailA - pad.nx * hw, pad.y + pad.ty * tailA - pad.ny * hw, 1.5);
    const pT = m7.project(pad.x + pad.tx * tipA, pad.y + pad.ty * tipA, 1.5);
    const pR = m7.project(pad.x + pad.tx * tailA + pad.nx * hw, pad.y + pad.ty * tailA + pad.ny * hw, 1.5);
    if (pL.depth <= 18 || pT.depth <= 18 || pR.depth <= 18) continue;

    ctx.strokeStyle = colors[c];
    ctx.lineWidth = lineW * 1.3;
    ctx.beginPath();
    ctx.moveTo(pL.screenX * sx, pL.screenY * sy);
    ctx.lineTo(pT.screenX * sx, pT.screenY * sy);
    ctx.lineTo(pR.screenX * sx, pR.screenY * sy);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, lineW * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Evaluates all live cosmic hazards on Autopista Arcoíris at the given clock time.
 */
export function evaluateCosmicHazards(
  track: CircuitTrack,
  elapsedClock: number
): LiveCosmicHazard[] {
  const out: LiveCosmicHazard[] = [];
  for (const spec of track.cosmicHazards) {
    const pt = track.points[spec.trackIndex];
    if (!pt) continue;

    if (spec.kind === 'orbit_star') {
      const lat = spec.baseLat + Math.sin(elapsedClock * spec.speed + spec.phase) * spec.ampLat;
      const bob = Math.sin(elapsedClock * 4.5 + spec.phase) * 3.5;
      out.push({
        spec,
        x: pt.x + pt.nx * lat,
        y: pt.y + pt.ny * lat,
        z: spec.heightZ + bob,
        radius: spec.radius,
        activeSide: 0,
        switching: false,
        trackX: pt.x,
        trackY: pt.y,
        nx: pt.nx,
        ny: pt.ny,
        halfWidth: pt.halfWidth,
      });
    } else if (spec.kind === 'energy_gate') {
      const cycle = (elapsedClock * spec.speed + spec.phase) % (Math.PI * 2);
      const wave = Math.sin(cycle);
      const switching = Math.abs(wave) < 0.22;
      const activeSide: -1 | 0 | 1 = switching ? 0 : wave >= 0 ? 1 : -1;
      const centerLat = activeSide * (pt.halfWidth * 0.5);
      out.push({
        spec,
        x: pt.x + pt.nx * centerLat,
        y: pt.y + pt.ny * centerLat,
        z: spec.heightZ,
        radius: spec.radius,
        activeSide,
        switching,
        trackX: pt.x,
        trackY: pt.y,
        nx: pt.nx,
        ny: pt.ny,
        halfWidth: pt.halfWidth,
      });
    } else {
      // meteor_crystal
      const bob = Math.sin(elapsedClock * 3.0 + spec.phase) * 2.5;
      out.push({
        spec,
        x: pt.x + pt.nx * spec.baseLat,
        y: pt.y + pt.ny * spec.baseLat,
        z: spec.heightZ + bob,
        radius: spec.radius,
        activeSide: 0,
        switching: false,
        trackX: pt.x,
        trackY: pt.y,
        nx: pt.nx,
        ny: pt.ny,
        halfWidth: pt.halfWidth,
      });
    }
  }
  return out;
}

/**
 * Draws a 3D-projected holographic jump ramp (side launch rails + elevated takeoff lip)
 * using a Phaser Graphics instance (1P).
 */
export function drawJumpRampsPhaser(
  gfx: Phaser.GameObjects.Graphics,
  m7: Mode7Renderer,
  ramps: JumpRamp[],
  elapsedClock: number
): void {
  const pulse = 0.72 + 0.28 * Math.sin(elapsedClock * 8.5);
  for (const r of ramps) {
    const pMid = m7.project(r.x, r.y, 6);
    if (!pMid.visible || pMid.depth <= 26 || pMid.depth > 2100) continue;

    const topZ = r.isMega ? 24 : 16;
    const hl = r.halfLen;
    const hw = r.halfWidth;

    const bL = m7.project(r.x - r.tx * hl - r.nx * hw, r.y - r.ty * hl - r.ny * hw, 0);
    const bR = m7.project(r.x - r.tx * hl + r.nx * hw, r.y - r.ty * hl + r.ny * hw, 0);
    const tL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, topZ);
    const tR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, topZ);
    const gL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, 0);
    const gR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, 0);

    if (bL.depth <= 16 || bR.depth <= 16 || tL.depth <= 16 || tR.depth <= 16) continue;

    // Translucent holographic ramp deck
    gfx.fillStyle(r.isMega ? 0xec4899 : 0x38bdf8, 0.34 * pulse);
    gfx.beginPath();
    gfx.moveTo(bL.screenX, bL.screenY);
    gfx.lineTo(bR.screenX, bR.screenY);
    gfx.lineTo(tR.screenX, tR.screenY);
    gfx.lineTo(tL.screenX, tL.screenY);
    gfx.closePath();
    gfx.fillPath();

    // Glowing side rails & vertical supports
    const railW = Math.max(2, Math.min(8, pMid.scale * 3.8));
    gfx.lineStyle(railW, 0xfde047, 0.95);
    gfx.beginPath();
    gfx.moveTo(bL.screenX, bL.screenY);
    gfx.lineTo(tL.screenX, tL.screenY);
    gfx.lineTo(gL.screenX, gL.screenY);
    gfx.moveTo(bR.screenX, bR.screenY);
    gfx.lineTo(tR.screenX, tR.screenY);
    gfx.lineTo(gR.screenX, gR.screenY);
    gfx.strokePath();

    // Luminous cyan takeoff lip bar
    gfx.lineStyle(Math.max(2.5, railW * 1.15), 0x22d3ee, 0.98);
    gfx.beginPath();
    gfx.moveTo(tL.screenX, tL.screenY);
    gfx.lineTo(tR.screenX, tR.screenY);
    gfx.strokePath();

    // Animated rising chevron on the ramp face
    const frac = 0.25 + ((elapsedClock * 1.8) % 0.65);
    const cBaseX = r.x + r.tx * (-hl + hl * 2 * frac);
    const cBaseY = r.y + r.ty * (-hl + hl * 2 * frac);
    const cTipX = r.x + r.tx * (-hl + hl * 2 * Math.min(1, frac + 0.22));
    const cTipY = r.y + r.ty * (-hl + hl * 2 * Math.min(1, frac + 0.22));
    const pCL = m7.project(cBaseX - r.nx * (hw * 0.62), cBaseY - r.ny * (hw * 0.62), topZ * frac + 2);
    const pCR = m7.project(cBaseX + r.nx * (hw * 0.62), cBaseY + r.ny * (hw * 0.62), topZ * frac + 2);
    const pCT = m7.project(cTipX, cTipY, topZ * Math.min(1, frac + 0.22) + 2);
    if (pCL.depth > 16 && pCR.depth > 16 && pCT.depth > 16) {
      gfx.lineStyle(Math.max(2, railW * 0.95), 0xffffff, 0.92);
      gfx.beginPath();
      gfx.moveTo(pCL.screenX, pCL.screenY);
      gfx.lineTo(pCT.screenX, pCT.screenY);
      gfx.lineTo(pCR.screenX, pCR.screenY);
      gfx.strokePath();
    }
  }
}

/**
 * Draws a 3D-projected holographic jump ramp onto a Canvas2D context (2P split-screen).
 */
export function drawJumpRampCanvas(
  ctx: CanvasRenderingContext2D,
  m7: Mode7Renderer,
  r: JumpRamp,
  elapsedClock: number,
  sx: number,
  sy: number
): void {
  const pulse = 0.72 + 0.28 * Math.sin(elapsedClock * 8.5);
  const topZ = r.isMega ? 24 : 16;
  const hl = r.halfLen;
  const hw = r.halfWidth;

  const bL = m7.project(r.x - r.tx * hl - r.nx * hw, r.y - r.ty * hl - r.ny * hw, 0);
  const bR = m7.project(r.x - r.tx * hl + r.nx * hw, r.y - r.ty * hl + r.ny * hw, 0);
  const tL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, topZ);
  const tR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, topZ);
  const gL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, 0);
  const gR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, 0);

  if (bL.depth <= 16 || bR.depth <= 16 || tL.depth <= 16 || tR.depth <= 16) return;

  ctx.save();
  ctx.fillStyle = r.isMega
    ? `rgba(236, 72, 153, ${(0.34 * pulse).toFixed(2)})`
    : `rgba(56, 189, 248, ${(0.34 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.moveTo(bL.screenX * sx, bL.screenY * sy);
  ctx.lineTo(bR.screenX * sx, bR.screenY * sy);
  ctx.lineTo(tR.screenX * sx, tR.screenY * sy);
  ctx.lineTo(tL.screenX * sx, tL.screenY * sy);
  ctx.closePath();
  ctx.fill();

  const railW = Math.max(1.5, Math.min(7, ((bL.scale + bR.scale) * 0.5) * 3.5 * sx));
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = railW;
  ctx.beginPath();
  ctx.moveTo(bL.screenX * sx, bL.screenY * sy);
  ctx.lineTo(tL.screenX * sx, tL.screenY * sy);
  ctx.lineTo(gL.screenX * sx, gL.screenY * sy);
  ctx.moveTo(bR.screenX * sx, bR.screenY * sy);
  ctx.lineTo(tR.screenX * sx, tR.screenY * sy);
  ctx.lineTo(gR.screenX * sx, gR.screenY * sy);
  ctx.stroke();

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = Math.max(2, railW * 1.15);
  ctx.beginPath();
  ctx.moveTo(tL.screenX * sx, tL.screenY * sy);
  ctx.lineTo(tR.screenX * sx, tR.screenY * sy);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws all live cosmic hazards (orbiting star barriers, neon energy laser gates, meteor crystal danger rings)
 * onto Phaser Graphics (1P).
 */
export function drawCosmicHazardsPhaser(
  gfx: Phaser.GameObjects.Graphics,
  m7: Mode7Renderer,
  hazards: LiveCosmicHazard[],
  elapsedClock: number
): void {
  for (const h of hazards) {
    if (h.spec.kind === 'orbit_star') {
      const pG = m7.project(h.x, h.y, 0);
      const p = m7.project(h.x, h.y, h.z);
      if (!p.visible || p.depth <= 22 || p.depth > 1850) continue;

      const rad = Math.max(5, Math.min(54, p.scale * 19));
      // Ground shadow
      if (pG.visible) {
        gfx.fillStyle(0x0b1220, 0.42);
        gfx.fillEllipse(pG.screenX, pG.screenY, rad * 1.6, rad * 0.48);
      }

      // Outer magenta-gold plasma halo
      gfx.fillStyle(0xff2e93, 0.28);
      gfx.fillCircle(p.screenX, p.screenY, rad * 1.32);
      gfx.lineStyle(Math.max(1.5, rad * 0.14), 0x38bdf8, 0.9);
      gfx.strokeCircle(p.screenX, p.screenY, rad * 1.08);

      // Spinning 5-point neon star core
      const rot = elapsedClock * 5.2 + h.spec.phase;
      gfx.fillStyle(0xfde047, 0.98);
      gfx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = rot + (i * Math.PI) / 5;
        const rr = i % 2 === 0 ? rad : rad * 0.44;
        const sx = p.screenX + Math.cos(ang) * rr;
        const sy = p.screenY + Math.sin(ang) * rr;
        if (i === 0) gfx.moveTo(sx, sy);
        else gfx.lineTo(sx, sy);
      }
      gfx.closePath();
      gfx.fillPath();

      // White-hot center core
      gfx.fillStyle(0xffffff, 0.95);
      gfx.fillCircle(p.screenX, p.screenY, rad * 0.34);
    } else if (h.spec.kind === 'energy_gate') {
      const hw = h.halfWidth;
      const pC = m7.project(h.trackX, h.trackY, 18);
      if (!pC.visible || pC.depth <= 24 || pC.depth > 1900) continue;

      // Left, Center, Right neon pylons
      const pylonOffsets = [-hw - 8, 0, hw + 8];
      const pylonTops: Array<{ x: number; y: number; scale: number; ok: boolean }> = [];
      for (const off of pylonOffsets) {
        const px = h.trackX + h.nx * off;
        const py = h.trackY + h.ny * off;
        const pB = m7.project(px, py, 0);
        const pT = m7.project(px, py, 46);
        const ok = pB.depth > 18 && pT.depth > 18;
        pylonTops.push({ x: pT.screenX, y: pT.screenY, scale: pB.scale, ok });
        if (ok) {
          const pw = Math.max(2.5, Math.min(12, pB.scale * 4.8));
          gfx.fillStyle(0x0f172a, 0.95);
          gfx.fillRect(pB.screenX - pw * 0.6, pT.screenY, pw * 1.2, Math.max(3, pB.screenY - pT.screenY));
          gfx.fillStyle(off === 0 ? 0xfacc15 : 0x38bdf8, 0.95);
          gfx.fillRect(pB.screenX - pw * 0.3, pT.screenY, pw * 0.6, Math.max(3, pB.screenY - pT.screenY));
          gfx.fillStyle(0xffffff, 0.95);
          gfx.fillCircle(pT.screenX, pT.screenY, pw * 0.75);
        }
      }

      // Draw active laser beams on either the left half (-1) or right half (+1)
      const beamSide = h.activeSide;
      const drawHalfBeam = (side: -1 | 1, active: boolean) => {
        const x0 = h.trackX + h.nx * (side < 0 ? -hw - 4 : 4);
        const y0 = h.trackY + h.ny * (side < 0 ? -hw - 4 : 4);
        const x1 = h.trackX + h.nx * (side < 0 ? -4 : hw + 4);
        const y1 = h.trackY + h.ny * (side < 0 ? -4 : hw + 4);
        const zs = [10, 22, 34];
        const flicker = Math.sin(elapsedClock * 34) > 0;
        const beamW = Math.max(2, Math.min(10, pC.scale * 4.2));
        for (const wz of zs) {
          const pa = m7.project(x0, y0, wz);
          const pb = m7.project(x1, y1, wz);
          if (pa.depth <= 18 || pb.depth <= 18) continue;
          if (active) {
            gfx.lineStyle(beamW * 2.1, 0xff2e93, 0.42);
            gfx.beginPath();
            gfx.moveTo(pa.screenX, pa.screenY);
            gfx.lineTo(pb.screenX, pb.screenY);
            gfx.strokePath();

            gfx.lineStyle(beamW * 0.9, 0xffffff, 0.95);
            gfx.beginPath();
            gfx.moveTo(pa.screenX, pa.screenY);
            gfx.lineTo(pb.screenX, pb.screenY);
            gfx.strokePath();
          } else if (h.switching && flicker) {
            gfx.lineStyle(beamW * 0.8, 0xfde047, 0.45);
            gfx.beginPath();
            gfx.moveTo(pa.screenX, pa.screenY);
            gfx.lineTo(pb.screenX, pb.screenY);
            gfx.strokePath();
          }
        }
      };

      drawHalfBeam(-1, beamSide === -1);
      drawHalfBeam(1, beamSide === 1);
    } else if (h.spec.kind === 'meteor_crystal') {
      const pG = m7.project(h.x, h.y, 0);
      if (!pG.visible || pG.depth <= 22 || pG.depth > 1800) continue;
      const pulse = 0.8 + 0.2 * Math.sin(elapsedClock * 7 + h.spec.phase);
      const rx = Math.max(6, Math.min(62, pG.scale * 24 * pulse));
      const ry = rx * 0.34;
      gfx.lineStyle(Math.max(1.5, rx * 0.12), 0xff2e93, 0.88);
      gfx.strokeEllipse(pG.screenX, pG.screenY, rx * 2, ry * 2);
      gfx.fillStyle(0xc084fc, 0.24);
      gfx.fillEllipse(pG.screenX, pG.screenY, rx * 1.7, ry * 1.7);
    }
  }
}

/**
 * Draws one cosmic hazard onto a Canvas2D context (2P split-screen).
 */
export function drawCosmicHazardCanvas(
  ctx: CanvasRenderingContext2D,
  m7: Mode7Renderer,
  h: LiveCosmicHazard,
  elapsedClock: number,
  sx: number,
  sy: number,
  crystalImg: HTMLImageElement | HTMLCanvasElement | null
): void {
  if (h.spec.kind === 'orbit_star') {
    const pG = m7.project(h.x, h.y, 0);
    const p = m7.project(h.x, h.y, h.z);
    if (!p.visible || p.depth <= 22 || p.depth > 1850) return;

    const rad = Math.max(4, Math.min(48, p.scale * 18 * Math.min(sx, sy)));
    ctx.save();
    if (pG.visible) {
      ctx.fillStyle = 'rgba(11, 18, 32, 0.42)';
      ctx.beginPath();
      ctx.ellipse(pG.screenX * sx, pG.screenY * sy, rad * 0.85, rad * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const cx = p.screenX * sx;
    const cy = p.screenY * sy;
    ctx.fillStyle = 'rgba(255, 46, 147, 0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(1.2, rad * 0.14);
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 1.06, 0, Math.PI * 2);
    ctx.stroke();

    const rot = elapsedClock * 5.2 + h.spec.phase;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = rot + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? rad : rad * 0.44;
      const x = cx + Math.cos(ang) * rr;
      const y = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (h.spec.kind === 'energy_gate') {
    const hw = h.halfWidth;
    const pC = m7.project(h.trackX, h.trackY, 18);
    if (!pC.visible || pC.depth <= 24 || pC.depth > 1900) return;

    ctx.save();
    for (const off of [-hw - 8, 0, hw + 8]) {
      const px = h.trackX + h.nx * off;
      const py = h.trackY + h.ny * off;
      const pB = m7.project(px, py, 0);
      const pT = m7.project(px, py, 46);
      if (pB.depth <= 18 || pT.depth <= 18) continue;
      const pw = Math.max(2, Math.min(10, pB.scale * 4.5 * sx));
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pB.screenX * sx - pw * 0.6, pT.screenY * sy, pw * 1.2, Math.max(2, (pB.screenY - pT.screenY) * sy));
      ctx.fillStyle = off === 0 ? '#facc15' : '#38bdf8';
      ctx.fillRect(pB.screenX * sx - pw * 0.3, pT.screenY * sy, pw * 0.6, Math.max(2, (pB.screenY - pT.screenY) * sy));
    }

    const drawHalf = (side: -1 | 1, active: boolean) => {
      const x0 = h.trackX + h.nx * (side < 0 ? -hw - 4 : 4);
      const y0 = h.trackY + h.ny * (side < 0 ? -hw - 4 : 4);
      const x1 = h.trackX + h.nx * (side < 0 ? -4 : hw + 4);
      const y1 = h.trackY + h.ny * (side < 0 ? -4 : hw + 4);
      const beamW = Math.max(1.5, Math.min(9, pC.scale * 3.8 * sx));
      for (const wz of [10, 22, 34]) {
        const pa = m7.project(x0, y0, wz);
        const pb = m7.project(x1, y1, wz);
        if (pa.depth <= 18 || pb.depth <= 18) continue;
        if (active) {
          ctx.strokeStyle = 'rgba(255, 46, 147, 0.55)';
          ctx.lineWidth = beamW * 2;
          ctx.beginPath();
          ctx.moveTo(pa.screenX * sx, pa.screenY * sy);
          ctx.lineTo(pb.screenX * sx, pb.screenY * sy);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = beamW * 0.8;
          ctx.stroke();
        }
      }
    };
    drawHalf(-1, h.activeSide === -1);
    drawHalf(1, h.activeSide === 1);
    ctx.restore();
  } else if (h.spec.kind === 'meteor_crystal') {
    const pG = m7.project(h.x, h.y, 0);
    const p = m7.project(h.x, h.y, h.z);
    if (!p.visible || p.depth <= 22 || p.depth > 1800) return;

    ctx.save();
    if (pG.visible) {
      const rx = Math.max(5, Math.min(54, pG.scale * 22 * sx));
      ctx.strokeStyle = '#ff2e93';
      ctx.lineWidth = Math.max(1.5, rx * 0.12);
      ctx.beginPath();
      ctx.ellipse(pG.screenX * sx, pG.screenY * sy, rx, rx * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (crystalImg) {
      const sc = (p.scale * 46) / 256;
      const dw = (crystalImg.width || 256) * sc * sx;
      const dh = (crystalImg.height || 256) * sc * sy;
      ctx.drawImage(crystalImg, p.screenX * sx - dw * 0.5, p.screenY * sy - dh * 0.92, dw, dh);
    }
    ctx.restore();
  }
}

/**
 * Draws anime/arcade radial speed lines around the viewport edges during boost-pad bursts & mega jumps (1P).
 */
export function drawSpeedLinesPhaser(
  gfx: Phaser.GameObjects.Graphics,
  viewW: number,
  viewH: number,
  intensity: number,
  elapsedClock: number
): void {
  if (intensity <= 0.02) return;
  const cx = viewW * 0.5;
  const cy = viewH * 0.44;
  const outerR = Math.hypot(viewW, viewH) * 0.58;
  const innerR = Math.min(viewW, viewH) * (0.34 - intensity * 0.06);
  const count = 18;
  const alpha = Math.min(0.62, intensity * 0.58);

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.sin(elapsedClock * 24 + i * 1.7) * 0.05;
    const flicker = 0.55 + 0.45 * Math.sin(elapsedClock * 42 + i * 2.9);
    const r0 = innerR + ((i * 37 + Math.floor(elapsedClock * 180)) % 60);
    const x0 = cx + Math.cos(ang) * r0;
    const y0 = cy + Math.sin(ang) * r0;
    const x1 = cx + Math.cos(ang) * outerR;
    const y1 = cy + Math.sin(ang) * outerR;
    const col = i % 3 === 0 ? 0x22d3ee : i % 3 === 1 ? 0xfde047 : 0xffffff;
    gfx.lineStyle(2 + intensity * 2.2, col, alpha * flicker);
    gfx.beginPath();
    gfx.moveTo(x0, y0);
    gfx.lineTo(x1, y1);
    gfx.strokePath();
  }
}

/**
 * Draws radial speed lines onto a Canvas2D viewport (2P split-screen).
 */
export function drawSpeedLinesCanvas(
  ctx: CanvasRenderingContext2D,
  vx: number,
  vy: number,
  vw: number,
  vh: number,
  intensity: number,
  elapsedClock: number
): void {
  if (intensity <= 0.02) return;
  const cx = vx + vw * 0.5;
  const cy = vy + vh * 0.45;
  const outerR = Math.hypot(vw, vh) * 0.58;
  const innerR = Math.min(vw, vh) * (0.35 - intensity * 0.06);
  const count = 14;
  const alpha = Math.min(0.55, intensity * 0.52);

  ctx.save();
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.sin(elapsedClock * 24 + i * 1.7) * 0.05;
    const flicker = 0.55 + 0.45 * Math.sin(elapsedClock * 42 + i * 2.9);
    const r0 = innerR + ((i * 29 + Math.floor(elapsedClock * 150)) % 45);
    ctx.strokeStyle =
      i % 3 === 0
        ? `rgba(34, 211, 238, ${(alpha * flicker).toFixed(2)})`
        : i % 3 === 1
        ? `rgba(253, 224, 71, ${(alpha * flicker).toFixed(2)})`
        : `rgba(255, 255, 255, ${(alpha * flicker).toFixed(2)})`;
    ctx.lineWidth = 1.6 + intensity * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
    ctx.stroke();
  }
  ctx.restore();
}
