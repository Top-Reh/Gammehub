import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { errorMessage } from './api';
import { useAuth } from './auth/useAuth';
import AuthLayout, { AuthLink } from './ui/AuthLayout';
import ImagePicker from './ui/ImagePicker';
import { saveProfile } from './settings/profileApi';
import { officialArt } from './gamehub/officialArt';
import StrengthMeter from './password/StrengthMeter';

const IMAGE = officialArt('Mobile Legends').wallpaper;

function SignupPage() {
    const navigate = useNavigate();
    const { user, signup, updateUser } = useAuth();
    const [avatar, setAvatar] = useState('');
    const [typed, setTyped] = useState({ username: '', email: '', password: '' });
    const type = (e) => setTyped((t) => ({ ...t, [e.target.name]: e.target.value }));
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
            await signup({ username, email, password, profilePictureUrl: typeof avatar === 'string' ? avatar : '' });
            // A chosen file needs an account to belong to, so it goes up right after. If that fails
            // the account still exists and the picture can be added in Settings.
            if (avatar.file) await saveProfile({ avatar }).then(updateUser).catch(() => {});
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
          <input className='input' id='username' name='username' type='text' autoComplete='username' placeholder='Pick a username' onChange={type} />
        </div>
        <div>
          <label className='label' htmlFor='email'>Email</label>
          <input className='input' id='email' name='email' type='email' autoComplete='email' placeholder='you@example.com' onChange={type} />
          <p className='mt-1.5 text-xs text-subtle'>Only used to reset your password. Never shown to anyone.</p>
        </div>
        <div>
          <label className='label' htmlFor='password'>Password</label>
          <input className='input' id='password' name='password' type='password' autoComplete='new-password' placeholder='At least 8 characters' minLength={8} onChange={type} aria-describedby='password-strength' />
          <StrengthMeter id='password-strength' password={typed.password} username={typed.username} email={typed.email} />
        </div>
        <ImagePicker id='avatar' label='Profile picture' hint='Optional. You can add or change it later.' shape='avatar' maxSide={512} value={avatar} onChange={setAvatar} />
        <button className='btn btn-primary w-full' type='submit' disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className='text-center text-xs text-subtle'>
          By creating an account you confirm you are 13 or older and agree to the <Link to='/terms' className='text-muted underline hover:text-ink'>terms</Link> and <Link to='/privacy' className='text-muted underline hover:text-ink'>privacy</Link> rules.
        </p>
      </form>
    </AuthLayout>
  )
}

export default SignupPage
