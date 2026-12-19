import { useEffect, useRef } from "react";
import { columnOf, rowOf } from "../domain/board";
import { conflictsOf } from "../game/reducer";
import type { GameState } from "../game/types";
import { useLocale } from "./i18n/context";

const CONFLICT_ANNOUNCEMENT_DELAY_MS = 300;

export function useConflictAnnouncement(state: GameState): void {
  const { t, formatNumber, announce } = useLocale();
  const conflicts = conflictsOf(state);
  const sorted = [...conflicts].sort((left, right) => left - right);
  const signature = sorted.join(",");
  const selected = state.selected;
  const conflictIndex = selected !== null && conflicts.has(selected) ? selected : sorted[0];
  const messageRef = useRef("");

  messageRef.current =
    conflictIndex === undefined
      ? ""
      : t("conflict.announcement", {
          row: formatNumber(rowOf(conflictIndex) + 1),
          column: formatNumber(columnOf(conflictIndex) + 1),
        });

  useEffect(() => {
    if (!signature) {
      announce("");
      return;
    }
    const timer = window.setTimeout(() => {
      announce(messageRef.current);
    }, CONFLICT_ANNOUNCEMENT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [signature, announce]);
}
