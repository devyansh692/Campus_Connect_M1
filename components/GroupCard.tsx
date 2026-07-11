"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Users, Check } from "lucide-react";
import { Group } from "@/lib/types";
import { cn, formatCount } from "@/lib/utils";
import Card from "./ui/Card";
import { useToast } from "./ui/Toast";

export default function GroupCard({ group }: { group: Group }) {
  const [joined, setJoined] = useState(!!group.joined);
  const { showToast } = useToast();

  return (
    <Card className="overflow-hidden animate-fade-in">
      <Link href={`/groups/${group.id}`} className="block">
        <div className="relative h-28 w-full">
          <Image src={group.cover} alt={group.name} fill className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur-sm">
            {group.category}
          </span>
        </div>
      </Link>
      <div className="p-4">
        <Link href={`/groups/${group.id}`}>
          <h3 className="text-sm font-semibold text-ink hover:text-primary transition">
            {group.name}
          </h3>
        </Link>
        <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft">
          <Users size={12} /> {formatCount(group.members)} members
        </p>
        <p className="mt-2 line-clamp-2 text-xs text-ink-soft">{group.description}</p>
        <button
          onClick={async () => {
            const prevJoined = joined;
            setJoined(!prevJoined);
            try {
              const res = await fetch(`/api/groups/${group.id}/join`, { method: "POST" });
              if (!res.ok) throw new Error();
              const data = await res.json();
              setJoined(data.joined);
              showToast(
                data.joined ? `Joined ${group.name}` : `Left ${group.name}`,
                data.joined ? "success" : "info"
              );
            } catch {
              setJoined(prevJoined);
              showToast("Couldn't update your membership", "info");
            }
          }}
          className={cn(
            "mt-4 flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200",
            joined
              ? "bg-success/10 text-success"
              : "bg-primary text-white hover:bg-primary-600 shadow-softer"
          )}
        >
          {joined && <Check size={13} />}
          {joined ? "Joined" : "Join Group"}
        </button>
      </div>
    </Card>
  );
}
