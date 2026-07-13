import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function GET(req: Request, { params }: { params: { conversationId: string } }) {
  try {
    const user = await requireCurrentUser();
    const { conversationId } = params;

    const member = await prisma.conversationParticipant.findFirst({
      where: { conversationId, userId: user.id },
    });
    if (!member) return NextResponse.json({ error: "Not a participant" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const before = searchParams.get("before"); // ISO timestamp for pagination
    const take = 30;

    const messages = await prisma.message.findMany({
      where: {
        conversationId,
        ...(before ? { createdAt: { lt: new Date(before) } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take,
      include: { sender: { select: { id: true, name: true, image: true } } },
    });

    await prisma.conversationParticipant.update({
      where: { id: member.id },
      data: { lastReadAt: new Date() },
    });

    return NextResponse.json(
      messages
        .reverse() // oldest first for rendering top-to-bottom
        .map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          senderId: m.senderId,
          senderName: m.sender.name,
          senderAvatar: m.sender.image,
          content: m.content,
          createdAt: m.createdAt.toISOString(),
        }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load messages" }, { status: e.status ?? 500 });
  }
}