
import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),

  session: {
    strategy: "jwt",
  },

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,

      // Link an existing account when its email matches
      // the verified email returned by Google.
      allowDangerousEmailAccountLinking: true,

      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
  ],

  pages: {
    signIn: "/login",
  },

  callbacks: {
    async jwt({ token, user, trigger }) {
      // On sign-in, user is the DB user from the adapter.
      if (user) {
        token.id = user.id;

        // @ts-expect-error - fields exist on our Prisma User
        token.username = user.username;

        // @ts-expect-error
        token.onboardingComplete = user.onboardingComplete;
      }

      // Refresh token data when the client calls update().
      if (trigger === "update" && token.id) {
        const fresh = await prisma.user.findUnique({
          where: {
            id: token.id as string,
          },
        });

        if (fresh) {
          token.username = fresh.username;
          token.onboardingComplete = fresh.onboardingComplete;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string | null;
        session.user.onboardingComplete =
          token.onboardingComplete as boolean;
      }

      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};
