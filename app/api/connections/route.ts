import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { toStudent } from "@/lib/serialize";
// Add this alongside the existing GET/POST exports in
// app/api/connections/route.ts

export async function DELETE(req: Request) {
  try {
    const user = await requireCurrentUser();
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });

    // The connection could exist in either direction depending on who sent
    // the original request, so delete whichever row matches.
    await prisma.connection.deleteMany({
      where: {
        OR: [
          { requesterId: user.id, recipientId: userId },
          { requesterId: userId, recipientId: user.id },
        ],
      },
    });

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to remove connection" }, { status: e.status ?? 500 });
  }
}
export async function GET() {
  try {
    const user = await requireCurrentUser();
    const requests = await prisma.connection.findMany({
      where: { recipientId: user.id, status: "pending" },
      include: { requester: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      requests.map((r) => ({ connectionId: r.id, ...toStudent(r.requester) }))
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load requests" }, { status: e.status ?? 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireCurrentUser();
    const { recipientId } = await req.json();
    if (!recipientId || recipientId === user.id) {
      return NextResponse.json({ error: "Invalid recipient" }, { status: 400 });
    }

    const connection = await prisma.connection.upsert({
      where: { requesterId_recipientId: { requesterId: user.id, recipientId } },
      update: {},
      create: { requesterId: user.id, recipientId },
    });
  
  

    await prisma.notification.create({
      data: {
        recipientId,
        actorId: user.id,
        type: "connection",
        content: "sent you a connection request",
      },
    });

    return NextResponse.json(connection, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to send request" }, { status: e.status ?? 500 });
  }
}
