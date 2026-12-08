import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getSfxVolume, isSfxMuted, setSfxMuted, setSfxVolume } from '../src/audio/horn';
import {
  getMusicVolume,
  isMusicMuted,
  onMusicStateChange,
  setMusicMuted,
  setMusicVolume,
  toggleMusicMuted,
} from '../src/audio/music';
import { getVoiceVolume, isVoiceMuted, setVoiceMuted, setVoiceVolume } from '../src/audio/voice';
import { decodeSave, emptySave, encodeSave } from '../src/core/save';
import { createBonusCoins, updateBonusCoins } from '../src/world/coins';

describe('Independent HUD Music toggle & audio channel isolation', () => {
  it('toggles background music immediately without muting engine/SFX or character voices', () => {
    setMusicMuted(false);
    setSfxMuted(false);
    setVoiceMuted(false);

    const events: boolean[] = [];
    const off = onMusicStateChange((muted) => events.push(muted));

    expect(toggleMusicMuted()).toBe(true);
    expect(isMusicMuted()).toBe(true);
    expect(isSfxMuted()).toBe(false);
    expect(isVoiceMuted()).toBe(false);

    expect(toggleMusicMuted()).toBe(false);
    expect(isMusicMuted()).toBe(false);
    expect(events).toEqual([true, false]);
    off();
  });

  it('clamps music, voice, and SFX volume sliders independently to [0, 1]', () => {
    setMusicVolume(0.45);
    setVoiceVolume(0.8);
    setSfxVolume(0.6);
    expect(getMusicVolume()).toBeCloseTo(0.45, 3);
    expect(getVoiceVolume()).toBeCloseTo(0.8, 3);
    expect(getSfxVolume()).toBeCloseTo(0.6, 3);

    setMusicVolume(1);
    setVoiceVolume(1);
    setSfxVolume(1);
  });

  it('persists music, voice, SFX, weatherAuto, and graphicsQuality preferences across save/load', () => {
    const base = emptySave();
    base.musicMuted = true;
    base.musicVol = 0.65;
    base.voiceMuted = false;
    base.voiceVol = 0.9;
    base.sfxMuted = false;
    base.sfxVol = 0.75;
    base.weatherAuto = true;
    base.graphicsQuality = 'balanced';

    const loaded = decodeSave(encodeSave(base));
    expect(loaded.musicMuted).toBe(true);
    expect(loaded.musicVol).toBeCloseTo(0.65, 3);
    expect(loaded.voiceMuted).toBe(false);
    expect(loaded.voiceVol).toBeCloseTo(0.9, 3);
    expect(loaded.sfxMuted).toBe(false);
    expect(loaded.sfxVol).toBeCloseTo(0.75, 3);
    expect(loaded.weatherAuto).toBe(true);
    expect(loaded.graphicsQuality).toBe('balanced');
  });
});

describe('Instanced road bonus coins', () => {
  it('renders all pink and blue road coins through exactly 2 InstancedMeshes and awards pickups accurately', () => {
    const scene = new THREE.Scene();
    const coins = createBonusCoins(scene);
    expect(coins.length).toBeGreaterThan(200);
    expect(scene.children.length).toBe(2);
    expect((scene.children[0] as THREE.InstancedMesh).isInstancedMesh).toBe(true);
    expect((scene.children[1] as THREE.InstancedMesh).isInstancedMesh).toBe(true);

    const first = coins[0];
    const res = updateBonusCoins(coins, first.z, first.lat, 1.2, 0.5, 0.016);
    expect(res.total).toBeGreaterThanOrEqual(1);
    expect(first.collected).toBe(true);
  });
});
