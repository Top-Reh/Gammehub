# Gaming Web

Esports community site: live streams, match schedules and results, where to watch, team stats, posts, and a page for each game.

- `gaming-web/` – React 19 + Vite + Tailwind frontend
- `gaming-web-backend/` – Express 5 + MongoDB (Mongoose) API

## Setup

Requires Node.js 20+ and a MongoDB database (local or Atlas).

### Backend

```bash
cd gaming-web-backend
npm install
cp .env.example .env   # then fill in MONGO_URI and JWT_SECRET
npm run seed           # local database only: sample posts, streams and matches (replaces ALL matches)
npm run seed:demo      # optional: local database only: demo accounts, posts, comments and streams
npm run dev            # http://localhost:3000
npm test               # API tests (in-memory MongoDB, no .env needed)
```

`npm run seed:demo` creates 2 admins (`arena_admin`, `caster_nova`) and 6 fans (e.g. `mlbb_maniac`),
plus posts tagged by game, streams with source links, and matches with results in four games,
all with the password `demo-password` (or `DEMO_PASSWORD` from `.env`). Running it again replaces
only the demo content. Run it after `npm run seed`, which clears matches. When the backend starts, the admins' posts and
streams move to the game accounts.

The first `npm test` downloads a MongoDB binary (a few hundred MB) for the in-memory database.

### Frontend

```bash
cd gaming-web
npm install
npm run dev            # http://localhost:5173
```

The frontend calls `http://localhost:3000` by default. To use another backend, create
`gaming-web/.env` with `VITE_API_URL=https://your-api.example.com`.

## Accounts

- Sign up at `/signup`. Every new account is a normal `user`.
- Everyone has `/settings`: profile, account (email, delete), security (password with a strength meter, the last 10
  sign-ins with browser and system only, log out other devices), notifications (which news, "Hide scores" for no
  spoilers, phone notifications), display (clock, text size, less motion, data saver: kept on the device only), privacy
  (private profile, download my data as a file), following, the app, and help & safety. On phones `/settings` is the list
  of sections.
- **Game accounts:** each game (Mobile Legends, Valorant, League of Legends) has one account, named just after the game.
  It is what people follow, and every post and stream comes from one of them. Its public page is `/games/<game>`
  (banner, matches, results, tournaments, teams, posts, streams); `/games` and the home page show the game
  tiles. Member accounts can't be followed, and nobody can sign up with a game's name.
- **The owner** runs the site and all game accounts from `/admin` (hidden: their own profile shows no posts). Under
  Dashboard → a game (`/admin/games/<game>`) they post as it, schedule its streams, see its activity, and change its
  picture and wallpaper. Without their own pictures, the three games show official artwork from the game makers' websites
  (`gaming-web/public/games`, `src/gamehub/officialArt.js`); "Use the official pictures" in Page settings goes back to
  it. Artwork only, never logos: Riot Games' fan-content rules don't allow its logos, and ask for the notice that is in
  the footer. Reports of comments, profiles and problems are in Dashboard → Reports. When the backend starts it turns the old GamingWeb
  account into the Mobile Legends account and moves posts, streams and follows of admins to the game accounts.
- To make the owner (needed for `/admin`):

  ```bash
  cd gaming-web-backend
  npm run make-admin -- <username>
  ```

  The user must log out and back in afterwards.

