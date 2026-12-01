import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getMomongaPalette } from '../characters/momonga/palettes';
import { STRINGS } from '../shared/i18n';
import { SoundEngine } from '../shared/soundEngine';
import {
  DEFAULT_CONFIG,
  type AppConfig,
  type EmoteId,
  type Language,
  type PaletteId,
  type ShortcutsConfig,
  type UpdateConfigResult,
} from '../shared/types';

type TabId = 'general' | 'appearance' | 'interaction' | 'shortcuts';

const appEl = document.getElementById('app')!;
const sound = new SoundEngine();

let config: AppConfig = structuredClone(DEFAULT_CONFIG);
let activeTab: TabId = 'general';
let recordingShortcutKey: keyof ShortcutsConfig | null = null;
let shortcutWarnings: string[] = [];
let resetFeedback = false;

async function commitConfig(mutator: (draft: AppConfig) => void): Promise<void> {
  const draft: AppConfig = structuredClone(config);
  mutator(draft);
  config = draft;
  sound.configure(config.sound.enabled, config.sound.volume);
  render();

  try {
    const res = await invoke<UpdateConfigResult>('update_config', { patch: draft });
    config = res.config;
    shortcutWarnings = res.shortcutWarnings;
    sound.configure(config.sound.enabled, config.sound.volume);
    render();
  } catch (err) {
    console.error('[deskawa] update_config failed:', err);
  }
}

function formatKeyEventToShortcut(e: KeyboardEvent): string | null {
  if (e.key === 'Escape') return '__CANCEL__';
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
    return null;
  }

  const parts: string[] = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (e.metaKey) parts.push('Super');

  let mainKey = '';
  if (/^Key[A-Z]$/.test(e.code)) {
    mainKey = e.code.slice(3);
  } else if (/^Digit[0-9]$/.test(e.code)) {
    mainKey = e.code.slice(5);
  } else if (/^F([1-9]|1[0-2])$/.test(e.code)) {
    mainKey = e.code;
  } else if (e.code === 'Space') {
    mainKey = 'Space';
  } else if (e.code.startsWith('Arrow')) {
    mainKey = e.code.slice(5);
  } else if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
    mainKey = e.key.toUpperCase();
  }

  if (!mainKey || parts.length === 0) {
    return null;
  }
  parts.push(mainKey);
  return parts.join('+');
}

function render(): void {
  const t = STRINGS[config.language];
  document.title = t.appTitle;

  appEl.innerHTML = '';
  const shell = el('div', 'shell');

  // Header
  const header = el('div', 'header');
  const brand = el('div', 'brand');
  const badge = el('div', 'brand-badge');
  badge.textContent = 'も';
  const brandText = el('div');
  const h1 = el('h1');
  h1.textContent = 'Deskawa';
  const sub = el('p');
  sub.textContent = t.subtitle;
  brandText.append(h1, sub);
  brand.append(badge, brandText);

  const langSwitch = el('div', 'lang-switch');
  for (const lang of ['es', 'en'] as Language[]) {
    const btn = el('button', `lang-btn ${config.language === lang ? 'active' : ''}`);
    btn.textContent = lang.toUpperCase();
    btn.onclick = () => {
      if (config.language !== lang) {
        void commitConfig((d) => {
          d.language = lang;
        });
      }
    };
    langSwitch.appendChild(btn);
  }

  header.append(brand, langSwitch);
  shell.appendChild(header);

  // Tabs
  const tabs = el('div', 'tabs');
  const tabDefs: Array<{ id: TabId; label: string }> = [
    { id: 'general', label: t.tabs.general },
    { id: 'appearance', label: t.tabs.appearance },
    { id: 'interaction', label: t.tabs.interaction },
    { id: 'shortcuts', label: t.tabs.shortcuts },
  ];
  for (const td of tabDefs) {
    const btn = el('button', `tab-btn ${activeTab === td.id ? 'active' : ''}`);
    btn.textContent = td.label;
    btn.onclick = () => {
      recordingShortcutKey = null;
      activeTab = td.id;
      render();
    };
    tabs.appendChild(btn);
  }
  shell.appendChild(tabs);

  // Active tab content
  if (activeTab === 'general') {
    shell.appendChild(buildWindowCard(t));
    shell.appendChild(buildGeneralCard(t));
    shell.appendChild(buildAudioCard(t));
  } else if (activeTab === 'appearance') {
    shell.appendChild(buildAppearanceCard(t));
  } else if (activeTab === 'interaction') {
    shell.appendChild(buildInteractionCard(t));
  } else {
    shell.appendChild(buildShortcutsCard(t));
  }

  const hint = el('div', 'footer-hint');
  hint.textContent = t.footerHint;
  shell.appendChild(hint);

  appEl.appendChild(shell);
}

