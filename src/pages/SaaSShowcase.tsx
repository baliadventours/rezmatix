import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Globe, Layout, ArrowLeft, Layers, CheckCircle2, ArrowUpRight, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { db, collection, getDocs } from '../lib/firebase';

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
    <div className="min-h-screen bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-16 sm:pb-20 px-6 text-white">
        <div className="max-w-7xl mx-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[12.5px] font-medium text-white/80 hover:text-white bg-white/[0.06] border border-white/15 mb-8 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="text-left max-w-3xl">
            <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
              Customer Showcases · Live Operator Storefronts
            </p>
            <h1
              className="soc-display text-4xl sm:text-5xl md:text-[56px] font-semibold text-white tracking-[-0.032em] leading-[1.05] mb-5"
              style={{ textWrap: 'balance' }}
            >
              Live websites built with{' '}
              <span className="text-[#9AE600]">Rezmatix.</span>
            </h1>
            <p className="text-[16.5px] sm:text-[18px] text-white/72 leading-relaxed">
              Explore how local tour operators, private charter fleets, and excursion brands run direct, custom-branded booking engines powered by Rezmatix.
            </p>
          </div>
        </div>
      </section>

      {/* Directory Grid */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-[20px] border border-[#E3ECE8] overflow-hidden"
                >
                  <div className="h-48 bg-[#EFF5F2]" />
                  <div className="p-6 space-y-3">
                    <div className="h-4 bg-[#EFF5F2] rounded w-2/3" />
                    <div className="h-3 bg-[#EFF5F2] rounded w-5/6" />
                    <div className="h-3 bg-[#EFF5F2] rounded w-4/6" />
                  </div>
                </div>
              ))}
            </div>
          ) : showcases.length === 0 ? (
            <div className="text-center py-20 rounded-[22px] border border-[#E3ECE8] bg-[#F4F8F6] p-8 max-w-xl mx-auto">
              <Layout className="w-10 h-10 text-[#50655F]/40 mx-auto mb-4" />
              <h3 className="soc-display text-base font-semibold text-[#05231D] mb-1">
                Showcase directory is updating
              </h3>
              <p className="text-sm text-[#50655F] mb-6">
                Featured operator storefronts are curated here regularly. Please check back shortly.
              </p>
              <Link to="/" className="rz-btn-forest px-5 py-2.5 text-xs">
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
                  className="group flex flex-col justify-between bg-white rounded-[20px] border border-[#E3ECE8] overflow-hidden hover:border-[#126149]/50 hover:shadow-[0_16px_38px_-18px_rgba(5,35,29,0.18)] transition-all duration-200"
                >
                  <div>
                    <div className="w-full h-9 bg-[#F4F8F6] border-b border-[#E3ECE8] flex items-center px-4 justify-between">
                      <span className="text-[11px] font-mono text-[#50655F] truncate max-w-[200px]">
                        {item.url ? item.url.replace(/^https?:\/\//i, '') : 'client-site'}
                      </span>
                      <Globe className="w-3.5 h-3.5 text-[#126149]" />
                    </div>

                    <div className="relative h-52 w-full overflow-hidden bg-[#F4F8F6] border-b border-[#EBF2EE]">
                      {item.screenshotUrl ? (
                        <img
                          src={item.screenshotUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-[#50655F]/50">
                          <Layers className="w-9 h-9 stroke-1 text-[#50655F]/35" />
                          <span className="text-[11px] font-medium mt-2">Preview Pending</span>
                        </div>
                      )}
                    </div>

                    <div className="p-6 text-left">
                      <div className="flex items-center space-x-1.5 mb-2">
                        <h3 className="soc-display text-[17px] font-semibold text-[#05231D] truncate">
                          {item.title}
                        </h3>
                        <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                      </div>

                      <p className="text-[13px] text-[#50655F] leading-relaxed mb-4 line-clamp-3">
                        {item.description ||
                          'Verified Rezmatix travel partner workspace platform live site.'}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-1 text-left">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-xl bg-[#F4F8F6] hover:bg-[#05231D] text-[#05231D] hover:text-[#9AE600] border border-[#DCE7E2] hover:border-[#05231D] inline-flex items-center justify-center gap-2 text-[12.5px] font-semibold transition"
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

      {/* Deep Forest Closing CTA */}
      <section className="rz-hero-dark py-20 sm:py-24 px-6 text-white border-t border-white/10 mt-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Launch Your Brand
          </p>
          <h2
            className="soc-display text-3xl sm:text-4xl md:text-[44px] font-semibold tracking-[-0.03em] text-white mb-4"
            style={{ textWrap: 'balance' }}
          >
            Want your storefront{' '}
            <span className="text-[#9AE600]">featured here next?</span>
          </h2>
          <p className="text-[16px] text-white/72 mb-9">
            Create your Rezmatix workspace in two minutes and connect your own custom domain.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-7 py-3.5 text-[14.5px]">
              Start 7-Day Free Trial <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/features/design" className="rz-btn-outline-dark px-7 py-3.5 text-[14.5px]">
              Explore Design Engine <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
