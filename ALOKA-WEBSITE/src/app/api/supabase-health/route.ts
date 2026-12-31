import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl) {
    return NextResponse.json(
      {
        status: "error",
        message: "NEXT_PUBLIC_SUPABASE_URL is not configured in .env.local",
      },
      { status: 500 }
    );
  }

  const isPlaceholderKey =
    !publishableKey ||
    publishableKey === "YOUR_SUPABASE_PUBLISHABLE_KEY_HERE" ||
    publishableKey.includes("YOUR-");

  if (isPlaceholderKey) {
    return NextResponse.json(
      {
        status: "pending_key",
        projectUrl: supabaseUrl,
        projectRef: "lywhetzzwudjdpcdgdrq",
        message:
          "Supabase client infrastructure configured. Awaiting the actual publishable API key in .env.local to complete authenticated queries.",
      },
      { status: 200 }
    );
  }

  try {
    // Probe the project health with the supplied key (publishable keys use apikey; legacy JWTs also pass Bearer)
    const headers: Record<string, string> = {
      apikey: publishableKey,
    };
    if (publishableKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${publishableKey}`;
    }
    const response = await fetch(`${supabaseUrl}/rest/v1/products?select=id&limit=1`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    return NextResponse.json({
      status: response.ok ? "connected" : "unauthorized",
      statusCode: response.status,
      projectUrl: supabaseUrl,
      projectRef: "lywhetzzwudjdpcdgdrq",
      message: response.ok
        ? "Successfully authenticated and connected to Supabase project!"
        : `Supabase responded with status ${response.status}`,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "network_error",
        message: error?.message || "Failed to contact Supabase URL",
      },
      { status: 502 }
    );
  }
}

