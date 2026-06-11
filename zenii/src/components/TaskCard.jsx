// components/TaskCard.jsx
// The main visual unit of Zenii. Displays one task with:
//   - Status toggle (click circle)
//   - Priority badge
//   - Subtask progress bar
//   - Due date (with overdue highlight)
//   - Tags
//   - Edit / delete actions on hover

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTask } from '../context/TaskContext'
import { format, isPast, isToday, isTomorrow } from 'date-fns'

// ── Priority config ────────────────────────────────────────────
const PRIORITY = {
  high:   { label: 'High',   dot: 'priority-dot-high',   badge: 'badge-high',   ring: 'ring-red-200 dark:ring-red-800' },
  medium: { label: 'Medium', dot: 'priority-dot-medium', badge: 'badge-medium', ring: 'ring-amber-200 dark:ring-amber-800' },
  low:    { label: 'Low',    dot: 'priority-dot-low',    badge: 'badge-low',    ring: 'ring-sage-light dark:ring-sage-deep/40' },
}

// ── Due date display helper ────────────────────────────────────
function formatDue(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isToday(d))    return { label: 'Today',    overdue: false }
  if (isTomorrow(d)) return { label: 'Tomorrow', overdue: false }
  if (isPast(d))     return { label: format(d, 'MMM d'), overdue: true }
  return               { label: format(d, 'MMM d'), overdue: false }
}

// ── Subtask progress bar ───────────────────────────────────────
function SubtaskBar({ subtasks }) {
  if (!subtasks.length) return null
  const done = subtasks.filter(s => s.completed).length
  const pct  = Math.round((done / subtasks.length) * 100)

  return (
    <div className="flex items-center gap-2 mt-2">
      <div className="flex-1 h-1 bg-sand-300/50 dark:bg-dark-border rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className={`h-full rounded-full ${pct === 100 ? 'bg-sage' : 'bg-sky-deep'}`}
        />
      </div>
      <span className="text-[10px] font-semibold text-ink-light dark:text-ink-mid tabular-nums">
        {done}/{subtasks.length}
      </span>
    </div>
  )
}

