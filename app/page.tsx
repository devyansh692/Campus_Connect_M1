
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  SlidersHorizontal,
  MessageCircle,
  Users,
  MessagesSquare,
  UsersRound,
} from "lucide-react";

import { Post, ConversationSummary, Group } from "@/lib/types";
import PostCard from "@/components/PostCard";
import CreatePostModal from "@/components/CreatePostModal";
import Chip from "@/components/ui/Chip";
import Avatar from "@/components/ui/Avatar";
import { PostSkeleton } from "@/components/ui/Skeleton";
import Button from "@/components/ui/Button";

const filters = [
  "All",
  "Hackathon",
  "Capstone",
  "Robotics",
  "Content",
  "Startup",
];

export default function HomePage() {
  const router = useRouter();

  // Feed states
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(3);
  const [loadingMore, setLoadingMore] = useState(false);

  // Sidebar states
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingGroups, setLoadingGroups] = useState(true);

  // Load posts
  const loadPosts = async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/posts");

      if (res.ok) {
        const data = await res.json();
        setAllPosts(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Failed to load posts:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load conversations
  const loadConversations = async () => {
    try {
      const res = await fetch("/api/conversations");

      if (!res.ok) {
        throw new Error("Failed to load conversations");
      }

      const data = await res.json();
      setConversations(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load conversations:", error);
      setConversations([]);
    } finally {
      setLoadingConversations(false);
    }
  };

  // Load groups
  const loadGroups = async () => {
    try {
      const res = await fetch("/api/groups");

      if (!res.ok) {
        throw new Error("Failed to load groups");
      }

      const data = await res.json();
      setGroups(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load groups:", error);
      setGroups([]);
    } finally {
      setLoadingGroups(false);
    }
  };

  // Initial data loading
  useEffect(() => {
    loadPosts();
    loadConversations();
    loadGroups();
  }, []);

  // Filter posts
  const filteredPosts = useMemo(() => {
    if (activeFilter === "All") return allPosts;

    return allPosts.filter((p) =>
      p.tags.some((t) =>
        t.toLowerCase().includes(activeFilter.toLowerCase())
      )
    );
  }, [activeFilter, allPosts]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  // Load more posts
  const loadMore = () => {
    setLoadingMore(true);

    setTimeout(() => {
      setVisibleCount((c) => c + 3);
      setLoadingMore(false);
    }, 400);
  };

  // Open a conversation
  const openConversation = (conversationId: string) => {
    router.push(
      `/messages?conversationId=${encodeURIComponent(conversationId)}`
    );
  };

  // Open groups page
  const openGroups = () => {
    router.push("/groups");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">

      {/* THREE COLUMN DESKTOP LAYOUT */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)_250px] xl:gap-8">

        {/* ================================= */}
        {/* LEFT SIDEBAR - MESSAGES */}
        {/* ================================= */}

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">

            <section className="surface-card rounded-2xl border border-line p-4 shadow-softer">

              {/* Header */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <MessageCircle size={17} />
                  </div>

                  <h2 className="font-semibold text-ink">
                    Messages
                  </h2>
                </div>

                <button
                  onClick={() => router.push("/messages")}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  See all
                </button>
              </div>

              {/* Loading */}
              {loadingConversations && (
                <div className="space-y-4 py-3">
                  {[1, 2, 3].map((item) => (
                    <div key={item} className="flex items-center gap-3">
                      <div className="h-10 w-10 animate-pulse rounded-full bg-surface-subtle" />

                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-3/4 animate-pulse rounded bg-surface-subtle" />
                        <div className="h-2 w-full animate-pulse rounded bg-surface-subtle" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!loadingConversations && conversations.length === 0 && (
                <div className="flex flex-col items-center py-6 text-center">
                  <MessagesSquare
                    size={28}
                    className="mb-3 text-ink-soft"
                  />

                  <p className="text-sm font-medium text-ink">
                    No conversations yet
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    Start chatting with students and find your next collaborator.
                  </p>
                </div>
              )}

              {/* Conversation list */}
              {!loadingConversations && conversations.length > 0 && (
                <div className="space-y-1">

                  {conversations.slice(0, 6).map((conversation) => (
                    <button
                      key={conversation.id}
                      onClick={() => openConversation(conversation.id)}
                      className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                    >
                      <div className="shrink-0">
                        <Avatar
                          src={conversation.avatar ?? ""}
                          alt={conversation.title}
                          size="md"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="truncate text-sm font-medium text-ink">
                            {conversation.title}
                          </p>

                          {conversation.unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
                              {conversation.unreadCount}
                            </span>
                          )}
                        </div>

                        <p className="truncate text-xs text-ink-soft">
                          {conversation.lastMessagePreview ?? "Say hello 👋"}
                        </p>
                      </div>
                    </button>
                  ))}

                </div>
              )}

              {/* Footer */}
              {!loadingConversations && conversations.length > 6 && (
                <button
                  onClick={() => router.push("/messages")}
                  className="mt-3 w-full border-t border-line pt-3 text-center text-xs font-medium text-primary hover:underline"
                >
                  View all conversations
                </button>
              )}

            </section>

            {/* Campus Connect info */}
            <section className="surface-card rounded-2xl border border-line p-4 shadow-softer">
              <div className="flex items-center gap-2">
                <Users size={17} className="text-primary" />

                <h3 className="text-sm font-semibold text-ink">
                  Campus Connect
                </h3>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                Meet students, share ideas, and build something together.
              </p>
            </section>

          </div>
        </aside>

        {/* ================================= */}
        {/* CENTER - CAMPUS FEED */}
        {/* ================================= */}

        <main className="min-w-0">

          {/* Intro strip */}
          <section className="aurora surface-card mb-8 rounded-xl3 p-6 shadow-softer sm:p-8">

            <p className="stamp text-xs font-semibold uppercase tracking-widest text-primary">
              Campus Feed
            </p>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Find your next teammate, club, or collaborator.
            </h1>

            <p className="mt-2 max-w-md text-sm text-ink-soft">
              Real requests from real students across campuses — post what you need,
              or offer what you know.
            </p>

            <div className="mt-5 hidden sm:block">
              <Button onClick={() => setCreateOpen(true)}>
                <Plus size={16} /> Create post
              </Button>
            </div>

          </section>

          {/* Filters */}
          <div
            id="feed"
            className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 scroll-pl-1"
          >
            <span className="flex shrink-0 items-center gap-1 text-ink-soft">
              <SlidersHorizontal size={14} />
            </span>

            {filters.map((f) => (
              <Chip
                key={f}
                selected={activeFilter === f}
                onClick={() => {
                  setActiveFilter(f);
                  setVisibleCount(3);
                }}
              >
                {f}
              </Chip>
            ))}
          </div>

          {/* Feed posts */}
          {loading ? (
            <div className="space-y-5">
              <PostSkeleton />
              <PostSkeleton />
            </div>
          ) : (
            <div className="space-y-5">
              {visiblePosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}

              {loadingMore && <PostSkeleton />}
            </div>
          )}

          {/* All caught up */}
          {!loading && !hasMore && visiblePosts.length > 0 && (
            <p className="mt-8 text-center text-sm text-ink-soft">
              You&apos;re all caught up — that&apos;s every post in this category.
            </p>
          )}

          {/* Load more */}
          {hasMore && !loading && (
            <div className="mt-8 flex justify-center">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading…" : "Load more posts"}
              </Button>
            </div>
          )}

          {/* No posts */}
          {!loading && visiblePosts.length === 0 && (
            <div className="mt-16 flex flex-col items-center text-center">
              <p className="text-sm font-medium text-ink">
                No posts match this filter yet
              </p>

              <p className="mt-1 text-sm text-ink-soft">
                Be the first to post in this category.
              </p>

              <Button
                className="mt-4"
                onClick={() => setCreateOpen(true)}
              >
                <Plus size={16} /> Create post
              </Button>
            </div>
          )}

        </main>

        {/* ================================= */}
        {/* RIGHT SIDEBAR - GROUPS */}
        {/* ================================= */}

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">

            <section className="surface-card rounded-2xl border border-line p-4 shadow-softer">

              {/* Header */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <UsersRound size={17} />
                  </div>

                  <h2 className="font-semibold text-ink">
                    Groups
                  </h2>
                </div>

                <button
                  onClick={openGroups}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  See all
                </button>
              </div>

              {/* Loading */}
              {loadingGroups && (
                <div className="space-y-3 py-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="space-y-2 rounded-xl border border-line p-3"
                    >
                      <div className="h-3 w-3/4 animate-pulse rounded bg-surface-subtle" />
                      <div className="h-2 w-1/2 animate-pulse rounded bg-surface-subtle" />
                    </div>
                  ))}
                </div>
              )}

              {/* Empty state */}
              {!loadingGroups && groups.length === 0 && (
                <div className="flex flex-col items-center py-6 text-center">
                  <Users
                    size={28}
                    className="mb-3 text-ink-soft"
                  />

                  <p className="text-sm font-medium text-ink">
                    No groups yet
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    Create a community and invite other students.
                  </p>
                </div>
              )}

              {/* Group list */}
              {!loadingGroups && groups.length > 0 && (
                <div className="space-y-2">
                  {groups.slice(0, 5).map((group) => (
                    <button
                      key={group.id}
                      onClick={openGroups}
                      className="w-full rounded-xl border border-line p-3 text-left transition hover:border-primary/40 hover:bg-black/[0.02] dark:hover:bg-white/[0.04]"
                    >
                      <p className="truncate text-sm font-semibold text-ink">
                        {group.name}
                      </p>

                      <p className="mt-1 truncate text-xs text-ink-soft">
                        {group.category || "General"}
                      </p>

                      {group.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-ink-soft">
                          {group.description}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Footer */}
              <button
                onClick={openGroups}
                className="mt-4 w-full rounded-xl border border-primary/30 py-2.5 text-xs font-semibold text-primary transition hover:bg-primary/5"
              >
                Explore all groups →
              </button>

            </section>

            {/* Community info */}
            <section className="surface-card rounded-2xl border border-line p-4 shadow-softer">
              <div className="flex items-center gap-2">
                <UsersRound size={17} className="text-primary" />

                <h3 className="text-sm font-semibold text-ink">
                  Build together
                </h3>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                Find people who share your interests and turn your ideas into projects.
              </p>
            </section>

          </div>
        </aside>

      </div>

      {/* ================================= */}
      {/* MOBILE FLOATING CREATE BUTTON */}
      {/* ================================= */}

      <button
        onClick={() => setCreateOpen(true)}
        aria-label="Create post"
        className="fixed bottom-6 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lift transition-transform hover:scale-105 active:scale-95 sm:hidden"
      >
        <Plus size={24} />
      </button>

      {/* Create post modal */}
      <CreatePostModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadPosts}
      />

    </div>
  );
}
