"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, SlidersHorizontal } from "lucide-react";
import { Post } from "@/lib/types";
import PostCard from "@/components/PostCard";
import CreatePostModal from "@/components/CreatePostModal";
import Chip from "@/components/ui/Chip";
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
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(3);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/posts");
      if (res.ok) setAllPosts(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const filteredPosts = useMemo(() => {
    if (activeFilter === "All") return allPosts;
    return allPosts.filter((p) =>
      p.tags.some((t) => t.toLowerCase().includes(activeFilter.toLowerCase()))
    );
  }, [activeFilter, allPosts]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  const loadMore = () => {
    setLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((c) => c + 3);
      setLoadingMore(false);
    }, 400);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-8 sm:px-6 lg:px-8">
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
      <div id="feed" className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 scroll-pl-1">
        <span className="flex shrink-0 items-center gap-1 text-ink-soft">
          <SlidersHorizontal size={14} />
        </span>
        {filters.map((f) => (
          <Chip key={f} selected={activeFilter === f} onClick={() => { setActiveFilter(f); setVisibleCount(3); }}>
            {f}
          </Chip>
        ))}
      </div>

      {/* Feed */}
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

      {!loading && !hasMore && visiblePosts.length > 0 && (
        <p className="mt-8 text-center text-sm text-ink-soft">
          You&apos;re all caught up — that&apos;s every post in this category.
        </p>
      )}

      {hasMore && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more posts"}
          </Button>
        </div>
      )}

      {!loading && visiblePosts.length === 0 && (
        <div className="mt-16 flex flex-col items-center text-center">
          <p className="text-sm font-medium text-ink">No posts match this filter yet</p>
          <p className="mt-1 text-sm text-ink-soft">Be the first to post in this category.</p>
          <Button className="mt-4" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Create post
          </Button>
        </div>
      )}

      {/* Floating create button — mobile */}
      <button
        onClick={() => setCreateOpen(true)}
        aria-label="Create post"
        className="fixed bottom-6 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lift transition-transform hover:scale-105 active:scale-95 sm:hidden"
      >
        <Plus size={24} />
      </button>

      <CreatePostModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadPosts}
      />
    </div>
  );
}
