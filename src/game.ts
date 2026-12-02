import * as THREE from 'three';
import { honk, unlockAudio } from './audio/horn';
import { startMusic, setMusicZone } from './audio/music';
import { renderPortraits } from './characters/figures';
import { CHARITY_GOAL, SAMPLE_RAISED, TIER_FEE, splitFee } from './charity/config';
import { shareCard } from './charity/share';
import { freshCrew } from './characters/profiles';
import { applySwap, canRequestSwap, classifyPlace, overnightRest } from './characters/swap';
import { clockFromProgress, formatClock, formatDay } from './core/clock';
import {
  applyFuel,
  clampHealth,
  formatUsd,
  freshState,
  fuelBurn,
  hurt,
  quoteFuelInCountry,
  TANK_LITRES,
} from './core/economy';
import { startLoop } from './core/loop';
import { loadSave, writeSave, type Phase, type SaveData } from './core/save';
import { replaceState } from './core/state';
import type { GameState, SteerMode } from './core/types';
import { skyAt } from './render/sky';
import { scenarioById } from './scenarios/catalog';
import { roadEventById } from './scenarios/road-events';
import { choose, currentStation, outcomeCopy, outcomeEffects, startRun } from './scenarios/runner';
import type { Effects, RunState, ScenarioDef } from './scenarios/types';
import { mountHud, type CardModel } from './ui/hud';
import { reviewName, type SponsorTier } from './sponsors/logo';
import { createChidima, seedPreviewSponsors } from './vehicle/chidima';
import { createControls } from './vehicle/controls';
import { CAR_RADIUS, stepDrive, type Body } from './vehicle/physics';
import { countryById, formatLocalFuel } from './world/countries';
import { buildLagos, type AABB } from './world/lagos';
import {
  BORDER_STOP_Z,
  CITY_END_Z,
  FUEL_Z,
  NIGHT_Z,
  ROAD_END_Z,
  nearFuel,
  onAsphalt,
  ROAD_HALF,
} from './world/roads';
import { routePose } from './world/route';
import { BENIN_Z, FAN_STOPS, HILLA_Z, LOME_Z, SEME_Z, TOGO_Z, lineAt, type FanStop } from './trip/legs';
import { createTraffic, updateTraffic, type TrafficCar } from './world/traffic';

type Mode = 'title' | 'drive' | 'card' | 'cine' | 'ended';
type Modal = 'fuel' | 'jerrycan' | 'scenario' | 'fail' | 'journey' | 'trip' | null;

const BORDER_ID = 'eight-point-border';

