import './App.css'
import Menu from './menu'
import Home from './Home'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Livepage from './Livepage'
import Schedule from './Schedule'
import UserProfile from './gamming-web-test-profile/UserProfile'
import AdminProfile from './gamming-web-test-profile/AdminProfile'
import Loginpage from './loginpage'
import Signinpage from './Signinpage'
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
            <Route path="/live" element={<Livepage />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/user" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminProfile /></ProtectedRoute>} />
            <Route path="/login" element={<Loginpage />} />
            <Route path="/signin" element={<Signinpage />} />
            <Route path="*" element={<Home />} /> {/* 404 Page */}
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

