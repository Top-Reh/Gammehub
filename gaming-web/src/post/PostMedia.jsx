import { useRef, useState } from 'react';
import { mediaUrl } from '../api';
import { BoltIcon, ChevronLeftIcon, ChevronRightIcon } from '../ui/Icons';

const DOUBLE_TAP_MS = 300;

// Photo carousel: swipe (or arrows on desktop), a segment bar, a "1/3" counter,
// and double-tap anywhere on the photo to give it a GG (like).
// fit="cover" crops to a 16:9 frame (feed); fit="contain" shows the whole photo (post page).
export default function PostMedia({ images, alt, onDoubleTap, fit = 'cover', className = '' }) {
  const track = useRef(null);
  const lastTap = useRef(0);
  const [index, setIndex] = useState(0);
  const [burst, setBurst] = useState(0); // bumps to replay the GG animation

  if (!images?.length) return null;
  const many = images.length > 1;

  const goTo = (i) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  const handleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      setBurst((n) => n + 1);
      onDoubleTap?.();
    } else {
      lastTap.current = now;
    }
  };

  const frame = fit === 'cover' ? 'aspect-video' : 'h-[min(75vh,44rem)]';

  return (
    <div className={`group/media relative select-none bg-black ${className}`}>
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onClick={handleTap}
        className="hide-scrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {images.map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={mediaUrl(src)}
            alt={many ? `${alt} (${i + 1} of ${images.length})` : alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            className={`${frame} w-full shrink-0 snap-center ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
          />
        ))}
      </div>

      {burst > 0 && (
        <div key={burst} className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <BoltIcon filled className="gg-pop size-28 text-brand drop-shadow-[0_0_28px_rgba(54,226,198,0.65)]" />
        </div>
      )}

      {many && (
        <>
          <span className="pointer-events-none absolute right-3 top-3 rounded bg-black/70 px-2 py-0.5 font-display text-xs font-semibold tabular-nums tracking-wider">
            {index + 1}/{images.length}
          </span>
          {index > 0 && (
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/15 bg-black/70 p-2 text-white opacity-0 backdrop-blur hover:border-brand hover:text-brand transition group-hover/media:opacity-100 focus-visible:opacity-100 sm:block"
            >
              <ChevronLeftIcon className="size-4" />
            </button>
          )}
          {index < images.length - 1 && (
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-md border border-white/15 bg-black/70 p-2 text-white opacity-0 backdrop-blur hover:border-brand hover:text-brand transition group-hover/media:opacity-100 focus-visible:opacity-100 sm:block"
            >
              <ChevronRightIcon className="size-4" />
            </button>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1">
            {images.map((src, i) => (
              <span key={`${src}-${i}`} className={`h-1 rounded-full transition-all ${i === index ? 'w-6 bg-brand' : 'w-3 bg-white/45'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
