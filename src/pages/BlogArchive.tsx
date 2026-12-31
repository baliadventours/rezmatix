import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from '@/src/lib/firebase';
import { db } from '../lib/firebase';
import { BlogPost } from '../types';
import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { cn } from '../lib/utils';
import { useSettings } from '../lib/SettingsContext';
import { useTenant } from '../lib/TenantContext';
import { Helmet } from 'react-helmet-async';
import { formatPageTitle } from '../lib/seoUtils';
import { useDynamicPage } from '../hooks/useDynamicPage';
import DynamicPageLayout from '../components/DynamicPageLayout';
import SmartImage from '../components/SmartImage';

const SAAS_FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1527631746610-bca00a040d60?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
];

function getPostImage(post: BlogPost, idx = 0): string {
  const raw =
    post.featuredImage ||
    (post as any).coverImage ||
    (post as any).image ||
    '';
  if (raw && typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  return SAAS_FALLBACK_IMAGES[idx % SAAS_FALLBACK_IMAGES.length];
}

function formatPostDate(post: BlogPost, fallback = 'Recent'): string {
  const val: any =
    post.publishedAt ||
    post.createdAt ||
    (post as any).updatedAt ||
    (post as any).date;
  if (!val) return fallback;
  let d: Date | null = null;
  if (typeof val.toDate === 'function') {
    d = val.toDate();
  } else if (typeof val.seconds === 'number') {
    d = new Date(val.seconds * 1000);
  } else if (val instanceof Date) {
    d = val;
  } else if (typeof val === 'string' || typeof val === 'number') {
    const parsed = new Date(val);
    if (!isNaN(parsed.getTime())) d = parsed;
  }
  if (!d || isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function BlogArchive() {
  const { settings } = useSettings();
  const { isMaster, tenantId, tenant } = useTenant();
  const { pageData } = useDynamicPage('blog');
  const isSaaSBlog =
    isMaster ||
    !tenantId ||
    Boolean(tenant?.isSaaS) ||
    tenantId === 'global';
  const pageTitle = formatPageTitle(
    isSaaSBlog ? 'Tripbone Platform Blog & Updates' : 'Travel Stories', 
    settings?.siteName || (isSaaSBlog ? 'Tripbone' : 'Bali Adventours'), 
    settings?.pageTitleFormat
  );
  
  const themeMode = settings?.themeMode || 'default';
  const styleId = themeMode === 'custom' ? settings?.sectionStyles?.blogPage : 'default';

  const location = useLocation();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cat = params.get('category');
    if (cat) {
      setSelectedCategory(cat);
    } else {
      setSelectedCategory('All');
    }
  }, [location.search]);

  const categories = ['All', ...new Set(posts.map(post => post.category))].filter(Boolean);

  const filteredPosts = selectedCategory === 'All' 
    ? posts 
    : posts.filter(post => post.category === selectedCategory);

  useEffect(() => {
    const targetCollection = isSaaSBlog ? 'saas_posts' : 'posts';
    
    let q = query(
      collection(db, targetCollection),
      where('status', 'in', ['published', 'active'])
    );

    if (!isSaaSBlog && tenantId) {
      q = query(
        collection(db, 'posts'),
        where('tenantId', '==', tenantId),
        where('status', 'in', ['published', 'active'])
      );
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BlogPost));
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
      setPosts(postsData);
      setLoading(false);
    }, (error) => {
      console.error("[BlogArchive Snapshot Error]:", error);
      setLoading(false);
    });

    return unsubscribe;
  }, [isSaaSBlog, tenantId]);

  if (!isSaaSBlog && pageData && pageData.content) {
    return (
      <DynamicPageLayout
        fallbackTitle="Travel Stories"
        {...pageData}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Icons.Loader2 className="h-12 w-12 text-primary animate-spin" />
      </div>
    );
  }

  if (styleId === 'airbnb') {
    return (
      <div className="min-h-screen bg-white">
         <Helmet><title>{pageTitle}</title></Helmet>
         <div className="container mx-auto px-4 lg:px-8 pt-28 pb-20 max-w-7xl">
            <h1 className="text-3xl md:text-4xl font-bold text-[#1D1D1F] tracking-[-0.02em] mb-10">
              {isSaaSBlog ? 'Operator Growth & Platform Insights' : 'Travel Stories'}
            </h1>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
               {posts.map((post, idx) => (
                  <Link key={post.id} to={`/blog/${post.slug}`} className="group block">
                     <div className="relative aspect-square overflow-hidden rounded-3xl mb-4 border border-black/[0.06]">
                        <SmartImage 
                          src={getPostImage(post, idx)} 
                          fallbackSrc={SAAS_FALLBACK_IMAGES[idx % SAAS_FALLBACK_IMAGES.length]}
                          alt={post.title}
                          className="transition-opacity duration-300 group-hover:opacity-90" 
                          aspectRatio="square"
                        />
                     </div>
                     <h3 className="font-bold text-[#1D1D1F] group-hover:text-emerald-600 transition-colors leading-snug">{post.title}</h3>
                     <p className="text-[#6E6E73] text-sm mt-2 line-clamp-2 leading-relaxed">{post.excerpt}</p>
                  </Link>
               ))}
            </div>
         </div>
      </div>
    );
  }

  if (styleId === 'modern' || styleId === 'saas') {
     return (
        <div className="min-h-screen bg-[#F5F5F7]">
           <Helmet><title>{pageTitle}</title></Helmet>
           <div className="max-w-7xl mx-auto px-4 lg:px-8 pt-28 pb-24">
              <div className="mb-14">
                 <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-[#1D1D1F] tracking-[-0.03em] leading-[1.08] mb-6">The Journal</h1>
                 <div className="flex gap-2.5 overflow-x-auto pb-4 pt-6 border-t border-black/[0.08]">
                    {categories.map(cat => (
                       <button key={cat} onClick={() => setSelectedCategory(cat)} className={cn("px-4 py-2 rounded-full text-xs font-semibold border transition-all whitespace-nowrap cursor-pointer", selectedCategory === cat ? "bg-[#1D1D1F] text-white border-[#1D1D1F]" : "bg-white text-[#6E6E73] border-black/[0.08] hover:border-black/25 hover:text-[#1D1D1F]")}>{cat}</button>
                    ))}
                 </div>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
                 {filteredPosts.map((post, idx) => (
                    <Link key={post.id} to={`/blog/${post.slug}`} className="group bg-white p-4 rounded-3xl border border-black/[0.08] shadow-xs hover:border-black/20 transition-all flex flex-col">
                       <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-5">
                          <SmartImage 
                            src={getPostImage(post, idx)} 
                            fallbackSrc={SAAS_FALLBACK_IMAGES[idx % SAAS_FALLBACK_IMAGES.length]}
                            alt={post.title}
                            className="transition-opacity duration-300 group-hover:opacity-90" 
                            aspectRatio="auto"
                          />
                       </div>
                       <div className="px-2 pb-2 flex-1 flex flex-col">
                          <span className="text-xs font-semibold text-emerald-600 mb-2 block">{post.category}</span>
                          <h3 className="text-lg font-bold text-[#1D1D1F] tracking-[-0.01em] mb-4 line-clamp-2 leading-snug group-hover:text-emerald-600 transition-colors">{post.title}</h3>
                          <div className="mt-auto pt-4 border-t border-black/[0.06] flex items-center justify-between">
                             <span className="text-xs font-medium text-[#86868B] tabular-nums">{formatPostDate(post)}</span>
                             <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D1D1F] group-hover:text-emerald-600 transition-colors">
                               Read <Icons.ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                             </span>
                          </div>
                       </div>
                    </Link>
                 ))}
              </div>
           </div>
        </div>
     );
  }

  return (
    <div className="bg-white min-h-screen font-sans">
      <Helmet>
        <title>{pageTitle}</title>
        <meta
          name="description"
          content={
            isSaaSBlog
              ? 'Actionable growth strategies, operator tips, platform guides, and booking software comparisons from Tripbone.'
              : `Discover travel stories, tips, and inspiration for your next Bali adventure from the experts at ${settings?.siteName || 'Bali Adventours'}.`
          }
        />
      </Helmet>
      {/* Header Section */}
      <section className="pt-28 pb-12 text-center border-b border-black/[0.06] bg-[#F5F5F7]">
        <div className="max-w-7xl mx-auto px-6">
          <motion.h1 
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-[#1D1D1F] mb-4 tracking-[-0.03em]"
          >
            {isSaaSBlog ? "Operator Growth & Platform Insights" : (pageData?.title || "Travel Stories & Guides")}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="text-base md:text-lg text-[#6E6E73] max-w-2xl mx-auto leading-relaxed"
          >
            {isSaaSBlog
              ? "Actionable strategies, booking technology guides, and commission-free growth playbooks for modern tour & fleet operators"
              : (pageData?.subtitle || "Discover Bali through destination guides, route planning tips, and local insights")}
          </motion.p>
        </div>
      </section>

      {/* Category Filter */}
      <section className="py-5 border-b border-black/[0.06] sticky top-[72px] bg-white/90 backdrop-blur-md z-[40]">
        <div className="max-w-7xl mx-auto px-6 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
                  selectedCategory === cat 
                    ? "bg-[#1D1D1F] text-white" 
                    : "bg-[#F5F5F7] text-[#6E6E73] hover:bg-black/[0.06] hover:text-[#1D1D1F]"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Blog Content */}
      <section className="py-14 max-w-7xl mx-auto px-6">
        {filteredPosts.length > 0 ? (
          <div className="space-y-20">
            {/* Featured Articles */}
            {selectedCategory === 'All' && (
              <div>
                <h2 className="text-2xl font-bold text-[#1D1D1F] tracking-[-0.02em] mb-8">Featured Articles</h2>
                <div className="grid md:grid-cols-2 gap-10">
                  {posts.slice(0, 2).map((post, idx) => (
                    <motion.article 
                      key={post.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.08 }}
                      className="group"
                    >
                      <Link to={`/blog/${post.slug}`}>
                        <div className="relative aspect-[16/9] overflow-hidden rounded-3xl mb-5 border border-black/[0.08] shadow-xs">
                          <SmartImage 
                            src={getPostImage(post, idx)} 
                            fallbackSrc={SAAS_FALLBACK_IMAGES[idx % SAAS_FALLBACK_IMAGES.length]}
                            alt={post.title}
                            className="transition-opacity duration-300 group-hover:opacity-90"
                            aspectRatio="video"
                          />
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#6E6E73]">
                            <span className={isSaaSBlog ? "text-emerald-600" : "text-primary"}>{post.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                              <Icons.Calendar className="h-3.5 w-3.5 text-[#86868B]" />
                              {formatPostDate(post)}
                            </span>
                          </div>
                          <h3 className={cn("text-2xl md:text-3xl font-bold text-[#1D1D1F] transition-colors tracking-[-0.02em] leading-snug", isSaaSBlog ? "group-hover:text-emerald-600" : "group-hover:text-primary")}>
                            {post.title}
                          </h3>
                          <p className="text-[#6E6E73] text-base leading-relaxed line-clamp-2">
                            {post.excerpt}
                          </p>
                        </div>
                      </Link>
                    </motion.article>
                  ))}
                </div>
              </div>
            )}

            {/* Latest Articles Grid */}
            <div>
              <h2 className="text-2xl font-bold text-[#1D1D1F] tracking-[-0.02em] mb-8">
                {selectedCategory === 'All' ? 'Latest Articles' : `${selectedCategory} Articles`}
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                {(selectedCategory === 'All' ? filteredPosts.slice(2) : filteredPosts).map((post, idx) => (
                  <motion.article 
                    key={post.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.04 }}
                    className="flex flex-col group"
                  >
                    <Link to={`/blog/${post.slug}`} className="flex flex-col h-full">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl mb-5 border border-black/[0.08]">
                         <SmartImage 
                           src={getPostImage(post, idx + 2)} 
                           fallbackSrc={SAAS_FALLBACK_IMAGES[(idx + 2) % SAAS_FALLBACK_IMAGES.length]}
                           alt={post.title}
                           className="transition-opacity duration-300 group-hover:opacity-90"
                           aspectRatio="standard"
                         />
                      </div>
                      <div className="flex-1 flex flex-col">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#6E6E73] mb-2">
                          <span className={isSaaSBlog ? "text-emerald-600" : "text-primary"}>{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatPostDate(post)}</span>
                        </div>
                        <h3 className={cn("text-lg font-bold text-[#1D1D1F] tracking-[-0.01em] transition-colors leading-snug mb-2.5 line-clamp-2", isSaaSBlog ? "group-hover:text-emerald-600" : "group-hover:text-primary")}>
                          {post.title}
                        </h3>
                        <p className="text-sm text-[#6E6E73] leading-relaxed line-clamp-2 mb-4">
                          {post.excerpt}
                        </p>
                      </div>
                    </Link>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-28 text-center bg-[#F5F5F7] rounded-3xl border border-black/[0.06]">
             <Icons.Inbox className="h-12 w-12 text-[#86868B] mx-auto mb-4" />
             <h3 className="text-xl font-bold text-[#1D1D1F] mb-1.5 tracking-[-0.02em]">No Stories Yet</h3>
             <p className="text-sm text-[#6E6E73]">We are preparing new travel stories and guides. Check back soon.</p>
          </div>
        )}
      </section>

      {/* Newsletter Section */}
      <section className="max-w-7xl mx-auto px-6 mb-20">
         <div className="py-16 md:py-20 px-6 md:px-12 bg-[#0B0D11] rounded-3xl border border-white/[0.08] text-center">
            <div className="max-w-2xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 tracking-[-0.02em]">
                {isSaaSBlog ? "Scale Your Direct Bookings" : (pageData?.newsletterTitle || "Stay in the Loop")}
              </h2>
              <p className="text-slate-300 mb-8 text-base md:text-lg leading-relaxed">
                {isSaaSBlog
                  ? "Get zero-commission growth playbooks, operator tips, and Tripbone platform updates delivered straight to your inbox."
                  : (pageData?.newsletterSubtitle || "Get the latest travel guides and seasonal Bali offers delivered to your inbox.")}
              </p>
              <form className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto" onSubmit={(e) => e.preventDefault()}>
                 <input 
                   type="email" 
                   aria-label="Email address"
                   placeholder="Your email address" 
                   className="flex-1 px-5 py-3 rounded-full bg-white/[0.08] border border-white/[0.12] text-white placeholder:text-slate-400 focus:outline-none focus:bg-white/[0.12] focus:border-emerald-500 transition-all text-sm font-medium"
                 />
                 <button type="submit" className={cn("px-7 py-3 font-semibold rounded-full transition-all text-sm cursor-pointer", isSaaSBlog ? "bg-white text-[#1D1D1F] hover:bg-[#F5F5F7]" : "bg-primary text-white hover:brightness-95")}>
                   Subscribe
                 </button>
              </form>
            </div>
         </div>
      </section>
    </div>
  );
}
