import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock next/headers for Next.js 15 async cookies() in unit test environment
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    getAll: () => [{ name: "sb-auth-token", value: "test-token" }],
    set: vi.fn(),
  })),
}));

describe("Supabase Integration Architecture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fail gracefully if environment variables are not set", async () => {
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const { createClient } = await import("@/lib/supabase/client");
    expect(() => createClient()).toThrow(/Missing Supabase environment variables/);

    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = origKey;
  });

  it("should initialize browser client when environment variables are set", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://lywhetzzwudjdpcdgdrq.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-placeholder-key";

    const { createClient } = await import("@/lib/supabase/client");
    const client = createClient();
    expect(client).toBeDefined();
    expect(client.auth).toBeDefined();
    expect(typeof client.from).toBe("function");
  });

  it("should initialize server client with async cookies when environment variables are set", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://lywhetzzwudjdpcdgdrq.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-placeholder-key";

    const { createClient } = await import("@/lib/supabase/server");
    const client = await createClient();
    expect(client).toBeDefined();
    expect(client.auth).toBeDefined();
    expect(typeof client.from).toBe("function");
  });
});
