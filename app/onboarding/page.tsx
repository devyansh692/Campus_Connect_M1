"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Check, Search, Sparkles, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import { interestOptions } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

const TOTAL_STEPS = 4;
const years = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Final Year", "Postgraduate"];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [finishing, setFinishing] = useState(false);

  // --- Step 1: University ---
  const [uniQuery, setUniQuery] = useState("");
  const [university, setUniversity] = useState("");
  const [uniResults, setUniResults] = useState<string[]>([]);
  const [uniLoading, setUniLoading] = useState(false);
  const [uniError, setUniError] = useState(false);
  const [manualEntry, setManualEntry] = useState(false);

  // Debounced search against our own proxy route (/api/universities),
  // which in turn calls the Hipolabs API server-side.
  useEffect(() => {
    if (manualEntry) return; // don't search while the person is typing a manual entry

    setUniLoading(true);
    setUniError(false);

    const t = setTimeout(() => {
      fetch(`/api/universities?q=${encodeURIComponent(uniQuery)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.error) {
            setUniError(true);
            setUniResults([]);
          } else {
            setUniResults(d.universities);
          }
        })
        .catch(() => {
          setUniError(true);
          setUniResults([]);
        })
        .finally(() => setUniLoading(false));
    }, 350);

    return () => clearTimeout(t);
  }, [uniQuery, manualEntry]);

  // --- Step 2: Course / Year ---
  const [course, setCourse] = useState("");
  const [year, setYear] = useState("");

  // --- Step 3: Interests ---
  const [interests, setInterests] = useState<string[]>([]);
  const [interestSearch, setInterestSearch] = useState("");

  // --- Step 4: Username ---
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");

  useEffect(() => {
    if (username.length < 3) {
      setUsernameStatus("idle");
      return;
    }
    setUsernameStatus("checking");
    const t = setTimeout(() => {
      fetch(`/api/users/check-username?username=${encodeURIComponent(username)}`)
        .then((r) => r.json())
        .then((d) => setUsernameStatus(d.status))
        .catch(() => setUsernameStatus("idle"));
    }, 350);
    return () => clearTimeout(t);
  }, [username]);

  const filteredInterests = useMemo(
    () => interestOptions.filter((i) => i.toLowerCase().includes(interestSearch.toLowerCase())),
    [interestSearch]
  );

  const toggleInterest = (i: string) => {
    setInterests((prev) => {
      if (prev.includes(i)) return prev.filter((x) => x !== i);
      if (prev.length >= 5) return prev;
      return [...prev, i];
    });
  };

  const canProceed = () => {
    if (step === 1) return !!university;
    if (step === 2) return !!course && !!year;
    if (step === 3) return interests.length === 5;
    if (step === 4) return username.length >= 3 && usernameStatus === "available";
    return true;
  };

  const finish = async () => {
    setFinishing(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, university, course, year, interests }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Couldn't finish onboarding", "info");
        setFinishing(false);
        return;
      }
      await update(); // refresh the JWT so onboardingComplete flips to true
      showToast("Welcome to Campus Connect, your profile is ready!");
      router.push("/");
    } catch {
      showToast("Something went wrong, try again", "info");
      setFinishing(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-xl px-5 py-8 sm:py-14">
      {/* Progress */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-ink-soft">
          <span>
            Step {step} of {TOTAL_STEPS}
          </span>
          <span>{Math.round((step / TOTAL_STEPS) * 100)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500 ease-out"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <div className="surface-card rounded-xl3 p-6 shadow-soft sm:p-8">
        {step === 1 && (
          <div className="animate-fade-in">
            <span className="stamp text-xs font-semibold uppercase tracking-widest text-primary">
              Step 01
            </span>
            <h2 className="mt-1.5 text-xl font-semibold text-ink">
              Which university do you go to?
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              We&apos;ll connect you with your campus community first.
            </p>

            {!manualEntry ? (
              <>
                <div className="relative mt-6">
                  <Search size={16} className="absolute left-3.5 top-3.5 text-ink-soft" />
                  <input
                    value={uniQuery}
                    onChange={(e) => {
                      setUniQuery(e.target.value);
                      setUniversity(""); // clear selection while re-searching
                    }}
                    placeholder="Search your university…"
                    className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent pl-10 pr-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
                  />
                  {uniLoading && (
                    <Loader2
                      size={16}
                      className="absolute right-3.5 top-3.5 animate-spin text-ink-soft"
                    />
                  )}
                </div>

                <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
                  {uniError && (
                    <p className="px-4 py-3 text-sm text-red-500">
                      Couldn&apos;t reach the university directory. You can still enter yours manually below.
                    </p>
                  )}

                  {!uniError &&
                    uniResults.map((u) => (
                      <button
                        key={u}
                        onClick={() => setUniversity(u)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm transition",
                          university === u
                            ? "bg-primary-50 text-primary-700 dark:bg-primary/15 dark:text-primary-100"
                            : "text-ink hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                        )}
                      >
                        {u}
                        {university === u && <Check size={15} />}
                      </button>
                    ))}

                  {!uniLoading && !uniError && uniResults.length === 0 && (
                    <p className="px-4 py-3 text-sm text-ink-soft">
                      No matches for &quot;{uniQuery}&quot;.
                    </p>
                  )}
                </div>

                {/* Manual fallback — always available, not just when results are empty */}
                <button
                  type="button"
                  onClick={() => {
                    setManualEntry(true);
                    setUniversity(uniQuery); // seed manual field with whatever they'd typed
                  }}
                  className="mt-3 text-xs font-medium text-primary hover:underline"
                >
                  Can&apos;t find your university? Enter it manually
                </button>
              </>
            ) : (
              <div className="mt-6">
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">
                  University name
                </label>
                <input
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Type your university's full name"
                  autoFocus
                  className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
                />
                <button
                  type="button"
                  onClick={() => {
                    setManualEntry(false);
                    setUniversity("");
                    setUniQuery("");
                  }}
                  className="mt-3 text-xs font-medium text-ink-soft hover:underline"
                >
                  ← Back to search
                </button>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in">
            <span className="stamp text-xs font-semibold uppercase tracking-widest text-primary">
              Step 02
            </span>
            <h2 className="mt-1.5 text-xl font-semibold text-ink">
              What are you studying?
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              This helps us tailor project and study-group recommendations.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">
                  Course / Program
                </label>
                <input
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g. B.Tech, Computer Science"
                  className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent px-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">
                  Academic year
                </label>
                <div className="flex flex-wrap gap-2">
                  {years.map((y) => (
                    <Chip key={y} selected={year === y} onClick={() => setYear(y)}>
                      {y}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="animate-fade-in">
            <span className="stamp text-xs font-semibold uppercase tracking-widest text-primary">
              Step 03
            </span>
            <h2 className="mt-1.5 text-xl font-semibold text-ink">
              Pick your top 5 interests
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              {interests.length}/5 selected — this shapes what shows up in your feed.
            </p>

            <div className="relative mt-5">
              <Search size={16} className="absolute left-3.5 top-3.5 text-ink-soft" />
              <input
                value={interestSearch}
                onChange={(e) => setInterestSearch(e.target.value)}
                placeholder="Search interests…"
                className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent pl-10 pr-4 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {filteredInterests.map((i) => (
                <Chip
                  key={i}
                  selected={interests.includes(i)}
                  onClick={() => toggleInterest(i)}
                >
                  {i}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="animate-fade-in">
            <span className="stamp text-xs font-semibold uppercase tracking-widest text-primary">
              Step 04
            </span>
            <h2 className="mt-1.5 text-xl font-semibold text-ink">
              Claim your username
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              This is how people will find and mention you.
            </p>

            <div className="mt-6 flex items-center gap-4">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[color:var(--border)]">
                {session?.user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={session.user.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-sm text-ink-soft">{session?.user?.name?.charAt(0)}</span>
                )}
              </div>
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-medium text-ink-soft">
                  Username
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-ink-soft">
                    @
                  </span>
                  <input
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                    }
                    placeholder="username"
                    className="h-11 w-full rounded-xl border border-[color:var(--border)] bg-transparent pl-8 pr-9 text-sm text-ink placeholder:text-ink-soft focus-ring focus:border-primary/50"
                  />
                  {usernameStatus === "checking" && (
                    <Loader2 size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-ink-soft" />
                  )}
                  {usernameStatus === "available" && (
                    <Check size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-success" />
                  )}
                </div>
                {usernameStatus === "taken" && (
                  <p className="mt-1.5 text-xs text-red-500">That username is already taken.</p>
                )}
                {usernameStatus === "available" && (
                  <p className="mt-1.5 text-xs text-success">Nice — that username is available.</p>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[color:var(--border)] p-4">
              <p className="text-xs font-medium text-ink-soft">Preview</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-semibold text-white">
                  {session?.user?.name?.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{session?.user?.name}</p>
                  <p className="text-xs text-ink-soft">
                    @{username || "username"} · {university || "Your university"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Nav buttons */}
        <div className="mt-8 flex items-center justify-between border-t pt-5">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className={step === 1 ? "invisible" : ""}
          >
            <ArrowLeft size={16} /> Back
          </Button>
          {step < TOTAL_STEPS ? (
            <Button disabled={!canProceed()} onClick={() => setStep((s) => s + 1)}>
              Continue <ArrowRight size={16} />
            </Button>
          ) : (
            <Button disabled={!canProceed() || finishing} onClick={finish}>
              <Sparkles size={16} /> {finishing ? "Finishing…" : "Finish"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}