import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireCurrentUser } from "@/lib/session";
import { toGroup } from "@/lib/serialize";

export async function GET() {
  const viewer = await getCurrentUser();
  const groups = await prisma.group.findMany({
    include: { members: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(groups.map((g) => toGroup(g, viewer?.id)));
}

export async function POST(req: Request) {
  try {
    const user = await requireCurrentUser();
    const { name, category, description, cover } = await req.json();
    if (!name?.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 });
    }

    const group = await prisma.group.create({
      data: {
        name: name.trim(),
        category: category?.trim() || "General",
        description: description?.trim() || "",
        cover: cover || null,
        creatorId: user.id,
        members: { create: { userId: user.id } },
      },
      include: { members: true },
    });

    return NextResponse.json(toGroup(group, user.id), { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to create group" }, { status: e.status ?? 500 });
  }
}
