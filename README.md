# XO Intelligence — AI-Powered Strategic Gaming Platform

**XO Intelligence** transforms classic Tic-Tac-Toe into a production-quality, beginner-friendly strategic gaming and AI visualization platform powered by **Minimax**, **Alpha-Beta Pruning**, **Heuristic Search**, **React + TypeScript**, **Node.js + Express**, and **MongoDB / Mongoose**.

> **Core Design Philosophy:** *Advanced Technology Behind the Scenes, Simple Experience for Everyone.*

---

## Key Features

- **4 Complete Game Modes**:
  - **Play with Computer (Human vs AI)**: Easy, Medium, and unbeatable Hard AI, symbol selection (X or O), Undo, Hint, Timer, Sound Effects, and plain-English AI explanations (with an optional *"How does the AI think?"* technical drawer).
  - **Play with Friend (Human vs Human)**: Local 2-player mode with live score tracking.
  - **Watch AI vs AI**: Step-by-step or auto-play arena comparing two AI agents in real time.
  - **Tactical Challenge Mode**: 8 curated tactical puzzles evaluated by the live Minimax engine with instant explanations.
- **AI Decision Explorer (AI Lab)**: Interactive position editor, Minimax & Alpha-Beta decision tree visualizer highlighting pruned branches ($\beta \le \alpha$), candidate move evaluation scores, and live Minimax vs. Alpha-Beta performance charts.
- **Analytics, History & Replay**: Real-time statistics (win rate, streaks, average duration, difficulty breakdown via Recharts), filterable match history, and step-by-step match replay with move-quality / mistake detection.
- **Authentication, Leaderboard & Achievements**: Registration, Login, bcrypt password hashing, JWT authentication, Guest Mode, global rankings (Win Rate, Most Games, Longest Streak), and 6 gameplay-unlocked achievement badges.
- **Accessible, Beginner-First UI**: Clean light interface, 4 customizable board themes (including High Contrast), keyboard navigation (arrow keys + digits `1–9`), ARIA grid labels, Web Audio chimes, and reduced-motion support.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React, Recharts, React Router
- **Backend**: Node.js, Express, TypeScript, Zod validation, `bcryptjs`, `jsonwebtoken`, Helmet, CORS
- **Database**: MongoDB + Mongoose (with automatic local persistent JSON fallback when `mongod` is unavailable)
- **Testing**: Vitest, React Testing Library, Supertest

---

## Project Structure

```text
Tic-Tac-Toe/
├── client/
│   └── src/
│       ├── components/   # Navbar, accessible GameBoard
│       ├── context/      # AuthContext, SettingsContext
│       ├── pages/        # All 14 application pages
│       ├── services/     # Typed REST API client
│       ├── styles/       # Tailwind CSS + accessibility styles
│       ├── types/        # Frontend TypeScript interfaces
│       └── utils/        # Board themes & Web Audio sound FX
├── server/
│   └── src/
│       ├── algorithms/   # gameEngine.ts, aiEngine.ts (Minimax, Alpha-Beta, Heuristics)
│       ├── config/       # env.ts, database.ts
│       ├── controllers/  # auth, game, ai, platform controllers
│       ├── middleware/   # JWT auth & centralized error handler
│       ├── models/       # Mongoose schemas (User, Game, Achievement, ChallengeAttempt)
│       ├── routes/       # Express REST API router
│       ├── services/     # Business logic & unified repository
│       ├── types/        # Backend TypeScript types
│       └── utils/        # AppError class
├── tests/                # Unit, AI algorithm, Supertest API, and React UI tests
├── docs/                 # API, Database Schema, AI Algorithms, and Architecture docs
├── .env.example          # Environment variable template
└── package.json          # npm workspaces root scripts
```

---

## Documentation & Architecture

- [System Architecture & Diagram](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [AI Algorithms & Complexity](docs/AI_ALGORITHMS.md)

### Architecture Overview

```mermaid
flowchart LR
    A["React + Vite Frontend\n(14 Pages, Recharts, Framer Motion)"] <-->|"REST JSON + JWT"| B["Express + TypeScript API\n(Zod, Auth, Services)"]
    B --> C["AI & Game Engine\n(Minimax, Alpha-Beta, Heuristics)"]
    B --> D["Mongoose / MongoDB\n(with Local JSON Store Fallback)"]
```

---

## Installation & Setup

### Prerequisites
- **Node.js** `v20+` (verified on `v22.23.0`)
- **npm** `v10+`
- **MongoDB** (optional — if MongoDB is not running locally, the server automatically uses a local persistent JSON store in `server/data/xo-intelligence-db.json`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `.env` in `server/` (or root) and adjust `JWT_SECRET` / `MONGODB_URI` as needed:
```bash
cp .env.example .env
```

### 3. Run Development Servers (Frontend + Backend)
```bash
npm run dev
```
- Frontend runs at `http://localhost:5173`
- Backend API runs at `http://localhost:5000/api`

### 4. Typecheck, Build & Test
```bash
npm run lint    # TypeScript check across server & client
npm test        # Run all Vitest unit, AI, API (Supertest), and UI tests
npm run build   # Production build for server and client
```

---

## Application Pages & UI Highlights

1. **Landing Page (`/`)**: Welcoming hero with *"Play with Computer"*, *"Play with Friend"*, *"Learn How to Play"*, and a 3-step beginner guide.
2. **Play & Difficulty Selector (`/play`)**: Easy, Medium, and Hard cards with friendly descriptions and symbol selection.
3. **Game Board (`/game`)**: Distraction-free 3×3 board, Undo, Hint, Restart, Timer, Sound toggle, and optional *"How does the AI think?"* panel.
4. **AI Lab (`/ai-lab`)**: Interactive position editor, Minimax vs. Alpha-Beta bar chart, candidate scores, and expandable decision tree.
5. **Challenge Mode (`/challenges`)**: 8 tactical puzzles with live Minimax evaluation.
6. **Progress & Analytics (`/analytics`)**: Plain-English summaries with Pie, Bar, and Line charts.
7. **History (`/history`) & Replay (`/replay/:id`)**: Match records with move-by-move scrubber and mistake detection.
8. **Leaderboard (`/leaderboard`), Profile (`/profile`), Settings (`/settings`), Login (`/login`), Register (`/register`), Dashboard (`/dashboard`)**.
