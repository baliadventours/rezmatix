import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, where, orderBy, limit, onSnapshot } from '@/src/lib/firebase';
import { BlogPost } from '../../types';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, User } from 'lucide-react';
import SmartImage from '../SmartImage';

import { useSettings } from '../../lib/SettingsContext';

export default function BlogSection() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const { builderSettings } = useSettings();

  const styleId = builderSettings?.blocks.find(b => b.id === 'blog')?.design || 'carousel';

  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      where('status', 'in', ['published', 'active'])
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postsData = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as BlogPost));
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
      setPosts(postsData.slice(0, 3));
    }, (error) => {
      console.error("[BlogSection Snapshot Error]:", error);
    });
    return unsubscribe;
  }, []);

  const renderContent = () => {
    switch (styleId) {
      case 'grid':
        return (
          <section className="container mx-auto px-4 py-16 lg:px-8">
            <div className="flex items-center justify-between mb-8">
               <h2 className="text-2xl font-semibold text-slate-950 tracking-tight">Inspiration for your next trip</h2>
               <Link to="/blog" className="text-sm font-semibold text-slate-900 hover:text-primary transition-colors">Explore all</Link>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
               {posts.map(post => (
                  <Link key={post.id} to={`/blog/${post.slug}`} className="group block">
                     <div className="relative aspect-[4/3] overflow-hidden rounded-2xl mb-3.5 bg-slate-100">
                        <SmartImage src={post.featuredImage} alt={post.title} className="group-hover:scale-[1.03] transition-transform duration-500" />
                     </div>
                     <h3 className="font-semibold text-slate-900 group-hover:text-primary transition-colors line-clamp-2">{post.title}</h3>
                  </Link>
               ))}
            </div>
          </section>
        );

      case 'modern-dark':
        return (
          <section className="py-20 bg-slate-950 overflow-hidden">
             <div className="container mx-auto px-4 lg:px-8">
                <div className="mb-12">
                   <p className="text-slate-400 font-medium tracking-[0.16em] uppercase text-xs mb-2">Travel Journal</p>
                   <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight">Field Notes &amp; Guides</h2>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                   {posts.map(post => (
                      <Link key={post.id} to={`/blog/${post.slug}`} className="group relative bg-white/5 rounded-2xl p-4 flex flex-col hover:bg-white/8 transition-colors border border-white/10">
                         <div className="relative aspect-[16/10] overflow-hidden rounded-xl mb-5 bg-slate-900">
                            <SmartImage src={post.featuredImage} alt={post.title} className="group-hover:scale-[1.03] transition-transform duration-500" />
                         </div>
                         <div className="px-1 pb-2 flex-1 flex flex-col justify-between">
                            <h3 className="text-lg font-semibold text-white mb-4 line-clamp-2 leading-snug">{post.title}</h3>
                            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                               <span>{post.category || 'Guide'}</span>
                               <span className="inline-flex items-center gap-1 text-white font-medium">Read <ArrowRight className="h-3.5 w-3.5" /></span>
                            </div>
                         </div>
                      </Link>
                   ))}
                </div>
             </div>
          </section>
        );

      case 'list':
        return (
          <section className="container mx-auto px-4 py-20 border-b border-slate-200/70">
             <div className="grid lg:grid-cols-4 gap-12">
                <div className="lg:col-span-1">
                   <span className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400 mb-3 block">Journal</span>
                   <h2 className="text-3xl font-semibold text-slate-950 tracking-tight leading-tight mb-5">Recent Dispatches</h2>
                   <Link to="/blog" className="text-sm font-semibold text-slate-900 border-b border-slate-900 pb-0.5 hover:text-primary hover:border-primary transition-colors">All articles</Link>
                </div>
                <div className="lg:col-span-3 grid md:grid-cols-3 gap-10">
                   {posts.map(post => (
                      <Link key={post.id} to={`/blog/${post.slug}`} className="group border-l border-slate-200 pl-6">
                         <span className="text-xs font-medium text-slate-400 mb-2 block">{post.category || 'Travel Guide'}</span>
                         <h3 className="text-base font-semibold text-slate-900 mb-4 line-clamp-3 leading-snug group-hover:text-primary transition-colors">{post.title}</h3>
                         <span className="text-xs font-medium text-slate-500 group-hover:text-slate-900 transition-colors">Read article →</span>
                      </Link>
                   ))}
                </div>
             </div>
          </section>
        );

      case 'premium-serif':
        return (
          <section className="py-20 bg-[#faf8f5]">
             <div className="container mx-auto px-4 lg:px-8">
                <div className="text-center mb-14">
                   <h2 className="text-3xl md:text-4xl font-serif text-stone-900">Editorial Journal</h2>
                </div>
                <div className="grid md:grid-cols-3 gap-10">
                   {posts.map(post => (
                      <Link key={post.id} to={`/blog/${post.slug}`} className="group block">
                         <div className="aspect-[4/5] rounded-2xl overflow-hidden mb-5 bg-stone-200">
                            <SmartImage src={post.featuredImage} alt={post.title} className="group-hover:scale-[1.03] transition-transform duration-700" />
                         </div>
                         <h3 className="text-lg font-serif text-stone-900 text-center px-2 leading-snug group-hover:text-primary transition-colors line-clamp-2">
                           {post.title}
                         </h3>
                      </Link>
                   ))}
                </div>
             </div>
          </section>
        );

      case 'saas-clean':
        return (
          <section className="py-20 bg-slate-50/70 border-t border-slate-200/70">
             <div className="container mx-auto px-4 lg:px-8">
                <div className="flex items-center justify-between mb-10">
                   <h2 className="text-2xl md:text-3xl font-semibold text-slate-950 tracking-tight">Travel Guides &amp; Tips</h2>
                   <Link to="/blog" className="text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors">View all →</Link>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                   {posts.map(post => (
                      <Link key={post.id} to={`/blog/${post.slug}`} className="bg-white p-6 rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:shadow-sm transition-all group flex flex-col justify-between">
                         <div>
                            <span className="text-xs font-medium text-slate-500 mb-2 block">{post.category || 'Guide'}</span>
                            <h3 className="text-lg font-semibold text-slate-900 mb-4 leading-snug group-hover:text-primary transition-colors line-clamp-2">{post.title}</h3>
                         </div>
                         <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 group-hover:text-slate-950">
                            <span>Read article</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                         </div>
                      </Link>
                   ))}
                </div>
             </div>
          </section>
        );

      default:
        return (
          <section className="container mx-auto px-4 py-16 md:py-20 lg:px-8 bg-white overflow-hidden">
            <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-2">Travel Journal</p>
                <h2 className="text-3xl md:text-4xl font-semibold text-slate-950 tracking-tight leading-tight">Travel Inspiration</h2>
                <p className="mt-2 text-slate-500 text-base">Local guides, seasonal itineraries, and stories from our team.</p>
              </div>
              <Link to="/blog" className="inline-flex items-center gap-1.5 text-slate-900 font-semibold text-sm group hover:text-primary transition-colors shrink-0">
                <span>Read all articles</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
    
            <div className="grid gap-8 md:grid-cols-3">
              {posts.map((post) => (
                <Link key={post.id} to={`/blog/${post.slug}`} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl mb-4 bg-slate-100">
                    <SmartImage 
                      src={post.featuredImage || `https://picsum.photos/seed/${post.slug}/800/600`}
                      alt={post.title}
                      className="group-hover:scale-[1.03] transition-transform duration-500"
                      aspectRatio="auto"
                      width={600}
                      quality={80}
                    />
                  </div>
                  
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {post.category && (
                        <>
                          <span className="font-medium text-slate-700">{post.category}</span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                        </>
                      )}
                      <span>{post.publishedAt?.toDate ? post.publishedAt.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span>{post.author || 'Editorial Team'}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-950 group-hover:text-primary transition-colors tracking-tight leading-snug line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
    }
  };

  return renderContent();
}
