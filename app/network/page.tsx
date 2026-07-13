"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Student } from "@/lib/types";
import StudentCard from "@/components/StudentCard";
import Chip from "@/components/ui/Chip";

const filters = ["All", "Design", "Engineering", "Robotics", "Content", "Business"];

const skillGroup: Record<string, string[]> = {
  Design: ["UI Design", "Figma", "Motion Design", "Branding", "Illustrator"],
  Engineering: ["React", "Node.js", "Flutter", "Dart", "System Design", "Embedded C", "PCB Design"],
  Robotics: ["Robotics", "Arduino", "CAD", "IoT"],
  Content: ["Photography", "Premiere Pro", "Content", "Content Strategy", "Canva"],
  Business: ["Growth", "Marketing", "Research"],
};

function NetworkContent() {
  const params = useSearchParams();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [activeFilter, setActiveFilter] = useState("All");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const url = query ? `/api/students?q=${encodeURIComponent(query)}` : "/api/students";
    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then(setStudents)
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [query]);

  const results = useMemo(() => {
    return students.filter((s) => {
      // Already-connected students don't need to show up in discovery —
      // find them via Connections/Messages instead.
      if (s.connectionStatus === "connected") return false;

      const matchesFilter =
        activeFilter === "All" ||
        s.skills.some((sk) => skillGroup[activeFilter]?.includes(sk));
      return matchesFilter;
    });
  }, [students, activeFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Your network
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Discover students by skill, course, or university.
        </p>
      </div>

      <div className="relative mb-4 max-w-lg">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, university, or skill…"
          className="h-11 w-full rounded-full border border-[color:var(--border)] bg-transparent pl-10 pr-9 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Chip key={f} selected={activeFilter === f} onClick={() => setActiveFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>

      {loading ? (
        <p className="py-20 text-center text-sm text-ink-soft">Loading students…</p>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((s) => (
            <StudentCard key={s.id} student={s} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center py-20 text-center">
          <p className="text-sm font-medium text-ink">No one matches that search</p>
          <p className="mt-1 text-sm text-ink-soft">Try a different name, skill, or university.</p>
        </div>
      )}
    </div>
  );
}

export default function NetworkPage() {
  return (
    <Suspense fallback={null}>
      <NetworkContent />
    </Suspense>
  );
}