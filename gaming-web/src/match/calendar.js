// Puts a match in someone's calendar: a Google Calendar link, or an .ics file that Apple Calendar,
// Outlook and most phones open.
import { absoluteUrl, matchPath } from '../paths';
import { expectedMinutes } from './eventInfo';

// 2026-12-13T21:00:00.000Z -> 20261213T210000Z
const stamp = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function details(match) {
  const start = new Date(match.startTime);
  const end = new Date(start.getTime() + expectedMinutes(match) * 60000);
  const title = `${match.teamA} vs ${match.teamB}`;
  const about = [match.competition, match.stage, match.bestOf ? `Best of ${match.bestOf}` : ''].filter(Boolean).join(' · ');
  const url = absoluteUrl(matchPath(match._id));
  return { start, end, title, about, url };
}

export function googleCalendarUrl(match) {
  const { start, end, title, about, url } = details(match);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${title}${match.game ? ` (${match.game})` : ''}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: `${about}\nWhere to watch: ${url}`
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

// Commas, semicolons and new lines must be escaped in .ics text.
const icsText = (text) => text.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');

export function icsFile(match) {
  const { start, end, title, about, url } = details(match);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GamingWeb//Matches//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:match-${match._id}@gamingweb`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${icsText(`${title}${match.game ? ` (${match.game})` : ''}`)}`,
    `DESCRIPTION:${icsText(`${about}\nWhere to watch: ${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(`${title} starts in 15 minutes`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];
  return new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' });
}
