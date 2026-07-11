import { Heart, UserPlus, Users2, MessageCircle, CheckCircle2 } from "lucide-react";
import { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";
import Avatar from "./ui/Avatar";

const iconByType = {
  like: { Icon: Heart, tone: "text-red-500 bg-red-500/10" },
  connection: { Icon: UserPlus, tone: "text-primary bg-primary-50 dark:bg-primary/15" },
  invite: { Icon: Users2, tone: "text-accent bg-accent/10" },
  comment: { Icon: MessageCircle, tone: "text-primary bg-primary-50 dark:bg-primary/15" },
  accepted: { Icon: CheckCircle2, tone: "text-success bg-success/10" },
} as const;

export default function NotificationItem({ n }: { n: Notification }) {
  const { Icon, tone } = iconByType[n.type];

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl2 p-4 transition-colors",
        n.unread ? "bg-primary-50/60 dark:bg-primary/10" : "hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
      )}
    >
      <div className="relative shrink-0">
        <Avatar src={n.actor.avatar} alt={n.actor.name} size="md" />
        <span
          className={cn(
            "absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-[color:var(--bg)]",
            tone
          )}
        >
          <Icon size={11} />
        </span>
      </div>
      <div className="flex-1">
        <p className="text-sm text-ink">
          <span className="font-semibold">{n.actor.name}</span>{" "}
          <span className="text-ink-soft">{n.content}</span>
        </p>
        <p className="mt-0.5 text-xs text-ink-soft">{n.time}</p>
      </div>
      {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
    </div>
  );
}
