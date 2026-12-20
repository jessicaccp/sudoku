# Sudoku

[Play Sudoku](https://jessicaccp.github.io/sudoku/)

Unlimited Sudoku puzzles in the browser, with a minimalist interface, light and dark themes, English and Brazilian Portuguese, and offline support.

![Sudoku game screen](docs/screenshot.png)

## Features

- Endless puzzles in four difficulty levels: Easy, Medium, Hard and Expert.
- Pencil notes, undo and redo, erase, pause, mistake tracking and timer.
- Conflict detection plus optional peer, same-digit and automatic note cleanup highlights.
- Light and dark themes.
- English and Brazilian Portuguese.
- Keyboard, mouse and touch controls.
- Installable on supported browsers and playable offline.
- No account, no ads, no tracking and no backend.

## How to play

Open [the app](https://jessicaccp.github.io/sudoku/) and choose a difficulty from the top bar. Select a cell and enter a digit with the keypad or your keyboard. Use **Notes** (or `N`) to toggle pencil marks, **Pause** (or `P`) to pause the timer, and **Undo**, **Redo** or **Erase** to edit the board. The settings menu switches language and adjusts board highlights and pause behavior. Press `?` to see all keyboard shortcuts.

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

## License

Copyright (c) 2026 jessicaccp.

This project is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE). You are free to use, share and modify it for noncommercial purposes, as long as you keep the license and copyright notice. Commercial use is not permitted.

Third-party components keep their own licenses: React and React Hotkeys Hook (MIT) and Lucide icons (ISC).
