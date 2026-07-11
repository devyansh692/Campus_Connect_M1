"use client";

import { useState } from "react";
import Link from "next/link";
import { UserPlus, Check, MessageSquare } from "lucide-react";
import { Student } from "@/lib/types";
import { cn } from "@/lib/utils";
import Avatar from "./ui/Avatar";
import Card from "./ui/Card";
import { useToast } from "./ui/Toast";

export default function StudentCard({ student }: { student: Student }) {
  const [connected, setConnected] = useState(!!student.connected);
  const { showToast } = useToast();

  return (
    <Card className="flex flex-col items-center p-6 text-center animate-fade-in">
      <Link href="/profile">
        <Avatar src={student.avatar} alt={student.name} size="xl" ring />
      </Link>
      <Link href="/profile" className="mt-3">
        <h3 className="text-sm font-semibold text-ink hover:text-primary transition">
          {student.name}
        </h3>
      </Link>
      <p className="text-xs text-ink-soft">@{student.username}</p>

      <p className="stamp mt-2 text-xs font-medium text-ink-soft line-clamp-1">
        {student.university}
      </p>
      <p className="text-xs text-ink-soft/80 line-clamp-1">{student.course}</p>

      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {student.skills.slice(0, 3).map((s) => (
          <span
            key={s}
            className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent"
          >
            {s}
          </span>
        ))}
      </div>

      {student.mutualConnections > 0 && (
        <p className="mt-3 text-[11px] text-ink-soft">
          {student.mutualConnections} mutual connection
          {student.mutualConnections > 1 ? "s" : ""}
        </p>
      )}

      <div className="mt-4 flex w-full gap-2">
        <button
          onClick={async () => {
            if (connected) return;
            try {
              const res = await fetch("/api/connections", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ recipientId: student.id }),
              });
              if (!res.ok) throw new Error();
              setConnected(true);
              showToast(`Connection request sent to ${student.name.split(" ")[0]}`);
            } catch {
              showToast("Couldn't send that request", "info");
            }
          }}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200",
            connected
              ? "bg-success/10 text-success"
              : "bg-primary text-white hover:bg-primary-600 shadow-softer"
          )}
        >
          {connected ? <Check size={13} /> : <UserPlus size={13} />}
          {connected ? "Requested" : "Connect"}
        </button>
        <button
          aria-label="Message"
          onClick={() => showToast("Opening conversation…", "info")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[color:var(--border)] text-ink-soft transition hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
        >
          <MessageSquare size={14} />
        </button>
      </div>
    </Card>
  );
}
