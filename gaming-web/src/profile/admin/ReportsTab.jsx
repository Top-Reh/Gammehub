import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../api';
import Avatar from '../../Avatar';
import { timeAgo } from '../../format';
import { postPath, profilePath } from '../../paths';
import SectionStatus from '../../SectionStatus';
import { reasonLabel } from '../../safety/reasons';
import { CheckIcon, FlagIcon, TrashIcon } from '../../ui/Icons';
import useFetch from '../../useFetch';

const KIND = { comment: 'Comment', user: 'Profile', problem: 'Problem' };

// What people reported: scam and spam comments, profiles, and problems with the site.
// Deal with each one, then mark it done.
export default function ReportsTab({ onChange }) {
  const [status, setStatus] = useState('open');
  const { data: reports, loading, error: loadError, reload, setData } = useFetch('/admin/reports', { params: { status } });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  const act = async (report, work) => {
    setError('');
    setBusy(report._id);
    try {
      await work();
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const mark = (report, next) =>
    act(report, async () => {
      await api.patch(`/admin/reports/${report._id}`, { status: next });
      setData((list) => list.filter((r) => r._id !== report._id));
    });
  const deleteComment = (report) => {
    if (!window.confirm(`Delete this comment by ${report.user?.username ?? 'this member'}?`)) return;
    act(report, async () => {
      try {
        await api.delete(`/posts/${report.post._id}/comments/${report.comment}`);
      } catch (err) {
        if (err.response?.status !== 404) throw err; // already gone
      }
      await api.patch(`/admin/reports/${report._id}`, { status: 'done' });
      setData((list) => list.filter((r) => r._id !== report._id));
    });
  };
  const suspend = (report) => {
    if (!window.confirm(`Suspend ${report.user.username}? They can no longer log in or comment.`)) return;
    act(report, async () => {
      await api.patch(`/admin/users/${report.user._id}`, { banned: true });
      setData((list) => list.map((r) => (r.user?._id === report.user._id ? { ...r, user: { ...r.user, banned: true } } : r)));
    });
  };

  return (
    <div className="mt-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Reports from members. Only admins see them; the person reported is never told who sent one.</p>
        <div role="group" aria-label="Show" className="flex gap-1 rounded-lg border border-line p-1">
          {[['open', 'To do'], ['done', 'Done']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={`rounded-md px-3 py-1 text-sm font-medium ${status === value ? 'bg-surface-2 text-ink' : 'text-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <SectionStatus loading={loading} loadingText="Loading reports…" error={loadError} isEmpty={reports.length === 0} emptyText={status === 'open' ? 'Nothing to look at. All reports are dealt with.' : 'No finished reports yet.'} onRetry={reload} />
      {/* While the other list loads, don't show the old one under the new name. */}
      {!loading && reports.length > 0 && (
        <ul className="card divide-y divide-line" aria-label={status === 'open' ? 'Open reports' : 'Finished reports'}>
          {reports.map((r) => (
            <li key={r._id} className="space-y-2 px-4 py-4">
              <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
                <span className="inline-flex items-center gap-1 rounded bg-danger/15 px-1.5 py-0.5 font-semibold uppercase tracking-wider text-danger">
                  <FlagIcon className="size-3.5" /> {KIND[r.kind]}
                </span>
                {r.reason && <span className="font-semibold text-ink">{reasonLabel(r.reason)}</span>}
                <span>· {r.reporter ? <Link to={profilePath(r.reporter.username)} className="hover:text-brand">{r.reporter.username}</Link> : 'a deleted account'} · {timeAgo(r.createdAt)}</span>
              </p>

              {r.user && (
                <p className="flex items-center gap-2 text-sm">
                  <Avatar src={r.user.profilePictureUrl} name={r.user.username} className="size-7 rounded-md text-xs" />
                  <Link to={profilePath(r.user.username)} className="font-semibold hover:text-brand">{r.user.username}</Link>
                  {r.user.banned && <span className="chip border-danger/40 text-danger">Suspended</span>}
                </p>
              )}
              {r.text && <blockquote className="break-words rounded-lg border-l-2 border-danger/60 bg-bg/60 px-3 py-2 text-sm text-ink/90">{r.text}</blockquote>}
              {r.post && <p className="text-xs text-muted">On <Link to={postPath(r.post._id)} className="text-brand hover:underline">{r.post.caption}</Link></p>}
              {r.message && <p className="break-words text-sm text-muted">“{r.message}”</p>}
              {r.page && <p className="text-xs text-muted">Page: <Link to={r.page} className="text-brand hover:underline">{r.page}</Link></p>}

              <div className="flex flex-wrap gap-2 pt-1">
                {r.kind === 'comment' && r.post && status === 'open' && (
                  <button type="button" disabled={busy === r._id} onClick={() => deleteComment(r)} className="btn btn-ghost btn-sm hover:text-danger">
                    <TrashIcon className="size-4" /> Delete comment
                  </button>
                )}
                {r.user && !r.user.banned && status === 'open' && (
                  <button type="button" disabled={busy === r._id} onClick={() => suspend(r)} className="btn btn-ghost btn-sm hover:text-danger">Suspend {r.user.username}</button>
                )}
                <button type="button" disabled={busy === r._id} onClick={() => mark(r, status === 'open' ? 'done' : 'open')} className="btn btn-ghost btn-sm">
                  {status === 'open' ? <><CheckIcon className="size-4" /> Mark as done</> : 'Open again'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
