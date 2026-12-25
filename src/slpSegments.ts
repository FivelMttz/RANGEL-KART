import { CURB_WIDTH, type CircuitTrack, type PowerLineSpan } from './track';

export type SlpSegmentNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface SlpSegmentSpec {
  id: SlpSegmentNumber;
  key: string;
  streetName: string;
  label: string;
  /** Approximate normalized progress [0..1) along the closed loop (wrapping around 0 for Segment 1/10) */
  startFrac: number;
  endFrac: number;
  detailed: boolean;
}

/**
 * Master 10-segment layout of Circuito Los Ángeles (San Luis Potosí)
 * matching mapa_maestro.jpg (clockwise closed city-block loop):
 *
 *   [Seg 5 Curve] ----(Seg 6 Ignacio Martínez / Prol. ESE)---- [Seg 7 Curve]
 *        |                                                          |
 *   Seg 4 Leona Vicario (N)                                  Seg 8 East St (S)
 *        |                                                          |
 *   Seg 3 Leona Vicario (N)                                  Seg 9 East St (S)
 *        |                                                          |
 *   [Seg 2 Curve 1] <----(Seg 1 SALIDA García Diego W)---- [Seg 10 Final Curve]
 */
export const SLP_SEGMENTS: readonly SlpSegmentSpec[] = [
  {
    id: 1,
    key: 'seg1_garcia_diego_start',
    streetName: 'GARCÍA DIEGO',
    label: 'Inicio de pista (IMAGEN 01)',
    startFrac: 0.0,
    endFrac: 0.135,
    detailed: true,
  },
  {
    id: 2,
    key: 'seg2_curva1_leona',
    streetName: 'GARCÍA DIEGO • LEONA VICARIO',
    label: 'Primera curva (IMAGEN 02)',
    startFrac: 0.135,
    endFrac: 0.215,
    detailed: true,
  },
  {
    id: 3,
    key: 'seg3_leona_inicio',
    streetName: 'LEONA VICARIO',
    label: 'Recta, inicia la cuadra (IMAGEN 03)',
    startFrac: 0.215,
    endFrac: 0.325,
    detailed: true,
  },
  {
    id: 4,
    key: 'seg4_leona_mitad',
    streetName: 'LEONA VICARIO GP',
    label: 'Mitad de cuadra (IMAGEN 04)',
    startFrac: 0.325,
    endFrac: 0.435,
    detailed: true,
  },
  {
    id: 5,
    key: 'seg5_curva_ignacio',
    streetName: 'LEONA VICARIO • IGNACIO MARTÍNEZ',
    label: 'Curva norte (IMAGEN 05)',
    startFrac: 0.435,
    endFrac: 0.525,
    detailed: true,
  },
  {
    id: 6,
    key: 'seg6_ignacio_interseccion',
    streetName: 'IGNACIO MARTÍNEZ',
    label: 'Cruce peatonal y ALTO (IMAGEN 06)',
    startFrac: 0.525,
    endFrac: 0.64,
    detailed: true,
  },
  {
    id: 7,
    key: 'seg7_ignacio_mora',
    streetName: 'IGNACIO MORA GP',
    label: 'Bugambilia y casa moderna (IMAGEN 07)',
    startFrac: 0.64,
    endFrac: 0.745,
    detailed: true,
  },
  {
    id: 8,
    key: 'seg8_albino_tomasa',
    streetName: 'ALBINO GARCÍA • TOMASA',
    label: 'Edificio ladrillo y público (IMAGEN 08)',
    startFrac: 0.745,
    endFrac: 0.85,
    detailed: true,
  },
  {
    id: 9,
    key: 'seg9_tomasa_estevez',
    streetName: 'TOMASA ESTÉVEZ GP',
    label: 'Portones azules y autobús (IMAGEN 09)',
    startFrac: 0.85,
    endFrac: 0.945,
    detailed: true,
  },
  {
    id: 10,
    key: 'seg10_curva_final',
    streetName: 'TOMASA ESTÉVEZ • GARCÍA DIEGO',
    label: 'Última curva hacia meta (IMAGEN 10)',
    startFrac: 0.945,
    endFrac: 1.0,
    detailed: true,
  },
];

export const SLP_WORLD_WIDTH = 3600;
export const SLP_WORLD_HEIGHT = 2700;
export const SLP_SAMPLES_PER_SEG = 10;
/** Index 11 sits on the straightaway of García Diego heading West, leaving full straight room for the 8-kart grid behind it. */
export const SLP_START_INDEX = 11;

