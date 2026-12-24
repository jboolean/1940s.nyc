import {
  CONTROLS,
  defaults,
  GROUPS,
  PRESETS,
  settingsFrom,
  type Settings,
} from './darkroom.ts';

const KEY = 'street-view-darkroom';
/** The histogram reads a small copy of the picture this often. */
const HISTOGRAM_MS = 500;
const SAMPLE = { width: 192, height: 108 };
const CHART = { width: 256, height: 64 };
/** Keys that move a slider, which must not move the walker too. */
const SLIDER_KEYS = /^(Arrow|Page|Home|End|Key[WASD]$|Shift)/;

const element = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  parent: HTMLElement,
  text = ''
) => {
  const made = document.createElement(tag);
  made.textContent = text;
  parent.append(made);
  return made;
};

const load = () => {
  try {
    return settingsFrom(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaults();
  }
};
const save = (settings: Settings) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // The settings then last as long as the page.
  }
};

/**
 * Fills the panel and hands every change to `apply`. A still view takes no
 * stored settings, so that its pictures always look alike.
 */
export const makeDarkroom = ({
  root,
  opener,
  isStored,
  apply,
  onMix,
}: {
  root: HTMLElement;
  opener: HTMLElement;
  isStored: boolean;
  apply: (settings: Settings) => void;
  /** The mix shows only in black and white. */
  onMix: () => void;
}) => {
  let settings = isStored ? load() : defaults();
  const rows = new Map<string, () => void>();

  const head = element('header', root);
  element('h2', head, 'Darkroom');
  const close = element('button', head, 'Close (I)');
  const chart = element('canvas', head);
  Object.assign(chart, CHART);
  chart.setAttribute('aria-label', 'Histogram of the picture');

  const changed = () => {
    apply(settings);
    save(settings);
    rows.forEach((show) => show());
  };
  const set = (key: string, value: number) => {
    settings = { ...settings, [key]: value };
    if (GROUPS[0]!.controls.some((control) => control.key === key)) onMix();
    changed();
  };

  const presets = element('div', root);
  presets.className = 'presets';
  for (const preset of PRESETS) {
    element('button', presets, preset.name).addEventListener('click', () => {
      const { grain, vignette } = settings;
      settings = {
        ...defaults(),
        grain: grain!,
        vignette: vignette!,
        ...preset.set,
      };
      if (GROUPS[0]!.controls.some(({ key }) => key in preset.set)) onMix();
      changed();
    });
  }

  for (const [index, { title, controls }] of GROUPS.entries()) {
    const group = element('details', root);
    group.open = index < 2;
    element('summary', group, title);
    for (const { key, label, min, max, step, value } of controls) {
      const row = element('label', group);
      element('span', row, label);
      const shown = element('output', row);
      const slider = element('input', row);
      Object.assign(slider, { type: 'range', min, max, step });
      const digits = step < 1 ? 2 : 0;
      rows.set(key, () => {
        slider.value = String(settings[key]);
        shown.textContent = settings[key]!.toFixed(digits);
      });
      slider.addEventListener('input', () => set(key, Number(slider.value)));
      row.addEventListener('dblclick', () => set(key, value));
    }
  }

  const actions = element('div', root);
  actions.className = 'presets';
  element('button', actions, 'Reset').addEventListener('click', () => {
    settings = defaults();
    changed();
  });
  const copy = element('button', actions, 'Copy settings');
  const copied = element('textarea', root);
  copied.hidden = true;
  copied.readOnly = true;
  copied.rows = 6;
  copy.addEventListener('click', () => {
    const text = JSON.stringify(
      Object.fromEntries(CONTROLS.map(({ key }) => [key, settings[key]]))
    );
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(() => {
        copy.textContent = 'Copied';
        setTimeout(() => (copy.textContent = 'Copy settings'), 1500);
      })
      // Without a clipboard the text is there to be selected.
      .catch(() => {
        copied.hidden = false;
        copied.value = text;
        copied.select();
      });
  });

  root.addEventListener('keydown', (event) => {
    if (
      event.target instanceof HTMLInputElement &&
      SLIDER_KEYS.test(event.code)
    ) {
      event.stopPropagation();
    }
  });

  /** On a wide screen the panel starts below the buttons, however they wrap. */
  const place = () => {
    const { bottom } = opener.closest('#controls')!.getBoundingClientRect();
    root.style.setProperty('--below', `${bottom + 8}px`);
  };
  const toggle = () => {
    root.hidden = !root.hidden;
    opener.setAttribute('aria-expanded', String(!root.hidden));
    if (!root.hidden) place();
  };
  close.addEventListener('click', toggle);
  opener.addEventListener('click', toggle);
  window.addEventListener('resize', place);

  const sample = Object.assign(document.createElement('canvas'), SAMPLE);
  const reader = sample.getContext('2d', { willReadFrequently: true })!;
  const painter = chart.getContext('2d')!;
  let drawn = 0;
  /**
   * Call right after drawing: the picture is gone by the next frame. Reads
   * single pixels, so that the ends of the range are not averaged away.
   */
  const measure = (picture: HTMLCanvasElement, now: number) => {
    if (root.hidden || now - drawn < HISTOGRAM_MS) return;
    drawn = now;
    reader.imageSmoothingEnabled = false;
    reader.drawImage(picture, 0, 0, SAMPLE.width, SAMPLE.height);
    const { data } = reader.getImageData(0, 0, SAMPLE.width, SAMPLE.height);
    const counts = new Array<number>(CHART.width).fill(0);
    for (let at = 0; at < data.length; at += 4) {
      const light = Math.round(
        0.2126 * data[at]! + 0.7152 * data[at + 1]! + 0.0722 * data[at + 2]!
      );
      counts[light] = counts[light]! + 1;
    }
    // A clipped end would otherwise flatten all the rest.
    const top = Math.max(1, ...counts.slice(2, -2));
    painter.clearRect(0, 0, CHART.width, CHART.height);
    painter.fillStyle = '#d8d3c6';
    counts.forEach((count, x) => {
      const height = Math.min(1, count / top) * CHART.height;
      painter.fillRect(x, CHART.height - height, 1, height);
    });
  };

  apply(settings);
  rows.forEach((show) => show());
  return { toggle, measure };
};
