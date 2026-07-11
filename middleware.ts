import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // Signed in but hasn't finished onboarding yet -> force onboarding,
    // except for the onboarding page itself and API/auth routes.
    if (
      token &&
      !token.onboardingComplete &&
      pathname !== "/onboarding" &&
      !pathname.startsWith("/api")
    ) {
      return NextResponse.redirect(new URL("/onboarding", req.url));
    }

    // Already onboarded -> no need to sit on the onboarding screen.
    if (token && token.onboardingComplete && pathname === "/onboarding") {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    /*
     * Protect everything except:
     * - /login (the sign-in page)
     * - /api/auth/* (NextAuth routes)
     * - static assets and Next internals
     */
    "/((?!login|api/auth|_next/static|_next/image|favicon.ico).*)",
  ],
};
