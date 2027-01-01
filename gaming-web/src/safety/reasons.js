// Why someone reports a comment or a profile. The backend accepts the same values (REPORT_REASONS).
export const REASONS = [
  ['scam', 'Scam or fake giveaway', 'Free diamonds, skins or money, links that ask for a password, "send me your account"…'],
  ['spam', 'Spam', 'Ads, the same message again and again, links to other sites'],
  ['rude', 'Rude or hateful', 'Insults, bullying, hate'],
  ['other', 'Something else', '']
];

export const reasonLabel = (value) => REASONS.find(([v]) => v === value)?.[1] ?? value;
