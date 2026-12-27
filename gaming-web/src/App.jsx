import './App.css'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import Menu from './Menu'
import Home from './Home'
import LivePage from './LivePage'
import Schedule from './Schedule'
import LoginPage from './LoginPage'
import SignupPage from './SignupPage'
import NotFound from './NotFound'
import UserProfile from './profile/UserProfile'
import AdminProfile from './profile/AdminProfile'
import ManageGame from './gamehub/ManageGame'
import PublicProfile from './profile/PublicProfile'
import StreamPage from './StreamPage'
import MatchPage from './MatchPage'
import PostPage from './PostPage'
import ResultsPage from './ResultsPage'
import TeamPage from './team/TeamPage'
import OldTeamPage from './team/OldTeamPage'
import PrivacyPage from './legal/PrivacyPage'
import TermsPage from './legal/TermsPage'
import InstallBanner from './app/InstallBanner'
import TeamsPage from './team/TeamsPage'
import PickemPage from './pickem/PickemPage'
import GamesProvider from './gamehub/GamesProvider'
import GamePage from './gamehub/GamePage'
import GamesPage from './gamehub/GamesPage'
import ForgotPasswordPage from './password/ForgotPasswordPage'
import ResetPasswordPage from './password/ResetPasswordPage'
import SettingsPage from './settings/SettingsPage'
import NotificationsPage from './notifications/NotificationsPage'
import NotificationsProvider from './notifications/NotificationsProvider'
import { AuthProvider } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import Logo from './ui/Logo'
import ScrollToTop from './ui/ScrollToTop'
import { BASE_PATH } from './paths'

function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="container-page flex flex-col items-center justify-between gap-4 py-8 text-sm text-muted lg:flex-row">
        <Logo />
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <Link to="/games" className="hover:text-ink">Games</Link>
          <Link to="/live" className="hover:text-ink">Live</Link>
          <Link to="/schedule" className="hover:text-ink">Schedule</Link>
          <Link to="/results" className="hover:text-ink">Results</Link>
          <Link to="/teams" className="hover:text-ink">Teams</Link>
          <Link to="/pickem" className="hover:text-ink">Pick'em</Link>
          <Link to="/signup" className="hover:text-ink">Join</Link>
          <Link to="/privacy" className="hover:text-ink">Privacy</Link>
          <Link to="/terms" className="hover:text-ink">Terms</Link>
        </nav>
        <p>© 2026 Top Reh. All rights reserved.</p>
      </div>
    </footer>
  )
}

function App() {

  return (
    <BrowserRouter basename={BASE_PATH || '/'}>
      <ScrollToTop />
      <AuthProvider>
      <GamesProvider>
      <NotificationsProvider>
      <div className="flex min-h-screen flex-col">
        <Menu />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/live" element={<LivePage />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/pickem" element={<PickemPage />} />
            <Route path="/games" element={<GamesPage />} />
            <Route path="/games/:game" element={<GamePage />} />
            <Route path="/admin/games/:game" element={<ProtectedRoute adminOnly><ManageGame /></ProtectedRoute>} />
            <Route path="/teams/:game/:name" element={<TeamPage />} />
            <Route path="/teams/:name" element={<OldTeamPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/user" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminProfile /></ProtectedRoute>} />
            <Route path="/admin/official" element={<ProtectedRoute adminOnly><ManageGame /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/settings/:section?" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
            <Route path="/streams/:id" element={<StreamPage />} />
            <Route path="/posts/:id" element={<PostPage />} />
            <Route path="/matches/:id" element={<MatchPage />} />
            <Route path="/u/:username" element={<PublicProfile />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/signin" element={<Navigate to="/signup" replace />} /> {/* old URL */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
        <InstallBanner />
      </div>
      </NotificationsProvider>
      </GamesProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
