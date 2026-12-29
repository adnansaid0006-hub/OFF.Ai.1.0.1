import type {ThemeId} from './types';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  mode: 'dark' | 'light';
  swatch: string;
  vars: Record<string, string>;
}

function makeDark(
  id: ThemeId,
  name: string,
  bg: string,
  elevated: string,
  sidebar: string,
  accent: string,
  accent2: string,
  accentText: string,
  text = '#f6f3f5',
  muted = '#b0a6ad',
  glowRgb = '225,29,72',
): ThemeDef {
  return {
    id,
    name,
    mode: 'dark',
    swatch: accent,
    vars: {
      '--th-bg': bg,
      '--th-bg-elevated': elevated,
      '--th-sidebar': sidebar,
      '--th-surface': 'rgba(255, 255, 255, 0.048)',
      '--th-surface-strong': 'rgba(255, 255, 255, 0.085)',
      '--th-text': text,
      '--th-muted': muted,
      '--th-border': 'rgba(255, 255, 255, 0.10)',
      '--th-ring': `rgba(${glowRgb}, 0.5)`,
      '--th-accent': accent,
      '--th-accent-2': accent2,
      '--th-accent-soft': `rgba(${glowRgb}, 0.16)`,
      '--th-accent-text': accentText,
      '--th-on-accent': '#ffffff',
      '--th-on-gradient': '#0f172a',
      '--th-gradient': `linear-gradient(135deg, ${accent} 0%, ${accent2} 100%)`,
      '--th-canvas-glow': `radial-gradient(circle at 76% 12%, rgba(${glowRgb}, 0.15), transparent 46%), radial-gradient(circle at 18% 85%, rgba(${glowRgb}, 0.09), transparent 44%)`,
      '--th-scrollbar': 'rgba(255, 255, 255, 0.18)',
      '--th-badge-ok': '#34d399',
      '--th-badge-warn': '#fbbf24',
      '--th-badge-bad': '#fb7185',
      '--th-badge-info': '#93c5fd',
      '--th-input-bg': 'rgba(255, 255, 255, 0.06)',
      '--th-composer-bg': `${elevated}e6`,
    },
  };
}

function makeLight(
  id: ThemeId,
  name: string,
  bg: string,
  elevated: string,
  sidebar: string,
  accent: string,
  accent2: string,
  accentText: string,
  glowRgb: string,
): ThemeDef {
  return {
    id,
    name,
    mode: 'light',
    swatch: accent,
    vars: {
      '--th-bg': bg,
      '--th-bg-elevated': elevated,
      '--th-sidebar': sidebar,
      '--th-surface': 'rgba(15, 23, 42, 0.038)',
      '--th-surface-strong': 'rgba(15, 23, 42, 0.075)',
      '--th-text': '#0f172a',
      '--th-muted': '#475569',
      '--th-border': 'rgba(15, 23, 42, 0.12)',
      '--th-ring': `rgba(${glowRgb}, 0.42)`,
      '--th-accent': accent,
      '--th-accent-2': accent2,
      '--th-accent-soft': `rgba(${glowRgb}, 0.12)`,
      '--th-accent-text': accentText,
      '--th-on-accent': '#ffffff',
      '--th-on-gradient': '#0f172a',
      '--th-gradient': `linear-gradient(135deg, ${accent} 0%, ${accent2} 100%)`,
      '--th-canvas-glow': `radial-gradient(circle at 80% 10%, rgba(${glowRgb}, 0.09), transparent 44%), radial-gradient(circle at 12% 88%, rgba(${glowRgb}, 0.06), transparent 42%)`,
      '--th-scrollbar': 'rgba(15, 23, 42, 0.2)',
      '--th-badge-ok': '#047857',
      '--th-badge-warn': '#b45309',
      '--th-badge-bad': '#be123c',
      '--th-badge-info': '#4338ca',
      '--th-input-bg': 'rgba(255, 255, 255, 0.92)',
      '--th-composer-bg': 'rgba(255, 255, 255, 0.92)',
    },
  };
}

