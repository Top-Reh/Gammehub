import { platformOf } from '../platforms';

// Small "● YouTube" pill. Renders nothing when the platform is unknown.
export default function PlatformBadge({ stream, className = '' }) {
  const platform = platformOf(stream);
  if (!platform) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-ink backdrop-blur ${className}`}>
      <span className="size-2 rounded-full" style={{ background: platform.color }} aria-hidden="true" />
      {platform.name}
    </span>
  );
}
