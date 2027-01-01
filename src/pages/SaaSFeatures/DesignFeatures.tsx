import React from 'react';
import { Link } from 'react-router-dom';
import {
  Smartphone,
  Palette,
  CheckCircle2,
  Zap,
  Copy,
  Video,
  Image as ImageIcon,
  Layers,
  Sliders,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  FeatureSubnavBar,
  FeaturePreviewFrame,
  FeatureClosingCTA,
} from '../../components/SaaS/FeatureSubpageChrome';

export default function DesignFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-32 sm:pb-40 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="mb-8 flex justify-center">
            <FeatureSubnavBar activeId="design" />
          </div>
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Web Design Engine
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold mb-6 tracking-[-0.032em] text-white"
            style={{ textWrap: 'balance' }}
          >
            Refined storefront design{' '}
            <span className="text-[#9AE600]">out of the box.</span>
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto mb-9 leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            Launch in 2 minutes with 10 curated design presets, 8 dynamic hero layouts, modular tour page builders, and mobile-first checkout speed.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-6 py-3.5 text-[14.5px]">
              Launch Storefront Free <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/directory" className="rz-btn-outline-dark px-6 py-3.5 text-[14.5px]">
              Browse Live Storefronts <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Overlapping Showcase Frame */}
      <section className="px-6 -mt-20 sm:-mt-28 pb-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <FeaturePreviewFrame
            src="https://i.ibb.co.com/N6fXww79/image.png"
            alt="Rezmatix Storefront Design Studio"
            caption="studio.rezmatix.com / theme-builder"
            badge="10 Presets"
          />
        </div>
      </section>

      {/* Feature 1: 2 Minutes to Go Live & 10 Design Presets */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-t border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">01 · Instant Deployment</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              2 minutes to go live &amp; 10 design presets
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              No external agencies or custom front-end retainers required. Provision a complete tour operator storefront in under 2 minutes and switch between curated typography and color presets effortlessly.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Zap className="w-4 h-4 text-[#126149] shrink-0" />
                Pre-configured out-of-the-box with sample tours &amp; localized currency
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Palette className="w-4 h-4 text-[#126149] shrink-0" />
                10 Typography &amp; Color presets engineered for direct bookings
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                Custom logo, brand palette, and SSL-secured custom domain mapping
              </li>
            </ul>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/FkV496k6/image.png"
            alt="10 Storefront Design Presets"
            caption="studio.rezmatix.com / presets"
            badge="Zero Code"
          />
        </div>
      </section>

      {/* Feature 2: 8 Hero Banner Presets & Custom Media */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-t border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/VYwm826K/image.png"
              alt="8 Dynamic Hero Banner Presets"
              caption="studio.rezmatix.com / hero-layouts"
              badge="8 Layouts"
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">02 · Hero Banner Engine</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              8 hero banner presets &amp; custom media
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Make a memorable first impression above the fold. Choose from 8 homepage hero layouts featuring video backgrounds, full-bleed galleries, live availability search bars, or destination spotlights.
            </p>
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                  <Video className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#05231D] text-[15px]">
                    Video &amp; High-Res Photography Backgrounds
                  </h4>
                  <p className="text-sm text-[#50655F] mt-0.5">
                    Embed seamless video loops or crisp destination imagery with balanced text contrast.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0">
                  <Sliders className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#05231D] text-[15px]">
                    Custom Navigation Menus &amp; Pages
                  </h4>
                  <p className="text-sm text-[#50655F] mt-0.5">
                    Configure custom header menus, policy pages, destination guides, and campaign landing pages.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Advanced Tour Design System */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">03 · Modular Section Builder</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Advanced tour design system
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Tailor every detail of your tour product pages. Duplicate, clone, and reorder any section including FAQs, timeline blocks, gallery grids, package cards, and inclusions.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Copy className="w-4 h-4 text-[#126149] shrink-0" />
                1-Click Clone: Replicate high-converting tour structures instantly
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Layers className="w-4 h-4 text-[#126149] shrink-0" />
                Section Order Control: Adjust layout hierarchy with live preview
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <ImageIcon className="w-4 h-4 text-[#126149] shrink-0" />
                Automated WebP Compression: Lightning-fast photo galleries on 4G
              </li>
            </ul>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/N6fXww79/image.png"
            alt="Modular Tour Page Design System"
            caption="tours / section-editor"
            badge="Modular UI"
          />
        </div>
      </section>

      {/* Feature 4: Responsive & Mobile First Experience */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/3GCdFxL/image.png"
              alt="Mobile-First Booking Checkout"
              caption="mobile / instant-checkout"
              badge="Mobile First"
              compact
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">04 · Mobile Performance</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Responsive &amp; mobile-first checkout
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Over 75% of travelers book experiences on their phones. Rezmatix delivers instant responsiveness with thumb-friendly calendars and sticky booking drawers so guests check out in under 45 seconds.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-3.5">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Mobile-First Checkout
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Smooth touch gestures and quick date pickers tuned specifically for smartphones.
                </p>
              </div>
              <div className="bg-white rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center mb-3.5">
                  <Zap className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Sub-Second Speed
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Edge-cached assets reduce bounce rates and lift direct checkout conversion.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <FeatureClosingCTA
        eyebrow="Zero Agency Costs"
        headlineStart="Launch your branded storefront"
        headlineAccent="in two minutes."
        description="Preview live operator storefronts built on Rezmatix or start your 7-day free trial today."
        secondaryLabel="Browse Live Storefronts"
        secondaryTo="/directory"
      />
    </div>
  );
}
