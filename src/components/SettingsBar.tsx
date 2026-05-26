import { motion } from 'framer-motion';
import { Sun, Moon, Volume2, VolumeX, Maximize2, Minimize2, Keyboard } from 'lucide-react';
import { useApp } from '../store/AppContext';

interface SettingsBarProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onShowShortcuts: () => void;
}

export default function SettingsBar({ isFullscreen, onToggleFullscreen, onShowShortcuts }: SettingsBarProps) {
  const { state, dispatch } = useApp();
  const { settings } = state;

  function toggleTheme() {
    dispatch({ type: 'UPDATE_SETTINGS', settings: { theme: settings.theme === 'dark' ? 'light' : 'dark' } });
    document.documentElement.setAttribute('data-theme', settings.theme === 'dark' ? 'light' : 'dark');
  }

  function toggleSound() {
    dispatch({ type: 'UPDATE_SETTINGS', settings: { soundEnabled: !settings.soundEnabled } });
  }

  function toggleRemoveWinner() {
    dispatch({ type: 'UPDATE_SETTINGS', settings: { removeWinnerAfterSpin: !settings.removeWinnerAfterSpin } });
  }

  function toggleConfetti() {
    dispatch({ type: 'UPDATE_SETTINGS', settings: { showConfetti: !settings.showConfetti } });
  }

  return (
    <div className="flex items-center gap-1 flex-wrap justify-end">
      {/* Remove winner toggle */}
      <label className="flex items-center gap-1.5 cursor-pointer px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors" title="Remove winner after spin">
        <div
          className={`w-7 h-4 rounded-full transition-colors relative ${settings.removeWinnerAfterSpin ? 'bg-purple-500' : 'bg-white/10'}`}
          onClick={toggleRemoveWinner}
        >
          <motion.div
            className="absolute top-0.5 w-3 h-3 rounded-full bg-white shadow"
            animate={{ left: settings.removeWinnerAfterSpin ? '14px' : '2px' }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </div>
        <span className="text-xs text-white/50 hidden sm:block">Remove winner</span>
      </label>

      {/* Confetti toggle */}
      <button
        onClick={toggleConfetti}
        title={settings.showConfetti ? 'Disable confetti' : 'Enable confetti'}
        className={`p-2 rounded-lg transition-all text-base ${settings.showConfetti ? 'text-yellow-400' : 'text-white/30'} hover:bg-white/5`}
      >
        🎊
      </button>

      {/* Sound toggle */}
      <button
        onClick={toggleSound}
        title={settings.soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
        className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-all"
      >
        {settings.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
      </button>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        title="Toggle theme"
        className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-all"
      >
        {settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      {/* Keyboard shortcuts */}
      <button
        onClick={onShowShortcuts}
        title="Keyboard shortcuts"
        className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-all"
      >
        <Keyboard size={16} />
      </button>

      {/* Fullscreen */}
      <button
        onClick={onToggleFullscreen}
        title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-all"
      >
        {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
    </div>
  );
}
