import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, getDocs, limit, orderBy } from '@/src/lib/firebase';
import { db } from '../lib/firebase';
import { BlogPost, Tour } from '../types';
import TourCard from '../components/TourCard';
import { motion } from 'motion/react';
import * as Icons from 'lucide-react';
import { cn } from '../lib/utils';
import SmartImage from '../components/SmartImage';

import { Helmet } from 'react-helmet-async';
import { generateBlogSchema } from '../lib/seoUtils';
import { useSettings } from '../lib/SettingsContext';
import { useTenant } from '../lib/TenantContext';

function splitHtmlContent(html: string): [string, string] {
  if (!html) return ['', ''];
  const regex = /<\/p>/gi;
  const matches = [...html.matchAll(regex)];
  
  if (matches.length <= 2) {
    return [html, ''];
  }
  
  const midMatchIndex = Math.floor(matches.length / 2);
  const midMatch = matches[midMatchIndex];
  if (!midMatch || midMatch.index === undefined) {
    return [html, ''];
  }

  const splitPosition = midMatch.index + 4; // safety check: index is present
  const first = html.substring(0, splitPosition);
  const second = html.substring(splitPosition);
  
  return [first, second];
}

export default function BlogPostDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSettings();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [recentPosts, setRecentPosts] = useState<BlogPost[]>([]);
  const [allCategories, setAllCategories] = useState<{name: string, count: number}[]>([]);
  const [toc, setToc] = useState<{ level: number; text: string; id: string }[]>([]);
  const [isTocOpen, setIsTocOpen] = useState(true);
  const [matchedTours, setMatchedTours] = useState<Tour[]>([]);
  const contentRef = useRef<HTMLDivElement>(null);

  const { isMaster, tenantId, tenant } = useTenant();
  const isSaaSBlog = isMaster || !tenantId || Boolean(tenant?.isSaaS) || tenantId === 'global';

  const siteUrl = window.location.origin;
  const siteName = settings?.siteName || (isSaaSBlog ? 'Rezmatix' : 'Bali Adventours');
  const blogSchema = post ? generateBlogSchema(post, siteUrl, settings) : null;

  const blogTitle = post ? 
    (settings?.blogTitleFormat || '{{title}} - {{siteName}}')
      .replace('{{title}}', post.title)
      .replace('{{siteName}}', siteName) : 
    siteName;

  const seoDescription = post?.excerpt || (post?.content ? post.content.replace(/<[^>]*>/g, '').slice(0, 160) : post?.title);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": siteUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Blog",
        "item": `${siteUrl}/blog`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": post?.title,
        "item": window.location.href
      }
    ]
  };

  useEffect(() => {
    const fetchPost = async () => {
      if (!slug) return;
      
      const primaryCollection = isSaaSBlog ? 'saas_posts' : 'posts';
      let q = query(
        collection(db, primaryCollection),
        where('slug', '==', slug),
        limit(1)
      );

      let querySnapshot = await getDocs(q);

      // Fallback check in posts if not found in saas_posts
      if (querySnapshot.empty && isSaaSBlog) {
        q = query(
          collection(db, 'posts'),
          where('slug', '==', slug),
          limit(1)
        );
        querySnapshot = await getDocs(q);
      }

      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        const data = doc.data();
        if (['published', 'active'].includes(data.status || '')) {
          setPost({ id: doc.id, ...data } as BlogPost);
        }
      }
      setLoading(false);
    };

    const fetchSidebarData = async () => {
      const targetCollection = isSaaSBlog ? 'saas_posts' : 'posts';
      const q = query(
        collection(db, targetCollection),
        where('status', 'in', ['published', 'active'])
      );
      const snapshot = await getDocs(q);
      const postsData = snapshot.docs.map(doc => doc.data() as BlogPost);
      postsData.sort((a, b) => {
        const getTimestampMillis = (val: any): number => {
          if (!val) return 0;
          if (typeof val.toMillis === "function") return val.toMillis();
          if (typeof val.seconds === "number") return val.seconds * 1000;
          if (val instanceof Date) return val.getTime();
          if (typeof val === "string" || typeof val === "number") return new Date(val).getTime() || 0;
          return 0;
        };
        return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
      });
      setRecentPosts(postsData.slice(0, 5));
      
      const counts: Record<string, number> = {};
      postsData.forEach(p => {
        if (p.category) counts[p.category] = (counts[p.category] || 0) + 1;
      });
      setAllCategories(Object.entries(counts).map(([name, count]) => ({ name, count })));
    };

    fetchPost();
    fetchSidebarData();
    window.scrollTo(0, 0);
  }, [slug, isSaaSBlog]);

  useEffect(() => {
    const fetchRelatedTours = async () => {
      if (!post) return;

      // Do not load tenant tours on Rezmatix SaaS blog posts
      if (isSaaSBlog || (post as any).isSaaS) {
        setMatchedTours([]);
        return;
      }

      try {
        const q = query(
          collection(db, 'tours'),
          where('status', 'in', ['published', 'active'])
        );
        const snapshot = await getDocs(q);
        const allTours = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tour));
        
        // Match attributes: tags, category, custom title tokens
        const searchTags = (post.tags || []).map(t => t.toLowerCase());
        const categoryKeyword = post.category ? post.category.toLowerCase() : '';
        const titleWords = post.title.toLowerCase()
          .replace(/[^\w\s]/g, '')
          .split(/\s+/)
          .filter(w => w.length > 3 && !['with', 'your', 'bali', 'tour', 'best', 'trip', 'travel', 'guide', 'from', 'each', 'what', 'where', 'when', 'them', 'that', 'this'].includes(w));
        
        const scoredTours = allTours.map(tour => {
          let score = 0;
          const tourTitleLower = tour.title.toLowerCase();
          const tourDescLower = tour.description ? tour.description.toLowerCase() : '';
          const tourHighlights = (tour.highlights || []).map(h => h.toLowerCase());
          
          // Match tags
          searchTags.forEach(tag => {
            if (tourTitleLower.includes(tag)) score += 5;
            if (tourDescLower.includes(tag)) score += 2;
            tourHighlights.forEach(h => {
              if (h.includes(tag)) score += 3;
            });
          });
          
          // Match category
          if (categoryKeyword) {
            if (tourTitleLower.includes(categoryKeyword)) score += 5;
            if (tourDescLower.includes(categoryKeyword)) score += 2;
          }
          
          // Match title words
          titleWords.forEach(word => {
            if (tourTitleLower.includes(word)) score += 4;
            if (tourDescLower.includes(word)) score += 1;
          });

          // Boost popular tours if there is matching affinity
          if (score > 0 && tour.isPopular) {
            score += 2;
          }
          
          // Boost higher rating tours
          if (score > 0 && tour.rating) {
            score += tour.rating / 5;
          }

          return { tour, score };
        });

        let finalSelection: Tour[] = [];
        const positivelyScored = scoredTours.filter(item => item.score > 0);
        
        if (positivelyScored.length > 0) {
          positivelyScored.sort((a, b) => b.score - a.score);
          finalSelection = positivelyScored.slice(0, 3).map(item => item.tour);
        }
        
        if (finalSelection.length < 3) {
          const popularTours = allTours
            .filter(t => !finalSelection.some(sel => sel.id === t.id))
            .sort((a, b) => {
              if (a.isPopular && !b.isPopular) return -1;
              if (!a.isPopular && b.isPopular) return 1;
              const ratingDiff = (b.rating || 0) - (a.rating || 0);
              if (ratingDiff !== 0) return ratingDiff;
              return (b.reviewsCount || 0) - (a.reviewsCount || 0);
            });
            
          const needed = 3 - finalSelection.length;
          finalSelection = [...finalSelection, ...popularTours.slice(0, needed)];
        }
        
        setMatchedTours(finalSelection.slice(0, 3));
      } catch (err) {
        console.error("Error fetching related tours for article:", err);
      }
    };
    
    fetchRelatedTours();
  }, [post]);

  // Extract TOC and assign IDs to headings after content is rendered
  useEffect(() => {
    if (!loading && post && contentRef.current) {
      const headingElements = contentRef.current.querySelectorAll('h1, h2, h3');
      const generatedToc: { level: number; text: string; id: string }[] = [];
      
      headingElements.forEach((el, index) => {
        const text = el.textContent || '';
        const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || `heading-${index}`;
        el.setAttribute('id', id);
        el.classList.add('scroll-mt-24'); // Add smooth scroll offset
        
        const level = parseInt(el.tagName.substring(1));
        generatedToc.push({ level, text, id });
      });
      
      setToc(generatedToc);
    }
  }, [loading, post]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7]">
        <Icons.Loader2 className={cn("h-10 w-10 animate-spin", isSaaSBlog ? "text-emerald-600" : "text-primary")} />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F7] p-6 text-center">
        <Icons.FileQuestion className="h-14 w-14 text-[#86868B] mb-5" />
        <h1 className="text-3xl font-semibold text-[#1D1D1F] mb-3 tracking-[-0.02em]">Article Not Found</h1>
        <p className="text-[#6E6E73] mb-8 max-w-md text-sm">The story you&apos;re looking for might have been moved or doesn&apos;t exist.</p>
        <Link
          to="/blog"
          className={cn(
            "px-6 py-3 font-semibold rounded-full text-sm transition-colors",
            isSaaSBlog ? "bg-[#1D1D1F] hover:bg-black text-white" : "bg-primary text-white hover:brightness-95"
          )}
        >
          Back to blog
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen font-sans">
      <Helmet>
        <title>{blogTitle}</title>
        <meta name="description" content={seoDescription} />
        <link rel="canonical" href={window.location.href} />
        <meta property="og:title" content={blogTitle} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:image" content={post.featuredImage || (post as any).coverImage || settings?.ogImage || settings?.heroImage || settings?.logoURL || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80"} />
        <meta property="og:url" content={window.location.href} />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={blogTitle} />
        <meta name="twitter:description" content={seoDescription} />
        <meta name="twitter:image" content={post.featuredImage || (post as any).coverImage || settings?.ogImage || settings?.heroImage || settings?.logoURL || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80"} />
        {blogSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema).replace(/</g, '\\u003c') }}
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
        />
      </Helmet>
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="pt-24 pb-4 bg-white border-b border-black/[0.06]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6E6E73]">
            <Link to="/" className={cn("transition-colors", isSaaSBlog ? "hover:text-emerald-600" : "hover:text-primary")}>Home</Link>
            <Icons.ChevronRight className="h-3.5 w-3.5 text-[#86868B]" />
            <Link to="/blog" className={cn("transition-colors", isSaaSBlog ? "hover:text-emerald-600" : "hover:text-primary")}>Blog</Link>
            <Icons.ChevronRight className="h-3.5 w-3.5 text-[#86868B]" />
            <span className="text-[#86868B] truncate max-w-xs">{post.title}</span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl"
          >
            <h1 className="text-3xl md:text-5xl font-semibold text-[#1D1D1F] mb-6 tracking-[-0.025em] leading-[1.1]">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-[#6E6E73]">
              <div className="flex items-center gap-2">
                <Icons.User className={cn("h-4 w-4", isSaaSBlog ? "text-emerald-600" : "text-primary")} />
                <span className="text-[#1D1D1F] font-semibold">{post.author || (isSaaSBlog ? 'Rezmatix Editorial' : 'Bali Adventours')}</span>
              </div>
              <span className="text-[#D2D2D7]" aria-hidden="true">·</span>
              <div className="flex items-center gap-2">
                <Icons.Calendar className={cn("h-4 w-4", isSaaSBlog ? "text-emerald-600" : "text-primary")} />
                <span className="tabular-nums">
                  {(() => {
                    const val: any = post.publishedAt || post.createdAt || (post as any).updatedAt;
                    if (!val) return 'Recent';
                    const d = typeof val.toDate === 'function' ? val.toDate() : typeof val.seconds === 'number' ? new Date(val.seconds * 1000) : new Date(val);
                    return !isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Recent';
                  })()}
                </span>
              </div>
              <span className="text-[#D2D2D7]" aria-hidden="true">·</span>
              <div className="flex items-center gap-2">
                <Icons.Clock className={cn("h-4 w-4", isSaaSBlog ? "text-emerald-600" : "text-primary")} />
                <span className="tabular-nums">{(post as any).readTime || '5 min read'}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Content & Sidebar */}
      <section className="pb-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-[1fr_320px] gap-14">
            {/* Left Column: Post Content */}
            <div className="space-y-10 min-w-0">
              <div className="aspect-[16/9] w-full rounded-3xl overflow-hidden border border-black/[0.08]">
                <SmartImage 
                  src={post.featuredImage || (post as any).coverImage || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80'} 
                  fallbackSrc="https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80"
                  alt={post.title}
                  aspectRatio="video"
                  width={1200}
                  quality={85}
                />
              </div>

              {(() => {
                const [firstHalf, secondHalf] = splitHtmlContent(post.content);
                return (
                  <div ref={contentRef} className="space-y-10">
                    <div 
                      className={cn(
                        "prose prose-lg max-w-none text-[#1D1D1F]/85 leading-[1.8] prose-headings:font-semibold prose-headings:text-[#1D1D1F] prose-headings:tracking-[-0.02em] prose-p:mb-6 prose-p:leading-relaxed prose-img:rounded-3xl prose-img:border prose-img:border-black/[0.08] prose-img:my-8 prose-ul:text-[15px] prose-li:my-1.5 prose-blockquote:border prose-blockquote:border-black/[0.06] prose-blockquote:bg-[#F5F5F7] prose-blockquote:py-5 prose-blockquote:px-7 prose-blockquote:rounded-2xl prose-blockquote:text-[#1D1D1F] prose-blockquote:not-italic prose-blockquote:font-medium",
                        isSaaSBlog ? "prose-emerald" : "prose-orange"
                      )}
                      dangerouslySetInnerHTML={{ __html: firstHalf }}
                    />

                    {matchedTours.length > 0 && (
                      <div className="my-10 bg-[#F5F5F7] border border-black/[0.06] rounded-3xl p-6 md:p-8 space-y-6">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                          <div>
                            <span className={cn("text-xs font-semibold uppercase tracking-[0.14em]", isSaaSBlog ? "text-emerald-600" : "text-primary")}>
                              Related Experiences
                            </span>
                            <h3 className="text-xl md:text-2xl font-semibold text-[#1D1D1F] mt-1.5 tracking-[-0.02em]">
                              Recommended Trips For Your Journey
                            </h3>
                          </div>
                          <p className="text-xs text-[#6E6E73] max-w-xs leading-relaxed">
                            Selected based on the destinations and activities covered in this guide.
                          </p>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                          {matchedTours.map((tour, index) => (
                            <TourCard key={tour.id} tour={tour} index={index} variant="modern" />
                          ))}
                        </div>
                      </div>
                    )}

                    {secondHalf && (
                      <div 
                        className={cn(
                          "prose prose-lg max-w-none text-[#1D1D1F]/85 leading-[1.8] prose-headings:font-semibold prose-headings:text-[#1D1D1F] prose-headings:tracking-[-0.02em] prose-p:mb-6 prose-p:leading-relaxed prose-img:rounded-3xl prose-img:border prose-img:border-black/[0.08] prose-img:my-8 prose-ul:text-[15px] prose-li:my-1.5 prose-blockquote:border prose-blockquote:border-black/[0.06] prose-blockquote:bg-[#F5F5F7] prose-blockquote:py-5 prose-blockquote:px-7 prose-blockquote:rounded-2xl prose-blockquote:text-[#1D1D1F] prose-blockquote:not-italic prose-blockquote:font-medium",
                          isSaaSBlog ? "prose-emerald" : "prose-orange"
                        )}
                        dangerouslySetInnerHTML={{ __html: secondHalf }}
                      />
                    )}
                  </div>
                );
              })()}

              {/* Tags */}
              {post.tags && post.tags.length > 0 && (
                <div className="pt-8 border-t border-black/[0.06] flex flex-wrap gap-2">
                  {post.tags.map(tag => (
                    <span
                      key={tag}
                      className={cn(
                        "px-3.5 py-1.5 bg-[#F5F5F7] text-[#1D1D1F] font-medium text-xs rounded-full border border-black/[0.06] transition-colors cursor-pointer",
                        isSaaSBlog ? "hover:text-emerald-600 hover:border-emerald-500/40" : "hover:text-primary hover:border-primary/40"
                      )}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Sidebar */}
            <aside className="space-y-10">
              {/* Table of Contents */}
              {toc.length > 0 && (
                <div className="border border-black/[0.08] rounded-2xl overflow-hidden bg-white">
                  <button 
                    type="button"
                    aria-expanded={isTocOpen}
                    onClick={() => setIsTocOpen(!isTocOpen)}
                    className="w-full px-5 py-4 bg-[#F5F5F7] flex items-center justify-between group cursor-pointer"
                  >
                    <h3 className="text-xs font-semibold text-[#1D1D1F] uppercase tracking-[0.14em]">Table of Contents</h3>
                    <Icons.ChevronDown className={cn("h-4 w-4 text-[#86868B] transition-transform group-hover:text-[#1D1D1F]", isTocOpen && "rotate-180")} />
                  </button>
                  <motion.div 
                    initial={false}
                    animate={{ height: isTocOpen ? 'auto' : 0, opacity: isTocOpen ? 1 : 0 }}
                    className="overflow-hidden"
                  >
                    <nav className="p-5 space-y-2.5 bg-white border-t border-black/[0.06]">
                      {toc.map((item, idx) => (
                        <a 
                          key={idx} 
                          href={`#${item.id}`}
                          className={cn(
                            "block text-sm font-medium transition-colors leading-snug",
                            isSaaSBlog ? "hover:text-emerald-600" : "hover:text-primary",
                            item.level === 3 ? "pl-4 text-[#6E6E73]" : (item.level === 1 ? "text-[#1D1D1F] font-semibold" : "text-[#1D1D1F]/80")
                          )}
                        >
                          {item.text}
                        </a>
                      ))}
                    </nav>
                  </motion.div>
                </div>
              )}

              {/* Categories Sidebar */}
              <div>
                <h3 className="text-xs font-semibold text-[#6E6E73] uppercase tracking-[0.14em] mb-4 flex items-center gap-3">
                  Categories
                  <div className="h-px flex-1 bg-black/[0.08]" />
                </h3>
                <div className="space-y-2.5">
                  {allCategories.map((cat, i) => (
                    <Link 
                      key={i} 
                      to={`/blog?category=${cat.name}`}
                      className={cn(
                        "flex items-center justify-between text-sm font-medium text-[#1D1D1F]/85 transition-colors py-1",
                        isSaaSBlog ? "hover:text-emerald-600" : "hover:text-primary"
                      )}
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-[#86868B] tabular-nums">{cat.count}</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recent Posts Sidebar */}
              <div>
                <h3 className="text-xs font-semibold text-[#6E6E73] uppercase tracking-[0.14em] mb-4 flex items-center gap-3">
                  Recent Posts
                  <div className="h-px flex-1 bg-black/[0.08]" />
                </h3>
                <div className="space-y-5">
                  {recentPosts.map((rPost, i) => (
                    <Link key={i} to={`/blog/${rPost.slug}`} className="block group">
                      <h4
                        className={cn(
                          "text-sm font-semibold text-[#1D1D1F] transition-colors leading-snug mb-1",
                          isSaaSBlog ? "group-hover:text-emerald-600" : "group-hover:text-primary"
                        )}
                      >
                        {rPost.title}
                      </h4>
                      <p className="text-xs font-medium text-[#6E6E73] tabular-nums">
                        {(() => {
                          const val: any = rPost.publishedAt || rPost.createdAt || (rPost as any).updatedAt;
                          if (!val) return 'Recent';
                          const d = typeof val.toDate === 'function' ? val.toDate() : typeof val.seconds === 'number' ? new Date(val.seconds * 1000) : new Date(val);
                          return !isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Recent';
                        })()}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Archives Sidebar */}
              <div>
                <h3 className="text-xs font-semibold text-[#6E6E73] uppercase tracking-[0.14em] mb-4 flex items-center gap-3">
                  Archives
                  <div className="h-px flex-1 bg-black/[0.08]" />
                </h3>
                <div className="space-y-2">
                  {['November 2025', 'September 2025', 'August 2025', 'July 2025', 'June 2025', 'May 2025', 'January 2025'].map((month, i) => (
                    <Link 
                      key={i} 
                      to="/blog"
                      className={cn(
                        "block text-sm font-medium text-[#1D1D1F]/85 transition-colors py-1",
                        isSaaSBlog ? "hover:text-emerald-600" : "hover:text-primary"
                      )}
                    >
                      {month}
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
