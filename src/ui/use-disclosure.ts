import { useEffect, useId, useRef } from "react";

interface UseDisclosureOptions {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function useDisclosure({ open, onClose }: UseDisclosureOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const headingId = `${baseId}-heading`;

  useEffect(() => {
    if (!open) {
      return;
    }
    const isDialogTarget = (target: EventTarget | null) =>
      target instanceof Element && target.closest("dialog") !== null;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (isDialogTarget(target)) {
        return;
      }
      if (target instanceof Node && !containerRef.current?.contains(target)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || isDialogTarget(event.target)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onClose();
      triggerRef.current?.focus();
    };
    const handleFocusOut = (event: FocusEvent) => {
      const container = containerRef.current;
      const next = event.relatedTarget;
      if (
        container &&
        event.target instanceof Node &&
        container.contains(event.target) &&
        next instanceof Node &&
        !container.contains(next) &&
        !isDialogTarget(next)
      ) {
        onClose();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("focusout", handleFocusOut);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("focusout", handleFocusOut);
    };
  }, [open, onClose]);

  return { containerRef, triggerRef, panelId, headingId };
}