export default function TaskCard({ task, onEdit }) {
  const { toggleStatus, deleteTask, togglePin } = useTask()
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [hovered, setHovered] = useState(false)

  const p     = PRIORITY[task.priority] || PRIORITY.medium
  const due   = formatDue(task.dueDate)
  const isDone = task.status === 'done'

  return (
    <motion.div
      layout                                        // smooth size changes
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className={`
        glass-card p-4 cursor-default
        transition-all duration-200
        hover:shadow-card-lg hover:-translate-y-0.5
        ${isDone ? 'opacity-60' : ''}
        ${task.pinned ? `ring-1 ${p.ring}` : ''}
      `}
    >
      {/* ── Top row: checkbox + title + actions ───────────────── */}
      <div className="flex items-start gap-3">

        {/* Status toggle circle */}
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => toggleStatus(task.id)}
          className={`
            mt-0.5 w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center
            border-2 transition-all duration-200
            ${isDone
              ? 'bg-sage border-sage dark:bg-sage-deep dark:border-sage-deep'
              : 'border-ink-faint dark:border-dark-border hover:border-sage dark:hover:border-sage'
            }
          `}
          title={isDone ? 'Mark incomplete' : 'Mark complete'}
        >
          {/* Checkmark — only when done */}
          <AnimatePresence>
            {isDone && (
              <motion.svg
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.15 }}
                width="10" height="8" viewBox="0 0 10 8" fill="none"
              >
                <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </motion.svg>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Title + description */}
        <div className="flex-1 min-w-0">
          <p className={`
            text-sm font-medium leading-snug font-body truncate
            ${isDone
              ? 'task-done'
              : 'text-ink dark:text-sand-100'
            }
          `}>
            {task.title}
          </p>
          {task.description && (
            <p className="text-xs text-ink-light dark:text-ink-mid mt-0.5 line-clamp-1 font-body">
              {task.description}
            </p>
          )}
        </div>

        {/* Hover action buttons */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, x: 4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 4 }}
              transition={{ duration: 0.15 }}
              className="flex items-center gap-1 flex-shrink-0"
            >
              {/* Pin button */}
              <button
                onClick={() => togglePin(task.id)}
                className={`
                  w-6 h-6 rounded-lg flex items-center justify-center
                  transition-colors duration-150
                  ${task.pinned
                    ? 'text-sage bg-sage-light/40 dark:bg-sage-deep/20'
                    : 'text-ink-light hover:text-ink dark:text-ink-mid dark:hover:text-sand-200'
                  }
                `}
                title={task.pinned ? 'Unpin' : 'Pin task'}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M7.5 1.5L10.5 4.5L7 6.5L6.5 10.5L5.5 9.5L3.5 7.5L1.5 6.5L5.5 5L7.5 1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill={task.pinned ? 'currentColor' : 'none'} fillOpacity={task.pinned ? '0.2' : '0'}/>
                </svg>
              </button>

              {/* Edit button */}
              <button
                onClick={() => onEdit && onEdit(task)}
                className="
                  w-6 h-6 rounded-lg flex items-center justify-center
                  text-ink-light hover:text-ink
                  dark:text-ink-mid dark:hover:text-sand-200
                  transition-colors duration-150
                "
                title="Edit task"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M8.5 1.5L10.5 3.5L4 10L1.5 10.5L2 8L8.5 1.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>

              {/* Delete button — shows confirm */}
              <button
                onClick={() => setShowConfirmDelete(true)}
                className="
                  w-6 h-6 rounded-lg flex items-center justify-center
                  text-ink-light hover:text-red-400
                  dark:text-ink-mid dark:hover:text-red-400
                  transition-colors duration-150
                "
                title="Delete task"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M1.5 3h9M4.5 3V1.5h3V3M5 5.5v3.5M7 5.5v3.5M2 3l.75 7.5h6.5L10 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Subtask progress ──────────────────────────────────── */}
      <SubtaskBar subtasks={task.subtasks} />

      {/* ── Bottom row: priority + tags + due date ────────────── */}
      <div className="flex items-center gap-2 mt-3 flex-wrap">

        {/* Priority badge */}
        <span className={`badge ${p.badge} gap-1`}>
          <span className={p.dot} />
          {p.label}
        </span>

        {/* Tags */}
        {task.tags.slice(0, 2).map(tag => (
          <span
            key={tag}
            className="
              badge
              bg-sand-200/70 text-ink-mid
              dark:bg-dark-hover dark:text-sand-300
            "
          >
            #{tag}
          </span>
        ))}
        {task.tags.length > 2 && (
          <span className="text-[10px] text-ink-light">+{task.tags.length - 2}</span>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Due date */}
        {due && (
          <span className={`
            text-[10px] font-semibold font-body flex items-center gap-1
            ${due.overdue
              ? 'text-red-500 dark:text-red-400'
              : 'text-ink-light dark:text-ink-mid'
            }
          `}>
            {due.overdue && (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M5 3v2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                <circle cx="5" cy="7" r="0.5" fill="currentColor"/>
              </svg>
            )}
            {due.label}
          </span>
        )}

        {/* Status pill */}
        <span className={`
          text-[10px] font-semibold px-2 py-0.5 rounded-pill font-body
          ${task.status === 'todo'       ? 'bg-sand-200/60 text-ink-mid dark:bg-dark-hover dark:text-sand-300' : ''}
          ${task.status === 'inprogress' ? 'bg-sky-light/60 text-sky-darker dark:bg-sky-deep/20 dark:text-sky-light' : ''}
          ${task.status === 'done'       ? 'bg-sage-light/60 text-sage-darker dark:bg-sage-deep/20 dark:text-sage-light' : ''}
        `}>
          {task.status === 'todo' ? 'To do' : task.status === 'inprogress' ? 'In progress' : 'Done'}
        </span>
      </div>

      {/* ── Delete confirmation overlay ───────────────────────── */}
      <AnimatePresence>
        {showConfirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="
              absolute inset-0 rounded-card
              bg-sand-50/90 dark:bg-dark-card/95
              backdrop-blur-sm
              flex items-center justify-center gap-3
              border border-red-200/60 dark:border-red-900/40
            "
          >
            <p className="text-xs text-ink dark:text-sand-100 font-medium">Delete this task?</p>
            <button
              onClick={() => deleteTask(task.id)}
              className="text-xs font-semibold text-white bg-red-400 hover:bg-red-500 px-3 py-1.5 rounded-pill transition-colors"
            >
              Delete
            </button>
            <button
              onClick={() => setShowConfirmDelete(false)}
              className="text-xs font-medium text-ink-mid hover:text-ink dark:text-sand-300 px-2 py-1.5 transition-colors"
            >
              Cancel
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  )
}
