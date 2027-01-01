import React from 'react';
import { Link } from 'react-router-dom';
import {
  Network,
  DollarSign,
  Database,
  Server,
  Search,
  Globe,
  Users,
  CheckCircle2,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  FeatureSubnavBar,
  FeaturePreviewFrame,
  FeatureClosingCTA,
} from '../../components/SaaS/FeatureSubpageChrome';

export default function InfrastructureFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-32 sm:pb-40 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="mb-8 flex justify-center">
            <FeatureSubnavBar activeId="infrastructure" />
          </div>
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Infrastructure &amp; B2B Engine
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold mb-6 tracking-[-0.032em] text-white"
            style={{ textWrap: 'balance' }}
          >
            Enterprise infrastructure.{' '}
            <span className="text-[#9AE600]">Zero booking fees.</span>
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto mb-9 leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            Full guest data sovereignty, zero transaction commissions, SEO-optimized Schema.org architecture, automatic wildcard SSL, and multi-role B2B partner portals.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-6 py-3.5 text-[14.5px]">
              Start 7-Day Free Trial <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/pricing" className="rz-btn-outline-dark px-6 py-3.5 text-[14.5px]">
              View Flat Plans <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Overlapping Showcase Frame */}
      <section className="px-6 -mt-20 sm:-mt-28 pb-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <FeaturePreviewFrame
            src="https://i.ibb.co.com/B5dnFVb4/Software-dashboard-UI-mockup-202605262231.jpg"
            alt="Rezmatix Cloud Infrastructure Dashboard"
            caption="cloud.rezmatix.com / tenant-isolation"
            badge="99.9% SLA"
          />
        </div>
      </section>

      {/* Feature 1: Platform Independence & Zero Commission */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-t border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">01 · Zero Commission Deployment</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Platform independence &amp; data ownership
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Legacy booking platforms skim 3% to 6% on every direct reservation. Rezmatix provides tenant-isolated cloud architecture where you maintain complete ownership of your customer database and merchant payouts.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Server className="w-4 h-4 text-[#126149] shrink-0" />
                Cloud Native Infrastructure: Automated custom domain SSL &amp; edge caching
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <DollarSign className="w-4 h-4 text-[#126149] shrink-0" />
                Keep 100% of Booking Revenue: Direct payouts straight to your bank
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Database className="w-4 h-4 text-[#126149] shrink-0" />
                Database Sovereignty: Full JSON/CSV export &amp; backup control anytime
              </li>
            </ul>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/9m1tFfW8/image.png"
            alt="Tenant-Isolated Cloud Architecture"
            caption="cloud.rezmatix.com / sovereignty"
            badge="Zero Lock-In"
          />
        </div>
      </section>

      {/* Feature 2: SEO Friendly & Schema.org Architecture */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-t border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/N6fXww79/image.png"
              alt="SEO & Schema.org Structured Metadata"
              caption="yourbrand.com / sitemap.xml"
              badge="JSON-LD SEO"
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">02 · Search Engine Optimization</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              SEO-friendly &amp; structured data
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Rank higher in organic search without expensive SEO plugins. Rezmatix automatically embeds Schema.org Tour and Event JSON-LD structured metadata on every tour page, surfacing star ratings and live pricing in Google search results.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Search className="w-4 h-4 text-[#126149] shrink-0" />
                Automatic XML Sitemap generation and canonical URL tags
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Globe className="w-4 h-4 text-[#126149] shrink-0" />
                Schema.org Tour JSON-LD structured metadata for Google rich snippets
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                Fast mobile page loads tuned for Core Web Vitals rankings
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Multi Suppliers & Multi Agents Roles */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">03 · Multi-Role Network</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Multi-supplier &amp; multi-agent network
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Equip partners while securing your customer relationships. Strict role-based access isolates Admin, Agent, and Supplier workspaces so hotel concierges book tours and vendors review manifests cleanly.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#F4F8F6] rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-3.5">
                  <Network className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Agent Portals
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Dedicated logins for hotel concierges and travel agents with custom commission tiers.
                </p>
              </div>
              <div className="bg-[#F4F8F6] rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center mb-3.5">
                  <Users className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Supplier Portals
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Isolate vendor cost breakdowns, schedules, and departure manifests securely.
                </p>
              </div>
            </div>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/pjk8TdWP/image.png"
            alt="Multi-Role B2B Partner Engine"
            caption="partners.rezmatix.com / rbac"
            badge="RBAC"
            compact
          />
        </div>
      </section>

      <FeatureClosingCTA
        eyebrow="Own Your Stack"
        headlineStart="Enterprise isolation"
        headlineAccent="on a flat monthly plan."
        description="Launch on your own domain with full guest ownership, automatic SSL, Schema.org SEO, and partner portals."
        secondaryLabel="All Platform Capabilities"
        secondaryTo="/features"
      />
    </div>
  );
}
