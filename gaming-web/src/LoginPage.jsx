import React, { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from './api';
import { useAuth } from './auth/useAuth';
import AuthLayout, { AuthLink } from './ui/AuthLayout';

const IMAGE = 'https://images.unsplash.com/photo-1732631486871-267980e49951?q=80&w=1200&auto=format&fit=crop';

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
    <AuthLayout
      image={IMAGE}
      eyebrow='Welcome back'
      title='Log in'
      subtitle='Pick up where you left off.'
      error={error}
      footer={<>New here? <AuthLink to='/signup'>Create an account</AuthLink></>}
    >
      <form onSubmit={handleSubmit} className='space-y-4' noValidate>
        <div>
          <label className='label' htmlFor='username'>Username</label>
          <input className='input' id='username' name='username' type='text' autoComplete='username' placeholder='Your username' />
        </div>
        <div>
          <label className='label' htmlFor='password'>Password</label>
          <input className='input' id='password' name='password' type='password' autoComplete='current-password' placeholder='Your password' />
        </div>
        <button className='btn btn-primary w-full' type='submit' disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default LoginPage
