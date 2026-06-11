// components/Sidebar.jsx
// The persistent left-side navigation. Shows:
//   - Zenii logo
//   - Main nav links with active state
//   - Quick stats (tasks remaining, streak)
//   - User avatar + theme toggle at the bottom

import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTask } from '../context/TaskContext'

// ── Nav items config — easy to extend ─────────────────────────
const NAV_ITEMS = [
  {
    to:    '/dashboard',
    label: 'Dashboard',
    icon: (active) => (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <rect x="1" y="1" width="7" height="7" rx="2.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity="0.15"/>
        <rect x="10" y="1" width="7" height="7" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
        <rect x="1" y="10" width="7" height="7" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
        <rect x="10" y="10" width="7" height="7" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    ),
  },
  {
    to:    '/focus',
    label: 'Focus Mode',
    badge: 'timer',
    icon: (active) => (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <circle cx="9" cy="9" r="7.5" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M9 5.5V9.5L12 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    to:    '/kanban',
    label: 'Kanban',
    icon: () => (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <rect x="1" y="2" width="4.5" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
        <rect x="6.75" y="2" width="4.5" height="9" rx="2" stroke="currentColor" strokeWidth="1.5"/>
        <rect x="12.5" y="2" width="4.5" height="11" rx="2" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    ),
  },
  {
    to:    '/calendar',
    label: 'Calendar',
    icon: () => (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <rect x="1.5" y="3" width="15" height="13.5" rx="3" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M1.5 7.5h15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M5.5 1.5v3M12.5 1.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <circle cx="6" cy="11" r="1" fill="currentColor"/>
        <circle cx="9" cy="11" r="1" fill="currentColor"/>
        <circle cx="12" cy="11" r="1" fill="currentColor"/>
      </svg>
    ),
  },
  {
    to:    '/analytics',
    label: 'Analytics',
    icon: () => (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path d="M1.5 14.5L5.5 9.5L8.5 12L12 6.5L16.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M1.5 16.5h15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
]

// ── Framer Motion variants ─────────────────────────────────────
const sidebarVariants = {
  hidden:  { x: -20, opacity: 0 },
  visible: {
    x: 0, opacity: 1,
    transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] },
  },
}

const itemVariants = {
  hidden:  { x: -8, opacity: 0 },
  visible: i => ({
    x: 0, opacity: 1,
    transition: { delay: i * 0.06, duration: 0.3, ease: 'easeOut' },
  }),
}

export default function Sidebar() {
  const { tasks, setTheme, theme } = useTask()
  const location = useLocation()

  // Derived counts for the mini stats
  const remaining   = tasks.filter(t => t.status !== 'done').length
  const overdueCount = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done').length

  return (
    <motion.aside
      variants={sidebarVariants}
      initial="hidden"
      animate="visible"
      className="
        relative z-20 flex flex-col
        w-[220px] min-w-[220px] h-full
        border-r border-white/40 dark:border-dark-border
        bg-sand-50/50 dark:bg-dark-surface/60
        backdrop-blur-xl
        px-3 py-5
      "
    >
      {/* ── Logo ─────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-2.5 px-3 mb-8"
      >
        {/* Animated logo dot */}
        <motion.div
          animate={{ scale: [1, 1.3, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-sage to-sky-deep flex-shrink-0"
        />
        <span className="font-display text-xl font-bold text-ink dark:text-sand-100 tracking-tight">
          zenii
        </span>
      </motion.div>

      {/* ── Nav links ─────────────────────────────────────────── */}
      <nav className="flex flex-col gap-1 flex-1">
        {NAV_ITEMS.map((item, i) => (
          <motion.div key={item.to} custom={i} variants={itemVariants} initial="hidden" animate="visible">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`
                    flex-shrink-0 transition-colors duration-200
                    ${isActive ? 'text-ink dark:text-sand-100' : 'text-ink-light dark:text-ink-mid'}
                  `}>
                    {item.icon(isActive)}
                  </span>

                  <span>{item.label}</span>

                  {/* Overdue badge on Dashboard */}
                  {item.to === '/dashboard' && overdueCount > 0 && (
                    <span className="ml-auto text-[10px] font-bold bg-red-100 text-red-500 dark:bg-red-900/30 dark:text-red-400 rounded-full px-1.5 py-0.5 leading-none">
                      {overdueCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </motion.div>
        ))}

        {/* ── Divider ─────────────────────────────────────────── */}
        <div className="my-3 border-t border-sand-300/40 dark:border-dark-border" />

        {/* ── Quick stats ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="
            mx-1 p-3
            rounded-[14px]
            bg-white/40 dark:bg-dark-card/60
            border border-white/60 dark:border-dark-border
          "
        >
          <p className="text-[10px] font-semibold text-ink-light dark:text-ink-mid uppercase tracking-wider mb-2">
            Today's progress
          </p>
          {/* Progress bar */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-1.5 bg-sand-300/50 dark:bg-dark-border rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${tasks.length ? Math.round((tasks.filter(t=>t.status==='done').length / tasks.length) * 100) : 0}%` }}
                transition={{ delay: 0.7, duration: 0.8, ease: 'easeOut' }}
                className="h-full bg-sage rounded-full"
              />
            </div>
            <span className="text-[10px] text-ink-light tabular-nums">
              {tasks.length ? Math.round((tasks.filter(t=>t.status==='done').length / tasks.length) * 100) : 0}%
            </span>
          </div>
          <p className="text-[11px] text-ink-mid dark:text-sand-300">
            <span className="font-semibold text-ink dark:text-sand-100">{remaining}</span> tasks remaining
          </p>
        </motion.div>
      </nav>

      {/* ── Bottom: theme toggle + avatar ────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="flex items-center gap-2 px-1 pt-3 border-t border-sand-300/40 dark:border-dark-border"
      >
        {/* Avatar placeholder */}
        <div className="
          w-8 h-8 rounded-full flex-shrink-0
          bg-gradient-to-br from-blush to-blush-deep
          flex items-center justify-center
          text-white text-xs font-bold
        ">
          Z
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-ink dark:text-sand-100 truncate">You</p>
          <p className="text-[10px] text-ink-light truncate">free plan</p>
        </div>

        {/* Theme toggle button */}
        <button
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="
            w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0
            bg-white/60 dark:bg-dark-hover
            border border-sand-300/40 dark:border-dark-border
            text-ink-light dark:text-sand-300
            hover:text-ink dark:hover:text-sand-100
            transition-colors duration-200
          "
          title="Toggle theme"
        >
          {theme === 'light' ? (
            // Moon icon
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
              <path d="M12.5 9.5A6 6 0 0 1 4.5 1.5a6 6 0 1 0 8 8z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          ) : (
            // Sun icon
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="2.5" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13M2.93 2.93l1.06 1.06M9.01 9.01l1.06 1.06M11.07 2.93l-1.06 1.06M4.99 9.01L3.93 10.07" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          )}
        </button>
      </motion.div>
    </motion.aside>
  )
}
