import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
  async redirects() {
    // Short link to share the phone app.
    return [{ source: '/app', destination: '/booth/index.html?app=1', permanent: false }];
  },
  async headers() {
    return [
      ...['/admin/:path*','/login','/members/:path*','/api/admin/:path*','/api/members/:path*'].map(source=>({
        source, headers:[
          {key:'Cache-Control',value:'private, no-store'},
          {key:'X-Robots-Tag',value:'noindex, nofollow'},
        ]
      })),
      {source:'/sw.js',headers:[{key:'Cache-Control',value:'no-cache, must-revalidate'}]},
      {
        // Every page except the rhythm booth refuses to be framed.
        source: '/((?!booth/).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        // The booth is framed by the home page and the admin Booth tab, same origin only.
        source: '/booth/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
} satisfies NextConfig;
