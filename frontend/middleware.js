import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);

export async function middleware(req) {
  // user auth
  const token = req.cookies.get("auth")?.value;

  const protectedPaths = [
    "/dashboard",
    "/analytics",
    "/history",
    "/mock-test",
    "/grammar",
    "/practics",
    "/profile",
  ];

  const host = req.headers.get("host") ?? "localhost:3000";
  const protocol = req.headers.get("x-forwarded-proto") || "https";
  const baseUrl = `${protocol}://${host}`;

  if (protectedPaths.some((path) => req.nextUrl.pathname.startsWith(path))) {
    if (!token) {
      return NextResponse.redirect(new URL("/logout", baseUrl));
    }

    try {
      const { payload } = await jwtVerify(String(token), JWT_SECRET);
      const res = NextResponse.next();

      // Set user info in response header
      res.headers.set("x-user", JSON.stringify(payload));

      return res;
    } catch {
      return NextResponse.redirect(new URL("/logout", baseUrl));
    }
  }

  const adminToken = req.cookies.get("admin_auth")?.value;

  const adminProtectedPaths = [
    "/admin/dashboard",
    "/admin/content",
    "/admin/users",
  ];

  if (
    adminProtectedPaths.some((path) => req.nextUrl.pathname.startsWith(path))
  ) {
    if (!adminToken) {
      return NextResponse.redirect(new URL("/admin/logout", baseUrl));
    }

    try {
      const { payload } = await jwtVerify(String(adminToken), JWT_SECRET);
      const res = NextResponse.next();

      // Set user info in response header
      res.headers.set("x-admin", JSON.stringify(payload));

      return res;
    } catch {
      return NextResponse.redirect(new URL("/admin/logout", baseUrl));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/:path*"],
};
