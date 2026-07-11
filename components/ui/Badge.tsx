import { cn } from "@/lib/utils";
import { ReactNode } from "react";

type Tone = "primary" | "success" | "neutral" | "accent" | "warning";

const tones: Record<Tone, string> = {
  primary: "bg-primary-50 text-primary-700 dark:bg-primary/15 dark:text-primary-100",
  success: "bg-success/10 text-success",
  neutral: "bg-black/5 text-ink-soft dark:bg-white/10",
  accent: "bg-accent/10 text-accent",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

export default function Badge({
  children,
  tone = "neutral",
  className,
  icon,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {icon}
      {children}
    </span>
  );
}
