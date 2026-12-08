import { WEATHER_KINDS, WEATHER_LABEL, type WeatherKind } from '../weather/weather';

export interface WeatherHud {
  /** Show the dominant weather in the HUD pill. */
  setWeather: (kind: WeatherKind) => void;
  /** Dev-only: reflect the override select (null = automatic). */
  setDevInfo: (text: string) => void;
}

/**
 * Small weather pill next to the clock, plus (with ?dev=1) a manual override picker.
 */
export function mountWeatherHud(
  root: HTMLElement,
  opts: { dev: boolean; onDevOverride: (kind: WeatherKind | null) => void },
): WeatherHud {
  const pill = document.createElement('div');
  pill.className = 'meter slab wx-pill';
  pill.id = 'm-weather';
  pill.setAttribute('aria-live', 'polite');
  const clock = root.querySelector('#m-clock');
  if (clock) clock.after(pill);
  else root.querySelector('.meters')?.appendChild(pill);

  let devInfo: HTMLElement | null = null;
  if (opts.dev) {
    const panel = document.createElement('div');
    panel.className = 'wx-dev slab';
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Weather override (dev)');
    const auto = document.createElement('option');
    auto.value = 'auto';
    auto.textContent = '🌦️ Auto weather';
    select.appendChild(auto);
    for (const k of WEATHER_KINDS) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = `${WEATHER_LABEL[k].icon} ${WEATHER_LABEL[k].name}`;
      select.appendChild(o);
    }
    select.addEventListener('change', () => {
      opts.onDevOverride(select.value === 'auto' ? null : (select.value as WeatherKind));
      select.blur();
    });
    devInfo = document.createElement('span');
    devInfo.className = 'wx-dev-info';
    panel.append(select, devInfo);
    (root.querySelector('.stage') ?? root).appendChild(panel);
  }

  let shown: WeatherKind | null = null;
  return {
    setWeather: (kind) => {
      if (kind === shown) return;
      shown = kind;
      const l = WEATHER_LABEL[kind];
      pill.textContent = `${l.icon} ${l.name}`;
      pill.title = l.name;
      pill.dataset.kind = kind;
    },
    setDevInfo: (text) => {
      if (devInfo) devInfo.textContent = text;
    },
  };
}
