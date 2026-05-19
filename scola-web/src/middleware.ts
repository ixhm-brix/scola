import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const access = req.cookies.get("scola_access")?.value;
  const refresh = req.cookies.get("scola_refresh")?.value;
  const hasSession = !!access || !!refresh;

  if (pathname === "/") {
    return NextResponse.redirect(new URL(hasSession ? "/dashboard/director" : "/login", req.url));
  }

  if (pathname.startsWith("/dashboard") && !hasSession) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (PUBLIC_PATHS.includes(pathname) && hasSession) {
    return NextResponse.redirect(new URL("/dashboard/director", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/dashboard/:path*"],
};
