import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, X, Share2 } from 'lucide-react';
import type { WheelItem } from '../types';

interface ResultModalProps {
  winner: WheelItem | null;
  onClose: () => void;
  onRemoveWinner?: () => void;
  removeWinnerEnabled: boolean;
}

export default function ResultModal({ winner, onClose, onRemoveWinner, removeWinnerEnabled }: ResultModalProps) {
  function handleShare() {
    if (!winner) return;
    const text = `🎉 The Lucky Spinner picked: ${winner.label}!`;
    if (navigator.share) {
      navigator.share({ title: 'Lucky Spinner Result', text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => alert('Copied to clipboard!'));
    }
  }

  return (
    <AnimatePresence>
      {winner && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 60 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 40 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="fixed inset-0 flex items-center justify-center z-50 p-6 pointer-events-none"
          >
            <div className="pointer-events-auto w-full max-w-sm">
              {/* Card */}
              <div
                className="rounded-3xl p-1 shadow-2xl"
                style={{
                  background: `linear-gradient(135deg, ${winner.color}, ${shiftHue(winner.color, 40)})`,
                  boxShadow: `0 0 60px ${winner.color}60, 0 30px 60px rgba(0,0,0,0.5)`,
                }}
              >
                <div className="rounded-[22px] bg-[#0f0f19] p-8 text-center space-y-4">
                  {/* Close */}
                  <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
                  >
                    <X size={20} />
                  </button>

                  {/* Trophy + winner color circle */}
                  <motion.div
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', delay: 0.1, stiffness: 300 }}
                    className="flex justify-center"
                  >
                    <div
                      className="w-24 h-24 rounded-full flex items-center justify-center shadow-2xl"
                      style={{
                        background: `radial-gradient(circle, ${lightenHex(winner.color, 40)}, ${winner.color})`,
                        boxShadow: `0 0 40px ${winner.color}80`,
                      }}
                    >
                      <Trophy size={40} className="text-white drop-shadow-lg" />
                    </div>
                  </motion.div>

                  {/* Text */}
                  <div>
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="text-sm font-medium text-white/50 uppercase tracking-widest"
                    >
                      Winner!
                    </motion.p>
                    <motion.h2
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 }}
                      className="text-3xl font-bold text-white mt-2 leading-tight"
                    >
                      {winner.label}
                    </motion.h2>
                  </div>

                  {/* Action buttons */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex gap-3 pt-2"
                  >
                    {removeWinnerEnabled && onRemoveWinner && (
                      <button
                        onClick={() => { onRemoveWinner(); onClose(); }}
                        className="flex-1 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-sm font-medium transition-all"
                      >
                        Remove & Spin Again
                      </button>
                    )}
                    <button
                      onClick={handleShare}
                      className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-all"
                      title="Share result"
                    >
                      <Share2 size={18} />
                    </button>
                    <button
                      onClick={onClose}
                      className="flex-1 py-3 rounded-2xl text-white font-semibold text-sm transition-all hover:brightness-110"
                      style={{
                        background: `linear-gradient(135deg, ${winner.color}, ${shiftHue(winner.color, 40)})`,
                      }}
                    >
                      Awesome!
                    </button>
                  </motion.div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function lightenHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount);
  const b = Math.min(255, (num & 0xff) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function shiftHue(hex: string, degrees: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  let r = (num >> 16) / 255;
  let g = ((num >> 8) & 0xff) / 255;
  let b = (num & 0xff) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  h = (h + degrees / 360) % 1;

  function hue2rgb(p: number, q: number, t: number) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  r = hue2rgb(p, q, h + 1 / 3);
  g = hue2rgb(p, q, h);
  b = hue2rgb(p, q, h - 1 / 3);

  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