function buildWindowCard(t: (typeof STRINGS)['es']): HTMLElement {
  const card = makeCard(t.window.title);

  card.appendChild(
    makeRangeRow(
      t.window.scale,
      Math.round(config.scale * 100),
      50,
      180,
      5,
      (v) => `${v}%`,
      (v) =>
        commitConfig((d) => {
          d.scale = v / 100;
        }),
    ),
  );

  card.appendChild(
    makeRangeRow(
      t.window.opacity,
      Math.round(config.opacity * 100),
      20,
      100,
      5,
      (v) => `${v}%`,
      (v) =>
        commitConfig((d) => {
          d.opacity = v / 100;
        }),
    ),
  );

  card.appendChild(
    makeSwitchRow(
      t.window.alwaysOnTop,
      t.window.alwaysOnTopDesc,
      config.alwaysOnTop,
      (checked) =>
        commitConfig((d) => {
          d.alwaysOnTop = checked;
        }),
    ),
  );

  card.appendChild(
    makeSwitchRow(
      t.window.mirror,
      t.window.mirrorDesc,
      config.mirror,
      (checked) =>
        commitConfig((d) => {
          d.mirror = checked;
        }),
    ),
  );

  card.appendChild(
    makeSwitchRow(
      t.window.clickThrough,
      `${t.window.clickThroughDesc} (${config.shortcuts.toggleClickThrough || 'Tray'})`,
      config.clickThrough,
      (checked) =>
        commitConfig((d) => {
          d.clickThrough = checked;
        }),
    ),
  );

  return card;
}

function buildGeneralCard(t: (typeof STRINGS)['es']): HTMLElement {
  const card = makeCard(t.general.title);

  card.appendChild(
    makeSwitchRow(
      t.general.autostart,
      t.general.autostartDesc,
      config.autostart,
      (checked) =>
        commitConfig((d) => {
          d.autostart = checked;
        }),
    ),
  );

  const row = el('div', 'row');
  const info = el('div', 'row-info');
  const label = el('span', 'row-label');
  label.textContent = t.general.resetPos;
  info.appendChild(label);

  const btn = el('button', 'btn');
  btn.textContent = resetFeedback ? t.general.resetPosDone : t.general.resetPos;
  btn.onclick = async () => {
    try {
      config = await invoke<AppConfig>('reset_window_position');
      resetFeedback = true;
      render();
      window.setTimeout(() => {
        resetFeedback = false;
        render();
      }, 1500);
    } catch (err) {
      console.error(err);
    }
  };

  row.append(info, btn);
  card.appendChild(row);
  return card;
}

function buildAudioCard(t: (typeof STRINGS)['es']): HTMLElement {
  const card = makeCard(t.audio.title);

  card.appendChild(
    makeSwitchRow(
      t.audio.enabled,
      t.audio.enabledDesc,
      config.sound.enabled,
      (checked) =>
        commitConfig((d) => {
          d.sound.enabled = checked;
        }),
    ),
  );

  card.appendChild(
    makeRangeRow(
      t.audio.volume,
      Math.round(config.sound.volume * 100),
      0,
      100,
      5,
      (v) => `${v}%`,
      (v) =>
        commitConfig((d) => {
          d.sound.volume = v / 100;
        }),
    ),
  );

  const row = el('div', 'row');
  const info = el('div', 'row-info');
  const btn = el('button', 'btn');
  btn.textContent = t.audio.testSound;
  btn.onclick = () => {
    sound.configure(true, config.sound.volume);
    sound.playKeyClick(Math.random(), true);
  };
  row.append(info, btn);
  card.appendChild(row);

  return card;
}

