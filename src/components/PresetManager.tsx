import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ChevronDown, Copy, Trash2, Pencil, Check, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { saveActivePresetId } from '../utils/storage';

export default function PresetManager() {
  const { state, dispatch, createPreset, duplicatePreset, deletePreset, renamePreset } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const activePreset = state.presets.find((p) => p.id === state.activePresetId);

  function handleCreate() {
    const name = newName.trim() || `Wheel ${state.presets.length + 1}`;
    createPreset(name);
    setNewName('');
    setShowCreate(false);
    setIsOpen(false);
  }

  function handleRename(id: string) {
    if (editName.trim()) renamePreset(id, editName.trim());
    setEditingId(null);
  }

  function handleSelect(id: string) {
    dispatch({ type: 'SET_ACTIVE_PRESET', id });
    saveActivePresetId(id);
    setIsOpen(false);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen((o) => !o)}
        className="flex items-center gap-2 px-3 py-2 glass rounded-xl border border-white/10 hover:border-purple-500/50 transition-all text-sm"
      >
        <div className="w-2 h-2 rounded-full bg-purple-400 shrink-0" />
        <span className="text-white/90 font-medium max-w-[140px] truncate">{activePreset?.name ?? 'Select Wheel'}</span>
        <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown size={14} className="text-white/40" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 mt-2 w-64 glass rounded-2xl border border-white/10 shadow-2xl z-50 overflow-hidden"
          >
            {/* Preset list */}
            <div className="max-h-64 overflow-y-auto scrollbar-thin p-2 space-y-1">
              {state.presets.map((preset) => (
                <div
                  key={preset.id}
                  className={`flex items-center gap-2 p-2 rounded-xl group cursor-pointer transition-colors ${
                    preset.id === state.activePresetId ? 'bg-purple-500/20 border border-purple-500/30' : 'hover:bg-white/5'
                  }`}
                >
                  {editingId === preset.id ? (
                    <div className="flex items-center gap-1 flex-1">
                      <input
                        autoFocus
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRename(preset.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 bg-white/10 rounded-lg px-2 py-0.5 text-xs text-white border border-white/20 outline-none"
                      />
                      <button onClick={() => handleRename(preset.id)} className="text-green-400 hover:text-green-300">
                        <Check size={12} />
                      </button>
                      <button onClick={() => setEditingId(null)} className="text-white/40 hover:text-white/70">
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0" onClick={() => handleSelect(preset.id)}>
                        <p className="text-sm text-white/90 font-medium truncate">{preset.name}</p>
                        <p className="text-xs text-white/35">{preset.items.length} items</p>
                      </div>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setEditingId(preset.id); setEditName(preset.name); }}
                          className="p-1 rounded text-white/40 hover:text-white"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          onClick={() => duplicatePreset(preset)}
                          className="p-1 rounded text-white/40 hover:text-white"
                        >
                          <Copy size={11} />
                        </button>
                        {state.presets.length > 1 && (
                          <button
                            onClick={() => deletePreset(preset.id)}
                            className="p-1 rounded text-white/40 hover:text-red-400"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Create new */}
            <div className="border-t border-white/10 p-2">
              {showCreate ? (
                <div className="flex items-center gap-2">
                  <input
                    autoFocus
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') setShowCreate(false); }}
                    placeholder="Wheel name…"
                    className="flex-1 bg-white/10 rounded-lg px-2 py-1 text-xs text-white border border-white/20 outline-none focus:border-purple-500"
                  />
                  <button onClick={handleCreate} className="text-xs bg-purple-600 hover:bg-purple-500 text-white px-2 py-1 rounded-lg transition-colors">
                    Add
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowCreate(true)}
                  className="flex items-center gap-2 w-full px-2 py-1.5 text-xs text-white/50 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                >
                  <Plus size={13} />
                  <span>New wheel</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Backdrop */}
      {isOpen && <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />}
    </div>
  );
}