- **Forgot password:** the login page offers a link by email once the backend can send email. A small script in a Google
  account does that. Make a new account for it, because everyone who gets an email sees its address:
  1. Open https://script.google.com, start a new project and replace its code with `gaming-web-backend/scripts/sendMail.gs`.
  2. Choose Deploy → New deployment → type "Web app", with "Execute as: Me" and "Who has access: Anyone", and allow it to
     send email.
  3. Set the web app's address (it ends in `/exec`) as `MAIL_SCRIPT_URL` on the backend. Keep it private: whoever knows it
     can send email from that account.

  Google allows [100 emails a day](https://developers.google.com/apps-script/guides/services/quotas). `GET /status` says
  whether it is on and whether the last email went out; the backend's log says what went wrong.
- **Following a team** (on `/teams` or a match page) gives one notification per match, which changes from planned to live to
  the result. A team belongs to a game: Team Liquid in Valorant and in League of Legends are two teams. Follows made
  before there were other games are moved to Mobile Legends when the backend starts.
- **Phone notifications** (Settings > Notifications) arrive even when the site is closed, but only for news that
  can't wait: a followed team goes live or has a result, or a followed game goes live. Everything else stays in the bell.
  The switches in Settings > Notifications count for both; people who hide scores get "A vs B has ended" without the result.
  To switch them on, run `npm run push-keys` in `gaming-web-backend`: it adds `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` to
  `.env` without printing them. Copy both to the host. Keep the private one secret, and keep the same pair: new keys
  stop every phone that signed up before. Logging out, resetting the password and deleting the account stop them too.
  On iPhones they work once the site is added to the Home Screen (iOS 16.4 or newer).
- **The app:** the site can be installed on a phone or computer (`public/manifest.webmanifest`, `public/sw.js`). Phones see
  a small "Get the app" card at the bottom; Settings > App has the button too.
- **Match pages** show the score, the league's logo, tier, prize pool and region, who won each game or map and how long
  it took (hidden when an admin corrected the score so they no longer add up), a team comparison (win rate, record, games
  won, streak), each team's recent form and head to head, all worked out from the matches on the site. "Where to watch"
  lists the official broadcast first (or the replay, after the match), other streams marked as not official, highlights
  on the official YouTube channel, and the official website. When PandaScore lists no official stream, it offers the
  game's or league's official channels, checked by hand (`src/match/watchGuide.js`). Upcoming matches can be added to
  Google Calendar or any calendar app (.ics). (Pick'em was removed in January 2027; `/pickem` opens the schedule.)
- **Share pictures:** the Share button on a match page draws a 1080 × 1350 picture in the browser
  (`src/share/cards.js`). Phones open their own share menu (Instagram, WhatsApp, TikTok...); computers save the picture.
  Nothing extra runs on the server.
- **Safety:** `/safety` (Safety center: promises, how to spot a scam, the real address, what to do) and `/about` (who
  makes the site, where data, streams and artwork come from). Everyone can report a comment, a profile or a problem with
  the site (`POST /reports`); only admins see reports. Login and sign-up show the real address.
- **Privacy and terms** are at `/privacy` and `/terms`; sign-up says that accounts are for people aged 13 and older.

Usernames are 3–30 letters, numbers, `.`, `_` or `-`; passwords are 8 characters to 72 bytes.
Passwords are stored as bcrypt hashes. Login returns a JWT (valid 7 days) that the frontend
keeps in `localStorage` and sends as `Authorization: Bearer <token>`.

## Loading as you scroll

Long lists load a page at a time, so the site stays light as it grows: the home feed and every account's posts
(10–12 at a time), one game's results (20 at a time) and the teams list (24 cards at a time, drawn from one small
list). The next page comes when the bottom of the list is about a screen away (`src/usePaged.js`, `src/ui/LoadMore.jsx`,
with a button for keyboards). For the next page the site sends `cursor=<milliseconds>_<id>` of the last item it has
(`services/paging.js`); fewer items than `limit` means the list is complete. Pictures in lists load only near the
screen, and every page except the home page downloads its code the first time it is opened.

## Security

- **Headers:** `helmet` sets standard security headers.
- **CORS:** only the sites in `CORS_ORIGINS` can call the API from a browser (any localhost port when unset).
- **Rate limits per IP:** 300 requests/minute overall, 10 failed logins per 15 minutes,
  5 signups per hour, 40 uploads per 10 minutes, 10 wrong current passwords per 15 minutes, 5 "forgot password" emails per hour,
  20 reports per hour. Limits are set in `DEFAULT_LIMITS` in `gaming-web-backend/app.js`.
  Behind a proxy, set `TRUST_PROXY=1` or every visitor shares one limit.
- **Validation:** every request body and query is checked with zod schemas
  (`gaming-web-backend/validation/schemas.js`). Errors are returned as
  `{ message, errors: [{ field, message }] }` with status 400.

## Deployment

**Frontend: GitHub Pages.** Every push to `main` runs `.github/workflows/deploy-pages.yml`, which
publishes `gaming-web` to https://top-reh.github.io/Gammehub/ (repository settings → Pages → Source:
**GitHub Actions**). The backend address is set in that file; a repository variable named `VITE_API_URL`
overrides it.