function buildAppearanceCard(t: (typeof STRINGS)['es']): HTMLElement {
  const wrapper = el('div');

  const palCard = makeCard(t.appearance.palette);
  const grid = el('div', 'palette-grid');
  const paletteIds: PaletteId[] = [
    'momonga-classic',
    'sakura-milk',
    'sky-soda',
    'midnight-lavender',
  ];

  for (const pid of paletteIds) {
    const pal = getMomongaPalette(pid);
    const btn = el('button', `palette-card ${config.palette === pid ? 'active' : ''}`);
    const swatches = el('div', 'swatches');
    for (const color of [pal.deskTop, pal.keyGlow, pal.sky]) {
      const sw = el('span', 'swatch');
      sw.style.backgroundColor = color;
      swatches.appendChild(sw);
    }
    const name = el('span');
    name.textContent = t.appearance.palettes[pid];
    btn.append(swatches, name);
    btn.onclick = () =>
      void commitConfig((d) => {
        d.palette = pid;
      });
    grid.appendChild(btn);
  }
  palCard.appendChild(grid);
  wrapper.appendChild(palCard);

  const propsCard = makeCard(t.appearance.propsTitle);
  propsCard.appendChild(
    makeSwitchRow(
      t.appearance.riceBowl,
      t.appearance.riceBowlDesc,
      config.props.riceBowl,
      (checked) =>
        commitConfig((d) => {
          d.props.riceBowl = checked;
        }),
    ),
  );
  propsCard.appendChild(
    makeSwitchRow(
      t.appearance.yellowCushion,
      t.appearance.yellowCushionDesc,
      config.props.yellowCushion,
      (checked) =>
        commitConfig((d) => {
          d.props.yellowCushion = checked;
        }),
    ),
  );
  propsCard.appendChild(
    makeSwitchRow(
      t.appearance.sakuraPetals,
      t.appearance.sakuraPetalsDesc,
      config.props.sakuraPetals,
      (checked) =>
        commitConfig((d) => {
          d.props.sakuraPetals = checked;
        }),
    ),
  );
  wrapper.appendChild(propsCard);

  return wrapper;
}

function buildInteractionCard(t: (typeof STRINGS)['es']): HTMLElement {
  const wrapper = el('div');

  const pawCard = makeCard(t.interaction.pawMode);
  const group = el('div', 'choice-group');

  const modes: Array<{
    id: AppConfig['pawMode'];
    title: string;
    desc: string;
  }> = [
    {
      id: 'mouse-and-keyboard',
      title: t.interaction.pawClassic,
      desc: t.interaction.pawClassicDesc,
    },
    {
      id: 'two-paws-keyboard',
      title: t.interaction.pawTwo,
      desc: t.interaction.pawTwoDesc,
    },
  ];

  for (const m of modes) {
    const btn = el('button', `choice-btn ${config.pawMode === m.id ? 'active' : ''}`);
    const strong = document.createElement('strong');
    strong.textContent = m.title;
    const span = document.createElement('span');
    span.textContent = m.desc;
    btn.append(strong, span);
    btn.onclick = () =>
      void commitConfig((d) => {
        d.pawMode = m.id;
      });
    group.appendChild(btn);
  }
  pawCard.appendChild(group);
  wrapper.appendChild(pawCard);

  const emoteCard = makeCard(t.interaction.emotesTitle);
  const desc = el('span', 'row-desc');
  desc.textContent = t.interaction.emotesDesc;
  emoteCard.appendChild(desc);

  const emoteRow = el('div', 'emote-row');
  const emotes: Array<{ id: EmoteId; label: string }> = [
    { id: 'auto', label: t.interaction.emoteAuto },
    { id: 'smug', label: t.interaction.emoteSmug },
    { id: 'happy', label: t.interaction.emoteHappy },
    { id: 'crybaby', label: t.interaction.emoteCrybaby },
  ];

  for (const em of emotes) {
    const btn = el('button', 'btn');
    btn.textContent = em.label;
    btn.onclick = () => {
      void invoke('trigger_emote', { emote: em.id });
    };
    emoteRow.appendChild(btn);
  }
  emoteCard.appendChild(emoteRow);
  wrapper.appendChild(emoteCard);

  return wrapper;
}

