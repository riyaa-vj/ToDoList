// context/TaskContext.jsx
// ─────────────────────────────────────────────────────────────────────────────
// This is the SINGLE SOURCE OF TRUTH for Zenii.
// Every component that needs tasks reads from here, never from its own state.
//
// What this file does:
//   1. Defines the shape of a Task object (see createTask)
//   2. Stores tasks in localStorage automatically
//   3. Exposes actions: add, update, delete, toggle, subtask ops, etc.
//   4. Manages dark/light theme
//   5. Provides a custom hook (useTask) so components import one thing
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'

// ── Storage keys ──────────────────────────────────────────────────────────────
const TASKS_KEY  = 'zenii_tasks'
const THEME_KEY  = 'zenii_theme'
const FOCUS_KEY  = 'zenii_focus_sessions'

// ── Task factory — always use this to create a new task ───────────────────────
export function createTask(overrides = {}) {
  const now = new Date().toISOString()
  return {
    id:          uuidv4(),
    title:       '',
    description: '',
    status:      'todo',          // 'todo' | 'inprogress' | 'done'
    priority:    'medium',        // 'low' | 'medium' | 'high'
    dueDate:     null,            // ISO string or null
    tags:        [],              // string[]
    subtasks:    [],              // { id, title, completed }[]
    pinned:      false,
    createdAt:   now,
    updatedAt:   now,
    ...overrides,
  }
}

// ── Subtask factory ────────────────────────────────────────────────────────────
export function createSubtask(title) {
  return { id: uuidv4(), title, completed: false }
}

// ── Sample seed data (shows up on first launch) ────────────────────────────────
const SEED_TASKS = [
  createTask({
    title:       'Finish Zenii dashboard design',
    description: 'Complete the task cards, sidebar, and analytics view.',
    priority:    'high',
    status:      'inprogress',
    pinned:      true,
    tags:        ['design', 'work'],
    dueDate:     new Date(Date.now() + 2 * 86400000).toISOString(),
    subtasks: [
      createSubtask('Design TaskCard component'),
      createSubtask('Build sidebar navigation'),
      { ...createSubtask('Set up Tailwind config'), completed: true },
    ],
  }),
  createTask({
    title:    'Study DSA — Arrays & Hashing',
    priority: 'medium',
    status:   'todo',
    tags:     ['study'],
    dueDate:  new Date(Date.now() + 86400000).toISOString(),
    subtasks: [
      createSubtask('Watch NeetCode arrays playlist'),
      createSubtask('Solve 5 LeetCode easy problems'),
      createSubtask('Review sliding window technique'),
      createSubtask('Take notes in Notion'),
    ],
  }),
  createTask({
    title:     'Morning journaling',
    priority:  'low',
    status:    'done',
    tags:      ['personal', 'health'],
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    subtasks:  [],
  }),
  createTask({
    title:    'Reply to design feedback emails',
    priority: 'high',
    status:   'todo',
    tags:     ['work'],
    dueDate:  new Date(Date.now() - 86400000).toISOString(), // overdue!
    subtasks: [],
  }),
]