**Backend: a Node host** (Render, Railway...), because Pages only serves static files. Root directory
`gaming-web-backend`, build `npm install`, start `npm start`, and these environment variables:
`MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS=https://top-reh.github.io`, `TRUST_PROXY=1`,
and optionally `PANDASCORE_TOKEN` (see below), `MAIL_SCRIPT_URL`, and `VAPID_PUBLIC_KEY` with `VAPID_PRIVATE_KEY` (see Accounts).
The host doesn't read your own `.env`: what is only in there works on your computer and not on the live site.
And if your `.env` has the live `MONGO_URI`, a backend on your computer changes the live site.

**Automatic matches:** with a free [PandaScore](https://app.pandascore.co/dashboard) token in `PANDASCORE_TOKEN`, the
backend brings in Mobile Legends, Valorant and League of Legends matches, scores, logos and stream links when it starts and
every 3 minutes (the games are listed in `services/pandascore.js`). For Valorant and League of Legends only the bigger
tournaments (tiers S, A and B) are brought in; their many small cups would bury the rest. PUBG is not offered: PandaScore
stopped covering it in 2020. When one game fails, the others are still updated. Fields an
admin corrects are no longer overwritten, and deleted matches stay away. PandaScore's terms require the text
"Source: PandaScore" wherever this data is shown.

**Daily post:** after 08:00 Jakarta time each game's account writes one post from its matches and updates it as results come in
(`services/dailyPost.js`). The owner can switch them all off on any game's page in the dashboard; a post they edit is left alone, and one they
delete stays away. It keeps getting results for a week.

**Waking the backend:** `.github/workflows/daily-post.yml` wakes it six times a day and waits until `GET /status` says
`"ok":true`: the matches were updated in the last 10 minutes. If they weren't, the job fails and GitHub emails you; `/status` and the host's log say why.
Don't load demo data into a database used by a public site: the demo password is in this file.

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/signup` | – | `{ username, email, password, profilePictureUrl? }` → `{ token, user }` |
| POST | `/login` | – | `{ username, password }` → `{ token, user }` |
| GET | `/password` | – | `{ byEmail }`: whether the site can send "forgot password" links |
| POST | `/password/forgot` | – | `{ email }`. Sends a link if an account uses it; the answer is always the same |
| POST | `/password/reset` | – | `{ token, password }`, with the token from the link. Logs out every device |
| GET | `/push` | – | `{ publicKey }` for phone notifications; `''` when they are off on this server |
| PUT | `/push/subscription` | Bearer | `{ endpoint, keys: { p256dh, auth } }` from the browser. Only push services of browser makers are accepted |
| DELETE | `/push/subscription` | Bearer | `{ endpoint }`: this phone stops getting phone notifications |
| GET | `/me` | Bearer | Current user with saved/liked posts and following |
| PATCH | `/me` | Bearer | Multipart: `username?`, `userBio?`, `favoriteGames?` (JSON list), `avatar?` / `cover?` files, or `avatarUrl?` / `coverUrl?` links (`''` removes) |
| PUT | `/me/email` | Bearer | `{ email, currentPassword }` |
| PUT | `/me/password` | Bearer | `{ currentPassword, newPassword }` → `{ token }`; other devices are logged out |
| POST | `/me/logout-others` | Bearer | Logs out every other device → `{ token }` |
| GET | `/me/logins` | Bearer | `{ logins: [{ at, device }] }`: the last 10 sign-ins, newest first. `device` is only "Browser on System" |
| PUT | `/me/preferences` | Bearer | `{ notify?: { teamStart?, teamResult?, gamePosts?, gameStreams? }, hideScores?, privateProfile? }` (true/false) → the user |
| GET | `/me/export` | Bearer | Everything kept about the account, as a JSON file to download (never the password) |
| POST | `/reports` | Bearer | `{ kind: 'comment', post, comment, reason, message? }`, `{ kind: 'user', user, reason, message? }` or `{ kind: 'problem', message, page? }`. `reason`: `scam`, `spam`, `rude` or `other`. Reporting the same thing again updates the open report |
| DELETE | `/me` | Bearer | `{ currentPassword }`. Deletes the account (not for admins) |
| POST | `/uploads` | Admin | Multipart: `image` → `{ url }`, for thumbnails and logos |
| GET | `/status?wait=1` | – | How the automatic updates are doing: `ok`, time of the last one, last error, day of the last daily post, and whether emails can be sent. `wait=1` gives an update in progress up to 25 seconds to finish |
| GET | `/admin/stats` | Admin | Site totals |
| GET | `/admin/users?q=&filter=all\|admins\|suspended&page=` | Admin | Members (not game accounts), newest first |
| PATCH | `/admin/users/:id` | Admin | `{ usertype?, banned? }` (not yourself). Only the owner can change `usertype` |
| DELETE | `/admin/users/:id` | Admin | Delete a member's account |
| GET | `/games` | – | Each game with its account, followers, posts, live and upcoming matches, live streams |
| GET, PATCH | `/admin/games/:game` | Owner | A game's account with its totals; PATCH takes `userBio` and pictures like `/me` (the name stays) |
| GET, POST | `/admin/games/:game/notifications`, `…/read` | Owner | Its notifications, like `/notifications` |
| … | `/admin/official/…` | Owner | The same for the main game (Mobile Legends) |
| GET, PATCH | `/admin/daily-post` | Owner | `{ on, lastDay }`; PATCH `{ on }` switches the automatic daily post |
| GET | `/admin/comments` | Admin | Newest 50 comments on any post |
| GET | `/admin/reports?status=open\|done` | Admin | Reports, newest first (100) |
| PATCH | `/admin/reports/:id` | Admin | `{ status: 'open' \| 'done' }` |
| GET | `/users/:username` | – | Public profile: bio, picture, type, join date, follower/following/post counts. A private profile only gives `{ _id, username, profilePictureUrl, private: true }` |
| PUT | `/users/:id/follow` | Bearer | Follow a game account (members can't be followed) → `{ following, followers }` |
| DELETE | `/users/:id/follow` | Bearer | Unfollow → `{ following, followers }` |
| GET | `/teams` | – | Teams with recent or planned matches, with their next match |
| GET | `/teams/:game/:name` | – | One team: logo, followers, upcoming matches, latest results and `stats`: `record` (with `winRate` in %), `maps` won and lost, current `streak`, last 10 results as `form`, the 5 most played `rivals` and `competitions` with the record in each, and `since` (first result). From every finished match with a score in that game. Teams of matches without a game are under `Other` |
| PUT, DELETE | `/teams/:game/:name/follow` | Bearer | Follow or unfollow a team → `{ following, followers }` |
| GET | `/notifications` | Bearer | Your newest 50 → `{ items, unread, newest }`. Followers of a game hear about new posts, scheduled streams and going live; followers of a team about its matches; authors about comments, likes and new followers. Kept for 30 days |
| GET | `/notifications/unread` | Bearer | `{ unread }`, for the bell (the site asks once a minute) |
| POST | `/notifications/read` | Bearer | `{ upTo }` (`newest` from the list) marks them read → `{ unread }` |
| GET | `/posts?author=<id>&game=&cursor=&limit=` | optional | Posts, newest first, `limit` at a time (1–50, default 10). Each carries its last 2 `comments` and `commentCount`. With a token, each has `likedByMe` / `savedByMe`. See "Loading as you scroll" |
| GET | `/posts/:id` | optional | One post, with all its comments |
| POST | `/posts` | Admin | Multipart: `caption`, `game?` (the post comes from that game's account; Mobile Legends when empty), `body?`, up to 4 `images` (JPG/PNG/GIF/WEBP, 5 MB each) |
| POST | `/posts/:id/like` | Bearer | Toggle like |
| POST | `/posts/:id/save` | Bearer | Toggle saved → `{ saved }` |
| POST | `/posts/:id/share` | – | Count a share → `{ shares }` |
| POST | `/posts/:id/comments` | Bearer | `{ comment }` (max 500 chars) |
| PATCH | `/posts/:id` | Admin | Multipart: `caption?`, `body?`, `game?` (moves it to that game's account), `keepImages?` (JSON list of current photos to keep), new `images` |
| DELETE | `/posts/:id/comments/:commentId` | Bearer | Delete a comment (its author or an admin) |
| DELETE | `/posts/:id` | Admin | Delete post and its uploaded images |
| GET | `/streams?status=live\|upcoming\|ended&author=<id>` | – | Streams. `upcoming` leaves out ones more than 3 hours late; a stream left live for 12 hours is ended automatically |
| GET | `/streams/:id` | – | One stream |
| POST | `/streams` | Admin | `{ title, startTime, game?, platform?, thumbnail?, url?, description? }`. `url` is where the stream really runs (YouTube, Twitch, X…); the platform is detected from it when left empty |
| PATCH | `/streams/:id` | Admin | Edit any of the fields above, and/or `status`: upcoming → live → ended (or upcoming → ended). Going live needs a `url` |
| DELETE | `/streams/:id` | Admin | Delete stream |
| GET | `/matches?overdue=1` | – | Upcoming and live matches, soonest first, up to 50 of each game. Upcoming ones more than 3 hours past their start, and ones live for over 12 hours, are only listed with `overdue=1` |
| GET | `/matches/results?game=&cursor=&limit=` | – | Finished matches with scores, most recent first: up to `limit` of each game (1–100, default 60). With a game, `cursor` loads the next page |
| GET | `/matches/:id` | – | One match. Matches from PandaScore also have `maps`: each game of the series that started, `{ number, winner: 'a'\|'b'\|'', minutes }`, and `leagueLogo`, `tier` (`s` biggest to `d`), `prizePool` and `region` |
| GET | `/matches/:id/context` | – | `{ form: { a, b }, meetings: { list, a, b }, stats: { a, b } }`: each team's last 5 results in the same game, and the last 5 meetings of the two with how many each won (from team A's side); only matches before this one count. `stats` is each team's whole record in the game: `{ played, wins, losses, draws, winRate, maps, streak }` |
| POST | `/matches` | Admin | `{ teamA, teamB, startTime, teamALogo?, teamBLogo?, game?, competition?, thumbnail?, status?, scoreA?, scoreB? }` |
| PATCH | `/matches/:id` | Admin | Enter the score (`scoreA`, `scoreB`: 0–99 or `null`), set `status`, or fix any detail. Admins can also do this on the match page |
| DELETE | `/matches/:id` | Admin | Delete match |

Uploaded images are stored in MongoDB (the `images` collection) and served at `/uploads/<name>`, so they
survive restarts on hosts with temporary disks. Browsers shrink photos before uploading. MongoDB Atlas' free
plan holds 512 MB in total; move to cloud storage (e.g. Cloudinary or S3) if you get close.