/**
 * Clockwise closed-loop control points matching mapa_maestro.jpg:
 * - Bottom: García Diego heading WEST (start/finish straight)
 * - West: Leona Vicario heading NORTH (long straight)
 * - Top: Ignacio Martínez / Prol. heading EAST-SOUTHEAST (angled top street)
 * - East: Tomasa Estévez heading SOUTH
 */
export const SLP_CONTROL_POINTS: Array<[number, number]> = [
  // Seg 1: García Diego (heading WEST)
  [2340, 2245], // 0: Exit of Curve 10 onto García Diego (behind starting grid)
  [2060, 2258], // 1: SALIDA / Start-Finish line (IMAGEN 01)
  [1720, 2272], // 2: Mid García Diego straight (warehouse, truck, white building, stone wall)
  [1360, 2286], // 3: Approaching Curve 1 (Leona Vicario)

  // Seg 2: Primera curva (IMAGEN 02) turning NORTH onto Leona Vicario
  [1120, 2250], // 4: Curve 1 entry/apex
  [1040, 2060], // 5: Curve 1 exit heading North onto Leona Vicario

  // Seg 3: Recta, inicia la cuadra (IMAGEN 03) — Leona Vicario heading NORTH
  [1025, 1740], // 6: Lower Leona Vicario straight
  [1010, 1410], // 7: Approaching Galerías de la Rosa

  // Seg 4: Mitad de cuadra (IMAGEN 04) — Leona Vicario heading NORTH
  [995, 1060],  // 8: Upper Leona Vicario straight
  [985, 720],   // 9: Approaching Curve 5

  // Seg 5: Curva norte (IMAGEN 05) turning EAST-SOUTHEAST onto Ignacio Martínez
  [1045, 480],  // 10: Top-left curve apex
  [1240, 425],  // 11: Entering Ignacio Martínez intersection

  // Seg 6: Intersección & Prol. (IMAGEN 06) heading EAST-SOUTHEAST
  [1580, 515],  // 12: Mid Ignacio Martínez (sloping ESE)
  [1920, 610],  // 13: Prol. heading ESE

  // Seg 7: Curva noreste (IMAGEN 06/07) turning SOUTH onto east street
  [2260, 715],  // 14: Entering east curve
  [2470, 860],  // 15: Apex turning South onto east street
  [2530, 1080], // 16: Exit onto east street heading South

  // Seg 8: Recta, inicio de cuadra (IMAGEN 08) — East street heading SOUTH
  [2545, 1400], // 17: Mid-upper east straight

  // Seg 9: Final de cuadra (IMAGEN 09) — East street heading SOUTH
  [2560, 1740], // 18: Mid-lower east straight
  [2565, 2040], // 19: Approaching final curve

  // Seg 10: Última curva (IMAGEN 10) turning WEST back onto García Diego
  [2500, 2215], // 20: Final curve apex turning West onto García Diego
];

export function getSlpStreetName(progress: number): string {
  const p = ((progress % 1) + 1) % 1;
  for (const seg of SLP_SEGMENTS) {
    if (p >= seg.startFrac && p < seg.endFrac) {
      return seg.streetName;
    }
  }
  return 'GARCÍA DIEGO';
}

/**
 * Helper to place a point relative to a track index, lateral side (-1 left, +1 right),
 * lateral distance from centerline, and optional forward offset along tangent.
 */
function offsetFromTrack(
  track: CircuitTrack,
  idx: number,
  side: -1 | 1,
  dist: number,
  along = 0
): { x: number; y: number } {
  const n = track.points.length;
  const pt = track.points[((idx % n) + n) % n];
  return {
    x: pt.x + pt.nx * side * dist + pt.tx * along,
    y: pt.y + pt.ny * side * dist + pt.ty * along,
  };
}

