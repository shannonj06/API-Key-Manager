// Purely decorative 80s backdrop: sunset, grid floor, scanlines and a crowd of robots.
// It sits behind the page, ignores clicks, and is hidden from screen readers,
// so it has no effect on the app's behavior.

const OUTLINE = '#0d0221';

function BoxBot() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <line x1="50" y1="16" x2="50" y2="4" stroke="#5ff5ff" strokeWidth="3" />
      <circle cx="50" cy="3" r="4" fill="#ffe066" stroke={OUTLINE} strokeWidth="2" />
      <rect x="18" y="16" width="64" height="48" rx="6" fill="#9aa4ff" stroke={OUTLINE} strokeWidth="3" />
      <rect x="30" y="28" width="14" height="14" fill={OUTLINE} />
      <rect x="56" y="28" width="14" height="14" fill={OUTLINE} />
      <path d="M34 50 Q50 60 66 50" stroke={OUTLINE} strokeWidth="3" fill="none" />
      <rect x="30" y="68" width="40" height="22" rx="4" fill="#ff6ec7" stroke={OUTLINE} strokeWidth="3" />
    </svg>
  );
}

function DomeBot() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M22 60 A28 28 0 0 1 78 60 Z" fill="#ffb347" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="50" cy="46" r="9" fill="#5ff5ff" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="50" cy="46" r="3.5" fill={OUTLINE} />
      <rect x="20" y="60" width="60" height="16" rx="4" fill="#5ff5ff" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="32" cy="82" r="8" fill={OUTLINE} />
      <circle cx="68" cy="82" r="8" fill={OUTLINE} />
    </svg>
  );
}

function XBot() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect x="20" y="14" width="60" height="58" rx="22" fill="#7cfc9a" stroke={OUTLINE} strokeWidth="3" />
      <path
        d="M30 32 l10 10 M40 32 l-10 10 M60 32 l10 10 M70 32 l-10 10"
        stroke={OUTLINE}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M38 56 Q50 64 62 56" stroke={OUTLINE} strokeWidth="3" fill="none" />
      <path d="M46 60 v8 a4 4 0 0 0 8 0 v-8 Z" fill="#ff2e88" stroke={OUTLINE} strokeWidth="1.5" />
      <rect x="34" y="74" width="32" height="18" rx="4" fill="#ffe066" stroke={OUTLINE} strokeWidth="3" />
    </svg>
  );
}

function TallBot() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect x="34" y="6" width="32" height="30" rx="8" fill="#c084fc" stroke={OUTLINE} strokeWidth="3" />
      <rect x="25" y="16" width="8" height="14" fill="#ff2e88" stroke={OUTLINE} strokeWidth="2" />
      <rect x="67" y="16" width="8" height="14" fill="#ff2e88" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="43" cy="20" r="3.5" fill="#ffe066" />
      <circle cx="57" cy="20" r="3.5" fill="#ffe066" />
      <rect x="42" y="36" width="16" height="10" fill={OUTLINE} />
      <rect x="30" y="46" width="40" height="38" rx="5" fill="#5ff5ff" stroke={OUTLINE} strokeWidth="3" />
      <rect x="44" y="58" width="12" height="4" fill={OUTLINE} />
      <rect x="36" y="84" width="10" height="12" fill={OUTLINE} />
      <rect x="54" y="84" width="10" height="12" fill={OUTLINE} />
    </svg>
  );
}

function CatBot() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M22 42 L26 10 L46 28 Z" fill="#ffb347" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M78 42 L74 10 L54 28 Z" fill="#ffb347" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
      <rect x="20" y="28" width="60" height="50" rx="14" fill="#ffb347" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="38" cy="50" r="6" fill="#5ff5ff" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="62" cy="50" r="6" fill="#5ff5ff" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="38" cy="50" r="2.5" fill={OUTLINE} />
      <circle cx="62" cy="50" r="2.5" fill={OUTLINE} />
      <path d="M46 62 L50 66 L54 62 Z" fill="#ff2e88" />
      <path
        d="M20 64 L6 60 M20 68 L6 70 M80 64 L94 60 M80 68 L94 70"
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect x="34" y="80" width="32" height="14" rx="3" fill="#c084fc" stroke={OUTLINE} strokeWidth="3" />
    </svg>
  );
}

function TinBot() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M50 22 l-5 -4 l10 -4 l-10 -4 l10 -4 l-5 -4"
        stroke="#ffe066"
        strokeWidth="2.5"
        fill="none"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="6" r="4" fill="#ff2e88" stroke={OUTLINE} strokeWidth="1.5" />
      <rect x="24" y="22" width="52" height="46" rx="10" fill="#e5e7eb" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="40" cy="40" r="7" fill="#ffffff" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="60" cy="40" r="7" fill="#ffffff" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="41" cy="41" r="2.5" fill={OUTLINE} />
      <circle cx="59" cy="41" r="2.5" fill={OUTLINE} />
      <circle cx="50" cy="58" r="5" fill={OUTLINE} />
      <rect x="30" y="72" width="40" height="20" rx="3" fill="#ff6ec7" stroke={OUTLINE} strokeWidth="3" />
    </svg>
  );
}

const ROBOTS = [
  { className: 'robot-box', Bot: BoxBot },
  { className: 'robot-dome', Bot: DomeBot },
  { className: 'robot-x', Bot: XBot },
  { className: 'robot-tall', Bot: TallBot },
  { className: 'robot-cat', Bot: CatBot },
  { className: 'robot-tin', Bot: TinBot },
];

export default function RetroBackdrop() {
  return (
    <div className="retro-backdrop" aria-hidden="true">
      <div className="retro-sun" />
      <div className="retro-grid" />
      {ROBOTS.map(({ className, Bot }) => (
        <div key={className} className={`robot ${className}`}>
          <Bot />
        </div>
      ))}
      <div className="retro-scanlines" />
    </div>
  );
}
