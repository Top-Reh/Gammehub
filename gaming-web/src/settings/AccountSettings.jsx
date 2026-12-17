import { startTransition, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/useAuth';
import SettingsCard from './SettingsCard';
import useSave from './useSave';

const Field = ({ id, label, value, onChange, hint, ...input }) => (
  <div>
    <label className="label" htmlFor={id}>{label}</label>
    <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="input" {...input} />
    {hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>}
  </div>
);

function EmailForm() {
  const { user, updateUser } = useAuth();
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState('');
  const { status, run, fail, clear } = useSave();

  const save = async () => {
    if (!password) return fail('Enter your current password to confirm.');
    const ok = await run(async () => updateUser((await api.put('/me/email', { email, currentPassword: password })).data), 'Email changed');
    if (ok) setPassword('');
  };

  return (
    <SettingsCard title="Email" about="Only you can see this." onSubmit={save} button="Change email" disabled={email.trim().toLowerCase() === user.email} {...status}>
      <Field id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(v) => { setEmail(v); clear(); }} />
      <Field id="email-password" label="Current password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
    </SettingsCard>
  );
}

function DeleteAccount() {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const { status, run, fail, clear } = useSave();

  const remove = async () => {
    if (!password) return fail('Enter your current password to confirm.');
    if (!window.confirm('Delete your account for good? This cannot be undone.')) return;
    const ok = await run(() => api.delete('/me', { data: { currentPassword: password } }));
    // Both in one transition, like the menu's log out, so this page doesn't redirect to /login first.
    if (ok) startTransition(() => { navigate('/'); logout(); });
  };

  return (
    <SettingsCard
      danger
      title="Delete account"
      about={
        isAdmin
          ? 'Admin accounts cannot be deleted here. Ask another admin to make you a member first.'
          : 'This removes your profile, photos, comments, likes and saved posts for good.'
      }
      onSubmit={remove}
      button="Delete my account"
      disabled={isAdmin}
      {...status}
    >
      {!isAdmin && <Field id="delete-password" label="Current password" type="password" autoComplete="current-password" value={password} onChange={(v) => { setPassword(v); clear(); }} />}
    </SettingsCard>
  );
}

export const AccountSettings = () => (
  <>
    <EmailForm />
    <DeleteAccount />
  </>
);

function PasswordForm() {
  const { user, replaceToken } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', repeat: '' });
  const { status, run, fail, clear } = useSave();
  const set = (key) => (value) => { clear(); setForm((prev) => ({ ...prev, [key]: value })); };

  const save = async () => {
    if (!form.current) return fail('Enter your current password.');
    if (form.next.length < 8) return fail('The new password must be at least 8 characters.');
    if (form.next !== form.repeat) return fail('The new passwords do not match.');
    const ok = await run(
      async () => replaceToken((await api.put('/me/password', { currentPassword: form.current, newPassword: form.next })).data.token),
      'Password changed'
    );
    if (ok) setForm({ current: '', next: '', repeat: '' });
  };

  return (
    <SettingsCard title="Password" about="Changing it logs you out on your other devices." onSubmit={save} button="Change password" {...status}>
      {/* lets password managers know which account this is */}
      <input type="text" name="username" autoComplete="username" value={user.username} readOnly hidden />
      <Field id="current-password" label="Current password" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} />
      <Field id="new-password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." value={form.next} onChange={set('next')} />
      <Field id="repeat-password" label="Repeat new password" type="password" autoComplete="new-password" value={form.repeat} onChange={set('repeat')} />
    </SettingsCard>
  );
}

function Devices() {
  const { replaceToken } = useAuth();
  const { status, run } = useSave();
  const save = () => run(async () => replaceToken((await api.post('/me/logout-others')).data.token), 'Other devices are logged out');
  return (
    <SettingsCard
      title="Other devices"
      about="Lost a phone, or used a shared computer? Log out everywhere except here."
      onSubmit={save}
      button="Log out other devices"
      {...status}
    />
  );
}

export const SecuritySettings = () => (
  <>
    <PasswordForm />
    <Devices />
  </>
);
