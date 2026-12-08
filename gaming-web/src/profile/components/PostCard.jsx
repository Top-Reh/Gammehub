import { mediaUrl } from '../../api';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// Compact post tile for profile pages. `actions` renders extra buttons on the right.
export default function PostCard({ post, accent = '#FF4F1F', actions }) {
  const cover = post.images?.[0] || post.thumbnail;
  const commentCount = Array.isArray(post.comments) ? post.comments.length : post.comments ?? 0;

  return (
    <div className="overflow-hidden rounded-md border border-[#1F2530] bg-[#141A24]">
      {cover && <img src={mediaUrl(cover)} alt="" className="h-48 w-full object-cover" />}
      <div className="p-4">
        <p className="text-sm text-[#E8ECF1]">{post.caption}</p>
        <p className="mt-1 font-mono text-[11px] text-[#6B7480]">
          {post.username && `${post.username} · `}
          {timeAgo(post.postedTime)}
        </p>

        <div className="mt-3 flex items-center gap-5 text-xs text-[#6B7480]">
          <span className="flex items-center gap-1" style={{ color: post.likedByMe ? accent : undefined }}>
            <span aria-hidden>♥</span>
            <span className="font-mono">{post.likes ?? 0}</span>
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden>💬</span>
            <span className="font-mono">{commentCount}</span>
          </span>
          <span className="flex items-center gap-1">
            <span aria-hidden>↗</span>
            <span className="font-mono">{post.shares ?? 0}</span>
          </span>
          {actions && <div className="ml-auto flex items-center gap-3">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
