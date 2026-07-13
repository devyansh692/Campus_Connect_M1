"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Home,
  Rss,
  Users,
  Users2,
  Bell,
  Search,
  Menu,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { useSession } from "next-auth/react";
import Avatar from "./ui/Avatar";
import ThemeToggle from "./ThemeToggle";
import MobileDrawer from "./MobileDrawer";
import { cn } from "@/lib/utils";
import { useSocket } from "@/lib/socketClient";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/network", label: "Network", icon: Users },
  { href: "/groups", label: "Groups", icon: Users2 },
  { href: "/messages", label: "Messages", icon: MessageCircle },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { socket } = useSocket();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [unread, setUnread] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: { unread: boolean }[]) => setUnread(data.filter((n) => n.unread).length))
      .catch(() => setUnread(0));
  }, [status, pathname]);

  const fetchUnreadMessages = () => {
    fetch("/api/conversations/unread-count")
      .then((r) => (r.ok ? r.json() : { unreadCount: 0 }))
      .then((d) => setUnreadMessages(d.unreadCount ?? 0))
      .catch(() => {});
  };

  // Refresh on mount, on navigation, and whenever a relevant socket event fires
  useEffect(() => {
    if (status !== "authenticated") return;
    fetchUnreadMessages();
  }, [status, pathname]);

  useEffect(() => {
    if (!socket) return;

    // A new message arrived somewhere — recheck the total.
    const onMessageNew = () => fetchUnreadMessages();
    const onConversationBump = () => fetchUnreadMessages();
    // This device (or another tab) just marked a conversation as read.
    const onConversationRead = () => fetchUnreadMessages();

    socket.on("message:new", onMessageNew);
    socket.on("conversation:bump", onConversationBump);
    socket.on("conversation:read", onConversationRead);

    return () => {
      socket.off("message:new", onMessageNew);
      socket.off("conversation:bump", onConversationBump);
      socket.off("conversation:read", onConversationRead);
    };
  }, [socket]);

  const isAuthPage = pathname === "/login" || pathname === "/onboarding";
  if (isAuthPage || status !== "authenticated") return null;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) router.push(`/network?q=${encodeURIComponent(query)}`);
  };

  const badgeFor = (href: string) => (href === "/messages" ? unreadMessages : 0);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 w-full transition-all duration-300",
          scrolled ? "glass shadow-softer" : "bg-transparent"
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-softer transition-transform duration-300 group-hover:scale-105">
              <Sparkles size={17} strokeWidth={2.4} />
            </span>
            <span className="hidden text-lg font-semibold tracking-tight text-ink sm:block">
              Campus<span className="text-primary">Connect</span>
            </span>
          </Link>

          {/* Search — desktop & tablet */}
          <form
            onSubmit={submitSearch}
            className="relative ml-2 hidden flex-1 max-w-md items-center md:flex"
          >
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 text-ink-soft"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="text"
              placeholder="Search people, skills, universities…"
              className="h-10 w-full rounded-full border border-[color:var(--border)] bg-black/[0.025] pl-10 pr-4 text-sm text-ink placeholder:text-ink-soft transition focus:border-primary/50 focus:bg-[color:var(--card)] focus:shadow-softer focus-ring dark:bg-white/[0.04]"
            />
          </form>

          <div className="flex-1 md:hidden" />

          {/* Desktop nav links */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active =
                pathname === item.href || (item.href === "/" && pathname === "/");
              const Icon = item.icon;
              const badge = badgeFor(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-primary-50 text-primary-700 dark:bg-primary/15 dark:text-primary-100"
                      : "text-ink-soft hover:bg-black/[0.04] hover:text-ink dark:hover:bg-white/[0.06]"
                  )}
                >
                  <span className="relative">
                    <Icon size={16} />
                    {badge > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-white">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Tablet-only icon nav */}
          <nav className="hidden items-center gap-1 md:flex lg:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              const badge = badgeFor(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-label={item.label}
                  className={cn(
                    "relative flex h-9 w-9 items-center justify-center rounded-full transition",
                    active
                      ? "bg-primary-50 text-primary-700 dark:bg-primary/15 dark:text-primary-100"
                      : "text-ink-soft hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  )}
                >
                  <Icon size={17} />
                  {badge > 0 && (
                    <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-white">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Mobile search icon */}
          <button
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-black/5 dark:hover:bg-white/10 md:hidden focus-ring"
            onClick={() => router.push("/network")}
          >
            <Search size={18} />
          </button>

          <ThemeToggle className="hidden sm:flex" />

          {/* Notifications */}
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition hover:bg-black/5 dark:hover:bg-white/10 focus-ring"
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-primary" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
              </span>
            )}
          </Link>

          {/* Profile */}
          <Link href="/profile" aria-label="Profile" className="shrink-0">
            <Avatar
              src={session.user.image ?? "https://api.dicebear.com/7.x/initials/svg?seed=U"}
              alt={session.user.name ?? "Profile"}
              size="sm"
              className="ring-2 ring-transparent transition hover:ring-primary/30"
            />
          </Link>

          {/* Hamburger — mobile only */}
          <button
            aria-label="Open menu"
            onClick={() => setDrawerOpen(true)}
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-black/5 dark:hover:bg-white/10 lg:hidden focus-ring"
          >
            <Menu size={20} />
            {unreadMessages > 0 && (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" />
            )}
          </button>
        </div>
      </header>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}