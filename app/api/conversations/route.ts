import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function GET() {
  try {
    const user = await requireCurrentUser();

    const memberships = await prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      include: {
        conversation: {
          include: {
            participants: { include: { user: { select: { id: true, name: true, image: true } } } },
            messages: { orderBy: { createdAt: "desc" }, take: 1 },
          },
        },
      },
      orderBy: { conversation: { lastMessageAt: "desc" } },
    });

    const conversations = memberships.map((m) => {
      const convo = m.conversation;
      const otherParticipant = convo.participants.find((p) => p.userId !== user.id);
      const lastMessage = convo.messages[0] ?? null;

      const unreadCount = lastMessage && (!m.lastReadAt || lastMessage.createdAt > m.lastReadAt) ? 1 : 0;
      // ^ simple has-unread flag; swap for a real count() if you want exact numbers

      return {
        id: convo.id,
        isGroup: convo.isGroup,
        title: convo.isGroup ? convo.title ?? "Group chat" : otherParticipant?.user.name ?? "Unknown",
        avatar: convo.isGroup ? null : otherParticipant?.user.image ?? null,
        otherUserId: convo.isGroup ? undefined : otherParticipant?.userId,
        lastMessagePreview: lastMessage?.content ?? null,
        lastMessageAt: (lastMessage?.createdAt ?? convo.lastMessageAt)?.toISOString() ?? null,
        unreadCount,
      };
    });

    return NextResponse.json(conversations);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load conversations" }, { status: e.status ?? 500 });
  }
}

// Start (or reuse) a 1:1 conversation with another user
export async function POST(req: Request) {
  try {
    const user = await requireCurrentUser();
    const { recipientId } = await req.json();
    if (!recipientId) return NextResponse.json({ error: "recipientId is required" }, { status: 400 });

    const existing = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { participants: { some: { userId: user.id } } },
          { participants: { some: { userId: recipientId } } },
        ],
      },
    });
    if (existing) return NextResponse.json({ id: existing.id });

    const conversation = await prisma.conversation.create({
      data: {
        isGroup: false,
        participants: { create: [{ userId: user.id }, { userId: recipientId }] },
      },
    });

    return NextResponse.json({ id: conversation.id });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to start conversation" }, { status: e.status ?? 500 });
  }
}