// ── Reducer — all state mutations happen here ──────────────────────────────────
// A reducer is just a function: (currentState, action) => newState
// Each 'type' handles one kind of change.
function reducer(state, action) {
  const now = new Date().toISOString()

  switch (action.type) {

    // Add a new task to the top of the list
    case 'ADD_TASK':
      return { ...state, tasks: [action.task, ...state.tasks] }

    // Replace one task by id (used for editing)
    case 'UPDATE_TASK':
      return {
        ...state,
        tasks: state.tasks.map(t =>
          t.id === action.task.id
            ? { ...action.task, updatedAt: now }
            : t
        ),
      }

    // Remove a task entirely
    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter(t => t.id !== action.id) }

    // Cycle through: todo → inprogress → done → todo
    case 'TOGGLE_STATUS': {
      const cycle = { todo: 'inprogress', inprogress: 'done', done: 'todo' }
      return {
        ...state,
        tasks: state.tasks.map(t =>
          t.id === action.id
            ? { ...t, status: cycle[t.status], updatedAt: now }
            : t
        ),
      }
    }

    // Flip a task's pinned flag
    case 'TOGGLE_PIN':
      return {
        ...state,
        tasks: state.tasks.map(t =>
          t.id === action.id ? { ...t, pinned: !t.pinned, updatedAt: now } : t
        ),
      }

    // Add a subtask to a specific task
    case 'ADD_SUBTASK':
      return {
        ...state,
        tasks: state.tasks.map(t => {
          if (t.id !== action.taskId) return t
          const subtasks = [...t.subtasks, createSubtask(action.title)]
          return { ...t, subtasks, updatedAt: now }
        }),
      }

    // Toggle a subtask's completed state + auto-complete parent if all done
    case 'TOGGLE_SUBTASK':
      return {
        ...state,
        tasks: state.tasks.map(t => {
          if (t.id !== action.taskId) return t
          const subtasks = t.subtasks.map(s =>
            s.id === action.subtaskId ? { ...s, completed: !s.completed } : s
          )
          // Auto-complete parent if ALL subtasks are done
          const allDone = subtasks.length > 0 && subtasks.every(s => s.completed)
          return { ...t, subtasks, status: allDone ? 'done' : t.status, updatedAt: now }
        }),
      }

    // Delete a subtask
    case 'DELETE_SUBTASK':
      return {
        ...state,
        tasks: state.tasks.map(t =>
          t.id !== action.taskId ? t : {
            ...t,
            subtasks: t.subtasks.filter(s => s.id !== action.subtaskId),
            updatedAt: now,
          }
        ),
      }

    // Log a completed focus session { taskId, duration, completedAt }
    case 'LOG_FOCUS_SESSION':
      return {
        ...state,
        focusSessions: [...state.focusSessions, action.session],
      }

    // Toggle dark/light mode
    case 'SET_THEME':
      return { ...state, theme: action.theme }

    // Used by search/filter UI
    case 'SET_FILTER':
      return { ...state, filter: { ...state.filter, ...action.filter } }

    case 'RESET_FILTER':
      return { ...state, filter: initialFilter }

    default:
      return state
  }
}

// ── Initial filter shape ───────────────────────────────────────────────────────
const initialFilter = {
  search:   '',
  status:   'all',       // 'all' | 'todo' | 'inprogress' | 'done'
  priority: 'all',       // 'all' | 'low' | 'medium' | 'high'
  tag:      '',
  sortBy:   'createdAt', // 'createdAt' | 'dueDate' | 'priority'
  sortDir:  'desc',      // 'asc' | 'desc'
}

// ── Load persisted state from localStorage ─────────────────────────────────────
function loadState() {
  try {
    const tasks    = JSON.parse(localStorage.getItem(TASKS_KEY))
    const sessions = JSON.parse(localStorage.getItem(FOCUS_KEY))
    const theme    = localStorage.getItem(THEME_KEY) || 'light'
    return {
      tasks:         Array.isArray(tasks) && tasks.length ? tasks : SEED_TASKS,
      focusSessions: Array.isArray(sessions) ? sessions : [],
      theme,
      filter:        initialFilter,
    }
  } catch {
    return { tasks: SEED_TASKS, focusSessions: [], theme: 'light', filter: initialFilter }
  }
}

// ── Create the context object ──────────────────────────────────────────────────
const TaskContext = createContext(null)

