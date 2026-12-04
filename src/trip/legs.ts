import type { CountryId } from '../core/types';

/** Playable West Africa corridor: Lagos → Benin → Togo → Burkina Faso → Ghana → Côte d'Ivoire → Liberia → Guinea → Mali → The Gambia → Dakar (Senegal). */

export const SEME_Z = 1804;
export const BENIN_Z = 1910;
export const HILLA_Z = 3200;
export const TOGO_Z = 3260;
export const LOME_Z = 4400;
export const CINKASSE_Z = 4480;
export const BURKINA_Z = 4540;
export const PAGA_Z = 5800;
export const GHANA_Z = 5860;
export const ELUBO_Z = 7500;
export const COTE_Z = 7560;
export const LOGOUALE_Z = 8900;
export const LIBERIA_Z = 8960;
export const GUINEA_BORDER_Z = 10400;
export const GUINEA_Z = 10460;
export const KOUREMALE_Z = 11460;
export const MALI_Z = 11520;
export const KAYES_Z = 12600;
export const GAMBIA_Z = 12660;
export const KARANG_Z = 13640;
export const SENEGAL_Z = 13700;
export const DAKAR_Z = 14800;

export type LegId = CountryId;

export type PullSceneTheme =
  | 'lagoon'
  | 'murals'
  | 'beach'
  | 'heroes'
  | 'coast-horn'
  | 'palm-lagoon'
  | 'monrovia'
  | 'highland'
  | 'baobab-river'
  | 'kora'
  | 'corniche';

export interface FanStop {
  id: string;
  z: number;
  leg: LegId;
  place: string;
  dish: string;
  fan: string;
  role: string;
  landmark: string;
  storyline: string;
  theme: PullSceneTheme;
  shirtHex: string;
  hatHex: string;
}

export interface FuelStationDef {
  id: string;
  z: number;
  country: CountryId;
  place: string;
  canopy: string;
}

export interface RouteTrigger {
  id: string;
  z: number;
  scenarioId: string;
  source: 'catalog' | 'road';
  nextZ?: number;
  nextCountry?: CountryId;
  forcedSwap?: 'uju-night' | 'liberia-collapse';
}

