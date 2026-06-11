// pages/FocusMode.jsx
// ─────────────────────────────────────────────────────────────────────────────
// Zenii's most distinctive feature: a full-screen, distraction-free
// environment for deep work.
//
// Layout (top → bottom):
//   1. Minimal top bar — exit + current phase label
//   2. Task selector — choose what to work on
//   3. Pomodoro ring — animated timer with controls
//   4. Subtask checklist — if the selected task has subtasks
//   5. Session log — today's completed sessions
//   6. Session dots — visual record of the session cycle
//
// Design intent:
//   Deep, dark, immersive. The rest of the app is warm/sandy —
//   Focus Mode switches to an almost-black canvas with green/teal
//   accent glows that pulse with the timer. Nothing competes for
//   attention. Only the task and the clock exist.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useTask } from '../context/TaskContext'
import usePomodoroTimer, { DURATIONS } from '../hooks/usePomodoroTimer'
import PomodoroRing from '../components/PomodoroRing'
import TaskSelector from '../components/TaskSelector'
import SessionLog from '../components/SessionLog'

// ── Phase label & colour map ───────────────────────────────────
const PHASE_META = {
  work:       { label: 'Focus',        accent: '#8FAF96', accentGlow: 'rgba(94,139,106,0.4)'  },
  shortBreak: { label: 'Short Break',  accent: '#A8C4D4', accentGlow: 'rgba(106,158,184,0.4)' },
  longBreak:  { label: 'Long Break',   accent: '#E8B4A2', accentGlow: 'rgba(192,112,96,0.3)'  },
}

// ── Session cycle dots (work ● break ○ × 4) ───────────────────
function SessionDots({ sessionCount }) {
  // Show the current 4-session cycle
  const position = sessionCount % 4
  return (
    <div className="flex items-center gap-2">
      {[0, 1, 2, 3].map(i => (
        <motion.div
          key={i}
          animate={{
            scale:   i < position ? 1 : i === position ? [1, 1.3, 1] : 1,
            opacity: i < position ? 1 : 0.3,
          }}
          transition={{ duration: 0.4, repeat: i === position ? Infinity : 0, repeatDelay: 1.5 }}
          className={`
            rounded-full transition-colors duration-500
            ${i < position
              ? 'w-2.5 h-2.5 bg-sage'
              : i === position
                ? 'w-2 h-2 bg-white/40'
                : 'w-1.5 h-1.5 bg-white/15'
            }
          `}
        />
      ))}
      <span className="text-[11px] font-body text-white/30 ml-1">
        {sessionCount} done
      </span>
    </div>
  )
}

