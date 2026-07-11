import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-10 text-sm text-ink-soft sm:flex-row sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-primary to-accent text-white">
            <Sparkles size={12} />
          </span>
          <span className="font-medium text-ink">Campus Connect</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <Link href="#" className="hover:text-ink transition">Privacy Policy</Link>
          <Link href="#" className="hover:text-ink transition">Terms</Link>
          <Link href="#" className="hover:text-ink transition">Contact</Link>
          <span className="stamp text-xs text-ink-soft/70">v1.0.0</span>
        </div>
      </div>
    </footer>
  );
}
