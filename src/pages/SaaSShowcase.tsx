import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, ExternalLink, Globe, Layout, ArrowLeft, Layers, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';

export default function SaaSShowcase() {
  const [showcases, setShowcases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadShowcases() {
      try {
        const snap = await getDocs(collection(db, 'clientShowcase'));
        const list: any[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        // Sort by weight desc, then fallback to createdAt
        list.sort((a, b) => {
          const wA = a.weight || 0;
          const wB = b.weight || 0;
          if (wA !== wB) return wB - wA;
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        setShowcases(list);
      } catch (err) {
        console.error('Error loading showcases for directory page:', err);
      } finally {
        setLoading(false);
      }
    }
    loadShowcases();
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Soft Teal Sky Hero */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-16 px-6">
        <div className="max-w-7xl mx-auto">
          <Link
            to="/"
            className="soc-capsule-paper px-4 py-1.5 text-[12.5px] mb-8"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="text-left max-w-3xl">
            <p className="soc-eyebrow mb-4">Customer Showcases · Live Operator Storefronts</p>
            <h1
              className="soc-display text-4xl sm:text-5xl md:text-[54px] font-semibold text-[#0A0A0B] tracking-[-0.03em] leading-[1.06] mb-5"
              style={{ textWrap: 'balance' }}
            >
              <span className="text-[#0A0A0B]/46">Live websites</span> built with Tripbone.
            </h1>
            <p className="text-[17px] text-[#0A0A0B]/65 leading-relaxed">
              Explore how local tour operators, private charter fleets, and excursion brands run direct, custom-branded booking engines powered by Tripbone.
            </p>
          </div>
        </div>
      </section>

      {/* Directory Grid */}
      <section className="py-14 px-6">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="soc-card-flat overflow-hidden animate-pulse">
                  <div className="h-48 bg-[#EAECEF]" />
                  <div className="p-6 space-y-3">
                    <div className="h-4 bg-[#EAECEF] rounded w-2/3" />
                    <div className="h-3 bg-[#EAECEF] rounded w-5/6" />
                    <div className="h-3 bg-[#EAECEF] rounded w-4/6" />
                  </div>
                </div>
              ))}
            </div>
          ) : showcases.length === 0 ? (
            <div className="text-center py-20 soc-card-flat p-8 max-w-xl mx-auto">
              <Layout className="w-10 h-10 text-[#0A0A0B]/25 mx-auto mb-4" />
              <h3 className="soc-display text-base font-semibold text-[#0A0A0B] mb-1">Showcase directory is empty</h3>
              <p className="text-sm text-[#0A0A0B]/60 mb-6">Featured operator storefronts are curated here regularly. Please check back shortly.</p>
              <Link to="/" className="soc-capsule-ink px-5 py-2.5 text-xs">
                Return to Homepage
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {showcases.map((item, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                  key={item.id}
                  className="group flex flex-col justify-between soc-card-flat overflow-hidden hover:border-[#0A0A0B]/20 transition-all duration-200"
                >
                  <div>
                    {/* Minimal Browser Header */}
                    <div className="w-full h-9 bg-[#F8F9FB] border-b border-[#0A0A0B]/[0.06] flex items-center px-4 justify-between">
                      <span className="text-[11px] font-mono text-[#0A0A0B]/50 truncate max-w-[200px]">
                        {item.url ? item.url.replace(/^https?:\/\//i, '') : 'client-site'}
                      </span>
                      <Globe className="w-3.5 h-3.5 text-[#0D74CE]" />
                    </div>

                    {/* Screenshot Container */}
                    <div className="relative h-52 w-full overflow-hidden bg-[#F5F6F8] border-b border-[#0A0A0B]/[0.05]">
                      {item.screenshotUrl ? (
                        <img
                          src={item.screenshotUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-[#0A0A0B]/40">
                          <Layers className="w-9 h-9 stroke-1 text-[#0A0A0B]/25" />
                          <span className="text-[11px] font-medium mt-2">Preview Pending</span>
                        </div>
                      )}
                    </div>

                    {/* Content Area */}
                    <div className="p-6 text-left">
                      <div className="flex items-center space-x-1.5 mb-2">
                        <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] truncate">
                          {item.title}
                        </h3>
                        <CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" />
                      </div>

                      <p className="text-[13px] text-[#0A0A0B]/65 leading-relaxed mb-4 line-clamp-3">
                        {item.description || 'Verified Tripbone travel partner workspace platform live site.'}
                      </p>
                    </div>
                  </div>

                  {/* Footer Link Button */}
                  <div className="px-6 pb-6 pt-1 text-left">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full soc-capsule-paper py-2.5 px-4 justify-center text-[12.5px]"
                    >
                      <span>Visit Live Site</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6 border-t border-[#0A0A0B]/[0.06] mt-10">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Launch Your Brand</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Want your storefront</span> featured here next?
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Create your Tripbone workspace in two minutes and connect your own custom domain.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/pricing" className="soc-capsule-brand px-7 py-3.5 text-[14px]">
              Start 7-Day Free Trial
            </Link>
            <Link to="/features/design" className="soc-capsule-paper px-7 py-3.5 text-[14px]">
              Explore Design Engine
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
