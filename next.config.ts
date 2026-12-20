import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: '*.supabase.co' },
      { protocol: 'https', hostname: 'v-o-h-audio.pages.dev' },
      { protocol: 'https', hostname: '162.35.107.134.sslip.io' },
      { protocol: 'https', hostname: 'cdn1.suno.ai' },
      { protocol: 'https', hostname: 'cdn2.suno.ai' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
    ],
  },
};

export default {
  ...nextConfig,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
} satisfies NextConfig;
