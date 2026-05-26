import React, { createContext, useContext, useReducer, useCallback } from 'react';
import type {
  WheelItem, WheelPreset, SpinHistoryEntry, AppSettings
} from '../types';
import {
  loadPresets, savePresets, loadActivePresetId, saveActivePresetId,
  loadHistory, addHistoryEntry, clearHistory as clearHistoryStorage,
  loadSettings, saveSettings,
} from '../utils/storage';
import { generateId } from '../utils/helpers';

/* ---------- State ---------- */
interface AppState {
  presets: WheelPreset[];
  activePresetId: string;
  history: SpinHistoryEntry[];
  settings: AppSettings;
  isSpinning: boolean;
  winnerId: string | null;
  showResult: boolean;
}

/* ---------- Actions ---------- */
type Action =
  | { type: 'SET_PRESETS'; presets: WheelPreset[] }
  | { type: 'SET_ACTIVE_PRESET'; id: string }
  | { type: 'ADD_PRESET'; preset: WheelPreset }
  | { type: 'UPDATE_PRESET'; preset: WheelPreset }
  | { type: 'DELETE_PRESET'; id: string }
  | { type: 'ADD_ITEM'; presetId: string; item: WheelItem }
  | { type: 'UPDATE_ITEM'; presetId: string; item: WheelItem }
  | { type: 'DELETE_ITEM'; presetId: string; itemId: string }
  | { type: 'REORDER_ITEMS'; presetId: string; items: WheelItem[] }
  | { type: 'SET_HISTORY'; history: SpinHistoryEntry[] }
  | { type: 'ADD_HISTORY'; entry: SpinHistoryEntry }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<AppSettings> }
  | { type: 'SET_SPINNING'; isSpinning: boolean }
  | { type: 'SET_WINNER'; winnerId: string | null }
  | { type: 'SET_SHOW_RESULT'; show: boolean }
  | { type: 'INCREMENT_SPIN_COUNT'; presetId: string; itemId: string };

function patchPresets(presets: WheelPreset[], id: string, updater: (p: WheelPreset) => WheelPreset): WheelPreset[] {
  return presets.map((p) => (p.id === id ? updater(p) : p));
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_PRESETS':
      return { ...state, presets: action.presets };

    case 'SET_ACTIVE_PRESET':
      return { ...state, activePresetId: action.id };

    case 'ADD_PRESET': {
      const presets = [...state.presets, action.preset];
      savePresets(presets);
      saveActivePresetId(action.preset.id);
      return { ...state, presets, activePresetId: action.preset.id };
    }

    case 'UPDATE_PRESET': {
      const presets = patchPresets(state.presets, action.preset.id, () => action.preset);
      savePresets(presets);
      return { ...state, presets };
    }

    case 'DELETE_PRESET': {
      const presets = state.presets.filter((p) => p.id !== action.id);
      const activeId = presets[0]?.id ?? '';
      savePresets(presets);
      saveActivePresetId(activeId);
      return { ...state, presets, activePresetId: activeId };
    }

    case 'ADD_ITEM': {
      const presets = patchPresets(state.presets, action.presetId, (p) => ({
        ...p,
        items: [...p.items, action.item],
        updatedAt: Date.now(),
      }));
      savePresets(presets);
      return { ...state, presets };
    }

    case 'UPDATE_ITEM': {
      const presets = patchPresets(state.presets, action.presetId, (p) => ({
        ...p,
        items: p.items.map((i) => (i.id === action.item.id ? action.item : i)),
        updatedAt: Date.now(),
      }));
      savePresets(presets);
      return { ...state, presets };
    }

    case 'DELETE_ITEM': {
      const presets = patchPresets(state.presets, action.presetId, (p) => ({
        ...p,
        items: p.items.filter((i) => i.id !== action.itemId),
        updatedAt: Date.now(),
      }));
      savePresets(presets);
      return { ...state, presets };
    }

    case 'REORDER_ITEMS': {
      const presets = patchPresets(state.presets, action.presetId, (p) => ({
        ...p,
        items: action.items,
        updatedAt: Date.now(),
      }));
      savePresets(presets);
      return { ...state, presets };
    }

    case 'SET_HISTORY':
      return { ...state, history: action.history };

    case 'ADD_HISTORY':
      return { ...state, history: [action.entry, ...state.history].slice(0, 200) };

    case 'CLEAR_HISTORY':
      clearHistoryStorage();
      return { ...state, history: [] };

    case 'UPDATE_SETTINGS': {
      const settings = { ...state.settings, ...action.settings };
      saveSettings(settings);
      return { ...state, settings };
    }

    case 'SET_SPINNING':
      return { ...state, isSpinning: action.isSpinning };

    case 'SET_WINNER':
      return { ...state, winnerId: action.winnerId };

    case 'SET_SHOW_RESULT':
      return { ...state, showResult: action.show };

    case 'INCREMENT_SPIN_COUNT': {
      const presets = patchPresets(state.presets, action.presetId, (p) => ({
        ...p,
        items: p.items.map((i) =>
          i.id === action.itemId ? { ...i, spinCount: i.spinCount + 1 } : i
        ),
        updatedAt: Date.now(),
      }));
      savePresets(presets);
      return { ...state, presets };
    }

    default:
      return state;
  }
}

