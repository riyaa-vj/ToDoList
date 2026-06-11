// components/PomodoroRing.jsx
// ─────────────────────────────────────────────────────────────────────────────
// The centrepiece SVG ring that visualises timer progress.
// Uses a stroked SVG circle + stroke-dashoffset animation — no canvas needed.
//
// Props:
//   progress   0–1 float
//   phase      'work' | 'shortBreak' | 'longBreak'
//   isRunning  boolean
//   children   content rendered in the centre (time, controls)
// ─────────────────────────────────────────────────────────────────────────────

import { motion } from 'framer-motion'

// Ring dimensions
const SIZE   = 280          // SVG viewBox size
const STROKE = 6            // track thickness
const R      = (SIZE / 2) - (STROKE * 2)  // radius
const CIRC   = 2 * Math.PI * R             // full circumference

// Phase colour themes
const PHASE_THEME = {
  work: {
    track:    'rgba(143,175,150,0.15)',
    ring:     'url(#ringWork)',
    glow:     'rgba(94,139,106,0.35)',
    label:    'Focus',
    labelClr: '#5E8B6A',
  },
  shortBreak: {
    track:    'rgba(168,196,212,0.15)',
    ring:     'url(#ringBreak)',
    glow:     'rgba(106,158,184,0.35)',
    label:    'Short break',
    labelClr: '#3D7A9A',
  },
  longBreak: {
    track:    'rgba(232,180,162,0.15)',
    ring:     'url(#ringLong)',
    glow:     'rgba(192,112,96,0.30)',
    label:    'Long break',
    labelClr: '#C07060',
  },
}

export default function PomodoroRing({ progress, phase, isRunning, children }) {
  const theme  = PHASE_THEME[phase] || PHASE_THEME.work
  // stroke-dashoffset: 0 = full circle, CIRC = empty
  const offset = CIRC * (1 - progress)

  return (
    <div className="relative flex items-center justify-center" style={{ width: SIZE, height: SIZE }}>

      {/* ── Outer ambient glow (pulses when running) ─── */}
      <motion.div
        animate={isRunning
          ? { opacity: [0.5, 0.9, 0.5], scale: [1, 1.06, 1] }
          : { opacity: 0.3, scale: 1 }
        }
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${theme.glow} 0%, transparent 68%)`,
        }}
      />

      {/* ── SVG Ring ─────────────────────────────────── */}
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0 -rotate-90" // start from top
        style={{ transform: 'rotate(-90deg)' }}
      >
        <defs>
          {/* Work gradient: sage green */}
          <linearGradient id="ringWork" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#8FAF96"/>
            <stop offset="100%" stopColor="#3D6B4A"/>
          </linearGradient>

          {/* Break gradient: sky blue */}
          <linearGradient id="ringBreak" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#A8C4D4"/>
            <stop offset="100%" stopColor="#3D7A9A"/>
          </linearGradient>

          {/* Long break gradient: blush */}
          <linearGradient id="ringLong" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#E8B4A2"/>
            <stop offset="100%" stopColor="#C07060"/>
          </linearGradient>

          {/* Subtle drop shadow filter */}
          <filter id="ringGlow">
            <feGaussianBlur stdDeviation="3" result="blur"/>
            <feComposite in="SourceGraphic" in2="blur" operator="over"/>
          </filter>
        </defs>

        {/* Track circle (background) */}
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none"
          stroke={theme.track}
          strokeWidth={STROKE}
        />

        {/* Progress arc */}
        <motion.circle
          cx={SIZE / 2} cy={SIZE / 2} r={R}
          fill="none"
          stroke={theme.ring}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          filter="url(#ringGlow)"
        />

        {/* Dot at the progress tip */}
        {progress > 0.01 && progress < 0.99 && (
          <motion.circle
            cx={SIZE / 2 + R * Math.sin(2 * Math.PI * progress)}
            cy={SIZE / 2 - R * Math.cos(2 * Math.PI * progress)}
            r={STROKE - 1}
            fill="white"
            opacity={0.9}
            animate={{ opacity: isRunning ? [0.7, 1, 0.7] : 0.9 }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
      </svg>

      {/* ── Centre content (time + controls) ───────── */}
      <div className="relative z-10 flex flex-col items-center gap-1">
        {children}
      </div>

    </div>
  )
}
