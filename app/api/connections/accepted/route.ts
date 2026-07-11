import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { toStudent } from "@/lib/serialize";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const connections = await prisma.connection.findMany({
      where: {
        status: "accepted",
        OR: [{ requesterId: user.id }, { recipientId: user.id }],
      },
      include: { requester: true, recipient: true },
    });

    const students = connections.map((c) =>
      toStudent(c.requesterId === user.id ? c.recipient : c.requester)
    );

    return NextResponse.json(students);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load connections" }, { status: e.status ?? 500 });
  }
}
