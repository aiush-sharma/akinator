# Akinator Backend

Admin API for a character-guessing game, built with Node.js, Express 5 and MongoDB (Mongoose). Uses ES modules.

> The player-facing game routes and guess engine are not built yet.

## Requirements

- Node.js 20 or newer
- MongoDB (Atlas or local)

## Setup

```bash
cd backend
npm install
```

Create `backend/.env`:

```dotenv
PORT=8000
MONGO_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/mindspark
JWT_SECRET=long-random-string
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=at-least-12-characters
```

Never commit `.env`. Add `.env` and `node_modules/` to `.gitignore`.

Create the first admin, then start the server:

```bash
node createAdmin.js
node index.js        # or: npx nodemon index.js
```

## Folder structure

```
backend/
├── index.js          # app entry point
├── createAdmin.js    # creates the first admin
├── controllers/      # request logic
├── lib/              # database connection, JWT signing
├── middleware/       # auth, rate limit, ID check, errors
├── routes/           # URL to controller mapping
└── schema/           # Mongoose models
```

## API

Base URL: `http://localhost:8000/api/admin`

All routes except `/login` need the header `Authorization: Bearer <token>`. Tokens expire after 2 hours.

| Method | Route                | Body                                    | Description                            |
| ------ | -------------------- | --------------------------------------- | -------------------------------------- |
| POST   | `/login`             | `{ email, password }`                   | Returns `{ token }`                    |
| GET    | `/stats`             |                                         | Character, question and pending counts |
| GET    | `/submissions`       |                                         | Pending submissions (up to 100)        |
| PATCH  | `/submissions/:id`   | `{ "action": "approve" }` or `"reject"` | Review a submission                    |
| GET    | `/characters?page=1` |                                         | List characters, 20 per page           |
| POST   | `/characters`        | `{ name, imageUrl?, answers? }`         | Add a character                        |
| PATCH  | `/characters/:id`    | any of the above                        | Update                                 |
| DELETE | `/characters/:id`    |                                         | Delete                                 |
| GET    | `/questions?page=1`  |                                         | List questions, 20 per page            |
| POST   | `/questions`         | `{ text, active? }`                     | Add a question                         |
| PATCH  | `/questions/:id`     | any of the above                        | Update                                 |
| DELETE | `/questions/:id`     |                                         | Delete                                 |

`answers` maps a question ID to a number: Yes `1`, Probably `0.75`, Don't know `0.5`, Probably not `0.25`, No `0`.

Sending `answers` in a PATCH replaces all of that character's answers.

## Data models

| Model      | Fields                                  |
| ---------- | --------------------------------------- |
| Admin      | email, passwordHash                     |
| Character  | name, imageUrl, answers, timesPlayed    |
| Question   | text, active                            |
| Submission | name, question, answer, history, status |

## Status codes

| Code | Meaning                                     |
| ---- | ------------------------------------------- |
| 400  | Invalid input or ID                         |
| 401  | Missing, wrong or expired login             |
| 404  | Record or route not found                   |
| 409  | Already exists                              |
| 429  | Too many login attempts (10 per 15 minutes) |
| 500  | Server error, see the terminal              |

## Troubleshooting

- **`Cannot find package`**: run `npm install` inside `backend`. The JWT package is `jsonwebtoken`, not `jwt`.
- **`querySrv ECONNREFUSED`**: a DNS problem. Add to `lib/db.js`:
  ```js
  import dns from "node:dns";
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
  ```
- **Wrong email or password**: the password is stored in the database, so editing `.env` does not change it.
- **`Cannot GET` or `Cannot POST`**: check the method and URL against the API table.
