# XO Intelligence — System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 19 + TypeScript + Vite + Tailwind CSS)"]
        UI["14 Accessible Pages\n(Landing, Play, Board, AI Lab, Challenges, Analytics, History, Replay, Leaderboard, Profile, Settings)"]
        Ctx["AuthContext & SettingsContext\n(JWT Session + Themes + Audio + Reduced Motion)"]
        API["REST API Client (fetch + Bearer JWT)"]
        UI --> Ctx --> API
    end

    subgraph Server["Backend (Node.js + Express + TypeScript)"]
        Routes["Express API Router (/api/*)"]
        MW["Auth Middleware (JWT) + Zod Validation + Error Handler"]
        Services["Domain Services\n(Auth, Game, Challenge, Analytics, Achievement)"]
        Engine["Core Game Engine & AI Engine\n(Minimax, Alpha-Beta Pruning, Heuristics, Position Analyzer)"]
        Repo["Unified Repository Layer"]
        Routes --> MW --> Services
        Services --> Engine
        Services --> Repo
    end

    subgraph Storage["Database Layer"]
        Mongo["MongoDB + Mongoose\n(Users, Games, Achievements, ChallengeAttempts)"]
        Local["Local Persistent JSON Store\n(Automatic Offline Fallback)"]
        Repo --> Mongo
        Repo -. "Fallback if MongoDB unavailable" .-> Local
    end

    API <-->|"JSON over HTTP"| Routes
```

## Key Architectural Principles

1. **Beginner-First Frontend, Technical Power Behind the Scenes**: Everyday players can start a match in one click from the Landing Page with simple turn banners and plain-English AI explanations, while students and engineers can expand *"How does the AI think?"* or open the **AI Lab** for Minimax trees and Alpha-Beta pruning metrics.
2. **Server-Authoritative Game State**: All move validations, win/draw checks, AI calculations, mistake detections, and achievement unlocks execute on the backend so game records and analytics remain tamper-resistant.
3. **Zero-Config Resilience**: Automatically connects to MongoDB via Mongoose when `MONGODB_URI` is reachable, and transparently falls back to a local file-backed repository when running in environments without a local `mongod` daemon.
