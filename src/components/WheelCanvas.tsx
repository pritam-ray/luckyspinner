import { useRef, useEffect, useCallback } from 'react';
import type { WheelItem } from '../types';
import { getItemAngles, calculateTargetAngle, selectWeightedWinner } from '../utils/helpers';
import { playTick, playWin, playSpinStart } from '../utils/audio';
import { useApp } from '../store/AppContext';
import confetti from 'canvas-confetti';

interface WheelCanvasProps {
  items: WheelItem[];
  onSpinComplete: (winner: WheelItem) => void;
  isSpinning: boolean;
  onSpinStart: () => void;
  spinLocked: boolean;
}

const MIN_SPIN_DURATION = 4000;
const MAX_SPIN_DURATION = 7000;

export default function WheelCanvas({ items, onSpinComplete, isSpinning, onSpinStart, spinLocked }: WheelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0); // current cumulative angle (radians)
  const animFrameRef = useRef<number>(0);
  const lastTickSegmentRef = useRef(-1);
  const { state } = useApp();

  const drawWheel = useCallback((angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const radius = Math.min(cx, cy) - 8;

    ctx.clearRect(0, 0, W, H);

    if (items.length === 0) {
      // Empty state
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(200, 180, 255, 0.6)';
      ctx.font = `bold ${radius * 0.12}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Add items to spin!', cx, cy);
      ctx.restore();
      return;
    }

    const segments = getItemAngles(items);

    // Outer glow
    const glowGradient = ctx.createRadialGradient(cx, cy, radius * 0.8, cx, cy, radius + 16);
    glowGradient.addColorStop(0, 'transparent');
    glowGradient.addColorStop(1, 'rgba(139, 92, 246, 0.3)');
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 16, 0, 2 * Math.PI);
    ctx.fillStyle = glowGradient;
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // Draw segments
    segments.forEach(({ item, startAngle, endAngle, midAngle }) => {
      ctx.save();

      // Segment fill
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();

      // Gradient fill per segment
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      grad.addColorStop(0, lightenColor(item.color, 40));
      grad.addColorStop(0.6, item.color);
      grad.addColorStop(1, darkenColor(item.color, 20));
      ctx.fillStyle = grad;
      ctx.fill();

      // Segment border
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      const arcSpan = endAngle - startAngle;
      const fontSize = clampFontSize(arcSpan, radius);
      if (fontSize >= 8) {
        ctx.save();
        ctx.rotate(midAngle);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.font = `bold ${fontSize}px Inter, system-ui, sans-serif`;

        // Text shadow for legibility
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 4;

        // Truncate long labels
        const maxWidth = radius * 0.68;
        let text = item.label;
        ctx.fillStyle = '#ffffff';
        while (ctx.measureText(text).width > maxWidth && text.length > 2) {
          text = text.slice(0, -1);
        }
        if (text !== item.label) text = text.slice(0, -1) + '…';

        ctx.fillText(text, radius * 0.9, 0);
        ctx.restore();
      }

      ctx.restore();
    });

    // Center hub
    const hubGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.1);
    hubGrad.addColorStop(0, '#ffffff');
    hubGrad.addColorStop(0.5, '#c4b5fd');
    hubGrad.addColorStop(1, '#7c3aed');
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.09, 0, 2 * Math.PI);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();

    // Outer ring decoration
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Pin dots around the rim
    const pinCount = Math.min(items.length * 2, 60);
    for (let i = 0; i < pinCount; i++) {
      const a = (i / pinCount) * 2 * Math.PI + angle;
      const x = Math.cos(a) * (radius + 2);
      const y = Math.sin(a) * (radius + 2);
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#f9a8d4';
      ctx.fill();
    }
    ctx.restore();
  }, [items]);

  // Detect which segment is under pointer (top = -π/2)
  const getSegmentAtPointer = useCallback((angle: number): number => {
    if (items.length === 0) return -1;
    const segments = getItemAngles(items);
    const pointerAngle = -Math.PI / 2;
    // Normalize: find effective angle of wheel at top
    const normalizedAngle = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    // The pointer points to the segment where: startAngle <= (pointerAngle - normalizedAngle) mod 2π < endAngle
    const effectivePointer = ((pointerAngle - normalizedAngle) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);

    for (let i = 0; i < segments.length; i++) {
      const { startAngle, endAngle } = segments[i];
      if (effectivePointer >= startAngle && effectivePointer < endAngle) return i;
    }
    return segments.length - 1;
  }, [items]);

  useEffect(() => {
    drawWheel(angleRef.current);
  }, [drawWheel]);

  const spin = useCallback(() => {
    if (spinLocked || items.length < 2) return;
    onSpinStart();

    if (state.settings.soundEnabled) playSpinStart();

    const winner = selectWeightedWinner(items);
    const duration = MIN_SPIN_DURATION + Math.random() * (MAX_SPIN_DURATION - MIN_SPIN_DURATION);
    const startAngle = angleRef.current;
    const targetAngle = calculateTargetAngle(items, winner, startAngle);
    const startTime = performance.now();

    lastTickSegmentRef.current = getSegmentAtPointer(startAngle);

    function animate(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Custom easing: fast start, gradual deceleration
      const eased = easeOutQuintic(progress);
      const currentAngle = startAngle + (targetAngle - startAngle) * eased;
      angleRef.current = currentAngle;

      drawWheel(currentAngle);

      // Tick sound when crossing segment boundaries
      if (state.settings.soundEnabled) {
        const seg = getSegmentAtPointer(currentAngle);
        if (seg !== lastTickSegmentRef.current) {
          lastTickSegmentRef.current = seg;
          // Volume decreases as spin slows
          const speedFactor = 1 - progress;
          playTick(Math.min(0.4, speedFactor * 0.6 + 0.05));
        }
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        angleRef.current = targetAngle;
        drawWheel(targetAngle);
        if (state.settings.soundEnabled) playWin();
        if (state.settings.showConfetti) fireConfetti();
        onSpinComplete(winner);
      }
    }

    animFrameRef.current = requestAnimationFrame(animate);
  }, [spinLocked, items, onSpinStart, onSpinComplete, drawWheel, getSegmentAtPointer, state.settings]);

  // Handle resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      const size = Math.min(canvas.parentElement?.clientWidth ?? 400, canvas.parentElement?.clientHeight ?? 400, 500);
      canvas.width = size;
      canvas.height = size;
      drawWheel(angleRef.current);
    });
    observer.observe(canvas.parentElement!);
    return () => observer.disconnect();
  }, [drawWheel]);

  // Keyboard: space to spin
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spin();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [spin]);

  // Touch support
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handler = (e: TouchEvent) => {
      e.preventDefault();
      spin();
    };
    canvas.addEventListener('touchend', handler, { passive: false });
    return () => canvas.removeEventListener('touchend', handler);
  }, [spin]);

  return (
    <div className="relative flex items-center justify-center w-full aspect-square max-w-[500px] mx-auto">
      {/* Glow ring behind wheel */}
      <div className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)',
          animation: isSpinning ? 'none' : undefined,
        }}
      />

      {/* Pointer triangle at top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-10 spinner-pointer">
        <svg width="28" height="38" viewBox="0 0 28 38" fill="none">
          <defs>
            <linearGradient id="pointerGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <polygon points="14,36 2,2 26,2" fill="url(#pointerGrad)" />
          <polygon points="14,36 2,2 26,2" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="14" cy="6" r="3" fill="white" opacity="0.9" />
        </svg>
      </div>

      <canvas
        ref={canvasRef}
        width={420}
        height={420}
        onClick={spin}
        className="rounded-full cursor-pointer wheel-glow select-none"
        style={{ touchAction: 'none' }}
      />
    </div>
  );
}

/* ---------- Helpers ---------- */

function easeOutQuintic(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function clampFontSize(arcSpan: number, radius: number): number {
  const arcLength = arcSpan * radius;
  return Math.max(8, Math.min(16, arcLength * 0.08));
}

function lightenColor(hex: string, amount: number): string {
  return shiftColor(hex, amount);
}

function darkenColor(hex: string, amount: number): string {
  return shiftColor(hex, -amount);
}

function shiftColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function fireConfetti() {
  const duration = 3000;
  const end = Date.now() + duration;

  const colors = ['#a855f7', '#ec4899', '#fbbf24', '#34d399', '#60a5fa'];

  (function frame() {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors,
      zIndex: 9999,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors,
      zIndex: 9999,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
