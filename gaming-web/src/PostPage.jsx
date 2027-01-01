import { useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from './auth/useAuth';
import useFetch from './useFetch';
import { mediaUrl } from './api';
import SectionStatus from './SectionStatus';
import SectionHeader from './ui/SectionHeader';
import GameTag, { GameBadge } from './ui/GameTag';
import PostMatches from './post/PostMatches';
import PostMedia from './post/PostMedia';
import usePostActions from './post/usePostActions';
import { Comment, CommentForm, PostActions, PostAuthor } from './post/PostParts';
import { BoltIcon, CommentIcon } from './ui/Icons';
import { compactNumber, formatLongDate, timeAgo } from './format';
import { gameStyle } from './games';
import { postPath } from './paths';

const NotFound = () => (
  <div className="hud px-6 py-16 text-center">
    <h1 className="font-display text-2xl font-semibold">Post not found</h1>
    <p className="mt-2 text-sm text-muted">It may have been deleted.</p>
    <Link to="/" className="btn btn-primary mt-6">Back to home</Link>
  </div>
);

function PostView({ post, onChange }) {
  const actions = usePostActions(post, onChange);
  const commentInput = useRef(null);
  const images = post.images ?? [];
  const comments = post.comments ?? [];

  return (
    <div className="min-w-0 space-y-6">
      <article className="hud overflow-hidden" style={post.game ? { '--hud': gameStyle(post.game).color } : undefined}>
        {images.length > 0 && (
          <PostMedia images={images} alt={post.caption || post.username} onDoubleTap={actions.likeOnce} fit="contain" className="border-b border-line" />
        )}
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <GameTag game={post.game} />
            <span className="eyebrow">{formatLongDate(post.postedTime)}</span>
          </div>
          <h1 className="mt-3 break-words font-display text-2xl font-bold leading-tight sm:text-3xl">{post.caption}</h1>
          <div className="mt-5 border-y border-line py-4">
            <PostAuthor post={post} size="size-11" />
          </div>
          {post.body && <p className="mt-5 whitespace-pre-line break-words leading-relaxed text-ink/90">{post.body}</p>}
          <PostMatches post={post} />
          <div className="mt-6">
            <PostActions post={post} actions={actions} onComment={() => commentInput.current?.focus()} />
          </div>
          {actions.error && <p role="alert" className="mt-3 text-sm text-danger">{actions.error}</p>}
        </div>
      </article>

      <section aria-labelledby="discussion" className="hud p-5 sm:p-7">
        <h2 id="discussion" className="flex items-center gap-2 font-display text-lg font-semibold">
          Discussion <span className="chip font-sans">{comments.length}</span>
        </h2>
        <div className="mt-4">
          <CommentForm actions={actions} inputRef={commentInput} />
        </div>
        {comments.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No comments yet. Start the conversation.</p>
        ) : (
          <ul className="mt-6 space-y-5" aria-label="Comments">
            {/* newest first */}
            {[...comments].reverse().map((c) => (
              <Comment key={c._id} comment={c} postId={post._id} onDelete={actions.canDelete(c) ? () => actions.deleteComment(c._id) : undefined} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// One row in the "More posts" list: small cover (or game badge) + title + stats.
function MorePostRow({ post }) {
  const cover = post.images?.[0];
  return (
    <li>
      <Link
        to={postPath(post._id)}
        aria-label={`${post.caption} by ${post.username}`}
        className="group flex gap-3 rounded-md p-2 transition hover:bg-surface-2"
      >
        <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded bg-surface-2 ring-1 ring-line">
          {cover ? (
            <img src={mediaUrl(cover)} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
          ) : (
            <div className="grid size-full place-items-center bg-gradient-to-br from-surface-2 to-bg">
              <GameBadge game={post.game || post.caption} className="h-9 min-w-9 text-[10px]" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-brand">{post.caption}</p>
          <p className="mt-1 truncate text-xs text-subtle">{post.username} · {timeAgo(post.postedTime)}</p>
          <p className="mt-1 flex items-center gap-3 text-xs text-muted">
            <span className="flex items-center gap-1"><BoltIcon className="size-3.5" />{compactNumber(post.likes ?? 0)}</span>
            <span className="flex items-center gap-1"><CommentIcon className="size-3.5" />{compactNumber(post.comments?.length ?? 0)}</span>
          </p>
        </div>
      </Link>
    </li>
  );
}

// "More posts" next to the post, posts about the same game first.
function MorePosts({ current }) {
  const { data: posts } = useFetch('/posts', { params: { limit: 12 } });
  const sameGame = (p) => Number(Boolean(current.game) && p.game === current.game);
  const others = posts
    .filter((p) => p._id !== current._id)
    .sort((a, b) => sameGame(b) - sameGame(a))
    .slice(0, 8);
  if (others.length === 0) return null;
  return (
    <section aria-label="More posts">
      <SectionHeader title="More posts" link="/" linkText="Feed" />
      <ul className="-mx-2 -mt-2 space-y-1">
        {others.map((p) => <MorePostRow key={p._id} post={p} />)}
      </ul>
    </section>
  );
}

// /posts/:id
export default function PostPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: post, loading, error, reload, setData } = useFetch(`/posts/${id}`, { initial: null, reloadKey: user?._id ?? null });

  return (
    <div className="container-page py-6 sm:py-10">
      {error === 'Post not found' || error === 'Invalid post id' ? (
        <NotFound />
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !post ? (
        <div role="status" aria-label="Loading post" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="skeleton h-[min(75vh,44rem)]" />
          <div className="skeleton h-96" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <PostView key={post._id} post={post} onChange={setData} />
          <aside className="min-w-0">
            <MorePosts current={post} />
          </aside>
        </div>
      )}
    </div>
  );
}
