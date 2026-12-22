// A team is its game plus its name in the matches: Team Liquid plays several games, as different teams.
// Teams of matches without a game have game ''.

// Whether this person follows the team.
export const follows = (user, { game, name }) => Boolean(user?.teams?.some((t) => t.game === (game ?? '') && t.name === name));

// A key that is different for every team, for lists.
export const teamKey = ({ game, name }) => `${game}/${name}`;
