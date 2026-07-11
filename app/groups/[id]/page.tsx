"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { notFound, useParams } from "next/navigation";
import { Users, Pin, Calendar, UserPlus, Check, Share2, Plus } from "lucide-react";
import { Group, Post, Student } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import PostCard from "@/components/PostCard";
import CreatePostModal from "@/components/CreatePostModal";
import { cn, formatCount } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const tabs = ["Posts", "Members", "Discussions", "Events"] as const;
type Tab = (typeof tabs)[number];

export default function GroupDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [group, setGroup] = useState<(Group & { membersList: Student[] }) | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [joined, setJoined] = useState(false);
  const [tab, setTab] = useState<Tab>("Posts");
  const [createOpen, setCreateOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadGroup = async () => {
    const res = await fetch(`/api/groups/${params.id}`);
    if (res.status === 404) {
      setNotFoundState(true);
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setGroup(data);
      setJoined(!!data.joined);
    }
  };

  const loadPosts = async () => {
    const res = await fetch(`/api/posts?groupId=${params.id}`);
    if (res.ok) setPosts(await res.json());
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([loadGroup(), loadPosts()]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  if (notFoundState) return notFound();
  if (loading || !group) {
    return <div className="py-24 text-center text-sm text-ink-soft">Loading group…</div>;
  }

  const toggleJoin = async () => {
    const prevJoined = joined;
    setJoined(!prevJoined);
    try {
      const res = await fetch(`/api/groups/${group.id}/join`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setJoined(data.joined);
      showToast(data.joined ? `Joined ${group.name}` : `Left ${group.name}`, data.joined ? "success" : "info");
    } catch {
      setJoined(prevJoined);
      showToast("Couldn't update your membership", "info");
    }
  };

  return (
    <div className="pb-20">
      <div className="relative h-48 w-full sm:h-64">
        <Image src={group.cover} alt={group.name} fill className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-5xl items-end justify-between px-4 pb-5 sm:px-6 lg:px-8">
          <div>
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink">
              {group.category}
            </span>
            <h1 className="mt-2 text-2xl font-semibold text-white drop-shadow-sm">
              {group.name}
            </h1>
            <p className="mt-1 flex items-center gap-1 text-sm text-white/90">
              <Users size={13} /> {formatCount(group.members)} members
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-sm text-ink-soft">{group.description}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => showToast("Invite link copied", "info")}>
              <Share2 size={15} /> Invite
            </Button>
            <Button
              onClick={toggleJoin}
              className={cn(joined && "bg-success/10 !text-success hover:bg-success/15")}
            >
              {joined ? <Check size={15} /> : <UserPlus size={15} />}
              {joined ? "Joined" : "Join Group"}
            </Button>
          </div>
        </div>

        {group.pinned && (
          <div className="mt-5 flex items-start gap-3 rounded-xl2 border border-primary/20 bg-primary-50/60 p-4 dark:bg-primary/10">
            <Pin size={16} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <p className="text-xs font-semibold text-primary-700 dark:text-primary-100">
                Pinned announcement
              </p>
              <p className="mt-0.5 text-sm text-ink">{group.pinned}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-1 overflow-x-auto border-b">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition",
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-ink-soft hover:text-ink"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === "Posts" && (
            <div className="mx-auto max-w-2xl space-y-5">
              <Button variant="outline" className="w-full justify-center" onClick={() => setCreateOpen(true)}>
                <Plus size={15} /> New post in {group.name}
              </Button>
              {posts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
              {posts.length === 0 && (
                <p className="py-10 text-center text-sm text-ink-soft">
                  No posts in this group yet — be the first to share something.
                </p>
              )}
            </div>
          )}

          {tab === "Members" && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {group.membersList.map((m) => (
                <div
                  key={m.id}
                  className="surface-card flex flex-col items-center rounded-xl2 p-4 text-center shadow-softer"
                >
                  <Avatar src={m.avatar} alt={m.name} size="lg" />
                  <p className="mt-2 text-sm font-medium text-ink">{m.name}</p>
                  <p className="text-xs text-ink-soft">@{m.username}</p>
                </div>
              ))}
              {group.membersList.length === 0 && (
                <p className="col-span-full py-10 text-center text-sm text-ink-soft">
                  No members yet.
                </p>
              )}
            </div>
          )}

          {tab === "Discussions" && (
            <div className="flex flex-col items-center py-16 text-center">
              <p className="text-sm font-medium text-ink">No discussions yet</p>
              <p className="mt-1 text-sm text-ink-soft">Start a thread to get the conversation going.</p>
            </div>
          )}

          {tab === "Events" && (
            <div className="flex flex-col items-center py-16 text-center">
              <Calendar size={22} className="mb-2 text-ink-soft" />
              <p className="text-sm font-medium text-ink">No upcoming events</p>
              <p className="mt-1 text-sm text-ink-soft">
                Events organized by this group will show up here.
              </p>
            </div>
          )}
        </div>
      </div>

      <CreatePostModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        groupId={group.id}
        onCreated={loadPosts}
      />
    </div>
  );
}
