import { freshState } from './economy';
import type { GameState } from './types';

/** Mutable journey state. Systems copy it when they need a pure step. */
export function createState(): GameState {
  return freshState();
}

export function replaceState(target: GameState, next: GameState): void {
  Object.assign(target, next);
  target.donorNames = [...next.donorNames];
  target.skills = [...next.skills];
  target.flags = { ...next.flags };
  if (next.inventory) target.inventory = { ...next.inventory };
}
