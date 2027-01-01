import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { profilePath } from '../paths';
import { DownloadIcon } from '../ui/Icons';
import { SettingsBox } from './SettingsCard';
import Switch from './Switch';
import usePreferences from './usePreferences';

function ProfileVisibility() {
  const { user, status, save } = usePreferences();
  const hidden = Boolean(user.privateProfile);
  return (
    <SettingsBox title="Who can see my profile" status={status}>
      <Switch
        id="private-profile"
        label="Private profile"
        about="Others only see your name and picture. Your bio, favourite games, follows and when you joined stay hidden. Your comments are still shown under posts."
        checked={hidden}
        onChange={(on) => save({ privateProfile: on }, on ? 'Your profile is private now' : 'Your profile is public again')}
      />
      <p className="mt-2 text-sm text-muted">
        <Link to={profilePath(user.username)} className="text-brand hover:underline">See your profile</Link> as others see it.
      </p>
    </SettingsBox>
  );
}

// "Download my data": everything kept about the account, as a file.
function DownloadData() {
  const [state, setState] = useState({ busy: false, error: '', done: '' });
  const download = async () => {
    setState({ busy: true, error: '', done: '' });
    try {
      const { data, headers } = await api.get('/me/export', { responseType: 'blob' });
      const name = /filename="([^"]+)"/.exec(headers['content-disposition'] ?? '')?.[1] ?? 'gamingweb-data.json';
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setState({ busy: false, error: '', done: 'Your data was saved as a file.' });
    } catch (err) {
      setState({ busy: false, error: errorMessage(err, 'Could not get your data, please try again.'), done: '' });
    }
  };
  return (
    <SettingsBox
      title="Your data"
      about="Download everything GamingWeb keeps about you: your account, settings, follows, likes, saved posts, comments, sign-ins and reports. Your password is never included."
      status={state}
    >
      <button type="button" onClick={download} disabled={state.busy} className="btn btn-ghost">
        <DownloadIcon className="size-4" /> {state.busy ? 'Preparing…' : 'Download my data'}
      </button>
    </SettingsBox>
  );
}

// Settings > Privacy
export default function PrivacySettings() {
  return (
    <>
      <ProfileVisibility />
      <DownloadData />
      <SettingsBox
        title="What is always private"
        about={<>Your email address, saved posts, notifications, sign-ins and the teams you follow are never shown to anyone. Read the <Link to="/privacy" className="text-brand hover:underline">privacy page</Link> for everything we keep.</>}
      />
    </>
  );
}
