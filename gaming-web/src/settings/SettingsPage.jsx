import { startTransition } from 'react';
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { profilePath } from '../paths';
import Avatar from '../Avatar';
import { BellIcon, ChevronLeftIcon, ChevronRightIcon, DeviceIcon, EyeOffIcon, HelpIcon, LockIcon, LogoutIcon, SettingsIcon, StarIcon, SunIcon, UserIcon } from '../ui/Icons';
import ProfileSettings from './ProfileSettings';
import AppSettings from './AppSettings';
import { AccountSettings, SecuritySettings } from './AccountSettings';
import NotificationSettings from './NotificationSettings';
import DisplaySettings from './DisplaySettings';
import PrivacySettings from './PrivacySettings';
import FollowingSettings from './FollowingSettings';
import HelpSettings from './HelpSettings';

const SECTIONS = {
  profile: { label: 'Profile', about: 'Name, pictures, bio and games', icon: UserIcon, Panel: ProfileSettings },
  account: { label: 'Account', about: 'Email, and deleting your account', icon: SettingsIcon, Panel: AccountSettings },
  security: { label: 'Security', about: 'Password, sign-ins and devices', icon: LockIcon, Panel: SecuritySettings },
  notifications: { label: 'Notifications', about: 'What you hear about, spoilers', icon: BellIcon, Panel: NotificationSettings },
  display: { label: 'Display', about: 'Clock, text size, motion, data', icon: SunIcon, Panel: DisplaySettings },
  privacy: { label: 'Privacy', about: 'Who sees your profile, your data', icon: EyeOffIcon, Panel: PrivacySettings },
  following: { label: 'Following', about: 'Your games and teams', icon: StarIcon, Panel: FollowingSettings },
  app: { label: 'App', about: 'Install, this device, updates', icon: DeviceIcon, Panel: AppSettings },
  help: { label: 'Help & safety', about: 'Safety center, reports, about', icon: HelpIcon, Panel: HelpSettings }
};

// /settings/:section — inside <ProtectedRoute>, so someone is always logged in. On phones /settings is
// the list of sections, like a phone's own settings; wider screens show the list beside the open section.
export default function SettingsPage() {
  const { section } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (section && !Object.hasOwn(SECTIONS, section)) return <Navigate to="/settings" replace />;
  const open = section ?? 'profile';
  const { Panel } = SECTIONS[open];

  // Like the menu's log out: both in one transition, so this page doesn't send people to /login first.
  const logOut = () => startTransition(() => { navigate('/'); logout(); });

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar src={user.profilePictureUrl} name={user.username} className="size-14 rounded-2xl text-xl" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand">Your account</p>
            <h1 className="mt-0.5 font-display text-3xl font-bold sm:text-4xl">Settings</h1>
          </div>
        </div>
        <Link to={profilePath(user.username)} className="btn btn-ghost">View public profile</Link>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Settings" className={`${section ? 'hidden lg:flex' : 'flex'} flex-col gap-1`}>
          {Object.entries(SECTIONS).map(([key, { label, about, icon }]) => {
            const Icon = icon;
            return (
              <NavLink
                key={key}
                to={`/settings/${key}`}
                // With no section chosen, phones show a plain list; wide screens show Profile open.
                className={`flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 transition ${
                  key !== open ? 'border-transparent text-muted hover:bg-surface hover:text-ink' : section ? 'border-brand bg-surface-2 text-ink' : 'border-transparent text-ink lg:border-brand lg:bg-surface-2'
                }`}
                aria-current={key === open ? 'page' : undefined}
              >
                <Icon className="size-5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block truncate text-xs text-subtle">{about}</span>
                </span>
                <ChevronRightIcon className="size-4 shrink-0 text-subtle lg:hidden" />
              </NavLink>
            );
          })}
          <button type="button" onClick={logOut} className="mt-2 flex items-center gap-3 rounded-lg border-l-2 border-transparent px-3 py-2.5 text-left text-muted transition hover:bg-surface hover:text-danger">
            <LogoutIcon className="size-5 shrink-0" />
            <span className="text-sm font-semibold">Log out</span>
          </button>
        </nav>
        <div className={`${section ? '' : 'hidden lg:block'} min-w-0 max-w-2xl space-y-6`}>
          <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand lg:hidden">
            <ChevronLeftIcon className="size-4" /> All settings
          </Link>
          <Panel />
        </div>
      </div>
    </div>
  );
}
