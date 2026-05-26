import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, ListOrdered, BarChart2, Clock } from 'lucide-react';
import WheelCanvas from './components/WheelCanvas';
import ItemEditor from './components/ItemEditor';
import StatsPanel from './components/StatsPanel';
import SpinHistory from './components/SpinHistory';
import ResultModal from './components/ResultModal';
import PresetManager from './components/PresetManager';
import SettingsBar from './components/SettingsBar';
import ShortcutsModal from './components/ShortcutsModal';
import { AppProvider, useApp } from './store/AppContext';
import type { WheelItem } from './types';

type Tab = 'items' | 'stats' | 'history';

function AppInner() {
  const { state, dispatch, activePreset, deleteItem, recordWin } = useApp();
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinLocked, setSpinLocked] = useState(false);
  const [winner, setWinner] = useState<WheelItem | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('items');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const items = activePreset?.items ?? [];

  // Apply theme on mount and when settings change
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
  }, [state.settings.theme]);

  const handleSpinStart = useCallback(() => {
    setIsSpinning(true);
    setSpinLocked(true);
    setShowResult(false);
    setWinner(null);
  }, []);

  const handleSpinComplete = useCallback((winnerItem: WheelItem) => {
    setIsSpinning(false);
    setSpinLocked(false);
    setWinner(winnerItem);
    setShowResult(true);
    recordWin(winnerItem);
  }, [recordWin]);

  function handleCloseResult() {
    setShowResult(false);
    setWinner(null);
  }

  function handleRemoveWinner() {
    if (winner) {
      deleteItem(winner.id);
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') { setShowResult(false); setShowShortcuts(false); }
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      if (e.key === 'm' || e.key === 'M') dispatch({ type: 'UPDATE_SETTINGS', settings: { soundEnabled: !state.settings.soundEnabled } });
      if (e.key === 't' || e.key === 'T') {
        const next = state.settings.theme === 'dark' ? 'light' : 'dark';
        dispatch({ type: 'UPDATE_SETTINGS', settings: { theme: next } });
        document.documentElement.setAttribute('data-theme', next);
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [dispatch, state.settings]);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'items', label: 'Items', icon: <ListOrdered size={14} /> },
    { id: 'stats', label: 'Stats', icon: <BarChart2 size={14} /> },
    { id: 'history', label: 'History', icon: <Clock size={14} /> },
  ];

  const canSpin = items.length >= 2 && !spinLocked;

  return (
    <div className="animated-bg min-h-dvh flex flex-col">
      {/* Header */}
      <header className="glass border-b border-white/10 px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Zap size={16} className="text-white" />
            </div>
            <span className="font-bold text-white hidden sm:block">Lucky Spinner</span>
          </div>
          <PresetManager />
        </div>

        <SettingsBar
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onShowShortcuts={() => setShowShortcuts(true)}
        />
      </header>

      {/* Main layout */}
      <main className="flex-1 flex flex-col lg:flex-row gap-0 overflow-hidden">
        {/* Wheel section */}
        <section className="flex-1 flex flex-col items-center justify-center p-4 gap-5 min-h-[50vh] lg:min-h-0">
          <WheelCanvas
            items={items}
            isSpinning={isSpinning}
            onSpinStart={handleSpinStart}
            onSpinComplete={handleSpinComplete}
            spinLocked={spinLocked}
          />

          {/* Spin button */}
          <motion.button
            onClick={() => {
              if (!canSpin) return;
              // Trigger spin via canvas directly — the canvas listens to click,
              // but we can also dispatch via a shared ref. Here we simulate.
              const canvas = document.querySelector('canvas');
              canvas?.click();
            }}
            disabled={!canSpin}
            whileTap={{ scale: 0.95 }}
            whileHover={{ scale: 1.03 }}
            className={`relative px-12 py-4 rounded-2xl font-bold text-lg text-white transition-all select-none
              ${canSpin
                ? 'bg-gradient-to-r from-purple-600 via-violet-600 to-purple-700 cursor-pointer spin-btn-idle hover:from-purple-500 hover:via-violet-500 hover:to-purple-600'
                : 'bg-white/5 text-white/30 cursor-not-allowed border border-white/10'
              }`}
          >
            {isSpinning ? (
              <span className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.6, ease: 'linear' }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
                Spinning…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Zap size={20} />
                {items.length < 2 ? 'Add at least 2 items' : 'Spin! (Space)'}
              </span>
            )}
          </motion.button>

          {/* Last result chip */}
          <AnimatePresence>
            {winner && !showResult && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 px-4 py-2 rounded-full glass border border-white/10 cursor-pointer"
                onClick={() => setShowResult(true)}
              >
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: winner.color }} />
                <span className="text-sm text-white/80">Last: <strong>{winner.label}</strong></span>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Sidebar panel */}
        <aside className="w-full lg:w-96 xl:w-[420px] glass border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col">
          {/* Tabs */}
          <div className="flex border-b border-white/10">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'text-purple-400 border-b-2 border-purple-500'
                    : 'text-white/40 hover:text-white/70'
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.id === 'history' && state.history.length > 0 && (
                  <span className="ml-0.5 bg-purple-500/30 text-purple-300 rounded-full px-1.5 py-0.5 text-[10px] leading-none">
                    {state.history.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden p-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="h-full flex flex-col"
              >
                {activeTab === 'items' && <ItemEditor />}
                {activeTab === 'stats' && <StatsPanel items={items} />}
                {activeTab === 'history' && <SpinHistory />}
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>
      </main>

      {/* Result modal */}
      {showResult && (
        <ResultModal
          winner={winner}
          onClose={handleCloseResult}
          onRemoveWinner={handleRemoveWinner}
          removeWinnerEnabled={state.settings.removeWinnerAfterSpin}
        />
      )}

      {/* Shortcuts modal */}
      <ShortcutsModal open={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
