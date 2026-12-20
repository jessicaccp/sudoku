import { X } from "lucide-react";
import { Fragment, useEffect, useId, useRef } from "react";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";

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
      <div className="flex flex-col gap-3">
        <div className="relative">
          <h2 id={titleId} className="m-0 text-base leading-5 font-semibold">
            {t("shortcuts.title")}
          </h2>
          <ControlButton
            variant="ghost"
            padding="none"
            className="absolute -top-[0.3125rem] -right-[0.3125rem] h-7 w-7"
            aria-label={t("shortcuts.close")}
            onClick={onClose}
          >
            <X {...ICON_PROPS} />
          </ControlButton>
        </div>
        <dl className="m-0 grid grid-cols-[max-content_1fr] items-baseline gap-x-3 gap-y-1.5 text-sm">
          {SHORTCUT_ROWS.map(([keys, action]) => (
            <Fragment key={keys}>
              <dt>
                <kbd className="whitespace-nowrap rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-xs">
                  {t(keys)}
                </kbd>
              </dt>
              <dd className="m-0 whitespace-nowrap">{t(action)}</dd>
            </Fragment>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
