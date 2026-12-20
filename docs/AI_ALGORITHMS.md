# XO Intelligence — AI Algorithms & Decision Engine

All AI decisions in XO Intelligence are calculated dynamically in `server/src/algorithms/aiEngine.ts` without hardcoded responses.

## 1. Difficulty Tiers

### Easy (`random-heuristic`)
- Scans legal unoccupied squares (`getAvailableMoves`).
- ~70% of the time picks a legal move uniformly at random; ~30% of the time checks for an immediate 1-ply win or block so gameplay feels approachable for beginners.

### Medium (`heuristic`)
Uses an ordered tactical rule hierarchy:
1. **Immediate Win**: Take any square that completes 3-in-a-row immediately.
2. **Immediate Block**: Block any square where the opponent would win on their next turn.
3. **Create a Fork**: Find a square that simultaneously creates 2 or more winning threats.
4. **Block Opponent Fork**: Block a single fork, or force the opponent to defend if multiple forks exist.
5. **Center Control**: Claim square 4 (center) if open.
6. **Opposite Corner**: Counter an opponent's corner with the opposite corner.
7. **Empty Corner / Empty Edge**: Fall back to corners (`0, 2, 6, 8`), then edges (`1, 3, 5, 7`).

### Hard (`alpha-beta` / `minimax`)
Uses **Minimax with Alpha-Beta Pruning** and depth-aware terminal scoring:

```text
Terminal Score:
  AI Wins       = +10 - depth   (faster wins score higher)
  Opponent Wins = depth - 10    (delays loss as long as possible)
  Draw          = 0
```

- **Move Ordering**: Evaluates `[4, 0, 2, 6, 8, 1, 3, 5, 7]` (center → corners → edges) first to maximize Alpha-Beta cutoffs (`β <= α`).
- **Benchmarking**: When `includeComparison` is enabled, the engine also runs plain unpruned Minimax on the exact same board state to report:
  - `minimaxStates` vs `alphaBetaStates`
  - `prunedBranches`
  - `statesSavedPercent`
  - Execution time (`ms`) via `performance.now()`.
- **Decision Tree Snapshot**: Builds a structured tree (`DecisionTreeNode`) marking optimal paths and pruned branches (`β <= α`) for interactive exploration in the **AI Lab**.

## 2. Plain-English + Technical Explanations

Every AI decision generates two explanations:
- `simpleExplanation`: Friendly, jargon-free reasoning for everyday players (e.g., *"I placed my mark in the top-right corner to block your winning line."*).
- `technicalExplanation`: Full algorithmic summary (score, evaluated states, pruned branches, execution time) shown when the user clicks **"How does the AI think?"** or visits the **AI Lab**.
