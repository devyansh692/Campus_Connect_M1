"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MapPin, GraduationCap, UserPlus, Check, Clock, MessageSquare, Loader2 } from "lucide-react";
import { Student, Post } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import PostCard from "@/components/PostCard";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

type PublicProfile = Student & {
  isOwnProfile: boolean;
  stats: { posts: number; groups: number; connections: number };
};

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [messaging, setMessaging] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);

    fetch(`/api/profile/${params.username}`)
      .then(async (r) => {
        if (r.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data: PublicProfile | null) => {
        if (!data) return;

        // If this is actually your own profile, send them to the full
        // editable profile page instead of this read-only view.
        if (data.isOwnProfile) {
          router.replace("/profile");
          return;
        }

        setProfile(data);
        fetch(`/api/posts?authorId=${data.id}`)
          .then((r) => (r.ok ? r.json() : []))
          .then(setPosts)
          .catch(() => setPosts([]));
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [params.username, router]);

  const sendConnectionRequest = async () => {
    if (!profile || profile.connectionStatus !== "none" || connecting) return;
    setConnecting(true);
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: profile.id }),
      });
      if (!res.ok) throw new Error();
      setProfile((p) => (p ? { ...p, connectionStatus: "pending" } : p));
      showToast(`Connection request sent to ${profile.name.split(" ")[0]}`);
    } catch {
      showToast("Couldn't send that request", "info");
    } finally {
      setConnecting(false);
    }
  };

  const startConversation = async () => {
    if (!profile || messaging) return;
    setMessaging(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: profile.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/messages?conversationId=${data.id}`);
    } catch {
      showToast("Couldn't start that conversation", "info");
      setMessaging(false);
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-sm text-ink-soft">Loading profile…</div>;
  }

  if (notFound || !profile) {
    return (
      <div className="py-24 text-center">
        <p className="text-sm font-medium text-ink">This profile doesn&apos;t exist.</p>
        <p className="mt-1 text-sm text-ink-soft">The username may be misspelled or the account was deleted.</p>
      </div>
    );
  }

  return (
    <div className="pb-20">
      <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-center sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col items-center sm:flex-row sm:items-end sm:gap-4">
            <Avatar
              src={profile.avatar}
              alt={profile.name}
              size="xl"
              ring
              className="h-28 w-28 shadow-soft sm:h-32 sm:w-32"
            />
            <div className="mt-3 text-center sm:mt-0 sm:pb-1 sm:text-left">
              <h1 className="text-xl font-semibold text-ink">{profile.name}</h1>
              <p className="text-sm text-ink-soft">@{profile.username}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 sm:mt-0">
            <button
              onClick={sendConnectionRequest}
              disabled={profile.connectionStatus !== "none" || connecting}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 disabled:cursor-default",
                profile.connectionStatus === "connected"
                  ? "bg-success/10 text-success"
                  : profile.connectionStatus === "pending"
                  ? "bg-black/[0.04] text-ink-soft dark:bg-white/[0.06]"
                  : "bg-primary text-white hover:bg-primary-600 shadow-softer"
              )}
            >
              {connecting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : profile.connectionStatus === "connected" ? (
                <Check size={14} />
              ) : profile.connectionStatus === "pending" ? (
                <Clock size={14} />
              ) : (
                <UserPlus size={14} />
              )}
              {profile.connectionStatus === "connected"
                ? "Connected"
                : profile.connectionStatus === "pending"
                ? "Requested"
                : "Connect"}
            </button>

            <button
              onClick={startConversation}
              disabled={messaging}
              aria-label="Message"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--border)] text-ink-soft transition hover:bg-black/5 disabled:opacity-60 dark:hover:bg-white/10"
            >
              {messaging ? <Loader2 size={16} className="animate-spin" /> : <MessageSquare size={16} />}
            </button>
          </div>
        </div>

        {/* Course / University */}
        <div className="mt-5 flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-ink-soft sm:justify-start">
            <span className="flex items-center gap-1">
              <GraduationCap size={13} /> {profile.course} · {profile.year}
            </span>
            <span className="flex items-center gap-1">
              <MapPin size={13} /> {profile.university}
            </span>
          </div>
        </div>

        {/* Bio */}
        <div className="mt-4 text-center sm:text-left">
          <p className="mx-auto max-w-xl text-sm text-ink-soft sm:mx-0">
            {profile.bio || "No bio yet."}
          </p>
        </div>

        {/* Skills */}
        <div className="mt-4 flex flex-wrap justify-center gap-1.5 sm:justify-start">
          {profile.skills.map((s) => (
            <span key={s} className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
              {s}
            </span>
          ))}
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl2 border border-[color:var(--border)] p-4 sm:max-w-sm">
          {[
            { label: "Posts", value: profile.stats.posts },
            { label: "Connections", value: profile.stats.connections },
            { label: "Groups", value: profile.stats.groups },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-lg font-semibold text-ink">{s.value}</p>
              <p className="text-xs text-ink-soft">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Posts */}
        <div className="mx-auto mt-8 max-w-2xl space-y-5">
          {posts.map((p) => (
            <PostCard
              key={p.id}
              post={{ ...p, author: { ...p.author, connectionStatus: profile.connectionStatus } }}
            />
          ))}
          {posts.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-soft">
              {profile.name.split(" ")[0]} hasn&apos;t posted anything yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}