import { useEffect, useRef } from "react";

/** Keyboard behavior for an overlay: focus moves in, Tab stays inside, Escape closes, focus goes back. */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const box = ref.current;
    if (!open || !box) return;
    const from = document.activeElement as HTMLElement | null;
    box.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const items = [...box.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled), select, textarea")].filter((x) => x.getClientRects().length);
      const edge = e.shiftKey ? items[0] : items.at(-1);
      if (!items.length || (document.activeElement !== edge && box.contains(document.activeElement) && document.activeElement !== box)) return;
      if (document.activeElement === box && !e.shiftKey) return;
      e.preventDefault();
      (e.shiftKey ? items.at(-1) : items[0])?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      from?.focus();
    };
  }, [open]);
  return ref;
}
