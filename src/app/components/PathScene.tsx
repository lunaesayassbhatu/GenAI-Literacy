// The wide picture behind the Journey Map page: the mountain of Argonia at night, the palace in the clouds at the top, a winding trail
// down its face with one stop for each module, and the great lake at the bottom. Drawn in a 1280 x 720 space; the stops are placed on
// it as buttons by the page, using PATH_NODES, so they always sit on the trail whatever size the picture is shown at.

export const PATH_W = 1280;
export const PATH_H = 720;

/** Where each stop sits on the trail, top (the palace) to bottom (the lake). */
export const PATH_NODES: Array<{ x: number; y: number }> = [
  { x: 655, y: 178 },
  { x: 480, y: 262 },
  { x: 815, y: 340 },
  { x: 330, y: 420 },
  { x: 930, y: 500 },
  { x: 290, y: 566 },
  { x: 770, y: 620 },
];

// A fixed scatter of stars (a simple seeded sequence, so the sky never changes between visits).
const STARS = (() => {
  let s = 7;
  const next = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: 170 }, () => ({ x: -1200 + next() * (PATH_W + 2400), y: -600 + next() * 930, r: 0.8 + next() * 1.6, o: 0.35 + next() * 0.55 }));
})();

const TRAIL = (() => {
  let d = `M ${PATH_NODES[0].x} ${PATH_NODES[0].y}`;
  for (let i = 1; i < PATH_NODES.length; i++) {
    const p = PATH_NODES[i - 1];
    const c = PATH_NODES[i];
    const midY = (p.y + c.y) / 2;
    d += ` C ${p.x} ${midY}, ${c.x} ${midY}, ${c.x} ${c.y}`;
  }
  return d;
})();

export function PathScene() {
  return (
    <svg viewBox={`0 0 ${PATH_W} ${PATH_H}`} className="absolute inset-0 w-full h-full block" style={{ overflow: "visible" }} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="pathSky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="720">
          <stop offset="0%" stopColor="#1b1245" />
          <stop offset="55%" stopColor="#3a2169" />
          <stop offset="100%" stopColor="#5a2d6f" />
        </linearGradient>
        <linearGradient id="pathMountain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7a68a0" />
          <stop offset="100%" stopColor="#2c1f45" />
        </linearGradient>
        <linearGradient id="pathFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a3a78" />
          <stop offset="100%" stopColor="#2b2050" />
        </linearGradient>
        <linearGradient id="pathLake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82c4" />
          <stop offset="100%" stopColor="#1d4f86" />
        </linearGradient>
        <radialGradient id="pathGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffe9b0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffe9b0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pathMoon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#f4ead4" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#f4ead4" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="-3000" y="-1500" width={PATH_W + 6000} height={PATH_H + 1500} fill="url(#pathSky)" />
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffffff" opacity={s.o} />
      ))}

      {/* the moon */}
      <circle cx="285" cy="128" r="78" fill="url(#pathMoon)" />
      <circle cx="285" cy="128" r="33" fill="#f4ead4" opacity="0.9" />
      <circle cx="274" cy="120" r="6" fill="#d8cdb4" opacity="0.6" />
      <circle cx="296" cy="138" r="4" fill="#d8cdb4" opacity="0.55" />

      {/* distant ranges, either side of the great mountain */}
      <path d="M-3000 470 L-1800 380 L-1100 430 L-600 340 L-250 440 L0 470 L90 380 L170 430 L270 330 L360 410 L450 360 L520 430 L520 720 L-3000 720 Z" fill="url(#pathFar)" opacity="0.9" />
      <path d="M760 430 L860 350 L950 410 L1050 320 L1140 400 L1220 350 L1280 400 L1500 330 L1900 430 L2400 340 L3000 440 L4300 470 L4300 720 L760 720 Z" fill="url(#pathFar)" opacity="0.9" />

      {/* the great mountain */}
      <path
        d="M-3000 720 L-3000 575 L-1700 560 L-900 590 L-300 560 L0 570 L130 470 L190 482 L250 400 L330 408 L380 300 L450 318 L520 190 L640 62 L760 190 L835 176 L900 300 L980 318 L1030 400 L1100 392 L1150 470 L1210 470 L1280 570 L1600 560 L2300 590 L3000 560 L4300 575 L4300 720 Z"
        fill="url(#pathMountain)"
      />
      {/* snow near the peak and a few lit ridges */}
      <path d="M640 62 L703 138 L660 130 L628 152 L590 134 Z" fill="#ffffff" opacity="0.32" />
      <path d="M520 190 L575 246 L548 242 L520 262 Z" fill="#ffffff" opacity="0.14" />
      <path d="M835 176 L880 226 L858 222 L835 240 Z" fill="#ffffff" opacity="0.14" />
      <path d="M640 62 L520 300 L330 540 M640 62 L790 300 L980 540" fill="none" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="6" strokeLinecap="round" />

      {/* a warm glow behind the palace, then the palace in the clouds */}
      <circle cx="640" cy="104" r="120" fill="url(#pathGlow)" />
      <g transform="translate(640 112) scale(1.9)">
        <rect x="-22" y="-6" width="44" height="22" rx="2" fill="#e9dcc2" />
        <rect x="-10" y="-22" width="20" height="18" rx="2" fill="#f4ead4" />
        <path d="M-14 -22 L0 -40 L14 -22 Z" fill="#8C1D40" />
        <rect x="-4" y="2" width="8" height="14" rx="1" fill="#6b1d3a" />
        <circle cx="-16" cy="-1" r="2" fill="#ffd36e" />
        <circle cx="16" cy="-1" r="2" fill="#ffd36e" />
      </g>
      {[[520, 118, 84], [782, 124, 78], [640, 176, 96], [300, 250, 70], [1000, 232, 72], [1130, 330, 60]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r / 3.2} fill="#ffffff" opacity="0.2" />
      ))}

      {/* the great lake that powers the codex */}
      <ellipse cx="640" cy="742" rx="4200" ry="118" fill="url(#pathLake)" />
      <ellipse cx="640" cy="716" rx="520" ry="30" fill="#ffffff" opacity="0.09" />
      <ellipse cx="420" cy="690" rx="90" ry="8" fill="#ffffff" opacity="0.08" />
      <ellipse cx="900" cy="700" rx="110" ry="9" fill="#ffffff" opacity="0.07" />

      {/* the trail */}
      <path d={TRAIL} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="14" strokeLinecap="round" />
      <path d={TRAIL} fill="none" stroke="#FFC627" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="3 14" opacity="0.9" />
    </svg>
  );
}
