import { useState } from 'react';
import { mediaUrl } from './api';

// Profile picture, or the first letter of the name when there is no picture
// or the picture fails to load (e.g. a dead link pasted at signup).
export default function Avatar({ src, name = '', className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (src && src !== failedSrc) {
    return (
      <img
        src={mediaUrl(src)}
        alt={name}
        onError={() => setFailedSrc(src)}
        className={`shrink-0 object-cover ${className}`}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center bg-surface-2 font-semibold uppercase text-brand ring-1 ring-line ${className}`}
    >
      {name.charAt(0) || '?'}
    </span>
  );
}
