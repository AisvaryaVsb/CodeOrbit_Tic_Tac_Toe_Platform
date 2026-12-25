# XO Intelligence — Database Schema Documentation

XO Intelligence uses **MongoDB with Mongoose** (`server/src/models/`) and automatically falls back to a local persistent JSON repository (`server/data/xo-intelligence-db.json`) when MongoDB is unavailable offline.

## 1. `users` Collection (`User.model.ts`)

| Field | Type | Constraints / Indexes | Description |
| --- | --- | --- | --- |
| `id` | String (UUID) | Required, Unique, Indexed | Application user identifier |
| `username` | String | Required, Unique, 3–30 chars, Indexed | Unique handle |
| `email` | String | Required, Unique, Lowercase, Indexed | User email address |
| `passwordHash` | String | Required | Bcrypt password hash |
| `isGuest` | Boolean | Default `false` | Indicates Guest Mode session |
| `profile.displayName` | String | Required, Max 50 chars | Name shown on UI & leaderboard |
| `profile.bio` | String | Max 240 chars | Short user bio |
| `profile.avatarColor` | String | Hex color | Avatar badge color |
| `profile.preferredTheme` | Enum | `classic-blue`, `soft-violet`, `fresh-teal`, `high-contrast` | Board theme preference |
| `profile.soundEnabled` | Boolean | Default `true` | Audio toggle |
| `profile.reducedMotion` | Boolean | Default `false` | Accessibility motion setting |
| `profile.showTechnicalAIByDefault` | Boolean | Default `false` | AI explanation detail default |
| `createdAt` / `updatedAt` | ISO String | Required | Timestamps |

## 2. `games` Collection (`Game.model.ts`)

| Field | Type | Constraints / Indexes | Description |
| --- | --- | --- | --- |
| `id` | String (UUID) | Required, Unique, Indexed | Game identifier |
| `userId` | String | Required, Indexed | Owner user ID |
| `playerName` / `opponentName` | String | Required | Display names for participants |
| `mode` | Enum | `human-vs-ai`, `human-vs-human`, `ai-vs-ai`, `challenge` | Game mode |
| `difficulty` | Enum | `easy`, `medium`, `hard` | AI difficulty (if applicable) |
| `humanSymbol` / `aiSymbol` | Enum | `X` or `O` | Assigned board marks |
| `currentTurn` | Enum | `X` or `O` | Active turn |
| `board` | Array(9) | `'X' \| 'O' \| null` | Current 3×3 board state |
| `moves` | Array\<MoveRecord\> | Embedded subdocuments | Chronological move history with timestamps, AI stats, and mistake flags |
| `status` | Enum | `active`, `completed`, Indexed | Match lifecycle state |
| `winner` | Enum | `'X'`, `'O'`, `'draw'`, `null` | Winning symbol or draw |
| `resultForUser` | Enum | `win`, `loss`, `draw`, `in_progress` | Outcome from user's perspective |
| `winningLine` | Array(3) | `number[] \| null` | Indices of the 3 winning squares |
| `durationMs` | Number | Default `0` | Total active game time in ms |
| `createdAt` / `completedAt` | ISO String | Indexed (`userId`, `createdAt`) | Timestamps |

## 3. `achievements` Collection (`Achievement.model.ts`)

| Field | Type | Constraints / Indexes | Description |
| --- | --- | --- | --- |
| `id` | String (UUID) | Required, Unique | Record identifier |
| `userId` | String | Required, Compound Unique Index `(userId, type)` | Owner user ID |
| `type` | String | Required | Achievement key (`FIRST_VICTORY`, `FIVE_WIN_STREAK`, etc.) |
| `unlockedAt` | ISO String | Required | Timestamp when unlocked |

## 4. `challengeattempts` Collection (`Achievement.model.ts`)

| Field | Type | Constraints / Indexes | Description |
| --- | --- | --- | --- |
| `id` | String (UUID) | Required, Unique | Attempt identifier |
| `userId` | String | Required, Indexed | Player ID |
| `challengeId` | String | Required, Indexed | Puzzle ID |
| `selectedMove` | Number | 0–8 | Square selected by user |
| `solved` | Boolean | Required | Whether move matched optimal play |
| `attemptedAt` | ISO String | Required | Timestamp |
