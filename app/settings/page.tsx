"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  Moon,
  Sun,
  Globe,
  Lock,
  BellRing,
  Trash2,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200",
        checked ? "bg-primary" : "bg-black/10 dark:bg-white/15"
      )}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200",
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

function SectionRow({
  icon,
  label,
  description,
  right,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  description?: string;
  right?: React.ReactNode;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3.5 rounded-xl2 px-4 py-3.5 text-left transition",
        onClick && "hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-ink-soft dark:bg-white/[0.06]">
        {icon}
      </span>
      <span className="flex-1">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-ink-soft">{description}</span>}
      </span>
      {right}
    </Comp>
  );
}

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [language, setLanguage] = useState("English");
  const [privatePosts, setPrivatePosts] = useState(false);
  const [showUniversity, setShowUniversity] = useState(true);
  const [notifLikes, setNotifLikes] = useState(true);
  const [notifComments, setNotifComments] = useState(true);
  const [notifConnections, setNotifConnections] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Settings</h1>
      <p className="mt-1 text-sm text-ink-soft">Manage your account, privacy, and preferences.</p>

      {/* Theme */}
      <section className="surface-card mt-6 rounded-xl2 p-2 shadow-softer">
        <p className="px-4 pt-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Appearance
        </p>
        <SectionRow
          icon={theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
          label="Theme"
          description={theme === "dark" ? "Dark mode" : "Light mode"}
          right={<Toggle checked={theme === "dark"} onChange={toggleTheme} />}
        />
        <SectionRow
          icon={<Globe size={16} />}
          label="Language"
          description={language}
          right={<ChevronRight size={16} className="text-ink-soft" />}
          onClick={() => setLanguage((l) => (l === "English" ? "Hindi" : "English"))}
        />
      </section>

      {/* Privacy */}
      <section className="surface-card mt-4 rounded-xl2 p-2 shadow-softer">
        <p className="px-4 pt-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Privacy
        </p>
        <SectionRow
          icon={<Lock size={16} />}
          label="Private posts by default"
          description="Only your connections can see new posts"
          right={<Toggle checked={privatePosts} onChange={() => setPrivatePosts((v) => !v)} />}
        />
        <SectionRow
          icon={<Lock size={16} />}
          label="Show university on profile"
          right={<Toggle checked={showUniversity} onChange={() => setShowUniversity((v) => !v)} />}
        />
      </section>

      {/* Notifications */}
      <section className="surface-card mt-4 rounded-xl2 p-2 shadow-softer">
        <p className="px-4 pt-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Notification preferences
        </p>
        <SectionRow
          icon={<BellRing size={16} />}
          label="Likes"
          right={<Toggle checked={notifLikes} onChange={() => setNotifLikes((v) => !v)} />}
        />
        <SectionRow
          icon={<BellRing size={16} />}
          label="Comments"
          right={<Toggle checked={notifComments} onChange={() => setNotifComments((v) => !v)} />}
        />
        <SectionRow
          icon={<BellRing size={16} />}
          label="Connection requests"
          right={<Toggle checked={notifConnections} onChange={() => setNotifConnections((v) => !v)} />}
        />
      </section>

      {/* Account */}
      <section className="surface-card mt-4 rounded-xl2 p-2 shadow-softer">
        <p className="px-4 pt-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">
          Account
        </p>
        <SectionRow
          icon={<LogOut size={16} />}
          label="Log out"
          onClick={() => signOut({ callbackUrl: "/login" })}
          right={<ChevronRight size={16} className="text-ink-soft" />}
        />
        <SectionRow
          icon={<Trash2 size={16} />}
          label="Delete account"
          description="Permanently remove your account and data"
          onClick={() => setDeleteOpen(true)}
          right={<ChevronRight size={16} className="text-ink-soft" />}
        />
      </section>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete account">
        <div className="p-5">
          <p className="text-sm text-ink-soft">
            This permanently deletes your profile, posts, and connections. This action can&apos;t
            be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                setDeleteOpen(false);
                try {
                  const res = await fetch("/api/profile", { method: "DELETE" });
                  if (!res.ok) throw new Error();
                  showToast("Account deleted", "info");
                  signOut({ callbackUrl: "/login" });
                } catch {
                  showToast("Couldn't delete your account, try again", "info");
                }
              }}
            >
              Delete account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
