import React, { useId } from 'react';

// Rich Sindoor-Maroon & Gold-Leaf Temple Mandala Outer Border Style (matches Registration Form)
export const sindoorMandalaFrameStyle = {
  backgroundColor: '#6B0D14',
  backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><circle cx='16' cy='16' r='13' fill='none' stroke='%23D4AF37' stroke-opacity='0.34' stroke-width='0.9'/><path d='M16 3 Q22 10 16 16 Q10 10 16 3 Z M16 29 Q22 22 16 16 Q10 22 16 29 Z M3 16 Q10 10 16 16 Q10 22 3 16 Z M29 16 Q22 10 16 16 Q22 22 29 16 Z' fill='%23C8922A' fill-opacity='0.24' stroke='%23F3C969' stroke-opacity='0.4' stroke-width='0.6'/><circle cx='16' cy='16' r='2.5' fill='%23F3C969' fill-opacity='0.52'/><circle cx='4' cy='4' r='1.1' fill='%23E2BE67' fill-opacity='0.55'/><circle cx='28' cy='4' r='1.1' fill='%23E2BE67' fill-opacity='0.55'/><circle cx='4' cy='28' r='1.1' fill='%23E2BE67' fill-opacity='0.55'/><circle cx='28' cy='28' r='1.1' fill='%23E2BE67' fill-opacity='0.55'/></svg>"), linear-gradient(145deg, #6B0D14 0%, #800A10 45%, #52080E 100%)`,
  backgroundSize: '24px 24px, 100% 100%',
  boxShadow: '0 20px 40px -12px rgba(82, 8, 14, 0.48), inset 0 0 0 1.5px rgba(226, 202, 82, 0.85)'
};

// Pure CSS Maroon Outer Frame Style for CR80 Card (100% html2canvas-safe, no inset box-shadow)
export const cr80MaroonFrameStyle = {
  backgroundColor: '#6B0D14',
  backgroundImage: 'linear-gradient(145deg, #6B0D14 0%, #800A10 45%, #52080E 100%)',
  boxShadow: '0 20px 42px -12px rgba(82, 8, 14, 0.48)'
};

// Warm Sandalwood-Cream Parchment with evenly spaced repeating Devanagari "ॐ" watermark
export const omWatermarkStyle = {
  backgroundColor: '#FCF6E6',
  backgroundImage: `radial-gradient(circle at 50% 45%, rgba(255, 253, 247, 0.72) 0%, rgba(246, 231, 194, 0.58) 100%), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 44 44'><text x='22' y='28' font-family='serif' font-size='18' font-weight='700' fill='%23B88A3B' fill-opacity='0.145' text-anchor='middle'>ॐ</text><circle cx='4' cy='4' r='0.9' fill='%23C8922A' fill-opacity='0.16'/></svg>")`,
  backgroundSize: '100% 100%, 44px 44px'
};

// Warm Ivory/Cream CR80 Card Body with 9% Opacity Tiled Gold "ॐ" Watermark (Vector SVG for crisp 300+ DPI capture)
export const CardOmWatermark = () => {
  const uid = useId().replace(/:/g, '');
  const gradId = `cardCreamGrad-${uid}`;
  const patId = `cardOmTile-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="42%" r="65%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="65%" stopColor="#FCF6E6" />
          <stop offset="100%" stopColor="#F5E8C8" />
        </radialGradient>
        <pattern id={patId} width="42" height="42" patternUnits="userSpaceOnUse">
          <text
            x="21"
            y="27"
            fontFamily="Georgia, 'Nirmala UI', serif"
            fontSize="17"
            fontWeight="700"
            fill="#B8860B"
            fillOpacity="0.09"
            textAnchor="middle"
          >
            ॐ
          </text>
          <circle cx="4" cy="4" r="0.9" fill="#C8922A" fillOpacity="0.1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${gradId})`} />
      <rect width="100%" height="100%" fill={`url(#${patId})`} />
    </svg>
  );
};

