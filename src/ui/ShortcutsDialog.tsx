import { useEffect, useId, useRef } from "react";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";

interface ShortcutsDialogProps {
  readonly onClose: () => void;
}

const SHORTCUT_ROWS = [
  ["shortcuts.key.digits", "shortcuts.action.digits"],
  ["shortcuts.key.arrows", "shortcuts.action.arrows"],
  ["shortcuts.key.erase", "shortcuts.action.erase"],
  ["shortcuts.key.notes", "shortcuts.action.notes"],
  ["shortcuts.key.undo", "shortcuts.action.undo"],
  ["shortcuts.key.redo", "shortcuts.action.redo"],
  ["shortcuts.key.pause", "shortcuts.action.pause"],
  ["shortcuts.key.help", "shortcuts.action.help"],
  ["shortcuts.key.escape", "shortcuts.action.escape"],
] as const;

export function ShortcutsDialog({ onClose }: ShortcutsDialogProps) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    const activeElement = document.activeElement;
    const previousFocus = activeElement instanceof HTMLElement ? activeElement : null;
    dialog.showModal();
    dialog.focus();
    dialog.scrollTop = 0;
    return () => {
      if (dialog.open) {
        dialog.close();
      }
      previousFocus?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="shortcuts-dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="m-0 text-lg font-semibold">
          {t("shortcuts.title")}
        </h2>
        <dl className="m-0 grid gap-2 text-sm">
          {SHORTCUT_ROWS.map(([keys, action]) => (
            <div key={keys} className="grid grid-cols-[minmax(7rem,auto)_1fr] items-baseline gap-4">
              <dt>
                <kbd className="rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
                  {t(keys)}
                </kbd>
              </dt>
              <dd className="m-0">{t(action)}</dd>
            </div>
          ))}
        </dl>
        <ControlButton className="self-end" onClick={onClose}>
          {t("shortcuts.close")}
        </ControlButton>
      </div>
    </dialog>
  );
}
