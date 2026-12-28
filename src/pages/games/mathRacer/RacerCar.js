import React from 'react';

/** The cars in the garage. The colour is what is stored and sent to the others. */
export const CARS = [
  { color: '#ef4444', emoji: '🏎️', key: 'formula' },
  { color: '#a855f7', emoji: '🏎️⚡️', key: 'cyber' },
  { color: '#f59e0b', emoji: '🚜', key: 'monster' },
  { color: '#06b6d4', emoji: '🚀', key: 'rocket' },
  { color: '#eab308', emoji: '👑', key: 'golden' },
];

function MonsterTruck({ color }) {
  return (
    <g>
      <rect
        x="25"
        y="10"
        width="75"
        height="18"
        rx="6"
        fill={color}
        stroke="#78350f"
        strokeWidth="2"
      />
      <rect x="45" y="4" width="35" height="12" rx="4" fill="#38bdf8" opacity="0.8" />
      <circle cx="35" cy="32" r="13" fill="#1e293b" stroke="#f59e0b" strokeWidth="3" />
      <circle cx="95" cy="32" r="13" fill="#1e293b" stroke="#f59e0b" strokeWidth="3" />
      <circle cx="35" cy="32" r="4" fill="#ffffff" />
      <circle cx="95" cy="32" r="4" fill="#ffffff" />
    </g>
  );
}

function Rocket({ color }) {
  return (
    <g>
      <path d="M 15,16 L 110,22 L 125,25 L 110,28 L 15,34 Z" fill={color} />
      <path d="M 50,14 L 85,20 L 50,26 Z" fill="#0284c7" />
      <circle cx="10" cy="25" r="7" fill="#ef4444" />
      <circle cx="95" cy="30" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      <circle cx="35" cy="30" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
    </g>
  );
}

function GoldenKart() {
  return (
    <g>
      <path d="M 20,25 L 105,25 L 110,28 L 20,28 Z" fill="#78350f" />
      <path
        d="M 25,22 L 50,12 L 80,12 L 100,22 Z"
        fill="#f59e0b"
        stroke="#fef08a"
        strokeWidth="2"
      />
      <text x="60" y="20" fontSize="10" textAnchor="middle">
        👑
      </text>
      <circle cx="95" cy="28" r="11" fill="#1e293b" stroke="#eab308" strokeWidth="2" />
      <circle cx="35" cy="28" r="13" fill="#1e293b" stroke="#eab308" strokeWidth="2" />
    </g>
  );
}

function FormulaCar({ color, isCyber }) {
  return (
    <g>
      <path d="M 105,28 L 125,28 L 125,24 L 105,24 Z" fill="#1e293b" />
      <path d="M 115,24 L 115,20 L 100,20 L 100,24 Z" fill={color} />
      <path d="M 20,25 L 105,25 L 110,28 L 20,28 Z" fill="#334155" />
      <path d="M 25,25 L 45,14 L 75,14 L 95,25 Z" fill={color} />
      <path d="M 10,12 L 30,12 L 30,22 L 10,22 Z" fill={color} />
      <path d="M 50,14 C 50,8 70,8 70,14 Z" fill={isCyber ? '#0284c7' : '#0f172a'} />
      <circle cx="62" cy="10" r="5" fill={isCyber ? '#a855f7' : '#facc15'} />
      <circle cx="95" cy="28" r="11" fill="#0f172a" stroke={color} strokeWidth="2" />
      <circle cx="35" cy="28" r="13" fill="#0f172a" stroke={color} strokeWidth="2" />
    </g>
  );
}

const BODIES = { '#f59e0b': MonsterTruck, '#06b6d4': Rocket, '#eab308': GoldenKart };
const FLAMES = { '#a855f7': '#c084fc', '#06b6d4': '#38bdf8' };

/** One car, seen from the side, with the name above it. */
function RacerCar({ color = '#ef4444', name = '', isBoosting = false }) {
  const Body = BODIES[color] || FormulaCar;
  return (
    <div className="car-wrapper">
      <div className="car-label">{name}</div>
      <svg viewBox="0 0 130 44" width="115" height="38" aria-hidden="true">
        <path
          className={`boost-flame ${isBoosting ? 'active' : ''}`}
          d="M 15,25 Q -8,15 2,25 Q -12,35 15,25 Z"
          fill={FLAMES[color] || '#f97316'}
          style={{
            opacity: isBoosting ? 1 : 0,
            transition: 'opacity 0.2s',
            transformOrigin: '20px 25px',
          }}
        />
        <Body color={color} isCyber={color === '#a855f7'} />
      </svg>
    </div>
  );
}

export default RacerCar;
