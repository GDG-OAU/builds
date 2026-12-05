import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

/** Hugeicons only (RULE.md UI-2). Decorative by default; pass a label when the icon carries meaning alone. */
export function Icon({ icon, size = 18, label, className }: { icon: IconSvgElement; size?: number; label?: string; className?: string }) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={2}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    />
  );
}
