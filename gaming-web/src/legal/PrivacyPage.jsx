import { Link } from 'react-router-dom';
import LegalPage from './LegalPage';

const b = (text) => <b className="text-ink">{text}</b>;

const SECTIONS = [
  {
    title: 'What we keep',
    body: [[
      <>{b('Your account:')} username, email address and password. The password is stored only in a scrambled form that can't be turned back into the password.</>,
      <>{b('Your profile:')} pictures, bio and favourite games, if you add them.</>,
      <>{b('What you do here:')} the people and teams you follow, posts you like or save, your comments, and a request to become an admin.</>,
      <>{b('Phone notifications:')} if you turn them on, an address from your browser's push service so we can send them.</>,
      <>{b('Technical data:')} your IP address passes through our server for a short time, to stop abuse such as too many login attempts.</>
    ]]
  },
  {
    title: 'What other people can see',
    body: [
      'Your username, profile pictures, bio, favourite games, the admins you follow, and your comments are public.',
      'Your email address, the teams you follow, your saved posts and your notifications are private.'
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
    body: ['We keep your login in your browser\'s storage so you stay logged in, plus small settings such as a closed banner. Logging out removes the login.']
  },
  {
    title: 'Your choices',
    body: [[
      <>Change your profile and email in <Link to="/settings" className="text-brand hover:underline">Settings</Link>.</>,
      'Turn phone notifications off in Settings > Notifications & app, or in your browser.',
      <>Delete your account in Settings &gt; Account. This removes your account, likes, comments, notifications and phones. Posts by admins stay, without their name.</>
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
      updated="25 December 2026"
      intro="GamingWeb keeps as little about you as it can, and only to run the site. Here is all of it, in plain words."
      sections={SECTIONS}
      other={{ path: '/terms', label: 'terms of use' }}
    />
  );
}
