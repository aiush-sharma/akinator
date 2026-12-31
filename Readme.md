# Akinator Backend

API for a character-guessing game, built with Node.js, Express 5 and MongoDB (Mongoose). Uses ES modules.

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
CLIENT_URL=http://localhost:3000
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=at-least-12-characters
```

Never commit `.env`. Add `.env` and `node_modules/` to `.gitignore`.

Create the first admin, then start the server:

```bash
node createAdmin.js
npm run seed
node index.js        # or: npx nodemon index.js
```

`npm run seed` adds 19 starter game questions and 51 sample character profiles when missing. It retrieves exact-page thumbnails from Wikipedia, searches Wikipedia if the exact page has no thumbnail, and uses an initials avatar only if no usable Wikipedia image is found. Wikipedia article source links are saved and displayed. Seeding requires an internet connection. It reads all database questions and fills missing profile answers with the starter value or a neutral `0.5`, without replacing saved answers or custom images. New active questions added from the admin dashboard are immediately available in games; rerun the seed command to persist neutral answers for existing starter profiles. It is safe to run again.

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
| POST   | `/characters`        | `{ name, imageUrl?, imageSource?, answers? }` | Add a character                  |
| PATCH  | `/characters/:id`    | any of the above                        | Update                                 |
| DELETE | `/characters/:id`    |                                         | Delete                                 |
| GET    | `/questions?page=1`  |                                         | List questions, 20 per page            |
| POST   | `/questions`         | `{ text, active? }`                     | Add a question                         |
| PATCH  | `/questions/:id`     | any of the above                        | Update                                 |
| DELETE | `/questions/:id`     |                                         | Delete                                 |

`answers` maps a question ID to a number: Yes `1`, Probably `0.75`, Don't know `0.5`, Probably not `0.25`, No `0`.

Sending `answers` in a PATCH replaces all of that character's answers.

The admin character form loads all existing questions and lets you set each answer to Yes, No, or Unsure. Unsure is the default for new characters; editing a character keeps its saved answers until changed. API-supplied answers override the defaults.

Player game routes use the base URL `http://localhost:8000/api/games`:

| Method | Route | Description |
| ------ | ----- | ----------- |
| POST | `/` | Start a session and return the first active question |
| POST | `/:id/answers` | Save the current answer and return a question or character guess |
| DELETE | `/:id/answers/last` | Undo the last answer |
| POST | `/:id/result` | Confirm or reject the current guess |
| POST | `/:id/learn` | Create a pending character submission from the session's answer history |

The guess engine ranks characters by how closely their saved answers match the session and picks questions that best separate the leading candidates. It asks at least 15 questions before its first guess and requires a top score of at least 0.85 with a 0.05 lead over the runner-up; otherwise it continues up to 20 questions. Starting a game requires at least 15 active questions. If the player rejects two guesses, the game offers the teach form.

## Data models

| Model      | Fields                                  |
| ---------- | --------------------------------------- |
| Admin      | email, passwordHash                     |
| Character  | name, imageUrl, answers, timesPlayed    |
| Question   | text, active                            |
| Submission | name, question, answer, history, status |
| GameSession | history, asked questions, rejected characters, current question/guess, status |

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
