import { Check, ChevronDown } from "lucide-react";
import { DIFFICULTIES, type Difficulty } from "../domain/types";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";
import { useDisclosure } from "./use-disclosure";

interface DifficultyMenuProps {
  readonly difficulty: Difficulty;
  readonly open: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  readonly onSelect: (difficulty: Difficulty) => void;
}

export function DifficultyMenu({
  difficulty,
  open,
  onOpen,
  onClose,
  onSelect,
}: DifficultyMenuProps) {
  const { t } = useLocale();
  const { containerRef, triggerRef, panelId, headingId } = useDisclosure({
    open,
    onClose,
  });

  return (
    <div ref={containerRef} className="relative inline-flex min-w-0">
      <ControlButton
        ref={triggerRef}
        variant="bare"
        padding="none"
        className="h-7 max-w-full text-sm"
        aria-label={t("difficulty.action", { difficulty: t(`difficulty.${difficulty}`) })}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={open ? onClose : onOpen}
      >
        <span className="inline-flex h-6 max-w-full self-center items-center gap-0.5 px-1 sm:gap-1 sm:px-1.5">
          <span className="min-w-0 truncate">{t(`difficulty.${difficulty}`)}</span>
          <ChevronDown {...ICON_PROPS} className="shrink-0" />
        </span>
      </ControlButton>
      <section
        id={panelId}
        hidden={!open}
        aria-labelledby={headingId}
        className="difficulty-panel absolute left-0 top-full z-20 mt-1 flex w-48 flex-col gap-0 rounded-lg bg-surface-raised p-1 shadow-xl"
      >
        <h2 id={headingId} className="m-0 px-2 py-0.5 text-xs font-semibold text-text-muted">
          {t("difficulty.choose")}
        </h2>
        {DIFFICULTIES.map((option) => (
          <button
            key={option}
            type="button"
            className="flex min-h-11 w-full cursor-pointer touch-manipulation items-center justify-between gap-3 rounded-md px-2 text-left text-sm font-medium text-text hover:bg-surface-muted"
            aria-current={option === difficulty ? "true" : undefined}
            onClick={() => {
              triggerRef.current?.focus();
              onClose();
              onSelect(option);
            }}
          >
            <span>{t(`difficulty.${option}`)}</span>
            {option === difficulty && <Check {...ICON_PROPS} />}
          </button>
        ))}
      </section>
    </div>
  );
}