// Ornate Scalloped & Traditional Mandala Motif Frame Overlay for 356x480 Wide Maroon Bezel
export const CardScallopedBorder = () => {
  const uid = useId().replace(/:/g, '');
  const tileId = `bezelMandala-${uid}`;
  const bottomBeads = Array.from({ length: 22 }, (_, i) => 24 + i * 14.6);
  const sideBeads = Array.from({ length: 29 }, (_, i) => 30 + i * 15);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 356 480"
      className="pointer-events-none absolute inset-0 w-full h-full z-[1]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={tileId} width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="9.5" fill="none" stroke="#D4AF37" strokeOpacity="0.34" strokeWidth="0.8" />
          <path
            d="M12 2.5 Q16.5 7.5 12 12 Q7.5 7.5 12 2.5 Z M12 21.5 Q16.5 16.5 12 12 Q7.5 16.5 12 21.5 Z M2.5 12 Q7.5 7.5 12 12 Q7.5 16.5 2.5 12 Z M21.5 12 Q16.5 7.5 12 12 Q16.5 16.5 21.5 12 Z"
            fill="#C8922A"
            fillOpacity="0.25"
            stroke="#F5EAB4"
            strokeOpacity="0.4"
            strokeWidth="0.55"
          />
          <circle cx="12" cy="12" r="1.9" fill="#F5EAB4" fillOpacity="0.48" />
        </pattern>
      </defs>
      {/* Tiled Gold Mandala Pattern on Wide Maroon Bezel */}
      <rect x="0" y="0" width="356" height="480" rx="16" fill={`url(#${tileId})`} />
      {/* Outer Hairline Metallic Gold Bevel */}
      <rect
        x="3"
        y="3"
        width="350"
        height="474"
        rx="13.5"
        stroke="#E2CA52"
        strokeOpacity="0.88"
        strokeWidth="1.5"
      />
      {/* Traditional Scalloped Gold Beading along Wide Side & Bottom Bezel */}
      {sideBeads.map((y) => (
        <g key={`sb-${y}`}>
          <path
            d={`M 3.5 ${y - 5.5} Q 12.5 ${y} 3.5 ${y + 5.5}`}
            stroke="#D4AF37"
            strokeOpacity="0.68"
            strokeWidth="1.1"
          />
          <circle cx="6.8" cy={y} r="1.25" fill="#F5EAB4" fillOpacity="0.72" />
          <path
            d={`M 352.5 ${y - 5.5} Q 343.5 ${y} 352.5 ${y + 5.5}`}
            stroke="#D4AF37"
            strokeOpacity="0.68"
            strokeWidth="1.1"
          />
          <circle cx="349.2" cy={y} r="1.25" fill="#F5EAB4" fillOpacity="0.72" />
        </g>
      ))}
      {bottomBeads.map((x) => (
        <g key={`bb-${x}`}>
          <path
            d={`M ${x - 5.5} 476.5 Q ${x} 467.5 ${x + 5.5} 476.5`}
            stroke="#D4AF37"
            strokeOpacity="0.7"
            strokeWidth="1.1"
          />
          <circle cx={x} cy="473.2" r="1.25" fill="#F5EAB4" fillOpacity="0.72" />
        </g>
      ))}
      {/* Corner Gold Temple Studs */}
      <circle cx="9.5" cy="10.5" r="2.6" fill="#F5EAB4" fillOpacity="0.9" stroke="#B8860B" strokeWidth="0.8" />
      <circle cx="346.5" cy="10.5" r="2.6" fill="#F5EAB4" fillOpacity="0.9" stroke="#B8860B" strokeWidth="0.8" />
      <circle cx="9.5" cy="469.5" r="2.6" fill="#F5EAB4" fillOpacity="0.9" stroke="#B8860B" strokeWidth="0.8" />
      <circle cx="346.5" cy="469.5" r="2.6" fill="#F5EAB4" fillOpacity="0.9" stroke="#B8860B" strokeWidth="0.8" />
    </svg>
  );
};

