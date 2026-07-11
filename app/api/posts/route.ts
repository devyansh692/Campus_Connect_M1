import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireCurrentUser } from "@/lib/session";
import { toPost } from "@/lib/serialize";

const postInclude = {
  author: true,
  likes: true,
  comments: { include: { author: true, reactions: true } },
} as const;

export async function GET(req: NextRequest) {
  const viewer = await getCurrentUser();
  const tag = req.nextUrl.searchParams.get("tag");
  const authorId = req.nextUrl.searchParams.get("authorId");
  const groupId = req.nextUrl.searchParams.get("groupId");

  const posts = await prisma.post.findMany({
    where: {
      ...(tag && tag !== "All" ? { tags: { has: tag } } : {}),
      ...(authorId ? { authorId } : {}),
      ...(groupId ? { groupId } : {}),
    },
    include: postInclude,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(posts.map((p) => toPost(p, viewer?.id)));
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = await req.json();
    const { title, text, image, tags, skills, lookingFor, visibility, groupId } = body;

    if (!text || !text.trim()) {
      return NextResponse.json({ error: "Post text is required" }, { status: 400 });
    }

    const post = await prisma.post.create({
      data: {
        authorId: user.id,
        title: title?.trim() || null,
        text: text.trim(),
        image: image || null,
        tags: Array.isArray(tags) ? tags : [],
        skills: Array.isArray(skills) ? skills : [],
        lookingFor: lookingFor || null,
        visibility: visibility || "public",
        groupId: groupId || null,
      },
      include: postInclude,
    });

    return NextResponse.json(toPost(post, user.id), { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to create post" }, { status: e.status ?? 500 });
  }
}
