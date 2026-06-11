// components/SessionLog.jsx
// ─────────────────────────────────────────────────────────────────────────────
// Displays a scrollable log of all focus sessions completed today
// inside the Focus Mode page. Shows task name, duration, time completed.
// ─────────────────────────────────────────────────────────────────────────────

import { motion } from 'framer-motion'
import { useTask } from '../context/TaskContext'
import { format, isToday } from 'date-fns'

// Convert seconds → human-readable
function formatDuration(secs) {
  const m = Math.floor(secs / 60)
  if (m < 60) return `${m}m`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

export default function SessionLog() {
  const { focusSessions, tasks } = useTask()

  // Only show today's sessions, most recent first
  const todaySessions = [...focusSessions]
    .filter(s => isToday(new Date(s.completedAt)))
    .reverse()

  const totalToday = todaySessions.reduce((acc, s) => acc + s.duration, 0)

  if (todaySessions.length === 0) {
    return (
      <div className="text-center py-6 opacity-50">
        <p className="text-sm font-body text-white/60 italic">
          No sessions yet today — start your first one!
        </p>
      </div>
    )
  }

  return (
    <div>
      {/* Summary row */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold font-body text-white/50 uppercase tracking-wider">
          Today's sessions
        </p>
        <span className="text-xs font-semibold font-body text-white/70 bg-white/10 px-2.5 py-1 rounded-pill">
          {formatDuration(totalToday)} total
        </span>
      </div>

      {/* Session list */}
      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
        {todaySessions.map((session, i) => {
          const task = tasks.find(t => t.id === session.taskId)
          return (
            <motion.div
              key={session.completedAt + i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="
                flex items-center gap-3 px-3 py-2
                bg-white/8 rounded-[10px]
                border border-white/10
              "
            >
              {/* Session number dot */}
              <div className="
                w-6 h-6 rounded-full flex-shrink-0
                bg-sage/30 flex items-center justify-center
                text-[10px] font-bold text-sage-light
              ">
                {todaySessions.length - i}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium font-body text-white/80 truncate">
                  {task?.title || 'Free session'}
                </p>
                <p className="text-[10px] text-white/40 font-body">
                  {format(new Date(session.completedAt), 'h:mm a')}
                </p>
              </div>

              <span className="text-xs font-semibold text-white/60 flex-shrink-0 font-body">
                {formatDuration(session.duration)}
              </span>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
