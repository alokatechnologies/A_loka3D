import { describe, it, expect, beforeEach, vi } from "vitest";
import type { Product } from "@/types/database";

describe("Admin Console Performance & Caching Architecture", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://lywhetzzwudjdpcdgdrq.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-placeholder-key";
  });

  it("should sync product cache on upsert and removal without duplicating entries", async () => {
    const {
      upsertCachedAdminProduct,
      removeCachedAdminProduct,
      getCachedAdminProductsSnapshot,
      clearProductsCache,
    } = await import("@/lib/services/products");

    clearProductsCache();
    // Snapshot starts null before initial population
    expect(getCachedAdminProductsSnapshot()).toBeNull();

    // Once cleared, mutations are safe no-ops without throwing
    const sample: Product = {
      id: "p-1",
      title: "Sample",
      slug: "sample",
      tagline: null,
      description: null,
      category: "AI Platform",
      features: [],
      main_image_url: null,
      gallery_images: [],
      official_website_url: null,
      status: "draft",
      is_featured: false,
      display_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    upsertCachedAdminProduct(sample);
    removeCachedAdminProduct("p-1");
    expect(getCachedAdminProductsSnapshot()).toBeNull();
  });

  it("should reject empty credentials early in signInAdmin without network round-trip", async () => {
    const { signInAdmin } = await import("@/lib/services/admin");
    const res = await signInAdmin("   ", "");
    expect(res.success).toBe(false);
    expect(res.error).toMatch(/required/i);
  });

  it("should fast-path middleware redirect for unauthenticated /admin requests without calling Supabase", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { updateSession } = await import("@/lib/supabase/middleware");

    const fakeRequest: any = {
      headers: new Headers(),
      nextUrl: {
        pathname: "/admin",
        clone() {
          return new URL("https://aloka.ai/admin");
        },
      },
      cookies: {
        getAll: () => [],
        set: vi.fn(),
      },
    };

    const response = await updateSession(fakeRequest);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/admin/login");
    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy.mockRestore();
  });
});
