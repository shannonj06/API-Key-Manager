# API Key Manager

A small full-stack app I built to practice full-stack development. Users can sign up, log in, and create, view, and revoke API keys.

## Tech Stack

- **Frontend:** React, React Router, Vite
- **Backend:** Node.js, Express, express-session
- **Database:** SQLite (better-sqlite3)
- **Security:** Argon2 password hashing, SHA-256 hashed API keys (the full key is shown only once, when it's created), httpOnly session cookies

## Running Locally

```bash
# install dependencies
npm install
cd server && npm install && cd ..

# start the API (port 3000)
cd server && node --env-file=.env server.mjs

# in another terminal, start the frontend
npm run dev
```

Create `server/.env` with `PORT=3000` and `SESSION_SECRET=<any random string>`.

## API Endpoints

| Method | Route           | Description            |
| ------ | --------------- | ---------------------- |
| POST   | /api/signup     | Create an account      |
| POST   | /api/login      | Log in                 |
| GET    | /api/me         | Get the current user   |
| POST   | /api/createkey  | Create a new API key   |
| GET    | /api/getkeys    | List your keys         |
| DELETE | /api/keys/:id   | Revoke a key           |

## Tests

```bash
cd server && npm test
```
