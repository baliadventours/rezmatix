import React from 'react';
import { Link } from 'react-router-dom';
import { Smartphone, Palette, CheckCircle2, Zap, Copy, Video, Image as ImageIcon, Layers, Sliders, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DesignFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Hero Section */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Web Design Engine</p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Refined storefront design</span> out of the box.
          </h1>
          <p className="text-[17px] md:text-[18px] text-[#0A0A0B]/65 max-w-2xl mx-auto mb-12 leading-relaxed" style={{ textWrap: 'balance' }}>
            Launch in 2 minutes with curated design presets, dynamic hero layouts, modular section builders, and mobile-first checkout speed.
          </p>
          <div className="soc-card p-3 max-w-5xl mx-auto">
            <img
              src="https://i.ibb.co.com/N6fXww79/image.png"
              alt="Design Builder"
              referrerPolicy="no-referrer"
              className="rounded-[18px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Feature 1: 2 Minutes to Go Live & 10 Design Presets */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-t border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Instant Deployment</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">2 minutes to go live</span> &amp; 10 design presets
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              No external designers or agencies required. Provision a complete tour operator storefront in under 2 minutes and switch between curated typography and color presets effortlessly.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Zap className="w-4 h-4 text-[#0D74CE] shrink-0" /> Pre-configured out-of-the-box with tours &amp; currency settings</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Palette className="w-4 h-4 text-[#0D74CE] shrink-0" /> 10 Typography &amp; Color presets built for conversion</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Custom logo, brand palette, and custom domain matching</li>
            </ul>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/FkV496k6/image.png" alt="10 Design Presets" referrerPolicy="no-referrer" className="rounded-[18px] w-full" />
          </div>
        </div>
      </section>

      {/* Feature 2: 8 Hero Banner Presets & Custom Media */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-t border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 soc-card p-3">
            <img src="https://i.ibb.co.com/VYwm826K/image.png" alt="Hero Banner Presets" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">Hero Banner Engine</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">8 hero banner presets</span> &amp; custom media
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Make a memorable first impression. Choose from 8 homepage hero layouts featuring video backgrounds, full-bleed galleries, search widgets, or destination highlights.
            </p>
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center shrink-0">
                  <Video className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px]">Video &amp; Image Backgrounds</h4>
                  <p className="text-sm text-[#0A0A0B]/60 mt-0.5">Embed seamless video loops or crisp photography above the fold.</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center shrink-0">
                  <Sliders className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px]">Custom Navigation Menus &amp; Pages</h4>
                  <p className="text-sm text-[#0A0A0B]/60 mt-0.5">Configure custom header menus, policy pages, destination guides, and landing pages.</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Advanced Tour Design System */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Modular Section Builder</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Advanced tour</span> design system
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Customize every detail of your tour product pages. Duplicate, clone, and adjust any section of your layout including FAQs, timeline blocks, gallery grids, and inclusions.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Copy className="w-4 h-4 text-[#0D74CE] shrink-0" /> 1-Click Clone: Replicate high-converting tour structures instantly</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Layers className="w-4 h-4 text-[#0D74CE] shrink-0" /> Section Order Control: Adjust layout hierarchy easily</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><ImageIcon className="w-4 h-4 text-[#0D74CE] shrink-0" /> Automated Image Compression: Fast WebP conversion for maximum speed</li>
            </ul>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/N6fXww79/image.png" alt="Tour Design System" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
        </div>
      </section>

      {/* Feature 4: Responsive & Mobile First Experience */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/3GCdFxL/image.png" alt="Mobile Checkout Experience" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">Mobile Performance</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Responsive &amp;</span> mobile-first checkout
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Deliver immediate responsiveness across smartphones, tablets, and desktops with touch-friendly controls and rapid page loads so travelers complete checkouts anywhere.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center mb-3.5">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Mobile First Checkout</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Smooth touch gestures and quick date selection built for smartphones.</p>
              </div>
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center mb-3.5">
                  <Zap className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Ultra-Fast Performance</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Sub-second page loads reduce bounce rates and maximize conversions.</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Zero Agency Costs</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Launch your branded storefront</span> in minutes.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Preview live operator storefronts built on Tripbone or start your free trial today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/pricing" className="soc-capsule-brand px-7 py-3.5 text-[14px]">
              Start 7-Day Free Trial <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/showcase" className="soc-capsule-paper px-7 py-3.5 text-[14px]">
              Browse Live Storefronts
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
