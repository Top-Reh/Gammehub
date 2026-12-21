import { api } from '../api';

// Saves profile changes and returns the updated account. Only pass what changed:
// { username, userBio, favoriteGames, avatar, cover }. Pictures are values from images.js.
// `path` is whose profile it is: your own, or the GamingWeb account.
export async function saveProfile({ avatar, cover, favoriteGames, ...text }, path = '/me') {
  const body = new FormData();
  for (const [key, value] of Object.entries(text)) body.append(key, value);
  if (favoriteGames) body.append('favoriteGames', JSON.stringify(favoriteGames));
  for (const [field, value] of [['avatar', avatar], ['cover', cover]]) {
    if (value === undefined) continue;
    if (value.file) body.append(field, value.file);
    else body.append(`${field}Url`, value);
  }
  return (await api.patch(path, body)).data;
}
