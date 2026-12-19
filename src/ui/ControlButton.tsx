import type { ButtonHTMLAttributes } from "react";

const BASE_CLASSES =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-surface-raised px-2 font-medium text-text transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:border-accent aria-pressed:bg-accent-soft";

export function ControlButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = className ? `${BASE_CLASSES} ${className}` : BASE_CLASSES;
  return <button {...props} type="button" className={classes} />;
}
