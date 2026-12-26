import { useRef, useState } from 'react';
import Modal from '../ui/Modal';
import { ShareIcon } from '../ui/Icons';

// A button that makes a picture to share (see cards.js), shows it, and offers the phone's own
// share menu (Instagram, WhatsApp, TikTok...), saving it, or copying the page's link.
// `make` returns a promise of the picture.
export default function ShareCardButton({ make, fileName, url, text, label = 'Share', title = 'Share', className = 'btn btn-ghost btn-sm' }) {
  const [card, setCard] = useState(null); // { status: 'making' | 'ready' | 'error', src, file }
  const [note, setNote] = useState('');
  const attempt = useRef(0);

  const open = async () => {
    const mine = ++attempt.current;
    setNote('');
    setCard({ status: 'making' });
    try {
      const blob = await make();
      if (mine !== attempt.current) return;
      const file = new File([blob], fileName, { type: 'image/png' });
      setCard({ status: 'ready', file, src: URL.createObjectURL(blob) });
    } catch {
      if (mine === attempt.current) setCard({ status: 'error' });
    }
  };

  const close = () => {
    attempt.current++;
    if (card?.src) URL.revokeObjectURL(card.src);
    setCard(null);
  };

  const canShareFile = card?.file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [card.file] });

  const share = async () => {
    try {
      await navigator.share({ files: [card.file], text: `${text} ${url}` });
    } catch (error) {
      if (error?.name !== 'AbortError') setNote('Sharing did not work here. Save the picture and post it yourself.');
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNote('Link copied.');
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  };

  return (
    <>
      <button type="button" onClick={open} className={className}>
        <ShareIcon className="size-4" /> {label}
      </button>
      {card && (
        <Modal title={title} onClose={close}>
          <div className="overflow-hidden rounded-xl border border-line bg-bg">
            {card.status === 'ready' ? (
              <img src={card.src} alt="The picture to share" className="mx-auto aspect-[4/5] max-h-[50vh] w-auto object-contain" />
            ) : card.status === 'making' ? (
              <div role="status" aria-label="Making the picture" className="skeleton mx-auto aspect-[4/5] max-h-[50vh]" />
            ) : (
              <p role="alert" className="p-6 text-center text-sm text-danger">Could not make the picture. You can still copy the link.</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {canShareFile && (
              <button type="button" onClick={share} className="btn btn-primary">
                <ShareIcon className="size-4" /> Share
              </button>
            )}
            {card.status === 'ready' && (
              <a href={card.src} download={fileName} className={`btn ${canShareFile ? 'btn-ghost' : 'btn-primary'}`}>
                Save picture
              </a>
            )}
            <button type="button" onClick={copy} className="btn btn-ghost">Copy link</button>
          </div>
          {note ? (
            <p role="status" className="break-all text-sm text-brand">{note}</p>
          ) : (
            <p className="text-xs text-muted">Post it on Instagram, TikTok, WhatsApp or anywhere you like.</p>
          )}
        </Modal>
      )}
    </>
  );
}
