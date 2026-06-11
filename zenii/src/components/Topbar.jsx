// components/Topbar.jsx
// The top horizontal bar. Shows:
//   - Dynamic greeting (Good morning / afternoon / evening)
//   - Real-time debounced search
//   - Add new task button

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useTask } from '../context/TaskContext'

// ── Greeting based on time of day ─────────────────────────────
function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

// ── Greeting emoji based on time ──────────────────────────────
function getEmoji() {
  const h = new Date().getHours()
  if (h < 12) return '☀️'
  if (h < 17) return '🌤️'
  return '🌙'
}

export default function Topbar({ onAddTask }) {
  const { setFilter, filter, completedToday, overdueTasks } = useTask()
  const [searchValue, setSearchValue] = useState(filter.search)
  const debounceRef = useRef(null)

  // Debounce search: wait 300ms after user stops typing before filtering
  // This avoids re-rendering on every single keystroke
  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setFilter({ search: searchValue })
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [searchValue, setFilter])

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  return (
    <motion.header
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="
        relative z-10 flex items-center justify-between
        px-6 py-4
        border-b border-white/40 dark:border-dark-border
        bg-sand-50/40 dark:bg-dark-surface/40
        backdrop-blur-md
      "
    >
      {/* ── Left: greeting ──────────────────────────────────── */}
      <div>
        <h2 className="
          font-display text-xl font-bold leading-tight
          text-ink dark:text-sand-100
        ">
          {getGreeting()} {getEmoji()}
        </h2>
        <div className="flex items-center gap-2 mt-0.5">
          <p className="text-xs text-ink-light dark:text-ink-mid font-body">
            {today}
          </p>
          {completedToday.length > 0 && (
            <span className="
              text-[10px] font-semibold px-2 py-0.5 rounded-pill
              bg-sage-light/60 text-sage-darker
              dark:bg-sage-deep/20 dark:text-sage-light
            ">
              {completedToday.length} done today ✓
            </span>
          )}
          {overdueTasks.length > 0 && (
            <span className="
              text-[10px] font-semibold px-2 py-0.5 rounded-pill
              bg-red-50 text-red-500
              dark:bg-red-900/20 dark:text-red-400
            ">
              {overdueTasks.length} overdue
            </span>
          )}
        </div>
      </div>

      {/* ── Right: search + add button ───────────────────────── */}
      <div className="flex items-center gap-3">

        {/* Search field */}
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-light dark:text-ink-mid"
            width="14" height="14" viewBox="0 0 14 14" fill="none"
          >
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M9.5 9.5L12.5 12.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="Search tasks…"
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            className="
              input-field pl-8 pr-4 py-2 w-52 text-xs
              rounded-pill
            "
          />
          {/* Clear search button */}
          {searchValue && (
            <button
              onClick={() => { setSearchValue(''); setFilter({ search: '' }) }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-light hover:text-ink transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          )}
        </div>

        {/* Add Task button — fires a custom event that Dashboard listens for */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => window.dispatchEvent(new CustomEvent('zenii:open-add-task'))}
          className="btn-primary text-xs px-4 py-2"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          New task
        </motion.button>

      </div>
    </motion.header>
  )
}
