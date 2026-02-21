import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { generateAlias } from "@/lib/alias";
import { Adapter } from "next-auth/adapters";
import { randomUUID } from "crypto";

// Wrap the adapter so new users always get an alias at creation time.
// NOTE: We override createUser and linkAccount with direct Prisma calls instead
// of delegating to baseAdapter, because @auth/prisma-adapter v2 is designed for
// Auth.js v5 and passes extra fields (e.g. refresh_token_expires_in) that our
// next-auth v4 schema doesn't have — causing Prisma to throw OAuthCreateAccount.
const baseAdapter = PrismaAdapter(prisma) as Adapter;
const customAdapter: Adapter = {
  ...baseAdapter,

  async createUser(data: Parameters<NonNullable<Adapter["createUser"]>>[0]) {
    // Generate a unique alias
    let alias = "";
    let attempts = 0;
    while (attempts < 20) {
      const candidate = generateAlias();
      const conflict = await prisma.user.findUnique({ where: { alias: candidate } });
      if (!conflict) { alias = candidate; break; }
      attempts++;
    }
    // UUID fallback — guaranteed unique, user can change it later in Settings
    if (!alias) alias = `VIT_${randomUUID().replace(/-/g, "").slice(0, 10)}`;

    // Write directly — avoids v2 adapter injecting unknown fields into Prisma
    return prisma.user.create({
      data: {
        email: data.email,
        emailVerified: data.emailVerified ?? null,
        alias,
        verified: true,
      },
    }) as any;
  },

  async linkAccount(account: Parameters<NonNullable<Adapter["linkAccount"]>>[0]) {
    // Explicitly pick only the fields our Account schema defines so that any
    // extra fields the v2 adapter injects (e.g. refresh_token_expires_in) are
    // silently dropped instead of causing a Prisma unknown-field error.
    await prisma.account.create({
      data: {
        userId:            account.userId,
        type:              account.type,
        provider:          account.provider,
        providerAccountId: account.providerAccountId,
        refresh_token:     account.refresh_token   ?? null,
        access_token:      account.access_token    ?? null,
        expires_at:        account.expires_at      ?? null,
        token_type:        account.token_type      ?? null,
        scope:             account.scope           ?? null,
        id_token:          account.id_token        ?? null,
        session_state:     (account.session_state as string | null) ?? null,
      },
    });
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

