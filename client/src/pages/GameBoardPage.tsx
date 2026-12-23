import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Brain,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  History,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameBoard } from '../components/GameBoard';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { api } from '../services/api';
import { AIDecision, Board, Difficulty, GameMode, GameRecord, MoveRecord, Player } from '../types';
import { soundFX } from '../utils/sound';

const WIN_LINES: Array<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkLocalWinner(board: Board): {
  winner: Player | 'draw' | null;
  line: [number, number, number] | null;
} {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((c) => c !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

export const GameBoardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { ensureSession } = useAuth();
  const { soundEnabled, showTechnicalAIByDefault, updateSettings } = useSettings();

  const mode = (searchParams.get('mode') as GameMode) || 'human-vs-ai';
  const difficulty = (searchParams.get('difficulty') as Difficulty) || 'easy';
  const humanSymbol = ((searchParams.get('symbol') as Player) || 'X') === 'O' ? 'O' : 'X';
  const opponentNameParam = searchParams.get('opponent') || 'Friend';
  const aiXDiff = (searchParams.get('aiX') as Difficulty) || 'medium';
  const aiODiff = (searchParams.get('aiO') as Difficulty) || 'hard';

  const [game, setGame] = useState<GameRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [latestDecision, setLatestDecision] = useState<AIDecision | null>(null);
  const [showTechDetails, setShowTechDetails] = useState(showTechnicalAIByDefault);
  const [hintMove, setHintMove] = useState<number | null>(null);
  const [hintMessage, setHintMessage] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hvhScores, setHvhScores] = useState({ X: 0, O: 0, draws: 0 });
  const [unlockedBadges, setUnlockedBadges] = useState<
    Array<{ type: string; title: string; description: string }>
  >([]);

  // AI vs AI state
  const [aiMatchBoard, setAiMatchBoard] = useState<Board>([
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const [aiMatchTurn, setAiMatchTurn] = useState<Player>('X');
  const [aiMatchMoves, setAiMatchMoves] = useState<MoveRecord[]>([]);
  const [aiMatchRunning, setAiMatchRunning] = useState(false);
  const [aiMatchWinner, setAiMatchWinner] = useState<{
    winner: Player | 'draw' | null;
    line: [number, number, number] | null;
  }>({ winner: null, line: null });
  const [savedAiMatchId, setSavedAiMatchId] = useState<string | null>(null);

  const turnStartRef = useRef<number>(Date.now());
  const gameStartRef = useRef<number>(Date.now());

  const startNewGame = useCallback(async () => {
    setLoading(true);
    setError('');
    setHintMove(null);
    setHintMessage('');
    setLatestDecision(null);
    setUnlockedBadges([]);
    setElapsedSec(0);
    gameStartRef.current = Date.now();
    turnStartRef.current = Date.now();

    try {
      await ensureSession();
      if (mode === 'ai-vs-ai') {
        setAiMatchBoard([null, null, null, null, null, null, null, null, null]);
        setAiMatchTurn('X');
        setAiMatchMoves([]);
        setAiMatchWinner({ winner: null, line: null });
        setAiMatchRunning(true);
        setSavedAiMatchId(null);
        setGame(null);
      } else {
        const res = await api.games.create({
          mode,
          difficulty: mode === 'human-vs-ai' ? difficulty : undefined,
          humanSymbol,
          opponentName: mode === 'human-vs-human' ? opponentNameParam : undefined,
        });
        setGame(res.game);
        if (res.aiOpeningDecision) {
          setLatestDecision(res.aiOpeningDecision);
          soundFX.playMove(res.aiOpeningDecision.player, soundEnabled);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start game.');
    } finally {
      setLoading(false);
    }
  }, [difficulty, ensureSession, humanSymbol, mode, opponentNameParam, soundEnabled]);

  useEffect(() => {
    setShowTechDetails(showTechnicalAIByDefault);
  }, [showTechnicalAIByDefault]);

  useEffect(() => {
    startNewGame();
  }, [startNewGame]);

  // Game duration timer
  useEffect(() => {
    const isFinished =
      mode === 'ai-vs-ai' ? aiMatchWinner.winner !== null : game?.status === 'completed';
    if (loading || isFinished) return;

    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - gameStartRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [aiMatchWinner.winner, game?.status, loading, mode]);

  // AI vs AI step executor
  const stepAiVsAi = useCallback(async () => {
    if (aiMatchWinner.winner !== null || busy) return;
    setBusy(true);
    try {
      const currentDiff = aiMatchTurn === 'X' ? aiXDiff : aiODiff;
      const res = await api.ai.computeMove({
        board: aiMatchBoard,
        aiPlayer: aiMatchTurn,
        difficulty: currentDiff,
        includeComparison: true,
      });
      const d = res.decision;
      const nextBoard = [...aiMatchBoard] as Board;
      nextBoard[d.move] = aiMatchTurn;
      const status = checkLocalWinner(nextBoard);
      const nextMove: MoveRecord = {
        moveNumber: aiMatchMoves.length + 1,
        player: aiMatchTurn,
        index: d.move,
        row: Math.floor(d.move / 3) + 1,
        col: (d.move % 3) + 1,
        boardAfter: nextBoard,
        timestamp: new Date().toISOString(),
        timeSpentMs: Math.round(d.executionTimeMs),
        isAI: true,
        intent: d.intent,
        simpleExplanation: d.simpleExplanation,
        technicalExplanation: d.technicalExplanation,
        evaluatedStates: d.evaluatedStates,
        prunedBranches: d.prunedBranches,
        executionTimeMs: d.executionTimeMs,
      };
      const updatedMoves = [...aiMatchMoves, nextMove];
      setAiMatchBoard(nextBoard);
      setAiMatchMoves(updatedMoves);
      setLatestDecision(d);
      soundFX.playMove(aiMatchTurn, soundEnabled);

      if (status.winner !== null) {
        setAiMatchWinner(status);
        setAiMatchRunning(false);
        if (status.winner === 'draw') soundFX.playDraw(soundEnabled);
        else soundFX.playWin(soundEnabled);

        const saved = await api.games.saveCompleted({
          mode: 'ai-vs-ai',
          difficulty: aiODiff,
          humanSymbol: 'X',
          aiSymbol: 'O',
          opponentName: `AI (${aiXDiff}) vs AI (${aiODiff})`,
          board: nextBoard,
          moves: updatedMoves,
          durationMs: Date.now() - gameStartRef.current,
        });
        setSavedAiMatchId(saved.game.id);
      } else {
        setAiMatchTurn(aiMatchTurn === 'X' ? 'O' : 'X');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI simulation step failed.');
      setAiMatchRunning(false);
    } finally {
      setBusy(false);
    }
  }, [aiMatchBoard, aiMatchMoves, aiMatchTurn, aiMatchWinner.winner, aiODiff, aiXDiff, busy, soundEnabled]);

  useEffect(() => {
    if (mode !== 'ai-vs-ai' || !aiMatchRunning || aiMatchWinner.winner !== null) return;
    const timeout = window.setTimeout(() => {
      stepAiVsAi();
    }, 850);
    return () => window.clearTimeout(timeout);
  }, [aiMatchRunning, aiMatchWinner.winner, mode, stepAiVsAi]);

  const handleHumanMove = async (index: number) => {
    if (!game || game.status === 'completed' || busy) return;
    setBusy(true);
    setError('');
    setHintMove(null);
    setHintMessage('');

    try {
      const timeSpentMs = Date.now() - turnStartRef.current;
      const durationMs = Date.now() - gameStartRef.current;
      soundFX.playMove(game.currentTurn, soundEnabled);

      const res = await api.games.move(game.id, {
        index,
        timeSpentMs,
        durationMs,
      });

      setGame(res.game);
      if (res.aiDecision) {
        setLatestDecision(res.aiDecision);
        setTimeout(() => soundFX.playMove(res.aiDecision!.player, soundEnabled), 140);
      }

      if (res.game.status === 'completed') {
        if (res.game.winner === 'draw') {
          soundFX.playDraw(soundEnabled);
          if (mode === 'human-vs-human') {
            setHvhScores((s) => ({ ...s, draws: s.draws + 1 }));
          }
        } else {
          soundFX.playWin(soundEnabled);
          if (mode === 'human-vs-human' && (res.game.winner === 'X' || res.game.winner === 'O')) {
            const w = res.game.winner;
            setHvhScores((s) => ({ ...s, [w]: s[w] + 1 }));
          }
        }
      }

      if (res.unlockedAchievements.length > 0) {
        setUnlockedBadges(res.unlockedAchievements);
      }
      turnStartRef.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place move.');
    } finally {
      setBusy(false);
    }
  };

  const handleUndo = async () => {
    if (!game || game.status === 'completed' || busy) return;
    setBusy(true);
    setError('');
    setHintMove(null);
    setHintMessage('');
    setLatestDecision(null);
    try {
      const res = await api.games.undo(game.id);
      setGame(res.game);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot undo move.');
    } finally {
      setBusy(false);
    }
  };

  const handleHint = async () => {
    if (!game || game.status === 'completed' || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.ai.hint({
        board: game.board,
        playerToMove: game.currentTurn,
      });
      setHintMove(res.hintMove);
      setHintMessage(res.simpleExplanation);
      soundFX.playHint(soundEnabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute hint.');
    } finally {
      setBusy(false);
    }
  };

  const activeBoard = mode === 'ai-vs-ai' ? aiMatchBoard : game?.board;
  const activeMoves = mode === 'ai-vs-ai' ? aiMatchMoves : game?.moves || [];
  const lastMoveIndex =
    activeMoves.length > 0 ? activeMoves[activeMoves.length - 1].index : null;
  const winningLine =
    mode === 'ai-vs-ai' ? aiMatchWinner.line : game?.winningLine ?? null;

  const statusBanner = useMemo(() => {
    if (mode === 'ai-vs-ai') {
      if (aiMatchWinner.winner === 'draw') {
        return { text: "It's a Draw! Both AI agents played cleanly.", tone: 'bg-indigo-50 text-indigo-900 border-indigo-200' };
      }
      if (aiMatchWinner.winner) {
        return {
          text: `Agent ${aiMatchWinner.winner} Wins!`,
          tone: 'bg-teal-50 text-teal-900 border-teal-200',
        };
      }
      return {
        text: `Agent ${aiMatchTurn}'s Turn (${aiMatchTurn === 'X' ? aiXDiff : aiODiff})`,
        tone: 'bg-blue-50 text-blue-900 border-blue-200',
      };
    }

    if (!game) return { text: 'Loading board...', tone: 'bg-slate-100 text-slate-700 border-slate-200' };

    if (game.status === 'completed') {
      if (game.winner === 'draw') {
        return {
          text: "It's a Draw! Well played.",
          tone: 'bg-indigo-50 text-indigo-900 border-indigo-200',
        };
      }
      if (mode === 'human-vs-ai') {
        return game.resultForUser === 'win'
          ? { text: 'Congratulations! You Won!', tone: 'bg-teal-50 text-teal-900 border-teal-200' }
          : { text: 'Computer Wins This Round! Try Again.', tone: 'bg-amber-50 text-amber-900 border-amber-200' };
      }
      return {
        text: `${game.winner === 'X' ? game.playerName : game.opponentName} (${game.winner}) Wins!`,
        tone: 'bg-teal-50 text-teal-900 border-teal-200',
      };
    }

    if (mode === 'human-vs-ai') {
      return game.currentTurn === game.humanSymbol
        ? {
            text: `Your Turn (${game.humanSymbol})`,
            tone: 'bg-blue-50 text-blue-900 border-blue-200',
          }
        : {
            text: "Computer's Turn...",
            tone: 'bg-violet-50 text-violet-900 border-violet-200',
          };
    }

    return {
      text: `${game.currentTurn === 'X' ? game.playerName : game.opponentName}'s Turn (${game.currentTurn})`,
      tone: 'bg-blue-50 text-blue-900 border-blue-200',
    };
  }, [aiMatchTurn, aiMatchWinner.winner, aiODiff, aiXDiff, game, mode]);

  const latestAIExplanation = useMemo(() => {
    if (latestDecision) return latestDecision;
    const lastAi = [...activeMoves].reverse().find((m) => m.isAI);
    if (!lastAi) return null;
    return {
      simpleExplanation: lastAi.simpleExplanation || '',
      technicalExplanation: lastAi.technicalExplanation || '',
      evaluatedStates: lastAi.evaluatedStates ?? 0,
      prunedBranches: lastAi.prunedBranches ?? 0,
      executionTimeMs: lastAi.executionTimeMs ?? 0,
      comparison: undefined,
    };
  }, [activeMoves, latestDecision]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-600">
        Setting up your game board...
      </div>
    );
  }

  if (!activeBoard) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div
          role="alert"
          className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm"
        >
          <p className="text-lg font-bold">Could not load game board</p>
          <p className="mt-1 text-sm">{error || 'Unable to connect to the game server.'}</p>
          <button
            type="button"
            onClick={startNewGame}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Achievement Unlocked Banner */}
      {unlockedBadges.length > 0 && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-amber-900"
        >
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <span className="font-bold">
              Achievement Unlocked: {unlockedBadges.map((b) => b.title).join(', ')}!
            </span>
          </div>
          <Link to="/profile" className="text-sm font-bold text-amber-800 underline">
            View Badges
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left/Center Main Focus: Game Board */}
        <div className="flex flex-col items-center lg:col-span-7">
          {/* Header Bar */}
          <div className="mb-4 flex w-full max-w-[400px] items-center justify-between text-sm text-slate-600">
            <span className="rounded-xl bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-200">
              {mode === 'human-vs-ai'
                ? `Computer (${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)})`
                : mode === 'ai-vs-ai'
                  ? 'AI vs AI Arena'
                  : 'Play with Friend'}
            </span>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-200">
                <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                {elapsedSec}s
              </span>
              <button
                type="button"
                aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
                onClick={() => updateSettings({ soundEnabled: !soundEnabled })}
                className="rounded-xl bg-white p-2 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Turn / Result Banner */}
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 w-full max-w-[400px] rounded-2xl border px-4 py-3 text-center text-lg font-extrabold ${statusBanner.tone}`}
          >
            {statusBanner.text}
          </div>

          {/* Human vs Human Score Strip */}
          {mode === 'human-vs-human' && game && (
            <div className="mb-4 grid w-full max-w-[400px] grid-cols-3 gap-2 text-center text-xs font-bold">
              <div className="rounded-xl bg-blue-50 px-3 py-2 text-blue-800">
                {game.playerName} (X): {hvhScores.X}
              </div>
              <div className="rounded-xl bg-slate-100 px-3 py-2 text-slate-700">
                Draws: {hvhScores.draws}
              </div>
              <div className="rounded-xl bg-teal-50 px-3 py-2 text-teal-800">
                {game.opponentName} (O): {hvhScores.O}
              </div>
            </div>
          )}

          {/* Primary 3x3 Board */}
          <GameBoard
            board={activeBoard}
            onCellClick={mode === 'ai-vs-ai' ? undefined : handleHumanMove}
            disabled={
              busy ||
              (mode === 'ai-vs-ai') ||
              game?.status === 'completed' ||
              (mode === 'human-vs-ai' && game?.currentTurn !== game?.humanSymbol)
            }
            winningLine={winningLine}
            lastMoveIndex={lastMoveIndex}
            hintIndex={hintMove}
          />

          {/* Hint Feedback Message */}
          {hintMessage && (
            <div className="mt-4 w-full max-w-[400px] rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Hint:</strong> {hintMessage}
            </div>
          )}

          {/* Clear Accessible Controls */}
          <div className="mt-6 flex w-full max-w-[400px] flex-wrap items-center justify-center gap-3">
            {mode !== 'ai-vs-ai' ? (
              <>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={
                    busy ||
                    !game ||
                    game.status === 'completed' ||
                    game.moves.length === 0 ||
                    (mode === 'human-vs-ai' && game.aiSymbol === 'X' && game.moves.length <= 1)
                  }
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-4 w-4" aria-hidden="true" />
                  Undo
                </button>

                <button
                  type="button"
                  onClick={handleHint}
                  disabled={busy || !game || game.status === 'completed'}
                  className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900 shadow-sm transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                  Hint
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={aiMatchWinner.winner !== null}
                  onClick={() => setAiMatchRunning((r) => !r)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40"
                >
                  {aiMatchRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {aiMatchRunning ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  disabled={aiMatchRunning || aiMatchWinner.winner !== null || busy}
                  onClick={stepAiVsAi}
                  className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800 shadow-sm hover:bg-blue-100 disabled:opacity-40"
                >
                  <StepForward className="h-4 w-4" />
                  Next Move
                </button>
              </>
            )}

            <button
              type="button"
              onClick={startNewGame}
              className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Restart
            </button>
          </div>

          {/* Replay shortcut on completion */}
          {((game?.status === 'completed' && game.id) || savedAiMatchId) && (
            <div className="mt-4 flex gap-3">
              <Link
                to={`/replay/${savedAiMatchId || game?.id}`}
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                Replay &amp; Analyze Match →
              </Link>
              <Link
                to="/play"
                className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                Change Mode
              </Link>
            </div>
          )}

          <p className="mt-4 text-center text-xs text-slate-400">
            Keyboard tip: Use arrow keys to move across squares, or press 1–9 to place a mark.
          </p>
        </div>

        {/* Right Column: Simple AI Explanation + Move History */}
        <div className="space-y-5 lg:col-span-5">
          {/* AI Explanation Card (Simple by default, Technical optional!) */}
          {(mode === 'human-vs-ai' || mode === 'ai-vs-ai') && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Brain className="h-5 w-5 text-blue-600" aria-hidden="true" />
                  Computer&apos;s Reasoning
                </h2>
                <button
                  type="button"
                  onClick={() => setShowTechDetails((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  How does the AI think?
                  {showTechDetails ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
                {latestAIExplanation ? (
                  <p className="font-medium leading-relaxed">
                    {latestAIExplanation.simpleExplanation}
                  </p>
                ) : (
                  <p className="text-slate-500">
                    Make your move—once the computer plays, it will explain why it picked that square in simple terms.
                  </p>
                )}
              </div>

              {showTechDetails && latestAIExplanation && (
                <div className="mt-3 space-y-2 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 text-xs text-slate-700">
                  <p className="font-semibold text-blue-900">
                    {latestAIExplanation.technicalExplanation}
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-xl bg-white p-2 ring-1 ring-blue-100">
                      <span className="block text-[10px] font-semibold uppercase text-slate-500">
                        States Checked
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {latestAIExplanation.evaluatedStates.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white p-2 ring-1 ring-blue-100">
                      <span className="block text-[10px] font-semibold uppercase text-slate-500">
                        Pruned
                      </span>
                      <span className="text-sm font-extrabold text-teal-700">
                        {latestAIExplanation.prunedBranches.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-white p-2 ring-1 ring-blue-100">
                      <span className="block text-[10px] font-semibold uppercase text-slate-500">
                        Time
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {latestAIExplanation.executionTimeMs.toFixed(2)} ms
                      </span>
                    </div>
                  </div>
                  {'comparison' in latestAIExplanation && latestAIExplanation.comparison && (
                    <p className="pt-1 text-[11px] text-slate-600">
                      Alpha-Beta Pruning saved{' '}
                      <strong>{latestAIExplanation.comparison.statesSavedPercent}%</strong> of search states compared to standard Minimax (
                      {latestAIExplanation.comparison.alphaBetaStates.toLocaleString()} vs{' '}
                      {latestAIExplanation.comparison.minimaxStates.toLocaleString()}).
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Chronological Move History */}
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <History className="h-5 w-5 text-slate-500" aria-hidden="true" />
              Move History ({activeMoves.length})
            </h2>

            {activeMoves.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No moves yet. Tap any square on the board to begin!
              </p>
            ) : (
              <ol className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                {activeMoves.map((m) => (
                  <li
                    key={m.moveNumber}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-xs font-bold text-slate-500 ring-1 ring-slate-200">
                        {m.moveNumber}
                      </span>
                      <span
                        className={`font-extrabold ${
                          m.player === 'X' ? 'text-blue-600' : 'text-teal-600'
                        }`}
                      >
                        {m.player}
                      </span>
                      <span className="font-medium text-slate-800">
                        Row {m.row}, Col {m.col}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-500">
                      {m.isAI ? (m.intent ? `AI • ${m.intent}` : 'AI') : 'Player'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
