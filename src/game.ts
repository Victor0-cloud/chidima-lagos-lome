import * as THREE from 'three';
import {
  boostEndSound,
  boostStartSound,
  coinSound,
  getSfxVolume,
  honk,
  hopSound,
  isSfxMuted,
  setExhaustRumble,
  setSfxMuted,
  setSfxVolume,
  shutterSound,
  splashSound,
  stopExhaustRumble,
  ujuJoyScream,
  unlockAudio,
  uturnSound,
  waveSound,
} from './audio/horn';
import {
  cycleCoteBeachTrack,
  getMusicVolume,
  isMusicMuted,
  isMusicPlaying,
  onMusicStateChange,
  setBeachMusicTrack,
  setMusicMuted,
  setMusicVolume,
  setMusicZone,
  startMusic,
  toggleMusicMuted,
} from './audio/music';
import {
  getVoiceVolume,
  isVoiceMuted,
  isVoiceSpeaking,
  preloadVoiceLine,
  setVoiceMuted,
  setVoiceVolume,
  speakVoice,
  unlockVoices,
} from './audio/voice';
import { driverOf, freshCrew, passengerOf, profileOf } from './characters/profiles';
import {
  applyForcedSwap,
  applySwap,
  canRequestSwap,
  classifyPlace,
  overnightRest,
  stepCrewFatigue,
} from './characters/swap';
import { CHARITY_GOAL, SAMPLE_RAISED, splitFee, TIER_FEE } from './charity/config';
import { preloadSharePortraits, shareCard } from './charity/share';
import { clockFromProgress, formatClock, formatDay } from './core/clock';
import {
  applyFuel,
  clampHealth,
  formatUsd,
  freshInventory,
  freshState,
  fuelBurn,
  hurt,
  quoteFuelInCountry,
  TANK_LITRES,
} from './core/economy';
import { startLoop } from './core/loop';
import { loadSave, writeSave, type GraphicsQuality, type Phase, type SaveData } from './core/save';
import { replaceState } from './core/state';
import type { CountryId, DriveMode, GameState, SteerMode } from './core/types';
import {
  addTravelMemory,
  AWARENESS_FACTS,
  awardAwareness,
  BUCKET_OPTIONS,
  createFestivalProgress,
  FESTIVAL_ACHIEVEMENTS,
  FESTIVAL_POINTS,
  iceParticipantLabel,
  moveEmoji,
  playRpsRound,
  resolveIceBucketPour,
  startIceBucket,
  startRpsMatch,
  unlockAchievement,
  type IceBucketKind,
  type IceBucketState,
  type IceParticipant,
  type RpsMatchState,
  type RpsMode,
  type RpsMove,
} from './festival/monrovia-festival';
import { skyAt } from './render/sky';
import {
  BASSAM_MENU,
  BeachActivityManager,
  type BassamMealId,
  type BeachSessionState,
} from './activities/grand-bassam-beach';
import { TriviaManager, type TriviaSession } from './activities/jamestown-trivia';
import { PrizeWheelManager, type WheelSpinOutcome } from './activities/ouaga-wheel';
import {
  buildAlbumCard,
  buildBassamCard,
  buildJamestownCard,
  buildOuagaHubCard,
  buildPhotoStudioCard,
} from './game-expansion';
import {
  CAMERA_ANGLES,
  TravelCameraManager,
  type CameraAngleId,
  type PhotoSession,
} from './photo/travel-camera';
import { SnapPhotoRenderer } from './photo/snap-photo-renderer';
import { TravelMemoryManager } from './photo/travel-memory';
import { createSkyEnvironment, createSkyRig } from './render/sky-dome';
import { scenarioById } from './scenarios/catalog';
import { roadEventById } from './scenarios/road-events';
import { choose, currentStation, outcomeCopy, outcomeEffects, playUntilDone, startRun } from './scenarios/runner';
import type { Effects, RunState, ScenarioDef } from './scenarios/types';
import { reviewName, type SponsorTier } from './sponsors/logo';
import {
  buildFanMinorCard,
  classifyEncounter,
  FIRST_TAX_77_ENCOUNTER,
  pickVariedGreeting,
} from './trip/roadside-encounters';
import {
  BENIN_Z,
  BURKINA_Z,
  CINKASSE_Z,
  COTE_Z,
  DAKAR_Z,
  ELUBO_Z,
  FAN_STOPS,
  GAMBIA_Z,
  GHANA_Z,
  GUINEA_BORDER_Z,
  GUINEA_Z,
  HILLA_Z,
  KARANG_Z,
  KAYES_Z,
  KOUREMALE_Z,
  legAt,
  LIBERIA_Z,
  lineAt,
  LOGOUALE_Z,
  LOME_Z,
  MALI_Z,
  nextTownAfter,
  PAGA_Z,
  ROUTE_TRIGGERS,
  SEME_Z,
  SENEGAL_Z,
  TOGO_Z,
  type FanStop,
  type FuelStationDef,
  type RouteTrigger,
} from './trip/legs';
import { mountHud, type CardModel, type CharityCause } from './ui/hud';
import { mountVictoryOverlay } from './ui/victory-overlay';
import { createChidima, seedPreviewSponsors } from './vehicle/chidima';
import {
  VICTORY_ARRIVAL_IMG,
  VICTORY_CELEBRATION_IMG,
  VICTORY_GROUP_PHOTO_IMG,
  collectCollagePhotos,
  collectJourneySelfies,
  saveVictoryGroupPhoto,
} from './victory/victory-sequence';
import { createControls } from './vehicle/controls';
import { CAR_RADIUS, MAX_STEP_DISTANCE, PLAYER_TOP_SPEED, stepDrive, type Body } from './vehicle/physics';
import {
  BOOST_DURATION_SEC,
  activateTurboBoost,
  computeBoostMultipliers,
  createBoostCollectibles,
  createTurboBoostState,
  resetBoostCollectibles,
  stepTurboBoost,
  tryPickUjuBoostLine,
  UJU_BOOST_LINES,
  updateBoostCollectibles,
} from './world/boosters';
import { createBonusCoins, resetBonusCoins, updateBonusCoins } from './world/coins';
import { countryById, formatLocalFuel } from './world/countries';
import { buildLagos, type AABB } from './world/lagos';
import { COUNTRY_LANDMARKS, landmarkPhotoUrl } from './world/landmark-photos';
import { exciteNearbyPeople, hasWavingPeopleNear } from './world/people';
import {
  BORDER_STOP_Z,
  CITY_END_Z,
  FUEL_Z,
  fuelStationNear,
  LANES,
  nearFuel,
  NIGHT_Z,
  onAsphalt,
  ROAD_END_Z,
  ROAD_HALF,
} from './world/roads';
import { BRIDGE } from './world/roads';
import { coastalDepthAt } from './world/route-mesh';
import { buildGroundCover } from './world/ground-cover';
import {
  buildRoadsideTowns,
  collectFootprints,
  FootprintGrid,
  routeSceneryFootprints,
  type Footprint,
} from './world/roadside-towns';
import { groundVehiclePose, routePose } from './world/route';
import { buildAdWorld, decalArt, loadManifest, planBanners, planBoards, type AdWorld, type BannerSpot, type BoardSpot } from './ads';
import { refreshDecal } from './vehicle/chidima';
import { ROAD_COIN_REWARD, type StoreItem } from './store/catalog';
import { isStoreTestMode, selectProvider } from './store/payments';
import { Wallet } from './store/wallet';
import { mountCoinStore } from './ui/coin-store';
import { mountCredits, MUSIC_CREDIT_LINE } from './ui/credits';
import { sampleUsd } from './charity/config';
import { shopFrontAnchors } from './world/roadside-towns';
import { createTraffic, updateTraffic, type TrafficCar } from './world/traffic';
import {
  WEATHER_KINDS,
  WEATHER_LABEL,
  advanceWeather,
  applyWeatherToSky,
  blendT,
  createWeather,
  currentLook,
  gripFor,
  newSeed,
  regionForCountry,
  type WeatherKind,
  type WeatherLook,
  type WeatherSave,
} from './weather/weather';
import { createWeatherFx } from './weather/weather-fx';
import { thunderSound, updateRainAmbience } from './audio/weather-audio';
import { mountWeatherHud } from './ui/weather-hud';

type Mode = 'title' | 'drive' | 'card' | 'cine' | 'ended';
type Modal =
  | 'fuel'
  | 'jerrycan'
  | 'scenario'
  | 'fail'
  | 'journey'
  | 'trip'
  | 'festival'
  | 'album'
  | 'photo'
  | 'jamestown'
  | 'ouaga'
  | 'bassam'
  | 'ar-selfie'
  | null;

const BORDER_ID = 'eight-point-border';
const LAGOS_START_Z = 4;

/** Scripted route narration (spoken as toasts). Module-level so the voice clips can be preloaded ahead of the car. */
const ROUTE_BEATS: { id: string; z: number; who: string; text: string }[] = [
  { id: 'surulere', z: 90, who: 'Uju', text: 'Chidima, hold our lane steady—let the yellow Danfo buses pass clean.' },
  { id: 'pump', z: 615, who: 'Chidima', text: 'Green petrol canopy ahead on Badagry road—₦1,100 a litre if we want to top up.' },
  { id: 'bridge', z: 1000, who: 'Uju', text: 'Crossing the creek bridge now! Seme border and Benin Republic ahead.' },
  { id: 'papers', z: 1660, who: 'Chidima', text: 'Yellow-fever card and ECOWAS passports ready—Seme Customs ahead!' },
  { id: 'night', z: NIGHT_Z + 8, who: 'Uju', text: 'Floodlights on the Seme frontier approach. Keep it steady to the barrier.' },
  {
    id: 'benin-murals',
    z: 2045,
    who: 'Chidima',
    text: 'Look right—Benin’s Marina Boulev’art & Mur du Patrimoine murals, and the Atlantic beach on our left!',
  },
  {
    id: 'ouidah-arch',
    z: 2845,
    who: 'Uju',
    text: 'Route des Pêches! That’s Ouidah’s Porte du Non-Retour arch right by the Atlantic surf.',
  },
  {
    id: 'togo-coast',
    z: TOGO_Z + 35,
    who: 'Chidima',
    text: 'Hillacondji to Aného & Lomé—golden beaches and crashing Atlantic waves on our left, Lake Togo lagoon on our right!',
  },
  { id: 'lome-pass', z: LOME_Z, who: 'Uju', text: 'Lomé behind us! Now north to Burkina Faso and west across West Africa.' },
  { id: 'accra-arch', z: 6620, who: 'Chidima', text: 'Sea air on the Accra road. Watch the fuel gauge before Elubo.' },
  { id: 'fouta', z: GUINEA_Z + 90, who: 'Uju', text: 'Fouta Djallon hills! Steep climbs through Guinea toward Mali.' },
  { id: 'corniche', z: 14120, who: 'Chidima', text: 'The Atlantic on our left—Dakar Corniche is right ahead!' },
];

