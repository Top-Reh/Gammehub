import React, { startTransition, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from './auth/useAuth'
import Avatar from './Avatar'
import BellLink from './notifications/BellLink'
import Logo from './ui/Logo'
import { CloseIcon, LogoutIcon, MenuIcon, SettingsIcon, ShieldIcon } from './ui/Icons'

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/games', label: 'Games' },
  { to: '/live', label: 'Live' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/results', label: 'Results' },
  { to: '/teams', label: 'Teams' }
];

const navClass = ({ isActive }) =>
  `rounded-lg px-2.5 py-2 text-sm font-medium xl:px-3 transition-colors ${
    isActive ? 'bg-surface-2 text-ink' : 'text-muted hover:text-ink'
  }`;

const Menu = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const handleLogout = () => {
    close();
    // React Router applies navigation in a transition. Logging out in the same transition
    // makes both happen in one render; otherwise a protected page sees "no user" first
    // and redirects to /login instead of home.
    startTransition(() => {
      navigate('/');
      logout();
    });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center gap-6">
        <Logo onClick={close} />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.to === '/'} className={navClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              {isAdmin && (
                <Link to="/admin" title="Dashboard" aria-label="Dashboard" className="btn btn-ghost btn-sm">
                  <ShieldIcon className="size-4" />
                  <span className="hidden xl:inline">Dashboard</span>
                </Link>
              )}
              <Link to="/user" title={user.username} className="flex items-center gap-2 rounded-full p-1 hover:bg-surface-2 xl:pr-3">
                <Avatar src={user.profilePictureUrl} name={user.username} className="size-8 rounded-full text-sm" />
                <span className="hidden max-w-32 truncate text-sm font-medium xl:block">{user.username}</span>
              </Link>
              <BellLink />
              <Link to="/settings" aria-label="Settings" title="Settings" className="btn btn-ghost btn-sm">
                <SettingsIcon className="size-4" />
              </Link>
              <button onClick={handleLogout} className="btn btn-ghost btn-sm" aria-label="Logout">
                <LogoutIcon className="size-4" />
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-ghost btn-sm">Log in</NavLink>
              <NavLink to="/signup" className="btn btn-primary btn-sm">Sign up</NavLink>
            </>
          )}
        </div>

        {user && <BellLink onClick={close} className="ml-auto lg:hidden" />}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className={`${user ? '-ml-3' : 'ml-auto'} rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink lg:hidden`}
        >
          {open ? <CloseIcon className="size-6" /> : <MenuIcon className="size-6" />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-line bg-bg lg:hidden">
          <nav aria-label="Mobile" className="container-page flex flex-col gap-1 py-3">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navClass} onClick={close}>
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/safety" className={navClass} onClick={close}>Safety center</NavLink>
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
              {user ? (
                <>
                  <Link to="/user" onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-surface-2">
                    <Avatar src={user.profilePictureUrl} name={user.username} className="size-8 rounded-full text-sm" />
                    <span className="text-sm font-medium">{user.username}</span>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={close} className="btn btn-ghost justify-start">
                      <ShieldIcon className="size-4" /> Dashboard
                    </Link>
                  )}
                  <Link to="/settings" onClick={close} className="btn btn-ghost justify-start">
                    <SettingsIcon className="size-4" /> Settings
                  </Link>
                  <button onClick={handleLogout} className="btn btn-ghost justify-start">
                    <LogoutIcon className="size-4" /> Log out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={close} className="btn btn-ghost">Log in</Link>
                  <Link to="/signup" onClick={close} className="btn btn-primary">Sign up</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default Menu
