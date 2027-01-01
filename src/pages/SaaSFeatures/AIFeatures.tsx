import React from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Globe,
  Zap,
  FileText,
  Send,
  CheckCircle2,
  Image as ImageIcon,
  Calendar,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  FeatureSubnavBar,
  FeaturePreviewFrame,
  FeatureClosingCTA,
} from '../../components/SaaS/FeatureSubpageChrome';

export default function AIFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-32 sm:pb-40 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="mb-8 flex justify-center">
            <FeatureSubnavBar activeId="ai" />
          </div>
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Intelligent Automation
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold mb-6 tracking-[-0.032em] text-white"
            style={{ textWrap: 'balance' }}
          >
            Automate your{' '}
            <span className="text-[#9AE600]">tour operations</span> with AI.
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto mb-9 leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            Create one-click tour pages, auto-generate interactive VIP proposals, qualify inbound leads with catalog-grounded guest planners, and automate 24/7 order tracking.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-6 py-3.5 text-[14.5px]">
              Try AI Builder Free <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/features/operations" className="rz-btn-outline-dark px-6 py-3.5 text-[14.5px]">
              Next: Operations &amp; Dispatch <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Overlapping Showcase Frame */}
      <section className="px-6 -mt-20 sm:-mt-28 pb-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <FeaturePreviewFrame
            src="https://i.ibb.co.com/4nF2mvyr/AIgenerated.png"
            alt="Rezmatix AI Tour Studio Interface"
            caption="studio.rezmatix.com / ai-tour-magic"
            badge="AI Engine"
          />
        </div>
      </section>

      {/* Feature 1: One Click AI Tour Page Creation */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-t border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">01 · 1-Click Tour Builder</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              One-click AI tour page creation
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Stop spending hours researching, drafting, and formatting tour itineraries. Input a title like &ldquo;Full Day Nusa Penida Island Hopping&rdquo; and Rezmatix builds complete day-by-day itineraries, inclusions, highlights, FAQ, and pricing rules.
            </p>
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                  <Zap className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#05231D] text-[15px]">
                    Multi-Package &amp; Multi-Tier Pricing
                  </h4>
                  <p className="text-sm text-[#50655F] mt-0.5">
                    Auto-configures Standard, Deluxe, and VIP tiers along with Adult, Child, and Infant rates.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#05231D] text-[15px]">
                    Image Gallery Compression
                  </h4>
                  <p className="text-sm text-[#50655F] mt-0.5">
                    Auto-compresses high-resolution tour photos into lightweight WebP format for instant mobile loads.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0">
                  <Calendar className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#05231D] text-[15px]">
                    Flexible Availability &amp; Cutoff Rules
                  </h4>
                  <p className="text-sm text-[#50655F] mt-0.5">
                    Defines daily departure slots, max capacity limits, and advance booking cutoffs immediately.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/KzWryQqz/image.png"
            alt="AI Tour Generator Output"
            caption="tours / generate-with-ai"
            badge="Structured JSON"
          />
        </div>
      </section>

      {/* Feature 2: Guest AI Travel Planner & Lead Generator */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-t border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/VYwm826K/image.png"
              alt="Catalog-Grounded Guest AI Travel Planner"
              caption="yourbrand.com / planner"
              badge="Lead Capture"
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">02 · Lead Generation Engine</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Catalog-grounded guest travel planner
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Turn casual website visitors into ready-to-buy inquiries. Travelers use an interactive itinerary planner grounded strictly in your real tour catalog, delivering qualified trip leads directly into your admin portal.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                Travelers build and save custom multi-day trip schedules
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Send className="w-4 h-4 text-[#126149] shrink-0" />
                Operator receives full guest contact details &amp; itinerary lead
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Bot className="w-4 h-4 text-[#126149] shrink-0" />
                Every recommended activity links directly to your bookable tour pages
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: AI Tour Proposal Generator */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">03 · Proposal Automation</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Interactive VIP tour proposals
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              When a traveler inquires about a private group or custom charter, generate an interactive web proposal in seconds with formatted pricing options, daily schedules, and a direct deposit checkout link.
            </p>
            <div className="bg-[#05231D] text-white rounded-[20px] p-6 space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-[#9AE600] text-sm">
                <FileText className="w-4 h-4" /> Instant Shareable Proposal Link
              </div>
              <p className="text-sm text-white/75 leading-relaxed">
                Send branded web proposals via WhatsApp or Email. Guests review their day-by-day schedule, select package tiers, and pay deposits directly online.
              </p>
            </div>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/0gBfXtC/image.png"
            alt="AI Proposal Interface"
            caption="yourbrand.com / proposal / vip-group"
            badge="Instant Deposit"
          />
        </div>
      </section>

      {/* Feature 4: Live AI Chatbot & Order Tracking */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/VYwm826K/image.png"
              alt="Storefront Concierge & Order Tracking"
              caption="concierge / live-availability"
              badge="24/7 Active"
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">04 · 24/7 Guest Support</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Storefront concierge &amp; booking tracking
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Keep customer service running round-the-clock in every traveler&apos;s language. Your assistant answers trip questions from your real catalog and lets existing guests verify live booking status with a reference code.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-3.5">
                  <Bot className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Catalog Concierge
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Provides accurate answers about pickup zones, inclusions, and cancellation policies.
                </p>
              </div>
              <div className="bg-white rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center mb-3.5">
                  <Globe className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Self-Serve Order Tracking
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Guests verify voucher status and guide assignments anytime without emailing staff.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <FeatureClosingCTA
        eyebrow="Included On Every Workspace"
        headlineStart="Build your next tour page"
        headlineAccent="in under sixty seconds."
        description="Try the AI tour builder, proposal generator, and catalog-grounded guest planner with a 7-day free trial."
        secondaryLabel="All Platform Capabilities"
        secondaryTo="/features"
      />
    </div>
  );
}