export const FAN_STOPS: FanStop[] = [
  {
    id: 'ng',
    z: 1100,
    leg: 'nigeria',
    place: 'Badagry road',
    dish: 'jollof',
    fan: 'Adaeze Bello',
    role: 'Badagry Creek Choir Leader',
    landmark: 'Badagry Creek Bridge & Palm Grove',
    storyline:
      'Just past the Badagry Creek bridge, choir leader Adaeze Bello waves green-and-white ribbons beside a steaming pot of smoky firewood jollof. Her aunt completed cancer care in Lagos last year, and Adaeze waited since sunrise to bless Chidima and Uju’s 11-country journey.',
    theme: 'lagoon',
    shirtHex: '#16a34a',
    hatHex: '#facc15',
  },
  {
    id: 'bj',
    z: 2500,
    leg: 'benin',
    place: 'Cotonou coast',
    dish: 'amiwo',
    fan: 'Koffi Agbessi',
    role: 'Marina Boulev’art Muralist',
    landmark: 'Mur du Patrimoine & Esplanade Amazone',
    storyline:
      'Spray cans rattle in muralist Koffi Agbessi’s bag beside Cotonou’s 1.3 km Mur du Patrimoine coastal art wall. Fresh from painting Agodjié warrior panels, he sketches the orange SUV and offers warm red-corn amiwo by the Atlantic breeze.',
    theme: 'murals',
    shirtHex: '#dc2626',
    hatHex: '#15803d',
  },
  {
    id: 'tg',
    z: 3800,
    leg: 'togo',
    place: 'road to Lomé',
    dish: 'akume',
    fan: 'Afi Mensah',
    role: 'Lomé Plage Percussionist',
    landmark: 'Lomé Atlantic Beach & Pirogue Shore',
    storyline:
      'Where white Atlantic surf rolls onto golden sand beside painted wooden pirogues, percussionist Afi Mensah leads joyful Ewe rhythms under the coconut palms and shares hot akume before the highway turns north toward Burkina Faso.',
    theme: 'beach',
    shirtHex: '#0284c7',
    hatHex: '#fde047',
  },
  {
    id: 'bf',
    z: 5320,
    leg: 'burkina',
    place: 'Ouagadougou avenue',
    dish: 'riz gras',
    fan: 'Moussa Ouédraogo',
    role: 'FESPACO Outdoor Projectionist',
    landmark: 'Monument aux Héros Nationaux · Ouaga',
    storyline:
      'In the shadow of Ouagadougou’s soaring Monument aux Héros Nationaux, FESPACO projectionist Moussa Ouédraogo strings cinema bulbs for an evening neighbourhood screening and plates savory Burkinabè riz gras for the dusty crew.',
    theme: 'heroes',
    shirtHex: '#c2410c',
    hatHex: '#fef08a',
  },
  {
    id: 'gh',
    z: 6700,
    leg: 'ghana',
    place: 'Accra ring road',
    dish: 'waakye',
    fan: 'Kwame Boateng',
    role: 'Accra Highlife Trumpeter',
    landmark: 'Gold Coast Shoreline · Accra',
    storyline:
      'Draped in vibrant woven kente, highlife trumpeter Kwame Boateng sounds a brass fanfare along the Accra seafront, rallying bikers for the awareness ride and handing over banana-leaf waakye with shito.',
    theme: 'coast-horn',
    shirtHex: '#ca8a04',
    hatHex: '#dc2626',
  },
  {
    id: 'ci',
    z: 8220,
    leg: 'cote',
    place: 'Grand-Bassam highway',
    dish: 'attiéké',
    fan: 'Mariam Koné',
    role: 'Grand-Bassam Bead Artisan',
    landmark: 'Grand-Bassam Atlantic Lagoon',
    storyline:
      'Beneath swaying palms between the lagoon and the surf, artisan Mariam Koné and local teachers wave enthusiastically, gifting a hand-strung cowrie charm and crisp cassava attiéké with grilled fish.',
    theme: 'palm-lagoon',
    shirtHex: '#ea580c',
    hatHex: '#16a34a',
  },
  {
    id: 'lr',
    z: 9820,
    leg: 'liberia',
    place: 'Monrovia bay road',
    dish: 'palm butter',
    fan: 'Korpo Freeman',
    role: 'Broad Street Community Nurse',
    landmark: 'Centennial Pavilion & Ducor Hill',
    storyline:
      'Near Monrovia’s historic Centennial Pavilion with Ducor Hill overlooking the Atlantic bay, community nurse Korpo Freeman shares rich Liberian palm butter and points ahead to the cheering crowd gathered at the Monrovia Beach RV Camp!',
    theme: 'monrovia',
    shirtHex: '#1d4ed8',
    hatHex: '#ef4444',
  },
  {
    id: 'gn',
    z: 10960,
    leg: 'guinea',
    place: 'Kindia highland pass',
    dish: 'poulet yassa',
    fan: 'Mamadou Diallo',
    role: 'Fouta Djallon Balafon Master',
    landmark: 'Kindia Escarpment & Bridal Veil Falls',
    storyline:
      'High on the misty emerald Fouta Djallon pass, master lutist Mamadou Diallo taps bright wooden balafon melodies beside a mountain cascade, serving caramelized onion-and-lemon poulet yassa.',
    theme: 'highland',
    shirtHex: '#059669',
    hatHex: '#ffffff',
  },
  {
    id: 'ml',
    z: 12160,
    leg: 'mali',
    dish: 'tiguadèguèna',
    place: 'Bamako riverside',
    fan: 'Aminata Traoré',
    role: 'Bamako Bogolan Mudcloth Artist',
    landmark: 'Niger River & Ancient Baobabs',
    storyline:
      'Under giant riverside baobabs in Bamako, textile artist Aminata Traoré displays bold ochre-and-indigo bogolan mudcloth symbols of courage and ladles rich peanut tiguadèguèna stew.',
    theme: 'baobab-river',
    shirtHex: '#92400e',
    hatHex: '#f59e0b',
  },
  {
    id: 'gm',
    z: 13240,
    leg: 'gambia',
    place: 'Serrekunda junction',
    dish: 'benachin',
    fan: 'Lamin Ceesay',
    role: 'Smiling Coast Kora Griot',
    landmark: 'Banjul–Serrekunda Atlantic Strip',
    storyline:
      'Twenty-one kora strings sparkle under Lamin Ceesay’s thumbs along the Smiling Coast of The Gambia. Families wave from the roadside veranda and share steaming benachin rice for the final border.',
    theme: 'kora',
    shirtHex: '#2563eb',
    hatHex: '#facc15',
  },
  {
    id: 'sn',
    z: 14320,
    leg: 'senegal',
    place: 'Dakar Corniche Ouest',
    dish: 'thiéboudienne',
    fan: 'Fatou Ndiaye',
    role: 'Dakar Corniche Teranga Host',
    landmark: 'African Renaissance Monument & Mamelles',
    storyline:
      'With the colossal bronze African Renaissance Monument and Phare des Mamelles shining above Dakar’s Atlantic Corniche, Fatou Ndiaye greets the road-worn SUV with sabar drums and Senegal’s national dish, thiéboudienne!',
    theme: 'corniche',
    shirtHex: '#db2777',
    hatHex: '#fde047',
  },
];

