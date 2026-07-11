import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Returns the full DB user for the currently authenticated session, or null. */
export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}

/** Like getCurrentUser but throws a 401-style error if not signed in. Use in API routes. */
export async function requireCurrentUser() {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error("Unauthorized");
    // @ts-expect-error attach status for route handlers to read
    err.status = 401;
    throw err;
  }
  return user;
}
