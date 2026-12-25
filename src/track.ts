import type { TrackId } from './types';
import {
  buildSlpUrbanScenery,
  getSlpStreetName,
  SLP_CONTROL_POINTS,
  SLP_SAMPLES_PER_SEG,
  SLP_START_INDEX,
  SLP_WORLD_HEIGHT,
  SLP_WORLD_WIDTH,
} from './slpSegments';

export interface TrackPoint {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  nx: number; // unit normal x (right of direction)
  ny: number; // unit normal y
  angle: number;
  s: number; // cumulative arc length
  halfWidth: number;
  hasGuardrail: boolean;
  isGap: boolean;
}

export interface TrackQuery {
  index: number;
  dist: number;
  signedOffset: number;
  progress: number; // 0..1 along lap
  tangentAngle: number;
  closestX: number;
  closestY: number;
  onRoad: boolean;
  halfWidth: number;
  hasGuardrail: boolean;
  isGap: boolean;
}

export interface BoostPad {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  angle: number;
  halfLen: number;
  halfWidth: number;
  trackIndex: number;
  latOffset: number;
  mega?: boolean;
}

export interface JumpRamp {
  x: number;
  y: number;
  tx: number;
  ty: number;
  nx: number;
  ny: number;
  angle: number;
  halfLen: number;
  halfWidth: number;
  launchVz: number;
  boostSpeed: number;
  trackIndex: number;
  latOffset: number;
  isMega?: boolean;
}

export interface CosmicHazardSpec {
  kind: 'orbit_star' | 'energy_gate' | 'meteor_crystal';
  trackIndex: number;
  baseLat: number;
  ampLat: number;
  speed: number;
  phase: number;
  radius: number;
  heightZ: number;
}

export interface PanchisSpawn {
  postX: number;
  postY: number;
  trackIndex: number;
  side: -1 | 1;
  chainMaxLen: number;
}

export interface TreeProp {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  variant: 'classic' | 'rich';
}

export interface BushProp {
  x: number;
  y: number;
  scale: number;
}

export interface GrandstandProp {
  x: number;
  y: number;
  scale: number;
}

export interface ChevronProp {
  x: number;
  y: number;
  flipX: boolean;
}

export interface BarrierProp {
  x: number;
  y: number;
}

export type UrbanPropKind =
  | 'house_a'
  | 'house_b'
  | 'streetlight'
  | 'seg1_fence_warehouse'
  | 'seg1_white_truck'
  | 'seg1_white_building'
  | 'seg1_stone_house'
  | 'seg1_utility_pole'
  | 'seg3_food_cart'
  | 'car_red_suv'
  | 'car_red_beetle'
  | 'car_blue_mini'
  | 'car_sedan'
  | 'car_dark_van'
  | 'car_white_suv'
  | 'school_bus'
  | 'alto_sign';

export interface UrbanProp {
  x: number;
  y: number;
  scale: number;
  kind: UrbanPropKind;
  flipX?: boolean;
}

export interface PowerLineSpan {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z: number;
  sag: number;
}

export interface CosmicProp {
  x: number;
  y: number;
  scale: number;
  kind: 'star_pillar' | 'cosmic_crystal';
}

export interface FactoryProp {
  x: number;
  y: number;
  scale: number;
  kind: 'vat' | 'conveyor' | 'sacks';
  flipX?: boolean;
}

export interface TianguisProp {
  x: number;
  y: number;
  scale: number;
  kind: 'books' | 'fruit' | 'clothes' | 'tires';
  flipX?: boolean;
}

export interface TiendaProp {
  x: number;
  y: number;
  scale: number;
  kind: 'display_case' | 'shelf' | 'counter' | 'fountain' | 'dispenser' | 'cone' | 'candy';
  flipX?: boolean;
}

export interface TiendaPuddleSpawn {
  x: number;
  y: number;
  radius: number;
}

export interface PapelPicadoBanner {
  index: number;
}

export interface RainbowArch {
  index: number;
  color: number;
}

export interface RoadsideLampProp {
  x: number;
  y: number;
  side: number;
}

export interface ItemBoxSpawn {
  x: number;
  y: number;
  angle: number;
}

export const WORLD_WIDTH = 3400;
export const WORLD_HEIGHT = 2500;
export const ROAD_HALF_WIDTH = 126;
export const CURB_WIDTH = 18;
export const TOTAL_LAPS = 3;

// Classic Green Circuit control points (clockwise loop, starting on bottom straight heading right)
const PRADERA_CONTROL_POINTS: Array<[number, number]> = [
  [1150, 2020],
  [1850, 2020],
  [2580, 1980],
  [2920, 1620],
  [2840, 1120],
  [2520, 720],
  [2020, 520],
  [1580, 680],
  [1240, 960],
  [840, 740],
  [480, 960],
  [540, 1520],
  [760, 1920],
];

// Autopista Arcoíris — Extreme cosmic space highway (9600x7200 world) with tight S-chicanes,
// narrow no-guardrail bridges, mega chasm jumps, boost chains, and orbiting space hazards
const ARCOIRIS_CONTROL_POINTS: Array<[number, number]> = [
  [2300, 6120], // 0: Start/finish straight start (heading East)
  [4600, 6120], // 1: Start/finish straight mid (Boost chain!)
  [7050, 6080], // 2: High-speed straight into SE bend
  [8520, 5580], // 3: Sweeping SE turn
  [8680, 4420], // 4: East climb (Chasm Jump #1!)
  [7560, 3820], // 5: Tight inward chicane apex (no guardrail!)
  [8580, 2940], // 6: Sharp outward snap-back S-bend (no guardrail!)
  [7720, 1780], // 7: NE cosmic hairpin
  [6180, 1520], // 8: North-east straight (Chasm Jump #2!)
  [4920, 2520], // 9: Deep cosmic V-dip apex (meteor & barrier gauntlet)
  [3720, 1340], // 10: North-west crest
  [2160, 1280], // 11: Northern high-speed straight
  [1120, 2060], // 12: Tight NW hairpin
  [1180, 3440], // 13: West descent (narrow no-guardrail bridge!)
  [2140, 4240], // 14: Sharp west S-bend apex
  [1120, 5240], // 15: Final cosmic turn (Chasm Jump #3 onto home straight!)
];

