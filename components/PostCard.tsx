"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Heart,
  MessageCircle,
  Share2,
  UserPlus,
  UserMinus,
  Check,
  Clock,
  MoreHorizontal,
} from "lucide-react";
import { Post } from "@/lib/types";
import { cn, formatCount } from "@/lib/utils";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";
import CommentSection from "./CommentSection";
import { useToast } from "./ui/Toast";

export default function PostCard({ post }: { post: Post }) {
  const { data: session } = useSession();
  const [liked, setLiked] = useState(!!post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [connectionStatus, setConnectionStatus] = useState(post.author.connectionStatus ?? "none");
  const [connecting, setConnecting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();
  const isOwnPost = session?.user?.id === post.author.id;

  useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [menuOpen]);

  const toggleLike = async () => {
    setLiked((v) => !v);
    setLikes((n) => (liked ? n - 1 : n + 1));
    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLiked(data.liked);
      setLikes(data.likes);
    } catch {
      showToast("Couldn't save your like", "info");
    }
  };

  const handleConnect = async () => {
    if (connectionStatus !== "none" || connecting) return;
    setConnecting(true);
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: post.author.id }),
      });
      if (!res.ok) throw new Error();
      setConnectionStatus("pending");
      showToast(`Connection request sent to ${post.author.name.split(" ")[0]}`);
    } catch {
      showToast("Couldn't send that request", "info");
    } finally {
      setConnecting(false);
    }
  };

  const handleShare = () => {
    showToast("Post link copied to clipboard", "info");
  };

  const removeConnection = async () => {
    if (removing) return;
    setRemoving(true);
    try {
      const res = await fetch("/api/connections", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: post.author.id }),
      });
      if (!res.ok) throw new Error();
      setConnectionStatus("none");
      setMenuOpen(false);
      showToast(`Removed ${post.author.name.split(" ")[0]} as a connection`);
    } catch {
      showToast("Couldn't remove that connection", "info");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <article className="surface-card animate-fade-in rounded-xl2 p-5 shadow-softer transition-shadow duration-300 hover:shadow-soft sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <Link
          href={isOwnPost ? "/profile" : `/profile/${post.author.username}`}
          className="flex items-start gap-3"
        >
          <Avatar src={post.author.avatar} alt={post.author.name} size="md" />
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-ink">
                {post.author.name}
              </span>
              <span className="text-sm text-ink-soft">@{post.author.username}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
              <span className="stamp">{post.author.university}</span>
              <span aria-hidden>·</span>
              <span>{post.time}</span>
            </div>
          </div>
        </Link>
        <div className="relative shrink-0" ref={menuRef}>
          <button
            aria-label="More options"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-black/5 dark:hover:bg-white/10"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-9 z-20 w-52 overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] py-1 shadow-soft animate-fade-in">
              {!isOwnPost && connectionStatus === "connected" ? (
                <button
                  type="button"
                  onClick={removeConnection}
                  disabled={removing}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium text-red-500 transition hover:bg-red-500/5 disabled:opacity-60"
                >
                  <UserMinus size={14} />
                  {removing ? "Removing…" : "Remove connection"}
                </button>
              ) : (
                <p className="px-3.5 py-2.5 text-sm text-ink-soft">No actions available</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Looking for badge */}
      {post.lookingFor && (
        <Badge tone="primary" className="mt-4">
          {post.lookingFor}
        </Badge>
      )}

      {/* Title + text */}
      {post.title && (
        <h3 className="mt-3 text-[15px] font-semibold leading-snug text-ink">
          {post.title}
        </h3>
      )}
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{post.text}</p>

      {/* Image */}
      {post.image && (
        <div className="relative mt-4 aspect-[16/9] w-full overflow-hidden rounded-xl">
          <Image
            src={post.image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 640px"
            className="object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
        </div>
      )}

      {/* Tags + skills */}
      {(post.tags.length > 0 || post.skills.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {post.skills.map((s) => (
            <Badge key={s} tone="accent">
              {s}
            </Badge>
          ))}
          {post.tags.map((t) => (
            <span
              key={t}
              className="stamp rounded-full bg-black/[0.035] px-2.5 py-1 text-xs font-medium text-ink-soft dark:bg-white/[0.06]"
            >
              #{t}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="mt-5 flex items-center justify-between border-t pt-3">
        <div className="flex items-center gap-1">
          <button
            onClick={toggleLike}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-all duration-200 focus-ring",
              liked
                ? "text-red-500"
                : "text-ink-soft hover:bg-black/5 dark:hover:bg-white/10"
            )}
          >
            <Heart
              size={17}
              className={cn("transition-transform", liked && "scale-110 fill-red-500")}
            />
            <span className="tabular-nums">{formatCount(likes)}</span>
          </button>

          <button
            onClick={() => setShowComments((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-all duration-200 focus-ring",
              showComments
                ? "bg-primary-50 text-primary-700 dark:bg-primary/15 dark:text-primary-100"
                : "text-ink-soft hover:bg-black/5 dark:hover:bg-white/10"
            )}
          >
            <MessageCircle size={17} />
            <span className="tabular-nums">{formatCount(post.comments.length)}</span>
          </button>

          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-all duration-200 hover:bg-black/5 focus-ring dark:hover:bg-white/10"
          >
            <Share2 size={17} />
            <span className="tabular-nums hidden sm:inline">{formatCount(post.shares)}</span>
          </button>
        </div>

        {!isOwnPost && connectionStatus !== "connected" && (
          <button
            onClick={handleConnect}
            disabled={connectionStatus !== "none" || connecting}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-all duration-200 focus-ring disabled:cursor-default",
              connectionStatus === "pending"
                ? "bg-black/[0.04] text-ink-soft dark:bg-white/[0.06]"
                : "bg-primary text-white hover:bg-primary-600 shadow-softer hover:shadow-lift active:scale-[0.97]"
            )}
          >
            {connectionStatus === "pending" ? <Clock size={16} /> : <UserPlus size={16} />}
            {connectionStatus === "pending" ? "Requested" : "Connect"}
          </button>
        )}
      </div>

      {showComments && <CommentSection postId={post.id} comments={post.comments} />}
    </article>
  );
}