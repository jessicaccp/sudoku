import { Eraser, PencilLine, Redo2, Undo2 } from "lucide-react";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";

const ACTION_BUTTON_CLASSES = "action-button w-full";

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
    <div className="grid w-full grid-cols-4 gap-1 sm:gap-1.5">
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        variant="ghost"
        padding="compact"
        disabled={disabled || !canUndo}
        onClick={onUndo}
      >
        <Undo2 {...ICON_PROPS} />
        <span className="whitespace-nowrap">{t("undo.action")}</span>
      </ControlButton>
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        variant="ghost"
        padding="compact"
        disabled={disabled || !canRedo}
        onClick={onRedo}
      >
        <Redo2 {...ICON_PROPS} />
        <span className="whitespace-nowrap">{t("redo.action")}</span>
      </ControlButton>
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        variant="ghost"
        padding="compact"
        disabled={disabled}
        onClick={onErase}
      >
        <Eraser {...ICON_PROPS} />
        <span className="whitespace-nowrap">{t("erase.action")}</span>
      </ControlButton>
      <ControlButton
        className={ACTION_BUTTON_CLASSES}
        variant="ghost"
        padding="compact"
        aria-pressed={notesMode}
        disabled={disabled}
        onClick={onToggleNotes}
      >
        <PencilLine {...ICON_PROPS} />
        <span className="whitespace-nowrap">{t("notes.action")}</span>
      </ControlButton>
    </div>
  );
}
