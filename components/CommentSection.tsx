"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { ThumbsUp, ThumbsDown, CornerDownRight, Send } from "lucide-react";
import { Comment } from "@/lib/types";
import { cn } from "@/lib/utils";
import Avatar from "./ui/Avatar";
import { useToast } from "./ui/Toast";

function CommentRow({
  comment,
  postId,
  depth = 0,
  onReplyPosted,
}: {
  comment: Comment;
  postId: string;
  depth?: number;
  onReplyPosted: (parentId: string, reply: Comment) => void;
}) {
  const { showToast } = useToast();
  const [liked, setLiked] = useState(!!comment.likedByMe);
  const [disliked, setDisliked] = useState(!!comment.dislikedByMe);
  const [likes, setLikes] = useState(comment.likes);
  const [dislikes, setDislikes] = useState(comment.dislikes);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const react = async (type: "like" | "dislike") => {
    // optimistic update
    if (type === "like") {
      setLiked((v) => !v);
      setLikes((n) => (liked ? n - 1 : n + 1));
      if (!liked && disliked) {
        setDisliked(false);
        setDislikes((n) => n - 1);
      }
    } else {
      setDisliked((v) => !v);
      setDislikes((n) => (disliked ? n - 1 : n + 1));
      if (!disliked && liked) {
        setLiked(false);
        setLikes((n) => n - 1);
      }
    }

    try {
      const res = await fetch(`/api/comments/${comment.id}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLikes(data.likes);
      setDislikes(data.dislikes);
    } catch {
      showToast("Couldn't save your reaction", "info");
    }
  };

  const submitReply = async () => {
    if (!replyText.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: replyText.trim(), parentId: comment.id }),
      });
      if (!res.ok) throw new Error();
      const newReply: Comment = await res.json();
      onReplyPosted(comment.id, newReply);
      setReplyText("");
      setReplying(false);
    } catch {
      showToast("Couldn't post your reply", "info");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={cn("animate-fade-in", depth > 0 && "ml-9 mt-3 border-l pl-4")}>
      <div className="flex gap-2.5">
        <Avatar src={comment.author.avatar} alt={comment.author.name} size="xs" />
        <div className="flex-1">
          <div className="rounded-2xl bg-black/[0.03] px-3.5 py-2.5 dark:bg-white/[0.05]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[13px] font-semibold text-ink">
                {comment.author.name}
              </span>
              <span className="text-xs text-ink-soft">@{comment.author.username}</span>
            </div>
            <p className="mt-0.5 text-sm text-ink-soft">{comment.text}</p>
          </div>
          <div className="mt-1 flex items-center gap-3 pl-1 text-xs text-ink-soft">
            <span>{comment.time}</span>
            <button
              onClick={() => react("like")}
              className={cn(
                "flex items-center gap-1 transition hover:text-ink",
                liked && "text-primary"
              )}
            >
              <ThumbsUp size={12} className={liked ? "fill-primary" : ""} /> {likes}
            </button>
            <button
              onClick={() => react("dislike")}
              className={cn(
                "flex items-center gap-1 transition hover:text-ink",
                disliked && "text-red-500"
              )}
            >
              <ThumbsDown size={12} className={disliked ? "fill-red-500" : ""} /> {dislikes}
            </button>
            <button
              onClick={() => setReplying((v) => !v)}
              className="flex items-center gap-1 transition hover:text-ink"
            >
              <CornerDownRight size={12} /> Reply
            </button>
          </div>

          {replying && (
            <div className="mt-2 flex items-center gap-2 pl-1 animate-fade-in">
              <input
                autoFocus
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitReply()}
                placeholder={`Reply to ${comment.author.name.split(" ")[0]}…`}
                className="h-8 flex-1 rounded-full border border-[color:var(--border)] bg-transparent px-3.5 text-xs text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
              />
              <button
                onClick={submitReply}
                disabled={sending}
                aria-label="Send reply"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-600 disabled:opacity-60"
              >
                <Send size={13} />
              </button>
            </div>
          )}

          {(comment.replies ?? []).map((r) => (
            <CommentRow
              key={r.id}
              comment={r}
              postId={postId}
              depth={depth + 1}
              onReplyPosted={onReplyPosted}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CommentSection({ postId, comments }: { postId: string; comments: Comment[] }) {
  const { data: session } = useSession();
  const { showToast } = useToast();
  const [list, setList] = useState(comments);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const addReplyToTree = (nodes: Comment[], parentId: string, reply: Comment): Comment[] =>
    nodes.map((n) =>
      n.id === parentId
        ? { ...n, replies: [...(n.replies ?? []), reply] }
        : { ...n, replies: n.replies ? addReplyToTree(n.replies, parentId, reply) : n.replies }
    );

  const onReplyPosted = (parentId: string, reply: Comment) => {
    setList((prev) => addReplyToTree(prev, parentId, reply));
  };

  const submitComment = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });
      if (!res.ok) throw new Error();
      const newComment: Comment = await res.json();
      setList((prev) => [...prev, newComment]);
      setText("");
    } catch {
      showToast("Couldn't post your comment", "info");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-4 border-t pt-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <Avatar
          src={session?.user?.image ?? "https://api.dicebear.com/7.x/initials/svg?seed=U"}
          alt={session?.user?.name ?? "You"}
          size="xs"
        />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submitComment()}
          placeholder="Write a comment…"
          className="h-9 flex-1 rounded-full border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
        />
        <button
          onClick={submitComment}
          disabled={sending}
          aria-label="Post comment"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-600 disabled:opacity-60"
        >
          <Send size={14} />
        </button>
      </div>

      {list.length === 0 ? (
        <p className="mt-4 text-center text-sm text-ink-soft">
          No comments yet — start the conversation.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {list.map((c) => (
            <CommentRow key={c.id} comment={c} postId={postId} onReplyPosted={onReplyPosted} />
          ))}
        </div>
      )}
    </div>
  );
}
