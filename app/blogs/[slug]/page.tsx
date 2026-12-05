import { schemaDate } from "@/lib/structured-data";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { articleSummary } from "@/lib/blogs";
import React from "react";
import { siteUrl } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BlogArticleCard } from "@/components/BlogArticleCard";
import { BlogSiteFooter } from "@/components/BlogSiteFooter";
import { BlogSiteHeader } from "@/components/BlogSiteHeader";
import { SeoSchema } from "@/components/SeoSchema";
import {
  articleExcerpt,
  articleDescription,
  articleImage,
  articles,
  boxMarketingImages,
  categories,
  categoryCount,
  formatArticleDate,
  getArticle,
  getArticleById,
  getCategory,
  getCategoryArticles,
  getCategoryName,
} from "@/lib/blogs";

export function generateStaticParams() {
  const articleParams = articles.flatMap((article) => [
    { slug: article.slug },
    ...(article.previousSlugs || []).map((prev) => ({ slug: prev })),
  ]);
  const categoryParams = categories.map((category) => ({ slug: category.slug }));
  return [...articleParams, ...categoryParams];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  if (category) {
    return {
      title: `${category.name} | Sudarshan AI Labs`,
      description: category.description,
      alternates: { canonical: siteUrl(`/blogs/${category.slug}/`) },
      openGraph: { title: `${category.name} Articles`, description: category.description, type: "website", url: siteUrl(`/blogs/${category.slug}/`) },
    };
  }
  const article = getArticle(slug);
  if (!article) return {};
  const image = new URL(articleImage(article), siteUrl("/")).href;
  return {
    title: !article.indexable && (article.seoTitle || article.title).length < 20 ? `${article.title} | Archive review | Sudarshan AI Labs` : article.seoTitle || article.title,
    description: articleDescription(article),
    keywords: [article.primaryKeyword, ...(article.secondaryKeywords || [])],
    authors: [{ name: "Lucknow AI Digital Journey Editorial Desk", url: siteUrl("/") }],
    alternates: { canonical: siteUrl(`/blogs/${article.slug}/`) },
    robots: article.indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: article.seoTitle || article.title,
      description: articleDescription(article),
      type: "article",
      url: siteUrl(`/blogs/${article.slug}/`),
      publishedTime: article.date ?? undefined,
      modifiedTime: schemaDate(article.dateModified || article.updatedAt || article.date),
      authors: ["Lucknow AI Digital Journey Editorial Desk"],
      section: getCategoryName(article.category),
      images: [{ url: image, alt: article.coverAlt ?? article.title }],
    },
    twitter: { card: "summary_large_image", title: article.seoTitle || article.title, description: articleDescription(article), images: [image] },
  };
}

