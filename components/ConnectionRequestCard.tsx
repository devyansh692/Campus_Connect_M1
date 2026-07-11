"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { ConnectionRequest } from "@/lib/types";
import Avatar from "./ui/Avatar";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { useToast } from "./ui/Toast";

export default function ConnectionRequestCard({
  request,
  onResolved,
}: {
  request: ConnectionRequest;
  onResolved?: (id: string) => void;
}) {
  const [status, setStatus] = useState<"pending" | "accepted" | "rejected">("pending");
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  if (status !== "pending") return null;

  const respond = async (action: "accept" | "decline") => {
    setBusy(true);
    try {
      const res = await fetch(`/api/connections/${request.connectionId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error();
      setStatus(action === "accept" ? "accepted" : "rejected");
      showToast(
        action === "accept"
          ? `You're now connected with ${request.name.split(" ")[0]}`
          : "Request declined",
        action === "accept" ? "success" : "info"
      );
      onResolved?.(request.connectionId);
    } catch {
      showToast("Couldn't update that request", "info");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col items-center gap-3 p-5 text-center animate-fade-in sm:flex-row sm:text-left">
      <Avatar src={request.avatar} alt={request.name} size="lg" />
      <div className="flex-1">
        <h3 className="text-sm font-semibold text-ink">{request.name}</h3>
        <p className="text-xs text-ink-soft">@{request.username}</p>
        <p className="stamp mt-0.5 text-xs text-ink-soft">{request.university}</p>
        {request.mutualConnections > 0 && (
          <p className="mt-1 text-[11px] text-ink-soft">
            {request.mutualConnections} mutual interests
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={busy} onClick={() => respond("decline")}>
          <X size={14} /> Reject
        </Button>
        <Button size="sm" disabled={busy} onClick={() => respond("accept")}>
          <Check size={14} /> Accept
        </Button>
      </div>
    </Card>
  );
}
