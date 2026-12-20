import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { ControlButton, type ControlButtonVariant } from "./ControlButton";

type TooltipAlign = "start" | "center" | "end";

const ALIGN_CLASSES: Record<TooltipAlign, string> = {
  start: "left-0",
  center: "left-1/2 -translate-x-1/2",
  end: "right-0",
};

interface IconButtonProps extends Omit<ComponentProps<"button">, "aria-label" | "children"> {
  readonly label: string;
  readonly tooltipAlign?: TooltipAlign;
  readonly variant?: ControlButtonVariant;
  readonly children: ReactNode;
}

export function IconButton({
  label,
  tooltipAlign = "center",
  variant = "solid",
  children,
  onClick,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}: IconButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const pointerDownRef = useRef(false);
  const visible = !dismissed && (hovered || keyboardFocused);

  useEffect(() => {
    if (!hovered && !keyboardFocused) {
      setDismissed(false);
    }
  }, [hovered, keyboardFocused]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setDismissed(true);
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [visible]);

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <ControlButton
        {...props}
        variant={variant}
        padding="compact"
        aria-label={label}
        onPointerDown={(event) => {
          pointerDownRef.current = true;
          onPointerDown?.(event);
        }}
        onFocus={(event) => {
          if (!pointerDownRef.current) {
            setKeyboardFocused(true);
          }
          pointerDownRef.current = false;
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setKeyboardFocused(false);
          onBlur?.(event);
        }}
        onClick={(event) => {
          pointerDownRef.current = false;
          setDismissed(true);
          onClick?.(event);
        }}
      >
        {children}
      </ControlButton>
      {visible && (
        <span
          aria-hidden="true"
          className={`pointer-events-auto absolute top-full z-30 pt-2 ${ALIGN_CLASSES[tooltipAlign]}`}
        >
          <span className="block whitespace-nowrap rounded-md bg-text px-2 py-1 text-xs font-medium text-surface shadow-lg">
            {label}
          </span>
        </span>
      )}
    </span>
  );
}
