import {
  CUPS,
  ITEMS,
  RACERS,
  STANDARD_CUP_IDS,
  TRACKS,
  getRacerOutfit,
  type CupId,
  type CupProgressData,
  type GameMode,
  type ItemType,
  type RacerAngleSet,
  type RacerConfig,
  type StandingEntry,
  type TrackId,
} from './types';
import type { CircuitTrack } from './track';
import type { OnlineLobbySnapshot } from './online';
import { PodiumCeremony } from './podiumCeremony';

export interface HudCallbacks {
  onOpenMainMenu: () => void;
  onBackToTitle: () => void;
  onSelectMode: (mode: GameMode) => void;
  onSelectTrack: (trackId: TrackId) => void;
  onSelectCup?: (cupId: CupId) => void;
  onStartCup?: (cupId: CupId) => void;
  onNextCupRace?: () => void;
  onOpenTrackSelect: () => void;
  onSoloModeSelected?: (isCupMode: boolean) => void;
  onSoloModeBackToMainMenu?: () => void;
  onTrackBackToSelect: () => void;
  onBackToAttract: () => void;
  onSelectRacer: (racerId: string) => void;
  onSelectRacerP2?: (racerId: string) => void;
  onToggleOutfit: (racerId: string, outfitIndex: number) => void;
  onSecretUnlocked?: (racerId: string) => void;
  onOrientationBlocked?: (blocked: boolean) => void;
  onStart: () => void;
  onRestart: () => void;
  onReturnToSelect: () => void;
  onReturnToMainMenu: () => void;
  onUseItem: () => void;
  onToggleMute: () => boolean;
  onPauseToggle: () => void;
  onPauseResume: () => void;
  onPauseRestart: () => void;
  onPauseToSelect: () => void;
  onPauseToTitle: () => void;
  onOnlineCreateRoom: () => void;
  onOnlineJoinRoom: (code: string) => void;
  onOnlineLeaveRoom: () => void;
  onOnlineStartRace: () => void;
  onOnlineBackToMenu: () => void;
  onOnlineSelectRacer: (racerId: string) => void;
  onOnlineConfigureServer?: (serverUrl: string) => void;
  onOnlineSetNickname?: (nickname: string) => void;
  onOnlineToggleReady?: () => void;
  onOnlineSetCup?: (cupId: CupId | null) => void;
}

const GRID_COLUMNS = 5;
const MIN_GRID_SLOTS = 15;
const SECRET_TRIGGER_RACER_ID = 'papel';
const SECRET_UNLOCK_SEQUENCE = ['julieta', 'leo'] as const;
const SECRET_REQUIRED_CLICKS = 5;
const STORAGE_UNLOCKED_SECRETS_KEY = 'rangel_kart_unlocked_secrets';
const MODE_ORDER: GameMode[] = ['solo', 'local', 'online'];

const TURNTABLE_SEQUENCE: Array<(a: RacerAngleSet) => { src: string; flip: boolean }> = [
  (a) => ({ src: a.front34Path, flip: false }),
  (a) => ({ src: a.frontPath, flip: false }),
  (a) => ({ src: a.front34Path, flip: true }),
  (a) => ({ src: a.sidePath, flip: true }),
  (a) => ({ src: a.back34Path, flip: true }),
  (a) => ({ src: a.backPath, flip: false }),
  (a) => ({ src: a.back34Path, flip: false }),
  (a) => ({ src: a.sidePath, flip: false }),
];

export class RaceUI {
  private readonly attractScreen: HTMLElement;
  private readonly btnAttractStart: HTMLButtonElement;
  private readonly mainMenuScreen: HTMLElement;
  private readonly btnMenuToTitle: HTMLButtonElement;
  private readonly btnModeSolo: HTMLButtonElement;
  private readonly btnModeLocal: HTMLButtonElement;
  private readonly btnModeOnline: HTMLButtonElement;
  private readonly menuShowcaseStage: HTMLElement | null;
  private readonly menuShowcaseImg: HTMLImageElement | null;
  private readonly menuShowcaseName: HTMLElement | null;
  private readonly menuShowcaseTag: HTMLElement | null;
  private readonly menuShowcaseDot: HTMLElement | null;
  private readonly titleScreen: HTMLElement;
  private readonly onlineScreen: HTMLElement;
  private readonly previewStage: HTMLElement | null;
  private readonly dualPreviewStage: HTMLElement | null;
  private readonly p2TargetBar: HTMLElement | null;
  private readonly btnTargetP1: HTMLButtonElement | null;
  private readonly btnTargetP2: HTMLButtonElement | null;
  private readonly dualCardP1: HTMLElement | null;
  private readonly dualCardP2: HTMLElement | null;
  private readonly dualImgP1: HTMLImageElement | null;
  private readonly dualImgP2: HTMLImageElement | null;
  private readonly dualNameP1: HTMLElement | null;
  private readonly dualNameP2: HTMLElement | null;
  private readonly selectHeading: HTMLElement | null;
  private readonly selectModePill: HTMLElement | null;
  private readonly rotateOverlay: HTMLElement | null;
  private readonly secretUnlockBanner: HTMLElement | null;
  private readonly raceHud: HTMLElement;
  private readonly soloHud: HTMLElement;
  private readonly splitHud: HTMLElement;
  private readonly hudOnlineBadge: HTMLElement;
  private readonly pauseScreen: HTMLElement;
  private readonly finishScreen: HTMLElement;
  private readonly racerPicker: HTMLElement;
  private readonly rosterCountEl: HTMLElement;
  private readonly hudPosTotalEl: HTMLElement | null;
  private readonly previewKartImg: HTMLImageElement;
  private readonly previewRacerName: HTMLElement;
  private readonly previewRacerTag: HTMLElement;
  private readonly previewColorDot: HTMLElement;
  private readonly btnToggleOutfit: HTMLButtonElement;
  private readonly outfitLabelEl: HTMLElement;
  private readonly btnToggleOutfitP1: HTMLButtonElement | null;
  private readonly outfitLabelP1: HTMLElement | null;
  private readonly btnToggleOutfitP2: HTMLButtonElement | null;
  private readonly outfitLabelP2: HTMLElement | null;
  private readonly selectedStatsEl: HTMLElement;
  private readonly controlsHint: HTMLElement;
  private readonly btnBackAttract: HTMLButtonElement;
  private readonly btnSpinLeft: HTMLButtonElement;
  private readonly btnSpinRight: HTMLButtonElement;
  private readonly btnStart: HTMLButtonElement;
  private readonly btnRestart: HTMLButtonElement;
  private readonly btnChangeRacer: HTMLButtonElement;
  private readonly btnFinishMenu: HTMLButtonElement;
  private readonly btnMute: HTMLButtonElement;
  private readonly btnPause: HTMLButtonElement;
  private readonly btnMuteSplit: HTMLButtonElement;
  private readonly btnPauseSplit: HTMLButtonElement;
  private readonly btnPauseResume: HTMLButtonElement;
  private readonly btnPauseRestart: HTMLButtonElement;
  private readonly btnPauseSelect: HTMLButtonElement;
  private readonly btnPauseTitle: HTMLButtonElement;

  // Online Lobby DOM
  private readonly onlineChoiceView: HTMLElement;
  private readonly onlineRoomView: HTMLElement;
  private readonly onlineTransportPill: HTMLElement;
  private readonly onlineTransportText: HTMLElement | null;
  private readonly onlineRoomCodeEl: HTMLElement;
  private readonly onlineRoomStatusEl: HTMLElement;
  private readonly onlinePeerListEl: HTMLElement;
  private readonly onlineRacerStripEl: HTMLElement;
  private readonly onlineSelectedNameEl: HTMLElement;
  private readonly onlineStatusMsgEl: HTMLElement;
  private readonly inputOnlineNick: HTMLInputElement | null;
  private readonly inputOnlineServer: HTMLInputElement | null;
  private readonly btnOnlineConnect: HTMLButtonElement | null;
  private readonly btnOnlineLocal: HTMLButtonElement | null;
  private readonly btnOnlineOutfit: HTMLButtonElement | null;
  private readonly btnOnlineReady: HTMLButtonElement | null;
  private readonly inputOnlineCode: HTMLInputElement;
  private readonly btnOnlineCreate: HTMLButtonElement;
  private readonly btnOnlineJoin: HTMLButtonElement;
  private readonly btnOnlineCopy: HTMLButtonElement;
  private readonly btnOnlineLeave: HTMLButtonElement;
  private readonly btnOnlineStart: HTMLButtonElement;
  private readonly btnOnlineBack: HTMLButtonElement;

  // Solo HUD DOM
  private readonly hudPos: HTMLElement;
  private readonly hudLap: HTMLElement;
  private readonly hudTime: HTMLElement;
  private readonly hudSpeed: HTMLElement;
  private readonly hudDriftFill: HTMLElement;
  private readonly hudItemSlot: HTMLButtonElement;
  private readonly hudItemImg: HTMLImageElement;
  private readonly hudItemName: HTMLElement;
  private readonly hudBanner: HTMLElement;
  private readonly hudToast: HTMLElement;

  // Split-Screen 2P HUD DOM
  private readonly hudP1Pos: HTMLElement;
  private readonly hudP1Lap: HTMLElement;
  private readonly hudP1Speed: HTMLElement;
  private readonly hudP1ItemSlot: HTMLElement;
  private readonly hudP1ItemImg: HTMLImageElement;
  private readonly hudP2Pos: HTMLElement;
  private readonly hudP2Lap: HTMLElement;
  private readonly hudP2Speed: HTMLElement;
  private readonly hudP2ItemSlot: HTMLElement;
  private readonly hudP2ItemImg: HTMLImageElement;
  private readonly hudSplitTime: HTMLElement;
  private readonly hudBannerP1: HTMLElement;
  private readonly hudBannerP2: HTMLElement;
  private readonly hudToastP1: HTMLElement;
  private readonly hudToastP2: HTMLElement;
  private readonly startSemaphore: HTMLElement | null;
  private readonly semLamp1: HTMLElement | null;
  private readonly semLamp2: HTMLElement | null;
  private readonly semLamp3: HTMLElement | null;
  private readonly semLampGo: HTMLElement | null;
  private readonly semText: HTMLElement | null;

  private readonly standingsList: HTMLElement;
  private readonly resultsTrackNameEl: HTMLElement | null;
  private readonly resultsCupNameEl: HTMLElement | null;
  private readonly resultsCupSvgEl: HTMLElement | null;
  private readonly resultsCupTrophyImgEl: HTMLImageElement | null;
  private readonly cupFinalBannerEl: HTMLElement | null;
  private readonly copaCajetaModal: HTMLElement | null;
  private readonly copaCajetaCupLabel: HTMLElement | null;
  private readonly copaCajetaChampLabel: HTMLElement | null;
  private readonly copaCajetaUnlockPill: HTMLElement | null;
  private readonly btnCopaCajetaClose: HTMLButtonElement | null;
  private readonly hudCupBadge: HTMLElement | null;
  private readonly soloModeScreen: HTMLElement | null;
  private readonly btnSoloCup: HTMLButtonElement | null;
  private readonly btnSoloFree: HTMLButtonElement | null;
  private readonly btnSoloModeBack: HTMLButtonElement | null;
  private readonly btnSoloModeConfirm: HTMLButtonElement | null;
  private readonly btnStartLabel: HTMLElement | null;
  private readonly trackScreen: HTMLElement;
  private readonly trackHeaderTitleEl: HTMLElement | null;
  private readonly trackControlsHintEl: HTMLElement | null;
  private readonly btnTrackGoLabelEl: HTMLElement | null;
  private readonly btnTabCup: HTMLButtonElement | null;
  private readonly btnTabFree: HTMLButtonElement | null;
  private readonly cupListCol: HTMLElement | null;
  private readonly trackListCol: HTMLElement | null;
  private readonly trackPreviewImg: HTMLImageElement | null;
  private readonly trackPreviewCanvas: HTMLCanvasElement | null;
  private readonly trackPreviewCaption: HTMLElement | null;
  private readonly btnTrackPradera: HTMLButtonElement | null;
  private readonly btnTrackSlp: HTMLButtonElement | null;
  private readonly btnTrackArcoiris: HTMLButtonElement | null;
  private readonly btnTrackConstanzo: HTMLButtonElement | null;
  private readonly btnTrackTiendaConstanzo: HTMLButtonElement | null;
  private readonly btnTrackFierreros: HTMLButtonElement | null;
  private readonly btnTrackBack: HTMLButtonElement | null;
  private readonly btnTrackGo: HTMLButtonElement | null;
  private readonly btnOnlineTrackPradera: HTMLButtonElement | null;
  private readonly btnOnlineTrackSlp: HTMLButtonElement | null;
  private readonly btnOnlineTrackArcoiris: HTMLButtonElement | null;
  private readonly btnOnlineTrackConstanzo: HTMLButtonElement | null;
  private readonly btnOnlineTrackTiendaConstanzo: HTMLButtonElement | null;
  private readonly btnOnlineTrackFierreros: HTMLButtonElement | null;
  private readonly btnOnlineModeFree: HTMLButtonElement | null;
  private readonly btnOnlineModeCup: HTMLButtonElement | null;
  private readonly onlineCupSelector: HTMLElement | null;
  private readonly btnOnlineCupButtons: HTMLButtonElement[];
  private readonly minimapCanvas: HTMLCanvasElement;
  private readonly minimapCtx: CanvasRenderingContext2D | null;
  private readonly podiumCeremony: PodiumCeremony | null;

