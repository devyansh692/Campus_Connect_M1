import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function POST() {
  try {
    const user = await requireCurrentUser();
    await prisma.notification.updateMany({
      where: { recipientId: user.id, unread: true },
      data: { unread: false },
    });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to update notifications" }, { status: e.status ?? 500 });
  }
}