// Fábrica Constanzo — Distinct chocolate factory circuit with sweeping cocoa-canal bends,
// mixing-vat hairpin, conveyor S-curve, and grand factory straightaway
const CONSTANZO_CONTROL_POINTS: Array<[number, number]> = [
  [820, 2120],  // Grand Fábrica Constanzo start/finish straight (heading East)
  [1720, 2120], // Main conveyor straightaway
  [2540, 2060], // East cocoa-vat sweeper entry
  [2980, 1660], // Wide SE chocolate river curve
  [2880, 1080], // East boiler climb
  [2420, 740],  // NE caramel hairpin entry
  [1960, 1060], // Inner mixing-hall chicane dip
  [1520, 620],  // Northern cocoa-roaster straight
  [920, 480],   // NW chocolate canal bend
  [500, 820],   // West wrapping-line descent
  [660, 1340],  // Mid-west S-curve
  [460, 1780],  // Final wafer bend onto home straight
];

// Tienda Constanzo — Indoor chocolate & candy store circuit winding between glass display cases,
// wooden candy shelves, "ORDENE AQUÍ" counters, and a central chocolate fountain chicane
const TIENDA_CONSTANZO_CONTROL_POINTS: Array<[number, number]> = [
  [920, 2040],  // Recta principal del mostrador (heading East)
  [1720, 2040], // Pasillo de vitrinas de chocolate
  [2520, 1980], // Curva de la caja "ORDENE AQUÍ"
  [2900, 1620], // Pasillo oriente de estantes y frascos
  [2860, 1040], // Curva de los dispensadores de chicles
  [2520, 580],  // Esquina de la puerta "FÁBRICA"
  [1980, 540],  // Recta norte de dulces clásicos
  [1620, 940],  // Chicana de la fuente de chocolate
  [1200, 540],  // Curva norponiente de vitrinas
  [640, 680],   // Esquina de bolsas rojas Constanzo
  [480, 1200],  // Pasillo poniente de estantes
  [700, 1680],  // Curva final de conos naranjas
  [600, 1960],  // Salida hacia la línea de meta
];

