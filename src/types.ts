export type ItemType =
  | 'tea'
  | 'book'
  | 'chocolate'
  | 'trophy'
  | 'galaxia'
  | 'lightning'
  | 'panchis'
  | 'berry'
  | 'acorn'
  | 'shield'
  | 'mud'
  | null;

export type GameMode = 'solo' | 'local' | 'online';

export type TrackId =
  | 'pradera'
  | 'slp_angeles'
  | 'arcoiris'
  | 'constanzo'
  | 'tienda_constanzo'
  | 'fierreros';

export interface TrackMeta {
  id: TrackId;
  name: string;
  shortName: string;
  subtitle: string;
  theme:
    | 'meadow'
    | 'urban_slp'
    | 'cosmic_arcoiris'
    | 'chocolate_constanzo'
    | 'tienda_constanzo'
    | 'tianguis_fierreros';
  skyKey: string;
}

export const TRACKS: TrackMeta[] = [
  {
    id: 'pradera',
    name: 'Parque Tangamanga',
    shortName: 'PARQUE TANGAMANGA',
    subtitle: 'Circuito clásico entre prados, árboles y curvas amplias',
    theme: 'meadow',
    skyKey: 'sky_horizon',
  },
  {
    id: 'slp_angeles',
    name: 'Circuito García Diego (SLP)',
    shortName: 'CIRCUITO GARCÍA DIEGO',
    subtitle: 'García Diego 130 • Tequisquiapan, San Luis Potosí',
    theme: 'urban_slp',
    skyKey: 'sky_slp_horizon',
  },
  {
    id: 'arcoiris',
    name: 'Autopista Arcoíris',
    shortName: 'AUTOPISTA ARCOÍRIS',
    subtitle: '¡Desafío extremo! Saltos espaciales, aceleradores, curvas sin baranda y barreras estelares',
    theme: 'cosmic_arcoiris',
    skyKey: 'sky_arcoiris_horizon',
  },
  {
    id: 'constanzo',
    name: 'Fábrica Constanzo',
    shortName: 'FÁBRICA CONSTANZO',
    subtitle: 'Ríos de chocolate fundido, calderas de cobre y pistas de cacao',
    theme: 'chocolate_constanzo',
    skyKey: 'sky_constanzo_horizon',
  },
  {
    id: 'tienda_constanzo',
    name: 'Tienda Constanzo',
    shortName: 'TIENDA CONSTANZO',
    subtitle: 'Circuito interior entre vitrinas de dulces, fuente de chocolate y charcos de cacao',
    theme: 'tienda_constanzo',
    skyKey: 'sky_tienda_constanzo_horizon',
  },
  {
    id: 'fierreros',
    name: 'Los Fierreros',
    shortName: 'LOS FIERREROS',
    subtitle: 'Tianguis de SLP entre vías del tren, puestos de libros y papel picado',
    theme: 'tianguis_fierreros',
    skyKey: 'sky_fierreros_horizon',
  },
];

export type CupId = 'willy_yoli' | 'constanzo' | 'polvo_cosmico';

export interface CupMeta {
  id: CupId;
  name: string;
  subtitle: string;
  tracks: TrackId[];
  unlockable?: boolean;
  accentColor: string;
}

export const CUPS: CupMeta[] = [
  {
    id: 'willy_yoli',
    name: 'COPA WILLY Y YOLI',
    subtitle: 'Parque Tangamanga • Circuito García Diego • Los Fierreros',
    tracks: ['pradera', 'slp_angeles', 'fierreros'],
    accentColor: '#facc15',
  },
  {
    id: 'constanzo',
    name: 'COPA CONSTANZO',
    subtitle: 'Fábrica Constanzo • Tienda Constanzo • Parque Tangamanga',
    tracks: ['constanzo', 'tienda_constanzo', 'pradera'],
    accentColor: '#f97316',
  },
  {
    id: 'polvo_cosmico',
    name: 'POLVO CÓSMICO',
    subtitle: 'Los Fierreros • Tienda Constanzo • Autopista Arcoíris (2x)',
    tracks: ['fierreros', 'tienda_constanzo', 'arcoiris'],
    unlockable: true,
    accentColor: '#c084fc',
  },
];

export const STANDARD_CUP_IDS: CupId[] = CUPS.filter((c) => !c.unlockable).map((c) => c.id);

export interface CupProgressData {
  wonCups: CupId[];
  bestPoints: Partial<Record<CupId, number>>;
  polvoCosmicoUnlocked: boolean;
}

export const STORAGE_CUP_PROGRESS_KEY = 'rangel_kart_cup_progress';

export type GamePhase =
  | 'attract'
  | 'main_menu'
  | 'title'
  | 'mode_select'
  | 'track_select'
  | 'online_lobby'
  | 'countdown'
  | 'playing'
  | 'gameover';

export interface RacerAngleSet {
  backKey: string;
  backPath: string;
  back34Key: string;
  back34Path: string;
  sideKey: string;
  sidePath: string;
  front34Key: string;
  front34Path: string;
  frontKey: string;
  frontPath: string;
}

export interface ResolvedPerspective {
  textureKey: string;
  imagePath: string;
  flipX: boolean;
  /** 0=back, 1=back34R, 2=sideR, 3=front34R, 4=front, 5=front34L, 6=sideL, 7=back34L */
  sector: number;
}

