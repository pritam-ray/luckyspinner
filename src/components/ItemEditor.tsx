import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Trash2, GripVertical, Shuffle, Download, Upload } from 'lucide-react';
import type { WheelItem } from '../types';
import { useApp } from '../store/AppContext';
import { PRESET_COLORS, getProbability, getThemeColors } from '../utils/helpers';

/* ---------- Sortable Item Row ---------- */
function SortableItemRow({
  item,
  items,
  onUpdate,
  onDelete,
}: {
  item: WheelItem;
  items: WheelItem[];
  onUpdate: (item: WheelItem) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [localLabel, setLocalLabel] = useState(item.label);
  const [localWeight, setLocalWeight] = useState(String(item.weight));

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.7 : 1,
  };

  function commit() {
    const weight = Math.max(1, Math.min(9999, parseInt(localWeight) || 1));
    setLocalWeight(String(weight));
    onUpdate({ ...item, label: localLabel.trim() || item.label, weight });
  }

  const prob = getProbability(item, items);

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0 }}
      className={`flex items-center gap-2 p-2 rounded-xl glass border ${isDragging ? 'neon-border shadow-2xl' : 'border-white/10'} group`}
    >
      {/* Drag handle */}
      <button
        {...listeners}
        {...attributes}
        className="drag-handle text-white/30 hover:text-purple-400 transition-colors p-1 shrink-0"
      >
        <GripVertical size={16} />
      </button>

      {/* Color dot */}
      <div className="relative shrink-0">
        <div
          className="w-7 h-7 rounded-full border-2 border-white/20 cursor-pointer shadow-lg"
          style={{ backgroundColor: item.color, boxShadow: `0 0 8px ${item.color}60` }}
        />
        <input
          type="color"
          value={item.color}
          onChange={(e) => onUpdate({ ...item, color: e.target.value })}
          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          title="Pick color"
        />
      </div>

      {/* Label input */}
      <input
        type="text"
        value={localLabel}
        onChange={(e) => setLocalLabel(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        maxLength={40}
        placeholder="Item name…"
        className="flex-1 bg-transparent text-sm text-white placeholder-white/30 border-none outline-none min-w-0"
      />

      {/* Weight input */}
      <div className="flex items-center gap-1 shrink-0">
        <input
          type="number"
          value={localWeight}
          onChange={(e) => setLocalWeight(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          min={1}
          max={9999}
          className="w-16 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-center text-white/80 focus:border-purple-500"
        />
        <span className="text-xs text-white/30 w-10 text-right">{prob}%</span>
      </div>

      {/* Delete */}
      <button
        onClick={() => onDelete(item.id)}
        className="text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 p-1 shrink-0"
      >
        <Trash2 size={15} />
      </button>
    </motion.div>
  );
}

/* ---------- Add Item Form ---------- */
function AddItemForm({ onAdd }: { onAdd: (label: string, color: string, weight: number) => void }) {
  const [label, setLabel] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
  const [weight, setWeight] = useState('10');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleAdd() {
    const trimmed = label.trim();
    if (!trimmed) return;
    onAdd(trimmed, color, Math.max(1, parseInt(weight) || 10));
    setLabel('');
    setColor(PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)]);
    setWeight('10');
    inputRef.current?.focus();
  }

  return (
    <div className="flex items-center gap-2 p-2 rounded-xl bg-white/5 border border-white/10">
      <div className="relative shrink-0">
        <div className="w-7 h-7 rounded-full border-2 border-white/20 cursor-pointer" style={{ backgroundColor: color }} />
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
        />
      </div>

      <input
        ref={inputRef}
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        placeholder="New item name…"
        maxLength={40}
        className="flex-1 bg-transparent text-sm text-white placeholder-white/30 border-none outline-none min-w-0"
      />

      <input
        type="number"
        value={weight}
        onChange={(e) => setWeight(e.target.value)}
        min={1}
        max={9999}
        className="w-16 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-center text-white/80"
        placeholder="Weight"
      />

      <button
        onClick={handleAdd}
        disabled={!label.trim()}
        className="shrink-0 bg-purple-600 hover:bg-purple-500 disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-lg p-1.5 transition-all hover:shadow-lg hover:shadow-purple-500/30"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

/* ---------- Item Editor Panel ---------- */
export default function ItemEditor() {
  const { state, activePreset, addItem, updateItem, deleteItem, reorderItems, exportPreset, importPreset } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (!activePreset) return null;

  const items = activePreset.items;

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      reorderItems(arrayMove(items, oldIndex, newIndex));
    }
  }

  function handleRandomize() {
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    reorderItems(shuffled);
  }

  function applyThemeColors() {
    const colors = getThemeColors(state.settings.wheelTheme, items.length);
    items.forEach((item, i) => updateItem({ ...item, color: colors[i] }));
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        importPreset(ev.target?.result as string);
        setImportError('');
      } catch (err) {
        setImportError('Invalid file format');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Header actions */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-white/40 flex-1">{items.length} items · {items.reduce((s, i) => s + i.weight, 0)} total weight</span>
        <button onClick={handleRandomize} title="Shuffle order" className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
          <Shuffle size={14} />
        </button>
        <button onClick={applyThemeColors} title="Apply theme colors" className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all text-xs">
          🎨
        </button>
        <button onClick={() => activePreset && exportPreset(activePreset)} title="Export JSON" className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
          <Download size={14} />
        </button>
        <button onClick={() => fileRef.current?.click()} title="Import JSON" className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all">
          <Upload size={14} />
        </button>
        <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
      </div>

      {importError && (
        <p className="text-xs text-red-400 bg-red-400/10 rounded-lg px-3 py-2">{importError}</p>
      )}

      {/* Column headers */}
      <div className="flex items-center gap-2 px-2 text-xs text-white/30">
        <span className="w-5" />
        <span className="w-7" />
        <span className="flex-1">Label</span>
        <span className="w-16 text-center">Weight</span>
        <span className="w-10 text-right">Chance</span>
        <span className="w-7" />
      </div>

      {/* Sortable list */}
      <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1.5 pr-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <AnimatePresence mode="popLayout">
              {items.map((item) => (
                <SortableItemRow
                  key={item.id}
                  item={item}
                  items={items}
                  onUpdate={updateItem}
                  onDelete={deleteItem}
                />
              ))}
            </AnimatePresence>
          </SortableContext>
        </DndContext>

        {items.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 text-white/30"
          >
            <div className="text-4xl mb-3">🎯</div>
            <p className="text-sm">No items yet.</p>
            <p className="text-xs mt-1">Add your first item below!</p>
          </motion.div>
        )}
      </div>

      {/* Add item form */}
      <AddItemForm onAdd={addItem} />
    </div>
  );
}
