import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireCurrentUser();
    const existing = await prisma.postLike.findUnique({
      where: { postId_userId: { postId: params.id, userId: user.id } },
    });

    if (existing) {
      await prisma.postLike.delete({ where: { id: existing.id } });
      const count = await prisma.postLike.count({ where: { postId: params.id } });
      return NextResponse.json({ liked: false, likes: count });
    }

    await prisma.postLike.create({ data: { postId: params.id, userId: user.id } });

    // Notify the author (skip self-notifications)
    const post = await prisma.post.findUnique({ where: { id: params.id } });
    if (post && post.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          recipientId: post.authorId,
          actorId: user.id,
          type: "like",
          content: `liked your post`,
        },
      });
    }

    const count = await prisma.postLike.count({ where: { postId: params.id } });
    return NextResponse.json({ liked: true, likes: count });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to like post" }, { status: e.status ?? 500 });
  }
}
