import { Link } from 'react-router-dom';
import LegalPage from './LegalPage';

const b = (text) => <b className="text-ink">{text}</b>;

const SECTIONS = [
  {
    title: 'What we keep',
    body: [[
      <>{b('Your account:')} username, email address and password. The password is stored only in a scrambled form that can't be turned back into the password.</>,
      <>{b('Your profile:')} pictures, bio and favourite games, if you add them.</>,
      <>{b('What you do here:')} the games and teams you follow, posts you like or save, and your comments.</>,
      <>{b('Your settings:')} which notifications you want, whether scores are hidden, and whether your profile is private.</>,
      <>{b('Sign-ins:')} the time and the kind of browser and system (for example "Chrome on Android") of your last 10 logins, so you can spot one that wasn't you. Nothing else about the device.</>,
      <>{b('Reports:')} if you report a comment, a profile or a problem, what you wrote and a copy of the reported comment.</>,
      <>{b('Phone notifications:')} if you turn them on, an address from your browser's push service so we can send them.</>,
      <>{b('Technical data:')} your IP address passes through our server for a short time, to stop abuse such as too many login attempts.</>
    ]]
  },
  {
    title: 'What other people can see',
    body: [
      'Your username, profile pictures, bio, favourite games, the games you follow, and your comments are public.',
      'With a private profile (Settings > Privacy), only your username, picture and comments are shown.',
      'Your email address, the teams you follow, your saved posts, your notifications, your settings, your sign-ins and your reports are private. The person you report is never told who reported them.'
    ]
  },
  {
    title: 'What we do not do',
    body: [[
      'We do not sell your data or share it for advertising.',
      'There are no ads, no ad trackers and no tracking cookies.',
      'We do not read your notifications or saved posts for any other purpose.'
    ]]
  },
  {
    title: 'Who helps us run the site',
    body: [
      'These services handle data for us, only to run GamingWeb:',
      [
        <>{b('MongoDB Atlas')} stores the database.</>,
        <>{b('Render')} runs the server.</>,
        <>{b('GitHub Pages')} serves the website.</>,
        <>{b('Google')} sends "forgot password" emails.</>,
        <>{b('Your browser maker')} (Google, Apple, Mozilla or Microsoft) delivers phone notifications.</>,
        <>{b('PandaScore')} provides match data. We send them nothing about you.</>
      ],
      'Stream links open YouTube, Twitch and other sites, which have their own privacy rules.'
    ]
  },
  {
    title: 'Your browser',
    body: ['We keep your login in your browser\'s storage so you stay logged in, plus small settings such as the clock and text size you chose and a closed banner. Logging out removes the login, and Settings > App clears the rest.']
  },
  {
    title: 'Your choices',
    body: [[
      <>Change your profile and email in <Link to="/settings" className="text-brand hover:underline">Settings</Link>.</>,
      'Choose what you are told about, and turn phone notifications off, in Settings > Notifications, or in your browser.',
      'Download everything we keep about you in Settings > Privacy.',
      <>Delete your account in Settings &gt; Account. This removes your account, likes, comments, notifications, phones, sign-ins and the problems you reported. Reports you made about others stay, without your name. Posts on the games' pages stay.</>
    ]]
  },
  {
    title: 'Age',
    body: ['GamingWeb is for people aged 13 and older. If you are younger, please do not create an account.']
  },
  {
    title: 'Changes',
    body: ['If we change how we use data, we will update this page and its date.']
  }
];

// /privacy
export default function PrivacyPage() {
  return (
    <LegalPage
      kicker="Your data"
      title="Privacy"
      updated="1 January 2027"
      intro="GamingWeb keeps as little about you as it can, and only to run the site. Here is all of it, in plain words."
      sections={SECTIONS}
      other={{ path: '/terms', label: 'terms of use' }}
    />
  );
}
