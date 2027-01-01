import React from 'react';
import { Link } from 'react-router-dom';
import { Network, DollarSign, Database, Server, Search, Globe, Users, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function InfrastructureFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Hero Section */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Infrastructure &amp; B2B Engine</p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Enterprise infrastructure.</span> Zero booking fees.
          </h1>
          <p className="text-[17px] md:text-[18px] text-[#0A0A0B]/65 max-w-2xl mx-auto mb-12 leading-relaxed" style={{ textWrap: 'balance' }}>
            Data sovereignty, zero transaction commissions, SEO-optimized Schema.org architecture, and multi-role B2B partner portals.
          </p>
          <div className="soc-card p-3 max-w-5xl mx-auto">
            <img
              src="https://i.ibb.co.com/B5dnFVb4/Software-dashboard-UI-mockup-202605262231.jpg"
              alt="Infrastructure Dashboard"
              referrerPolicy="no-referrer"
              className="rounded-[18px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Feature 1: Self-Hosted & Zero Commission */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-t border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Zero Commission Deployment</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Platform independence</span> &amp; ownership
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Legacy booking platforms take 3% to 6% on every reservation. Rezmatix provides isolated cloud architecture where you maintain complete ownership of your guest database and merchant payouts.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Server className="w-4 h-4 text-[#0D74CE] shrink-0" /> Cloud Native Infrastructure: High-availability edge routing &amp; SSL</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><DollarSign className="w-4 h-4 text-[#0D74CE] shrink-0" /> Keep 100% of Booking Revenue: Direct payouts to your merchant account</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Database className="w-4 h-4 text-[#0D74CE] shrink-0" /> Database Sovereignty: Full ownership over guest logs and customer data</li>
            </ul>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/9m1tFfW8/image.png" alt="Self-Hosted Architecture" referrerPolicy="no-referrer" className="rounded-[18px] w-full" />
          </div>
        </div>
      </section>

      {/* Feature 2: SEO Friendly & Schema.org Architecture */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-t border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 soc-card p-3">
            <img src="https://i.ibb.co.com/N6fXww79/image.png" alt="SEO Infrastructure" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">Search Engine Optimization</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">SEO friendly &amp;</span> structured data
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Rank higher in organic search. Rezmatix automatically embeds Schema.org Tour and Event JSON-LD structured data on every tour page, surfacing rich snippets, star ratings, and pricing directly in Google results.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Search className="w-4 h-4 text-[#0D74CE] shrink-0" /> Automatic XML Sitemap generation and canonical URLs</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Globe className="w-4 h-4 text-[#0D74CE] shrink-0" /> Schema.org Tour JSON-LD structured metadata for rich snippets</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Fast mobile page loads tuned for Core Web Vitals</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Multi Suppliers & Multi Agents Roles */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Multi-Role Network</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Multi-supplier &amp;</span> multi-agent network
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Equip partners while securing your customer relationships. Role-based access isolates Admin, Agent, and Supplier views so concierges can place orders and vendors review manifests cleanly.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center mb-3.5">
                  <Network className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Agent Portals</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Dedicated login for travel agents with custom commission splits.</p>
              </div>
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center mb-3.5">
                  <Users className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Supplier Portals</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Isolate vendor cost breakdowns and departure manifests securely.</p>
              </div>
            </div>
          </motion.div>
          <div className="flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/pjk8TdWP/image.png" alt="Multi Role Engine" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Own Your Stack</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Enterprise isolation</span> on a flat monthly plan.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Launch your own domain with full guest ownership, Schema.org SEO, and partner portals.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/pricing" className="soc-capsule-brand px-7 py-3.5 text-[14px]">
              Start 7-Day Free Trial <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/features" className="soc-capsule-paper px-7 py-3.5 text-[14px]">
              All Platform Capabilities
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
