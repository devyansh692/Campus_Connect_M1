// app/api/universities/route.ts
import { NextResponse } from "next/server";

// Simple in-memory cache so repeated typing doesn't hammer the upstream API
let cache: { name: string }[] | null = null;
let cachedAt = 0;
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").toLowerCase().trim();

  try {
    if (!cache || Date.now() - cachedAt > CACHE_TTL) {
      const res = await fetch("http://universities.hipolabs.com/search?country=India", {
        // revalidate hourly on the server; avoids hitting hipolabs on every keystroke
        next: { revalidate: 3600 },
      });
      if (!res.ok) throw new Error(`Upstream returned ${res.status}`);
      const data: { name: string }[] = await res.json();

      // De-dupe + sort
      const unique = Array.from(new Set(data.map((u) => u.name.trim()))).sort();
      cache = unique.map((name) => ({ name }));
      cachedAt = Date.now();
    }

    const filtered = q
      ? cache.filter((u) => u.name.toLowerCase().includes(q))
      : cache;

    return NextResponse.json({ universities: filtered.slice(0, 50).map((u) => u.name) });
  } catch (err) {
    console.error("universities fetch failed", err);
    return NextResponse.json(
      { universities: [], error: "Couldn't reach the university directory." },
      { status: 502 }
    );
  }
}