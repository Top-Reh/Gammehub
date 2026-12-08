import './App.css'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Menu from './Menu'
import Home from './Home'
import LivePage from './LivePage'
import Schedule from './Schedule'
import LoginPage from './LoginPage'
import SignupPage from './SignupPage'
import NotFound from './NotFound'
import UserProfile from './profile/UserProfile'
import AdminProfile from './profile/AdminProfile'
import { AuthProvider } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'

function App() {

  return (
    <BrowserRouter>
      <AuthProvider>
      <div className="min-h-screen flex flex-col">
        <Menu />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/live" element={<LivePage />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/user" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminProfile /></ProtectedRoute>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/signin" element={<Navigate to="/signup" replace />} /> {/* old URL */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <footer className='w-full h-14 bg-gray-900 flex items-center justify-center'>
          <p className='text-white'>© 2026 Top Reh. All rights reserved.</p>
        </footer>
      </div>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
