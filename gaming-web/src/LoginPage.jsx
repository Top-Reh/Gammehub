import React, { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from './api';
import { useAuth } from './auth/useAuth';

function LoginPage() {

  const navigate = useNavigate();
  const location = useLocation();
  const { user, login } = useAuth();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={location.state?.from || '/user'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const username = e.target.username.value.trim();
    const password = e.target.password.value;
    if (!username || !password) {
      setError('Please enter both username and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
      navigate(location.state?.from || '/user', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className='loginpage w-full h-[83vh] flex flex-row justify-start items-start align-top'>
      <div className='flex-col items-center justify-center bg-black/30 p-8 shadow-md w-1/3 h-full'>
        <h2 className='text-2xl font-bold mb-4'>Login</h2>
        {error && <p role='alert' className='mb-4 w-96 rounded bg-red-500/20 px-3 py-2 text-sm text-red-200'>{error}</p>}
        <form onSubmit={handleSubmit}>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='username'>
                Username
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='username'
                name='username'
                type='text'
                placeholder='Username'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='password'>
                Password
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='password'
                type='password'
                name='password'
                placeholder='Password'
            />
            </div>
            <button
            className='bg-blue-500 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline'
            type='submit'
            disabled={submitting}
            >
            {submitting ? 'Logging in…' : 'Login'}
            </button>
        </form>
      </div>
    </div>
  )
}

export default LoginPage