export interface TownStopDef {
  z: number;
  name: string;
  country: CountryId;
}

export const ROUTE_TOWNS: TownStopDef[] = [
  { z: 880, name: 'Badagry', country: 'nigeria' },
  { z: 2420, name: 'Cotonou', country: 'benin' },
  { z: 2885, name: 'Ouidah Plage', country: 'benin' },
  { z: 3440, name: 'Aného', country: 'togo' },
  { z: 3740, name: 'Lomé', country: 'togo' },
  { z: 5220, name: 'Ouagadougou', country: 'burkina' },
  { z: 6640, name: 'Accra', country: 'ghana' },
  { z: 8140, name: 'Abidjan', country: 'cote' },
  { z: 9740, name: 'Monrovia', country: 'liberia' },
  { z: 10900, name: 'Kindia', country: 'guinea' },
  { z: 12100, name: 'Bamako', country: 'mali' },
  { z: 13180, name: 'Serrekunda', country: 'gambia' },
  { z: 14240, name: 'Dakar', country: 'senegal' },
];

export function nextTownAfter(z: number): { name: string; distanceM: number; estLitres: number } {
  const found = ROUTE_TOWNS.find((t) => t.z > z + 35) ?? { z: DAKAR_Z, name: 'Dakar Corniche', country: 'senegal' as CountryId };
  const distanceM = Math.max(50, Math.round(found.z - z));
  const estLitres = Math.max(2, Math.ceil(distanceM * 0.0165));
  return { name: found.name, distanceM, estLitres };
}

export const FUEL_STOPS: FuelStationDef[] = [
  { id: 'fuel-ng', z: 660, country: 'nigeria', place: 'Badagry road', canopy: 'Green canopy' },
  { id: 'fuel-bj', z: 2220, country: 'benin', place: 'Cotonou Marina coast', canopy: 'Coastal station' },
  { id: 'fuel-tg', z: 3620, country: 'togo', place: 'Aného–Lomé beach road', canopy: 'Atlantic station' },
  { id: 'fuel-bf', z: 4980, country: 'burkina', place: 'Ouagadougou approach', canopy: 'Savanna pump' },
  { id: 'fuel-gh', z: 6420, country: 'ghana', place: 'Kumasi highway', canopy: 'Gold Coast station' },
  { id: 'fuel-ci', z: 7920, country: 'cote', place: 'Abidjan lagoon road', canopy: 'Lagoon canopy' },
  { id: 'fuel-lr', z: 9560, country: 'liberia', place: 'Paynesville highway', canopy: 'Gallon pump' },
  { id: 'fuel-ml', z: 11880, country: 'mali', place: 'Bamako west road', canopy: 'Sahel station' },
  { id: 'fuel-gm', z: 12980, country: 'gambia', place: 'Banjul highway', canopy: 'Riverfront pump' },
  { id: 'fuel-sn', z: 14020, country: 'senegal', place: 'Thiès expressway', canopy: 'Baobab station' },
];

