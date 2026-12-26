import Phaser from 'phaser';
import { setTouchControls } from '@pillowfort/web-kit/platform';
import {
  CUPS,
  ITEMS,
  RACERS,
  STANDARD_CUP_IDS,
  STORAGE_CUP_PROGRESS_KEY,
  getRacerOutfit,
  resolveKartPerspective,
  type CupId,
  type CupProgressData,
  type GameHandleState,
  type GameMode,
  type GamePhase,
  type ItemType,
  type RacerAngleSet,
  type RacerConfig,
  type StandingEntry,
  type TrackId,
} from '../types';
import {
  CircuitTrack,
  CURB_WIDTH,
  ROAD_HALF_WIDTH,
  TOTAL_LAPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type TrackQuery,
} from '../track';
import { CAM_BACK_DIST, CAM_HEIGHT, Mode7Renderer } from '../mode7';
import { RaceAudio } from '../audio';
import { RaceUI } from '../ui';
import { TitleParade } from '../titleParade';
import {
  OnlineSession,
  type OnlinePeer,
  type OnlineRaceStartPayload,
  type RemoteItemPacket,
  type RemoteKartPacket,
} from '../online';
import { SplitBillboardRenderer } from '../splitRenderer';
import { draw3DItemBoxPhaser } from '../itemBox3D';
import { drawTangamangaArchPhaser } from '../tangamangaArch';
import { TIENDA_WALL_OFFSET_EXTRA, TiendaWallLayer } from '../tiendaWalls';
import { SLP_WALL_OFFSET_EXTRA, SLP_WALL_TEXTURE_LIST, SlpWallLayer } from '../slpWalls';
import {
  drawBoostPadsPhaser,
  drawCosmicHazardsPhaser,
  drawJumpRampsPhaser,
  drawSpeedLinesPhaser,
  evaluateCosmicHazards,
  type LiveCosmicHazard,
} from '../cosmicSetpieces';
import {
  createItemPanchis,
  createTrackPanchis,
  drawPanchisChainPhaser,
  PANCHIS_WORLD_SCALE,
  updatePanchisEntity,
  type PanchisEntity,
} from '../panchis';

interface KartEntity {
  config: RacerConfig;
  angles: RacerAngleSet;
  iconPath: string;
  isPlayer: boolean;
  playerSlot?: 1 | 2;
  remotePeerId?: string;
  remoteNickname?: string;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  shieldSprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  steerVisual: number;
  visualSlip: number;
  spinAngle: number;
  bumpSpinVel: number;
  perspectiveSector: number;
  speed: number;
  drifting: boolean;
  driftDir: number; // -1 left, +1 right, 0 none
  driftCharge: number;
  driftStage: number; // 0, 1 (mini), 2 (super)
  hopTimer: number;
  jumpZ: number;
  jumpVz: number;
  airborne: boolean;
  overGap: boolean;
  boostPadCooldown: number;
  rampCooldown: number;
  speedLineTimer: number;
  cosmicHazardCooldown: number;
  boostTimer: number;
  shieldTimer: number;
  starTimer: number;
  shrinkTimer: number;
  shrinkScale: number;
  stunTimer: number;
  offRoad: boolean;
  item: ItemType;
  lap: number;
  maxSector: number;
  lastProgress: number;
  progress: number;
  finished: boolean;
  finishTime: number;
  rank: number;
  aiLaneOffset: number;
  aiSkill: number;
  aiItemCooldown: number;
  sparkAccum: number;
  rescueTimer: number;
  rescueFlashTimer: number;
  rescueZ: number;
  rescueTargetX: number;
  rescueTargetY: number;
  rescueTargetAngle: number;
  rescueRepositioned: boolean;
  rescueFallMode: boolean;
}

interface TreeBillboard {
  x: number;
  y: number;
  scale: number;
  texKey: string;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
}

interface SceneryBillboard {
  x: number;
  y: number;
  worldH: number;
  texH: number;
  texKey: string;
  flipX?: boolean;
  shadowW: number;
  shadowH: number;
  maxDepth: number;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse | null;
}

interface ItemBoxEntity {
  x: number;
  y: number;
  gfx: Phaser.GameObjects.Graphics;
  shadow: Phaser.GameObjects.Ellipse;
  respawnTimer: number;
  phase: number;
}

interface MudHazard {
  kind: 'mud' | 'wrapper' | 'chocolate_puddle';
  x: number;
  y: number;
  ownerId: string;
  graceTimer: number;
  persistent?: boolean;
  kartCooldowns?: Map<string, number>;
  sprite: Phaser.GameObjects.Image;
}

interface TrackProjectile {
  kind: 'acorn' | 'book';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ownerId: string;
  life: number;
  sprite: Phaser.GameObjects.Image;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

interface LightningBoltFX {
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  seed: number;
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function angleDiff(target: number, current: number): number {
  return wrapAngle(target - current);
}

function depthToOrder(depth: number): number {
  return 20 + Math.max(0, Math.min(9000, 9000 - depth * 3.5));
}

const MAX_AI_RACE_RACERS = 6;
const ITEM_POOL: Array<Exclude<ItemType, null>> = [
  'tea',
  'book',
  'chocolate',
  'trophy',
  'galaxia',
  'lightning',
];
const RAINBOW_STAR_TINTS = [0xff4d6d, 0xff9f1c, 0xffe600, 0x2ec4b6, 0x38bdf8, 0xc084fc];
const RACE_POINTS_TABLE = [10, 8, 6, 4, 3, 2, 1, 0];

export class RaceScene extends Phaser.Scene {
  public track = new CircuitTrack('pradera');
  public readonly audio = new RaceAudio();
  private ui!: RaceUI;
  private mode7!: Mode7Renderer;
  private mode7P2!: Mode7Renderer;
  private tiendaWallLayer!: TiendaWallLayer;
  private slpWallLayer!: SlpWallLayer;
  private splitRenderer!: SplitBillboardRenderer;
  private titleParade!: TitleParade;
  private online!: OnlineSession;

  private gameMode: GameMode = 'solo';
  private selectedTrackId: TrackId = 'pradera';
  private phase: GamePhase = 'attract';
  private karts: KartEntity[] = [];
  private cupPoints = new Map<string, number>();
  private cupMode = false;
  private activeCupId: CupId | null = null;
  private cupRaceIndex = 0;
  private cupRosterIds: string[] = [];
  private cupProgress: CupProgressData = {
    wonCups: [],
    bestPoints: {},
    polvoCosmicoUnlocked: false,
  };
  private lastRaceStandings: StandingEntry[] = [];
  private lastCupWonCopaCajeta = false;
  private treeBillboards: TreeBillboard[] = [];
  private sceneryBillboards: SceneryBillboard[] = [];
  private fierrerosTrainBillboard: SceneryBillboard | null = null;
  private fierrerosTrainProgress = 0.14;
  private itemBoxes: ItemBoxEntity[] = [];
  private mudHazards: MudHazard[] = [];
  private projectiles: TrackProjectile[] = [];
  private particles: Particle3D[] = [];
  private lightningBolts: LightningBoltFX[] = [];
  private lightningFlashTimer = 0;
  private liveCosmicHazards: LiveCosmicHazard[] = [];
  private meteorCrystalSprites: Phaser.GameObjects.Image[] = [];
  private panchisEntities: PanchisEntity[] = [];
  private panchisItemSeq = 0;
  private remotePackets = new Map<string, RemoteKartPacket>();
  private activeOnlinePeers: OnlinePeer[] = [];

  private archGraphics!: Phaser.GameObjects.Graphics;
  private rampGraphics!: Phaser.GameObjects.Graphics;
  private cosmicHazardGfx!: Phaser.GameObjects.Graphics;
  private gantrySignText!: Phaser.GameObjects.Text;
  private fxGraphics!: Phaser.GameObjects.Graphics;

  private keys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    x: Phaser.Input.Keyboard.Key;
    enter: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
    p: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    tab: Phaser.Input.Keyboard.Key;
  };

  private camAngle = 0;
  private camBackDist = CAM_BACK_DIST;
  private camAngleP2 = 0;
  private camBackDistP2 = CAM_BACK_DIST;
  private countdownTimer = 0;
  private lastCountdownStep = 4;
  private raceTime = 0;
  private localFinishGraceTimer = -1;
  private lastStreetName = '';
  private paused = false;
  private racePaused = false;
  private orientationBlocked = false;
  private prevGamepadPause = false;
  private prevDriftHeld = false;
  private prevItemPressed = false;
  private prevDriftHeldP2 = false;
  private prevItemPressedP2 = false;
  private elapsedClock = 0;
  private readonly domKeys = {
    left: false,
    right: false,
    accelW: false,
    accelUp: false,
    brake: false,
    drift: false,
    item: false,
    space: false,
  };

  private readonly onWindowKeyDown = (e: KeyboardEvent): void => {
    this.setDomKeyState(e, true);
    this.handleTitleDomKeyDown(e);
  };

  private handleTitleDomKeyDown(e: KeyboardEvent): void {
    if (this.phase !== 'title' || this.paused || this.orientationBlocked) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

    const code = e.code;
    const key = e.key ? e.key.toLowerCase() : '';

    if (this.gameMode === 'local') {
      // P1: WASD
      if (code === 'KeyA' || key === 'a') {
        e.preventDefault();
        this.ui.navigateGrid(-1, 0);
      } else if (code === 'KeyD' || key === 'd') {
        e.preventDefault();
        this.ui.navigateGrid(1, 0);
      } else if (code === 'KeyW' || key === 'w') {
        e.preventDefault();
        this.ui.navigateGrid(0, -1);
      } else if (code === 'KeyS' || key === 's') {
        e.preventDefault();
        this.ui.navigateGrid(0, 1);
      }
      // P2: Arrow Keys
      if (code === 'ArrowLeft' || key === 'arrowleft') {
        e.preventDefault();
        this.ui.navigateGridP2(-1, 0);
      } else if (code === 'ArrowRight' || key === 'arrowright') {
        e.preventDefault();
        this.ui.navigateGridP2(1, 0);
      } else if (code === 'ArrowUp' || key === 'arrowup') {
        e.preventDefault();
        this.ui.navigateGridP2(0, -1);
      } else if (code === 'ArrowDown' || key === 'arrowdown') {
        e.preventDefault();
        this.ui.navigateGridP2(0, 1);
      }
    } else {
      // Solo: Both WASD and Arrow Keys control P1
      if (code === 'ArrowLeft' || key === 'arrowleft' || code === 'KeyA' || key === 'a') {
        e.preventDefault();
        this.ui.navigateGrid(-1, 0);
      } else if (code === 'ArrowRight' || key === 'arrowright' || code === 'KeyD' || key === 'd') {
        e.preventDefault();
        this.ui.navigateGrid(1, 0);
      } else if (code === 'ArrowUp' || key === 'arrowup' || code === 'KeyW' || key === 'w') {
        e.preventDefault();
        this.ui.navigateGrid(0, -1);
      } else if (code === 'ArrowDown' || key === 'arrowdown' || code === 'KeyS' || key === 's') {
        e.preventDefault();
        this.ui.navigateGrid(0, 1);
      }
    }
  }

  private readonly onWindowKeyUp = (e: KeyboardEvent): void => {
    this.setDomKeyState(e, false);
  };

  private readonly onWindowBlur = (): void => {
    this.resetDomKeys();
  };

  private resetDomKeys(): void {
    this.domKeys.left = false;
    this.domKeys.right = false;
    this.domKeys.accelW = false;
    this.domKeys.accelUp = false;
    this.domKeys.brake = false;
    this.domKeys.drift = false;
    this.domKeys.item = false;
    this.domKeys.space = false;
  }

  private setDomKeyState(e: KeyboardEvent, down: boolean): void {
    const code = e.code;
    const key = e.key ? e.key.toLowerCase() : '';
    if (code === 'ArrowLeft' || key === 'arrowleft' || code === 'KeyA' || key === 'a') {
      this.domKeys.left = down;
    } else if (code === 'ArrowRight' || key === 'arrowright' || code === 'KeyD' || key === 'd') {
      this.domKeys.right = down;
    } else if (code === 'KeyW' || key === 'w') {
      this.domKeys.accelW = down;
    } else if (code === 'ArrowUp' || key === 'arrowup') {
      this.domKeys.accelUp = down;
    } else if (code === 'ArrowDown' || key === 'arrowdown' || code === 'KeyS' || key === 's') {
      this.domKeys.brake = down;
    } else if (
      code === 'Space' ||
      key === ' ' ||
      key === 'space' ||
      key === 'spacebar'
    ) {
      this.domKeys.drift = down;
      this.domKeys.space = down;
    } else if (
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      key === 'shift'
    ) {
      this.domKeys.drift = down;
    } else if (code === 'KeyE' || key === 'e' || code === 'KeyX' || key === 'x') {
      this.domKeys.item = down;
    }
  }

  constructor() {
    super({ key: 'RaceScene' });
  }

  public preload(): void {
    const loadFill = document.getElementById('loading-bar-fill');
    const loadPct = document.getElementById('loading-pct');
    this.load.on('progress', (value: number) => {
      const pct = Math.max(4, Math.min(100, Math.round(value * 100)));
      if (loadFill) loadFill.style.width = `${pct}%`;
      if (loadPct) loadPct.textContent = `${pct}%`;
    });
    this.load.on('loaderror', (file: { key?: string; src?: string }) => {
      // Non-fatal: continue booting even if a single remote asset fails
      console.warn('[RangelKart] Error cargando recurso:', file?.key, file?.src);
    });

    this.load.image('grass_tile', 'assets/backgrounds/grass_tile.png');
    this.load.image('sky_horizon', 'assets/backgrounds/sky_horizon.png');
    this.load.image('sky_slp_horizon', 'assets/backgrounds/sky_slp_horizon.png');
    this.load.image('sky_arcoiris_horizon', 'assets/backgrounds/sky_arcoiris_horizon.png');
    this.load.image('sky_constanzo_horizon', 'assets/backgrounds/sky_constanzo_horizon.png');
    this.load.image('sky_tienda_constanzo_horizon', 'assets/backgrounds/sky_tienda_constanzo_horizon.png');
    this.load.image('tienda_constanzo_wall_strip', 'assets/backgrounds/tienda_constanzo_wall_strip.png');
    this.load.image('sky_fierreros_horizon', 'assets/backgrounds/sky_fierreros_horizon.png');
    this.load.image('title_house_bg', 'assets/backgrounds/title_house_bg.png');
    this.load.image('tree_upright', 'assets/sprites/tree_upright.png');
    this.load.image('prop_tree_rich', 'assets/sprites/prop_tree_rich.png');
    this.load.image('prop_bush', 'assets/sprites/prop_bush.png');
    this.load.image('prop_grandstand', 'assets/sprites/prop_grandstand.png');
    this.load.image('prop_chevron', 'assets/sprites/prop_chevron.png');
    this.load.image('prop_barrier', 'assets/sprites/prop_barrier.png');
    this.load.image('prop_slp_house_a', 'assets/sprites/prop_slp_house_a.png');
    this.load.image('prop_slp_house_b', 'assets/sprites/prop_slp_house_b.png');
    this.load.image('prop_slp_streetlight', 'assets/sprites/prop_slp_streetlight.png');
    this.load.image('prop_slp_turn_sign', 'assets/sprites/prop_slp_turn_sign.png');
    this.load.image('prop_slp_seg1_fence_warehouse', 'assets/sprites/prop_slp_seg1_fence_warehouse.png');
    this.load.image('prop_slp_seg1_white_truck', 'assets/sprites/prop_slp_seg1_white_truck.png');
    this.load.image('prop_slp_seg1_white_building', 'assets/sprites/prop_slp_seg1_white_building.png');
    this.load.image('prop_slp_seg1_stone_house', 'assets/sprites/prop_slp_seg1_stone_house.png');
    this.load.image('prop_slp_seg1_utility_pole', 'assets/sprites/prop_slp_seg1_utility_pole.png');
    this.load.image('prop_slp_seg3_food_cart', 'assets/sprites/prop_slp_seg3_food_cart.png');
    this.load.image('prop_slp_car_red_suv', 'assets/sprites/prop_slp_car_red_suv.png');
    this.load.image('prop_slp_car_red_beetle', 'assets/sprites/prop_slp_car_red_beetle.png');
    this.load.image('prop_slp_car_blue_mini', 'assets/sprites/prop_slp_car_blue_mini.png');
    this.load.image('prop_slp_car_sedan', 'assets/sprites/prop_slp_car_sedan.png');
    this.load.image('prop_slp_dark_van', 'assets/sprites/prop_slp_dark_van.png');
    this.load.image('prop_slp_white_suv', 'assets/sprites/prop_slp_white_suv.png');
    this.load.image('prop_slp_school_bus', 'assets/sprites/prop_slp_school_bus.png');
    this.load.image('prop_slp_alto_sign', 'assets/sprites/prop_slp_alto_sign.png');
    for (const wallTex of SLP_WALL_TEXTURE_LIST) {
      this.load.image(wallTex.key, wallTex.path);
    }
    this.load.image('prop_star_pillar', 'assets/sprites/prop_star_pillar.png');
    this.load.image('prop_cosmic_crystal', 'assets/sprites/prop_cosmic_crystal.png');
    this.load.image('prop_constanzo_vat', 'assets/sprites/prop_constanzo_vat.png');
    this.load.image('prop_constanzo_conveyor', 'assets/sprites/prop_constanzo_conveyor.png');
    this.load.image('prop_constanzo_sacks', 'assets/sprites/prop_constanzo_sacks.png');
    this.load.image('prop_tienda_display_case', 'assets/sprites/prop_tienda_display_case.png');
    this.load.image('prop_tienda_shelf', 'assets/sprites/prop_tienda_shelf.png');
    this.load.image('prop_tienda_counter', 'assets/sprites/prop_tienda_counter.png');
    this.load.image('prop_tienda_fountain', 'assets/sprites/prop_tienda_fountain.png');
    this.load.image('prop_tienda_dispenser', 'assets/sprites/prop_tienda_dispenser.png');
    this.load.image('prop_tienda_cone', 'assets/sprites/prop_tienda_cone.png');
    this.load.image('prop_tienda_puddle', 'assets/sprites/prop_tienda_puddle.png');
    this.load.image('prop_tienda_candy', 'assets/sprites/prop_tienda_candy.png');
    this.load.image('prop_fierreros_books', 'assets/sprites/prop_fierreros_books.png');
    this.load.image('prop_fierreros_fruit', 'assets/sprites/prop_fierreros_fruit.png');
    this.load.image('prop_fierreros_clothes', 'assets/sprites/prop_fierreros_clothes.png');
    this.load.image('prop_fierreros_train', 'assets/sprites/prop_fierreros_train.png');
    this.load.image('prop_fierreros_tires', 'assets/sprites/prop_fierreros_tires.png');
    this.load.image('item_box', 'assets/sprites/item_box.png');
    this.load.image('item_tea', 'assets/sprites/item_tea.png');
    this.load.image('item_chocolate', 'assets/sprites/item_chocolate.png');
    this.load.image('item_wrapper', 'assets/sprites/item_wrapper.png');
    this.load.image('item_trophy', 'assets/sprites/item_trophy.png');
    this.load.image('item_galaxia', 'assets/sprites/item_galaxia.png');
    this.load.image('item_lightning', 'assets/sprites/item_lightning.png');
    this.load.image('item_berry', 'assets/sprites/item_berry.png');
    this.load.image('item_acorn', 'assets/sprites/item_acorn.png');
    this.load.image('item_mud', 'assets/sprites/item_mud.png');
    this.load.image('item_shield', 'assets/sprites/item_shield.png');
    this.load.image('item_book', 'assets/sprites/item_book.png');
    this.load.image('item_book_open1', 'assets/sprites/item_book_open1.png');
    this.load.image('item_book_open2', 'assets/sprites/item_book_open2.png');
    this.load.image('prop_panchis_pug', 'assets/sprites/prop_panchis_pug.png');
    this.load.image('item_panchis', 'assets/sprites/item_panchis.png');

    const loadedKeys = new Set<string>();
    const loadAngles = (a: RacerAngleSet) => {
      const pairs: Array<[string, string]> = [
        [a.backKey, a.backPath],
        [a.back34Key, a.back34Path],
        [a.sideKey, a.sidePath],
        [a.front34Key, a.front34Path],
        [a.frontKey, a.frontPath],
      ];
      for (const [key, path] of pairs) {
        if (!loadedKeys.has(key)) {
          loadedKeys.add(key);
          this.load.image(key, path);
        }
      }
    };

    for (const r of RACERS) {
      loadAngles(r.angles);
      if (r.outfits) {
        for (const o of r.outfits) {
          loadAngles(o.angles);
        }
      }
    }
  }

  public create(): void {
    this.gameMode = 'solo';
    this.selectedTrackId = 'pradera';
    this.track = new CircuitTrack(this.selectedTrackId);
    this.phase = 'attract';
    this.paused = false;
    this.racePaused = false;
    this.orientationBlocked = false;
    this.prevGamepadPause = false;
    this.raceTime = 0;
    this.localFinishGraceTimer = -1;
    this.lastStreetName = '';
    this.countdownTimer = 0;
    this.lastCountdownStep = 4;
    this.karts = [];
    this.treeBillboards = [];
    this.sceneryBillboards = [];
    this.itemBoxes = [];
    this.mudHazards = [];
    this.projectiles = [];
    this.particles = [];
    this.lightningBolts = [];
    this.lightningFlashTimer = 0;
    this.liveCosmicHazards = [];
    this.meteorCrystalSprites = [];
    this.remotePackets.clear();
    this.activeOnlinePeers = [];

    this.audio.preload();

    // Initialize Mode-7 renderers (P1 full-screen or top half, P2 bottom half sharing baked buffers)
    this.mode7 = new Mode7Renderer(this, this.track, 'mode7_ground_tex');
    this.mode7P2 = new Mode7Renderer(
      this,
      this.track,
      'mode7_ground_p2_tex',
      this.mode7.getSharedBuffers()
    );
    this.mode7P2.setVisible(false);

    // 3D indoor corridor walls & ceiling for Tienda Constanzo
    this.tiendaWallLayer = new TiendaWallLayer(this);
    this.tiendaWallLayer.setVisible(false);

    // Continuous 3D outdoor street facade walls for Circuito Los Ángeles
    this.slpWallLayer = new SlpWallLayer(this);
    this.slpWallLayer.setVisible(false);

    // Viewport-clipped split-screen billboard renderer for 2P Local mode
    this.splitRenderer = new SplitBillboardRenderer(this);
    this.splitRenderer.setVisible(false);

    // Start/Finish overhead checkered archway graphics & 3D ramp/hazard layers
    this.rampGraphics = this.add.graphics().setDepth(32);
    this.archGraphics = this.add.graphics().setDepth(50);
    this.cosmicHazardGfx = this.add.graphics().setDepth(9520);
    this.gantrySignText = this.add
      .text(0, 0, 'FÁBRICA CONSTANZO', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#451a03',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setVisible(false)
      .setDepth(51);

    // Generate crisp pixel-art park boulevard lamp sprite for Parque Tangamanga
    this.ensureParkLampTexture();

    // Build roadside props & item boxes for active track
    this.buildTrackBillboards();

    // Screen-space projected particles (drift sparks, boost flames, grass puffs)
    this.fxGraphics = this.add.graphics().setDepth(9600);

    // Animated retro 16-bit title screen parade
    this.titleParade = new TitleParade(this);
    this.titleParade.setVisible(true);

    // Online session manager (BroadcastChannel same-origin live rooms)
    this.online = new OnlineSession({
      onLobbyChanged: (snap) => {
        if (this.phase === 'online_lobby') {
          if (snap.trackId !== this.selectedTrackId) {
            this.applyTrackSelection(snap.trackId, false);
          }
          this.ui.updateOnlineLobby(snap);
        }
      },
      onRaceStart: (payload) => {
        this.startOnlineRaceFromPayload(payload);
      },
      onRemoteKartState: (packet) => {
        this.remotePackets.set(packet.peerId, packet);
      },
      onRemoteItemEvent: (packet) => {
        this.spawnRemoteItemEvent(packet);
      },
      onRemoteRaceFinish: (payload) => {
        const remoteKart = this.karts.find((k) => k.remotePeerId === payload.peerId);
        if (remoteKart) {
          remoteKart.finished = true;
          remoteKart.lap = Math.max(remoteKart.lap, payload.lap);
          if (payload.finishTime > 0) {
            remoteKart.finishTime = payload.finishTime;
          }
        }
      },
    });

    // Setup keyboard
    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      x: kb.addKey(Phaser.Input.Keyboard.KeyCodes.X),
      enter: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
      r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      tab: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB),
    };

