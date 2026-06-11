// App.jsx
// Focus Mode renders FULL SCREEN (no sidebar/topbar).
// All other pages share the Sidebar + Topbar shell.

import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'

// Layout
import Sidebar from './components/Sidebar'
import Topbar  from './components/Topbar'

// Pages
import Dashboard from './pages/DashBoard'
import FocusMode from './pages/FocusMode'

// Placeholder pages for future steps
const PlaceholderPage = ({ name }) => (
  <div className="flex flex-col items-center justify-center h-full gap-4 opacity-50">
    <span className="font-display text-5xl text-ink dark:text-sand-200">{name}</span>
    <p className="font-body text-sm text-ink-light">Coming in the next step →</p>
  </div>
)

// Background orbs shared across all pages
function BgOrbs() {
  return (
    <>
      <div className="bg-canvas" />
      <div className="bg-orb opacity-50" style={{ width:'600px',height:'600px', background:'radial-gradient(circle,var(--orb-1) 0%,transparent 70%)', top:'-200px', left:'-150px', animationDuration:'25s' }} />
      <div className="bg-orb opacity-40" style={{ width:'500px',height:'500px', background:'radial-gradient(circle,var(--orb-2) 0%,transparent 70%)', bottom:'-100px', right:'-100px', animationDuration:'30s', animationDelay:'-8s' }} />
      <div className="bg-orb opacity-35" style={{ width:'350px',height:'350px', background:'radial-gradient(circle,var(--orb-3) 0%,transparent 70%)', top:'40%', left:'55%', animationDuration:'20s', animationDelay:'-4s' }} />
    </>
  )
}

// Shell layout used by all non-Focus pages
function AppShell() {
  return (
    <div className="relative flex h-screen overflow-hidden">
      <BgOrbs />
      <Sidebar />
      <div className="relative z-10 flex flex-col flex-1 overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto px-6 py-6">
          <Routes>
            <Route path="/"          element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/kanban"    element={<PlaceholderPage name="Kanban Board" />} />
            <Route path="/calendar"  element={<PlaceholderPage name="Calendar" />} />
            <Route path="/analytics" element={<PlaceholderPage name="Analytics" />} />
            <Route path="*"          element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() {
  const location = useLocation()
  const isFocus  = location.pathname === '/focus'

  // Focus Mode bypasses the entire shell — it owns the full viewport
  return (
    <AnimatePresence mode="wait">
      {isFocus
        ? <FocusMode key="focus" />
        : <AppShell  key="shell" />
      }
    </AnimatePresence>
  )
}
