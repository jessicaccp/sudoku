import { DIGITS } from "../domain/board";
import type { Digit } from "../domain/types";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";

interface DigitPadProps {
  readonly notesMode: boolean;
  readonly disabled?: boolean;
  readonly onDigit: (digit: Digit) => void;
}

export function DigitPad({ notesMode, disabled = false, onDigit }: DigitPadProps) {
  const { t, formatNumber } = useLocale();

  return (
    <fieldset className="m-0 w-full border-0 p-0">
      <legend className="sr-only">{t("pad.label")}</legend>
      <div className="digit-pad">
        {DIGITS.map((digit) => (
          <ControlButton
            key={digit}
            variant="soft"
            aria-label={t(notesMode ? "digit.action.note" : "digit.action.place", { digit })}
            disabled={disabled}
            onClick={() => onDigit(digit)}
          >
            <span className="text-lg" aria-hidden="true">
              {formatNumber(digit)}
            </span>
          </ControlButton>
        ))}
      </div>
    </fieldset>
  );
}
