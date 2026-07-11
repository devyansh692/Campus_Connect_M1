import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { toGroup, toStudent } from "@/lib/serialize";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const viewer = await getCurrentUser();
  const group = await prisma.group.findUnique({
    where: { id: params.id },
    include: { members: { include: { user: true } } },
  });

  if (!group) {
    return NextResponse.json({ error: "Group not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...toGroup(group, viewer?.id),
    membersList: group.members.map((m) => toStudent(m.user)),
  });
}
