import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // ExerciseDB media CDN hosts vary; allow https images from anywhere but
      // only through next/image's optimizer with explicit sizes.
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
