import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

// Protect routes — redirect to /login if not authenticated
export default withAuth(
  function middleware(req: NextRequest) {
    const res = NextResponse.next();
    res.headers.set("x-pathname", req.nextUrl.pathname);
    return res;
  },
  {
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/listings/create/:path*",
    "/requests/:path*",
    "/chat/:path*",
    "/settings/:path*",
    "/onboarding",
    "/admin/:path*",
  ],
};
