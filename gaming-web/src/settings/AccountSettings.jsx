import { startTransition, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/useAuth';
import { formatLongDate, formatWhen, timeAgo } from '../format';
import { DeviceIcon } from '../ui/Icons';
import useFetch from '../useFetch';
import StrengthMeter from '../password/StrengthMeter';
import SettingsCard, { SettingsBox } from './SettingsCard';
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
          ? 'The owner\'s account cannot be deleted here, because it runs the site.'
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

// Username, when the account was made, and what kind of account it is.
function AccountInfo() {
  const { user } = useAuth();
  const kind = user.owner ? 'Owner' : user.usertype === 'admin' ? 'Admin' : 'Member';
  const rows = [['Username', user.username], ['Account', kind], ['Member since', user.createdAt ? formatLongDate(user.createdAt) : '–']];
  return (
    <SettingsBox title="Your account">
      <dl className="divide-y divide-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 truncate font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted">Change your name and pictures in <Link to="/settings/profile" className="text-brand hover:underline">Profile</Link>. Download your data in <Link to="/settings/privacy" className="text-brand hover:underline">Privacy</Link>.</p>
    </SettingsBox>
  );
}

export const AccountSettings = () => (
  <>
    <AccountInfo />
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
      <div>
        <Field id="new-password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters. Don't reuse your game account's password." value={form.next} onChange={set('next')} />
        <StrengthMeter password={form.next} username={user.username} email={user.email} />
      </div>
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

// The last sign-ins: which browser and when. Nothing else is kept about them.
function RecentSignIns() {
  const { data, loading, error, reload } = useFetch('/me/logins', { initial: null });
  const logins = data?.logins ?? [];
  return (
    <SettingsBox
      title="Recent sign-ins"
      about="The last times someone logged in to your account. Don't recognise one? Change your password, then log out other devices."
    >
      {loading && !data ? (
        <div role="status" aria-label="Loading sign-ins" className="skeleton h-24" />
      ) : error ? (
        <p role="alert" className="text-sm text-danger">{error} <button type="button" onClick={reload} className="font-semibold underline">Try again</button></p>
      ) : logins.length === 0 ? (
        <p className="text-sm text-muted">No sign-ins are recorded yet. They show here from your next log in.</p>
      ) : (
        <ul aria-label="Recent sign-ins" className="divide-y divide-line">
          {logins.map((l, i) => (
            <li key={`${l.at}-${i}`} className="flex items-center gap-3 py-2.5">
              <DeviceIcon className="size-5 shrink-0 text-subtle" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{l.device}</span>
                <span className="block text-xs text-muted" title={new Date(l.at).toLocaleString()}>{formatWhen(l.at)} · {timeAgo(l.at)}</span>
              </span>
              {i === 0 && <span className="chip">Latest</span>}
            </li>
          ))}
        </ul>
      )}
    </SettingsBox>
  );
}

const TIPS = [
  'Use a password only for GamingWeb, never the one of your game account or your email.',
  'GamingWeb will never ask for your password in a message, comment or email.',
  'Log in only at https://top-reh.github.io/Gammehub. Check the address first.',
  'On a shared computer, log out when you are done.'
];

function SecurityTips() {
  return (
    <SettingsBox title="Stay safe">
      <ul className="space-y-2 text-sm text-muted">
        {TIPS.map((tip) => (
          <li key={tip} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" /> {tip}</li>
        ))}
      </ul>
      <Link to="/safety" className="btn btn-ghost btn-sm mt-4">Safety center</Link>
    </SettingsBox>
  );
}

export const SecuritySettings = () => (
  <>
    <PasswordForm />
    <RecentSignIns />
    <Devices />
    <SecurityTips />
  </>
);