/* ---------- Context ---------- */
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  activePreset: WheelPreset | undefined;
  addItem: (label: string, color: string, weight: number) => void;
  updateItem: (item: WheelItem) => void;
  deleteItem: (itemId: string) => void;
  reorderItems: (items: WheelItem[]) => void;
  createPreset: (name: string) => void;
  duplicatePreset: (preset: WheelPreset) => void;
  deletePreset: (id: string) => void;
  renamePreset: (id: string, name: string) => void;
  recordWin: (item: WheelItem) => void;
  exportPreset: (preset: WheelPreset) => void;
  importPreset: (json: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const presets = loadPresets();
  const activeId = loadActivePresetId() ?? presets[0]?.id ?? '';
  const history = loadHistory();
  const settings = loadSettings();

  const [state, dispatch] = useReducer(reducer, {
    presets,
    activePresetId: activeId,
    history,
    settings,
    isSpinning: false,
    winnerId: null,
    showResult: false,
  });

  const activePreset = state.presets.find((p) => p.id === state.activePresetId);

  const addItem = useCallback((label: string, color: string, weight: number) => {
    const item: WheelItem = { id: generateId(), label, color, weight, spinCount: 0 };
    dispatch({ type: 'ADD_ITEM', presetId: state.activePresetId, item });
  }, [state.activePresetId]);

  const updateItem = useCallback((item: WheelItem) => {
    dispatch({ type: 'UPDATE_ITEM', presetId: state.activePresetId, item });
  }, [state.activePresetId]);

  const deleteItem = useCallback((itemId: string) => {
    dispatch({ type: 'DELETE_ITEM', presetId: state.activePresetId, itemId });
  }, [state.activePresetId]);

  const reorderItems = useCallback((items: WheelItem[]) => {
    dispatch({ type: 'REORDER_ITEMS', presetId: state.activePresetId, items });
  }, [state.activePresetId]);

  const createPreset = useCallback((name: string) => {
    const preset: WheelPreset = {
      id: generateId(),
      name,
      items: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    dispatch({ type: 'ADD_PRESET', preset });
  }, []);

  const duplicatePreset = useCallback((preset: WheelPreset) => {
    const copy: WheelPreset = {
      ...preset,
      id: generateId(),
      name: `${preset.name} (Copy)`,
      items: preset.items.map((i) => ({ ...i, id: generateId(), spinCount: 0 })),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    dispatch({ type: 'ADD_PRESET', preset: copy });
  }, []);

  const deletePreset = useCallback((id: string) => {
    if (state.presets.length <= 1) return; // keep at least one
    dispatch({ type: 'DELETE_PRESET', id });
  }, [state.presets.length]);

  const renamePreset = useCallback((id: string, name: string) => {
    const preset = state.presets.find((p) => p.id === id);
    if (!preset) return;
    dispatch({ type: 'UPDATE_PRESET', preset: { ...preset, name, updatedAt: Date.now() } });
  }, [state.presets]);

  const recordWin = useCallback((item: WheelItem) => {
    dispatch({ type: 'INCREMENT_SPIN_COUNT', presetId: state.activePresetId, itemId: item.id });
    const entry = addHistoryEntry({
      itemId: item.id,
      itemLabel: item.label,
      itemColor: item.color,
      timestamp: Date.now(),
      wheelPresetId: state.activePresetId,
    });
    dispatch({ type: 'ADD_HISTORY', entry });
  }, [state.activePresetId]);

  const exportPreset = useCallback((preset: WheelPreset) => {
    const data = JSON.stringify(preset, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${preset.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importPreset = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json) as WheelPreset;
      if (!parsed.name || !Array.isArray(parsed.items)) throw new Error('Invalid format');
      const preset: WheelPreset = {
        ...parsed,
        id: generateId(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        items: parsed.items.map((i) => ({ ...i, id: generateId(), spinCount: 0 })),
      };
      dispatch({ type: 'ADD_PRESET', preset });
    } catch {
      throw new Error('Invalid wheel configuration JSON');
    }
  }, []);

  return (
    <AppContext.Provider value={{
      state, dispatch, activePreset,
      addItem, updateItem, deleteItem, reorderItems,
      createPreset, duplicatePreset, deletePreset, renamePreset,
      recordWin, exportPreset, importPreset,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
