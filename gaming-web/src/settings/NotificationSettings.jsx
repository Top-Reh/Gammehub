import { Link } from 'react-router-dom';
import { hideScores as hideAgain } from '../match/spoilers';
import { PhoneNotifications } from './AppSettings';
import { SettingsBox } from './SettingsCard';
import Switch from './Switch';
import usePreferences, { isOn } from './usePreferences';

const NEWS = [
  ['teamStart', 'A team I follow starts a match', 'When the match goes live.'],
  ['teamResult', 'A team I follow has a result', 'When the match is over.'],
  ['gameStreams', 'A game I follow goes live', 'Streams on the game\'s page, and when one is planned.'],
  ['gamePosts', 'A game I follow posts news', 'New posts on the game\'s page.']
];

// What someone hears about, in the bell and on their phone.
function WhatToHear() {
  const { user, status, save } = usePreferences();
  const none = (user.teams?.length ?? 0) === 0 && (user.following?.length ?? 0) === 0;
  return (
    <SettingsBox
      title="What to tell me about"
      about="For the games and teams you follow. This counts for the bell and for phone notifications."
      status={status}
    >
      <div className="divide-y divide-line">
        {NEWS.map(([key, label, about]) => (
          <Switch key={key} id={`notify-${key}`} label={label} about={about} checked={isOn(user, key)} onChange={(on) => save({ notify: { [key]: on } })} />
        ))}
      </div>
      {none && (
        <p className="mt-3 rounded-lg border border-line bg-bg/50 px-3 py-2 text-sm text-muted">
          You don't follow anything yet. Follow <Link to="/teams" className="text-brand hover:underline">teams</Link> and <Link to="/games" className="text-brand hover:underline">games</Link> to hear about them.
        </p>
      )}
    </SettingsBox>
  );
}

// Spoiler-free: hide the scores everywhere until asked.
function Spoilers() {
  const { user, status, save } = usePreferences();
  const change = (on) => {
    if (on) hideAgain(); // scores shown during this visit are hidden again
    save({ hideScores: on }, on ? 'Scores are hidden now' : 'Scores are shown again');
  };
  return (
    <SettingsBox title="Spoilers" about="Watching the replay later? Keep the results a surprise." status={status}>
      <Switch
        id="hide-scores"
        label="Hide scores"
        about='Scores and winners stay hidden until you press "Show scores". Notifications only say that a match has ended.'
        checked={Boolean(user.hideScores)}
        onChange={change}
      />
    </SettingsBox>
  );
}

// Settings > Notifications
export default function NotificationSettings() {
  return (
    <>
      <WhatToHear />
      <Spoilers />
      <PhoneNotifications />
    </>
  );
}
