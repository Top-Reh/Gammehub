function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function PostCard({ post, accent = '#FF4F1F', actions }) {
  return (
    <div className="overflow-hidden rounded-md border border-[#1F2530] bg-[#141A24]">
      <img src={post.thumbnail} alt="" className="h-48 w-full object-cover" />
      <div className="p-4">
        <p className="text-sm text-[#E8ECF1]">{post.caption}</p>
        <p className="mt-1 font-mono text-[11px] text-[#6B7480]">{timeAgo(post.postedTime)}</p>

        <div className="mt-3 flex items-center gap-5 text-xs text-[#6B7480]">
          <button className="flex items-center gap-1 transition-colors hover:text-[--a]" style={{ '--a': accent }}>
            <span>♥</span>
            <span className="font-mono">{post.likes}</span>
          </button>
          <button className="flex items-center gap-1 hover:text-[#9aa3af]">
            <span>💬</span>
            <span className="font-mono">{post.comments}</span>
          </button>
          <button className="flex items-center gap-1 hover:text-[#9aa3af]">
            <span>↗</span>
            <span className="font-mono">{post.shares}</span>
          </button>
          {actions}
        </div>
      </div>
    </div>
  );
}
