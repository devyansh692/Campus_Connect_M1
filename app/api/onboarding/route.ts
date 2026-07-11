import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const user = await requireCurrentUser();
    const { username, university, course, year, interests, skills, image } = await req.json();

    if (!username || username.length < 3) {
      return NextResponse.json({ error: "Username must be at least 3 characters" }, { status: 400 });
    }

    const taken = await prisma.user.findFirst({
      where: { username, NOT: { id: user.id } },
    });
    if (taken) {
      return NextResponse.json({ error: "That username is already taken" }, { status: 409 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        username,
        university: university || null,
        course: course || null,
        year: year || null,
        interests: Array.isArray(interests) ? interests : [],
        skills: Array.isArray(skills) ? skills : [],
        ...(image ? { image } : {}),
        onboardingComplete: true,
      },
    });

    return NextResponse.json({ ok: true, username: updated.username });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed to complete onboarding" }, { status: e.status ?? 500 });
  }
}