    // UI setup (singleton DOM controller)
    if (!this.ui) {
      this.ui = new RaceUI({
        onOpenMainMenu: () => this.openMainMenu(),
        onBackToTitle: () => this.returnToTitleScreen(),
        onSelectMode: (mode) => this.selectModeFromMainMenu(mode),
        onSelectTrack: (trackId) => this.applyTrackSelection(trackId, true),
        onSelectCup: () => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
        },
        onStartCup: (cupId) => this.startCup(cupId),
        onNextCupRace: () => this.advanceCupRace(),
        onOpenTrackSelect: () => this.openModeOrTrackSelect(),
        onSoloModeSelected: (isCupMode) => this.selectSoloSubMode(isCupMode),
        onSoloModeBackToMainMenu: () => this.returnToMainMenuFromModeSelect(),
        onTrackBackToSelect: () => this.handleTrackSelectBack(),
        onBackToAttract: () => this.returnToAttract(),
        onSelectRacer: (racerId) => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
          this.setPlayerRacer(racerId);
        },
        onSelectRacerP2: () => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
        },
        onToggleOutfit: (racerId, outfitIndex) => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
          this.titleParade?.setRacerOutfit(racerId, outfitIndex);
          if (this.phase === 'title') {
            this.spawnKarts(this.ui.getSelectedRacerId());
          }
        },
        onSecretUnlocked: (racerId) => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('finish', { volume: 0.72 });
          const cfg = RACERS.find((r) => r.id === racerId);
          if (cfg) {
            this.titleParade?.addRacer(cfg);
          }
          if (this.phase === 'title') {
            this.spawnKarts(this.ui.getSelectedRacerId());
          }
        },
        onOrientationBlocked: (blocked) => {
          this.orientationBlocked = blocked;
          if (blocked) {
            this.audio.updateEngine(0, false, false);
            setTouchControls(null);
          } else if (!this.racePaused && (this.phase === 'playing' || this.phase === 'countdown')) {
            this.enableRaceTouchControls();
          }
        },
        onStart: () => {
          this.cupMode = false;
          this.activeCupId = null;
          this.cupRaceIndex = 0;
          this.cupRosterIds = [];
          this.cupPoints.clear();
          this.startRace();
        },
        onRestart: () => {
          if (this.gameMode === 'online' && this.online.isHosting()) {
            const payload = this.online.startOnlineRace();
            if (payload) this.startOnlineRaceFromPayload(payload);
          } else if (this.cupMode && this.activeCupId) {
            this.startCup(this.activeCupId);
          } else {
            this.startRace();
          }
        },
        onReturnToSelect: () => {
          if (this.gameMode === 'online') {
            this.returnToOnlineLobby();
          } else {
            this.returnToTitle();
          }
        },
        onReturnToMainMenu: () => this.returnToAttractFromRace(),
        onUseItem: () => this.triggerPlayerItem(),
        onToggleMute: () => this.audio.toggleMute(),
        onPauseToggle: () => this.toggleRacePause(),
        onPauseResume: () => this.setRacePaused(false),
        onPauseRestart: () => {
          if (this.gameMode === 'online' && this.online.isHosting()) {
            const payload = this.online.startOnlineRace();
            if (payload) this.startOnlineRaceFromPayload(payload);
          } else {
            this.startRace();
          }
        },
        onPauseToSelect: () => {
          if (this.gameMode === 'online') {
            this.returnToOnlineLobby();
          } else {
            this.returnToTitle();
          }
        },
        onPauseToTitle: () => this.returnToAttractFromRace(),
        onOnlineCreateRoom: () => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
          const rId = this.ui.getSelectedRacerId();
          this.online.createRoom(rId, this.ui.getSelectedOutfitIndex(rId), this.selectedTrackId);
        },
        onOnlineJoinRoom: (code) => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
          const rId = this.ui.getSelectedRacerId();
          this.online.joinRoom(code, rId, this.ui.getSelectedOutfitIndex(rId));
        },
        onOnlineLeaveRoom: () => {
          this.audio.playSfx('click');
          this.online.leaveRoom(true);
        },
        onOnlineStartRace: () => {
          if (!this.online.isHosting()) return;
          const payload = this.online.startOnlineRace();
          if (payload) {
            this.startOnlineRaceFromPayload(payload);
          }
        },
        onOnlineBackToMenu: () => {
          this.online.leaveRoom(false);
          this.returnToAttractFromRace();
        },
        onOnlineSelectRacer: (racerId) => {
          this.audio.playSfx('click');
          this.online.updateLocalRacer(racerId, this.ui.getSelectedOutfitIndex(racerId));
        },
        onOnlineConfigureServer: (serverUrl) => {
          this.audio.unlockAndStartBgm();
          this.audio.playSfx('click');
          this.online.configureServer(serverUrl);
        },
        onOnlineSetNickname: (nickname) => {
          this.online.setNickname(nickname);
        },
        onOnlineToggleReady: () => {
          this.audio.playSfx('click');
          this.online.toggleReady();
        },
        onOnlineSetCup: (cupId) => {
          this.audio.playSfx('click');
          this.online.setCup(cupId, 0);
        },
      });
    }
    this.loadCupProgress();
    this.ui.setCupProgress(this.cupProgress);
    this.ui.setMutedIcon(this.audio.isMuted());

    // Register already-loaded Phaser item texture URLs with the HUD so item icons never show broken links
    const itemIconSources: Partial<Record<Exclude<ItemType, null>, string>> = {};
    for (const [itemId, meta] of Object.entries(ITEMS) as Array<
      [Exclude<ItemType, null>, (typeof ITEMS)[Exclude<ItemType, null>]]
    >) {
      if (this.textures.exists(meta.textureKey)) {
        const srcImg = this.textures.get(meta.textureKey).getSourceImage() as
          | HTMLImageElement
          | HTMLCanvasElement
          | undefined;
        if (srcImg && 'currentSrc' in srcImg) {
          const url = srcImg.currentSrc || srcImg.src;
          if (url && !url.startsWith('blob:')) {
            itemIconSources[itemId] = url;
          }
        }
      }
    }
    this.ui.registerItemIconSources(itemIconSources);

    // Spawn karts
    this.spawnKarts(this.ui.getSelectedRacerId());

    // Window keyboard fallback for synthetic touch-gamepad KeyboardEvents
    this.resetDomKeys();
    window.addEventListener('keydown', this.onWindowKeyDown);
    window.addEventListener('keyup', this.onWindowKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    // Resize listener
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', this.onWindowKeyDown);
      window.removeEventListener('keyup', this.onWindowKeyUp);
      window.removeEventListener('blur', this.onWindowBlur);
      this.resetDomKeys();
      this.scale.off('resize', this.handleResize, this);
      this.online?.dispose();
      this.audio?.stopTrackBolero(false);
      this.titleParade?.destroy();
      this.splitRenderer?.destroy();
      this.tiendaWallLayer?.destroy();
      this.slpWallLayer?.destroy();
      this.mode7?.destroy();
      this.mode7P2?.destroy();
      setTouchControls(null);
    });

    // Show animated retro Main Menu first
    this.ui.showAttract();
    this.ui.setStartReady(true);
    setTouchControls(null);

    // Sync camera & renderers to live viewport (covers any resize during preload)
    this.handleResize();

    // Hide loading overlay now that all textures and animations are ready
    const loadingEl = document.getElementById('loading-screen');
    if (loadingEl) {
      loadingEl.classList.add('hidden');
    }

    // Initial render frame
    this.syncVisuals(0.016);
    this.titleParade.update(0.016);

    // Register global debug/playtest handle
    this.registerGameHandle();
  }

  private ensureParkLampTexture(): void {
    const key = 'prop_park_lamp';
    if (this.textures.exists(key)) return;
    const canvasTex = this.textures.createCanvas(key, 64, 192);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 64, 192);

    // Soft warm golden light halo around the lantern
    const grad = ctx.createRadialGradient(32, 34, 4, 32, 34, 30);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
    grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.28)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 68);

    // Cast-iron decorative base & fluted post
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 174, 24, 16);
    ctx.fillStyle = '#475569';
    ctx.fillRect(22, 176, 20, 4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 158, 16, 16);
    ctx.fillStyle = '#334155';
    ctx.fillRect(26, 160, 4, 12);

    // Main vertical dark-iron pole with metallic highlight
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(28, 48, 8, 112);
    ctx.fillStyle = '#475569';
    ctx.fillRect(30, 50, 2, 108);

    // Crossbar ornament & golden collar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 54, 24, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(25, 46, 14, 4);

    // Ornate hexagonal park lantern globe
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 20, 24, 26);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(22, 22, 20, 22);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(25, 24, 10, 16);
    // Lantern vertical frame mullions
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(31, 22, 2, 22);
    // Pointed dark-iron lantern roof cap + finial
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(18, 16, 28, 5);
    ctx.fillRect(24, 11, 16, 5);
    ctx.fillRect(30, 6, 4, 5);

    canvasTex.refresh();
  }

  private buildTrackBillboards(): void {
    for (const t of this.treeBillboards) {
      t.sprite.destroy();
      t.shadow.destroy();
    }
    this.treeBillboards = [];

    for (const s of this.sceneryBillboards) {
      s.sprite.destroy();
      s.shadow?.destroy();
    }
    this.sceneryBillboards = [];

    for (const b of this.itemBoxes) {
      b.gfx.destroy();
      b.shadow.destroy();
    }
    this.itemBoxes = [];

    // Trees (meadow or urban sidewalk trees)
    for (const tree of this.track.trees) {
      const shadow = this.add.ellipse(0, 0, 44, 16, 0x0b1a0b, 0.38).setVisible(false);
      const texKey = tree.variant === 'rich' ? 'prop_tree_rich' : 'tree_upright';
      const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setVisible(false);
      this.treeBillboards.push({
        x: tree.x,
        y: tree.y,
        scale: tree.scale,
        texKey,
        sprite,
        shadow,
      });
    }

    // Meadow grandstands
    for (const stand of this.track.grandstands) {
      const shadow = this.add.ellipse(0, 0, 120, 26, 0x0b1220, 0.34).setVisible(false);
      const sprite = this.add.image(0, 0, 'prop_grandstand').setOrigin(0.5, 0.96).setVisible(false);
      this.sceneryBillboards.push({
        x: stand.x,
        y: stand.y,
        worldH: 96 * stand.scale,
        texH: 216,
        texKey: 'prop_grandstand',
        shadowW: 360,
        shadowH: 64,
        maxDepth: 2100,
        sprite,
        shadow,
      });
    }

    // Meadow bushes
    for (const bush of this.track.bushes) {
      const shadow = this.add.ellipse(0, 0, 32, 12, 0x0b1a0b, 0.34).setVisible(false);
      const sprite = this.add.image(0, 0, 'prop_bush').setOrigin(0.5, 0.94).setVisible(false);
      this.sceneryBillboards.push({
        x: bush.x,
        y: bush.y,
        worldH: 68 * bush.scale,
        texH: 256,
        texKey: 'prop_bush',
        shadowW: 210,
        shadowH: 52,
        maxDepth: 1650,
        sprite,
        shadow,
      });
    }

    // Meadow chevrons
    for (const chev of this.track.chevrons) {
      const shadow = this.add.ellipse(0, 0, 26, 10, 0x0b1220, 0.32).setVisible(false);
      const sprite = this.add
        .image(0, 0, 'prop_chevron')
        .setOrigin(0.5, 0.96)
        .setFlipX(chev.flipX)
        .setVisible(false);
      this.sceneryBillboards.push({
        x: chev.x,
        y: chev.y,
        worldH: 34,
        texH: 256,
        texKey: 'prop_chevron',
        flipX: chev.flipX,
        shadowW: 160,
        shadowH: 42,
        maxDepth: 1750,
        sprite,
        shadow,
      });
    }

    // Meadow guardrails
    for (const bar of this.track.barriers) {
      const sprite = this.add.image(0, 0, 'prop_barrier').setOrigin(0.5, 0.96).setVisible(false);
      this.sceneryBillboards.push({
        x: bar.x,
        y: bar.y,
        worldH: 22,
        texH: 144,
        texKey: 'prop_barrier',
        shadowW: 0,
        shadowH: 0,
        maxDepth: 1550,
        sprite,
        shadow: null,
      });
    }

    // Parque Tangamanga ornamental boulevard park lamps
    for (const lamp of this.track.roadsideLamps) {
      const shadow = this.add.ellipse(0, 0, 20, 8, 0x0b1a0b, 0.34).setVisible(false);
      const sprite = this.add.image(0, 0, 'prop_park_lamp').setOrigin(0.5, 0.96).setVisible(false);
      this.sceneryBillboards.push({
        x: lamp.x,
        y: lamp.y,
        worldH: 64,
        texH: 192,
        texKey: 'prop_park_lamp',
        shadowW: 54,
        shadowH: 18,
        maxDepth: 1750,
        sprite,
        shadow,
      });
    }

    // San Luis Potosí urban props (Segment 1 García Diego landmarks + neighborhood facades & poles)
    for (const u of this.track.urbanProps) {
      let texKey = 'prop_slp_streetlight';
      let worldH = 108 * u.scale;
      let texH = 256;
      let isPole = false;
      let shadowW = 280;
      let shadowH = 52;

      switch (u.kind) {
        case 'house_a':
          texKey = 'prop_slp_house_a';
          worldH = 118 * u.scale;
          texH = 256;
          break;
        case 'house_b':
          texKey = 'prop_slp_house_b';
          worldH = 68 * u.scale;
          texH = 128;
          break;
        case 'streetlight':
          texKey = 'prop_slp_streetlight';
          worldH = 108 * u.scale;
          texH = 256;
          isPole = true;
          shadowW = 75;
          shadowH = 24;
          break;
        case 'seg1_fence_warehouse':
          texKey = 'prop_slp_seg1_fence_warehouse';
          worldH = 172 * u.scale;
          texH = 256;
          shadowW = 340;
          shadowH = 56;
          break;
        case 'seg1_white_truck':
          texKey = 'prop_slp_seg1_white_truck';
          worldH = 110 * u.scale;
          texH = 512;
          shadowW = 240;
          shadowH = 50;
          break;
        case 'seg1_white_building':
          texKey = 'prop_slp_seg1_white_building';
          worldH = 142 * u.scale;
          texH = 256;
          shadowW = 340;
          shadowH = 54;
          break;
        case 'seg1_stone_house':
          texKey = 'prop_slp_seg1_stone_house';
          worldH = 148 * u.scale;
          texH = 256;
          shadowW = 300;
          shadowH = 54;
          break;
        case 'seg1_utility_pole':
          texKey = 'prop_slp_seg1_utility_pole';
          worldH = 136 * u.scale;
          texH = 256;
          isPole = true;
          shadowW = 68;
          shadowH = 22;
          break;
        case 'seg3_food_cart':
          texKey = 'prop_slp_seg3_food_cart';
          worldH = 62 * u.scale;
          texH = 256;
          shadowW = 190;
          shadowH = 44;
          break;
        case 'car_red_suv':
          texKey = 'prop_slp_car_red_suv';
          worldH = 52 * u.scale;
          texH = 256;
          shadowW = 220;
          shadowH = 48;
          break;
        case 'car_red_beetle':
          texKey = 'prop_slp_car_red_beetle';
          worldH = 46 * u.scale;
          texH = 256;
          shadowW = 200;
          shadowH = 46;
          break;
        case 'car_blue_mini':
          texKey = 'prop_slp_car_blue_mini';
          worldH = 46 * u.scale;
          texH = 256;
          shadowW = 200;
          shadowH = 46;
          break;
        case 'car_sedan':
          texKey = 'prop_slp_car_sedan';
          worldH = 46 * u.scale;
          texH = 256;
          shadowW = 210;
          shadowH = 46;
          break;
        case 'car_dark_van':
          texKey = 'prop_slp_dark_van';
          worldH = 52 * u.scale;
          texH = 256;
          shadowW = 220;
          shadowH = 48;
          break;
        case 'car_white_suv':
          texKey = 'prop_slp_white_suv';
          worldH = 52 * u.scale;
          texH = 220;
          shadowW = 220;
          shadowH = 48;
          break;
        case 'school_bus':
          texKey = 'prop_slp_school_bus';
          worldH = 74 * u.scale;
          texH = 248;
          shadowW = 250;
          shadowH = 56;
          break;
        case 'alto_sign':
          texKey = 'prop_slp_alto_sign';
          worldH = 66 * u.scale;
          texH = 256;
          isPole = true;
          shadowW = 54;
          shadowH = 18;
          break;
      }

      const shadow = isPole
        ? this.add.ellipse(0, 0, 18, 8, 0x0b1220, 0.28).setVisible(false)
        : this.add.ellipse(0, 0, 110, 24, 0x0b1220, 0.32).setVisible(false);
      const sprite = this.add
        .image(0, 0, texKey)
        .setOrigin(0.5, 0.96)
        .setFlipX(Boolean(u.flipX))
        .setVisible(false);
      this.sceneryBillboards.push({
        x: u.x,
        y: u.y,
        worldH,
        texH,
        texKey,
        flipX: Boolean(u.flipX),
        shadowW,
        shadowH,
        maxDepth: 2200,
        sprite,
        shadow,
      });
    }

    // San Luis Potosí yellow urban corner turn signs
    for (const sign of this.track.turnSigns) {
      const shadow = this.add.ellipse(0, 0, 20, 8, 0x0b1220, 0.3).setVisible(false);
      const sprite = this.add
        .image(0, 0, 'prop_slp_turn_sign')
        .setOrigin(0.5, 0.96)
        .setFlipX(sign.flipX)
        .setVisible(false);
      this.sceneryBillboards.push({
        x: sign.x,
        y: sign.y,
        worldH: 48,
        texH: 256,
        texKey: 'prop_slp_turn_sign',
        flipX: sign.flipX,
        shadowW: 90,
        shadowH: 28,
        maxDepth: 1800,
        sprite,
        shadow,
      });
    }

    // Autopista Arcoíris cosmic props (golden star guardrail pillars & floating neon crystals)
    for (const c of this.track.cosmicProps) {
      const isPillar = c.kind === 'star_pillar';
      const texKey = isPillar ? 'prop_star_pillar' : 'prop_cosmic_crystal';
      const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setVisible(false);
      this.sceneryBillboards.push({
        x: c.x,
        y: c.y,
        worldH: isPillar ? 46 * c.scale : 112 * c.scale,
        texH: 256,
        texKey,
        shadowW: 0,
        shadowH: 0,
        maxDepth: isPillar ? 1900 : 2300,
        sprite,
        shadow: null,
      });
    }

    // Fábrica Constanzo chocolate factory props (giant copper vats, conveyor belts, cocoa sacks & steam vents)
    for (const f of this.track.factoryProps) {
      const texKey =
        f.kind === 'vat'
          ? 'prop_constanzo_vat'
          : f.kind === 'conveyor'
          ? 'prop_constanzo_conveyor'
          : 'prop_constanzo_sacks';
      const worldH =
        f.kind === 'vat' ? 98 * f.scale : f.kind === 'conveyor' ? 76 * f.scale : 72 * f.scale;
      const shadow = this.add.ellipse(0, 0, 96, 22, 0x2b1206, 0.36).setVisible(false);
      const sprite = this.add
        .image(0, 0, texKey)
        .setOrigin(0.5, 0.96)
        .setFlipX(Boolean(f.flipX))
        .setVisible(false);
      this.sceneryBillboards.push({
        x: f.x,
        y: f.y,
        worldH,
        texH: 256,
        texKey,
        flipX: Boolean(f.flipX),
        shadowW: 210,
        shadowH: 46,
        maxDepth: 2200,
        sprite,
        shadow,
      });
    }

    // Tienda Constanzo indoor candy & chocolate store props
    for (const tp of this.track.tiendaProps) {
      const texKey =
        tp.kind === 'display_case'
          ? 'prop_tienda_display_case'
          : tp.kind === 'shelf'
          ? 'prop_tienda_shelf'
          : tp.kind === 'counter'
          ? 'prop_tienda_counter'
          : tp.kind === 'fountain'
          ? 'prop_tienda_fountain'
          : tp.kind === 'dispenser'
          ? 'prop_tienda_dispenser'
          : tp.kind === 'cone'
          ? 'prop_tienda_cone'
          : 'prop_tienda_candy';
      const isCone = tp.kind === 'cone';
      const isCandy = tp.kind === 'candy';
      const worldH =
        tp.kind === 'shelf'
          ? 96 * tp.scale
          : tp.kind === 'fountain'
          ? 84 * tp.scale
          : tp.kind === 'dispenser'
          ? 70 * tp.scale
          : tp.kind === 'display_case'
          ? 66 * tp.scale
          : tp.kind === 'counter'
          ? 62 * tp.scale
          : isCone
          ? 28 * tp.scale
          : 16 * tp.scale;
      const texH = isCandy ? 128 : 256;
      const shadow = isCandy
        ? null
        : this.add
            .ellipse(0, 0, isCone ? 28 : 96, isCone ? 9 : 22, 0x2b1206, 0.34)
            .setVisible(false);
      const sprite = this.add
        .image(0, 0, texKey)
        .setOrigin(0.5, isCandy ? 0.85 : 0.96)
        .setFlipX(Boolean(tp.flipX))
        .setVisible(false);
      this.sceneryBillboards.push({
        x: tp.x,
        y: tp.y,
        worldH,
        texH,
        texKey,
        flipX: Boolean(tp.flipX),
        shadowW: isCone ? 52 : tp.kind === 'display_case' || tp.kind === 'counter' ? 230 : 175,
        shadowH: isCone ? 15 : 42,
        maxDepth: isCone || isCandy ? 1750 : 2200,
        sprite,
        shadow,
      });
    }

    // Tianguis Los Fierreros market stalls (puestos de libros, frutas, ropa) & painted tire barriers
    this.fierrerosTrainBillboard = null;
    for (const tp of this.track.tianguisProps) {
      const texKey =
        tp.kind === 'books'
          ? 'prop_fierreros_books'
          : tp.kind === 'fruit'
          ? 'prop_fierreros_fruit'
          : tp.kind === 'clothes'
          ? 'prop_fierreros_clothes'
          : 'prop_fierreros_tires';
      const isTires = tp.kind === 'tires';
      const worldH = isTires ? 30 * tp.scale : 84 * tp.scale;
      const shadow = this.add.ellipse(0, 0, isTires ? 36 : 98, isTires ? 10 : 24, 0x1c1917, 0.36).setVisible(false);
      const sprite = this.add
        .image(0, 0, texKey)
        .setOrigin(0.5, 0.96)
        .setFlipX(Boolean(tp.flipX))
        .setVisible(false);
      this.sceneryBillboards.push({
        x: tp.x,
        y: tp.y,
        worldH,
        texH: 256,
        texKey,
        flipX: Boolean(tp.flipX),
        shadowW: isTires ? 58 : 196,
        shadowH: isTires ? 16 : 44,
        maxDepth: isTires ? 1850 : 2250,
        sprite,
        shadow,
      });
    }

    // Occasional freight train chugging along the right-hand parallel railroad track on Los Fierreros
    if (this.track.theme === 'tianguis_fierreros' && this.track.points.length > 0) {
      const pt0 = this.track.points[0];
      const railOff = this.track.roadHalfWidth + 18 + 34;
      const shadow = this.add.ellipse(0, 0, 128, 30, 0x0f172a, 0.44).setVisible(false);
      const sprite = this.add.image(0, 0, 'prop_fierreros_train').setOrigin(0.5, 0.96).setVisible(false);
      this.fierrerosTrainBillboard = {
        x: pt0.x + pt0.nx * railOff,
        y: pt0.y + pt0.ny * railOff,
        worldH: 94,
        texH: 256,
        texKey: 'prop_fierreros_train',
        shadowW: 220,
        shadowH: 48,
        maxDepth: 2350,
        sprite,
        shadow,
      };
      this.sceneryBillboards.push(this.fierrerosTrainBillboard);
    }

    // Track 3D item boxes
    for (let i = 0; i < this.track.itemBoxSpawns.length; i++) {
      const sp = this.track.itemBoxSpawns[i];
      const shadow = this.add.ellipse(0, 0, 26, 10, 0x0b1220, 0.35).setVisible(false);
      const gfx = this.add.graphics().setVisible(false);
      this.itemBoxes.push({
        x: sp.x,
        y: sp.y,
        gfx,
        shadow,
        respawnTimer: 0,
        phase: i * 0.7,
      });
    }

    // On-track meteor crystal hazard sprites (Autopista Arcoíris)
    for (const s of this.meteorCrystalSprites) {
      s.destroy();
    }
    this.meteorCrystalSprites = [];
    for (const h of this.track.cosmicHazards) {
      if (h.kind === 'meteor_crystal') {
        const sprite = this.add
          .image(0, 0, 'prop_cosmic_crystal')
          .setOrigin(0.5, 0.92)
          .setVisible(false);
        this.meteorCrystalSprites.push(sprite);
      }
    }

    this.tiendaWallLayer?.rebuildForTrack(this.track);
    this.slpWallLayer?.rebuildForTrack(this.track);
    this.spawnTrackStaticHazards();
    this.spawnTrackPanchis();
  }

  private clearPanchisEntities(): void {
    for (const p of this.panchisEntities) {
      p.sprite?.destroy();
      p.shadow?.destroy();
      p.alertText?.destroy();
    }
    this.panchisEntities = [];
  }

  private attachPanchisVisuals(p: PanchisEntity): void {
    p.shadow = this.add.ellipse(0, 0, 36, 12, 0x0b1220, 0.42).setVisible(false);
    p.sprite = this.add.image(0, 0, 'prop_panchis_pug').setOrigin(0.5, 0.94).setVisible(false);
    p.alertText = this.add
      .text(0, 0, '! ¡BARK!', {
        fontFamily: 'Silkscreen, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ff4d6d',
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setVisible(false);
  }

  private spawnTrackPanchis(): void {
    this.clearPanchisEntities();
    const sp = this.track.panchisSpawns[0];
    if (sp) {
      const entity = createTrackPanchis(sp, 0);
      this.attachPanchisVisuals(entity);
      this.panchisEntities.push(entity);
    }
  }

  private spawnItemPanchis(kart: KartEntity): void {
    // Only one Panchis may exist on the track at a time: despawn any existing Panchis first
    for (const prev of this.panchisEntities) {
      for (let s = 0; s < 8; s++) {
        const ang = (Math.PI * 2 * s) / 8;
        this.spawnParticle(
          prev.x,
          prev.y,
          14,
          Math.cos(ang) * 75,
          Math.sin(ang) * 75,
          36,
          4.2,
          0xfef08a,
          0.3
        );
      }
    }
    this.clearPanchisEntities();

    const cos = Math.cos(kart.angle);
    const sin = Math.sin(kart.angle);
    const startX = Phaser.Math.Clamp(kart.x + cos * 62, 90, this.track.worldWidth - 90);
    const startY = Phaser.Math.Clamp(kart.y + sin * 62, 90, this.track.worldHeight - 90);
    const entity = createItemPanchis(
      startX,
      startY,
      this.track,
      kart.config.id,
      ++this.panchisItemSeq
    );
    this.attachPanchisVisuals(entity);
    this.panchisEntities.push(entity);
  }

  private spawnTrackStaticHazards(): void {
    // Clear any previously spawned persistent track hazards before adding current track's
    for (let i = this.mudHazards.length - 1; i >= 0; i--) {
      if (this.mudHazards[i].persistent) {
        this.mudHazards[i].sprite.destroy();
        this.mudHazards.splice(i, 1);
      }
    }
    for (const pud of this.track.tiendaPuddles) {
      const sprite = this.add
        .image(0, 0, 'prop_tienda_puddle')
        .setOrigin(0.5, 0.72)
        .setVisible(false);
      this.mudHazards.push({
        kind: 'chocolate_puddle',
        x: pud.x,
        y: pud.y,
        ownerId: '__track__',
        graceTimer: 0,
        persistent: true,
        kartCooldowns: new Map<string, number>(),
        sprite,
      });
    }
  }

  public applyTrackSelection(trackId: TrackId, notifyOnline: boolean): void {
    if (this.selectedTrackId === trackId) return;
    this.selectedTrackId = trackId;
    this.audio.playSfx('click');
    this.track = new CircuitTrack(trackId);
    this.mode7.rebuildTrack(this.track);
    this.mode7P2.rebuildTrack(this.track, this.mode7.getSharedBuffers());
    this.buildTrackBillboards();
    if (notifyOnline && this.gameMode === 'online' && this.online?.isHosting()) {
      this.online.setTrackId(trackId);
    }
    if (this.phase === 'title') {
      this.spawnKarts(this.ui.getSelectedRacerId());
      this.syncVisuals(0.016);
    }
  }

  private applyViewportLayout(width: number, height: number): void {
    const isSplitRace =
      this.gameMode === 'local' &&
      (this.phase === 'countdown' || this.phase === 'playing' || this.phase === 'gameover');

    if (isSplitRace) {
      const halfH = Math.floor(height * 0.5);
      this.mode7?.setViewport(0, 0, width, halfH);
      this.mode7?.setVisible(true);
      this.mode7P2?.setViewport(0, halfH, width, height - halfH);
      this.mode7P2?.setVisible(true);
      this.tiendaWallLayer?.setVisible(false);
      this.slpWallLayer?.setVisible(false);
      this.splitRenderer?.resize(width, height);
      this.splitRenderer?.setVisible(true);
      this.hideSinglePlayerBillboards();
    } else {
      this.mode7?.setViewport(0, 0, width, height);
      this.mode7?.setVisible(true);
      this.mode7P2?.setVisible(false);
      this.tiendaWallLayer?.setViewport(0, 0, width, height);
      this.tiendaWallLayer?.setVisible(this.track.theme === 'tienda_constanzo');
      this.slpWallLayer?.setViewport(0, 0, width, height);
      this.slpWallLayer?.setVisible(this.track.theme === 'urban_slp');
      this.splitRenderer?.setVisible(false);
    }
  }

  private hideSinglePlayerBillboards(): void {
    this.rampGraphics?.clear();
    this.archGraphics.clear();
    this.cosmicHazardGfx?.clear();
    this.fxGraphics.clear();
    for (const s of this.meteorCrystalSprites) {
      s.setVisible(false);
    }
    for (const p of this.panchisEntities) {
      p.sprite?.setVisible(false);
      p.shadow?.setVisible(false);
      p.alertText?.setVisible(false);
    }
    for (const t of this.treeBillboards) {
      t.sprite.setVisible(false);
      t.shadow.setVisible(false);
    }
    for (const s of this.sceneryBillboards) {
      s.sprite.setVisible(false);
      s.shadow?.setVisible(false);
    }
    for (const b of this.itemBoxes) {
      b.gfx.clear();
      b.gfx.setVisible(false);
      b.shadow.setVisible(false);
    }
    for (const m of this.mudHazards) m.sprite.setVisible(false);
    for (const p of this.projectiles) p.sprite.setVisible(false);
    for (const k of this.karts) {
      k.sprite.setVisible(false);
      k.shadow.setVisible(false);
      k.shieldSprite.setVisible(false);
    }
  }

  private handleResize = (gameSize?: Phaser.Structs.Size): void => {
    const w = Math.max(320, Math.round(gameSize ? gameSize.width : this.scale.width));
    const h = Math.max(240, Math.round(gameSize ? gameSize.height : this.scale.height));
    if (this.cameras?.main) {
      this.cameras.main.setViewport(0, 0, w, h);
    }
    this.applyViewportLayout(w, h);
    this.titleParade?.resize(w, h);
    if (this.phase === 'attract' || this.phase === 'main_menu' || this.phase === 'online_lobby') {
      this.titleParade?.update(0);
    } else if (this.karts.length > 0) {
      this.syncVisuals(0);
    }
  };

  private spawnKarts(playerRacerId: string): void {
    for (const k of this.karts) {
      k.sprite.destroy();
      k.shadow.destroy();
      k.shieldSprite.destroy();
    }
    this.karts = [];

    const activeRacers = this.ui
      ? this.ui.getVisibleRacers()
      : RACERS.filter((r) => !r.hidden);

    const p2RacerId = this.ui ? this.ui.getSelectedRacerP2Id() : activeRacers[1]?.id ?? activeRacers[0].id;

    interface SpawnSlot {
      cfg: RacerConfig;
      isPlayer: boolean;
      playerSlot?: 1 | 2;
      remotePeerId?: string;
      remoteNickname?: string;
      outfitIdx?: number;
    }

    const shufflePool = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const slots: SpawnSlot[] = [];
    const p1Cfg = activeRacers.find((r) => r.id === playerRacerId) ?? activeRacers[0];
    slots.push({ cfg: p1Cfg, isPlayer: true, playerSlot: 1 });

    if (this.gameMode === 'local') {
      const p2Cfg = activeRacers.find((r) => r.id === p2RacerId) ?? activeRacers[1] ?? activeRacers[0];
      slots.push({ cfg: p2Cfg, isPlayer: true, playerSlot: 2 });
      const aiNeeded = Math.max(0, MAX_AI_RACE_RACERS - slots.length);
      if (this.cupMode && this.cupRosterIds.length > 0) {
        for (const rid of this.cupRosterIds) {
          if (slots.length >= MAX_AI_RACE_RACERS) break;
          if (rid === p1Cfg.id || rid === p2Cfg.id) continue;
          const cfg = activeRacers.find((r) => r.id === rid);
          if (cfg) slots.push({ cfg, isPlayer: false });
        }
      }
      if (slots.length < MAX_AI_RACE_RACERS) {
        const used = new Set(slots.map((s) => s.cfg.id));
        const aiPool = shufflePool(activeRacers.filter((r) => !used.has(r.id)));
        for (const r of aiPool.slice(0, aiNeeded - (slots.length - 2))) {
          slots.push({ cfg: r, isPlayer: false });
        }
      }
      if (this.cupMode && this.cupRosterIds.length === 0) {
        this.cupRosterIds = slots.map((s) => s.cfg.id);
      }
    } else if (this.gameMode === 'online' && this.activeOnlinePeers.length > 0) {
      const usedIds = new Set<string>([p1Cfg.id]);
      for (const peer of this.activeOnlinePeers) {
        if (peer.peerId === this.online.localPeerId) continue;
        const cfg = RACERS.find((r) => r.id === peer.racerId) ?? activeRacers[0];
        usedIds.add(cfg.id);
        slots.push({
          cfg,
          isPlayer: false,
          remotePeerId: peer.peerId,
          remoteNickname: peer.nickname,
          outfitIdx: peer.outfitIndex,
        });
      }
      const targetTotal = Math.max(slots.length, MAX_AI_RACE_RACERS);
      for (const r of activeRacers) {
        if (slots.length >= targetTotal) break;
        if (usedIds.has(r.id)) continue;
        slots.push({ cfg: r, isPlayer: false });
      }
    } else {
      const aiNeeded = Math.max(0, MAX_AI_RACE_RACERS - slots.length);
      if (this.cupMode && this.cupRosterIds.length > 0) {
        for (const rid of this.cupRosterIds) {
          if (slots.length >= MAX_AI_RACE_RACERS) break;
          if (rid === p1Cfg.id) continue;
          const cfg = activeRacers.find((r) => r.id === rid);
          if (cfg) slots.push({ cfg, isPlayer: false });
        }
      }
      if (slots.length < MAX_AI_RACE_RACERS) {
        const used = new Set(slots.map((s) => s.cfg.id));
        const aiPool = shufflePool(activeRacers.filter((r) => !used.has(r.id)));
        for (const r of aiPool.slice(0, aiNeeded - (slots.length - 1))) {
          slots.push({ cfg: r, isPlayer: false });
        }
      }
      if (this.cupMode && this.cupRosterIds.length === 0) {
        this.cupRosterIds = slots.map((s) => s.cfg.id);
      }
    }

    this.ui?.setTotalRacers(slots.length);

    const sf = this.track.points[this.track.startIndex];
    const totalRacers = slots.length;
    const gridSlots = slots.map((_, idx) => ({
      back: 48 + (totalRacers - 1 - idx) * 38,
      lat: idx % 2 === 0 ? -52 : 52,
    }));
    const aiLanes = [0, -52, 46, -20, 24, -4, 34, -34, 12, -44, 40, -14, 28, -26, 18, -38, 8, -30];
    const aiSkills = [1.0, 0.96, 0.95, 0.93, 0.92, 0.91, 0.9, 0.89, 0.88, 0.87, 0.86, 0.85, 0.84, 0.83, 0.82, 0.81, 0.8, 0.79];

    slots.forEach((entry, idx) => {
      const cfg = entry.cfg;
      const slot = gridSlots[idx];
      const x = sf.x - sf.tx * slot.back + sf.nx * slot.lat;
      const y = sf.y - sf.ty * slot.back + sf.ny * slot.lat;
      const outfitIdx =
        entry.outfitIdx !== undefined
          ? entry.outfitIdx
          : this.ui
          ? this.ui.getSelectedOutfitIndex(cfg.id)
          : 0;
      const outfit = getRacerOutfit(cfg, outfitIdx);

      const shadow = this.add.ellipse(0, 0, 56, 18, 0x0b1220, 0.42).setVisible(false);
      const sprite = this.add
        .image(0, 0, outfit.angles.backKey)
        .setOrigin(0.5, 0.94)
        .setVisible(false);
      const shieldSprite = this.add
        .image(0, 0, 'item_shield')
        .setOrigin(0.5, 0.5)
        .setAlpha(0.68)
        .setVisible(false);

      const q = this.track.query(x, y);
      this.karts.push({
        config: cfg,
        angles: outfit.angles,
        iconPath: outfit.iconPath,
        isPlayer: entry.isPlayer,
        playerSlot: entry.playerSlot,
        remotePeerId: entry.remotePeerId,
        remoteNickname: entry.remoteNickname,
        sprite,
        shadow,
        shieldSprite,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: sf.angle,
        steerVisual: 0,
        visualSlip: 0,
        spinAngle: 0,
        bumpSpinVel: 0,
        perspectiveSector: 0,
        speed: 0,
        drifting: false,
        driftDir: 0,
        driftCharge: 0,
        driftStage: 0,
        hopTimer: 0,
        jumpZ: 0,
        jumpVz: 0,
        airborne: false,
        overGap: false,
        boostPadCooldown: 0,
        rampCooldown: 0,
        speedLineTimer: 0,
        cosmicHazardCooldown: 0,
        boostTimer: 0,
        shieldTimer: 0,
        starTimer: 0,
        shrinkTimer: 0,
        shrinkScale: 1,
        stunTimer: 0,
        offRoad: false,
        item: null,
        lap: 1,
        maxSector: 0,
        lastProgress: q.progress,
        progress: q.progress,
        finished: false,
        finishTime: 0,
        rank: slots.length - idx,
        aiLaneOffset: aiLanes[idx] ?? 0,
        aiSkill: aiSkills[idx] ?? 0.9,
        aiItemCooldown: 2.0 + idx * 0.8,
        sparkAccum: 0,
        rescueTimer: 0,
        rescueFlashTimer: 0,
        rescueZ: 0,
        rescueTargetX: x,
        rescueTargetY: y,
        rescueTargetAngle: sf.angle,
        rescueRepositioned: false,
        rescueFallMode: false,
      });
    });

    const p1 = this.getPlayerKart(1);
    if (p1) {
      this.camAngle = p1.angle;
      this.camBackDist = CAM_BACK_DIST;
    }
    const p2 = this.getPlayerKart(2);
    if (p2) {
      this.camAngleP2 = p2.angle;
      this.camBackDistP2 = CAM_BACK_DIST;
    }
  }

  private setPlayerRacer(racerId: string): void {
    if (this.phase !== 'title') return;
    this.spawnKarts(racerId);
  }

  public openMainMenu(): void {
    if (this.phase !== 'attract') return;
    if (document.activeElement instanceof HTMLElement && document.activeElement.tagName !== 'INPUT') {
      document.activeElement.blur();
    }
    this.phase = 'main_menu';
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.titleParade?.setVisible(true);
    this.ui.showMainMenu();
  }

  public returnToTitleScreen(): void {
    if (this.phase !== 'main_menu') return;
    this.phase = 'attract';
    this.audio.playSfx('click');
    this.titleParade?.setVisible(true);
    this.ui.showAttract();
    this.titleParade?.update(0.016);
  }

  /**
   * Modes are selected from the dedicated Main Menu (also accepts attract for script shortcuts).
   */
  public selectModeFromMainMenu(mode: GameMode): void {
    if (this.phase !== 'main_menu' && this.phase !== 'attract') return;
    if (document.activeElement instanceof HTMLElement && document.activeElement.tagName !== 'INPUT') {
      document.activeElement.blur();
    }
    this.gameMode = mode;
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.titleParade?.setVisible(false);

    if (mode === 'online') {
      this.phase = 'online_lobby';
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.ui.showOnlineLobby(this.online.getSnapshot());
      return;
    }

    this.phase = 'title';
    this.applyViewportLayout(this.scale.width, this.scale.height);
    this.spawnKarts(this.ui.getSelectedRacerId());
    this.ui.showTitle(mode);
    this.syncVisuals(0.016);
  }

  public openModeOrTrackSelect(): void {
    if (this.phase !== 'title') return;
    if (this.gameMode === 'solo') {
      this.phase = 'mode_select';
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click');
      this.ui.showSoloModeSelect();
      return;
    }
    this.openTrackSelect();
  }

  public selectSoloSubMode(isCupMode: boolean): void {
    if (this.phase !== 'mode_select') return;
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.ui.setTrackSelectionTab(isCupMode);
    this.phase = 'track_select';
    this.ui.showTrackSelect();
  }

  public returnToMainMenuFromModeSelect(): void {
    if (this.phase !== 'mode_select') return;
    this.phase = 'main_menu';
    this.audio.playSfx('click');
    this.applyViewportLayout(this.scale.width, this.scale.height);
    this.titleParade?.setVisible(true);
    this.ui.showMainMenu();
    this.titleParade?.update(0.016);
  }

  public handleTrackSelectBack(): void {
    if (this.gameMode === 'solo') {
      this.phase = 'mode_select';
      this.audio.playSfx('click');
      this.ui.showSoloModeSelect();
      return;
    }
    this.returnToTitle();
  }

  public openTrackSelect(): void {
    if (this.phase !== 'title' && this.phase !== 'mode_select') return;
    this.phase = 'track_select';
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');
    this.ui.showTrackSelect();
  }

  public returnToAttract(): void {
    if (this.phase !== 'title' && this.phase !== 'online_lobby') return;
    this.online?.leaveRoom(false);
    this.phase = 'main_menu';
    this.audio.playSfx('click');
    this.applyViewportLayout(this.scale.width, this.scale.height);
    this.titleParade?.setVisible(true);
    this.ui.showMainMenu();
    this.titleParade?.update(0.016);
  }

  private loadCupProgress(): void {
    try {
      const raw = window.localStorage?.getItem(STORAGE_CUP_PROGRESS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<CupProgressData>;
      const validIds = new Set<CupId>(CUPS.map((c) => c.id));
      const wonCups: CupId[] = Array.isArray(parsed.wonCups)
        ? parsed.wonCups.filter((id): id is CupId => typeof id === 'string' && validIds.has(id as CupId))
        : [];
      const bestPoints: Partial<Record<CupId, number>> = {};
      if (parsed.bestPoints && typeof parsed.bestPoints === 'object') {
        for (const [k, v] of Object.entries(parsed.bestPoints)) {
          if (validIds.has(k as CupId) && typeof v === 'number' && Number.isFinite(v)) {
            bestPoints[k as CupId] = v;
          }
        }
      }
      const allStandardWon = STANDARD_CUP_IDS.every((id) => wonCups.includes(id));
      this.cupProgress = {
        wonCups,
        bestPoints,
        polvoCosmicoUnlocked: Boolean(parsed.polvoCosmicoUnlocked) || allStandardWon,
      };
    } catch {
      // Ignore storage/parse errors
    }
  }

  private saveCupProgress(): void {
    try {
      window.localStorage?.setItem(STORAGE_CUP_PROGRESS_KEY, JSON.stringify(this.cupProgress));
    } catch {
      // Ignore storage errors
    }
  }

  public startCup(cupId: CupId): void {
    const cup = CUPS.find((c) => c.id === cupId);
    if (!cup) return;
    if (cup.unlockable && !this.cupProgress.polvoCosmicoUnlocked) return;

    this.cupMode = true;
    this.activeCupId = cup.id;
    this.cupRaceIndex = 0;
    this.cupRosterIds = [];
    this.cupPoints.clear();

    const firstTrack = cup.tracks[0] ?? 'pradera';
    this.ui.selectTrack(firstTrack, false);
    this.applyTrackSelection(firstTrack, false);
    this.startRace();
  }

  public advanceCupRace(): void {
    if (!this.cupMode || !this.activeCupId) {
      this.startRace();
      return;
    }
    const cup = CUPS.find((c) => c.id === this.activeCupId);
    if (!cup) {
      this.startRace();
      return;
    }

    // Online Cup: the host drives progression; guests wait for the synchronized START_RACE.
    if (this.gameMode === 'online') {
      if (!this.online?.isHosting()) {
        return;
      }
      const nextIdx = this.cupRaceIndex + 1;
      if (nextIdx >= cup.tracks.length) {
        // Cup finished → restart the same cup from race 1, broadcast to the room.
        this.online.setCup(cup.id, 0);
        const payload = this.online.startOnlineRace();
        if (payload) this.startOnlineRaceFromPayload(payload);
        return;
      }
      this.online.setCup(cup.id, nextIdx);
      const payload = this.online.startOnlineRace();
      if (payload) this.startOnlineRaceFromPayload(payload);
      return;
    }

    const nextIdx = this.cupRaceIndex + 1;
    if (nextIdx >= cup.tracks.length) {
      this.startCup(cup.id);
      return;
    }
    this.cupRaceIndex = nextIdx;
    const nextTrack = cup.tracks[nextIdx];
    this.ui.selectTrack(nextTrack, false);
    this.applyTrackSelection(nextTrack, false);
    this.startRace();
  }

  public returnToAttractFromRace(): void {
    this.racePaused = false;
    this.paused = false;
    this.phase = 'main_menu';
    this.online?.leaveRoom(false);
    this.activeOnlinePeers = [];
    this.remotePackets.clear();
    this.cupMode = false;
    this.activeCupId = null;
    this.cupRaceIndex = 0;
    this.cupRosterIds = [];
    this.cupPoints.clear();
    this.lastRaceStandings = [];
    this.audio.stopTrackBolero(true);
    this.audio.playSfx('click');
    this.audio.updateEngine(0, false, false);
    setTouchControls(null);

    for (const m of this.mudHazards) m.sprite.destroy();
    this.mudHazards = [];
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];
    this.particles = [];
    this.lightningBolts = [];
    this.lightningFlashTimer = 0;
    this.fxGraphics.clear();

    this.applyViewportLayout(this.scale.width, this.scale.height);
    this.spawnKarts(this.ui.getSelectedRacerId());
    this.titleParade?.setVisible(true);
    this.ui.showMainMenu();
    this.titleParade?.update(0.016);
  }

  public returnToOnlineLobby(): void {
    this.racePaused = false;
    this.paused = false;
    this.phase = 'online_lobby';
    this.cupMode = false;
    this.activeCupId = null;
    this.cupRaceIndex = 0;
    this.cupRosterIds = [];
    this.audio.stopTrackBolero(true);
    this.audio.playSfx('click');
    this.audio.updateEngine(0, false, false);
    this.titleParade?.setVisible(false);
    setTouchControls(null);

    for (const m of this.mudHazards) m.sprite.destroy();
    this.mudHazards = [];
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];
    this.particles = [];
    this.lightningBolts = [];
    this.lightningFlashTimer = 0;
    this.fxGraphics.clear();

    this.applyViewportLayout(this.scale.width, this.scale.height);
    this.ui.showOnlineLobby(this.online.getSnapshot());
  }

  public returnToTitle(): void {
    this.racePaused = false;
    this.paused = false;
    this.phase = 'title';
    this.cupMode = false;
    this.activeCupId = null;
    this.cupRaceIndex = 0;
    this.cupRosterIds = [];
    this.cupPoints.clear();
    this.audio.stopTrackBolero(true);
    this.audio.playSfx('click');
    this.audio.updateEngine(0, false, false);
    this.titleParade?.setVisible(false);
    setTouchControls(null);

    for (const m of this.mudHazards) m.sprite.destroy();
    this.mudHazards = [];
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];
    this.particles = [];
    this.lightningBolts = [];
    this.lightningFlashTimer = 0;
    this.fxGraphics.clear();

    this.applyViewportLayout(this.scale.width, this.scale.height);
    this.spawnKarts(this.ui.getSelectedRacerId());
    this.ui.showTitle(this.gameMode);
  }

  private enableRaceTouchControls(): void {
    if (this.gameMode === 'local') {
      setTouchControls(null);
      return;
    }
    setTouchControls({
      dpad: 'arrows',
      a: { label: 'ACELERAR', key: 'W' },
      b: { label: 'DERRAPE', key: 'Space' },
      x: { label: 'OBJETO', key: 'E' },
    });
  }

  public toggleRacePause(): void {
    if (this.phase !== 'playing' && this.phase !== 'countdown') return;
    this.setRacePaused(!this.racePaused);
  }

  public setRacePaused(paused: boolean): void {
    if (paused && this.phase !== 'playing' && this.phase !== 'countdown') return;
    if (this.racePaused === paused) return;
    this.racePaused = paused;
    this.paused = paused;
    this.audio.playSfx('click');
    if (paused) {
      this.resetDomKeys();
      this.audio.updateEngine(0, false, false);
      setTouchControls(null);
      this.ui.showPause(true, this.gameMode);
    } else {
      this.ui.showPause(false, this.gameMode);
      if (this.phase === 'playing' || this.phase === 'countdown') {
        this.enableRaceTouchControls();
      }
    }
  }

  private startOnlineRaceFromPayload(payload: OnlineRaceStartPayload): void {
    this.gameMode = 'online';
    this.activeOnlinePeers = payload.peers;
    this.remotePackets.clear();

    // ── Online Cup support ────────────────────────────────────────────────
    const cupId = payload.cupId ?? null;
    const cup = cupId ? CUPS.find((c) => c.id === cupId) : undefined;
    if (cup) {
      this.cupMode = true;
      this.activeCupId = cup.id;
      this.cupRaceIndex = Math.max(0, Math.min(payload.cupRaceIndex ?? 0, cup.tracks.length - 1));
      // Reset accumulated cup points only on the first race of the cup.
      if (this.cupRaceIndex === 0) {
        this.cupPoints.clear();
      }
      this.cupRosterIds = payload.peers.map((p) => p.racerId);
    } else {
      this.cupMode = false;
      this.activeCupId = null;
      this.cupRaceIndex = 0;
      this.cupRosterIds = [];
      this.cupPoints.clear();
    }

    // Track: cup order wins when in cup mode, otherwise use the payload track.
    const cupTrack = cup ? cup.tracks[this.cupRaceIndex] : undefined;
    const targetTrack = cupTrack ?? payload.trackId;
    if (targetTrack && targetTrack !== this.selectedTrackId) {
      this.ui.selectTrack(targetTrack, false);
      this.applyTrackSelection(targetTrack, false);
    }
    this.startRace();
    if (typeof payload.countdownMs === 'number' && payload.countdownMs > 0) {
      this.countdownTimer = Phaser.Math.Clamp(payload.countdownMs / 1000, 0.9, 5.0);
      this.lastCountdownStep = Math.min(3, Math.max(1, Math.ceil(this.countdownTimer / 0.9)));
    }
  }

  private spawnRemoteItemEvent(packet: RemoteItemPacket): void {
    if (this.phase !== 'playing') return;
    if (packet.item === 'lightning') {
      const caster = this.karts.find(
        (k) => k.remotePeerId === packet.peerId || k.config.id === packet.racerId
      );
      this.triggerLightningStrike(packet.racerId, caster);
      return;
    }
    if (packet.item === 'mud' || packet.item === 'wrapper') {
      const isWrapper = packet.item === 'wrapper';
      const sprite = this.add
        .image(0, 0, isWrapper ? 'item_wrapper' : 'item_mud')
        .setOrigin(0.5, isWrapper ? 0.72 : 0.7)
        .setVisible(false);
      this.mudHazards.push({
        kind: isWrapper ? 'wrapper' : 'mud',
        x: packet.x,
        y: packet.y,
        ownerId: packet.racerId,
        graceTimer: 0.7,
        sprite,
      });
    } else if (packet.item === 'acorn' || packet.item === 'book') {
      const speed = packet.item === 'book' ? 640 : 690;
      const sprite = this.add
        .image(0, 0, packet.item === 'book' ? 'item_book_open1' : 'item_acorn')
        .setOrigin(0.5, 0.5)
        .setVisible(false);
      this.projectiles.push({
        kind: packet.item,
        x: packet.x,
        y: packet.y,
        z: packet.item === 'book' ? 10 : 7,
        vx: Math.cos(packet.angle) * speed,
        vy: Math.sin(packet.angle) * speed,
        vz: packet.item === 'book' ? 85 : 0,
        ownerId: packet.racerId,
        life: 3.5,
        sprite,
      });
    }
  }

  public startRace(racerId?: string): void {
    if (racerId) {
      this.ui.selectRacer(racerId);
    }
    this.racePaused = false;
    this.paused = false;
    this.resetDomKeys();
    this.audio.playTrackBolero(this.selectedTrackId);
    this.audio.playSfx('click');
    this.titleParade?.setVisible(false);

    // Clear hazards, projectiles, particles
    for (const m of this.mudHazards) m.sprite.destroy();
    this.mudHazards = [];
    this.spawnTrackStaticHazards();
    this.spawnTrackPanchis();
    for (const p of this.projectiles) p.sprite.destroy();
    this.projectiles = [];
    this.particles = [];
    this.lightningBolts = [];
    this.lightningFlashTimer = 0;
    this.fxGraphics.clear();

    for (const box of this.itemBoxes) {
      box.respawnTimer = 0;
    }

    this.spawnKarts(this.ui.getSelectedRacerId());
    this.lastRaceStandings = [];
    this.phase = 'countdown';
    this.countdownTimer = 2.7;
    this.lastCountdownStep = 3;
    this.raceTime = 0;
    this.localFinishGraceTimer = -1;
    this.lastStreetName = '';
    this.prevDriftHeld = false;
    this.prevItemPressed = false;
    this.prevDriftHeldP2 = false;
    this.prevItemPressedP2 = false;

    this.applyViewportLayout(this.scale.width, this.scale.height);
    const activeCup = this.cupMode && this.activeCupId
      ? CUPS.find((c) => c.id === this.activeCupId)
      : undefined;
    const cupBadgeText = activeCup
      ? `${activeCup.name} • ${this.cupRaceIndex + 1}/${activeCup.tracks.length}`
      : undefined;
    this.ui.showRaceHud(this.gameMode, this.online?.getRoomCode(), cupBadgeText);
    this.ui.hideBanner();
    this.ui.showSemaphore(3);
    this.audio.playRaceStartFanfare();
    this.audio.playCountdownBeep(3);

    if (this.track.theme === 'urban_slp') {
      this.ui.showToast('INICIO: GARCÍA DIEGO 130 • SAN LUIS POTOSÍ', 2200, 1);
    }

    this.enableRaceTouchControls();
  }

  public getPlayerKart(slot: 1 | 2 = 1): KartEntity | undefined {
    return this.karts.find((k) => k.isPlayer && (k.playerSlot ?? 1) === slot);
  }

  private readGamepadPause(): boolean {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      if (pad.buttons[9]?.pressed) return true;
      break;
    }
    return false;
  }

  public update(_time: number, delta: number): void {
    const gpPause = this.readGamepadPause();
    const gpPauseJustDown = gpPause && !this.prevGamepadPause;
    this.prevGamepadPause = gpPause;

    if (this.phase === 'playing' || this.phase === 'countdown') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.esc) ||
        Phaser.Input.Keyboard.JustDown(this.keys.p) ||
        gpPauseJustDown
      ) {
        this.toggleRacePause();
      }
    }

    if (this.paused || this.orientationBlocked) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsedClock += dt;

    // Title Screen: animated parade/house background + title banner + Start/Enter prompt
    if (this.phase === 'attract') {
      this.titleParade.update(dt);
      const gp = this.readGamepad(0);
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        gp.accel
      ) {
        this.openMainMenu();
      }
      return;
    }

    // Dedicated Main Menu (3-mode selector: 1 Jugador, Multijugador Local, En Línea)
    if (this.phase === 'main_menu') {
      this.titleParade.update(dt);
      const gp = this.readGamepad(0);
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.left) ||
        Phaser.Input.Keyboard.JustDown(this.keys.a) ||
        Phaser.Input.Keyboard.JustDown(this.keys.up) ||
        Phaser.Input.Keyboard.JustDown(this.keys.w)
      ) {
        this.audio.playSfx('click');
        this.ui.stepModeFocus(-1);
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.right) ||
        Phaser.Input.Keyboard.JustDown(this.keys.d) ||
        Phaser.Input.Keyboard.JustDown(this.keys.down) ||
        Phaser.Input.Keyboard.JustDown(this.keys.s)
      ) {
        this.audio.playSfx('click');
        this.ui.stepModeFocus(1);
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space) ||
        gp.accel
      ) {
        this.ui.confirmFocusedMode();
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
        this.returnToTitleScreen();
      }
      return;
    }

    // Online Lobby (ESC returns to Main Menu)
    if (this.phase === 'online_lobby') {
      if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT') {
          this.online.leaveRoom(false);
          this.returnToAttractFromRace();
        }
      }
      return;
    }

    // Character selection screen shortcuts (WASD / Arrow grid navigation handled in handleTitleDomKeyDown)
    if (this.phase === 'title') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.r) ||
        Phaser.Input.Keyboard.JustDown(this.keys.tab)
      ) {
        this.ui.toggleSelectedOutfit();
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space)
      ) {
        this.openModeOrTrackSelect();
        return;
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
        this.returnToAttract();
        return;
      }
    }

    // Dedicated 1P Mode Select screen (SELECCIONA MODO: MODO COPA vs PISTA LIBRE)
    if (this.phase === 'mode_select') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.left) ||
        Phaser.Input.Keyboard.JustDown(this.keys.a) ||
        Phaser.Input.Keyboard.JustDown(this.keys.right) ||
        Phaser.Input.Keyboard.JustDown(this.keys.d)
      ) {
        this.audio.playSfx('click');
        this.ui.stepSoloModeFocus(1);
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space)
      ) {
        this.ui.confirmSoloMode();
        return;
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
        this.returnToMainMenuFromModeSelect();
        return;
      }
      return;
    }

    // Dedicated Track Selection screen (SELECCIÓN DE PISTA)
    if (this.phase === 'track_select') {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.up) ||
        Phaser.Input.Keyboard.JustDown(this.keys.w) ||
        Phaser.Input.Keyboard.JustDown(this.keys.left) ||
        Phaser.Input.Keyboard.JustDown(this.keys.a)
      ) {
        this.ui.stepTrackSelection(-1);
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.down) ||
        Phaser.Input.Keyboard.JustDown(this.keys.s) ||
        Phaser.Input.Keyboard.JustDown(this.keys.right) ||
        Phaser.Input.Keyboard.JustDown(this.keys.d)
      ) {
        this.ui.stepTrackSelection(1);
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space)
      ) {
        if (this.ui.isCupModeSelected()) {
          this.startCup(this.ui.getSelectedCupId());
        } else {
          this.cupMode = false;
          this.activeCupId = null;
          this.cupRaceIndex = 0;
          this.cupRosterIds = [];
          this.cupPoints.clear();
          this.startRace();
        }
        return;
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
        this.handleTrackSelectBack();
        return;
      }
      return;
    }

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const step = Math.ceil(this.countdownTimer / 0.9);
      if (step < this.lastCountdownStep && step > 0) {
        this.lastCountdownStep = step;
        const clampedStep = (step === 3 ? 3 : step === 2 ? 2 : 1) as 3 | 2 | 1;
        this.ui.showSemaphore(clampedStep);
        this.audio.playCountdownBeep(clampedStep);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'playing';
        this.ui.showSemaphore('go', 950);
        this.audio.playRaceGoHorn();
      } else {
        // Allow players to rev their engine on the starting grid while locked at the line
        const p1Rev =
          this.keys.up.isDown ||
          this.keys.w.isDown ||
          this.domKeys.accelW ||
          this.domKeys.accelUp ||
          this.readGamepad(0).accel;
        this.audio.updateCountdownRev(p1Rev, true);
      }
      this.updateItemBoxes(dt);
      this.syncVisuals(dt);
      this.syncHud();
      return;
    }

    if (this.phase === 'playing') {
      this.raceTime += dt;
      if (this.gameMode === 'local' && this.localFinishGraceTimer > 0) {
        this.localFinishGraceTimer -= dt;
        if (this.localFinishGraceTimer <= 0) {
          this.onPlayerFinished();
          return;
        }
      }
    }

    // Update each kart
    for (const kart of this.karts) {
      if (kart.remotePeerId && this.phase === 'playing') {
        this.updateRemotePeerKart(kart, dt);
        continue;
      }
      if (kart.rescueTimer > 0) {
        this.updateKartRescue(kart, dt);
        continue;
      }
      if (this.phase === 'title' || !kart.isPlayer || kart.finished) {
        this.updateAiKart(kart, dt);
      } else if (this.phase === 'playing') {
        this.updatePlayerKart(kart, dt, kart.playerSlot ?? 1);
      }
      this.integrateKart(kart, dt);
    }

    // Broadcast local kart state in Online mode
    if (this.phase === 'playing' && this.gameMode === 'online' && this.online?.isActive()) {
      const p1 = this.getPlayerKart(1);
      if (p1) {
        this.online.sendKartState({
          racerId: p1.config.id,
          x: p1.x,
          y: p1.y,
          vx: p1.vx,
          vy: p1.vy,
          angle: p1.angle,
          speed: p1.speed,
          steerVisual: p1.steerVisual,
          visualSlip: p1.visualSlip,
          spinAngle: p1.spinAngle,
          drifting: p1.drifting,
          driftStage: p1.driftStage,
          hopTimer: p1.hopTimer,
          boostTimer: p1.boostTimer,
          shieldTimer: p1.shieldTimer,
          starTimer: p1.starTimer,
          shrinkTimer: p1.shrinkTimer,
          stunTimer: p1.stunTimer,
          heldItem: p1.item,
          lap: p1.lap,
          progress: p1.progress,
          finished: p1.finished,
          finishTime: p1.finishTime,
        });
      }
    }

    // Soft kart-to-kart bump collisions
    this.resolveKartCollisions();

    // Update item boxes, hazards, projectiles, cosmic setpieces, particles
    this.updateItemBoxes(dt);
    this.updateProjectiles(dt);
    this.updateMudHazards(dt);
    this.updateCosmicHazards();
    this.updatePanchisEntities(dt);
    this.updateParticles(dt);

    // Update standings & lap completion
    this.updateStandings();

    // Sync Mode-7 projection, sprites, audio, HUD
    this.syncVisuals(dt);
    this.syncHud();
  }

  private updateRemotePeerKart(kart: KartEntity, dt: number): void {
    const packet = kart.remotePeerId ? this.remotePackets.get(kart.remotePeerId) : undefined;
    if (!packet) {
      this.updateAiKart(kart, dt);
      this.integrateKart(kart, dt);
      return;
    }
    const lerp = Math.min(1, dt * 14);
    kart.x = Phaser.Math.Linear(kart.x, packet.x, lerp);
    kart.y = Phaser.Math.Linear(kart.y, packet.y, lerp);
    kart.vx = packet.vx;
    kart.vy = packet.vy;
    kart.angle = wrapAngle(kart.angle + angleDiff(packet.angle, kart.angle) * lerp);
    kart.speed = packet.speed;
    kart.steerVisual = packet.steerVisual;
    kart.visualSlip = packet.visualSlip;
    kart.spinAngle = packet.spinAngle;
    kart.drifting = packet.drifting;
    kart.driftStage = packet.driftStage;
    kart.hopTimer = packet.hopTimer;
    kart.boostTimer = packet.boostTimer;
    kart.shieldTimer = packet.shieldTimer;
    kart.starTimer = packet.starTimer ?? 0;
    kart.shrinkTimer = packet.shrinkTimer ?? 0;
    const targetScale =
      kart.shrinkTimer > 0
        ? kart.shrinkTimer < 1.0
          ? 0.55 + Math.sin(this.elapsedClock * 26) * 0.045
          : 0.55
        : 1.0;
    kart.shrinkScale = Phaser.Math.Linear(kart.shrinkScale, targetScale, Math.min(1, dt * 11));
    kart.stunTimer = packet.stunTimer;
    kart.lap = packet.lap;
    kart.progress = packet.progress;
    kart.finished = packet.finished;
    kart.finishTime = packet.finishTime;
    this.emitKartEffects(kart, dt);
  }

  private readGamepad(padIndex = 0): {
    steer: number;
    accel: boolean;
    brake: boolean;
    drift: boolean;
    item: boolean;
  } {
    const out = { steer: 0, accel: false, brake: false, drift: false, item: false };
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const connected = Array.from(pads).filter((p): p is Gamepad => Boolean(p));
    const pad = connected[padIndex];
    if (!pad) return out;
    const ax = pad.axes[0] ?? 0;
    if (Math.abs(ax) > 0.2) out.steer = ax;
    if (pad.buttons[14]?.pressed) out.steer = -1;
    if (pad.buttons[15]?.pressed) out.steer = 1;
    if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) out.accel = true;
    if (pad.buttons[1]?.pressed || pad.buttons[6]?.pressed) out.brake = true;
    if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed) out.drift = true;
    if (pad.buttons[2]?.pressed || pad.buttons[3]?.pressed) out.item = true;
    return out;
  }

  private updatePlayerKart(kart: KartEntity, dt: number, slot: 1 | 2 = 1): void {
    const isLocalSplit = this.gameMode === 'local';
    const gp = this.readGamepad(slot - 1);
    let steer = gp.steer;
    let accel = gp.accel;
    let brake = gp.brake;
    let driftHeld = gp.drift;
    let itemPressed = gp.item;

    if (isLocalSplit && slot === 1) {
      // P1: WASD + Space (Drift / Item) + E (Item)
      if (this.keys.a.isDown) steer = -1;
      else if (this.keys.d.isDown) steer = 1;
      accel = accel || this.keys.w.isDown;
      brake = brake || this.keys.s.isDown;
      driftHeld = driftHeld || this.keys.space.isDown;
      itemPressed = itemPressed || this.keys.e.isDown || this.keys.space.isDown;
    } else if (isLocalSplit && slot === 2) {
      // P2: Arrow Keys + Shift (Drift) + Enter (Item)
      if (this.keys.left.isDown) steer = -1;
      else if (this.keys.right.isDown) steer = 1;
      accel = accel || this.keys.up.isDown;
      brake = brake || this.keys.down.isDown;
      driftHeld = driftHeld || this.keys.shift.isDown;
      itemPressed = itemPressed || this.keys.enter.isDown;
    } else {
      // Solo & Online: Both WASD and Arrow Keys work; Spacebar & E/X activate items
      if (this.keys.left.isDown || this.keys.a.isDown || this.domKeys.left) steer = -1;
      else if (this.keys.right.isDown || this.keys.d.isDown || this.domKeys.right) steer = 1;
      accel =
        accel ||
        this.keys.up.isDown ||
        this.keys.w.isDown ||
        this.domKeys.accelW ||
        this.domKeys.accelUp;
      brake = brake || this.keys.down.isDown || this.keys.s.isDown || this.domKeys.brake;
      driftHeld = driftHeld || this.keys.space.isDown || this.keys.shift.isDown || this.domKeys.drift;
      itemPressed =
        itemPressed ||
        this.keys.e.isDown ||
        this.keys.x.isDown ||
        this.keys.space.isDown ||
        this.domKeys.item ||
        this.domKeys.space;
    }

    kart.steerVisual = Phaser.Math.Linear(kart.steerVisual, steer, Math.min(1, dt * 12));

    const prevItem = slot === 2 ? this.prevItemPressedP2 : this.prevItemPressed;
    if (itemPressed && !prevItem) {
      this.triggerPlayerItem(slot);
    }
    if (slot === 2) this.prevItemPressedP2 = itemPressed;
    else this.prevItemPressed = itemPressed;

    const prevDrift = slot === 2 ? this.prevDriftHeldP2 : this.prevDriftHeld;

    if (kart.stunTimer > 0) {
      kart.drifting = false;
      kart.driftCharge = 0;
      kart.driftStage = 0;
      if (slot === 2) this.prevDriftHeldP2 = driftHeld;
      else this.prevDriftHeld = driftHeld;
      return;
    }

    // Hop & initiate drift (only when grounded)
    if (!kart.airborne && driftHeld && !prevDrift) {
      kart.hopTimer = 0.16;
      this.audio.playSfx('hop', { volume: 0.5 });
      if (kart.speed > 130 && Math.abs(steer) > 0.1) {
        kart.drifting = true;
        kart.driftDir = Math.sign(steer);
        kart.driftCharge = 0;
        kart.driftStage = 0;
      }
    }

    if (!kart.airborne && driftHeld && !kart.drifting && kart.speed > 140 && Math.abs(steer) > 0.1) {
      kart.drifting = true;
      kart.driftDir = Math.sign(steer);
      kart.driftCharge = 0;
      kart.driftStage = 0;
    }

    if (!driftHeld && kart.drifting) {
      if (kart.driftStage >= 2) {
        this.applyBoost(kart, 1.35);
        this.ui.showToast('¡SÚPER MINI-TURBO!', 900, slot);
      } else if (kart.driftStage === 1) {
        this.applyBoost(kart, 0.78);
        this.ui.showToast('¡MINI-TURBO!', 750, slot);
      }
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftStage = 0;
    }
    if (slot === 2) this.prevDriftHeldP2 = driftHeld;
    else this.prevDriftHeld = driftHeld;

    // Acceleration / braking / reverse
    const maxSpd = this.getEffectiveMaxSpeed(kart);
    const hasPowerSpeed = kart.boostTimer > 0 || kart.starTimer > 0;
    if (accel) {
      kart.speed += kart.config.accel * (hasPowerSpeed ? 1.75 : 1.0) * dt;
    } else if (brake) {
      if (kart.speed > 20) {
        kart.speed -= 520 * dt;
      } else {
        kart.speed -= 210 * dt;
      }
    } else {
      kart.speed *= Math.pow(0.28, dt);
      if (Math.abs(kart.speed) < 6) kart.speed = 0;
    }

    if (hasPowerSpeed) {
      kart.speed = Math.max(kart.speed, maxSpd * 0.92);
    }
    kart.speed = Phaser.Math.Clamp(kart.speed, -140, maxSpd);

    const speedFactor = Phaser.Math.Clamp(Math.abs(kart.speed) / 140, 0.25, 1.0);
    const reverseSign = kart.speed < -5 ? -1 : 1;

    if (!kart.airborne && kart.drifting && kart.speed > 95) {
      const emergencyMult = brake ? 1.45 : 1.0;
      const steerBias = kart.driftDir * 0.52 + steer * 0.44;
      kart.angle = wrapAngle(kart.angle + steerBias * kart.config.turnRate * 0.92 * emergencyMult * dt);
      kart.visualSlip = Phaser.Math.Linear(kart.visualSlip, kart.driftDir * 0.34 * emergencyMult, dt * 10);

      const chargeRate = (0.85 + Math.max(0, steer * kart.driftDir) * 0.55) * (brake ? 1.2 : 1.0);
      kart.driftCharge += dt * chargeRate;

      const prevStage = kart.driftStage;
      if (kart.driftCharge >= 1.25) kart.driftStage = 2;
      else if (kart.driftCharge >= 0.55) kart.driftStage = 1;

      if (kart.driftStage > prevStage) {
        this.audio.playSfx('drift_spark', {
          volume: 0.65,
          rate: kart.driftStage === 2 ? 1.28 : 1.0,
        });
      }
    } else {
      if (kart.airborne) {
        kart.drifting = false;
        kart.driftCharge = 0;
        kart.driftStage = 0;
      } else {
        kart.drifting = false;
        kart.driftCharge = 0;
        kart.driftStage = 0;
      }
      const airTurnMult = kart.airborne ? 0.34 : 0.85;
      kart.angle = wrapAngle(kart.angle + steer * kart.config.turnRate * airTurnMult * speedFactor * reverseSign * dt);
      kart.visualSlip = Phaser.Math.Linear(kart.visualSlip, 0, dt * 10);
    }
  }

  private updateAiKart(kart: KartEntity, dt: number): void {
    if (kart.stunTimer > 0) {
      kart.drifting = false;
      return;
    }

    const q = this.track.query(kart.x, kart.y);
    const n = this.track.points.length;
    const lookAhead = 7;
    const targetIdx = (q.index + lookAhead) % n;
    const targetPt = this.track.points[targetIdx];

    // Clamp lateral offset inside narrow no-guardrail sections so AI stays safely on the bridge
    const maxSafeLat = Math.max(22, targetPt.halfWidth * 0.56);
    let desiredLat = Phaser.Math.Clamp(kart.aiLaneOffset, -maxSafeLat, maxSafeLat);

    // Aim for upcoming jump ramps so AI cleanly clears space chasms
    let lockedToRamp = false;
    if (this.track.jumpRamps.length > 0) {
      for (const ramp of this.track.jumpRamps) {
        const ahead = (ramp.trackIndex - q.index + n) % n;
        if (ahead >= 1 && ahead <= 22) {
          desiredLat = ramp.latOffset;
          lockedToRamp = true;
          break;
        }
      }
    }

    // Actively steer toward upcoming floor boost pads (weighted by AI skill)
    if (!lockedToRamp && this.track.boostPads.length > 0) {
      for (const pad of this.track.boostPads) {
        const ahead = (pad.trackIndex - q.index + n) % n;
        if (ahead >= 2 && ahead <= 16) {
          const latDelta = Math.abs(pad.latOffset - desiredLat);
          if (latDelta < 88 || pad.mega) {
            const aimWeight = pad.mega ? 0.92 : Math.min(0.85, kart.aiSkill * 0.82);
            desiredLat = Phaser.Math.Linear(desiredLat, pad.latOffset, aimWeight);
            break;
          }
        }
      }
    }

    // Gently dodge upcoming cosmic hazards on Autopista Arcoíris
    if (!lockedToRamp && this.liveCosmicHazards.length > 0) {
      for (const h of this.liveCosmicHazards) {
        const ahead = (h.spec.trackIndex - q.index + n) % n;
        if (ahead >= 1 && ahead <= 14) {
          if (h.spec.kind === 'energy_gate' && h.activeSide !== 0) {
            desiredLat = -h.activeSide * (h.halfWidth * 0.45);
            break;
          } else if (h.spec.kind === 'meteor_crystal' || h.spec.kind === 'orbit_star') {
            const hLat = (h.x - h.trackX) * h.nx + (h.y - h.trackY) * h.ny;
            if (Math.abs(desiredLat - hLat) < h.radius + 26) {
              const dodgeDir = hLat >= 0 ? -1 : 1;
              desiredLat = Phaser.Math.Clamp(hLat + dodgeDir * (h.radius + 42), -maxSafeLat, maxSafeLat);
              break;
            }
          }
        }
      }
    }

    const target = this.track.getPointAtOffset(targetIdx, desiredLat);
    const desiredAngle = Math.atan2(target.y - kart.y, target.x - kart.x);
    const diff = angleDiff(desiredAngle, kart.angle);

    let paceMult = kart.aiSkill;
    const player = this.getPlayerKart();
    if (this.phase === 'playing' && player && !kart.isPlayer) {
      const kartProg = (kart.lap - 1) + kart.progress;
      const playerProg = (player.lap - 1) + player.progress;
      const gap = kartProg - playerProg;
      if (gap > 0.16) paceMult *= 0.91;
      else if (gap < -0.14) paceMult *= 1.07;
    } else if (this.phase === 'title') {
      paceMult = 0.82;
    }

    const sharpTurn = !kart.airborne && Math.abs(diff) > 0.42 && kart.speed > 240;
    kart.drifting = sharpTurn;
    kart.driftDir = sharpTurn ? Math.sign(diff) : 0;
    kart.visualSlip = Phaser.Math.Linear(kart.visualSlip, sharpTurn ? kart.driftDir * 0.28 : 0, dt * 8);

    const turnAmt = Phaser.Math.Clamp(diff * 3.4, -1, 1);
    kart.steerVisual = Phaser.Math.Linear(kart.steerVisual, turnAmt, Math.min(1, dt * 8));
    const airMult = kart.airborne ? 0.35 : sharpTurn ? 1.18 : 1.0;
    kart.angle = wrapAngle(kart.angle + turnAmt * kart.config.turnRate * airMult * dt);

    const cornerSlow = Math.abs(diff) > 0.65 && !lockedToRamp ? 0.84 : 1.0;
    const maxSpd = this.getEffectiveMaxSpeed(kart) * paceMult * cornerSlow;
    kart.speed += kart.config.accel * 0.95 * dt;
    if (kart.boostTimer > 0) {
      kart.speed = Math.max(kart.speed, maxSpd * 1.15);
    }
    kart.speed = Phaser.Math.Clamp(kart.speed, 0, maxSpd);

    if (this.phase === 'playing' && !kart.isPlayer && kart.item) {
      kart.aiItemCooldown -= dt;
      if (kart.aiItemCooldown <= 0) {
        this.activateItem(kart);
        kart.aiItemCooldown = 2.4 + Math.random() * 2.2;
      }
    }
  }

  private getEffectiveMaxSpeed(kart: KartEntity): number {
    let maxSpd = kart.config.topSpeed;
    if (this.track.theme === 'cosmic_arcoiris') {
      maxSpd *= 1.06;
    }
    if (kart.starTimer > 0) {
      maxSpd += 185;
    } else if (kart.boostTimer > 0) {
      maxSpd += 185;
    } else if (kart.offRoad) {
      maxSpd *= 0.56;
    }
    if (kart.shrinkTimer > 0 && kart.starTimer <= 0) {
      maxSpd *= 0.72;
    }
    return maxSpd;
  }

  private integrateKart(kart: KartEntity, dt: number): void {
    if (kart.hopTimer > 0) kart.hopTimer = Math.max(0, kart.hopTimer - dt);
    if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
    if (kart.starTimer > 0) kart.starTimer = Math.max(0, kart.starTimer - dt);
    if (kart.rescueFlashTimer > 0) kart.rescueFlashTimer = Math.max(0, kart.rescueFlashTimer - dt);
    if (kart.boostPadCooldown > 0) kart.boostPadCooldown = Math.max(0, kart.boostPadCooldown - dt);
    if (kart.rampCooldown > 0) kart.rampCooldown = Math.max(0, kart.rampCooldown - dt);
    if (kart.speedLineTimer > 0) kart.speedLineTimer = Math.max(0, kart.speedLineTimer - dt);
    if (kart.cosmicHazardCooldown > 0) {
      kart.cosmicHazardCooldown = Math.max(0, kart.cosmicHazardCooldown - dt);
    }

    // Vertical jump arc physics (from Jump Ramps on Autopista Arcoíris)
    const JUMP_GRAVITY = 310;
    if (kart.airborne || kart.jumpZ > 0 || kart.jumpVz > 0) {
      const prevVz = kart.jumpVz;
      kart.jumpZ += kart.jumpVz * dt;
      kart.jumpVz -= JUMP_GRAVITY * dt;
      if (kart.jumpZ <= 0) {
        kart.jumpZ = 0;
        kart.jumpVz = 0;
        kart.airborne = false;
        kart.hopTimer = Math.max(kart.hopTimer, 0.12);
        if (kart.isPlayer && this.phase === 'playing') {
          this.audio.playJumpLand();
          if (prevVz < -150) {
            this.cameras.main.shake(120, 0.005);
            navigator.vibrate?.(16);
          }
        }
        // Crisp landing spark ring
        for (let s = 0; s < 8; s++) {
          const ang = (Math.PI * 2 * s) / 8;
          this.spawnParticle(
            kart.x,
            kart.y,
            4,
            Math.cos(ang) * 85,
            Math.sin(ang) * 85,
            26,
            3.8,
            s % 2 === 0 ? 0x22d3ee : 0xfde047,
            0.26
          );
        }
      }
    }

    const wasShrunk = kart.shrinkTimer > 0;
    if (kart.shrinkTimer > 0) {
      kart.shrinkTimer = Math.max(0, kart.shrinkTimer - dt);
      if (kart.shrinkTimer <= 0 && wasShrunk) {
        kart.hopTimer = Math.max(kart.hopTimer, 0.14);
        if (kart.isPlayer && this.phase === 'playing') {
          this.audio.playGrowBack();
          this.ui.showToast('¡TAMAÑO NORMAL RECUPERADO!', 950, kart.playerSlot ?? 1);
        }
        for (let s = 0; s < 8; s++) {
          const ang = (Math.PI * 2 * s) / 8;
          this.spawnParticle(
            kart.x,
            kart.y,
            10,
            Math.cos(ang) * 75,
            Math.sin(ang) * 75,
            36,
            4.0,
            0xfef08a,
            0.28
          );
        }
      }
    }
    const targetShrinkScale =
      kart.shrinkTimer > 0
        ? kart.shrinkTimer < 1.0
          ? 0.55 + Math.sin(this.elapsedClock * 26) * 0.045
          : 0.55
        : 1.0;
    kart.shrinkScale = Phaser.Math.Linear(
      kart.shrinkScale,
      targetShrinkScale,
      Math.min(1, dt * (kart.shrinkTimer > 0 ? 12 : 9.5))
    );

    if (kart.stunTimer > 0) {
      kart.stunTimer = Math.max(0, kart.stunTimer - dt);
      kart.speed *= Math.pow(0.18, dt);
      // Full 360-degree volumetric multi-angle spin-out
      kart.spinAngle = wrapAngle(kart.spinAngle + dt * 11.8);
      kart.bumpSpinVel = 0;
      if (kart.stunTimer <= 0) {
        kart.spinAngle = 0;
        kart.visualSlip = 0;
      }
    } else {
      // Spring-damp collision bump spin smoothly back to 0
      if (Math.abs(kart.bumpSpinVel) > 0.01 || Math.abs(kart.spinAngle) > 0.01) {
        kart.spinAngle = wrapAngle(kart.spinAngle + kart.bumpSpinVel * dt);
        kart.bumpSpinVel *= Math.pow(0.06, dt);
        kart.spinAngle = Phaser.Math.Linear(kart.spinAngle, 0, Math.min(1, dt * 6.5));
        if (Math.abs(kart.spinAngle) < 0.02 && Math.abs(kart.bumpSpinVel) < 0.05) {
          kart.spinAngle = 0;
          kart.bumpSpinVel = 0;
        }
      }
    }

    const moveAngle = kart.angle - kart.visualSlip * (kart.stunTimer > 0 ? 0 : 0.35);
    const targetVx = Math.cos(moveAngle) * kart.speed;
    const targetVy = Math.sin(moveAngle) * kart.speed;

    const grip = kart.airborne ? 2.2 : kart.drifting ? 6.5 : 13.0;
    kart.vx = Phaser.Math.Linear(kart.vx, targetVx, Math.min(1, grip * dt));
    kart.vy = Phaser.Math.Linear(kart.vy, targetVy, Math.min(1, grip * dt));

    const nextX = kart.x + kart.vx * dt;
    const nextY = kart.y + kart.vy * dt;
    const hitWorldEdge =
      nextX <= 88 ||
      nextX >= this.track.worldWidth - 88 ||
      nextY <= 88 ||
      nextY >= this.track.worldHeight - 88;

    kart.x = Phaser.Math.Clamp(nextX, 70, this.track.worldWidth - 70);
    kart.y = Phaser.Math.Clamp(nextY, 70, this.track.worldHeight - 70);

    // Floor Boost Pads (Aceleradores en el piso)
    if (kart.jumpZ <= 8 && kart.boostPadCooldown <= 0 && this.track.boostPads.length > 0) {
      for (const pad of this.track.boostPads) {
        const dx = kart.x - pad.x;
        const dy = kart.y - pad.y;
        const along = dx * pad.tx + dy * pad.ty;
        const lat = dx * pad.nx + dy * pad.ny;
        if (Math.abs(along) <= pad.halfLen + 14 && Math.abs(lat) <= pad.halfWidth + 14) {
          kart.boostPadCooldown = 0.38;
          const dur = pad.mega ? 1.45 : 1.05;
          kart.boostTimer = Math.max(kart.boostTimer, dur);
          const surge = this.getEffectiveMaxSpeed(kart) + (pad.mega ? 85 : 55);
          kart.speed = Math.max(kart.speed, surge);
          kart.vx = Math.cos(kart.angle) * kart.speed;
          kart.vy = Math.sin(kart.angle) * kart.speed;
          kart.speedLineTimer = Math.max(kart.speedLineTimer, pad.mega ? 0.95 : 0.65);

          // Punchy cyan/gold/orange boost spark burst
          const burstCols = pad.mega
            ? [0xff2e93, 0xf97316, 0xfde047, 0xffffff]
            : [0x22d3ee, 0x4ade80, 0xfde047, 0xffffff];
          for (let s = 0; s < 10; s++) {
            const spread = (Math.random() - 0.5) * 1.1;
            const bAng = kart.angle + Math.PI + spread;
            this.spawnParticle(
              kart.x - Math.cos(kart.angle) * 14,
              kart.y - Math.sin(kart.angle) * 14,
              6 + Math.random() * 6,
              Math.cos(bAng) * (95 + Math.random() * 85),
              Math.sin(bAng) * (95 + Math.random() * 85),
              28 + Math.random() * 24,
              4.4,
              burstCols[s % burstCols.length],
              0.3
            );
          }

          if (kart.isPlayer && this.phase === 'playing') {
            this.audio.playBoostPad(Boolean(pad.mega));
            navigator.vibrate?.(pad.mega ? 26 : 18);
          }
          break;
        }
      }
    }

    // Jump Ramps / Launch Pads (Autopista Arcoíris)
    if (kart.jumpZ <= 8 && kart.rampCooldown <= 0 && this.track.jumpRamps.length > 0) {
      for (const ramp of this.track.jumpRamps) {
        const dx = kart.x - ramp.x;
        const dy = kart.y - ramp.y;
        const along = dx * ramp.tx + dy * ramp.ty;
        const lat = dx * ramp.nx + dy * ramp.ny;
        if (Math.abs(along) <= ramp.halfLen + 12 && Math.abs(lat) <= ramp.halfWidth + 10) {
          kart.rampCooldown = 0.65;
          kart.airborne = true;
          kart.drifting = false;
          kart.driftCharge = 0;
          kart.driftStage = 0;
          const speedRatio = Phaser.Math.Clamp(Math.abs(kart.speed) / 360, 0.85, 1.18);
          kart.jumpVz = ramp.launchVz * speedRatio;
          kart.jumpZ = Math.max(kart.jumpZ, 6);
          kart.boostTimer = Math.max(kart.boostTimer, ramp.isMega ? 1.25 : 0.85);
          const launchSpd = Math.max(
            kart.speed + ramp.boostSpeed,
            this.getEffectiveMaxSpeed(kart) + (ramp.isMega ? 75 : 40)
          );
          kart.speed = launchSpd;
          kart.vx = Math.cos(kart.angle) * kart.speed;
          kart.vy = Math.sin(kart.angle) * kart.speed;
          kart.speedLineTimer = Math.max(kart.speedLineTimer, ramp.isMega ? 1.1 : 0.7);

          for (let s = 0; s < 14; s++) {
            const ang = (Math.PI * 2 * s) / 14;
            this.spawnParticle(
              kart.x,
              kart.y,
              10,
              Math.cos(ang) * 105,
              Math.sin(ang) * 105,
              52 + Math.random() * 28,
              5.0,
              RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
              0.42
            );
          }

          if (kart.isPlayer && this.phase === 'playing') {
            this.audio.playJumpLaunch(Boolean(ramp.isMega));
            navigator.vibrate?.(ramp.isMega ? 32 : 20);
            if (ramp.isMega) {
              this.ui.showToast('¡SALTO ESTELAR!', 950, kart.playerSlot ?? 1);
            }
          }
          break;
        }
      }
    }

    // Tree collision bounce + volumetric recoil spin
    for (const tree of this.track.trees) {
      const dx = kart.x - tree.x;
      const dy = kart.y - tree.y;
      const minDist = 24 + 42 * tree.scale;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDist * minDist && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        kart.x = tree.x + nx * minDist;
        kart.y = tree.y + ny * minDist;
        const impactSpd = Math.abs(kart.speed);
        kart.speed *= 0.55;
        if (impactSpd > 65 && kart.stunTimer <= 0) {
          const cross = Math.cos(kart.angle) * ny - Math.sin(kart.angle) * nx;
          const spinSign = cross >= 0 ? 1 : -1;
          kart.bumpSpinVel = spinSign * Math.min(12.5, 5.5 + impactSpd * 0.018);
          kart.hopTimer = Math.max(kart.hopTimer, 0.14);
          if (kart.isPlayer) {
            this.audio.playSfx('hit', { volume: 0.45, rate: 1.2 });
          }
        }
      }
    }

    // Track query for off-road, indoor store wall containment, out-of-bounds rescue & lap progress
    let q = this.track.query(kart.x, kart.y);

    if (this.track.theme === 'tienda_constanzo' || this.track.theme === 'urban_slp') {
      const wallExtra =
        this.track.theme === 'tienda_constanzo' ? TIENDA_WALL_OFFSET_EXTRA : SLP_WALL_OFFSET_EXTRA;
      const maxCorridorLat = this.track.roadHalfWidth + CURB_WIDTH + wallExtra - 18;
      if (Math.abs(q.signedOffset) > maxCorridorLat) {
        const sideSign = Math.sign(q.signedOffset) || 1;
        const pt = this.track.points[q.index];
        // Push kart cleanly inside the store wall
        kart.x = pt.x + pt.nx * sideSign * maxCorridorLat;
        kart.y = pt.y + pt.ny * sideSign * maxCorridorLat;

        // Remove outward velocity component so the kart glides smoothly along the store wall
        const outNx = pt.nx * sideSign;
        const outNy = pt.ny * sideSign;
        const outwardVel = kart.vx * outNx + kart.vy * outNy;
        if (outwardVel > 0) {
          kart.vx -= outNx * outwardVel * 1.15;
          kart.vy -= outNy * outwardVel * 1.15;
        }
        kart.speed *= 0.88;
        if (outwardVel > 58 && kart.stunTimer <= 0) {
          kart.hopTimer = Math.max(kart.hopTimer, 0.1);
          if (kart.isPlayer) {
            this.audio.playSfx('hit', { volume: 0.34, rate: 1.32 });
          }
          for (let s = 0; s < 4; s++) {
            this.spawnParticle(
              kart.x + outNx * 10,
              kart.y + outNy * 10,
              8,
              -outNx * (40 + Math.random() * 45) + (Math.random() - 0.5) * 40,
              -outNy * (40 + Math.random() * 45) + (Math.random() - 0.5) * 40,
              26 + Math.random() * 20,
              3.4,
              s % 2 === 0 ? 0xfde047 : 0xf5e6cc,
              0.22
            );
          }
        }
        q = this.track.query(kart.x, kart.y);
      }
    }

    kart.overGap = q.isGap;
    kart.offRoad = !kart.airborne && !q.onRoad;

    if ((this.phase === 'playing' || this.phase === 'title') && !kart.finished) {
      const fellIntoChasm =
        this.track.theme === 'cosmic_arcoiris' && q.isGap && kart.jumpZ < 8;
      const edgeLimit = q.hasGuardrail ? q.halfWidth + CURB_WIDTH + 18 : q.halfWidth + 8;
      const fellOffRainbow =
        this.track.theme === 'cosmic_arcoiris' &&
        !q.isGap &&
        q.dist > edgeLimit &&
        kart.jumpZ < 10;
      const tooFarOffTrack = q.dist > q.halfWidth + 320;
      if (fellIntoChasm || fellOffRainbow || tooFarOffTrack || hitWorldEdge) {
        this.triggerKartRescue(kart, q, fellIntoChasm || fellOffRainbow);
        return;
      }
    }

    const sector = Math.min(3, Math.floor(q.progress * 4));
    if (sector === kart.maxSector + 1) {
      kart.maxSector = sector;
    }

    if (
      this.phase === 'playing' &&
      !kart.finished &&
      kart.lastProgress > 0.8 &&
      q.progress < 0.2 &&
      kart.maxSector >= 2
    ) {
      kart.lap += 1;
      kart.maxSector = 0;

      if (kart.lap > TOTAL_LAPS) {
        kart.finished = true;
        kart.finishTime = this.raceTime;
        if (kart.isPlayer) {
          this.onPlayerFinished();
        }
      } else if (kart.isPlayer) {
        this.audio.playSfx('lap');
        const msg = kart.lap === TOTAL_LAPS ? '¡ÚLTIMA VUELTA!' : `¡VUELTA ${kart.lap} / ${TOTAL_LAPS}!`;
        this.ui.showBanner(msg, 1200, kart.lap === TOTAL_LAPS ? '#fb923c' : '#ffe066');
      }
    }

    kart.lastProgress = q.progress;
    kart.progress = q.progress;

    this.emitKartEffects(kart, dt);
  }

  private triggerKartRescue(kart: KartEntity, q: TrackQuery, fallMode: boolean): void {
    const safePt = this.track.findSafeRescuePoint(q.index);
    kart.rescueTimer = 0.92;
    kart.rescueRepositioned = false;
    kart.rescueFallMode = fallMode;
    kart.rescueZ = 0;
    kart.jumpZ = 0;
    kart.jumpVz = 0;
    kart.airborne = false;
    kart.overGap = false;
    kart.rescueTargetX = safePt.x;
    kart.rescueTargetY = safePt.y;
    kart.rescueTargetAngle = safePt.angle;

    kart.drifting = false;
    kart.driftDir = 0;
    kart.driftCharge = 0;
    kart.driftStage = 0;
    kart.stunTimer = 0;
    kart.bumpSpinVel = 0;
    kart.visualSlip = 0;
    kart.steerVisual = 0;
    kart.speed *= fallMode ? 0.35 : 0.2;

    if (kart.isPlayer && this.phase === 'playing') {
      this.audio.playSfx('hop', { volume: 0.72, rate: fallMode ? 0.72 : 0.9 });
      if (this.gameMode !== 'local' || (kart.playerSlot ?? 1) === 1) {
        this.ui.showBanner('¡RESCATE EN PISTA!', 850, '#38bdf8');
      }
    }
  }

  private updateKartRescue(kart: KartEntity, dt: number): void {
    if (kart.hopTimer > 0) kart.hopTimer = Math.max(0, kart.hopTimer - dt);
    if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
    if (kart.starTimer > 0) kart.starTimer = Math.max(0, kart.starTimer - dt);
    if (kart.shrinkTimer > 0) kart.shrinkTimer = Math.max(0, kart.shrinkTimer - dt);
    kart.shrinkScale = Phaser.Math.Linear(
      kart.shrinkScale,
      kart.shrinkTimer > 0 ? 0.55 : 1.0,
      Math.min(1, dt * 10)
    );

    const dropPhaseDur = 0.56;
    const prePhaseDur = 0.36;
    kart.rescueTimer = Math.max(0, kart.rescueTimer - dt);

    if (kart.rescueTimer > dropPhaseDur) {
      const t1 = Phaser.Math.Clamp(1 - (kart.rescueTimer - dropPhaseDur) / prePhaseDur, 0, 1);
      if (kart.rescueFallMode) {
        kart.rescueZ = -34 * t1 * t1;
        kart.spinAngle = wrapAngle(kart.spinAngle + dt * 9.5);
        kart.x = Phaser.Math.Clamp(kart.x + kart.vx * dt * 0.35, 30, this.track.worldWidth - 30);
        kart.y = Phaser.Math.Clamp(kart.y + kart.vy * dt * 0.35, 30, this.track.worldHeight - 30);
      } else {
        kart.rescueZ = 44 * Math.sin(t1 * Math.PI * 0.5);
      }
      return;
    }

    if (!kart.rescueRepositioned) {
      kart.rescueRepositioned = true;
      kart.x = kart.rescueTargetX;
      kart.y = kart.rescueTargetY;
      kart.angle = kart.rescueTargetAngle;
      kart.vx = 0;
      kart.vy = 0;
      kart.speed = 0;
      kart.spinAngle = 0;
      kart.offRoad = false;
      kart.rescueZ = 56;

      const q = this.track.query(kart.x, kart.y);
      kart.lastProgress = q.progress;
      kart.progress = q.progress;

      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10;
        this.spawnParticle(
          kart.x,
          kart.y,
          28,
          Math.cos(ang) * 75,
          Math.sin(ang) * 75,
          24,
          4.2,
          i % 2 === 0 ? 0x38bdf8 : 0xfde047,
          0.35
        );
      }
    }

    const t2 = Phaser.Math.Clamp(1 - kart.rescueTimer / dropPhaseDur, 0, 1);
    const easeOut = 1 - (1 - t2) * (1 - t2);
    kart.rescueZ = 56 * (1 - easeOut);
    kart.angle = kart.rescueTargetAngle;

    if (kart.rescueTimer <= 0) {
      kart.rescueTimer = 0;
      kart.rescueZ = 0;
      kart.rescueRepositioned = false;
      kart.rescueFallMode = false;
      kart.hopTimer = 0.14;
      kart.rescueFlashTimer = 1.15;
      if (kart.isPlayer && this.phase === 'playing') {
        this.audio.playSfx('hop', { volume: 0.58, rate: 1.25 });
      }
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        this.spawnParticle(
          kart.x,
          kart.y,
          6,
          Math.cos(ang) * 65,
          Math.sin(ang) * 65,
          36,
          3.8,
          0x7dd3fc,
          0.28
        );
      }
    }
  }

  private emitKartEffects(kart: KartEntity, dt: number): void {
    const cos = Math.cos(kart.angle);
    const sin = Math.sin(kart.angle);
    const rx = -sin;
    const ry = cos;

    const rearX = kart.x - cos * 16;
    const rearY = kart.y - sin * 16;
    const leftX = rearX - rx * 11;
    const leftY = rearY - ry * 11;
    const rightX = rearX + rx * 11;
    const rightY = rearY + ry * 11;

    if (kart.drifting && kart.speed > 120 && kart.stunTimer <= 0) {
      kart.sparkAccum += dt;
      if (kart.sparkAccum >= 0.032) {
        kart.sparkAccum = 0;
        const sparkColor =
          kart.driftStage >= 2 ? 0xff7b00 : kart.driftStage === 1 ? 0x38bdf8 : 0xfef08a;
        for (const [sx, sy] of [
          [leftX, leftY],
          [rightX, rightY],
        ]) {
          this.spawnParticle(
            sx,
            sy,
            4,
            -cos * (45 + Math.random() * 45) + (Math.random() - 0.5) * 65,
            -sin * (45 + Math.random() * 45) + (Math.random() - 0.5) * 65,
            24 + Math.random() * 28,
            kart.driftStage >= 2 ? 4.2 : 3.0,
            sparkColor,
            0.24
          );
        }
      }
    }

    // Rainbow star sparkles (Chocolate Rojo)
    if (kart.starTimer > 0) {
      for (let i = 0; i < 2; i++) {
        const col = RAINBOW_STAR_TINTS[Math.floor(Math.random() * RAINBOW_STAR_TINTS.length)];
        this.spawnParticle(
          kart.x + (Math.random() - 0.5) * 26,
          kart.y + (Math.random() - 0.5) * 26,
          6 + Math.random() * 14,
          -cos * (55 + Math.random() * 65) + (Math.random() - 0.5) * 70,
          -sin * (55 + Math.random() * 65) + (Math.random() - 0.5) * 70,
          24 + Math.random() * 26,
          5.2,
          col,
          0.32
        );
      }
    }

    // Electric static sparks while shrunk by Lightning
    if (kart.shrinkTimer > 0 && Math.random() < 0.24) {
      this.spawnParticle(
        kart.x + (Math.random() - 0.5) * 18,
        kart.y + (Math.random() - 0.5) * 18,
        5 + Math.random() * 8,
        (Math.random() - 0.5) * 55,
        (Math.random() - 0.5) * 55,
        24 + Math.random() * 18,
        3.2,
        Math.random() < 0.5 ? 0xfde047 : 0x38bdf8,
        0.22
      );
    }

    // Boost exhaust flames
    if (kart.boostTimer > 0) {
      const colors = [0xff5722, 0xffc107, 0xfff176];
      this.spawnParticle(
        rearX + (Math.random() - 0.5) * 8,
        rearY + (Math.random() - 0.5) * 8,
        6,
        -cos * (70 + Math.random() * 60) + (Math.random() - 0.5) * 28,
        -sin * (70 + Math.random() * 60) + (Math.random() - 0.5) * 28,
        14 + Math.random() * 18,
        4.6,
        colors[Math.floor(Math.random() * colors.length)],
        0.2
      );
    }

    // Off-road grass puffs
    if (kart.offRoad && Math.abs(kart.speed) > 90 && Math.random() < 0.35) {
      this.spawnParticle(
        rearX + (Math.random() - 0.5) * 14,
        rearY + (Math.random() - 0.5) * 14,
        3,
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 40,
        22 + Math.random() * 16,
        3.5,
        0x4ade80,
        0.28
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    color: number,
    life: number
  ): void {
    if (this.particles.length > 160) return;
    this.particles.push({ x, y, z, vx, vy, vz, size, color, life, maxLife: life });
  }

  private resolveKartCollisions(): void {
    for (let i = 0; i < this.karts.length; i++) {
      for (let j = i + 1; j < this.karts.length; j++) {
        const a = this.karts[i];
        const b = this.karts[j];
        if (
          a.rescueTimer > 0 ||
          b.rescueTimer > 0 ||
          a.rescueFlashTimer > 0 ||
          b.rescueFlashTimer > 0
        ) {
          continue;
        }
        const minDist = 38 * Math.max(0.65, (a.shrinkScale + b.shrinkScale) * 0.5);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < minDist * minDist && dSq > 0.01) {
          const dist = Math.sqrt(dSq);
          const overlap = (minDist - dist) * 0.52;
          const nx = dx / dist;
          const ny = dy / dist;

          // Chocolate Rojo (Rainbow Star) knocks rivals aside on contact!
          if (a.starTimer > 0 && b.starTimer <= 0) {
            b.x += nx * (overlap * 2.4 + 14);
            b.y += ny * (overlap * 2.4 + 14);
            b.vx += nx * 210;
            b.vy += ny * 210;
            if (b.stunTimer <= 0) {
              this.stunKart(b, 1.35);
            }
            for (let s = 0; s < 10; s++) {
              const ang = (Math.PI * 2 * s) / 10;
              this.spawnParticle(
                b.x,
                b.y,
                12,
                Math.cos(ang) * 115,
                Math.sin(ang) * 115,
                46,
                5.0,
                RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                0.35
              );
            }
            continue;
          }
          if (b.starTimer > 0 && a.starTimer <= 0) {
            a.x -= nx * (overlap * 2.4 + 14);
            a.y -= ny * (overlap * 2.4 + 14);
            a.vx -= nx * 210;
            a.vy -= ny * 210;
            if (a.stunTimer <= 0) {
              this.stunKart(a, 1.35);
            }
            for (let s = 0; s < 10; s++) {
              const ang = (Math.PI * 2 * s) / 10;
              this.spawnParticle(
                a.x,
                a.y,
                12,
                Math.cos(ang) * 115,
                Math.sin(ang) * 115,
                46,
                5.0,
                RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                0.35
              );
            }
            continue;
          }

          // Smooth, grounded lateral push & separation (no vertical pop/hop into the air)
          const sep = (minDist - dist) * 0.5;
          a.x -= nx * sep;
          a.y -= ny * sep;
          b.x += nx * sep;
          b.y += ny * sep;

          const pushStrength = Math.min(24, 10 + sep * 1.4);
          a.vx -= nx * pushStrength;
          a.vy -= ny * pushStrength;
          b.vx += nx * pushStrength;
          b.vy += ny * pushStrength;

          // Subtle speed rub when fenders touch
          const avgSpeed = (a.speed + b.speed) * 0.5;
          a.speed = Phaser.Math.Linear(a.speed, avgSpeed, 0.14) * 0.988;
          b.speed = Phaser.Math.Linear(b.speed, avgSpeed, 0.14) * 0.988;

          // Gentle grounded lean/nudge away from contact without popping vertically or spinning wildly
          const aSide = Math.cos(a.angle) * ny - Math.sin(a.angle) * nx;
          const bSide = Math.cos(b.angle) * (-ny) - Math.sin(b.angle) * (-nx);
          if (a.stunTimer <= 0 && Math.abs(a.bumpSpinVel) < 2.2) {
            const dirA = aSide >= 0 ? -1 : 1;
            a.bumpSpinVel = dirA * 2.4;
            a.visualSlip = Phaser.Math.Clamp(a.visualSlip + dirA * 0.08, -0.55, 0.55);
          }
          if (b.stunTimer <= 0 && Math.abs(b.bumpSpinVel) < 2.2) {
            const dirB = bSide >= 0 ? -1 : 1;
            b.bumpSpinVel = dirB * 2.4;
            b.visualSlip = Phaser.Math.Clamp(b.visualSlip + dirB * 0.08, -0.55, 0.55);
          }

          // Crisp low fender-rub spark burst at midpoint
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          for (let s = 0; s < 3; s++) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnParticle(mx, my, 6, Math.cos(ang) * 58, Math.sin(ang) * 58, 16, 3.0, 0xfef08a, 0.18);
          }
        }
      }
    }
  }

  private updateItemBoxes(dt: number): void {
    for (const box of this.itemBoxes) {
      if (box.respawnTimer > 0) {
        box.respawnTimer -= dt;
        continue;
      }

      box.phase += dt * 3.4;

      if (this.phase !== 'playing') continue;

      for (const kart of this.karts) {
        if (Math.hypot(kart.x - box.x, kart.y - box.y) < 38) {
          box.respawnTimer = 4.5;

          // Shatter sparkle burst when breaking the 3D crystal cube
          for (let s = 0; s < 10; s++) {
            const ang = (Math.PI * 2 * s) / 10;
            this.spawnParticle(
              box.x,
              box.y,
              14,
              Math.cos(ang) * 95,
              Math.sin(ang) * 95,
              45,
              4.6,
              RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
              0.34
            );
          }

          if (!kart.item) {
            let chosen: Exclude<ItemType, null>;
            const rareRoll = Math.random();
            if (rareRoll < 0.05) {
              // Panchis is the rarest item in item boxes (5% chance!)
              chosen = 'panchis';
            } else if (kart.rank >= 3) {
              const r = Math.random();
              if (r < 0.28) chosen = 'tea';
              else if (r < 0.50) chosen = 'chocolate';
              else if (r < 0.72) chosen = 'lightning';
              else chosen = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
            } else {
              chosen = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
            }
            kart.item = chosen;
            if (kart.isPlayer) {
              this.audio.playSfx('item_pickup');
              this.ui.triggerItemRoulette(kart.playerSlot ?? 1);
              const meta = ITEMS[chosen];
              this.ui.showToast(`${meta.name}! — ${meta.shortDesc}`, 1400, kart.playerSlot ?? 1);
            }
          }
          break;
        }
      }
    }
  }

  public triggerPlayerItem(slot: 1 | 2 = 1): void {
    if (this.phase !== 'playing') return;
    const player = this.getPlayerKart(slot);
    if (!player || !player.item) return;
    this.activateItem(player);
  }

  private activateItem(kart: KartEntity): void {
    const item = kart.item;
    if (!item) return;
    kart.item = null;
    const slot = kart.playerSlot ?? 1;

    if (item === 'tea') {
      this.applyBoost(kart, 2.05);
      // Warm rising steam & lemon-gold speed burst
      for (let s = 0; s < 10; s++) {
        const ang = (Math.PI * 2 * s) / 10;
        this.spawnParticle(
          kart.x,
          kart.y,
          12,
          Math.cos(ang) * 65,
          Math.sin(ang) * 65,
          48 + Math.random() * 20,
          4.6,
          s % 2 === 0 ? 0xfef08a : 0xf59e0b,
          0.36
        );
      }
      if (kart.isPlayer) {
        this.ui.showToast('¡TAZA DE TÉ DE LIMÓN! ¡TURBO!', 1200, slot);
      }
    } else if (item === 'chocolate') {
      kart.starTimer = 6.5;
      kart.stunTimer = 0;
      kart.shrinkTimer = 0;
      kart.speed = Math.max(kart.speed, kart.config.topSpeed + 185);
      for (let s = 0; s < 16; s++) {
        const ang = (Math.PI * 2 * s) / 16;
        this.spawnParticle(
          kart.x,
          kart.y,
          14,
          Math.cos(ang) * 125,
          Math.sin(ang) * 125,
          56,
          5.6,
          RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
          0.42
        );
      }
      // Drop crumpled red-and-gold wrapper ball behind the kart as a slip hazard!
      const bx = kart.x - Math.cos(kart.angle) * 44;
      const by = kart.y - Math.sin(kart.angle) * 44;
      const wrapperSprite = this.add.image(0, 0, 'item_wrapper').setOrigin(0.5, 0.72).setVisible(false);
      this.mudHazards.push({
        kind: 'wrapper',
        x: bx,
        y: by,
        ownerId: kart.config.id,
        graceTimer: 0.75,
        sprite: wrapperSprite,
      });
      if (kart.isPlayer) {
        this.audio.playSfx('boost', { rate: 1.22 });
        navigator.vibrate?.(28);
        this.ui.showToast('¡CHOCOLATE CONSTANZO! ¡PODER Y ENVOLTURA!', 1500, slot);
        if (this.gameMode === 'online' && this.online?.isActive()) {
          this.online.sendItemEvent({
            racerId: kart.config.id,
            item: 'wrapper',
            x: bx,
            y: by,
            angle: kart.angle,
          });
        }
      }
    } else if (item === 'trophy') {
      kart.shieldTimer = 6.0;
      this.applyBoost(kart, 2.35);
      for (let s = 0; s < 14; s++) {
        const ang = (Math.PI * 2 * s) / 14;
        this.spawnParticle(
          kart.x,
          kart.y,
          14,
          Math.cos(ang) * 110,
          Math.sin(ang) * 110,
          52,
          5.2,
          s % 2 === 0 ? 0xfde047 : 0xffffff,
          0.42
        );
      }
      if (kart.isPlayer) {
        this.audio.playSfx('shield', { rate: 1.15 });
        this.ui.showToast('¡TROFEO DE CORREDOR! ¡ESCUDO Y MEGA TURBO!', 1500, slot);
      }
    } else if (item === 'galaxia') {
      this.applyBoost(kart, 2.25);
      for (let s = 0; s < 14; s++) {
        const ang = (Math.PI * 2 * s) / 14;
        const cols = [0x38bdf8, 0x2563eb, 0xfde047, 0xd97706];
        this.spawnParticle(
          kart.x,
          kart.y,
          13,
          Math.cos(ang) * 95,
          Math.sin(ang) * 95,
          48,
          4.8,
          cols[s % cols.length],
          0.38
        );
      }
      if (kart.isPlayer) {
        this.audio.playSfx('boost', { rate: 1.12 });
        this.ui.showToast('¡BARRA GALÁCTICA! ¡TURBO CARAMELO!', 1400, slot);
      }
    } else if (item === 'lightning') {
      this.triggerLightningStrike(kart.config.id, kart);
      if (kart.isPlayer && this.gameMode === 'online' && this.online?.isActive()) {
        this.online.sendItemEvent({
          racerId: kart.config.id,
          item: 'lightning',
          x: kart.x,
          y: kart.y,
          angle: kart.angle,
        });
      }
    } else if (item === 'panchis') {
      this.spawnItemPanchis(kart);
      for (let s = 0; s < 10; s++) {
        const ang = (Math.PI * 2 * s) / 10;
        this.spawnParticle(
          kart.x,
          kart.y,
          12,
          Math.cos(ang) * 95,
          Math.sin(ang) * 95,
          44,
          4.6,
          s % 2 === 0 ? 0xef4444 : 0xfde047,
          0.35
        );
      }
      if (kart.isPlayer) {
        this.audio.playPugBark();
        navigator.vibrate?.(24);
        this.ui.showToast('🐶 ¡PANCHIS GIGANTE AL ATAQUE!', 1450, slot);
      }
    } else if (item === 'berry') {
      this.applyBoost(kart, 1.65);
      if (kart.isPlayer) {
        this.ui.showToast('¡BAYA TURBO ACTIVADA!', 1100, slot);
      }
    } else if (item === 'shield') {
      kart.shieldTimer = 5.2;
      if (kart.isPlayer) {
        this.audio.playSfx('shield');
        this.ui.showToast('¡ESCUDO BURBUJA ACTIVO!', 1200, slot);
      }
    } else if (item === 'mud') {
      const bx = kart.x - Math.cos(kart.angle) * 40;
      const by = kart.y - Math.sin(kart.angle) * 40;
      const sprite = this.add.image(0, 0, 'item_mud').setOrigin(0.5, 0.7).setVisible(false);
      this.mudHazards.push({
        kind: 'mud',
        x: bx,
        y: by,
        ownerId: kart.config.id,
        graceTimer: 0.7,
        sprite,
      });
      if (kart.isPlayer) {
        this.audio.playSfx('mud');
        this.ui.showToast('¡CHARCO DE BARRO LANZADO!', 1100, slot);
        if (this.gameMode === 'online' && this.online?.isActive()) {
          this.online.sendItemEvent({ racerId: kart.config.id, item: 'mud', x: bx, y: by, angle: kart.angle });
        }
      }
    } else if (item === 'acorn') {
      const fx = kart.x + Math.cos(kart.angle) * 38;
      const fy = kart.y + Math.sin(kart.angle) * 38;
      const speed = 690;
      const sprite = this.add.image(0, 0, 'item_acorn').setOrigin(0.5, 0.5).setVisible(false);
      this.projectiles.push({
        kind: 'acorn',
        x: fx,
        y: fy,
        z: 7,
        vx: Math.cos(kart.angle) * speed,
        vy: Math.sin(kart.angle) * speed,
        vz: 0,
        ownerId: kart.config.id,
        life: 3.4,
        sprite,
      });
      if (kart.isPlayer) {
        this.audio.playSfx('acorn_toss');
        this.ui.showToast('¡BELLOTA VELOZ LANZADA!', 1000, slot);
        if (this.gameMode === 'online' && this.online?.isActive()) {
          this.online.sendItemEvent({ racerId: kart.config.id, item: 'acorn', x: fx, y: fy, angle: kart.angle });
        }
      }
    } else if (item === 'book') {
      const fx = kart.x + Math.cos(kart.angle) * 40;
      const fy = kart.y + Math.sin(kart.angle) * 40;
      const speed = 640;
      const sprite = this.add.image(0, 0, 'item_book_open1').setOrigin(0.5, 0.5).setVisible(false);
      this.projectiles.push({
        kind: 'book',
        x: fx,
        y: fy,
        z: 10,
        vx: Math.cos(kart.angle) * speed,
        vy: Math.sin(kart.angle) * speed,
        vz: 85,
        ownerId: kart.config.id,
        life: 3.8,
        sprite,
      });
      if (kart.isPlayer) {
        this.audio.playSfx('acorn_toss', { rate: 0.82 });
        this.ui.showToast('¡LIBRO VOLADOR LANZADO!', 1100, slot);
        if (this.gameMode === 'online' && this.online?.isActive()) {
          this.online.sendItemEvent({ racerId: kart.config.id, item: 'book', x: fx, y: fy, angle: kart.angle });
        }
      }
    }
  }

  private triggerLightningStrike(ownerId: string, casterKart?: KartEntity): void {
    this.lightningFlashTimer = 0.55;
    this.audio.playLightningStrike();
    this.cameras.main.shake(260, 0.012);
    navigator.vibrate?.(45);

    if (casterKart?.isPlayer) {
      const casterSlot = casterKart.playerSlot ?? 1;
      this.ui.showToast('⚡ ¡RAYO! ¡TODOS LOS RIVALES ENCOGIDOS!', 1600, casterSlot);
      if (this.gameMode === 'local') {
        const otherSlot: 1 | 2 = casterSlot === 1 ? 2 : 1;
        this.ui.showToast('⚡ ¡TE ALCANZÓ UN RAYO!', 1600, otherSlot);
      }
    } else {
      this.ui.showBanner('⚡ ¡RAYO ENCOGEDOR!', 1200, '#fde047');
    }

    for (const k of this.karts) {
      if (casterKart ? k === casterKart : k.config.id === ownerId) continue;

      if (k.starTimer > 0) {
        for (let s = 0; s < 8; s++) {
          const ang = (Math.PI * 2 * s) / 8;
          this.spawnParticle(
            k.x,
            k.y,
            12,
            Math.cos(ang) * 95,
            Math.sin(ang) * 95,
            40,
            4.5,
            RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
            0.28
          );
        }
        continue;
      }

      if (k.shieldTimer > 0) {
        k.shieldTimer = 0;
        if (k.isPlayer) {
          this.audio.playSfx('shield', { rate: 1.3 });
          this.ui.showToast('¡ESCUDO BLOQUEÓ EL RAYO!', 1200, k.playerSlot ?? 1);
        }
        continue;
      }

      k.shrinkTimer = 5.5;
      k.hopTimer = Math.max(k.hopTimer, 0.16);
      k.drifting = false;
      k.driftCharge = 0;
      k.driftStage = 0;
      k.speed *= 0.62;
      k.bumpSpinVel = (Math.random() < 0.5 ? -1 : 1) * 7.5;

      this.lightningBolts.push({
        x: k.x,
        y: k.y,
        timer: 0.48,
        maxTimer: 0.48,
        seed: Math.random() * 100,
      });

      const zapCols = [0xfde047, 0xffffff, 0x38bdf8, 0xfacc15];
      for (let s = 0; s < 12; s++) {
        const ang = (Math.PI * 2 * s) / 12;
        this.spawnParticle(
          k.x,
          k.y,
          12,
          Math.cos(ang) * 115,
          Math.sin(ang) * 115,
          48 + Math.random() * 22,
          4.8,
          zapCols[s % zapCols.length],
          0.38
        );
      }
    }
  }

  private applyBoost(kart: KartEntity, duration: number): void {
    kart.boostTimer = Math.max(kart.boostTimer, duration);
    kart.speed = Math.max(kart.speed, kart.config.topSpeed + 165);
    if (kart.isPlayer) {
      this.audio.playSfx('boost');
      navigator.vibrate?.(18);
    }
  }

  private stunKart(kart: KartEntity, duration: number): void {
    if (kart.starTimer > 0) {
      // Invincible during Chocolate Constanzo rainbow star!
      for (let s = 0; s < 6; s++) {
        const ang = (Math.PI * 2 * s) / 6;
        this.spawnParticle(
          kart.x,
          kart.y,
          12,
          Math.cos(ang) * 90,
          Math.sin(ang) * 90,
          38,
          4.5,
          RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
          0.26
        );
      }
      return;
    }
    if (kart.shieldTimer > 0) {
      kart.shieldTimer = 0;
      if (kart.isPlayer) {
        this.audio.playSfx('shield', { rate: 1.3 });
        this.ui.showToast('¡ESCUDO BLOQUEÓ EL GOLPE!', 1100);
      }
      return;
    }
    kart.stunTimer = duration;
    kart.spinAngle = 0;
    kart.bumpSpinVel = 0;
    kart.hopTimer = Math.max(kart.hopTimer, 0.16);
    kart.drifting = false;
    kart.driftCharge = 0;
    kart.driftStage = 0;
    kart.speed *= 0.35;
    if (kart.isPlayer) {
      this.audio.playSfx('hit');
      this.cameras.main.shake(180, 0.008);
      navigator.vibrate?.(30);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      let bestTarget: KartEntity | null = null;
      let bestDist = p.kind === 'book' ? 350 : 320;
      const pAngle = Math.atan2(p.vy, p.vx);
      for (const k of this.karts) {
        if (k.config.id === p.ownerId) continue;
        const d = Math.hypot(k.x - p.x, k.y - p.y);
        if (d < bestDist) {
          const toTarget = Math.atan2(k.y - p.y, k.x - p.x);
          if (Math.abs(angleDiff(toTarget, pAngle)) < 0.7) {
            bestDist = d;
            bestTarget = k;
          }
        }
      }

      if (bestTarget) {
        const speed = Math.hypot(p.vx, p.vy);
        const desired = Math.atan2(bestTarget.y - p.y, bestTarget.x - p.x);
        const turnRate = p.kind === 'book' ? 2.8 : 3.2;
        const newAngle = pAngle + Phaser.Math.Clamp(angleDiff(desired, pAngle), -turnRate * dt, turnRate * dt);
        p.vx = Math.cos(newAngle) * speed;
        p.vy = Math.sin(newAngle) * speed;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === 'book') {
        p.z += p.vz * dt;
        p.vz -= 260 * dt;
        if (p.z < 5) {
          p.z = 5;
          p.vz = 74;
        }
      }

      let remove =
        p.life <= 0 ||
        p.x < 40 ||
        p.x > this.track.worldWidth - 40 ||
        p.y < 40 ||
        p.y > this.track.worldHeight - 40;

      if (!remove) {
        for (const k of this.karts) {
          if (k.config.id === p.ownerId) continue;
          if (Math.hypot(k.x - p.x, k.y - p.y) < (p.kind === 'book' ? 38 : 34)) {
            this.stunKart(k, p.kind === 'book' ? 1.35 : 1.2);
            const burstColors =
              p.kind === 'book' ? [0xf8fafc, 0xfef08a, 0x92400e] : [0xfde047];
            for (let s = 0; s < (p.kind === 'book' ? 14 : 10); s++) {
              const a = (Math.PI * 2 * s) / (p.kind === 'book' ? 14 : 10);
              const col = burstColors[s % burstColors.length];
              this.spawnParticle(k.x, k.y, 12, Math.cos(a) * 115, Math.sin(a) * 115, 50, 4.8, col, 0.42);
            }
            remove = true;
            break;
          }
        }
      }

      if (remove) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateMudHazards(dt: number): void {
    for (let i = this.mudHazards.length - 1; i >= 0; i--) {
      const m = this.mudHazards[i];
      if (m.graceTimer > 0) m.graceTimer -= dt;
      if (m.kartCooldowns) {
        for (const [kId, t] of m.kartCooldowns.entries()) {
          if (t - dt <= 0) m.kartCooldowns.delete(kId);
          else m.kartCooldowns.set(kId, t - dt);
        }
      }

      for (const k of this.karts) {
        if (k.jumpZ > 12) continue;
        if (k.config.id === m.ownerId && m.graceTimer > 0) continue;
        if (m.kartCooldowns?.has(k.config.id)) continue;
        const hitRadius = m.kind === 'chocolate_puddle' ? 36 : 34;
        if (Math.hypot(k.x - m.x, k.y - m.y) < hitRadius) {
          const isWrapper = m.kind === 'wrapper';
          const isPuddle = m.kind === 'chocolate_puddle';
          this.stunKart(k, isWrapper ? 1.15 : isPuddle ? 0.95 : 1.0);
          if (isWrapper && k.isPlayer && k.starTimer <= 0) {
            this.ui.showToast('¡RESBALASTE CON UNA ENVOLTURA!', 1100, k.playerSlot ?? 1);
          } else if (isPuddle && k.isPlayer && k.starTimer <= 0) {
            this.audio.playSfx('mud', { volume: 0.65 });
            this.ui.showToast('¡CHARCO DE CHOCOLATE!', 1100, k.playerSlot ?? 1);
          }
          const cols = isWrapper
            ? [0xef4444, 0xfacc15, 0xfef08a]
            : isPuddle
            ? [0x4a210d, 0x6b3216, 0xc88d55]
            : [0x6d4c41];
          for (let s = 0; s < 10; s++) {
            const a = Math.random() * Math.PI * 2;
            this.spawnParticle(
              m.x,
              m.y,
              8,
              Math.cos(a) * 95,
              Math.sin(a) * 95,
              38,
              4.2,
              cols[s % cols.length],
              0.34
            );
          }
          if (m.persistent) {
            m.kartCooldowns?.set(k.config.id, 2.0);
          } else {
            m.sprite.destroy();
            this.mudHazards.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  private updateCosmicHazards(): void {
    if (this.track.cosmicHazards.length === 0) {
      this.liveCosmicHazards = [];
      return;
    }
    this.liveCosmicHazards = evaluateCosmicHazards(this.track, this.elapsedClock);
    if (this.phase !== 'playing') return;

    for (const h of this.liveCosmicHazards) {
      const pt = this.track.points[h.spec.trackIndex];
      if (!pt) continue;

      for (const k of this.karts) {
        if (k.rescueTimer > 0 || k.cosmicHazardCooldown > 0 || k.jumpZ > 24) continue;

        let hit = false;
        if (h.spec.kind === 'energy_gate') {
          if (h.activeSide !== 0) {
            const dx = k.x - pt.x;
            const dy = k.y - pt.y;
            const along = dx * pt.tx + dy * pt.ty;
            const lat = dx * pt.nx + dy * pt.ny;
            if (
              Math.abs(along) < 26 &&
              lat * h.activeSide > -6 &&
              Math.abs(lat) < h.halfWidth + 10
            ) {
              hit = true;
            }
          }
        } else {
          if (Math.hypot(k.x - h.x, k.y - h.y) < h.radius + 16) {
            hit = true;
          }
        }

        if (hit) {
          k.cosmicHazardCooldown = 1.25;
          if (k.starTimer > 0) {
            // Rainbow star smashes through space hazards with sparkles!
            for (let s = 0; s < 10; s++) {
              const ang = (Math.PI * 2 * s) / 10;
              this.spawnParticle(
                k.x,
                k.y,
                14,
                Math.cos(ang) * 115,
                Math.sin(ang) * 115,
                46,
                5.0,
                RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                0.34
              );
            }
            continue;
          }

          this.stunKart(k, 1.05);
          // Slight pushback away from the hazard
          const pushDx = k.x - h.x;
          const pushDy = k.y - h.y;
          const pushLen = Math.hypot(pushDx, pushDy) || 1;
          k.vx = (pushDx / pushLen) * 140;
          k.vy = (pushDy / pushLen) * 140;

          const cols =
            h.spec.kind === 'orbit_star'
              ? [0xfde047, 0xff2e93, 0x38bdf8]
              : h.spec.kind === 'energy_gate'
              ? [0xff2e93, 0xffffff, 0xfde047]
              : [0xc084fc, 0x38bdf8, 0xff2e93];
          for (let s = 0; s < 12; s++) {
            const ang = (Math.PI * 2 * s) / 12;
            this.spawnParticle(
              k.x,
              k.y,
              12,
              Math.cos(ang) * 110,
              Math.sin(ang) * 110,
              44,
              4.6,
              cols[s % cols.length],
              0.36
            );
          }

          if (k.isPlayer) {
            const msg =
              h.spec.kind === 'orbit_star'
                ? '¡BARRERA ESTELAR!'
                : h.spec.kind === 'energy_gate'
                ? '¡RAYO DE ENERGÍA!'
                : '¡CRISTAL CÓSMICO!';
            this.ui.showToast(msg, 1100, k.playerSlot ?? 1);
          }
        }
      }
    }
  }

  private updatePanchisEntities(dt: number): void {
    if (this.panchisEntities.length === 0) return;

    const kartViews = this.karts.map((k) => ({
      id: k.config.id,
      x: k.x,
      y: k.y,
      jumpZ: k.jumpZ,
      lap: k.lap,
      isPlayer: k.isPlayer,
      playerSlot: k.playerSlot,
      starTimer: k.starTimer,
      boostTimer: k.boostTimer,
      rescueTimer: k.rescueTimer,
      stunTimer: k.stunTimer,
    }));

    const isPlaying = this.phase === 'playing';
    for (let i = this.panchisEntities.length - 1; i >= 0; i--) {
      const p = this.panchisEntities[i];
      const expired = updatePanchisEntity(
        p,
        dt,
        this.elapsedClock,
        this.track,
        kartViews,
        isPlaying,
        {
          onBark: (_x, _y, isNearPlayer) => {
            if (isNearPlayer) {
              this.audio.playPugBark();
            }
          },
          onChainSnap: (x, y) => {
            const nearPlayer = this.karts.some(
              (k) => k.isPlayer && Math.hypot(k.x - x, k.y - y) < 750
            );
            if (nearPlayer) {
              this.audio.playChainSnap();
              this.audio.playPugBark();
              this.ui.showToast('⛓️ ¡PANCHIS ROMPIÓ LA CADENA!', 1200, 1);
            }
          },
          onAnchor: (_x, _y, isNearPlayer) => {
            if (isNearPlayer) {
              this.audio.playChainSnap();
              this.audio.playPugBark();
            }
          },
          onHitKartNormal: (kartIdx, px, py) => {
            const k = this.karts[kartIdx];
            if (!k) return;
            this.stunKart(k, 1.15);
            const dx = k.x - px;
            const dy = k.y - py;
            const len = Math.hypot(dx, dy) || 1;
            k.vx = (dx / len) * 120;
            k.vy = (dy / len) * 120;

            for (let c = 0; c < 6; c++) {
              const ang = (Math.PI * 2 * c) / 6 + Math.random() * 0.4;
              this.spawnParticle(
                k.x,
                k.y,
                14,
                Math.cos(ang) * (85 + Math.random() * 45),
                Math.sin(ang) * (85 + Math.random() * 45),
                62 + Math.random() * 28,
                5.4,
                c % 2 === 0 ? 0xfde047 : 0xf59e0b,
                0.55
              );
            }
            if (k.isPlayer) {
              this.audio.playPugBark();
              this.audio.playCoinDrop();
              this.ui.showToast('🐶 ¡PANCHIS TE MORDIÓ! ¡MONEDAS CAÍDAS!', 1300, k.playerSlot ?? 1);
            }
          },
          onHitKartInvincible: (kartIdx, px, py) => {
            const k = this.karts[kartIdx];
            for (let s = 0; s < 12; s++) {
              const ang = (Math.PI * 2 * s) / 12;
              this.spawnParticle(
                px,
                py,
                14,
                Math.cos(ang) * 115,
                Math.sin(ang) * 115,
                52,
                4.8,
                s % 2 === 0 ? 0xfde047 : 0x38bdf8,
                0.38
              );
            }
            if (k?.isPlayer) {
              this.audio.playSfx('hit', { volume: 0.65, rate: 1.3 });
              navigator.vibrate?.(22);
              this.ui.showToast('★ ¡ATURDISTE A PANCHIS!', 1100, k.playerSlot ?? 1);
            }
          },
          onSpawnParticle: (x, y, z, vx, vy, vz, size, color, life) => {
            this.spawnParticle(x, y, z, vx, vy, vz, size, color, life);
          },
        }
      );

      if (expired) {
        p.sprite?.destroy();
        p.shadow?.destroy();
        p.alertText?.destroy();
        this.panchisEntities.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= 75 * dt;
    }
  }

  private getTotalProgress(k: KartEntity): number {
    const lapProg = k.progress > 0.8 && k.maxSector === 0 ? k.progress - 1 : k.progress;
    return (k.lap - 1) + lapProg;
  }

  private updateStandings(): void {
    const sorted = [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return this.getTotalProgress(b) - this.getTotalProgress(a);
    });
    sorted.forEach((k, idx) => {
      k.rank = idx + 1;
    });
  }

  private onPlayerFinished(): void {
    this.phase = 'gameover';
    this.updateStandings();
    if (this.gameMode === 'online' && this.online?.isActive()) {
      const p1 = this.getPlayerKart(1);
      if (p1) {
        this.online.sendRaceFinish(
          p1.finishTime > 0 ? p1.finishTime : this.raceTime,
          p1.lap,
          p1.config.id,
          p1.rank
        );
      }
    }
    this.audio.playSfx('finish');
    this.audio.updateEngine(0, false, false);
    setTouchControls(null);

    const sorted = [...this.karts].sort((a, b) => a.rank - b.rank);
    let prevTime = 0;
    const standings: StandingEntry[] = sorted.map((k, idx) => {
      const rank = idx + 1;
      k.rank = rank;

      let displayTime: number;
      if (k.finished && k.finishTime > 0) {
        displayTime = k.finishTime;
      } else {
        const totalProg = Math.max(0.05, this.getTotalProgress(k));
        const remaining = Math.max(0.01, TOTAL_LAPS - totalProg);
        const avgLapSec = Phaser.Math.Clamp(
          this.raceTime / Math.max(0.25, totalProg),
          22,
          52
        );
        const jitter = 0.087 + ((idx * 173 + k.config.id.charCodeAt(0) * 31) % 340) / 1000;
        displayTime = this.raceTime + remaining * avgLapSec + jitter;
      }

      if (prevTime > 0 && displayTime <= prevTime) {
        const stepGap = 0.143 + ((idx * 97) % 211) / 1000;
        displayTime = prevTime + stepGap;
      }
      prevTime = displayTime;

      const pointsGained = RACE_POINTS_TABLE[rank - 1] ?? 0;
      const prevCup = this.cupPoints.get(k.config.id) ?? 0;
      const totalPoints = prevCup + pointsGained;
      this.cupPoints.set(k.config.id, totalPoints);

      return {
        id: k.config.id,
        name: k.config.name,
        iconPath: k.iconPath,
        kartFrontPath: k.angles.frontPath,
        isPlayer: k.isPlayer,
        playerSlot: k.playerSlot,
        playerLabel: k.remoteNickname,
        rank,
        lap: Math.min(k.lap, TOTAL_LAPS),
        finished: k.finished,
        finishTime: k.finishTime,
        displayTime,
        pointsGained,
        totalPoints,
        progress: this.getTotalProgress(k),
      };
    });

    let finalStandings = standings;
    let cupInfo:
      | {
          cupName: string;
          raceIndex: number;
          totalRaces: number;
          isCupFinal: boolean;
          bannerText?: string;
          wonCopaCajeta?: boolean;
          championName?: string;
          championPoints?: number;
          unlockedCosmic?: boolean;
        }
      | undefined;

    this.lastCupWonCopaCajeta = false;

    if (this.cupMode && this.activeCupId) {
      const cup = CUPS.find((c) => c.id === this.activeCupId);
      if (cup) {
        const isCupFinal = this.cupRaceIndex >= cup.tracks.length - 1;
        let bannerText: string | undefined;
        let wonCopaCajeta = false;
        let championName: string | undefined;
        let championPoints: number | undefined;
        let unlockedCosmic = false;

        if (isCupFinal) {
          // Sort final Cup standings & podium by accumulated total Cup points (tie-break by final race rank)
          finalStandings = [...standings]
            .sort((a, b) => {
              if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
              return a.rank - b.rank;
            })
            .map((entry, idx) => ({
              ...entry,
              rank: idx + 1,
            }));

          const topPoints = finalStandings[0]?.totalPoints ?? 0;
          const playerEntries = finalStandings.filter((s) => s.isPlayer);
          const bestPlayer = playerEntries[0];
          const playerPts = bestPlayer?.totalPoints ?? 0;
          const prevBest = this.cupProgress.bestPoints[cup.id] ?? 0;
          if (playerPts > prevBest) {
            this.cupProgress.bestPoints[cup.id] = playerPts;
          }

          // Player conquers the cup and wins the COPA CAJETA if they finish 1st overall
          const earnedHighestTotal = Boolean(
            bestPlayer &&
              (bestPlayer.rank === 1 || (bestPlayer.totalPoints >= topPoints && topPoints > 0))
          );
          if (earnedHighestTotal) {
            wonCopaCajeta = true;
            this.lastCupWonCopaCajeta = true;
            championName = bestPlayer?.name;
            championPoints = playerPts;
            if (!this.cupProgress.wonCups.includes(cup.id)) {
              this.cupProgress.wonCups.push(cup.id);
            }
            const allStandardWon = STANDARD_CUP_IDS.every((id) =>
              this.cupProgress.wonCups.includes(id)
            );
            const justUnlockedCosmic = allStandardWon && !this.cupProgress.polvoCosmicoUnlocked;
            if (justUnlockedCosmic) {
              this.cupProgress.polvoCosmicoUnlocked = true;
              unlockedCosmic = true;
              bannerText =
                '🏆 ¡GANASTE LA COPA CAJETA! • ★ ¡NUEVA COPA DESBLOQUEADA: POLVO CÓSMICO! ★';
            } else {
              bannerText = `🏆 ¡GANASTE LA COPA CAJETA! • CAMPEÓN DE ${cup.name} (${playerPts} PTS)`;
            }
          } else {
            bannerText = `COPA FINALIZADA • ${bestPlayer ? `${bestPlayer.rank}° LUGAR (${playerPts} PTS)` : ''}`;
          }

          this.saveCupProgress();
          this.ui.setCupProgress(this.cupProgress);
        }

        cupInfo = {
          cupName: cup.name,
          raceIndex: this.cupRaceIndex,
          totalRaces: cup.tracks.length,
          isCupFinal,
          bannerText,
          wonCopaCajeta,
          championName,
          championPoints,
          unlockedCosmic,
        };
      }
    }

    this.lastRaceStandings = finalStandings;
    const player = this.getPlayerKart(1);
    this.ui.showFinish(finalStandings, player?.rank ?? 1, this.gameMode, cupInfo);
  }

  private getStandingsSnapshot(): StandingEntry[] {
    if (this.phase === 'gameover' && this.lastRaceStandings.length > 0) {
      return this.lastRaceStandings;
    }
    return [...this.karts]
      .sort((a, b) => a.rank - b.rank)
      .map((k) => ({
        id: k.config.id,
        name: k.config.name,
        iconPath: k.iconPath,
        kartFrontPath: k.angles.frontPath,
        isPlayer: k.isPlayer,
        playerSlot: k.playerSlot,
        playerLabel: k.remoteNickname,
        rank: k.rank,
        lap: Math.min(k.lap, TOTAL_LAPS),
        finished: k.finished,
        finishTime: k.finishTime,
        displayTime: k.finished ? k.finishTime : this.raceTime,
        pointsGained: RACE_POINTS_TABLE[k.rank - 1] ?? 0,
        totalPoints: this.cupPoints.get(k.config.id) ?? 0,
        progress: this.getTotalProgress(k),
      }));
  }

  private drawStartFinishArch(): void {
    this.archGraphics.clear();
    this.gantrySignText.setVisible(false);
    const hw = this.track.roadHalfWidth;

    // Glowing neon rainbow rings/arches over Autopista Arcoíris
    if (this.track.rainbowArches.length > 0) {
      const neonBands = [0xef4444, 0xfacc15, 0x4ade80, 0x38bdf8, 0xc084fc];
      let nearestArchDepth = 9999;
      for (const arch of this.track.rainbowArches) {
        const pt = this.track.points[arch.index];
        if (!pt) continue;
        const pCenter = this.mode7.project(pt.x, pt.y, 0);
        if (!pCenter.visible || pCenter.depth <= 34 || pCenter.depth > 2100) continue;
        if (pCenter.depth < nearestArchDepth) nearestArchDepth = pCenter.depth;

        const segCount = 12;
        const pts2d: Array<{ x: number; y: number }> = [];
        let ok = true;
        for (let s = 0; s <= segCount; s++) {
          const theta = (s / segCount) * Math.PI;
          const lat = -Math.cos(theta) * (hw + 22);
          const wz = Math.sin(theta) * 116;
          const pr = this.mode7.project(pt.x + pt.nx * lat, pt.y + pt.ny * lat, wz);
          if (pr.depth <= 20) {
            ok = false;
            break;
          }
          pts2d.push({ x: pr.screenX, y: pr.screenY });
        }
        if (!ok || pts2d.length < 2) continue;

        const baseW = Math.max(2, Math.min(15, pCenter.scale * 7.5));
        for (let b = 0; b < neonBands.length; b++) {
          this.archGraphics.lineStyle(Math.max(1.5, baseW * (1 - b * 0.14)), neonBands[b], 0.92);
          this.archGraphics.beginPath();
          const yOff = (b - 2) * (baseW * 0.45);
          for (let k = 0; k < pts2d.length; k++) {
            if (k === 0) this.archGraphics.moveTo(pts2d[k].x, pts2d[k].y + yOff);
            else this.archGraphics.lineTo(pts2d[k].x, pts2d[k].y + yOff);
          }
          this.archGraphics.strokePath();
        }
      }
      if (nearestArchDepth < 9999) {
        this.archGraphics.setDepth(depthToOrder(nearestArchDepth));
      }
    }

    // Festive overhead papel picado banner strings across Tianguis Los Fierreros
    if (this.track.papelPicadoBanners.length > 0) {
      const papelColors = [0xec4899, 0xfacc15, 0x06b6d4, 0xf97316, 0x22c55e, 0xef4444, 0xa855f7];
      let nearestBannerDepth = 9999;
      for (const banner of this.track.papelPicadoBanners) {
        const pt = this.track.points[banner.index];
        if (!pt) continue;
        const pCenter = this.mode7.project(pt.x, pt.y, 0);
        if (!pCenter.visible || pCenter.depth <= 34 || pCenter.depth > 1850) continue;
        const spanHalf = hw + 28;
        const pL = this.mode7.project(pt.x - pt.nx * spanHalf, pt.y - pt.ny * spanHalf, 74);
        const pR = this.mode7.project(pt.x + pt.nx * spanHalf, pt.y + pt.ny * spanHalf, 74);
        if (pL.depth <= 20 || pR.depth <= 20) continue;
        if (pCenter.depth < nearestBannerDepth) nearestBannerDepth = pCenter.depth;

        const flagCount = 9;
        const avgSc = (pL.scale + pR.scale) * 0.5;
        const flagH = Math.max(5, Math.min(28, avgSc * 14));
        const sagMax = flagH * 0.55;

        // Crisp white string draped across the road
        this.archGraphics.lineStyle(Math.max(1.2, avgSc * 1.4), 0xf8fafc, 0.85);
        this.archGraphics.beginPath();
        for (let s = 0; s <= flagCount; s++) {
          const t = s / flagCount;
          const sx = Phaser.Math.Linear(pL.screenX, pR.screenX, t);
          const sy = Phaser.Math.Linear(pL.screenY, pR.screenY, t) + Math.sin(t * Math.PI) * sagMax;
          if (s === 0) this.archGraphics.moveTo(sx, sy);
          else this.archGraphics.lineTo(sx, sy);
        }
        this.archGraphics.strokePath();

        // Colorful fluttering papel picado flags hanging from the string
        for (let f = 0; f < flagCount; f++) {
          const t0 = (f + 0.12) / flagCount;
          const t1 = (f + 0.88) / flagCount;
          const tm = (t0 + t1) * 0.5;
          const x0 = Phaser.Math.Linear(pL.screenX, pR.screenX, t0);
          const y0 = Phaser.Math.Linear(pL.screenY, pR.screenY, t0) + Math.sin(t0 * Math.PI) * sagMax;
          const x1 = Phaser.Math.Linear(pL.screenX, pR.screenX, t1);
          const y1 = Phaser.Math.Linear(pL.screenY, pR.screenY, t1) + Math.sin(t1 * Math.PI) * sagMax;
          const flutter = Math.sin(this.elapsedClock * 5.2 + banner.index + f * 0.9) * (flagH * 0.14);
          const col = papelColors[(f + banner.index) % papelColors.length];
          this.archGraphics.fillStyle(col, 0.94);
          this.archGraphics.beginPath();
          this.archGraphics.moveTo(x0, y0);
          this.archGraphics.lineTo(x1, y1);
          this.archGraphics.lineTo(x1 + flutter, y1 + flagH);
          this.archGraphics.lineTo(Phaser.Math.Linear(x0, x1, 0.5) + flutter, Phaser.Math.Linear(y0, y1, 0.5) + flagH * 0.78);
          this.archGraphics.lineTo(x0 + flutter, y0 + flagH);
          this.archGraphics.closePath();
          this.archGraphics.fillPath();
        }
      }
      if (nearestBannerDepth < 9999) {
        this.archGraphics.setDepth(depthToOrder(nearestBannerDepth));
      }
    }

    // Overhead black utility power lines crisscrossing Circuito Los Ángeles (García Diego & neighborhood streets)
    if (this.track.powerLines.length > 0) {
      let nearestLineDepth = 9999;
      for (const span of this.track.powerLines) {
        const pMid = this.mode7.project(
          (span.x0 + span.x1) * 0.5,
          (span.y0 + span.y1) * 0.5,
          span.z
        );
        if (!pMid.visible || pMid.depth <= 28 || pMid.depth > 1950) continue;
        const segs = 8;
        const pts2d: Array<{ x: number; y: number }> = [];
        let ok = true;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const wx = span.x0 + (span.x1 - span.x0) * t;
          const wy = span.y0 + (span.y1 - span.y0) * t;
          const wz = span.z - Math.sin(t * Math.PI) * span.sag;
          const pr = this.mode7.project(wx, wy, wz);
          if (pr.depth <= 18) {
            ok = false;
            break;
          }
          pts2d.push({ x: pr.screenX, y: pr.screenY });
        }
        if (!ok || pts2d.length < 2) continue;
        if (pMid.depth < nearestLineDepth) nearestLineDepth = pMid.depth;

        const lineW = Math.max(1.2, Math.min(2.8, pMid.scale * 0.65));
        this.archGraphics.lineStyle(lineW, 0x0f172a, 0.86);
        this.archGraphics.beginPath();
        for (let k = 0; k < pts2d.length; k++) {
          if (k === 0) this.archGraphics.moveTo(pts2d[k].x, pts2d[k].y);
          else this.archGraphics.lineTo(pts2d[k].x, pts2d[k].y);
        }
        this.archGraphics.strokePath();
      }
      if (nearestLineDepth < 9999) {
        this.archGraphics.setDepth(depthToOrder(nearestLineDepth));
      }
    }

    if (this.track.theme === 'meadow') {
      drawTangamangaArchPhaser(
        this.archGraphics,
        this.gantrySignText,
        this.mode7,
        this.track,
        this.phase,
        this.lastCountdownStep,
        depthToOrder
      );
      return;
    }

    const sf = this.track.points[this.track.startIndex];
    const leftX = sf.x - sf.nx * (hw + 24);
    const leftY = sf.y - sf.ny * (hw + 24);
    const rightX = sf.x + sf.nx * (hw + 24);
    const rightY = sf.y + sf.ny * (hw + 24);

    const pL = this.mode7.project(leftX, leftY, 0);
    const pR = this.mode7.project(rightX, rightY, 0);
    const pLTop = this.mode7.project(leftX, leftY, 84);
    const pRTop = this.mode7.project(rightX, rightY, 84);

    if (!pL.visible && !pR.visible) return;
    if (pL.depth <= 28 || pR.depth <= 28 || pL.depth > 1750 || pR.depth > 1750) return;

    const avgDepth = (pL.depth + pR.depth) * 0.5;
    this.archGraphics.setDepth(depthToOrder(avgDepth));

    const postWL = Math.max(4, Math.min(30, pL.scale * 13));
    const postWR = Math.max(4, Math.min(30, pR.scale * 13));
    const avgScale = (pL.scale + pR.scale) * 0.5;

    // Detailed red-and-white striped truss pillars with dark concrete bases
    const drawTower = (bx: number, by: number, ty: number, pw: number) => {
      const h = Math.max(4, by - ty);
      // Outer dark frame
      this.archGraphics.fillStyle(0x0f172a, 1);
      this.archGraphics.fillRect(bx - pw * 0.65, ty, pw * 1.3, h);
      // Striped red/white tower sections
      const bands = 6;
      const bandH = h / bands;
      for (let b = 0; b < bands; b++) {
        this.archGraphics.fillStyle(b % 2 === 0 ? 0xdc2626 : 0xf8fafc, 1);
        this.archGraphics.fillRect(bx - pw * 0.48, ty + b * bandH, pw * 0.96, bandH + 0.5);
      }
      // Metallic highlight stripe
      this.archGraphics.fillStyle(0xffffff, 0.35);
      this.archGraphics.fillRect(bx - pw * 0.36, ty, pw * 0.2, h);
      // Sturdy concrete plinth at base
      const baseH = Math.max(3, h * 0.14);
      this.archGraphics.fillStyle(0x334155, 1);
      this.archGraphics.fillRect(bx - pw * 0.9, by - baseH, pw * 1.8, baseH);
      this.archGraphics.fillStyle(0xfacc15, 1);
      this.archGraphics.fillRect(bx - pw * 0.9, by - baseH, pw * 1.8, Math.max(2, baseH * 0.25));
    };

    drawTower(pL.screenX, pL.screenY, pLTop.screenY, postWL);
    drawTower(pR.screenX, pR.screenY, pRTop.screenY, postWR);

    // Overhead gantry frame + double checkered racing banner
    const bannerH = Math.max(6, Math.min(44, avgScale * 18));
    const trimH = Math.max(2, bannerH * 0.16);
    const segs = 12;

    // Dark steel backing frame
    this.archGraphics.fillStyle(0x0f172a, 1);
    this.archGraphics.beginPath();
    this.archGraphics.moveTo(pLTop.screenX - postWL * 0.65, pLTop.screenY - trimH);
    this.archGraphics.lineTo(pRTop.screenX + postWR * 0.65, pRTop.screenY - trimH);
    this.archGraphics.lineTo(pRTop.screenX + postWR * 0.65, pRTop.screenY + bannerH + trimH);
    this.archGraphics.lineTo(pLTop.screenX - postWL * 0.65, pLTop.screenY + bannerH + trimH);
    this.archGraphics.closePath();
    this.archGraphics.fillPath();

    // Two rows of alternating gold/white/black racing checkers
    for (let row = 0; row < 2; row++) {
      const yOff0 = row * (bannerH * 0.5);
      const yOff1 = (row + 1) * (bannerH * 0.5);
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const x0 = Phaser.Math.Linear(pLTop.screenX, pRTop.screenX, t0);
        const y0 = Phaser.Math.Linear(pLTop.screenY, pRTop.screenY, t0);
        const x1 = Phaser.Math.Linear(pLTop.screenX, pRTop.screenX, t1);
        const y1 = Phaser.Math.Linear(pLTop.screenY, pRTop.screenY, t1);

        const isLight = (i + row) % 2 === 0;
        this.archGraphics.fillStyle(isLight ? (row === 0 ? 0xfacc15 : 0xf8fafc) : 0x111827, 1);
        this.archGraphics.beginPath();
        this.archGraphics.moveTo(x0, y0 + yOff0);
        this.archGraphics.lineTo(x1, y1 + yOff0);
        this.archGraphics.lineTo(x1, y1 + yOff1);
        this.archGraphics.lineTo(x0, y0 + yOff1);
        this.archGraphics.closePath();
        this.archGraphics.fillPath();
      }
    }

    // Waving colorful pennant flags on top of the gantry
    const flagColors = [0xef4444, 0x38bdf8, 0xfacc15, 0x4ade80, 0xf472b6];
    const flagCount = 5;
    const flagH = Math.max(4, Math.min(22, avgScale * 9));
    const flagW = flagH * 1.15;
    for (let f = 0; f < flagCount; f++) {
      const tf = (f + 0.5) / flagCount;
      const fx = Phaser.Math.Linear(pLTop.screenX, pRTop.screenX, tf);
      const fy = Phaser.Math.Linear(pLTop.screenY, pRTop.screenY, tf) - trimH;
      const wave = Math.sin(this.elapsedClock * 6 + f * 1.4) * (flagH * 0.2);

      this.archGraphics.fillStyle(0xe2e8f0, 1);
      this.archGraphics.fillRect(fx - 1, fy - flagH, 2, flagH);
      this.archGraphics.fillStyle(flagColors[f % flagColors.length], 1);
      this.archGraphics.beginPath();
      this.archGraphics.moveTo(fx + 1, fy - flagH);
      this.archGraphics.lineTo(fx + 1 + flagW, fy - flagH * 0.65 + wave);
      this.archGraphics.lineTo(fx + 1, fy - flagH * 0.3);
      this.archGraphics.closePath();
      this.archGraphics.fillPath();
    }

    // Center starting signal light box (red countdown -> green go!)
    const midX = (pLTop.screenX + pRTop.screenX) * 0.5;
    const midY = (pLTop.screenY + pRTop.screenY) * 0.5 + bannerH + trimH;
    const boxW = Math.max(12, Math.min(72, avgScale * 26));
    const boxH = Math.max(5, Math.min(22, avgScale * 9));
    this.archGraphics.fillStyle(0x0f172a, 1);
    this.archGraphics.fillRect(midX - boxW * 0.5, midY, boxW, boxH);

    const lampR = Math.max(1.8, boxH * 0.3);
    for (let l = 0; l < 3; l++) {
      const lx = midX + (l - 1) * (boxW * 0.28);
      const ly = midY + boxH * 0.5;
      let lampCol = 0x334155;
      if (this.phase === 'playing') {
        lampCol = 0x4ade80;
      } else if (this.phase === 'countdown') {
        const litCount = 4 - this.lastCountdownStep;
        if (l < litCount) lampCol = l === 2 ? 0xfacc15 : 0xef4444;
      }
      this.archGraphics.fillStyle(lampCol, 1);
      this.archGraphics.fillCircle(lx, ly, lampR);
    }

    // Grand overhead themed gantry sign ("FÁBRICA CONSTANZO", "TIENDA CONSTANZO", or "LOS FIERREROS")
    if (
      this.track.theme === 'chocolate_constanzo' ||
      this.track.theme === 'tienda_constanzo' ||
      this.track.theme === 'tianguis_fierreros'
    ) {
      const spanW = Math.hypot(pRTop.screenX - pLTop.screenX, pRTop.screenY - pLTop.screenY);
      if (spanW > 75) {
        const isFierreros = this.track.theme === 'tianguis_fierreros';
        const isTienda = this.track.theme === 'tienda_constanzo';
        const signX = (pLTop.screenX + pRTop.screenX) * 0.5;
        const signY = (pLTop.screenY + pRTop.screenY) * 0.5 + bannerH * 0.5;
        const plaqueW = Math.min(spanW * 0.88, Math.max(96, spanW * 0.72));
        const plaqueH = Math.max(14, bannerH * 1.18);
        this.archGraphics.fillStyle(isFierreros ? 0x991b1b : isTienda ? 0x991b1b : 0x451a03, 0.96);
        this.archGraphics.fillRect(signX - plaqueW * 0.5, signY - plaqueH * 0.5, plaqueW, plaqueH);
        this.archGraphics.lineStyle(
          Math.max(2, bannerH * 0.12),
          isFierreros ? 0x22c55e : 0xfde047,
          1
        );
        this.archGraphics.strokeRect(signX - plaqueW * 0.5, signY - plaqueH * 0.5, plaqueW, plaqueH);

        const desiredText = isFierreros
          ? 'LOS FIERREROS'
          : isTienda
          ? 'TIENDA CONSTANZO'
          : 'FÁBRICA CONSTANZO';
        if (this.gantrySignText.text !== desiredText) {
          this.gantrySignText.setText(desiredText);
        }
        const fontPx = Math.max(8, Math.min(22, Math.round(plaqueW / (isFierreros ? 11.5 : 13.5))));
        this.gantrySignText
          .setFontSize(`${fontPx}px`)
          .setPosition(signX, signY)
          .setDepth(depthToOrder(avgDepth) + 1)
          .setVisible(true);
      }
    }
  }

  private syncVisuals(dt: number): void {
    const player = this.getPlayerKart(1);
    if (!player) return;

    if (this.lightningFlashTimer > 0) {
      this.lightningFlashTimer = Math.max(0, this.lightningFlashTimer - dt);
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].timer -= dt;
      if (this.lightningBolts[i].timer <= 0) {
        this.lightningBolts.splice(i, 1);
      }
    }
    const flashAlpha =
      this.lightningFlashTimer > 0
        ? Math.min(0.72, (this.lightningFlashTimer / 0.55) * (0.55 + 0.45 * Math.abs(Math.sin(this.elapsedClock * 42))))
        : 0;

    // 0. Animate the freight locomotive chugging along the right-hand parallel railroad track on Los Fierreros
    if (this.fierrerosTrainBillboard && this.track.theme === 'tianguis_fierreros' && this.track.points.length > 0) {
      this.fierrerosTrainProgress = (this.fierrerosTrainProgress + dt * 0.022) % 1;
      const n = this.track.points.length;
      const fIdx = this.fierrerosTrainProgress * n;
      const i0 = Math.floor(fIdx) % n;
      const i1 = (i0 + 1) % n;
      const frac = fIdx - Math.floor(fIdx);
      const p0 = this.track.points[i0];
      const p1 = this.track.points[i1];
      const railOff = this.track.roadHalfWidth + 18 + 34;
      const cx = Phaser.Math.Linear(p0.x, p1.x, frac);
      const cy = Phaser.Math.Linear(p0.y, p1.y, frac);
      const nx = Phaser.Math.Linear(p0.nx, p1.nx, frac);
      const ny = Phaser.Math.Linear(p0.ny, p1.ny, frac);
      this.fierrerosTrainBillboard.x = cx + nx * railOff;
      this.fierrerosTrainBillboard.y = cy + ny * railOff;
    }

    // 1. Update behind-the-kart camera smoothly for P1
    const followSpeed = this.phase === 'countdown' ? 14 : 8.5;
    this.camAngle = wrapAngle(this.camAngle + angleDiff(player.angle, this.camAngle) * Math.min(1, dt * followSpeed));
    const targetBackDist = player.boostTimer > 0 || player.starTimer > 0 ? CAM_BACK_DIST + 12 : CAM_BACK_DIST;
    this.camBackDist = Phaser.Math.Linear(this.camBackDist, targetBackDist, Math.min(1, dt * 6));

    let camX = player.x - Math.cos(this.camAngle) * this.camBackDist;
    let camY = player.y - Math.sin(this.camAngle) * this.camBackDist;
    if (this.track.theme === 'tienda_constanzo' || this.track.theme === 'urban_slp') {
      const cq = this.track.query(camX, camY);
      const wallExtra =
        this.track.theme === 'tienda_constanzo' ? TIENDA_WALL_OFFSET_EXTRA : SLP_WALL_OFFSET_EXTRA;
      const maxCamLat = this.track.roadHalfWidth + CURB_WIDTH + wallExtra - 14;
      if (Math.abs(cq.signedOffset) > maxCamLat) {
        const pt = this.track.points[cq.index];
        const sgn = Math.sign(cq.signedOffset) || 1;
        camX = pt.x + pt.nx * sgn * maxCamLat;
        camY = pt.y + pt.ny * sgn * maxCamLat;
      }
    }

    // 2. Render Mode-7 ground plane + scrolling sky horizon for P1 (camera lifts smoothly on jumps!)
    const camZ1 = CAM_HEIGHT + Math.min(28, player.jumpZ * 0.38);
    this.mode7.renderGround(camX, camY, this.camAngle, camZ1);

    // Ensure live cosmic hazards are up to date for rendering (even during countdown/title)
    if (this.track.cosmicHazards.length > 0 && this.liveCosmicHazards.length === 0) {
      this.liveCosmicHazards = evaluateCosmicHazards(this.track, this.elapsedClock);
    }

    // 2b. 2-Player Local Split-Screen Path (Top = P1, Bottom = P2)
    const isSplitRace =
      this.gameMode === 'local' &&
      (this.phase === 'countdown' || this.phase === 'playing' || this.phase === 'gameover');
    if (isSplitRace) {
      this.tiendaWallLayer.setVisible(false);
      this.slpWallLayer.setVisible(false);
      const player2 = this.getPlayerKart(2) ?? player;
      this.camAngleP2 = wrapAngle(
        this.camAngleP2 + angleDiff(player2.angle, this.camAngleP2) * Math.min(1, dt * followSpeed)
      );
      const targetBackDistP2 = player2.boostTimer > 0 || player2.starTimer > 0 ? CAM_BACK_DIST + 12 : CAM_BACK_DIST;
      this.camBackDistP2 = Phaser.Math.Linear(this.camBackDistP2, targetBackDistP2, Math.min(1, dt * 6));
      let camX2 = player2.x - Math.cos(this.camAngleP2) * this.camBackDistP2;
      let camY2 = player2.y - Math.sin(this.camAngleP2) * this.camBackDistP2;
      if (this.track.theme === 'tienda_constanzo' || this.track.theme === 'urban_slp') {
        const cq2 = this.track.query(camX2, camY2);
        const wallExtra =
          this.track.theme === 'tienda_constanzo' ? TIENDA_WALL_OFFSET_EXTRA : SLP_WALL_OFFSET_EXTRA;
        const maxCamLat = this.track.roadHalfWidth + CURB_WIDTH + wallExtra - 14;
        if (Math.abs(cq2.signedOffset) > maxCamLat) {
          const pt2 = this.track.points[cq2.index];
          const sgn2 = Math.sign(cq2.signedOffset) || 1;
          camX2 = pt2.x + pt2.nx * sgn2 * maxCamLat;
          camY2 = pt2.y + pt2.ny * sgn2 * maxCamLat;
        }
      }

      const camZ2 = CAM_HEIGHT + Math.min(28, player2.jumpZ * 0.38);
      this.mode7P2.renderGround(camX2, camY2, this.camAngleP2, camZ2);

      const baseData = {
        track: this.track,
        elapsedClock: this.elapsedClock,
        phase: this.phase,
        lastCountdownStep: this.lastCountdownStep,
        tiendaWalls: this.tiendaWallLayer.segments,
        slpWalls: this.slpWallLayer.segments,
        trees: this.treeBillboards,
        scenery: this.sceneryBillboards,
        itemBoxes: this.itemBoxes,
        mudHazards: this.mudHazards,
        projectiles: this.projectiles,
        particles: this.particles,
        cosmicHazards: this.liveCosmicHazards,
        panchisEntities: this.panchisEntities,
        lightningFlashAlpha: flashAlpha,
        lightningBolts: this.lightningBolts,
      };
      const mapKarts = (focusSlot: 1 | 2) =>
        this.karts.map((k) => ({
          x: k.x,
          y: k.y,
          angle: k.angle,
          speed: k.speed,
          steerVisual: k.steerVisual,
          visualSlip: k.visualSlip,
          spinAngle: k.spinAngle,
          hopTimer: k.hopTimer,
          jumpZ: k.jumpZ,
          overGap: k.overGap,
          offRoad: k.offRoad,
          stunTimer: k.stunTimer,
          shieldTimer: k.shieldTimer,
          starTimer: k.starTimer,
          shrinkTimer: k.shrinkTimer,
          shrinkScale: k.shrinkScale,
          isMoto: k.config.vehicleType === 'motorcycle',
          isFocusPlayer: k.isPlayer && (k.playerSlot ?? 1) === focusSlot,
          rescueZ: k.rescueZ,
          rescueTimer: k.rescueTimer,
          rescueFlashTimer: k.rescueFlashTimer,
          rescueFallMode: k.rescueFallMode,
          rescueRepositioned: k.rescueRepositioned,
          angles: k.angles,
        }));

      const speedLines1 = Math.max(
        Math.min(1, player.speedLineTimer * 1.4),
        player.jumpZ > 16 ? Math.min(0.8, (player.jumpZ - 16) / 50) : 0
      );
      const speedLines2 = Math.max(
        Math.min(1, player2.speedLineTimer * 1.4),
        player2.jumpZ > 16 ? Math.min(0.8, (player2.jumpZ - 16) / 50) : 0
      );

      this.splitRenderer.render(
        this.mode7,
        this.camAngle,
        this.mode7P2,
        this.camAngleP2,
        { ...baseData, karts: mapKarts(1), speedLineIntensity: speedLines1 },
        { ...baseData, karts: mapKarts(2), speedLineIntensity: speedLines2 }
      );

      const maxNormSpd = Math.max(
        Math.abs(player.speed) / player.config.topSpeed,
        Math.abs(player2.speed) / player2.config.topSpeed
      );
      this.audio.updateEngine(
        maxNormSpd,
        player.drifting || player2.drifting,
        this.phase === 'playing',
        player.shrinkTimer > 0 && player2.shrinkTimer > 0
      );
      return;
    }

    // 2c. Render enclosed 3D store walls (Tienda Constanzo) or continuous street facade walls (Circuito Los Ángeles)
    if (this.track.theme === 'tienda_constanzo') {
      this.tiendaWallLayer.render(this.mode7.getCameraState());
      this.slpWallLayer.setVisible(false);
    } else if (this.track.theme === 'urban_slp') {
      this.slpWallLayer.render(this.mode7.getCameraState());
      this.tiendaWallLayer.setVisible(false);
    } else {
      this.tiendaWallLayer.setVisible(false);
      this.slpWallLayer.setVisible(false);
    }

    // 2d. Render animated floor boost pad chevrons, 3D Holographic Jump Ramps & Panchis chains/posts
    this.rampGraphics.clear();
    if (this.track.boostPads.length > 0) {
      drawBoostPadsPhaser(this.rampGraphics, this.mode7, this.track.boostPads, this.elapsedClock);
    }
    if (this.track.jumpRamps.length > 0) {
      drawJumpRampsPhaser(this.rampGraphics, this.mode7, this.track.jumpRamps, this.elapsedClock);
    }
    if (this.panchisEntities.length > 0) {
      drawPanchisChainPhaser(this.rampGraphics, this.mode7, this.panchisEntities);
    }

    const isWallOccluded = (screenX: number, depth: number): boolean =>
      this.tiendaWallLayer.isOccluded(screenX, depth) ||
      this.slpWallLayer.isOccluded(screenX, depth);

    // 3. Draw Start/Finish archway if visible
    this.drawStartFinishArch();

    // 4. Project upright meadow & avenue trees with aerial perspective, horizon fade & gentle wind sway
    const hazeColor =
      this.track.theme === 'cosmic_arcoiris'
        ? { r: 72, g: 58, b: 148 }
        : this.track.theme === 'tienda_constanzo'
        ? { r: 236, g: 218, b: 188 }
        : this.track.theme === 'chocolate_constanzo'
        ? { r: 214, g: 162, b: 112 }
        : { r: 196, g: 232, b: 248 };

    const computeDepthTint = (depth: number, maxD: number): number => {
      const t = Phaser.Math.Clamp((depth - 520) / (maxD - 520), 0, 0.42);
      if (t <= 0.01) return 0xffffff;
      const r = Math.round(255 + (hazeColor.r - 255) * t);
      const g = Math.round(255 + (hazeColor.g - 255) * t);
      const b = Math.round(255 + (hazeColor.b - 255) * t);
      return (r << 16) | (g << 8) | b;
    };

    for (let ti = 0; ti < this.treeBillboards.length; ti++) {
      const tree = this.treeBillboards[ti];
      const p = this.mode7.project(tree.x, tree.y, 0);
      if (!p.visible || p.depth > 1950 || isWallOccluded(p.screenX, p.depth)) {
        tree.sprite.setVisible(false);
        tree.shadow.setVisible(false);
        continue;
      }
      const worldH = 158 * tree.scale;
      const sc = (p.scale * worldH) / 256;
      const ord = depthToOrder(p.depth);
      const alpha = p.depth > 1520 ? Math.max(0, 1 - (p.depth - 1520) / 430) : 1;
      const sway = Math.sin(this.elapsedClock * 1.85 + ti * 1.37) * 0.022;
      tree.sprite
        .setVisible(true)
        .setPosition(p.screenX, p.screenY)
        .setScale(sc)
        .setRotation(sway)
        .setAlpha(alpha)
        .setTint(computeDepthTint(p.depth, 1950))
        .setDepth(ord);
      tree.shadow
        .setVisible(true)
        .setPosition(p.screenX, p.screenY - 1)
        .setDisplaySize(sc * 195, sc * 54)
        .setAlpha(0.38 * alpha)
        .setDepth(ord - 0.5);
    }

    // 4b. Project detailed roadside props (grandstands, bushes, signs, houses, stalls, lamps, crystals)
    for (let pi = 0; pi < this.sceneryBillboards.length; pi++) {
      const prop = this.sceneryBillboards[pi];
      const floatZ =
        prop.texKey === 'prop_cosmic_crystal'
          ? 12 + Math.sin(this.elapsedClock * 2.4 + pi * 1.1) * 7
          : 0;
      const p = this.mode7.project(prop.x, prop.y, floatZ);
      if (!p.visible || p.depth > prop.maxDepth || isWallOccluded(p.screenX, p.depth)) {
        prop.sprite.setVisible(false);
        prop.shadow?.setVisible(false);
        continue;
      }
      const sc = (p.scale * prop.worldH) / prop.texH;
      const ord = depthToOrder(p.depth);
      const fadeStart = prop.maxDepth * 0.78;
      const alpha =
        p.depth > fadeStart
          ? Math.max(0, 1 - (p.depth - fadeStart) / (prop.maxDepth - fadeStart))
          : 1;
      const bushSway =
        prop.texKey === 'prop_bush'
          ? Math.sin(this.elapsedClock * 2.1 + pi * 0.9) * 0.018
          : 0;
      prop.sprite
        .setVisible(true)
        .setPosition(p.screenX, p.screenY)
        .setScale(sc)
        .setRotation(bushSway)
        .setAlpha(alpha)
        .setTint(computeDepthTint(p.depth, prop.maxDepth))
        .setDepth(ord);
      if (prop.shadow) {
        const pGround = floatZ > 0 ? this.mode7.project(prop.x, prop.y, 0) : p;
        prop.shadow
          .setVisible(true)
          .setPosition(pGround.screenX, pGround.screenY - 1)
          .setDisplaySize(sc * prop.shadowW, sc * prop.shadowH)
          .setAlpha(0.34 * alpha)
          .setDepth(ord - 0.5);
      }
    }

    // 5. Project rotating 3D crystal item boxes
    for (const box of this.itemBoxes) {
      if (box.respawnTimer > 0) {
        box.gfx.clear();
        box.gfx.setVisible(false);
        box.shadow.setVisible(false);
        continue;
      }
      const bobZ = 10 + Math.sin(box.phase) * 3.8;
      const pGround = this.mode7.project(box.x, box.y, 0);
      const pBox = this.mode7.project(box.x, box.y, bobZ);
      if (!pBox.visible || pBox.depth > 1600 || isWallOccluded(pBox.screenX, pBox.depth)) {
        box.gfx.clear();
        box.gfx.setVisible(false);
        box.shadow.setVisible(false);
        continue;
      }
      const radiusPx = pBox.scale * 9.8;
      const ord = depthToOrder(pBox.depth);
      box.gfx.setVisible(true).setDepth(ord);
      draw3DItemBoxPhaser(box.gfx, pBox.screenX, pBox.screenY, radiusPx, box.phase);
      box.shadow
        .setVisible(true)
        .setPosition(pGround.screenX, pGround.screenY)
        .setDisplaySize(radiusPx * 2.2, radiusPx * 0.68)
        .setDepth(ord - 0.5);
    }

    // 6. Project mud, crumpled chocolate wrapper, & melted chocolate puddle hazards
    for (const m of this.mudHazards) {
      const p = this.mode7.project(m.x, m.y, 0);
      if (!p.visible || p.depth > 1500 || isWallOccluded(p.screenX, p.depth)) {
        m.sprite.setVisible(false);
        continue;
      }
      const isWrapper = m.kind === 'wrapper';
      const isPuddle = m.kind === 'chocolate_puddle';
      const sc = (p.scale * (isPuddle ? 30 : isWrapper ? 19 : 26)) / 256;
      m.sprite
        .setVisible(true)
        .setPosition(p.screenX, p.screenY)
        .setScale(sc, sc * (isPuddle ? 0.62 : isWrapper ? 0.86 : 0.45))
        .setDepth(depthToOrder(p.depth) - 1);
    }

    // 7. Project acorn & flapping open book projectiles
    const bookFlapKey =
      Math.floor(this.elapsedClock * 10) % 2 === 0 ? 'item_book_open1' : 'item_book_open2';
    for (const proj of this.projectiles) {
      const p = this.mode7.project(proj.x, proj.y, proj.z);
      if (!p.visible || p.depth > 1650 || isWallOccluded(p.screenX, p.depth)) {
        proj.sprite.setVisible(false);
        continue;
      }
      const worldSz = proj.kind === 'book' ? 23 : 16;
      const sc = (p.scale * worldSz) / 256;
      if (proj.kind === 'book') {
        if (proj.sprite.texture.key !== bookFlapKey) {
          proj.sprite.setTexture(bookFlapKey);
        }
        proj.sprite
          .setVisible(true)
          .setPosition(p.screenX, p.screenY)
          .setScale(sc)
          .setRotation(Math.sin(this.elapsedClock * 12) * 0.22)
          .setDepth(depthToOrder(p.depth));
      } else {
        proj.sprite
          .setVisible(true)
          .setPosition(p.screenX, p.screenY)
          .setScale(sc)
          .setRotation(this.elapsedClock * 12)
          .setDepth(depthToOrder(p.depth));
      }
    }

    // 7b. Render spectacular cosmic hazards (Autopista Arcoíris) & on-track meteor crystal sprites
    this.cosmicHazardGfx.clear();
    if (this.liveCosmicHazards.length > 0) {
      drawCosmicHazardsPhaser(
        this.cosmicHazardGfx,
        this.mode7,
        this.liveCosmicHazards,
        this.elapsedClock
      );
      let crystalIdx = 0;
      for (const h of this.liveCosmicHazards) {
        if (h.spec.kind !== 'meteor_crystal') continue;
        const spr = this.meteorCrystalSprites[crystalIdx++];
        if (!spr) continue;
        const p = this.mode7.project(h.x, h.y, h.z);
        if (!p.visible || p.depth <= 22 || p.depth > 1850) {
          spr.setVisible(false);
          continue;
        }
        const sc = (p.scale * 46) / 256;
        spr
          .setVisible(true)
          .setPosition(p.screenX, p.screenY)
          .setScale(sc)
          .setDepth(depthToOrder(p.depth));
      }
    } else {
      for (const spr of this.meteorCrystalSprites) spr.setVisible(false);
    }

    // 7c. Project Giant Panchis (trackside guard hazards & deployed charging item pugs)
    for (const p of this.panchisEntities) {
      if (!p.sprite || !p.shadow || !p.alertText) continue;
      const pG = this.mode7.project(p.x, p.y, 0);
      const pBody = this.mode7.project(p.x, p.y, p.z);
      if (
        !pBody.visible ||
        pBody.depth <= 20 ||
        pBody.depth > 1950 ||
        isWallOccluded(pBody.screenX, pBody.depth)
      ) {
        p.sprite.setVisible(false);
        p.shadow.setVisible(false);
        p.alertText.setVisible(false);
        continue;
      }
      const sc = (pBody.scale * PANCHIS_WORLD_SCALE) / 256;
      const ord = depthToOrder(pBody.depth);
      const isCharging = p.state === 'CHARGING';
      const gallopStretch = isCharging
        ? 1 + Math.sin(this.elapsedClock * 20 + p.hopPhase) * 0.1
        : 1;
      const breath =
        p.state === 'COOLDOWN'
          ? 1 + Math.sin(this.elapsedClock * 12) * 0.07
          : gallopStretch;
      const tilt = isCharging
        ? Math.sin(this.elapsedClock * 18 + p.hopPhase) * 0.14
        : p.state === 'CHASE'
        ? Math.sin(this.elapsedClock * 15 + p.hopPhase) * 0.09
        : 0;
      const alpha =
        p.state === 'STUNNED' ? (Math.sin(this.elapsedClock * 24) > 0 ? 0.95 : 0.55) : 1;

      p.sprite
        .setVisible(true)
        .setPosition(pBody.screenX, pBody.screenY)
        .setScale(sc * (isCharging ? 2 - gallopStretch : 1), sc * breath)
        .setFlipX(p.facingFlip)
        .setRotation(tilt)
        .setAlpha(alpha)
        .setDepth(ord);

      if (pG.visible) {
        const elevScale = Math.max(0.45, 1 - p.z / 75);
        p.shadow
          .setVisible(true)
          .setPosition(pG.screenX, pG.screenY - 1)
          .setDisplaySize(sc * 220 * elevScale, sc * 68 * elevScale)
          .setAlpha(0.44 * elevScale)
          .setDepth(ord - 0.5);
      } else {
        p.shadow.setVisible(false);
      }

      if (p.state === 'ALERT' || p.barkTextTimer > 0 || p.state === 'STUNNED' || isCharging) {
        const label =
          p.state === 'STUNNED'
            ? '★ ATURDIDO ★'
            : isCharging
            ? '¡GUAU! ¡A UN LADO!'
            : '! ¡BARK!';
        const fontPx = Math.max(11, Math.min(24, Math.round(sc * 256 * 0.22)));
        p.alertText
          .setText(label)
          .setFontSize(`${fontPx}px`)
          .setColor(p.state === 'STUNNED' ? '#fde047' : isCharging ? '#fb923c' : '#ff4d6d')
          .setPosition(pBody.screenX, pBody.screenY - sc * 256 * breath - 4)
          .setVisible(true)
          .setDepth(ord + 0.6);
      } else {
        p.alertText.setVisible(false);
      }
    }

    // 8. Project all karts (player + rivals)
    const starAuras: Array<{ x: number; y: number; rx: number; ry: number; color: number }> = [];
    for (const k of this.karts) {
      const hopZ = k.hopTimer > 0 ? Math.sin((k.hopTimer / 0.16) * Math.PI) * 14 : 0;
      const rumbleZ =
        k.jumpZ > 1
          ? 0
          : k.offRoad && Math.abs(k.speed) > 60
          ? Math.abs(Math.sin(this.elapsedClock * 32)) * 2.2
          : Math.abs(k.speed) > 100
          ? Math.abs(Math.sin(this.elapsedClock * 20)) * 0.7
          : 0;

      const pGround = this.mode7.project(k.x, k.y, 0);
      const pKart = this.mode7.project(k.x, k.y, hopZ + rumbleZ + k.jumpZ + k.rescueZ);

      if (
        !pKart.visible ||
        pKart.depth > 1800 ||
        (!k.isPlayer && isWallOccluded(pKart.screenX, pKart.depth))
      ) {
        k.sprite.setVisible(false);
        k.shadow.setVisible(false);
        k.shieldSprite.setVisible(false);
        continue;
      }

      const starPulse = k.starTimer > 0 ? 1.05 + Math.sin(this.elapsedClock * 24) * 0.045 : 1.0;
      const sc = (pKart.scale * 22.5 * starPulse * k.shrinkScale) / 256;
      const ord = depthToOrder(pKart.depth);

      // Resolve 8-angle volumetric perspective from relative camera angle + steering/drifting yaw + collision/stun spin
      const steerYaw =
        k.stunTimer > 0
          ? 0
          : k.steerVisual * 0.52 + k.visualSlip * 1.25;
      const visualHeading = wrapAngle(k.angle + steerYaw + k.spinAngle);
      const relAngle = angleDiff(visualHeading, this.camAngle);
      const persp = resolveKartPerspective(k.angles, relAngle);
      k.perspectiveSector = persp.sector;

      if (k.sprite.texture.key !== persp.textureKey) {
        k.sprite.setTexture(persp.textureKey);
      }
      k.sprite.setFlipX(persp.flipX);

      // Subtle volumetric tilt (motorcycles lean deeper into turns & drifts!)
      const isMoto = k.config.vehicleType === 'motorcycle';
      let tilt = 0;
      const scaleX = sc;
      const scaleY = sc * (k.hopTimer > 0 || k.jumpZ > 4 ? 1.06 : 1.0);
      if (k.stunTimer > 0) {
        tilt = Math.sin(this.elapsedClock * 20) * 0.14;
      } else if (isMoto) {
        tilt = k.steerVisual * 0.16 + k.visualSlip * 0.3;
      } else {
        tilt = k.steerVisual * 0.08 + k.visualSlip * 0.2;
      }

      // Slight horizontal shift on player drift for tactile feedback
      const driftShiftX = k.isPlayer ? k.visualSlip * 26 : 0;

      // Chocolate Rojo Rainbow Star flashing colors on racer & kart!
      if (k.starTimer > 0) {
        const tintIdx = Math.floor(this.elapsedClock * 16) % RAINBOW_STAR_TINTS.length;
        const tintColor = RAINBOW_STAR_TINTS[tintIdx];
        k.sprite.setTint(tintColor);
        starAuras.push({
          x: pKart.screenX + driftShiftX,
          y: pKart.screenY - sc * 110,
          rx: sc * 138,
          ry: sc * 124,
          color: tintColor,
        });
      } else {
        k.sprite.clearTint();
      }

      let kartAlpha = 1;
      if (k.rescueTimer > 0 && !k.rescueRepositioned && k.rescueFallMode) {
        kartAlpha = Math.max(0.25, 1 + k.rescueZ / 42);
      } else if (k.rescueTimer > 0 || k.rescueFlashTimer > 0) {
        kartAlpha = Math.sin(this.elapsedClock * 28) > 0 ? 1 : 0.45;
      }

      k.sprite
        .setVisible(true)
        .setAlpha(kartAlpha)
        .setPosition(pKart.screenX + driftShiftX, pKart.screenY)
        .setScale(scaleX, scaleY)
        .setRotation(tilt)
        .setDepth(ord);

      const elevZ = Math.max(0, k.rescueZ + k.jumpZ);
      const shadowScale = elevZ > 0 ? Math.max(0.25, 1 - elevZ / 95) : 1;
      if (k.rescueZ <= -2 || k.overGap) {
        k.shadow.setVisible(false);
      } else {
        k.shadow
          .setVisible(true)
          .setAlpha(0.42 * shadowScale)
          .setPosition(pGround.screenX + driftShiftX, pGround.screenY - 1)
          .setDisplaySize(sc * (isMoto ? 156 : 215) * shadowScale, sc * (isMoto ? 52 : 58) * shadowScale)
          .setDepth(ord - 0.5);
      }

      if (k.shieldTimer > 0) {
        const pulse = sc * (1.28 + Math.sin(this.elapsedClock * 10) * 0.08);
        k.shieldSprite
          .setVisible(true)
          .setPosition(pKart.screenX + driftShiftX, pKart.screenY - sc * 110)
          .setScale(pulse)
          .setDepth(ord + 0.5);
      } else {
        k.shieldSprite.setVisible(false);
      }
    }

    // 9. Render 3D-projected particles, rainbow star aura rings, radial speed lines, lightning bolts & screen flash
    this.fxGraphics.clear();
    for (const aura of starAuras) {
      this.fxGraphics.lineStyle(3.5, aura.color, 0.85);
      this.fxGraphics.strokeEllipse(aura.x, aura.y, aura.rx * 2, aura.ry * 2);
      this.fxGraphics.lineStyle(1.8, 0xffffff, 0.75);
      this.fxGraphics.strokeEllipse(aura.x, aura.y, aura.rx * 1.72, aura.ry * 1.72);
    }
    for (const pt of this.particles) {
      const p = this.mode7.project(pt.x, pt.y, pt.z);
      if (!p.visible || p.depth > 1400) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      const sz = Math.max(2, p.scale * pt.size * 0.45);
      this.fxGraphics.fillStyle(pt.color, alpha);
      this.fxGraphics.fillRect(p.screenX - sz * 0.5, p.screenY - sz * 0.5, sz, sz);
    }

    // Screen-space radial speed lines on boost pads & big jumps
    const speedLineIntensity = Math.max(
      Math.min(1, player.speedLineTimer * 1.4),
      player.jumpZ > 16 ? Math.min(0.85, (player.jumpZ - 16) / 50) : 0
    );
    if (speedLineIntensity > 0.02) {
      drawSpeedLinesPhaser(
        this.fxGraphics,
        this.scale.width,
        this.scale.height,
        speedLineIntensity,
        this.elapsedClock
      );
    }

    // Jagged sky-to-kart lightning bolts
    for (const bolt of this.lightningBolts) {
      const p = this.mode7.project(bolt.x, bolt.y, 6);
      if (!p.visible || p.depth > 1800) continue;
      const lifeT = Phaser.Math.Clamp(bolt.timer / Math.max(0.01, bolt.maxTimer), 0, 1);
      const segs = 7;
      const jitter = Phaser.Math.Clamp(p.scale * 14, 7, 30);
      const pts: Array<{ x: number; y: number }> = [];
      for (let s = 0; s <= segs; s++) {
        const frac = s / segs;
        const jag =
          s === 0 || s === segs ? 0 : Math.sin(bolt.seed + s * 2.7 + this.elapsedClock * 40) * jitter;
        pts.push({ x: p.screenX + jag, y: p.screenY * frac });
      }
      // Outer golden electric glow
      this.fxGraphics.lineStyle(Phaser.Math.Clamp(p.scale * 6.5, 4, 14), 0xfacc15, lifeT * 0.92);
      this.fxGraphics.beginPath();
      for (let s = 0; s < pts.length; s++) {
        if (s === 0) this.fxGraphics.moveTo(pts[s].x, pts[s].y);
        else this.fxGraphics.lineTo(pts[s].x, pts[s].y);
      }
      this.fxGraphics.strokePath();
      // Inner white-cyan core
      this.fxGraphics.lineStyle(Phaser.Math.Clamp(p.scale * 2.8, 2, 6), 0xe0f2fe, lifeT);
      this.fxGraphics.beginPath();
      for (let s = 0; s < pts.length; s++) {
        if (s === 0) this.fxGraphics.moveTo(pts[s].x, pts[s].y);
        else this.fxGraphics.lineTo(pts[s].x, pts[s].y);
      }
      this.fxGraphics.strokePath();
    }

    // Dramatic lightning screen flash
    if (flashAlpha > 0.01) {
      this.fxGraphics.fillStyle(0xfef9c3, flashAlpha);
      this.fxGraphics.fillRect(0, 0, this.scale.width, this.scale.height);
    }

    // 10. Modulate engine & drift audio
    this.audio.updateEngine(
      Math.abs(player.speed) / player.config.topSpeed,
      player.drifting,
      this.phase === 'playing',
      player.shrinkTimer > 0
    );
  }

  private syncHud(): void {
    const player = this.getPlayerKart(1);
    if (!player) return;

    if (this.phase === 'playing' || this.phase === 'countdown') {
      if (this.gameMode === 'local') {
        const player2 = this.getPlayerKart(2) ?? player;
        this.ui.updateSplitHud({
          raceTime: this.raceTime,
          totalLaps: TOTAL_LAPS,
          p1: {
            rank: player.rank,
            lap: player.lap,
            speedKmh: Math.abs(player.speed) * 0.28,
            item: player.item,
          },
          p2: {
            rank: player2.rank,
            lap: player2.lap,
            speedKmh: Math.abs(player2.speed) * 0.28,
            item: player2.item,
          },
        });
      } else {
        this.ui.updateHud({
          rank: player.rank,
          lap: player.lap,
          totalLaps: TOTAL_LAPS,
          raceTime: this.raceTime,
          speedKmh: Math.abs(player.speed) * 0.28,
          driftChargeNorm: Math.min(1, player.driftCharge / 1.25),
          driftStage: player.driftStage,
          item: player.item,
        });
      }

      this.ui.drawMinimap(
        this.track,
        this.karts.map((k) => ({
          x: k.x,
          y: k.y,
          cssColor: k.config.cssColor,
          isPlayer: k.isPlayer,
          playerSlot: k.playerSlot,
        }))
      );
    }
  }

  private getStateSnapshot(): GameHandleState {
    const player = this.getPlayerKart(1);
    const player2 = this.gameMode === 'local' ? this.getPlayerKart(2) : undefined;
    const screen: 'title' | 'playing' | 'gameover' =
      this.phase === 'attract' ||
      this.phase === 'main_menu' ||
      this.phase === 'title' ||
      this.phase === 'mode_select' ||
      this.phase === 'track_select' ||
      this.phase === 'online_lobby'
        ? 'title'
        : this.phase === 'gameover'
        ? 'gameover'
        : 'playing';

    const selectedRacerId = this.ui ? this.ui.getSelectedRacerId() : RACERS[0].id;
    const activeCup = this.cupMode && this.activeCupId
      ? CUPS.find((c) => c.id === this.activeCupId)
      : undefined;
    const unlockedCups = CUPS.filter(
      (c) => !c.unlockable || this.cupProgress.polvoCosmicoUnlocked
    ).map((c) => c.id);

    return {
      screen,
      phase: this.phase,
      gameMode: this.gameMode,
      selectedTrackId: this.selectedTrackId,
      cupMode: this.cupMode,
      activeCupId: this.activeCupId,
      cupRaceIndex: this.cupRaceIndex,
      cupTotalRaces: activeCup ? activeCup.tracks.length : 1,
      unlockedCups,
      wonCups: [...this.cupProgress.wonCups],
      copaCajetaAwarded: this.lastCupWonCopaCajeta,
      activeBoleroTrackId: this.audio.getActiveBoleroTrackId(),
      trackLength: Math.round(this.track.totalLength),
      score: player ? Math.max(0, Math.round(this.getTotalProgress(player) * 1000)) : 0,
      lives: TOTAL_LAPS,
      lap: player ? Math.min(player.lap, TOTAL_LAPS) : 1,
      totalLaps: TOTAL_LAPS,
      rank: player?.rank ?? 1,
      item: player?.item ?? null,
      raceTime: Number(this.raceTime.toFixed(2)),
      selectedRacerId,
      selectedRacerP2Id: this.gameMode === 'local' ? this.ui?.getSelectedRacerP2Id() : undefined,
      selectedOutfitId: this.ui ? this.ui.getSelectedOutfitId(selectedRacerId) : undefined,
      unlockedSecretIds: this.ui ? this.ui.getUnlockedSecretIds() : [],
      onlineRoomCode: this.online?.getRoomCode() || undefined,
      player: {
        x: Math.round(player?.x ?? 0),
        y: Math.round(player?.y ?? 0),
        speed: Math.round(player?.speed ?? 0),
        angle: Number((player?.angle ?? 0).toFixed(3)),
        drifting: Boolean(player?.drifting),
        driftCharge: Number((player?.driftCharge ?? 0).toFixed(2)),
        boostTimer: Number((player?.boostTimer ?? 0).toFixed(2)),
        shieldTimer: Number((player?.shieldTimer ?? 0).toFixed(2)),
        starTimer: Number((player?.starTimer ?? 0).toFixed(2)),
        shrinkTimer: Number((player?.shrinkTimer ?? 0).toFixed(2)),
        stunTimer: Number((player?.stunTimer ?? 0).toFixed(2)),
        offRoad: Boolean(player?.offRoad),
        perspectiveSector: player?.perspectiveSector ?? 0,
        jumpZ: Number((player?.jumpZ ?? 0).toFixed(1)),
        airborne: Boolean(player?.airborne),
      },
      player2: player2
        ? {
            x: Math.round(player2.x),
            y: Math.round(player2.y),
            speed: Math.round(player2.speed),
            angle: Number(player2.angle.toFixed(3)),
            lap: Math.min(player2.lap, TOTAL_LAPS),
            rank: player2.rank,
            item: player2.item,
            shrinkTimer: Number(player2.shrinkTimer.toFixed(2)),
          }
        : undefined,
      standings: this.getStandingsSnapshot(),
    };
  }

  private registerGameHandle(): void {
    const scene = this;
    window.game = {
      get state(): GameHandleState {
        return scene.getStateSnapshot();
      },
      sim(seconds: number): void {
        const step = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / step));
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(step);
        }
      },
      pause(): void {
        scene.paused = true;
        scene.audio.updateEngine(0, false, false);
      },
      resume(): void {
        scene.paused = false;
      },
      startRace(racerId?: string): void {
        scene.startRace(racerId);
      },
      restartRace(): void {
        scene.startRace();
      },
      selectRacer(racerId: string): void {
        scene.ui.selectRacer(racerId);
      },
      selectTrack(trackId: TrackId): void {
        scene.ui.selectTrack(trackId);
      },
      selectCup(cupId: CupId): void {
        scene.ui.selectCup(cupId);
      },
      startCup(cupId: CupId): void {
        scene.startCup(cupId);
      },
      nextCupRace(): void {
        scene.advanceCupRace();
      },
      selectMode(mode: GameMode): void {
        scene.selectModeFromMainMenu(mode);
      },
      toggleOutfit(): void {
        scene.ui.toggleSelectedOutfit();
      },
      useItem(): void {
        scene.triggerPlayerItem(1);
      },
      giveItem(item: ItemType): void {
        const p = scene.getPlayerKart(1);
        if (p) {
          p.item = item;
          scene.syncHud();
        }
      },
      finishRace(): void {
        const player = scene.getPlayerKart(1);
        if (!player) return;
        if (scene.raceTime < 5) {
          scene.raceTime = 139.583;
        }
        player.lap = TOTAL_LAPS + 1;
        player.finished = true;
        player.finishTime = scene.raceTime;
        scene.onPlayerFinished();
      },
    };
  }
}
