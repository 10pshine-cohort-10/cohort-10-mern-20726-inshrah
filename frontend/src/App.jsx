import { useEffect } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import './App.css'
import AuthPage from './pages/AuthPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'

function SessionExpiryHandler() {
  const navigate = useNavigate()

  useEffect(() => {
    function handleSessionExpiry() {
      navigate('/login', {
        replace: true,
        state: { sessionExpired: true },
      })
    }

    window.addEventListener('notes:auth-expired', handleSessionExpiry)
    return () => {
      window.removeEventListener('notes:auth-expired', handleSessionExpiry)
    }
  }, [navigate])

  return null
}

function App() {
  return (
    <>
      <SessionExpiryHandler />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  )
}

export default App
