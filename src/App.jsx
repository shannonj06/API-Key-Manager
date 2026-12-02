import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import './App.css'
import LoginPage from './pages/login.jsx'
import SignUpPage from './pages/signup.jsx'
import CreateKeyPage from './pages/createkey.jsx'
import SeeKeysPage from './pages/seekeys.jsx'
import RetroBackdrop from './components/RetroBackdrop.jsx'

// wraps a protected page: shows a loading message while /api/me is pending,
// redirects to the sign-in page if there is no user, otherwise renders the page
function requireAuth({ user, loading, children }) {
  if (loading) {
    return <p>loading</p>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return children
}

function Navbar() {
  return (
    <nav>
      <Link to="/login">Sign In</Link>
      <Link to="/signup">Sign Up</Link>
      <Link to="/createkey">Create Key</Link>
      <Link to="/seekeys">See Keys</Link>
    </nav>
  )
}

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // on load, ask the server who the session belongs to
  useEffect(() => {
    async function getMe() {
      try {
        const response = await fetch('/api/me', { credentials: 'include' })
        if (!response.ok) {
          setUser(null)
          return
        }
        setUser(await response.json())
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    getMe()
  }, [])

  return (
    <BrowserRouter>
      <RetroBackdrop />
      <Navbar />
      <Routes>
        <Route path="/" element={<LoginPage setUser={setUser} />} />
        <Route path="/login" element={<LoginPage setUser={setUser} />} />
        <Route path="/signup" element={<SignUpPage setUser={setUser} />} />
        <Route
          path="/createkey"
          element={requireAuth({ user, loading, children: <CreateKeyPage /> })}
        />
        <Route
          path="/seekeys"
          element={requireAuth({ user, loading, children: <SeeKeysPage /> })}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
