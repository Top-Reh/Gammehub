import { useState } from 'react';
import { ACCEPT, discard, prepareImage, previewOf } from '../images';
import { CloseIcon, ImageIcon } from './Icons';

// Drop area: click to browse, drop files on it, or focus it and paste a copied image.
function DropArea({ id, label, multiple = false, onFiles, busy, className = '', children }) {
  const [over, setOver] = useState(false);
  const take = (list) => {
    const files = [...list].filter((f) => f instanceof File);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
      onPaste={(e) => take(e.clipboardData.files)}
      className={`relative flex cursor-pointer flex-col items-center justify-center overflow-hidden border border-dashed text-center text-sm transition focus-within:border-brand ${
        over ? 'border-brand bg-brand/10 text-ink' : 'border-line bg-bg text-muted hover:border-brand/60 hover:text-ink'
      } ${className}`}
    >
      <input
        id={id}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        aria-label={label}
        className="sr-only"
        onChange={(e) => { take(e.target.files); e.target.value = ''; }}
      />
      {children}
      {busy && <span className="absolute inset-0 grid place-items-center bg-bg/80 text-sm font-medium text-ink">Preparing…</span>}
    </label>
  );
}

const Prompt = ({ small }) => (
  <span className="flex flex-col items-center gap-1 p-3">
    <ImageIcon className="size-6" />
    <span><span className="font-medium text-brand">Browse</span>{small ? '' : ' or drop an image here'}</span>
    {!small && <span className="text-xs text-subtle">JPG, PNG, WebP or GIF</span>}
  </span>
);

const SHAPES = {
  avatar: { area: 'size-28 rounded-xl', small: true },
  logo: { area: 'size-24 rounded-xl', small: true },
  cover: { area: 'aspect-[4/1] min-h-28 w-full rounded-xl' },
  wide: { area: 'aspect-video w-full max-w-xs rounded-xl' }
};

// One image: upload it, drop it, or use a link. `value` is described in images.js; '' = none.
export default function ImagePicker({ id, label, value, onChange, shape = 'wide', maxSide, hint }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState(null); // null = link box closed
  const { area, small } = SHAPES[shape];
  const preview = previewOf(value);

  const change = (next) => {
    discard(value);
    setError('');
    onChange(next);
  };
  const pick = async ([file]) => {
    setBusy(true);
    try {
      change(await prepareImage(file, maxSide));
      setLink(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const applyLink = () => {
    if (!/^https?:\/\/\S+$/i.test(link.trim())) return setError('The link must start with http:// or https://');
    change(link.trim());
    setLink(null);
  };

  return (
    <div className="min-w-0">
      <p className="label">{label}</p>
      <DropArea id={id} label={label} onFiles={pick} busy={busy} className={area}>
        {preview ? <img src={preview} alt={`${label} preview`} className="absolute inset-0 size-full object-cover" /> : <Prompt small={small} />}
      </DropArea>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
        {preview && <label htmlFor={id} className="cursor-pointer text-brand hover:text-ink">Change</label>}
        {preview && (
          <button type="button" onClick={() => change('')} className="text-muted hover:text-danger" aria-label={`Remove ${label.toLowerCase()}`}>Remove</button>
        )}
        <button type="button" onClick={() => setLink(link === null ? '' : null)} className="text-muted hover:text-ink" aria-label={`${link === null ? 'Use a' : 'Close'} link for ${label.toLowerCase()}`}>
          {link === null ? 'Use a link' : 'Close link'}
        </button>
      </div>
      {link !== null && (
        <div className="mt-2 flex gap-2">
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } }}
            placeholder="https://…"
            aria-label={`${label} link`}
            className="input"
          />
          <button type="button" onClick={applyLink} className="btn btn-ghost btn-sm">Use</button>
        </div>
      )}
      {hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>}
      {error && <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

// Several images in order; the first one is the cover. `value` is a list of the same values.
export function ImageListPicker({ id, label, value, onChange, max }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const add = async (files) => {
    if (value.length + files.length > max) return setError(`You can attach up to ${max} images.`);
    setBusy(true);
    setError('');
    const added = [];
    try {
      for (const file of files) added.push(await prepareImage(file));
    } catch (err) {
      setError(err.message);
    }
    onChange([...value, ...added]);
    setBusy(false);
  };
  const remove = (index) => {
    discard(value[index]);
    setError('');
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div>
      <p className="label">{label} <span className="font-normal text-subtle">({value.length} of {max})</span></p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {value.map((item, i) => (
          <div key={previewOf(item)} className="relative aspect-square overflow-hidden rounded-lg ring-1 ring-line">
            <img src={previewOf(item)} alt={`Image ${i + 1}`} className="size-full object-cover" />
            {i === 0 && value.length > 1 && <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[10px] font-semibold">Cover</span>}
            <button type="button" onClick={() => remove(i)} aria-label={`Remove image ${i + 1}`} className="absolute right-1 top-1 rounded-md bg-black/70 p-1 text-white hover:text-danger">
              <CloseIcon className="size-4" />
            </button>
          </div>
        ))}
        {value.length < max && (
          <DropArea id={id} label={label} multiple onFiles={add} busy={busy} className={`rounded-lg ${value.length ? 'aspect-square' : 'col-span-full min-h-32'}`}>
            <Prompt small={value.length > 0} />
          </DropArea>
        )}
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}
