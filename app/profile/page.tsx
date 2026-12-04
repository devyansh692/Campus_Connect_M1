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
  AlertTriangle,
  Award,
  BadgeCheck,
  Lock,
  Plus,
  Sparkles,
  Users,
  FileText,
  Star,
  type LucideIcon,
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

const tabs = ["Posts", "Skills", "Badges", "Certifications", "Groups", "Connections"] as const;
type Tab = (typeof tabs)[number];

type ProfileData = Student & { stats: { posts: number; groups: number; connections: number } };

/* ------------------------------------------------------------------ */
/*  Badges + certifications (dummy data, kept in local state)          */
/* ------------------------------------------------------------------ */

type Certificate = {
  id: string;
  title: string;
  issuer: string;
  interest: string;
  date: string;
};

type Badge = {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  earned: boolean;
  kind: "activity" | "certificate";
};

// Dummy catalog: certificates suggested based on a student's interests.
const CERT_CATALOG: Record<string, Omit<Certificate, "date">[]> = {
  "web development": [
    { id: "c-web-1", title: "Responsive Web Design", issuer: "freeCodeCamp", interest: "Web Development" },
    { id: "c-web-2", title: "Meta Front-End Developer", issuer: "Coursera", interest: "Web Development" },
  ],
  "machine learning": [
    { id: "c-ml-1", title: "Machine Learning Specialization", issuer: "DeepLearning.AI", interest: "Machine Learning" },
  ],
  ai: [
    { id: "c-ai-1", title: "AI For Everyone", issuer: "DeepLearning.AI", interest: "AI" },
  ],
  "data science": [
    { id: "c-ds-1", title: "Google Data Analytics", issuer: "Google", interest: "Data Science" },
    { id: "c-ds-2", title: "Python for Data Science", issuer: "IBM", interest: "Data Science" },
  ],
  design: [
    { id: "c-de-1", title: "Google UX Design", issuer: "Google", interest: "Design" },
    { id: "c-de-2", title: "Figma for Beginners", issuer: "Figma", interest: "Design" },
  ],
  photography: [
    { id: "c-ph-1", title: "Photography Basics", issuer: "Michigan State University", interest: "Photography" },
  ],
  music: [
    { id: "c-mu-1", title: "Fundamentals of Music Theory", issuer: "University of Edinburgh", interest: "Music" },
  ],
  business: [
    { id: "c-bu-1", title: "Business Foundations", issuer: "Wharton Online", interest: "Business" },
  ],
  marketing: [
    { id: "c-mk-1", title: "Digital Marketing Fundamentals", issuer: "Google Digital Garage", interest: "Marketing" },
  ],
};

const GENERIC_CERTS: Omit<Certificate, "date">[] = [
  { id: "c-gen-1", title: "Effective Communication", issuer: "Coursera", interest: "Soft Skills" },
  { id: "c-gen-2", title: "Time Management Essentials", issuer: "LinkedIn Learning", interest: "Soft Skills" },
];

// Start with one earned certificate so the badge count isn't empty.
const INITIAL_CERTS: Certificate[] = [
  {
    id: "c-seed-1",
    title: "Git & GitHub Essentials",
    issuer: "Coursera",
    interest: "Programming",
    date: "2026-08-14",
  },
];

function getSuggestions(interests: string[], earned: Certificate[]) {
  const earnedIds = new Set(earned.map((c) => c.id));
  const list: Omit<Certificate, "date">[] = [];
  for (const interest of interests) {
    const key = interest.trim().toLowerCase();
    for (const [catKey, certs] of Object.entries(CERT_CATALOG)) {
      if (key.includes(catKey) || catKey.includes(key)) list.push(...certs);
    }
  }
  const unique = Array.from(new Map(list.map((c) => [c.id, c])).values());
  const result = (unique.length ? unique : GENERIC_CERTS).filter((c) => !earnedIds.has(c.id));
  return result;
}

