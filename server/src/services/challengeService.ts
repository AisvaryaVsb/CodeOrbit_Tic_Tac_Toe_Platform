import crypto from 'node:crypto';
import { CHALLENGE_PUZZLES, evaluateChallengeMove } from '../algorithms/challengeEngine.js';
import { achievementService } from './achievementService.js';
import { repository } from './repository.js';

export { CHALLENGE_PUZZLES };

export const challengeService = {
  async listChallenges(userId?: string) {
    const attempts = userId ? await repository.listChallengeAttemptsByUser(userId) : [];
    const solvedSet = new Set(attempts.filter((a) => a.solved).map((a) => a.challengeId));

    return CHALLENGE_PUZZLES.map((puzzle) => ({
      ...puzzle,
      solved: solvedSet.has(puzzle.id),
    }));
  },

  async attemptChallenge(challengeId: string, selectedMove: number, userId?: string) {
    const result = evaluateChallengeMove(challengeId, selectedMove);

    if (userId) {
      await repository.createChallengeAttempt({
        id: crypto.randomUUID(),
        userId,
        challengeId: result.challengeId,
        selectedMove: result.selectedMove,
        solved: result.solved,
        attemptedAt: new Date().toISOString(),
      });
      await achievementService.evaluateAndUnlockForUser(userId);
    }

    return result;
  },
};