// Miniature Glowing Deepam (Diya) Oil Lamps along Top Maroon Border
export const TopDeepamRow = ({ count = 6, className = 'top-[2.5px] inset-x-9' }) => {
  const uid = useId().replace(/:/g, '');
  const glowId = `diyaGlow-${uid}`;

  return (
    <div
      className={`pointer-events-none absolute flex items-center justify-between z-20 px-1 ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <svg key={`diya-${idx}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16" className="w-[20px] h-[13.5px]">
          <defs>
            <radialGradient id={`${glowId}-${idx}`} cx="50%" cy="32%" r="50%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.75" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="5.2" r="5.6" fill={`url(#${glowId}-${idx})`} />
          <path
            d="M12 1.2 C13.8 3.6, 13.7 6.1, 12 7 C10.3 6.1, 10.2 3.6, 12 1.2 Z"
            fill="#FEF9C3"
            stroke="#F59E0B"
            strokeWidth="0.45"
          />
          <path
            d="M12 2.6 C12.8 4, 12.7 5.5, 12 6.2 C11.3 5.5, 11.2 4, 12 2.6 Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
          <path
            d="M4.5 8.2 Q12 13.2 19.5 8.2 L17 12.2 Q12 14.1 7 12.2 Z"
            fill="#D4AF37"
            stroke="#FAF5DA"
            strokeWidth="0.55"
          />
          <ellipse cx="12" cy="8.2" rx="6.4" ry="1.15" fill="#F59E0B" fillOpacity="0.65" />
        </svg>
      ))}
    </div>
  );
};

// Quarter-Mandala (Ashtadala Padma) Kolam Corner Blossom (rendered via encoded SVG data URI for 100% html2canvas fidelity)
const CORNER_SVG_TRANSFORMS = {
  tl: '',
  tr: 'translate(72, 0) rotate(90)',
  bl: 'translate(0, 72) rotate(-90)',
  br: 'rotate(180, 36, 36)'
};

const buildOrnateCornerDataUri = (corner) => {
  const t = CORNER_SVG_TRANSFORMS[corner] || '';
  const gOpen = t ? `<g transform="${t}">` : '<g>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72" fill="none">${gOpen}<path d="M2 62 A60 60 0 0 0 62 2" stroke="#C8922A" stroke-width="0.9" stroke-dasharray="2 2.5" stroke-opacity="0.72"/><path d="M2 54 A52 52 0 0 0 54 2" stroke="#6B0D14" stroke-width="1" stroke-opacity="0.52"/><path d="M2 50 C14 48, 22 42, 20 32 C12 36, 6 42, 2 50 Z" fill="#C8922A" fill-opacity="0.5" stroke="#6B0D14" stroke-width="0.75"/><path d="M12 46 C26 42, 34 34, 30 24 C22 28, 16 36, 12 46 Z" fill="#E2CA52" fill-opacity="0.55" stroke="#6B0D14" stroke-width="0.75"/><path d="M24 38 C36 33, 42 25, 38 14 C30 19, 25 28, 24 38 Z" fill="#C8922A" fill-opacity="0.52" stroke="#6B0D14" stroke-width="0.75"/><path d="M36 28 C44 21, 48 12, 46 2 C39 8, 36 18, 36 28 Z" fill="#E2CA52" fill-opacity="0.55" stroke="#6B0D14" stroke-width="0.75"/><path d="M2 34 C14 32, 22 24, 18 14 C10 18, 5 26, 2 34 Z" fill="#F5EAB4" fill-opacity="0.75" stroke="#6B0D14" stroke-width="0.7"/><path d="M14 28 C24 24, 28 15, 25 4 C17 9, 13 18, 14 28 Z" fill="#C8922A" fill-opacity="0.68" stroke="#FAF5DA" stroke-width="0.7"/><path d="M2 20 C11 19, 17 12, 19 2 L2 2 Z" fill="#6B0D14" fill-opacity="0.88" stroke="#E2CA52" stroke-width="0.9"/><circle cx="8.5" cy="8.5" r="3" fill="#FAF5DA" stroke="#946507" stroke-width="0.9"/><circle cx="8.5" cy="8.5" r="1.2" fill="#6B0D14"/><circle cx="64" cy="5.5" r="1.5" fill="#C8922A" fill-opacity="0.85"/><circle cx="5.5" cy="64" r="1.5" fill="#C8922A" fill-opacity="0.85"/></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const ORNATE_CORNER_URIS = {
  tl: buildOrnateCornerDataUri('tl'),
  tr: buildOrnateCornerDataUri('tr'),
  bl: buildOrnateCornerDataUri('bl'),
  br: buildOrnateCornerDataUri('br')
};

