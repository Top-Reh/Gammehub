import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from './api';
import { useAuth } from './auth/useAuth';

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
    <div className='signuppage w-full h-[83vh] flex flex-row justify-start items-start align-top'>
      <div className='flex-col items-center justify-center bg-black/30 p-8 shadow-md w-1/3 h-full'>
        <h2 className='text-2xl font-bold mb-4'>Sign Up</h2>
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
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='email'>
                Email
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='email'
                name='email'
                type='email'
                placeholder='Email'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='password'>
                Password
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='password'
                name='password'
                type='password'
                placeholder='At least 8 characters'
                minLength={8}
            />
            </div>
            <div className='mb-4'>
            <label className='block text-white-700 text-sm font-bold mb-2' htmlFor='profile-picture-url'>
                Profile Picture URL
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-white-700 leading-tight focus:outline-none focus:shadow-outline'
                id='profile-picture-url'
                name='profilePictureUrl'
                type='text'
                placeholder='Profile Picture URL'
            />
            </div>
            <button
            className='bg-blue-500 hover:bg-blue-700 disabled:opacity-50 text-black font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline'
            type='submit'
            disabled={submitting}
            >
            {submitting ? 'Creating account…' : 'Sign Up'}
            </button>
        </form>
      </div>
    </div>
  )
}

export default SignupPage
