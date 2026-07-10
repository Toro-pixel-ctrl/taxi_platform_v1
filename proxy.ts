import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Next.js 16 renamed `middleware` → `proxy` (same mechanism, Node runtime by
// default). This guards every console route: unauthenticated visitors are sent
// to /sign-in, and it refreshes the Supabase auth cookies on each request.

// Public routes reachable without a session (the (auth) group + auth callbacks).
const PUBLIC_PATHS = ["/sign-in", "/sign-up", "/forgot-password", "/update-password"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const configured =
    url &&
    key &&
    url !== "https://your-project-id.supabase.co" &&
    key !== "your-supabase-anon-key-here";

  // No Supabase configured → local-only mode, don't gate anything.
  if (!configured) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: getUser() refreshes the session and must run before any redirect.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublic =
    path.startsWith("/auth") ||
    PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  // Unauthenticated user hitting a console route → sign-in.
  if (!user && !isPublic) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/sign-in";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  // Signed-in user hitting the sign-in / sign-up pages → console.
  if (user && (path === "/sign-in" || path === "/sign-up")) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: [
    // Run on everything except static assets and image files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico)$).*)",
  ],
};
