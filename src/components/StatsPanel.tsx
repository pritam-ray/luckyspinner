import { motion, AnimatePresence } from 'framer-motion';
import { BarChart2, TrendingUp } from 'lucide-react';
import type { WheelItem } from '../types';
import { getProbability } from '../utils/helpers';

interface StatsPanelProps {
  items: WheelItem[];
}

export default function StatsPanel({ items }: StatsPanelProps) {
  const totalWeight = items.reduce((s, i) => s + i.weight, 0);
  const totalSpins = items.reduce((s, i) => s + i.spinCount, 0);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-white/30">
        <BarChart2 size={28} className="mb-2 opacity-40" />
        <p className="text-sm">Add items to see statistics</p>
      </div>
    );
  }

  const sorted = [...items].sort((a, b) => b.weight - a.weight);

  return (
    <div className="space-y-3">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Items', value: items.length },
          { label: 'Total Weight', value: totalWeight },
          { label: 'Total Spins', value: totalSpins },
        ].map((stat) => (
          <div key={stat.label} className="glass rounded-xl p-3 text-center">
            <div className="text-lg font-bold gradient-text">{stat.value}</div>
            <div className="text-xs text-white/40 mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Probability bars */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
          <TrendingUp size={12} />
          <span>Probability Distribution</span>
        </div>
        <AnimatePresence mode="popLayout">
          {sorted.map((item, index) => {
            const prob = parseFloat(getProbability(item, items));
            const spinsProb = totalSpins > 0 ? ((item.spinCount / totalSpins) * 100) : 0;
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ delay: index * 0.03 }}
                className="space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color, boxShadow: `0 0 4px ${item.color}` }}
                    />
                    <span className="truncate text-white/80">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-2">
                    <span className="text-white/40">{item.weight}w</span>
                    <span className="font-semibold text-white/90 w-12 text-right">{prob}%</span>
                  </div>
                </div>

                {/* Expected probability bar */}
                <div className="h-2 bg-white/5 rounded-full overflow-hidden relative">
                  <motion.div
                    className="h-full rounded-full absolute inset-y-0 left-0"
                    style={{ backgroundColor: item.color, opacity: 0.8 }}
                    initial={{ width: 0 }}
                    animate={{ width: `${prob}%` }}
                    transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
                  />
                </div>

                {/* Actual spin history bar (if any spins) */}
                {totalSpins > 0 && (
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden relative">
                    <motion.div
                      className="h-full rounded-full absolute inset-y-0 left-0 opacity-50"
                      style={{ backgroundColor: '#fbbf24' }}
                      initial={{ width: 0 }}
                      animate={{ width: `${spinsProb}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {totalSpins > 0 && (
          <div className="flex items-center gap-3 text-xs text-white/30 pt-1">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-purple-400" />
              <span>Expected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-yellow-400 opacity-60" />
              <span>Actual ({totalSpins} spins)</span>
            </div>
          </div>
        )}
      </div>

      {/* Spin count per item */}
      {totalSpins > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-xs text-white/50">Spin History by Item</div>
          <div className="space-y-1">
            {sorted
              .filter((i) => i.spinCount > 0)
              .sort((a, b) => b.spinCount - a.spinCount)
              .map((item) => (
                <div key={item.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="truncate text-white/60">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex gap-0.5">
                      {Array.from({ length: Math.min(item.spinCount, 10) }).map((_, i) => (
                        <div key={i} className="w-1.5 h-3 rounded-sm" style={{ backgroundColor: item.color, opacity: 0.8 }} />
                      ))}
                      {item.spinCount > 10 && <span className="text-white/40 ml-1">+{item.spinCount - 10}</span>}
                    </div>
                    <span className="text-white/60 font-semibold w-6 text-right">{item.spinCount}×</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
