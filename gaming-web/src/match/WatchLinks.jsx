import { ExternalIcon, PlayIcon } from '../ui/Icons';
import { platformOf, safeUrl } from '../platforms';

const languageName = (code) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code);
  } catch {
    return code;
  }
};

// Straight to the broadcast, the official one first. A channel's "/live" address only
// makes sense until the match is over.
export default function WatchLinks({ match }) {
  const finished = match.status === 'finished';
  const links = (match.streams ?? [])
    .filter((s) => safeUrl(s.url) && !(finished && /\/live\/?$/.test(safeUrl(s.url).pathname)))
    .filter((s, i, all) => all.findIndex((x) => x.url === s.url) === i);
  if (links.length === 0) return null;

  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      {links.map((s, i) => (
        <a key={s.url} href={safeUrl(s.url).href} target="_blank" rel="noopener noreferrer" className={`btn ${i === 0 ? 'btn-primary' : 'btn-ghost'}`}>
          {i === 0 && <PlayIcon className="size-4" />}
          {i === 0 ? `${finished ? 'Watch the replay' : 'Watch'} on ${platformOf(s)?.name ?? 'the stream'}` : 'Watch'}
          {s.language && ` · ${languageName(s.language)}`}
          <ExternalIcon className="size-4" />
        </a>
      ))}
    </div>
  );
}