function addPoleSequence(
  track: CircuitTrack,
  poleDeltas: Array<{ d: number; side: -1 | 1 }>,
  crossCables = true
): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  const polePositions: Array<{ x: number; y: number; side: -1 | 1; d: number }> = [];
  for (const ps of poleDeltas) {
    const pos = offsetFromTrack(track, at(ps.d), ps.side, hw + CURB_WIDTH + 30);
    polePositions.push({ x: pos.x, y: pos.y, side: ps.side, d: ps.d });
    track.urbanProps.push({
      x: pos.x,
      y: pos.y,
      scale: 1.0,
      kind: 'seg1_utility_pole',
      flipX: ps.side > 0,
    });
  }

  const addPowerLinePair = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const spans: PowerLineSpan[] = [
      { x0: a.x, y0: a.y, x1: b.x, y1: b.y, z: 124, sag: 8 },
      { x0: a.x, y0: a.y, x1: b.x, y1: b.y, z: 116, sag: 11 },
    ];
    track.powerLines.push(...spans);
  };

  for (let i = 0; i < polePositions.length - 1; i++) {
    if (crossCables) {
      addPowerLinePair(polePositions[i], polePositions[i + 1]);
    }
    if (i + 2 < polePositions.length && polePositions[i].side === polePositions[i + 2].side) {
      track.powerLines.push({
        x0: polePositions[i].x,
        y0: polePositions[i].y,
        x1: polePositions[i + 2].x,
        y1: polePositions[i + 2].y,
        z: 122,
        sag: 7,
      });
    }
  }
}

/**
 * Segment 1 (García Diego Start/Finish — IMAGEN 01):
 * Continuous 3D walls handle the warehouse fence, white commercial building, and stone/balcony houses.
 * Here we place the sidewalk landmarks right in front of the walls: parked white cargo truck on left,
 * overhanging shade trees & bushes on right, and utility poles with overhead power lines.
 */
function populateSegment1GarciaDiego(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Parked white cargo truck sitting by the warehouse gate on the left sidewalk (IMAGEN 01)
  {
    const pos = offsetFromTrack(track, at(2), -1, hw + CURB_WIDTH + 30);
    track.urbanProps.push({
      x: pos.x,
      y: pos.y,
      scale: 0.78,
      kind: 'seg1_white_truck',
      flipX: false,
    });
  }

  // Overhanging lush green shade trees & bushes along the right stone wall sidewalk
  // (Placed past the '130' garage facade so the start-line house & stone wall match IMAGEN 01 unobstructed)
  const rightTreeSpecs: Array<{ d: number; dist: number; scale: number; variant: 'rich' | 'classic' }> = [
    { d: 4, dist: hw + CURB_WIDTH + 34, scale: 0.5, variant: 'rich' },
    { d: 11, dist: hw + CURB_WIDTH + 34, scale: 0.56, variant: 'rich' },
    { d: 18, dist: hw + CURB_WIDTH + 34, scale: 0.48, variant: 'rich' },
    { d: 25, dist: hw + CURB_WIDTH + 32, scale: 0.42, variant: 'classic' },
  ];
  for (const ts of rightTreeSpecs) {
    const pos = offsetFromTrack(track, at(ts.d), 1, ts.dist);
    track.trees.push({
      x: pos.x,
      y: pos.y,
      scale: ts.scale,
      rotation: 0,
      variant: ts.variant,
    });
  }

  for (const d of [6, 15]) {
    const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 32);
    track.bushes.push({ x: pos.x, y: pos.y, scale: 0.3 });
  }

  addPoleSequence(track, [
    { d: -4, side: -1 },
    { d: 3, side: 1 },
    { d: 10, side: -1 },
    { d: 17, side: 1 },
    { d: 24, side: -1 },
  ]);
}

/**
 * Segment 2 (Primera curva onto Leona Vicario — IMAGEN 02):
 * Continuous 3D walls render the white fence + commercial shop + peach 2-story corner building on the left/outer
 * and the stone mural wall with terracotta tile roof on the right/inner.
 * Sidewalk props: parked white sedan & dark car on left, lush corner tree & wooden pole on right.
 */
