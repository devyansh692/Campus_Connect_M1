import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { toStudent } from "@/lib/serialize";

export async function GET(req: NextRequest) {
  const viewer = await getCurrentUser();
  const q = req.nextUrl.searchParams.get("q")?.trim();

  const users = await prisma.user.findMany({
    where: {
      onboardingComplete: true,
      ...(viewer ? { id: { not: viewer.id } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { username: { contains: q, mode: "insensitive" } },
              { university: { contains: q, mode: "insensitive" } },
              { course: { contains: q, mode: "insensitive" } },
              { skills: { has: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // Build a map of otherUserId -> "pending" | "connected" for every
  // connection row involving the viewer, in either direction.
  const statusByOtherUserId = new Map<string, "pending" | "connected">();

  if (viewer) {
    const connections = await prisma.connection.findMany({
      where: { OR: [{ requesterId: viewer.id }, { recipientId: viewer.id }] },
      select: { requesterId: true, recipientId: true, status: true },
    });

    for (const c of connections) {
      const otherId = c.requesterId === viewer.id ? c.recipientId : c.requesterId;
      // If somehow both a pending and an accepted row exist for the same
      // pair, prefer "connected" — it's the more final/accurate state.
      if (c.status === "accepted") {
        statusByOtherUserId.set(otherId, "connected");
      } else if (c.status === "pending" && statusByOtherUserId.get(otherId) !== "connected") {
        statusByOtherUserId.set(otherId, "pending");
      }
    }
  }

  return NextResponse.json(
    users.map((u) => ({
      ...toStudent(u),
      connectionStatus: statusByOtherUserId.get(u.id) ?? "none",
    }))
  );
}