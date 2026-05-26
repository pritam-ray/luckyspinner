export interface WheelItem {
  id: string;
  label: string;
  color: string;
  weight: number;
  spinCount: number;
}

export interface WheelPreset {
  id: string;
  name: string;
  items: WheelItem[];
  createdAt: number;
  updatedAt: number;
}

export interface SpinHistoryEntry {
  id: string;
  itemId: string;
  itemLabel: string;
  itemColor: string;
  timestamp: number;
  wheelPresetId: string;
}

export type Theme = 'dark' | 'light';

export type WheelTheme = 'neon' | 'casino' | 'pastel' | 'monochrome' | 'fire';

export interface AppSettings {
  theme: Theme;
  wheelTheme: WheelTheme;
  soundEnabled: boolean;
  removeWinnerAfterSpin: boolean;
  showConfetti: boolean;
}

export interface SpinState {
  isSpinning: boolean;
  currentAngle: number;
  targetAngle: number;
  winnerId: string | null;
  showResult: boolean;
}