function RichText({ text }: { text: string }) {
  const officialLink = /(?:\*\*)?\[([^\]\r\n]+)\][ \t]*\((https:\/\/(?:sudarshan-ai\.com|www\.blogs\.vyapai\.in)(?:[/?#][^\s)]*)?)\)(?:\*\*)?/gi;
  const children: React.ReactNode[] = [];
  function addPlain(segment: string) {
    for (const piece of segment.split(/(https?:\/\/[^\s]+)/g)) {
      children.push(piece.startsWith("http") ? <a key={children.length} href={piece.replace(/[),.;]+$/, "")} target="_blank" rel="nofollow noreferrer">{piece}</a> : piece);
    }
  }
  let offset = 0;
  for (const match of text.matchAll(officialLink)) {
    addPlain(text.slice(offset, match.index));
    children.push(<a key={children.length} href={match[2]} target="_blank" rel="nofollow noreferrer">{match[1].replace(/\*\*/g, "")}</a>);
    offset = match.index + match[0].length;
  }
  addPlain(text.slice(offset));
  return <>{children}</>;
}

function CategoryPage({ slug }: { slug: string }) {
  const category = getCategory(slug)!;
  const items = getCategoryArticles(slug).sort((left, right) => (right.date ?? "").localeCompare(left.date ?? ""));
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: category.name,
    url: siteUrl(`/blogs/${category.slug}/`),
    description: category.description,
  };
  return (
    <main className="library-shell">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <SeoSchema type="breadcrumb" categorySlug={category.slug} />
      <BlogSiteHeader />
      <header className="category-hero">
        <nav className="library-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>›</span><Link href="/blogs/">Blogs &amp; Articles</Link><span>›</span><b>{category.name}</b></nav>
        <span className="library-kicker">CATEGORY · {items.length} ARTICLES</span>
        <h1>{category.name}</h1><p>{category.description}</p>
        {category.slug === "technology-security" && <p>Start with the guide that matches your next task: protecting an account, recovering access, or choosing a digital tool. Each article explains the steps, the limits of the feature, and the questions to ask before sharing information. These guides help small business owners and everyday users make informed choices about technology and online security.</p>}
      </header>
      <section className="category-listing" aria-labelledby="category-articles-title">
        <div className="library-section-heading"><span>TOPIC LIBRARY</span><h2 id="category-articles-title">Articles on {category.name}</h2></div>
        <div className="library-card-grid">{items.map((article) => <BlogArticleCard key={article.id} article={articleSummary(article)} />)}</div>
        <div className="related-category-links"><b>EXPLORE RELATED CATEGORIES</b>{categories.filter((item) => item.slug !== slug).slice(0, 5).map((item) => <Link key={item.slug} href={`/blogs/${item.slug}/`}>{item.name} · {categoryCount(item.slug)}</Link>)}</div>
      </section>
      <BlogSiteFooter />
    </main>
  );
}

function ArticlePage({ slug }: { slug: string }) {
  const article = getArticle(slug)!;
  const related = article.relatedIds.map(getArticleById).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const categoryName = getCategoryName(article.category);
  const firstParagraph = articleExcerpt(article);

  return (
    <main className="library-shell article-shell">
      <SeoSchema type="article" articleSlug={article.slug} />
      <SeoSchema type="breadcrumb" articleSlug={article.slug} />
      <BlogSiteHeader />
      <header className="article-hero">
        <nav className="library-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>›</span><Link href="/blogs/">Blogs &amp; Articles</Link><span>›</span><Link href={`/blogs/${article.category}/`}>{categoryName}</Link><span>›</span><b>Article</b></nav>
        <div className="article-hero-grid">
          <div>
            <div className="article-labels"><Link href={`/blogs/${article.category}/`}>{categoryName}</Link><span>POST #{article.id}</span>{!article.indexable && <b>{article.status === "draft" ? "DRAFT · NOINDEX" : "MANUAL REVIEW · NOINDEX"}</b>}</div>
            <h1>{article.title}</h1>
            <p className="article-deck">{firstParagraph}</p>
            <div className="article-byline"><span>LD</span><b>Lucknow AI Digital Journey<small>Editorial Desk</small></b><p><time dateTime={schemaDate(article.date)}>{formatArticleDate(article.date)}</time><span>{article.readingMinutes} min read</span><span>{article.wordCount.toLocaleString("en-IN")} words</span></p></div>
          </div>
          <figure><ResponsiveImage src={articleImage(article)} alt={article.coverAlt ?? article.title} fetchPriority="high" decoding="async" /><figcaption>{categoryName} · Archive story</figcaption></figure>
        </div>
      </header>

      <div className="article-layout">
        <aside className="article-sidebar">
          <span>ARTICLE MAP</span><h2>IN THIS STORY</h2>
          <p><b>Primary keyword</b>{article.primaryKeyword}</p>
          <p><b>Category</b><Link href={`/blogs/${article.category}/`}>{categoryName}</Link></p>
          <p><b>Original status</b>{article.status === "draft" ? "Draft in archive" : `Published ${formatArticleDate(article.date)}`}</p>
          {article.mediumUrl && <a className="sidebar-link" href={article.mediumUrl} target="_blank" rel="noreferrer">View original Medium post ↗</a>}

          <div className="sidebar-agency-box">
            <small>GROWTH ACCELERATOR</small>
            <h3>SUDARSHAN AI</h3>
            <p>
              Scale your brand with premier{" "}
              <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">Digital Marketing services</a>, high-ranking{" "}
              <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">SEO</a>, and result-focused{" "}
              <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">Social Media Marketing in Lucknow</a>. Partner with our{" "}
              <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">marketing agency</a> for predictable{" "}
              <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">Lead Generation</a>.
            </p>
            <a className="sidebar-cta" href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">SCALE WITH SUDARSHAN AI ↗</a>
          </div>
        </aside>
        <article className="article-content">
          {!article.indexable && <div className="review-notice"><b>ARCHIVE REVIEW NOTE</b><p>This entry is preserved for completeness but excluded from search indexing because the source marks it as a draft, placeholder, empty item or very short post. It needs an editorial review before canonical publication.</p></div>}
          {article.blocks.length ? article.blocks.map((block, index) => {
            const visualBreakpoint = Math.min(2, Math.max(1, Math.floor(article.blocks.length / 3)));
            const inlineVisual = index === visualBreakpoint && boxMarketingImages.length > 0 ? (
              <figure key="box-marketing-visual" className="article-inline-visual">
                <ResponsiveImage
                  sizes="(max-width: 1050px) calc(100vw - 48px), 760px"
                  src={boxMarketingImages[(article.id * 7) % boxMarketingImages.length]}
                  alt={`${article.title} - Sudarshan AI Marketing Visual`}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>
                  <span>SUDARSHAN AI GROWTH</span>
                  Discover the <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">best digital marketing services</a>, cutting-edge{" "}
                  <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">SEO</a>, and data-driven{" "}
                  <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">Lead Generation</a> systems engineered by Lucknow&apos;s leading{" "}
                  <a href="https://sudarshan-ai.com/" target="_blank" rel="noreferrer">marketing agency</a>.
                </figcaption>
              </figure>
            ) : null;

            if (block.type === "heading") return <React.Fragment key={index}><h2 key={index}>{block.text}</h2>{inlineVisual}</React.Fragment>;
            if (block.type === "quote") return <React.Fragment key={index}><blockquote key={index}>{block.text}</blockquote>{inlineVisual}</React.Fragment>;
            if (block.type === "list") return <React.Fragment key={index}><ul key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}><RichText text={item} /></li>)}</ul>{inlineVisual}</React.Fragment>;
            return <React.Fragment key={index}><p key={index}><RichText text={block.text} /></p>{inlineVisual}</React.Fragment>;
          }) : <div className="empty-article"><h2>Source content unavailable</h2><p>The PDF archive contains a record for this entry but no extractable article body. The URL is reserved so the article is not silently lost.</p></div>}

          <section className="article-author-box">
            <span>LD</span><div><small>EDITORIAL IDENTITY &amp; PUBLISHER</small><h2>Lucknow AI Digital Journey Editorial Desk</h2><p>Published from Lucknow, Uttar Pradesh by Vyapai and Sudarshan AI Labs, delivering practical AI adoption frameworks, SEO and local marketing playbooks, and modern retail strategies for MSMEs and small businesses across India.</p><Link href="/blogs/">VIEW ALL 140 ARTICLES ↗</Link></div>
          </section>
          <section className="article-pathways"><small>CONTINUE THE TOPIC</small><h2>Useful next reads</h2>{related.slice(0, 5).map((item) => <Link key={item.id} href={`/blogs/${item.slug}/`}><span>{getCategoryName(item.category)}</span><b>{item.title}</b><i>↗</i></Link>)}</section>
        </article>
      </div>

      <section className="related-articles"><div className="library-section-heading"><span>RELATED ARTICLES</span><h2>KEEP EXPLORING</h2></div><div className="library-card-grid">{related.slice(0, 3).map((item) => <BlogArticleCard key={item.id} article={articleSummary(item)} compact />)}</div></section>
      <BlogSiteFooter />
    </main>
  );
}

export default async function BlogOrCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (getCategory(slug)) return <CategoryPage slug={slug} />;
  const article = getArticle(slug);
  if (article) {
    if (article.slug !== slug) {
      permanentRedirect(`/blogs/${article.slug}/`);
    }
    return <ArticlePage slug={article.slug} />;
  }
  notFound();
}
