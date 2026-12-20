import { Eraser, PencilLine, Redo2, Undo2 } from "lucide-react";
import { IconButton } from "./IconButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";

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
      <IconButton
        label={t("undo.action")}
        tooltipAlign="start"
        className="w-full"
        disabled={disabled || !canUndo}
        onClick={onUndo}
      >
        <Undo2 {...ICON_PROPS} />
      </IconButton>
      <IconButton
        label={t("redo.action")}
        className="w-full"
        disabled={disabled || !canRedo}
        onClick={onRedo}
      >
        <Redo2 {...ICON_PROPS} />
      </IconButton>
      <IconButton
        label={t("erase.action")}
        className="w-full"
        disabled={disabled}
        onClick={onErase}
      >
        <Eraser {...ICON_PROPS} />
      </IconButton>
      <IconButton
        label={t("notes.action")}
        tooltipAlign="end"
        className="w-full"
        aria-pressed={notesMode}
        disabled={disabled}
        onClick={onToggleNotes}
      >
        <PencilLine {...ICON_PROPS} />
      </IconButton>
    </div>
  );
}
