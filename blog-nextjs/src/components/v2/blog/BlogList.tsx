import Image from 'next/image';
import Link from 'next/link';
import NavBar from '@/components/v2/NavBar';
import Footer from '@/components/v2/Footer';
import ThumbnailIdeasStrip from '@/components/v2/thumbnail-pages/ThumbnailIdeasStrip';

export interface BlogListItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  formattedDate: string;
  featuredImage: string;
  category: string | null;
}

interface BlogListProps {
  posts: BlogListItem[];
}

export default function BlogList({ posts }: BlogListProps) {
  const featuredPost = posts[0] ?? null;
  const gridPosts = posts.slice(1);

  return (
    <div className="v2-root">
      <div className="v2-grain" />
      <NavBar />
      <main>
        {/* Hero */}
        <section className="v2-blog-hero">
          <div className="v2-container">
            <p className="v2-label">The Blog</p>
            <h1 className="v2-blog-headline">
              Insights for the<br />
              <span>creator economy.</span>
            </h1>
            <p className="v2-blog-subhead">
              Guides, tools, and trends for YouTube, TikTok, and Instagram
              creators. Monetization strategies, AI workflows, and platform
              comparisons.
            </p>
          </div>
        </section>

        <div className="v2-sep" />

        {/* Featured Post */}
        {featuredPost && (
          <div className="v2-container">
            <div>
              <Link href={`/blog/${featuredPost.slug}`} className="v2-blog-feat">
                <div className="v2-blog-feat-img">
                  <Image
                    src={featuredPost.featuredImage}
                    alt={featuredPost.title}
                    fill
                    className="v2-blog-feat-img-el"
                    priority
                    sizes="(max-width: 768px) 100vw, 1100px"
                  />
                </div>
                <div className="v2-blog-feat-overlay" />
                <div className="v2-blog-feat-body">
                  <div className="v2-blog-feat-eyebrow">
                    {featuredPost.category ?? 'Featured'}
                  </div>
                  <div className="v2-blog-feat-title">
                    {featuredPost.title}
                  </div>
                  <div className="v2-blog-feat-excerpt">
                    {featuredPost.excerpt.slice(0, 160)}
                    {featuredPost.excerpt.length > 160 ? '…' : ''}
                  </div>
                  <div className="v2-blog-feat-meta">
                    <span>{featuredPost.formattedDate}</span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        )}

        {/* Post Grid — all posts rendered in SSR HTML so older articles are never hidden behind JS pagination */}
        <section className="v2-blog-grid-section">
          <div className="v2-container">
            <div className="v2-blog-grid">
              {gridPosts.map((post) => (
                <article key={post.id} className="v2-blog-card">
                  <Link href={`/blog/${post.slug}`} className="v2-blog-card-link">
                    <div className="v2-blog-card-img-wrap">
                      <Image
                        src={post.featuredImage}
                        alt={post.title}
                        fill
                        className="v2-blog-card-img-el"
                        sizes="(max-width: 560px) 100vw, (max-width: 768px) 50vw, 33vw"
                      />
                    </div>
                    <div className="v2-blog-card-body">
                      {post.category && (
                        <span className="v2-blog-card-cat">
                          {post.category}
                        </span>
                      )}
                      <h2 className="v2-blog-card-title">
                        {post.title}
                      </h2>
                      <div className="v2-blog-card-excerpt">
                        {post.excerpt.slice(0, 100)}
                        {post.excerpt.length > 100 ? '…' : ''}
                      </div>
                      <div className="v2-blog-card-meta">
                        <span>{post.formattedDate}</span>
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <div className="v2-sep" />

        {/* CTA */}
        <section className="v2-blog-cta">
          <span className="v2-blog-cta-eyebrow">Join the platform</span>
          <h2 className="v2-blog-cta-headline">
            Ready to build your creator economy?
          </h2>
          <a
            href="https://beta.base.tube/sign-up"
            className="v2-btn v2-btn-primary"
            target="_blank"
            rel="noopener noreferrer"
          >
            Get Early Access →
          </a>
        </section>
      </main>

      <div className="v2-sep" />
      <ThumbnailIdeasStrip />
      <Footer />
    </div>
  );
}
