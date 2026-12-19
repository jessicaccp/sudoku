import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";
import { EraseIcon, NotesIcon, RedoIcon, UndoIcon } from "./icons";

const ACTION_BUTTON_CLASSES = "flex-col gap-0.5 text-xs sm:flex-row sm:gap-1.5 sm:text-sm";

interface ActionBarProps {
  readonly notesMode: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly disabled?: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onErase: () => void;
  readonly onToggleNotes: () => void;
}

export function ActionBar({
  notesMode,
  canUndo,
  canRedo,
  disabled = false,
  onUndo,
  onRedo,
  onErase,
  onToggleNotes,
}: ActionBarProps) {
  const { t } = useLocale();

  return (
    <div className="grid w-full grid-cols-4 gap-1.5">
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        disabled={disabled || !canUndo}
        onClick={onUndo}
      >
        <UndoIcon />
        <span>{t("undo.action")}</span>
      </ControlButton>
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        disabled={disabled || !canRedo}
        onClick={onRedo}
      >
        <RedoIcon />
        <span>{t("redo.action")}</span>
      </ControlButton>
      <ControlButton className={ACTION_BUTTON_CLASSES} disabled={disabled} onClick={onErase}>
        <EraseIcon />
        <span>{t("erase.action")}</span>
      </ControlButton>
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        aria-pressed={notesMode}
        disabled={disabled}
        onClick={onToggleNotes}
      >
        <NotesIcon />
        <span>{t("notes.action")}</span>
      </ControlButton>
    </div>
  );
}
