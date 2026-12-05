import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // برای Cloudflare Workers: Prisma نباید باندل شود تا نسخه‌ی مخصوص workerd انتخاب شود
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
