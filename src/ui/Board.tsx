// biome-ignore-all lint/a11y/noRedundantRoles: flex/grid layout strips the implicit table roles, so rows and rowgroups stay explicit.
// biome-ignore-all lint/a11y/noNoninteractiveElementToInteractiveRole: ARIA grid widgets are laid out on table elements.
import { type ReactNode, useEffect, useRef } from "react";
import { columnOf, DIGITS, digitBit, indexOf, PEERS, ROWS, rowOf, SIZE } from "../domain/board";
import { conflictsOf } from "../game/reducer";
import type { GameState } from "../game/types";
import { useLocale } from "./i18n/context";

interface BoardProps {
  readonly state: GameState;
  readonly highlightPeers: boolean;
  readonly highlightSameDigit: boolean;
  readonly onSelect: (index: number) => void;
  readonly overlay?: ReactNode;
  readonly inert?: boolean;
  readonly busy?: boolean;
}

function moveSelection(index: number, key: string): number | null {
  let nextRow = rowOf(index);
  let nextColumn = columnOf(index);
  switch (key) {
    case "ArrowLeft":
      nextColumn = Math.max(0, nextColumn - 1);
      break;
    case "ArrowRight":
      nextColumn = Math.min(SIZE - 1, nextColumn + 1);
      break;
    case "ArrowUp":
      nextRow = Math.max(0, nextRow - 1);
      break;
    case "ArrowDown":
      nextRow = Math.min(SIZE - 1, nextRow + 1);
      break;
    default:
      return null;
  }
  return indexOf(nextRow, nextColumn);
}

export function Board({
  state,
  highlightPeers,
  highlightSameDigit,
  onSelect,
  overlay,
  inert = false,
  busy = false,
}: BoardProps) {
  const { t, formatNumber } = useLocale();
  const cellRefs = useRef<Array<HTMLTableCellElement | null>>([]);
  const conflicts = conflictsOf(state);
  const selectedIndex = state.selected;
  const selectedValue = selectedIndex === null ? 0 : (state.values[selectedIndex] ?? 0);
  const tabbableIndex = selectedIndex ?? 0;
  const isPaused = state.status === "paused";
  const wasInert = useRef(inert);

  useEffect(() => {
    if (wasInert.current && !inert && document.activeElement === document.body) {
      cellRefs.current[tabbableIndex]?.focus();
    }
    wasInert.current = inert;
  }, [inert, tabbableIndex]);

  const rows = ROWS.map((rowCells) => {
    const cells = rowCells.map((index) => {
      const value = state.values[index] ?? 0;
      const isGiven = (state.givens[index] ?? 0) !== 0;
      const notesMask = state.notes[index] ?? 0;
      const noteDigits = DIGITS.filter((digit) => (notesMask & digitBit(digit)) !== 0);
      const isSelected = selectedIndex === index;
      const isPeer = selectedIndex !== null && PEERS[selectedIndex]?.includes(index) === true;
      const isSameDigit =
        selectedIndex !== null && selectedValue !== 0 && value === selectedValue && !isSelected;
      const isConflict = conflicts.has(index);
      const rowNumber = rowOf(index) + 1;
      const columnNumber = columnOf(index) + 1;

      const label =
        value !== 0
          ? t(
              isGiven
                ? isConflict
                  ? "cell.label.givenConflict"
                  : "cell.label.given"
                : isConflict
                  ? "cell.label.conflict"
                  : "cell.label.value",
              {
                row: formatNumber(rowNumber),
                column: formatNumber(columnNumber),
                value: formatNumber(value),
              },
            )
          : notesMask !== 0
            ? t("cell.label.notes", {
                row: formatNumber(rowNumber),
                column: formatNumber(columnNumber),
                notes: noteDigits.map((digit) => formatNumber(digit)).join(" "),
              })
            : t("cell.label.empty", {
                row: formatNumber(rowNumber),
                column: formatNumber(columnNumber),
              });

      const classes = ["sudoku-cell"];
      if (isGiven) {
        classes.push("cell-given");
      } else if (value !== 0) {
        classes.push("cell-user");
      }
      if (isPeer && highlightPeers) {
        classes.push("cell-peer");
      }
      if (isSameDigit && highlightSameDigit) {
        classes.push("cell-same");
      }
      if (isConflict) {
        classes.push("cell-conflict");
      }
      if (isSelected) {
        classes.push("cell-selected");
      }

      return (
        <td
          key={index}
          role="gridcell"
          className={classes.join(" ")}
          aria-label={label}
          aria-selected={isSelected}
          tabIndex={index === tabbableIndex ? 0 : -1}
          ref={(element) => {
            cellRefs.current[index] = element;
          }}
          onFocus={() => {
            if (selectedIndex !== index) {
              onSelect(index);
            }
          }}
          onClick={() => onSelect(index)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect(index);
              return;
            }
            const nextIndex = moveSelection(index, event.key);
            if (nextIndex === null) {
              return;
            }
            event.preventDefault();
            const nextCell = cellRefs.current[nextIndex];
            if (nextCell) {
              nextCell.focus();
              return;
            }
            onSelect(nextIndex);
          }}
        >
          {value !== 0 && (
            <span className="cell-value" aria-hidden="true">
              {formatNumber(value)}
            </span>
          )}
          {value === 0 && notesMask !== 0 && (
            <span className="cell-notes" aria-hidden="true">
              {DIGITS.map((digit) => (
                <span key={digit} className="note-digit">
                  {noteDigits.includes(digit) ? formatNumber(digit) : ""}
                </span>
              ))}
            </span>
          )}
        </td>
      );
    });

    const rowNumber = rowOf(rowCells[0] ?? 0) + 1;
    return (
      <tr key={`row-${rowNumber}`} role="row" className="sudoku-row">
        {cells}
      </tr>
    );
  });

  return (
    <div className="sudoku-board-frame">
      <table
        role="grid"
        aria-label={t("board.label")}
        aria-busy={busy || undefined}
        className="sudoku-board"
        inert={isPaused || inert}
      >
        <tbody role="rowgroup" className="sudoku-body">
          {rows}
        </tbody>
      </table>
      {overlay ??
        (isPaused && (
          <p className="board-overlay m-0 text-base font-medium">{t("board.paused")}</p>
        ))}
    </div>
  );
}
