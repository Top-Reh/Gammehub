import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../api';
import { useAuth } from '../../auth/useAuth';
import Avatar from '../../Avatar';
import { timeAgo } from '../../format';
import { profilePath } from '../../paths';
import SectionStatus from '../../SectionStatus';
import useFetch from '../../useFetch';

const FILTERS = [['all', 'Everyone'], ['admins', 'Admins'], ['suspended', 'Suspended']];

// Search members, change who is an admin, suspend or delete accounts.
export default function MembersTab({ onChange }) {
  const { user: me } = useAuth();
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState({ q: '', filter: 'all', page: 1 });
  const { data, loading, error: loadError, reload } = useFetch('/admin/users', { params: query, initial: { users: [], total: 0, pages: 1 } });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  const act = async (member, question, request) => {
    if (question && !window.confirm(question)) return;
    setBusy(member._id);
    setError('');
    try {
      await request();
      reload();
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(null);
  };

  const actions = (m) => {
    if (m._id === me._id) return <span className="text-xs text-subtle">This is you</span>;
    if (m.official) return me.owner ? <Link to="/admin/official" className="btn btn-ghost btn-sm">Manage</Link> : null;
    const button = (label, question, request, className = '') => (
      <button type="button" disabled={busy === m._id} aria-label={`${label} ${m.username}`} className={`btn btn-ghost btn-sm ${className}`} onClick={() => act(m, question, request)}>
        {label}
      </button>
    );
    const patch = (body) => () => api.patch(`/admin/users/${m._id}`, body);
    // Only the owner changes who is an admin.
    if (m.usertype === 'admin') return me.owner && button('Remove admin', `Remove ${m.username} as an admin?`, patch({ usertype: 'user' }));
    return (
      <>
        {me.owner && !m.banned && button('Make admin', `Make ${m.username} an admin? They can post, change scores, and suspend or delete members.`, patch({ usertype: 'admin' }))}
        {m.banned
          ? button('Restore', '', patch({ banned: false }))
          : button('Suspend', `Suspend ${m.username}? They are logged out and can't log in until you restore them.`, patch({ banned: true }))}
        {button('Delete', `Delete ${m.username}'s account, comments and likes? This cannot be undone.`, () => api.delete(`/admin/users/${m._id}`), 'hover:text-danger')}
      </>
    );
  };

  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form role="search" className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); setQuery({ ...query, q: typed.trim(), page: 1 }); }}>
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={30} placeholder="Search by username" aria-label="Search members" className="input" />
          <button type="submit" className="btn btn-ghost">Search</button>
        </form>
        <div className="flex gap-1" role="group" aria-label="Show">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={query.filter === key}
              onClick={() => setQuery({ ...query, filter: key, page: 1 })}
              className={`btn btn-sm ${query.filter === key ? 'bg-surface-2 text-ink' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <SectionStatus loading={loading} loadingText="Loading members…" error={loadError} isEmpty={data.users.length === 0} emptyText="No members match." onRetry={reload} />

      {data.users.length > 0 && (
        <ul aria-label="Members" className={`card divide-y divide-line ${loading ? 'opacity-60' : ''}`}>
          {data.users.map((m) => (
            <li key={m._id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <Link to={profilePath(m.username)} className="flex min-w-0 items-center gap-3 hover:text-brand">
                <Avatar src={m.profilePictureUrl} name={m.username} className="size-10 rounded-lg text-sm" />
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold">{m.username}</span>
                    {m.usertype === 'admin' && <span className="chip border-brand/40 text-brand">{m.official ? 'Official' : m.owner ? 'Owner' : 'Admin'}</span>}
                    {m.banned && <span className="chip border-danger/40 text-danger">Suspended</span>}
                  </span>
                  <span className="block text-xs text-subtle">Joined {timeAgo(m.createdAt)}</span>
                </span>
              </Link>
              <div className="flex shrink-0 flex-wrap gap-2">{actions(m)}</div>
            </li>
          ))}
        </ul>
      )}
      {data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm text-muted">
          <button type="button" className="btn btn-ghost btn-sm" disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
          Page {query.page} of {data.pages}
          <button type="button" className="btn btn-ghost btn-sm" disabled={query.page >= data.pages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
        </div>
      )}
    </div>
  );
}