// ── Subtask mini-list inside Focus Mode ───────────────────────
function SubtaskChecklist({ task }) {
  const { toggleSubtask } = useTask()
  if (!task || task.subtasks.length === 0) return null

  const done = task.subtasks.filter(s => s.completed).length

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="w-full max-w-sm"
    >
      {/* Section header */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-semibold font-body text-white/40 uppercase tracking-wider">
          Subtasks
        </p>
        <span className="text-[11px] font-body text-white/40">
          {done}/{task.subtasks.length}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 bg-white/10 rounded-full mb-3 overflow-hidden">
        <motion.div
          animate={{ width: `${task.subtasks.length ? (done / task.subtasks.length) * 100 : 0}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="h-full bg-sage rounded-full"
        />
      </div>

      {/* Subtask rows */}
      <div className="space-y-2">
        {task.subtasks.map(s => (
          <motion.button
            key={s.id}
            onClick={() => toggleSubtask(task.id, s.id)}
            whileTap={{ scale: 0.98 }}
            className="
              w-full flex items-center gap-3 px-3 py-2.5
              rounded-[12px] text-left
              bg-white/5 hover:bg-white/10
              border border-white/8 hover:border-white/15
              transition-all duration-150
            "
          >
            {/* Checkbox circle */}
            <div className={`
              w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center
              transition-all duration-200
              ${s.completed
                ? 'bg-sage border-sage'
                : 'border-white/25 hover:border-sage/70'
              }
            `}>
              {s.completed && (
                <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                  <path d="M1 3.5l2 2 5-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </div>
            <span className={`text-sm font-body flex-1 text-left ${
              s.completed ? 'line-through text-white/30' : 'text-white/75'
            }`}>
              {s.title}
            </span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}

// ── Main page ─────────────────────────────────────────────────
export default function FocusMode() {
  const navigate = useNavigate()
  const { tasks, logSession, toggleStatus } = useTask()

  // Which task is being focused on
  const [selectedTaskId, setSelectedTaskId] = useState(() => {
    // Pre-select first high-priority incomplete task
    const pinned = tasks.find(t => t.pinned && t.status !== 'done')
    const high   = tasks.find(t => t.priority === 'high' && t.status !== 'done')
    return pinned?.id || high?.id || tasks.find(t => t.status !== 'done')?.id || null
  })

  const selectedTask = tasks.find(t => t.id === selectedTaskId) || null

  // Log session when a work period completes
  const handleSessionComplete = useCallback((duration) => {
    logSession({
      taskId:      selectedTaskId,
      duration,    // seconds (always 25 * 60 = 1500)
      completedAt: new Date().toISOString(),
    })
  }, [selectedTaskId, logSession])

  const timer = usePomodoroTimer({ onSessionComplete: handleSessionComplete })
  const meta  = PHASE_META[timer.phase]

  // Update page title with timer so you can see it in browser tab
  useEffect(() => {
    document.title = timer.isRunning
      ? `${timer.formatted} — ${meta.label} · Zenii`
      : 'Focus Mode · Zenii'
    return () => { document.title = 'Zenii' }
  }, [timer.formatted, timer.isRunning, meta.label])

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.code === 'Space') {
        e.preventDefault()
        timer.isRunning ? timer.pause() : timer.start()
      }
      if (e.code === 'KeyR') timer.reset()
      if (e.code === 'KeyS') timer.skip()
      if (e.code === 'Escape') navigate('/dashboard')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [timer, navigate])

  // Mark task done handler
  function handleMarkDone() {
    if (!selectedTask) return
    toggleStatus(selectedTask.id) // cycles to 'done'
    timer.pause()
  }

  return (
    // ── Full-screen dark overlay — takes over the whole viewport ──
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="
        fixed inset-0 z-50
        flex flex-col items-center
        overflow-y-auto
      "
      style={{
        background: `
          radial-gradient(ellipse 70% 50% at 30% 30%, ${meta.accentGlow} 0%, transparent 60%),
          radial-gradient(ellipse 50% 60% at 75% 70%, rgba(42,36,32,0.6) 0%, transparent 65%),
          linear-gradient(160deg, #14120F 0%, #1A1714 45%, #1E1B17 100%)
        `,
        transition: 'background 1.2s ease',
      }}
    >
      {/* ── Subtle noise texture overlay ───────────────────── */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '128px',
        }}
      />

      {/* ── Top bar ─────────────────────────────────────────── */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="w-full flex items-center justify-between px-6 py-5 flex-shrink-0"
      >
        {/* Logo */}
        <span className="font-display text-lg font-bold text-white/40 tracking-tight">
          zenii
        </span>

        {/* Phase badge */}
        <AnimatePresence mode="wait">
          <motion.div
            key={timer.phase}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.25 }}
            className="
              flex items-center gap-2 px-4 py-1.5 rounded-pill
              border border-white/10 bg-white/5
            "
          >
            <motion.span
              animate={{ opacity: timer.isRunning ? [1, 0.4, 1] : 1 }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: meta.accent }}
            />
            <span className="text-xs font-semibold font-body text-white/60">
              {meta.label}
            </span>
          </motion.div>
        </AnimatePresence>

        {/* Exit button */}
        <button
          onClick={() => navigate('/dashboard')}
          className="
            flex items-center gap-2 px-3 py-1.5 rounded-pill
            text-white/30 hover:text-white/70
            border border-white/10 hover:border-white/25
            text-xs font-medium font-body
            transition-all duration-200
          "
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          Exit  <span className="opacity-50 hidden sm:inline">Esc</span>
        </button>
      </motion.header>

      {/* ── Main content ────────────────────────────────────── */}
      <main className="
        flex-1 flex flex-col items-center justify-center
        w-full max-w-md px-6 gap-10 py-4
      ">

        {/* Task selector */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="w-full"
        >
          <p className="text-[11px] font-semibold font-body text-white/30 uppercase tracking-wider text-center mb-3">
            Now focusing on
          </p>
          <TaskSelector selectedId={selectedTaskId} onChange={setSelectedTaskId} />
        </motion.div>

        {/* Pomodoro ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, type: 'spring', stiffness: 200, damping: 20 }}
        >
          <PomodoroRing
            progress={timer.progress}
            phase={timer.phase}
            isRunning={timer.isRunning}
          >
            {/* Time display */}
            <motion.p
              key={timer.phase}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="font-display font-bold text-white leading-none"
              style={{ fontSize: '4rem', letterSpacing: '-0.04em' }}
            >
              {timer.formatted}
            </motion.p>

            {/* Phase sub-label */}
            <p className="text-xs font-body text-white/40 mt-1">
              {timer.phase === 'work'
                ? `Session ${(timer.sessionCount % 4) + 1} of 4`
                : timer.phase === 'shortBreak' ? '5 min break' : '15 min break'
              }
            </p>

            {/* Main play/pause control */}
            <motion.button
              onClick={() => timer.isRunning ? timer.pause() : timer.start()}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.93 }}
              className="
                mt-4 w-14 h-14 rounded-full
                flex items-center justify-center
                transition-all duration-300
              "
              style={{
                background: timer.isRunning
                  ? 'rgba(255,255,255,0.12)'
                  : meta.accent,
                boxShadow: timer.isRunning
                  ? 'none'
                  : `0 0 32px ${meta.accentGlow}, 0 4px 16px rgba(0,0,0,0.3)`,
              }}
            >
              {timer.isRunning ? (
                // Pause icon
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <rect x="4" y="3" width="3.5" height="12" rx="1.5" fill="white"/>
                  <rect x="10.5" y="3" width="3.5" height="12" rx="1.5" fill="white"/>
                </svg>
              ) : (
                // Play icon
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M5 3.5l10 5.5-10 5.5V3.5z" fill="white"/>
                </svg>
              )}
            </motion.button>
          </PomodoroRing>
        </motion.div>

        {/* Secondary controls row */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex items-center gap-3"
        >
          {/* Reset */}
          <button
            onClick={timer.reset}
            className="
              flex items-center gap-1.5 px-3 py-2 rounded-pill
              bg-white/5 hover:bg-white/10 border border-white/8
              text-white/40 hover:text-white/70
              text-xs font-body font-medium
              transition-all duration-200
            "
            title="Reset (R)"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M1.5 6A4.5 4.5 0 1 0 3 3M1.5 1v2.5H4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Reset
          </button>

          {/* Session dots */}
          <SessionDots sessionCount={timer.sessionCount} />

          {/* Skip */}
          <button
            onClick={timer.skip}
            className="
              flex items-center gap-1.5 px-3 py-2 rounded-pill
              bg-white/5 hover:bg-white/10 border border-white/8
              text-white/40 hover:text-white/70
              text-xs font-body font-medium
              transition-all duration-200
            "
            title="Skip (S)"
          >
            Skip
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 3l6 3-6 3V3zM10 3v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </motion.div>

        {/* Mark task done button (only in work phase with a selected task) */}
        <AnimatePresence>
          {selectedTask && timer.phase === 'work' && selectedTask.status !== 'done' && (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              onClick={handleMarkDone}
              className="
                flex items-center gap-2 px-4 py-2.5
                rounded-pill
                bg-white/5 hover:bg-sage/20
                border border-white/10 hover:border-sage/40
                text-white/40 hover:text-sage-light
                text-sm font-body font-medium
                transition-all duration-250
              "
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.4"/>
                <path d="M4 7l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Mark task complete
            </motion.button>
          )}
        </AnimatePresence>

        {/* Subtask checklist */}
        <AnimatePresence mode="wait">
          {selectedTask && (
            <SubtaskChecklist key={selectedTask.id} task={selectedTask} />
          )}
        </AnimatePresence>

      </main>

      {/* ── Bottom session log ──────────────────────────────── */}
      <motion.footer
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="
          w-full max-w-md px-6 pb-8 flex-shrink-0
          border-t border-white/8 pt-5 mt-2
        "
      >
        <SessionLog />
      </motion.footer>

      {/* ── Keyboard shortcuts hint ─────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="
          fixed bottom-4 right-4
          flex items-center gap-3
          text-[10px] font-body text-white/20
        "
      >
        <span><kbd className="font-mono bg-white/5 px-1.5 py-0.5 rounded">Space</kbd> play/pause</span>
        <span><kbd className="font-mono bg-white/5 px-1.5 py-0.5 rounded">R</kbd> reset</span>
        <span><kbd className="font-mono bg-white/5 px-1.5 py-0.5 rounded">S</kbd> skip</span>
      </motion.div>

    </motion.div>
  )
}
