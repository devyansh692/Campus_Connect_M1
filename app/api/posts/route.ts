import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireCurrentUser } from "@/lib/session";
import { toPost } from "@/lib/serialize";

const postInclude = {
  author: true,
  likes: true,
  comments: { include: { author: true, reactions: true } },
} as const;

/**
 * Builds a map of otherUserId -> "pending" | "connected" for every
 * connection row involving the viewer, in either direction. Mirrors the
 * same logic used in /api/students so a post's author always shows the
 * correct connection state, regardless of which route rendered it.
 */
async function getConnectionStatusMap(viewerId: string) {
  const map = new Map<string, "pending" | "connected">();

  const connections = await prisma.connection.findMany({
    where: { OR: [{ requesterId: viewerId }, { recipientId: viewerId }] },
    select: { requesterId: true, recipientId: true, status: true },
  });

  for (const c of connections) {
    const otherId = c.requesterId === viewerId ? c.recipientId : c.requesterId;
    if (c.status === "accepted") {
      map.set(otherId, "connected");
    } else if (c.status === "pending" && map.get(otherId) !== "connected") {
      map.set(otherId, "pending");
    }
  }

  return map;
}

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

  const statusMap = viewer ? await getConnectionStatusMap(viewer.id) : new Map();

  const serialized = posts.map((p) => {
    const post = toPost(p, viewer?.id);
    return {
      ...post,
      author: {
        ...post.author,
        connectionStatus: statusMap.get(post.author.id) ?? "none",
      },
    };
  });

  return NextResponse.json(serialized);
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

    // A freshly created post is always your own, so connectionStatus is
    // irrelevant here — PostCard hides the Connect button entirely for
    // isOwnPost regardless of this value.
    const serialized = toPost(post, user.id);

    return NextResponse.json(
      { ...serialized, author: { ...serialized.author, connectionStatus: "none" } },
      { status: 201 }
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to create post" }, { status: e.status ?? 500 });
  }
}