export const ROUTE_TRIGGERS: RouteTrigger[] = [
  { id: 'trig-hilla', z: HILLA_Z, scenarioId: 'camouflage-scare', source: 'catalog', nextZ: TOGO_Z, nextCountry: 'togo' },
  { id: 'trig-cinkasse', z: CINKASSE_Z, scenarioId: 'ouaga-rumour', source: 'catalog', nextZ: BURKINA_Z, nextCountry: 'burkina' },
  { id: 'trig-ouaga-wheel', z: 5090, scenarioId: 'ouaga-wheel', source: 'road' },
  { id: 'trig-paga', z: PAGA_Z, scenarioId: 'paga-laissez', source: 'catalog', nextZ: GHANA_Z, nextCountry: 'ghana' },
  { id: 'trig-octane', z: 6200, scenarioId: 'octane', source: 'catalog' },
  { id: 'trig-jamestown', z: 6740, scenarioId: 'jamestown-stop', source: 'road' },
  { id: 'trig-food', z: 6900, scenarioId: 'street-food', source: 'catalog' },
  { id: 'trig-convoy', z: 7120, scenarioId: 'convoy', source: 'catalog' },
  { id: 'trig-listen', z: 7300, scenarioId: 'solidarity-listen', source: 'catalog' },
  { id: 'trig-sticker', z: 7430, scenarioId: 'sticker', source: 'catalog' },
  { id: 'trig-elubo', z: ELUBO_Z, scenarioId: 'wrong-colour', source: 'catalog', nextZ: COTE_Z, nextCountry: 'cote' },
  { id: 'trig-bassam-beach', z: 8270, scenarioId: 'bassam-beach', source: 'road' },
  { id: 'trig-tint', z: 8560, scenarioId: 'tint-permit', source: 'catalog' },
  {
    id: 'trig-logouale',
    z: LOGOUALE_Z,
    scenarioId: 'deposit',
    source: 'catalog',
    nextZ: LIBERIA_Z,
    nextCountry: 'liberia',
    forcedSwap: 'liberia-collapse',
  },
  { id: 'trig-ruts', z: 9300, scenarioId: 'lost-petrol', source: 'catalog' },
  { id: 'trig-monrovia', z: 10040, scenarioId: 'monrovia-meet', source: 'catalog' },
  { id: 'trig-supplies', z: 10190, scenarioId: 'orphanage-run', source: 'catalog' },
  { id: 'trig-hotel', z: GUINEA_BORDER_Z - 40, scenarioId: 'hotel-africa', source: 'catalog', nextZ: GUINEA_Z, nextCountry: 'guinea' },
  { id: 'trig-guinea', z: KOUREMALE_Z, scenarioId: 'guinea-pass', source: 'road', nextZ: MALI_Z, nextCountry: 'mali' },
  { id: 'trig-mali', z: KAYES_Z, scenarioId: 'bamako-bridge', source: 'road', nextZ: GAMBIA_Z, nextCountry: 'gambia' },
  {
    id: 'trig-gambia',
    z: KARANG_Z,
    scenarioId: 'gambia-ferry',
    source: 'road',
    nextZ: SENEGAL_Z,
    nextCountry: 'senegal',
    forcedSwap: 'uju-night',
  },
];

export function legAt(z: number): LegId {
  if (z < BENIN_Z) return 'nigeria';
  if (z < TOGO_Z) return 'benin';
  if (z < BURKINA_Z) return 'togo';
  if (z < GHANA_Z) return 'burkina';
  if (z < COTE_Z) return 'ghana';
  if (z < LIBERIA_Z) return 'cote';
  if (z < GUINEA_Z) return 'liberia';
  if (z < MALI_Z) return 'guinea';
  if (z < GAMBIA_Z) return 'mali';
  if (z < SENEGAL_Z) return 'gambia';
  return 'senegal';
}

