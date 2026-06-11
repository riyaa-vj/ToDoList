// pages/Dashboard.jsx
// The main hub of Zenii. Shows:
//   - Pinned / important tasks at the top
//   - Filter bar (status, priority, sort)
//   - Full filtered task list
//   - Empty state when no tasks match
//   - Add Task modal trigger

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTask } from '../context/TaskContext'
import TaskCard from '../components/TaskCard'
import TaskModal from '../components/TaskModal'

// ── Filter bar config ──────────────────────────────────────────
const STATUS_OPTS   = ['all', 'todo', 'inprogress', 'done']
const PRIORITY_OPTS = ['all', 'high', 'medium', 'low']
const SORT_OPTS     = [
  { value: 'createdAt', label: 'Newest' },
  { value: 'dueDate',   label: 'Due date' },
  { value: 'priority',  label: 'Priority' },
]

// ── Stagger animation for card list ───────────────────────────
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
}

// ── Empty state illustration ───────────────────────────────────
function EmptyState({ filtered }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 gap-4"
    >
      {/* Simple SVG illustration */}
      <svg width="80" height="80" viewBox="0 0 80 80" fill="none" className="opacity-30">
        <rect x="12" y="20" width="56" height="44" rx="8" stroke="currentColor" strokeWidth="2" className="text-ink-mid"/>
        <path d="M24 36h32M24 46h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-ink-mid"/>
        <circle cx="60" cy="22" r="10" fill="currentColor" className="text-sage-light dark:text-sage-deep" opacity="0.5"/>
        <path d="M56 22h8M60 18v8" stroke="white" strokeWidth="2" strokeLinecap="round"/>
      </svg>
      <div className="text-center">
        <p className="font-display text-xl text-ink dark:text-sand-200 mb-1">
          {filtered ? 'No matching tasks' : 'All clear!'}
        </p>
        <p className="text-sm text-ink-light dark:text-ink-mid font-body">
          {filtered
            ? 'Try adjusting your filters or search query.'
            : 'Add your first task above to get started.'}
        </p>
      </div>
      {!filtered && (
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('zenii:open-add-task'))}
          className="btn-primary mt-2"
        >
          Add first task
        </button>
      )}
    </motion.div>
  )
}

