import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { clearProductsCache } from "@/lib/services/products";
import type { AdminProfile } from "@/types/database";

const ADMIN_CACHE_TTL_MS = 30_000;

let cachedAdmin: AdminProfile | null = null;
let cachedAt = 0;
let inFlightAdminCheck: Promise<{
  admin: AdminProfile | null;
  error: string | null;
}> | null = null;

/**
 * Synchronous in-memory cache lookup for non-sensitive admin profile metadata
 * (never stores credentials or tokens) to prevent blocking spinners on tab/page switches.
 */
export function getCachedAdminSnapshot(): AdminProfile | null {
  if (cachedAdmin && Date.now() - cachedAt < ADMIN_CACHE_TTL_MS) {
    return cachedAdmin;
  }
  return null;
}

export function clearAdminCache(): void {
  cachedAdmin = null;
  cachedAt = 0;
  inFlightAdminCheck = null;
}

/**
 * Browser: Sign in as administrator.
 */
export async function signInAdmin(
  email: string,
  password: string
): Promise<{ success: boolean; error: string | null }> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail || !password) {
    return { success: false, error: "Email and password are required." };
  }

  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (!data.user) {
      return { success: false, error: "No user returned from authentication" };
    }

    // Verify user is in admin_profiles (select only required columns)
    const { data: profile, error: profileError } = await supabase
      .from("admin_profiles")
      .select("id, email, role, created_at")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      clearAdminCache();
      return {
        success: false,
        error: "Access denied. Your account does not have administrator privileges.",
      };
    }

    cachedAdmin = profile as AdminProfile;
    cachedAt = Date.now();

    return { success: true, error: null };
  } catch (err: any) {
    clearAdminCache();
    return { success: false, error: err?.message || "Login failed" };
  }
}

/**
 * Browser: Sign out administrator and clear client caches.
 */
export async function signOutAdmin(): Promise<{ success: boolean; error: string | null }> {
  clearAdminCache();
  clearProductsCache();

  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || "Sign out failed" };
  }
}

/**
 * Browser: Get current authenticated admin session with short-TTL deduplication.
 */
export async function getCurrentAdmin(options?: {
  forceRefresh?: boolean;
}): Promise<{
  admin: AdminProfile | null;
  error: string | null;
}> {
  if (!options?.forceRefresh) {
    const fresh = getCachedAdminSnapshot();
    if (fresh) {
      return { admin: fresh, error: null };
    }
    if (inFlightAdminCheck) {
      return inFlightAdminCheck;
    }
  }

  const runCheck = async (): Promise<{
    admin: AdminProfile | null;
    error: string | null;
  }> => {
    try {
      const supabase = createBrowserClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        clearAdminCache();
        return { admin: null, error: null };
      }

      const { data: profile, error: profileError } = await supabase
        .from("admin_profiles")
        .select("id, email, role, created_at")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        clearAdminCache();
        return { admin: null, error: "Not an authorized administrator" };
      }

      cachedAdmin = profile as AdminProfile;
      cachedAt = Date.now();
      return { admin: cachedAdmin, error: null };
    } catch (err: any) {
      return { admin: null, error: err?.message || "Session check failed" };
    } finally {
      inFlightAdminCheck = null;
    }
  };

  inFlightAdminCheck = runCheck();
  return inFlightAdminCheck;
}
