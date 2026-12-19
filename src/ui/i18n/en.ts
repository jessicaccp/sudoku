export const en = {
  "app.title": "Sudoku",
  "app.description": "Unlimited Sudoku puzzles with a minimalist interface.",
  "language.label": "Language",
  "language.en": "English",
  "language.ptBR": "Português",
  "language.changed": "Language changed to {language}.",
  "theme.label": "Theme",
  "theme.system": "System",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "difficulty.easy": "Easy",
  "difficulty.medium": "Medium",
  "difficulty.hard": "Hard",
  "difficulty.expert": "Expert",
  "plural.mistakes.one": "{count} mistake",
  "plural.mistakes.other": "{count} mistakes",
} as const;

export type Messages = Record<keyof typeof en, string>;
export type MessageKey = keyof Messages;
export type PluralBase = "mistakes";
