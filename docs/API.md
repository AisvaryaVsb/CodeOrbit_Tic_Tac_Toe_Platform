# XO Intelligence — REST API Documentation

Base URL: `/api`

All responses follow a consistent envelope:

```json
{
  "success": true,
  "data": { ... }
}
```

Errors return appropriate HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`) with:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

## Authentication & User Profile

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (`username`, `email`, `password`, optional `displayName`). Hashes password with bcryptjs and returns JWT. |
| `POST` | `/api/auth/login` | Public | Authenticate via `identifier` (email or username) and `password`. Returns JWT. |
| `POST` | `/api/auth/guest` | Public | Create a temporary guest account and JWT for instant play. |
| `GET` | `/api/auth/me` | Bearer JWT | Fetch current user profile. |
| `GET` | `/api/users/profile` | Bearer JWT | Fetch current user profile. |
| `PATCH` | `/api/users/profile` | Bearer JWT | Update display name, bio, avatar color, board theme, sound, and accessibility preferences. |

## Games & Replay

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/games` | Bearer JWT | Create a new match (`mode`, optional `difficulty`, `humanSymbol`, `opponentName`). If Human chooses `O` vs AI, AI plays its opening `X` move immediately. |
| `GET` | `/api/games` | Bearer JWT | List all games owned by the authenticated user. |
| `GET` | `/api/games/:id` | Bearer JWT | Fetch a single game record for replay/inspection (enforces ownership). |
| `POST` | `/api/games/:id/move` | Bearer JWT | Submit a human move (`index` 0–8, `timeSpentMs`, `durationMs`). Validates turn order, cell availability, and game completion; computes move quality and triggers AI reply in `human-vs-ai`. |
| `POST` | `/api/games/:id/undo` | Bearer JWT | Undo the previous turn (reverses AI reply + human move in `human-vs-ai`). |
| `POST` | `/api/games/complete` | Bearer JWT | Persist a completed AI vs AI match for replay and history. |

## AI Engine & Decision Explorer

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/ai/move` | Public | Compute AI move for a board (`board`, `aiPlayer`, `difficulty`, optional `algorithm`, `includeComparison`, `includeTree`). |
| `POST` | `/api/ai/analyze` | Public | Full Hard/Alpha-Beta position analysis with candidate move scores, Minimax vs Alpha-Beta comparison, and decision tree. |
| `POST` | `/api/ai/hint` | Public | Returns the optimal move and a beginner-friendly hint explanation. |

## Challenges, Analytics, Leaderboard & Achievements

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/challenges` | Optional JWT | List all tactical puzzles and whether the current user has solved them. |
| `POST` | `/api/challenges/:id/attempt` | Optional JWT | Evaluate a puzzle move using the live Minimax engine and return detailed feedback. |
| `GET` | `/api/analytics` | Bearer JWT | Compute real-time summary stats, chart series, recent matches, and smart recommendations from stored games. |
| `GET` | `/api/leaderboard` | Optional JWT | Global rankings sorted by Win Rate, Most Games Played, and Longest Win Streak. |
| `GET` | `/api/achievements` | Bearer JWT | List all achievement badges and their unlock status for the current user. |