  private currentMode: GameMode = 'solo';
  private selectedTrackId: TrackId = 'pradera';
  private cupSelectionMode = true;
  private selectedCupId: CupId = 'willy_yoli';
  private cupProgress: CupProgressData = {
    wonCups: [],
    bestPoints: {},
    polvoCosmicoUnlocked: false,
  };
  private finishHasNextCupRace = false;
  private focusedModeIndex = 0;
  private focusedSoloSubMode: 'cup' | 'free' = 'cup';
  private selectedRacerId: string = RACERS[0].id;
  private selectedRacerP2Id: string = RACERS[1]?.id ?? RACERS[0].id;
  private activeClickTarget: 1 | 2 = 1;
  private readonly selectedOutfits: Record<string, number> = {};
  private readonly unlockedSecretIds = new Set<string>();
  private secretPapelClickCount = 0;
  private justUnlockedRacerId: string | null = null;
  private secretBannerTimeout: number | null = null;
  private toastTimeout: number | null = null;
  private bannerTimeout: number | null = null;
  private semaphoreTimeout: number | null = null;
  private splitBannerTimeouts: [number | null, number | null] = [null, null];
  private splitToastTimeouts: [number | null, number | null] = [null, null];
  private turntableStep = 0;
  private turntableInterval: number | null = null;
  private manualSpinHoldUntil = 0;
  private menuShowcaseIdx = 0;
  private menuShowcaseSpin = 0;
  private menuShowcaseInterval: number | null = null;
  private orientationBlocked = false;
  private readonly preloadedImages: HTMLImageElement[] = [];
  private readonly resolvedItemSrcs: Partial<Record<Exclude<ItemType, null>, string>> = {};
  private readonly itemRouletteUntil: [number, number] = [0, 0];

  constructor(private readonly callbacks: HudCallbacks) {
    this.attractScreen = document.getElementById('attract-screen')!;
    this.btnAttractStart = document.getElementById('btn-attract-start') as HTMLButtonElement;
    this.mainMenuScreen = document.getElementById('main-menu-screen')!;
    this.btnMenuToTitle = document.getElementById('btn-menu-to-title') as HTMLButtonElement;
    this.btnModeSolo = document.getElementById('btn-mode-solo') as HTMLButtonElement;
    this.btnModeLocal = document.getElementById('btn-mode-local') as HTMLButtonElement;
    this.btnModeOnline = document.getElementById('btn-mode-online') as HTMLButtonElement;
    this.menuShowcaseStage = document.getElementById('menu-showcase-stage');
    this.menuShowcaseImg = document.getElementById('menu-showcase-img') as HTMLImageElement | null;
    this.menuShowcaseName = document.getElementById('menu-showcase-name');
    this.menuShowcaseTag = document.getElementById('menu-showcase-tag');
    this.menuShowcaseDot = document.getElementById('menu-showcase-dot');
    this.titleScreen = document.getElementById('title-screen')!;
    this.trackScreen = document.getElementById('track-screen')!;
    this.onlineScreen = document.getElementById('online-screen')!;
    this.previewStage = document.getElementById('solo-preview-stage');
    this.dualPreviewStage = document.getElementById('dual-preview-stage');
    this.p2TargetBar = document.getElementById('p2-target-bar');
    this.btnTargetP1 = document.getElementById('btn-target-p1') as HTMLButtonElement | null;
    this.btnTargetP2 = document.getElementById('btn-target-p2') as HTMLButtonElement | null;
    this.dualCardP1 = document.getElementById('dual-card-p1');
    this.dualCardP2 = document.getElementById('dual-card-p2');
    this.dualImgP1 = document.getElementById('dual-img-p1') as HTMLImageElement | null;
    this.dualImgP2 = document.getElementById('dual-img-p2') as HTMLImageElement | null;
    this.dualNameP1 = document.getElementById('dual-name-p1');
    this.dualNameP2 = document.getElementById('dual-name-p2');
    this.selectHeading = document.getElementById('select-heading');
    this.selectModePill = document.getElementById('select-mode-pill');
    this.rotateOverlay = document.getElementById('rotate-overlay');
    this.secretUnlockBanner = document.getElementById('secret-unlock-banner');
    this.raceHud = document.getElementById('race-hud')!;
    this.soloHud = document.getElementById('solo-hud')!;
    this.splitHud = document.getElementById('split-hud')!;
    this.hudOnlineBadge = document.getElementById('hud-online-badge')!;
    this.pauseScreen = document.getElementById('pause-screen')!;
    this.finishScreen = document.getElementById('finish-screen')!;
    this.racerPicker = document.getElementById('racer-picker')!;
    this.rosterCountEl = document.getElementById('roster-count')!;
    this.hudPosTotalEl = document.getElementById('hud-pos-total');
    this.previewKartImg = document.getElementById('preview-kart-img') as HTMLImageElement;
    this.previewRacerName = document.getElementById('preview-racer-name')!;
    this.previewRacerTag = document.getElementById('preview-racer-tag')!;
    this.previewColorDot = document.getElementById('preview-color-dot')!;
    this.btnToggleOutfit = document.getElementById('btn-toggle-outfit') as HTMLButtonElement;
    this.outfitLabelEl = document.getElementById('outfit-label')!;
    this.btnToggleOutfitP1 = document.getElementById('btn-toggle-outfit-p1') as HTMLButtonElement | null;
    this.outfitLabelP1 = document.getElementById('outfit-label-p1');
    this.btnToggleOutfitP2 = document.getElementById('btn-toggle-outfit-p2') as HTMLButtonElement | null;
    this.outfitLabelP2 = document.getElementById('outfit-label-p2');
    this.selectedStatsEl = document.getElementById('selected-stats')!;
    this.controlsHint = document.getElementById('controls-hint')!;
    this.btnBackAttract = document.getElementById('btn-back-attract') as HTMLButtonElement;
    this.btnSpinLeft = document.getElementById('btn-spin-left') as HTMLButtonElement;
    this.btnSpinRight = document.getElementById('btn-spin-right') as HTMLButtonElement;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
    this.btnChangeRacer = document.getElementById('btn-change-racer') as HTMLButtonElement;
    this.btnFinishMenu = document.getElementById('btn-finish-menu') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
    this.btnMuteSplit = document.getElementById('btn-mute-split') as HTMLButtonElement;
    this.btnPauseSplit = document.getElementById('btn-pause-split') as HTMLButtonElement;
    this.btnPauseResume = document.getElementById('btn-pause-resume') as HTMLButtonElement;
    this.btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
    this.btnPauseSelect = document.getElementById('btn-pause-select') as HTMLButtonElement;
    this.btnPauseTitle = document.getElementById('btn-pause-title') as HTMLButtonElement;

    this.onlineChoiceView = document.getElementById('online-choice-view')!;
    this.onlineRoomView = document.getElementById('online-room-view')!;
    this.onlineTransportPill = document.getElementById('online-transport-pill')!;
    this.onlineTransportText = document.getElementById('online-transport-text');
    this.onlineRoomCodeEl = document.getElementById('online-room-code')!;
    this.onlineRoomStatusEl = document.getElementById('online-room-status')!;
    this.onlinePeerListEl = document.getElementById('online-peer-list')!;
    this.onlineRacerStripEl = document.getElementById('online-racer-strip')!;
    this.onlineSelectedNameEl = document.getElementById('online-selected-name')!;
    this.onlineStatusMsgEl = document.getElementById('online-status-msg')!;
    this.inputOnlineNick = document.getElementById('input-online-nick') as HTMLInputElement | null;
    this.inputOnlineServer = document.getElementById('input-online-server') as HTMLInputElement | null;
    this.btnOnlineConnect = document.getElementById('btn-online-connect') as HTMLButtonElement | null;
    this.btnOnlineLocal = document.getElementById('btn-online-local') as HTMLButtonElement | null;
    this.btnOnlineOutfit = document.getElementById('btn-online-outfit') as HTMLButtonElement | null;
    this.btnOnlineReady = document.getElementById('btn-online-ready') as HTMLButtonElement | null;
    this.inputOnlineCode = document.getElementById('input-online-code') as HTMLInputElement;
    this.btnOnlineCreate = document.getElementById('btn-online-create') as HTMLButtonElement;
    this.btnOnlineJoin = document.getElementById('btn-online-join') as HTMLButtonElement;
    this.btnOnlineCopy = document.getElementById('btn-online-copy') as HTMLButtonElement;
    this.btnOnlineLeave = document.getElementById('btn-online-leave') as HTMLButtonElement;
    this.btnOnlineStart = document.getElementById('btn-online-start') as HTMLButtonElement;
    this.btnOnlineBack = document.getElementById('btn-online-back') as HTMLButtonElement;

    this.hudPos = document.getElementById('hud-pos')!;
    this.hudLap = document.getElementById('hud-lap')!;
    this.hudTime = document.getElementById('hud-time')!;
    this.hudSpeed = document.getElementById('hud-speed')!;
    this.hudDriftFill = document.getElementById('hud-drift-fill')!;
    this.hudItemSlot = document.getElementById('hud-item-slot') as HTMLButtonElement;
    this.hudItemImg = document.getElementById('hud-item-img') as HTMLImageElement;
    this.hudItemName = document.getElementById('hud-item-name')!;
    this.hudBanner = document.getElementById('hud-banner')!;
    this.hudToast = document.getElementById('hud-toast')!;

    this.hudP1Pos = document.getElementById('hud-p1-pos')!;
    this.hudP1Lap = document.getElementById('hud-p1-lap')!;
    this.hudP1Speed = document.getElementById('hud-p1-speed')!;
    this.hudP1ItemSlot = document.getElementById('hud-p1-item-slot')!;
    this.hudP1ItemImg = document.getElementById('hud-p1-item-img') as HTMLImageElement;
    this.hudP2Pos = document.getElementById('hud-p2-pos')!;
    this.hudP2Lap = document.getElementById('hud-p2-lap')!;
    this.hudP2Speed = document.getElementById('hud-p2-speed')!;
    this.hudP2ItemSlot = document.getElementById('hud-p2-item-slot')!;
    this.hudP2ItemImg = document.getElementById('hud-p2-item-img') as HTMLImageElement;
    this.hudSplitTime = document.getElementById('hud-split-time')!;
    this.hudBannerP1 = document.getElementById('hud-banner-p1')!;
    this.hudBannerP2 = document.getElementById('hud-banner-p2')!;
    this.hudToastP1 = document.getElementById('hud-toast-p1')!;
    this.hudToastP2 = document.getElementById('hud-toast-p2')!;
    this.startSemaphore = document.getElementById('start-semaphore');
    this.semLamp1 = document.getElementById('sem-lamp-1');
    this.semLamp2 = document.getElementById('sem-lamp-2');
    this.semLamp3 = document.getElementById('sem-lamp-3');
    this.semLampGo = document.getElementById('sem-lamp-go');
    this.semText = document.getElementById('semaphore-text');

    this.standingsList = document.getElementById('standings-list')!;
    this.resultsTrackNameEl = document.getElementById('results-track-name');
    this.resultsCupNameEl = document.getElementById('results-cup-name');
    this.resultsCupSvgEl = document.getElementById('results-cup-svg');
    this.resultsCupTrophyImgEl = document.getElementById(
      'results-cup-trophy-img'
    ) as HTMLImageElement | null;
    this.cupFinalBannerEl = document.getElementById('cup-final-banner');
    this.copaCajetaModal = document.getElementById('copa-cajeta-modal');
    this.copaCajetaCupLabel = document.getElementById('copa-cajeta-cup-label');
    this.copaCajetaChampLabel = document.getElementById('copa-cajeta-champ-label');
    this.copaCajetaUnlockPill = document.getElementById('copa-cajeta-unlock-pill');
    this.btnCopaCajetaClose = document.getElementById(
      'btn-copa-cajeta-close'
    ) as HTMLButtonElement | null;
    this.hudCupBadge = document.getElementById('hud-cup-badge');
    this.soloModeScreen = document.getElementById('solo-mode-screen');
    this.btnSoloCup = document.getElementById('btn-solo-cup') as HTMLButtonElement | null;
    this.btnSoloFree = document.getElementById('btn-solo-free') as HTMLButtonElement | null;
    this.btnSoloModeBack = document.getElementById('btn-solo-mode-back') as HTMLButtonElement | null;
    this.btnSoloModeConfirm = document.getElementById('btn-solo-mode-go') as HTMLButtonElement | null;
    this.btnStartLabel = document.getElementById('btn-start-label');
    this.trackHeaderTitleEl = document.getElementById('track-header-title');
    this.trackControlsHintEl = document.getElementById('track-controls-hint');
    this.btnTrackGoLabelEl = document.getElementById('btn-track-go-label');
    this.btnTabCup = document.getElementById('btn-tab-cup') as HTMLButtonElement | null;
    this.btnTabFree = document.getElementById('btn-tab-free') as HTMLButtonElement | null;
    this.cupListCol = document.getElementById('cup-list-col');
    this.trackListCol = document.getElementById('track-list-col');
    this.trackPreviewImg = document.getElementById('track-preview-img') as HTMLImageElement | null;
    this.trackPreviewCanvas = document.getElementById('track-preview-canvas') as HTMLCanvasElement | null;
    this.trackPreviewCaption = document.getElementById('track-preview-caption');
    this.btnTrackPradera = document.getElementById('btn-track-pradera') as HTMLButtonElement | null;
    this.btnTrackSlp = document.getElementById('btn-track-slp') as HTMLButtonElement | null;
    this.btnTrackArcoiris = document.getElementById('btn-track-arcoiris') as HTMLButtonElement | null;
    this.btnTrackConstanzo = document.getElementById('btn-track-constanzo') as HTMLButtonElement | null;
    this.btnTrackTiendaConstanzo = document.getElementById('btn-track-tienda-constanzo') as HTMLButtonElement | null;
    this.btnTrackFierreros = document.getElementById('btn-track-fierreros') as HTMLButtonElement | null;
    this.btnTrackBack = document.getElementById('btn-track-back') as HTMLButtonElement | null;
    this.btnTrackGo = document.getElementById('btn-track-go') as HTMLButtonElement | null;
    this.btnOnlineTrackPradera = document.getElementById('btn-online-track-pradera') as HTMLButtonElement | null;
    this.btnOnlineTrackSlp = document.getElementById('btn-online-track-slp') as HTMLButtonElement | null;
    this.btnOnlineTrackArcoiris = document.getElementById('btn-online-track-arcoiris') as HTMLButtonElement | null;
    this.btnOnlineTrackConstanzo = document.getElementById('btn-online-track-constanzo') as HTMLButtonElement | null;
    this.btnOnlineTrackTiendaConstanzo = document.getElementById('btn-online-track-tienda-constanzo') as HTMLButtonElement | null;
    this.btnOnlineTrackFierreros = document.getElementById('btn-online-track-fierreros') as HTMLButtonElement | null;
    this.btnOnlineModeFree = document.getElementById('btn-online-mode-free') as HTMLButtonElement | null;
    this.btnOnlineModeCup = document.getElementById('btn-online-mode-cup') as HTMLButtonElement | null;
    this.onlineCupSelector = document.getElementById('online-cup-selector');
    this.btnOnlineCupButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>('#online-cup-selector [data-cup-id]')
    );
    this.minimapCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement;
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    const podiumCanvas = document.getElementById('podium-canvas') as HTMLCanvasElement | null;
    this.podiumCeremony = podiumCanvas ? new PodiumCeremony(podiumCanvas) : null;

