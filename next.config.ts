import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Görselleri Vercel'in /_next/image optimizer'ından geçirmeden
    // doğrudan Cloudflare R2 public URL'sinden servis et.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-298ffe16269143d287a49f839a95013a.r2.dev',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**.r2.dev',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
