import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function GET(req: NextRequest) {
  const username = req.nextUrl.searchParams.get("username")?.trim().toLowerCase();
  if (!username || username.length < 3) {
    return NextResponse.json({ status: "idle" });
  }

  const viewer = await getCurrentUser();
  const existing = await prisma.user.findFirst({
    where: { username, ...(viewer ? { NOT: { id: viewer.id } } : {}) },
  });

  return NextResponse.json({ status: existing ? "taken" : "available" });
}
