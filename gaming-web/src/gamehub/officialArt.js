// Official artwork for each game, from its maker's website (the files are in public/games).
// It is used when a game's account has no picture of its own. Artwork only, never a game's logo:
// Riot Games allows fan sites to use its art, but not its logos or trademarks.
const ART = {
  'mobile legends': { file: 'mobile-legends', owner: 'Moonton', from: 'mobilelegends.com and en.moonton.com' },
  valorant: { file: 'valorant', owner: 'Riot Games', from: 'playvalorant.com' },
  'league of legends': { file: 'league-of-legends', owner: 'Riot Games', from: 'leagueoflegends.com' }
};

const folder = `${import.meta.env.BASE_URL}games/`;

// { profile, wallpaper, owner, from } for a game, or null when there is no official art for it.
export function officialArt(game) {
  const art = ART[(game || '').trim().toLowerCase()];
  if (!art) return null;
  return { profile: `${folder}${art.file}-profile.webp`, wallpaper: `${folder}${art.file}-wallpaper.webp`, owner: art.owner, from: art.from };
}

// A game account with the official art filled in where it has no picture of its own.
export function withOfficialArt(item) {
  const art = officialArt(item.game);
  const { account } = item;
  if (!art || !account) return item;
  return {
    ...item,
    account: {
      ...account,
      profilePictureUrl: account.profilePictureUrl || art.profile,
      coverPictureUrl: account.coverPictureUrl || art.wallpaper
    },
    official: { profile: !account.profilePictureUrl, wallpaper: !account.coverPictureUrl }
  };
}

// Whose art it is, for credit lines: "Riot Games", "Moonton and Riot Games".
export const artOwners = (games) => [...new Set(games.map((g) => officialArt(g)?.owner).filter(Boolean))];

// Riot Games asks fan projects that use its art to say this, word for word.
export const RIOT_NOTICE =
  'GamingWeb was created under Riot Games\' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.';