    this.loadPersistedSecretUnlocks();
    this.preloadRacerPreviews();
    this.buildRacerPicker();
    this.buildOnlineRacerStrip();
    this.renderSelectedPreview();
    this.updateControlsCopy();
    this.bindEvents();
    this.initOrientationGuard();
    this.updateModeFocusVisual();
  }

  private loadPersistedSecretUnlocks(): void {
    try {
      const raw = window.localStorage?.getItem(STORAGE_UNLOCKED_SECRETS_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      const validIds = new Set<string>(SECRET_UNLOCK_SEQUENCE);
      for (const item of parsed) {
        if (typeof item === 'string' && validIds.has(item)) {
          this.unlockedSecretIds.add(item);
        }
      }
    } catch {
      // Ignore storage/parse errors
    }
  }

  private savePersistedSecretUnlocks(): void {
    try {
      const validIds = Array.from(this.unlockedSecretIds).filter((id) =>
        (SECRET_UNLOCK_SEQUENCE as readonly string[]).includes(id)
      );
      window.localStorage?.setItem(STORAGE_UNLOCKED_SECRETS_KEY, JSON.stringify(validIds));
    } catch {
      // Ignore storage errors
    }
  }

  public getVisibleRacers(): RacerConfig[] {
    return RACERS.filter((r) => !r.hidden || this.unlockedSecretIds.has(r.id));
  }

  public isRacerUnlocked(racerId: string): boolean {
    const racer = RACERS.find((r) => r.id === racerId);
    if (!racer) return false;
    return !racer.hidden || this.unlockedSecretIds.has(racerId);
  }

  public getUnlockedSecretIds(): string[] {
    return Array.from(this.unlockedSecretIds);
  }

  public stepModeFocus(delta: number): void {
    this.focusedModeIndex = (this.focusedModeIndex + delta + MODE_ORDER.length) % MODE_ORDER.length;
    this.updateModeFocusVisual();
  }

  public confirmFocusedMode(): void {
    const mode = MODE_ORDER[this.focusedModeIndex] ?? 'solo';
    this.callbacks.onSelectMode(mode);
  }

  private updateModeFocusVisual(): void {
    const btns = [this.btnModeSolo, this.btnModeLocal, this.btnModeOnline];
    btns.forEach((btn, idx) => {
      btn.classList.toggle('focused', idx === this.focusedModeIndex);
    });
  }

  public registerItemIconSources(
    sources: Partial<Record<Exclude<ItemType, null>, string>>
  ): void {
    Object.assign(this.resolvedItemSrcs, sources);
  }

  private preloadRacerPreviews(): void {
    const urls = new Set<string>();
    const addAngles = (a: RacerAngleSet) => {
      urls.add(a.backPath);
      urls.add(a.back34Path);
      urls.add(a.sidePath);
      urls.add(a.front34Path);
      urls.add(a.frontPath);
    };
    for (const r of RACERS) {
      urls.add(r.iconPath);
      addAngles(r.angles);
      if (r.outfits) {
        for (const o of r.outfits) {
          urls.add(o.iconPath);
          addAngles(o.angles);
        }
      }
    }
    for (const meta of Object.values(ITEMS)) {
      urls.add(meta.imagePath);
    }
    urls.add('assets/backgrounds/cover_los_angeles.png');
    urls.add('assets/backgrounds/cover_tienda_constanzo.png');
    urls.add('assets/sprites/copa_cajeta_trophy.png');
    for (const url of urls) {
      const img = new Image();
      img.src = url;
      this.preloadedImages.push(img);
    }
  }

  private handleRacerIconClick(racerId: string): void {
    if (this.currentMode === 'local' && this.activeClickTarget === 2) {
      this.selectRacerP2(racerId);
      return;
    }

    const nextSecretId = SECRET_UNLOCK_SEQUENCE.find((id) => !this.isRacerUnlocked(id));
    if (racerId === SECRET_TRIGGER_RACER_ID && nextSecretId) {
      this.secretPapelClickCount += 1;
      if (this.secretPapelClickCount >= SECRET_REQUIRED_CLICKS) {
        this.secretPapelClickCount = 0;
        this.unlockSecretRacer(nextSecretId);
        return;
      }
    } else {
      this.secretPapelClickCount = 0;
    }

    this.selectRacer(racerId, false);
  }

  private unlockSecretRacer(racerId: string): void {
    const racer = RACERS.find((r) => r.id === racerId);
    if (!racer || this.unlockedSecretIds.has(racerId)) return;

    this.unlockedSecretIds.add(racerId);
    this.savePersistedSecretUnlocks();
    this.justUnlockedRacerId = racerId;
    this.buildRacerPicker();
    this.buildOnlineRacerStrip();
    this.selectRacer(racerId, false);
    this.showSecretUnlockBanner(`★ ¡PERSONAJE SECRETO DESBLOQUEADO: ${racer.name.toUpperCase()}! ★`);
    this.callbacks.onSecretUnlocked?.(racerId);
  }

  private showSecretUnlockBanner(text: string, durationMs = 3400): void {
    if (!this.secretUnlockBanner) return;
    if (this.secretBannerTimeout !== null) {
      window.clearTimeout(this.secretBannerTimeout);
      this.secretBannerTimeout = null;
    }
    this.secretUnlockBanner.textContent = text;
    this.secretUnlockBanner.classList.remove('hidden');
    this.secretBannerTimeout = window.setTimeout(() => {
      this.secretUnlockBanner?.classList.add('hidden');
      this.secretBannerTimeout = null;
    }, durationMs);
  }

  private hideSecretUnlockBanner(): void {
    if (this.secretBannerTimeout !== null) {
      window.clearTimeout(this.secretBannerTimeout);
      this.secretBannerTimeout = null;
    }
    this.secretUnlockBanner?.classList.add('hidden');
  }

  private buildRacerPicker(): void {
    const visibleRacers = this.getVisibleRacers();
    this.racerPicker.innerHTML = '';
    this.rosterCountEl.textContent = `${visibleRacers.length} CORREDORES`;
    if (this.hudPosTotalEl) {
      this.hudPosTotalEl.textContent = `/ ${visibleRacers.length}`;
    }

    for (const racer of visibleRacers) {
      const isSelected = racer.id === this.selectedRacerId;
      const isSelectedP2 = this.currentMode === 'local' && racer.id === this.selectedRacerP2Id;
      const isJustUnlocked = racer.id === this.justUnlockedRacerId;
      const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
      const btn = document.createElement('button');
      btn.type = 'button';
      const specialCls = racer.specialCard ? ' special-card' : '';
      btn.className = `racer-icon-btn${specialCls}${isSelected ? ' selected' : ''}${isSelectedP2 ? ' selected-p2' : ''}${isJustUnlocked ? ' secret-just-unlocked' : ''}`;
      btn.dataset.racerId = racer.id;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.setAttribute('aria-label', racer.name);
      btn.title = `${racer.name} (${racer.tag})`;
      btn.innerHTML = `
        <span class="cursor-1p" aria-hidden="true">1P</span>
        <span class="cursor-2p" aria-hidden="true">2P</span>
        <span class="cursor-corner tl" aria-hidden="true"></span>
        <span class="cursor-corner tr" aria-hidden="true"></span>
        <span class="cursor-corner bl" aria-hidden="true"></span>
        <span class="cursor-corner br" aria-hidden="true"></span>
        ${racer.specialCard ? '<span class="special-card-star" aria-hidden="true">★</span>' : ''}
        <img class="racer-head-img" src="${activeOutfit.iconPath}" alt="${racer.name}" />
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleRacerIconClick(racer.id);
      });
      const cell = document.createElement('div');
      cell.className = 'racer-card-cell';
      const nameLbl = document.createElement('span');
      nameLbl.className = 'racer-card-name';
      nameLbl.textContent = racer.name;
      cell.appendChild(btn);
      cell.appendChild(nameLbl);
      this.racerPicker.appendChild(cell);
    }

    this.justUnlockedRacerId = null;

    const totalSlots = Math.max(
      MIN_GRID_SLOTS,
      Math.ceil(visibleRacers.length / GRID_COLUMNS) * GRID_COLUMNS
    );
    const emptyCount = totalSlots - visibleRacers.length;
    for (let i = 0; i < emptyCount; i++) {
      const cell = document.createElement('div');
      cell.className = 'racer-card-cell';
      const empty = document.createElement('div');
      empty.className = 'racer-icon-empty';
      empty.setAttribute('aria-hidden', 'true');
      empty.title = 'Próximamente más corredores';
      empty.innerHTML = `<span class="empty-mark">?</span>`;
      cell.appendChild(empty);
      this.racerPicker.appendChild(cell);
    }

    this.startSelectedTurntable();
  }

  private buildOnlineRacerStrip(): void {
    const visibleRacers = this.getVisibleRacers();
    this.onlineRacerStripEl.innerHTML = '';
    for (const racer of visibleRacers) {
      const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `online-racer-mini${racer.id === this.selectedRacerId ? ' selected' : ''}`;
      btn.dataset.racerId = racer.id;
      btn.title = racer.name;
      btn.innerHTML = `<img src="${activeOutfit.iconPath}" alt="${racer.name}" />`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectRacer(racer.id, false);
        this.callbacks.onOnlineSelectRacer(racer.id);
        this.syncOnlineRacerSelection();
      });
      this.onlineRacerStripEl.appendChild(btn);
    }
    this.syncOnlineRacerSelection();
  }

  private syncOnlineRacerSelection(): void {
    const racer = this.getSelectedRacer();
    const hasOutfits = Boolean(racer.outfits && racer.outfits.length > 1);
    const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
    this.onlineSelectedNameEl.textContent = hasOutfits && activeOutfit.label
      ? `${racer.name.toUpperCase()} (${activeOutfit.label.toUpperCase()})`
      : racer.name.toUpperCase();
    this.btnOnlineOutfit?.classList.toggle('hidden', !hasOutfits);
    const btns = this.onlineRacerStripEl.querySelectorAll<HTMLElement>('.online-racer-mini');
    btns.forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.racerId === this.selectedRacerId);
    });
  }

  private getSelectedRacer(): RacerConfig {
    const visible = this.getVisibleRacers();
    return visible.find((r) => r.id === this.selectedRacerId) ?? visible[0] ?? RACERS[0];
  }

  private getSelectedRacerP2(): RacerConfig {
    const visible = this.getVisibleRacers();
    return visible.find((r) => r.id === this.selectedRacerP2Id) ?? visible[1] ?? visible[0] ?? RACERS[0];
  }

  public getSelectedOutfitIndex(racerId: string): number {
    return this.selectedOutfits[racerId] ?? 0;
  }

  public getSelectedOutfitId(racerId: string): string | undefined {
    const racer = RACERS.find((r) => r.id === racerId);
    if (!racer?.outfits?.length) return undefined;
    return getRacerOutfit(racer, this.getSelectedOutfitIndex(racerId)).id;
  }

  public toggleOutfitForSlot(slot: 1 | 2): boolean {
    const racer = slot === 2 ? this.getSelectedRacerP2() : this.getSelectedRacer();
    if (!racer.outfits || racer.outfits.length <= 1) return false;
    const nextIdx = (this.getSelectedOutfitIndex(racer.id) + 1) % racer.outfits.length;
    this.selectedOutfits[racer.id] = nextIdx;

    const activeOutfit = getRacerOutfit(racer, nextIdx);
    const btn = this.racerPicker.querySelector<HTMLElement>(
      `.racer-icon-btn[data-racer-id="${racer.id}"]`
    );
    const img = btn?.querySelector<HTMLImageElement>('.racer-head-img');
    if (img) {
      img.src = activeOutfit.iconPath;
    }
    const onlineImg = this.onlineRacerStripEl.querySelector<HTMLImageElement>(
      `.online-racer-mini[data-racer-id="${racer.id}"] img`
    );
    if (onlineImg) {
      onlineImg.src = activeOutfit.iconPath;
    }

    this.renderSelectedPreview();
    this.callbacks.onToggleOutfit(racer.id, nextIdx);
    return true;
  }

  public toggleSelectedOutfit(): boolean {
    if (this.currentMode === 'local') {
      if (this.toggleOutfitForSlot(this.activeClickTarget)) return true;
      return this.toggleOutfitForSlot(this.activeClickTarget === 1 ? 2 : 1);
    }
    return this.toggleOutfitForSlot(1);
  }

  private applyTurntableFrame(): void {
    const racer = this.getSelectedRacer();
    const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
    const frame = TURNTABLE_SEQUENCE[this.turntableStep % TURNTABLE_SEQUENCE.length](
      activeOutfit.angles
    );
    if (this.previewKartImg.dataset.frameSrc !== frame.src) {
      this.previewKartImg.dataset.frameSrc = frame.src;
      this.previewKartImg.src = frame.src;
    }
    const vehicleLabel = racer.vehicleType === 'motorcycle' ? 'motocicleta' : 'kart';
    this.previewKartImg.alt = `${racer.name} en su ${vehicleLabel}`;
    this.previewKartImg.style.transform = frame.flip ? 'scaleX(-1)' : '';

    if (this.currentMode === 'local') {
      if (this.dualImgP1) {
        if (this.dualImgP1.dataset.frameSrc !== frame.src) {
          this.dualImgP1.dataset.frameSrc = frame.src;
          this.dualImgP1.src = frame.src;
        }
        this.dualImgP1.style.transform = frame.flip ? 'scaleX(-1)' : '';
      }
      const racerP2 = this.getSelectedRacerP2();
      const outfitP2 = getRacerOutfit(racerP2, this.getSelectedOutfitIndex(racerP2.id));
      const frameP2 = TURNTABLE_SEQUENCE[this.turntableStep % TURNTABLE_SEQUENCE.length](
        outfitP2.angles
      );
      if (this.dualImgP2) {
        if (this.dualImgP2.dataset.frameSrc !== frameP2.src) {
          this.dualImgP2.dataset.frameSrc = frameP2.src;
          this.dualImgP2.src = frameP2.src;
        }
        this.dualImgP2.style.transform = frameP2.flip ? 'scaleX(-1)' : '';
      }
    }
  }

  private startSelectedTurntable(): void {
    if (this.turntableInterval !== null) {
      window.clearInterval(this.turntableInterval);
    }
    this.turntableInterval = window.setInterval(() => {
      if (this.titleScreen.classList.contains('hidden')) return;
      if (performance.now() < this.manualSpinHoldUntil) return;
      this.turntableStep = (this.turntableStep + 1) % TURNTABLE_SEQUENCE.length;
      this.applyTurntableFrame();
    }, 440);
  }

  private spinTurntable(delta: number): void {
    const len = TURNTABLE_SEQUENCE.length;
    this.turntableStep = (this.turntableStep + delta + len) % len;
    this.manualSpinHoldUntil = performance.now() + 2200;
    this.applyTurntableFrame();
  }

  private renderStatPips(value: number): string {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += `<span class="stat-pip${i <= value ? ' filled' : ''}"></span>`;
    }
    return html;
  }

  private renderSelectedPreview(): void {
    const racer = this.getSelectedRacer();
    this.previewRacerName.textContent = racer.name.toUpperCase();
    this.previewRacerTag.textContent = racer.tag.toUpperCase();
    this.previewColorDot.style.background = racer.cssColor;
    this.applyTurntableFrame();

    const hasOutfits = Boolean(racer.outfits && racer.outfits.length > 1);
    this.btnToggleOutfit.classList.toggle('hidden', !hasOutfits);
    this.previewStage?.classList.toggle('has-outfit', hasOutfits);
    if (hasOutfits) {
      const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
      this.outfitLabelEl.textContent = (activeOutfit.label ?? '').toUpperCase();
    }

    this.selectedStatsEl.innerHTML = `
      <div class="stat-row">
        <span class="stat-lbl">VELOCIDAD</span>
        <div class="stat-pips">${this.renderStatPips(racer.statSpeed)}</div>
      </div>
      <div class="stat-row">
        <span class="stat-lbl">ACELERACIÓN</span>
        <div class="stat-pips">${this.renderStatPips(racer.statAccel)}</div>
      </div>
      <div class="stat-row">
        <span class="stat-lbl">MANEJO</span>
        <div class="stat-pips">${this.renderStatPips(racer.statHandling)}</div>
      </div>
    `;

    if (this.dualNameP1) {
      this.dualNameP1.textContent = racer.name.toUpperCase();
    }
    if (this.btnToggleOutfitP1) {
      this.btnToggleOutfitP1.classList.toggle('hidden', !hasOutfits);
      if (hasOutfits && this.outfitLabelP1) {
        const activeOutfitP1 = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
        this.outfitLabelP1.textContent = (activeOutfitP1.label ?? '').toUpperCase();
      }
    }

    const racerP2 = this.getSelectedRacerP2();
    const hasOutfitsP2 = Boolean(racerP2.outfits && racerP2.outfits.length > 1);
    if (this.dualNameP2) {
      this.dualNameP2.textContent = racerP2.name.toUpperCase();
    }
    if (this.btnToggleOutfitP2) {
      this.btnToggleOutfitP2.classList.toggle('hidden', !hasOutfitsP2);
      if (hasOutfitsP2 && this.outfitLabelP2) {
        const activeOutfitP2 = getRacerOutfit(racerP2, this.getSelectedOutfitIndex(racerP2.id));
        this.outfitLabelP2.textContent = (activeOutfitP2.label ?? '').toUpperCase();
      }
    }
  }

  private computeNextGridIndex(currentId: string, dx: number, dy: number): string | null {
    const visible = this.getVisibleRacers();
    const count = visible.length;
    if (count <= 1) return null;
    const idx = Math.max(0, visible.findIndex((r) => r.id === currentId));
    let nextIdx = idx;

    if (dx !== 0) {
      nextIdx = (idx + dx + count) % count;
    } else if (dy !== 0) {
      const col = idx % GRID_COLUMNS;
      const totalRows = Math.ceil(count / GRID_COLUMNS);
      if (totalRows <= 1) {
        nextIdx = (idx + dy + count) % count;
      } else {
        let row = Math.floor(idx / GRID_COLUMNS);
        for (let tries = 0; tries < totalRows; tries++) {
          row = (row + dy + totalRows) % totalRows;
          const candidate = row * GRID_COLUMNS + col;
          if (candidate < count) {
            nextIdx = candidate;
            break;
          }
        }
      }
    }

    return nextIdx !== idx ? visible[nextIdx].id : null;
  }

  public navigateGrid(dx: number, dy: number): void {
    const nextId = this.computeNextGridIndex(this.selectedRacerId, dx, dy);
    if (nextId) {
      this.selectRacer(nextId);
    }
  }

  public navigateGridP2(dx: number, dy: number): void {
    const nextId = this.computeNextGridIndex(this.selectedRacerP2Id, dx, dy);
    if (nextId) {
      this.selectRacerP2(nextId);
    }
  }

  public selectRacer(racerId: string, resetSecretClicks = true): void {
    if (!this.isRacerUnlocked(racerId)) return;
    if (resetSecretClicks) {
      this.secretPapelClickCount = 0;
    }
    this.selectedRacerId = racerId;
    this.turntableStep = 0;
    this.manualSpinHoldUntil = 0;

    this.syncGridHighlights(1);
    this.renderSelectedPreview();
    this.syncOnlineRacerSelection();
    this.callbacks.onSelectRacer(racerId);
  }

  public selectRacerP2(racerId: string): void {
    if (!this.isRacerUnlocked(racerId)) return;
    this.selectedRacerP2Id = racerId;
    this.syncGridHighlights(2);
    this.renderSelectedPreview();
    this.callbacks.onSelectRacerP2?.(racerId);
  }

  private syncGridHighlights(scrollTarget?: 1 | 2): void {
    const buttons = this.racerPicker.querySelectorAll<HTMLElement>('.racer-icon-btn');
    const target = scrollTarget ?? this.activeClickTarget;
    buttons.forEach((btn) => {
      const id = btn.dataset.racerId;
      const activeP1 = id === this.selectedRacerId;
      const activeP2 = this.currentMode === 'local' && id === this.selectedRacerP2Id;
      btn.classList.toggle('selected', activeP1);
      btn.classList.toggle('selected-p2', activeP2);
      btn.setAttribute('aria-pressed', String(activeP1 || activeP2));
      if ((target === 1 && activeP1) || (target === 2 && activeP2)) {
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
  }

  public getSelectedRacerId(): string {
    return this.selectedRacerId;
  }

  public getSelectedRacerP2Id(): string {
    return this.selectedRacerP2Id;
  }

  private setActiveClickTarget(target: 1 | 2): void {
    this.activeClickTarget = target;
    this.btnTargetP1?.classList.toggle('active-p1', target === 1);
    this.btnTargetP2?.classList.toggle('active-p2', target === 2);
  }

  private isTouchDevice(): boolean {
    return Boolean(
      window.matchMedia?.('(pointer: coarse)').matches ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
    );
  }

  private tryLockLandscape(): void {
    if (!this.isTouchDevice()) return;
    try {
      const orientation = screen.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // Ignore unsupported orientation lock errors
    }
  }

  private initOrientationGuard(): void {
    const check = () => {
      const portraitMobile = this.isTouchDevice() && window.innerHeight > window.innerWidth;
      if (this.rotateOverlay) {
        this.rotateOverlay.classList.toggle('hidden', !portraitMobile);
      }
      if (portraitMobile !== this.orientationBlocked) {
        this.orientationBlocked = portraitMobile;
        this.callbacks.onOrientationBlocked?.(portraitMobile);
      }
    };

    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    check();
  }

  private updateControlsCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (this.currentMode === 'local') {
      this.controlsHint.textContent =
        '1P: WASD • 2P: Flechas • R: Ropa • Enter: Pista';
      return;
    }
    if (isCoarse) {
      this.controlsHint.textContent = 'Toca un personaje • Pulsa ¡A CORRER!';
    } else {
      this.controlsHint.textContent =
        'Flechas / WASD: Elegir • R: Cambiar Ropa • Enter: Correr';
    }
  }

  public setCupProgress(progress: CupProgressData): void {
    this.cupProgress = {
      wonCups: [...progress.wonCups],
      bestPoints: { ...progress.bestPoints },
      polvoCosmicoUnlocked: Boolean(progress.polvoCosmicoUnlocked),
    };
    this.renderCupList();
  }

  public isCupModeSelected(): boolean {
    return this.cupSelectionMode;
  }

  public getSelectedCupId(): CupId {
    return this.selectedCupId;
  }

  public isCupUnlocked(cupId: CupId): boolean {
    const cup = CUPS.find((c) => c.id === cupId);
    if (!cup) return false;
    return !cup.unlockable || this.cupProgress.polvoCosmicoUnlocked;
  }

  public setTrackSelectionTab(isCupMode: boolean): void {
    this.cupSelectionMode = isCupMode;
    this.btnTabCup?.classList.toggle('active', isCupMode);
    this.btnTabCup?.setAttribute('aria-selected', String(isCupMode));
    this.btnTabFree?.classList.toggle('active', !isCupMode);
    this.btnTabFree?.setAttribute('aria-selected', String(!isCupMode));
    this.cupListCol?.classList.toggle('hidden', !isCupMode);
    this.trackListCol?.classList.toggle('hidden', isCupMode);

    if (this.trackHeaderTitleEl) {
      this.trackHeaderTitleEl.textContent = isCupMode ? 'MODO COPA' : 'PISTA LIBRE';
    }
    if (this.trackControlsHintEl) {
      this.trackControlsHintEl.textContent = isCupMode
        ? 'Arriba / Abajo: Elegir Copa • Enter: ¡Iniciar Copa!'
        : 'Arriba / Abajo: Elegir Pista • Enter: ¡A Correr!';
    }
    if (this.btnTrackGoLabelEl) {
      this.btnTrackGoLabelEl.textContent = isCupMode ? '¡INICIAR COPA!' : '¡A CORRER!';
    }

    if (isCupMode) {
      this.renderCupList();
      this.syncCupPreview();
    } else {
      this.syncTrackButtons();
      this.renderTrackPreviewCanvas(this.selectedTrackId);
    }
  }

  public selectCup(cupId: CupId, notify = true): void {
    if (!this.isCupUnlocked(cupId)) return;
    this.selectedCupId = cupId;
    this.renderCupList();
    this.syncCupPreview();
    if (notify) {
      this.callbacks.onSelectCup?.(cupId);
    }
  }

  public stepCupSelection(delta: number): void {
    const unlocked = CUPS.filter((c) => this.isCupUnlocked(c.id));
    if (unlocked.length === 0) return;
    const idx = Math.max(0, unlocked.findIndex((c) => c.id === this.selectedCupId));
    const next = unlocked[(idx + delta + unlocked.length) % unlocked.length];
    this.selectCup(next.id);
  }

  private syncCupPreview(): void {
    const cup = CUPS.find((c) => c.id === this.selectedCupId) ?? CUPS[0];
    const firstTrack = cup.tracks[0] ?? 'pradera';
    this.renderTrackPreviewCanvas(firstTrack);
    if (this.trackPreviewCaption) {
      this.trackPreviewCaption.textContent = `${cup.name}: ${cup.subtitle}`;
    }
  }

  private renderCupList(): void {
    if (!this.cupListCol) return;
    this.cupListCol.innerHTML = '';

    const wonStandardCount = STANDARD_CUP_IDS.filter((id) =>
      this.cupProgress.wonCups.includes(id)
    ).length;

    for (const cup of CUPS) {
      const unlocked = this.isCupUnlocked(cup.id);
      const isWon = this.cupProgress.wonCups.includes(cup.id);
      const isSelected = unlocked && cup.id === this.selectedCupId;
      const isCosmic = cup.id === 'polvo_cosmico';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.cupId = cup.id;
      btn.disabled = !unlocked;
      btn.className = `cup-card-btn${isCosmic ? ' cosmic' : ''}${isSelected ? ' selected' : ''}${
        !unlocked ? ' locked' : ''
      }`;

      const statusClass = !unlocked ? 'locked' : isWon ? 'won' : 'open';
      const statusLabel = !unlocked
        ? `🔒 BLOQUEADA (${wonStandardCount}/${STANDARD_CUP_IDS.length})`
        : isWon
        ? '<img class="cup-won-cajeta-icon" src="assets/sprites/copa_cajeta_trophy.png" alt="Copa Cajeta" />COPA CAJETA'
        : `${cup.tracks.length} CARRERAS`;

      const trackOrderText = unlocked
        ? cup.tracks
            .map((tid, idx) => {
              const t = TRACKS.find((tr) => tr.id === tid);
              return `${idx + 1}. ${t ? t.name : tid}`;
            })
            .join('  →  ')
        : `Gana el 1° lugar total en todas las demás copas (${wonStandardCount}/${STANDARD_CUP_IDS.length}) para desbloquear`;

      btn.innerHTML = `
        <div class="cup-card-top">
          <span class="cup-card-title">${isSelected ? '▶ ' : ''}${isCosmic ? '✦ ' : ''}${cup.name}</span>
          <span class="cup-status-pill ${statusClass}">${statusLabel}</span>
        </div>
        <div class="cup-tracks-list">${trackOrderText}</div>
      `;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!unlocked) return;
        this.selectCup(cup.id);
      });

      this.cupListCol.appendChild(btn);
    }
  }

  public selectTrack(trackId: TrackId, notify = true): void {
    this.selectedTrackId = trackId;
    this.syncTrackButtons();
    this.renderTrackPreviewCanvas(trackId);
    if (notify) {
      this.callbacks.onSelectTrack(trackId);
    }
  }

  public stepTrackSelection(delta: number): void {
    if (this.cupSelectionMode) {
      this.stepCupSelection(delta);
      return;
    }
    const order: TrackId[] = [
      'pradera',
      'slp_angeles',
      'arcoiris',
      'constanzo',
      'tienda_constanzo',
      'fierreros',
    ];
    const idx = Math.max(0, order.indexOf(this.selectedTrackId));
    const next = order[(idx + delta + order.length) % order.length];
    this.selectTrack(next);
  }

  public getSelectedTrackId(): TrackId {
    return this.selectedTrackId;
  }

  private syncTrackButtons(onlineHostEditable = true): void {
    const id = this.selectedTrackId;
    this.btnTrackPradera?.classList.toggle('selected', id === 'pradera');
    this.btnTrackSlp?.classList.toggle('selected', id === 'slp_angeles');
    this.btnTrackArcoiris?.classList.toggle('selected', id === 'arcoiris');
    this.btnTrackConstanzo?.classList.toggle('selected', id === 'constanzo');
    this.btnTrackTiendaConstanzo?.classList.toggle('selected', id === 'tienda_constanzo');
    this.btnTrackFierreros?.classList.toggle('selected', id === 'fierreros');
    this.btnOnlineTrackPradera?.classList.toggle('selected', id === 'pradera');
    this.btnOnlineTrackSlp?.classList.toggle('selected', id === 'slp_angeles');
    this.btnOnlineTrackArcoiris?.classList.toggle('selected', id === 'arcoiris');
    this.btnOnlineTrackConstanzo?.classList.toggle('selected', id === 'constanzo');
    this.btnOnlineTrackTiendaConstanzo?.classList.toggle('selected', id === 'tienda_constanzo');
    this.btnOnlineTrackFierreros?.classList.toggle('selected', id === 'fierreros');
    if (this.btnOnlineTrackPradera) this.btnOnlineTrackPradera.disabled = !onlineHostEditable;
    if (this.btnOnlineTrackSlp) this.btnOnlineTrackSlp.disabled = !onlineHostEditable;
    if (this.btnOnlineTrackArcoiris) this.btnOnlineTrackArcoiris.disabled = !onlineHostEditable;
    if (this.btnOnlineTrackConstanzo) this.btnOnlineTrackConstanzo.disabled = !onlineHostEditable;
    if (this.btnOnlineTrackTiendaConstanzo) {
      this.btnOnlineTrackTiendaConstanzo.disabled = !onlineHostEditable;
    }
    if (this.btnOnlineTrackFierreros) this.btnOnlineTrackFierreros.disabled = !onlineHostEditable;

    const meta = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
    if (this.resultsTrackNameEl) {
      this.resultsTrackNameEl.textContent = meta.shortName;
    }
    if (this.trackPreviewCaption && !this.cupSelectionMode) {
      this.trackPreviewCaption.textContent = meta.subtitle;
    }
  }

  private renderTrackPreviewCanvas(trackId: TrackId): void {
    const coverSrc =
      trackId === 'pradera'
        ? 'assets/backgrounds/cover_tangamanga.png'
        : trackId === 'slp_angeles'
        ? 'assets/backgrounds/cover_los_angeles.png'
        : trackId === 'tienda_constanzo'
        ? 'assets/backgrounds/cover_tienda_constanzo.png'
        : null;
    const useCoverImg = Boolean(coverSrc && this.trackPreviewImg);
    if (this.trackPreviewImg) {
      if (coverSrc) {
        if (this.trackPreviewImg.getAttribute('src') !== coverSrc) {
          this.trackPreviewImg.src = coverSrc;
        }
        this.trackPreviewImg.alt =
          trackId === 'tienda_constanzo'
            ? 'Portada de Tienda Constanzo'
            : trackId === 'slp_angeles'
            ? 'Portada de Circuito García Diego'
            : 'Portada de Parque Tangamanga';
      }
      this.trackPreviewImg.classList.toggle('hidden', !useCoverImg);
    }
    if (this.trackPreviewCanvas) {
      this.trackPreviewCanvas.classList.toggle('hidden', useCoverImg);
    }
    if (useCoverImg) return;

    const canvas = this.trackPreviewCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.imageSmoothingEnabled = false;

    const horizonY = Math.round(h * 0.44);

    if (trackId === 'fierreros') {
      // Sunny San Luis Potosí tianguis sky + mountains
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#0ea5e9');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Distant Sierra hills
      ctx.fillStyle = '#7c8db0';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(55, horizonY - 22);
      ctx.lineTo(140, horizonY - 12);
      ctx.lineTo(235, horizonY - 26);
      ctx.lineTo(w, horizonY - 10);
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();

      // Sun-baked tianguis earth ground
      ctx.fillStyle = '#cbb89d';
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Twin parallel railroad gravel beds on left and right of the asphalt
      ctx.fillStyle = '#78716c';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 46, horizonY);
      ctx.lineTo(w * 0.5 - 24, horizonY);
      ctx.lineTo(w * 0.5 - 126, h);
      ctx.lineTo(w * 0.5 - 168, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + 24, horizonY);
      ctx.lineTo(w * 0.5 + 46, horizonY);
      ctx.lineTo(w * 0.5 + 168, h);
      ctx.lineTo(w * 0.5 + 126, h);
      ctx.closePath();
      ctx.fill();

      // Wooden ties + steel rails on both sides
      ctx.strokeStyle = '#5c3a21';
      ctx.lineWidth = 2;
      for (let i = 1; i < 10; i++) {
        const t = (i / 10) * (i / 10);
        const y = horizonY + t * (h - horizonY);
        const inX = 26 + t * 98;
        const outX = 44 + t * 120;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - outX, y);
        ctx.lineTo(w * 0.5 - inX, y);
        ctx.moveTo(w * 0.5 + inX, y);
        ctx.lineTo(w * 0.5 + outX, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 31, horizonY);
      ctx.lineTo(w * 0.5 - 137, h);
      ctx.moveTo(w * 0.5 - 39, horizonY);
      ctx.lineTo(w * 0.5 - 157, h);
      ctx.moveTo(w * 0.5 + 31, horizonY);
      ctx.lineTo(w * 0.5 + 137, h);
      ctx.moveTo(w * 0.5 + 39, horizonY);
      ctx.lineTo(w * 0.5 + 157, h);
      ctx.stroke();

      // Asphalt raceway between the tracks
      ctx.fillStyle = '#3f4b5b';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 24, horizonY);
      ctx.lineTo(w * 0.5 + 24, horizonY);
      ctx.lineTo(w * 0.5 + 106, h);
      ctx.lineTo(w * 0.5 - 106, h);
      ctx.closePath();
      ctx.fill();

      // Colorful painted tianguis curbs
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 24, horizonY);
      ctx.lineTo(w * 0.5 - 108, h);
      ctx.moveTo(w * 0.5 + 24, horizonY);
      ctx.lineTo(w * 0.5 + 108, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Colorful tianguis market canopies (red, blue, yellow, orange) on both sides
      const leftCanopies = ['#ef4444', '#facc15', '#3b82f6'];
      const rightCanopies = ['#f97316', '#ec4899', '#ef4444'];
      for (let i = 0; i < 3; i++) {
        const cy = horizonY - 12 + i * 24;
        const cw = 36 + i * 10;
        const ch = 14 + i * 4;
        ctx.fillStyle = leftCanopies[i];
        ctx.fillRect(6, cy, cw, ch);
        ctx.fillStyle = rightCanopies[i];
        ctx.fillRect(w - cw - 6, cy, cw, ch);
      }

      // Festive overhead papel picado banner string
      const papelColors = ['#ec4899', '#facc15', '#06b6d4', '#f97316', '#22c55e', '#ef4444', '#a855f7'];
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(16, 18);
      ctx.quadraticCurveTo(w * 0.5, 34, w - 16, 18);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const fx = 34 + i * 42;
        const sag = Math.sin(((i + 0.5) / 7) * Math.PI) * 10;
        ctx.fillStyle = papelColors[i % papelColors.length];
        ctx.fillRect(fx - 10, 18 + sag, 20, 14);
      }

      // LOS FIERREROS overhead start/finish gantry sign
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(w * 0.5 - 70, horizonY - 12, 140, 22);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - 70, horizonY - 12, 140, 22);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOS FIERREROS', w * 0.5, horizonY + 3);
    } else if (trackId === 'constanzo') {
      // Warm vintage chocolate factory interior backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#451a03');
      skyGrad.addColorStop(0.55, '#78350f');
      skyGrad.addColorStop(1, '#b45309');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Arched golden factory skylights & copper vats along horizon
      ctx.fillStyle = '#fde68a';
      for (let i = 0; i < 4; i++) {
        const ax = 36 + i * 82;
        ctx.beginPath();
        ctx.arc(ax, horizonY - 22, 16, Math.PI, 0);
        ctx.lineTo(ax + 16, horizonY - 4);
        ctx.lineTo(ax - 16, horizonY - 4);
        ctx.closePath();
        ctx.fill();
      }
      // Copper boilers & rising steam puffs
      ctx.fillStyle = '#d97706';
      ctx.fillRect(14, horizonY - 24, 34, 24);
      ctx.fillRect(w - 52, horizonY - 28, 38, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(31, horizonY - 32, 8, 0, Math.PI * 2);
      ctx.arc(w - 34, horizonY - 36, 9, 0, Math.PI * 2);
      ctx.fill();

      // Factory tile floor + flowing melted chocolate canals alongside track
      ctx.fillStyle = '#c89b6e';
      ctx.fillRect(0, horizonY, w, h - horizonY);
      // Melted dark chocolate canals on left and right
      ctx.fillStyle = '#4a210d';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 42, horizonY);
      ctx.lineTo(w * 0.5 - 24, horizonY);
      ctx.lineTo(w * 0.5 - 118, h);
      ctx.lineTo(w * 0.5 - 160, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + 24, horizonY);
      ctx.lineTo(w * 0.5 + 42, horizonY);
      ctx.lineTo(w * 0.5 + 160, h);
      ctx.lineTo(w * 0.5 + 118, h);
      ctx.closePath();
      ctx.fill();

      // Rich cocoa road
      ctx.fillStyle = '#5c3018';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 24, horizonY);
      ctx.lineTo(w * 0.5 + 24, horizonY);
      ctx.lineTo(w * 0.5 + 112, h);
      ctx.lineTo(w * 0.5 - 112, h);
      ctx.closePath();
      ctx.fill();

      // Candy/wafer-striped curbs
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 6;
      ctx.setLineDash([9, 9]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 25, horizonY);
      ctx.lineTo(w * 0.5 - 115, h);
      ctx.moveTo(w * 0.5 + 25, horizonY);
      ctx.lineTo(w * 0.5 + 115, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Grand FÁBRICA CONSTANZO gantry arch
      ctx.fillStyle = '#78350f';
      ctx.fillRect(w * 0.5 - 76, horizonY - 12, 152, 22);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.5 - 76, horizonY - 12, 152, 22);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FÁBRICA CONSTANZO', w * 0.5, horizonY + 3);
    } else if (trackId === 'arcoiris') {
      // Cosmic starry night sky + rainbow highway preview
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#090d24');
      skyGrad.addColorStop(0.55, '#1e1b4b');
      skyGrad.addColorStop(1, '#4c1d95');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Stars & ringed planet
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 42; i++) {
        const sx = (i * 73 + 19) % w;
        const sy = (i * 41 + 7) % (horizonY - 6);
        ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
      }
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(w * 0.22, horizonY * 0.45, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w * 0.22, horizonY * 0.45, 24, 6, -0.25, 0, Math.PI * 2);
      ctx.stroke();

      // Space void floor
      ctx.fillStyle = '#060918';
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Perspective rainbow striped highway + glowing golden star rails
      const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];
      const rows = 14;
      for (let r = 0; r < rows; r++) {
        const t0 = r / rows;
        const t1 = (r + 1) / rows;
        const y0 = horizonY + t0 * t0 * (h - horizonY);
        const y1 = horizonY + t1 * t1 * (h - horizonY);
        const hw0 = 26 + t0 * 116;
        const hw1 = 26 + t1 * 116;
        ctx.fillStyle = bands[r % bands.length];
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - hw0, y0);
        ctx.lineTo(w * 0.5 + hw0, y0);
        ctx.lineTo(w * 0.5 + hw1, y1);
        ctx.lineTo(w * 0.5 - hw1, y1);
        ctx.closePath();
        ctx.fill();
      }
      // Golden rails
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 26, horizonY);
      ctx.lineTo(w * 0.5 - 142, h);
      ctx.moveTo(w * 0.5 + 26, horizonY);
      ctx.lineTo(w * 0.5 + 142, h);
      ctx.stroke();

      // Glowing neon rainbow overhead arch
      const archCols = ['#ef4444', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
      archCols.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w * 0.5, horizonY + 18, 66 - i * 4, Math.PI, 0);
        ctx.stroke();
      });
    } else if (trackId === 'slp_angeles') {
      // San Luis Potosí sunny sky + mountains + colonial skyline + yellow curb asphalt
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Sierra de San Miguelito hills
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(50, horizonY - 26);
      ctx.lineTo(130, horizonY - 14);
      ctx.lineTo(220, horizonY - 30);
      ctx.lineTo(w, horizonY - 12);
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();

      // Warm Potosino colonial domes & ochre houses along horizon
      ctx.fillStyle = '#d97706';
      ctx.fillRect(16, horizonY - 22, 46, 22);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(245, horizonY - 26, 58, 26);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(165, horizonY - 14, 14, Math.PI, 0);
      ctx.fill();

      // Sidewalks + urban asphalt + yellow curbs
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(0, horizonY, w, h - horizonY);
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 24, horizonY);
      ctx.lineTo(w * 0.5 + 24, horizonY);
      ctx.lineTo(w * 0.5 + 112, h);
      ctx.lineTo(w * 0.5 - 112, h);
      ctx.closePath();
      ctx.fill();

      // Yellow curbs (guarnición amarilla)
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 25, horizonY);
      ctx.lineTo(w * 0.5 - 115, h);
      ctx.moveTo(w * 0.5 + 25, horizonY);
      ctx.lineTo(w * 0.5 + 115, h);
      ctx.stroke();

      // Street label pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(w * 0.5 - 74, h - 28, 148, 20);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GARCÍA DIEGO 130', w * 0.5, h - 14);
    } else {
      // Classic Pradera Verde meadow circuit preview
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY);

      // Rolling green hills
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(70, horizonY + 10, 52, Math.PI, 0);
      ctx.arc(175, horizonY + 14, 62, Math.PI, 0);
      ctx.arc(275, horizonY + 10, 54, Math.PI, 0);
      ctx.fill();

      // Meadow ground + asphalt road + red/white curbs
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, horizonY, w, h - horizonY);
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 22, horizonY);
      ctx.lineTo(w * 0.5 + 22, horizonY);
      ctx.lineTo(w * 0.5 + 112, h);
      ctx.lineTo(w * 0.5 - 112, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - 23, horizonY);
      ctx.lineTo(w * 0.5 - 115, h);
      ctx.moveTo(w * 0.5 + 23, horizonY);
      ctx.lineTo(w * 0.5 + 115, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Yellow centerline
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, horizonY + 4);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  private bindEvents(): void {
    // Dedicated Track Selector Screen buttons
    this.btnTrackPradera?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('pradera');
    });
    this.btnTrackSlp?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('slp_angeles');
    });
    this.btnTrackArcoiris?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('arcoiris');
    });
    this.btnTrackConstanzo?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('constanzo');
    });
    this.btnTrackTiendaConstanzo?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('tienda_constanzo');
    });
    this.btnTrackFierreros?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('fierreros');
    });
    this.btnTabCup?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setTrackSelectionTab(true);
    });
    this.btnTabFree?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setTrackSelectionTab(false);
    });
    this.btnTrackBack?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onTrackBackToSelect();
    });
    this.btnTrackGo?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryLockLandscape();
      if (this.cupSelectionMode) {
        this.callbacks.onStartCup?.(this.selectedCupId);
      } else {
        this.callbacks.onStart();
      }
    });

    // Dedicated 1P Mode Select Screen (SELECCIONA MODO: MODO COPA vs PISTA LIBRE)
    this.btnSoloCup?.addEventListener('mouseenter', () => {
      this.focusedSoloSubMode = 'cup';
      this.updateSoloModeFocusVisual();
    });
    this.btnSoloFree?.addEventListener('mouseenter', () => {
      this.focusedSoloSubMode = 'free';
      this.updateSoloModeFocusVisual();
    });
    this.btnSoloCup?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.focusedSoloSubMode = 'cup';
      this.updateSoloModeFocusVisual();
      this.callbacks.onSoloModeSelected?.(true);
    });
    this.btnSoloFree?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.focusedSoloSubMode = 'free';
      this.updateSoloModeFocusVisual();
      this.callbacks.onSoloModeSelected?.(false);
    });
    this.btnSoloModeConfirm?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.confirmSoloMode();
    });
    this.btnSoloModeBack?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onSoloModeBackToMainMenu?.();
    });

    // Online Lobby Track Selector buttons
    this.btnOnlineTrackPradera?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('pradera');
    });
    this.btnOnlineTrackSlp?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('slp_angeles');
    });
    this.btnOnlineTrackArcoiris?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('arcoiris');
    });
    this.btnOnlineTrackConstanzo?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('constanzo');
    });
    this.btnOnlineTrackTiendaConstanzo?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('tienda_constanzo');
    });
    this.btnOnlineTrackFierreros?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.selectTrack('fierreros');
    });

    // Online Lobby Modalidad (Carrera / Copa) + Cup selector
    this.btnOnlineModeFree?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOnlineSetCup?.(null);
    });
    this.btnOnlineModeCup?.addEventListener('click', (e) => {
      e.stopPropagation();
      // Default to the first cup when switching to Cup mode
      this.callbacks.onOnlineSetCup?.('willy_yoli');
    });
    for (const btn of this.btnOnlineCupButtons) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cupId = btn.dataset.cupId as CupId | undefined;
        if (cupId) this.callbacks.onOnlineSetCup?.(cupId);
      });
    }

    // Title Screen -> Main Menu
    const onAttractStart = (e: Event) => {
      e.stopPropagation();
      if (this.btnAttractStart.disabled) return;
      this.tryLockLandscape();
      this.callbacks.onOpenMainMenu();
    };
    this.attractScreen.addEventListener('click', onAttractStart);
    this.btnAttractStart.addEventListener('click', onAttractStart);

    // Main Menu -> Back to Title Screen
    this.btnMenuToTitle.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onBackToTitle();
    });

    // Main Menu 3-mode selector (hover updates gold focus highlight cleanly)
    const modeBtns = [this.btnModeSolo, this.btnModeLocal, this.btnModeOnline];
    modeBtns.forEach((btn, idx) => {
      btn.addEventListener('mouseenter', () => {
        this.focusedModeIndex = idx;
        this.updateModeFocusVisual();
      });
    });

    this.btnModeSolo.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryLockLandscape();
      this.focusedModeIndex = 0;
      this.updateModeFocusVisual();
      this.callbacks.onSelectMode('solo');
    });

    this.btnModeLocal.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryLockLandscape();
      this.focusedModeIndex = 1;
      this.updateModeFocusVisual();
      this.callbacks.onSelectMode('local');
    });

    this.btnModeOnline.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryLockLandscape();
      this.focusedModeIndex = 2;
      this.updateModeFocusVisual();
      this.callbacks.onSelectMode('online');
    });

    // Character Select
    this.btnTargetP1?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setActiveClickTarget(1);
    });

    this.btnTargetP2?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setActiveClickTarget(2);
    });

    this.dualCardP1?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setActiveClickTarget(1);
    });

    this.dualCardP2?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setActiveClickTarget(2);
    });

    this.btnBackAttract.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onBackToAttract();
    });

    this.btnSpinLeft.addEventListener('click', (e) => {
      e.stopPropagation();
      this.spinTurntable(-1);
    });

    this.btnSpinRight.addEventListener('click', (e) => {
      e.stopPropagation();
      this.spinTurntable(1);
    });

    this.btnToggleOutfit.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleOutfitForSlot(1);
    });

    this.btnToggleOutfitP1?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setActiveClickTarget(1);
      this.toggleOutfitForSlot(1);
    });

    this.btnToggleOutfitP2?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setActiveClickTarget(2);
      this.toggleOutfitForSlot(2);
    });

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryLockLandscape();
      this.callbacks.onOpenTrackSelect();
    });

    // Online Lobby
    this.inputOnlineNick?.addEventListener('keydown', (e) => {
      e.stopPropagation();
    });
    this.inputOnlineNick?.addEventListener('change', () => {
      this.callbacks.onOnlineSetNickname?.(this.inputOnlineNick?.value ?? '');
    });

    this.inputOnlineServer?.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        this.callbacks.onOnlineConfigureServer?.(this.inputOnlineServer?.value ?? '');
      }
    });

    this.btnOnlineConnect?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOnlineConfigureServer?.(this.inputOnlineServer?.value ?? '');
    });

    this.btnOnlineLocal?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.inputOnlineServer) this.inputOnlineServer.value = '';
      this.callbacks.onOnlineConfigureServer?.('');
    });

    this.btnOnlineOutfit?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.toggleOutfitForSlot(1)) {
        this.syncOnlineRacerSelection();
        this.callbacks.onOnlineSelectRacer(this.selectedRacerId);
      }
    });

    this.btnOnlineReady?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOnlineToggleReady?.();
    });

    this.btnOnlineCreate.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.inputOnlineNick) {
        this.callbacks.onOnlineSetNickname?.(this.inputOnlineNick.value);
      }
      this.callbacks.onOnlineCreateRoom();
    });

    this.btnOnlineJoin.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.inputOnlineNick) {
        this.callbacks.onOnlineSetNickname?.(this.inputOnlineNick.value);
      }
      this.callbacks.onOnlineJoinRoom(this.inputOnlineCode.value);
    });

    this.inputOnlineCode.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        this.callbacks.onOnlineJoinRoom(this.inputOnlineCode.value);
      }
    });

    this.btnOnlineCopy.addEventListener('click', (e) => {
      e.stopPropagation();
      const code = this.onlineRoomCodeEl.textContent?.trim() ?? '';
      if (code && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      this.btnOnlineCopy.textContent = '¡COPIADO!';
      window.setTimeout(() => {
        this.btnOnlineCopy.textContent = 'COPIAR';
      }, 1200);
    });

    this.btnOnlineLeave.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOnlineLeaveRoom();
    });

    this.btnOnlineStart.addEventListener('click', (e) => {
      e.stopPropagation();
      this.tryLockLandscape();
      this.callbacks.onOnlineStartRace();
    });

    this.btnOnlineBack.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onOnlineBackToMenu();
    });

    // Finish screen
    this.btnRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.finishHasNextCupRace) {
        this.callbacks.onNextCupRace?.();
      } else {
        this.callbacks.onRestart();
      }
    });

    this.btnChangeRacer.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onReturnToSelect();
    });

    this.btnFinishMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onReturnToMainMenu();
    });

    this.btnCopaCajetaClose?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideCopaCajetaModal();
    });

    this.copaCajetaModal?.addEventListener('click', (e) => {
      if (e.target === this.copaCajetaModal) {
        e.stopPropagation();
        this.hideCopaCajetaModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.copaCajetaModal && !this.copaCajetaModal.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          this.hideCopaCajetaModal();
        }
      }
    });

    // HUD & Pause
    this.hudItemSlot.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onUseItem();
    });

    const onMuteClick = (e: Event) => {
      e.stopPropagation();
      const muted = this.callbacks.onToggleMute();
      this.setMutedIcon(muted);
    };
    this.btnMute.addEventListener('click', onMuteClick);
    this.btnMuteSplit.addEventListener('click', onMuteClick);

    const onPauseClick = (e: Event) => {
      e.stopPropagation();
      this.callbacks.onPauseToggle();
    };
    this.btnPause.addEventListener('click', onPauseClick);
    this.btnPauseSplit.addEventListener('click', onPauseClick);

    this.btnPauseResume.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onPauseResume();
    });

    this.btnPauseRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onPauseRestart();
    });

    this.btnPauseSelect.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onPauseToSelect();
    });

    this.btnPauseTitle.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onPauseToTitle();
    });
  }

  public setStartReady(ready: boolean): void {
    this.btnAttractStart.disabled = !ready;
    this.btnModeSolo.disabled = !ready;
    this.btnModeLocal.disabled = !ready;
    this.btnModeOnline.disabled = !ready;
    this.btnStart.disabled = !ready;
  }

  public setMutedIcon(muted: boolean): void {
    const txt = muted ? 'MUDO' : 'SFX';
    this.btnMute.textContent = txt;
    this.btnMuteSplit.textContent = txt;
  }

  public showPause(visible: boolean, mode: GameMode = this.currentMode): void {
    this.pauseScreen.classList.toggle('hidden', !visible);
    if (visible) {
      this.btnPauseSelect.textContent =
        mode === 'online' ? 'VOLVER A LA SALA' : 'CAMBIAR CORREDOR';
    }
  }

  private renderMenuShowcase(triggerSlide: boolean): void {
    const visible = this.getVisibleRacers();
    if (visible.length === 0) return;
    const racer = visible[this.menuShowcaseIdx % visible.length];
    const outfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
    const frame = TURNTABLE_SEQUENCE[this.menuShowcaseSpin % TURNTABLE_SEQUENCE.length](
      outfit.angles
    );
    if (this.menuShowcaseImg) {
      if (this.menuShowcaseImg.dataset.frameSrc !== frame.src) {
        this.menuShowcaseImg.dataset.frameSrc = frame.src;
        this.menuShowcaseImg.src = frame.src;
      }
      this.menuShowcaseImg.alt = racer.name;
      this.menuShowcaseImg.style.transform = frame.flip ? 'scaleX(-1)' : '';
    }
    if (this.menuShowcaseName) {
      this.menuShowcaseName.textContent = racer.name.toUpperCase();
    }
    if (this.menuShowcaseTag) {
      this.menuShowcaseTag.textContent = racer.tag.toUpperCase();
    }
    if (this.menuShowcaseDot) {
      this.menuShowcaseDot.style.background = racer.cssColor;
    }
    if (triggerSlide && this.menuShowcaseStage) {
      this.menuShowcaseStage.classList.remove('slide-in');
      void this.menuShowcaseStage.offsetWidth;
      this.menuShowcaseStage.classList.add('slide-in');
    }
  }

  private startMenuShowcase(): void {
    this.stopMenuShowcase();
    this.menuShowcaseSpin = 0;
    this.renderMenuShowcase(true);
    let ticks = 0;
    this.menuShowcaseInterval = window.setInterval(() => {
      if (this.mainMenuScreen.classList.contains('hidden')) {
        this.stopMenuShowcase();
        return;
      }
      ticks += 1;
      if (ticks % 8 === 0) {
        const visible = this.getVisibleRacers();
        this.menuShowcaseIdx = (this.menuShowcaseIdx + 1) % Math.max(1, visible.length);
        this.menuShowcaseSpin = 0;
        this.renderMenuShowcase(true);
      } else {
        this.menuShowcaseSpin = (this.menuShowcaseSpin + 1) % TURNTABLE_SEQUENCE.length;
        this.renderMenuShowcase(false);
      }
    }, 380);
  }

  private stopMenuShowcase(): void {
    if (this.menuShowcaseInterval !== null) {
      window.clearInterval(this.menuShowcaseInterval);
      this.menuShowcaseInterval = null;
    }
  }

  public showAttract(): void {
    this.stopMenuShowcase();
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.remove('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.soloModeScreen?.classList.add('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();
    this.hideBanner();
  }

  public showMainMenu(): void {
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.remove('hidden');
    this.titleScreen.classList.add('hidden');
    this.soloModeScreen?.classList.add('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();
    this.hideBanner();
    this.updateModeFocusVisual();
    this.startMenuShowcase();
  }

  public showTitle(mode: GameMode = 'solo'): void {
    this.stopMenuShowcase();
    this.currentMode = mode;
    this.activeClickTarget = 1;
    this.setActiveClickTarget(1);
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
    this.soloModeScreen?.classList.add('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();
    this.hideBanner();

    const isLocal = mode === 'local';
    this.previewStage?.classList.toggle('hidden', isLocal);
    this.dualPreviewStage?.classList.toggle('hidden', !isLocal);
    this.p2TargetBar?.classList.toggle('hidden', !isLocal);

    if (this.selectHeading) {
      this.selectHeading.textContent = isLocal ? 'ELIGE CORREDORES (2P)' : 'ELIGE TU CORREDOR';
    }
    if (this.selectModePill) {
      this.selectModePill.textContent = isLocal
        ? 'MULTIJUGADOR LOCAL • 2P'
        : '1 JUGADOR • COPA WILLY Y YOLI';
    }
    if (this.btnStartLabel) {
      this.btnStartLabel.textContent = isLocal ? 'ELEGIR PISTA' : 'SELECCIONAR MODO';
    }

    this.updateControlsCopy();
    this.syncGridHighlights();
    this.renderSelectedPreview();
  }

  private updateSoloModeFocusVisual(): void {
    const isCup = this.focusedSoloSubMode === 'cup';
    this.btnSoloCup?.classList.toggle('selected', isCup);
    this.btnSoloCup?.setAttribute('aria-pressed', String(isCup));
    this.btnSoloFree?.classList.toggle('selected', !isCup);
    this.btnSoloFree?.setAttribute('aria-pressed', String(!isCup));
  }

  public stepSoloModeFocus(delta: number): void {
    if (delta !== 0) {
      this.focusedSoloSubMode = this.focusedSoloSubMode === 'cup' ? 'free' : 'cup';
    }
    this.updateSoloModeFocusVisual();
  }

  public confirmSoloMode(): void {
    this.callbacks.onSoloModeSelected?.(this.focusedSoloSubMode === 'cup');
  }

  public showSoloModeSelect(): void {
    this.stopMenuShowcase();
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.soloModeScreen?.classList.remove('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();
    this.hideBanner();
    this.focusedSoloSubMode = this.cupSelectionMode ? 'cup' : 'free';
    this.updateSoloModeFocusVisual();
  }

  public showTrackSelect(): void {
    this.stopMenuShowcase();
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.soloModeScreen?.classList.add('hidden');
    this.trackScreen.classList.remove('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();
    this.hideBanner();
    this.setTrackSelectionTab(this.cupSelectionMode);
  }

  public showOnlineLobby(snapshot: OnlineLobbySnapshot): void {
    this.stopMenuShowcase();
    this.currentMode = 'online';
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.soloModeScreen?.classList.add('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.remove('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();
    this.hideBanner();
    this.updateOnlineLobby(snapshot);
  }

  public updateOnlineLobby(snapshot: OnlineLobbySnapshot): void {
    if (this.onlineTransportText) {
      this.onlineTransportText.textContent = snapshot.transportName;
    } else {
      this.onlineTransportPill.textContent = snapshot.transportName;
    }
    this.onlineTransportPill.classList.remove('local', 'connecting', 'error');
    if (snapshot.connectionState === 'local') {
      this.onlineTransportPill.classList.add('local');
    } else if (
      snapshot.connectionState === 'connecting' ||
      snapshot.connectionState === 'reconnecting'
    ) {
      this.onlineTransportPill.classList.add('connecting');
    } else if (
      snapshot.connectionState === 'error' ||
      snapshot.connectionState === 'disconnected'
    ) {
      this.onlineTransportPill.classList.add('error');
    }

    if (this.inputOnlineNick && document.activeElement !== this.inputOnlineNick) {
      this.inputOnlineNick.value = snapshot.localNickname;
    }
    if (this.inputOnlineServer && document.activeElement !== this.inputOnlineServer) {
      this.inputOnlineServer.value = snapshot.serverUrl;
    }

    this.onlineStatusMsgEl.textContent = snapshot.statusMessage;
    this.onlineStatusMsgEl.classList.toggle(
      'error',
      snapshot.status === 'error' ||
        snapshot.connectionState === 'error' ||
        snapshot.connectionState === 'disconnected'
    );

    const inRoom = snapshot.status === 'hosting' || snapshot.status === 'connected';
    this.onlineChoiceView.classList.toggle('hidden', inRoom);
    this.onlineRoomView.classList.toggle('hidden', !inRoom);

    if (inRoom) {
      this.selectedTrackId = snapshot.trackId;
      // Cup / modality UI
      const cupActive = snapshot.cupId !== null;
      this.btnOnlineModeFree?.classList.toggle('selected', !cupActive);
      this.btnOnlineModeCup?.classList.toggle('selected', cupActive);
      if (this.btnOnlineModeFree) this.btnOnlineModeFree.disabled = !snapshot.isHost;
      if (this.btnOnlineModeCup) this.btnOnlineModeCup.disabled = !snapshot.isHost;
      this.onlineCupSelector?.classList.toggle('hidden', !cupActive);
      for (const btn of this.btnOnlineCupButtons) {
        const id = btn.dataset.cupId as CupId | undefined;
        btn.classList.toggle('selected', cupActive && id === snapshot.cupId);
        btn.disabled = !snapshot.isHost;
      }
      // In cup mode the track is dictated by the cup, so lock the free-track buttons.
      this.syncTrackButtons(snapshot.isHost && !cupActive);
      this.onlineRoomCodeEl.textContent = snapshot.roomCode || '----';
      this.onlineRoomStatusEl.textContent = snapshot.isHost
        ? `ANFITRIÓN • ${snapshot.peers.length}/4`
        : `CONECTADO • ${snapshot.peers.length}/4`;
      this.onlineRoomStatusEl.classList.remove('error');

      if (this.btnOnlineReady) {
        this.btnOnlineReady.textContent = snapshot.localReady ? '✓ LISTO' : '⏳ EN ESPERA';
      }

      this.btnOnlineStart.disabled = !snapshot.isHost;
      const allReady = snapshot.peers.every((p) => p.ready);
      const startLabel = cupActive ? '¡INICIAR COPA!' : '¡INICIAR CARRERA!';
      this.btnOnlineStart.textContent = snapshot.isHost
        ? allReady
          ? startLabel
          : 'INICIAR (FALTA LISTO)'
        : 'ESPERANDO AL ANFITRIÓN...';

      this.onlinePeerListEl.innerHTML = '';
      for (const peer of snapshot.peers) {
        const racer = RACERS.find((r) => r.id === peer.racerId) ?? RACERS[0];
        const outfit = getRacerOutfit(racer, peer.outfitIndex);
        const isSelf = peer.peerId === snapshot.localPeerId;
        const li = document.createElement('li');
        li.className = `online-peer-item${isSelf ? ' is-self' : ''}`;
        const outfitSuffix = outfit.label ? ` • ${outfit.label.toUpperCase()}` : '';
        li.innerHTML = `
          <span class="online-peer-left">
            <img class="online-peer-icon" src="${outfit.iconPath}" alt="${racer.name}" />
            <span class="online-peer-meta">
              <span class="online-peer-nick">${peer.nickname}${isSelf ? ' (TÚ)' : ''}</span>
              <span class="online-peer-racer">${racer.name.toUpperCase()}${outfitSuffix}</span>
            </span>
          </span>
          <span class="online-peer-badges">
            ${peer.isHost ? '<span class="online-host-pill">★ ANFITRIÓN</span>' : ''}
            <span class="online-ready-pill${peer.ready ? '' : ' waiting'}">
              ${peer.ready ? '✓ LISTO' : '⏳ ESPERA'}
            </span>
          </span>
        `;
        this.onlinePeerListEl.appendChild(li);
      }

      // Render inviting empty slots up to 4 players
      for (let slot = snapshot.peers.length + 1; slot <= 4; slot++) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'online-peer-item empty-slot';
        emptyLi.innerHTML = `<span>ESPACIO ${slot}P</span><span>ESPERANDO PILOTO...</span>`;
        this.onlinePeerListEl.appendChild(emptyLi);
      }

      this.syncOnlineRacerSelection();
    } else {
      this.onlineRoomStatusEl.classList.toggle('error', snapshot.status === 'error');
    }
  }

  public showRaceHud(
    mode: GameMode = 'solo',
    onlineRoomCode?: string,
    cupBadgeText?: string
  ): void {
    this.currentMode = mode;
    this.secretPapelClickCount = 0;
    this.hideSecretUnlockBanner();
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.soloModeScreen?.classList.add('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.remove('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.add('hidden');
    this.podiumCeremony?.stop();

    const isSplit = mode === 'local';
    this.soloHud.classList.toggle('hidden', isSplit);
    this.splitHud.classList.toggle('hidden', !isSplit);

    if (this.hudCupBadge) {
      if (cupBadgeText) {
        this.hudCupBadge.textContent = cupBadgeText;
        this.hudCupBadge.classList.remove('hidden');
      } else {
        this.hudCupBadge.classList.add('hidden');
      }
    }

    if (mode === 'online' && onlineRoomCode) {
      this.hudOnlineBadge.textContent = `EN LÍNEA • ${onlineRoomCode}`;
      this.hudOnlineBadge.classList.remove('hidden');
    } else {
      this.hudOnlineBadge.classList.add('hidden');
    }
  }

  private formatOrdinal(rank: number): string {
    return `${rank}°`;
  }

  public setTotalRacers(total: number): void {
    if (this.hudPosTotalEl) {
      this.hudPosTotalEl.textContent = `/ ${Math.max(1, total)}`;
    }
  }

  public hideCopaCajetaModal(): void {
    this.copaCajetaModal?.classList.add('hidden');
  }

  private showCopaCajetaModal(opts: {
    cupName: string;
    championName?: string;
    championPoints?: number;
    unlockedCosmic?: boolean;
  }): void {
    if (!this.copaCajetaModal) return;
    if (this.copaCajetaCupLabel) {
      this.copaCajetaCupLabel.textContent = `★ CAMPEÓN DE ${opts.cupName.toUpperCase()} ★`;
    }
    if (this.copaCajetaChampLabel) {
      const champ = opts.championName ? opts.championName.toUpperCase() : '1° LUGAR';
      const pts =
        typeof opts.championPoints === 'number' ? ` • ${opts.championPoints} PTS` : '';
      this.copaCajetaChampLabel.textContent = `${champ} — 1° LUGAR GENERAL${pts}`;
    }
    if (this.copaCajetaUnlockPill) {
      this.copaCajetaUnlockPill.classList.toggle('hidden', !opts.unlockedCosmic);
    }
    this.copaCajetaModal.classList.remove('hidden');
  }

  public showFinish(
    standings: StandingEntry[],
    _playerRank: number,
    mode: GameMode = this.currentMode,
    cupInfo?: {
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
  ): void {
    this.attractScreen.classList.add('hidden');
    this.mainMenuScreen.classList.add('hidden');
    this.titleScreen.classList.add('hidden');
    this.trackScreen.classList.add('hidden');
    this.onlineScreen.classList.add('hidden');
    this.raceHud.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.finishScreen.classList.remove('hidden');
    this.hideBanner();

    const hasNextRace = Boolean(cupInfo && !cupInfo.isCupFinal);
    const wonCopaCajeta = Boolean(cupInfo?.isCupFinal && cupInfo?.wonCopaCajeta);
    this.finishHasNextCupRace = hasNextRace;

    if (this.resultsCupNameEl) {
      this.resultsCupNameEl.textContent = cupInfo ? cupInfo.cupName : 'PISTA LIBRE';
    }
    if (this.resultsCupSvgEl && this.resultsCupTrophyImgEl) {
      this.resultsCupSvgEl.classList.toggle('hidden', wonCopaCajeta);
      this.resultsCupTrophyImgEl.classList.toggle('hidden', !wonCopaCajeta);
    }
    if (this.resultsTrackNameEl) {
      if (cupInfo?.isCupFinal) {
        this.resultsTrackNameEl.textContent = wonCopaCajeta
          ? 'COPA CAJETA'
          : 'PODIO FINAL DE COPA';
      } else {
        const meta = TRACKS.find((t) => t.id === this.selectedTrackId) ?? TRACKS[0];
        this.resultsTrackNameEl.textContent = cupInfo
          ? `${meta.shortName} (${cupInfo.raceIndex + 1}/${cupInfo.totalRaces})`
          : meta.shortName;
      }
    }

    if (this.cupFinalBannerEl) {
      this.cupFinalBannerEl.classList.toggle('copa-cajeta-win', wonCopaCajeta);
      if (cupInfo?.bannerText) {
        this.cupFinalBannerEl.textContent = cupInfo.bannerText;
        this.cupFinalBannerEl.classList.remove('hidden');
      } else {
        this.cupFinalBannerEl.classList.add('hidden');
      }
    }

    if (hasNextRace && cupInfo) {
      this.btnRestart.textContent = `SIGUIENTE CARRERA (${cupInfo.raceIndex + 2}/${cupInfo.totalRaces}) →`;
    } else if (cupInfo?.isCupFinal) {
      this.btnRestart.textContent = 'CORRER COPA DE NUEVO';
    } else {
      this.btnRestart.textContent = 'CORRER DE NUEVO';
    }

    this.btnChangeRacer.textContent = mode === 'online' ? 'SALA ONLINE' : 'CORREDORES';

    this.podiumCeremony?.start(standings, { awardedCopaCajeta: wonCopaCajeta });

    if (wonCopaCajeta && cupInfo) {
      this.showCopaCajetaModal({
        cupName: cupInfo.cupName,
        championName: cupInfo.championName,
        championPoints: cupInfo.championPoints,
        unlockedCosmic: cupInfo.unlockedCosmic,
      });
    } else {
      this.hideCopaCajetaModal();
    }

    const rowCount = Math.max(1, standings.length);
    this.standingsList.style.setProperty('--row-count', String(rowCount));
    this.standingsList.style.setProperty('--half-rows', String(Math.ceil(rowCount / 2)));

    this.standingsList.innerHTML = '';
    for (const row of standings) {
      const li = document.createElement('li');
      const isP2 = row.playerSlot === 2;
      const isP1 = row.isPlayer && !isP2;
      li.className = `results-row${isP1 ? ' is-player' : ''}${isP2 ? ' is-player2' : ''}`;
      const timeStr = formatFinishTimeMs(row.displayTime);

      let badgeHtml = '';
      if (isP1) {
        badgeHtml = `<span class="res-you-pill">${mode === 'local' ? '1P' : 'TÚ'}</span>`;
      } else if (isP2) {
        badgeHtml = '<span class="res-p2-pill">2P</span>';
      } else if (row.playerLabel) {
        badgeHtml = `<span class="res-online-pill">${row.playerLabel}</span>`;
      }

      li.innerHTML = `
        <span class="res-rank" data-rank="${row.rank}">${this.formatOrdinal(row.rank)}</span>
        <span class="res-portrait">
          <img class="res-portrait-img" src="${row.iconPath}" alt="${row.name}" />
        </span>
        <span class="res-name">
          <span class="res-name-text">${row.name.toUpperCase()}</span>${badgeHtml}
        </span>
        <span class="res-time">${timeStr}</span>
        <span class="res-delta">+${row.pointsGained}</span>
        <span class="res-points"><span class="res-pts-num">${row.totalPoints}</span> <span class="res-pts-lbl">PUNTOS</span></span>
      `;
      this.standingsList.appendChild(li);
    }
  }

  public triggerItemRoulette(playerSlot: 1 | 2 = 1): void {
    this.itemRouletteUntil[playerSlot - 1] = performance.now() + 520;
  }

  private resolveRouletteDisplayItem(
    actualItem: Exclude<ItemType, null>,
    playerSlot: 1 | 2
  ): { item: Exclude<ItemType, null>; spinning: boolean } {
    const until = this.itemRouletteUntil[playerSlot - 1];
    const now = performance.now();
    if (now < until) {
      const cycle: Array<Exclude<ItemType, null>> = [
        'tea',
        'book',
        'chocolate',
        'trophy',
        'galaxia',
        'lightning',
      ];
      const idx = Math.floor(now / 65) % cycle.length;
      return { item: cycle[idx], spinning: true };
    }
    return { item: actualItem, spinning: false };
  }

  public updateHud(data: {
    rank: number;
    lap: number;
    totalLaps: number;
    raceTime: number;
    speedKmh: number;
    driftChargeNorm: number;
    driftStage: number;
    item: ItemType;
  }): void {
    this.hudPos.textContent = this.formatOrdinal(data.rank);
    this.hudLap.textContent = `${Math.min(data.lap, data.totalLaps)} / ${data.totalLaps}`;
    this.hudTime.textContent = formatRaceTime(data.raceTime);
    this.hudSpeed.textContent = String(Math.round(data.speedKmh));

    const pct = Math.max(0, Math.min(100, data.driftChargeNorm * 100));
    this.hudDriftFill.style.width = `${pct}%`;
    if (data.driftStage >= 2) {
      this.hudDriftFill.style.background = '#f97316';
    } else if (data.driftStage === 1) {
      this.hudDriftFill.style.background = '#38bdf8';
    } else {
      this.hudDriftFill.style.background = '#94a3b8';
    }

    if (data.item) {
      const { item: shownItem, spinning } = this.resolveRouletteDisplayItem(data.item, 1);
      const meta = ITEMS[shownItem];
      const desiredSrc = this.resolvedItemSrcs[shownItem] ?? meta.imagePath;
      if (this.hudItemImg.dataset.itemKey !== shownItem || !this.hudItemImg.getAttribute('src')) {
        this.hudItemImg.dataset.itemKey = shownItem;
        this.hudItemImg.src = desiredSrc;
      }
      this.hudItemImg.alt = meta.name;
      this.hudItemImg.classList.remove('hidden');
      this.hudItemName.textContent = spinning ? '¡RULETA!' : meta.name.toUpperCase();
      this.hudItemName.classList.remove('hidden');
      this.hudItemSlot.classList.add('has-item');
      this.hudItemSlot.classList.toggle('roulette-spin', spinning);
    } else {
      this.itemRouletteUntil[0] = 0;
      this.hudItemImg.classList.add('hidden');
      this.hudItemName.classList.add('hidden');
      this.hudItemSlot.classList.remove('has-item');
      this.hudItemSlot.classList.remove('roulette-spin');
    }
  }

  public updateSplitHud(data: {
    raceTime: number;
    totalLaps: number;
    p1: { rank: number; lap: number; speedKmh: number; item: ItemType };
    p2: { rank: number; lap: number; speedKmh: number; item: ItemType };
  }): void {
    this.hudSplitTime.textContent = formatRaceTime(data.raceTime);

    this.hudP1Pos.textContent = this.formatOrdinal(data.p1.rank);
    this.hudP1Lap.textContent = `${Math.min(data.p1.lap, data.totalLaps)}/${data.totalLaps}`;
    this.hudP1Speed.textContent = String(Math.round(data.p1.speedKmh));
    this.syncSplitItemSlot(this.hudP1ItemSlot, this.hudP1ItemImg, data.p1.item, 1);

    this.hudP2Pos.textContent = this.formatOrdinal(data.p2.rank);
    this.hudP2Lap.textContent = `${Math.min(data.p2.lap, data.totalLaps)}/${data.totalLaps}`;
    this.hudP2Speed.textContent = String(Math.round(data.p2.speedKmh));
    this.syncSplitItemSlot(this.hudP2ItemSlot, this.hudP2ItemImg, data.p2.item, 2);
  }

  private syncSplitItemSlot(
    slot: HTMLElement,
    img: HTMLImageElement,
    item: ItemType,
    playerSlot: 1 | 2
  ): void {
    if (item) {
      const { item: shownItem, spinning } = this.resolveRouletteDisplayItem(item, playerSlot);
      const meta = ITEMS[shownItem];
      const desiredSrc = this.resolvedItemSrcs[shownItem] ?? meta.imagePath;
      if (img.dataset.itemKey !== shownItem || !img.getAttribute('src')) {
        img.dataset.itemKey = shownItem;
        img.src = desiredSrc;
      }
      img.alt = meta.name;
      img.classList.remove('hidden');
      slot.classList.add('has-item');
      slot.classList.toggle('roulette-spin', spinning);
    } else {
      this.itemRouletteUntil[playerSlot - 1] = 0;
      img.classList.add('hidden');
      slot.classList.remove('has-item');
      slot.classList.remove('roulette-spin');
    }
  }

  public showBanner(text: string, durationMs = 950, color = '#ffe066'): void {
    if (this.currentMode === 'local') {
      this.showSplitBanner(1, text, durationMs, color);
      this.showSplitBanner(2, text, durationMs, color);
      return;
    }
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.hudBanner.textContent = text;
    this.hudBanner.style.color = color;
    this.hudBanner.classList.remove('hidden');
    if (durationMs > 0) {
      this.bannerTimeout = window.setTimeout(() => {
        this.hudBanner.classList.add('hidden');
      }, durationMs);
    }
  }

  public showSplitBanner(
    playerSlot: 1 | 2,
    text: string,
    durationMs = 950,
    color = '#ffe066'
  ): void {
    const idx = playerSlot - 1;
    const el = playerSlot === 1 ? this.hudBannerP1 : this.hudBannerP2;
    if (this.splitBannerTimeouts[idx] !== null) {
      window.clearTimeout(this.splitBannerTimeouts[idx]!);
      this.splitBannerTimeouts[idx] = null;
    }
    el.textContent = text;
    el.style.color = color;
    el.classList.remove('hidden');
    if (durationMs > 0) {
      this.splitBannerTimeouts[idx] = window.setTimeout(() => {
        el.classList.add('hidden');
        this.splitBannerTimeouts[idx] = null;
      }, durationMs);
    }
  }

  public showSemaphore(step: 3 | 2 | 1 | 'go', durationMs = 0): void {
    if (!this.startSemaphore) return;
    if (this.semaphoreTimeout !== null) {
      window.clearTimeout(this.semaphoreTimeout);
      this.semaphoreTimeout = null;
    }

    this.startSemaphore.classList.toggle('split-mode', this.currentMode === 'local');
    this.startSemaphore.classList.remove('hidden');

    const isGo = step === 'go';
    const litReds = isGo ? 0 : step === 3 ? 1 : step === 2 ? 2 : 3;

    this.semLamp1?.classList.toggle('lit-red', !isGo && litReds >= 1);
    this.semLamp2?.classList.toggle('lit-red', !isGo && litReds >= 2);
    this.semLamp3?.classList.toggle('lit-red', !isGo && litReds >= 3);
    this.semLamp1?.classList.remove('lit-green');
    this.semLamp2?.classList.remove('lit-green');
    this.semLamp3?.classList.remove('lit-green');
    this.semLampGo?.classList.toggle('lit-green', isGo);
    this.semLampGo?.classList.remove('lit-red');

    if (this.semText) {
      this.semText.textContent = isGo ? '¡YA!' : String(step);
      this.semText.classList.toggle('go', isGo);
      // Restart pop animation cleanly on every step
      this.semText.style.animation = 'none';
      void this.semText.offsetWidth;
      this.semText.style.animation = '';
    }

    if (durationMs > 0) {
      this.semaphoreTimeout = window.setTimeout(() => {
        this.hideSemaphore();
      }, durationMs);
    }
  }

  public hideSemaphore(): void {
    if (this.semaphoreTimeout !== null) {
      window.clearTimeout(this.semaphoreTimeout);
      this.semaphoreTimeout = null;
    }
    this.startSemaphore?.classList.add('hidden');
  }

  public hideBanner(): void {
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
      this.bannerTimeout = null;
    }
    this.hudBanner.classList.add('hidden');
    for (const idx of [0, 1]) {
      if (this.splitBannerTimeouts[idx] !== null) {
        window.clearTimeout(this.splitBannerTimeouts[idx]!);
        this.splitBannerTimeouts[idx] = null;
      }
    }
    this.hudBannerP1.classList.add('hidden');
    this.hudBannerP2.classList.add('hidden');
    this.hideSemaphore();
  }

  public showToast(text: string, durationMs = 1400, playerSlot: 1 | 2 = 1): void {
    if (this.currentMode === 'local') {
      const idx = playerSlot - 1;
      const el = playerSlot === 1 ? this.hudToastP1 : this.hudToastP2;
      if (this.splitToastTimeouts[idx] !== null) {
        window.clearTimeout(this.splitToastTimeouts[idx]!);
      }
      el.textContent = text;
      el.classList.remove('hidden');
      this.splitToastTimeouts[idx] = window.setTimeout(() => {
        el.classList.add('hidden');
      }, durationMs);
      return;
    }

    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.hudToast.textContent = text;
    this.hudToast.classList.remove('hidden');
    this.toastTimeout = window.setTimeout(() => {
      this.hudToast.classList.add('hidden');
    }, durationMs);
  }

  public drawMinimap(
    track: CircuitTrack,
    karts: Array<{ x: number; y: number; cssColor: string; isPlayer: boolean; playerSlot?: 1 | 2 }>
  ): void {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const pad = 10;
    const spanX = track.maxX - track.minX || 1;
    const spanY = track.maxY - track.minY || 1;
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    const ox = (w - spanX * scale) * 0.5 - track.minX * scale;
    const oy = (h - spanY * scale) * 0.5 - track.minY * scale;

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.88)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    track.points.forEach((pt, idx) => {
      const mx = pt.x * scale + ox;
      const my = pt.y * scale + oy;
      if (idx === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.stroke();

    const sf = track.points[track.startIndex];
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sf.x * scale + ox - 3, sf.y * scale + oy - 3, 6, 6);

    for (const k of karts) {
      const kx = k.x * scale + ox;
      const ky = k.y * scale + oy;
      const isHuman = k.isPlayer || k.playerSlot === 2;
      ctx.beginPath();
      ctx.fillStyle = isHuman ? '#ffffff' : k.cssColor;
      ctx.arc(kx, ky, isHuman ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (isHuman) {
        ctx.strokeStyle = k.playerSlot === 2 ? '#38bdf8' : '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }
  }
}

export function formatRaceTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}

export function formatFinishTimeMs(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalMs = Math.round(safe * 1000);
  const mins = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  const mmm = String(ms).padStart(3, '0');
  return `${mm}:${ss}:${mmm}`;
}
