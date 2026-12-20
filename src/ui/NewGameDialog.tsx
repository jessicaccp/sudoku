import { useEffect, useId, useRef } from "react";
import type { Difficulty } from "../domain/types";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";

interface NewGameDialogProps {
  readonly difficulty: Difficulty;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function NewGameDialog({ difficulty, onCancel, onConfirm }: NewGameDialogProps) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    const activeElement = document.activeElement;
    const previousFocus = activeElement instanceof HTMLElement ? activeElement : null;
    dialog.showModal();
    cancelRef.current?.focus();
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
      className="confirm-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <div className="flex flex-col gap-3">
        <h2 id={titleId} className="m-0 text-base leading-5 font-semibold">
          {t("confirm.title")}
        </h2>
        <p id={messageId} className="m-0 text-sm">
          {t("confirm.message", { difficulty: t(`difficulty.${difficulty}`) })}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <ControlButton variant="danger" padding="dense" onClick={onConfirm}>
            {t("confirm.confirm")}
          </ControlButton>
          <ControlButton ref={cancelRef} variant="ghost" padding="dense" onClick={onCancel}>
            {t("confirm.cancel")}
          </ControlButton>
        </div>
      </div>
    </dialog>
  );
}
