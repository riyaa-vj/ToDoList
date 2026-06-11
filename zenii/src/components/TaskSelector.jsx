// components/TaskSelector.jsx
// ─────────────────────────────────────────────────────────────────────────────
// A compact dropdown that lets the user pick which task to focus on.
// Shows only incomplete tasks, sorted by priority then due date.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTask } from '../context/TaskContext'

const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 }

const PRIORITY_DOT = {
  high:   'bg-red-400',
  medium: 'bg-amber-400',
  low:    'bg-sage',
}

export default function TaskSelector({ selectedId, onChange }) {
  const { tasks }       = useTask()
  const [open, setOpen] = useState(false)
  const ref             = useRef(null)

  // Only show tasks that aren't done
  const available = [...tasks]
    .filter(t => t.status !== 'done')
    .sort((a, b) => PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority])

  const selected = tasks.find(t => t.id === selectedId) || null

  // Close on outside click
  useEffect(() => {
    const handler = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative w-full max-w-sm">

      {/* ── Trigger button ──────────────────────────────────────── */}
      <button
        onClick={() => setOpen(o => !o)}
        className="
          w-full flex items-center gap-3 px-4 py-3
          rounded-[16px]
          bg-white/20 dark:bg-white/5
          border border-white/30 dark:border-white/10
          backdrop-blur-sm
          text-left
          transition-all duration-200
          hover:bg-white/30 dark:hover:bg-white/10
        "
      >
        {selected ? (
          <>
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${PRIORITY_DOT[selected.priority]}`} />
            <span className="flex-1 text-sm font-medium font-body text-white dark:text-sand-100 truncate">
              {selected.title}
            </span>
          </>
        ) : (
          <span className="flex-1 text-sm font-body text-white/60 italic">
            Choose a task to focus on…
          </span>
        )}
        <motion.svg
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          width="14" height="14" viewBox="0 0 14 14" fill="none"
          className="flex-shrink-0 text-white/60"
        >
          <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </motion.svg>
      </button>

      {/* ── Dropdown list ───────────────────────────────────────── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="
              absolute top-full left-0 right-0 mt-2 z-50
              bg-sand-50/95 dark:bg-dark-card/95
              backdrop-blur-xl
              border border-white/60 dark:border-dark-border
              rounded-[16px]
              shadow-card-lg
              overflow-hidden
              max-h-64 overflow-y-auto
            "
          >
            {available.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-ink-light dark:text-ink-mid font-body">
                No pending tasks — you're all caught up! 🎉
              </div>
            ) : (
              <div className="p-1.5">
                {available.map(task => (
                  <button
                    key={task.id}
                    onClick={() => { onChange(task.id); setOpen(false) }}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-[12px]
                      text-left transition-colors duration-150
                      ${task.id === selectedId
                        ? 'bg-sage-light/50 dark:bg-sage-deep/20'
                        : 'hover:bg-sand-200/50 dark:hover:bg-dark-hover'
                      }
                    `}
                  >
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${PRIORITY_DOT[task.priority]}`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium font-body truncate
                        ${task.id === selectedId
                          ? 'text-sage-darker dark:text-sage-light'
                          : 'text-ink dark:text-sand-100'
                        }
                      `}>
                        {task.title}
                      </p>
                      {task.subtasks.length > 0 && (
                        <p className="text-[10px] text-ink-light dark:text-ink-mid mt-0.5">
                          {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length} subtasks
                        </p>
                      )}
                    </div>
                    {task.id === selectedId && (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-sage-deep flex-shrink-0">
                        <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
