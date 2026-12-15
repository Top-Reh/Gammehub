# Gaming Web

Esports community site: live streams, match schedules, posts, and user/admin profiles.

- `gaming-web/` – React 19 + Vite + Tailwind frontend
- `gaming-web-backend/` – Express 5 + MongoDB (Mongoose) API

## Setup

Requires Node.js 20+ and a MongoDB database (local or Atlas).

### Backend

```bash
cd gaming-web-backend
npm install
cp .env.example .env   # then fill in MONGO_URI and JWT_SECRET
npm run seed           # load sample posts, streams and matches (keeps anything admins created)
npm run seed:demo      # optional: demo accounts, posts, comments and streams (dev databases only)
npm run dev            # http://localhost:3000
npm test               # API tests (in-memory MongoDB, no .env needed)
```

`npm run seed:demo` creates 2 admins (`arena_admin`, `caster_nova`) and 6 fans (e.g. `mlbb_maniac`),
plus posts tagged by game, streams with source links, and matches with results in four games,
all with the password `demo-password` (or `DEMO_PASSWORD` from `.env`). Running it again replaces
only the demo content. Run it after `npm run seed`, which clears matches.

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
- To make an account an admin (needed for `/admin`):

  ```bash
  cd gaming-web-backend
  npm run make-admin -- <username>
  ```

  The user must log out and back in afterwards.

Usernames are 3–30 letters, numbers, `.`, `_` or `-`; passwords are 8 characters to 72 bytes.
Passwords are stored as bcrypt hashes. Login returns a JWT (valid 7 days) that the frontend
keeps in `localStorage` and sends as `Authorization: Bearer <token>`.

## Security

- **Headers:** `helmet` sets standard security headers.
- **CORS:** only the sites in `CORS_ORIGINS` can call the API from a browser (any localhost port when unset).
- **Rate limits per IP:** 300 requests/minute overall, 10 failed logins per 15 minutes,
  5 signups per hour. Limits are set in `DEFAULT_LIMITS` in `gaming-web-backend/app.js`.
  Behind a proxy, set `TRUST_PROXY=1` or every visitor shares one limit.
- **Validation:** every request body and query is checked with zod schemas
  (`gaming-web-backend/validation/schemas.js`). Errors are returned as
  `{ message, errors: [{ field, message }] }` with status 400.

## Deployment

**Frontend: GitHub Pages.** Every push to `main` runs `.github/workflows/deploy-pages.yml`, which
publishes `gaming-web` to https://top-reh.github.io/Gammehub/. Set up once in the repository settings:

1. **Pages** → Source: **GitHub Actions**.
2. **Secrets and variables → Actions → Variables** → add `VITE_API_URL` with the backend's https address.
   Run the workflow again after changing it.

**Backend: a Node host** (Render, Railway...), because Pages only serves static files. Root directory
`gaming-web-backend`, build `npm install`, start `npm start`, and these environment variables:
`MONGO_URI`, `JWT_SECRET`, `CORS_ORIGINS=https://top-reh.github.io`, `TRUST_PROXY=1`.
Don't load demo data into a database used by a public site: the demo password is in this file.

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/signup` | – | `{ username, email, password, profilePictureUrl? }` → `{ token, user }` |
| POST | `/login` | – | `{ username, password }` → `{ token, user }` |
| GET | `/me` | Bearer | Current user with saved/liked posts and following |
| GET | `/users/:username` | – | Public profile: bio, picture, type, join date, follower/following/post counts |
| GET | `/posts?author=<id>` | optional | Posts, newest first. With a token, each has `likedByMe` / `savedByMe` |
| GET | `/posts/:id` | optional | One post |
| POST | `/posts` | Admin | Multipart: `caption`, `body?`, `game?`, up to 4 `images` (JPG/PNG/GIF/WEBP, 5 MB each) |
| POST | `/posts/:id/like` | Bearer | Toggle like |
| POST | `/posts/:id/save` | Bearer | Toggle saved → `{ saved }` |
| POST | `/posts/:id/share` | – | Count a share → `{ shares }` |
| POST | `/posts/:id/comments` | Bearer | `{ comment }` (max 500 chars) |
| DELETE | `/posts/:id/comments/:commentId` | Bearer | Delete a comment (its author or an admin) |
| DELETE | `/posts/:id` | Admin | Delete post and its uploaded images |
| GET | `/streams?status=live\|upcoming\|ended&author=<id>` | – | Streams |
| GET | `/streams/:id` | – | One stream |
| POST | `/streams` | Admin | `{ title, startTime, game?, platform?, thumbnail?, url?, description? }`. `url` is where the stream really runs (YouTube, Twitch, X…); the platform is detected from it when left empty |
| PATCH | `/streams/:id` | Admin | Edit any of the fields above, and/or `status`: upcoming → live → ended (or upcoming → ended) |
| DELETE | `/streams/:id` | Admin | Delete stream |
| GET | `/matches` | – | Upcoming and live matches, soonest first |
| GET | `/matches/results?game=&limit=` | – | Finished matches with scores, most recent first (limit 1–100, default 60) |
| GET | `/matches/:id` | – | One match |
| POST | `/matches` | Admin | `{ teamA, teamB, startTime, teamALogo?, teamBLogo?, game?, competition?, thumbnail?, status?, scoreA?, scoreB? }` |
| PATCH | `/matches/:id` | Admin | Enter the score (`scoreA`, `scoreB`: 0–99 or `null`), set `status`, or fix any detail. Admins can also do this on the match page |

Uploaded images are saved in `gaming-web-backend/uploads/` (not committed). That folder is
lost on hosts with temporary disks, so switch to cloud storage (e.g. Cloudinary or S3) before deploying.
