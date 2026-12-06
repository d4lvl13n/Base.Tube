import Image from 'next/image';
import Link from 'next/link';
import NavBar from '@/components/v2/NavBar';
import Footer from '@/components/v2/Footer';
import ThumbnailIdeasStrip from '@/components/v2/thumbnail-pages/ThumbnailIdeasStrip';
import ReadingProgress from '@/components/v2/blog/ReadingProgress';
import {
  WordPressPost,
  getFeaturedImageUrl,
  getCleanTitle,
  formatDate,
  calculateReadingTime,
  getCategories,
  getTags,
  sanitizeContent,
} from '@/lib/wordpress';

interface BlogArticleProps {
  post: WordPressPost;
  slug: string;
}

/**
 * Splits sanitized article HTML before the 3rd <h2> (when at least 4 <h2> headings exist)
 * so we can place a single non-intrusive contextual CTA mid-article where engaged readers see it.
 */
function splitForMidCta(html: string): [string, string | null] {
  const matches = [...html.matchAll(/<h2\b/gi)];
  if (matches.length < 4) return [html, null];
  const cut = matches[2].index;
  if (cut === undefined || cut < 600) return [html, null];
  return [html.slice(0, cut), html.slice(cut)];
}

export default function BlogArticle({ post, slug }: BlogArticleProps) {
  const featuredImage = getFeaturedImageUrl(post);
  const cleanTitle = getCleanTitle(post);
  const formattedDate = formatDate(post.date);
  const readingTime = calculateReadingTime(post.content.rendered);
  const categories = getCategories(post);
  const tags = getTags(post);
  const postUrl = `https://base.tube/blog/${slug}`;

  const displayTags =
    tags.length > 0
      ? tags
      : categories.length > 0
      ? categories
      : [{ id: 1, name: 'YouTube', slug: 'youtube' }, { id: 2, name: 'Creator Economy', slug: 'creator-economy' }];

  // Cluster-aware CTA: match the post topic to the right funnel destination.
  const ctaHaystack = `${cleanTitle} ${categories.map((c) => c.name).join(' ')} ${tags
    .map((t) => t.name)
    .join(' ')}`.toLowerCase();
  const isThumbnailPost = /thumbnail|\bctr\b|click.?through|packaging|a\/b|title test/.test(ctaHaystack);
  const isMonetizePost =
    /patreon|monetiz|subscription|membership|revenue|income|content pass|ownership|sponsor|brand deal|\bfans?\b|sell/.test(
      ctaHaystack
    );
  const ctaVariant = isThumbnailPost ? 'thumbnail' : isMonetizePost ? 'monetize' : 'default';

  const sanitizedHtml = sanitizeContent(post.content.rendered);
  const [bodyTop, bodyBottom] = splitForMidCta(sanitizedHtml);

  return (
    <div className="v2-root">
      <div className="v2-grain" />
      <NavBar />

      <main>
        <ReadingProgress />

        {/* Article Header */}
        <header className="v2-article-header">
          {/* Breadcrumb */}
          <nav className="v2-article-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span className="v2-article-breadcrumb-sep" aria-hidden="true">›</span>
            <Link href="/blog">Blog</Link>
            <span className="v2-article-breadcrumb-sep" aria-hidden="true">›</span>
            <span>{cleanTitle}</span>
          </nav>

          {/* Category */}
          {categories.length > 0 && (
            <div className="v2-article-cat">{categories[0].name}</div>
          )}

          {/* Title */}
          <h1 className="v2-article-h1">{cleanTitle}</h1>

          {/* Meta */}
          <div className="v2-article-meta">
            <time dateTime={post.date}>{formattedDate}</time>
            <span className="v2-article-meta-sep">·</span>
            <span className="v2-article-meta-reading">{readingTime} min read</span>
          </div>
        </header>

        {/* Featured Image */}
        {featuredImage && (
          <div className="v2-article-feat-img">
            <Image
              src={featuredImage}
              alt={cleanTitle}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 900px"
            />
          </div>
        )}

        {/* Article Body */}
        <div className="v2-article-body">
          <article className="v2-prose">
            <div dangerouslySetInnerHTML={{ __html: bodyTop }} />

            {bodyBottom && (
              <aside className="v2-article-mid-cta" aria-label="Try Base.Tube">
                {ctaVariant === 'thumbnail' && (
                  <>
                    <div className="v2-article-mid-cta-eyebrow">AI YouTube Thumbnails</div>
                    <div className="v2-article-mid-cta-title">
                      Get 3 thumbnail ideas in your channel&apos;s style
                    </div>
                    <p className="v2-article-mid-cta-sub">
                      Paste your video link or script. Generate three Test &amp; Compare concepts with your face, or run a free channel audit first.
                    </p>
                    <div className="v2-article-mid-cta-actions">
                      <Link href="/ai-thumbnails" className="v2-btn v2-btn-primary">
                        Try AI Thumbnails →
                      </Link>
                      <Link href="/youtube-channel-audit" className="v2-btn v2-btn-ghost">
                        Free channel audit
                      </Link>
                    </div>
                  </>
                )}
                {ctaVariant === 'monetize' && (
                  <>
                    <div className="v2-article-mid-cta-eyebrow">Content Pass</div>
                    <div className="v2-article-mid-cta-title">
                      Keep 90% with a one-time fan pass
                    </div>
                    <p className="v2-article-mid-cta-sub">
                      No monthly churn. Fans pay once, own their access, and can transfer it — with a 5% creator royalty on resales.
                    </p>
                    <div className="v2-article-mid-cta-actions">
                      <Link href="/content-pass" className="v2-btn v2-btn-primary">
                        How Content Pass works →
                      </Link>
                      <Link href="/pricing" className="v2-btn v2-btn-ghost">
                        See pricing
                      </Link>
                    </div>
                  </>
                )}
                {ctaVariant === 'default' && (
                  <>
                    <div className="v2-article-mid-cta-eyebrow">Free YouTube Toolkit</div>
                    <div className="v2-article-mid-cta-title">
                      Done editing? Make sure viewers actually click.
                    </div>
                    <p className="v2-article-mid-cta-sub">
                      Run a free audit of your YouTube thumbnails and titles, or generate three new concepts in your channel&apos;s style.
                    </p>
                    <div className="v2-article-mid-cta-actions">
                      <Link href="/youtube-channel-audit" className="v2-btn v2-btn-primary">
                        Free channel audit →
                      </Link>
                      <Link href="/ai-thumbnails" className="v2-btn v2-btn-ghost">
                        Explore AI Thumbnails
                      </Link>
                    </div>
                  </>
                )}
              </aside>
            )}

            {bodyBottom && <div dangerouslySetInnerHTML={{ __html: bodyBottom }} />}
          </article>
        </div>

        {/* Article Footer */}
        <footer className="v2-article-footer">
          {/* Tags */}
          <div className="v2-article-tags">
            {displayTags.slice(0, 6).map((tag) => (
              <span key={tag.id} className="v2-article-tag">
                {tag.name}
              </span>
            ))}
          </div>

          {/* Share */}
          <div className="v2-article-share">
            <span className="v2-article-share-label">Share</span>
            <a
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(cleanTitle)}&via=base_tube`}
              className="v2-article-share-btn"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on X (Twitter)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`}
              className="v2-article-share-btn"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on LinkedIn"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`}
              className="v2-article-share-btn"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>
          </div>
        </footer>

        <div className="v2-sep" />

        {/* Article CTA — cluster-aware funnel */}
        <div className="v2-article-cta">
          <div className="v2-article-cta-box">
            {ctaVariant === 'thumbnail' && (
              <>
                <div className="v2-article-cta-title">
                  Your thumbnail is your pitch. Is it landing?
                </div>
                <p className="v2-article-cta-sub">
                  Make thumbnails with your face and your channel&apos;s style, then check the
                  result in your real YouTube numbers.
                </p>
                <Link href="/ai-thumbnails" className="v2-btn v2-btn-primary">
                  See AI Thumbnails →
                </Link>
                <Link href="/tools" className="v2-article-cta-alt">
                  Or try the free thumbnail tools →
                </Link>
              </>
            )}
            {ctaVariant === 'monetize' && (
              <>
                <div className="v2-article-cta-title">
                  Own your audience — don&apos;t rent it.
                </div>
                <p className="v2-article-cta-sub">
                  Content Passes let fans buy once and own their access. You keep 90%.
                </p>
                <Link href="/content-pass" className="v2-btn v2-btn-primary">
                  How Content Pass works →
                </Link>
                <Link href="/tools" className="v2-article-cta-alt">
                  Or try the free thumbnail tools →
                </Link>
              </>
            )}
            {ctaVariant === 'default' && (
              <>
                <div className="v2-article-cta-title">
                  Turn your next upload into more clicks.
                </div>
                <p className="v2-article-cta-sub">
                  Audit your thumbnails and titles for free, generate three Test &amp; Compare ideas in your channel&apos;s style, or monetize directly with Content Pass.
                </p>
                <Link href="/youtube-channel-audit" className="v2-btn v2-btn-primary">
                  Run free channel audit →
                </Link>
                <Link href="/ai-thumbnails" className="v2-article-cta-alt">
                  Or explore AI Thumbnails →
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Back to Blog */}
        <div className="v2-article-back">
          <Link href="/blog" className="v2-article-back-link">
            ← Back to Blog
          </Link>
        </div>
      </main>

      <div className="v2-sep" />
      <ThumbnailIdeasStrip />
      <Footer />
    </div>
  );
}