export function lineAt(z: number): { local: string; en: string; who?: 'chidima' | 'uju' } {
  if (z < 400) return { local: 'Uju: Chidima, hold our lane well—make we move!', en: 'Chidima, keep our lane steady—let’s roll! — Pidgin', who: 'uju' };
  if (z < 900) return { local: 'Chidima: Ẹ lọ sílẹ̀. Ẹ má ṣe yára jù.', en: 'Go well. Steady toward Badagry. — Yoruba', who: 'chidima' };
  if (z < SEME_Z) return { local: 'Uju: Seme border dey front—keep papers ready.', en: 'Seme border is ahead—keep papers ready. — Pidgin', who: 'uju' };
  if (z < 2350) return { local: 'Chidima: Bienvenue à Cotonou.', en: 'Welcome to Cotonou. — French', who: 'chidima' };
  if (z < 2850) return { local: 'Uju: Kú àbọ̀ dó Bɛnɛɛ! Ali ɔ nyɔ́.', en: 'Welcome to Benin! The coastal road is open. — Fon', who: 'uju' };
  if (z < HILLA_Z) return { local: 'Chidima: La route longe la mer.', en: 'The road follows the sea. — French', who: 'chidima' };
  if (z < TOGO_Z) return { local: 'Uju: Hillacondji. Papiers, s’il vous plaît.', en: 'Hillacondji. Papers, please. — French', who: 'uju' };
  if (z < 3900) return { local: 'Chidima: Woezɔ va Togo! Mɔa dzi le nyuie.', en: 'Welcome to Togo! Travel well on the road. — Ewe', who: 'chidima' };
  if (z < BURKINA_Z) return { local: 'Uju: Lomé est devant, puis la route du nord.', en: 'Lomé is ahead, then the northern road. — French', who: 'uju' };
  if (z < 5200) return { local: 'Chidima: Ne y waoongo! Ouagadougou sorã.', en: 'Welcome! The road to Ouagadougou. — Mooré', who: 'chidima' };
  if (z < GHANA_Z) return { local: 'Uju: Cap au sud vers Paga.', en: 'Heading south toward Paga. — French', who: 'uju' };
  if (z < 6800) return { local: 'Chidima: Akwaaba! Nante yie wɔ kwan so.', en: 'Welcome! Safe journey on the highway. — Twi', who: 'chidima' };
  if (z < COTE_Z) return { local: 'Uju: Chale, Accra to Elubo road dey flow.', en: 'Friend, the Accra–Elubo road is moving. — Ghanaian Pidgin', who: 'uju' };
  if (z < 8300) return { local: 'Chidima: I ni ce! Sira fila bɛ taa Abidjan.', en: 'Greetings! The dual road runs to Abidjan. — Dioula', who: 'chidima' };
  if (z < LIBERIA_Z) return { local: 'Uju: Bonne route vers l’ouest.', en: 'Safe travels westward. — French', who: 'uju' };
  if (z < GUINEA_Z) return { local: 'Chidima: You welcome, my people! Easy on the red road.', en: 'Welcome! Steady on the laterite road. — Liberian Koloqua', who: 'chidima' };
  if (z < MALI_Z) return { local: 'Uju: On jaaraama! Fouta Djallon laawol.', en: 'Welcome! Across the Fouta Djallon pass. — Pular', who: 'uju' };
  if (z < GAMBIA_Z) return { local: 'Chidima: Aw ni ce! Bamako ka taa Kayes.', en: 'Welcome! From Bamako toward Kayes. — Bambara', who: 'chidima' };
  if (z < SENEGAL_Z) return { local: 'Uju: I beendaa! Banjul sila mu ñin ti.', en: 'Welcome! This is the Banjul river road. — Mandinka', who: 'uju' };
  if (z < 14350) return { local: 'Chidima: Dalal ak jàmm! Yoonu Ndakaaru.', en: 'Welcome in peace! The road to Dakar. — Wolof', who: 'chidima' };
  return { local: 'Uju: Dakar — La Corniche de l’Atlantique est devant!', en: 'Dakar — The Atlantic Corniche is right ahead! — French', who: 'uju' };
}
