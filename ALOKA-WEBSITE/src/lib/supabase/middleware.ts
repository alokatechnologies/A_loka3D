import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Updates user session cookie on incoming requests.
 * Ensures auth tokens stay refreshed across navigation.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  // Ignore if credentials are not provided or if placeholder key is present
  if (
    !supabaseUrl ||
    !supabaseKey ||
    supabaseKey === "YOUR_SUPABASE_PUBLISHABLE_KEY_HERE" ||
    supabaseKey.startsWith("YOUR_")
  ) {
    return supabaseResponse;
  }

  try {
    const pathname = request.nextUrl.pathname;
    const isProtectedAdminRoute =
      pathname.startsWith("/admin") && pathname !== "/admin/login";

    const cookies = request.cookies.getAll();
    const hasAuthCookie = cookies.some(
      (cookie) =>
        cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token")
    );

    // Fast path for unauthenticated requests: avoid remote Supabase Auth round-trip
    if (!hasAuthCookie) {
      if (isProtectedAdminRoute) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/admin/login";
        return NextResponse.redirect(redirectUrl);
      }
      return supabaseResponse;
    }

    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return cookies;
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options as CookieOptions)
          );
        },
      },
    });

    // Refreshes the auth token if expired
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Route Protection: Redirect unauthenticated or non-admin requests from /admin to /admin/login
    if (isProtectedAdminRoute) {
      if (!user) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/admin/login";
        return NextResponse.redirect(redirectUrl);
      }

      const { data: adminProfile } = await supabase
        .from("admin_profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (!adminProfile) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/admin/login";
        return NextResponse.redirect(redirectUrl);
      }
    }
  } catch (error) {
    // Auth failures (expired tokens, invalid keys, network issues) must never crash the website
    console.warn("[Supabase Middleware] Session check bypassed:", error);
  }

  return supabaseResponse;
}

