import React, { startTransition } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from './auth/useAuth'

// Menu link that is underlined while its page is open.
const MenuLink = ({ to, children }) => (
  <li className='text-[18px] font-semibold'>
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) => (isActive ? 'underline decoration-green-400 decoration-2 underline-offset-8' : '')}
    >
      {children}
    </NavLink>
  </li>
);

const Menu = () => {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    // React Router applies navigation in a transition. Logging out in the same transition
    // makes both happen in one render; otherwise a protected page sees "no user" first
    // and redirects to /login instead of home.
    startTransition(() => {
      navigate('/');
      logout();
    });
  };

  return (
    <div className='w-full h-16 p-5 pl-0 pr-0 bg-gray-500 flex items-center justify-center'>
        <div className='w-10/12 h-full flex items-center justify-between'>
            <Link to='/' className='text-2xl text-white'>Gaming Web</Link>
            <nav aria-label='Main'>
              <ol className='flex gap-8'>
                  <MenuLink to='/'>Home</MenuLink>
                  <MenuLink to='/schedule'>Schedule</MenuLink>
                  <MenuLink to='/live'>Live</MenuLink>
                  {!user && (
                    <>
                      <MenuLink to='/login'>Login</MenuLink>
                      <MenuLink to='/signup'>Sign Up</MenuLink>
                    </>
                  )}
              </ol>
            </nav>
            <div className='flex gap-4 items-center'>
              {user && (
                <>
                  <Link to="/user" className='text-[18px] font-semibold' title={user.username}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6 cursor-pointer">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                    </svg>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className='text-[18px] font-semibold' title='Admin'>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6 cursor-pointer">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975m11.963 0a9 9 0 1 0-11.963 0m11.963 0A8.966 8.966 0 0 1 12 21a8.966 8.966 0 0 1-5.982-2.275M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                      </svg>
                    </Link>
                  )}
                  <button onClick={handleLogout} className='text-[16px] font-semibold cursor-pointer'>Logout</button>
                </>
              )}
            </div>
        </div>
    </div>
  )
}

export default Menu
