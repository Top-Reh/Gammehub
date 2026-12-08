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
npm run seed           # optional: load sample home posts (deletes existing posts)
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

- Sign up at `/signin`. Every new account is a normal `user`.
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
| GET | `/home-posts` | – | All posts, newest first |
| POST | `/home-posts/:id/like` | – | Increment likes |
| GET | `/live`, `/upcoming`, `/upcoming-matches` | – | Sample stream/match data |
