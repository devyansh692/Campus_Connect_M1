import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { toStudent, timeAgo } from "@/lib/serialize";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const notifications = await prisma.notification.findMany({
      where: { recipientId: user.id },
      include: { actor: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(
      notifications.map((n) => ({
        id: n.id,
        type: n.type,
        actor: toStudent(n.actor),
        content: n.content,
        time: timeAgo(n.createdAt),
        unread: n.unread,
      }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load notifications" }, { status: e.status ?? 500 });
  }
}