export const OrnateCorner = ({ corner = 'tl', className = '', sizeClass = 'w-[46px] h-[46px]' }) => (
  <img
    src={ORNATE_CORNER_URIS[corner] || ORNATE_CORNER_URIS.tl}
    alt=""
    aria-hidden="true"
    draggable="false"
    className={`${sizeClass} pointer-events-none select-none block ${className}`}
  />
);

// Double Inner Metallic Gold Hairline Frame + Subtle Side Temple Accents (No CSS transforms on SVGs)
export const HinduEdgeDecor = () => (
  <>
    <div className="pointer-events-none absolute inset-[3px] rounded-[7px] border border-[#E2CA52]/90 z-10" />
    <div className="pointer-events-none absolute inset-[5.5px] rounded-[5px] border border-dotted border-[#B8860B]/75 z-10" />
    <div className="pointer-events-none absolute inset-y-0 left-[1px] flex items-center z-20" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 48" className="w-[9px] h-[24px] opacity-85">
        <path d="M1 4 Q14 24 1 44 Q6 24 1 4 Z" fill="#C8922A" stroke="#FAF5DA" strokeWidth="0.8" />
        <circle cx="7" cy="24" r="2.2" fill="#6B0D14" stroke="#F5EAB4" strokeWidth="0.8" />
      </svg>
    </div>
    <div className="pointer-events-none absolute inset-y-0 right-[1px] flex items-center z-20" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 48" className="w-[9px] h-[24px] opacity-85">
        <g transform="translate(18, 0) scale(-1, 1)">
          <path d="M1 4 Q14 24 1 44 Q6 24 1 4 Z" fill="#C8922A" stroke="#FAF5DA" strokeWidth="0.8" />
          <circle cx="7" cy="24" r="2.2" fill="#6B0D14" stroke="#F5EAB4" strokeWidth="0.8" />
        </g>
      </svg>
    </div>
  </>
);

// Ornate Scalloped Gold-Leaf Halo behind Top Emblem (flex-centered without CSS translate)
export const EmblemGoldHalo = ({ sizeClass = 'w-[72px] h-[72px]' }) => {
  const rays = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 88 88"
      className={`pointer-events-none absolute inset-0 m-auto ${sizeClass}`}
      aria-hidden="true"
    >
      <g transform="translate(44,44)">
        <circle r="41" fill="none" stroke="#C8922A" strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="2 2" />
        {rays.map((ang) => (
          <path
            key={`halo-${ang}`}
            transform={`rotate(${ang})`}
            d="M0,-40 C3,-34 3,-30 0,-27 C-3,-30 -3,-34 0,-40 Z"
            fill="#E2CA52"
            fillOpacity="0.7"
            stroke="#946507"
            strokeOpacity="0.55"
            strokeWidth="0.5"
          />
        ))}
      </g>
    </svg>
  );
};

// Thin Gold Horizontal Divider with Small Central Lotus Motif
export const LotusDivider = ({ className = 'my-0.5' }) => (
  <div className={`flex items-center gap-1.5 ${className}`} aria-hidden="true">
    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-[#B8860B]" />
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 12" className="w-5 h-2 shrink-0">
      <path d="M14 1 C16 5, 16 8, 14 11 C12 8, 12 5, 14 1 Z" fill="#D4AF37" stroke="#6B0D14" strokeWidth="0.5" />
      <path d="M14 10.5 C10 8.5, 8.5 5.5, 9.5 3.5 C12 4.5, 13.2 7, 14 10.5 Z" fill="#E2CA52" stroke="#946507" strokeWidth="0.45" />
      <path d="M14 10.5 C18 8.5, 19.5 5.5, 18.5 3.5 C16 4.5, 14.8 7, 14 10.5 Z" fill="#E2CA52" stroke="#946507" strokeWidth="0.45" />
      <path d="M14 10.8 C9 10.5, 5.5 8.5, 5 6.5 C8.5 6.8, 11.5 8.5, 14 10.8 Z" fill="#B8860B" fillOpacity="0.7" />
      <path d="M14 10.8 C19 10.5, 22.5 8.5, 23 6.5 C19.5 6.8, 16.5 8.5, 14 10.8 Z" fill="#B8860B" fillOpacity="0.7" />
    </svg>
    <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[#D4AF37] to-[#B8860B]" />
  </div>
);