function populateSegment2CurvaLeona(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Parked white/silver sedan & dark car along the left white fence / commercial shop
  {
    const p1 = offsetFromTrack(track, at(30), -1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({ x: p1.x, y: p1.y, scale: 1.0, kind: 'car_sedan', flipX: false });
    const p2 = offsetFromTrack(track, at(36), -1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({ x: p2.x, y: p2.y, scale: 0.96, kind: 'car_dark_van', flipX: false });
  }

  // Lush overhanging green tree right at the inside right corner next to the stone mural wall
  {
    const tPos = offsetFromTrack(track, at(35), 1, hw + CURB_WIDTH + 30);
    track.trees.push({ x: tPos.x, y: tPos.y, scale: 0.56, rotation: 0, variant: 'rich' });
    const bPos = offsetFromTrack(track, at(38), 1, hw + CURB_WIDTH + 28);
    track.bushes.push({ x: bPos.x, y: bPos.y, scale: 0.34 });
  }

  // Utility poles spanning the intersection
  addPoleSequence(track, [
    { d: 31, side: 1 },
    { d: 37, side: -1 },
    { d: 42, side: 1 },
  ]);
}

/**
 * Segment 3 (Leona Vicario straight — IMAGEN 03):
 * Continuous 3D walls render the ochre/yellow 2-story house on the left and stone/stucco walls on the right.
 * Sidewalk props: iconic white "FLAUTAS ENCHILADAS" food cart on left, dense overhanging green trees
 * and parked red SUV + dark SUV along the right curb.
 */
function populateSegment3LeonaRecta(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Iconic white "FLAUTAS ENCHILADAS" street food cart on the left sidewalk
  {
    const cartPos = offsetFromTrack(track, at(49), -1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({
      x: cartPos.x,
      y: cartPos.y,
      scale: 1.05,
      kind: 'seg3_food_cart',
      flipX: false,
    });
  }

  // Trimmed sidewalk trees further down the left side
  for (const d of [58, 64]) {
    const pos = offsetFromTrack(track, at(d), -1, hw + CURB_WIDTH + 32);
    track.trees.push({ x: pos.x, y: pos.y, scale: 0.42, rotation: 0, variant: 'classic' });
  }

  // Right side: parked red SUV + dark SUV/van right along the curb under dense overhanging green trees
  {
    const redSuvPos = offsetFromTrack(track, at(48), 1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({ x: redSuvPos.x, y: redSuvPos.y, scale: 1.04, kind: 'car_red_suv', flipX: true });
    const darkSuvPos = offsetFromTrack(track, at(54), 1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({ x: darkSuvPos.x, y: darkSuvPos.y, scale: 1.0, kind: 'car_dark_van', flipX: true });
  }

  for (const d of [46, 51, 56, 61, 66]) {
    const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 34);
    track.trees.push({ x: pos.x, y: pos.y, scale: 0.56, rotation: 0, variant: 'rich' });
  }

  addPoleSequence(track, [
    { d: 47, side: -1 },
    { d: 55, side: 1 },
    { d: 63, side: -1 },
  ]);
}

/**
 * Segment 4 (Leona Vicario GP mid-block — IMAGEN 04):
 * Continuous 3D walls render the pink/beige house + stone wall on the left and tall 2-story
 * orange/cream & beige buildings with wrought-iron garage gates on the right.
 * Sidewalk props: row of trimmed green trees & parked red beetle car on left, corner tree on right.
 */
function populateSegment4LeonaMitad(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Row of neatly trimmed green trees along the left pink house & stone wall
  for (const d of [69, 73, 79, 85]) {
    const pos = offsetFromTrack(track, at(d), -1, hw + CURB_WIDTH + 32);
    track.trees.push({ x: pos.x, y: pos.y, scale: 0.45, rotation: 0, variant: 'classic' });
  }

  // Iconic parked red beetle car on the left curb + silver sedan further up
  {
    const beetlePos = offsetFromTrack(track, at(76), -1, hw + CURB_WIDTH + 23);
    track.urbanProps.push({
      x: beetlePos.x,
      y: beetlePos.y,
      scale: 0.98,
      kind: 'car_red_beetle',
      flipX: false,
    });
    const sedanPos = offsetFromTrack(track, at(84), -1, hw + CURB_WIDTH + 23);
    track.urbanProps.push({
      x: sedanPos.x,
      y: sedanPos.y,
      scale: 0.95,
      kind: 'car_sedan',
      flipX: false,
    });
  }

  // Right sidewalk: lush green tree at the ironwork garage corner
  {
    const rTree = offsetFromTrack(track, at(71), 1, hw + CURB_WIDTH + 32);
    track.trees.push({ x: rTree.x, y: rTree.y, scale: 0.52, rotation: 0, variant: 'rich' });
    const rBush = offsetFromTrack(track, at(78), 1, hw + CURB_WIDTH + 30);
    track.bushes.push({ x: rBush.x, y: rBush.y, scale: 0.3 });
  }

  addPoleSequence(track, [
    { d: 72, side: -1 },
    { d: 80, side: 1 },
    { d: 88, side: -1 },
  ]);
}

/**
 * Segment 5 (Leona Vicario north corner onto Ignacio Martínez — IMAGEN 05):
 * Continuous 3D walls render the high white perimeter wall + coral/cream corner houses on the left,
 * and the vivid magenta/pink 2-story building behind the green chain-link fence on the right.
 * Sidewalk props: parked blue Mini Cooper, sedan, and red "ALTO" stop sign on left;
 * parked dark minivan, silver sedan, and lush green trees on right.
 */
function populateSegment5CurvaNorte(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Left side: parked blue Mini Cooper + sedan + iconic red ALTO stop sign at the corner
  {
    const miniPos = offsetFromTrack(track, at(92), -1, hw + CURB_WIDTH + 23);
    track.urbanProps.push({
      x: miniPos.x,
      y: miniPos.y,
      scale: 0.96,
      kind: 'car_blue_mini',
      flipX: false,
    });
    const carPos = offsetFromTrack(track, at(97), -1, hw + CURB_WIDTH + 23);
    track.urbanProps.push({
      x: carPos.x,
      y: carPos.y,
      scale: 0.96,
      kind: 'car_sedan',
      flipX: false,
    });
    const altoPos = offsetFromTrack(track, at(101), -1, hw + CURB_WIDTH + 20);
    track.urbanProps.push({
      x: altoPos.x,
      y: altoPos.y,
      scale: 1.0,
      kind: 'alto_sign',
      flipX: false,
    });
  }

  // Right side: parked dark minivan + silver sedan + lush bright green trees along the chain-link fence
  {
    const vanPos = offsetFromTrack(track, at(91), 1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({
      x: vanPos.x,
      y: vanPos.y,
      scale: 1.02,
      kind: 'car_dark_van',
      flipX: true,
    });
    const silverPos = offsetFromTrack(track, at(98), 1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({
      x: silverPos.x,
      y: silverPos.y,
      scale: 0.98,
      kind: 'car_sedan',
      flipX: true,
    });
  }

  for (const d of [94, 100, 105]) {
    const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 32);
    track.trees.push({ x: pos.x, y: pos.y, scale: 0.5, rotation: 0, variant: 'rich' });
  }

  addPoleSequence(track, [
    { d: 93, side: -1 },
    { d: 102, side: 1 },
  ]);
}

/**
 * Segment 6 (Ignacio Martínez — Yellow crosswalk, ALTO sign on right, red/white 2-story brick-trimmed
 * building on right, parked silver hatchback on left under a large tree).
 */
function populateSegment6IgnacioMartinez(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // ALTO stop sign right beside the yellow pedestrian crosswalk on the right sidewalk
  {
    const altoPos = offsetFromTrack(track, at(115), 1, hw + CURB_WIDTH + 20);
    track.urbanProps.push({
      x: altoPos.x,
      y: altoPos.y,
      scale: 1.0,
      kind: 'alto_sign',
      flipX: false,
    });
  }

  // Parked silver hatchback on the left curb beneath a large overhanging shade tree
  {
    const hatchPos = offsetFromTrack(track, at(118), -1, hw + CURB_WIDTH + 23);
    track.urbanProps.push({
      x: hatchPos.x,
      y: hatchPos.y,
      scale: 0.96,
      kind: 'car_sedan',
      flipX: false,
    });
    const bigTreePos = offsetFromTrack(track, at(117), -1, hw + CURB_WIDTH + 34);
    track.trees.push({ x: bigTreePos.x, y: bigTreePos.y, scale: 0.62, rotation: 0, variant: 'rich' });
  }

  // Additional sidewalk shade tree further along Segment 6
  {
    const tPos = offsetFromTrack(track, at(127), 1, hw + CURB_WIDTH + 34);
    track.trees.push({ x: tPos.x, y: tPos.y, scale: 0.48, rotation: 0, variant: 'classic' });
  }

  addPoleSequence(track, [
    { d: 111, side: -1 },
    { d: 121, side: 1 },
    { d: 130, side: -1 },
  ]);
}

/**
 * Segment 7 (Ignacio Mora GP — Red-brown bougainvillea wall & large tree + yellow/cream house on left;
 * white modern 2-story house with dark horizontal gate and manicured bushes on right).
 */
function populateSegment7IgnacioMora(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Large overhanging shade tree beside the red-brown bougainvillea wall on the left
  for (const d of [137, 146]) {
    const pos = offsetFromTrack(track, at(d), -1, hw + CURB_WIDTH + 34);
    track.trees.push({ x: pos.x, y: pos.y, scale: d === 137 ? 0.6 : 0.5, rotation: 0, variant: 'rich' });
  }

  // Manicured rounded bushes fronting the white modern 2-story house on the right
  for (const d of [139, 145, 151]) {
    const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 28);
    track.bushes.push({ x: pos.x, y: pos.y, scale: 0.34 });
  }

  addPoleSequence(track, [
    { d: 138, side: 1 },
    { d: 148, side: -1 },
  ]);
}

/**
 * Segment 8 (Albino García / Tomasa GP — Red brick apartment building with parked white SUV on left,
 * salmon/pink corner house on center-left, cheering spectators + stone wall on right).
 */
function populateSegment8AlbinoTomasa(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Parked white SUV on the left curb in front of the red brick apartment building
  {
    const suvPos = offsetFromTrack(track, at(161), -1, hw + CURB_WIDTH + 24);
    track.urbanProps.push({
      x: suvPos.x,
      y: suvPos.y,
      scale: 1.02,
      kind: 'car_white_suv',
      flipX: false,
    });
  }

  // Subtle corner tree framing the salmon/pink house & cheering stone wall
  {
    const tPos = offsetFromTrack(track, at(172), -1, hw + CURB_WIDTH + 34);
    track.trees.push({ x: tPos.x, y: tPos.y, scale: 0.46, rotation: 0, variant: 'classic' });
  }

  addPoleSequence(track, [
    { d: 158, side: 1 },
    { d: 168, side: -1 },
    { d: 176, side: 1 },
  ]);
}

/**
 * Segments 9–10 (Tomasa Estévez GP — White walls with metal/blue gates & parked white hatchback on left,
 * yellow school bus ahead in the distance, white/green-trimmed houses with metal gates on right
 * leading back toward the start/finish line).
 */
function populateSegments9To10TomasaEstevez(track: CircuitTrack): void {
  const hw = track.roadHalfWidth;
  const n = track.points.length;
  const sIdx = track.startIndex;
  const at = (delta: number) => ((sIdx + delta) % n + n) % n;

  // Parked white hatchback along the left white walls & blue gates
  {
    const hatchPos = offsetFromTrack(track, at(182), -1, hw + CURB_WIDTH + 23);
    track.urbanProps.push({
      x: hatchPos.x,
      y: hatchPos.y,
      scale: 0.96,
      kind: 'car_sedan',
      flipX: false,
    });
  }

  // Iconic yellow school bus ahead in the distance along the curb before the final corner
  {
    const busPos = offsetFromTrack(track, at(191), 1, hw + CURB_WIDTH + 26);
    track.urbanProps.push({
      x: busPos.x,
      y: busPos.y,
      scale: 1.04,
      kind: 'school_bus',
      flipX: false,
    });
  }

  // Sidewalk trees flanking the green-trimmed houses into the final turn
  for (const d of [185, 196]) {
    const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 34);
    track.trees.push({ x: pos.x, y: pos.y, scale: 0.48, rotation: 0, variant: 'rich' });
  }

  addPoleSequence(track, [
    { d: 184, side: -1 },
    { d: 193, side: 1 },
  ]);

  // Yellow corner turn signs on outer apexes of Curves 2, 5, 7, and 10
  for (let step = 28; step < n - 8; step += 2) {
    const i = at(step);
    const prev = track.points[(i - 3 + n) % n];
    const curr = track.points[i];
    const next = track.points[(i + 3) % n];
    let dAng = next.angle - prev.angle;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;

    if (Math.abs(dAng) > 0.34 && step % 4 === 0) {
      const outerSide = dAng > 0 ? -1 : 1;
      const sx = curr.x + curr.nx * outerSide * (hw + CURB_WIDTH + 26);
      const sy = curr.y + curr.ny * outerSide * (hw + CURB_WIDTH + 26);
      if (!track.turnSigns.some((s) => Math.hypot(s.x - sx, s.y - sy) < 110)) {
        track.turnSigns.push({ x: sx, y: sy, flipX: dAng < 0 });
      }
    }
  }
}

/**
 * Master entry point called by CircuitTrack for theme === 'urban_slp'.
 */
export function buildSlpUrbanScenery(track: CircuitTrack): void {
  populateSegment1GarciaDiego(track);
  populateSegment2CurvaLeona(track);
  populateSegment3LeonaRecta(track);
  populateSegment4LeonaMitad(track);
  populateSegment5CurvaNorte(track);
  populateSegment6IgnacioMartinez(track);
  populateSegment7IgnacioMora(track);
  populateSegment8AlbinoTomasa(track);
  populateSegments9To10TomasaEstevez(track);
}
