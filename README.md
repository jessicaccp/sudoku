# Sudoku

[Play Sudoku](https://jessicaccp.github.io/sudoku/)

Unlimited Sudoku puzzles in the browser, with a minimalist interface, light and dark themes, English and Brazilian Portuguese, and offline support.

| Light                                                           | Dark                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------- |
| ![Sudoku game screen in light theme](docs/screenshot-light.png) | ![Sudoku game screen in dark theme](docs/screenshot-dark.png) |

## Features

- Endless puzzles in four difficulty levels: Easy, Medium, Hard and Expert.
- Pencil notes, undo and redo, erase, pause, mistake tracking and timer.
- Conflict detection plus optional peer, same-digit and automatic note cleanup highlights.
- Light and dark themes.
- English and Brazilian Portuguese.
- Keyboard, mouse and touch controls.
- Installable as an app on supported browsers (use **Install app** in settings) and playable offline.
- No account, no ads, no tracking and no backend.

## How to play

Open [the app](https://jessicaccp.github.io/sudoku/) and choose a difficulty from the top bar. Select a cell and enter a digit with the keypad or your keyboard. Use **Notes** (or `N`) to toggle pencil marks, **Pause** (or `P`) to pause the timer, and **Undo**, **Redo** or **Erase** to edit the board. Clicking outside the game pauses it and clicking back on the game resumes it. The settings menu switches language, adjusts board highlights and pause behavior, and offers **Install app** where supported. Press `?` to see all keyboard shortcuts.

Progress is saved in your browser. The current puzzle is also encoded in the URL, so a bookmark or link reopens it later.

## Keyboard shortcuts

| Key                    | Action                             |
| ---------------------- | ---------------------------------- |
| `1`-`9`                | Place a digit in the selected cell |
| Arrow keys             | Move between cells                 |
| `Backspace` / `Delete` | Erase the selected cell            |
| `N`                    | Toggle notes mode                  |
| `Ctrl/Cmd+Z`           | Undo                               |
| `Shift+Ctrl/Cmd+Z`     | Redo                               |
| `P`                    | Pause or resume the game           |
| `?`                    | Show keyboard shortcuts            |
| `Esc`                  | Close a dialog                     |

## Privacy

The app runs entirely in your browser. It has no backend, accounts, ads or analytics, and it does not send your game to a server. Progress and settings are stored in your browser's local storage.

## Generative AI disclosure

The entire project was built with generative AI assistance: product research and specifications, architecture, Sudoku engine and generator, React UI, accessibility, i18n (English and Brazilian Portuguese), themes, persistence, Web Worker, PWA/offline support, icon, automated tests, CI and GitHub Pages deployment, documentation, README, screenshots, and license selection. All AI-assisted work was specifically requested and validated by the project author, and changes were checked with the project's formatting, type-checking, unit, end-to-end, and build checks.

- **Tool:** pi coding agent (`@earendil-works/pi-coding-agent`) 1.7.0
- **Model:** DeepSeek Flash (`deepseek/deepseek-flash`), provider DeepSeek, reasoning level high; provider alias with no separate snapshot version exposed
- **Period:** 19 to 20 December 2026

## License

Copyright (c) 2026 jessicaccp.

This project is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE). You are free to use, share and modify it for noncommercial purposes, as long as you keep the license and copyright notice. Commercial use is not permitted.

Third-party components keep their own licenses: React and React Hotkeys Hook (MIT) and Lucide icons (ISC).