function buildShortcutsCard(t: (typeof STRINGS)['es']): HTMLElement {
  const card = makeCard(t.shortcuts.title);
  const desc = el('span', 'row-desc');
  desc.textContent = t.shortcuts.desc;
  desc.style.marginBottom = '8px';
  card.appendChild(desc);

  const items: Array<{ key: keyof ShortcutsConfig; label: string }> = [
    { key: 'toggleVisible', label: t.shortcuts.toggleVisible },
    { key: 'toggleClickThrough', label: t.shortcuts.toggleClickThrough },
    { key: 'emoteSmug', label: t.shortcuts.emoteSmug },
    { key: 'emoteHappy', label: t.shortcuts.emoteHappy },
    { key: 'emoteCrybaby', label: t.shortcuts.emoteCrybaby },
  ];

  for (const item of items) {
    const row = el('div', 'row');
    const info = el('div', 'row-info');
    const lbl = el('span', 'row-label');
    lbl.textContent = item.label;
    info.appendChild(lbl);

    const box = el('div', 'shortcut-box');
    const isRec = recordingShortcutKey === item.key;
    const input = document.createElement('input');
    input.type = 'text';
    input.readOnly = true;
    input.className = `shortcut-input ${isRec ? 'recording' : ''}`;
    input.value = isRec ? t.shortcuts.pressKeys : config.shortcuts[item.key] || '—';

    input.onclick = () => {
      recordingShortcutKey = item.key;
      render();
      // Re-focus the freshly rendered input
      window.setTimeout(() => {
        const activeInput = document.querySelector<HTMLInputElement>('.shortcut-input.recording');
        activeInput?.focus();
      }, 0);
    };

    input.onkeydown = (e) => {
      if (recordingShortcutKey !== item.key) return;
      e.preventDefault();
      e.stopPropagation();
      const formatted = formatKeyEventToShortcut(e);
      if (formatted === '__CANCEL__') {
        recordingShortcutKey = null;
        render();
        return;
      }
      if (formatted) {
        recordingShortcutKey = null;
        void commitConfig((d) => {
          d.shortcuts[item.key] = formatted;
        });
      }
    };

    const clearBtn = el('button', 'btn');
    clearBtn.textContent = t.shortcuts.clear;
    clearBtn.onclick = () => {
      recordingShortcutKey = null;
      void commitConfig((d) => {
        d.shortcuts[item.key] = '';
      });
    };

    box.append(input, clearBtn);
    row.append(info, box);
    card.appendChild(row);
  }

  if (shortcutWarnings.length > 0) {
    const warn = el('div', 'warn-box');
    const strong = document.createElement('strong');
    strong.textContent = t.shortcuts.warningsTitle + ' ';
    warn.appendChild(strong);
    warn.appendChild(document.createTextNode(shortcutWarnings.join(' | ')));
    card.appendChild(warn);
  }

  return card;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function makeCard(title: string): HTMLElement {
  const card = el('div', 'card');
  const h = el('h2', 'card-title');
  h.textContent = title;
  card.appendChild(h);
  return card;
}

function makeSwitchRow(
  labelText: string,
  descText: string,
  checked: boolean,
  onChange: (checked: boolean) => void,
): HTMLElement {
  const row = el('div', 'row');
  const info = el('div', 'row-info');
  const label = el('span', 'row-label');
  label.textContent = labelText;
  const desc = el('span', 'row-desc');
  desc.textContent = descText;
  info.append(label, desc);

  const sw = el('label', 'switch');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.onchange = () => onChange(input.checked);
  const slider = el('span', 'slider');
  sw.append(input, slider);

  row.append(info, sw);
  return row;
}

function makeRangeRow(
  labelText: string,
  value: number,
  min: number,
  max: number,
  step: number,
  formatVal: (v: number) => string,
  onCommit: (v: number) => void,
): HTMLElement {
  const row = el('div', 'row');
  const info = el('div', 'row-info');
  const label = el('span', 'row-label');
  label.textContent = labelText;
  info.appendChild(label);

  const wrap = el('div', 'range-wrap');
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);

  const valLabel = el('span', 'range-val');
  valLabel.textContent = formatVal(value);

  input.oninput = () => {
    valLabel.textContent = formatVal(Number(input.value));
  };
  input.onchange = () => {
    onCommit(Number(input.value));
  };

  wrap.append(input, valLabel);
  row.append(info, wrap);
  return row;
}

async function bootstrap(): Promise<void> {
  try {
    config = await invoke<AppConfig>('get_config');
  } catch (err) {
    console.warn('[deskawa] Failed to fetch settings config:', err);
  }
  sound.configure(config.sound.enabled, config.sound.volume);
  render();

  await listen<AppConfig>('config-updated', ({ payload }) => {
    config = payload;
    sound.configure(config.sound.enabled, config.sound.volume);
    if (!recordingShortcutKey) {
      render();
    }
  });
}

void bootstrap();
