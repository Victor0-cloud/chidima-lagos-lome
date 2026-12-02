import type { GameState, SteerMode } from './types';

export const SAVE_KEY = 'chidima-save-v1';

export interface Pose {
  x: number;
  z: number;
  heading: number;
}

export type Phase = 'title' | 'drive' | 'border' | 'ended';

export interface SaveData {
  v: 1;
  steer: SteerMode;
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
  };
}

export function emptySave(): SaveData {
  return { v: 1, steer: 'pedals', snapshot: null };
}

export function encodeSave(data: SaveData): string {
  return JSON.stringify(data);
}

export function decodeSave(raw: string | null): SaveData {
  if (!raw) return emptySave();
  try {
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || parsed.v !== 1) return emptySave();
    if (parsed.steer !== 'pedals' && parsed.steer !== 'wheel' && parsed.steer !== 'slide') {
      parsed.steer = 'pedals';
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

export function writeSave(data: SaveData): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(SAVE_KEY, encodeSave(data));
}
