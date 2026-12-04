import { describe, expect, it } from 'vitest';
import { BASSAM_MENU, BeachActivityManager } from '../src/activities/grand-bassam-beach';
import { JAMESTOWN_TRIVIA_BANK, TriviaManager } from '../src/activities/jamestown-trivia';
import { OUAGA_WHEEL_SLICES, PrizeWheelManager } from '../src/activities/ouaga-wheel';
import { freshState } from '../src/core/economy';
import { decodeSave, emptySave, encodeSave } from '../src/core/save';
import { createFestivalProgress } from '../src/festival/monrovia-festival';
import { TravelMemoryManager } from '../src/photo/travel-memory';

describe('African Adventure Expansion Systems', () => {
  it('persists Travel Memory Album photos, metadata, achievements, and inventory across restarts', () => {
    const progress = createFestivalProgress();
    TravelMemoryManager.save(progress, {
      id: 'mem-gh-jamestown',
      countryId: 'ghana',
      city: 'Accra (Jamestown)',
      landmark: 'James Fort & Jamestown Lighthouse',
      activity: 'Jamestown Historical Photography',
      characters: 'Chidima, Uju & Kwame Boateng',
      photoDataUrl: 'data:image/jpeg;base64,abc123',
      achievement: 'Photography Master',
      day: 3,
      caption: 'Joint keepsake photo beside the 1932 red-and-white striped lighthouse.',
    });

    const state = freshState();
    state.inventory!.freeGifts = 2;
    state.inventory!.sunsetCollectible = true;

    const save = emptySave();
    save.festival = progress;
    save.snapshot = {
      state,
      pose: { x: 1.75, z: 6740, heading: 0 },
      phase: 'drive',
      scenarioId: null,
      station: 0,
      clean: true,
      receipts: 0,
      cashAtStart: 1200,
      runMinutes: 540,
      runStatus: 'drive',
    };

    const reloaded = decodeSave(encodeSave(save));
    expect(reloaded.festival?.memories).toHaveLength(1);
    expect(reloaded.festival?.memories[0].city).toBe('Accra (Jamestown)');
    expect(reloaded.festival?.memories[0].landmark).toBe('James Fort & Jamestown Lighthouse');
    expect(reloaded.festival?.memories[0].capturedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(reloaded.festival?.memories[0].photoDataUrl).toBe('data:image/jpeg;base64,abc123');
    expect(reloaded.snapshot?.state.inventory?.freeGifts).toBe(2);
    expect(reloaded.snapshot?.state.inventory?.sunsetCollectible).toBe(true);
  });

  it('provides accurate 4-choice Jamestown History & African Travel trivia categories', () => {
    expect(JAMESTOWN_TRIVIA_BANK.every((q) => q.options.length === 4)).toBe(true);
    const doorCheck = JAMESTOWN_TRIVIA_BANK.find((q) => q.id === 'gh-distinct-monuments');
    expect(doorCheck?.explanation).toContain('Ouidah');

    let history = TriviaManager.start('history');
    expect(history.questions.length).toBeGreaterThanOrEqual(3);
    history = TriviaManager.submitAnswer(history, history.questions[0].correctIndex);
    expect(history.lastCorrect).toBe(true);
    expect(history.correctCount).toBe(1);
    expect(history.totalPoints).toBeGreaterThan(0);

    const travel = TriviaManager.start('travel');
    expect(travel.questions.length).toBeGreaterThanOrEqual(3);
    expect(travel.category).toBe('travel');
  });

  it('spins the 10-slice Ouagadougou Lucky Wheel fairly and never creates negative balances', () => {
    const labels = OUAGA_WHEEL_SLICES.map((s) => s.label);
    expect(labels).toEqual([
      'Win $10',
      'Win $20',
      'Win $50',
      'Lose $10',
      'Lose $20',
      'Free gift',
      'Food voucher',
      'Vehicle supplies',
      'Bonus awareness points',
      'Mystery reward',
    ]);

    const win50 = PrizeWheelManager.spin(100, 0, 2);
    expect(win50.slice.id).toBe('win50');
    expect(win50.nextCash).toBe(150);

    // Non-negative balance floor check: losing $20 when cash is $5 clamps safely at $0
    const lose20 = PrizeWheelManager.spin(5, 0, 4);
    expect(lose20.slice.id).toBe('lose20');
    expect(lose20.nextCash).toBe(0);
  });

  it('supports Grand-Bassam Assoyam Beach dining, optional horseback riding, and sunset collectible', () => {
    expect(BASSAM_MENU.length).toBe(3);
    const start = BeachActivityManager.create(false);
    const ride = BeachActivityManager.rideHorses(start);
    expect(ride.next.horsesRidden).toBe(true);
    expect(ride.awareness).toBeGreaterThan(0);

    const sunset = BeachActivityManager.toggleSunset(ride.next);
    expect(sunset.next.sunsetEnabled).toBe(true);
    expect(sunset.grantedCollectible).toBe(true);
    expect(sunset.awareness).toBeGreaterThan(0);

    // Toggling off and back on does not duplicate collectible grant
    const off = BeachActivityManager.toggleSunset(sunset.next);
    const onAgain = BeachActivityManager.toggleSunset(off.next);
    expect(onAgain.grantedCollectible).toBe(false);
  });
});