export default function Dashboard() {
  const { filteredTasks, pinnedTasks, overdueTasks, filter, setFilter, resetFilter, allTags } = useTask()

  // Modal state: null = closed, {} = add mode, task = edit mode
  const [modalTask, setModalTask] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Listen for the "New task" button in Topbar (uses a custom DOM event)
  useEffect(() => {
    const handler = () => { setModalTask(null); setIsModalOpen(true) }
    window.addEventListener('zenii:open-add-task', handler)
    return () => window.removeEventListener('zenii:open-add-task', handler)
  }, [])

  // Determine if filters are active (so we can show a reset button)
  const filtersActive =
    filter.status !== 'all' ||
    filter.priority !== 'all' ||
    filter.tag !== '' ||
    filter.search !== ''

  // Separate pinned from the main list to avoid duplication
  const mainTasks = filteredTasks.filter(t => !t.pinned || t.status === 'done')

  return (
    <>
      {/* ── Page header ─────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mb-6"
      >
        <h1 className="font-display text-3xl font-bold text-ink dark:text-sand-100 leading-tight">
          My Tasks
        </h1>
        <p className="text-sm text-ink-light dark:text-ink-mid mt-1 font-body">
          {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''} · {filteredTasks.filter(t => t.status === 'done').length} completed
        </p>
      </motion.div>

      {/* ── Filter bar ───────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="flex items-center gap-2 mb-6 flex-wrap"
      >

        {/* Status filter */}
        <div className="flex items-center bg-white/50 dark:bg-dark-card/70 border border-white/60 dark:border-dark-border rounded-pill px-1 py-1 gap-0.5">
          {STATUS_OPTS.map(s => (
            <button
              key={s}
              onClick={() => setFilter({ status: s })}
              className={`
                text-xs font-medium px-3 py-1 rounded-pill transition-all duration-200 font-body capitalize
                ${filter.status === s
                  ? 'bg-ink dark:bg-sand-200 text-sand-50 dark:text-ink shadow-sm'
                  : 'text-ink-mid dark:text-sand-300 hover:text-ink dark:hover:text-sand-100'
                }
              `}
            >
              {s === 'inprogress' ? 'In Progress' : s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {/* Priority filter */}
        <select
          value={filter.priority}
          onChange={e => setFilter({ priority: e.target.value })}
          className="
            input-field !w-auto !py-1.5 !px-3 text-xs !rounded-pill cursor-pointer
          "
        >
          {PRIORITY_OPTS.map(p => (
            <option key={p} value={p}>
              {p === 'all' ? 'All priorities' : p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>

        {/* Tag filter */}
        {allTags.length > 0 && (
          <select
            value={filter.tag}
            onChange={e => setFilter({ tag: e.target.value })}
            className="input-field !w-auto !py-1.5 !px-3 text-xs !rounded-pill cursor-pointer"
          >
            <option value="">All tags</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>#{tag}</option>
            ))}
          </select>
        )}

        {/* Sort */}
        <select
          value={filter.sortBy}
          onChange={e => setFilter({ sortBy: e.target.value })}
          className="input-field !w-auto !py-1.5 !px-3 text-xs !rounded-pill cursor-pointer"
        >
          {SORT_OPTS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        {/* Sort direction toggle */}
        <button
          onClick={() => setFilter({ sortDir: filter.sortDir === 'asc' ? 'desc' : 'asc' })}
          className="
            w-8 h-8 rounded-pill flex items-center justify-center
            bg-white/50 dark:bg-dark-card/70
            border border-white/60 dark:border-dark-border
            text-ink-mid dark:text-sand-300
            hover:text-ink dark:hover:text-sand-100
            transition-colors duration-200
          "
          title={`Sort ${filter.sortDir === 'asc' ? 'descending' : 'ascending'}`}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            {filter.sortDir === 'asc'
              ? <path d="M2 9l3-3 3 3M5 6V3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              : <path d="M2 3l3 3 3-3M5 6v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            }
          </svg>
        </button>

        {/* Reset filters */}
        <AnimatePresence>
          {filtersActive && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={resetFilter}
              className="text-xs text-ink-light hover:text-red-400 dark:text-ink-mid flex items-center gap-1 transition-colors"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              Clear filters
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ── Pinned / Important section ───────────────────────── */}
      <AnimatePresence>
        {pinnedTasks.length > 0 && (
          <motion.section
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M8 1.5L10.5 4L7 6L6.5 10L5.5 9L3.5 7L1.5 6L5.5 4.5L8 1.5Z" fill="#8FAF96" stroke="#8FAF96" strokeWidth="0.5"/>
              </svg>
              <h2 className="text-xs font-semibold text-ink-mid dark:text-sand-300 uppercase tracking-wider font-body">
                Pinned
              </h2>
            </div>
            <motion.div
              variants={containerVariants}
              initial="hidden" animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
            >
              {pinnedTasks.map(task => (
                <TaskCard key={task.id} task={task} onEdit={t => { setModalTask(t); setIsModalOpen(true) }} />
              ))}
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Overdue alert strip ──────────────────────────────── */}
      <AnimatePresence>
        {overdueTasks.length > 0 && filter.status === 'all' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="
              mb-5 flex items-center gap-3 px-4 py-3 rounded-[14px]
              bg-red-50/80 dark:bg-red-900/20
              border border-red-200/60 dark:border-red-800/40
            "
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="#EF4444" strokeWidth="1.5"/>
              <path d="M8 5v4" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round"/>
              <circle cx="8" cy="11" r="0.75" fill="#EF4444"/>
            </svg>
            <p className="text-xs font-medium text-red-600 dark:text-red-400 font-body">
              <span className="font-bold">{overdueTasks.length} overdue task{overdueTasks.length !== 1 ? 's' : ''}</span>
              {' '}— these were due in the past.
            </p>
            <button
              onClick={() => setFilter({ status: 'todo' })}
              className="ml-auto text-xs text-red-500 hover:text-red-600 font-semibold transition-colors"
            >
              View →
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main task section label ──────────────────────────── */}
      {mainTasks.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-xs font-semibold text-ink-mid dark:text-sand-300 uppercase tracking-wider font-body">
            {filter.status === 'all' ? 'All tasks' : filter.status === 'inprogress' ? 'In Progress' : filter.status.charAt(0).toUpperCase() + filter.status.slice(1)}
          </h2>
          <span className="text-xs text-ink-light dark:text-ink-mid">
            ({mainTasks.length})
          </span>
        </div>
      )}

      {/* ── Task grid ────────────────────────────────────────── */}
      {filteredTasks.length === 0 ? (
        <EmptyState filtered={filtersActive} />
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
        >
          <AnimatePresence mode="popLayout">
            {mainTasks.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={t => { setModalTask(t); setIsModalOpen(true) }}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ── Add / Edit Task Modal ────────────────────────────── */}
      <TaskModal
        isOpen={isModalOpen}
        task={modalTask}
        onClose={() => { setIsModalOpen(false); setModalTask(null) }}
      />
    </>
  )
}
