import type { CountryId } from '../core/types';

export interface LandmarkPhotoDef {
  id: string;
  countryId: CountryId;
  countryName: string;
  city: string;
  title: string;
  file: string;
  z: number;
  side: -1 | 1;
}

export function landmarkPhotoUrl(file: string): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base}photos/${file}`;
}

export const ROAD_PHOTO_LANDMARKS: LandmarkPhotoDef[] = [
  {
    id: 'ng-theatre',
    countryId: 'nigeria',
    countryName: 'Nigeria',
    city: 'Lagos',
    title: 'National Arts Theatre',
    file: 'nigeria-national-theatre.jpg',
    z: 165,
    side: -1,
  },
  {
    id: 'ng-bridge',
    countryId: 'nigeria',
    countryName: 'Nigeria',
    city: 'Lagos',
    title: 'Lekki-Ikoyi Link Bridge',
    file: 'nigeria-lekki-bridge.jpg',
    z: 640,
    side: 1,
  },
  {
    id: 'bj-amazone',
    countryId: 'benin',
    countryName: 'Benin',
    city: 'Cotonou',
    title: 'Monument Amazone',
    file: 'benin-amazone.jpg',
    z: 2150,
    side: -1,
  },
  {
    id: 'bj-ouidah',
    countryId: 'benin',
    countryName: 'Benin',
    city: 'Ouidah',
    title: 'Porte du Non-Retour',
    file: 'benin-ouidah-gate.jpg',
    z: 2780,
    side: 1,
  },
  {
    id: 'tg-lome',
    countryId: 'togo',
    countryName: 'Togo',
    city: 'Lomé',
    title: "Monument de l'Indépendance",
    file: 'togo-lome-monument.jpg',
    z: 3680,
    side: -1,
  },
  {
    id: 'bf-ouaga',
    countryId: 'burkina',
    countryName: 'Burkina Faso',
    city: 'Ouagadougou',
    title: 'Monument aux Héros Nationaux',
    file: 'burkina-ouaga.jpg',
    z: 4920,
    side: 1,
  },
  {
    id: 'gh-jamestown',
    countryId: 'ghana',
    countryName: 'Ghana',
    city: 'Accra',
    title: 'James Fort & Jamestown Lighthouse',
    file: 'ghana-jamestown-hero.jpg',
    z: 6420,
    side: -1,
  },
  {
    id: 'ci-bassam',
    countryId: 'cote',
    countryName: "Côte d'Ivoire",
    city: 'Grand-Bassam',
    title: 'Assoyam Historic Coast',
    file: 'cote-bassam.jpg',
    z: 7940,
    side: -1,
  },
  {
    id: 'lr-monrovia',
    countryId: 'liberia',
    countryName: 'Liberia',
    city: 'Monrovia',
    title: 'Centennial & Ducor Skyline',
    file: 'liberia-monrovia.jpg',
    z: 9420,
    side: 1,
  },
  {
    id: 'gn-conakry',
    countryId: 'guinea',
    countryName: 'Guinea',
    city: 'Conakry',
    title: 'Grand Mosque of Conakry',
    file: 'guinea-conakry-mosque.jpg',
    z: 10940,
    side: -1,
  },
  {
    id: 'ml-djenne',
    countryId: 'mali',
    countryName: 'Mali',
    city: 'Djenné',
    title: 'Great Mosque of Djenné',
    file: 'mali-djenne-mosque.jpg',
    z: 12020,
    side: 1,
  },
  {
    id: 'gm-arch22',
    countryId: 'gambia',
    countryName: 'The Gambia',
    city: 'Banjul',
    title: 'Arch 22 Memorial',
    file: 'gambia-arch22.jpg',
    z: 13120,
    side: -1,
  },
  {
    id: 'sn-renaissance',
    countryId: 'senegal',
    countryName: 'Senegal',
    city: 'Dakar',
    title: 'African Renaissance Monument',
    file: 'senegal-renaissance.jpg',
    z: 14180,
    side: 1,
  },
];

export const COUNTRY_LANDMARKS: Record<CountryId, LandmarkPhotoDef> = {
  nigeria: ROAD_PHOTO_LANDMARKS[0],
  benin: ROAD_PHOTO_LANDMARKS[2],
  togo: ROAD_PHOTO_LANDMARKS[4],
  burkina: ROAD_PHOTO_LANDMARKS[5],
  ghana: ROAD_PHOTO_LANDMARKS[6],
  cote: ROAD_PHOTO_LANDMARKS[7],
  liberia: ROAD_PHOTO_LANDMARKS[8],
  guinea: ROAD_PHOTO_LANDMARKS[9],
  mali: ROAD_PHOTO_LANDMARKS[10],
  gambia: ROAD_PHOTO_LANDMARKS[11],
  senegal: ROAD_PHOTO_LANDMARKS[12],
};
