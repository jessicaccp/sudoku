import type { ComponentProps } from "react";

export type ControlButtonVariant = "solid" | "ghost" | "soft" | "bare" | "danger";
export type ControlButtonPadding = "regular" | "compact" | "dense" | "none";

const BASE_CLASSES =
  "inline-flex cursor-pointer touch-manipulation items-center justify-center rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:bg-accent-soft aria-pressed:text-accent";

const VARIANT_CLASSES: Record<ControlButtonVariant, string> = {
  solid: "bg-surface-raised text-text hover:bg-surface-muted hover:text-accent",
  ghost: "bg-transparent text-text-muted hover:bg-surface-muted hover:text-text",
  soft: "bg-surface-muted text-text hover:bg-surface-raised hover:text-accent",
  bare: "bg-transparent text-text-muted enabled:hover:bg-surface-muted enabled:hover:text-text",
  danger: "bg-conflict-soft text-conflict hover:bg-surface-muted hover:text-conflict",
};

const PADDING_CLASSES: Record<ControlButtonPadding, string> = {
  regular: "min-h-11 min-w-11 px-2",
  compact: "min-h-11 min-w-11 px-1 sm:px-2",
  dense: "min-h-9 min-w-9 px-2",
  none: "p-0",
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
