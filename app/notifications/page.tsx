"use client";

import { useEffect, useState } from "react";
import { Notification, ConnectionRequest } from "@/lib/types";
import NotificationItem from "@/components/NotificationItem";
import ConnectionRequestCard from "@/components/ConnectionRequestCard";
import { cn } from "@/lib/utils";

const tabs = ["All", "Requests"] as const;
type Tab = (typeof tabs)[number];

export default function NotificationsPage() {
  const [tab, setTab] = useState<Tab>("All");
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const unreadCount = notifs.filter((n) => n.unread).length;

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/notifications").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/connections").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([n, r]) => {
        setNotifs(n);
        setRequests(r);
      })
      .finally(() => setLoading(false));
  }, []);

  const markAllRead = async () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, unread: false })));
    await fetch("/api/notifications/read", { method: "POST" });
  };

  const removeRequest = (connectionId: string) => {
    setRequests((prev) => prev.filter((r) => r.connectionId !== connectionId));
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Notifications</h1>
          <p className="mt-1 text-sm text-ink-soft">Stay on top of your campus activity.</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="text-sm font-medium text-primary hover:underline"
          >
            Mark all as read
          </button>
        )}
      </div>

      <div className="mb-6 flex gap-1 border-b">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-medium transition",
              tab === t
                ? "border-primary text-primary"
                : "border-transparent text-ink-soft hover:text-ink"
            )}
          >
            {t}
            {t === "Requests" && requests.length > 0 && (
              <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {requests.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-16 text-center text-sm text-ink-soft">Loading…</p>
      ) : tab === "All" ? (
        <div className="space-y-1.5">
          {notifs.map((n) => (
            <NotificationItem key={n.id} n={n} />
          ))}
          {notifs.length === 0 && (
            <p className="py-16 text-center text-sm text-ink-soft">You&apos;re all caught up.</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((s) => (
            <ConnectionRequestCard key={s.connectionId} request={s} onResolved={removeRequest} />
          ))}
          {requests.length === 0 && (
            <p className="py-16 text-center text-sm text-ink-soft">No pending requests.</p>
          )}
        </div>
      )}
    </div>
  );
}
