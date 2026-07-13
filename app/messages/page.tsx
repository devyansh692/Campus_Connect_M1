"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Send, ArrowLeft, Circle } from "lucide-react";
import Avatar from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { useSocket } from "@/lib/socketClient";
import { ConversationSummary, ChatMessage } from "@/lib/types";

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-ink-soft">Loading messages…</div>}>
      <MessagesContent />
    </Suspense>
  );
}

function MessagesContent() {
  const { data: session } = useSession();
  const { socket, connected, error: socketError } = useSocket();
  const searchParams = useSearchParams();
  const targetConversationId = searchParams.get("conversationId");

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState("");
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({}); // conversationId -> name currently typing

  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(null);
  activeIdRef.current = activeId;

  const activeConvo = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  // --- Load conversation list ---
  useEffect(() => {
    fetch("/api/conversations")
      .then(async (r) => {
        if (!r.ok) {
          const err = await r.json().catch(() => ({}));
          throw new Error(err.error ?? `Request failed (${r.status})`);
        }
        return r.json();
      })
      .then((data) => {
        setConversations(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error("Failed to load conversations", err);
        setConversations([]);
      })
      .finally(() => setLoadingConvos(false));
  }, []);

  // --- Socket event wiring (registered once) ---
  useEffect(() => {
    if (!socket) return;

    const onMessageNew = (msg: ChatMessage) => {
      // Update the conversation list preview regardless of which chat is open
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === msg.conversationId
              ? {
                  ...c,
                  lastMessagePreview: msg.content,
                  lastMessageAt: msg.createdAt,
                  unreadCount: msg.conversationId === activeIdRef.current ? 0 : c.unreadCount + 1,
                }
              : c
          )
          .sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""))
      );

      if (msg.conversationId !== activeIdRef.current) return;

      setMessages((prev) => {
        // Reconcile with our own optimistic message if this is the echo of it
        const optimisticIdx = msg.clientId ? prev.findIndex((m) => m.clientId === msg.clientId) : -1;
        if (optimisticIdx !== -1) {
          const next = [...prev];
          next[optimisticIdx] = msg;
          return next;
        }
        return [...prev, msg];
      });
    };

    const onConversationBump = (payload: { conversationId: string; preview: string; createdAt: string }) => {
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === payload.conversationId
              ? {
                  ...c,
                  lastMessagePreview: payload.preview,
                  lastMessageAt: payload.createdAt,
                  unreadCount: payload.conversationId === activeIdRef.current ? 0 : c.unreadCount + 1,
                }
              : c
          )
          .sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""))
      );
    };

    const onPresence = ({ userId, online }: { userId: string; online: boolean }) => {
      setOnlineIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(userId);
        else next.delete(userId);
        return next;
      });
    };

    const onTyping = ({
      conversationId,
      userName,
      typing,
    }: {
      conversationId: string;
      userName: string;
      typing: boolean;
    }) => {
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (typing) next[conversationId] = userName;
        else delete next[conversationId];
        return next;
      });
    };

    socket.on("message:new", onMessageNew);
    socket.on("conversation:bump", onConversationBump);
    socket.on("presence:update", onPresence);
    socket.on("typing:update", onTyping);

    return () => {
      socket.off("message:new", onMessageNew);
      socket.off("conversation:bump", onConversationBump);
      socket.off("presence:update", onPresence);
      socket.off("typing:update", onTyping);
    };
  }, [socket]);

  // --- Switch active conversation ---
  const openConversation = async (id: string) => {
    if (activeId && socket) socket.emit("conversation:leave", activeId);

    setActiveId(id);
    setMobileShowChat(true);
    setMessages([]);
    setLoadingMessages(true);
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)));

    socket?.emit("conversation:join", id);
    socket?.emit("message:read", id);

    try {
      const res = await fetch(`/api/messages/${id}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Request failed (${res.status})`);
      }
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load messages", err);
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  };

  // --- Auto-open a conversation passed via ?conversationId=... (e.g. from
  // the "Message" button on a StudentCard) once the list has loaded and
  // confirms that conversation actually exists for this user. ---
  useEffect(() => {
    if (!targetConversationId || loadingConvos) return;
    if (activeIdRef.current === targetConversationId) return;
    const exists = conversations.some((c) => c.id === targetConversationId);
    if (exists) openConversation(targetConversationId);
  }, [targetConversationId, loadingConvos, conversations]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typingUsers]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!activeId || !socket) return;

    socket.emit("typing:start", activeId);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => socket.emit("typing:stop", activeId), 1500);
  };

  const sendMessage = () => {
    const content = draft.trim();
    if (!content || !activeId || !socket || !session?.user) return;

    const clientId = crypto.randomUUID();
    const optimistic: ChatMessage = {
      id: clientId,
      clientId,
      conversationId: activeId,
      senderId: (session.user as any).id,
      senderName: session.user.name ?? "You",
      senderAvatar: session.user.image ?? null,
      content,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setMessages((prev) => [...prev, optimistic]);
    setDraft("");
    socket.emit("typing:stop", activeId);

    socket.emit(
      "message:send",
      { conversationId: activeId, content, clientId },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          setMessages((prev) => prev.map((m) => (m.clientId === clientId ? { ...m, pending: false, failed: true } : m)));
        }
      }
    );
  };

  const currentUserId = (session?.user as any)?.id;

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-6xl">
      {/* Conversation list */}
      <aside
        className={cn(
          "w-full shrink-0 overflow-y-auto border-r border-[color:var(--border)] sm:w-80",
          mobileShowChat && "hidden sm:block"
        )}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <h1 className="text-lg font-semibold text-ink">Messages</h1>
          <span
            className={cn(
              "flex items-center gap-1 text-xs",
              connected ? "text-success" : socketError ? "text-red-500" : "text-ink-soft"
            )}
            title={socketError ?? undefined}
          >
            <Circle
              size={7}
              className={
                connected
                  ? "fill-success text-success"
                  : socketError
                  ? "fill-red-500 text-red-500"
                  : "fill-ink-soft text-ink-soft"
              }
            />
            {connected ? "Live" : socketError ? `Connection failed: ${socketError}` : "Connecting…"}
          </span>
        </div>

        {loadingConvos && (
          <p className="px-4 py-6 text-center text-sm text-ink-soft">Loading conversations…</p>
        )}

        {!loadingConvos && conversations.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-ink-soft">
            No conversations yet — start one from someone&apos;s profile.
          </p>
        )}

        <ul>
          {conversations.map((c) => {
            const online = c.otherUserId ? onlineIds.has(c.otherUserId) : false;
            return (
              <li key={c.id}>
                <button
                  onClick={() => openConversation(c.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-3 text-left transition",
                    activeId === c.id
                      ? "bg-primary-50 dark:bg-primary/15"
                      : "hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                  )}
                >
                  <div className="relative shrink-0">
                    <Avatar src={c.avatar ?? undefined} alt={c.title} size="md" />
                    {online && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[color:var(--card)] bg-success" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-ink">{c.title}</p>
                      {c.unreadCount > 0 && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-white">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-ink-soft">
                      {typingUsers[c.id] ? (
                        <span className="italic text-primary">typing…</span>
                      ) : (
                        c.lastMessagePreview ?? "Say hello 👋"
                      )}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Chat window */}
      <section
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          !mobileShowChat && "hidden sm:flex"
        )}
      >
        {!activeConvo ? (
          <div className="flex flex-1 items-center justify-center text-sm text-ink-soft">
            Select a conversation to start chatting.
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-[color:var(--border)] px-4 py-3">
              <button
                onClick={() => setMobileShowChat(false)}
                className="rounded-full p-1.5 text-ink-soft hover:bg-black/5 dark:hover:bg-white/10 sm:hidden"
                aria-label="Back"
              >
                <ArrowLeft size={18} />
              </button>
              <Avatar src={activeConvo.avatar ?? undefined} alt={activeConvo.title} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{activeConvo.title}</p>
                <p className="text-xs text-ink-soft">
                  {activeConvo.otherUserId && onlineIds.has(activeConvo.otherUserId)
                    ? "Online"
                    : "Offline"}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {loadingMessages && (
                <p className="text-center text-sm text-ink-soft">Loading messages…</p>
              )}

              {!loadingMessages &&
                messages.map((m) => {
                  const mine = m.senderId === currentUserId;
                  return (
                    <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm",
                          mine
                            ? "rounded-br-sm bg-primary text-white"
                            : "rounded-bl-sm border border-[color:var(--border)] text-ink"
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        <p
                          className={cn(
                            "mt-1 text-[10px]",
                            mine ? "text-white/70" : "text-ink-soft"
                          )}
                        >
                          {m.failed
                            ? "Failed to send"
                            : m.pending
                            ? "Sending…"
                            : new Date(m.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                        </p>
                      </div>
                    </div>
                  );
                })}

              {typingUsers[activeConvo.id] && (
                <p className="text-xs italic text-ink-soft">{typingUsers[activeConvo.id]} is typing…</p>
              )}
            </div>

            {/* Composer */}
            <div className="flex items-center gap-2 border-t border-[color:var(--border)] px-4 py-3">
              <input
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Write a message…"
                className="h-11 flex-1 rounded-full border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
              />
              <button
                onClick={sendMessage}
                disabled={!draft.trim()}
                aria-label="Send"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-hover disabled:opacity-50"
              >
                <Send size={17} />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}