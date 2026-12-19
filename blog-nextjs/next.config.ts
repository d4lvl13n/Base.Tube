import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Include markdown/JSON content files read at ISR runtime (revalidate = 3600) in Vercel's
  // serverless trace so /thumbnails/[slug] and /for/[channel] never 404 after revalidation.
  outputFileTracingIncludes: {
    '/thumbnails/\\[slug\\]': ['./content/thumbnails/**/*'],
    '/for/\\[channel\\]': ['./content/for/**/*'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'wp.base.tube',
        port: '',
        pathname: '/wp-content/uploads/**',
      },
      // Creator pages (/creators/youtube): video thumbnails and channel avatars from YouTube.
      { protocol: 'https', hostname: 'i.ytimg.com', port: '', pathname: '/vi/**' },
      { protocol: 'https', hostname: 'yt3.googleusercontent.com', port: '', pathname: '/**' },
    ],
  },
  async headers() {
    return [
      // The private /for/<channel> pages and their images: never in a search engine.
      { source: '/for/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
  async redirects() {
    return [
      {
        source: '/12-youtube-thumbnail-rules-do-and-dont-examples',
        destination: '/blog/12-youtube-thumbnail-rules-do-and-dont-examples',
        permanent: true,
      },
      {
        source: '/how-to-make-a-youtube-thumbnail-step-by-step-2026',
        destination: '/blog/how-to-make-a-youtube-thumbnail-step-by-step-2026',
        permanent: true,
      },
      // The old thumbnail tool page: AI Thumbnails now has its landing page here.
      { source: '/tools/thumbnail-generator', destination: '/ai-thumbnails', permanent: true },
      // Modern Warfare 4 is covered on the Call of Duty page.
      { source: '/thumbnails/modern-warfare-4', destination: '/thumbnails/call-of-duty', permanent: true },
      // The creator pages live under /creators/youtube (room for other platforms later).
      { source: '/creators', destination: '/creators/youtube', permanent: true },
      // Pages of the old static site that still get visits (links on Facebook and elsewhere).
      { source: '/waiting.html', destination: '/ai-thumbnails', permanent: true },
      { source: '/Blogpost/tik-tok-growth.html', destination: '/blog/youtube-vs-tiktok-vs-instagram-what-actually-paid', permanent: true },
      { source: '/Blogpost/:path*', destination: '/blog', permanent: true },
      // Retired blog posts still indexed / receiving impressions in Google Search Console.
      { source: '/blog/5-free-low-cost-video-editing-tools-for', destination: '/blog', permanent: true },
      { source: '/blog/canon-r50v-vs-sony-zv-e10-vs-nikon', destination: '/blog', permanent: true },
      { source: '/blog/daws-for-creators-in-2025-ableton-logic-pro', destination: '/blog', permanent: true },
      { source: '/blog/the-creator-economy-landscape-report-15-tools-that', destination: '/tools', permanent: true },
      { source: '/blog/ai-creator-economy-2025-15-ai-tools-shaking', destination: '/blog/11-best-ai-video-thumbnail-generators-for-creators', permanent: true },
    ];
  },
};

export default nextConfig;
