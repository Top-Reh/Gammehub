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
import { useAuth } from './auth/useAuth'
import ProtectedRoute from './auth/ProtectedRoute'
import Logo from './ui/Logo'
import ScrollToTop from './ui/ScrollToTop'
import { CheckIcon, ExternalIcon } from './ui/Icons'
import ReportButton from './safety/ReportButton'
import { SOURCE_CODE } from './safety/site'
import { RIOT_NOTICE } from './gamehub/officialArt'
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
const GamePage = lazyPage(() => import('./gamehub/GamePage'))
const GamesPage = lazyPage(() => import('./gamehub/GamesPage'))
const ForgotPasswordPage = lazyPage(() => import('./password/ForgotPasswordPage'))
const ResetPasswordPage = lazyPage(() => import('./password/ResetPasswordPage'))
const SettingsPage = lazyPage(() => import('./settings/SettingsPage'))
const NotificationsPage = lazyPage(() => import('./notifications/NotificationsPage'))
const SafetyPage = lazyPage(() => import('./safety/SafetyPage'))
const AboutPage = lazyPage(() => import('./safety/AboutPage'))

// Shown for the moment a page's code is downloading.
function PageLoading() {
  return (
    <div className="container-page py-10" role="status" aria-label="Loading page">
      <div className="skeleton h-10 w-56" />
      <div className="skeleton mt-6 h-64" />
    </div>
  )
}

const FooterColumn = ({ title, children }) => (
  <div>
    <h2 className="font-display text-xs font-bold uppercase tracking-widest text-ink">{title}</h2>
    <ul className="mt-3 space-y-2">{children}</ul>
  </div>
)

const FooterLink = ({ to, children }) => (
  <li><Link to={to} className="hover:text-ink">{children}</Link></li>
)

const PROMISES = ['Free, nothing to buy', 'No ads or trackers', 'Never asks for your game password']

// Links, what GamingWeb promises, and who owns what: it is a fan site, not the game makers'.
function Footer() {
  const { user } = useAuth()
  const year = new Date().getFullYear()
  return (
    <footer className="mt-16 border-t border-line bg-surface/40">
      <div className="container-page grid gap-10 py-10 text-sm text-muted md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs">Esports schedules, results, team stats and official streams, free for every fan.</p>
          <ul className="mt-4 space-y-1.5">
            {PROMISES.map((p) => (
              <li key={p} className="flex items-center gap-2 text-xs text-ink/80"><CheckIcon className="size-3.5 shrink-0 text-brand" /> {p}</li>
            ))}
          </ul>
        </div>
        <nav aria-label="Explore">
          <FooterColumn title="Explore">
            <FooterLink to="/games">Games</FooterLink>
            <FooterLink to="/live">Live</FooterLink>
            <FooterLink to="/schedule">Schedule</FooterLink>
            <FooterLink to="/results">Results</FooterLink>
            <FooterLink to="/teams">Teams</FooterLink>
          </FooterColumn>
        </nav>
        <nav aria-label="Help and safety">
          <FooterColumn title="Help & safety">
            <FooterLink to="/safety">Safety center</FooterLink>
            <li><ReportButton kind="problem" label="Report a problem" className="hover:text-ink" /></li>
            <FooterLink to="/settings">Settings</FooterLink>
            {!user && <FooterLink to="/signup">Create account</FooterLink>}
          </FooterColumn>
        </nav>
        <nav aria-label="About">
          <FooterColumn title="About">
            <FooterLink to="/about">About GamingWeb</FooterLink>
            <FooterLink to="/privacy">Privacy</FooterLink>
            <FooterLink to="/terms">Terms</FooterLink>
            <li>
              <a href={SOURCE_CODE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-ink">
                Code on GitHub <ExternalIcon className="size-3.5" />
              </a>
            </li>
          </FooterColumn>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="container-page space-y-2 py-6 text-xs text-subtle">
          <p>
            GamingWeb is an independent fan site. It is not run by, or connected to, Moonton, Riot Games or any team or league.
            Game names, team names and logos belong to their owners. Game artwork © Moonton and © Riot Games, from their official websites.
            Match data from <a href="https://pandascore.co" target="_blank" rel="noopener noreferrer" className="hover:text-ink">PandaScore</a>.
          </p>
          <p>{RIOT_NOTICE}</p>
          <p>© {year > 2026 ? `2026–${year}` : 2026} Top Reh.</p>
        </div>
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
            <Route path="/pickem" element={<Navigate to="/schedule" replace />} /> {/* Pick'em was removed */}
            <Route path="/games" element={<GamesPage />} />
            <Route path="/games/:game" element={<GamePage />} />
            <Route path="/admin/games/:game" element={<ProtectedRoute adminOnly><ManageGame /></ProtectedRoute>} />
            <Route path="/teams/:game/:name" element={<TeamPage />} />
            <Route path="/teams/:name" element={<OldTeamPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/safety" element={<SafetyPage />} />
            <Route path="/about" element={<AboutPage />} />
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
