// components/TaskModal.jsx
// A beautiful slide-up modal for creating and editing tasks.
// Features:
//   - Title, description, priority, status, due date
//   - Add / remove tags
//   - Add / toggle / delete subtasks
//   - Works for both "Add new" and "Edit existing" modes

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTask, createSubtask } from '../context/TaskContext'

// ── Priority options ───────────────────────────────────────────
const PRIORITIES = [
  { value: 'high',   label: 'High',   color: 'text-red-500',   bg: 'bg-red-50 dark:bg-red-900/20   border-red-200   dark:border-red-800'   },
  { value: 'medium', label: 'Medium', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800' },
  { value: 'low',    label: 'Low',    color: 'text-sage-deep', bg: 'bg-sage-light/50 dark:bg-sage-deep/20 border-sage-light dark:border-sage-deep/40' },
]

// ── Status options ────────────────────────────────────────────
const STATUSES = [
  { value: 'todo',       label: 'To Do' },
  { value: 'inprogress', label: 'In Progress' },
  { value: 'done',       label: 'Done' },
]

// ── Empty form state ──────────────────────────────────────────
const emptyForm = {
  title:       '',
  description: '',
  priority:    'medium',
  status:      'todo',
  dueDate:     '',
  tags:        [],
  subtasks:    [],
  pinned:      false,
}

export default function TaskModal({ isOpen, task, onClose }) {
  const { addTask, updateTask } = useTask()
  const isEditing = Boolean(task?.id)

  // ── Local form state ─────────────────────────────────────────
  const [form, setForm]           = useState(emptyForm)
  const [tagInput, setTagInput]   = useState('')
  const [subtaskInput, setSubtaskInput] = useState('')
  const [errors, setErrors]       = useState({})
  const titleRef = useRef(null)

  // Populate form when editing an existing task
  useEffect(() => {
    if (isOpen) {
      if (task) {
        setForm({
          title:       task.title       || '',
          description: task.description || '',
          priority:    task.priority    || 'medium',
          status:      task.status      || 'todo',
          dueDate:     task.dueDate ? task.dueDate.slice(0, 10) : '',
          tags:        task.tags        || [],
          subtasks:    task.subtasks    || [],
          pinned:      task.pinned      || false,
        })
      } else {
        setForm(emptyForm)
      }
      setErrors({})
      setTagInput('')
      setSubtaskInput('')
      // Auto-focus title after animation
      setTimeout(() => titleRef.current?.focus(), 120)
    }
  }, [isOpen, task])

  // Close on Escape key
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // ── Field change helper ───────────────────────────────────────
  function set(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }))
  }

  // ── Tag helpers ───────────────────────────────────────────────
  function addTag() {
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, '-')
    if (!t || form.tags.includes(t)) return
    set('tags', [...form.tags, t])
    setTagInput('')
  }

  function removeTag(tag) {
    set('tags', form.tags.filter(t => t !== tag))
  }

  // ── Subtask helpers ───────────────────────────────────────────
  function addSubtaskItem() {
    const t = subtaskInput.trim()
    if (!t) return
    set('subtasks', [...form.subtasks, createSubtask(t)])
    setSubtaskInput('')
  }

  function toggleSubtaskLocal(id) {
    set('subtasks', form.subtasks.map(s =>
      s.id === id ? { ...s, completed: !s.completed } : s
    ))
  }

  function removeSubtask(id) {
    set('subtasks', form.subtasks.filter(s => s.id !== id))
  }

  // ── Validation ────────────────────────────────────────────────
  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Title is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Submit ────────────────────────────────────────────────────
  function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return

    const payload = {
      ...form,
      title:   form.title.trim(),
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
    }

    if (isEditing) {
      updateTask({ ...task, ...payload })
    } else {
      addTask(payload)
    }
    onClose()
  }

  // ── Subtask progress ──────────────────────────────────────────
  const doneCount = form.subtasks.filter(s => s.completed).length

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-ink/20 dark:bg-black/40 backdrop-blur-sm"
          />

          {/* Modal panel */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="
              fixed z-50
              bottom-0 left-0 right-0
              md:bottom-auto md:top-1/2 md:left-1/2
              md:-translate-x-1/2 md:-translate-y-1/2
              md:w-[560px]
              glass-card-lg
              max-h-[92vh] overflow-y-auto
              rounded-b-none md:rounded-card-lg
            "
          >
            {/* ── Modal header ──────────────────────────────── */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-sand-300/30 dark:border-dark-border">
              <h2 className="font-display text-xl font-bold text-ink dark:text-sand-100">
                {isEditing ? 'Edit task' : 'New task'}
              </h2>
              <button
                onClick={onClose}
                className="
                  w-8 h-8 rounded-full flex items-center justify-center
                  text-ink-light hover:text-ink dark:text-ink-mid dark:hover:text-sand-100
                  bg-sand-200/40 dark:bg-dark-hover
                  transition-colors duration-150
                "
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
              </button>
            </div>

            {/* ── Form body ─────────────────────────────────── */}
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">

              {/* Title */}
              <div>
                <input
                  ref={titleRef}
                  type="text"
                  placeholder="Task title…"
                  value={form.title}
                  onChange={e => set('title', e.target.value)}
                  maxLength={120}
                  className={`
                    input-field text-base font-medium
                    ${errors.title ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : ''}
                  `}
                />
                {errors.title && (
                  <p className="text-xs text-red-400 mt-1 font-body">{errors.title}</p>
                )}
              </div>

              {/* Description */}
              <textarea
                placeholder="Add a description (optional)…"
                value={form.description}
                onChange={e => set('description', e.target.value)}
                rows={2}
                className="input-field resize-none text-sm"
              />

              {/* Priority + Status row */}
              <div className="grid grid-cols-2 gap-3">

                {/* Priority selector */}
                <div>
                  <label className="text-[11px] font-semibold text-ink-light dark:text-ink-mid uppercase tracking-wider mb-2 block font-body">
                    Priority
                  </label>
                  <div className="flex gap-2">
                    {PRIORITIES.map(p => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => set('priority', p.value)}
                        className={`
                          flex-1 py-1.5 rounded-pill text-xs font-semibold font-body
                          border transition-all duration-150
                          ${form.priority === p.value
                            ? `${p.bg} ${p.color} shadow-sm`
                            : 'bg-transparent border-sand-300/40 dark:border-dark-border text-ink-light dark:text-ink-mid hover:border-ink-faint'
                          }
                        `}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status selector */}
                <div>
                  <label className="text-[11px] font-semibold text-ink-light dark:text-ink-mid uppercase tracking-wider mb-2 block font-body">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={e => set('status', e.target.value)}
                    className="input-field text-sm py-1.5"
                  >
                    {STATUSES.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Due date + Pin row */}
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="text-[11px] font-semibold text-ink-light dark:text-ink-mid uppercase tracking-wider mb-2 block font-body">
                    Due date
                  </label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={e => set('dueDate', e.target.value)}
                    className="input-field text-sm py-1.5"
                  />
                </div>

                {/* Pin toggle */}
                <button
                  type="button"
                  onClick={() => set('pinned', !form.pinned)}
                  className={`
                    flex items-center justify-center gap-2 py-2 rounded-[12px]
                    border text-sm font-medium font-body
                    transition-all duration-150
                    ${form.pinned
                      ? 'bg-sage-light/50 dark:bg-sage-deep/20 border-sage-light dark:border-sage-deep/40 text-sage-darker dark:text-sage-light'
                      : 'bg-transparent border-sand-300/40 dark:border-dark-border text-ink-light dark:text-ink-mid hover:border-ink-faint'
                    }
                  `}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M9 2L12 5L8.5 7.5L8 12L6.5 10.5L4 8L2 7.5L6 5.5L9 2Z"
                      stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"
                      fill={form.pinned ? 'currentColor' : 'none'} fillOpacity={form.pinned ? 0.2 : 0}
                    />
                  </svg>
                  {form.pinned ? 'Pinned' : 'Pin task'}
                </button>
              </div>

              {/* Tags */}
              <div>
                <label className="text-[11px] font-semibold text-ink-light dark:text-ink-mid uppercase tracking-wider mb-2 block font-body">
                  Tags
                </label>

                {/* Tag chips */}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  <AnimatePresence>
                    {form.tags.map(tag => (
                      <motion.span
                        key={tag}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="
                          inline-flex items-center gap-1
                          bg-sand-200/60 dark:bg-dark-hover
                          text-ink-mid dark:text-sand-300
                          text-xs font-medium px-2.5 py-1 rounded-pill font-body
                        "
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="text-ink-light hover:text-red-400 transition-colors"
                        >
                          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                            <path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Tag input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add a tag…"
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
                    className="input-field text-sm py-1.5 flex-1"
                    maxLength={24}
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="btn-ghost !py-1.5 !px-3 text-xs shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Subtasks */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] font-semibold text-ink-light dark:text-ink-mid uppercase tracking-wider font-body">
                    Subtasks
                  </label>
                  {form.subtasks.length > 0 && (
                    <span className="text-[10px] text-ink-light dark:text-ink-mid font-body">
                      {doneCount}/{form.subtasks.length} done
                    </span>
                  )}
                </div>

                {/* Subtask list */}
                <div className="space-y-1.5 mb-2">
                  <AnimatePresence>
                    {form.subtasks.map(s => (
                      <motion.div
                        key={s.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="
                          flex items-center gap-2.5 px-3 py-2
                          bg-white/40 dark:bg-dark-surface/60
                          border border-white/60 dark:border-dark-border
                          rounded-[10px] group
                        "
                      >
                        {/* Checkbox */}
                        <button
                          type="button"
                          onClick={() => toggleSubtaskLocal(s.id)}
                          className={`
                            w-4 h-4 rounded-full border flex-shrink-0 flex items-center justify-center
                            transition-all duration-150
                            ${s.completed
                              ? 'bg-sage border-sage dark:bg-sage-deep dark:border-sage-deep'
                              : 'border-ink-faint dark:border-dark-border hover:border-sage'
                            }
                          `}
                        >
                          {s.completed && (
                            <svg width="7" height="6" viewBox="0 0 7 6" fill="none">
                              <path d="M1 3L2.5 4.5L6 1" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          )}
                        </button>

                        <span className={`flex-1 text-xs font-body ${s.completed ? 'task-done' : 'text-ink dark:text-sand-200'}`}>
                          {s.title}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeSubtask(s.id)}
                          className="opacity-0 group-hover:opacity-100 text-ink-light hover:text-red-400 transition-all"
                        >
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                          </svg>
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Subtask input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add a subtask…"
                    value={subtaskInput}
                    onChange={e => setSubtaskInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSubtaskItem() } }}
                    className="input-field text-sm py-1.5 flex-1"
                    maxLength={80}
                  />
                  <button
                    type="button"
                    onClick={addSubtaskItem}
                    className="btn-ghost !py-1.5 !px-3 text-xs shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* ── Action buttons ────────────────────────────── */}
              <div className="flex gap-3 pt-1 border-t border-sand-300/30 dark:border-dark-border">
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-primary flex-1 justify-center py-3"
                >
                  {isEditing ? 'Save changes' : 'Create task'}
                </motion.button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-ghost px-5 py-3"
                >
                  Cancel
                </button>
              </div>

            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
