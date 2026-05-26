import type { WheelPreset, SpinHistoryEntry, AppSettings } from '../types';
import { generateId, getDefaultItems } from '../utils/helpers';

const KEYS = {
  PRESETS: 'lucky-spinner:presets',
  ACTIVE_PRESET: 'lucky-spinner:active-preset',
  HISTORY: 'lucky-spinner:history',
  SETTINGS: 'lucky-spinner:settings',
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded — silently ignore
  }
}

/* ---------- Presets ---------- */

export function loadPresets(): WheelPreset[] {
  const presets = load<WheelPreset[]>(KEYS.PRESETS, []);
  if (presets.length === 0) {
    const defaultPreset: WheelPreset = {
      id: generateId(),
      name: 'My First Wheel',
      items: getDefaultItems(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    save(KEYS.PRESETS, [defaultPreset]);
    save(KEYS.ACTIVE_PRESET, defaultPreset.id);
    return [defaultPreset];
  }
  return presets;
}

export function savePresets(presets: WheelPreset[]): void {
  save(KEYS.PRESETS, presets);
}

export function loadActivePresetId(): string | null {
  return load<string | null>(KEYS.ACTIVE_PRESET, null);
}

export function saveActivePresetId(id: string): void {
  save(KEYS.ACTIVE_PRESET, id);
}

/* ---------- History ---------- */

export function loadHistory(): SpinHistoryEntry[] {
  return load<SpinHistoryEntry[]>(KEYS.HISTORY, []);
}

export function addHistoryEntry(entry: Omit<SpinHistoryEntry, 'id'>): SpinHistoryEntry {
  const history = loadHistory();
  const newEntry: SpinHistoryEntry = { ...entry, id: generateId() };
  const updated = [newEntry, ...history].slice(0, 200); // keep last 200
  save(KEYS.HISTORY, updated);
  return newEntry;
}

export function clearHistory(): void {
  save(KEYS.HISTORY, []);
}

/* ---------- Settings ---------- */

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  wheelTheme: 'neon',
  soundEnabled: true,
  removeWinnerAfterSpin: false,
  showConfetti: true,
};

export function loadSettings(): AppSettings {
  return load<AppSettings>(KEYS.SETTINGS, DEFAULT_SETTINGS);
}

export function saveSettings(settings: AppSettings): void {
  save(KEYS.SETTINGS, settings);
}
