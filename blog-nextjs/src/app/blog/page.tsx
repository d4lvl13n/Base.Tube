import { Metadata } from 'next';
import {
  getAllPosts,
  getCleanTitle,
  getCleanExcerpt,
  getFeaturedImageUrl,
  formatDate,
  getCategories,
} from '@/lib/wordpress';
import BlogList, { type BlogListItem } from '@/components/v2/blog/BlogList';
import { BlogStructuredData, BlogPostListStructuredData } from '@/components/seo/StructuredData';

export const metadata: Metadata = {
  title: 'Creator Economy Blog',
  description: 'Guides, tools, and trends for YouTube, TikTok, and Instagram creators. Monetization strategies, AI workflows, and platform comparisons.',
  keywords: 'creator economy, YouTube monetization, TikTok creators, content creation tools, AI tools creators, creator income, platform comparison',
  authors: [{ name: 'Base.Tube Team', url: 'https://base.tube' }],
  openGraph: {
    title: 'Creator Economy Blog | Base.Tube',
    description: 'Guides, tools, and trends for YouTube, TikTok, and Instagram creators. Monetization strategies, AI workflows, and platform comparisons.',
    type: 'website',
    url: 'https://base.tube/blog',
    siteName: 'Base.Tube',
    images: [
      {
        url: 'https://base.tube/images/og-card.webp',
        width: 1200,
        height: 630,
        alt: 'Base.Tube Creator Economy Blog',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@base_tube',
    creator: '@base_tube',
    title: 'Creator Economy Blog | Base.Tube',
    description: 'Guides, tools, and trends for YouTube, TikTok, and Instagram creators. Monetization strategies, AI workflows, and platform comparisons.',
    images: ['https://base.tube/images/og-card.webp'],
  },
  alternates: {
    canonical: 'https://base.tube/blog',
    types: {
      'application/rss+xml': 'https://base.tube/feed.xml',
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
};

export default async function BlogV2Page() {
  const posts = await getAllPosts();

  // Pass only card fields to the client component: keeps WordPress _embedded/_links JSON
  // (~300 KB) out of the serialized RSC flight payload.
  const listPosts: BlogListItem[] = posts.map((post) => ({
    id: post.id,
    slug: post.slug,
    title: getCleanTitle(post),
    excerpt: getCleanExcerpt(post),
    formattedDate: formatDate(post.date),
    featuredImage: getFeaturedImageUrl(post),
    category: getCategories(post)[0]?.name ?? null,
  }));

  return (
    <>
      <BlogStructuredData />
      <BlogPostListStructuredData posts={posts} />
      <BlogList posts={listPosts} />
    </>
  );
}
