import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './auth/useAuth';
import usePaged from './usePaged';
import LoadMore from './ui/LoadMore';
import { useGames } from './gamehub/useGames';
import SectionStatus from './SectionStatus';
import SectionHeader from './ui/SectionHeader';
import GameTag from './ui/GameTag';
import GameChips from './ui/GameChips';
import PostMatches from './post/PostMatches';
import PostMedia from './post/PostMedia';
import usePostActions from './post/usePostActions';
import { Comment, CommentForm, ExpandableText, PostActions, PostAuthor } from './post/PostParts';
import { ALL_GAMES, gameStyle } from './games';
import { postPath } from './paths';

const COMMENTS_PREVIEW = 2;

// One post in the feed: author and game, a big title, the text, media,
// a stat bar and the newest comments.
function FeedPost({ post, onChange }) {
  const actions = usePostActions(post, onChange);
  const commentInput = useRef(null);
  const images = post.images ?? [];
  const comments = post.comments ?? [];
  // Lists carry only the latest comments, and how many there are in all.
  const commentTotal = post.commentCount ?? comments.length;

  return (
    <article
      id={`post-${post._id}`}
      className="hud scroll-mt-24 overflow-hidden"
      style={post.game ? { '--hud': gameStyle(post.game).color } : undefined}
    >
      <div className="p-4 sm:p-5">
        <header className="flex items-start justify-between gap-3">
          <PostAuthor post={post} />
          {/* A game's own post already shows the game's name as its author. */}
          {post.game !== post.username && <GameTag game={post.game} className="mt-1" />}
        </header>

        <h3 className="mt-4 break-words font-display text-xl font-semibold leading-snug sm:text-[1.375rem]">
          <Link to={postPath(post._id)} className="transition-colors hover:text-brand">{post.caption}</Link>
        </h3>
        <ExpandableText text={post.body} className="mt-1.5 text-sm text-muted" />
        <PostMatches post={post} limit={4} />

        {images.length > 0 && (
          <PostMedia
            images={images}
            alt={post.caption || post.username}
            onDoubleTap={actions.likeOnce}
            className="mt-4 overflow-hidden rounded-md ring-1 ring-line"
          />
        )}

        <div className="mt-4">
          <PostActions post={post} actions={actions} onComment={() => commentInput.current?.focus()} />
        </div>
      </div>

      <div className="space-y-3 border-t border-line bg-bg/40 px-4 py-4 sm:px-5">
        {comments.length > 0 && (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Latest comments</p>
              {commentTotal > COMMENTS_PREVIEW && (
                <Link to={postPath(post._id)} className="text-xs font-medium text-muted hover:text-brand">
                  View all {commentTotal} comments
                </Link>
              )}
            </div>
            <ul className="space-y-3">
              {comments.slice(-COMMENTS_PREVIEW).map((c) => <Comment key={c._id} comment={c} compact />)}
            </ul>
          </>
        )}
        <CommentForm actions={actions} inputRef={commentInput} />
        {actions.error && <p role="alert" className="text-sm text-danger">{actions.error}</p>}
      </div>
    </article>
  );
}

function PostSkeleton() {
  return (
    <div className="hud space-y-4 p-5">
      <div className="flex items-center gap-3">
        <div className="skeleton size-10 rounded-lg" />
        <div className="skeleton h-3 w-32" />
      </div>
      <div className="skeleton h-6 w-2/3" />
      <div className="skeleton aspect-video" />
      <div className="skeleton h-8 w-56" />
    </div>
  );
}

// Feed of all posts, 10 at a time: more load while scrolling down. A filter per game asks the server for that game's posts.
const PostFeed = ({ title = 'Latest posts' }) => {
  const { user } = useAuth();
  const { games: siteGames } = useGames();
  const [game, setGame] = useState(ALL_GAMES);
  // Reload when the user logs in or out so likedByMe/savedByMe are right.
  const list = usePaged('/posts', { params: game === ALL_GAMES ? {} : { game }, timeField: 'postedTime', reloadKey: user?._id ?? null });
  const { items: posts, loading, error, reload } = list;
  const replacePost = (updated) => list.setItems((items) => items.map((p) => (p._id === updated._id ? { ...updated, commentCount: undefined } : p)));

  const games = [[ALL_GAMES, null], ...siteGames.filter((g) => g.posts > 0).map((g) => [g.game, g.posts])];
  const shown = posts;

  return (
    <section aria-label={title}>
      <SectionHeader title={title} />
      {games.length > 2 && (
        <div className="mb-5">
          <GameChips games={games} active={game} onChange={setGame} label="Filter posts by game" />
        </div>
      )}
      <div className="space-y-6">
        {loading && posts.length === 0 ? (
          <>
            <PostSkeleton />
            <PostSkeleton />
          </>
        ) : (
          <SectionStatus error={error} isEmpty={!loading && posts.length === 0} emptyText="No posts yet." onRetry={reload} />
        )}
        {shown.map((post) => (
          <FeedPost key={post._id} post={post} onChange={replacePost} />
        ))}
        <LoadMore list={list} label="More posts" skeleton={<PostSkeleton />} end={posts.length > 3 ? <p className="py-4 text-center text-sm text-subtle">You're all caught up.</p> : null} />
      </div>
    </section>
  );
};

export default PostFeed;
