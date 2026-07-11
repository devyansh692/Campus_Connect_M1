"use client";

import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export default function Chip({
  children,
  selected = false,
  onClick,
  className,
  icon,
}: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all duration-200 focus-ring",
        selected
          ? "border-primary bg-primary text-white shadow-softer scale-[1.02]"
          : "border-[color:var(--border)] text-ink-soft hover:border-primary/40 hover:text-ink hover:bg-primary-50/50 dark:hover:bg-primary/10",
        className
      )}
    >
      {icon}
      {children}
    </button>
  );
}
