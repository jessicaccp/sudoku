import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";

interface InstallDialogProps {
  readonly onClose: () => void;
}

export function InstallDialog({ onClose }: InstallDialogProps) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const instructionsId = useId();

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
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={instructionsId}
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
      <div className="relative">
        <h2 id={titleId} className="m-0 text-base leading-5 font-semibold">
          {t("install.title")}
        </h2>
        <ControlButton
          variant="ghost"
          padding="none"
          className="absolute -top-[0.3125rem] -right-[0.3125rem] h-7 w-7"
          aria-label={t("install.close")}
          onClick={onClose}
        >
          <X {...ICON_PROPS} />
        </ControlButton>
      </div>
      <p id={instructionsId} className="m-0 mt-2 text-sm">
        {t("install.instructions")}
      </p>
    </dialog>
  );
}
