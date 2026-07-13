import type { Server as HttpServer } from "http";
import { Server as IOServer, Socket } from "socket.io";
import { decode } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";

let io: IOServer | null = null;

// userId -> count of active socket connections (a user can have multiple
// tabs/devices open; we only broadcast "went offline" once the count hits 0)
const onlineCounts = new Map<string, number>();

type AuthedSocket = Socket & { userId?: string; userName?: string };

export function getIO(): IOServer {
  if (!io) throw new Error("Socket.IO server has not been initialized yet.");
  return io;
}

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  header.split(";").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  });
  return out;
}

// Different NextAuth/Auth.js versions default to different cookie name
// prefixes ("next-auth." for v4, "authjs." for v5) and each has a
// "__Secure-" prefixed variant over HTTPS. Check all of them so this works
// regardless of which one your app is currently issuing.
const SESSION_COOKIE_NAMES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
];

/**
 * Resolves the signed-in user from the request's cookies, supporting BOTH
 * NextAuth session strategies:
 *  - "jwt": the cookie's value is itself an encrypted JWT — decode() reads
 *    it directly, no fake request object needed.
 *  - "database": the cookie's value is an opaque session id that has to be
 *    looked up in the Session table.
 * Tries JWT decode first (cheap, no DB hit); falls back to a DB lookup so
 * this works regardless of which strategy your authOptions actually use.
 */
async function getUserFromCookieHeader(
  cookieHeader: string
): Promise<{ id: string; name: string } | null> {
  const cookies = parseCookies(cookieHeader);

  for (const cookieName of SESSION_COOKIE_NAMES) {
    const raw = cookies[cookieName];
    if (!raw) continue;

    // --- Attempt 1: JWT strategy — decode this cookie's value directly ---
    try {
      const token = await decode({ token: raw, secret: process.env.NEXTAUTH_SECRET! });
      if (token?.sub) {
        return { id: token.sub as string, name: (token.name as string) ?? "Someone" };
      }
      console.log(`[socket] decode("${cookieName}") succeeded but token had no sub`);
    } catch (err: any) {
      console.log(`[socket] decode("${cookieName}") failed:`, err?.message ?? err);
    }

    // --- Attempt 2: database strategy — treat this cookie's value as an opaque session id ---
    const session = await prisma.session.findUnique({
      where: { sessionToken: raw },
      include: { user: { select: { id: true, name: true } } },
    });

    if (session) {
      if (session.expires > new Date()) {
        return { id: session.user.id, name: session.user.name ?? "Someone" };
      }
      console.log(`[socket] DB session found for "${cookieName}" but it's expired`);
    }
  }

  return null;
}

