import React, { useRef, useCallback } from 'react';

/**
 * Provides smooth, zero-re-render pointer coordinates (--mx, --my, --px, --py)
 * on a .spiritual-stage container for subtle hover warmth and parallax.
 */
export const useSpiritualHover = () => {
  const stageRef = useRef(null);
  const rafRef = useRef(null);

  const handleMouseMove = useCallback((e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    const yPct = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    const px = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    const py = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', `${xPct.toFixed(2)}%`);
      el.style.setProperty('--my', `${yPct.toFixed(2)}%`);
      el.style.setProperty('--px', px.toFixed(3));
      el.style.setProperty('--py', py.toFixed(3));
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '42%');
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  }, []);

  return { stageRef, handleMouseMove, handleMouseLeave };
};

/**
 * Extracted concentric layers of the uploaded Hindu Om & Diya Mandala.
 * Outer lotus-diya ring and middle kalasha-lotus ring continuously rotate
 * in opposite circular directions while the central Om medallion stays upright.
 */
export const SacredTempleMandalaArtwork = () => (
  <div className="relative w-full h-full select-none pointer-events-none">
    {/* Outer 16-Diya & Lotus Petal Ring — Always Rotating Clockwise */}
    <img
      src="/assets/mandala_outer_diyas.png"
      alt=""
      aria-hidden="true"
      draggable="false"
      className="spiritual-ring-chakra object-contain"
    />

    {/* Middle Kalasha, Conch & 12-Petal Golden Lotus Ring — Always Rotating Counter-Clockwise */}
    <img
      src="/assets/mandala_mid_kalasha.png"
      alt=""
      aria-hidden="true"
      draggable="false"
      className="spiritual-ring-padma object-contain"
    />

    {/* Center Sacred Om Medallion — Upright & Gently Breathing */}
    <img
      src="/assets/mandala_om_core.png"
      alt=""
      aria-hidden="true"
      draggable="false"
      className="spiritual-ring-core object-contain"
    />
  </div>
);

/**
 * Uploaded Hindu Spiritual Mandala Background Stage:
 * Stationary 4-corner etched watercolor canvas (/assets/bg_mandala_backdrop.jpg)
 * with ONLY the middle mandala continuously turning in a circle.
 */
const SpiritualBackground = ({ variant = 'light' }) => {
  const isDark = variant === 'dark';

  return (
    <div className="spiritual-backdrop" aria-hidden="true">
      {/* Stationary 4-Corner Etched Crimson-Saffron Backdrop */}
      <div
        className={`spiritual-artisan-canvas ${isDark ? 'spiritual-artisan-dark' : ''}`}
        style={{ backgroundImage: "url('/assets/bg_mandala_backdrop.jpg')" }}
      />

      {/* Subtle Warm Vignette & Contrast Veil */}
      <div className={`spiritual-sunlit-veil ${isDark ? 'spiritual-sunlit-dark' : ''}`} />

      {/* Tactile Cotton-Paper Grain Overlay */}
      <div className="spiritual-paper-grain" />

      {/* Soft Cursor-Following Golden Diya Warmth */}
      <div className="spiritual-hover-aura" />

      {/* Central Always-Rotating Middle Mandala (Exact Size: min(88vw, 760px)) */}
      <div className="spiritual-halo-stage">
        <div className="spiritual-mandala-parallax">
          <SacredTempleMandalaArtwork />
        </div>
      </div>
    </div>
  );
};

export default SpiritualBackground;