export function startGame(root: HTMLElement): void {
  const hud = mountHud(root);
  const stage = root.querySelector('.stage') as HTMLElement;
  const save = loadSave();
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const preview = params.get('preview') === '1';
  const reel = params.get('reel') === '1';
  const hold = params.get('hold') === '1';
  const scripted = preview && !params.has('at') && !hold;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(hud.view.clientWidth, hud.view.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  hud.view.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xf3e2c4, 0.0032);
  const clouds = cloudLayer();
  scene.add(clouds);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
  const hemi = new THREE.HemisphereLight(0xd7ecff, 0x8a5a32, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);

  const world = buildLagos(scene);
  const traffic = createTraffic();
  for (const car of traffic) scene.add(car.mesh);
  const chidima = createChidima();
  seedPreviewSponsors(chidima);
  scene.add(chidima.group);
  wireSponsorMock();

  const controls = createControls(renderer.domElement);
  controls.attachHold(hud.pads.left, 'left');
  controls.attachHold(hud.pads.right, 'right');
  controls.attachHold(hud.pads.gas, 'gas');
  controls.attachHold(hud.pads.brake, 'brake');
  controls.attachWheel(hud.pads.wheel);
  hud.pads.horn.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    honk();
  });
  hud.pads.swap.addEventListener('click', () => requestSwap(false));

  let state: GameState = freshState();
  let body: Body = { x: 1.75, z: 4, heading: 0, speed: 0 };
  let mode: Mode = 'title';
  let modal: Modal = null;
  let scenario: ScenarioDef | null = null;
  let run: RunState | null = null;
  let steer: SteerMode = save.steer;
  let time = 0;
  let impactCooldown = 0;
  let fuelSnooze = 0;
  let fixLatch = false;
  let cineT = 0;
  let cineKind: 'win' | 'scraped' | 'quiet' = 'win';
  const said = new Set<string>();
  let nightDressed = false;
  const raised = { ...SAMPLE_RAISED };
  let liveryOn = false;
  let celebrated = false;
  let celeAt = 0;
  let shared = false;
  let paused = false;
  let timeSlip = 0;
  const trip = { morale: 70, stamina: 80, stomach: 30, signatures: [] as string[] };
  const passed = new Set<string>();
  let fan: { stop: FanStop; phase: 'prompt' | 'pick' | 'music' | 'dance'; started: number; beat: number; hits: number; step: number } | null = null;
  const previewT0 = performance.now();
  const PREVIEW_INTRO = 11;
  const PREVIEW_LAGOS_END = 18;
  const PREVIEW_WIND_END = 48;
  const PREVIEW_FRENCH_END = 53;

  hud.setSteerMode(steer);
  controls.setMode(steer);
  hud.onStart = (next, fresh) => begin(next, fresh);
  hud.onChoice = (id) => pick(id);
  if (params.get('livery') === '1') {
    chidima.setCharityLivery();
    liveryOn = true;
    raised.cancer = CHARITY_GOAL.cancer;
  }
  if (shot) {
    hud.setDriveHidden(true);
    hud.hideTitle();
  } else if (preview || reel) {
    const at = reel ? 30 : Number(params.get('at') || 4);
    body.z = at;
    body.x = 1.75;
    state.fuel = 70;
    mode = 'drive';
    hud.hideTitle();
    unlockAudio();
    startMusic();
  } else {
    hud.showTitle({ continueSave: !!save.snapshot });
  }

  const portraits = renderPortraits(renderer);
  hud.setPortraits(portraits);
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (event) => {
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') togglePause();
  });
  startLoop(tick);

  const api = {
    state,
    get body() {
      return body;
    },
    skipToBorder() {
      if (mode === 'title') begin(steer, true);
      body.x = 1.8;
      body.z = BORDER_STOP_Z - 8;
      body.speed = 0;
      state.minutes = 17 * 60;
    },
    fillTank() {
      state.fuel = TANK_LITRES;
    },
    jump(z: number) {
      if (mode === 'title') begin('pedals', true);
      if (z >= SEME_Z) passed.add('seme');
      if (z >= HILLA_Z) passed.add('hilla');
      if (z >= LOME_Z) passed.delete('lome');
      body.z = z;
      body.x = 1.75;
      body.speed = 0;
      mode = 'drive';
      modal = null;
      fan = null;
      paused = false;
      state.countryId = z >= TOGO_Z ? 'togo' : z >= BENIN_Z ? 'benin' : 'nigeria';
      hud.hideTitle();
      hud.hideCard();
    },
    captureShare,
    portraits,
    frame: shot,
  };
  (window as unknown as { __chidima?: typeof api }).__chidima = api;

  function begin(next: SteerMode, fresh: boolean): void {
    unlockAudio();
    startMusic();
    hud.onChoice = (id) => pick(id);
    steer = next;
    controls.setMode(steer);
    hud.setSteerMode(steer);
    if (!fresh && save.snapshot) restore(save.snapshot);
    else {
      state = freshState();
      body = { x: 1.75, z: 4, heading: 0, speed: 0 };
      mode = 'drive';
      said.clear();
      passed.clear();
      fan = null;
      paused = false;
      timeSlip = 0;
      trip.morale = 70;
      trip.stamina = 80;
      trip.stomach = 30;
      trip.signatures = [];
      world.setBarrierOpen(false);
    }
    hud.onPause = togglePause;
    hud.onRestart = restartTrip;
    syncApi();
    hud.hideTitle();
    hud.hideCard();
    if (mode === 'drive') {
      hud.toast('Uncle Bayo', 'Go well. The tank will not do Seme. A man with no desk is not the border.');
      said.add('gate');
    }
    persist();
  }

  function tick(dt: number): void {
    time += dt;
    fuelSnooze = Math.max(0, fuelSnooze - dt);
    impactCooldown = Math.max(0, impactCooldown - dt);
    const input = controls.sample();
    if (controls.hornEdge()) honk();

    if (!shot && mode === 'drive' && !paused) {
      if (reel) driveReel();
      else if (scripted) scriptPreview();
      else if (preview && hold) {
        body.speed = 0;
        previewSubs();
      } else if (preview) {
        const gas = body.z > 1748 ? -1 : 1;
        const steerFix = Math.max(-1, Math.min(1, (1.75 - body.x) * 0.9));
        drive(dt, gas, steerFix);
      } else drive(dt, input.throttle, input.steer);
    }
    else if (!shot && mode === 'cine') playCinematic(dt);

    placeCar();
    setMusicZone(body.z);
    chidima.setSteer(mode === 'drive' ? input.steer : 0);
    chidima.setRoll(body.speed, dt);
    const semeNight = body.z >= NIGHT_Z && body.z < 2000;
    const sky = skyAt(semeNight ? 22 * 60 : state.minutes);
    chidima.setLamps(sky.night, input.throttle < -0.2 && mode === 'drive');
    paintSky(sky);
    if (scripted && celebrated) {
      sun.intensity = 1.2;
      hemi.intensity = 0.8;
    }
    world.update(time);
    if (shot === 'night' && !nightDressed) dressNightShot();
    updateTraffic(traffic, body.z, dt, mode !== 'drive' || hold);
    aimCamera(dt, sky.night);
    hud.knob.style.transform = `translate(calc(-50% + ${controls.wheelVisual() * 34}px), -50%)`;

    stage.classList.toggle('playing', mode !== 'title');
    stage.classList.toggle('modal', mode !== 'drive');
    controls.setPaused(mode !== 'drive');

    if (!shot) {
      hud.setStats(state, Math.abs(body.speed) * 3.6, whereLabel());
      hud.setCharity(raised.cancer, raised.autism, CHARITY_GOAL.cancer, CHARITY_GOAL.autism);
      hud.setVitals(trip.morale, trip.stamina, state.crew.chidima.fatigue, trip.stomach);
      hud.drawMap(body.z, LOME_Z, FUEL_Z);
      tickFan();
    }
    renderer.render(scene, camera);
  }

  function drive(dt: number, throttle: number, steerInput: number): void {
    const thirsty = state.fuel <= 0.05;
    const throttleLive = thirsty && throttle > 0 ? 0 : throttle;
    const env = {
      maxForward: preview ? 34 : 28,
      offRoad: body.z > 20 && !onAsphalt(body.x, body.z, 0.4),
      blocked: (x: number, z: number) => hitsWorld(x, z) || (!preview && hitsTraffic(x, z, traffic)),
    };
    const step = stepDrive(body, { throttle: throttleLive, steer: steerInput }, env, dt);
    body = step.body;
    if (!thirsty) state.fuel = Math.max(0, state.fuel - fuelBurn(Math.abs(body.speed), Math.max(0, throttle), dt));
    else body.speed *= 0.92;

    if (step.impact && impactCooldown <= 0 && Math.abs(body.speed) > 1) {
      state = hurt(state, 7);
      impactCooldown = 0.7;
      hud.toast('Chidima the car', 'That one hurt. The orange flank is not a bumper.');
    }
    state.minutes = clockFromProgress(Math.min(1, Math.max(0, body.z / LOME_Z))) + timeSlip;
    if (state.minutes >= 24 * 60) {
      state.day += 1;
      state.minutes -= 24 * 60;
      timeSlip -= 24 * 60;
    }
    if (preview) {
      previewSubs();
      charityBeat();
    }
    else speakBeats();

    if (preview) return;
    if (nearFuel(body.x, body.z) && Math.abs(body.speed) < 2.2 && fuelSnooze <= 0 && modal === null) {
      openFuel();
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
    hud.showSub(sub.local, sub.en);
    if (offerFan()) return;
    if (offerBorder()) return;
    if (body.z >= LOME_Z) arriveLome();
  }

  function openFuel(): void {
    modal = 'fuel';
    mode = 'card';
    const full = quoteFuelInCountry(state.fuel, state.cash, 999, 'nigeria');
    const top = quoteFuelInCountry(state.fuel, state.cash, 20, 'nigeria');
    showScenarioCard({
      kicker: `${formatDay(state.day)} · Badagry road`,
      title: 'Green canopy',
      speaker: 'Pump attendant',
      body: `${formatLocalFuel('nigeria')} — ${formatUsd(full.pricePerLitre)} a litre in the purse. The tank holds ${state.fuel.toFixed(0)} of ${TANK_LITRES} litres.`,
      choices: [
        { id: 'fill', label: full.tankFull ? 'The tank is full' : `Fill it · ${formatUsd(full.cost)} · ${full.litres.toFixed(0)} L`, tone: 'go' },
        { id: 'top', label: `Add 20 L · ${formatUsd(top.cost)}`, tone: 'alt' },
        { id: 'leave', label: 'Not now', tone: 'alt' },
      ],
    });
  }

  function openJerrycan(): void {
    modal = 'jerrycan';
    mode = 'card';
    const can = quoteFuelInCountry(state.fuel, state.cash, 12, 'nigeria');
    const choices: CardModel['choices'] = [];
    if (can.litres >= 4) {
      choices.push({ id: 'can', label: `Buy ${can.litres.toFixed(0)} L from a passing driver · ${formatUsd(can.cost)}`, tone: 'go' });
    } else {
      choices.push({ id: 'gift', label: 'He leaves a can. Four litres. He will not take money.', tone: 'go' });
    }
    showScenarioCard({
      kicker: 'Out of petrol',
      title: 'The gauge is done',
      speaker: 'A danfo driver',
      body: 'Chidima the car rolls to a stop. The Badagry pump is behind you, or a can is in his hand.',
      choices,
    });
  }

  function openScenario(next: ScenarioDef, keepClock = false): void {
    scenario = next;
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
    const station = currentStation(scenario, run);
    if (!station) return;
    const half = run.cashAtStart * 0.5;
    showScenarioCard({
      kicker: scenario.kind === 'border' ? `Window ${run.station + 1} of ${scenario.stations.length}` : scenario.title,
      title: station.title,
      speaker: station.speaker,
      clock: formatClock(run.minutes),
      cash: `${formatUsd(run.cash)} · half is ${formatUsd(half)}`,
      body: station.body,
      choices: station.choices.map((choice, index) => ({
        id: choice.id,
        label: choice.label,
        hint: choice.hint,
        tone: index === 0 && choice.intent !== 'official' && choice.intent !== 'win' ? 'warn' : choice.intent === 'official' || choice.intent === 'win' ? 'go' : 'alt',
      })),
    });
  }

  function pick(id: string): void {
    if (id === 'close-journey') {
      hud.hideCard();
      if (mode === 'card' && modal === 'journey') {
        mode = 'title';
        modal = null;
      }
      return;
    }
    if (modal === 'trip') return pickTrip(id);
    if (modal === 'fuel') return pickFuel(id);
    if (modal === 'jerrycan') return pickCan(id);
    if (modal === 'fail') return pickFail(id);
    if (modal === 'scenario' && scenario && run) return pickScenario(id);
  }

  function pickFuel(id: string): void {
    if (id === 'fill' || id === 'top') {
      const quote = quoteFuelInCountry(state.fuel, state.cash, id === 'fill' ? 999 : 20, 'nigeria');
      if (quote.litres > 0) {
        replaceState(state, applyFuel(state, quote));
        hud.toast('Pump attendant', `${quote.litres.toFixed(0)} litres. ${formatUsd(quote.cost)} out of the purse.`);
      }
    }
    fuelSnooze = 6;
    closeModal();
  }

  function pickCan(id: string): void {
    if (id === 'can') {
      const quote = quoteFuelInCountry(state.fuel, state.cash, 12, 'nigeria');
      replaceState(state, applyFuel(state, quote));
    } else {
      state.fuel = Math.min(TANK_LITRES, state.fuel + 4);
    }
    closeModal();
    hud.toast('The road', 'The engine takes. Seme is still west.');
  }

  function pickScenario(id: string): void {
    if (!scenario || !run) return;
    const before = run.effects.length;
    run = choose(scenario, run, id);
    state.cash = run.cash;
    state.minutes = run.minutes;
    state.contacts = run.contacts;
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
    if (scenario.id !== BORDER_ID) {
      closeModal();
      hud.toast(scenario.title, outcomeCopy(scenario, run.status));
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
      label: 'Roll into Benin without the celebration',
      tone: canRetry ? 'alt' : 'warn',
    });
    showScenarioCard({
      kicker: `${formatDay(state.day)} · the barrier is down`,
      title: run.status === 'fail-time' ? 'Midnight on the line' : 'The purse broke',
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
      startCine('You roll into Benin with the day already behind you. No names go on the car.');
      return;
    }
    openScenario(scenarioById(BORDER_ID), false);
  }

  function startCine(text: string): void {
    modal = null;
    mode = 'cine';
    cineT = 0;
    state.countryId = 'benin';
    world.setBarrierOpen(true);
    hud.hideCard();
    hud.showCaption(text);
  }

  function playCinematic(dt: number): void {
    cineT += dt;
    body.speed = Math.min(8, body.speed + 6 * dt);
    body.heading += (0 - body.heading) * Math.min(1, dt * 2);
    body.z += body.speed * dt;
    body.x += (1.8 - body.x) * Math.min(1, dt * 2);
    if (body.z > 1968 || cineT > 12) {
      body.speed = 0;
      body.z = Math.min(body.z, 1972);
      mode = 'ended';
      hud.hideCaption();
      showScenarioCard({
        kicker: `${formatDay(state.day)} · ${countryById(state.countryId).name}`,
        title: cineKind === 'win' ? 'Benin, and the purse still breathes' : 'Across, without the celebration',
        body:
          cineKind === 'win'
            ? `Chidima the car is in Benin. ${formatUsd(state.cash)} still in the glove box. The campaign reads ${formatUsd(state.campaign)}. The next road is not built yet.`
            : `The barrier let you through. ${formatUsd(state.cash)} left. Day ${state.day}. The donor board stays blank.`,
        clock: formatClock(state.minutes),
        cash: formatUsd(state.cash),
        choices: [{ id: 'replay', label: 'Drive the compound again', tone: 'go' }],
      });
      modal = 'fail';
      persist();
    }
  }

  function showScenarioCard(card: CardModel): void {
    if (card.choices.some((choice) => choice.id === 'replay')) {
      const original = hud.onChoice;
      hud.onChoice = (id) => {
        if (id === 'replay') {
          hud.onChoice = original;
          hud.hideCard();
          mode = 'title';
          modal = null;
          begin(steer, true);
          return;
        }
        original(id);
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

  function wireSponsorMock(): void {
    const panel = document.querySelector('#dev-panel') as HTMLElement;
    const nameInput = document.querySelector('#dev-name') as HTMLInputElement;
    const tierInput = document.querySelector('#dev-tier') as HTMLSelectElement;
    const note = document.querySelector('#dev-note') as HTMLElement;
    document.querySelector('#btn-dev')?.addEventListener('click', () => panel.classList.toggle('hidden'));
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
        ? `Mock payment accepted. ${nameInput.value.trim()} is on Chidima the car. No charge.`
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
  }

  function captureShare(): string {
    return shareCard(renderer.domElement, {
      cancer: raised.cancer,
      autism: raised.autism,
      goalCancer: CHARITY_GOAL.cancer,
      goalAutism: CHARITY_GOAL.autism,
      place: whereLabel(),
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
      hud.showSub('Oga, pure water! Hold your right.', 'Boss, pure water. Stay right. — Pidgin');
    } else if (t < 28) {
      const u = (t - 14) / 14;
      body.z = 2150 + u * 700;
      body.speed = 24;
      reelCard = false;
      hud.hideCard();
      hud.showSub('Bienvenue à Cotonou.', 'Welcome to Cotonou. — French');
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
      body.z = 3500 + u * 800;
      body.speed = 24;
      reelCard = false;
      hud.hideCard();
      hud.showSub('Bienvenue au Togo.', 'Welcome to Togo. — French');
    }
  }

  function scriptPreview(): void {
    const t = (performance.now() - previewT0) / 1000;
    body.x = 1.75;
    if (t < 6) {
      body.z = 36;
      body.heading = 0.35;
      body.speed = 0;
      hud.showSub('Oga, pure water! Hold your right.', 'Boss, pure water! Stay in the right lane. — Pidgin');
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
    const lines = [
      { z: 40, local: 'Oga, pure water! Hold your right.', en: 'Boss, pure water! Stay in the right lane. — Pidgin' },
      { z: 160, local: 'Ẹ lọ sílẹ̀. Ẹ má ṣe yára jù.', en: 'Go well. Do not rush. — Yoruba' },
      { z: 520, local: 'Danfo dey full! Shift small, abeg.', en: 'The bus is packed. Move over a little, please. — Pidgin' },
      { z: 1680, local: 'Papiers, s’il vous plaît. Huit guichets.', en: 'Papers, please. Eight windows. — French' },
    ];
    let line = lines[0];
    for (const next of lines) if (body.z >= next.z) line = next;
    hud.showSub(line.local, line.en);
  }

  function speakBeats(): void {
    const beats: { id: string; z: number; who: string; text: string }[] = [
      { id: 'surulere', z: 90, who: 'A hawker', text: 'Pure water! Hold the right lane. The yellow buses think the road is theirs.' },
      { id: 'pump', z: 620, who: 'A sign', text: 'Green canopy ahead. Brake if you mean to fill. ₦1,100 a litre.' },
      { id: 'bridge', z: 1000, who: 'The creek', text: 'The land drops away. The deck does not. Seme is still west.' },
      { id: 'papers', z: 1660, who: 'The glove box', text: 'Yellow card, maroon passport wallet. The windows will still ask.' },
      { id: 'night', z: NIGHT_Z + 8, who: 'The lamps', text: 'Cold white LEDs. The Seme road does this stretch in the dark.' },
    ];
    for (const beat of beats) {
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
    timeSlip += minutes;
  }

  function showTrip(card: Parameters<typeof showScenarioCard>[0]): void {
    modal = 'trip';
    mode = 'card';
    body.speed = 0;
    showScenarioCard(card);
  }

  function offerFan(): boolean {
    if (fan || paused) return false;
    const stop = FAN_STOPS.find((item) => !passed.has(`fan-${item.id}`) && body.z >= item.z && body.z < item.z + 50);
    if (!stop) return false;
    fan = { stop, phase: 'prompt', started: performance.now(), beat: 0, hits: 0, step: 0 };
    showTrip({
      kicker: stop.place,
      title: 'Pull over?',
      speaker: stop.fan,
      body: `${stop.fan} is waving from the shoulder. Five seconds, then the car drives on.`,
      choices: [
        { id: 'pull', label: 'Pull over', tone: 'go' },
        { id: 'wave', label: 'Wave', tone: 'alt' },
      ],
    });
    return true;
  }

  function offerBorder(): boolean {
    if (!passed.has('seme') && body.z >= SEME_Z - 2) {
      body.z = Math.min(body.z, SEME_Z - 1);
      showTrip({
        kicker: 'Seme',
        title: 'Stop and go',
        speaker: 'The window',
        body: 'Yellow card and passport. The barrier stays down until you nod.',
        choices: [{ id: 'seme-go', label: 'Papers. Go.', tone: 'go' }],
      });
      return true;
    }
    if (passed.has('seme') && !passed.has('hilla') && body.z >= HILLA_Z) {
      body.z = Math.min(body.z, HILLA_Z);
      showTrip({
        kicker: 'Hillacondji / Sanvee Condji',
        title: 'Stop and go',
        speaker: 'The booth',
        body: 'Benin on one side, Togo on the other. A short look at the papers.',
        choices: [{ id: 'hilla-go', label: 'Papers. Go.', tone: 'go' }],
      });
      return true;
    }
    return false;
  }

  function arriveLome(): void {
    if (passed.has('lome')) return;
    passed.add('lome');
    body.speed = 0;
    mode = 'ended';
    modal = 'trip';
    const names = trip.signatures.length ? trip.signatures.join(', ') : 'none yet';
    showScenarioCard({
      kicker: `${formatDay(state.day)} · Lomé`,
      title: 'Lomé',
      body: `Day ${state.day}. ${formatClock(state.minutes)}. Morale ${Math.round(trip.morale)}, stamina ${Math.round(trip.stamina)}, fatigue ${Math.round(state.crew.chidima.fatigue)}, stomach ${Math.round(trip.stomach)}. Charity sample: cancer ${formatUsd(raised.cancer)}, autism ${formatUsd(raised.autism)}. Ribbon signatures: ${names}.`,
      choices: [{ id: 'replay', label: 'Replay', tone: 'go' }],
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
    if (stop) hud.toast(stop.fan, 'Chidima waves. The car stays on the road.');
    body.speed = 8;
  }

  function openActivities(): void {
    if (!fan) return;
    fan.phase = 'pick';
    const stop = fan.stop;
    showTrip({
      kicker: stop.place,
      title: 'One thing',
      speaker: stop.fan,
      body: 'Music, a dance, or food. One only.',
      choices: [
        { id: 'music', label: 'Music', tone: 'go' },
        { id: 'dance', label: 'Dance', tone: 'alt' },
        { id: 'food', label: `Food · ${stop.dish}`, tone: 'alt' },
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
    const onBeat = since % 800 > 520;
    if (onBeat && index === fan.beat && fan.beat < 4) {
      fan.hits += 1;
      fan.beat += 1;
      hud.showCaption(`NOW · ${fan.hits}/4`);
    }
    if (fan.beat >= 4) finishStop(fan.hits >= 3, 'music');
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
    bump(full ? 10 : 6, full ? -6 : 2, full ? -2 : 4, full ? 40 : 18, full ? 35 : 15);
    finishStop(true, 'food', true);
  }

  function finishStop(ok: boolean, kind: 'music' | 'dance' | 'food', applied = false): void {
    const stop = fan?.stop;
    if (!stop) return;
    passed.add(`fan-${stop.id}`);
    if (!applied) {
      if (kind === 'music') bump(ok ? 12 : 4, ok ? 6 : 0, ok ? 6 : -4, 0, 8);
      if (kind === 'dance') bump(ok ? 10 : 3, ok ? 12 : 2, ok ? 8 : -2, 0, 12);
    }
    if (ok) {
      trip.signatures.push(stop.fan);
      chidima.addDonor(stop.fan);
    }
    fan = null;
    modal = null;
    mode = 'drive';
    hud.hideCard();
    hud.hideCaption();
    hud.toast(stop.fan, ok ? `${stop.fan} signs the ribbon.` : 'A short stop. No signature.');
    body.speed = 6;
  }

  function clearSeme(): void {
    passed.add('seme');
    world.setBarrierOpen(true);
    body.z = BENIN_Z;
    state.countryId = 'benin';
    state.fuel = Math.max(state.fuel, 50);
    showTrip({
      kicker: 'Bénin',
      title: 'Benin',
      speaker: 'Chidima',
      body: 'Cotonou, the coast, the palms. French on the road.',
      choices: [{ id: 'benin-roll', label: 'Drive', tone: 'go' }],
    });
  }

  function clearHilla(): void {
    passed.add('hilla');
    body.z = TOGO_Z;
    state.countryId = 'togo';
    state.fuel = Math.max(state.fuel, 50);
    showTrip({
      kicker: 'Togo',
      title: 'Togo',
      speaker: 'Uju',
      body: 'Sanvee Condji is behind you. Lomé is ahead. French on the road.',
      choices: [{ id: 'togo-roll', label: 'Drive', tone: 'go' }],
    });
  }

  function rollOn(id: string): void {
    passed.add(id);
    modal = null;
    mode = 'drive';
    hud.hideCard();
    body.speed = 8;
  }

  function pickTrip(id: string): void {
    if (id === 'wave') return waveOn();
    if (id === 'pull') return openActivities();
    if (id === 'music') return startBeat();
    if (id === 'dance') return startDance();
    if (id === 'food') return openFood();
    if (id === 'small') return finishFood(false);
    if (id === 'full') return finishFood(true);
    if (id === 'tap') return tapBeat();
    if (id === 'left' || id === 'right' || id === 'clap') return danceStep(id);
    if (id === 'seme-go') return clearSeme();
    if (id === 'hilla-go') return clearHilla();
    if (id === 'benin-roll' || id === 'togo-roll') return rollOn(id);
    if (id === 'resume') {
      paused = false;
      modal = null;
      mode = 'drive';
      hud.hideCard();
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
      const onBeat = since % 800 > 520 && since < 3200;
      hud.showCaption(onBeat ? 'NOW' : 'wait');
      if (since > 3400) finishStop(fan.hits >= 3, 'music');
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
    showTrip({
      kicker: 'Paused',
      title: 'Paused',
      body: 'The road waits.',
      choices: [
        { id: 'resume', label: 'Resume', tone: 'go' },
        { id: 'restart-card', label: 'Restart', tone: 'alt' },
      ],
    });
  }

  function restartTrip(): void {
    fan = null;
    paused = false;
    begin(steer, true);
  }

  function whereLabel(): string {
    if (body.z >= LOME_Z - 40) return 'Lomé';
    if (body.z >= TOGO_Z) return 'Togo road';
    if (body.z >= HILLA_Z - 30) return 'Hillacondji';
    if (body.z >= BENIN_Z) return 'Cotonou coast';
    if (state.countryId === 'benin') return 'Benin side of Seme';
    if (body.z < 24) return 'Compound gate';
    if (nearFuel(body.x, body.z)) return 'Badagry pump';
    if (body.z < CITY_END_Z) return 'Lagos traffic';
    if (body.z < 1500) return 'Badagry road';
    return 'Seme border';
  }

  function placeCar(): void {
    const pose = routePose(body.z, body.x, body.heading);
    chidima.group.position.set(pose.x, pose.y + 0.02, pose.z);
    chidima.group.rotation.order = 'YXZ';
    chidima.group.rotation.y = pose.heading;
    chidima.group.rotation.x = -pose.pitch;
    chidima.group.rotation.z = -pose.bank;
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

  function paintSky(sky: ReturnType<typeof skyAt>): void {
    scene.background = new THREE.Color(sky.sky);
    const fog = scene.fog as THREE.FogExp2;
    fog.color.setHex(sky.fog);
    fog.density = sky.fogDensity;
    hemi.color.setHex(sky.ambient);
    hemi.intensity = sky.night > 0.8 ? 0.18 : 0.45 + (1 - sky.night) * 0.5;
    sun.color.setHex(sky.sun);
    sun.intensity = sky.night > 0.8 ? 0.08 : 0.35 + (1 - sky.night) * 1.15;
    const ahead = 12;
    const pose = routePose(body.z, body.x, 0);
    sun.position.set(pose.x + 20, pose.y + sky.sunHeight + 28, pose.z + ahead);
    sun.target.position.set(pose.x, pose.y, pose.z + 6);
    clouds.position.set(pose.x, pose.y + 80, pose.z);
  }

  function cloudLayer(): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const g = canvas.getContext('2d')!;
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.ellipse(40 + i * 60, 80 + (i % 3) * 30, 50, 22, 0, 0, Math.PI * 2);
      g.fill();
    }
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(220, 90), mat);
    mesh.position.y = 80;
    return mesh;
  }

  function aimCamera(dt: number, night: number): void {
    camera.fov = 58;
    const look = new THREE.Vector3(body.x, 0.9, body.z);
    const followRoad = (): void => {
      const windy = (body.z > 720 && body.z < 1500) || (body.z > 2100 && body.z < 3000) || (body.z > 3520 && body.z < 4150);
      const back = routePose(body.z - (windy ? 16 : 8), body.x + (windy ? -7 : 0), body.heading);
      const ahead = routePose(body.z + (windy ? 78 : 12), body.x, 0);
      camera.fov = windy ? 68 : 58;
      desired.set(back.x, back.y + (windy ? 16 : 2.7), back.z);
      look.set(ahead.x, ahead.y + 2.2, ahead.z);
    };
    let desired = new THREE.Vector3();
    if (shot === 'front' || shot === 'load' || shot === 'front34') {
      desired.copy(shot === 'front34' ? carWorld(-4.6, 1.65, 4.4) : carWorld(4.2, shot === 'load' ? 2.3 : 1.5, 5.2));
      look.copy(carWorld(0, 0.95, 0.2));
    } else if (shot === 'stickers') {
      desired.copy(carWorld(3.2, 1.45, 1.4));
      look.copy(carWorld(0.6, 0.95, 0.2));
    } else if (shot === 'cabin') {
      camera.fov = 42;
      desired.copy(carWorld(0.15, 1.28, 1.05));
      look.copy(carWorld(0, 1.15, 0.05));
    } else if (scripted) {
      const t = (performance.now() - previewT0) / 1000;
      if (celebrated) {
        camera.fov = 46;
        desired.copy(carWorld(-4.4, 1.9, 4.2));
        look.copy(carWorld(0, 1.0, 0));
      } else if (t < 6) {
        camera.fov = 42;
        desired.copy(carWorld(-4.6, 1.65, 4.4));
        look.copy(carWorld(0, 0.95, 0.1));
      } else if (t < PREVIEW_INTRO) {
        camera.fov = 40;
        desired.copy(carWorld(0.15, 1.28, 1.05));
        look.copy(carWorld(0, 1.15, 0.05));
      } else if (t >= PREVIEW_WIND_END && t < PREVIEW_FRENCH_END) {
        camera.fov = 58;
        const back = routePose(body.z - 8, body.x, 0);
        const ahead = routePose(body.z + 22, body.x, 0);
        desired.set(back.x, back.y + 2.8, back.z);
        look.set(ahead.x, ahead.y + 1.2, ahead.z);
      } else {
        followRoad();
      }
    }
    else if (shot === 'side') {
      desired.copy(carWorld(7.4, 1.55, 0.2));
      look.copy(carWorld(0, 0.95, 0));
    } else if (shot === 'rear') {
      desired.copy(carWorld(-3.6, 1.85, -5.2));
      look.copy(carWorld(0, 1.05, -0.2));
    }
    else if (shot === 'street') {
      if (body.z < 200) {
        body.x = 1.75;
        body.z = 260;
        body.heading = 0;
      }
      desired.set(body.x - 2, 3.2, body.z - 9);
      look.set(body.x, 1, body.z + 6);
    } else if (shot === 'night') {
      body.x = 1.7;
      body.z = 1742;
      body.heading = 0;
      desired.set(body.x, 1.42, body.z + 1.15);
      look.set(body.x + 0.15, 1.05, body.z + 38);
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
      const lift = camera.aspect < 1 ? 2.8 : 1.7;
      desired.set(body.x + Math.sin(ang) * 7.2, lift, body.z + Math.cos(ang) * 7.2);
    } else if (mode === 'card' && scenario?.id === BORDER_ID) {
      desired.set(body.x - 2.5, 2.6, body.z - 4);
      look.set(10.2, 1.6, 1814 + Math.min(7, run?.station ?? 0) * 9.2);
    } else followRoad();
    if (night > 0.5 && mode !== 'title' && !shot && !scripted) desired.y += 0.3;
    camera.updateProjectionMatrix();
    const follow = shot || mode === 'title' || scripted ? 1 : 1 - Math.pow(0.012, dt);
    camera.position.lerp(desired, follow);
    camera.lookAt(look);
  }

  function hitsWorld(x: number, z: number): boolean {
    if (z < -1.2 || z > ROAD_END_Z - 4) return true;
    if (Math.abs(x) > 36) return true;
    return world.colliders.some((box) => overlaps(box, x, z, CAR_RADIUS));
  }

  function hitsTraffic(x: number, z: number, cars: TrafficCar[]): boolean {
    if (z < 40) return false;
    return cars.some((car) => {
      const dx = x - car.x;
      const dz = z - car.z;
      const reach = car.length > 5 ? 2.6 : 2.15;
      return dx * dx + dz * dz < reach * reach;
    });
  }

  function dressNightShot(): void {
    nightDressed = true;
    const spots = [
      { i: 0, x: 1.6, z: 1788 },
      { i: 1, x: 4.8, z: 1815 },
      { i: 4, x: 6.2, z: 1772 },
    ];
    for (const spot of spots) {
      const car = traffic[spot.i];
      if (!car) continue;
      car.x = spot.x;
      car.z = spot.z;
      car.mesh.position.set(spot.x, 0, spot.z);
      car.mesh.rotation.y = 0;
    }
  }

  function requestSwap(overnight: boolean): void {
    const place = classifyPlace({
      nearFuel: nearFuel(body.x, body.z),
      nearRest: false,
      atBorder: body.z >= BORDER_STOP_Z - 40,
      overnight,
    });
    const gate = canRequestSwap({
      speed: body.speed,
      inTraffic: traffic.some((car) => {
        const dx = car.x - body.x;
        const dz = car.z - body.z;
        return dx * dx + dz * dz < 64;
      }),
      atCheckpoint: mode === 'card',
    });
    if (!gate.ok) {
      hud.toast(gate.speaker, gate.line);
      return;
    }
    const result = applySwap(state.crew, place);
    state.crew = result.crew;
    state.minutes += result.minutes;
    hud.toast(result.speaker, result.line);
    persist();
  }

  function resize(): void {
    const w = hud.view.clientWidth || window.innerWidth;
    const h = hud.view.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function persist(): void {
    const phase: Phase = mode === 'title' ? 'title' : mode === 'drive' ? 'drive' : mode === 'card' && scenario?.id === BORDER_ID ? 'border' : mode === 'ended' || mode === 'cine' ? 'ended' : 'drive';
    const data: SaveData = {
      v: 1,
      steer,
      snapshot:
        phase === 'title'
          ? null
          : {
              state: {
                ...state,
                donorNames: [...state.donorNames],
                skills: [...state.skills],
                flags: { ...state.flags },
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
            },
    };
    writeSave(data);
    save.steer = steer;
    save.snapshot = data.snapshot;
  }

  function restore(snapshot: NonNullable<SaveData['snapshot']>): void {
    state = {
      ...freshState(),
      ...snapshot.state,
      donorNames: [...(snapshot.state.donorNames ?? [])],
      skills: [...(snapshot.state.skills ?? [])],
      flags: { ...(snapshot.state.flags ?? {}) },
      crew: snapshot.state.crew ?? freshCrew(),
    };
    body = { x: snapshot.pose.x, z: snapshot.pose.z, heading: snapshot.pose.heading, speed: 0 };
    for (const name of state.donorNames) chidima.addDonor(name);
    if (snapshot.phase === 'ended') {
      mode = 'ended';
      world.setBarrierOpen(true);
      state.countryId = state.countryId === 'nigeria' ? 'benin' : state.countryId;
    } else if (snapshot.phase === 'border' && snapshot.scenarioId) {
      openScenario(scenarioById(snapshot.scenarioId), true);
      if (run) {
        run.station = snapshot.station;
        run.clean = snapshot.clean;
        run.receipts = snapshot.receipts;
        run.cashAtStart = snapshot.cashAtStart;
        run.minutes = snapshot.runMinutes;
      }
    } else mode = 'drive';
  }

  function syncApi(): void {
    api.state = state;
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
