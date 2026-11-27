"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  Sparkles,
  Users,
  MessagesSquare,
  Rocket,
  Heart,
  X,
  ArrowUpRight,
  ZoomIn,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ThemeToggle from "@/components/ThemeToggle";

// Put the pictures in your /public folder and update the file names here.
// Photo that opens full-screen when Anchal's tile is clicked (different from her tile photo).
const ANCHAL_OVERLAY_IMAGE = "/anchal-overlay.jpg";

const CREATORS = [
  {
    name: "Devyansh",
    photo: "/devyansh.jpg",
    linkedin: "https://www.linkedin.com/in/devyansh-mandal-232497348/",
  },
  {
    name: "Pranshu",
    photo: "/pranshu.jpg",
    linkedin: "https://www.linkedin.com/in/pranshu-ranjan2026/",
  },
  {
    name: "Anchal",
    photo: "/anchal.jpg", // tile photo
    linkedin: null, // no LinkedIn — opens the overlay image instead
  },
];

// Portrait tile: photo fills the tile, soft overlay + small action badge.
// Falls back to a gradient with the first letter if the image is missing.
function CreatorTile({
  name,
  photo,
  opensImage,
}: {
  name: string;
  photo: string;
  opensImage: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 shadow-soft ring-1 ring-black/5 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift dark:ring-white/10">
      {failed ? (
        <span className="flex h-full w-full items-center justify-center text-4xl font-semibold text-primary">
          {name.charAt(0)}
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={name}
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          onError={() => setFailed(true)}
        />
      )}

      {/* Soft gradient so the photo blends into the card */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

      {/* Small action badge */}
      <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-primary shadow-softer backdrop-blur-sm transition group-hover:bg-white sm:right-2 sm:top-2 sm:h-7 sm:w-7">
        {opensImage ? <ZoomIn size={13} /> : <ArrowUpRight size={14} />}
      </span>
    </div>
  );
}

// Tile + name together form one clickable item.
const ITEM_CLASS =
  "group flex min-w-0 flex-col items-center gap-2.5 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(false);
  const [showAnchal, setShowAnchal] = useState(false);
  const error = searchParams.get("error");

  // Already signed in? Skip straight past the login screen.
  useEffect(() => {
    if (status === "authenticated") {
      router.replace(session.user.onboardingComplete ? "/" : "/onboarding");
    }
  }, [status, session, router]);

  // Close the image overlay with the Escape key.
  useEffect(() => {
    if (!showAnchal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowAnchal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAnchal]);

  const handleGoogleSignIn = async () => {
    if (loading) return;

    setLoading(true);

    try {
      const result = await signIn("google", {
        callbackUrl: "/onboarding",
        redirect: true,
      });

      if (result?.error) {
        console.error("Google login error:", result.error);
        setLoading(false);
      }
    } catch (error) {
      console.error("Google login exception:", error);
      setLoading(false);
    }
  };

  return (
    <div className="aurora flex min-h-screen flex-col bg-[color:var(--bg)]">
      <div className="flex items-center justify-between p-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-softer">
            <Sparkles size={17} />
          </span>
          <span className="text-lg font-semibold tracking-tight text-ink">
            Campus<span className="text-primary">Connect</span>
          </span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-10">
        <div className="grid w-full max-w-4xl items-center gap-10 lg:grid-cols-2">
          {/* Illustration — desktop only */}
          <div className="hidden flex-col gap-4 lg:flex animate-fade-in">
            <div className="surface-card rounded-xl3 p-6 shadow-soft">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary dark:bg-primary/15">
                  <Rocket size={19} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Find your team fast</p>
                  <p className="text-xs text-ink-soft">3,200+ open project posts this week</p>
                </div>
              </div>
            </div>
            <div className="surface-card ml-10 rounded-xl3 p-6 shadow-soft">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent">
                  <Users size={19} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Grow a real network</p>
                  <p className="text-xs text-ink-soft">Across 180+ universities</p>
                </div>
              </div>
            </div>
            <div className="surface-card rounded-xl3 p-6 shadow-soft">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-success/10 text-success">
                  <MessagesSquare size={19} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Join the conversation</p>
                  <p className="text-xs text-ink-soft">Communities for every interest</p>
                </div>
              </div>
            </div>
          </div>

          {/* Login card */}
          <div className="surface-card mx-auto w-full max-w-sm rounded-xl3 p-8 shadow-soft animate-slide-up">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-lift">
              <Sparkles size={22} />
            </span>
            <h1 className="mt-5 text-center text-xl font-semibold tracking-tight text-ink">
              Welcome to Campus Connect
            </h1>
            <p className="mt-1.5 text-center text-sm text-ink-soft">
              The place to find your people, projects, and community on campus.
            </p>

            {error && (
              <p className="mt-5 rounded-xl bg-red-500/10 px-4 py-2.5 text-center text-xs font-medium text-red-500">
                {error === "OAuthAccountNotLinked"
                  ? "That email is already linked to a different sign-in method."
                  : "Something went wrong signing you in. Please try again."}
              </p>
            )}

            <Button
              size="lg"
              variant="outline"
              className="mt-7 w-full gap-3"
              onClick={handleGoogleSignIn}
              disabled={loading}
            >
              <svg width="18" height="18" viewBox="0 0 48 48">
                <path
                  fill="#FFC107"
                  d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z"
                />
                <path
                  fill="#FF3D00"
                  d="M6.3 14.7l6.6 4.8C14.6 15.6 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4c-7.6 0-14.1 4.3-17.7 10.7z"
                />
                <path
                  fill="#4CAF50"
                  d="M24 44c5.3 0 10.1-2 13.7-5.4l-6.3-5.3C29.3 35 26.8 36 24 36c-5.2 0-9.6-3.1-11.3-7.6l-6.5 5C9.8 39.6 16.4 44 24 44z"
                />
                <path
                  fill="#1976D2"
                  d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.7l6.3 5.3C40.5 36.5 44 30.9 44 24c0-1.3-.1-2.7-.4-3.5z"
                />
              </svg>
              {loading ? "Redirecting to Google…" : "Continue with Google"}
            </Button>

            <p className="mt-6 text-center text-xs text-ink-soft">
              By continuing, you agree to Campus Connect&apos;s{" "}
              <Link href="#" className="text-primary hover:underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="#" className="text-primary hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Footer — creators card, always one row */}
      <footer className="px-6 pb-8">
        <div className="surface-card mx-auto w-full max-w-md rounded-xl3 px-5 pb-5 pt-4 shadow-soft animate-fade-in">
          <p className="flex items-center justify-center gap-1.5 text-sm text-ink-soft">
            <span>Meet the Minds Behind Campus Connect</span>
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-5">
            {CREATORS.map((creator) =>
              creator.linkedin ? (
                <a
                  key={creator.name}
                  href={creator.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ITEM_CLASS}
                  aria-label={`${creator.name} on LinkedIn`}
                >
                  <CreatorTile name={creator.name} photo={creator.photo} opensImage={false} />
                  <span className="w-full truncate text-center text-xs font-medium text-ink transition group-hover:text-primary sm:text-sm">
                    {creator.name}
                  </span>
                </a>
              ) : (
                <button
                  key={creator.name}
                  type="button"
                  onClick={() => setShowAnchal(true)}
                  className={ITEM_CLASS}
                  aria-label={`View ${creator.name}'s photo`}
                >
                  <CreatorTile name={creator.name} photo={creator.photo} opensImage />
                  <span className="w-full truncate text-center text-xs font-medium text-ink transition group-hover:text-primary sm:text-sm">
                    {creator.name}
                  </span>
                </button>
              )
            )}
          </div>
        </div>
      </footer>

      {/* Anchal image overlay — black background, shows a different photo */}
      {showAnchal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black p-4 animate-fade-in"
          onClick={() => setShowAnchal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Anchal"
        >
          <button
            type="button"
            onClick={() => setShowAnchal(false)}
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Close image"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ANCHAL_OVERLAY_IMAGE}
            alt="Anchal"
            className="max-h-full max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}