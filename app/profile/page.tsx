"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Camera,
  MapPin,
  Pencil,
  GraduationCap,
  Settings,
  LogOut,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";
import { Student, Post, Group } from "@/lib/types";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import PostCard from "@/components/PostCard";
import GroupCard from "@/components/GroupCard";
import StudentCard from "@/components/StudentCard";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const tabs = ["Posts", "Skills", "Groups", "Connections"] as const;
type Tab = (typeof tabs)[number];

type ProfileData = Student & { stats: { posts: number; groups: number; connections: number } };

export default function ProfilePage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<Tab>("Posts");
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [myGroups, setMyGroups] = useState<Group[]>([]);
  const [myConnections, setMyConnections] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadAll = async () => {
    setLoading(true);
    try {
      const [profileRes, groupsRes, connectionsRes] = await Promise.all([
        fetch("/api/profile"),
        fetch("/api/groups"),
        fetch("/api/connections/accepted"),
      ]);
      const profileData = profileRes.ok ? await profileRes.json() : null;
      setProfile(profileData);
      if (groupsRes.ok) {
        const groups: Group[] = await groupsRes.json();
        setMyGroups(groups.filter((g) => g.joined));
      }
      if (connectionsRes.ok) setMyConnections(await connectionsRes.json());
      if (profileData) {
        const postsRes = await fetch(`/api/posts?authorId=${profileData.id}`);
        if (postsRes.ok) setMyPosts(await postsRes.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (loading || !profile) {
    return <div className="py-24 text-center text-sm text-ink-soft">Loading your profile…</div>;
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
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil size={14} /> Edit Profile
            </Button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--border)] text-ink-soft transition hover:bg-black/5 hover:text-ink focus-ring dark:hover:bg-white/10"
            >
              <Settings size={16} />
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
          <p className="max-w-xl mx-auto sm:mx-0 text-sm text-ink-soft">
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

        {/* Stats (clickable) */}
        <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl2 border border-[color:var(--border)] p-4 sm:max-w-sm">
          {[
            { label: "Posts", value: profile.stats.posts, target: "Posts" as Tab },
            { label: "Connections", value: profile.stats.connections, target: "Connections" as Tab },
            { label: "Groups", value: profile.stats.groups, target: "Groups" as Tab },
          ].map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setTab(s.target)}
              className="text-center rounded-lg py-1 transition hover:bg-black/5 dark:hover:bg-white/10 focus-ring"
            >
              <p className="text-lg font-semibold text-ink">{s.value}</p>
              <p className="text-xs text-ink-soft">{s.label}</p>
            </button>
          ))}
        </div>

        {/* Tabs */}
        <div className="mt-8 flex gap-1 overflow-x-auto border-b">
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

        {/* Tab content */}
        <div className="mt-6">
          {tab === "Posts" && (
            <div className="mx-auto max-w-2xl space-y-5">
              {myPosts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
              {myPosts.length === 0 && (
                <p className="py-10 text-center text-sm text-ink-soft">
                  You haven&apos;t posted anything yet.
                </p>
              )}
            </div>
          )}

          {tab === "Skills" && (
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm font-medium text-ink"
                >
                  {s}
                </span>
              ))}
              {profile.skills.length === 0 && (
                <p className="text-sm text-ink-soft">No skills added yet — edit your profile to add some.</p>
              )}
            </div>
          )}

          {tab === "Groups" && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myGroups.map((g) => (
                <GroupCard key={g.id} group={g} />
              ))}
              {myGroups.length === 0 && (
                <p className="col-span-full py-10 text-center text-sm text-ink-soft">
                  You haven&apos;t joined any groups yet.
                </p>
              )}
            </div>
          )}

          {tab === "Connections" && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {myConnections.map((s) => (
                <StudentCard key={s.id} student={{ ...s, connectionStatus: "connected" }} />
              ))}
              {myConnections.length === 0 && (
                <p className="col-span-full py-10 text-center text-sm text-ink-soft">
                  No connections yet.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        profile={profile}
        onSaved={() => {
          showToast("Profile updated");
          setEditOpen(false);
          loadAll();
        }}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const close = () => {
    if (signingOut || deleting) return; // don't let them dismiss mid-action
    setConfirmingDelete(false);
    setConfirmText("");
    onClose();
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut({ callbackUrl: "/" });
    } catch {
      showToast("Couldn't sign out, try again", "info");
      setSigningOut(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/profile", { method: "DELETE" });
      if (!res.ok) throw new Error();
      // Account + data removed server-side — end the session and bounce home.
      await signOut({ callbackUrl: "/" });
    } catch {
      showToast("Couldn't delete your account, try again", "info");
      setDeleting(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Settings" maxWidth="max-w-sm">
      <div className="p-5">
        {!confirmingDelete ? (
          <div className="space-y-1">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-ink transition hover:bg-black/[0.04] disabled:opacity-60 dark:hover:bg-white/[0.06]"
            >
              <LogOut size={16} className="text-ink-soft" />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>

            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-red-500 transition hover:bg-red-500/5"
            >
              <Trash2 size={16} />
              Delete account
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 dark:border-red-500/20 dark:bg-red-500/10">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-red-500" />
              <div>
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                  This can&apos;t be undone
                </p>
                <p className="mt-0.5 text-xs text-red-500/90 dark:text-red-400/80">
                  Your profile, posts, groups, and connections on Campus Connect will be
                  permanently deleted.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-soft">
                Type <span className="font-semibold text-ink">DELETE</span> to confirm
              </label>
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                autoFocus
                className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-red-400"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setConfirmingDelete(false);
                  setConfirmText("");
                }}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleDelete}
                disabled={confirmText !== "DELETE" || deleting}
                className="!bg-red-500 hover:!bg-red-600"
              >
                <Trash2 size={14} /> {deleting ? "Deleting…" : "Delete my account"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function EditProfileModal({
  open,
  onClose,
  profile,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  profile: ProfileData;
  onSaved: () => void;
}) {
  const [bio, setBio] = useState(profile.bio ?? "");
  const [course, setCourse] = useState(profile.course);
  const [year, setYear] = useState(profile.year);
  const [skills, setSkills] = useState(profile.skills.join(", "));
  const [interests, setInterests] = useState((profile.interests ?? []).join(", "));
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio,
          course,
          year,
          skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
          interests: interests.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) throw new Error();
      onSaved();
    } catch {
      showToast("Couldn't save your profile", "info");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit profile" maxWidth="max-w-lg">
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar src={profile.avatar} alt={profile.name} size="lg" />
            <button className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white shadow-softer">
              <Camera size={11} />
            </button>
          </div>
          <p className="text-xs text-ink-soft">Your photo comes from your Google account.</p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-xl border border-[color:var(--border)] bg-transparent px-4 py-3 text-sm text-ink focus-ring focus:border-primary/50"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">Course</label>
            <input
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-soft">Year</label>
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            Skills (comma separated)
          </label>
          <input
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">
            Interests (comma separated)
          </label>
          <input
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
          />
        </div>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}