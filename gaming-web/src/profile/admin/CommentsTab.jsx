import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../api';
import Avatar from '../../Avatar';
import { timeAgo } from '../../format';
import { postPath } from '../../paths';
import SectionStatus from '../../SectionStatus';
import { TrashIcon } from '../../ui/Icons';
import UserLink from '../../ui/UserLink';
import useFetch from '../../useFetch';

// The newest comments across all posts, so spam is easy to find and delete.
export default function CommentsTab({ onChange }) {
  const { data: comments, loading, error: loadError, reload, setData } = useFetch('/admin/comments');
  const [error, setError] = useState('');

  const remove = async (c) => {
    if (!window.confirm(`Delete this comment by ${c.username}?`)) return;
    setError('');
    try {
      await api.delete(`/posts/${c.post._id}/comments/${c._id}`);
      setData((list) => list.filter((x) => x._id !== c._id));
      onChange?.();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="mt-5 space-y-3">
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <SectionStatus loading={loading} loadingText="Loading comments…" error={loadError} isEmpty={comments.length === 0} emptyText="No comments yet." onRetry={reload} />
      {comments.length > 0 && (
        <ul className="card divide-y divide-line" aria-label="Newest comments">
          {comments.map((c) => (
            <li key={c._id} className="flex gap-3 px-4 py-3">
              <Avatar src={c.thumbnail} name={c.username} className="size-9 rounded-md text-xs" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-xs text-subtle">
                  <UserLink username={c.username} author={c.author} className="font-semibold text-ink">{c.username}</UserLink> · {timeAgo(c.postedTime)} · on{' '}
                  <Link to={postPath(c.post._id)} className="text-muted hover:text-brand">{c.post.caption}</Link>
                </p>
                <p className="mt-1 break-words">{c.comment}</p>
              </div>
              <button type="button" onClick={() => remove(c)} aria-label={`Delete comment by ${c.username}`} title="Delete comment" className="self-start rounded-md p-1.5 text-subtle hover:bg-surface-2 hover:text-danger">
                <TrashIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
