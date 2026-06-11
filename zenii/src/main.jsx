// main.jsx — Entry point
// Wraps everything in React Router + TaskProvider

import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { TaskProvider } from './context/TaskContext'
import App from './App'
import './styles/index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* BrowserRouter enables page routing (Dashboard, Focus, etc.) */}
    <BrowserRouter>
      {/* TaskProvider gives every child access to tasks via useTask() */}
      <TaskProvider>
        <App />
      </TaskProvider>
    </BrowserRouter>
  </React.StrictMode>
)
