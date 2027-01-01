import LegalPage from './LegalPage';

const SECTIONS = [
  {
    title: 'Who can use GamingWeb',
    body: ['You must be 13 or older to create an account. Keep your password to yourself: you are responsible for what happens with your account.']
  },
  {
    title: 'Be a good fan',
    body: [
      'Cheer for your team, not against people. On GamingWeb you may not post or comment:',
      [
        'insults, hate or harassment, or threats',
        'spam, scams or links to cheats and hacks',
        'anything illegal, sexual, or that shares someone else\'s private information',
        'content that pretends to be another person, team or organisation'
      ],
      'GamingWeb may remove such content and block accounts that break these rules. Use the flag next to a comment or on a profile to report it.'
    ]
  },
  {
    title: 'Posts and streams',
    body: ['Posts and streams on the games\' pages are written by GamingWeb. GamingWeb is not linked to the game makers, and their names and logos belong to them. GamingWeb does not host streams: links go to the original channels, which belong to their owners.']
  },
  {
    title: 'Matches and scores',
    body: ['Match data comes from PandaScore and from GamingWeb. It can be late or wrong. GamingWeb is not for betting, and there is no gambling of any kind on the site.']
  },
  {
    title: 'Names and logos',
    body: [
      'Game names, team names, logos and game artwork belong to their owners. GamingWeb is a fan site and is not part of, or endorsed by, Moonton, Riot Games, or any team or league.',
      'GamingWeb was created under Riot Games\' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.'
    ]
  },
  {
    title: 'The service',
    body: ['GamingWeb is free and offered as it is. We work to keep it running and correct, but we can\'t promise it always will be. Features may change, and the site may stop.']
  },
  {
    title: 'Leaving',
    body: ['You can delete your account at any time in Settings > Account. We may close accounts that break these terms.']
  },
  {
    title: 'Changes',
    body: ['If these terms change, we will update this page and its date. Using GamingWeb after that means you accept the new terms.']
  }
];

// /terms
export default function TermsPage() {
  return (
    <LegalPage
      kicker="The rules"
      title="Terms of use"
      updated="1 January 2027"
      intro="Simple rules so GamingWeb stays a good place for every fan."
      sections={SECTIONS}
      other={{ path: '/privacy', label: 'privacy page' }}
    />
  );
}
