"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ImagePlus, X, Globe, Users, Lock } from "lucide-react";
import Modal from "./ui/Modal";
import Button from "./ui/Button";
import Avatar from "./ui/Avatar";
import { useToast } from "./ui/Toast";
import { cn } from "@/lib/utils";

const categories = ["Project", "Hackathon", "Study Group", "Event", "Freelance", "Other"];
const lookingForOptions = [
  "Flutter Developer",
  "UI Designer",
  "Hackathon Team",
  "Robotics Members",
  "Photographer",
  "Video Editor",
];
const visibilityOptions = [
  { id: "public", label: "Public", icon: Globe },
  { id: "network", label: "My network", icon: Users },
  { id: "private", label: "Only me", icon: Lock },
];

const MAX_CHARS = 400;

export default function CreatePostModal({
  open,
  onClose,
  groupId,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  groupId?: string;
  onCreated?: () => void;
}) {
  const { showToast } = useToast();
  const { data: session } = useSession();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [lookingFor, setLookingFor] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [imageName, setImageName] = useState<string | null>(null);

  const addSkill = () => {
    const v = skillInput.trim();
    if (v && !skills.includes(v)) setSkills((s) => [...s, v]);
    setSkillInput("");
  };
  const addTag = () => {
    const v = tagInput.trim().replace(/^#/, "");
    if (v && !tags.includes(v)) setTags((t) => [...t, v]);
    setTagInput("");
  };

  const reset = () => {
    setTitle("");
    setDescription("");
    setCategory(categories[0]);
    setLookingFor("");
    setSkills([]);
    setTags([]);
    setVisibility("public");
    setImageName(null);
  };

  const submit = async () => {
    if (!title.trim() || !description.trim()) {
      showToast("Add a title and description first", "info");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          text: description.trim(),
          tags,
          skills,
          lookingFor: lookingFor || undefined,
          visibility,
          groupId,
        }),
      });
      if (!res.ok) throw new Error();
      showToast("Post published to your feed");
      reset();
      onClose();
      onCreated?.();
      router.refresh();
    } catch {
      showToast("Couldn't publish your post, try again", "info");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create a post" maxWidth="max-w-xl">
      <div className="space-y-5 p-5">
        <div className="flex items-center gap-3">
          <Avatar
            src={session?.user?.image ?? "https://api.dicebear.com/7.x/initials/svg?seed=U"}
            alt={session?.user?.name ?? "You"}
            size="sm"
          />
          <div>
            <p className="text-sm font-semibold text-ink">{session?.user?.name ?? "You"}</p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            Post title
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Need UI Designer for a fintech capstone"
            className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-xs font-medium text-ink-soft">
              Description
            </label>
            <span
              className={cn(
                "text-xs tabular-nums",
                description.length > MAX_CHARS ? "text-red-500" : "text-ink-soft"
              )}
            >
              {description.length}/{MAX_CHARS}
            </span>
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, MAX_CHARS))}
            rows={4}
            placeholder="What are you building? What kind of help do you need?"
            className="w-full resize-none rounded-xl border border-[color:var(--border)] bg-transparent px-4 py-3 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3 text-sm text-ink focus-ring focus:border-primary/50"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">
              Looking for
            </label>
            <select
              value={lookingFor}
              onChange={(e) => setLookingFor(e.target.value)}
              className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3 text-sm text-ink focus-ring focus:border-primary/50"
            >
              <option value="">Select…</option>
              {lookingForOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            Required skills
          </label>
          <div className="flex gap-2">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
              placeholder="Type a skill and press Enter"
              className="h-10 flex-1 rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
            />
            <Button type="button" variant="outline" size="sm" onClick={addSkill}>
              Add
            </Button>
          </div>
          {skills.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span
                  key={s}
                  className="flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
                >
                  {s}
                  <button onClick={() => setSkills((arr) => arr.filter((x) => x !== s))}>
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">Tags</label>
          <div className="flex gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
              placeholder="#hackathon"
              className="h-10 flex-1 rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
            />
            <Button type="button" variant="outline" size="sm" onClick={addTag}>
              Add
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="flex items-center gap-1 rounded-full bg-black/5 px-2.5 py-1 text-xs font-medium text-ink-soft dark:bg-white/10"
                >
                  #{t}
                  <button onClick={() => setTags((arr) => arr.filter((x) => x !== t))}>
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            Upload images
          </label>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[color:var(--border)] px-4 py-8 text-center transition hover:border-primary/40 hover:bg-primary-50/40 dark:hover:bg-primary/5">
            <ImagePlus size={22} className="text-ink-soft" />
            <span className="text-sm text-ink-soft">
              {imageName ?? "Click to upload, or drag and drop"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageName(e.target.files?.[0]?.name ?? null)}
            />
          </label>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            Visibility
          </label>
          <div className="flex gap-2">
            {visibilityOptions.map((v) => {
              const Icon = v.icon;
              const active = visibility === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setVisibility(v.id)}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition",
                    active
                      ? "border-primary bg-primary-50 text-primary-700 dark:bg-primary/15 dark:text-primary-100"
                      : "border-[color:var(--border)] text-ink-soft hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                  )}
                >
                  <Icon size={14} />
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? "Posting…" : "Post"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
