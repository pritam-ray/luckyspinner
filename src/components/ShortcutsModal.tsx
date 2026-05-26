import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const shortcuts = [
  { keys: ['Space'], label: 'Spin the wheel' },
  { keys: ['Escape'], label: 'Close modal / result' },
  { keys: ['F'], label: 'Toggle fullscreen' },
  { keys: ['M'], label: 'Toggle sound' },
  { keys: ['T'], label: 'Toggle dark/light theme' },
];

export default function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-6 pointer-events-none"
          >
            <div className="pointer-events-auto w-full max-w-xs glass rounded-3xl border border-white/10 p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-white font-semibold">Keyboard Shortcuts</h3>
                <button onClick={onClose} className="text-white/40 hover:text-white">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-3">
                {shortcuts.map((s) => (
                  <div key={s.label} className="flex items-center justify-between">
                    <span className="text-sm text-white/60">{s.label}</span>
                    <div className="flex gap-1">
                      {s.keys.map((k) => (
                        <kbd key={k} className="px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-xs text-white/80 font-mono">
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
