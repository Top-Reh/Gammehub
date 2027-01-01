// How hard a password is to guess, from 0 (very weak) to 4 (strong), and what would make it better.
// A rough guide for people choosing one; the backend only asks for 8 characters.
const COMMON = ['password', 'qwerty', 'abc123', 'iloveyou', 'admin', 'welcome', 'letmein', 'monkey', 'dragon', 'football', 'mobilelegends', 'mlbb', 'valorant', 'gamingweb', '123456', '111111', '000000'];

export const STRENGTH = ['Very weak', 'Weak', 'OK', 'Good', 'Strong'];

export function passwordStrength(password, { username = '', email = '' } = {}) {
  const value = password || '';
  const lower = value.toLowerCase();
  const tips = [];
  if (!value) return { score: 0, tips: [] };

  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(value)).length;
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (value.length >= 16) score++;
  if (kinds >= 3) score++;
  if (kinds >= 2 && value.length >= 10) score++;

  const name = username.trim().toLowerCase();
  const mailName = email.split('@')[0]?.trim().toLowerCase();
  const personal = [name, mailName].filter((part) => part && part.length >= 3).some((part) => lower.includes(part));
  const common = COMMON.some((word) => lower.includes(word));
  const repeated = /(.)\1{3,}/.test(value) || /^(0123|1234|2345|3456|4567|5678|6789|abcd)/i.test(value);

  if (personal || common) score = Math.min(score, 1);
  if (repeated) score = Math.max(0, score - 1);
  score = Math.min(4, score);

  if (value.length < 12) tips.push('Use 12 characters or more. A short sentence is easy to remember.');
  if (kinds < 3) tips.push('Mix small and capital letters, numbers and symbols.');
  if (personal) tips.push("Don't use your username or email in it.");
  if (common) tips.push('Avoid common words like "password" or game names.');
  if (repeated) tips.push('Avoid repeated or sequential characters like "1111" or "1234".');
  return { score, tips };
}
