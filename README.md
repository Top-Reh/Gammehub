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
npm run dev            # http://localhost:3000
```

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

Passwords are stored as bcrypt hashes. Login returns a JWT (valid 7 days) that the frontend
keeps in `localStorage` and sends as `Authorization: Bearer <token>`.

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/signup` | – | `{ username, email, password, profilePictureUrl? }` → `{ token, user }` |
| POST | `/login` | – | `{ username, password }` → `{ token, user }` |
| GET | `/me` | Bearer | Current user with saved/liked posts and following |
| GET | `/posts?author=<id>` | optional | Posts, newest first. With a token, each has `likedByMe` / `savedByMe` |
| POST | `/posts` | Admin | Multipart: `caption`, `body?`, up to 4 `images` (JPG/PNG/GIF/WEBP, 5 MB each) |
| POST | `/posts/:id/like` | Bearer | Toggle like |
| POST | `/posts/:id/save` | Bearer | Toggle saved → `{ saved }` |
| POST | `/posts/:id/comments` | Bearer | `{ comment }` (max 500 chars) |
| DELETE | `/posts/:id` | Admin | Delete post and its uploaded images |
| GET | `/streams?status=live\|upcoming\|ended&author=<id>` | – | Streams |
| POST | `/streams` | Admin | `{ title, startTime, game?, platform?, thumbnail? }` |
| PATCH | `/streams/:id` | Admin | `{ status }`: upcoming → live → ended (or upcoming → ended) |
| DELETE | `/streams/:id` | Admin | Delete stream |
| GET | `/matches` | – | Upcoming and live matches, soonest first |
| POST | `/matches` | Admin | `{ teamA, teamB, startTime, teamALogo?, teamBLogo?, game?, competition?, thumbnail? }` |

Uploaded images are saved in `gaming-web-backend/uploads/` (not committed). That folder is
lost on hosts with temporary disks, so switch to cloud storage (e.g. Cloudinary or S3) before deploying.
