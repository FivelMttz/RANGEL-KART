import Phaser from 'phaser';
import type { Mode7Renderer, ProjectedPoint } from './mode7';
import type { CircuitTrack } from './track';

export interface TangamangaArchRenderResult {
  drawn: boolean;
  avgDepth: number;
  signX: number;
  signY: number;
  signSpanW: number;
  signPlaqueH: number;
}

interface Poly2D {
  points: Array<{ x: number; y: number }>;
  fill: number;
  alpha?: number;
  stroke?: number;
  strokeWidth?: number;
}

function hexToCss(hex: number, alpha = 1): string {
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function buildTangamangaArchGeometry(
  m7: Mode7Renderer,
  track: CircuitTrack,
  phase: string,
  lastCountdownStep: number,
  sx: number,
  sy: number
): {
  polys: Poly2D[];
  lamps: Array<{ x: number; y: number; r: number; color: number }>;
  result: TangamangaArchRenderResult;
} {
  const emptyResult: TangamangaArchRenderResult = {
    drawn: false,
    avgDepth: 9999,
    signX: 0,
    signY: 0,
    signSpanW: 0,
    signPlaqueH: 0,
  };

  const sf = track.points[track.startIndex];
  if (!sf) return { polys: [], lamps: [], result: emptyResult };

  const hw = track.roadHalfWidth;
  // Project key anchor points on left and right of road to check visibility & depth
  const pRoadL = m7.project(sf.x - sf.nx * (hw + 22), sf.y - sf.ny * (hw + 22), 0);
  const pRoadR = m7.project(sf.x + sf.nx * (hw + 22), sf.y + sf.ny * (hw + 22), 0);
  const pCenter = m7.project(sf.x, sf.y, 0);

  if (!pRoadL.visible && !pRoadR.visible && !pCenter.visible) {
    return { polys: [], lamps: [], result: emptyResult };
  }
  const avgDepth = (pRoadL.depth + pRoadR.depth) * 0.5;
  if (pRoadL.depth <= 24 || pRoadR.depth <= 24 || avgDepth > 1950) {
    return { polys: [], lamps: [], result: emptyResult };
  }

  const proj = (lat: number, along: number, z: number): ProjectedPoint | null => {
    const wx = sf.x + sf.nx * lat + sf.tx * along;
    const wy = sf.y + sf.ny * lat + sf.ty * along;
    const p = m7.project(wx, wy, z);
    if (p.depth <= 18) return null;
    return {
      visible: p.visible,
      screenX: p.screenX * sx,
      screenY: p.screenY * sy,
      scale: p.scale,
      depth: p.depth,
    };
  };

  const polys: Poly2D[] = [];
  const lamps: Array<{ x: number; y: number; r: number; color: number }> = [];

  const pushQuad = (
    lat0: number,
    lat1: number,
    along0: number,
    along1: number,
    z0: number,
    z1: number,
    fill: number,
    alpha = 1,
    stroke?: number,
    strokeWidth = 1
  ): boolean => {
    const a = proj(lat0, along0, z0);
    const b = proj(lat1, along1, z0);
    const c = proj(lat1, along1, z1);
    const d = proj(lat0, along0, z1);
    if (!a || !b || !c || !d) return false;
    polys.push({
      points: [
        { x: a.screenX, y: a.screenY },
        { x: b.screenX, y: b.screenY },
        { x: c.screenX, y: c.screenY },
        { x: d.screenX, y: d.screenY },
      ],
      fill,
      alpha,
      stroke,
      strokeWidth,
    });
    return true;
  };

  // Determine which face (front vs back) faces the camera so side walls look 3D from both directions
  const pFront = m7.project(sf.x - sf.tx * 12, sf.y - sf.ty * 12, 0);
  const pBack = m7.project(sf.x + sf.tx * 12, sf.y + sf.ty * 12, 0);
  const faceSign = pFront.depth <= pBack.depth ? -1 : 1;
  const nearAlong = faceSign * 9;
  const farAlong = -faceSign * 9;

  // Architectural dimensions (world units) matching the iconic Parque Tangamanga entrance
  const innerPillarIn = hw + 14;
  const innerPillarOut = hw + 34;
  const gateIn = hw + 34;
  const gateOut = hw + 96;
  const outerPillarIn = hw + 96;
  const outerPillarOut = hw + 116;
  const wingOuter = hw + 132;

  const pillarTopZ = 142;
  const gateTopZ = 66;
  const beamBotZ = 72;
  const beamTopZ = 90;
  const canopyTopZ = 104;

  // Helper: draw one tall golden-yellow slatted vertical pillar (with 3D thickness + horizontal louvers)
  const addSlattedPillar = (side: -1 | 1, latIn: number, latOut: number, topZ: number) => {
    const l0 = side * latIn;
    const l1 = side * latOut;
    const minL = Math.min(l0, l1);
    const maxL = Math.max(l0, l1);

    // 3D inner side wall (visible as racers drive between the pillars)
    const innerEdgeLat = side * latIn;
    pushQuad(innerEdgeLat, innerEdgeLat, farAlong, nearAlong, 0, topZ, 0x1e293b);
    pushQuad(innerEdgeLat, innerEdgeLat, farAlong * 0.72, nearAlong * 0.72, 6, topZ - 4, 0xd97706);

    // Outer dark charcoal structural frame
    pushQuad(minL, maxL, nearAlong, nearAlong, 0, topZ, 0x0f172a);
    // Side slate trim columns on left & right of pillar
    const trimW = (maxL - minL) * 0.16;
    pushQuad(minL, minL + trimW, nearAlong, nearAlong, 0, topZ, 0x334155);
    pushQuad(maxL - trimW, maxL, nearAlong, nearAlong, 0, topZ, 0x475569);

    // Golden-yellow core panel
    pushQuad(minL + trimW, maxL - trimW, nearAlong, nearAlong, 4, topZ - 3, 0xf59e0b);
    // Warm sunlight highlight strip
    pushQuad(minL + trimW, minL + trimW + (maxL - minL) * 0.22, nearAlong, nearAlong, 4, topZ - 3, 0xfde047, 0.55);

    // Crisp horizontal dark louver slats up the pillar (signature Tangamanga architecture)
    const slatCount = 11;
    for (let s = 1; s < slatCount; s++) {
      const zMid = (s / slatCount) * (topZ - 8) + 4;
      pushQuad(minL + trimW * 0.9, maxL - trimW * 0.9, nearAlong, nearAlong, zMid - 1.6, zMid + 1.6, 0x451a03, 0.92);
    }

    // Light stone / concrete plinth at the base of the pillar
    pushQuad(minL - 2, maxL + 2, nearAlong, nearAlong, 0, 12, 0xcbd5e1);
    pushQuad(minL - 2, maxL + 2, nearAlong, nearAlong, 0, 4, 0x64748b);
  };

  // Helper: draw one dark slate & reflective blue-glass gatehouse between inner & outer pillars
  const addGatehouse = (side: -1 | 1) => {
    const l0 = side * gateIn;
    const l1 = side * gateOut;
    const minL = Math.min(l0, l1);
    const maxL = Math.max(l0, l1);
    const span = maxL - minL;

    // Dark slate main body
    pushQuad(minL, maxL, nearAlong, nearAlong, 0, gateTopZ, 0x1e293b);
    // Light stone masonry base
    pushQuad(minL, maxL, nearAlong, nearAlong, 0, 14, 0xd6d3d1);
    pushQuad(minL, maxL, nearAlong, nearAlong, 12, 15, 0x64748b);

    // Twin reflective blue-glass window bays with dark steel mullions
    const bayPad = span * 0.1;
    const midL = (minL + maxL) * 0.5;
    const mulHalf = span * 0.04;
    const bays: Array<[number, number]> = [
      [minL + bayPad, midL - mulHalf],
      [midL + mulHalf, maxL - bayPad],
    ];
    for (const [b0, b1] of bays) {
      // Deep sky-blue glass
      pushQuad(b0, b1, nearAlong, nearAlong, 16, gateTopZ - 6, 0x38bdf8, 0.95);
      // Brighter upper glass reflection band
      pushQuad(b0, b1, nearAlong, nearAlong, 38, gateTopZ - 8, 0xbae6fd, 0.72);
      // Horizontal dark steel window transom bar
      pushQuad(b0, b1, nearAlong, nearAlong, 36, 39, 0x0f172a);
    }

    // Upper dark slate fascia cap over gatehouse
    pushQuad(minL - 2, maxL + 2, nearAlong, nearAlong, gateTopZ - 4, gateTopZ + 4, 0x334155);
  };

  // 1. Draw left & right gatehouses and outer/inner slatted golden pillars
  for (const side of [-1, 1] as const) {
    addGatehouse(side);
    addSlattedPillar(side, outerPillarIn, outerPillarOut, pillarTopZ * 0.92);
    addSlattedPillar(side, innerPillarIn, innerPillarOut, pillarTopZ);
  }

  // 2. Overhead dark slate canopy beam spanning across BOTH wings and straight over the road!
  // Underside depth soffit (gives 3D tunnel-arch thickness as karts pass under)
  pushQuad(-wingOuter, wingOuter, farAlong, nearAlong, beamBotZ, beamBotZ, 0x0b1120, 0.96);
  // Main dark slate front fascia beam
  pushQuad(-wingOuter, wingOuter, nearAlong, nearAlong, beamBotZ, beamTopZ, 0x1e293b);
  // Lighter metallic slate top bevel & bottom accent strip
  pushQuad(-wingOuter, wingOuter, nearAlong, nearAlong, beamTopZ - 3.5, beamTopZ, 0x64748b);
  pushQuad(-wingOuter, wingOuter, nearAlong, nearAlong, beamBotZ, beamBotZ + 2.8, 0x0f172a);

  // 3. Angled golden-yellow roof canopy louvers/fins along the top of the beam (left & right wings)
  const addCanopyFins = (side: -1 | 1) => {
    const finCount = 5;
    const startLat = side * (hw + 16);
    const endLat = side * (wingOuter - 4);
    for (let f = 0; f < finCount; f++) {
      const t0 = f / finCount;
      const t1 = (f + 0.68) / finCount;
      const latA = Phaser.Math.Linear(startLat, endLat, t0);
      const latB = Phaser.Math.Linear(startLat, endLat, t1);
      const latTop = latB + side * 7;

      const p0 = proj(latA, nearAlong, beamTopZ);
      const p1 = proj(latB, nearAlong, beamTopZ);
      const p2 = proj(latTop, nearAlong, canopyTopZ);
      const p3 = proj(latA + side * 7, nearAlong, canopyTopZ);
      if (p0 && p1 && p2 && p3) {
        polys.push({
          points: [
            { x: p0.screenX, y: p0.screenY },
            { x: p1.screenX, y: p1.screenY },
            { x: p2.screenX, y: p2.screenY },
            { x: p3.screenX, y: p3.screenY },
          ],
          fill: 0xfbbf24,
          stroke: 0x78350f,
          strokeWidth: 1.2,
        });
      }
    }
  };
  addCanopyFins(-1);
  addCanopyFins(1);

  // 4. Central architectural "TANGAMANGA" sign plaque over the roadway opening
  const signHalfW = hw * 0.86;
  const signBotZ = beamBotZ + 1;
  const signTopZ = beamTopZ + 14;
  pushQuad(-signHalfW, signHalfW, nearAlong, nearAlong, signBotZ, signTopZ, 0x0f172a, 0.98, 0xfacc15, 2.2);
  // Subtle dark-green/gold top & bottom trim inside the sign header
  pushQuad(-signHalfW + 4, signHalfW - 4, nearAlong, nearAlong, signBotZ + 1.5, signBotZ + 4, 0x15803d, 0.95);
  pushQuad(-signHalfW + 4, signHalfW - 4, nearAlong, nearAlong, signTopZ - 3.5, signTopZ - 1.5, 0xfacc15, 0.95);

  // 5. Compact starting signal light pod tucked beneath the center of the beam
  const pPodL = proj(-26, nearAlong, beamBotZ);
  const pPodR = proj(26, nearAlong, beamBotZ);
  const pPodBotL = proj(-26, nearAlong, beamBotZ - 11);
  const pPodBotR = proj(26, nearAlong, beamBotZ - 11);
  if (pPodL && pPodR && pPodBotL && pPodBotR) {
    polys.push({
      points: [
        { x: pPodL.screenX, y: pPodL.screenY },
        { x: pPodR.screenX, y: pPodR.screenY },
        { x: pPodBotR.screenX, y: pPodBotR.screenY },
        { x: pPodBotL.screenX, y: pPodBotL.screenY },
      ],
      fill: 0x0f172a,
      stroke: 0x475569,
      strokeWidth: 1.2,
    });
    const podH = Math.max(4, Math.abs(pPodBotL.screenY - pPodL.screenY));
    const lampR = Math.max(1.8, podH * 0.28);
    for (let l = 0; l < 3; l++) {
      const t = (l + 1) / 4;
      const lx = Phaser.Math.Linear(pPodL.screenX, pPodR.screenX, t);
      const ly = Phaser.Math.Linear((pPodL.screenY + pPodBotL.screenY) * 0.5, (pPodR.screenY + pPodBotR.screenY) * 0.5, t);
      let lampCol = 0x334155;
      if (phase === 'playing') {
        lampCol = 0x4ade80;
      } else if (phase === 'countdown') {
        const litCount = 4 - lastCountdownStep;
        if (l < litCount) lampCol = l === 2 ? 0xfacc15 : 0xef4444;
      }
      lamps.push({ x: lx, y: ly, r: lampR, color: lampCol });
    }
  }

  // Compute screen-space placement for the bold yellow "TANGAMANGA" sign text
  const pSignL = proj(-signHalfW, nearAlong, (signBotZ + signTopZ) * 0.5);
  const pSignR = proj(signHalfW, nearAlong, (signBotZ + signTopZ) * 0.5);
  const pSignTop = proj(0, nearAlong, signTopZ);
  const pSignBot = proj(0, nearAlong, signBotZ);
  let signX = 0;
  let signY = 0;
  let signSpanW = 0;
  let signPlaqueH = 0;
  if (pSignL && pSignR && pSignTop && pSignBot) {
    signX = (pSignL.screenX + pSignR.screenX) * 0.5;
    signY = (pSignL.screenY + pSignR.screenY) * 0.5;
    signSpanW = Math.hypot(pSignR.screenX - pSignL.screenX, pSignR.screenY - pSignL.screenY);
    signPlaqueH = Math.abs(pSignBot.screenY - pSignTop.screenY);
  }

  return {
    polys,
    lamps,
    result: {
      drawn: true,
      avgDepth,
      signX,
      signY,
      signSpanW,
      signPlaqueH,
    },
  };
}

/**
 * Renders the iconic Parque Tangamanga entrance arch onto Phaser Graphics + Text (1P / online).
 */
export function drawTangamangaArchPhaser(
  gfx: Phaser.GameObjects.Graphics,
  signText: Phaser.GameObjects.Text,
  m7: Mode7Renderer,
  track: CircuitTrack,
  phase: string,
  lastCountdownStep: number,
  depthOrderFn: (depth: number) => number
): boolean {
  const { polys, lamps, result } = buildTangamangaArchGeometry(
    m7,
    track,
    phase,
    lastCountdownStep,
    1,
    1
  );
  if (!result.drawn) return false;

  const order = depthOrderFn(result.avgDepth);
  gfx.setDepth(order);

  for (const poly of polys) {
    gfx.fillStyle(poly.fill, poly.alpha ?? 1);
    gfx.beginPath();
    for (let i = 0; i < poly.points.length; i++) {
      const pt = poly.points[i];
      if (i === 0) gfx.moveTo(pt.x, pt.y);
      else gfx.lineTo(pt.x, pt.y);
    }
    gfx.closePath();
    gfx.fillPath();
    if (poly.stroke !== undefined) {
      gfx.lineStyle(poly.strokeWidth ?? 1.2, poly.stroke, 1);
      gfx.strokePath();
    }
  }

  for (const lamp of lamps) {
    gfx.fillStyle(lamp.color, 1);
    gfx.fillCircle(lamp.x, lamp.y, lamp.r);
  }

  if (result.signSpanW > 54) {
    if (signText.text !== 'TANGAMANGA') {
      signText.setText('TANGAMANGA');
    }
    const fontPx = Math.max(8, Math.min(28, Math.round(Math.min(result.signSpanW / 9.2, result.signPlaqueH * 0.72))));
    signText
      .setFontSize(`${fontPx}px`)
      .setColor('#fde047')
      .setPosition(result.signX, result.signY)
      .setDepth(order + 1)
      .setVisible(true);
  }

  return true;
}

/**
 * Prepares a depth-sorted draw item for the Parque Tangamanga entrance arch in 2P Split-Screen Canvas2D.
 */
export function buildTangamangaArchSplitItem(
  m7: Mode7Renderer,
  track: CircuitTrack,
  phase: string,
  lastCountdownStep: number,
  sx: number,
  sy: number
): { depth: number; draw: (ctx: CanvasRenderingContext2D) => void } | null {
  const { polys, lamps, result } = buildTangamangaArchGeometry(
    m7,
    track,
    phase,
    lastCountdownStep,
    sx,
    sy
  );
  if (!result.drawn) return null;

  return {
    depth: result.avgDepth,
    draw: (c) => {
      for (const poly of polys) {
        c.fillStyle = hexToCss(poly.fill, poly.alpha ?? 1);
        c.beginPath();
        for (let i = 0; i < poly.points.length; i++) {
          const pt = poly.points[i];
          if (i === 0) c.moveTo(pt.x, pt.y);
          else c.lineTo(pt.x, pt.y);
        }
        c.closePath();
        c.fill();
        if (poly.stroke !== undefined) {
          c.strokeStyle = hexToCss(poly.stroke, 1);
          c.lineWidth = poly.strokeWidth ?? 1.2;
          c.stroke();
        }
      }

      for (const lamp of lamps) {
        c.fillStyle = hexToCss(lamp.color, 1);
        c.beginPath();
        c.arc(lamp.x, lamp.y, lamp.r, 0, Math.PI * 2);
        c.fill();
      }

      if (result.signSpanW > 46) {
        const fontPx = Math.max(7, Math.min(20, Math.round(Math.min(result.signSpanW / 9.2, result.signPlaqueH * 0.72))));
        c.save();
        c.font = `700 ${fontPx}px Silkscreen, monospace`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = Math.max(2, fontPx * 0.18);
        c.strokeStyle = '#0f172a';
        c.strokeText('TANGAMANGA', result.signX, result.signY);
        c.fillStyle = '#fde047';
        c.fillText('TANGAMANGA', result.signX, result.signY);
        c.restore();
      }
    },
  };
}
