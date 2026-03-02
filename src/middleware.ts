import { withAuth } from "next-auth/middleware";

export const runtime = "nodejs";

// Protect routes — redirect to /login if not authenticated
export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/listings/create/:path*",
    "/requests/:path*",
    "/chat/:path*",
    "/settings/:path*",
    "/onboarding",
  ],
};
