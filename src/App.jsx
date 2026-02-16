import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import AdminHome from './pages/AdminHome'
import { isAuthenticated, getCurrentUser } from './services/authService'

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const [isAuth, setIsAuth] = useState(null) // null = loading, true/false = result
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const auth = await isAuthenticated()
        setIsAuth(auth)
      } catch (error) {
        setIsAuth(false)
      } finally {
        setIsLoading(false)
      }
    }
    checkAuth()
  }, [])

  if (isLoading) {
    // Show loading state
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memeriksa autentikasi...</p>
        </div>
      </div>
    )
  }

  return isAuth ? children : <Navigate to="/login" replace />
}

// Admin Route Component - Hanya untuk admin
const AdminRoute = ({ children }) => {
  const [isAuth, setIsAuth] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const auth = await isAuthenticated()
        setIsAuth(auth)
        
        if (auth) {
          const currentUser = getCurrentUser()
          if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'Admin')) {
            setIsAdmin(true)
          }
        }
      } catch (error) {
        setIsAuth(false)
      } finally {
        setIsLoading(false)
      }
    }
    checkAuth()
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memeriksa autentikasi...</p>
        </div>
      </div>
    )
  }

  if (!isAuth) {
    return <Navigate to="/login" replace />
  }

  if (!isAdmin) {
    return <Navigate to="/home" replace />
  }

  return children
}

// User Route Component - Hanya untuk user biasa
const UserRoute = ({ children }) => {
  const [isAuth, setIsAuth] = useState(null)
  const [isUser, setIsUser] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const auth = await isAuthenticated()
        setIsAuth(auth)
        
        if (auth) {
          const currentUser = getCurrentUser()
          if (currentUser && (currentUser.role === 'user' || currentUser.role === 'User' || !currentUser.role)) {
            setIsUser(true)
          } else if (currentUser && currentUser.role === 'admin') {
            // Admin redirect ke admin home
            setIsUser(false)
          }
        }
      } catch (error) {
        setIsAuth(false)
      } finally {
        setIsLoading(false)
      }
    }
    checkAuth()
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Memeriksa autentikasi...</p>
        </div>
      </div>
    )
  }

  if (!isAuth) {
    return <Navigate to="/login" replace />
  }

  if (!isUser) {
    return <Navigate to="/admin" replace />
  }

  return children
}

function App() {
  return (
    <Router
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/home"
          element={
            <UserRoute>
              <Home />
            </UserRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminHome />
            </AdminRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App

