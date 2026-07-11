import type { User, Post, Comment, PostLike, CommentReaction, Group, GroupMember } from "@prisma/client";

export function toStudent(u: User, mutualConnections = 0) {
  return {
    id: u.id,
    name: u.name ?? "Unnamed student",
    username: u.username ?? u.id.slice(0, 8),
    university: u.university ?? "",
    course: u.course ?? "",
    year: u.year ?? "",
    avatar: u.image ?? `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name ?? u.id)}`,
    skills: u.skills ?? [],
    interests: u.interests ?? [],
    mutualConnections,
    bio: u.bio ?? undefined,
  };
}

type CommentWithRelations = Comment & {
  author: User;
  reactions: CommentReaction[];
  replies?: CommentWithRelations[];
};

export function toComment(
  c: CommentWithRelations,
  viewerId?: string
): any {
  const likes = c.reactions.filter((r) => r.type === "like").length;
  const dislikes = c.reactions.filter((r) => r.type === "dislike").length;
  return {
    id: c.id,
    author: toStudent(c.author),
    text: c.text,
    time: timeAgo(c.createdAt),
    likes,
    dislikes,
    likedByMe: viewerId ? c.reactions.some((r) => r.userId === viewerId && r.type === "like") : false,
    dislikedByMe: viewerId ? c.reactions.some((r) => r.userId === viewerId && r.type === "dislike") : false,
    replies: (c.replies ?? []).map((r) => toComment(r, viewerId)),
  };
}

type PostWithRelations = Post & {
  author: User;
  comments: CommentWithRelations[];
  likes: PostLike[];
};

export function toPost(p: PostWithRelations, viewerId?: string) {
  return {
    id: p.id,
    author: toStudent(p.author),
    time: timeAgo(p.createdAt),
    title: p.title ?? undefined,
    text: p.text,
    image: p.image ?? undefined,
    tags: p.tags,
    skills: p.skills,
    lookingFor: p.lookingFor ?? undefined,
    likes: p.likes.length,
    liked: viewerId ? p.likes.some((l) => l.userId === viewerId) : false,
    shares: p.shares,
    comments: p.comments.filter((c) => !c.parentId).map((c) => toComment(c, viewerId)),
  };
}

type GroupWithRelations = Group & { members: GroupMember[] };

export function toGroup(g: GroupWithRelations, viewerId?: string) {
  return {
    id: g.id,
    name: g.name,
    category: g.category,
    cover: g.cover ?? "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1200&auto=format&fit=crop",
    members: g.members.length,
    description: g.description,
    joined: viewerId ? g.members.some((m) => m.userId === viewerId) : false,
    pinned: g.pinned ?? undefined,
  };
}

export function timeAgo(date: Date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
