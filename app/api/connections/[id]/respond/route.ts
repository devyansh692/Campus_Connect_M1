import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireCurrentUser();
    const { action } = await req.json(); // "accept" | "decline"

    const connection = await prisma.connection.findUnique({ where: { id: params.id } });
    if (!connection || connection.recipientId !== user.id) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    const status = action === "accept" ? "accepted" : "declined";
    const updated = await prisma.connection.update({ where: { id: params.id }, data: { status } });

    if (status === "accepted") {
      await prisma.notification.create({
        data: {
          recipientId: connection.requesterId,
          actorId: user.id,
          type: "accepted",
          content: "accepted your connection request",
        },
      });
    }

    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to respond" }, { status: e.status ?? 500 });
  }
}
