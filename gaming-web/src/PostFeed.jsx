import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage, mediaUrl } from './api';
import { useAuth } from './auth/useAuth';
import Avatar from './Avatar';
import useFetch from './useFetch';
import SectionStatus from './SectionStatus';
import SectionHeader from './ui/SectionHeader';
import UserLink from './ui/UserLink';
import { BookmarkIcon, CommentIcon, HeartIcon, SendIcon, ShareIcon } from './ui/Icons';
import { compactNumber, timeAgo } from './format';

const COMMENTS_PREVIEW = 2;

// 1 image: wide. 2: side by side. 3: big + two stacked. 4: 2x2.
const GRID = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 grid-rows-2',
  4: 'grid-cols-2 grid-rows-2'
};

const PostImages = ({ images, alt }) => {
  if (images.length === 0) return null;
  const shown = images.slice(0, 4);
  return (
    <div className={`grid gap-1.5 overflow-hidden rounded-xl ${GRID[shown.length]} ${shown.length === 1 ? '' : 'aspect-[16/10]'}`}>
      {shown.map((src, i) => (
        <img
          key={`${src}-${i}`}
          src={mediaUrl(src)}
          alt={alt}
          loading="lazy"
          className={`h-full w-full bg-surface-2 object-cover ${shown.length === 1 ? 'max-h-[28rem]' : ''} ${
            shown.length === 3 && i === 0 ? 'row-span-2' : ''
          }`}
        />
      ))}
    </div>
  );
};

const ActionButton = ({ active, activeClass, label, pressedLabel, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={active ? pressedLabel : label}
    aria-pressed={active}
    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-surface-2 ${
      active ? activeClass : 'text-muted hover:text-ink'
    }`}
  >
    {children}
  </button>
);

const PostItem = ({ post, onChange, requireLogin }) => {
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showAllComments, setShowAllComments] = useState(false);
  const [copied, setCopied] = useState(false);

  const run = async (fn) => {
    if (!requireLogin()) return;
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleLike = () => run(async () => onChange((await api.post(`/posts/${post._id}/like`)).data));

  const handleSave = () =>
    run(async () => {
      const { saved } = (await api.post(`/posts/${post._id}/save`)).data;
      onChange({ ...post, savedByMe: saved });
    });

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSending(true);
    await run(async () => {
      onChange((await api.post(`/posts/${post._id}/comments`, { comment })).data);
      setComment('');
      setShowAllComments(true);
    });
    setSending(false);
  };

  // Opens the phone's share sheet when there is one, otherwise copies the link.
  // A share is only counted once it actually happened (not when the sheet is dismissed).
  const handleShare = async () => {
    const url = `${window.location.origin}/#post-${post._id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.caption, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError('Could not share this post.');
      return;
    }
    try {
      const { shares } = (await api.post(`/posts/${post._id}/share`)).data;
      onChange({ ...post, shares });
    } catch {
      // The link was shared; a missed count is not worth an error message.
    }
  };

  const comments = post.comments ?? [];
  const visibleComments = showAllComments ? comments : comments.slice(-COMMENTS_PREVIEW);

  return (
    <article id={`post-${post._id}`} className="card scroll-mt-24 overflow-hidden">
      <div className="space-y-4 p-4 sm:p-5">
        <header className="flex items-center gap-3">
          <UserLink username={post.username} author={post.author} className="shrink-0" aria-label={`${post.username}'s profile`}>
            <Avatar src={post.thumbnail} name={post.username} className="size-10 rounded-full text-sm" />
          </UserLink>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              <UserLink username={post.username} author={post.author}>{post.username}</UserLink>
            </p>
            <p className="text-xs text-muted">{timeAgo(post.postedTime)}</p>
          </div>
        </header>

        <div>
          <h3 className="text-base font-semibold leading-snug sm:text-lg">{post.caption}</h3>
          {post.body && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">{post.body}</p>}
        </div>

        <PostImages images={post.images ?? []} alt={post.caption || post.username} />
      </div>

      <div className="flex items-center gap-1 border-t border-line px-2 py-1.5 sm:px-3">
        <ActionButton active={post.likedByMe} activeClass="text-live" label="Like" pressedLabel="Unlike" onClick={handleLike}>
          <HeartIcon className="size-5" filled={post.likedByMe} />
          <span>{compactNumber(post.likes)}</span>
        </ActionButton>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-muted">
          <CommentIcon className="size-5" />
          <span>Comments ({comments.length})</span>
        </span>
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share post"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ShareIcon className="size-5" />
          <span aria-live="polite">{copied ? 'Link copied' : compactNumber(post.shares ?? 0)}</span>
        </button>
        <div className="ml-auto">
          <ActionButton active={post.savedByMe} activeClass="text-brand" label="Save post" pressedLabel="Remove from saved" onClick={handleSave}>
            <BookmarkIcon className="size-5" filled={post.savedByMe} />
          </ActionButton>
        </div>
      </div>

      <div className="space-y-3 border-t border-line bg-bg/40 px-4 py-4 sm:px-5">
        {comments.length > COMMENTS_PREVIEW && (
          <button type="button" onClick={() => setShowAllComments((v) => !v)} className="text-xs font-medium text-muted hover:text-ink">
            {showAllComments ? 'Show fewer comments' : `View all ${comments.length} comments`}
          </button>
        )}
        {comments.length === 0 && <p className="text-xs text-muted">No comments yet. Be the first!</p>}
        <ul className="space-y-3">
          {visibleComments.map((c) => (
            <li key={c._id} className="flex gap-2.5">
              <UserLink username={c.username} author={c.author} className="shrink-0" aria-label={`${c.username}'s profile`}>
                <Avatar src={c.thumbnail} name={c.username} className="size-7 rounded-full text-xs" />
              </UserLink>
              <div className="min-w-0 rounded-xl rounded-tl-sm bg-surface-2 px-3 py-2">
                <p className="text-xs font-semibold">
                  <UserLink username={c.username} author={c.author}>{c.username}</UserLink>
                </p>
                <p className="break-words text-sm text-ink/90">{c.comment}</p>
              </div>
            </li>
          ))}
        </ul>

        <form onSubmit={handleComment} className="flex items-center gap-2">
          <input
            className="input rounded-full py-2"
            placeholder="Add a comment..."
            aria-label="Add a comment"
            value={comment}
            maxLength={500}
            onChange={(e) => setComment(e.target.value)}
            onFocus={requireLogin}
          />
          <button
            type="submit"
            disabled={sending || !comment.trim()}
            aria-label="Send comment"
            className="btn btn-primary size-9 shrink-0 rounded-full p-0"
          >
            <SendIcon className="size-4" />
          </button>
        </form>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
    </article>
  );
};

