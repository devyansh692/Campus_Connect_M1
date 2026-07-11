import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireCurrentUser();
    const existing = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: params.id, userId: user.id } },
    });

    if (existing) {
      await prisma.groupMember.delete({ where: { id: existing.id } });
      const count = await prisma.groupMember.count({ where: { groupId: params.id } });
      return NextResponse.json({ joined: false, members: count });
    }

    await prisma.groupMember.create({ data: { groupId: params.id, userId: user.id } });
    const count = await prisma.groupMember.count({ where: { groupId: params.id } });
    return NextResponse.json({ joined: true, members: count });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to update membership" }, { status: e.status ?? 500 });
  }
}
