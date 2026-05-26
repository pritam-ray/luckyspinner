import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatDate } from '../utils/helpers';

export default function SpinHistory() {
  const { state, dispatch } = useApp();
  const { history } = state;

  function handleClear() {
    dispatch({ type: 'CLEAR_HISTORY' });
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-white/50 text-xs">
          <Clock size={12} />
          <span>{history.length} spins recorded</span>
        </div>
        {history.length > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center gap-1 text-xs text-red-400/70 hover:text-red-400 transition-colors"
          >
            <Trash2 size={11} />
            Clear
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-white/25 py-12">
          <Clock size={28} className="mb-2 opacity-40" />
          <p className="text-sm">No spins yet</p>
          <p className="text-xs mt-1">Spin the wheel to start!</p>
        </div>
      ) : (
        <div className="overflow-y-auto scrollbar-thin space-y-1.5 flex-1 pr-1">
          <AnimatePresence mode="popLayout" initial={false}>
            {history.map((entry, index) => (
              <motion.div
                key={entry.id}
                layout
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ delay: index === 0 ? 0 : 0 }}
                className="flex items-center gap-3 p-2.5 rounded-xl glass border border-white/5 hover:border-white/15 transition-colors"
              >
                <div
                  className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white shadow-lg"
                  style={{
                    backgroundColor: entry.itemColor,
                    boxShadow: `0 0 10px ${entry.itemColor}60`,
                  }}
                >
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white/90 truncate">{entry.itemLabel}</p>
                  <p className="text-xs text-white/35">{formatDate(entry.timestamp)}</p>
                </div>
                {index === 0 && (
                  <span className="shrink-0 text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded-full px-2 py-0.5">
                    Latest
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
