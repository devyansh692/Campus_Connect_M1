# Campus Connect

A student networking app built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL + Prisma**, and **Google sign-in via NextAuth.js**. All mock data has been removed — posts, students, groups, notifications, and connections are all real rows in your own database, created by real signed-in users.

## 1. Prerequisites

- Node.js 18+
- A PostgreSQL database (local Postgres, [Neon](https://neon.tech), [Supabase](https://supabase.com), [Railway](https://railway.app), etc. all work)
- A Google Cloud project with an OAuth 2.0 Client ID

## 2. Create a Google OAuth client

1. Go to the [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → **Create Credentials → OAuth client ID**.
2. Application type: **Web application**.
3. **Authorized redirect URIs**, add:
   - `http://localhost:3000/api/auth/callback/google` (local dev)
   - `https://yourdomain.com/api/auth/callback/google` (production)
4. Copy the **Client ID** and **Client Secret**.

## 3. Configure environment variables

Copy `.env.example` to `.env` and fill it in:

```bash
cp .env.example .env
```

```
DATABASE_URL="postgresql://user:password@localhost:5432/campus_connect?schema=public"
NEXTAUTH_SECRET="a long random string"   # generate with: openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="xxxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="xxxx"
```

## 4. Install, migrate, run

```bash
npm install              # also runs `prisma generate` via postinstall
npx prisma migrate dev --name init   # creates all tables in your database
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`. Sign in with Google, complete the one-time onboarding (university, course, interests, username), and you're in.

Useful commands:

```bash
npm run db:studio    # visual DB browser (Prisma Studio)
npm run db:migrate   # create/apply a new migration after editing prisma/schema.prisma
npm run db:push      # push schema changes without creating a migration (good for prototyping)
```

## How auth works

- `prisma/schema.prisma` defines `User`, `Account`, `Session`, `VerificationToken` (NextAuth's required tables) plus the app's own models.
- `lib/auth.ts` configures NextAuth with the Google provider + Prisma adapter, using JWT sessions so `middleware.ts` can protect routes at the edge.
- `middleware.ts` redirects signed-out visitors to `/login`, and signed-in-but-not-onboarded users to `/onboarding`.
- After a user finishes `/onboarding`, `POST /api/onboarding` sets `username`, `university`, `course`, `year`, `interests`, and `onboardingComplete: true` on their row, then the client calls `update()` from `next-auth/react` to refresh the JWT.

## Data model

```
User            Google-authenticated account + profile fields
Post            authored by a User, optionally inside a Group
Comment         threaded (self-referential parentId), belongs to a Post
PostLike        one row per (post, user)
CommentReaction like/dislike, one row per (comment, user)
Group           name/category/description, created by a User
GroupMember     join table for group membership
Notification    recipient + actor + type + content
Connection      requester -> recipient, status: pending/accepted/declined
```

All of the API routes live under `app/api/**` and use `lib/session.ts`'s `requireCurrentUser()` to enforce that mutations (posting, liking, joining, connecting, etc.) come from an authenticated user.

## Project structure

```
app/
  layout.tsx              Root layout — session, theme, toasts, navbar, footer
  page.tsx                Home feed (fetches /api/posts)
  login/page.tsx          Google sign-in
  onboarding/page.tsx     4-step onboarding wizard -> POST /api/onboarding
  network/page.tsx        Student discovery (fetches /api/students)
  profile/page.tsx        Your profile (fetches /api/profile, /api/posts, /api/groups, /api/connections/accepted)
  groups/page.tsx         Group directory (fetches /api/groups)
  groups/[id]/page.tsx    Group detail (fetches /api/groups/[id], /api/posts?groupId=)
  notifications/page.tsx  Notifications + connection requests
  settings/page.tsx       Theme, privacy, account (sign out / delete account)
  api/                    All backend routes (see above)

components/               UI components, now wired to the API routes instead of lib/mockData
lib/
  auth.ts                 NextAuth config
  prisma.ts               Prisma client singleton
  session.ts              getCurrentUser() / requireCurrentUser() helpers
  serialize.ts            Prisma row -> frontend shape helpers
  constants.ts             Static reference lists (universities, interests) for onboarding dropdowns
  types.ts                Shared TypeScript types
prisma/
  schema.prisma           Full data model
  seed.ts                 Intentionally empty — no mock data ships with this app
```

## Notes

- Profile photos come from the signed-in Google account; there's no image-upload storage wired up yet (would need S3/Cloudinary/UploadThing etc. if you want custom avatars or post images).
- Group "Events" tab has no backing model yet — it's an empty state waiting for an `Event` model if you want to build that out.
- This sandbox couldn't reach `binaries.prisma.sh` to download the Prisma engine, so `prisma generate` / `migrate` haven't been run here — do that locally as described above.