function PostSkeleton() {
  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-center gap-3">
        <div className="skeleton size-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-3 w-16" />
        </div>
      </div>
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton aspect-[16/10]" />
    </div>
  );
}

// Feed of all posts.
const PostFeed = ({ title = 'Latest posts' }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Reload when the user logs in or out so likedByMe/savedByMe are right.
  const { data: posts, loading, error, reload, setData: setPosts } = useFetch('/posts', { reloadKey: user?._id ?? null });

  const requireLogin = () => {
    if (user) return true;
    navigate('/login', { state: { from: '/' } });
    return false;
  };

  // Shared links point at /#post-<id>; jump there once the posts are on the page.
  const hasPosts = posts.length > 0;
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (hasPosts && id.startsWith('post-')) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }, [hasPosts]);

  const replacePost = (updated) => setPosts((list) => list.map((p) => (p._id === updated._id ? updated : p)));

  return (
    <section aria-label={title}>
      <SectionHeader title={title} />
      <div className="space-y-6">
        {loading && posts.length === 0 ? (
          <>
            <PostSkeleton />
            <PostSkeleton />
          </>
        ) : (
          <SectionStatus error={error} isEmpty={!loading && posts.length === 0} emptyText="No posts yet." onRetry={reload} />
        )}
        {posts.map((post) => (
          <PostItem key={post._id} post={post} onChange={replacePost} requireLogin={requireLogin} />
        ))}
      </div>
    </section>
  );
};

export default PostFeed;
