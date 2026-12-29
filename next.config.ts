import type { NextConfig } from "next";

function getSupabaseImagePatterns(): NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
> | null {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!projectUrl) return null;

  try {
    const url = new URL(projectUrl);

    const base = {
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port,
    };
    return [
      { ...base, pathname: "/storage/v1/object/sign/trade-charts/**" },
      { ...base, pathname: "/storage/v1/object/sign/playbook-media/**" },
    ];
  } catch {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a valid URL.");
  }
}

const supabaseImagePatterns = getSupabaseImagePatterns();

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
  images: {
    remotePatterns: supabaseImagePatterns ?? [],
  },
};

export default nextConfig;
