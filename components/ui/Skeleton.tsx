import { cn } from "@/lib/utils";

export default function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "shimmer-bg animate-shimmer rounded-lg bg-black/5 dark:bg-white/10",
        className
      )}
    />
  );
}

export function PostSkeleton() {
  return (
    <div className="surface-card rounded-xl2 p-5 shadow-softer">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-2.5 w-1/4" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <Skeleton className="mt-4 h-44 w-full rounded-lg" />
    </div>
  );
}
