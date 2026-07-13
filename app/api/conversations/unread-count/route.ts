import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function GET() {
  try {
    const user = await requireCurrentUser();

    const memberships = await prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      select: {
        lastReadAt: true,
        conversation: {
          select: {
            messages: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { createdAt: true, senderId: true },
            },
          },
        },
      },
    });

    const unreadCount = memberships.filter((m) => {
      const last = m.conversation.messages[0];
      if (!last) return false;
      if (last.senderId === user.id) return false; // your own last message isn't "unread" for you
      return !m.lastReadAt || last.createdAt > m.lastReadAt;
    }).length;

    return NextResponse.json({ unreadCount });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load unread count" }, { status: e.status ?? 500 });
  }
}