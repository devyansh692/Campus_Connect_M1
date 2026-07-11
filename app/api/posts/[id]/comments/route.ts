import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { toComment } from "@/lib/serialize";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireCurrentUser();
    const { text, parentId } = await req.json();

    if (!text || !text.trim()) {
      return NextResponse.json({ error: "Comment text is required" }, { status: 400 });
    }

    const comment = await prisma.comment.create({
      data: {
        postId: params.id,
        authorId: user.id,
        text: text.trim(),
        parentId: parentId || null,
      },
      include: { author: true, reactions: true, replies: { include: { author: true, reactions: true } } },
    });

    const post = await prisma.post.findUnique({ where: { id: params.id } });
    if (post && post.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          recipientId: post.authorId,
          actorId: user.id,
          type: "comment",
          content: `commented on your post: "${text.trim().slice(0, 60)}"`,
        },
      });
    }

    return NextResponse.json(toComment(comment as any, user.id), { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to add comment" }, { status: e.status ?? 500 });
  }
}
