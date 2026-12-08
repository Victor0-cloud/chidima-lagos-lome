import type { DriveMode, GameState, SteerMode } from './types';
import type { FestivalProgress } from '../festival/monrovia-festival';
import { upgradeLegacyMemoryPhotos } from '../victory/victory-sequence';
import { isWeatherSave, type WeatherSave } from '../weather/weather';

export const SAVE_KEY = 'chidima-save-v1';

export interface Pose {
  x: number;
  z: number;
  heading: number;
}

export type Phase = 'title' | 'drive' | 'border' | 'ended';
export type GraphicsQuality = 'auto' | 'smooth' | 'balanced' | 'high';

export interface SaveData {
  v: 1;
  steer: SteerMode;
  driveMode?: DriveMode;
  /** Persistent Travel Memory Album, achievements, awareness leaderboard & road tokens across restarts. */
  festival?: FestivalProgress;
  /** Persistent SAMPLE scoreboard counters alongside festival memories. */
  raised?: { cancer: number; autism: number };
  /** Settings: Auto weather (default ON when absent). */
  weatherAuto?: boolean;
  /** Settings: Adaptive graphics tier ('auto' | 'smooth' | 'balanced' | 'high'). */
  graphicsQuality?: GraphicsQuality;
  /** Audio preferences persisted across sessions. */
  musicMuted?: boolean;
  musicVol?: number;
  voiceMuted?: boolean;
  voiceVol?: number;
  sfxMuted?: boolean;
  sfxVol?: number;
  snapshot: null | {
    state: GameState;
    pose: Pose;
    phase: Exclude<Phase, 'title'>;
    scenarioId: string | null;
    station: number;
    clean: boolean;
    receipts: number;
    cashAtStart: number;
    runMinutes: number;
    runStatus: string;
    /** Weather clock so Continue resumes the same sky. */
    weather?: WeatherSave;
  };
}

const VALID_STEER: SteerMode[] = ['pedals', 'wheel', 'slide', 'circle', 'arrows', 'joystick'];
const VALID_DRIVE: DriveMode[] = ['auto', 'hold', 'release-stop', 'cruise'];
const VALID_GRAPHICS: GraphicsQuality[] = ['auto', 'smooth', 'balanced', 'high'];

export function emptySave(): SaveData {
  return { v: 1, steer: 'pedals', driveMode: 'hold', snapshot: null };
}

export function encodeSave(data: SaveData): string {
  return JSON.stringify(data);
}

export function decodeSave(raw: string | null): SaveData {
  if (!raw) return emptySave();
  try {
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || parsed.v !== 1) return emptySave();
    if (!VALID_STEER.includes(parsed.steer)) {
      parsed.steer = 'pedals';
    }
    if (parsed.driveMode && !VALID_DRIVE.includes(parsed.driveMode)) {
      parsed.driveMode = 'hold';
    }
    if (parsed.weatherAuto !== undefined && typeof parsed.weatherAuto !== 'boolean') {
      delete parsed.weatherAuto;
    }
    if (parsed.graphicsQuality !== undefined && !VALID_GRAPHICS.includes(parsed.graphicsQuality)) {
      delete parsed.graphicsQuality;
    }
    if (parsed.musicMuted !== undefined && typeof parsed.musicMuted !== 'boolean') delete parsed.musicMuted;
    if (parsed.voiceMuted !== undefined && typeof parsed.voiceMuted !== 'boolean') delete parsed.voiceMuted;
    if (parsed.sfxMuted !== undefined && typeof parsed.sfxMuted !== 'boolean') delete parsed.sfxMuted;
    for (const vk of ['musicVol', 'voiceVol', 'sfxVol'] as const) {
      const val = parsed[vk];
      if (val !== undefined && (typeof val !== 'number' || !Number.isFinite(val))) {
        delete parsed[vk];
      } else if (typeof val === 'number') {
        parsed[vk] = Math.max(0, Math.min(1, val));
      }
    }
    if (parsed.snapshot && parsed.snapshot.weather !== undefined && !isWeatherSave(parsed.snapshot.weather)) {
      delete parsed.snapshot.weather;
    }
    if (parsed.festival?.memories?.length) {
      parsed.festival.memories = upgradeLegacyMemoryPhotos(parsed.festival.memories, true);
    }
    return parsed;
  } catch {
    return emptySave();
  }
}

export function loadSave(): SaveData {
  if (typeof localStorage === 'undefined') return emptySave();
  return decodeSave(localStorage.getItem(SAVE_KEY));
}

export function writeSave(data: SaveData): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    localStorage.setItem(SAVE_KEY, encodeSave(data));
    return true;
  } catch {
    // Graceful QuotaExceeded protection: strip photos from oldest album entries if storage is tight
    if (data.festival?.memories?.length) {
      const trimmed: SaveData = {
        ...data,
        festival: {
          ...data.festival,
          memories: data.festival.memories.map((m, idx) =>
            idx < 14 ? m : { ...m, photoDataUrl: undefined },
          ),
        },
      };
      try {
        localStorage.setItem(SAVE_KEY, encodeSave(trimmed));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}
