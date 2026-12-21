import { useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { GAME_OPTIONS, gameStyle } from '../games';
import ImagePicker from '../ui/ImagePicker';
import { saveProfile } from './profileApi';
import SettingsCard from './SettingsCard';
import useSave from './useSave';

const MAX_GAMES = 6;
const MAX_BIO = 300;

const formFrom = (user) => ({
  username: user.username,
  userBio: user.userBio ?? '',
  favoriteGames: user.favoriteGames ?? [],
  avatar: user.profilePictureUrl ?? '',
  cover: user.coverPictureUrl ?? ''
});

// The logged-in person's own profile.
export default function ProfileSettings() {
  const { user, updateUser } = useAuth();
  return (
    <ProfileForm
      user={user}
      onSaved={updateUser}
      nameHint="You also log in with this name. If you change it, old links to your profile stop working."
    />
  );
}

// Edits the profile of `user`, saved at `path`. `onSaved` receives the updated account.
export function ProfileForm({ user, path, onSaved, nameHint }) {
  const [form, setForm] = useState(() => formFrom(user));
  const { status, run, fail, clear } = useSave();

  const saved = formFrom(user);
  const changes = Object.fromEntries(
    Object.entries(form).filter(([key, value]) => value.file || JSON.stringify(value) !== JSON.stringify(saved[key]))
  );

  const set = (field, value) => {
    clear();
    setForm((prev) => ({ ...prev, [field]: value }));
  };
  const toggleGame = (game) =>
    set('favoriteGames', form.favoriteGames.includes(game) ? form.favoriteGames.filter((g) => g !== game) : [...form.favoriteGames, game]);

  const save = () => {
    if (!/^[A-Za-z0-9_.-]{3,30}$/.test(form.username.trim())) {
      return fail('Usernames are 3 to 30 letters, numbers, dots, dashes or underscores.');
    }
    return run(async () => {
      const updated = await saveProfile(changes, path);
      onSaved(updated);
      setForm(formFrom(updated));
    });
  };

  const full = form.favoriteGames.length >= MAX_GAMES;
  // Keep showing a game that was saved before it left the list of suggestions.
  const games = [...new Set([...GAME_OPTIONS, ...saved.favoriteGames])];

  return (
    <SettingsCard
      title="Profile"
      about="This is what everyone sees on your public profile."
      onSubmit={save}
      button="Save changes"
      disabled={Object.keys(changes).length === 0}
      {...status}
    >
      <ImagePicker id="cover" label="Cover photo" shape="cover" hint="A wide picture works best." value={form.cover} onChange={(v) => set('cover', v)} />
      <ImagePicker id="avatar" label="Profile picture" shape="avatar" maxSide={512} value={form.avatar} onChange={(v) => set('avatar', v)} />

      <div>
        <label className="label" htmlFor="settings-username">Username</label>
        <input
          id="settings-username"
          value={form.username}
          onChange={(e) => set('username', e.target.value)}
          maxLength={30}
          autoComplete="username"
          className="input"
          aria-describedby="username-hint"
        />
        <p id="username-hint" className="mt-1.5 text-xs text-subtle">
          {nameHint}
        </p>
      </div>

      <div>
        <label className="label" htmlFor="settings-bio">Bio</label>
        <textarea
          id="settings-bio"
          value={form.userBio}
          onChange={(e) => set('userBio', e.target.value)}
          maxLength={MAX_BIO}
          rows={3}
          placeholder="Which team do you support? What do you play?"
          className="input resize-none"
        />
        <p className="mt-1 text-right text-xs tabular-nums text-subtle">{form.userBio.length}/{MAX_BIO}</p>
      </div>

      <fieldset>
        <legend className="label">Favourite games <span className="font-normal text-subtle">(up to {MAX_GAMES})</span></legend>
        <div className="flex flex-wrap gap-2">
          {games.map((game) => {
            const on = form.favoriteGames.includes(game);
            return (
              <button
                key={game}
                type="button"
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => toggleGame(game)}
                style={{ '--game': gameStyle(game).color }}
                className={`rounded-md border px-3 py-1.5 font-display text-sm font-semibold transition disabled:opacity-40 ${
                  on ? 'border-[var(--game)] bg-[color-mix(in_srgb,var(--game)_15%,transparent)] text-ink' : 'border-line text-muted hover:text-ink'
                }`}
              >
                {game}
              </button>
            );
          })}
        </div>
      </fieldset>
    </SettingsCard>
  );
}
