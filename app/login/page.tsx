"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { Sparkles, Users, MessagesSquare, Rocket } from "lucide-react";
import Button from "@/components/ui/Button";
import ThemeToggle from "@/components/ThemeToggle";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(false);
  const error = searchParams.get("error");

  // Already signed in? Skip straight past the login screen.
  useEffect(() => {
    if (status === "authenticated") {
      router.replace(session.user.onboardingComplete ? "/" : "/onboarding");
    }
  }, [status, session, router]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    await signIn("google", { callbackUrl: "/onboarding" });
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

      <div className="flex flex-1 items-center justify-center px-6 pb-16">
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
