import Image from "next/image";
import { cn } from "@/lib/utils";

const sizes = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-14 w-14",
  xl: "h-24 w-24",
};

export default function Avatar({
  src,
  alt,
  size = "md",
  ring = false,
  className,
}: {
  src: string;
  alt: string;
  size?: keyof typeof sizes;
  ring?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full bg-black/5 dark:bg-white/10",
        sizes[size],
        ring && "ring-2 ring-white dark:ring-card-dark ring-offset-2 ring-offset-[color:var(--bg)]",
        className
      )}
    >
      <Image src={src} alt={alt} fill sizes="96px" className="object-cover" />
    </div>
  );
}