// Tianguis Los Fierreros (SLP) — Iconic market boulevard running between twin parallel railroad tracks
// Features long straight market corridors for book stalls, sweeping rail-yard curves, and a lively S-bend
const FIERREROS_CONTROL_POINTS: Array<[number, number]> = [
  [940, 2080],  // Recta principal del Tianguis Los Fierreros (heading East)
  [1780, 2080], // Corredor de puestos de libros y lonas
  [2580, 2040], // Curva de las vías del tren
  [2920, 1680], // Recta oriente junto a las vías
  [2900, 1080], // Curva del patio ferroviario
  [2540, 580],  // Recta norte de antojitos y frutas
  [1840, 520],  // Pasillo central de libreros
  [1240, 820],  // Chicana del tianguis
  [780, 560],   // Curva norponiente
  [480, 960],   // Recta poniente de curiosidades
  [520, 1620],  // Curva de las llantas pintadas
  [660, 1980],  // Salida a la recta de meta
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export class CircuitTrack {
  public readonly id: TrackId;
  public readonly theme:
    | 'meadow'
    | 'urban_slp'
    | 'cosmic_arcoiris'
    | 'chocolate_constanzo'
    | 'tienda_constanzo'
    | 'tianguis_fierreros';
  public readonly worldWidth: number;
  public readonly worldHeight: number;
  public readonly roadHalfWidth: number;
  public readonly points: TrackPoint[] = [];
  public readonly totalLength: number = 0;
  public readonly startIndex: number = 6;
  public readonly trees: TreeProp[] = [];
  public readonly bushes: BushProp[] = [];
  public readonly grandstands: GrandstandProp[] = [];
  public readonly chevrons: ChevronProp[] = [];
  public readonly barriers: BarrierProp[] = [];
  public readonly roadsideLamps: RoadsideLampProp[] = [];
  public readonly urbanProps: UrbanProp[] = [];
  public readonly powerLines: PowerLineSpan[] = [];
  public readonly turnSigns: ChevronProp[] = [];
  public readonly cosmicProps: CosmicProp[] = [];
  public readonly factoryProps: FactoryProp[] = [];
  public readonly tiendaProps: TiendaProp[] = [];
  public readonly tiendaPuddles: TiendaPuddleSpawn[] = [];
  public readonly tianguisProps: TianguisProp[] = [];
  public readonly papelPicadoBanners: PapelPicadoBanner[] = [];
  public readonly rainbowArches: RainbowArch[] = [];
  public readonly itemBoxSpawns: ItemBoxSpawn[] = [];
  public readonly boostPads: BoostPad[] = [];
  public readonly jumpRamps: JumpRamp[] = [];
  public readonly cosmicHazards: CosmicHazardSpec[] = [];
  public readonly panchisSpawns: PanchisSpawn[] = [];
  public readonly minX: number;
  public readonly maxX: number;
  public readonly minY: number;
  public readonly maxY: number;

  constructor(trackId: TrackId = 'pradera') {
    this.id = trackId;
    this.theme =
      trackId === 'slp_angeles'
        ? 'urban_slp'
        : trackId === 'arcoiris'
        ? 'cosmic_arcoiris'
        : trackId === 'constanzo'
        ? 'chocolate_constanzo'
        : trackId === 'tienda_constanzo'
        ? 'tienda_constanzo'
        : trackId === 'fierreros'
        ? 'tianguis_fierreros'
        : 'meadow';

    this.worldWidth =
      trackId === 'arcoiris' ? 9600 : trackId === 'slp_angeles' ? SLP_WORLD_WIDTH : WORLD_WIDTH;
    this.worldHeight =
      trackId === 'arcoiris' ? 7200 : trackId === 'slp_angeles' ? SLP_WORLD_HEIGHT : WORLD_HEIGHT;
    this.roadHalfWidth =
      trackId === 'arcoiris'
        ? 154
        : trackId === 'constanzo'
        ? 148
        : trackId === 'tienda_constanzo'
        ? 138
        : trackId === 'fierreros'
        ? 134
        : ROAD_HALF_WIDTH;
    this.startIndex =
      trackId === 'slp_angeles' ? SLP_START_INDEX : trackId === 'arcoiris' ? 16 : 6;

    const controlPoints =
      trackId === 'slp_angeles'
        ? SLP_CONTROL_POINTS
        : trackId === 'arcoiris'
        ? ARCOIRIS_CONTROL_POINTS
        : trackId === 'constanzo'
        ? CONSTANZO_CONTROL_POINTS
        : trackId === 'tienda_constanzo'
        ? TIENDA_CONSTANZO_CONTROL_POINTS
        : trackId === 'fierreros'
        ? FIERREROS_CONTROL_POINTS
        : PRADERA_CONTROL_POINTS;

    const raw: Array<{ x: number; y: number }> = [];
    const n = controlPoints.length;
    const samplesPerSeg =
      trackId === 'slp_angeles' ? SLP_SAMPLES_PER_SEG : trackId === 'arcoiris' ? 32 : 14;

    for (let i = 0; i < n; i++) {
      const p0 = controlPoints[(i - 1 + n) % n];
      const p1 = controlPoints[i];
      const p2 = controlPoints[(i + 1) % n];
      const p3 = controlPoints[(i + 2) % n];

      for (let j = 0; j < samplesPerSeg; j++) {
        const t = j / samplesPerSeg;
        raw.push({
          x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
          y: catmullRom(p0[1], p1[1], p2[1], p3[1], t),
        });
      }
    }

    let accum = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < raw.length; i++) {
      const prev = raw[(i - 1 + raw.length) % raw.length];
      const curr = raw[i];
      const next = raw[(i + 1) % raw.length];

      if (i > 0) {
        accum += Math.hypot(curr.x - prev.x, curr.y - prev.y);
      }

      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      const nx = -ty;
      const ny = tx;

      minX = Math.min(minX, curr.x);
      maxX = Math.max(maxX, curr.x);
      minY = Math.min(minY, curr.y);
      maxY = Math.max(maxY, curr.y);

      this.points.push({
        x: curr.x,
        y: curr.y,
        tx,
        ty,
        nx,
        ny,
        angle: Math.atan2(ty, tx),
        s: accum,
        halfWidth: this.roadHalfWidth,
        hasGuardrail: true,
        isGap: false,
      });
    }

    if (this.theme === 'cosmic_arcoiris') {
      this.applyArcoirisTrackFeatures();
    }

    const last = raw[raw.length - 1];
    const first = raw[0];
    this.totalLength = accum + Math.hypot(first.x - last.x, first.y - last.y);
    this.minX = minX;
    this.maxX = maxX;
    this.minY = minY;
    this.maxY = maxY;

    this.generateItemBoxes();
    this.generateBoostPads();
    this.generatePanchisSpawns();
    if (this.theme === 'urban_slp') {
      this.generateUrbanScenery();
    } else if (this.theme === 'cosmic_arcoiris') {
      this.generateJumpRamps();
      this.generateCosmicHazards();
      this.generateCosmicScenery();
    } else if (this.theme === 'chocolate_constanzo') {
      this.generateFactoryScenery();
    } else if (this.theme === 'tienda_constanzo') {
      this.generateTiendaScenery();
    } else if (this.theme === 'tianguis_fierreros') {
      this.generateTianguisScenery();
    } else {
      this.generateGrandstands();
      this.generateCornerDetails();
      this.generateTrees();
      this.generateBushes();
    }
  }

  public getStreetName(progress: number): string {
    if (this.theme === 'cosmic_arcoiris') return 'AUTOPISTA ARCOÍRIS';
    if (this.theme === 'chocolate_constanzo') return 'FÁBRICA CONSTANZO';
    if (this.theme === 'tienda_constanzo') {
      if (progress < 0.25 || progress >= 0.88) return 'TIENDA CONSTANZO • MOSTRADOR';
      if (progress < 0.56) return 'PASILLO DE VITRINAS Y DULCES';
      return 'FUENTE DE CHOCOLATE • FÁBRICA';
    }
    if (this.theme === 'tianguis_fierreros') {
      if (progress < 0.25 || progress >= 0.88) return 'LOS FIERREROS • VÍAS DEL TREN';
      if (progress < 0.56) return 'PASILLO DE LIBROS • SLP';
      return 'TIANGUIS LOS FIERREROS';
    }
    if (this.theme !== 'urban_slp') return 'PARQUE TANGAMANGA';
    return getSlpStreetName(progress);
  }

  private applyArcoirisTrackFeatures(): void {
    const n = this.points.length;
    const baseW = this.roadHalfWidth; // 154

    // 1. Narrow no-guardrail sections (relative to startIndex)
    // Section A: Tight East S-chicane ("Filo Estelar") relIdx 146..212
    // Section B: West cosmic bridge ("Puente Cósmico") relIdx 366..430
    const narrowZones = [
      { start: 146, end: 212, minW: 94, taper: 10 },
      { start: 366, end: 430, minW: 98, taper: 10 },
    ];

    for (let rel = 0; rel < n; rel++) {
      const idx = (this.startIndex + rel) % n;
      const pt = this.points[idx];
      let w = baseW;
      let guardrail = true;

      for (const z of narrowZones) {
        if (rel >= z.start && rel <= z.end) {
          const distFromStart = rel - z.start;
          const distFromEnd = z.end - rel;
          const edgeDist = Math.min(distFromStart, distFromEnd);
          const blend = Math.min(1, edgeDist / z.taper);
          const smooth = blend * blend * (3 - 2 * blend);
          w = Math.min(w, baseW + (z.minW - baseW) * smooth);
          if (rel >= z.start + 4 && rel <= z.end - 4) {
            guardrail = false;
          }
        }
      }

      pt.halfWidth = w;
      pt.hasGuardrail = guardrail;
    }

    // 2. Three dramatic space chasm gaps (each 6 points ~280 world units wide)
    // Preceded by boost-pad chains & mega jump ramps!
    const gapZones = [
      { start: 116, end: 121 }, // Chasm #1: East cosmic climb
      { start: 246, end: 251 }, // Chasm #2: North-east launch
      { start: 462, end: 467 }, // Chasm #3: Final sprint mega-leap
    ];

    for (const g of gapZones) {
      for (let rel = g.start; rel <= g.end; rel++) {
        const idx = (this.startIndex + rel) % n;
        const pt = this.points[idx];
        pt.isGap = true;
        pt.hasGuardrail = false;
      }
    }
  }

  private generateItemBoxes(): void {
    const rowFractions =
      this.theme === 'cosmic_arcoiris'
        ? [0.08, 0.19, 0.34, 0.45, 0.58, 0.69, 0.84, 0.96]
        : this.theme === 'chocolate_constanzo'
        ? [0.2, 0.48, 0.78]
        : this.theme === 'tienda_constanzo'
        ? [0.22, 0.50, 0.78]
        : this.theme === 'tianguis_fierreros'
        ? [0.22, 0.50, 0.78]
        : this.theme === 'urban_slp'
        ? [0.26, 0.54, 0.80]
        : [0.24, 0.56, 0.84];
    const n = this.points.length;
    for (const frac of rowFractions) {
      let idx = (this.startIndex + Math.floor(frac * n)) % n;
      // Avoid placing item boxes inside chasm gaps
      let guard = 0;
      while (this.points[idx]?.isGap && guard < 16) {
        idx = (idx + 1) % n;
        guard++;
      }
      const pt = this.points[idx];
      const maxOff = Math.max(36, pt.halfWidth - 36);
      const offsets =
        this.theme === 'cosmic_arcoiris'
          ? pt.halfWidth < 115
            ? [-maxOff * 0.7, 0, maxOff * 0.7]
            : [-96, -32, 32, 96]
          : [-64, 0, 64];
      for (const off of offsets) {
        this.itemBoxSpawns.push({
          x: pt.x + pt.nx * off,
          y: pt.y + pt.ny * off,
          angle: pt.angle,
        });
      }
    }
  }

  private generateBoostPads(): void {
    const n = this.points.length;
    const addPad = (
      relIdx: number,
      latOffset: number,
      halfLen = 52,
      halfWidth = 34,
      mega = false
    ) => {
      const idx = ((this.startIndex + relIdx) % n + n) % n;
      const pt = this.points[idx];
      if (!pt || pt.isGap) return;
      const clampedLat = Math.max(
        -(pt.halfWidth - halfWidth - 8),
        Math.min(pt.halfWidth - halfWidth - 8, latOffset)
      );
      this.boostPads.push({
        x: pt.x + pt.nx * clampedLat,
        y: pt.y + pt.ny * clampedLat,
        tx: pt.tx,
        ty: pt.ty,
        nx: pt.nx,
        ny: pt.ny,
        angle: pt.angle,
        halfLen,
        halfWidth,
        trackIndex: idx,
        latOffset: clampedLat,
        mega,
      });
    };

    if (this.theme === 'cosmic_arcoiris') {
      // Launch straightaway boost chain (sized for 9600x7200 world scale)
      addPad(10, 0, 96, 54, false);
      addPad(26, -54, 92, 48, false);
      addPad(26, 54, 92, 48, false);
      // SE sweeping exit boost
      addPad(76, 38, 92, 48, false);
      // Mega boost chain leading into Chasm Jump #1 (ramp at 114, gap 116..121)
      addPad(100, 0, 104, 58, true);
      addPad(108, 0, 104, 62, true);
      // Risky boost inside narrow no-guardrail S-chicane
      addPad(176, 0, 88, 42, false);
      // Mega boost chain leading into Chasm Jump #2 (ramp at 244, gap 246..251)
      addPad(230, 0, 104, 58, true);
      addPad(238, 0, 104, 62, true);
      // V-dip gauntlet boost before stunt ramp
      addPad(294, 0, 94, 52, false);
      // Northern straightaway staggered boosts
      addPad(332, -52, 92, 48, false);
      addPad(344, 52, 92, 48, false);
      // Narrow no-guardrail West bridge boost
      addPad(398, 0, 88, 42, false);
      // Mega boost chain leading into Chasm Jump #3 (ramp at 460, gap 462..467)
      addPad(446, 0, 104, 58, true);
      addPad(454, 0, 104, 62, true);
      // Final sprint boost toward finish line
      addPad(488, 0, 106, 58, true);
    } else if (this.theme === 'meadow') {
      const specs: Array<{ frac: number; lat: number }> = [
        { frac: 0.08, lat: 0 },
        { frac: 0.30, lat: -36 },
        { frac: 0.51, lat: 34 },
        { frac: 0.72, lat: -32 },
        { frac: 0.90, lat: 0 },
      ];
      for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 48, 32, false);
    } else if (this.theme === 'urban_slp') {
      const specs: Array<{ frac: number; lat: number }> = [
        { frac: 0.09, lat: 0 },
        { frac: 0.32, lat: -34 },
        { frac: 0.58, lat: 34 },
        { frac: 0.76, lat: 0 },
        { frac: 0.91, lat: 0 },
      ];
      for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 50, 32, false);
    } else if (this.theme === 'chocolate_constanzo') {
      const specs: Array<{ frac: number; lat: number }> = [
        { frac: 0.09, lat: 0 },
        { frac: 0.28, lat: 40 },
        { frac: 0.54, lat: -38 },
        { frac: 0.74, lat: 36 },
        { frac: 0.90, lat: 0 },
      ];
      for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 50, 34, false);
    } else if (this.theme === 'tienda_constanzo') {
      const specs: Array<{ frac: number; lat: number }> = [
        { frac: 0.09, lat: 0 },
        { frac: 0.34, lat: -36 },
        { frac: 0.62, lat: 36 },
        { frac: 0.89, lat: 0 },
      ];
      for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 48, 32, false);
    } else if (this.theme === 'tianguis_fierreros') {
      const specs: Array<{ frac: number; lat: number }> = [
        { frac: 0.09, lat: 0 },
        { frac: 0.31, lat: 36 },
        { frac: 0.57, lat: -36 },
        { frac: 0.76, lat: 30 },
        { frac: 0.91, lat: 0 },
      ];
      for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 48, 32, false);
    }
  }

  private generatePanchisSpawns(): void {
    const n = this.points.length;
    const specs: Array<{ frac: number; side: -1 | 1 }> =
      this.theme === 'cosmic_arcoiris'
        ? [{ frac: 0.16, side: 1 }]
        : [{ frac: 0.34, side: 1 }];

    for (const sp of specs) {
      let idx = (this.startIndex + Math.floor(sp.frac * n)) % n;
      let guard = 0;
      while ((this.points[idx]?.isGap || !this.points[idx]?.hasGuardrail) && guard < 20) {
        idx = (idx + 1) % n;
        guard++;
      }
      const pt = this.points[idx];
      if (!pt || pt.isGap) continue;
      const postLat = sp.side * (pt.halfWidth + 8);
      this.panchisSpawns.push({
        postX: pt.x + pt.nx * postLat,
        postY: pt.y + pt.ny * postLat,
        trackIndex: idx,
        side: sp.side,
        chainMaxLen: Math.min(185, pt.halfWidth + 46),
      });
    }
  }

  private generateJumpRamps(): void {
    const n = this.points.length;
    const addRamp = (
      relIdx: number,
      latOffset: number,
      halfLen: number,
      halfWidth: number,
      launchVz: number,
      boostSpeed: number,
      isMega: boolean
    ) => {
      const idx = ((this.startIndex + relIdx) % n + n) % n;
      const pt = this.points[idx];
      if (!pt || pt.isGap) return;
      this.jumpRamps.push({
        x: pt.x + pt.nx * latOffset,
        y: pt.y + pt.ny * latOffset,
        tx: pt.tx,
        ty: pt.ty,
        nx: pt.nx,
        ny: pt.ny,
        angle: pt.angle,
        halfLen,
        halfWidth,
        launchVz,
        boostSpeed,
        trackIndex: idx,
        latOffset,
        isMega,
      });
    };

    // Stunt ramp on the opening straightaway (soar right through an arch!)
    addRamp(44, 0, 54, 72, 162, 65, false);
    // Chasm Jump #1 Mega Ramp (before gap 116..121)
    addRamp(114, 0, 62, 134, 212, 115, true);
    // Chasm Jump #2 Mega Ramp (before gap 246..251)
    addRamp(244, 0, 62, 134, 212, 115, true);
    // Stunt ramp in the Cosmic V-dip (leap over hazards!)
    addRamp(302, 0, 54, 76, 168, 70, false);
    // Chasm Jump #3 Mega Ramp (before gap 462..467)
    addRamp(460, 0, 62, 134, 215, 120, true);
  }

  private generateCosmicHazards(): void {
    const n = this.points.length;
    const addHazard = (
      relIdx: number,
      spec: Omit<CosmicHazardSpec, 'trackIndex'>
    ) => {
      const idx = ((this.startIndex + relIdx) % n + n) % n;
      if (this.points[idx]?.isGap) return;
      this.cosmicHazards.push({ ...spec, trackIndex: idx });
    };

    // 1. Orbiting neon star barriers sweeping side-to-side across the highway
    addHazard(62, { kind: 'orbit_star', baseLat: 0, ampLat: 98, speed: 2.1, phase: 0.0, radius: 34, heightZ: 14 });
    addHazard(92, { kind: 'orbit_star', baseLat: 0, ampLat: 102, speed: 2.4, phase: 2.1, radius: 34, heightZ: 14 });
    addHazard(274, { kind: 'orbit_star', baseLat: 0, ampLat: 104, speed: 2.5, phase: 1.0, radius: 34, heightZ: 14 });
    addHazard(324, { kind: 'orbit_star', baseLat: 0, ampLat: 100, speed: 2.7, phase: 3.4, radius: 34, heightZ: 14 });
    addHazard(406, { kind: 'orbit_star', baseLat: 0, ampLat: 62, speed: 2.2, phase: 0.7, radius: 30, heightZ: 14 });

    // 2. Alternating neon energy laser gates (block left or right half, cycling smoothly)
    addHazard(138, { kind: 'energy_gate', baseLat: 0, ampLat: 0, speed: 1.35, phase: 0.0, radius: 24, heightZ: 18 });
    addHazard(262, { kind: 'energy_gate', baseLat: 0, ampLat: 0, speed: 1.45, phase: 1.6, radius: 24, heightZ: 18 });
    addHazard(354, { kind: 'energy_gate', baseLat: 0, ampLat: 0, speed: 1.5, phase: 3.1, radius: 24, heightZ: 18 });
    addHazard(438, { kind: 'energy_gate', baseLat: 0, ampLat: 0, speed: 1.4, phase: 0.8, radius: 24, heightZ: 18 });

    // 3. On-track meteor crystal hazards placed on tight apexes & V-dip
    addHazard(164, { kind: 'meteor_crystal', baseLat: -42, ampLat: 0, speed: 0, phase: 0, radius: 30, heightZ: 4 });
    addHazard(196, { kind: 'meteor_crystal', baseLat: 42, ampLat: 0, speed: 0, phase: 1.2, radius: 30, heightZ: 4 });
    addHazard(288, { kind: 'meteor_crystal', baseLat: 56, ampLat: 0, speed: 0, phase: 2.4, radius: 32, heightZ: 4 });
    addHazard(314, { kind: 'meteor_crystal', baseLat: -56, ampLat: 0, speed: 0, phase: 0.6, radius: 32, heightZ: 4 });
    addHazard(386, { kind: 'meteor_crystal', baseLat: -36, ampLat: 0, speed: 0, phase: 1.8, radius: 28, heightZ: 4 });
  }

  private generateTiendaScenery(): void {
    const n = this.points.length;
    const hw = this.roadHalfWidth;
    let seed = 551823;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 1. Orange traffic cones along corners just outside the red-and-white racing curbs (inside the store walls)
    for (let i = 0; i < n; i += 2) {
      if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
      const prev = this.points[(i - 3 + n) % n];
      const curr = this.points[i];
      const next = this.points[(i + 3) % n];
      let dAng = next.angle - prev.angle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;

      if (Math.abs(dAng) > 0.22) {
        const outerSide = dAng > 0 ? -1 : 1;
        const cx = curr.x + curr.nx * outerSide * (hw + CURB_WIDTH + 3);
        const cy = curr.y + curr.ny * outerSide * (hw + CURB_WIDTH + 3);
        if (!this.tiendaProps.some((p) => p.kind === 'cone' && Math.hypot(p.x - cx, p.y - cy) < 62)) {
          this.tiendaProps.push({
            x: cx,
            y: cy,
            scale: 0.94 + rand() * 0.14,
            kind: 'cone',
          });
        }
      }
    }

    // 2. Decorative wrapped candies scattered near the track edges & curbs inside the enclosed store
    for (let i = 4; i < n; i += 6) {
      if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
      const pt = this.points[i];
      const side = i % 2 === 0 ? 1 : -1;
      const dist = hw + CURB_WIDTH - 6 + rand() * 14;
      const cx = pt.x + pt.nx * side * dist;
      const cy = pt.y + pt.ny * side * dist;
      if (this.tiendaProps.some((p) => Math.hypot(p.x - cx, p.y - cy) < 34)) continue;
      this.tiendaProps.push({
        x: cx,
        y: cy,
        scale: 0.88 + rand() * 0.25,
        kind: 'candy',
        flipX: rand() > 0.5,
      });
    }

    // 4. Melted chocolate puddles on the track floor (slip/spin-out hazards, offset from center so avoidable)
    const puddleSpecs: Array<{ frac: number; lat: number }> = [
      { frac: 0.12, lat: -52 },
      { frac: 0.29, lat: 56 },
      { frac: 0.41, lat: -48 },
      { frac: 0.57, lat: 46 },
      { frac: 0.69, lat: -54 },
      { frac: 0.84, lat: 52 },
      { frac: 0.92, lat: -46 },
    ];
    for (const spec of puddleSpecs) {
      const idx = (this.startIndex + Math.floor(spec.frac * n)) % n;
      const pt = this.points[idx];
      this.tiendaPuddles.push({
        x: pt.x + pt.nx * spec.lat,
        y: pt.y + pt.ny * spec.lat,
        radius: 34,
      });
    }
  }

  private generateTianguisScenery(): void {
    const n = this.points.length;
    const hw = this.roadHalfWidth;
    // Weighted toward book stalls ("puestos de libros") mixed with fruit/food and clothes stalls
    const stallKinds: Array<'books' | 'fruit' | 'clothes'> = [
      'books',
      'fruit',
      'books',
      'clothes',
      'books',
      'fruit',
      'clothes',
    ];
    let seed = 442911;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 1. Colorful painted tire-stack barriers along curves just outside the painted curb
    for (let i = 0; i < n; i += 3) {
      if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
      const prev = this.points[(i - 3 + n) % n];
      const curr = this.points[i];
      const next = this.points[(i + 3) % n];
      let dAng = next.angle - prev.angle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;

      if (Math.abs(dAng) > 0.28) {
        const outerSide = dAng > 0 ? -1 : 1;
        const tx = curr.x + curr.nx * outerSide * (hw + CURB_WIDTH + 9);
        const ty = curr.y + curr.ny * outerSide * (hw + CURB_WIDTH + 9);
        if (!this.tianguisProps.some((p) => p.kind === 'tires' && Math.hypot(p.x - tx, p.y - ty) < 74)) {
          this.tianguisProps.push({
            x: tx,
            y: ty,
            scale: 0.92 + rand() * 0.16,
            kind: 'tires',
          });
        }
      }
    }

    // 2. Bustling tianguis market stalls lining BOTH sides beyond the twin parallel train tracks
    for (let i = 0; i < n; i += 3) {
      if (Math.abs(i - this.startIndex) < 3 || Math.abs(i - this.startIndex) > n - 3) continue;
      const pt = this.points[i];
      for (const side of [-1, 1]) {
        // Place market canopies cleanly beyond the parallel rail bed (rail bed spans hw+CURB_WIDTH+12..+58)
        const dist = hw + CURB_WIDTH + 96 + rand() * 34;
        const px = pt.x + pt.nx * side * dist;
        const py = pt.y + pt.ny * side * dist;
        if (px < 100 || px > this.worldWidth - 100 || py < 100 || py > this.worldHeight - 100) {
          continue;
        }
        const q = this.query(px, py);
        if (q.dist < hw + CURB_WIDTH + 72) continue;
        if (this.tianguisProps.some((p) => p.kind !== 'tires' && Math.hypot(p.x - px, p.y - py) < 108)) {
          continue;
        }
        const kind = stallKinds[(i + (side > 0 ? 2 : 0)) % stallKinds.length];
        this.tianguisProps.push({
          x: px,
          y: py,
          scale: 0.94 + rand() * 0.18,
          kind,
          flipX: side < 0,
        });
      }
    }

    // 3. Festive overhead papel picado banners strung across the market street
    const bannerFractions = [0.09, 0.21, 0.35, 0.49, 0.63, 0.77, 0.90];
    for (const frac of bannerFractions) {
      const ptIdx = (this.startIndex + Math.floor(frac * n)) % n;
      this.papelPicadoBanners.push({ index: ptIdx });
    }
  }

  private generateFactoryScenery(): void {
    const n = this.points.length;
    const hw = this.roadHalfWidth;
    const kinds: Array<'vat' | 'conveyor' | 'sacks'> = ['vat', 'conveyor', 'sacks'];
    let seed = 272791;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < n; i += 4) {
      if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
      const pt = this.points[i];
      for (const side of [-1, 1]) {
        // Place giant mixing vats, conveyor belts, and cocoa sacks/steam vents outside the melted chocolate canal
        const dist = hw + CURB_WIDTH + (side === 1 ? 105 : 95) + rand() * 55;
        const px = pt.x + pt.nx * side * dist;
        const py = pt.y + pt.ny * side * dist;
        if (px < 120 || px > this.worldWidth - 120 || py < 120 || py > this.worldHeight - 120) {
          continue;
        }
        const q = this.query(px, py);
        if (q.dist < hw + CURB_WIDTH + 68) continue;
        if (this.factoryProps.some((p) => Math.hypot(p.x - px, p.y - py) < 130)) continue;
        const kind = kinds[(i + (side > 0 ? 1 : 0)) % kinds.length];
        this.factoryProps.push({
          x: px,
          y: py,
          scale: 0.92 + rand() * 0.24,
          kind,
          flipX: side < 0,
        });
      }
    }
  }

  private generateCosmicScenery(): void {
    const n = this.points.length;

    // 1. Glowing golden star-topped guardrail pillars ONLY where guardrails exist (skip no-guardrail & chasm gap sections!)
    for (let i = 0; i < n; i += 4) {
      const pt = this.points[i];
      if (!pt.hasGuardrail || pt.isGap) continue;
      for (const side of [-1, 1]) {
        const px = pt.x + pt.nx * side * (pt.halfWidth + CURB_WIDTH + 10);
        const py = pt.y + pt.ny * side * (pt.halfWidth + CURB_WIDTH + 10);
        this.cosmicProps.push({
          x: px,
          y: py,
          scale: 1.0,
          kind: 'star_pillar',
        });
      }
    }

    // 2. Floating neon cosmic prism crystals flanking the space highway
    for (let i = 3; i < n; i += 10) {
      const pt = this.points[i];
      const side = ((i / 10) | 0) % 2 === 0 ? -1 : 1;
      const dist = pt.halfWidth + CURB_WIDTH + 145 + ((i * 29) % 115);
      const cx = pt.x + pt.nx * side * dist;
      const cy = pt.y + pt.ny * side * dist;
      if (cx < 120 || cx > this.worldWidth - 120 || cy < 120 || cy > this.worldHeight - 120) continue;
      if (this.query(cx, cy).dist < this.roadHalfWidth + CURB_WIDTH + 85) continue;
      this.cosmicProps.push({
        x: cx,
        y: cy,
        scale: 0.85 + ((i * 13) % 5) * 0.12,
        kind: 'cosmic_crystal',
      });
    }

    // 3. Glowing neon rainbow rings/arches framing the mega chasm jumps, stunt ramps, and iconic checkpoints
    const archRelIndices = [24, 48, 86, 118, 152, 210, 248, 306, 368, 426, 464, 494];
    const archColors = [0xff4d94, 0x38bdf8, 0xfacc15, 0x4ade80, 0xc084fc, 0xfb923c];
    archRelIndices.forEach((rel, idx) => {
      const ptIdx = (this.startIndex + rel) % n;
      this.rainbowArches.push({
        index: ptIdx,
        color: archColors[idx % archColors.length],
      });
    });
  }

  private generateUrbanScenery(): void {
    buildSlpUrbanScenery(this);
  }

  private generateGrandstands(): void {
    const placements: Array<{ idx: number; side: number; dist: number; scale: number }> = [
      { idx: this.startIndex + 5, side: -1, dist: this.roadHalfWidth + 116, scale: 1.08 },
      { idx: this.startIndex + 12, side: 1, dist: this.roadHalfWidth + 120, scale: 1.04 },
      { idx: Math.floor(this.points.length * 0.28), side: 1, dist: this.roadHalfWidth + 124, scale: 0.98 },
      { idx: Math.floor(this.points.length * 0.48), side: -1, dist: this.roadHalfWidth + 124, scale: 1.0 },
      { idx: Math.floor(this.points.length * 0.72), side: -1, dist: this.roadHalfWidth + 124, scale: 0.96 },
      { idx: Math.floor(this.points.length * 0.88), side: 1, dist: this.roadHalfWidth + 122, scale: 0.98 },
    ];
    for (const p of placements) {
      const pt = this.points[((p.idx % this.points.length) + this.points.length) % this.points.length];
      if (this.isNearTangamangaArch(pt.x, pt.y)) continue;
      this.grandstands.push({
        x: pt.x + pt.nx * p.side * p.dist,
        y: pt.y + pt.ny * p.side * p.dist,
        scale: p.scale,
      });
    }
  }

  private generateCornerDetails(): void {
    const n = this.points.length;
    for (let i = 0; i < n; i += 2) {
      const prev = this.points[(i - 2 + n) % n];
      const curr = this.points[i];
      const next = this.points[(i + 2) % n];
      let dAng = next.angle - prev.angle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;

      const absCurv = Math.abs(dAng);
      if (absCurv > 0.17) {
        const outerSide = dAng > 0 ? -1 : 1;
        const bx = curr.x + curr.nx * outerSide * (this.roadHalfWidth + CURB_WIDTH + 20);
        const by = curr.y + curr.ny * outerSide * (this.roadHalfWidth + CURB_WIDTH + 20);
        if (!this.isNearTangamangaArch(bx, by)) {
          this.barriers.push({ x: bx, y: by });
        }

        if (i % 4 === 0 && absCurv > 0.24) {
          const cx = curr.x + curr.nx * outerSide * (this.roadHalfWidth + CURB_WIDTH + 44);
          const cy = curr.y + curr.ny * outerSide * (this.roadHalfWidth + CURB_WIDTH + 44);
          const nearStand = this.grandstands.some((g) => Math.hypot(g.x - cx, g.y - cy) < 130);
          if (!nearStand && !this.isNearTangamangaArch(cx, cy)) {
            this.chevrons.push({
              x: cx,
              y: cy,
              flipX: dAng < 0,
            });
          }
        }
      }
    }

    // Rhythmic park boulevard lamps flanking Parque Tangamanga for rich 3D speed parallax
    for (let i = 4; i < n; i += 7) {
      const pt = this.points[i];
      for (const side of [-1, 1]) {
        const lx = pt.x + pt.nx * side * (this.roadHalfWidth + CURB_WIDTH + 32);
        const ly = pt.y + pt.ny * side * (this.roadHalfWidth + CURB_WIDTH + 32);
        if (this.isNearTangamangaArch(lx, ly)) continue;
        if (this.query(lx, ly).dist < this.roadHalfWidth + CURB_WIDTH + 22) continue;
        if (this.chevrons.some((c) => Math.hypot(c.x - lx, c.y - ly) < 42)) continue;
        if (this.roadsideLamps.some((l) => Math.hypot(l.x - lx, l.y - ly) < 95)) continue;
        this.roadsideLamps.push({ x: lx, y: ly, side });
      }
    }
  }

  private isNearTangamangaArch(x: number, y: number): boolean {
    if (this.theme !== 'meadow') return false;
    const sf = this.points[this.startIndex];
    if (!sf) return false;
    const dx = x - sf.x;
    const dy = y - sf.y;
    const along = Math.abs(dx * sf.tx + dy * sf.ty);
    const lat = Math.abs(dx * sf.nx + dy * sf.ny);
    return along < 120 && lat < this.roadHalfWidth + 190;
  }

  private generateTrees(): void {
    let seed = 421337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const placed: TreeProp[] = [];
    const n = this.points.length;

    // 1. Lined park boulevard trees flanking BOTH sides of the circuit for vivid 3D perspective depth
    for (let i = 0; i < n; i += 5) {
      const pt = this.points[i];
      for (const side of [-1, 1]) {
        const dist = this.roadHalfWidth + 86 + rand() * 36;
        const x = pt.x + pt.nx * side * dist;
        const y = pt.y + pt.ny * side * dist;
        if (x < 120 || x > this.worldWidth - 120 || y < 120 || y > this.worldHeight - 120) continue;
        if (this.query(x, y).dist < this.roadHalfWidth + 74) continue;
        if (this.isNearTangamangaArch(x, y)) continue;
        if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 145)) continue;
        if (placed.some((t) => Math.hypot(x - t.x, y - t.y) < 105)) continue;

        placed.push({
          x,
          y,
          scale: 0.44 + rand() * 0.2,
          rotation: rand() * Math.PI * 2,
          variant: (i + (side > 0 ? 1 : 0)) % 3 === 0 ? 'classic' : 'rich',
        });
      }
    }

    // 2. Outer meadow woodland groves for layered horizon silhouettes
    for (let attempt = 0; attempt < 260 && placed.length < 118; attempt++) {
      const x = 140 + rand() * (this.worldWidth - 280);
      const y = 140 + rand() * (this.worldHeight - 280);

      const q = this.query(x, y);
      if (q.dist < this.roadHalfWidth + 135) continue;
      if (this.isNearTangamangaArch(x, y)) continue;
      if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 165)) continue;

      let tooClose = false;
      for (const t of placed) {
        if (Math.hypot(x - t.x, y - t.y) < 116) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      placed.push({
        x,
        y,
        scale: 0.42 + rand() * 0.24,
        rotation: rand() * Math.PI * 2,
        variant: rand() < 0.65 ? 'rich' : 'classic',
      });
    }
    this.trees.push(...placed);
  }

  private generateBushes(): void {
    let seed = 987651;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // 1. Lush flowering roadside bushes tucked right beside the track edge
    const n = this.points.length;
    for (let i = 2; i < n; i += 6) {
      const pt = this.points[i];
      const side = (i / 6) % 2 === 0 ? 1 : -1;
      const dist = this.roadHalfWidth + 56 + rand() * 22;
      const x = pt.x + pt.nx * side * dist;
      const y = pt.y + pt.ny * side * dist;
      if (x < 120 || x > this.worldWidth - 120 || y < 120 || y > this.worldHeight - 120) continue;
      if (this.query(x, y).dist < this.roadHalfWidth + 48) continue;
      if (this.isNearTangamangaArch(x, y)) continue;
      if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 120)) continue;
      if (this.trees.some((t) => Math.hypot(x - t.x, y - t.y) < 44)) continue;
      if (this.bushes.some((b) => Math.hypot(x - b.x, y - b.y) < 82)) continue;
      this.bushes.push({
        x,
        y,
        scale: 0.28 + rand() * 0.14,
      });
    }

    // 2. Scattered park meadow shrubs
    for (let attempt = 0; attempt < 180 && this.bushes.length < 64; attempt++) {
      const x = 150 + rand() * (this.worldWidth - 300);
      const y = 150 + rand() * (this.worldHeight - 300);
      const q = this.query(x, y);
      if (q.dist < this.roadHalfWidth + 74 || q.dist > this.roadHalfWidth + 340) continue;
      if (this.isNearTangamangaArch(x, y)) continue;
      if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 130)) continue;
      if (this.trees.some((t) => Math.hypot(x - t.x, y - t.y) < 54)) continue;
      if (this.bushes.some((b) => Math.hypot(x - b.x, y - b.y) < 86)) continue;
      this.bushes.push({
        x,
        y,
        scale: 0.26 + rand() * 0.14,
      });
    }
  }

  public query(x: number, y: number): TrackQuery {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    for (let i = 0; i < this.points.length; i++) {
      const p = this.points[i];
      const dx = x - p.x;
      const dy = y - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    const pt = this.points[bestIdx];
    const dist = Math.sqrt(bestDistSq);
    const dx = x - pt.x;
    const dy = y - pt.y;
    const signedOffset = dx * pt.nx + dy * pt.ny;

    const relIdx = (bestIdx - this.startIndex + this.points.length) % this.points.length;
    const progress = relIdx / this.points.length;

    return {
      index: bestIdx,
      dist,
      signedOffset,
      progress,
      tangentAngle: pt.angle,
      closestX: pt.x,
      closestY: pt.y,
      onRoad: !pt.isGap && dist <= pt.halfWidth + (pt.hasGuardrail ? CURB_WIDTH * 0.65 : 2),
      halfWidth: pt.halfWidth,
      hasGuardrail: pt.hasGuardrail,
      isGap: pt.isGap,
    };
  }

  public findSafeRescuePoint(fromIndex: number): TrackPoint {
    const n = this.points.length;
    let idx = ((fromIndex % n) + n) % n;
    if (this.points[idx]?.isGap) {
      // Step back behind the chasm & give a clean runway before the mega ramp
      let steps = 0;
      while (this.points[idx]?.isGap && steps < 24) {
        idx = (idx - 1 + n) % n;
        steps++;
      }
      idx = (idx - 10 + n) % n;
    }
    return this.points[idx];
  }

  public getPointAtOffset(index: number, lateralOffset: number): { x: number; y: number; angle: number } {
    const wrapped = ((index % this.points.length) + this.points.length) % this.points.length;
    const pt = this.points[wrapped];
    return {
      x: pt.x + pt.nx * lateralOffset,
      y: pt.y + pt.ny * lateralOffset,
      angle: pt.angle,
    };
  }
}
