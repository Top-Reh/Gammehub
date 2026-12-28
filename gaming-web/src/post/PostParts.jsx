import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import UserLink from '../ui/UserLink';
import { BoltIcon, BookmarkIcon, CommentIcon, SendIcon, ShareIcon, TrashIcon, VerifiedIcon } from '../ui/Icons';
import { compactNumber, timeAgo } from '../format';
import { postPath } from '../paths';

// Avatar + name (with the verified tick) + time. Posts come from the games' accounts, so posts with an
// account behind them are verified.
export function PostAuthor({ post, size = 'size-10' }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserLink username={post.username} author={post.author} className="shrink-0" aria-label={`${post.username}'s profile`}>
        <Avatar src={post.thumbnail} name={post.username} className={`${size} rounded-lg text-sm ring-1 ring-brand/40`} />
      </UserLink>
      <div className="min-w-0 leading-tight">
        <p className="flex items-center gap-1 text-sm">
          <UserLink username={post.username} author={post.author} className="truncate font-semibold">{post.username}</UserLink>
          {post.author && (
            <span title="Verified game account" className="text-brand">
              <VerifiedIcon className="size-4" />
              <span className="sr-only">Verified game account</span>
            </span>
          )}
        </p>
        <p className="mt-0.5 text-xs text-subtle">{timeAgo(post.postedTime)}{post.automatic && ' · Written automatically'}</p>
      </div>
    </div>
  );
}

// [⚡ 128] [💬 12] [↗ 18] ........ [🔖]
// The bolt is a "GG", this site's like. `onComment` focuses the comment box;
// without it the comment button opens the post page.
export function PostActions({ post, actions, onComment }) {
  const { toggleLike, toggleSave, share, copied } = actions;
  const comments = post.commentCount ?? post.comments?.length ?? 0; // lists carry only the latest comments
  const commentInner = (
    <>
      <CommentIcon className="size-4" />
      <span aria-hidden="true">{compactNumber(comments)}</span>
    </>
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggleLike}
        aria-label={post.likedByMe ? 'Unlike' : 'Like'}
        aria-pressed={Boolean(post.likedByMe)}
        title={post.likedByMe ? 'Take back your GG' : 'Give a GG'}
        className="stat-btn"
      >
        <BoltIcon className="size-4" filled={post.likedByMe} />
        <span data-testid="like-count">{post.likes ?? 0}</span>
      </button>
      {onComment ? (
        <button type="button" onClick={onComment} aria-label="Comment" title="Comment" className="stat-btn">{commentInner}</button>
      ) : (
        <Link to={postPath(post._id)} aria-label="Comment" title="Comment" className="stat-btn">{commentInner}</Link>
      )}
      <button type="button" onClick={share} aria-label="Share post" title="Share" className="stat-btn">
        <ShareIcon className="size-4" />
        <span aria-hidden="true">{compactNumber(post.shares ?? 0)}</span>
      </button>
      {copied && <span role="status" className="text-xs font-medium text-brand">Link copied</span>}
      <button
        type="button"
        onClick={toggleSave}
        aria-label={post.savedByMe ? 'Remove from saved' : 'Save post'}
        aria-pressed={Boolean(post.savedByMe)}
        title={post.savedByMe ? 'Saved' : 'Save for later'}
        className="stat-btn ml-auto"
      >
        <BookmarkIcon className="size-4" filled={post.savedByMe} />
      </button>
    </div>
  );
}

// Long text, cut to a few lines with a "more" button.
export function ExpandableText({ text, lines = 'line-clamp-2', className = '' }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = text.length > 120 || text.includes('\n');
  return (
    <div className={className}>
      <p className={`whitespace-pre-line break-words ${open || !long ? '' : lines}`}>{text}</p>
      {long && (
        <button type="button" onClick={() => setOpen((v) => !v)} className="mt-0.5 text-sm font-medium text-brand hover:text-ink">
          {open ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

// One comment: avatar, name, time and text. `compact` is the smaller feed version.
export function Comment({ comment, compact = false, onDelete }) {
  return (
    <li className="group flex gap-3">
      <UserLink username={comment.username} author={comment.author} className="shrink-0" aria-label={`${comment.username}'s profile`}>
        <Avatar src={comment.thumbnail} name={comment.username} className={`${compact ? 'size-7' : 'size-9'} rounded-md text-xs`} />
      </UserLink>
      <div className="min-w-0 flex-1 text-sm">
        <p className="text-xs">
          <UserLink username={comment.username} author={comment.author} className="font-semibold text-ink">{comment.username}</UserLink>
          <span className="text-subtle"> · {timeAgo(comment.postedTime)}</span>
        </p>
        <p className={`mt-0.5 break-words text-ink/90 ${compact ? 'line-clamp-2' : ''}`}>{comment.comment}</p>
      </div>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete comment"
          title="Delete comment"
          className="self-start rounded-md p-1.5 text-subtle transition hover:bg-surface-2 hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          <TrashIcon className="size-4" />
        </button>
      )}
    </li>
  );
}

// Comment box with a send button.
export function CommentForm({ actions, inputRef }) {
  const [text, setText] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (await actions.addComment(text)) setText('');
  };
  return (
    <form onSubmit={submit} className="flex items-center gap-2 rounded-md border border-line bg-bg py-1 pl-3 pr-1 transition focus-within:border-brand/60">
      <input
        ref={inputRef}
        className="min-w-0 flex-1 bg-transparent py-1.5 text-sm placeholder:text-subtle focus:outline-none"
        placeholder="Add a comment..."
        aria-label="Add a comment"
        value={text}
        maxLength={500}
        onChange={(e) => setText(e.target.value)}
        onFocus={actions.requireLogin}
      />
      <button
        type="submit"
        disabled={actions.sending || !text.trim()}
        aria-label="Send comment"
        title="Send"
        className="grid size-8 place-items-center rounded bg-brand text-brand-ink transition hover:brightness-110 disabled:bg-surface-2 disabled:text-subtle"
      >
        <SendIcon className="size-4" />
      </button>
    </form>
  );
}
