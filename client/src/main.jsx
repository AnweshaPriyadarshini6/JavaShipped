
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Kitchen from './Kitchen.jsx'
import Tracking from './Tracking.jsx'
import Analytics from './Analytics.jsx'
import Login from './Login.jsx'

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem('token')
  const location = useLocation()

  return token
    ? children
    : <Navigate to="/login" replace state={{ from: location }} />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/kitchen"
          element={
            <ProtectedRoute>
              <Kitchen />
            </ProtectedRoute>
          }
        />
        <Route path="/tracking" element={<Tracking />} />
       <Route
  path="/analytics"
  element={
    <ProtectedRoute>
      <Analytics />
    </ProtectedRoute>
  }
/>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
