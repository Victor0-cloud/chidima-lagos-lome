/** Playable Lagos → Lomé. Distances are metres along the same spline as the Nigeria road. */

export const SEME_Z = 1804;
export const BENIN_Z = 1910;
export const HILLA_Z = 3200;
export const TOGO_Z = 3260;
export const LOME_Z = 4400;

export type LegId = 'nigeria' | 'benin' | 'togo';

export interface FanStop {
  id: string;
  z: number;
  leg: LegId;
  place: string;
  dish: string;
  fan: string;
}

export const FAN_STOPS: FanStop[] = [
  { id: 'ng', z: 1100, leg: 'nigeria', place: 'Badagry road', dish: 'jollof', fan: 'Adaeze Bello' },
  { id: 'bj', z: 2500, leg: 'benin', place: 'Cotonou coast', dish: 'amiwo', fan: 'Koffi Agbessi' },
  { id: 'tg', z: 3800, leg: 'togo', place: 'road to Lomé', dish: 'akume', fan: 'Afi Mensah' },
];

export function legAt(z: number): LegId {
  if (z < BENIN_Z) return 'nigeria';
  if (z < TOGO_Z) return 'benin';
  return 'togo';
}

export function lineAt(z: number): { local: string; en: string } {
  if (z < 400) return { local: 'Oga, pure water! Hold your right.', en: 'Boss, pure water. Stay right. — Pidgin' };
  if (z < 900) return { local: 'Ẹ lọ sílẹ̀. Ẹ má ṣe yára jù.', en: 'Go well. Do not rush. — Yoruba' };
  if (z < SEME_Z) return { local: 'Seme dey come.', en: 'Seme is close. — Pidgin' };
  if (z < 2400) return { local: 'Bienvenue à Cotonou.', en: 'Welcome to Cotonou. — French' };
  if (z < HILLA_Z) return { local: 'La route longe la mer.', en: 'The road follows the sea. — French' };
  if (z < TOGO_Z) return { local: 'Hillacondji. Papiers, s’il vous plaît.', en: 'Hillacondji. Papers, please. — French' };
  if (z < 4000) return { local: 'Bienvenue au Togo.', en: 'Welcome to Togo. — French' };
  return { local: 'Lomé est devant.', en: 'Lomé is ahead. — French' };
}
