import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { toStudent } from "@/lib/serialize";

export async function GET(_req: Request, { params }: { params: { username: string } }) {
  try {
    const viewer = await getCurrentUser();

    const user = await prisma.user.findUnique({ where: { username: params.username } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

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

    let connectionStatus: "none" | "pending" | "connected" = "none";
    if (viewer && viewer.id !== user.id) {
      const connection = await prisma.connection.findFirst({
        where: {
          OR: [
            { requesterId: viewer.id, recipientId: user.id },
            { requesterId: user.id, recipientId: viewer.id },
          ],
        },
        select: { status: true },
      });
      if (connection?.status === "accepted") connectionStatus = "connected";
      else if (connection?.status === "pending") connectionStatus = "pending";
    }

    return NextResponse.json({
      ...toStudent(user),
      connectionStatus,
      isOwnProfile: viewer?.id === user.id,
      stats: { posts: postCount, groups: groupCount, connections: connectionCount },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to load profile" }, { status: e.status ?? 500 });
  }
}