// ── Provider component — wrap your whole app in this ──────────────────────────
export function TaskProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  // Persist tasks & sessions to localStorage on every change
  useEffect(() => {
    localStorage.setItem(TASKS_KEY, JSON.stringify(state.tasks))
  }, [state.tasks])

  useEffect(() => {
    localStorage.setItem(FOCUS_KEY, JSON.stringify(state.focusSessions))
  }, [state.focusSessions])

  // Apply/remove dark class on <html> element
  useEffect(() => {
    localStorage.setItem(THEME_KEY, state.theme)
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [state.theme])

  // ── Action creators (memoised so they don't cause re-renders) ──────────────
  const addTask       = useCallback(data  => dispatch({ type: 'ADD_TASK',    task: createTask(data) }), [])
  const updateTask    = useCallback(task  => dispatch({ type: 'UPDATE_TASK', task }), [])
  const deleteTask    = useCallback(id    => dispatch({ type: 'DELETE_TASK', id }), [])
  const toggleStatus  = useCallback(id    => dispatch({ type: 'TOGGLE_STATUS', id }), [])
  const togglePin     = useCallback(id    => dispatch({ type: 'TOGGLE_PIN',    id }), [])
  const addSubtask    = useCallback((taskId, title) => dispatch({ type: 'ADD_SUBTASK',    taskId, title }), [])
  const toggleSubtask = useCallback((taskId, subtaskId) => dispatch({ type: 'TOGGLE_SUBTASK', taskId, subtaskId }), [])
  const deleteSubtask = useCallback((taskId, subtaskId) => dispatch({ type: 'DELETE_SUBTASK', taskId, subtaskId }), [])
  const logSession    = useCallback(session => dispatch({ type: 'LOG_FOCUS_SESSION', session }), [])
  const setTheme      = useCallback(theme => dispatch({ type: 'SET_THEME', theme }), [])
  const setFilter     = useCallback(filter => dispatch({ type: 'SET_FILTER', filter }), [])
  const resetFilter   = useCallback(() => dispatch({ type: 'RESET_FILTER' }), [])

  // ── Derived / computed values ──────────────────────────────────────────────
  // These are computed once here so every component gets the same value

  const priorityOrder = { high: 3, medium: 2, low: 1 }

  // Apply filters + sort to tasks
  const filteredTasks = state.tasks.filter(t => {
    const f = state.filter
    if (f.status   !== 'all' && t.status   !== f.status)   return false
    if (f.priority !== 'all' && t.priority !== f.priority) return false
    if (f.tag && !t.tags.includes(f.tag))                  return false
    if (f.search) {
      const q = f.search.toLowerCase()
      if (!t.title.toLowerCase().includes(q) &&
          !t.description.toLowerCase().includes(q) &&
          !t.tags.some(tag => tag.toLowerCase().includes(q))) return false
    }
    return true
  }).sort((a, b) => {
    const { sortBy, sortDir } = state.filter
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortBy === 'priority') return dir * (priorityOrder[a.priority] - priorityOrder[b.priority])
    if (sortBy === 'dueDate') {
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return dir * (new Date(a.dueDate) - new Date(b.dueDate))
    }
    // default: createdAt
    return dir * (new Date(a.createdAt) - new Date(b.createdAt))
  })

  const allTasks       = state.tasks
  const pinnedTasks    = allTasks.filter(t => t.pinned && t.status !== 'done')
  const overdueTasks   = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done')
  const todayTasks     = allTasks.filter(t => {
    if (!t.dueDate) return false
    const d = new Date(t.dueDate)
    const now = new Date()
    return d.toDateString() === now.toDateString()
  })
  const completedToday = allTasks.filter(t => {
    if (t.status !== 'done') return false
    const u = new Date(t.updatedAt)
    return u.toDateString() === new Date().toDateString()
  })
  const allTags        = [...new Set(allTasks.flatMap(t => t.tags))].sort()

  const value = {
    // Raw state
    tasks:          state.tasks,
    focusSessions:  state.focusSessions,
    theme:          state.theme,
    filter:         state.filter,
    // Computed
    filteredTasks,
    pinnedTasks,
    overdueTasks,
    todayTasks,
    completedToday,
    allTags,
    // Actions
    addTask, updateTask, deleteTask,
    toggleStatus, togglePin,
    addSubtask, toggleSubtask, deleteSubtask,
    logSession,
    setTheme, setFilter, resetFilter,
  }

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>
}

// ── Custom hook — use this in every component instead of useContext directly ───
// Usage: const { tasks, addTask } = useTask()
export function useTask() {
  const ctx = useContext(TaskContext)
  if (!ctx) throw new Error('useTask must be used inside <TaskProvider>')
  return ctx
}
