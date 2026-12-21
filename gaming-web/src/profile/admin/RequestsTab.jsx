import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../api';
import Avatar from '../../Avatar';
import { timeAgo } from '../../format';
import { profilePath } from '../../paths';
import SectionStatus from '../../SectionStatus';
import useFetch from '../../useFetch';

// Members who asked to become an admin. Only the owner sees this.
export default function RequestsTab({ onChange }) {
  const { data: requests, loading, error: loadError, reload } = useFetch('/admin/requests');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  const decide = async (member, approve) => {
    const question = approve
      ? `Make ${member.username} an admin? They can post, change scores, and suspend or delete members.`
      : `Decline ${member.username}? They can ask again in 14 days.`;
    if (!window.confirm(question)) return;
    setBusy(member._id);
    setError('');
    try {
      await api.patch(`/admin/requests/${member._id}`, { approve });
    } catch (err) {
      setError(errorMessage(err));
    }
    reload();
    onChange?.();
    setBusy(null);
  };

  return (
    <div className="mt-5 space-y-4">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <SectionStatus
        loading={loading}
        loadingText="Loading requests…"
        error={loadError}
        isEmpty={requests.length === 0}
        emptyText="No open requests. Members can ask under Settings → Become an admin."
        onRetry={reload}
      />
      {requests.length > 0 && (
        <ul aria-label="Admin requests" className="card divide-y divide-line">
          {requests.map((m) => (
            <li key={m._id} className="px-4 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Link to={profilePath(m.username)} className="flex min-w-0 items-center gap-3 hover:text-brand">
                  <Avatar src={m.profilePictureUrl} name={m.username} className="size-10 rounded-lg text-sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{m.username}</span>
                    <span className="block text-xs text-subtle">Asked {timeAgo(m.adminRequest.askedAt)} · Joined {timeAgo(m.createdAt)}</span>
                  </span>
                </Link>
                <div className="flex shrink-0 gap-2">
                  <button type="button" disabled={busy === m._id} onClick={() => decide(m, true)} aria-label={`Approve ${m.username}`} className="btn btn-primary btn-sm">Approve</button>
                  <button type="button" disabled={busy === m._id} onClick={() => decide(m, false)} aria-label={`Decline ${m.username}`} className="btn btn-ghost btn-sm hover:text-danger">Decline</button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line break-words text-sm text-muted">{m.adminRequest.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
