import type { ComponentProps } from "react";

export type ControlButtonVariant = "solid" | "ghost" | "soft";
export type ControlButtonPadding = "regular" | "compact";

const BASE_CLASSES =
  "inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-md border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:border-accent aria-pressed:bg-accent-soft";

const VARIANT_CLASSES: Record<ControlButtonVariant, string> = {
  solid: "border-border bg-surface-raised text-text hover:bg-surface-muted",
  ghost: "border-transparent bg-transparent text-text-muted hover:bg-surface-muted hover:text-text",
  soft: "border-transparent bg-surface-muted text-text hover:bg-surface-raised",
};

const PADDING_CLASSES: Record<ControlButtonPadding, string> = {
  regular: "px-2",
  compact: "px-1 sm:px-2",
};

interface ControlButtonProps extends ComponentProps<"button"> {
  readonly variant?: ControlButtonVariant;
  readonly padding?: ControlButtonPadding;
}

export function ControlButton({
  className,
  variant = "solid",
  padding = "regular",
  ...props
}: ControlButtonProps) {
  const classes = [BASE_CLASSES, VARIANT_CLASSES[variant], PADDING_CLASSES[padding], className]
    .filter(Boolean)
    .join(" ");
  return <button {...props} type="button" className={classes} />;
}
