import { NextAuthOptions } from "next-auth";
import EmailProvider from "next-auth/providers/email";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { generateAlias } from "@/lib/alias";
import { Adapter } from "next-auth/adapters";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    EmailProvider({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM,
      maxAge: 24 * 60 * 60,
      async sendVerificationRequest({ identifier: email, url }) {
        // Only allow @vitstudent.ac.in
        if (!email.endsWith("@vitstudent.ac.in")) {
          throw new Error("Only @vitstudent.ac.in emails are allowed.");
        }
        const { createTransport } = await import("nodemailer");
        const transport = createTransport({
          host: process.env.EMAIL_SERVER_HOST,
          port: Number(process.env.EMAIL_SERVER_PORT),
          auth: {
            user: process.env.EMAIL_SERVER_USER,
            pass: process.env.EMAIL_SERVER_PASSWORD,
          },
        });
        await transport.sendMail({
          to: email,
          from: process.env.EMAIL_FROM,
          subject: "Sign in to ViTenant",
          text: `Click this link to sign in:\n\n${url}\n\nThis link expires in 24 hours.`,
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px;">
              <h2 style="color:#1d4ed8;">ViTenant – VIT Roommate Finder</h2>
              <p>Click the button below to sign in to your account.</p>
              <a href="${url}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0;">Sign in</a>
              <p style="color:#6b7280;font-size:13px;">This link expires in 24 hours. If you didn't request this, ignore this email.<br/>Only @vitstudent.ac.in emails are accepted.</p>
            </div>
          `,
        });
      },
    }),
    // OTP-based sign-in
    CredentialsProvider({
      id: "otp",
      name: "OTP",
      credentials: {
        email: { label: "Email", type: "email" },
        otp: { label: "Code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.otp) return null;
        const otpToken = await prisma.otpToken.findFirst({
          where: {
            email: credentials.email,
            token: credentials.otp,
            used: false,
            expires: { gt: new Date() },
          },
        });
        if (!otpToken) return null;
        // Mark token as used immediately
        await prisma.otpToken.update({
          where: { id: otpToken.id },
          data: { used: true },
        });
        // Find the user — create them if new (OTP signup path)
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });
        if (user) return { id: user.id, email: user.email };
        // New user — generate alias and create record
        let alias = "";
        let attempts = 0;
        while (attempts < 20) {
          alias = generateAlias();
          const conflict = await prisma.user.findUnique({ where: { alias } });
          if (!conflict) break;
          attempts++;
        }
        const newUser = await prisma.user.create({
          data: { email: credentials.email, alias, verified: true },
        });
        return { id: newUser.id, email: newUser.email };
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
      // Create user record if not exists
      const existing = await prisma.user.findUnique({
        where: { email: user.email },
      });
      if (!existing) {
        let alias = "";
        let attempts = 0;
        while (attempts < 20) {
          alias = generateAlias();
          const conflict = await prisma.user.findUnique({ where: { alias } });
          if (!conflict) break;
          attempts++;
        }
        await prisma.user.create({
          data: {
            id: user.id,
            email: user.email,
            alias,
            verified: true,
          },
        });
      } else {
        // Mark verified on login
        await prisma.user.update({
          where: { email: user.email },
          data: { verified: true },
        });
      }
      return true;
    },
  },
  pages: {
    signIn: "/login",
    verifyRequest: "/verify-email",
    error: "/login",
    newUser: "/onboarding",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
};

