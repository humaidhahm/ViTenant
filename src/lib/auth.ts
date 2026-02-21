import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { generateAlias } from "@/lib/alias";
import { Adapter } from "next-auth/adapters";

// Wrap the adapter so new users always get an alias at creation time
const baseAdapter = PrismaAdapter(prisma) as Adapter;
const customAdapter: Adapter = {
  ...baseAdapter,
  async createUser(data: Parameters<NonNullable<Adapter["createUser"]>>[0]) {
    let alias = "";
    let attempts = 0;
    while (attempts < 20) {
      alias = generateAlias();
      const conflict = await prisma.user.findUnique({ where: { alias } });
      if (!conflict) break;
      attempts++;
    }
    return baseAdapter.createUser!({ ...data, alias, verified: true } as any);
  },
};

export const authOptions: NextAuthOptions = {
  adapter: customAdapter,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          hd: "vitstudent.ac.in",
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Only hit the DB on first sign-in (user is populated) or explicit update trigger
      if (user || trigger === "update") {
        const userId = (user?.id ?? token.sub ?? token.id) as string | undefined;
        if (userId) {
          token.id = userId;
          const dbUser = await prisma.user.findUnique({
            where: { id: userId },
            select: {
              alias: true,
              verified: true,
              isBlocked: true,
              isNri: true,
              gender: true,
              yearOfStudy: true,
            },
          });
          token.alias = dbUser?.alias;
          token.verified = dbUser?.verified;
          token.isBlocked = dbUser?.isBlocked;
          token.isNri = dbUser?.isNri ?? false;
          token.gender = dbUser?.gender ?? null;
          token.yearOfStudy = dbUser?.yearOfStudy ?? null;
          token.onboardingComplete =
            dbUser?.gender != null && dbUser?.yearOfStudy != null;
        }
      }
      // Ensure id is always carried forward from token itself
      if (!token.id) token.id = token.sub;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as any;
        u.id = token.id ?? token.sub;
        u.alias = token.alias;
        u.verified = token.verified;
        u.isBlocked = token.isBlocked;
        u.isNri = token.isNri ?? false;
        u.gender = token.gender ?? null;
        u.yearOfStudy = token.yearOfStudy ?? null;
        u.onboardingComplete = token.onboardingComplete ?? false;
      }
      return session;
    },
    async signIn({ user }) {
      if (!user.email?.endsWith("@vitstudent.ac.in")) {
        return false;
      }
      return true;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
    newUser: "/onboarding",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
};

