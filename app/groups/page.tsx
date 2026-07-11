"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Group } from "@/lib/types";
import GroupCard from "@/components/GroupCard";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const loadGroups = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/groups");
      if (res.ok) setGroups(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const submit = async () => {
    if (!name.trim()) {
      showToast("Give your group a name first", "info");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, description }),
      });
      if (!res.ok) throw new Error();
      showToast(`${name} was created`);
      setName("");
      setCategory("");
      setDescription("");
      setCreateOpen(false);
      loadGroups();
    } catch {
      showToast("Couldn't create that group", "info");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Groups</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Communities built around what you&apos;re into.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Create Group
        </Button>
      </div>

      {loading ? (
        <p className="py-16 text-center text-sm text-ink-soft">Loading groups…</p>
      ) : groups.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <GroupCard key={g.id} group={g} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center py-16 text-center">
          <p className="text-sm font-medium text-ink">No groups yet</p>
          <p className="mt-1 text-sm text-ink-soft">Be the first to start one.</p>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a group">
        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">Group name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AI Research Circle"
              className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">Category</label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Engineering"
              className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="What's this group about?"
              className="w-full resize-none rounded-xl border border-[color:var(--border)] bg-transparent px-4 py-3 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
            />
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={submitting}>
              {submitting ? "Creating…" : "Create"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
