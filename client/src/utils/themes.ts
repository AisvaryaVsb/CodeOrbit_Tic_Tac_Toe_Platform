import { BoardThemeId } from '../types';

export interface BoardThemeConfig {
  id: BoardThemeId;
  name: string;
  description: string;
  boardBg: string;
  cellBg: string;
  cellHover: string;
  cellBorder: string;
  xColor: string;
  oColor: string;
  winCellBg: string;
  winCellRing: string;
  lastMoveRing: string;
  hintCellBg: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeConfig> = {
  'classic-blue': {
    id: 'classic-blue',
    name: 'Classic Soft Blue',
    description: 'Clean white board with calm blue and teal accents.',
    boardBg: 'bg-blue-50/70 border-blue-200',
    cellBg: 'bg-white',
    cellHover: 'hover:bg-blue-50/80',
    cellBorder: 'border-blue-100',
    xColor: 'text-blue-600',
    oColor: 'text-teal-600',
    winCellBg: 'bg-teal-50',
    winCellRing: 'ring-2 ring-teal-500 border-teal-400',
    lastMoveRing: 'ring-2 ring-blue-300',
    hintCellBg: 'bg-amber-50 border-amber-300',
  },
  'soft-violet': {
    id: 'soft-violet',
    name: 'Calm Lavender',
    description: 'Gentle violet tones designed for relaxed focus.',
    boardBg: 'bg-violet-50/70 border-violet-200',
    cellBg: 'bg-white',
    cellHover: 'hover:bg-violet-50/80',
    cellBorder: 'border-violet-100',
    xColor: 'text-violet-600',
    oColor: 'text-sky-600',
    winCellBg: 'bg-violet-100/70',
    winCellRing: 'ring-2 ring-violet-500 border-violet-400',
    lastMoveRing: 'ring-2 ring-violet-300',
    hintCellBg: 'bg-amber-50 border-amber-300',
  },
  'fresh-teal': {
    id: 'fresh-teal',
    name: 'Fresh Mint & Teal',
    description: 'Crisp teal palette with soothing contrast.',
    boardBg: 'bg-teal-50/70 border-teal-200',
    cellBg: 'bg-white',
    cellHover: 'hover:bg-teal-50/80',
    cellBorder: 'border-teal-100',
    xColor: 'text-teal-700',
    oColor: 'text-indigo-600',
    winCellBg: 'bg-emerald-50',
    winCellRing: 'ring-2 ring-emerald-500 border-emerald-400',
    lastMoveRing: 'ring-2 ring-teal-300',
    hintCellBg: 'bg-amber-50 border-amber-300',
  },
  'high-contrast': {
    id: 'high-contrast',
    name: 'High Contrast Accessible',
    description: 'Maximum readability with bold borders and dark ink.',
    boardBg: 'bg-slate-200 border-slate-900',
    cellBg: 'bg-white',
    cellHover: 'hover:bg-slate-100',
    cellBorder: 'border-slate-700',
    xColor: 'text-blue-900',
    oColor: 'text-rose-800',
    winCellBg: 'bg-amber-100',
    winCellRing: 'ring-4 ring-slate-900 border-slate-900',
    lastMoveRing: 'ring-2 ring-slate-700',
    hintCellBg: 'bg-yellow-100 border-slate-900',
  },
};
