import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from './api';
import { useAuth } from './auth/useAuth';
import AuthLayout, { AuthLink } from './ui/AuthLayout';

const IMAGE = 'https://images.unsplash.com/photo-1725272413223-9eb0f5d7a6a4?q=80&w=1200&auto=format&fit=crop';

function SignupPage() {
    const navigate = useNavigate();
    const { user, signup } = useAuth();
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (user) {
        return <Navigate to='/user' replace />;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        const username = e.target.username.value.trim();
        const email = e.target.email.value.trim();
        const password = e.target.password.value;
        const profilePictureUrl = e.target.profilePictureUrl.value.trim();

        if (!username || !email || !password) {
            setError('Username, email and password are required.');
            return;
        }
        if (password.length < 8) {
            setError('Password must be at least 8 characters.');
            return;
        }

        setError('');
        setSubmitting(true);
        try {
            await signup({ username, email, password, profilePictureUrl });
            navigate('/user', { replace: true });
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setSubmitting(false);
        }
    }

  return (
    <AuthLayout
      image={IMAGE}
      eyebrow='Join the community'
      title='Create your account'
      subtitle='Like, comment and save posts from players and teams.'
      error={error}
      footer={<>Already have an account? <AuthLink to='/login'>Log in</AuthLink></>}
    >
      <form onSubmit={handleSubmit} className='space-y-4' noValidate>
        <div>
          <label className='label' htmlFor='username'>Username</label>
          <input className='input' id='username' name='username' type='text' autoComplete='username' placeholder='Pick a username' />
        </div>
        <div>
          <label className='label' htmlFor='email'>Email</label>
          <input className='input' id='email' name='email' type='email' autoComplete='email' placeholder='you@example.com' />
        </div>
        <div>
          <label className='label' htmlFor='password'>Password</label>
          <input className='input' id='password' name='password' type='password' autoComplete='new-password' placeholder='At least 8 characters' minLength={8} />
        </div>
        <div>
          <label className='label' htmlFor='profile-picture-url'>
            Profile picture URL <span className='font-normal text-subtle'>(optional)</span>
          </label>
          <input className='input' id='profile-picture-url' name='profilePictureUrl' type='url' placeholder='https://…' />
        </div>
        <button className='btn btn-primary w-full' type='submit' disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default SignupPage
