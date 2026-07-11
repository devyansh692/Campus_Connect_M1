import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export default function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "surface-card rounded-xl2 shadow-softer transition-shadow duration-300 hover:shadow-soft",
        className
      )}
      {...props}
    />
  );
}
