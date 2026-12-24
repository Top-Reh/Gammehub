import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { profilePath } from '../paths';
import ProfileSettings from './ProfileSettings';
import AdminRequest from './AdminRequest';
import AppSettings from './AppSettings';
import { AccountSettings, SecuritySettings } from './AccountSettings';

const SECTIONS = {
  profile: { label: 'Profile', about: 'Name, photos, bio and games', Panel: ProfileSettings },
  account: { label: 'Account', about: 'Email and deleting your account', Panel: AccountSettings },
  security: { label: 'Security', about: 'Password and devices', Panel: SecuritySettings },
  app: { label: 'Notifications & app', about: 'Phone notifications, installing', Panel: AppSettings },
  admin: { label: 'Become an admin', about: 'Ask to post on this site', Panel: AdminRequest, membersOnly: true }
};

// /settings/:section — inside <ProtectedRoute>, so someone is always logged in.
export default function SettingsPage() {
  const { section = 'profile' } = useParams();
  const { user, isAdmin } = useAuth();
  if (!Object.hasOwn(SECTIONS, section)) return <Navigate to="/settings" replace />;
  const { Panel } = SECTIONS[section];

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand">Your account</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Settings</h1>
        </div>
        <Link to={profilePath(user.username)} className="btn btn-ghost">View public profile</Link>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Settings" className="hide-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
          {Object.entries(SECTIONS).filter(([, s]) => !(s.membersOnly && isAdmin)).map(([key, { label, about }]) => (
            <NavLink
              key={key}
              to={`/settings/${key}`}
              className={`shrink-0 rounded-lg border-l-2 px-4 py-2.5 transition ${
                key === section ? 'border-brand bg-surface-2 text-ink' : 'border-transparent text-muted hover:bg-surface hover:text-ink'
              }`}
              aria-current={key === section ? 'page' : undefined}
            >
              <span className="block text-sm font-semibold">{label}</span>
              <span className="hidden text-xs text-subtle lg:block">{about}</span>
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 max-w-2xl space-y-6">
          <Panel />
        </div>
      </div>
    </div>
  );
}
