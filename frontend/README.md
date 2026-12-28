# MindSpark frontend

Next.js 16 App Router frontend for **MindSpark**, a character-guessing game.

- **Stack**: Next.js 16.5.3 (App Router, Cache Components, Partial Prefetching), React 19, Tailwind CSS v4, TypeScript, ESLint.
- **Design**: Midnight (dark default) and Daybreak (light) themes, Fredoka 600 headings/buttons and Inter 400/500 body, custom MindSpark SVG mascot, mobile-first 560px game layout and 1100px admin layout.
- **Accessibility**: WCAG AA contrast in both themes, visible focus rings, 44px+ tap targets, keyboard shortcuts (keys `1`–`5` for answers), semantic landmarks, `aria-live` toasts, and `prefers-reduced-motion` support.

## Run locally

Use Node 24 and pnpm 12 (see root `flake.nix`):

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm build
```

## Connecting to the backend

All frontend API calls go to same-origin `/api/*` by default. `next.config.ts` proxies those requests through `rewrites()` to `BACKEND_URL` (default `http://localhost:8000`, matching the backend README example), so CORS is not an issue on port 3000.

Copy `.env.example` to `.env.local` and adjust if the backend runs on a different port (backend `index.js` defaults to `PORT=5000`):

```bash
BACKEND_URL=http://localhost:8000
```

Alternatively, set `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:8000`) to call the backend directly from the browser. If you do, also set the backend's `CLIENT_URL=http://localhost:3000` because the backend uses fixed-origin CORS.

API layer:

- `lib/api/client.ts` — `apiFetch<T>` with JSON headers, optional bearer token, abort timeout, safe handling of empty `204` responses, and typed `ApiError` carrying HTTP status and the backend `{ error }` message.
- `lib/api/admin.ts` — typed admin functions matching the implemented Express routes.
- `lib/api/games.ts` — typed functions plus a defensive normalizer for the game routes specified in the architecture PDF.

## Test with the mock server (no MongoDB/backend needed)

A zero-dependency fake API lives at `scripts/mock-server.mjs` (repo root). It seeds 26 questions, 26 characters, and 6 pending submissions in memory and implements both `/api/games*` and `/api/admin/*`.

Run two terminals from the repo root:

```bash
# Terminal 1 — mock API on port 8000 (default BACKEND_URL, no .env.local needed)
node scripts/mock-server.mjs
# If node is not on PATH: nix develop --command node scripts/mock-server.mjs

# Terminal 2 — frontend
cd frontend
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

What you can exercise end to end:

- **Full game loop**: Start game → answer 4 questions (default `MOCK_QUESTIONS_BEFORE_GUESS=4`) → get a guess → reject twice (first rejection resumes `/play` with a fresh question and a different guess on the next answer; second opens `/learn`) → Submit a new character → it appears in `/admin` Pending submissions → Approve adds it to Characters, creates its distinguishing question, and updates stats. Confirm a guess to reach `/result`; Undo and Restart work too.
- **Admin dashboard**: `/admin/login` accepts **any non-empty email and password** (e.g. `admin@example.com` / `password123`). Stats tabs, submission approve/reject, and characters/questions CRUD with 20-per-page pagination all work.
- **Error & loading states**: password `wrong` returns `401 { "error": "Wrong email or password" }`; a token starting with `expired` triggers auto-logout; `MOCK_DELAY_MS` (default `180`) makes spinners and disabled states visible (`MOCK_DELAY_MS=0` for instant responses).
- Other optional env vars: `MOCK_PORT` (default `8000`) and `MOCK_QUESTIONS_BEFORE_GUESS` (default `4`). If you change `MOCK_PORT`, set `BACKEND_URL` in `frontend/.env.local` to match.

Mock data lives **only in memory and resets every time the script restarts**. The real `backend/` and MongoDB are not used.

## Admin usage

Go to `/admin/login`, sign in with an admin account created on the backend. The returned JWT is stored in `localStorage` under `mindspark_admin_token` and sent as `Authorization: Bearer <token>`; tokens expire after 2 hours. Any `401`/`403` clears the token and redirects to `/admin/login`.

Implemented admin endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/admin/login` | Sign in, returns `{ token }` |
| `GET` | `/api/admin/stats` | `{ characters, questions, pending }` |
| `GET` | `/api/admin/submissions` | Array of pending submissions |
| `PATCH` | `/api/admin/submissions/:id` | `{ action: "approve" \| "reject" }` |
| `GET/POST` | `/api/admin/characters` | List 20 per `?page=N` / create `{ name, imageUrl?, answers? }` |
| `PATCH/DELETE` | `/api/admin/characters/:id` | Update / delete (204 empty body) |
| `GET/POST` | `/api/admin/questions` | List 20 per `?page=N` / create `{ text, active? }` |
| `PATCH/DELETE` | `/api/admin/questions/:id` | Update / delete (204 empty body) |

## Game API contract (backend routes not built yet)

The player-facing `/api/games*` routes described in `UI/System Architecture Documentation.pdf` are **not implemented in `backend/` yet** (the backend README notes this). The frontend is wired to the following contract via `lib/api/games.ts`; the adapter also tolerates common field aliases (`id`/`_id`/`sessionId`, `question`/`nextQuestion`, `guess`/`character`) so small backend naming differences won't break the UI.

Answer values: **Yes = 1**, **Probably = 0.75**, **Don’t know = 0.5**, **Probably not = 0.25**, **No = 0**. Guess when top probability passes `0.85` or after 20 questions.

`POST /api/games` — create a session and return the first question:

```json
{
  "sessionId": "<id>",
  "question": { "_id": "<questionId>", "text": "Is your character a real person?" },
  "questionCount": 1
}
```

`POST /api/games/:id/answers` — save an answer:

```json
// request
{ "questionId": "<questionId>", "value": 1 }
```

Response is **either** the next question (`{ "question": { "_id", "text" }, "questionCount": 2 }`) **or** a guess (`{ "guess": { "_id"?, "name": "...", "imageUrl"?: "..." }, "done": true }`).

`DELETE /api/games/:id/answers/last` — undo the last answer; returns the restored previous question/state (`{ "question": { "_id", "text" }, "questionCount": 1 }`).

`POST /api/games/:id/result` — confirm or reject the guess:

```json
{ "correct": true }
```

The frontend also includes `action: "confirm" | "reject"` and optional `characterId` for compatibility, but `correct: boolean` is the documented contract. A reject response may return a next `question` to resume `/play`; a second reject opens `/learn`.

`POST /api/games/:id/learn` — submit a new character for review:

```json
{
  "name": "Ada Lovelace",
  "question": "Is your character a mathematician?",
  "answer": 1,
  "history": [{ "questionId": "<questionId>", "value": 1 }]
}
```

`answer` is `1` (yes) or `0` (no), and `history` matches the backend `Submission` schema so admin approval can map answers onto the new character.

Session progress is stored in `sessionStorage` (`mindspark-game-session-v1`) so refresh/navigation on `/play` preserves answers, history, rejected guesses, and question count.

## Routes

| Route | Page |
| --- | --- |
| `/` | Home — mascot, title, Start game, three steps |
| `/play` | Game — progress, question, 5 answers (keys `1`–`5`), Undo, Restart |
| `/guess` | Guess — character card, confirm/reject flow |
| `/learn` | Teach me — LearnForm for name, optional question and yes/no answer |
| `/result` | Result — happy mascot, Play again, Share result |
| `/how-to-play` | Help — steps, keyboard shortcuts, Undo and teaching |
| `/admin/login` | Admin sign-in |
| `/admin` | Admin dashboard — stats tabs, pending reviews, characters & questions CRUD |

## Themes and shortcuts

Midnight is the default dark theme; Daybreak follows the system color scheme unless overridden by the navbar toggle. The choice is persisted in `localStorage` (`mindspark-theme`) and applied by an inline script before hydration to avoid a flash of the wrong theme.

On `/play`, press `1`–`5` to pick Yes, Probably, Don’t know, Probably not, or No (ignored while typing in a form field or with modifier keys held).
