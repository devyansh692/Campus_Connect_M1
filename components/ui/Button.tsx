"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-600 shadow-softer hover:shadow-lift active:scale-[0.98]",
  secondary:
    "bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary/15 dark:text-primary-100 dark:hover:bg-primary/25",
  ghost:
    "bg-transparent text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
  outline:
    "bg-transparent border border-[color:var(--border)] text-ink hover:bg-black/[0.03] dark:hover:bg-white/[0.05]",
  danger:
    "bg-red-500 text-white hover:bg-red-600 shadow-softer",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-base rounded-xl gap-2",
  icon: "h-10 w-10 rounded-full",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "relative inline-flex items-center justify-center font-medium transition-all duration-200 ease-out disabled:opacity-50 disabled:pointer-events-none focus-ring select-none whitespace-nowrap",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export default Button;
