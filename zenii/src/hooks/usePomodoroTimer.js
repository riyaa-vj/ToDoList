// hooks/usePomodoroTimer.js
// ─────────────────────────────────────────────────────────────────────────────
// A self-contained Pomodoro timer hook.
// Handles: work ↔ break cycling, tick, pause/resume, skip, reset, completion.
//
// Usage:
//   const timer = usePomodoroTimer({ onSessionComplete })
//   timer.timeLeft   → seconds remaining
//   timer.phase      → 'work' | 'shortBreak' | 'longBreak'
//   timer.isRunning  → boolean
//   timer.start()    → begin / resume
//   timer.pause()    → freeze
//   timer.reset()    → go back to full work period
//   timer.skip()     → jump to next phase immediately
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, useCallback } from 'react'

// ── Durations in seconds ──────────────────────────────────────
export const DURATIONS = {
  work:       25 * 60,   // 25 minutes
  shortBreak:  5 * 60,   //  5 minutes
  longBreak:  15 * 60,   // 15 minutes
}

// After 4 work sessions → long break
const LONG_BREAK_INTERVAL = 4

export default function usePomodoroTimer({ onSessionComplete } = {}) {
  // ── Core state ────────────────────────────────────────────────
  const [phase, setPhase]         = useState('work')        // current phase
  const [timeLeft, setTimeLeft]   = useState(DURATIONS.work) // seconds left
  const [isRunning, setIsRunning] = useState(false)
  const [sessionCount, setSessionCount] = useState(0)        // completed work sessions
  const [totalFocusTime, setTotalFocusTime] = useState(0)    // seconds accumulated this session

  // ── Refs for values used inside the interval ──────────────────
  // We use refs so the interval callback always has fresh values
  // without needing to recreate the interval on every render.
  const phaseRef        = useRef(phase)
  const timeLeftRef     = useRef(timeLeft)
  const sessionCountRef = useRef(sessionCount)
  const intervalRef     = useRef(null)

  phaseRef.current        = phase
  timeLeftRef.current     = timeLeft
  sessionCountRef.current = sessionCount

  // ── Advance to next phase when time runs out ──────────────────
  const advance = useCallback(() => {
    const currentPhase    = phaseRef.current
    const currentSessions = sessionCountRef.current

    if (currentPhase === 'work') {
      // Completed a work session
      const newCount = currentSessions + 1
      setSessionCount(newCount)
      sessionCountRef.current = newCount

      // Fire the callback so App can log the session
      if (onSessionComplete) onSessionComplete(DURATIONS.work)

      // Every 4th session → long break
      const nextPhase = newCount % LONG_BREAK_INTERVAL === 0 ? 'longBreak' : 'shortBreak'
      setPhase(nextPhase)
      setTimeLeft(DURATIONS[nextPhase])

      // Play a subtle audio cue (uses the Web Audio API — no external file needed)
      playChime(880, 0.15)
    } else {
      // Break finished → back to work
      setPhase('work')
      setTimeLeft(DURATIONS.work)
      playChime(660, 0.12)
    }

    // Pause — user decides when to start next phase
    setIsRunning(false)
  }, [onSessionComplete])

  // ── Tick effect — runs the countdown ─────────────────────────
  useEffect(() => {
    if (!isRunning) {
      clearInterval(intervalRef.current)
      return
    }

    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current)
          // Use setTimeout so state updates don't collide
          setTimeout(advance, 0)
          return 0
        }
        // Accumulate focus time only during work phase
        if (phaseRef.current === 'work') {
          setTotalFocusTime(t => t + 1)
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(intervalRef.current)
  }, [isRunning, advance])

  // ── Public actions ────────────────────────────────────────────
  const start = useCallback(() => setIsRunning(true),  [])
  const pause = useCallback(() => setIsRunning(false), [])

  const reset = useCallback(() => {
    setIsRunning(false)
    setPhase('work')
    setTimeLeft(DURATIONS.work)
  }, [])

  const skip = useCallback(() => {
    setIsRunning(false)
    advance()
  }, [advance])

  // ── Helpers ───────────────────────────────────────────────────
  // Progress as 0–1 fraction (for the SVG ring)
  const progress = 1 - timeLeft / DURATIONS[phase]

  // Human-readable MM:SS
  const formatted = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`

  return {
    phase, timeLeft, formatted, isRunning,
    sessionCount, totalFocusTime, progress,
    start, pause, reset, skip,
  }
}

// ── Soft chime using Web Audio API ───────────────────────────
// Creates a pleasant bell-like tone without any audio file.
function playChime(frequency = 880, volume = 0.12) {
  try {
    const ctx  = new (window.AudioContext || window.webkitAudioContext)()
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.type      = 'sine'
    osc.frequency.setValueAtTime(frequency, ctx.currentTime)

    gain.gain.setValueAtTime(volume, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)

    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 1.2)
  } catch {
    // Silently fail if audio isn't available
  }
}