export const THEMES: ThemeDef[] = [
  // 13 Dark Themes
  makeDark('red', 'Crimson', '#0b0305', '#15060a', '#0e0407', '#e11d48', '#fb7185', '#fda4af', '#f8f1f3', '#bc9ea6', '225,29,72'),
  makeDark('dark', 'Obsidian', '#09090b', '#131317', '#0d0d11', '#3f3f46', '#71717a', '#e4e4e7', '#f4f4f5', '#a1a1aa', '161,161,170'),
  makeDark('pink', 'Rose', '#10060c', '#1a0b14', '#13070e', '#db2777', '#f472b6', '#f9a8d4', '#fdf2f8', '#c4a2b4', '219,39,119'),
  makeDark('emerald', 'Emerald', '#040d09', '#091811', '#05110c', '#059669', '#34d399', '#6ee7b7', '#ecfdf5', '#96bfb0', '16,185,129'),
  makeDark('purple', 'Amethyst', '#0a0612', '#140c22', '#0d0817', '#7c3aed', '#a78bfa', '#c4b5fd', '#f5f3ff', '#ada1c4', '139,92,246'),
  makeDark('ocean', 'Ocean', '#040b14', '#081524', '#050e19', '#0284c7', '#38bdf8', '#7dd3fc', '#f0f9ff', '#97b4c9', '14,165,233'),
  makeDark('gold', 'Amber Gold', '#0d0903', '#191207', '#100b04', '#d97706', '#fbbf24', '#fcd34d', '#fffbeb', '#c2b395', '245,158,11'),
  makeDark('sunset', 'Sunset', '#100704', '#1b0d08', '#120805', '#ea580c', '#fb923c', '#fdba74', '#fff7ed', '#c2a799', '249,115,22'),
  makeDark('cyan', 'Teal Cyan', '#030d0f', '#07181c', '#041013', '#0891b2', '#22d3ee', '#67e8f9', '#ecfeff', '#95b9bf', '6,182,212'),
  makeDark('indigo', 'Indigo', '#060714', '#0e1026', '#08091a', '#4f46e5', '#818cf8', '#a5b4fc', '#eef2ff', '#a2a7c9', '99,102,241'),
  makeDark('lime', 'Forest Lime', '#080d03', '#111907', '#0a1104', '#65a30d', '#a3e635', '#bef264', '#f7fee7', '#a8b896', '132,204,22'),
  makeDark('coffee', 'Espresso', '#0e0906', '#18100b', '#110b08', '#9a6b47', '#d4a373', '#e6c6a4', '#faf3ec', '#bba99a', '180,130,86'),
  makeDark('graphite', 'Graphite', '#0f1115', '#171b22', '#12151b', '#475569', '#94a3b8', '#cbd5e1', '#f1f5f9', '#94a3b8', '100,116,139'),

  // 5 Light Themes
  makeLight('light', 'Daylight', '#f8fafc', '#ffffff', '#f1f5f9', '#e11d48', '#fb7185', '#be123c', '225,29,72'),
  makeLight('sakura', 'Sakura', '#fff5f7', '#ffffff', '#fcebef', '#be123c', '#f472b6', '#be123c', '219,39,119'),
  makeLight('mint', 'Mint', '#f2fbf7', '#ffffff', '#e4f5ed', '#047857', '#10b981', '#047857', '5,150,105'),
  makeLight('lavender', 'Lavender', '#f6f4ff', '#ffffff', '#ece8fc', '#4338ca', '#7c3aed', '#4338ca', '109,40,217'),
  makeLight('sand', 'Warm Sand', '#faf6ef', '#fffdf9', '#f2eadc', '#b45309', '#d97706', '#b45309', '180,83,9'),
];

export function applyTheme(themeId: ThemeId): void {
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.id);
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  for (const [key, value] of Object.entries(theme.vars)) {
    root.style.setProperty(key, value);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme.vars['--th-bg']);
  }
}

export function getTheme(themeId: ThemeId): ThemeDef {
  return THEMES.find((t) => t.id === themeId) || THEMES[0];
}
