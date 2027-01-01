import { useState } from 'react';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';

// The switches of Settings > Notifications and Privacy, saved as soon as they change
// (PUT /me/preferences). A switch moves at once; if saving fails it moves back and says why.
export default function usePreferences() {
  const { user, updateUser } = useAuth();
  const [status, setStatus] = useState({ error: '', done: '' });

  const save = async (changes, message = 'Saved') => {
    const before = user;
    updateUser((u) => (u ? { ...u, ...changes, ...(changes.notify && { notify: { ...(u.notify ?? {}), ...changes.notify } }) } : u));
    setStatus({ error: '', done: '' });
    try {
      const { data } = await api.put('/me/preferences', changes);
      updateUser(data);
      setStatus({ error: '', done: message });
    } catch (err) {
      updateUser(before);
      setStatus({ error: errorMessage(err, 'Could not save that, please try again.'), done: '' });
    }
  };

  return { user, status, save };
}

// Notification switches are on until someone turns them off.
export const isOn = (user, key) => user?.notify?.[key] !== false;