export function wrapAngleRad(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Maps a relative viewing angle (kartVisualAngle - cameraAngle, in radians)
 * onto 8 volumetric 2D pixel-art perspectives using 5 canonical sprites + clean horizontal mirroring.
 *
 * 0       -> back (facing away from camera)
 * +PI/4   -> back34 (3/4 rear-right)
 * +PI/2   -> side (profile facing right)
 * +3PI/4  -> front34 (3/4 front-right)
 * +-PI    -> front (facing directly toward camera)
 * negative angles mirror horizontally for left-facing perspectives.
 */
export function resolveKartPerspective(
  angles: RacerAngleSet,
  relativeAngleRad: number
): ResolvedPerspective {
  const a = wrapAngleRad(relativeAngleRad);
  const absA = Math.abs(a);
  const flipLeft = a < 0;
  const step = Math.PI / 8; // 22.5 deg half-sector

  if (absA < step) {
    return { textureKey: angles.backKey, imagePath: angles.backPath, flipX: false, sector: 0 };
  }
  if (absA < step * 3) {
    return {
      textureKey: angles.back34Key,
      imagePath: angles.back34Path,
      flipX: flipLeft,
      sector: flipLeft ? 7 : 1,
    };
  }
  if (absA < step * 5) {
    return {
      textureKey: angles.sideKey,
      imagePath: angles.sidePath,
      flipX: flipLeft,
      sector: flipLeft ? 6 : 2,
    };
  }
  if (absA < step * 7) {
    return {
      textureKey: angles.front34Key,
      imagePath: angles.front34Path,
      flipX: flipLeft,
      sector: flipLeft ? 5 : 3,
    };
  }
  return { textureKey: angles.frontKey, imagePath: angles.frontPath, flipX: false, sector: 4 };
}

export interface RacerOutfit {
  id: string;
  label: string;
  iconPath: string;
  angles: RacerAngleSet;
}

export interface RacerConfig {
  id: string;
  name: string;
  tag: string;
  hidden?: boolean;
  specialCard?: boolean;
  vehicleType?: 'kart' | 'motorcycle';
  iconPath: string;
  angles: RacerAngleSet;
  outfits?: RacerOutfit[];
  colorHex: number;
  cssColor: string;
  topSpeed: number;
  accel: number;
  turnRate: number;
  statSpeed: number; // 1..5
  statAccel: number; // 1..5
  statHandling: number; // 1..5
}

export function getRacerOutfit(
  racer: RacerConfig,
  outfitIndex = 0
): { id?: string; label?: string; iconPath: string; angles: RacerAngleSet } {
  if (racer.outfits && racer.outfits.length > 0) {
    const len = racer.outfits.length;
    const safeIdx = ((outfitIndex % len) + len) % len;
    return racer.outfits[safeIdx];
  }
  return {
    iconPath: racer.iconPath,
    angles: racer.angles,
  };
}

export const RACERS: RacerConfig[] = [
  {
    id: 'jorge',
    name: 'Jorge',
    tag: 'Dúo Fiel',
    iconPath: 'assets/sprites/icon_jorge.png',
    angles: {
      backKey: 'kart_jorge_back',
      backPath: 'assets/sprites/kart_jorge_back.png',
      back34Key: 'kart_jorge_back34',
      back34Path: 'assets/sprites/kart_jorge_back34.png',
      sideKey: 'kart_jorge_side_right',
      sidePath: 'assets/sprites/kart_jorge_side_right.png',
      front34Key: 'kart_jorge_side',
      front34Path: 'assets/sprites/kart_jorge_side.png',
      frontKey: 'kart_jorge_front',
      frontPath: 'assets/sprites/kart_jorge_front.png',
    },
    outfits: [
      {
        id: 'classic',
        label: 'Jorge Clásico',
        iconPath: 'assets/sprites/icon_jorge.png',
        angles: {
          backKey: 'kart_jorge_back',
          backPath: 'assets/sprites/kart_jorge_back.png',
          back34Key: 'kart_jorge_back34',
          back34Path: 'assets/sprites/kart_jorge_back34.png',
          sideKey: 'kart_jorge_side_right',
          sidePath: 'assets/sprites/kart_jorge_side_right.png',
          front34Key: 'kart_jorge_side',
          front34Path: 'assets/sprites/kart_jorge_side.png',
          frontKey: 'kart_jorge_front',
          frontPath: 'assets/sprites/kart_jorge_front.png',
        },
      },
      {
        id: 'jorge_kid',
        label: 'Jorge Kid',
        iconPath: 'assets/sprites/icon_jorge_kid.png',
        angles: {
          backKey: 'kart_jorge_kid_back',
          backPath: 'assets/sprites/kart_jorge_kid_back.png',
          back34Key: 'kart_jorge_kid_back34',
          back34Path: 'assets/sprites/kart_jorge_kid_back34.png',
          sideKey: 'kart_jorge_kid_side',
          sidePath: 'assets/sprites/kart_jorge_kid_side.png',
          front34Key: 'kart_jorge_kid_front34',
          front34Path: 'assets/sprites/kart_jorge_kid_front34.png',
          frontKey: 'kart_jorge_kid_front',
          frontPath: 'assets/sprites/kart_jorge_kid_front.png',
        },
      },
    ],
    colorHex: 0x0ea5e9,
    cssColor: '#0ea5e9',
    topSpeed: 424,
    accel: 348,
    turnRate: 3.02,
    statSpeed: 4,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'andres',
    name: 'Andres',
    tag: 'Arquitecto',
    iconPath: 'assets/sprites/icon_andres.png',
    angles: {
      backKey: 'kart_andres_back',
      backPath: 'assets/sprites/kart_andres_back.png',
      back34Key: 'kart_andres_back34',
      back34Path: 'assets/sprites/kart_andres_back34.png',
      sideKey: 'kart_andres_side',
      sidePath: 'assets/sprites/kart_andres_side.png',
      front34Key: 'kart_andres_front34',
      front34Path: 'assets/sprites/kart_andres_front34.png',
      frontKey: 'kart_andres_front',
      frontPath: 'assets/sprites/kart_andres_front.png',
    },
    colorHex: 0xf59e0b,
    cssColor: '#f59e0b',
    topSpeed: 428,
    accel: 344,
    turnRate: 3.06,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'luis',
    name: 'Luis',
    tag: 'Elegante',
    iconPath: 'assets/sprites/icon_luis.png',
    angles: {
      backKey: 'kart_luis_back',
      backPath: 'assets/sprites/kart_luis_back.png',
      back34Key: 'kart_luis_back34',
      back34Path: 'assets/sprites/kart_luis_back34.png',
      sideKey: 'kart_luis_side',
      sidePath: 'assets/sprites/kart_luis_side.png',
      front34Key: 'kart_luis_front34',
      front34Path: 'assets/sprites/kart_luis_front34.png',
      frontKey: 'kart_luis_front',
      frontPath: 'assets/sprites/kart_luis_front.png',
    },
    colorHex: 0xe11d48,
    cssColor: '#e11d48',
    topSpeed: 426,
    accel: 346,
    turnRate: 3.04,
    statSpeed: 4,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'yoli',
    name: 'Yoli',
    tag: 'Campeona',
    iconPath: 'assets/sprites/icon_yoli.png',
    angles: {
      backKey: 'kart_yoli_back',
      backPath: 'assets/sprites/kart_yoli_back.png',
      back34Key: 'kart_yoli_back34',
      back34Path: 'assets/sprites/kart_yoli_back34.png',
      sideKey: 'kart_yoli_side',
      sidePath: 'assets/sprites/kart_yoli_side.png',
      front34Key: 'kart_yoli_front34',
      front34Path: 'assets/sprites/kart_yoli_front34.png',
      frontKey: 'kart_yoli_front',
      frontPath: 'assets/sprites/kart_yoli_front.png',
    },
    colorHex: 0xeab308,
    cssColor: '#eab308',
    topSpeed: 427,
    accel: 352,
    turnRate: 3.1,
    statSpeed: 4,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'dani',
    name: 'Dani',
    tag: 'Bufona',
    iconPath: 'assets/sprites/icon_dani.png',
    angles: {
      backKey: 'kart_dani_back',
      backPath: 'assets/sprites/kart_dani_back.png',
      back34Key: 'kart_dani_back34',
      back34Path: 'assets/sprites/kart_dani_back34.png',
      sideKey: 'kart_dani_side',
      sidePath: 'assets/sprites/kart_dani_side.png',
      front34Key: 'kart_dani_front34',
      front34Path: 'assets/sprites/kart_dani_front34.png',
      frontKey: 'kart_dani_front',
      frontPath: 'assets/sprites/kart_dani_front.png',
    },
    colorHex: 0xdc2626,
    cssColor: '#dc2626',
    topSpeed: 423,
    accel: 358,
    turnRate: 3.14,
    statSpeed: 4,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'lari',
    name: 'Lari',
    tag: 'Capitana',
    iconPath: 'assets/sprites/icon_lari.png',
    angles: {
      backKey: 'kart_lari_back',
      backPath: 'assets/sprites/kart_lari_back.png',
      back34Key: 'kart_lari_back34',
      back34Path: 'assets/sprites/kart_lari_back34.png',
      sideKey: 'kart_lari_side',
      sidePath: 'assets/sprites/kart_lari_side.png',
      front34Key: 'kart_lari_front34',
      front34Path: 'assets/sprites/kart_lari_front34.png',
      frontKey: 'kart_lari_front',
      frontPath: 'assets/sprites/kart_lari_front.png',
    },
    colorHex: 0x10b981,
    cssColor: '#10b981',
    topSpeed: 426,
    accel: 350,
    turnRate: 3.12,
    statSpeed: 4,
    statAccel: 4,
    statHandling: 5,
  },
  {
    id: 'daniel',
    name: 'Daniel',
    tag: 'Portero',
    iconPath: 'assets/sprites/icon_daniel.png',
    angles: {
      backKey: 'kart_daniel_back',
      backPath: 'assets/sprites/kart_daniel_back.png',
      back34Key: 'kart_daniel_back34',
      back34Path: 'assets/sprites/kart_daniel_back34.png',
      sideKey: 'kart_daniel_side',
      sidePath: 'assets/sprites/kart_daniel_side.png',
      front34Key: 'kart_daniel_front34',
      front34Path: 'assets/sprites/kart_daniel_front34.png',
      frontKey: 'kart_daniel_front',
      frontPath: 'assets/sprites/kart_daniel_front.png',
    },
    colorHex: 0x06b6d4,
    cssColor: '#06b6d4',
    topSpeed: 430,
    accel: 342,
    turnRate: 3.04,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'papel',
    name: '???',
    tag: 'Papel',
    iconPath: 'assets/sprites/icon_papel.png',
    angles: {
      backKey: 'kart_papel_back',
      backPath: 'assets/sprites/kart_papel_back.png',
      back34Key: 'kart_papel_back34',
      back34Path: 'assets/sprites/kart_papel_back34.png',
      sideKey: 'kart_papel_side',
      sidePath: 'assets/sprites/kart_papel_side.png',
      front34Key: 'kart_papel_front34',
      front34Path: 'assets/sprites/kart_papel_front34.png',
      frontKey: 'kart_papel_front',
      frontPath: 'assets/sprites/kart_papel_front.png',
    },
    colorHex: 0xfb7185,
    cssColor: '#fb7185',
    topSpeed: 421,
    accel: 362,
    turnRate: 3.16,
    statSpeed: 3,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'sofi',
    name: 'Sofi',
    tag: 'Maga',
    iconPath: 'assets/sprites/icon_sofi.png',
    angles: {
      backKey: 'kart_sofi_back',
      backPath: 'assets/sprites/kart_sofi_back.png',
      back34Key: 'kart_sofi_back34',
      back34Path: 'assets/sprites/kart_sofi_back34.png',
      sideKey: 'kart_sofi_side',
      sidePath: 'assets/sprites/kart_sofi_side.png',
      front34Key: 'kart_sofi_front34',
      front34Path: 'assets/sprites/kart_sofi_front34.png',
      frontKey: 'kart_sofi_front',
      frontPath: 'assets/sprites/kart_sofi_front.png',
    },
    colorHex: 0x60a5fa,
    cssColor: '#60a5fa',
    topSpeed: 428,
    accel: 349,
    turnRate: 3.08,
    statSpeed: 4,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'luis_moto',
    name: 'Luis',
    tag: 'Motociclista',
    vehicleType: 'motorcycle',
    iconPath: 'assets/sprites/icon_luis_moto_biker.png',
    angles: {
      backKey: 'moto_luis_biker_back',
      backPath: 'assets/sprites/moto_luis_biker_back.png',
      back34Key: 'moto_luis_biker_back34',
      back34Path: 'assets/sprites/moto_luis_biker_back34.png',
      sideKey: 'moto_luis_biker_side',
      sidePath: 'assets/sprites/moto_luis_biker_side.png',
      front34Key: 'moto_luis_biker_front34',
      front34Path: 'assets/sprites/moto_luis_biker_front34.png',
      frontKey: 'moto_luis_biker_front',
      frontPath: 'assets/sprites/moto_luis_biker_front.png',
    },
    outfits: [
      {
        id: 'biker',
        label: 'Chaleco Biker',
        iconPath: 'assets/sprites/icon_luis_moto_biker.png',
        angles: {
          backKey: 'moto_luis_biker_back',
          backPath: 'assets/sprites/moto_luis_biker_back.png',
          back34Key: 'moto_luis_biker_back34',
          back34Path: 'assets/sprites/moto_luis_biker_back34.png',
          sideKey: 'moto_luis_biker_side',
          sidePath: 'assets/sprites/moto_luis_biker_side.png',
          front34Key: 'moto_luis_biker_front34',
          front34Path: 'assets/sprites/moto_luis_biker_front34.png',
          frontKey: 'moto_luis_biker_front',
          frontPath: 'assets/sprites/moto_luis_biker_front.png',
        },
      },
      {
        id: 'casual',
        label: 'Chaqueta Casual',
        iconPath: 'assets/sprites/icon_luis_moto_casual.png',
        angles: {
          backKey: 'moto_luis_casual_back',
          backPath: 'assets/sprites/moto_luis_casual_back.png',
          back34Key: 'moto_luis_casual_back34',
          back34Path: 'assets/sprites/moto_luis_casual_back34.png',
          sideKey: 'moto_luis_casual_side',
          sidePath: 'assets/sprites/moto_luis_casual_side.png',
          front34Key: 'moto_luis_casual_front34',
          front34Path: 'assets/sprites/moto_luis_casual_front34.png',
          frontKey: 'moto_luis_casual_front',
          frontPath: 'assets/sprites/moto_luis_casual_front.png',
        },
      },
    ],
    colorHex: 0xf97316,
    cssColor: '#f97316',
    topSpeed: 432,
    accel: 354,
    turnRate: 3.12,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 5,
  },
  {
    id: 'willy',
    name: 'Willy',
    tag: 'Clásico #11',
    iconPath: 'assets/sprites/icon_willy.png',
    angles: {
      backKey: 'kart_willy_back',
      backPath: 'assets/sprites/kart_willy_back.png',
      back34Key: 'kart_willy_back34',
      back34Path: 'assets/sprites/kart_willy_back34.png',
      sideKey: 'kart_willy_side',
      sidePath: 'assets/sprites/kart_willy_side.png',
      front34Key: 'kart_willy_front34',
      front34Path: 'assets/sprites/kart_willy_front34.png',
      frontKey: 'kart_willy_front',
      frontPath: 'assets/sprites/kart_willy_front.png',
    },
    outfits: [
      {
        id: 'classic',
        label: 'Traje Clásico',
        iconPath: 'assets/sprites/icon_willy.png',
        angles: {
          backKey: 'kart_willy_back',
          backPath: 'assets/sprites/kart_willy_back.png',
          back34Key: 'kart_willy_back34',
          back34Path: 'assets/sprites/kart_willy_back34.png',
          sideKey: 'kart_willy_side',
          sidePath: 'assets/sprites/kart_willy_side.png',
          front34Key: 'kart_willy_front34',
          front34Path: 'assets/sprites/kart_willy_front34.png',
          frontKey: 'kart_willy_front',
          frontPath: 'assets/sprites/kart_willy_front.png',
        },
      },
      {
        id: 'jersey',
        label: 'Jersey Verde',
        iconPath: 'assets/sprites/icon_willy_jersey.png',
        angles: {
          backKey: 'kart_willy_jersey_back',
          backPath: 'assets/sprites/kart_willy_jersey_back.png',
          back34Key: 'kart_willy_jersey_back34',
          back34Path: 'assets/sprites/kart_willy_jersey_back34.png',
          sideKey: 'kart_willy_jersey_side',
          sidePath: 'assets/sprites/kart_willy_jersey_side.png',
          front34Key: 'kart_willy_jersey_front34',
          front34Path: 'assets/sprites/kart_willy_jersey_front34.png',
          frontKey: 'kart_willy_jersey_front',
          frontPath: 'assets/sprites/kart_willy_jersey_front.png',
        },
      },
    ],
    colorHex: 0x94a3b8,
    cssColor: '#94a3b8',
    topSpeed: 427,
    accel: 348,
    turnRate: 3.06,
    statSpeed: 4,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'aurora',
    name: 'Aurora',
    tag: 'Estrella #5',
    iconPath: 'assets/sprites/icon_aurora.png',
    angles: {
      backKey: 'kart_aurora_back',
      backPath: 'assets/sprites/kart_aurora_back.png',
      back34Key: 'kart_aurora_back34',
      back34Path: 'assets/sprites/kart_aurora_back34.png',
      sideKey: 'kart_aurora_side',
      sidePath: 'assets/sprites/kart_aurora_side.png',
      front34Key: 'kart_aurora_front34',
      front34Path: 'assets/sprites/kart_aurora_front34.png',
      frontKey: 'kart_aurora_front',
      frontPath: 'assets/sprites/kart_aurora_front.png',
    },
    colorHex: 0xf472b6,
    cssColor: '#f472b6',
    topSpeed: 422,
    accel: 360,
    turnRate: 3.16,
    statSpeed: 4,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'erika',
    name: 'Erika',
    tag: 'Estrella',
    iconPath: 'assets/sprites/icon_erika.png',
    angles: {
      backKey: 'kart_erika_back',
      backPath: 'assets/sprites/kart_erika_back.png',
      back34Key: 'kart_erika_back34',
      back34Path: 'assets/sprites/kart_erika_back34.png',
      sideKey: 'kart_erika_side',
      sidePath: 'assets/sprites/kart_erika_side.png',
      front34Key: 'kart_erika_front34',
      front34Path: 'assets/sprites/kart_erika_front34.png',
      frontKey: 'kart_erika_front',
      frontPath: 'assets/sprites/kart_erika_front.png',
    },
    colorHex: 0xef4444,
    cssColor: '#ef4444',
    topSpeed: 429,
    accel: 354,
    turnRate: 3.12,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 5,
  },
  {
    id: 'saide',
    name: 'Saide',
    tag: 'Turbo #27',
    iconPath: 'assets/sprites/icon_saide.png',
    angles: {
      backKey: 'kart_saide_back',
      backPath: 'assets/sprites/kart_saide_back.png',
      back34Key: 'kart_saide_back34',
      back34Path: 'assets/sprites/kart_saide_back34.png',
      sideKey: 'kart_saide_side',
      sidePath: 'assets/sprites/kart_saide_side.png',
      front34Key: 'kart_saide_front34',
      front34Path: 'assets/sprites/kart_saide_front34.png',
      frontKey: 'kart_saide_front',
      frontPath: 'assets/sprites/kart_saide_front.png',
    },
    colorHex: 0x22c55e,
    cssColor: '#22c55e',
    topSpeed: 430,
    accel: 356,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 5,
  },
  {
    id: 'tio_leto',
    name: 'Tío Leto',
    tag: 'Clásico #1',
    iconPath: 'assets/sprites/icon_tio_leto.png',
    angles: {
      backKey: 'kart_tio_leto_back',
      backPath: 'assets/sprites/kart_tio_leto_back.png',
      back34Key: 'kart_tio_leto_back34',
      back34Path: 'assets/sprites/kart_tio_leto_back34.png',
      sideKey: 'kart_tio_leto_side',
      sidePath: 'assets/sprites/kart_tio_leto_side.png',
      front34Key: 'kart_tio_leto_front34',
      front34Path: 'assets/sprites/kart_tio_leto_front34.png',
      frontKey: 'kart_tio_leto_front',
      frontPath: 'assets/sprites/kart_tio_leto_front.png',
    },
    colorHex: 0xd97706,
    cssColor: '#d97706',
    topSpeed: 431,
    accel: 342,
    turnRate: 3.02,
    statSpeed: 5,
    statAccel: 3,
    statHandling: 4,
  },
  {
    id: 'mario',
    name: 'Mario',
    tag: 'Turbo Estelar',
    iconPath: 'assets/sprites/icon_mario.png',
    angles: {
      backKey: 'kart_mario_back',
      backPath: 'assets/sprites/kart_mario_back.png',
      back34Key: 'kart_mario_back34',
      back34Path: 'assets/sprites/kart_mario_back34.png',
      sideKey: 'kart_mario_side',
      sidePath: 'assets/sprites/kart_mario_side.png',
      front34Key: 'kart_mario_front34',
      front34Path: 'assets/sprites/kart_mario_front34.png',
      frontKey: 'kart_mario_front',
      frontPath: 'assets/sprites/kart_mario_front.png',
    },
    colorHex: 0xdc2626,
    cssColor: '#dc2626',
    topSpeed: 430,
    accel: 352,
    turnRate: 3.1,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'willy_15',
    name: 'Willy #15',
    tag: 'Vocho #15',
    iconPath: 'assets/sprites/icon_willy_15.png',
    angles: {
      backKey: 'kart_willy_15_back',
      backPath: 'assets/sprites/kart_willy_15_back.png',
      back34Key: 'kart_willy_15_back34',
      back34Path: 'assets/sprites/kart_willy_15_back34.png',
      sideKey: 'kart_willy_15_side',
      sidePath: 'assets/sprites/kart_willy_15_side.png',
      front34Key: 'kart_willy_15_front34',
      front34Path: 'assets/sprites/kart_willy_15_front34.png',
      frontKey: 'kart_willy_15_front',
      frontPath: 'assets/sprites/kart_willy_15_front.png',
    },
    colorHex: 0xfacc15,
    cssColor: '#facc15',
    topSpeed: 430,
    accel: 352,
    turnRate: 3.1,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'mau_kid',
    name: 'Mau kid',
    tag: 'Estrella #1',
    iconPath: 'assets/sprites/icon_mau_kid.png',
    angles: {
      backKey: 'kart_mau_kid_back',
      backPath: 'assets/sprites/kart_mau_kid_back.png',
      back34Key: 'kart_mau_kid_back34',
      back34Path: 'assets/sprites/kart_mau_kid_back34.png',
      sideKey: 'kart_mau_kid_side',
      sidePath: 'assets/sprites/kart_mau_kid_side.png',
      front34Key: 'kart_mau_kid_front34',
      front34Path: 'assets/sprites/kart_mau_kid_front34.png',
      frontKey: 'kart_mau_kid_front',
      frontPath: 'assets/sprites/kart_mau_kid_front.png',
    },
    colorHex: 0x1d4ed8,
    cssColor: '#1d4ed8',
    topSpeed: 430,
    accel: 356,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 4,
  },
  {
    id: 'gina',
    name: 'Gina',
    tag: 'Pastel #1',
    iconPath: 'assets/sprites/icon_gina.png',
    angles: {
      backKey: 'kart_gina_back',
      backPath: 'assets/sprites/kart_gina_back.png',
      back34Key: 'kart_gina_back34',
      back34Path: 'assets/sprites/kart_gina_back34.png',
      sideKey: 'kart_gina_side',
      sidePath: 'assets/sprites/kart_gina_side.png',
      front34Key: 'kart_gina_front34',
      front34Path: 'assets/sprites/kart_gina_front34.png',
      frontKey: 'kart_gina_front',
      frontPath: 'assets/sprites/kart_gina_front.png',
    },
    colorHex: 0xec4899,
    cssColor: '#ec4899',
    topSpeed: 430,
    accel: 356,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 4,
  },
  {
    id: 'dante',
    name: 'Dante',
    tag: 'Moto Clásica',
    vehicleType: 'motorcycle',
    iconPath: 'assets/sprites/icon_dante.png',
    angles: {
      backKey: 'moto_dante_back',
      backPath: 'assets/sprites/moto_dante_back.png',
      back34Key: 'moto_dante_back34',
      back34Path: 'assets/sprites/moto_dante_back34.png',
      sideKey: 'moto_dante_side',
      sidePath: 'assets/sprites/moto_dante_side.png',
      front34Key: 'moto_dante_front34',
      front34Path: 'assets/sprites/moto_dante_front34.png',
      frontKey: 'moto_dante_front',
      frontPath: 'assets/sprites/moto_dante_front.png',
    },
    colorHex: 0x2563eb,
    cssColor: '#2563eb',
    topSpeed: 432,
    accel: 354,
    turnRate: 3.12,
    statSpeed: 5,
    statAccel: 4,
    statHandling: 5,
  },
  {
    id: 'oliver_santa',
    name: 'Oliver Santa',
    tag: 'Especial ★',
    specialCard: true,
    iconPath: 'assets/sprites/icon_oliver_santa.png',
    angles: {
      backKey: 'kart_oliver_santa_back',
      backPath: 'assets/sprites/kart_oliver_santa_back.png',
      back34Key: 'kart_oliver_santa_back34',
      back34Path: 'assets/sprites/kart_oliver_santa_back34.png',
      sideKey: 'kart_oliver_santa_side',
      sidePath: 'assets/sprites/kart_oliver_santa_side.png',
      front34Key: 'kart_oliver_santa_front34',
      front34Path: 'assets/sprites/kart_oliver_santa_front34.png',
      frontKey: 'kart_oliver_santa_front',
      frontPath: 'assets/sprites/kart_oliver_santa_front.png',
    },
    colorHex: 0xdc2626,
    cssColor: '#dc2626',
    topSpeed: 432,
    accel: 356,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'fivel',
    name: 'Fivel',
    tag: 'Catrín Turbo',
    iconPath: 'assets/sprites/icon_fivel.png',
    angles: {
      backKey: 'kart_fivel_back',
      backPath: 'assets/sprites/kart_fivel_back.png',
      back34Key: 'kart_fivel_back34',
      back34Path: 'assets/sprites/kart_fivel_back34.png',
      sideKey: 'kart_fivel_side',
      sidePath: 'assets/sprites/kart_fivel_side.png',
      front34Key: 'kart_fivel_front34',
      front34Path: 'assets/sprites/kart_fivel_front34.png',
      frontKey: 'kart_fivel_front',
      frontPath: 'assets/sprites/kart_fivel_front.png',
    },
    colorHex: 0xf97316,
    cssColor: '#f97316',
    topSpeed: 432,
    accel: 355,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'mau',
    name: 'Mau',
    tag: 'Turbo #7',
    iconPath: 'assets/sprites/icon_mau.png',
    angles: {
      backKey: 'kart_mau_back',
      backPath: 'assets/sprites/kart_mau_back.png',
      back34Key: 'kart_mau_back34',
      back34Path: 'assets/sprites/kart_mau_back34.png',
      sideKey: 'kart_mau_side',
      sidePath: 'assets/sprites/kart_mau_side.png',
      front34Key: 'kart_mau_front34',
      front34Path: 'assets/sprites/kart_mau_front34.png',
      frontKey: 'kart_mau_front',
      frontPath: 'assets/sprites/kart_mau_front.png',
    },
    colorHex: 0xec4899,
    cssColor: '#ec4899',
    topSpeed: 432,
    accel: 356,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'wilfrido',
    name: 'Wilfrido',
    tag: 'Clásico Azul',
    iconPath: 'assets/sprites/icon_wilfrido.png',
    angles: {
      backKey: 'kart_wilfrido_back',
      backPath: 'assets/sprites/kart_wilfrido_back.png',
      back34Key: 'kart_wilfrido_back34',
      back34Path: 'assets/sprites/kart_wilfrido_back34.png',
      sideKey: 'kart_wilfrido_side',
      sidePath: 'assets/sprites/kart_wilfrido_side.png',
      front34Key: 'kart_wilfrido_front34',
      front34Path: 'assets/sprites/kart_wilfrido_front34.png',
      frontKey: 'kart_wilfrido_front',
      frontPath: 'assets/sprites/kart_wilfrido_front.png',
    },
    colorHex: 0x1e3a8a,
    cssColor: '#2563eb',
    topSpeed: 428,
    accel: 348,
    turnRate: 3.08,
    statSpeed: 4,
    statAccel: 4,
    statHandling: 4,
  },
  {
    id: 'julieta',
    name: 'Julieta',
    tag: 'Secreta',
    hidden: true,
    iconPath: 'assets/sprites/icon_julieta.png',
    angles: {
      backKey: 'kart_julieta_back',
      backPath: 'assets/sprites/kart_julieta_back.png',
      back34Key: 'kart_julieta_back34',
      back34Path: 'assets/sprites/kart_julieta_back34.png',
      sideKey: 'kart_julieta_side',
      sidePath: 'assets/sprites/kart_julieta_side.png',
      front34Key: 'kart_julieta_front34',
      front34Path: 'assets/sprites/kart_julieta_front34.png',
      frontKey: 'kart_julieta_front',
      frontPath: 'assets/sprites/kart_julieta_front.png',
    },
    colorHex: 0xec4899,
    cssColor: '#ec4899',
    topSpeed: 432,
    accel: 356,
    turnRate: 3.14,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 5,
  },
  {
    id: 'leo',
    name: 'Leo',
    tag: 'Secreto #7',
    hidden: true,
    iconPath: 'assets/sprites/icon_leo.png',
    angles: {
      backKey: 'kart_leo_back',
      backPath: 'assets/sprites/kart_leo_back.png',
      back34Key: 'kart_leo_back34',
      back34Path: 'assets/sprites/kart_leo_back34.png',
      sideKey: 'kart_leo_side',
      sidePath: 'assets/sprites/kart_leo_side.png',
      front34Key: 'kart_leo_front34',
      front34Path: 'assets/sprites/kart_leo_front34.png',
      frontKey: 'kart_leo_front',
      frontPath: 'assets/sprites/kart_leo_front.png',
    },
    colorHex: 0x1d4ed8,
    cssColor: '#2563eb',
    topSpeed: 434,
    accel: 356,
    turnRate: 3.12,
    statSpeed: 5,
    statAccel: 5,
    statHandling: 5,
  },
];

export interface ItemMeta {
  id: Exclude<ItemType, null>;
  name: string;
  shortDesc: string;
  textureKey: string;
  imagePath: string;
}

export const ITEMS: Record<Exclude<ItemType, null>, ItemMeta> = {
  tea: {
    id: 'tea',
    name: 'Taza de Té de Limón',
    shortDesc: '¡Turbo caliente!',
    textureKey: 'item_tea',
    imagePath: 'assets/sprites/item_tea.png',
  },
  book: {
    id: 'book',
    name: 'Libro',
    shortDesc: '¡Lanza un libro!',
    textureKey: 'item_book',
    imagePath: 'assets/sprites/item_book.png',
  },
  chocolate: {
    id: 'chocolate',
    name: 'Chocolate Constanzo',
    shortDesc: '¡Poder + envoltura!',
    textureKey: 'item_chocolate',
    imagePath: 'assets/sprites/item_chocolate.png',
  },
  trophy: {
    id: 'trophy',
    name: 'Trofeo de Corredor',
    shortDesc: '¡Escudo + mega turbo!',
    textureKey: 'item_trophy',
    imagePath: 'assets/sprites/item_trophy.png',
  },
  galaxia: {
    id: 'galaxia',
    name: 'Barra Galáctica',
    shortDesc: '¡Turbo caramelo!',
    textureKey: 'item_galaxia',
    imagePath: 'assets/sprites/item_galaxia.png',
  },
  lightning: {
    id: 'lightning',
    name: 'Rayo',
    shortDesc: '¡Encoge a todos!',
    textureKey: 'item_lightning',
    imagePath: 'assets/sprites/item_lightning.png',
  },
  panchis: {
    id: 'panchis',
    name: 'Panchis',
    shortDesc: '¡Pug gigante al ataque!',
    textureKey: 'item_panchis',
    imagePath: 'assets/sprites/item_panchis.png',
  },
  berry: {
    id: 'berry',
    name: 'Baya Turbo',
    shortDesc: '¡Turbo veloz!',
    textureKey: 'item_berry',
    imagePath: 'assets/sprites/item_berry.png',
  },
  acorn: {
    id: 'acorn',
    name: 'Bellota Veloz',
    shortDesc: '¡Aturde rivales!',
    textureKey: 'item_acorn',
    imagePath: 'assets/sprites/item_acorn.png',
  },
  shield: {
    id: 'shield',
    name: 'Escudo Burbuja',
    shortDesc: '¡Bloquea golpes!',
    textureKey: 'item_shield',
    imagePath: 'assets/sprites/item_shield.png',
  },
  mud: {
    id: 'mud',
    name: 'Charco de Barro',
    shortDesc: '¡Trampa trasera!',
    textureKey: 'item_mud',
    imagePath: 'assets/sprites/item_mud.png',
  },
};

export interface StandingEntry {
  id: string;
  name: string;
  iconPath: string;
  kartFrontPath?: string;
  isPlayer: boolean;
  playerSlot?: 1 | 2;
  playerLabel?: string;
  rank: number;
  lap: number;
  finished: boolean;
  finishTime: number;
  displayTime: number;
  pointsGained: number;
  totalPoints: number;
  progress: number;
}

export interface GameHandleState {
  screen: 'title' | 'playing' | 'gameover';
  phase: GamePhase;
  gameMode: GameMode;
  selectedTrackId: TrackId;
  cupMode: boolean;
  activeCupId: CupId | null;
  cupRaceIndex: number;
  cupTotalRaces: number;
  unlockedCups: CupId[];
  wonCups: CupId[];
  copaCajetaAwarded?: boolean;
  activeBoleroTrackId: TrackId | null;
  trackLength: number;
  score: number;
  lives: number;
  lap: number;
  totalLaps: number;
  rank: number;
  item: ItemType;
  raceTime: number;
  selectedRacerId: string;
  selectedRacerP2Id?: string;
  selectedOutfitId?: string;
  unlockedSecretIds: string[];
  onlineRoomCode?: string;
  player: {
    x: number;
    y: number;
    speed: number;
    angle: number;
    drifting: boolean;
    driftCharge: number;
    boostTimer: number;
    shieldTimer: number;
    starTimer: number;
    shrinkTimer: number;
    stunTimer: number;
    offRoad: boolean;
    perspectiveSector: number;
    jumpZ?: number;
    airborne?: boolean;
  };
  player2?: {
    x: number;
    y: number;
    speed: number;
    angle: number;
    lap: number;
    rank: number;
    item: ItemType;
    shrinkTimer?: number;
  };
  standings: StandingEntry[];
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startRace(racerId?: string): void;
  restartRace(): void;
  selectRacer(racerId: string): void;
  selectTrack?(trackId: TrackId): void;
  selectCup?(cupId: CupId): void;
  startCup?(cupId: CupId): void;
  nextCupRace?(): void;
  toggleOutfit(): void;
  useItem(): void;
  giveItem?(item: ItemType): void;
  selectMode?(mode: GameMode): void;
  finishRace?: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