function buildBadges(profile: ProfileData, certs: Certificate[]): Badge[] {
  const activity: Badge[] = [
    {
      id: "early-adopter",
      name: "Early Adopter",
      description: "Joined Campus Connect",
      icon: Sparkles,
      earned: true,
      kind: "activity",
    },
    {
      id: "profile-pro",
      name: "Profile Pro",
      description: "Add a bio and 3+ skills",
      icon: BadgeCheck,
      earned: Boolean(profile.bio) && profile.skills.length >= 3,
      kind: "activity",
    },
    {
      id: "first-post",
      name: "First Post",
      description: "Share your first post",
      icon: FileText,
      earned: profile.stats.posts >= 1,
      kind: "activity",
    },
    {
      id: "networker",
      name: "Networker",
      description: "Make 5 connections",
      icon: Users,
      earned: profile.stats.connections >= 5,
      kind: "activity",
    },
    {
      id: "team-player",
      name: "Team Player",
      description: "Join a group",
      icon: Star,
      earned: profile.stats.groups >= 1,
      kind: "activity",
    },
  ];

  // Every certificate adds one badge.
  const certBadges: Badge[] = certs.map((c) => ({
    id: `cert-${c.id}`,
    name: c.title,
    description: `Certified in ${c.interest}`,
    icon: Award,
    earned: true,
    kind: "certificate",
  }));

  // Milestone badge for collecting certificates.
  const milestone: Badge = {
    id: "certified-pro",
    name: "Certified Pro",
    description: "Earn 3 certificates",
    icon: Award,
    earned: certs.length >= 3,
    kind: "certificate",
  };

  return [...activity, ...certBadges, milestone];
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function ProfilePage() {
  const { data: session } = useSession();
  const [tab, setTab] = useState<Tab>("Posts");
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [certOpen, setCertOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [myGroups, setMyGroups] = useState<Group[]>([]);
  const [myConnections, setMyConnections] = useState<Student[]>([]);
  const [certs, setCerts] = useState<Certificate[]>(INITIAL_CERTS);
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

  const badges = buildBadges(profile, certs);
  const earnedBadges = badges.filter((b) => b.earned);
  const lockedBadges = badges.filter((b) => !b.earned);
  const suggestions = getSuggestions(profile.interests ?? [], certs);

  const addCertificate = (c: Omit<Certificate, "date">) => {
    const newCert: Certificate = { ...c, date: new Date().toISOString().slice(0, 10) };
    setCerts((prev) => [newCert, ...prev]);
    showToast(`Certificate added — new badge earned: ${c.title}`);
  };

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
              <button
                type="button"
                onClick={() => setTab("Badges")}
                className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent transition hover:bg-accent/20 focus-ring"
              >
                <Award size={12} /> {earnedBadges.length} badges
              </button>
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
        <div className="mt-6 grid grid-cols-4 gap-3 rounded-xl2 border border-[color:var(--border)] p-4 sm:max-w-lg">
          {[
            { label: "Posts", value: profile.stats.posts, target: "Posts" as Tab },
            { label: "Connections", value: profile.stats.connections, target: "Connections" as Tab },
            { label: "Groups", value: profile.stats.groups, target: "Groups" as Tab },
            { label: "Badges", value: earnedBadges.length, target: "Badges" as Tab },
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

          {tab === "Badges" && (
            <div className="space-y-8">
              <div>
                <h2 className="mb-3 text-sm font-semibold text-ink">
                  Earned · {earnedBadges.length}
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {earnedBadges.map((b) => (
                    <BadgeTile key={b.id} badge={b} />
                  ))}
                </div>
              </div>

              {lockedBadges.length > 0 && (
                <div>
                  <h2 className="mb-3 text-sm font-semibold text-ink">
                    Locked · {lockedBadges.length}
                  </h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {lockedBadges.map((b) => (
                      <BadgeTile key={b.id} badge={b} />
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-ink-soft">
                Each certificate you add under Certifications earns you a new badge.
              </p>
            </div>
          )}

          {tab === "Certifications" && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">
                  Your certificates · {certs.length}
                </h2>
                <Button variant="outline" onClick={() => setCertOpen(true)}>
                  <Plus size={14} /> Add certificate
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {certs.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-3 rounded-xl border border-[color:var(--border)] p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                      <Award size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{c.title}</p>
                      <p className="text-xs text-ink-soft">
                        {c.issuer} · {c.interest}
                      </p>
                      <p className="mt-1 text-xs text-ink-soft">
                        Earned {new Date(c.date).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                      </p>
                    </div>
                  </div>
                ))}
                {certs.length === 0 && (
                  <p className="col-span-full py-6 text-center text-sm text-ink-soft">
                    No certificates yet. Add one to earn your first certificate badge.
                  </p>
                )}
              </div>

              <div>
                <h2 className="mb-1 text-sm font-semibold text-ink">Suggested for your interests</h2>
                <p className="mb-3 text-xs text-ink-soft">
                  {(profile.interests ?? []).length > 0
                    ? "Based on: " + (profile.interests ?? []).join(", ")
                    : "Add interests in Edit Profile to get better suggestions."}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {suggestions.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[color:var(--border)] p-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">{c.title}</p>
                        <p className="text-xs text-ink-soft">
                          {c.issuer} · {c.interest}
                        </p>
                      </div>
                      <Button variant="outline" onClick={() => addCertificate(c)}>
                        I completed this
                      </Button>
                    </div>
                  ))}
                  {suggestions.length === 0 && (
                    <p className="col-span-full text-sm text-ink-soft">
                      You&apos;ve completed every suggestion. Add your own certificate above.
                    </p>
                  )}
                </div>
              </div>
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

      <AddCertificateModal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        interests={profile.interests ?? []}
        onAdd={(c) => {
          addCertificate(c);
          setCertOpen(false);
        }}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Badge tile                                                         */
/* ------------------------------------------------------------------ */

function BadgeTile({ badge }: { badge: Badge }) {
  const Icon = badge.earned ? badge.icon : Lock;
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border border-[color:var(--border)] p-3.5",
        !badge.earned && "opacity-60"
      )}
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
          badge.earned ? "bg-accent/10 text-accent" : "bg-black/5 text-ink-soft dark:bg-white/10"
        )}
      >
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{badge.name}</p>
        <p className="text-xs text-ink-soft">{badge.description}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Add certificate modal                                              */
/* ------------------------------------------------------------------ */

function AddCertificateModal({
  open,
  onClose,
  interests,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  interests: string[];
  onAdd: (c: Omit<Certificate, "date">) => void;
}) {
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [interest, setInterest] = useState(interests[0] ?? "");

  const canSave = title.trim() && issuer.trim() && interest.trim();

  const submit = () => {
    if (!canSave) return;
    onAdd({
      id: `c-custom-${Date.now()}`,
      title: title.trim(),
      issuer: issuer.trim(),
      interest: interest.trim(),
    });
    setTitle("");
    setIssuer("");
  };

  return (
    <Modal open={open} onClose={onClose} title="Add certificate" maxWidth="max-w-md">
      <div className="space-y-4 p-5">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">Certificate name</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Google UX Design"
            className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">Issued by</label>
          <input
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
            placeholder="e.g. Coursera"
            className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-ink-soft">Related interest</label>
          <input
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
            list="profile-interests"
            placeholder="e.g. Design"
            className="h-10 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-3.5 text-sm text-ink focus-ring focus:border-primary/50"
          />
          <datalist id="profile-interests">
            {interests.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </div>

        <p className="text-xs text-ink-soft">Adding a certificate earns you a new badge.</p>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!canSave}>
            Add &amp; earn badge
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Settings modal                                                     */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/*  Edit profile modal                                                 */
/* ------------------------------------------------------------------ */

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