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

  return NextResponse.json(users.map((u) => toStudent(u)));
}
