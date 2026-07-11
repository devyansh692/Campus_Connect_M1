import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { toStudent } from "@/lib/serialize";

export async function GET() {
  try {
    const user = await requireCurrentUser();

    const [postCount, groupCount, connectionCount] = await Promise.all([
      prisma.post.count({ where: { authorId: user.id } }),
      prisma.groupMember.count({ where: { userId: user.id } }),
      prisma.connection.count({
        where: {
          status: "accepted",
          OR: [{ requesterId: user.id }, { recipientId: user.id }],
        },
      }),
    ]);

    return NextResponse.json({
      ...toStudent(user),
      stats: { posts: postCount, groups: groupCount, connections: connectionCount },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load profile" }, { status: e.status ?? 500 });
  }
}

export async function DELETE() {
  try {
    const user = await requireCurrentUser();
    await prisma.user.delete({ where: { id: user.id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to delete account" }, { status: e.status ?? 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireCurrentUser();
    const body = await req.json();
    const { bio, course, year, skills, interests, university, name } = body;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(bio !== undefined ? { bio } : {}),
        ...(course !== undefined ? { course } : {}),
        ...(year !== undefined ? { year } : {}),
        ...(university !== undefined ? { university } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(Array.isArray(skills) ? { skills } : {}),
        ...(Array.isArray(interests) ? { interests } : {}),
      },
    });

    return NextResponse.json(toStudent(updated));
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to update profile" }, { status: e.status ?? 500 });
  }
}
