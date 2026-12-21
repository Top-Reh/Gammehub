import { useState } from 'react';
import { mediaUrl } from './api';

// Profile picture, or the first letter of the name when there is no picture
// or the picture fails to load (e.g. a dead link pasted at signup). Pictures are cut to fit,
// unless `whole` is set: team logos come in every shape.
export default function Avatar({ src, name = '', className = '', whole = false }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (src && src !== failedSrc) {
    return (
      <img
        src={mediaUrl(src)}
        alt={name}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`shrink-0 ${whole ? 'object-contain' : 'object-cover'} ${className}`}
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
