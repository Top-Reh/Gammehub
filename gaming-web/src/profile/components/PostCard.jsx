import { mediaUrl } from '../../api';
import { timeAgo, compactNumber } from '../../format';
import { BoltIcon, CommentIcon } from '../../ui/Icons';
import GameTag from '../../ui/GameTag';

// Compact post tile for profile pages. `actions` renders extra buttons on the right.
export default function PostCard({ post, actions }) {
  // Only the post's own images; post.thumbnail is the author's avatar, not a cover.
  const cover = post.images?.[0];
  const commentCount = post.commentCount ?? (Array.isArray(post.comments) ? post.comments.length : post.comments ?? 0);

  return (
    <article className="hud flex h-full flex-col overflow-hidden">
      {cover && (
        <div className="aspect-video shrink-0 overflow-hidden bg-surface-2">
          <img src={mediaUrl(cover)} alt="" loading="lazy" className="size-full object-cover" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        {post.game && <GameTag game={post.game} className="mb-2 self-start" />}
        <h3 className="line-clamp-2 font-display font-semibold text-ink">{post.caption}</h3>
        <p className="mt-1 text-xs text-subtle">
          {post.username && `${post.username} · `}
          {timeAgo(post.postedTime)}
        </p>
        {!cover && post.body && <p className="mt-3 line-clamp-5 whitespace-pre-line text-sm text-muted">{post.body}</p>}

        <div className="mt-auto flex items-center gap-4 pt-4 text-sm text-muted">
          <span className={`flex items-center gap-1.5 ${post.likedByMe ? 'text-brand' : ''}`}>
            <BoltIcon className="size-4" filled={post.likedByMe} />
            {compactNumber(post.likes ?? 0)}
            <span className="sr-only">likes</span>
          </span>
          <span className="flex items-center gap-1.5">
            <CommentIcon className="size-4" />
            {compactNumber(commentCount)}
            <span className="sr-only">comments</span>
          </span>
          {actions && <div className="ml-auto flex items-center gap-1">{actions}</div>}
        </div>
      </div>
    </article>
  );
}
