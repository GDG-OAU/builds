import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "./Icon";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

export function CustomSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
}: {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function onTriggerKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const idx = options.findIndex((o) => o.value === value);
      const nextIdx = e.key === "ArrowDown" ? (idx + 1) % options.length : (idx - 1 + options.length) % options.length;
      const next = options[nextIdx];
      if (next) onChange(next.value);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onTriggerKeyDown}
        className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 border-2 border-ink bg-white px-4 py-2.5 text-left text-sm font-bold text-ink transition-colors hover:bg-pastel-yellow/35"
      >
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span className="truncate">{current?.label}</span>
          {current?.count !== undefined ? (
            <span className="ml-auto rounded-full border border-ink/20 bg-surface px-2 py-0.5 font-mono text-xs tabular-nums text-ink-muted">
              {current.count}
            </span>
          ) : null}
        </span>
        <Icon icon={ArrowDown01Icon} size={17} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 left-0 z-30 mt-1.5 max-h-72 overflow-y-auto border-2 border-ink bg-white py-1 shadow-gdg"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    selected ? "bg-pastel-yellow font-bold text-ink" : "text-ink hover:bg-surface"
                  }`}
                >
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span className="truncate">{opt.label}</span>
                    {opt.count !== undefined ? (
                      <span className="ml-auto font-mono text-xs tabular-nums text-ink-muted">{opt.count}</span>
                    ) : null}
                  </span>
                  {selected ? <Icon icon={Tick02Icon} size={16} className="shrink-0 text-ink" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
