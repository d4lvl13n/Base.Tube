import { MetadataRoute } from 'next'
import { getAllPosts } from '@/lib/wordpress'
import { getThumbnailSitemapEntries } from '@/components/v2/thumbnail-pages/sitemap-entries'
import { getCreatorSitemapEntries } from '@/components/v2/creators/links'
import { getMakerSitemapEntries } from '@/components/v2/maker-pages/makers'
import { BACKGROUNDS } from '@/components/v2/thumbnail-backgrounds/backgrounds'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://base.tube'

  // Fetch all blog posts dynamically from WordPress first so /blog gets the latest post date.
  let blogPosts: MetadataRoute.Sitemap = []
  let latestBlogDate = new Date('2026-09-29')

  try {
    const posts = await getAllPosts()
    blogPosts = posts.map((post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.modified || post.date),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))
    if (posts.length > 0) {
      const latestTs = Math.max(...posts.map((p) => new Date(p.modified || p.date).getTime()))
      if (Number.isFinite(latestTs)) latestBlogDate = new Date(latestTs)
    }
  } catch (error) {
    console.error('Error fetching posts for sitemap:', error)
  }

  // Static pages (explicit dates: never new Date(), which causes search engines to ignore lastmod)
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date('2026-11-13'),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/content-pass`,
      lastModified: new Date('2026-10-26'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ai-thumbnails`,
      lastModified: new Date('2026-12-06'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date('2026-12-06'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: baseUrl + '/chatgpt',
      changeFrequency: 'monthly', priority: 0.8,
    },
    {
      url: baseUrl + '/chatgpt/fr',
      changeFrequency: 'monthly', priority: 0.7,
    },
    {
      url: `${baseUrl}/youtube-channel-audit`,
      lastModified: new Date('2026-09-30'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: new Date('2026-10-26'),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/ctr-optimizer`,
      lastModified: new Date('2026-10-26'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/youtube-thumbnail-size`,
      lastModified: new Date('2026-10-22'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tools/youtube-thumbnail-resizer`,
      lastModified: new Date('2026-09-29'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/youtube-thumbnail-preview`,
      lastModified: new Date('2026-09-29'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/youtube-thumbnail-tester`,
      lastModified: new Date('2026-09-29'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/youtube-title-checker`,
      lastModified: new Date('2026-09-29'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/tools/video-to-thumbnail`,
      lastModified: new Date('2026-09-29'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/tools/youtube-thumbnail-downloader`,
      lastModified: new Date('2026-10-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/youtube-banner-size`,
      lastModified: new Date('2026-10-26'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // Comparisons (content/compare). Listed by hand: the sitemap is refreshed on the server, where
    // the content/ folder is not available. Add each new file here.
    {
      url: `${baseUrl}/compare`,
      lastModified: new Date('2026-12-06'),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...[
      { path: '/compare/canva-youtube-thumbnail', updated: '2026-10-26' },
      { path: '/compare/pikzels-alternative', updated: '2026-12-06' },
      { path: '/compare/thumbnailcreator-alternative', updated: '2026-12-06' },
      { path: '/compare/thumbmagic-alternative', updated: '2026-12-06' },
      { path: '/compare/photoshop-youtube-thumbnail', updated: '2026-12-06' },
    ].map(({ path, updated }) => ({
      url: `${baseUrl}${path}`,
      lastModified: new Date(updated),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    {
      url: `${baseUrl}/youtube-thumbnail-fonts`,
      lastModified: new Date('2026-10-22'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    // Same rule as the page itself: listed only once every background image is real.
    ...(BACKGROUNDS.every((b) => !b.placeholder)
      ? [
          {
            url: `${baseUrl}/youtube-thumbnail-backgrounds`,
            lastModified: new Date('2026-10-22'),
            changeFrequency: 'monthly' as const,
            priority: 0.8,
          },
        ]
      : []),
    {
      url: `${baseUrl}/blog`,
      lastModified: latestBlogDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date('2026-12-06'),
      changeFrequency: 'yearly',
      priority: 0.2,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified: new Date('2026-04-14'),
      changeFrequency: 'yearly',
      priority: 0.2,
    },
  ]

  // /thumbnails hub + niche pages: only pages that are published AND complete
  // (enough gallery images, no placeholders...). Drafts are never listed.
  let thumbnailPages: MetadataRoute.Sitemap = []
  try {
    thumbnailPages = getThumbnailSitemapEntries(baseUrl)
  } catch (error) {
    console.error('Error loading /thumbnails pages for sitemap:', error)
  }

  // /creators/youtube pages: only live ones (status published + analysis written), read from
  // creators-index.json; the hub once enough of them are live. Drafts are never listed.
  let creatorPages: MetadataRoute.Sitemap = []
  try {
    creatorPages = getCreatorSitemapEntries(baseUrl)
  } catch (error) {
    console.error('Error loading /creators pages for sitemap:', error)
  }

  // /<game>-thumbnail-maker pages: published and their gallery live.
  const makerPages = getMakerSitemapEntries(baseUrl)

  return [...staticPages, ...makerPages, ...thumbnailPages, ...creatorPages, ...blogPosts]
}