export function initSocketServer(httpServer: HttpServer) {
  if (io) return io; // avoid double-init on hot reload

  io = new IOServer(httpServer, {
    cors: {
      origin: process.env.NEXTAUTH_URL || true, // `true` reflects the request's own origin — required for credentials:true to work at all
      credentials: true,
    },
  });

  // --- Auth middleware: read the NextAuth session cookie, either strategy ---
  io.use(async (socket: AuthedSocket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie ?? "";

      // TEMP DEBUG — remove once this is working.
      const parsed = parseCookies(cookieHeader);
      const presentSessionCookies = SESSION_COOKIE_NAMES.filter((n) => n in parsed);
      console.log(
        "[socket] session cookie(s) present:",
        presentSessionCookies.length ? presentSessionCookies : "(none of the known names)"
      );

      const user = await getUserFromCookieHeader(cookieHeader);

      if (!user) {
        console.warn("[socket] rejected connection — no valid session found");
        return next(new Error("Unauthorized"));
      }

      socket.userId = user.id;
      socket.userName = user.name;
      next();
    } catch (err) {
      console.error("[socket] auth middleware threw", err);
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket: AuthedSocket) => {
    const userId = socket.userId!;

    // Personal room — used to notify this user across all their devices
    // (e.g. "you have a new conversation") regardless of which chat is open.
    socket.join(`user:${userId}`);

    // Mark the user online (only broadcast on the 0 -> 1 transition)
    const prevCount = onlineCounts.get(userId) ?? 0;
    onlineCounts.set(userId, prevCount + 1);
    if (prevCount === 0) {
      const contactIds = await getContactIds(userId);
      contactIds.forEach((id) => io!.to(`user:${id}`).emit("presence:update", { userId, online: true }));
    }

    // --- Join a conversation room (called when the user opens a chat) ---
    socket.on("conversation:join", async (conversationId: string) => {
      const member = await prisma.conversationParticipant.findFirst({
        where: { conversationId, userId },
        select: { id: true },
      });
      if (!member) return; // not a participant — silently ignore
      socket.join(`conversation:${conversationId}`);
    });

    socket.on("conversation:leave", (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // --- Send a message ---
    socket.on(
      "message:send",
      async (
        payload: { conversationId: string; content: string; clientId: string },
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        try {
          const { conversationId, content, clientId } = payload;
          if (!content?.trim()) return ack?.({ ok: false, error: "Empty message" });

          const member = await prisma.conversationParticipant.findFirst({
            where: { conversationId, userId },
          });
          if (!member) return ack?.({ ok: false, error: "Not a participant" });

          const message = await prisma.message.create({
            data: { conversationId, senderId: userId, content: content.trim() },
            include: { sender: { select: { id: true, name: true, image: true } } },
          });

          await prisma.conversation.update({
            where: { id: conversationId },
            data: { lastMessageAt: message.createdAt },
          });

          const outgoing = {
            id: message.id,
            clientId, // lets the sender reconcile their optimistic message
            conversationId,
            senderId: message.senderId,
            senderName: message.sender.name,
            senderAvatar: message.sender.image,
            content: message.content,
            createdAt: message.createdAt.toISOString(),
          };

          io!.to(`conversation:${conversationId}`).emit("message:new", outgoing);

          // Also nudge anyone who's a participant but doesn't have the chat
          // open, so their conversation list can update / show unread badge.
          const participants = await prisma.conversationParticipant.findMany({
            where: { conversationId },
            select: { userId: true },
          });
          participants
            .filter((p) => p.userId !== userId)
            .forEach((p) =>
              io!.to(`user:${p.userId}`).emit("conversation:bump", {
                conversationId,
                preview: message.content,
                createdAt: message.createdAt.toISOString(),
              })
            );

          ack?.({ ok: true });
        } catch (err) {
          console.error("message:send failed", err);
          ack?.({ ok: false, error: "Failed to send message" });
        }
      }
    );

    // --- Typing indicator ---
    socket.on("typing:start", (conversationId: string) => {
      socket.to(`conversation:${conversationId}`).emit("typing:update", {
        conversationId,
        userId,
        userName: socket.userName,
        typing: true,
      });
    });

    socket.on("typing:stop", (conversationId: string) => {
      socket.to(`conversation:${conversationId}`).emit("typing:update", {
        conversationId,
        userId,
        userName: socket.userName,
        typing: false,
      });
    });

    // --- Read receipts ---
    socket.on("message:read", async (conversationId: string) => {
      await prisma.conversationParticipant.updateMany({
        where: { conversationId, userId },
        data: { lastReadAt: new Date() },
      });
      socket.to(`conversation:${conversationId}`).emit("message:read", { conversationId, userId });

      // Let this same user's other tabs/devices (e.g. the Navbar unread
      // badge) know this conversation was just read, so they can refresh.
      io!.to(`user:${userId}`).emit("conversation:read", { conversationId });
    });

    socket.on("disconnect", async () => {
      const count = (onlineCounts.get(userId) ?? 1) - 1;
      if (count <= 0) {
        onlineCounts.delete(userId);
        const contactIds = await getContactIds(userId);
        contactIds.forEach((id) => io!.to(`user:${id}`).emit("presence:update", { userId, online: false }));
      } else {
        onlineCounts.set(userId, count);
      }
    });
  });

  return io;
}

// Everyone who shares at least one conversation with this user — used to
// scope presence broadcasts instead of blasting them to every connected client.
async function getContactIds(userId: string): Promise<string[]> {
  const rows = await prisma.conversationParticipant.findMany({
    where: { conversation: { participants: { some: { userId } } } },
    select: { userId: true },
  });
  return Array.from(new Set(rows.map((r) => r.userId))).filter((id) => id !== userId);
}