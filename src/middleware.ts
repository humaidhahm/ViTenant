import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

// Protect routes — redirect to /login if not authenticated
export default withAuth(
  function middleware(req: NextRequest) {
    // Forward the pathname as a request header so server components can read it
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-pathname", req.nextUrl.pathname);
    return NextResponse.next({ request: { headers: requestHeaders } });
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
    "/predict",
    // Admin portal routes — excludes /admin/login so that page stays accessible
    "/admin/listings/:path*",
    "/admin/users/:path*",
    "/admin/feedback/:path*",
  ],
};
