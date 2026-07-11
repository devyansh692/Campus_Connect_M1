import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireCurrentUser();
    const { type } = await req.json(); // "like" | "dislike"
    if (type !== "like" && type !== "dislike") {
      return NextResponse.json({ error: "Invalid reaction type" }, { status: 400 });
    }

    const existing = await prisma.commentReaction.findUnique({
      where: { commentId_userId: { commentId: params.id, userId: user.id } },
    });

    if (existing && existing.type === type) {
      await prisma.commentReaction.delete({ where: { id: existing.id } });
    } else if (existing) {
      await prisma.commentReaction.update({ where: { id: existing.id }, data: { type } });
    } else {
      await prisma.commentReaction.create({ data: { commentId: params.id, userId: user.id, type } });
    }

    const reactions = await prisma.commentReaction.findMany({ where: { commentId: params.id } });
    return NextResponse.json({
      likes: reactions.filter((r) => r.type === "like").length,
      dislikes: reactions.filter((r) => r.type === "dislike").length,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to react" }, { status: e.status ?? 500 });
  }
}
