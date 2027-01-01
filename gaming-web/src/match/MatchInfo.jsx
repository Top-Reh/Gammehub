import { useState } from 'react';
import Avatar from '../Avatar';
import { formatLongDate, formatTime, timeZoneName } from '../format';
import { CalendarIcon, ClockIcon, DownloadIcon, ExternalIcon, GlobeIcon, MoneyIcon, TrophyIcon } from '../ui/Icons';
import { cardFileName } from '../share/cards';
import { googleCalendarUrl, icsFile } from './calendar';
import { prizeOf, regionOf, tierOf } from './eventInfo';

function Row({ icon, label, children }) {
  const Icon = icon;
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-subtle" />
      <dt className="w-24 shrink-0 text-sm text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

// "Add to calendar": Google Calendar, or a file for Apple Calendar, Outlook and phones.
function AddToCalendar({ match }) {
  const [saved, setSaved] = useState(false);
  const download = () => {
    const url = URL.createObjectURL(icsFile(match));
    setSaved(true);
    const a = document.createElement('a');
    a.href = url;
    a.download = cardFileName(match.teamA, 'vs', match.teamB).replace(/\.png$/, '.ics');
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  return (
    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
      <a href={googleCalendarUrl(match)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
        <CalendarIcon className="size-4" /> Google Calendar <ExternalIcon className="size-3.5 text-subtle" />
      </a>
      <button type="button" onClick={download} className="btn btn-ghost btn-sm">
        <DownloadIcon className="size-4" /> Apple, Outlook or phone
      </button>
      {saved && <p role="status" className="text-xs text-muted sm:col-span-2 lg:col-span-1">The calendar file was saved. Open it to add the match, with a reminder 15 minutes before.</p>}
    </div>
  );
}

// The facts about a match: its event, stage, format, tier, prize money, region and time.
export default function MatchInfo({ match }) {
  const tier = tierOf(match.tier);
  const prize = prizeOf(match.prizePool);
  const region = regionOf(match.region);
  return (
    <section aria-labelledby="match-info" className="card p-5 sm:p-6">
      <h2 id="match-info" className="font-display text-lg font-semibold">Match info</h2>
      {match.competition && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-bg/40 p-3">
          {match.leagueLogo ? (
            <Avatar whole src={match.leagueLogo} name={match.competition} className="size-10 rounded-lg bg-white/5 p-1" />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-2 text-brand"><TrophyIcon className="size-5" /></span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{match.competition}</p>
            {match.stage && <p className="truncate text-xs text-muted">{match.stage}</p>}
          </div>
        </div>
      )}
      <dl className="mt-2 divide-y divide-line">
        <Row icon={CalendarIcon} label="Date">{formatLongDate(match.startTime)}</Row>
        <Row icon={ClockIcon} label="Time">
          {formatTime(match.startTime)} <span className="font-normal text-muted">({timeZoneName(match.startTime)}, your time)</span>
        </Row>
        {match.bestOf > 0 && (
          <Row icon={TrophyIcon} label="Format">
            Best of {match.bestOf}
            {match.bestOf % 2 === 1 && match.bestOf > 1 && <span className="font-normal text-muted"> · first to {Math.ceil(match.bestOf / 2)} wins</span>}
          </Row>
        )}
        {tier && <Row icon={TrophyIcon} label="Tier">{tier.label} <span className="font-normal text-muted">· {tier.about}</span></Row>}
        {prize && <Row icon={MoneyIcon} label="Prize pool">{prize} <span className="font-normal text-muted">for the whole event</span></Row>}
        {region && <Row icon={GlobeIcon} label="Region">{region}</Row>}
      </dl>
      {match.status === 'upcoming' && new Date(match.startTime) > new Date() && <AddToCalendar match={match} />}
    </section>
  );
}
