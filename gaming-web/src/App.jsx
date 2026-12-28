import './App.css'
import { Suspense } from 'react'
import lazyPage from './lazyPage'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import Menu from './Menu'
import Home from './Home'
import InstallBanner from './app/InstallBanner'
import GamesProvider from './gamehub/GamesProvider'
import NotificationsProvider from './notifications/NotificationsProvider'
import { AuthProvider } from './auth/AuthProvider'
import ProtectedRoute from './auth/ProtectedRoute'
import Logo from './ui/Logo'
import ScrollToTop from './ui/ScrollToTop'
import { BASE_PATH } from './paths'

// Pages other than the home page are downloaded the first time they are opened, so the first visit stays light.
const LivePage = lazyPage(() => import('./LivePage'))
const Schedule = lazyPage(() => import('./Schedule'))
const LoginPage = lazyPage(() => import('./LoginPage'))
const SignupPage = lazyPage(() => import('./SignupPage'))
const NotFound = lazyPage(() => import('./NotFound'))
const UserProfile = lazyPage(() => import('./profile/UserProfile'))
const AdminProfile = lazyPage(() => import('./profile/AdminProfile'))
const ManageGame = lazyPage(() => import('./gamehub/ManageGame'))
const PublicProfile = lazyPage(() => import('./profile/PublicProfile'))
const StreamPage = lazyPage(() => import('./StreamPage'))
const MatchPage = lazyPage(() => import('./MatchPage'))
const PostPage = lazyPage(() => import('./PostPage'))
const ResultsPage = lazyPage(() => import('./ResultsPage'))
const TeamPage = lazyPage(() => import('./team/TeamPage'))
const OldTeamPage = lazyPage(() => import('./team/OldTeamPage'))
const PrivacyPage = lazyPage(() => import('./legal/PrivacyPage'))
const TermsPage = lazyPage(() => import('./legal/TermsPage'))
const TeamsPage = lazyPage(() => import('./team/TeamsPage'))
const PickemPage = lazyPage(() => import('./pickem/PickemPage'))
const GamePage = lazyPage(() => import('./gamehub/GamePage'))
const GamesPage = lazyPage(() => import('./gamehub/GamesPage'))
const ForgotPasswordPage = lazyPage(() => import('./password/ForgotPasswordPage'))
const ResetPasswordPage = lazyPage(() => import('./password/ResetPasswordPage'))
const SettingsPage = lazyPage(() => import('./settings/SettingsPage'))
const NotificationsPage = lazyPage(() => import('./notifications/NotificationsPage'))

// Shown for the moment a page's code is downloading.
function PageLoading() {
  return (
    <div className="container-page py-10" role="status" aria-label="Loading page">
      <div className="skeleton h-10 w-56" />
      <div className="skeleton mt-6 h-64" />
    </div>
  )
}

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
          <Suspense fallback={<PageLoading />}>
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
          </Suspense>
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