export function startGame(root: HTMLElement): void {
  const hud = mountHud(root);
  const stage = root.querySelector('.stage') as HTMLElement;
  const victoryOverlay = mountVictoryOverlay(stage);
  const save = loadSave();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const preview = params.get('preview') === '1';
  const reel = params.get('reel') === '1';
  const hold = params.get('hold') === '1';
  const scripted = preview && !params.has('at') && !hold;
  let debugWarpSession = Boolean(shot || preview || reel);
  let lastDriveAutosaveAt = 0;

  function stripStaleAtUrlParam(): void {
    params.delete('at');
    if (typeof window !== 'undefined' && window.location.search) {
      const nextUrl = new URL(window.location.href);
      if (nextUrl.searchParams.has('at')) {
        nextUrl.searchParams.delete('at');
        const cleanHref = `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
        window.history.replaceState(window.history.state, '', cleanHref);
      }
    }
  }

  function isResumableSnapshot(snap: SaveData['snapshot']): snap is NonNullable<SaveData['snapshot']> {
    if (!snap || snap.phase === 'ended') return false;
    const z = snap.pose?.z;
    if (!Number.isFinite(z) || z < 0 || z >= DAKAR_Z - 25) return false;
    const day = snap.state?.day ?? 1;
    const minutes = snap.state?.minutes ?? 450;
    if (z >= SEME_Z && day <= 1 && minutes < 8 * 60 + 30) return false;
    return true;
  }

  const coarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({
    antialias: !coarsePointer,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  let graphicsQuality: GraphicsQuality = save.graphicsQuality ?? 'auto';
  let activeViewDistance = coarsePointer ? 370 : 580;
  let maxPixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.35 : 2);
  let pixelRatio = maxPixelRatio;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(hud.view.clientWidth || 1280, hud.view.clientHeight || 800, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = coarsePointer ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  hud.view.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = createSkyEnvironment(renderer);
  scene.environmentIntensity = 0.72;
  scene.fog = new THREE.FogExp2(0xefe0c8, 0.0016);

  const skyRig = createSkyRig();
  scene.add(skyRig.group);

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, activeViewDistance + 60);
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x8a5a32, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarsePointer ? 1024 : 2048, coarsePointer ? 1024 : 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = coarsePointer ? 95 : 150;
  sun.shadow.camera.left = coarsePointer ? -28 : -42;
  sun.shadow.camera.right = coarsePointer ? 28 : 42;
  sun.shadow.camera.top = coarsePointer ? 28 : 42;
  sun.shadow.camera.bottom = coarsePointer ? -28 : -42;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  function applyGraphicsQuality(nextQuality: GraphicsQuality): void {
    graphicsQuality = nextQuality;
    const effective =
      nextQuality === 'auto'
        ? coarsePointer
          ? 'balanced'
          : 'high'
        : nextQuality;
    const dpr = window.devicePixelRatio || 1;
    if (effective === 'smooth') {
      maxPixelRatio = 1;
      activeViewDistance = 285;
      renderer.shadowMap.enabled = false;
      sun.castShadow = false;
    } else if (effective === 'balanced') {
      maxPixelRatio = Math.min(dpr, coarsePointer ? 1.3 : 1.5);
      activeViewDistance = 375;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      sun.castShadow = true;
      if (sun.shadow.mapSize.x !== 1024) {
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.camera.far = 95;
      sun.shadow.camera.left = -28;
      sun.shadow.camera.right = 28;
      sun.shadow.camera.top = 28;
      sun.shadow.camera.bottom = -28;
      sun.shadow.camera.updateProjectionMatrix();
    } else {
      maxPixelRatio = Math.min(dpr, 2);
      activeViewDistance = 580;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sun.castShadow = true;
      if (sun.shadow.mapSize.x !== 2048) {
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.camera.far = 150;
      sun.shadow.camera.left = -42;
      sun.shadow.camera.right = 42;
      sun.shadow.camera.top = 42;
      sun.shadow.camera.bottom = -42;
      sun.shadow.camera.updateProjectionMatrix();
    }
    renderer.shadowMap.needsUpdate = true;
    camera.far = Math.max(560, activeViewDistance + 140);
    camera.updateProjectionMatrix();
    pixelRatio = maxPixelRatio;
    renderer.setPixelRatio(pixelRatio);
    lastCulledZ = -1e9;
  }

  const world = buildLagos(scene);
  const coins = createBonusCoins(scene);
  const boosters = createBoostCollectibles(scene);
  const traffic = createTraffic();
  for (const car of traffic) scene.add(car.mesh);
  const chidima = createChidima();
  if (params.get('sponsors') === '1') {
    seedPreviewSponsors(chidima);
  }
  scene.add(chidima.group);
  wireSponsorMock();

  // --- Coin store, credits, wallet ------------------------------------------------------------------
  const wallet = new Wallet();
  const storeTest = isStoreTestMode(location.search);
  let overlayPaused = false;
  const pauseForOverlay = () => {
    if (mode === 'drive' && !paused) {
      paused = true;
      overlayPaused = true;
    }
  };
  const resumeFromOverlay = () => {
    if (overlayPaused && !coinStore.isOpen() && !credits.isOpen() && !hud.isMenuOpen()) {
      paused = false;
      overlayPaused = false;
    }
  };
  const credits = mountCredits(stage, { onOpen: pauseForOverlay, onClose: resumeFromOverlay });
  const coinStore = mountCoinStore(stage, {
    wallet,
    provider: selectProvider(location.search),
    testMode: storeTest,
    canUse: (item) => canUseStoreItem(item),
    use: (item) => useStoreItem(item),
    onOpen: pauseForOverlay,
    onClose: resumeFromOverlay,
    openCredits: () => credits.open(),
  });
  chidima.setPaint(wallet.paintHex());
  mountFundraisingHud();
  // ---------- Auto weather ----------
  const devMode = params.get('dev') === '1';
  let weatherAuto = save.weatherAuto ?? true;
  let weather: WeatherSave = createWeather(newSeed());
  let devWeather: WeatherKind | null = null;
  let weatherLook: WeatherLook = currentLook(weather);
  let weatherGrip = 1;
  let lightningFlash = 0;
  let lightningAge = 99;
  let nextStrikeIn = 5;
  const pendingThunder: { at: number; distance: number }[] = [];
  const weatherFx = createWeatherFx(scene, hud.view, coarsePointer);
  const weatherHud = mountWeatherHud(root, {
    dev: devMode,
    onDevOverride: (kind) => {
      devWeather = kind;
    },
  });
  if (devMode) {
    const q = params.get('weather') as WeatherKind | null;
    if (q && WEATHER_KINDS.includes(q)) {
      devWeather = q;
      snapWeather(q);
    }
  }
  /** Dev/QA: jump straight to a weather state with no blend (rain also soaks the road at once). */
  function snapWeather(kind: WeatherKind): void {
    weather.from = kind;
    weather.to = kind;
    weather.elapsed = weather.blendLen;
    weather.wet = kind === 'rain' || kind === 'storm' ? 1 : 0;
    weatherLook = currentLook(weather);
  }

  const controls = createControls(renderer.domElement);
  // 0. Trotro Driver Signature Bottom-Center One-Thumb Control Pad
  controls.attachTrotroPad(
    hud.pads.trotroTrack,
    hud.pads.trotroPuck,
    hud.pads.trotroLeft,
    hud.pads.trotroRight,
    hud.pads.trotroLeds,
  );
  // 1. Arrow 4-way D-Pad
  controls.attachHold(hud.pads.arrowUp, 'gas');
  controls.attachHold(hud.pads.arrowDown, 'brake');
  controls.attachHold(hud.pads.arrowLeft, 'left');
  controls.attachHold(hud.pads.arrowRight, 'right');
  // 2. Foot Pedals & Split Steer
  controls.attachHold(hud.pads.footGas, 'gas');
  controls.attachHold(hud.pads.footBrake, 'brake');
  controls.attachHold(hud.pads.footLeft, 'left');
  controls.attachHold(hud.pads.footRight, 'right');
  // 3. Virtual Joystick + Pedals
  controls.attachJoystick(
    hud.pads.joyZone,
    hud.pads.joyBase,
    hud.pads.joyKnob,
    hud.pads.joyGlowL,
    hud.pads.joyGlowR,
    hud.pads.joyTurnL,
    hud.pads.joyTurnR,
  );
  controls.attachHold(hud.pads.joyGas, 'gas');
  controls.attachHold(hud.pads.joyBrake, 'brake');
  // 4. Sammy's Cruise Pad
  controls.attachHold(hud.pads.smLeft, 'left');
  controls.attachHold(hud.pads.smRight, 'right');
  controls.attachHold(hud.pads.smBrake, 'brake');
  controls.attachCruiseBtn(hud.pads.smGo);
  // 5. Analog Wheel
  controls.attachWheel(hud.pads.wheelBase, hud.pads.wheelKnob);
  // 6. Action Cluster (Turbo, Horn, Hop, Reverse, 3-Point U-Turn)
  controls.attachTap(hud.pads.hornTop, 'horn');
  controls.attachTap(hud.pads.hornPad, 'horn');
  controls.attachTap(hud.pads.hop, 'hop');
  controls.attachHold(hud.pads.rev, 'rev');
  controls.attachTap(hud.pads.uturn, 'uturn');
  controls.attachTap(hud.pads.turbo, 'turbo');
  hud.pads.swap.addEventListener('click', () => requestSwap(false));

  let state: GameState = freshState();
  let body: Body = { x: LANES.outbound[0], z: 4, heading: 0, speed: 0 };
  let mode: Mode = 'title';
  let modal: Modal = null;
  let scenario: ScenarioDef | null = null;
  let activeTrigger: RouteTrigger | null = null;
  let activeStation: FuelStationDef | null = null;
  let run: RunState | null = null;
  const hasSavedPrefs = typeof localStorage !== 'undefined' && !!localStorage.getItem('chidima-save-v1');
  let steer: SteerMode = hasSavedPrefs ? save.steer : 'circle';
  let driveMode: DriveMode = hasSavedPrefs ? (save.driveMode ?? (steer === 'circle' ? 'auto' : 'hold')) : 'auto';
  let autoDriveOn = driveMode === 'auto';
  let turboOn = false;
  let boostState = createTurboBoostState();
  let boostVisualPower = 0;
  let hopY = 0;
  let hopVy = 0;
  let lastReverseAt = -1e9;
  let lastManualSteerAt = -1e9;
  let userLaneX: number | null = null;
  let uturn: { leg: number; turned: number; targetHeading: number } | null = null;
  let visualSteer = 0;
  let time = 0;
  let pendingUjuLine: { line: string; expires: number } | null = null;
  let voiceWarmAt = -1e9;
  let impactCooldown = 0;
  let fuelSnooze = 0;
  let fatigueWarned = false;
  let fatigueZeroCooldown = 0;
  let fixLatch = false;
  let cineT = 0;
  let cineKind: 'win' | 'scraped' | 'quiet' = 'win';
  const said = new Set<string>();
  let nightDressed = false;
  let adWorld: AdWorld | null = null;
  let qaCam: { x: number; y: number; z: number; tx: number; ty: number; tz: number; fov: number } | null = null;
  let adBoardSpots: BoardSpot[] = [];
  let adBannerSpots: BannerSpot[] = [];
  const raised = {
    cancer: save.raised?.cancer ?? SAMPLE_RAISED.cancer,
    autism: save.raised?.autism ?? SAMPLE_RAISED.autism,
  };
  let causePick: CharityCause = 'split';
  let festival = save.festival
    ? {
        ...createFestivalProgress(),
        ...save.festival,
        memories: [...(save.festival.memories ?? [])],
        unlockedAchievements: [...(save.festival.unlockedAchievements ?? [])],
        leaderboard: {
          ...createFestivalProgress().leaderboard,
          ...(save.festival.leaderboard ?? {}),
          byCountry: { ...(save.festival.leaderboard?.byCountry ?? {}) },
        },
      }
    : createFestivalProgress();
  let rpsMatch: RpsMatchState | null = null;
  let iceState: IceBucketState | null = null;
  let iceReturnTo: 'drive' | 'festival' = 'festival';
  let lastWaveAt = -1e9;
  let monroviaSnapUrl = '';
  let modalReturnTarget: 'drive' | 'festival' | 'jamestown' | 'ouaga' | 'bassam' | 'dakar' = 'drive';
  let photoSession: PhotoSession | null = null;
  let photoCountdownTimer = 0;
  let albumFilter: CountryId | 'all' = 'all';
  let triviaSession: TriviaSession | null = null;
  let jamestownPhotoUrl = '';
  let wheelOutcome: WheelSpinOutcome | null = null;
  let wheelRotationDeg = 0;
  let wheelSpinning = false;
  let ouagaPhotoUrl = '';
  let beachState: BeachSessionState | null = null;
  let bassamPhotoUrl = '';
  let liveryOn = false;
  let celebrated = false;
  let celeAt = 0;
  let shared = false;
  let paused = false;
  let prevClockRaw = 7.5 * 60;
  let cardOpenedAt = 0;
  const trip = { morale: 70, stamina: 80, stomach: 30, signatures: [] as string[] };
  const passed = new Set<string>();
  let fan: {
    stop: FanStop;
    phase: 'prompt' | 'pick' | 'music' | 'dance';
    started: number;
    beat: number;
    hits: number;
    step: number;
  } | null = null;
  const previewT0 = performance.now();
  const PREVIEW_INTRO = 11;
  const PREVIEW_LAGOS_END = 18;
  const PREVIEW_WIND_END = 48;
  const PREVIEW_FRENCH_END = 53;

  function syncControlModes(nextSteer: SteerMode, nextDrive: DriveMode, announce = false): void {
    steer = nextSteer;
    driveMode = nextDrive;
    autoDriveOn = driveMode === 'auto';
    hud.setControlConfig(steer, driveMode);
    hud.setAutoDriveVisual(autoDriveOn);
    controls.setModes(steer, driveMode);
    if (announce) {
      hud.pilotNotice(`🎮 ${steer.toUpperCase()} · ${autoDriveOn ? 'Auto-Drive ON' : driveMode.toUpperCase()}`, 2200);
    }
    persist();
  }

  // Restore persisted audio preferences across sessions without cross-muting engine, SFX, or voices
  if (save.musicVol !== undefined) setMusicVolume(save.musicVol);
  if (save.musicMuted !== undefined) setMusicMuted(save.musicMuted);
  if (save.voiceVol !== undefined) setVoiceVolume(save.voiceVol);
  if (save.voiceMuted !== undefined) setVoiceMuted(save.voiceMuted);
  if (save.sfxVol !== undefined) setSfxVolume(save.sfxVol);
  if (save.sfxMuted !== undefined) setSfxMuted(save.sfxMuted);

  function syncHudSettings(): void {
    hud.syncSettingsUi({
      musicMuted: isMusicMuted(),
      musicVol: getMusicVolume(),
      voiceMuted: isVoiceMuted(),
      voiceVol: getVoiceVolume(),
      sfxMuted: isSfxMuted(),
      sfxVol: getSfxVolume(),
      weatherAuto,
      graphicsQuality,
    });
  }
  onMusicStateChange(() => syncHudSettings());
  syncHudSettings();

  hud.onMusicToggle = () => {
    unlockAudio();
    const nowMuted = toggleMusicMuted();
    if (!nowMuted && mode !== 'title') startMusic();
    syncHudSettings();
    hud.pilotNotice(nowMuted ? '🔇 Background Music OFF' : '🎵 Background Music ON', 1400);
    persist();
  };
  hud.onMusicVolChange = (vol) => {
    setMusicVolume(vol);
    if (vol > 0 && isMusicMuted()) setMusicMuted(false);
    syncHudSettings();
    persist();
  };
  hud.onVoiceToggle = () => {
    const next = !isVoiceMuted();
    setVoiceMuted(next);
    syncHudSettings();
    hud.pilotNotice(next ? '🔇 Character Voices OFF' : '🗣️ Character Voices ON', 1400);
    persist();
  };
  hud.onVoiceVolChange = (vol) => {
    setVoiceVolume(vol);
    if (vol > 0 && isVoiceMuted()) setVoiceMuted(false);
    syncHudSettings();
    persist();
  };
  hud.onSfxToggle = () => {
    const next = !isSfxMuted();
    setSfxMuted(next);
    syncHudSettings();
    hud.pilotNotice(next ? '🔇 Engine & SFX OFF' : '🔊 Engine & SFX ON', 1400);
    persist();
  };
  hud.onSfxVolChange = (vol) => {
    setSfxVolume(vol);
    if (vol > 0 && isSfxMuted()) setSfxMuted(false);
    syncHudSettings();
    persist();
  };
  hud.onWeatherAutoToggle = () => {
    weatherAuto = !weatherAuto;
    syncHudSettings();
    hud.pilotNotice(weatherAuto ? '🌦️ Auto Weather ON' : '☀️ Auto Weather OFF (Clear sky)', 1600);
    persist();
  };
  hud.onGraphicsQualityChange = (q) => {
    applyGraphicsQuality(q);
    syncHudSettings();
    hud.pilotNotice(`✨ Graphics: ${q.toUpperCase()}`, 1500);
    persist();
  };
  hud.onCoinStoreOpen = () => coinStore.open();
  hud.onCreditsOpen = () => credits.open();
  hud.onMenuOpenChange = (open) => {
    if (open) pauseForOverlay();
    else resumeFromOverlay();
  };

  syncControlModes(steer, driveMode, false);
  hud.onConfigChange = (nextSteer, nextDrive) => syncControlModes(nextSteer, nextDrive, true);
  hud.onAutoDriveToggle = () => {
    autoDriveOn = !autoDriveOn;
    driveMode = autoDriveOn ? 'auto' : 'hold';
    hud.setControlConfig(steer, driveMode);
    hud.setAutoDriveVisual(autoDriveOn);
    controls.setModes(steer, driveMode);
    hud.pilotNotice(autoDriveOn ? '🎬 Auto-Drive ON: car cruises, you steer!' : '✋ Auto-Drive OFF: manual throttle', 2200);
    persist();
  };
  hud.onRefuel = () => {
    if (mode !== 'drive' || modal !== null) return;
    const near = fuelStationNear(body.x, body.z);
    openFuel(
      near ?? {
        id: 'roadside-depot',
        z: body.z,
        country: state.countryId,
        place: whereLabel(),
        canopy: '200 litres Expedition Fuel Stop',
      },
    );
  };
  hud.onWave = () => triggerRoadWave();
  hud.onCausePick = (nextCause) => {
    causePick = nextCause;
    const label =
      nextCause === 'cancer' ? '🎗️ Cancer Care' : nextCause === 'autism' ? '🧩 Autism Support' : '⚖️ 50/50 Split';
    hud.pilotNotice(`Scoreboard bonuses routed to ${label}`, 1800);
  };
  hud.onAlbumOpen = () => {
    if (mode === 'title') return;
    const ret: 'drive' | 'festival' | 'jamestown' | 'ouaga' | 'bassam' =
      modal === 'festival' || modal === 'jamestown' || modal === 'ouaga' || modal === 'bassam' ? modal : 'drive';
    openAlbumAndLeaderboard(ret);
  };
  hud.onCameraOpen = () => {
    if (mode === 'title') return;
    openPhotoStudioForCurrentSpot();
  };
  hud.onArSelfieOpen = () => {
    if (mode === 'title') return;
    void openArSelfieBooth();
  };
  let roadsideBuilt = false;
  let zChunkNodes: THREE.Object3D[] = [];
  let lastCulledZ = -1e9;
  let lastCulledRadius = -1;
  let lastAppliedDriverId = '';
  let lastCrewOutsideMode = false;

  hud.onStart = (nextSteer, nextDrive, fresh) => begin(nextSteer, nextDrive, fresh);
  hud.onChoice = (id) => pick(id);
  if (params.get('livery') === '1') {
    chidima.setCharityLivery();
    liveryOn = true;
    raised.cancer = CHARITY_GOAL.cancer;
  }
  if (shot) {
    hud.setDriveHidden(true);
    ensureRoadsideBuilt();
    hud.hideTitle();
  } else if (preview || reel) {
    const at = reel ? 30 : Number(params.get('at') || 4);
    body.z = at;
    body.x = 1.75;
    state.fuel = 70;
    mode = 'drive';
    ensureRoadsideBuilt();
    hud.hideTitle();
    unlockAudio();
    startMusic();
  } else {
    const resumableSave = isResumableSnapshot(save.snapshot);
    hud.showTitle({ continueSave: resumableSave });
  }

  const baseUrl = import.meta.env.BASE_URL || '/';
  preloadSharePortraits(baseUrl);
  const portraits = {
    chidima: `${baseUrl}photos/portrait-chidima.jpg`,
    uju: `${baseUrl}photos/portrait-uju.jpg`,
  };
  hud.setPortraits(portraits);
  resize();
  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => resize()).observe(hud.view);
  }
  window.addEventListener('keydown', (event) => {
    if (coinStore.isOpen() || credits.isOpen()) {
      if (event.key === 'Escape') {
        if (credits.isOpen()) credits.close();
        else coinStore.close();
      }
      return;
    }
    if (event.key === 'Escape' && hud.isMenuOpen()) {
      hud.closeMenu();
      return;
    }
    if (event.key === 'Escape' && hud.isPickerOpen()) {
      hud.closePadPicker();
      return;
    }
    if ((event.key === 'm' || event.key === 'M') && document.activeElement?.tagName !== 'INPUT') {
      event.preventDefault();
      hud.onMusicToggle();
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && mode === 'card' && modal === 'scenario' && scenario && run) {
      event.preventDefault();
      pick('__quick_clear__');
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && mode === 'card' && modal === 'fuel') {
      event.preventDefault();
      pick('fill');
      return;
    }
    if ((event.key === 'f' || event.key === 'F') && mode === 'drive' && modal === null && !hud.isPickerOpen()) {
      event.preventDefault();
      hud.onRefuel();
      return;
    }
    if ((event.key === 'v' || event.key === 'V') && mode === 'drive' && modal === null && !hud.isPickerOpen()) {
      event.preventDefault();
      triggerRoadWave();
      return;
    }
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') togglePause();
  });

  function rebuildZChunkIndex(): void {
    zChunkNodes = scene.children.filter((o) => o.userData?.minZ !== undefined && o.userData?.maxZ !== undefined);
    lastCulledZ = -1e9;
  }

  function cullWorldByZ(focusZ: number, force = false): void {
    if (!force && Math.abs(focusZ - lastCulledZ) < 12 && lastCulledRadius === activeViewDistance) return;
    lastCulledZ = focusZ;
    lastCulledRadius = activeViewDistance;
    const minVisibleZ = focusZ - 125;
    const maxVisibleZ = focusZ + activeViewDistance;
    for (let i = 0; i < zChunkNodes.length; i++) {
      const node = zChunkNodes[i];
      const vis = node.userData.maxZ >= minVisibleZ && node.userData.minZ <= maxVisibleZ;
      if (node.visible !== vis) node.visible = vis;
    }
  }

  function ensureRoadsideBuilt(): void {
    if (roadsideBuilt) return;
    roadsideBuilt = true;
    buildRoadsideScenery();
    weatherFx.collectSurfaces();
    rebuildZChunkIndex();
    cullWorldByZ(body.z, true);
    void loadManifest(import.meta.env.BASE_URL).then((manifest) => {
      adWorld = buildAdWorld(scene, {
        manifest,
        boardSpots: adBoardSpots,
        bannerSpots: adBannerSpots,
        baseUrl: import.meta.env.BASE_URL,
        lowRes: coarsePointer,
      });
      chidima.setDecal(decalArt(manifest, import.meta.env.BASE_URL, refreshDecal));
      if (import.meta.env.DEV) console.info(`[ads] ${adWorld.boards} LED boards, ${adWorld.banners} banners, ${adWorld.drawCalls} draw calls`);
    });
  }

  applyGraphicsQuality(graphicsQuality);
  rebuildZChunkIndex();
  cullWorldByZ(body.z, true);
  if (debugWarpSession || params.has('at') || mode !== 'title') {
    ensureRoadsideBuilt();
  } else {
    // Render the live 3D Title Screen immediately, then build distant roadside towns on the next idle frame!
    requestAnimationFrame(() => {
      window.setTimeout(() => ensureRoadsideBuilt(), 16);
    });
  }
  warmVoicesAtStart();
  weatherFx.collectSurfaces();
  startLoop(tick);

  const api = {
    get state() {
      return state;
    },
    get body() {
      return body;
    },
    get hopY() {
      return hopY;
    },
    get autoDrive() {
      return autoDriveOn;
    },
    triggerHop,
    triggerUturn,
    toggleAutoDrive: () => hud.onAutoDriveToggle(),
    skipToBorder() {
      if (mode === 'title') begin(steer, driveMode, true);
      debugWarpSession = true;
      body.x = 1.8;
      body.z = BORDER_STOP_Z - 8;
      body.speed = 0;
      state.minutes = 17 * 60;
    },
    fillTank() {
      state.fuel = TANK_LITRES;
    },
    swapDriver() {
      requestSwap(false);
    },
    wheelCount() {
      let count = 0;
      chidima.group.traverse((o) => {
        if (o.name.startsWith('wheel-') && !o.name.endsWith('-spin')) count += 1;
      });
      return count;
    },
    jump(z: number) {
      ensureRoadsideBuilt();
      if (mode === 'title') begin(steer, driveMode, true);
      debugWarpSession = true;
      if (z >= SEME_Z) {
        passed.add('seme');
        world.setBarrierOpen(true);
      }
      for (const trig of ROUTE_TRIGGERS) {
        if (z > trig.z + 5) passed.add(trig.id);
      }
      if (z < DAKAR_Z) passed.delete('dakar');
      body.z = z;
      body.x = 1.75;
      body.heading = 0;
      body.speed = 0;
      hopY = 0;
      hopVy = 0;
      uturn = null;
      userLaneX = null;
      lastManualSteerAt = -1e9;
      mode = 'drive';
      modal = null;
      scenario = null;
      activeTrigger = null;
      activeStation = null;
      fan = null;
      paused = false;
      state.countryId = legAt(z);
      syncApi();
      ensureRoadsideBuilt();
    hud.hideTitle();
      hud.hideCard();
    },
    captureShare,
    portraits,
    frame: shot,
    /** QA: ad boards and what they show, impressions so far. */
    ads: () => {
      ensureRoadsideBuilt();
      return { boards: adWorld?.debug() ?? [], impressions: adWorld?.impressions.totals() ?? {}, drawCalls: adWorld?.drawCalls ?? 0 };
    },
    get adSpots() {
      ensureRoadsideBuilt();
      return { boards: adBoardSpots, banners: adBannerSpots };
    },
    /** QA: park the camera at a world point looking at another (null = back to the chase camera). */
    qaCamera(c: { x: number; y: number; z: number; tx: number; ty: number; tz: number; fov?: number } | null) {
      qaCam = c ? { fov: 55, ...c } : null;
    },
    /** QA: world pose on the route (s = distance, lateral metres, height). */
    routeXZ(s: number, lateral: number) {
      const p = routePose(s, lateral, 0);
      return { x: p.x, y: p.y, z: p.z, heading: p.heading };
    },
    openStore: () => coinStore.open(),
    openCredits: () => credits.open(),
    wallet,
    coinStore,
    music: {
      isMuted: () => isMusicMuted(),
      isPlaying: () => isMusicPlaying(),
      getVolume: () => getMusicVolume(),
      isSfxMuted: () => isSfxMuted(),
      isVoiceMuted: () => isVoiceMuted(),
      toggle: () => hud.onMusicToggle(),
    },
    get weather() {
      return { ...weather, auto: weatherAuto, override: devWeather, look: { ...weatherLook }, grip: weatherGrip };
    },
    /** Dev/QA: force a weather state (null = automatic). `instant` skips the 20–40 s blend. */
    setWeather(kind: WeatherKind | null, instant = false) {
      devWeather = kind;
      if (kind && instant) snapWeather(kind);
    },
    setWeatherAuto(on: boolean) {
      weatherAuto = on;
    },
    strikeLightning() {
      lightningAge = 0;
      pendingThunder.push({ at: time + 0.5, distance: 0.2 });
    },
  };
  (window as unknown as { __chidima?: typeof api }).__chidima = api;
  if (import.meta.env.DEV) {
    (window as unknown as { __chidimaDebug?: unknown }).__chidimaDebug = { renderer, scene, camera };
  }

  function triggerHop(): void {
    if (hopY <= 0.02) {
      hopVy = 11.2;
      if (body.speed >= 0 && body.speed < 9 && state.fuel > 0.1) {
        body.speed = Math.max(body.speed, 9);
      }
      hopSound();
      hud.pilotNotice('🦘 Hop!', 900);
    }
  }

  function grantBonus(awarenessPts: number, sampleUsd: number, sourceLabel?: string): void {
    const unlocked = awardAwareness(festival, awarenessPts, state.countryId);
    if (sampleUsd > 0) {
      if (causePick === 'cancer') {
        raised.cancer += sampleUsd;
      } else if (causePick === 'autism') {
        raised.autism += sampleUsd;
      } else {
        const half = Math.floor(sampleUsd / 2);
        raised.cancer += sampleUsd - half;
        raised.autism += half;
      }
      state.campaign = Math.min(1_000_000, state.campaign + sampleUsd);
    }
    hud.setCoins(festival.coins, festival.awarenessPoints, true, festival.pinkCoins, festival.blueCoins);
    hud.setCharity(raised.cancer, raised.autism, CHARITY_GOAL.cancer, CHARITY_GOAL.autism);
    if (sourceLabel) {
      const targetTxt = causePick === 'cancer' ? 'Cancer Care' : causePick === 'autism' ? 'Autism Support' : 'Cancer & Autism';
      hud.pilotNotice(`${sourceLabel} (+${awarenessPts} ✨ · +$${sampleUsd} SAMPLE → ${targetTxt})`, 1800);
    }
    for (const achId of unlocked) {
      const def = FESTIVAL_ACHIEVEMENTS.find((a) => a.id === achId);
      if (def) hud.toast('🏆 Achievement Unlocked!', `${def.title} — ${def.description}`);
    }
  }

  function unlockFestivalAch(id: string): void {
    const newly = unlockAchievement(festival, id);
    for (const achId of newly) {
      const def = FESTIVAL_ACHIEVEMENTS.find((a) => a.id === achId);
      if (def) hud.toast('🏆 Achievement Unlocked!', `${def.title} — ${def.description}`);
    }
  }

  function triggerRoadWave(): void {
    chidima.triggerWave();
    hud.triggerHudWave();
    waveSound();
    const carPos = routePose(body.z, body.x, 0);
    const cheered = exciteNearbyPeople(world.people, carPos.x, carPos.z, time);
    if (time - lastWaveAt > 2.6) {
      lastWaveAt = time;
      festival.waves += 1;
      state.cash = Math.round((state.cash + 20) * 100) / 100;
      coinSound();
      const whoName = profileOf(state.crew.driverId).name;
      const coName = profileOf(passengerOf(state.crew).id).name;
      const msg =
        cheered > 0
          ? `👋 ${whoName} & ${coName} wave! Fans cheer (+$20 cash to Chidima & Uju's trip!)`
          : `👋 ${whoName} & ${coName} wave! +$20 travel cash added!`;
      grantBonus(FESTIVAL_POINTS.roadWave, 15);
      hud.pilotNotice(msg, 2100);
      speakVoice(
        whoName,
        state.crew.driverId === 'uju'
          ? 'We are waving back to the crowd! Twenty dollars added for our trip!'
          : 'Hey friends! Twenty dollars added to keep Chidima rolling to Dakar!',
        { who: state.crew.driverId === 'uju' ? 'uju' : 'chidima' },
      );
    }
  }

  function triggerUturn(): void {
    if (uturn) return;
    const facingOut = Math.cos(body.heading) >= 0;
    uturn = {
      leg: 0,
      turned: 0,
      targetHeading: facingOut ? Math.PI : 0,
    };
    uturnSound();
    hud.pilotNotice('↶ 3-Point U-Turn!', 1600);
  }

  function begin(nextSteer: SteerMode, nextDrive: DriveMode, fresh: boolean): void {
    unlockAudio();
    unlockVoices();
    startMusic();
    hud.onChoice = (id) => pick(id);
    syncControlModes(nextSteer, nextDrive, false);
    stripStaleAtUrlParam();
    debugWarpSession = false;
    lastDriveAutosaveAt = time;
    if (!fresh && isResumableSnapshot(save.snapshot)) {
      modal = null;
      scenario = null;
      run = null;
      activeTrigger = null;
      activeStation = null;
      fan = null;
      paused = false;
      said.clear();
      passed.clear();
      restore(save.snapshot);
    } else {
      const startAt = LAGOS_START_Z;
      state = freshState();
      body = { x: LANES.outbound[0], z: startAt, heading: 0, speed: 0 };
      hopY = 0;
      hopVy = 0;
      uturn = null;
      userLaneX = null;
      lastManualSteerAt = -1e9;
      mode = 'drive';
      modal = null;
      scenario = null;
      run = null;
      said.clear();
      passed.clear();
      state.countryId = legAt(startAt);
      weather = createWeather(newSeed());
      weatherLook = currentLook(weather);
      if (devWeather) snapWeather(devWeather);
      activeTrigger = null;
      activeStation = null;
      fan = null;
      paused = false;
      fatigueWarned = false;
      fatigueZeroCooldown = 0;
      prevClockRaw = state.minutes;
      trip.morale = 70;
      trip.stamina = 80;
      trip.stomach = 30;
      trip.signatures = [];
      // Preserve saved permanent Travel Memory Album & unlocked achievements across restarts
      const keptMemories = [...festival.memories];
      const keptAch = [...festival.unlockedAchievements];
      festival = {
        ...createFestivalProgress(),
        memories: keptMemories,
        unlockedAchievements: keptAch,
      };
      rpsMatch = null;
      iceState = null;
      monroviaSnapUrl = '';
      photoSession = null;
      triviaSession = null;
      wheelOutcome = null;
      wheelSpinning = false;
      beachState = null;
      raised.cancer = SAMPLE_RAISED.cancer;
      raised.autism = SAMPLE_RAISED.autism;
      resetBonusCoins(coins);
      stopExhaustRumble();
      boostState = createTurboBoostState();
      boostVisualPower = 0;
      resetBoostCollectibles(boosters);
      chidima.setBoostVisual(0, time);
      hud.setBoostMeter(0, BOOST_DURATION_SEC);
      hud.setTurboVisual(turboOn);
      world.setBarrierOpen(false);
    }
    hud.setCoins(festival.coins, festival.awarenessPoints, false, festival.pinkCoins, festival.blueCoins);
    hud.setWaveVisible(false);
    chidima.setDriver(state.crew.driverId);
    hud.onPause = togglePause;
    hud.onRestart = restartTrip;
    syncApi();
    ensureRoadsideBuilt();
    hud.hideTitle();
    if (mode !== 'card') hud.hideCard();
    victoryOverlay.hide();
    hud.closePadPicker();
    if (mode === 'drive' && body.z < 25) {
      hud.toast('Uncle Bayo', 'Go well from Lagos to Dakar. Fill on Badagry road; a man with no desk is not the border.');
      said.add('gate');
    }
    persist();
  }

  /**
   * Uju's cheer on Turbo ON / Nitro pickup.
   * The synth scream always plays (unless voice is muted) the moment the boost starts; it is never held back by a toast
   * or by another voice line. The spoken line is queued behind whatever is speaking (e.g. Uncle Bayo's opening) and
   * played as soon as it finishes, instead of being dropped. One cheer per ~8 s so chained pickups don't spam.
   */
  function triggerUjuTurboJoy(): void {
    const ujuLine = tryPickUjuBoostLine(boostState, false);
    if (!ujuLine) return;
    const muted = isVoiceMuted();
    if (!muted) ujuJoyScream();
    if (isVoiceSpeaking()) {
      // Wait for the current voice; the reaction bubble then appears together with Uju's voice.
      pendingUjuLine = { line: ujuLine, expires: time + 6 };
    } else {
      speakVoice('Uju', ujuLine, { who: 'uju', priority: true, onStart: () => hud.showBoostReaction(ujuLine) });
    }
    if (import.meta.env.DEV) console.info('[uju-turbo]', JSON.stringify({ scream: !muted, line: ujuLine, queued: pendingUjuLine !== null }));
  }
  function flushPendingUjuLine(): void {
    if (!pendingUjuLine) return;
    if (time > pendingUjuLine.expires) {
      pendingUjuLine = null;
    } else if (!isVoiceSpeaking()) {
      const { line } = pendingUjuLine;
      pendingUjuLine = null;
      speakVoice('Uju', line, { who: 'uju', priority: true, onStart: () => hud.showBoostReaction(line) });
      if (import.meta.env.DEV) console.info('[uju-turbo] queued line played', line);
    }
  }

  /** Preload (fetch + decode) the voice clips the player is about to need, so bubble and voice start together. */
  function warmVoicesAhead(z: number): void {
    if (isVoiceMuted()) return;
    const wall = performance.now() / 1000;
    if (wall - voiceWarmAt < 2.2) return;
    voiceWarmAt = wall;
    for (const dz of [0, 140, 300]) {
      const l = lineAt(Math.min(z + dz, DAKAR_Z));
      preloadVoiceLine(l.who === 'uju' ? 'Uju' : l.who === 'chidima' ? 'Chidima' : 'Roadside', l.local, { who: l.who, secondaryText: l.en });
    }
    for (const beat of ROUTE_BEATS) {
      if (beat.z > z - 10 && beat.z < z + 380) preloadVoiceLine(beat.who, beat.text);
    }
  }
  function warmVoicesAtStart(): void {
    if (isVoiceMuted()) return;
    preloadVoiceLine('Uncle Bayo', 'Go well from Lagos to Dakar. Fill on Badagry road; a man with no desk is not the border.');
    for (const l of UJU_BOOST_LINES.slice(0, 2)) preloadVoiceLine('Uju', l, { who: 'uju' });
    const first = lineAt(LAGOS_START_Z);
    preloadVoiceLine(first.who === 'uju' ? 'Uju' : first.who === 'chidima' ? 'Chidima' : 'Roadside', first.local, {
      who: first.who,
      secondaryText: first.en,
    });
  }

  // Adaptive resolution: if the frame rate stays under ~40 fps for 2 s, drop pixel ratio a step (floor 1x);
  // if it stays above ~57 fps for 6 s, step back up toward the cap.
  let govTime = 0;
  let govFrames = 0;
  let govSlow = 0;
  let govFast = 0;
  function governResolution(dt: number): void {
    govTime += dt;
    govFrames += 1;
    if (govTime < 1) return;
    const fps = govFrames / govTime;
    govTime = 0;
    govFrames = 0;
    govSlow = fps < 40 ? govSlow + 1 : 0;
    govFast = fps > 57 ? govFast + 1 : 0;
    let next = pixelRatio;
    if (govSlow >= 2 && pixelRatio > 1) next = Math.max(1, pixelRatio - 0.25);
    else if (govFast >= 6 && pixelRatio < maxPixelRatio) next = Math.min(maxPixelRatio, pixelRatio + 0.25);
    if (next !== pixelRatio) {
      pixelRatio = next;
      govSlow = 0;
      govFast = 0;
      renderer.setPixelRatio(pixelRatio);
      resize();
    }
  }

  function tick(dt: number): void {
    governResolution(dt);
    time += dt;
    flushPendingUjuLine();
    if (mode === 'drive') warmVoicesAhead(body.z);
    fuelSnooze = Math.max(0, fuelSnooze - dt);
    impactCooldown = Math.max(0, impactCooldown - dt);
    fatigueZeroCooldown = Math.max(0, fatigueZeroCooldown - dt);
    const input = controls.sample(dt);
    if (controls.pickerEdge() && !shot) {
      if (hud.isPickerOpen()) hud.closePadPicker();
      else hud.openPadPicker();
    }
    if (controls.hornEdge()) honk();
    if (controls.turboEdge() && mode === 'drive' && !paused) {
      turboOn = !turboOn;
      hud.setTurboVisual(turboOn || boostState.active);
      if (turboOn) {
        boostStartSound();
        triggerUjuTurboJoy();
      } else if (!boostState.active) {
        boostEndSound();
      }
      hud.pilotNotice(turboOn ? '⚡ Turbo Boost ON!' : '⚡ Turbo Boost OFF', 1400);
    }
    if (controls.hopEdge() && mode === 'drive' && !paused && !hud.isPickerOpen()) {
      triggerHop();
    }
    if (controls.uturnEdge() && mode === 'drive' && !paused && !hud.isPickerOpen()) {
      triggerUturn();
    }

    // Hop vertical arc physics
    if (hopY > 0 || hopVy !== 0) {
      hopVy -= 26 * dt;
      hopY += hopVy * dt;
      if (hopY <= 0) {
        hopY = 0;
        hopVy = 0;
      }
    }

    const semeNight = body.z >= NIGHT_Z && body.z < 1960;
    const bassamSunset =
      (modal === 'bassam' || (modal === 'photo' && photoSession?.returnTarget === 'bassam')) &&
      !!beachState?.sunsetEnabled;
    const sky = skyAt(semeNight ? 22 * 60 : bassamSunset ? 17.85 * 60 : state.minutes);
    tickWeather(dt);

    if (!shot && mode === 'drive' && !paused && !hud.isPickerOpen()) {
      if (reel) driveReel();
      else if (scripted) scriptPreview();
      else if (preview && hold) {
        body.speed = 0;
        previewSubs();
      } else if (preview) {
        const gas = body.z > 1748 ? -1 : 1;
        const steerFix = Math.max(-1, Math.min(1, -(1.75 - body.x) * 0.9));
        drive(dt, gas, steerFix, false, sky.night);
      } else {
        drive(dt, input.throttle, input.steer, input.reverseHeld, sky.night);
      }
    } else if (!shot && mode === 'cine') {
      playCinematic(dt, input.steer);
    } else if (!shot && mode === 'card' && modal === 'scenario' && autoDriveOn && !paused) {
      // Hands-free Auto-Drive safety: after 7.5 s of viewing the border & officers, automatically clear official stamp so the game NEVER freezes!
      if (performance.now() - cardOpenedAt > 7500) {
        pick('__quick_clear__');
      }
    } else if (!shot && mode === 'card' && modal === 'fuel' && autoDriveOn && !paused) {
      if (performance.now() - cardOpenedAt > 7500) {
        pick(state.fuel < TANK_LITRES - 5 ? 'fill' : 'leave');
      }
    }

    placeCar();
    const wantOutside =
      (modal === 'photo' && Boolean(photoSession)) ||
      modal === 'jamestown' ||
      modal === 'ouaga' ||
      modal === 'bassam' ||
      (modal === 'festival' && (!iceState || iceState.phase !== 'done'));
    if (modal === 'photo' && photoSession) {
      chidima.setCrewScenePose(CAMERA_ANGLES[photoSession.angle].pose, photoSession.landmarkSide, true, time);
    } else if (modal === 'jamestown' || modal === 'ouaga' || modal === 'bassam') {
      const poseKind =
        modal === 'bassam'
          ? beachState?.horsesRidden
            ? 'horses'
            : beachState?.mealEnjoyed
              ? 'dining'
              : 'beach'
          : 'landmark-pair';
      chidima.setCrewScenePose(poseKind, modal === 'ouaga' ? -1 : 1, false, time);
    } else if (wantOutside || lastCrewOutsideMode) {
      chidima.setCrewOutside(
        wantOutside,
        !!rpsMatch?.winner && rpsMatch.winner === 'player',
        time,
      );
    }
    if (!wantOutside && (lastCrewOutsideMode || lastAppliedDriverId !== state.crew.driverId)) {
      chidima.setDriver(state.crew.driverId);
      lastAppliedDriverId = state.crew.driverId;
    }
    lastCrewOutsideMode = wantOutside;
    state.countryId = legAt(body.z);
    const activeTrackLabel = setMusicZone(body.z, sky.night);
    chidima.setSteer(mode === 'drive' ? visualSteer : shot === 'front34' || shot === 'front' ? -0.32 : 0);
    chidima.setRoll(body.speed, dt);
    chidima.updateWave(dt);
    chidima.setLamps(sky.night, (input.throttle < -0.2 || input.reverseHeld) && mode === 'drive');
    paintSky(applyWeatherToSky(sky, weatherLook), dt);
    if (scripted && celebrated) {
      sun.intensity = 1.25;
      hemi.intensity = 0.85;
    }
    const focusZ = qaCam ? Math.max(body.z, qaCam.z, qaCam.tz) : body.z;
    world.update(time, focusZ, activeViewDistance);
    cullWorldByZ(focusZ);
    adWorld?.update(time, sky.night, camera, dt);
    const carWorldPos = routePose(body.z, body.x, 0);
    const wavingNear = hasWavingPeopleNear(world.people, carWorldPos.x, carWorldPos.z);
    if (!shot && mode === 'drive' && !paused && !hud.isPickerOpen()) {
      const boostStep = stepTurboBoost(boostState, dt);
      if (boostStep.justExpired) {
        boostEndSound();
        hud.setTurboVisual(turboOn);
      }

      const gained = updateBonusCoins(coins, body.z, body.x, hopY, time, dt);
      if (gained.total > 0) {
        coinSound();
        festival.coins += gained.total;
        wallet.earn(ROAD_COIN_REWARD * gained.total);
        festival.pinkCoins += gained.cancer;
        festival.blueCoins += gained.autism;
        if (gained.cancer > 0) raised.cancer += 12 * gained.cancer;
        if (gained.autism > 0) raised.autism += 12 * gained.autism;
        state.campaign = Math.min(1_000_000, state.campaign + 12 * gained.total);
        grantBonus(FESTIVAL_POINTS.roadCoin * gained.total, 0);
        const parts: string[] = [];
        if (gained.cancer > 0) parts.push(`💗 +${gained.cancer} Cancer ($${12 * gained.cancer} SAMPLE)`);
        if (gained.autism > 0) parts.push(`💙 +${gained.autism} Autism ($${12 * gained.autism} SAMPLE)`);
        hud.pilotNotice(parts.join(' · '), 1800);
      }

      const pickedBoosts = updateBoostCollectibles(boosters, body.z, body.x, hopY, time, dt);
      if (pickedBoosts > 0) {
        activateTurboBoost(boostState);
        boostStartSound();
        hud.setTurboVisual(true);
        if (input.throttle >= 0 && !input.reverseHeld && Math.cos(body.heading) >= 0) {
          body.speed = Math.min(PLAYER_TOP_SPEED * 1.48, Math.max(body.speed + 5.5, 18));
        }
        triggerUjuTurboJoy();
      }
    }
    const anyTurboActive = !shot && mode === 'drive' && !paused && !hud.isPickerOpen() && (boostState.active || turboOn);
    setExhaustRumble(anyTurboActive, Math.abs(body.speed) / 46);
    const boostTarget = anyTurboActive ? 1 : 0;
    boostVisualPower += (boostTarget - boostVisualPower) * Math.min(1, 8 * dt);
    chidima.setBoostVisual(boostTarget > 0 ? Math.max(0.35, boostVisualPower) : 0, time);
    if (!shot) hud.setBoostMeter(mode === 'drive' ? boostState.remaining : 0, BOOST_DURATION_SEC);
    hud.setWaveVisible(!shot && mode === 'drive' && !paused && !hud.isPickerOpen() && wavingNear);
    if (shot === 'night' && !nightDressed) dressNightShot();
    updateTraffic(traffic, body.z, dt, mode !== 'drive' || hold || hud.isPickerOpen(), body.x, body.speed);
    aimCamera(dt, sky.night);

    const uiModalOpen = hud.isPickerOpen() || hud.isMenuOpen();
    stage.classList.toggle('playing', mode !== 'title');
    stage.classList.toggle('modal', mode !== 'drive' || uiModalOpen);
    controls.setPaused(mode !== 'drive' || uiModalOpen);

    if (!shot) {
      const activeDriver = driverOf(state.crew);
      hud.setStats(state, Math.abs(body.speed) * 3.6, whereLabel());
      hud.setCharity(raised.cancer, raised.autism, CHARITY_GOAL.cancer, CHARITY_GOAL.autism);
      hud.setMusicTrackLabel(activeTrackLabel);
      hud.setCoins(festival.coins, festival.awarenessPoints, false, festival.pinkCoins, festival.blueCoins);
      hud.setVitals(trip.morale, trip.stamina, activeDriver.fatigue, trip.stomach);
      hud.drawMap(body.z, DAKAR_Z, FUEL_Z, body.heading);
      const compass =
        mode === 'drive' && !uiModalOpen
          ? {
              label: `${whereLabel().toUpperCase()} · ${Math.max(0, Math.round((DAKAR_Z - body.z) / 100) / 10)} km to Dakar`,
              angle: Math.cos(body.heading) >= 0 ? body.heading * 0.6 : Math.PI + body.heading * 0.6,
            }
          : null;
      hud.drawCircleOverlay(controls.circleOverlay(), compass);
      tickFan();
    }
    weatherFx.update({
      look: weatherLook,
      wet: weather.wet,
      camera,
      time,
      dt,
      night: sky.night,
      pixelRatio,
      maxPixelRatio,
      flash: lightningFlash,
    });
    renderer.render(scene, camera);
  }

  function tickWeather(dt: number): void {
    const driving = !shot && mode === 'drive' && !paused && !hud.isPickerOpen();
    const forced: WeatherKind | null = devWeather ?? (weatherAuto ? null : 'clear');
    const before = weather.to;
    // The automatic clock only runs while actually driving, so a Continue resumes the same sky.
    const step = advanceWeather(weather, driving || forced ? dt : 0, regionForCountry(legAt(body.z)), forced);
    weatherLook = currentLook(weather);
    weatherGrip = gripFor(weatherLook, weather.wet);
    const dominant = blendT(weather) >= 0.5 ? weather.to : weather.from;
    weatherHud.setWeather(dominant);
    if (step.changed && weather.to !== before && driving) {
      const l = WEATHER_LABEL[weather.to];
      hud.pilotNotice(`${l.icon} ${l.toast}`, 2800);
    }
    if (devMode) {
      weatherHud.setDevInfo(
        `${weather.from}→${weather.to} ${Math.round(blendT(weather) * 100)}% · seg ${weather.index} ${Math.round(weather.elapsed)}/${weather.segLen}s · wet ${weather.wet.toFixed(2)} · grip ${weatherGrip.toFixed(2)} · drops ${weatherFx.drawnDrops()}`,
      );
    }

    // Lightning: random strikes while a storm is (mostly) in; thunder follows by distance.
    // Clamp so even a slow (low-fps) frame still shows the flash.
    lightningAge += Math.min(dt, 0.05);
    if (weatherLook.lightning > 0.55 && !paused) {
      nextStrikeIn -= dt;
      if (nextStrikeIn <= 0) {
        nextStrikeIn = 5 + Math.random() * 11;
        lightningAge = 0;
        const distance = Math.random();
        pendingThunder.push({ at: time + 0.4 + distance * 2.6, distance });
      }
    } else if (nextStrikeIn < 3) {
      nextStrikeIn = 3 + Math.random() * 4;
    }
    // Double-flicker envelope (~0.45 s)
    const a = lightningAge;
    lightningFlash =
      a < 0.08 ? 1 : a < 0.16 ? 0.25 : a < 0.24 ? 0.75 : a < 0.6 ? Math.max(0, 0.75 * (1 - (a - 0.24) / 0.36)) : 0;
    for (let i = pendingThunder.length - 1; i >= 0; i--) {
      if (time >= pendingThunder[i].at) {
        thunderSound(pendingThunder[i].distance);
        pendingThunder.splice(i, 1);
      }
    }
    // No ambience on the title screen (the AudioContext only starts after the Start tap).
    updateRainAmbience(mode === 'title' ? 0 : weatherLook.rain, paused || mode !== 'drive', dt);
  }

  function stepThreePointTurn(dt: number): void {
    if (!uturn) return;
    const isRev = uturn.leg % 2 === 1;
    const uSpeed = isRev ? -6.8 : 8.4;
    body.speed = uSpeed;
    visualSteer = isRev ? -0.95 : 0.95;

    const dYaw = Math.min(1.7 * dt, Math.PI - uturn.turned);
    body.heading = wrapAngle(body.heading - dYaw);
    uturn.turned += dYaw;

    const nx = body.x + Math.sin(body.heading) * uSpeed * dt;
    const nz = body.z + Math.cos(body.heading) * uSpeed * dt;
    const blocked = hitsWorld(nx, nz) || hitsTraffic(nx, nz, traffic);
    if (!blocked) {
      body.x = nx;
      body.z = nz;
    }

    const nearEdge = Math.abs(body.x) > 5.5;
    const legAngleDone = (uturn.leg === 0 && uturn.turned > 1.12) || (uturn.leg === 1 && uturn.turned > 2.24);
    if ((blocked || nearEdge || legAngleDone) && uturn.leg < 2) {
      uturn.leg += 1;
    }
    if (uturn.turned >= Math.PI - 0.015) {
      body.heading = uturn.targetHeading;
      body.speed = 0;
      visualSteer = 0;
      uturn = null;
      hud.pilotNotice('✓ Turn complete!', 1100);
    }
  }

  function computeAutoDriveAssist(manualSteer: number): { throttle: number; steer: number; maxSpeedCap?: number } {
    const facingDir: 1 | -1 = Math.cos(body.heading) >= 0 ? 1 : -1;
    const lanes = facingDir === 1 ? LANES.outbound : LANES.inbound;

    if (Math.abs(manualSteer) >= 0.035) {
      lastManualSteerAt = time;
      userLaneX = Math.max(-7.4, Math.min(7.4, body.x));
    }

    // Adaptive Cruise Radar: detect any vehicle ahead in our current lateral path (up to 68m ahead!)
    let closestAheadGap = Infinity;
    let closestAheadCar: TrafficCar | null = null;
    for (const c of traffic) {
      const dz = (c.z - body.z) * facingDir;
      if (dz > -1.5 && dz < 68 && Math.abs(c.x - body.x) < c.width * 0.5 + 1.48) {
        if (dz < closestAheadGap) {
          closestAheadGap = dz;
          closestAheadCar = c;
        }
      }
    }

    const isLaneClear = (lx: number): boolean =>
      !traffic.some((c) => {
        const dz = (c.z - body.z) * facingDir;
        return Math.abs(c.x - lx) < c.width * 0.5 + 1.55 && dz > -10 && dz < 68;
      });

    let laneTarget = userLaneX !== null ? userLaneX : lanes[0];

    // If a slower car is ahead in our path, smoothly glide into an open lane early so we NEVER hit its bumper!
    if (closestAheadCar && closestAheadGap < 62 && Math.abs(manualSteer) < 0.035) {
      if (isLaneClear(lanes[1])) {
        laneTarget = lanes[1];
        userLaneX = lanes[1];
      } else if (isLaneClear(lanes[0])) {
        laneTarget = lanes[0];
        userLaneX = lanes[0];
      }
    }

    // Keep gently inside the asphalt white lines if drifted onto shoulder
    if (Math.abs(body.x) > 7.4 && Math.abs(manualSteer) < 0.035) {
      laneTarget = Math.sign(body.x) * 6.15;
      userLaneX = laneTarget;
    }

    let throttle = 0.85;
    let maxSpeedCap: number | undefined;

    // Active Speed-Matching & Smooth Braking behind any car still in front of us!
    if (closestAheadCar && closestAheadGap < 46) {
      const leadSpeed = closestAheadCar.dir === facingDir ? closestAheadCar.speed : 0;
      const safeSpeed =
        closestAheadGap <= 12
          ? Math.max(0, leadSpeed - 2.5)
          : Math.max(0, leadSpeed + (closestAheadGap - 15) * 0.42);
      maxSpeedCap = safeSpeed;
      if (body.speed > safeSpeed + 1.2 || closestAheadGap < 15) {
        throttle = -0.92;
      } else if (body.speed > safeSpeed - 0.5) {
        throttle = 0.12;
      } else {
        throttle = 0.45;
      }
    }

    // Ease down smoothly approaching closed Seme border plaza
    if (!passed.has('seme') && facingDir === 1 && body.z > SEME_Z - 36 && body.z < SEME_Z) {
      throttle = Math.min(throttle, 0.38);
    }

    if (Math.abs(manualSteer) >= 0.035) {
      return { throttle, steer: manualSteer, maxSpeedCap };
    }

    // Trotro Driver feel: if no obstacle forces a lane change and we're inside our chosen lane, let physics self-align straight (steer = 0)!
    const needLaneShift = Math.abs(laneTarget - body.x) > 0.35 && time - lastManualSteerAt > 0.65;
    if (!needLaneShift && !(closestAheadCar && closestAheadGap < 62)) {
      return { throttle, steer: 0, maxSpeedCap };
    }

    const baseHeading = facingDir === 1 ? 0 : Math.PI;
    const latErr = (laneTarget - body.x) * facingDir;
    const desiredHeading = wrapAngle(baseHeading + Math.max(-0.3, Math.min(0.3, latErr * 0.14)));
    const headingErr = wrapAngle(desiredHeading - body.heading);
    const autoSteer = Math.max(-0.78, Math.min(0.78, -headingErr * 2.2));
    return { throttle, steer: autoSteer, maxSpeedCap };
  }

  function drive(dt: number, rawThrottle: number, rawSteer: number, reverseHeld: boolean, night: number): void {
    if (uturn && !preview) {
      stepThreePointTurn(dt);
      return;
    }

    if (reverseHeld) lastReverseAt = time;

    let throttle = rawThrottle;
    let steerInput = rawSteer;
    let cruiseSpeedCap: number | undefined;

    if (!preview && autoDriveOn && !reverseHeld && rawThrottle >= 0 && time - lastReverseAt > 2.2) {
      const assist = computeAutoDriveAssist(rawSteer);
      throttle = rawThrottle > 0 ? Math.max(rawThrottle, assist.throttle) : assist.throttle;
      steerInput = assist.steer;
      cruiseSpeedCap = assist.maxSpeedCap;
    }
    visualSteer = steerInput;

    const thirsty = state.fuel <= 0.05;
    const throttleLive = thirsty && throttle > 0 ? 0 : throttle;
    const offRoad = body.z > 20 && !onAsphalt(body.x, body.z, 0.4);
    const activeProfile = profileOf(state.crew.driverId);
    const activeBefore = driverOf(state.crew);

    // Cushion behind same-lane traffic before collision so Auto-Drive never rear-ends cars!
    if (!preview && hopY <= 0.5 && body.speed > 0) {
      const facingDir: 1 | -1 = Math.cos(body.heading) >= 0 ? 1 : -1;
      for (const c of traffic) {
        const gap = (c.z - body.z) * facingDir;
        const minSafe = c.length * 0.5 + 4.4;
        if (gap > 0 && gap < minSafe + 4.5 && Math.abs(c.x - body.x) < c.width * 0.5 + 1.18) {
          const match = c.dir === facingDir ? Math.max(0, c.speed - 0.8) : 0;
          if (autoDriveOn || gap < minSafe + 1.2) {
            body.speed = Math.min(body.speed, gap <= minSafe ? match : match + (gap - minSafe) * 1.4);
          }
        }
      }
    }

    const { speedMult, accelMult } = computeBoostMultipliers(boostState, turboOn, preview);
    const baseMax = (preview ? 34 : PLAYER_TOP_SPEED) * speedMult;
    const env = {
      maxForward: cruiseSpeedCap !== undefined ? Math.max(2, Math.min(baseMax, cruiseSpeedCap)) : baseMax,
      offRoad,
      blocked: (x: number, z: number) => hitsWorld(x, z) || (!preview && hitsTraffic(x, z, traffic)),
      profile: preview
        ? undefined
        : accelMult !== 1
          ? { ...activeProfile, acceleration: activeProfile.acceleration * accelMult }
          : activeProfile,
      fatigue: preview ? 100 : activeBefore.fatigue,
      clockSec: time,
      roadAlign: !preview,
      releaseStop: !preview && !autoDriveOn && hopY <= 0.02 && (driveMode === 'release-stop' || driveMode === 'hold'),
      grip: preview ? 1 : weatherGrip,
    };
    // Sub-step at high speed so the faster ML350 (and Nitro Boost) never skips through a car or wall in one frame.
    const subSteps = Math.max(1, Math.min(6, Math.ceil((Math.abs(body.speed) * dt) / MAX_STEP_DISTANCE)));
    let step = stepDrive(body, { throttle: throttleLive, steer: steerInput }, env, dt / subSteps);
    body = step.body;
    for (let s = 1; s < subSteps; s++) {
      const next = stepDrive(body, { throttle: throttleLive, steer: steerInput }, env, dt / subSteps);
      body = next.body;
      if (next.impact) step = next;
    }

    // Keep Chidima cleanly on the highway & shoulder corridor (with extra pull-off room at fuel stations)
    const maxLat = nearFuel(body.x, body.z) || (body.z >= 10010 && body.z <= 10075) ? 14.8 : 10.6;
    if (body.z > 20 && Math.abs(body.x) > maxLat) {
      body.x = Math.sign(body.x) * maxLat;
      const targetH = Math.cos(body.heading) >= 0 ? 0 : Math.PI;
      body.heading += wrapAngle(targetH - body.heading) * Math.min(1, 5 * dt);
    }

    // Ride Danfo "Let go to stop" mode: firm clean stop when throttle is released
    if (!preview && driveMode === 'release-stop' && Math.abs(throttleLive) < 0.02 && hopY <= 0.02 && body.speed > 0) {
      body.speed = Math.max(0, body.speed - 11.5 * dt);
    }

    if (!thirsty) {
      const burnMul = preview ? 1 : activeProfile.fuelBurn;
      state.fuel = Math.max(0, state.fuel - fuelBurn(Math.abs(body.speed), Math.max(0, throttle), dt, burnMul));
    } else {
      body.speed *= 0.92;
    }

    if (!preview) {
      state.crew = stepCrewFatigue(state.crew, dt, { speed: body.speed, night, offRoad });
      const activeNow = driverOf(state.crew);
      const resting = passengerOf(state.crew);
      if (activeNow.fatigue > 25) fatigueWarned = false;
      if (activeNow.fatigue < 15 && !fatigueWarned) {
        fatigueWarned = true;
        hud.toast(
          profileOf(resting.id).name,
          'Your eyes are heavy. Pull onto the shoulder and hit Swap—let me take the wheel.',
          { label: '🛑 Stop & Swap Drivers', onClick: () => stopAndSwapDriversNow() },
        );
      }
      if (activeNow.fatigue <= 0.2 && Math.abs(body.speed) > 4 && fatigueZeroCooldown <= 0) {
        fatigueZeroCooldown = 14;
        state = hurt(state, 5);
        trip.morale = clampMeter(trip.morale - 4);
        hud.toast(
          'Micro-sleep scare',
          'A rumble-strip jolt wakes the cabin! Stop and swap drivers now.',
          { label: '🛑 Stop & Swap Drivers', onClick: () => stopAndSwapDriversNow() },
        );
      }
    }

    if (step.impact && impactCooldown <= 0 && Math.abs(body.speed) > 1) {
      const hitCost = Math.max(2, Math.round(7 * activeProfile.potholeDamage));
      state = hurt(state, hitCost);
      impactCooldown = 0.7;
      hud.toast('Chidima the car', 'That one hurt. The orange flank is not a bumper.');
    }

    // Advance journey clock steadily across multi-day West Africa road trip
    const clockAdvance = (Math.abs(body.speed) * dt) * 0.22;
    state.minutes += clockAdvance;
    while (state.minutes >= 24 * 60) {
      state.day += 1;
      state.minutes -= 24 * 60;
    }
    prevClockRaw = state.minutes;
    void prevClockRaw;

    state.countryId = legAt(body.z);

    if (preview) {
      state.minutes = clockFromProgress(Math.min(1, Math.max(0, body.z / BORDER_STOP_Z)));
      previewSubs();
      charityBeat();
      return;
    }

    speakBeats();

    const station = fuelStationNear(body.x, body.z);
    if (
      station &&
      (Math.abs(body.speed) < 6.5 || (autoDriveOn && state.fuel < 52)) &&
      fuelSnooze <= 0 &&
      modal === null
    ) {
      body.speed = 0;
      openFuel(station);
      return;
    }
    if (state.fuel <= 0.05 && Math.abs(body.speed) < 0.4 && !nearFuel(body.x, body.z) && modal === null) {
      openJerrycan();
      return;
    }
    if (!state.flags.vest && body.z > 900 && body.z < 990 && modal === null) {
      state.flags.vest = true;
      openScenario(roadEventById('lagos-vest'));
      return;
    }
    if (state.health <= 0 && !fixLatch && modal === null) {
      fixLatch = true;
      openScenario(roadEventById('roadside-fix'));
      return;
    }
    if (state.health > 20) fixLatch = false;
    if (modal !== null) return;

    const sub = lineAt(body.z);
    hud.showSub(sub.local, sub.en, sub.who);
    if (!debugWarpSession && body.z > 12 && body.z < DAKAR_Z - 25 && time - lastDriveAutosaveAt >= 6) {
      lastDriveAutosaveAt = time;
      persist();
    }
    if (offerMinorRoadsideGreeting()) return;
    if (offerFan()) return;
    if (offerBorderOrRouteEvent()) return;
    if (body.z >= DAKAR_Z) {
      body.z = DAKAR_Z;
      body.speed = 0;
      stopExhaustRumble();
      if (passed.has('dakar')) {
        mode = 'ended';
        openDakarSummaryCard();
      } else {
        arriveDakar();
      }
    }
  }

  function openFuel(station: FuelStationDef): void {
    activeStation = station;
    modal = 'fuel';
    mode = 'card';
    cardOpenedAt = performance.now();
    body.speed = 0;
    const cId = station.country;
    const full = quoteFuelInCountry(state.fuel, state.cash, TANK_LITRES, cId);
    const add100 = quoteFuelInCountry(state.fuel, state.cash, 100, cId);
    const add50 = quoteFuelInCountry(state.fuel, state.cash, 50, cId);
    const nextTown = nextTownAfter(body.z);
    const other = passengerOf(state.crew);
    const choices: CardModel['choices'] = [
      {
        id: 'fill',
        label: full.tankFull
          ? `Tank is full (${TANK_LITRES} litres)`
          : `⛽ Fill SUV to ${TANK_LITRES} litres · ${formatUsd(full.cost)} (+${full.litres.toFixed(0)} litres)`,
        hint: full.tankFull ? 'Ready for the highway' : `Easily reaches ${nextTown.name} and subsequent towns`,
        tone: 'go',
      },
    ];
    if (!full.tankFull && add100.litres >= 25 && Math.abs(add100.litres - full.litres) > 8) {
      choices.push({
        id: 'add-100',
        label: `Add ${add100.litres.toFixed(0)} litres · ${formatUsd(add100.cost)}`,
        tone: 'alt',
      });
    }
    if (!full.tankFull && add50.litres >= 10 && Math.abs(add50.litres - full.litres) > 6) {
      choices.push({
        id: 'top',
        label: `Add ${add50.litres.toFixed(0)} litres · ${formatUsd(add50.cost)} (reaches ${nextTown.name})`,
        tone: 'alt',
      });
    }
    choices.push(
      {
        id: 'swap-free',
        label: `Free swap to ${profileOf(other.id).name} (+15 rest)`,
        tone: 'alt',
      },
      { id: 'leave', label: 'Drive on ▶︎', tone: 'alt' },
    );
    showScenarioCard({
      kicker: `${formatDay(state.day)} · ${station.place} (${countryById(cId).name})`,
      title: station.canopy,
      speaker: 'Pump attendant',
      body: `${formatLocalFuel(cId)} (${formatUsd(full.pricePerLitre)}/litre). Expedition SUV tank holds <b>${state.fuel.toFixed(0)} / ${TANK_LITRES} litres</b>. Next town: <b>${nextTown.name}</b> (~${nextTown.estLitres} litres needed). Filling to ${TANK_LITRES} litres carries you well past ${nextTown.name}!`,
      sceneVisual: {
        theme: 'fuel',
        landmark: `${station.place} · 200 litres Expedition Pump`,
        characterName: 'Pump attendant',
        characterRole: 'Station Marshal',
      },
      choices,
    });
  }

  function openJerrycan(): void {
    modal = 'jerrycan';
    mode = 'card';
    cardOpenedAt = performance.now();
    const cId = state.countryId;
    const nextTown = nextTownAfter(body.z);
    const full = quoteFuelInCountry(state.fuel, state.cash, TANK_LITRES, cId);
    const can = quoteFuelInCountry(state.fuel, state.cash, Math.max(60, nextTown.estLitres + 20), cId);
    const choices: CardModel['choices'] = [];
    if (full.litres >= 20) {
      choices.push({
        id: 'fill-can',
        label: `⛽ Fill SUV to ${Math.round(state.fuel + full.litres)} litres via fuel bowser · ${formatUsd(full.cost)}`,
        hint: `Full range well past ${nextTown.name}`,
        tone: 'go',
      });
    }
    if (can.litres >= 10) {
      choices.push({
        id: 'can',
        label: `Buy ${can.litres.toFixed(0)} litres jerrycans · ${formatUsd(can.cost)} (reaches ${nextTown.name})`,
        tone: full.litres >= 20 ? 'alt' : 'go',
      });
    } else {
      choices.push({
        id: 'gift',
        label: `Passing convoy shares 45 litres emergency reserve (reaches ${nextTown.name})`,
        tone: 'go',
      });
    }
    showScenarioCard({
      kicker: `Out of petrol · ${countryById(cId).name}`,
      title: 'The gauge is empty',
      speaker: 'Roadside fuel assist',
      body: `Chidima the car rolls onto the shoulder. Next town ahead is ${nextTown.name} (~${nextTown.estLitres} litres needed). Top up to ${TANK_LITRES} litres or grab jerrycans to keep rolling.`,
      choices,
    });
  }

  function openScenario(next: ScenarioDef, keepClock = false, trigger: RouteTrigger | null = null): void {
    scenario = next;
    activeTrigger = trigger;
    if (next.id === BORDER_ID) passed.add('seme');
    if (trigger) passed.add(trigger.id);
    cardOpenedAt = performance.now();
    run = startRun(next, { cash: state.cash, minutes: state.minutes, contacts: state.contacts }, { keepClock });
    state.minutes = run.minutes;
    state.cash = run.cash;
    modal = 'scenario';
    mode = 'card';
    body.speed = 0;
    if (next.id === BORDER_ID) {
      for (let i = 0; i < 8; i++) world.setWindow(i, i === 0 ? 'now' : 'idle');
    }
    presentStation();
  }

  function presentStation(): void {
    if (!scenario || !run) return;
    cardOpenedAt = performance.now();
    const station = currentStation(scenario, run);
    if (!station) return;
    const half = run.cashAtStart * 0.5;
    const choices: CardModel['choices'] = [];
    if (scenario.stations.length > 1) {
      choices.push({
        id: '__quick_clear__',
        label: '🛂 Clear all official desks with receipts & roll on ▶︎',
        hint: 'Fast official stamp (or press Enter)',
        tone: 'go',
      });
    }
    for (const [index, choice] of station.choices.entries()) {
      choices.push({
        id: choice.id,
        label: choice.label,
        hint: choice.hint,
        tone:
          index === 0 && choice.intent !== 'official' && choice.intent !== 'win'
            ? 'warn'
            : choice.intent === 'official' || choice.intent === 'win'
              ? 'go'
              : 'alt',
      });
    }
    if (run.station === 0 && (scenario.kind === 'border' || scenario.kind === 'checkpoint')) {
      const other = passengerOf(state.crew);
      choices.push({
        id: '__free_swap__',
        label: `Free seat swap to ${profileOf(other.id).name} while queued (+15 rest)`,
        tone: 'alt',
      });
    }
    const sceneTheme =
      scenario.countryId === 'burkina'
        ? 'heroes'
        : scenario.countryId === 'liberia'
          ? 'monrovia'
          : scenario.countryId === 'benin'
            ? 'murals'
            : scenario.countryId === 'togo'
              ? 'beach'
              : scenario.countryId === 'senegal'
                ? 'corniche'
                : 'border';
    showScenarioCard({
      kicker:
        scenario.kind === 'border' && scenario.stations.length > 1
          ? `${countryById(scenario.countryId).name} · Window ${run.station + 1} of ${scenario.stations.length}`
          : `${countryById(scenario.countryId).name} · ${scenario.title}`,
      title: station.title,
      speaker: station.speaker,
      clock: formatClock(run.minutes),
      cash: scenario.id === BORDER_ID ? `${formatUsd(run.cash)} · half is ${formatUsd(half)}` : formatUsd(run.cash),
      body: station.body,
      sceneVisual: {
        theme: sceneTheme,
        landmark: `${countryById(scenario.countryId).name} · ${scenario.title}`,
      },
      choices,
    });
  }

  function pick(id: string): void {
    if (id === 'visit-ouaga') {
      state.countryId = 'burkina';
      openOuagaWheelHub();
      return;
    }
    if (id === 'visit-jamestown') {
      state.countryId = 'ghana';
      openJamestownHub();
      return;
    }
    if (id === 'visit-bassam') {
      state.countryId = 'cote';
      openBassamBeachHub();
      return;
    }
    if (id === 'visit-monrovia') {
      state.countryId = 'liberia';
      openMonroviaFestival();
      return;
    }
    if (id === 'close-journey') {
      hud.hideCard();
      if (mode === 'card' && modal === 'journey') {
        mode = 'title';
        modal = null;
      }
      return;
    }
    if (id === '__quick_clear__' && scenario && run) {
      const before = run.effects.length;
      if (scenario.stations.length === 1) {
        const station = currentStation(scenario, run);
        const best =
          station?.choices.find(
            (c) =>
              (c.intent === 'official' || c.intent === 'win') &&
              (!c.requiresContacts || run!.contacts >= c.requiresContacts),
          ) ?? station?.choices[0];
        if (best) return pickScenario(best.id);
      }
      const completed = playUntilDone(
        scenario,
        { cash: state.cash, minutes: state.minutes, contacts: Math.max(1, state.contacts) },
        (cs) =>
          cs.find(
            (c) =>
              (c.intent === 'official' || c.intent === 'win') &&
              (!c.requiresContacts || Math.max(1, state.contacts) >= c.requiresContacts),
          ) ?? cs[0],
      );
      run = completed;
      state.cash = Math.max(20, run.cash);
      state.minutes = run.minutes;
      state.contacts = run.contacts;
      while (state.minutes >= 24 * 60) {
        state.day += 1;
        state.minutes -= 24 * 60;
      }
      for (const fx of run.effects.slice(before)) applyEffects(fx);
      if (scenario.id === BORDER_ID) paintBorder(run);
      applyEffects(outcomeEffects(scenario, run.status));
      finishScenario();
      return;
    }
    if (id === '__free_swap__') {
      const res = applySwap(state.crew, 'border');
      state.crew = res.crew;
      chidima.setDriver(state.crew.driverId);
      hud.toast(res.speaker, res.line);
      presentStation();
      return;
    }
    if (modal === 'photo') return pickPhoto(id);
    if (modal === 'jamestown') return pickJamestown(id);
    if (modal === 'ouaga') return pickOuaga(id);
    if (modal === 'bassam') return pickBassam(id);
    if (modal === 'festival') return pickFestival(id);
    if (modal === 'album') return pickAlbum(id);
    if (modal === 'trip') return pickTrip(id);
    if (modal === 'fuel') return pickFuel(id);
    if (modal === 'jerrycan') return pickCan(id);
    if (modal === 'fail') return pickFail(id);
    if (modal === 'scenario' && scenario && run) return pickScenario(id);
  }

  function pickFuel(id: string): void {
    const cId: CountryId = activeStation?.country ?? state.countryId;
    if (id === 'swap-free') {
      const res = applySwap(state.crew, 'fuel');
      state.crew = res.crew;
      chidima.setDriver(state.crew.driverId);
      hud.toast(res.speaker, res.line);
      if (activeStation) openFuel(activeStation);
      return;
    }
    if (id === 'fill' || id === 'add-100' || id === 'top') {
      const wanted = id === 'fill' ? TANK_LITRES : id === 'add-100' ? 100 : 50;
      const quote = quoteFuelInCountry(state.fuel, state.cash, wanted, cId);
      if (quote.litres > 0) {
        replaceState(state, applyFuel(state, quote));
        hud.toast(
          'Pump attendant',
          `Pumped ${quote.litres.toFixed(0)} litres (now ${state.fuel.toFixed(0)}/${TANK_LITRES} litres) · ${formatUsd(quote.cost)} from the purse.`,
        );
      }
    }
    activeStation = null;
    fuelSnooze = 8;
    closeModal();
    body.speed = Math.max(body.speed, 9);
  }

  function pickCan(id: string): void {
    const nextTown = nextTownAfter(body.z);
    if (id === 'fill-can') {
      const quote = quoteFuelInCountry(state.fuel, state.cash, TANK_LITRES, state.countryId);
      replaceState(state, applyFuel(state, quote));
    } else if (id === 'can') {
      const quote = quoteFuelInCountry(state.fuel, state.cash, Math.max(60, nextTown.estLitres + 20), state.countryId);
      replaceState(state, applyFuel(state, quote));
    } else {
      state.fuel = Math.min(TANK_LITRES, state.fuel + Math.max(45, nextTown.estLitres + 15));
    }
    fuelSnooze = 8;
    closeModal();
    body.speed = 9;
    hud.toast('The road', `Tank at ${state.fuel.toFixed(0)}/${TANK_LITRES} litres — rolling onward to ${nextTown.name}!`);
  }

  function pickScenario(id: string): void {
    if (!scenario || !run) return;
    const before = run.effects.length;
    run = choose(scenario, run, id);
    state.cash = run.cash;
    state.minutes = run.minutes;
    state.contacts = run.contacts;
    while (state.minutes >= 24 * 60) {
      state.day += 1;
      state.minutes -= 24 * 60;
    }
    for (const fx of run.effects.slice(before)) applyEffects(fx);
    if (scenario.id === BORDER_ID) paintBorder(run);
    if (run.status === 'active') {
      presentStation();
      return;
    }
    applyEffects(outcomeEffects(scenario, run.status));
    finishScenario();
  }

  function finishScenario(): void {
    if (!scenario || !run) return;
    const trig = activeTrigger;
    if (scenario.id !== BORDER_ID) {
      const copy = outcomeCopy(scenario, run.status);
      const title = scenario.title;
      if (trig) {
        passed.add(trig.id);
        body.z = Math.max(body.z + 10, trig.nextZ ?? trig.z + 12);
        if (trig.nextCountry) state.countryId = trig.nextCountry;
        if (trig.forcedSwap) {
          const forced = applyForcedSwap(state.crew, trig.forcedSwap);
          if (forced) {
            state.crew = forced.crew;
            chidima.setDriver(state.crew.driverId);
            hud.toast(forced.speaker, forced.line);
          }
        }
      } else {
        body.z += 8;
      }
      activeTrigger = null;
      closeModal();
      body.speed = 11;
      hud.toast(title, copy);
      persist();
      return;
    }

    if (run.status === 'win') {
      cineKind = 'win';
      startCine(outcomeCopy(scenario, 'win'));
      return;
    }
    if (run.status === 'scraped') {
      cineKind = 'scraped';
      startCine(outcomeCopy(scenario, 'scraped'));
      return;
    }
    state.crew = overnightRest(state.crew);
    modal = 'fail';
    mode = 'card';
    const canRetry = run.cash >= run.cashAtStart * 0.5 - 1e-6;
    const choices: CardModel['choices'] = [];
    if (canRetry) {
      choices.push({ id: 'retry', label: 'The desks open again at 5 PM. Take them clean.', tone: 'go' });
    }
    choices.push({
      id: 'roll',
      label: 'Roll into Benin and continue west toward Dakar',
      tone: canRetry ? 'alt' : 'warn',
    });
    showScenarioCard({
      kicker: `${formatDay(state.day)} · the barrier is down`,
      title: run.status === 'fail-time' ? 'Midnight on the line' : 'The purse took a hit',
      body: outcomeCopy(scenario, run.status),
      clock: formatClock(state.minutes),
      cash: formatUsd(state.cash),
      choices,
    });
    persist();
  }

  function pickFail(id: string): void {
    if (!scenario || !run) return;
    if (id === 'roll') {
      cineKind = 'quiet';
      startCine('You roll into Benin with the night behind you. Ten West African borders still lie ahead to Dakar.');
      return;
    }
    openScenario(scenarioById(BORDER_ID), false);
  }

  function startCine(text: string): void {
    passed.add('seme');
    modal = null;
    mode = 'cine';
    cineT = 0;
    state.countryId = 'benin';
    world.setBarrierOpen(true);
    hud.hideCard();
    hud.showCaption(text);
  }

  function playCinematic(dt: number, steerIn = 0): void {
    cineT += dt;
    body.speed = Math.min(13, Math.max(9, body.speed + 12 * dt));
    body.heading += (-steerIn * 0.8 - body.heading * 1.5) * dt;
    body.z += Math.cos(body.heading) * body.speed * dt;
    body.x += Math.sin(body.heading) * body.speed * dt;
    if (body.z > 1824 || cineT > 1.8) {
      body.z = Math.max(body.z, 1826);
      body.speed = 12;
      mode = 'drive';
      modal = null;
      scenario = null;
      run = null;
      hud.hideCaption();
      hud.toast(
        cineKind === 'win' ? 'Benin · Clean crossing' : 'Benin · Barrier open!',
        'Customs barrier lifted! Rolling past Welcome to Benin toward Cotonou, Lomé, Accra, and Dakar!',
      );
      persist();
    }
  }

  function showScenarioCard(card: CardModel): void {
    if (
      card.choices.some(
        (choice) => choice.id === 'replay' || choice.id === 'share-dakar' || choice.id === 'dakar-album',
      )
    ) {
      hud.onChoice = (id) => {
        if (id === 'share-dakar') {
          const url = captureShare();
          hud.showShare(url);
          return;
        }
        if (id === 'dakar-album') {
          hud.hideShare();
          hud.onChoice = (c) => pick(c);
          openAlbumAndLeaderboard('dakar');
          return;
        }
        if (id === 'replay') {
          hud.onChoice = (c) => pick(c);
          hud.hideShare();
          hud.hideCard();
          mode = 'title';
          modal = null;
          restartTrip();
          return;
        }
        hud.onChoice = (c) => pick(c);
        pick(id);
      };
    }
    hud.showCard(card);
  }

  function closeModal(): void {
    modal = null;
    scenario = null;
    run = null;
    if (mode === 'card') mode = 'drive';
    hud.hideCard();
    persist();
  }

  function applyEffects(fx: Effects): void {
    if (fx.health != null) state.health = clampHealth(fx.health);
    if (fx.healthDelta) state.health = clampHealth(state.health + fx.healthDelta);
    if (fx.fuelDelta) state.fuel = Math.min(TANK_LITRES, Math.max(0, state.fuel + fx.fuelDelta));
    if (fx.campaignDelta) state.campaign = Math.min(1_000_000, state.campaign + fx.campaignDelta);
    if (fx.dayDelta) state.day += fx.dayDelta;
    if (fx.contactsDelta) state.contacts += fx.contactsDelta;
    if (fx.skill && !state.skills.includes(fx.skill)) state.skills.push(fx.skill);
    if (fx.priceCheck) state.flags.priceCheck = true;
    if (fx.donorName) {
      if (!state.donorNames.includes(fx.donorName)) state.donorNames.push(fx.donorName);
      chidima.addDonor(fx.donorName);
    }
    if (fx.country) state.countryId = fx.country;
  }

  function paintBorder(current: RunState): void {
    for (let i = 0; i < 8; i++) {
      if (i < current.log.length) world.setWindow(i, current.log[i] === 'official' ? 'clean' : 'paid');
      else if (i === current.station && current.status === 'active') world.setWindow(i, 'now');
      else world.setWindow(i, 'idle');
    }
  }

  function canUseStoreItem(item: StoreItem): { ok: boolean; reason?: string } {
    if (item.kind === 'fuel') {
      if (mode === 'title') return { ok: false, reason: 'Start the trip first, then top up the tank.' };
      if (state.fuel >= TANK_LITRES - 2) return { ok: false, reason: 'The tank is already full.' };
    }
    if (item.kind === 'boost' && mode !== 'drive') return { ok: false, reason: 'Nitro works while you are driving.' };
    return { ok: true };
  }

  function useStoreItem(item: StoreItem): void {
    if (item.kind === 'paint') {
      chidima.setPaint(item.hex ?? null);
      return;
    }
    if (item.kind === 'fuel') {
      state.fuel = Math.min(TANK_LITRES, state.fuel + 60);
      return;
    }
    if (item.kind === 'boost') {
      // Same path as a roadside Nitro pickup, so Uju's cheer and the boost sound play as usual.
      activateTurboBoost(boostState);
      boostStartSound();
      hud.setTurboVisual(true);
      triggerUjuTurboJoy();
    }
  }

  function mountFundraisingHud(): void {
    const coinSvg = '<svg class="fx-coin" width="18" height="18" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#facc15" stroke="#92400e" stroke-width="3"/><text x="20" y="26.5" text-anchor="middle" font-size="17" font-weight="900" fill="#92400e" font-family="system-ui,sans-serif">C</text></svg>';
    const meters = root.querySelector('.meters');
    if (meters) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'pill-btn coin-pill';
      pill.id = 'btn-coins';
      pill.setAttribute('aria-label', 'Open the coin store');
      const paint = () => (pill.innerHTML = `${coinSvg}<span id="coin-balance">${wallet.data.balance.toLocaleString('en-US')}</span>`);
      paint();
      wallet.onChange(paint);
      pill.addEventListener('click', () => coinStore.open());
      const fuelBtn = meters.querySelector('#m-fuel');
      if (fuelBtn) fuelBtn.after(pill);
      else meters.appendChild(pill);
    }
    const title = root.querySelector('#title');
    if (title) {
      const extra = document.createElement('div');
      extra.className = 'title-extra';
      extra.innerHTML = `<button type="button" class="coin" id="btn-title-store">${coinSvg} Coin Store</button><button type="button" id="btn-title-credits">Credits &amp; About</button><a href="/advertise" target="_blank" rel="noopener">Advertise</a><a href="/impact" target="_blank" rel="noopener">Impact</a>`;
      // Licence credits on the title card (the full list is under Credits & About).
      const creditLine = [...title.querySelectorAll('p.lede')].find((el) => /Merc_TV/.test(el.textContent ?? ''));
      if (creditLine) creditLine.textContent = `3D SUV based on W166 2011–2015 by Merc_TV (CC BY 4.0), badges removed. ${MUSIC_CREDIT_LINE} · Kaino (CC0).`;
      title.append(extra);
      extra.querySelector('#btn-title-store')?.addEventListener('click', () => coinStore.open());
      extra.querySelector('#btn-title-credits')?.addEventListener('click', () => credits.open());
    }
  }

  function wireSponsorMock(): void {
    const panel = document.querySelector('#dev-panel') as HTMLElement;
    const nameInput = document.querySelector('#dev-name') as HTMLInputElement;
    const tierInput = document.querySelector('#dev-tier') as HTMLSelectElement;
    const note = document.querySelector('#dev-note') as HTMLElement;
    const devBtn = document.querySelector('#btn-dev') as HTMLElement | null;
    // The sponsor sticker mock is a developer tool: players never see it. Open the game with ?dev=1 to use it.
    if (params.get('dev') !== '1') {
      devBtn?.remove();
      panel.classList.add('hidden');
    }
    devBtn?.addEventListener('click', () => panel.classList.toggle('hidden'));
    document.querySelector('#dev-pay')?.addEventListener('click', () => {
      const review = reviewName(nameInput.value);
      if (!review.ok) {
        note.textContent = review.reason || 'Blocked.';
        return;
      }
      const tier = tierInput.value as SponsorTier;
      const result = chidima.addSponsor(nameInput.value.trim(), tier);
      if (result.ok) {
        const part = splitFee(tier === 'corporate' ? TIER_FEE.corporate : TIER_FEE.individual);
        raised.cancer += part.cancer;
        raised.autism += part.autism;
      }
      note.textContent = result.ok
        ? `SAMPLE wordmark placed: ${nameInput.value.trim()} on Chidima the car. No charge.`
        : result.reason || 'Could not place it.';
    });
    document.querySelector('#btn-photo')?.addEventListener('click', () => {
      const url = captureShare();
      const link = document.createElement('a');
      link.href = url;
      link.download = 'chidima-share.png';
      link.click();
      hud.showShare(url);
    });
    document.querySelector('#share-view')?.addEventListener('click', () => hud.hideShare());
  }

  function captureShare(): string {
    renderer.render(scene, camera);
    return shareCard(renderer.domElement, {
      cancer: raised.cancer,
      autism: raised.autism,
      goalCancer: CHARITY_GOAL.cancer,
      goalAutism: CHARITY_GOAL.autism,
      place: `${countryById(state.countryId).name} · ${whereLabel()}`,
      livery: liveryOn,
      chidima: portraits.chidima,
      uju: portraits.uju,
    });
  }

  function charityBeat(): void {
    const now = performance.now();
    if (!celebrated && body.z > 1720) {
      celebrated = true;
      celeAt = now;
      raised.cancer = CHARITY_GOAL.cancer;
      chidima.setCharityLivery();
      liveryOn = true;
      honk();
      hud.burst();
    }
    if (!celebrated) return;
    const cele = (now - celeAt) / 1000;
    if (cele < 3.2) hud.showSub('Uju: E don happen! The goal don full!', 'Uju: We did it. The goal is met.', 'uju');
    else if (cele < 6.4) hud.showSub('Chidima Anudu: Every name on this car is for them.', 'Said as the ribbon wrap comes on.', 'chidima');
    else if (!shared) {
      shared = true;
      hud.showShare(captureShare());
    }
  }

  let reelCard = false;

  function driveReel(): void {
    const t = (performance.now() - previewT0) / 1000;
    body.x = 1.75;
    body.heading = 0;
    state.fuel = 60;
    if (t < 14) {
      const u = t / 14;
      body.z = 40 + u * 620;
      body.speed = 22;
      reelCard = false;
      hud.hideCard();
      hud.showSub('Uju: Chidima, hold our lane well—make we move!', 'Chidima, keep our lane steady—let’s roll! — Pidgin', 'uju');
    } else if (t < 28) {
      const u = (t - 14) / 14;
      body.z = 2150 + u * 700;
      body.speed = 24;
      reelCard = false;
      hud.hideCard();
      hud.showSub('Kú àbọ̀ dó Bɛnɛɛ! Ali ɔ nyɔ́.', 'Welcome to Benin! The coastal road is open. — Fon');
    } else if (t < 38) {
      body.z = 2500;
      body.speed = 0;
      if (!reelCard) {
        reelCard = true;
        hud.showCard({
          kicker: 'Cotonou coast',
          title: 'Pull over?',
          speaker: 'Koffi Agbessi',
          body: 'Koffi Agbessi is waving from the shoulder. Music, a dance, or amiwo.',
          choices: [
            { id: 'music', label: 'Music', tone: 'go' },
            { id: 'dance', label: 'Dance', tone: 'alt' },
            { id: 'food', label: 'Food · amiwo', tone: 'alt' },
          ],
        });
      }
    } else {
      const u = Math.min(1, (t - 38) / 14);
      body.z = 13850 + u * 900;
      body.speed = 24;
      reelCard = false;
      hud.hideCard();
      hud.showSub('Dalal ak jàmm! Yoonu Ndakaaru.', 'Welcome in peace! The road to Dakar. — Wolof');
    }
  }

  function scriptPreview(): void {
    const t = (performance.now() - previewT0) / 1000;
    body.x = 1.75;
    if (t < 6) {
      body.z = 36;
      body.heading = 0.35;
      body.speed = 0;
      hud.showSub('Uju: Chidima, hold our lane well—make we move!', 'Chidima, keep our lane steady! — Pidgin', 'uju');
    } else if (t < PREVIEW_INTRO) {
      body.z = 36;
      body.heading = 0;
      body.speed = 0;
      hud.hideSub();
    } else if (t < PREVIEW_LAGOS_END) {
      const u = (t - PREVIEW_INTRO) / (PREVIEW_LAGOS_END - PREVIEW_INTRO);
      body.z = 40 + u * (640 - 40);
      body.heading = 0;
      body.speed = 28;
      state.fuel = 68;
      previewSubs();
    } else if (t < PREVIEW_WIND_END) {
      const u = (t - PREVIEW_LAGOS_END) / (PREVIEW_WIND_END - PREVIEW_LAGOS_END);
      body.z = 720 + u * (1480 - 720);
      body.heading = 0;
      body.speed = 26;
      state.fuel = Math.max(44, 64 - u * 16);
      hud.showSub('The road dey bend.', 'The road bends here. — Pidgin');
    } else if (t < PREVIEW_FRENCH_END) {
      body.z = 1705;
      body.heading = 0;
      body.speed = 8;
      state.fuel = 46;
      hud.showSub('Papiers, s’il vous plaît. Huit guichets.', 'Papers, please. Eight windows. — French');
    } else {
      body.z = 1744;
      body.heading = 0.35;
      body.speed = 0;
      state.fuel = 44;
      charityBeat();
    }
    state.minutes = clockFromProgress(Math.min(1, Math.max(0, body.z / BORDER_STOP_Z)));
  }

  function previewSubs(): void {
    const lines: { z: number; local: string; en: string; who: 'chidima' | 'uju' }[] = [
      { z: 40, local: 'Uju: Chidima, hold our lane well—make we move!', en: 'Chidima, keep our lane steady! — Pidgin', who: 'uju' },
      { z: 160, local: 'Chidima: Ẹ lọ sílẹ̀. Ẹ má ṣe yára jù.', en: 'Go well. Steady toward Badagry. — Yoruba', who: 'chidima' },
      { z: 520, local: 'Uju: Danfo dey front—glide past am gently.', en: 'Danfo minibus ahead—overtake smoothly. — Pidgin', who: 'uju' },
      { z: 1680, local: 'Chidima: Papiers, s’il vous plaît. Seme border ahead.', en: 'Papers ready—Seme border & customs ahead. — French', who: 'chidima' },
    ];
    let line = lines[0];
    for (const next of lines) if (body.z >= next.z) line = next;
    hud.showSub(line.local, line.en, line.who);
  }

  function speakBeats(): void {
    for (const beat of ROUTE_BEATS) {
      if (!said.has(beat.id) && body.z > beat.z) {
        said.add(beat.id);
        hud.toast(beat.who, beat.text);
      }
    }
  }

  function clampMeter(n: number): number {
    return Math.max(0, Math.min(100, n));
  }

  function bump(morale: number, stamina: number, fatigue: number, stomach: number, minutes: number): void {
    trip.morale = clampMeter(trip.morale + morale);
    trip.stamina = clampMeter(trip.stamina + stamina);
    trip.stomach = clampMeter(trip.stomach + stomach);
    state.crew.chidima.fatigue = clampMeter(state.crew.chidima.fatigue + fatigue);
    state.crew.uju.fatigue = clampMeter(state.crew.uju.fatigue + fatigue);
    state.crew.chidima.morale = trip.morale;
    state.crew.uju.morale = trip.morale;
    state.minutes += minutes;
    while (state.minutes >= 24 * 60) {
      state.day += 1;
      state.minutes -= 24 * 60;
    }
  }

  function showTrip(card: Parameters<typeof showScenarioCard>[0]): void {
    modal = 'trip';
    mode = 'card';
    body.speed = 0;
    showScenarioCard(card);
  }

  function fanSceneVisual(stop: FanStop): CardModel['sceneVisual'] {
    const landmarkPhoto = COUNTRY_LANDMARKS[stop.leg];
    return {
      theme: stop.theme,
      landmark: stop.landmark,
      characterName: stop.fan,
      characterRole: stop.role,
      shirtHex: stop.shirtHex,
      hatHex: stop.hatHex,
      livePhotoUrl: landmarkPhoto ? landmarkPhotoUrl(landmarkPhoto.file) : undefined,
    };
  }

  let minorGreetingCount = 0;

  function triggerMinorAutoGreeting(targetName: string): ReturnType<typeof pickVariedGreeting> {
    const greeting = pickVariedGreeting(minorGreetingCount++, state.crew.driverId, targetName);
    chidima.triggerWave();
    hud.triggerHudWave();
    waveSound();
    const carPos = routePose(body.z, body.x, 0);
    exciteNearbyPeople(world.people, carPos.x, carPos.z, time);
    festival.waves += 1;
    state.cash = Math.round((state.cash + 20) * 100) / 100;
    coinSound();
    grantBonus(FESTIVAL_POINTS.roadWave, 15);
    speakVoice(greeting.speaker, greeting.voiceText, { who: greeting.who });
    return greeting;
  }

  function offerMinorRoadsideGreeting(): boolean {
    if (paused || mode !== 'drive') return false;
    if (
      !passed.has(FIRST_TAX_77_ENCOUNTER.id) &&
      body.z >= FIRST_TAX_77_ENCOUNTER.zMin &&
      body.z <= FIRST_TAX_77_ENCOUNTER.zMax
    ) {
      passed.add(FIRST_TAX_77_ENCOUNTER.id);
      const greeting = triggerMinorAutoGreeting('National Arts Theatre crowd');
      hud.showMinorEncounter({
        id: FIRST_TAX_77_ENCOUNTER.id,
        kicker: FIRST_TAX_77_ENCOUNTER.kicker,
        title: FIRST_TAX_77_ENCOUNTER.title,
        badge: FIRST_TAX_77_ENCOUNTER.badge,
        body: FIRST_TAX_77_ENCOUNTER.body,
        greetingLine: greeting.text,
        photoUrl: landmarkPhotoUrl(FIRST_TAX_77_ENCOUNTER.photoFile),
        durationMs: 4800,
      });
      return true;
    }
    return false;
  }

  function offerFan(): boolean {
    if (fan || paused || mode !== 'drive') return false;
    const stop = FAN_STOPS.find((item) => !passed.has(`fan-${item.id}`) && body.z >= item.z && body.z < item.z + 50);
    if (!stop) return false;
    const encounterId = `fan-${stop.id}`;
    if (classifyEncounter(encounterId) === 'minor') {
      passed.add(encounterId);
      const greeting = triggerMinorAutoGreeting(stop.fan);
      const photoFile = stop.leg === 'nigeria' ? 'nigeria-lekki-bridge.jpg' : COUNTRY_LANDMARKS[stop.leg]?.file;
      hud.showMinorEncounter(
        buildFanMinorCard(stop, greeting, photoFile ? landmarkPhotoUrl(photoFile) : undefined),
      );
      if (!trip.signatures.includes(stop.fan)) trip.signatures.push(stop.fan);
      chidima.addDonor(stop.fan);
      unlockFestivalAch('cultural-explorer');
      grantBonus(120, 25, `👋 ${stop.fan} Roadside Greeting`);
      persist();
      return true;
    }
    fan = { stop, phase: 'prompt', started: performance.now(), beat: 0, hits: 0, step: 0 };
    showTrip({
      kicker: `${countryById(stop.leg).name} · ${stop.place}`,
      title: `Pull over for ${stop.fan}?`,
      speaker: stop.fan,
      body: stop.storyline,
      sceneVisual: fanSceneVisual(stop),
      choices: [
        { id: 'pull', label: `🚙 Pull over & meet ${stop.fan}`, hint: `Try ${stop.dish}, music, dance & earn Awareness Points`, tone: 'go' },
        { id: 'fan-selfie', label: '🤳 Take Roadside Selfie with Crew', hint: `Real camera selfie at ${stop.place}`, tone: 'alt' },
        { id: 'wave', label: '👋 Wave out the window & roll on', tone: 'alt' },
      ],
    });
    return true;
  }

  function snapMonroviaRvPhoto(): string {
    placeCar();
    aimCamera(1, 0);
    renderer.render(scene, camera);
    try {
      return renderer.domElement.toDataURL('image/jpeg', 0.86);
    } catch {
      return '';
    }
  }

  function openMonroviaFestival(trig: RouteTrigger | null = null): void {
    if (trig) passed.add(trig.id);
    activeTrigger = trig;
    // Drive aside directly into the Monrovia Beach RV Camp beside the campers, campfire & 10 waving fans!
    body.z = 10040;
    body.x = ROAD_HALF + 4.8;
    body.heading = -0.18;
    body.speed = 0;
    modal = 'festival';
    mode = 'card';
    cardOpenedAt = performance.now();
    rpsMatch = null;
    monroviaSnapUrl = exactDestinationPhoto('liberia', 'group-fans');
    shutterSound();
    if (monroviaSnapUrl) {
      hud.showPolaroid(
        monroviaSnapUrl,
        '⛺ MONROVIA BEACH RV CAMP · LIBERIA',
        'Chidima & Uju pulled aside with Liberian fans!',
      );
    }
    renderMonroviaHub();
  }

  function renderMonroviaHub(noticeLine?: string): void {
    const activeFighter = state.crew.driverId;
    const co = passengerOf(state.crew);
    const achCount = festival.unlockedAchievements.length;
    showScenarioCard({
      kicker: '⛺ Monrovia Beach RV Camp · Liberia · Phase 1 Festival',
      title: 'Monrovia Meet-and-Greet',
      speaker: 'Korpo & Monrovia RV Fans',
      clock: formatClock(state.minutes),
      cash: `${formatUsd(state.cash)} · ✨ ${festival.awarenessPoints} pts`,
      sceneVisual: {
        theme: 'rv-camp',
        landmark: 'Monrovia RV Camp · Centennial & Ducor Skyline',
        characterName: 'Korpo Freeman',
        characterRole: 'RV Camp Host',
        shirtHex: '#1d4ed8',
        hatHex: '#ef4444',
        livePhotoUrl: monroviaSnapUrl || undefined,
      },
      body:
        (noticeLine ? `<b>${noticeLine}</b><br/><br/>` : '') +
        `${profileOf(activeFighter).name} and ${profileOf(co.id).name} pull off the coastal road into the Monrovia Beach RV Camp beside the campers and string lights! Fans gather around Chidima with phones, sponsor links, and a Best-of-3 challenge.<br/><br/>` +
        `<small>Awareness: <b>${festival.awarenessPoints} pts</b> · RPS Wins (Chidima ${festival.leaderboard.chidimaWins} / Uju ${festival.leaderboard.ujuWins}) · Achievements: <b>${achCount}</b> · Album Memories: <b>${festival.memories.length}</b></small>`,
      choices: [
        {
          id: 'fest-greet',
          label: '🤝 Exit SUV & Run Link-Only Queue (+500 ✨)',
          hint: 'Banner up, cash refused, link stays open · unlocks Friendship Builder',
          tone: 'go',
        },
        {
          id: 'fest-rps-fan',
          label: `✊✋✌️ Rock, Paper, Scissors vs Monrovia Fan (${profileOf(activeFighter).name})`,
          hint: 'Best of 3 with hand gestures, reactions & +100 ✨ points',
          tone: 'go',
        },
        {
          id: 'fest-rps-coop',
          label: `🥊 Rock, Paper, Scissors: ${profileOf(activeFighter).name} vs ${profileOf(co.id).name}`,
          hint: 'Friendly 2-character companion duel beside the RV awning',
          tone: 'alt',
        },
        {
          id: 'fest-ice',
          label: `🧊 Ice Bucket Challenge (+${FESTIVAL_POINTS.iceBucket} ✨)`,
          hint: 'Optional splash game for Chidima, Uju, or a Fan (Cancer & Autism awareness)',
          tone: 'go',
        },
        {
          id: 'fest-photo',
          label: '📸 Snap RV Camp Group Photo with Fans (+100 ✨)',
          hint: 'Saves snapshot to Travel Memory Album & unlocks Photography Master',
          tone: 'alt',
        },
        {
          id: 'fest-selfie',
          label: '🤳 Take Selfie with Chidima & Uju',
          hint: 'Real camera selfie at Monrovia RV Camp',
          tone: 'alt',
        },
        {
          id: 'fest-album',
          label: '🏆 View Travel Memory Album & Leaderboard',
          tone: 'alt',
        },
        {
          id: 'fest-drive',
          label: '🚙 Pull back onto Monrovia Bay Road ▶︎',
          tone: 'alt',
        },
      ],
    });
  }

  let activeRpsArena: import('./rps/auto-rps-arena').AutoRpsArena | null = null;

  function grantRpsCompletionRewards(completed: RpsMatchState): void {
    festival.leaderboard.matchesPlayed += 1;
    if (completed.winner === 'player') {
      if (completed.activeFighter === 'uju') festival.leaderboard.ujuWins += 1;
      else festival.leaderboard.chidimaWins += 1;
      unlockFestivalAch('festival-champion');
      grantBonus(FESTIVAL_POINTS.rockPaperScissors, 35, '🏆 RPS Match Victory');
    } else {
      festival.leaderboard.communityWins += 1;
      grantBonus(40, 10, '🤝 Friendly RPS Sportsmanship');
    }
    unlockFestivalAch('first-community-challenge');
    addTravelMemory(festival, {
      id: `mem-rps-${festival.leaderboard.matchesPlayed}`,
      countryId: 'liberia',
      location: 'Monrovia Beach RV Camp',
      eventName: 'Rock, Paper, Scissors Challenge',
      characters: `${profileOf(completed.activeFighter).name} vs ${completed.opponentName}`,
      photoDataUrl: monroviaSnapUrl || undefined,
      achievement: completed.winner === 'player' ? 'Festival Champion' : 'First Community Challenge',
      day: state.day,
      caption: completed.lastReaction,
    });
    persist();
  }

  function renderRpsView(): void {
    if (!rpsMatch) return;
    if (activeRpsArena) return;
    const currentMatch = rpsMatch;
    void import('./rps/auto-rps-arena').then(({ AutoRpsArena }) => {
      if (!rpsMatch || activeRpsArena) return;
      activeRpsArena = new AutoRpsArena({
        initialMatch: currentMatch,
        fighterLabel: profileOf(currentMatch.activeFighter).fullName,
        onMatchUpdate: (next) => {
          rpsMatch = next;
        },
        onMatchComplete: (completed) => {
          grantRpsCompletionRewards(completed);
        },
        onSwapFighter: (nextDriver) => {
          state.crew = {
            ...state.crew,
            driverId: nextDriver,
            chidima: { ...state.crew.chidima, seat: nextDriver === 'chidima' ? 'driver' : 'passenger' },
            uju: { ...state.crew.uju, seat: nextDriver === 'uju' ? 'driver' : 'passenger' },
          };
          chidima.setDriver(nextDriver);
          rpsMatch = startRpsMatch(currentMatch.mode, nextDriver, undefined, rpsMatch?.format ?? 'bo3');
          return rpsMatch;
        },
        onTakePhoto: () => {
          activeRpsArena = null;
          pick('fest-photo');
        },
        onClose: () => {
          activeRpsArena = null;
          rpsMatch = null;
          renderMonroviaHub();
        },
      });
    });
  }

  function finishFestivalAndExit(): void {
    activeRpsArena?.close();
    activeRpsArena = null;
    rpsMatch = null;
    iceState = null;
    activeTrigger = null;
    if (body.z > 9950 && body.z < 10120) {
      body.x = LANES.outbound[0];
      body.heading = 0;
      body.z = 10074;
      hud.toast('Monrovia RV Camp', 'Waves, photos & signatures packed! Rolling north toward Hotel Africa.');
    } else {
      body.z += 12;
      hud.toast('Accra Seafront', 'Splash & awareness cards packed! Rolling westward along the Gold Coast.');
    }
    state.countryId = legAt(body.z);
    closeModal();
    body.speed = 9.5;
    persist();
  }

  function iceBucketPhotoUrl(who: IceParticipant): string {
    if (who === 'chidima') return landmarkPhotoUrl('ice-bucket-chidima.jpg');
    if (who === 'uju') return landmarkPhotoUrl('ice-bucket-uju.jpg');
    return landmarkPhotoUrl('liberia-monrovia.jpg');
  }

  function renderIceBucketView(): void {
    if (!iceState) return;
    const bucketDef = BUCKET_OPTIONS.find((b) => b.id === iceState!.bucket) ?? BUCKET_OPTIONS[0];
    const fanLabel = iceState.countryId === 'ghana' ? 'Kwame Boateng (Ghana Fan)' : 'Korpo Freeman (Monrovia Fan)';
    const whoLabel = iceParticipantLabel(iceState.participant, fanLabel);
    const factText =
      causePick === 'autism'
        ? AWARENESS_FACTS.autism
        : causePick === 'cancer'
          ? AWARENESS_FACTS.cancer
          : `${AWARENESS_FACTS.cancer} ${AWARENESS_FACTS.autism}`;
    const artUrl = iceBucketPhotoUrl(iceState.participant);

    if (iceState.phase === 'setup') {
      showScenarioCard({
        kicker: `🧊 Optional Water Challenge · ${iceState.locationName}`,
        title: 'Ice Bucket Challenge',
        speaker: whoLabel,
        clock: `✨ ${festival.awarenessPoints} pts`,
        cash: `+${FESTIVAL_POINTS.iceBucket}+ ✨ reward`,
        sceneVisual: {
          theme: 'ice-bucket',
          landmark: `${iceState.locationName} · ${bucketDef.label}`,
          characterName: whoLabel,
          characterRole: 'Ice Bucket Volunteer',
          shirtHex: iceState.participant === 'uju' ? '#2563eb' : iceState.participant === 'fan' ? '#ca8a04' : '#16a34a',
          hatHex: '#7dd3fc',
          livePhotoUrl: artUrl,
        },
        body:
          `A respectful, optional splash challenge for Cancer & Autism visibility!<br/>` +
          `<b>Volunteer:</b> ${whoLabel} · <b>Bucket:</b> ${bucketDef.label} (${bucketDef.chillLabel})<br/>` +
          `<small style="display:block;margin-top:4px;opacity:.85">🎗️🧩 ${factText}</small>`,
        choices: [
          {
            id: 'ice-start',
            label: '⏱️ Start 3-2-1 Countdown & Pour!',
            hint: 'Time the pour gauge to nail a Bullseye Splash',
            tone: 'go',
          },
          { id: 'ice-p-chidima', label: `🧑 Volunteer: Chidima${iceState.participant === 'chidima' ? ' ✓' : ''}`, tone: 'alt' },
          { id: 'ice-p-uju', label: `👩 Volunteer: Uju${iceState.participant === 'uju' ? ' ✓' : ''}`, tone: 'alt' },
          { id: 'ice-p-fan', label: `🙌 Volunteer: ${fanLabel}${iceState.participant === 'fan' ? ' ✓' : ''}`, tone: 'alt' },
          {
            id: 'ice-b-cycle',
            label: `🪣 Switch Bucket (Current: ${bucketDef.label})`,
            tone: 'alt',
          },
          {
            id: 'ice-exit',
            label: iceReturnTo === 'festival' ? '⛺ Skip & Back to RV Camp' : '🚙 Skip & Drive On (Optional)',
            tone: 'alt',
          },
        ],
      });
      return;
    }

    if (iceState.phase === 'countdown') {
      showScenarioCard({
        kicker: `3... 2... 1... GET READY! · ${whoLabel}`,
        title: 'Pour the Ice Bucket!',
        speaker: whoLabel,
        sceneVisual: {
          theme: 'ice-bucket',
          landmark: `${bucketDef.label} over ${whoLabel}`,
          shirtHex: iceState.participant === 'uju' ? '#2563eb' : '#16a34a',
          hatHex: '#38bdf8',
          livePhotoUrl: artUrl,
        },
        body: `Tap <b>💧 POUR NOW!</b> when the needle crosses the center green sweet-spot!`,
        timingMeter: true,
        choices: [
          {
            id: 'ice-pour',
            label: '💧 POUR NOW!',
            hint: 'Releases the chilled ice-water splash!',
            tone: 'go',
          },
          {
            id: 'ice-exit',
            label: 'Cancel cleanly',
            tone: 'alt',
          },
        ],
      });
      return;
    }

    showScenarioCard({
      kicker: `🧊 Splash Complete! · Accuracy ${iceState.accuracyScore}%`,
      title: 'SPLASH! Cold Water Pour!',
      speaker: whoLabel,
      clock: `✨ ${festival.awarenessPoints} pts`,
      cash: `+$50 SAMPLE`,
      sceneVisual: {
        theme: 'ice-bucket',
        landmark: `${iceState.locationName} · +${iceState.pointsAwarded} ✨`,
        shirtHex: iceState.participant === 'uju' ? '#2563eb' : '#16a34a',
        hatHex: '#38bdf8',
        livePhotoUrl: artUrl,
      },
      body:
        `${iceState.reaction}<br/><br/>` +
        `<small>🎗️🧩 <b>Awareness Spotlight:</b> ${factText}</small>`,
      choices: [
        {
          id: 'ice-save-photo',
          label: '📸 Save Ice Bucket Photo to Travel Album',
          tone: 'go',
        },
        {
          id: 'ice-replay',
          label: '🔁 Nominate Next Person (Chidima / Uju / Fan)',
          tone: 'alt',
        },
        {
          id: 'ice-exit',
          label: iceReturnTo === 'festival' ? '⛺ Back to Monrovia RV Camp ▶︎' : '🚙 Continue West on Coastal Road ▶︎',
          tone: 'alt',
        },
      ],
    });
  }

  function pickFestival(id: string): void {
    if (id === 'fest-drive') {
      finishFestivalAndExit();
      return;
    }
    if (id === 'fest-album') {
      openAlbumAndLeaderboard('festival');
      return;
    }
    if (id === 'fest-greet') {
      if (!passed.has('monrovia-greet-link')) {
        passed.add('monrovia-greet-link');
        chidima.addDonor('Monrovia RV Fans');
        if (!trip.signatures.includes('Monrovia RV Crowd')) trip.signatures.push('Monrovia RV Crowd');
        state.contacts += 1;
        state.minutes += 65;
        unlockFestivalAch('friendship-builder');
        grantBonus(FESTIVAL_POINTS.meetAndGreet, 80, '🤝 Monrovia Meet-and-Greet Link Queue');
        addTravelMemory(festival, {
          id: 'mem-monrovia-greet',
          countryId: 'liberia',
          location: 'Monrovia Beach RV Camp',
          eventName: 'Monrovia Meet-and-Greet',
          characters: 'Chidima, Uju & Korpo Freeman',
          photoDataUrl: monroviaSnapUrl || undefined,
          achievement: 'Friendship Builder',
          day: state.day,
          caption: 'Chidima and Uju exited the orange SUV at the RV Camp, put up the sponsor banner, and kept the fan link queue moving.',
        });
      }
      renderMonroviaHub('Queue cleared cleanly via link! Sponsor perks stayed active and "Monrovia RV Fans" was painted onto Chidima.');
      return;
    }
    if (id === 'fest-selfie') {
      void openArSelfieBooth({
        initialMode: 'both',
        locationLabel: 'Monrovia Beach RV Camp',
        countryId: 'liberia',
      });
      return;
    }
    if (id === 'fest-photo') {
      openPhotoStudio({
        countryId: 'liberia',
        city: 'Monrovia',
        landmark: 'Monrovia Beach RV Camp',
        activity: 'RV Camp Fan Meet-and-Greet',
        characters: 'Chidima, Uju & Monrovia Fans',
        caption: 'Group keepsake shot beside the orange SUV, overland campers, campfire, and glowing string lights.',
        achievementId: 'photography-master',
        achievementTitle: 'Photography Master',
        angle: 'group-fans',
        landmarkSide: 1,
        allowedAngles: ['group-fans', 'hero-joint', 'beside-suv', 'landmark-panorama'],
        returnTarget: 'monrovia',
      });
      return;
    }
    if (id === 'fest-rps-fan' || id === 'fest-rps-coop') {
      const modeKind: RpsMode = id === 'fest-rps-coop' ? 'vs-companion' : 'team-vs-community';
      rpsMatch = startRpsMatch(modeKind, state.crew.driverId);
      renderRpsView();
      return;
    }
    if (id === 'fest-ice') {
      iceReturnTo = 'festival';
      iceState = startIceBucket('liberia', 'Monrovia Beach RV Camp', state.crew.driverId);
      renderIceBucketView();
      return;
    }
    if (iceState && id.startsWith('ice-')) {
      if (id === 'ice-exit') {
        iceState = null;
        if (iceReturnTo === 'festival') renderMonroviaHub();
        else finishFestivalAndExit();
        return;
      }
      if (id === 'ice-p-chidima' || id === 'ice-p-uju' || id === 'ice-p-fan') {
        const who = id.slice(6) as IceParticipant;
        iceState = { ...iceState, participant: who };
        renderIceBucketView();
        return;
      }
      if (id === 'ice-b-cycle') {
        const idx = BUCKET_OPTIONS.findIndex((b) => b.id === iceState!.bucket);
        const nextBucket: IceBucketKind = BUCKET_OPTIONS[(idx + 1) % BUCKET_OPTIONS.length].id;
        iceState = { ...iceState, bucket: nextBucket };
        renderIceBucketView();
        return;
      }
      if (id === 'ice-start') {
        iceState = { ...iceState, phase: 'countdown' };
        hud.showCaption('3... 2... 1... POUR NOW!');
        renderIceBucketView();
        return;
      }
      if (id === 'ice-pour') {
        hud.hideCaption();
        const timing = hud.sampleTimingMeter();
        const fanLabel =
          iceState.countryId === 'ghana' ? 'Kwame Boateng' : 'Korpo Freeman';
        const resolved = resolveIceBucketPour(iceState, timing, fanLabel);
        iceState = resolved;
        splashSound();
        chidima.triggerIceSplash(resolved.participant);
        festival.leaderboard.iceBucketRuns += 1;
        unlockFestivalAch('ice-bucket-hero');
        grantBonus(resolved.pointsAwarded, 50, '🧊 Ice Bucket Awareness Pour!');
        const iceArtUrl = iceBucketPhotoUrl(resolved.participant);
        hud.showPolaroid(
          iceArtUrl,
          `🧊 ${resolved.countryId.toUpperCase()} ICE BUCKET SPLASH`,
          `${iceParticipantLabel(resolved.participant, fanLabel)} · +${resolved.pointsAwarded} ✨`,
        );
        const speakerName =
          resolved.participant === 'uju'
            ? 'Uju'
            : resolved.participant === 'chidima'
              ? 'Chidima'
              : fanLabel;
        speakVoice(speakerName, resolved.reaction, {
          who: resolved.participant === 'fan' ? undefined : resolved.participant,
        });
        TravelMemoryManager.save(festival, {
          id: `mem-ice-${resolved.countryId}-${festival.leaderboard.iceBucketRuns}`,
          countryId: resolved.countryId,
          city: resolved.countryId === 'ghana' ? 'Accra' : 'Monrovia',
          landmark: resolved.locationName,
          activity: 'Ice Bucket Awareness Challenge',
          characters: `${iceParticipantLabel(resolved.participant, fanLabel)}, Chidima & Uju`,
          photoDataUrl: iceArtUrl,
          achievement: 'Ice Bucket Splash Hero',
          day: state.day,
          caption: resolved.reaction,
        });
        persist();
        renderIceBucketView();
        return;
      }
      if (id === 'ice-save-photo') {
        const fanLabel =
          iceState.countryId === 'ghana' ? 'Kwame Boateng' : 'Korpo Freeman';
        const iceArtUrl = iceBucketPhotoUrl(iceState.participant);
        TravelMemoryManager.save(festival, {
          id: `mem-ice-${iceState.countryId}-${Math.max(1, festival.leaderboard.iceBucketRuns)}`,
          countryId: iceState.countryId,
          city: iceState.countryId === 'ghana' ? 'Accra' : 'Monrovia',
          landmark: iceState.locationName,
          activity: 'Ice Bucket Awareness Challenge',
          characters: `${iceParticipantLabel(iceState.participant, fanLabel)}, Chidima & Uju`,
          photoDataUrl: iceArtUrl,
          achievement: 'Ice Bucket Splash Hero',
          day: state.day,
          caption: iceState.reaction || 'Ice Bucket Challenge splash for Cancer & Autism awareness!',
        });
        persist();
        hud.toast(
          iceState.participant === 'uju' ? 'Uju' : 'Chidima',
          'Ice Bucket Challenge photo saved to Travel Memory Album!',
        );
        return;
      }
      if (id === 'ice-replay') {
        const order: IceParticipant[] = ['chidima', 'uju', 'fan'];
        const nextWho = order[(order.indexOf(iceState.participant) + 1) % order.length];
        iceState = startIceBucket(iceState.countryId, iceState.locationName, nextWho);
        renderIceBucketView();
        return;
      }
    }
    if (id === 'rps-hub') {
      rpsMatch = null;
      renderMonroviaHub();
      return;
    }
    if (id === 'rps-replay' && rpsMatch) {
      rpsMatch = startRpsMatch(rpsMatch.mode, rpsMatch.activeFighter, rpsMatch.opponentName);
      renderRpsView();
      return;
    }
    if (id === 'rps-swap-fighter' && rpsMatch) {
      const nextDriver = rpsMatch.activeFighter === 'chidima' ? 'uju' : 'chidima';
      state.crew = {
        ...state.crew,
        driverId: nextDriver,
        chidima: { ...state.crew.chidima, seat: nextDriver === 'chidima' ? 'driver' : 'passenger' },
        uju: { ...state.crew.uju, seat: nextDriver === 'uju' ? 'driver' : 'passenger' },
      };
      chidima.setDriver(nextDriver);
      rpsMatch = startRpsMatch(rpsMatch.mode, nextDriver);
      renderRpsView();
      return;
    }
    if (rpsMatch && (id === 'rps-rock' || id === 'rps-paper' || id === 'rps-scissors')) {
      const move = id.slice(4) as RpsMove;
      hud.showCaption('3... 2... 1... SHOOT!');
      window.setTimeout(() => hud.hideCaption(), 900);
      rpsMatch = playRpsRound(rpsMatch, move);
      if (rpsMatch.winner) {
        festival.leaderboard.matchesPlayed += 1;
        if (rpsMatch.winner === 'player') {
          if (rpsMatch.activeFighter === 'uju') festival.leaderboard.ujuWins += 1;
          else festival.leaderboard.chidimaWins += 1;
          unlockFestivalAch('festival-champion');
          grantBonus(FESTIVAL_POINTS.rockPaperScissors, 35, '🏆 RPS Match Victory');
        } else {
          festival.leaderboard.communityWins += 1;
          grantBonus(40, 10, '🤝 Friendly RPS Sportsmanship');
        }
        unlockFestivalAch('first-community-challenge');
        addTravelMemory(festival, {
          id: `mem-rps-${festival.leaderboard.matchesPlayed}`,
          countryId: 'liberia',
          location: 'Monrovia Beach RV Camp',
          eventName: 'Rock, Paper, Scissors Challenge',
          characters: `${profileOf(rpsMatch.activeFighter).name} vs ${rpsMatch.opponentName}`,
          photoDataUrl: monroviaSnapUrl || undefined,
          achievement: rpsMatch.winner === 'player' ? 'Festival Champion' : 'First Community Challenge',
          day: state.day,
          caption: rpsMatch.lastReaction,
        });
      }
      renderRpsView();
    }
  }

  async function openArSelfieBooth(launchOpts?: {
    initialMode?: 'both' | 'chidima' | 'uju';
    locationLabel?: string;
    countryId?: CountryId;
    onDone?: () => void;
  }): Promise<void> {
    if (modal === 'ar-selfie') return;
    const prevModal = modal;
    const prevMode = mode;
    const prevSpeed = body.speed;
    body.speed = 0;
    modal = 'ar-selfie';
    mode = 'card';
    const activeCountry = launchOpts?.countryId ?? state.countryId;
    const loc = launchOpts?.locationLabel ?? whereLabel();

    const { ArSelfieController } = await import('./ar/ar-selfie');
    new ArSelfieController({
      locationLabel: loc,
      countryName: countryById(activeCountry).name,
      qualityTier: graphicsQuality,
      initialMode: launchOpts?.initialMode ?? 'both',
      onShutterSound: () => shutterSound(),
      onSaveToAlbum: (compactDataUrl) => {
        TravelMemoryManager.save(festival, {
          id: `mem-ar-selfie-${Date.now()}`,
          countryId: activeCountry,
          city: loc,
          landmark: `${countryById(activeCountry).name} Real-Life AR`,
          activity: 'Real-Life AR Selfie',
          characters: 'Player, Chidima & Uju',
          photoDataUrl: compactDataUrl,
          achievement: 'AR Selfie Explorer',
          day: state.day,
          caption: `Real-life AR selfie with Chidima & Uju at ${loc}!`,
        });
        persist();
        hud.pilotNotice('📸 AR Selfie saved to your Travel Memory Album!', 2400);
      },
      onClose: () => {
        modal = prevModal;
        mode = prevMode;
        body.speed = prevSpeed;
        launchOpts?.onDone?.();
      },
    });
  }

  function openPhotoStudioForCurrentSpot(): void {
    const nearStop = FAN_STOPS.find((s) => Math.abs(body.z - s.z) < 70);
    const activeCountry = state.countryId;
    if (Math.abs(body.z - 5090) < 90 || modal === 'ouaga') {
      openPhotoStudio({
        countryId: 'burkina',
        city: 'Ouagadougou',
        landmark: 'Monument aux Héros Nationaux',
        activity: 'Monument & Plaza Photography',
        characters: 'Chidima, Uju & Ouagadougou Crowd',
        caption: 'Chidima and Uju pose beside the Chidima SUV under the soaring calabash-and-flame ribs of Monument aux Héros Nationaux.',
        achievementId: 'photography-master',
        achievementTitle: 'Photography Master',
        angle: 'landmark-panorama',
        landmarkSide: -1,
        allowedAngles: ['landmark-panorama', 'hero-joint', 'beside-suv', 'group-fans'],
        returnTarget: modal === 'ouaga' ? 'ouaga' : 'drive',
      });
      return;
    }
    if (Math.abs(body.z - 6740) < 90 || modal === 'jamestown') {
      openPhotoStudio({
        countryId: 'ghana',
        city: 'Accra (Jamestown)',
        landmark: 'James Fort & Jamestown Lighthouse',
        activity: 'Jamestown Historical Photography',
        characters: 'Chidima, Uju & Kwame Boateng',
        caption: 'Chidima and Uju beside 1673 James Fort and the red-and-white 1932 Jamestown Lighthouse overlooking Atlantic fishing canoes.',
        achievementId: 'photography-master',
        achievementTitle: 'Photography Master',
        angle: 'landmark-panorama',
        landmarkSide: 1,
        allowedAngles: ['landmark-panorama', 'hero-joint', 'beside-suv', 'group-fans'],
        returnTarget: modal === 'jamestown' ? 'jamestown' : 'drive',
      });
      return;
    }
    if (Math.abs(body.z - 8270) < 100 || modal === 'bassam') {
      openPhotoStudio({
        countryId: 'cote',
        city: 'Grand-Bassam',
        landmark: 'Assoyam Beach, Route d’Azuretti',
        activity: beachState?.sunsetEnabled ? 'Golden-Hour Sunset Photography' : 'Beachfront Photography',
        characters: 'Chidima, Uju, Beach Visitors & Coastal Horses',
        caption: beachState?.sunsetEnabled
          ? 'Golden sunset glow reflecting over the Atlantic Ocean behind Assoyam Beach, palm umbrellas, and horses.'
          : 'Chidima & Uju at Assoyam Beach beside coastal palms, oceanfront restaurant terrace, and shoreline horses.',
        achievementId: beachState?.sunsetEnabled ? 'sunset-memories' : 'seaside-photographer',
        achievementTitle: beachState?.sunsetEnabled ? 'SUNSET MEMORIES' : 'SEASIDE PHOTOGRAPHER',
        angle: beachState?.sunsetEnabled ? 'seaside-sunset' : 'landmark-panorama',
        landmarkSide: 1,
        allowedAngles: ['seaside-sunset', 'hero-joint', 'beside-suv', 'dining-table', 'horseback-shore', 'group-fans', 'landmark-panorama'],
        returnTarget: modal === 'bassam' ? 'bassam' : 'drive',
      });
      return;
    }
    if (Math.abs(body.z - 10040) < 120 || modal === 'festival') {
      openPhotoStudio({
        countryId: 'liberia',
        city: 'Monrovia',
        landmark: 'Monrovia Beach RV Camp',
        activity: 'RV Camp Meet-and-Greet Photo',
        characters: 'Chidima, Uju & Liberian Fans',
        caption: 'Fans gathered around Chidima SUV at Monrovia Beach RV Camp beneath warm festoon lights.',
        achievementId: 'photography-master',
        achievementTitle: 'Photography Master',
        angle: 'group-fans',
        landmarkSide: 1,
        allowedAngles: ['group-fans', 'hero-joint', 'beside-suv', 'landmark-panorama'],
        returnTarget: modal === 'festival' ? 'monrovia' : 'drive',
      });
      return;
    }
    openPhotoStudio({
      countryId: activeCountry,
      city: nearStop?.place ?? whereLabel(),
      landmark: nearStop?.landmark ?? `${countryById(activeCountry).name} Coastal Highway`,
      activity: nearStop ? `Cultural Stop with ${nearStop.fan}` : 'West Africa Expedition Snapshot',
      characters: nearStop ? `Chidima, Uju & ${nearStop.fan}` : 'Chidima & Uju beside Chidima SUV',
      caption: nearStop?.storyline ?? `Chidima & Uju pause on the ${countryById(activeCountry).name} corridor for a keepsake travel photo.`,
      achievementId: 'photography-master',
      achievementTitle: 'Photography Master',
      angle: 'beside-suv',
      landmarkSide: 1,
      allowedAngles: ['hero-joint', 'beside-suv', 'landmark-panorama', 'group-fans'],
      returnTarget: 'drive',
    });
  }

  function openPhotoStudio(opts: Omit<PhotoSession, 'previewDataUrl' | 'countdownSec' | 'shotCount'>): void {
    window.clearInterval(photoCountdownTimer);
    body.speed = 0;
    modal = 'photo';
    mode = 'card';
    photoSession = {
      ...opts,
      previewDataUrl: '',
      countdownSec: null,
      shotCount: 0,
    };
    showScenarioCard(buildPhotoStudioCard(photoSession, state, festival));
  }

  function exactDestinationPhoto(
    countryId: CountryId,
    angle: CameraAngleId | string,
    sunset = false,
  ): string {
    const base = import.meta.env.BASE_URL;
    if (countryId === 'ghana') {
      return angle === 'beside-suv' || angle === 'landmark-panorama'
        ? `${base}photos/ghana-jamestown-car.jpg`
        : `${base}photos/ghana-jamestown-hero.jpg`;
    }
    if (countryId === 'burkina') return `${base}photos/burkina-ouaga.jpg`;
    if (countryId === 'cote') {
      return sunset || angle === 'seaside-sunset'
        ? `${base}photos/cote-bassam-sunset.jpg`
        : `${base}photos/cote-bassam.jpg`;
    }
    if (countryId === 'liberia') return `${base}photos/liberia-monrovia.jpg`;
    if (countryId === 'senegal') return `${base}photos/dakar-victory-arrival.jpg`;
    return `${base}photos/nigeria-lagos-hero.jpg`;
  }

  function takePhotoSnapshot(): void {
    if (!photoSession) return;
    const presetSnap = exactDestinationPhoto(
      photoSession.countryId,
      photoSession.angle,
      !!beachState?.sunsetEnabled,
    );
    // Use exact supplied / Pixar-styled destination portraits first; fall back to 3D CGI studio render for highway stops
    const snap =
      presetSnap ||
      SnapPhotoRenderer.render(
        renderer,
        {
          countryId: photoSession.countryId,
          countryName: countryById(photoSession.countryId).name,
          city: photoSession.city,
          landmark: photoSession.landmark,
          day: state.day,
          angle: photoSession.angle,
          sunset: !!beachState?.sunsetEnabled,
        },
        760,
      );
    if (!presetSnap) {
      // Restore main driving frame synchronously after off-angle 3D snapshot
      placeCar();
      aimCamera(1, 0);
      renderer.render(scene, camera);
    }

    shutterSound();
    photoSession.previewDataUrl = snap;
    photoSession.countdownSec = null;
    photoSession.shotCount += 1;
    if (snap) {
      hud.showPolaroid(
        snap,
        `📸 ${countryById(photoSession.countryId).name} · ${photoSession.city}`,
        `${photoSession.landmark} — Preview Ready!`,
      );
    }
    showScenarioCard(buildPhotoStudioCard(photoSession, state, festival));
  }

  function pickPhoto(id: string): void {
    if (!photoSession) return;
    if (id === 'photo-shutter') {
      takePhotoSnapshot();
      return;
    }
    if (id === 'photo-selfie-both' || id === 'photo-selfie-chidima' || id === 'photo-selfie-uju') {
      const targetMode = id === 'photo-selfie-chidima' ? 'chidima' : id === 'photo-selfie-uju' ? 'uju' : 'both';
      void openArSelfieBooth({
        initialMode: targetMode,
        locationLabel: photoSession.landmark,
        countryId: photoSession.countryId,
      });
      return;
    }
    if (id === 'photo-countdown') {
      window.clearInterval(photoCountdownTimer);
      photoSession.countdownSec = 3;
      hud.showCaption('📸 3...');
      showScenarioCard(buildPhotoStudioCard(photoSession, state, festival));
      photoCountdownTimer = window.setInterval(() => {
        if (!photoSession || modal !== 'photo') {
          window.clearInterval(photoCountdownTimer);
          hud.hideCaption();
          return;
        }
        if ((photoSession.countdownSec ?? 0) > 1) {
          photoSession.countdownSec = (photoSession.countdownSec ?? 1) - 1;
          hud.showCaption(`📸 ${photoSession.countdownSec}...`);
          showScenarioCard(buildPhotoStudioCard(photoSession, state, festival));
        } else {
          window.clearInterval(photoCountdownTimer);
          hud.showCaption('📸 SMILE!');
          window.setTimeout(() => hud.hideCaption(), 900);
          takePhotoSnapshot();
        }
      }, 720);
      return;
    }
    if (id === 'photo-retake') {
      photoSession.previewDataUrl = '';
      showScenarioCard(buildPhotoStudioCard(photoSession, state, festival));
      return;
    }
    if (id.startsWith('photo-angle-')) {
      photoSession.angle = id.slice(12) as CameraAngleId;
      photoSession.previewDataUrl = '';
      showScenarioCard(buildPhotoStudioCard(photoSession, state, festival));
      return;
    }
    if (id === 'photo-save') {
      const memId = `mem-photo-${photoSession.countryId}-${photoSession.angle}-${festival.memories.length + 1}`;
      TravelMemoryManager.save(festival, {
        id: memId,
        countryId: photoSession.countryId,
        city: photoSession.city,
        landmark: photoSession.landmark,
        activity: photoSession.activity,
        characters: photoSession.characters,
        photoDataUrl: photoSession.previewDataUrl || undefined,
        achievement: photoSession.achievementTitle,
        day: state.day,
        caption: photoSession.caption,
      });
      if (photoSession.achievementId) unlockFestivalAch(photoSession.achievementId);
      if (photoSession.countryId === 'cote' || photoSession.returnTarget === 'bassam') {
        unlockFestivalAch('seaside-photographer');
        if (beachState?.sunsetEnabled) unlockFestivalAch('sunset-memories');
      }
      unlockFestivalAch('photography-master');
      grantBonus(FESTIVAL_POINTS.fanPhoto, 25, `📸 ${photoSession.city} Album Photo`);
      if (photoSession.returnTarget === 'monrovia') monroviaSnapUrl = photoSession.previewDataUrl || monroviaSnapUrl;
      if (photoSession.returnTarget === 'jamestown') jamestownPhotoUrl = photoSession.previewDataUrl || jamestownPhotoUrl;
      if (photoSession.returnTarget === 'ouaga') ouagaPhotoUrl = photoSession.previewDataUrl || ouagaPhotoUrl;
      if (photoSession.returnTarget === 'bassam') bassamPhotoUrl = photoSession.previewDataUrl || bassamPhotoUrl;
      const savedOk = persist();
      if (savedOk && photoSession.previewDataUrl) {
        hud.toast('Chidima', 'Photo saved permanently to your Travel Memory Album!');
      } else {
        hud.toast('Chidima', 'Photo captured in session (local storage is full).');
      }
      id = 'photo-exit';
    }
    if (id === 'photo-exit') {
      window.clearInterval(photoCountdownTimer);
      hud.hideCaption();
      const target = photoSession.returnTarget;
      photoSession = null;
      if (target === 'monrovia') {
        modal = 'festival';
        mode = 'card';
        if (rpsMatch) renderRpsView();
        else renderMonroviaHub('📸 Photo Studio closed — keepsakes updated in Travel Memory Album!');
      } else if (target === 'jamestown') {
        modal = 'jamestown';
        mode = 'card';
        showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
      } else if (target === 'ouaga') {
        modal = 'ouaga';
        mode = 'card';
        showScenarioCard(buildOuagaHubCard(state, festival, wheelRotationDeg, wheelSpinning, wheelOutcome, ouagaPhotoUrl));
      } else if (target === 'bassam') {
        modal = 'bassam';
        mode = 'card';
        if (!beachState) beachState = BeachActivityManager.create(!!state.inventory?.sunsetCollectible);
        showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
      } else {
        closeModal();
        body.speed = Math.max(body.speed, 8.5);
      }
    }
  }

  function openOuagaWheelHub(trig: RouteTrigger | null = null): void {
    if (trig) passed.add(trig.id);
    activeTrigger = trig;
    body.z = 5090;
    body.x = -(ROAD_HALF + 4.4);
    body.heading = 0.22;
    body.speed = 0;
    modal = 'ouaga';
    mode = 'card';
    cardOpenedAt = performance.now();
    wheelSpinning = false;
    if (!ouagaPhotoUrl) ouagaPhotoUrl = exactDestinationPhoto('burkina', 'landmark-panorama');
    showScenarioCard(buildOuagaHubCard(state, festival, wheelRotationDeg, wheelSpinning, wheelOutcome, ouagaPhotoUrl));
  }

  function pickOuaga(id: string): void {
    if (wheelSpinning) return;
    if (id === 'ouaga-photo') {
      openPhotoStudioForCurrentSpot();
      return;
    }
    if (id === 'ouaga-selfie') {
      void openArSelfieBooth({
        initialMode: 'both',
        locationLabel: 'Monument aux Héros Nationaux · Ouagadougou',
        countryId: 'burkina',
      });
      return;
    }
    if (id === 'ouaga-album') {
      openAlbumAndLeaderboard('ouaga');
      return;
    }
    if (id === 'ouaga-drive') {
      body.x = LANES.outbound[0];
      body.heading = 0;
      body.z = Math.max(body.z, 5112);
      closeModal();
      body.speed = 9.5;
      persist();
      return;
    }
    if (id === 'ouaga-spin') {
      wheelSpinning = true;
      const startDeg = wheelRotationDeg;
      const spin = PrizeWheelManager.spin(state.cash, startDeg);
      wheelRotationDeg = spin.targetRotationDeg;
      wheelOutcome = spin;
      showScenarioCard(buildOuagaHubCard(state, festival, startDeg, true, null, ouagaPhotoUrl));
      window.requestAnimationFrame(() => {
        const svg = document.getElementById('ouaga-wheel-svg');
        if (svg) {
          void svg.getBoundingClientRect();
          svg.style.transform = `rotate(${spin.targetRotationDeg.toFixed(1)}deg)`;
        }
      });
      window.setTimeout(() => {
        wheelSpinning = false;
        state.cash = spin.nextCash;
        if (spin.slice.healthDelta) {
          state.health = Math.min(100, state.health + spin.slice.healthDelta);
        }
        if (spin.slice.inventoryKey) {
          const inv = state.inventory ?? freshInventory();
          inv[spin.slice.inventoryKey] = (inv[spin.slice.inventoryKey] ?? 0) + 1;
          state.inventory = inv;
        }
        coinSound();
        unlockFestivalAch('ouaga-wheel-champion');
        grantBonus(spin.slice.awarenessDelta, Math.max(0, spin.slice.cashDelta), `🎡 Ouagadougou Wheel: ${spin.slice.label}`);
        hud.toast('Moussa Ouédraogo', `${spin.slice.label}! ${spin.slice.announcement}`);
        persist();
        if (modal === 'ouaga') {
          showScenarioCard(buildOuagaHubCard(state, festival, wheelRotationDeg, false, wheelOutcome, ouagaPhotoUrl));
        }
      }, 2700);
    }
  }

  function openJamestownHub(trig: RouteTrigger | null = null): void {
    if (trig) passed.add(trig.id);
    activeTrigger = trig;
    body.z = 6740;
    body.x = ROAD_HALF + 4.4;
    body.heading = -0.2;
    body.speed = 0;
    modal = 'jamestown';
    mode = 'card';
    cardOpenedAt = performance.now();
    triviaSession = null;
    if (!jamestownPhotoUrl) jamestownPhotoUrl = exactDestinationPhoto('ghana', 'hero-joint');
    showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
  }

  function pickJamestown(id: string): void {
    if (id === 'jt-photo') {
      openPhotoStudioForCurrentSpot();
      return;
    }
    if (id === 'jt-selfie') {
      void openArSelfieBooth({
        initialMode: 'both',
        locationLabel: 'James Fort & Jamestown Lighthouse · Accra',
        countryId: 'ghana',
      });
      return;
    }
    if (id === 'jt-album') {
      openAlbumAndLeaderboard('jamestown');
      return;
    }
    if (id === 'jt-drive') {
      triviaSession = null;
      body.x = LANES.outbound[0];
      body.heading = 0;
      body.z = Math.max(body.z, 6762);
      closeModal();
      body.speed = 9.5;
      persist();
      return;
    }
    if (id === 'jt-hub') {
      triviaSession = null;
      showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
      return;
    }
    if (id === 'jt-trivia-history' || id === 'jt-trivia-travel') {
      triviaSession = TriviaManager.start(id === 'jt-trivia-history' ? 'history' : 'travel');
      showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
      return;
    }
    if (triviaSession && id.startsWith('trivia-opt-')) {
      const idx = Number(id.slice(11));
      triviaSession = TriviaManager.submitAnswer(triviaSession, idx);
      if (triviaSession.lastCorrect) coinSound();
      showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
      return;
    }
    if (triviaSession && id === 'trivia-next') {
      triviaSession = TriviaManager.advance(triviaSession);
      if (triviaSession.completed) {
        const achId = triviaSession.category === 'history' ? 'jamestown-historian' : 'african-travel-scholar';
        unlockFestivalAch(achId);
        grantBonus(triviaSession.totalPoints, triviaSession.correctCount * 15, '🎓 Jamestown Trivia Mastery');
        hud.toast('Kwame Boateng', `Trivia complete! Earned +${triviaSession.totalPoints} Awareness Points in Accra!`);
        persist();
      }
      showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
    }
  }

  function openBassamBeachHub(trig: RouteTrigger | null = null): void {
    if (trig) passed.add(trig.id);
    activeTrigger = trig;
    body.z = 8270;
    body.x = ROAD_HALF + 4.4;
    body.heading = -0.22;
    body.speed = 0;
    modal = 'bassam';
    mode = 'card';
    cardOpenedAt = performance.now();
    if (!beachState) beachState = BeachActivityManager.create(!!state.inventory?.sunsetCollectible);
    const beachTrack = setBeachMusicTrack(beachState.sunsetEnabled ? 'sunset' : 'breeze');
    hud.setMusicTrackLabel(beachTrack.label);
    bassamPhotoUrl = exactDestinationPhoto(
      'cote',
      beachState.sunsetEnabled ? 'seaside-sunset' : 'landmark-panorama',
      beachState.sunsetEnabled,
    );
    unlockFestivalAch('beach-explorer');
    showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
  }

  function pickBassam(id: string): void {
    if (!beachState) beachState = BeachActivityManager.create(!!state.inventory?.sunsetCollectible);
    if (id === 'bassam-photo') {
      openPhotoStudioForCurrentSpot();
      return;
    }
    if (id === 'bassam-selfie') {
      void openArSelfieBooth({
        initialMode: 'both',
        locationLabel: 'Assoyam Beach · Grand-Bassam',
        countryId: 'cote',
      });
      return;
    }
    if (id === 'bassam-album') {
      openAlbumAndLeaderboard('bassam');
      return;
    }
    if (id === 'bassam-drive') {
      beachState.sunsetEnabled = false;
      body.x = LANES.outbound[0];
      body.heading = 0;
      body.z = Math.max(body.z, 8292);
      closeModal();
      body.speed = 9.5;
      persist();
      return;
    }
    if (id === 'bassam-sunset') {
      const toggled = BeachActivityManager.toggleSunset(beachState);
      beachState = toggled.next;
      const track = setBeachMusicTrack(beachState.sunsetEnabled ? 'sunset' : 'breeze');
      hud.setMusicTrackLabel(track.label);
      bassamPhotoUrl = exactDestinationPhoto(
        'cote',
        beachState.sunsetEnabled ? 'seaside-sunset' : 'landmark-panorama',
        beachState.sunsetEnabled,
      );
      if (toggled.grantedCollectible) {
        const inv = state.inventory ?? freshInventory();
        inv.sunsetCollectible = true;
        state.inventory = inv;
        unlockFestivalAch('sunset-memories');
        grantBonus(toggled.awareness, 40, '🌅 Sunset Memories Collectible');
      }
      persist();
      showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
      return;
    }
    if (id === 'bassam-song') {
      const track = cycleCoteBeachTrack();
      hud.setMusicTrackLabel(track.label);
      beachState.lastBanner = `🎵 Assoyam Beach Radio now playing: <b>${track.label}</b>`;
      hud.toast('Mariam Koné', `Playing ${track.label} at Assoyam Beach!`);
      showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
      return;
    }
    if (id === 'bassam-horses') {
      const ride = BeachActivityManager.rideHorses(beachState);
      beachState = ride.next;
      bump(ride.morale, 4, 0, 0, 20);
      unlockFestivalAch('horseback-adventure');
      grantBonus(ride.awareness, 30, '🐎 Grand-Bassam Shoreline Horseback');
      persist();
      showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
      return;
    }
    if (id.startsWith('bassam-eat-')) {
      const mealId = id.slice(11) as BassamMealId;
      const meal = BASSAM_MENU.find((m) => m.id === mealId) ?? BASSAM_MENU[0];
      const inv = state.inventory ?? freshInventory();
      if (inv.foodVouchers > 0) {
        inv.foodVouchers -= 1;
        state.inventory = inv;
      } else {
        state.cash = Math.max(0, Math.round((state.cash - meal.priceUsd) * 100) / 100);
      }
      bump(meal.moraleBoost, meal.staminaBoost, 4, meal.stomachBoost, 35);
      beachState.mealEnjoyed = meal.id;
      beachState.lastBanner = meal.reaction;
      grantBonus(110, 25, `🍽️ Assoyam Seaside Dining: ${meal.name}`);
      persist();
      showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
    }
  }

  function openDakarSummaryCard(): void {
    const names = trip.signatures.length ? trip.signatures.join(', ') : 'none yet';
    const summary = `${formatDay(state.day)}, ${formatClock(state.minutes)} · Cash ${formatUsd(state.cash)} · Campaign ${sampleUsd(state.campaign)} · SAMPLE Charity: Cancer ${formatUsd(raised.cancer)}, Autism ${formatUsd(raised.autism)} · Signatures (${trip.signatures.length}): ${names}`;
    mode = 'ended';
    modal = 'trip';
    body.speed = 0;
    body.z = Math.min(body.z, DAKAR_Z);
    showScenarioCard({
      kicker: `${formatDay(state.day)} · Dakar, Senegal · Journey Complete`,
      title: 'Lagos to Dakar!',
      body: summary,
      choices: [
        { id: 'share-dakar', label: 'View share card', tone: 'alt' },
        { id: 'dakar-album', label: '🏆 Open Journey Memories', tone: 'alt' },
        { id: 'replay', label: 'Drive Lagos to Dakar again', tone: 'go' },
      ],
    });
  }

  function openAlbumAndLeaderboard(
    returnTo: 'drive' | 'festival' | 'jamestown' | 'ouaga' | 'bassam' | 'dakar' = 'drive',
  ): void {
    const safeTarget = passed.has('dakar') ? 'dakar' : returnTo;
    modalReturnTarget = safeTarget;
    modal = 'album';
    mode = 'card';
    body.speed = 0;
    showScenarioCard(buildAlbumCard(state, festival, raised, albumFilter, safeTarget));
  }

  function pickAlbum(id: string): void {
    if (id === 'album-selfie') {
      void openArSelfieBooth({
        initialMode: 'both',
        onDone: () => showScenarioCard(buildAlbumCard(state, festival, raised, albumFilter, modalReturnTarget)),
      });
      return;
    }
    if (id === 'album-use-supplies') {
      const inv = state.inventory ?? freshInventory();
      if (inv.vehicleSupplies > 0) {
        inv.vehicleSupplies -= 1;
        state.inventory = inv;
        state.health = Math.min(100, state.health + 25);
        hud.toast('Chidima', 'Vehicle supply kit fitted! Repair +25% applied cleanly.');
        persist();
      }
      showScenarioCard(buildAlbumCard(state, festival, raised, albumFilter, modalReturnTarget));
      return;
    }
    if (id === 'album-use-voucher') {
      const inv = state.inventory ?? freshInventory();
      if (inv.foodVouchers > 0) {
        inv.foodVouchers -= 1;
        state.inventory = inv;
        bump(10, 20, 4, 25, 0);
        hud.toast('Uju', 'Food voucher redeemed! +20 Stamina for the road!');
        persist();
      }
      showScenarioCard(buildAlbumCard(state, festival, raised, albumFilter, modalReturnTarget));
      return;
    }
    if (id.startsWith('album-filter-')) {
      albumFilter = id.slice(13) as CountryId | 'all';
      showScenarioCard(buildAlbumCard(state, festival, raised, albumFilter, modalReturnTarget));
      return;
    }
    if (modalReturnTarget === 'festival') {
      modal = 'festival';
      mode = 'card';
      if (iceState) renderIceBucketView();
      else if (rpsMatch) renderRpsView();
      else renderMonroviaHub();
      return;
    }
    if (modalReturnTarget === 'jamestown') {
      modal = 'jamestown';
      mode = 'card';
      showScenarioCard(buildJamestownCard(state, festival, triviaSession, jamestownPhotoUrl));
      return;
    }
    if (modalReturnTarget === 'ouaga') {
      modal = 'ouaga';
      mode = 'card';
      showScenarioCard(buildOuagaHubCard(state, festival, wheelRotationDeg, wheelSpinning, wheelOutcome, ouagaPhotoUrl));
      return;
    }
    if (modalReturnTarget === 'bassam') {
      modal = 'bassam';
      mode = 'card';
      if (!beachState) beachState = BeachActivityManager.create(!!state.inventory?.sunsetCollectible);
      showScenarioCard(buildBassamCard(state, festival, beachState, bassamPhotoUrl));
      return;
    }
    if (modalReturnTarget === 'dakar' || passed.has('dakar')) {
      openDakarSummaryCard();
      return;
    }
    closeModal();
  }

  function offerBorderOrRouteEvent(): boolean {
    // Seme 8-window border
    if (!passed.has('seme') && body.z >= SEME_Z - 4) {
      body.z = Math.min(body.z, SEME_Z - 2);
      openScenario(scenarioById(BORDER_ID), false);
      return true;
    }
    // Optional Ghana Seafront Ice Bucket Awareness Stop (Phase 3 · z = 6790)
    if (!passed.has('trig-gh-ice') && body.z >= 6790 && body.z < 6835) {
      passed.add('trig-gh-ice');
      body.speed = 0;
      modal = 'festival';
      mode = 'card';
      iceReturnTo = 'drive';
      iceState = startIceBucket('ghana', 'Accra Seafront Awareness Park', state.crew.driverId);
      renderIceBucketView();
      return true;
    }
    // Subsequent country crossings & expansion landmark hubs from Lomé to Dakar
    for (const trig of ROUTE_TRIGGERS) {
      if (!passed.has(trig.id) && body.z >= trig.z - 2) {
        if (trig.scenarioId === 'ouaga-wheel') {
          openOuagaWheelHub(trig);
          return true;
        }
        if (trig.scenarioId === 'jamestown-stop') {
          openJamestownHub(trig);
          return true;
        }
        if (trig.scenarioId === 'bassam-beach') {
          openBassamBeachHub(trig);
          return true;
        }
        if (trig.scenarioId === 'monrovia-meet') {
          openMonroviaFestival(trig);
          return true;
        }
        body.z = Math.min(body.z, trig.z);
        const def = trig.source === 'catalog' ? scenarioById(trig.scenarioId) : roadEventById(trig.scenarioId);
        openScenario(def, true, trig);
        return true;
      }
    }
    return false;
  }

  function arriveDakar(): void {
    if (passed.has('dakar')) return;
    passed.add('dakar');
    body.speed = 0;
    stopExhaustRumble();
    mode = 'ended';
    modal = 'trip';
    honk();
    hud.burst();

    const journeySlides = collectJourneySelfies(festival.memories);
    const collageSlides = collectCollagePhotos(festival.memories);
    const actualSelfieCount = festival.memories.filter((m) => Boolean(m.photoDataUrl)).length;
    saveVictoryGroupPhoto(festival, state.day, trip.signatures.length, actualSelfieCount);
    persist();

    const names = trip.signatures.length ? trip.signatures.join(', ') : 'none yet';
    const summary = `${formatDay(state.day)}, ${formatClock(state.minutes)} · Cash ${formatUsd(state.cash)} · Campaign ${sampleUsd(state.campaign)} · SAMPLE Charity: Cancer ${formatUsd(raised.cancer)}, Autism ${formatUsd(raised.autism)} · Signatures (${trip.signatures.length}): ${names}`;

    victoryOverlay.start({
      slides: journeySlides,
      collageSlides,
      arrivalUrl: landmarkPhotoUrl(VICTORY_ARRIVAL_IMG),
      celebrationUrl: landmarkPhotoUrl(VICTORY_CELEBRATION_IMG),
      groupPhotoUrl: landmarkPhotoUrl(VICTORY_GROUP_PHOTO_IMG),
      statsSummary: summary,
      onOpenAlbum: () => {
        victoryOverlay.hide();
        openAlbumAndLeaderboard('dakar');
      },
      onShareCard: () => {
        victoryOverlay.hide();
        openDakarSummaryCard();
        hud.showShare(captureShare());
      },
      onReplay: () => {
        victoryOverlay.hide();
        restartTrip();
      },
    });
  }

  function waveOn(): void {
    const stop = fan?.stop;
    if (stop) passed.add(`fan-${stop.id}`);
    fan = null;
    bump(2, 0, -1, 0, 0);
    modal = null;
    mode = 'drive';
    hud.hideCard();
    if (stop) hud.toast(stop.fan, `${profileOf(state.crew.driverId).name} waves. Chidima the car stays on the road.`);
    body.speed = 8;
  }

  function openActivities(): void {
    if (!fan) return;
    fan.phase = 'pick';
    const stop = fan.stop;
    const other = passengerOf(state.crew);
    showTrip({
      kicker: `${countryById(stop.leg).name} · ${stop.place}`,
      title: `Stopped with ${stop.fan}`,
      speaker: stop.fan,
      body: `<b>Landmark:</b> ${stop.landmark}<br/>${stop.storyline}`,
      sceneVisual: fanSceneVisual(stop),
      choices: [
        { id: 'music', label: '🥁 Music Rhythm Beat (+Awareness)', tone: 'go' },
        { id: 'dance', label: '💃 Local Dance Call (+Awareness)', tone: 'alt' },
        { id: 'food', label: `🍲 Share ${stop.dish} (+Stamina & Awareness)`, tone: 'alt' },
        { id: 'fan-swap', label: `🔄 Free driver swap to ${profileOf(other.id).name} (+15 rest)`, tone: 'alt' },
      ],
    });
  }

  function startBeat(): void {
    if (!fan) return;
    fan.phase = 'music';
    fan.beat = 0;
    fan.hits = 0;
    fan.started = performance.now();
    showTrip({
      kicker: 'Music',
      title: 'Tap the beat',
      body: 'Four beats. Tap when the word is NOW.',
      choices: [{ id: 'tap', label: 'Tap', tone: 'go' }],
    });
  }

  function tapBeat(): void {
    if (!fan || fan.phase !== 'music') return;
    const since = performance.now() - fan.started;
    const index = Math.floor(since / 800);
    const onBeat = since % 800 > 480;
    if (onBeat && index >= fan.beat && fan.beat < 4) {
      fan.hits += 1;
      fan.beat = index + 1;
      hud.showCaption(`NOW · ${fan.hits}/4`);
    }
    if (fan.beat >= 4) finishStop(fan.hits >= 2, 'music');
  }

  const DANCE = ['left', 'right', 'clap'] as const;

  function startDance(): void {
    if (!fan) return;
    fan.phase = 'dance';
    fan.step = 0;
    fan.hits = 0;
    askDance();
  }

  function askDance(): void {
    if (!fan) return;
    const want = DANCE[fan.step];
    showTrip({
      kicker: 'Dance',
      title: want === 'clap' ? 'Clap' : `Step ${want}`,
      body: 'Match the call.',
      choices: [
        { id: 'left', label: 'Left', tone: 'alt' },
        { id: 'right', label: 'Right', tone: 'alt' },
        { id: 'clap', label: 'Clap', tone: 'go' },
      ],
    });
  }

  function danceStep(id: string): void {
    if (!fan || fan.phase !== 'dance') return;
    if (id === DANCE[fan.step]) fan.hits += 1;
    fan.step += 1;
    if (fan.step >= DANCE.length) finishStop(fan.hits >= 2, 'dance');
    else askDance();
  }

  function openFood(): void {
    if (!fan) return;
    const dish = fan.stop.dish;
    showTrip({
      kicker: dish,
      title: 'How much?',
      body: `A plate of ${dish}. A full plate costs more time and fills the stomach.`,
      choices: [
        { id: 'small', label: 'Small portion', tone: 'go' },
        { id: 'full', label: 'Full plate', tone: 'alt' },
      ],
    });
  }

  function finishFood(full: boolean): void {
    bump(full ? 10 : 6, full ? -4 : 4, full ? 4 : 8, full ? 40 : 20, full ? 35 : 15);
    finishStop(true, 'food', true);
  }

  function finishStop(ok: boolean, kind: 'music' | 'dance' | 'food', applied = false): void {
    const stop = fan?.stop;
    if (!stop) return;
    passed.add(`fan-${stop.id}`);
    if (!applied) {
      if (kind === 'music') bump(ok ? 12 : 4, ok ? 6 : 0, ok ? 8 : -2, 0, 8);
      if (kind === 'dance') bump(ok ? 10 : 3, ok ? 12 : 2, ok ? 10 : -2, 0, 12);
    }
    if (ok) {
      if (!trip.signatures.includes(stop.fan)) trip.signatures.push(stop.fan);
      chidima.addDonor(stop.fan);
      unlockFestivalAch('cultural-explorer');
      grantBonus(120, 35, `✨ ${stop.fan} Pull-Over Memory`);
      addTravelMemory(festival, {
        id: `mem-fan-${stop.id}`,
        countryId: stop.leg,
        location: `${stop.place} · ${stop.landmark}`,
        eventName: `${stop.fan} Pull-Over (${kind})`,
        characters: `Chidima, Uju & ${stop.fan}`,
        achievement: 'Cultural Explorer',
        day: state.day,
        caption: stop.storyline,
      });
    }
    fan = null;
    modal = null;
    mode = 'drive';
    hud.hideCard();
    hud.hideCaption();
    hud.toast(stop.fan, ok ? `${stop.fan} signs the ribbon on Chidima the car!` : 'A warm stop, then back on the road.');
    body.speed = 6;
    persist();
  }

  function pickTrip(id: string): void {
    if (id === 'wave') return waveOn();
    if (id === 'pull') return openActivities();
    if (id === 'fan-selfie') {
      const stop = fan?.stop;
      void openArSelfieBooth({
        initialMode: 'both',
        locationLabel: stop ? `${stop.place} · ${stop.landmark}` : whereLabel(),
        countryId: stop?.leg ?? state.countryId,
      });
      return;
    }
    if (id === 'fan-swap') {
      const res = applySwap(state.crew, 'rest');
      state.crew = res.crew;
      chidima.setDriver(state.crew.driverId);
      hud.toast(res.speaker, res.line);
      openActivities();
      return;
    }
    if (id === 'music') return startBeat();
    if (id === 'dance') return startDance();
    if (id === 'food') return openFood();
    if (id === 'small') return finishFood(false);
    if (id === 'full') return finishFood(true);
    if (id === 'tap') return tapBeat();
    if (id === 'left' || id === 'right' || id === 'clap') return danceStep(id);
    if (id === 'resume') {
      paused = false;
      modal = null;
      mode = 'drive';
      hud.hideCard();
      return;
    }
    if (id === 'weather-auto') {
      weatherAuto = !weatherAuto;
      persist();
      showPauseCard();
      return;
    }
    if (id === 'replay' || id === 'restart-card') restartTrip();
  }

  function tickFan(): void {
    if (!fan || modal !== 'trip') return;
    if (fan.phase === 'prompt' && performance.now() - fan.started > 5000) {
      waveOn();
      return;
    }
    if (fan.phase === 'music') {
      const since = performance.now() - fan.started;
      const onBeat = since % 800 > 480 && since < 3300;
      hud.showCaption(onBeat ? 'NOW' : 'wait');
      if (since > 3500) finishStop(fan.hits >= 2, 'music');
    }
  }

  function togglePause(): void {
    if (mode === 'title') return;
    if (paused) {
      paused = false;
      if (!fan && mode === 'card' && modal === 'trip') {
        modal = null;
        mode = 'drive';
        hud.hideCard();
      }
      return;
    }
    if (mode !== 'drive' || modal !== null) return;
    paused = true;
    persist();
    showPauseCard();
  }

  function showPauseCard(): void {
    showTrip({
      kicker: `${countryById(state.countryId).name} · Paused`,
      title: 'Paused',
      body: `Active driver: ${profileOf(state.crew.driverId).fullName}. Destination: Dakar (${Math.max(0, Math.round((DAKAR_Z - body.z) / 1000 * 10) / 10)} km remaining in game scale).`,
      choices: [
        { id: 'resume', label: 'Resume', tone: 'go' },
        {
          id: 'weather-auto',
          label: `🌦️ Auto weather: ${weatherAuto ? 'ON' : 'OFF'}`,
          hint: weatherAuto ? 'Rain, storms and Harmattan haze change with the region' : 'Always sunny',
          tone: 'alt',
        },
        { id: 'restart-card', label: 'Restart in Lagos', tone: 'alt' },
      ],
    });
  }

  function restartTrip(): void {
    fan = null;
    paused = false;
    hud.hideShare();
    begin(steer, driveMode, true);
  }

  function whereLabel(): string {
    const station = fuelStationNear(body.x, body.z);
    if (station) return station.place;
    if (body.z >= DAKAR_Z - 60) return 'Dakar Corniche';
    if (body.z >= SENEGAL_Z) return 'Thiès–Dakar road';
    if (body.z >= KARANG_Z - 30) return 'Karang border';
    if (body.z >= GAMBIA_Z) return 'Banjul river strip';
    if (body.z >= KAYES_Z - 30) return 'Kayes corridor';
    if (body.z >= MALI_Z) return 'Bamako–Kayes road';
    if (body.z >= KOUREMALE_Z - 30) return 'Kourémalé post';
    if (body.z >= GUINEA_Z) return 'Fouta Djallon pass';
    if (body.z >= GUINEA_BORDER_Z - 40) return 'Atlantic hotel ridge';
    if (body.z >= LIBERIA_Z) return 'Monrovia highway';
    if (body.z >= LOGOUALE_Z - 30) return 'Liberia border';
    if (body.z >= COTE_Z) return 'Abidjan lagoon road';
    if (body.z >= ELUBO_Z - 30) return 'Elubo border';
    if (body.z >= GHANA_Z) return 'Kumasi–Accra road';
    if (body.z >= PAGA_Z - 30) return 'Paga border';
    if (body.z >= BURKINA_Z) return 'Ouagadougou road';
    if (body.z >= LOME_Z - 40 && body.z < CINKASSE_Z) return 'Lomé Plage';
    if (body.z >= 3360 && body.z < 3680) return 'Aného beach & lagoon';
    if (body.z >= TOGO_Z) return 'Togo coastal road';
    if (body.z >= HILLA_Z - 30) return 'Hillacondji coast';
    if (body.z >= 2760 && body.z < HILLA_Z - 30) return 'Route des Pêches · Ouidah';
    if (body.z >= BENIN_Z) return 'Cotonou Marina Boulev’art';
    if (body.z < 24) return 'Compound gate';
    if (body.z < CITY_END_Z) return 'Lagos traffic';
    if (body.z < 1500) return 'Badagry road';
    return 'Seme border';
  }

  function placeCar(): void {
    const gp = groundVehiclePose(body.z, body.x, body.heading, 1.45, 0.85);
    const hopTilt = hopY > 0.01 ? Math.max(-0.14, Math.min(0.14, hopVy * 0.012)) : 0;
    chidima.group.position.set(gp.x, gp.y + 0.024 + hopY, gp.z);
    chidima.group.rotation.order = 'YXZ';
    chidima.group.rotation.y = gp.rotY;
    chidima.group.rotation.x = gp.rotX - hopTilt;
    chidima.group.rotation.z = gp.rotZ;
  }

  function carWorld(lx: number, ly: number, lz: number): THREE.Vector3 {
    const pose = routePose(body.z, body.x, body.heading);
    const yaw = pose.heading;
    return new THREE.Vector3(
      pose.x + Math.cos(yaw) * lx + Math.sin(yaw) * lz,
      pose.y + ly,
      pose.z - Math.sin(yaw) * lx + Math.cos(yaw) * lz,
    );
  }

  function paintSky(sky: ReturnType<typeof skyAt>, dt: number): void {
    scene.background = null;
    const fog = scene.fog as THREE.FogExp2;
    fog.color.setHex(sky.fog);
    fog.density = sky.fogDensity;
    hemi.color.setHex(sky.ambient);
    hemi.intensity = sky.night > 0.8 ? 0.22 : 0.5 + (1 - sky.night) * 0.48;
    sun.color.setHex(sky.sun);
    // Ride Danfo lights its streets with a strong 2.3 key sun; daytime here now peaks at ~2.1 (was 1.58).
    sun.intensity = (sky.night > 0.8 ? 0.1 : 0.45 + (1 - sky.night) * 1.65) * weatherLook.sunMul;
    hemi.intensity = hemi.intensity * (0.86 + 0.14 * weatherLook.sunMul) + lightningFlash * 1.4;
    const ahead = 14;
    const pose = routePose(body.z, body.x, 0);
    sun.position.set(pose.x + 22, pose.y + sky.sunHeight + 28, pose.z + ahead);
    sun.target.position.set(pose.x, pose.y, pose.z + 6);
    skyRig.update(sky, pose.x, pose.y, pose.z, time, dt, {
      cloud: weatherLook.cloud,
      storm: weatherLook.storm,
      dust: weatherLook.dust,
      flash: lightningFlash,
    });
  }

  function isWindyStretch(z: number): boolean {
    return (
      (z > 720 && z < 1500) ||
      (z > 2100 && z < 3000) ||
      (z > 3520 && z < 4220) ||
      (z > 4700 && z < 5600) ||
      (z > 6050 && z < 7320) ||
      (z > 7740 && z < 8720) ||
      (z > 9120 && z < 10220) ||
      (z > 10580 && z < 11340) ||
      (z > 11700 && z < 12440) ||
      (z > 12800 && z < 13500) ||
      (z > 13850 && z < 14640)
    );
  }

  function aimCamera(dt: number, night: number): void {
    if (qaCam) {
      // QA screenshots only (window.__chidima.qaCamera): a fixed camera, never used in normal play.
      camera.fov = qaCam.fov;
      camera.updateProjectionMatrix();
      camera.position.set(qaCam.x, qaCam.y, qaCam.z);
      camera.lookAt(qaCam.tx, qaCam.ty, qaCam.tz);
      return;
    }
    camera.fov = 68;
    const look = new THREE.Vector3(body.x, 1.0, body.z);
    const followRoad = (): void => {
      const windy = isWindyStretch(body.z);
      if (uturn) {
        const mid = routePose(body.z - 10.5, body.x * 0.45, 0);
        const carP = routePose(body.z, body.x, body.heading);
        camera.fov = 68;
        desired.set(mid.x, mid.y + 4.8, mid.z);
        look.set(carP.x, carP.y + 1.15, carP.z);
        return;
      }
      const dir = Math.cos(body.heading) >= -0.25 ? 1 : -1;
      const back = routePose(
        body.z - dir * (windy ? 12.2 : 9.8),
        body.x * 0.82 + (windy && dir === 1 ? -1.4 : 0),
        body.heading,
      );
      const ahead = routePose(body.z + dir * (windy ? 34 : 20), body.x * 0.65, 0);
      camera.fov = (windy ? 70 : 68) + 4.8 * boostVisualPower;
      desired.set(back.x, back.y + (windy ? 4.8 : 3.45) + hopY * 0.35, back.z);
      look.set(ahead.x, ahead.y + 1.35 + hopY * 0.25, ahead.z);
    };
    const desired = new THREE.Vector3();
    if (shot === 'front' || shot === 'load' || shot === 'front34') {
      desired.copy(shot === 'front34' ? carWorld(-4.4, 1.55, 4.2) : carWorld(4.1, shot === 'load' ? 2.3 : 1.5, 5.0));
      look.copy(carWorld(0, 0.92, 0.2));
    } else if (shot === 'stickers') {
      desired.copy(carWorld(3.2, 1.45, 1.4));
      look.copy(carWorld(0.6, 0.95, 0.2));
    } else if (shot === 'cabin') {
      camera.fov = 42;
      desired.copy(carWorld(0.15, 1.42, 1.05));
      look.copy(carWorld(0, 1.25, 0.05));
    } else if (scripted) {
      const t = (performance.now() - previewT0) / 1000;
      if (celebrated) {
        camera.fov = 46;
        desired.copy(carWorld(-4.4, 1.85, 4.2));
        look.copy(carWorld(0, 1.0, 0));
      } else if (t < 6) {
        camera.fov = 42;
        desired.copy(carWorld(-4.5, 1.6, 4.3));
        look.copy(carWorld(0, 0.92, 0.1));
      } else if (t < PREVIEW_INTRO) {
        camera.fov = 40;
        desired.copy(carWorld(0.15, 1.42, 1.05));
        look.copy(carWorld(0, 1.25, 0.05));
      } else if (t >= PREVIEW_WIND_END && t < PREVIEW_FRENCH_END) {
        camera.fov = 58;
        const back = routePose(body.z - 8, body.x, 0);
        const ahead = routePose(body.z + 22, body.x, 0);
        desired.set(back.x, back.y + 2.8, back.z);
        look.set(ahead.x, ahead.y + 1.2, ahead.z);
      } else {
        followRoad();
      }
    } else if (shot === 'side') {
      desired.copy(carWorld(6.8, 1.4, 0.2));
      look.copy(carWorld(0, 0.92, 0.2));
    } else if (shot === 'rear') {
      desired.copy(carWorld(-3.6, 1.8, -5.0));
      look.copy(carWorld(0, 1.02, -0.2));
    } else if (shot === 'street') {
      if (body.z < 200) {
        body.x = 1.75;
        body.z = 260;
        body.heading = 0;
      }
      desired.set(body.x - 2, 3.0, body.z - 8.5);
      look.set(body.x, 1.05, body.z + 6);
    } else if (shot === 'night') {
      body.x = 1.7;
      body.z = 1742;
      body.heading = 0;
      desired.set(body.x, 1.55, body.z + 1.15);
      look.set(body.x + 0.15, 1.15, body.z + 38);
    } else if (shot === 'border') {
      body.x = 3.2;
      body.z = 1836;
      body.heading = 0.4;
      state.minutes = 22 * 60;
      for (let i = 0; i < 8; i++) world.setWindow(i, 'clean');
      desired.set(2.2, 2.4, 1796);
      look.set(10, 1.6, 1850);
    } else if (mode === 'title') {
      const ang = time * 0.22;
      const lift = camera.aspect < 1 ? 2.6 : 1.75;
      desired.set(body.x + Math.sin(ang) * 6.8, lift, body.z + Math.cos(ang) * 6.8);
      look.set(body.x, 0.95, body.z + 0.2);
    } else if (mode === 'card' && scenario && (scenario.kind === 'border' || scenario.kind === 'checkpoint')) {
      // Cinematic 3D Border & Customs Camera: frames Chidima SUV + Uniformed 3D Customs Officers + Barrier Gate + Overhead Gantry!
      const camBack = routePose(body.z - 8.2, body.x - 3.2, 0);
      const camLook = routePose(body.z + 5.8, 0, 0);
      camera.fov = 64;
      desired.set(camBack.x, camBack.y + 3.45, camBack.z);
      look.set(camLook.x, camLook.y + 1.85, camLook.z);
    } else if (mode === 'card' && modal === 'photo' && photoSession) {
      TravelCameraManager.applyCameraFrame(camera, carWorld, photoSession.angle, photoSession.landmarkSide);
      return;
    } else if (mode === 'card' && modal === 'ouaga') {
      const camBack = routePose(body.z - 8.6, body.x + 5.2, 0);
      const camLook = routePose(body.z + 3.2, -(ROAD_HALF + 14.5), 0);
      camera.fov = 64;
      desired.set(camBack.x, camBack.y + 4.2, camBack.z);
      look.set(camLook.x, camLook.y + 6.5, camLook.z);
    } else if (mode === 'card' && modal === 'jamestown') {
      const camBack = routePose(body.z - 8.8, body.x - 4.8, 0);
      const camLook = routePose(body.z + 2.5, ROAD_HALF + 13.5, 0);
      camera.fov = 64;
      desired.set(camBack.x, camBack.y + 4.2, camBack.z);
      look.set(camLook.x, camLook.y + 6.8, camLook.z);
    } else if (mode === 'card' && modal === 'bassam') {
      const camBack = routePose(body.z - 9.4, body.x - 4.8, 0);
      const camLook = routePose(body.z + 4.8, ROAD_HALF + 11.5, 0);
      camera.fov = 64;
      desired.set(camBack.x, camBack.y + 3.8, camBack.z);
      look.set(camLook.x, camLook.y + 2.2, camLook.z);
    } else if (mode === 'card' && modal === 'festival') {
      // Monrovia RV Camp Fan Photo Angle: frames Chidima SUV pulled beside the RVs, festoon lights & 10 waving fans!
      const camBack = routePose(body.z - 8.8, body.x - 5.2, 0);
      const camLook = routePose(body.z + 4.8, ROAD_HALF + 8.6, 0);
      camera.fov = 64;
      desired.set(camBack.x, camBack.y + 3.55, camBack.z);
      look.set(camLook.x, camLook.y + 1.65, camLook.z);
    } else followRoad();
    if (night > 0.5 && mode !== 'title' && !shot && !scripted) desired.y += 0.3;
    camera.updateProjectionMatrix();
    const jumpSnap = desired.distanceToSquared(camera.position) > 45 * 45;
    const follow = shot || mode === 'title' || scripted || jumpSnap ? 1 : 1 - Math.pow(0.012, dt);
    camera.position.lerp(desired, follow);
    camera.lookAt(look);
  }

  /**
   * Visual upgrade (Dec 2026): denser roadside towns and grass, placed only where no existing scenery stands.
   * Runs once after the whole world is built; adds a few hundred merged meshes, nothing that moves.
   */
  function buildRoadsideScenery(): void {
    const t0 = performance.now();
    const dynamicRoots = new Set<THREE.Object3D>([chidima.group, skyRig.group, ...traffic.map((c) => c.mesh)]);
    const others = scene.children.filter(
      (o) => !dynamicRoots.has(o) && o.name !== 'static-batch' && !(o as THREE.Light).isLight,
    );
    const all: Footprint[] = [...routeSceneryFootprints];
    collectFootprints(others, { minSize: 0.3, maxSize: 120 }, all);
    const big = new FootprintGrid();
    const solid = new FootprintGrid();
    for (const f of all) {
      const size = Math.max(f.maxX - f.minX, f.maxZ - f.minZ);
      if (size >= 6.5) big.add(f);
      if (size >= 1.6) solid.add(f);
    }
    const coastal = (z: number, dx: number) => coastalDepthAt(z, dx) !== null;
    shopFrontAnchors.length = 0;
    const towns = buildRoadsideTowns(scene, { grid: big, coastal });
    // Grass must also avoid the new buildings.
    for (const f of towns.placed) solid.add(f);
    // LED billboards: placed now (so grass and later scenery avoid them); their ads attach once ads.json loads.
    const boardFootprints: Footprint[] = [];
    adBoardSpots = planBoards(big, coastal, boardFootprints);
    for (const f of boardFootprints) solid.add(f);
    adBannerSpots = planBanners(shopFrontAnchors);
    const tufts = buildGroundCover(scene, {
      z0: 720,
      z1: ROAD_END_Z - 40,
      blocked: (x, z) => solid.hitsPoint(x, z),
      coastal,
      skipZ: (z) => (z > BRIDGE.z0 - 14 && z < BRIDGE.z1 + 14) || (z > NIGHT_Z - 10 && z < 1990),
    });
    if (import.meta.env.DEV) {
      console.info(
        `[visual-upgrade] ${towns.buildings} roadside buildings in ${towns.drawCalls} meshes, ${tufts} grass tufts, ${adBoardSpots.length} LED boards, ${adBannerSpots.length} banners, ${Math.round(performance.now() - t0)} ms`,
      );
    }
  }

  function hitsWorld(x: number, z: number): boolean {
    if (z < -1.2 || z > ROAD_END_Z - 4) return true;
    if (Math.abs(x) > 36) return true;
    return world.colliders.some((box) => overlaps(box, x, z, CAR_RADIUS));
  }

  function hitsTraffic(x: number, z: number, cars: TrafficCar[]): boolean {
    if (z < 18) return false;
    // Hopping high clears low vehicles & hazards just like Ride Danfo
    if (hopY > 1.35) return false;
    const sinH = Math.abs(Math.sin(body.heading));
    const cosH = Math.abs(Math.cos(body.heading));
    const playerHalfW = cosH * 0.98 + sinH * 2.38;
    const playerHalfL = sinH * 0.98 + cosH * 2.38;

    return cars.some((car) => {
      const halfW = car.width * 0.5 + playerHalfW + 0.12;
      const halfL = car.length * 0.5 + playerHalfL + 0.18;
      return Math.abs(x - car.x) < halfW && Math.abs(z - car.z) < halfL;
    });
  }

  function dressNightShot(): void {
    nightDressed = true;
    const spots = [
      { i: 0, x: 2.1, z: 1788 },
      { i: 1, x: 6.1, z: 1815 },
      { i: 2, x: 6.1, z: 1772 },
    ];
    for (const spot of spots) {
      const car = traffic[spot.i];
      if (!car) continue;
      car.x = spot.x;
      car.z = spot.z;
      const gp = groundVehiclePose(car.z, car.x, 0, car.halfWheelbase, car.width * 0.44);
      car.mesh.position.set(gp.x, gp.y + 0.024, gp.z);
      car.mesh.rotation.set(gp.rotX, gp.rotY, gp.rotZ, 'YXZ');
    }
  }

  function nearAnyBorder(z: number): boolean {
    if (Math.abs(z - BORDER_STOP_Z) < 45) return true;
    return ROUTE_TRIGGERS.some((t) => t.nextCountry && Math.abs(z - t.z) < 45);
  }

  function nearAnyFanStop(z: number): boolean {
    return FAN_STOPS.some((s) => Math.abs(z - s.z) < 45);
  }

  function stopAndSwapDriversNow(): void {
    body.speed = 0;
    uturn = null;
    const place = classifyPlace({
      nearFuel: nearFuel(body.x, body.z),
      nearRest: nearAnyFanStop(body.z) || fan !== null,
      atBorder: nearAnyBorder(body.z),
      overnight: false,
    });
    const result = applySwap(state.crew, place);
    state.crew = result.crew;
    fatigueWarned = false;
    fatigueZeroCooldown = 10;
    state.minutes += result.minutes;
    while (state.minutes >= 24 * 60) {
      state.day += 1;
      state.minutes -= 24 * 60;
    }
    chidima.setDriver(state.crew.driverId);
    hud.toast(result.speaker, result.line);
    hud.pilotNotice(`🔄 Swapped to ${profileOf(state.crew.driverId).name}!`, 1800);
    persist();
  }

  function requestSwap(overnight: boolean): void {
    const atFreeStop = nearFuel(body.x, body.z) || nearAnyBorder(body.z) || nearAnyFanStop(body.z) || fan !== null;
    const place = classifyPlace({
      nearFuel: nearFuel(body.x, body.z),
      nearRest: nearAnyFanStop(body.z) || fan !== null,
      atBorder: nearAnyBorder(body.z),
      overnight,
    });
    const gate = canRequestSwap({
      speed: body.speed,
      inTraffic:
        !atFreeStop &&
        traffic.some((car) => {
          const dx = car.x - body.x;
          const dz = car.z - body.z;
          return dx * dx + dz * dz < 64;
        }),
      atCheckpoint: mode === 'card' && modal === 'scenario',
    });
    if (!gate.ok) {
      const action =
        gate.block === 'moving' || gate.block === 'traffic'
          ? { label: '🛑 Stop & Swap Drivers', onClick: () => stopAndSwapDriversNow() }
          : undefined;
      hud.toast(gate.speaker, gate.line, action);
      return;
    }
    const result = applySwap(state.crew, place);
    state.crew = result.crew;
    state.minutes += result.minutes;
    while (state.minutes >= 24 * 60) {
      state.day += 1;
      state.minutes -= 24 * 60;
    }
    chidima.setDriver(state.crew.driverId);
    hud.toast(result.speaker, result.line);
    persist();
  }

  function resize(): void {
    const w = hud.view.clientWidth || window.innerWidth;
    const h = hud.view.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
  }

  function persist(): boolean {
    const phase: Phase =
      mode === 'title'
        ? 'title'
        : mode === 'drive'
          ? 'drive'
          : mode === 'card' && scenario?.id === BORDER_ID
            ? 'border'
            : mode === 'ended'
              ? 'ended'
              : 'drive';
    const preservedSnapshot = isResumableSnapshot(save.snapshot) ? save.snapshot : null;
    const data: SaveData = {
      v: 1,
      steer,
      driveMode,
      festival: {
        ...festival,
        memories: [...festival.memories],
        unlockedAchievements: [...festival.unlockedAchievements],
        leaderboard: {
          ...festival.leaderboard,
          byCountry: { ...festival.leaderboard.byCountry },
        },
      },
      raised: { ...raised },
      weatherAuto,
      graphicsQuality,
      musicMuted: isMusicMuted(),
      musicVol: getMusicVolume(),
      voiceMuted: isVoiceMuted(),
      voiceVol: getVoiceVolume(),
      sfxMuted: isSfxMuted(),
      sfxVol: getSfxVolume(),
      snapshot:
        debugWarpSession || phase === 'title'
          ? preservedSnapshot
          : {
              state: {
                ...state,
                donorNames: [...state.donorNames],
                skills: [...state.skills],
                flags: { ...state.flags },
                inventory: state.inventory ? { ...state.inventory } : freshInventory(),
              },
              pose: { x: body.x, z: body.z, heading: body.heading },
              phase,
              scenarioId: scenario?.id ?? null,
              station: run?.station ?? 0,
              clean: run?.clean ?? true,
              receipts: run?.receipts ?? 0,
              cashAtStart: run?.cashAtStart ?? state.cash,
              runMinutes: run?.minutes ?? state.minutes,
              runStatus: run?.status ?? mode,
              weather: { ...weather },
            },
    };
    const ok = writeSave(data);
    save.steer = steer;
    save.driveMode = driveMode;
    save.festival = data.festival;
    save.raised = data.raised;
    save.weatherAuto = weatherAuto;
    save.snapshot = data.snapshot;
    return ok;
  }

  function restore(snapshot: NonNullable<SaveData['snapshot']>): void {
    state = {
      ...freshState(),
      ...snapshot.state,
      donorNames: [...(snapshot.state.donorNames ?? [])],
      skills: [...(snapshot.state.skills ?? [])],
      flags: { ...(snapshot.state.flags ?? {}) },
      inventory: { ...freshInventory(), ...(snapshot.state.inventory ?? {}) },
      crew: snapshot.state.crew ?? freshCrew(),
    };
    body = { x: snapshot.pose.x, z: snapshot.pose.z, heading: snapshot.pose.heading, speed: 0 };
    weather = snapshot.weather ? { ...snapshot.weather } : createWeather(newSeed(), regionForCountry(legAt(body.z)));
    weatherLook = currentLook(weather);
    if (body.z >= SEME_Z) {
      passed.add('seme');
      world.setBarrierOpen(true);
    }
    for (const trig of ROUTE_TRIGGERS) {
      if (body.z > trig.z + 5) passed.add(trig.id);
    }
    for (const name of state.donorNames) chidima.addDonor(name);
    chidima.setDriver(state.crew.driverId);
    if (snapshot.phase === 'ended') {
      mode = 'ended';
      world.setBarrierOpen(true);
    } else if (snapshot.phase === 'border' && snapshot.scenarioId) {
      openScenario(scenarioById(snapshot.scenarioId), true);
      if (run) {
        run.station = Math.min(snapshot.station, Math.max(0, (scenario?.stations.length ?? 1) - 1));
        run.clean = snapshot.clean;
        run.receipts = snapshot.receipts;
        run.cashAtStart = snapshot.cashAtStart;
        run.minutes = snapshot.runMinutes;
        paintBorder(run);
        presentStation();
      }
    } else mode = 'drive';
  }

  function syncApi(): void {
    void api;
  }
}

function overlaps(box: AABB, x: number, z: number, r: number): boolean {
  if (box.live === false) return false;
  const cx = Math.min(Math.max(x, box.minX), box.maxX);
  const cz = Math.min(Math.max(z, box.minZ), box.maxZ);
  const dx = x - cx;
  const dz = z - cz;
  return dx * dx + dz * dz < r * r;
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}
