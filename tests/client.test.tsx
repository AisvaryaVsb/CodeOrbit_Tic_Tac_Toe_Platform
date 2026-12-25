// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameBoard } from '../client/src/components/GameBoard';
import { AuthProvider } from '../client/src/context/AuthContext';
import { SettingsProvider } from '../client/src/context/SettingsContext';
import { GameSelectionPage } from '../client/src/pages/GameSelectionPage';
import { LandingPage } from '../client/src/pages/LandingPage';

afterEach(() => {
  cleanup();
});

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <AuthProvider>
      <SettingsProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </SettingsProvider>
    </AuthProvider>,
  );
}

describe('XO Intelligence React UI Components', () => {
  it('renders the beginner-friendly Landing Page with the three main options', () => {
    renderWithProviders(<LandingPage />);

    expect(screen.getByText('Welcome to XO Intelligence!')).toBeInTheDocument();
    expect(screen.getByText('Play, Learn and Challenge Your Mind.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1\. Play with Computer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /2\. Play with Friend/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /3\. Learn How to Play/i })).toBeInTheDocument();
  });

  it('renders beginner-friendly difficulty descriptions on Game Selection Page', () => {
    renderWithProviders(<GameSelectionPage />);

    expect(screen.getByText("Just getting started? Let's have some fun!")).toBeInTheDocument();
    expect(screen.getByText('Ready for a little challenge?')).toBeInTheDocument();
    expect(screen.getByText('Can you beat our smartest AI?')).toBeInTheDocument();
  });

  it('renders an accessible 3x3 GameBoard and fires click handler only on empty cells', () => {
    const onCellClick = vi.fn();
    renderWithProviders(
      <GameBoard
        board={['X', null, 'O', null, null, null, null, null, null]}
        onCellClick={onCellClick}
      />,
    );

    const occupied = screen.getByRole('gridcell', { name: /Row 1, Column 1, marked X/i });
    const empty = screen.getByRole('gridcell', { name: /Row 1, Column 2, empty/i });

    fireEvent.click(occupied);
    expect(onCellClick).not.toHaveBeenCalled();

    fireEvent.click(empty);
    expect(onCellClick).toHaveBeenCalledWith(1);
  });
});
