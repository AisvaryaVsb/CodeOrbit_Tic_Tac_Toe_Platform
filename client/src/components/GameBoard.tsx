import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Star } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { Board, CandidateMove } from '../types';

interface GameBoardProps {
  board: Board;
  onCellClick?: (index: number) => void;
  disabled?: boolean;
  winningLine?: [number, number, number] | null;
  lastMoveIndex?: number | null;
  hintIndex?: number | null;
  candidateScores?: CandidateMove[];
  size?: 'md' | 'lg';
  ariaLabel?: string;
}

const LINE_COORDS: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {
  '0,1,2': { x1: 12, y1: 16.6, x2: 88, y2: 16.6 },
  '3,4,5': { x1: 12, y1: 50, x2: 88, y2: 50 },
  '6,7,8': { x1: 12, y1: 83.4, x2: 88, y2: 83.4 },
  '0,3,6': { x1: 16.6, y1: 12, x2: 16.6, y2: 88 },
  '1,4,7': { x1: 50, y1: 12, x2: 50, y2: 88 },
  '2,5,8': { x1: 83.4, y1: 12, x2: 83.4, y2: 88 },
  '0,4,8': { x1: 14, y1: 14, x2: 86, y2: 86 },
  '2,4,6': { x1: 86, y1: 14, x2: 14, y2: 86 },
};

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  onCellClick,
  disabled = false,
  winningLine = null,
  lastMoveIndex = null,
  hintIndex = null,
  candidateScores,
  size = 'lg',
  ariaLabel = 'Tic-Tac-Toe 3 by 3 board',
}) => {
  const { theme, reducedMotion } = useSettings();
  const cellRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const winLineKey = winningLine ? [...winningLine].sort((a, b) => a - b).join(',') : null;
  const lineCoord = winLineKey ? LINE_COORDS[winLineKey] : null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight') nextIndex = row * 3 + ((col + 1) % 3);
    else if (e.key === 'ArrowLeft') nextIndex = row * 3 + ((col + 2) % 3);
    else if (e.key === 'ArrowDown') nextIndex = ((row + 1) % 3) * 3 + col;
    else if (e.key === 'ArrowUp') nextIndex = ((row + 2) % 3) * 3 + col;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = 8;
    else if (e.key >= '1' && e.key <= '9') {
      const digitIdx = Number(e.key) - 1;
      if (!disabled && board[digitIdx] === null && onCellClick) {
        e.preventDefault();
        onCellClick(digitIdx);
      }
      return;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      cellRefs.current[nextIndex]?.focus();
    }
  };

  const containerSize =
    size === 'lg' ? 'max-w-[360px] sm:max-w-[400px]' : 'max-w-[280px] sm:max-w-[310px]';
  const markSize = size === 'lg' ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl';

  return (
    <div
      role="grid"
      aria-label={ariaLabel}
      className={`relative mx-auto w-full ${containerSize} rounded-3xl border-2 p-3 sm:p-4 shadow-sm ${theme.boardBg}`}
    >
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {board.map((cell, index) => {
          const row = Math.floor(index / 3) + 1;
          const col = (index % 3) + 1;
          const isWinningCell = winningLine?.includes(index) ?? false;
          const isLastMove = lastMoveIndex === index && !isWinningCell;
          const isHint = hintIndex === index && cell === null;
          const isClickable = Boolean(onCellClick) && !disabled && cell === null;
          const candidate = candidateScores?.find((c) => c.index === index);

          const cellStateText = cell ? `marked ${cell}` : 'empty';
          const extraLabel = isWinningCell
            ? ', winning square'
            : isHint
              ? ', recommended hint'
              : isLastMove
                ? ', latest move'
                : '';

          return (
            <button
              key={index}
              ref={(el) => {
                cellRefs.current[index] = el;
              }}
              type="button"
              role="gridcell"
              aria-label={`Row ${row}, Column ${col}, ${cellStateText}${extraLabel}`}
              disabled={!isClickable && !onCellClick}
              aria-disabled={!isClickable}
              onClick={() => {
                if (isClickable && onCellClick) {
                  onCellClick(index);
                }
              }}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`relative flex aspect-square items-center justify-center rounded-2xl border-2 font-extrabold transition select-none ${
                isWinningCell
                  ? `${theme.winCellBg} ${theme.winCellRing}`
                  : isHint
                    ? `${theme.hintCellBg}`
                    : `${theme.cellBg} ${theme.cellBorder} ${
                        isClickable ? `${theme.cellHover} cursor-pointer active:scale-[0.98]` : 'cursor-default'
                      }`
              } ${isLastMove ? theme.lastMoveRing : ''}`}
            >
              {/* Cell Position Accessibility Subtle Indicator */}
              {cell === null && isHint && (
                <span className="flex flex-col items-center gap-0.5 text-amber-700">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wide">Hint</span>
                </span>
              )}

              {/* Candidate Score Overlay for AI Lab */}
              {cell === null && !isHint && candidate && (
                <span
                  className={`rounded-lg px-2 py-1 text-xs font-bold ${
                    candidate.isOptimal
                      ? 'bg-blue-100 text-blue-800 ring-1 ring-blue-300'
                      : candidate.score > 0
                        ? 'bg-teal-50 text-teal-700'
                        : candidate.score === 0
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {candidate.score > 0 ? `+${candidate.score}` : candidate.score}
                  {candidate.isOptimal && ' ★'}
                </span>
              )}

              {/* X / O Mark */}
              {cell && (
                <motion.span
                  initial={reducedMotion ? false : { scale: 0.65, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
                  className={`${markSize} leading-none ${
                    cell === 'X' ? theme.xColor : theme.oColor
                  }`}
                >
                  {cell}
                </motion.span>
              )}

              {/* Latest Move Pill */}
              {isLastMove && (
                <span className="absolute bottom-1.5 right-1.5 rounded-full bg-slate-800/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-white">
                  Last
                </span>
              )}

              {/* Winning Star Badge */}
              {isWinningCell && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 rounded-full bg-teal-600 p-0.5 text-white"
                >
                  <Star className="h-3 w-3 fill-current" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Winning Line SVG Overlay */}
      {lineCoord && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full p-3 sm:p-4"
        >
          <motion.line
            x1={lineCoord.x1}
            y1={lineCoord.y1}
            x2={lineCoord.x2}
            y2={lineCoord.y2}
            stroke="#0d9488"
            strokeWidth="3.5"
            strokeLinecap="round"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.35, ease: 'easeInOut' }}
          />
        </svg>
      )}
    </div>
  );
};
