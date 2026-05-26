import type { WheelItem } from '../types';

/** Generate a UUID v4 */
export function generateId(): string {
  return crypto.randomUUID();
}

/** Weighted random selection — returns the winning item */
export function selectWeightedWinner(items: WheelItem[]): WheelItem {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item;
  }
  return items[items.length - 1];
}

/** Calculate each item's arc angle in radians */
export function getItemAngles(items: WheelItem[]): { item: WheelItem; startAngle: number; endAngle: number; midAngle: number }[] {
  const totalWeight = items.reduce((sum, i) => sum + i.weight, 0);
  let currentAngle = 0;
  return items.map((item) => {
    const arc = (item.weight / totalWeight) * (2 * Math.PI);
    const startAngle = currentAngle;
    const endAngle = currentAngle + arc;
    const midAngle = currentAngle + arc / 2;
    currentAngle = endAngle;
    return { item, startAngle, endAngle, midAngle };
  });
}

/** Calculate the target rotation angle for the wheel so that `winner` lands under the top pointer.
 *  The pointer is at 270° (top). Wheel rotates clockwise.
 *  We want the midpoint of the winner's segment to be at 270° (top = -Math.PI/2).
 */
export function calculateTargetAngle(
  items: WheelItem[],
  winner: WheelItem,
  currentAngle: number,
  minRotations = 8
): number {
  const segments = getItemAngles(items);
  const winnerSegment = segments.find((s) => s.item.id === winner.id)!;

  // Pointer is at top (270° = -π/2 in standard math coords)
  // We need: currentAngle + extra = position such that winnerMid lands at top
  // In canvas coords (clockwise from right): pointer = -π/2
  // We want: (-(winnerSegment.midAngle + targetExtra)) % (2π) = -π/2
  // => targetExtra = -π/2 - winnerSegment.midAngle + 2π*k

  const pointerAngle = -Math.PI / 2; // top of circle
  const winnerMid = winnerSegment.midAngle;

  // How much to add to current angle to bring winner to top
  let offset = pointerAngle - winnerMid;
  // Normalize offset so we always spin forward (clockwise / negative in our frame)
  offset = offset % (2 * Math.PI);

  // Randomize extra rotations slightly for visual variety
  const extraRotations = Math.floor(Math.random() * 3 + minRotations) * 2 * Math.PI;
  
  // We rotate counterclockwise (negative direction in canvas means the wheel appears to spin right)
  // currentAngle is cumulative negative rotation
  const target = currentAngle - extraRotations + offset;

  return target;
}

/** Get probability as percentage string */
export function getProbability(item: WheelItem, items: WheelItem[]): string {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  if (total === 0) return '0';
  return ((item.weight / total) * 100).toFixed(1);
}

/** Easing function — ease-out cubic with dramatic deceleration */
export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/** Easing function — ease in then out (for natural spin feel) */
export function easeInOutBack(t: number): number {
  const c1 = 1.70158;
  const c2 = c1 * 1.525;
  return t < 0.5
    ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
    : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
}

/** Format timestamp */
export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** Format date */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Clamp a number */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Generate a visually distinct color palette */
export const PRESET_COLORS = [
  '#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#8b5cf6',
  '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6',
  '#10b981', '#22c55e', '#84cc16', '#eab308', '#f97316',
  '#ef4444', '#e879f9', '#818cf8', '#34d399', '#fb923c',
];

/** Wheel theme color palettes */
export const WHEEL_THEMES = {
  neon: ['#ff006e', '#8338ec', '#3a86ff', '#06d6a0', '#ffbe0b', '#ff006e', '#fb5607', '#8ecae6'],
  casino: ['#c8102e', '#002868', '#ffd700', '#228b22', '#800020', '#1c1c1c', '#c0392b', '#2c3e50'],
  pastel: ['#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff', '#f0baff', '#ffd9ba', '#d4f0ba'],
  monochrome: ['#1a1a2e', '#16213e', '#0f3460', '#533483', '#e94560', '#7b2d8b', '#2c2c54', '#444470'],
  fire: ['#ff4500', '#ff6a00', '#ee0979', '#ff6b6b', '#ffd200', '#ff8c00', '#dc143c', '#ff4081'],
};

/** Pick colors for items based on wheel theme */
export function getThemeColors(theme: string, count: number): string[] {
  const palette = WHEEL_THEMES[theme as keyof typeof WHEEL_THEMES] || WHEEL_THEMES.neon;
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    colors.push(palette[i % palette.length]);
  }
  return colors;
}

/** Default items for a fresh wheel */
export function getDefaultItems(): WheelItem[] {
  const defaults = [
    { label: 'Pizza 🍕', weight: 50 },
    { label: 'Burger 🍔', weight: 30 },
    { label: 'Sushi 🍣', weight: 20 },
    { label: 'Tacos 🌮', weight: 15 },
    { label: 'Ice Cream 🍦', weight: 10 },
    { label: 'Salad 🥗', weight: 5 },
  ];
  const colors = WHEEL_THEMES.neon;
  return defaults.map((d, i) => ({
    id: generateId(),
    label: d.label,
    color: colors[i % colors.length],
    weight: d.weight,
    spinCount: 0,
  }));
}
