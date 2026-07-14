"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, Check, Clock, MessageSquare, Loader2 } from "lucide-react";
import { Student } from "@/lib/types";
import { cn } from "@/lib/utils";
import Avatar from "./ui/Avatar";
import Card from "./ui/Card";
import { useToast } from "./ui/Toast";

export default function StudentCard({ student }: { student: Student }) {
  const [status, setStatus] = useState(student.connectionStatus ?? "none");
  const [sending, setSending] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const { showToast } = useToast();
  const router = useRouter();

  const sendConnectionRequest = async () => {
    if (status !== "none" || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: student.id }),
      });
      if (!res.ok) throw new Error();
      setStatus("pending");
      showToast(`Connection request sent to ${student.name.split(" ")[0]}`);
    } catch {
      showToast("Couldn't send that request", "info");
    } finally {
      setSending(false);
    }
  };

  const startConversation = async () => {
    if (messaging) return;
    setMessaging(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: student.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      router.push(`/messages?conversationId=${data.id}`);
    } catch {
      showToast("Couldn't start that conversation", "info");
      setMessaging(false);
    }
  };

  return (
    <Card className="flex flex-col items-center p-6 text-center animate-fade-in">
      <Link href={`/profile/${student.username}`}>
        <Avatar src={student.avatar} alt={student.name} size="xl" ring />
      </Link>
      <Link href={`/profile/${student.username}`} className="mt-3">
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
          onClick={sendConnectionRequest}
          disabled={status !== "none" || sending}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200 disabled:cursor-default",
            status === "connected"
              ? "bg-success/10 text-success"
              : status === "pending"
              ? "bg-black/[0.04] text-ink-soft dark:bg-white/[0.06]"
              : "bg-primary text-white hover:bg-primary-600 shadow-softer"
          )}
        >
          {sending ? (
            <Loader2 size={13} className="animate-spin" />
          ) : status === "connected" ? (
            <Check size={13} />
          ) : status === "pending" ? (
            <Clock size={13} />
          ) : (
            <UserPlus size={13} />
          )}
          {status === "connected" ? "Connected" : status === "pending" ? "Requested" : "Connect"}
        </button>
        <button
          aria-label="Message"
          onClick={startConversation}
          disabled={messaging}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[color:var(--border)] text-ink-soft transition hover:bg-black/[0.03] disabled:opacity-60 dark:hover:bg-white/[0.05]"
        >
          {messaging ? <Loader2 size={14} className="animate-spin" /> : <MessageSquare size={14} />}
        </button>
      </div>
    </Card>
  );
}