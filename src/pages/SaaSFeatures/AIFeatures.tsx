import React from 'react';
import { Link } from 'react-router-dom';
import { Bot, Globe, Zap, FileText, Send, CheckCircle2, Image as ImageIcon, Calendar, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AIFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Hero Section */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Intelligent Automation</p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Automate your</span> tour operations.
          </h1>
          <p className="text-[17px] md:text-[18px] text-[#0A0A0B]/65 max-w-2xl mx-auto mb-12 leading-relaxed" style={{ textWrap: 'balance' }}>
            Create one-click tour pages, auto-generate sales proposals, qualify inbound leads with guest planners, and handle 24/7 order tracking.
          </p>
          <div className="soc-card p-3 max-w-5xl mx-auto">
            <img
              src="https://i.ibb.co.com/4nF2mvyr/AIgenerated.png"
              alt="AI Interface"
              referrerPolicy="no-referrer"
              className="rounded-[18px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Feature 1: One Click AI Tour Page Creation */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-t border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">1-Click Tour Builder</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">One click</span> AI tour page creation
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Stop spending hours researching, drafting, and formatting tour itineraries. Input a title like &ldquo;Full Day Nusa Penida Island Hopping&rdquo; and Tripbone builds complete day-by-day itineraries, inclusions, highlights, FAQ, and pricing rules.
            </p>
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center shrink-0">
                  <Zap className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px]">Multi Package &amp; Multi Tier Pricing</h4>
                  <p className="text-sm text-[#0A0A0B]/60 mt-0.5">Auto-configures Standard, Deluxe, VIP tiers along with Adult, Child, and Infant rates.</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px]">Image Gallery Compression</h4>
                  <p className="text-sm text-[#0A0A0B]/60 mt-0.5">Auto-compresses high-resolution tour photos into lightweight WebP format for fast mobile loads.</p>
                </div>
              </div>
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center shrink-0">
                  <Calendar className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px]">Flexible Availability &amp; Cutoff Times</h4>
                  <p className="text-sm text-[#0A0A0B]/60 mt-0.5">Defines daily departure slots, max capacity limits, and advance booking rules instantly.</p>
                </div>
              </div>
            </div>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/KzWryQqz/image.png" alt="Tour Generator" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
        </div>
      </section>

      {/* Feature 2: Guest AI Travel Planner & Lead Generator */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-t border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 soc-card p-3">
            <img src="https://i.ibb.co.com/VYwm826K/image.png" alt="Travel Planner" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">Lead Generation Engine</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Guest</span> travel planner
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Turn casual website visitors into ready-to-buy inquiries. Travelers use an interactive itinerary planner on your storefront to outline their custom vacation, delivering qualified itinerary leads directly into your admin portal.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Travelers save custom multi-day trip schedules</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Send className="w-4 h-4 text-[#0D74CE] shrink-0" /> Operator receives full guest contact details &amp; itinerary lead</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Bot className="w-4 h-4 text-[#0D74CE] shrink-0" /> Higher conversion rate than static contact forms</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: AI Tour Proposal Generator */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Proposal Automation</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Interactive</span> tour proposals
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              When a traveler inquires about a private group or custom trip, generate an interactive web proposal in seconds with formatted pricing options, daily schedules, and a direct deposit checkout link.
            </p>
            <div className="soc-card-flat p-6 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#0A0A0B] text-sm">
                <FileText className="w-4 h-4 text-[#0A0A0B]" /> Instant Shareable Link
              </div>
              <p className="text-sm text-[#0A0A0B]/65 leading-relaxed">
                Send interactive proposals via WhatsApp or Email. Guests review their custom layout, select package options, and pay deposits directly online.
              </p>
            </div>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/0gBfXtC/image.png" alt="AI Proposal Interface" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
        </div>
      </section>

      {/* Feature 4: Live AI Chatbot & Order Tracking */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 soc-card p-3">
            <img src="https://i.ibb.co.com/VYwm826K/image.png" alt="Chatbot Interface" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">24/7 Guest Support</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Storefront concierge</span> &amp; booking tracking
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Keep customer service running round-the-clock. Your assistant answers trip questions from your catalog and allows existing guests to verify their live booking status with a reference code.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center mb-3.5">
                  <Bot className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Catalog Concierge</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Provides live answers about pickup locations, inclusions, and cancellation terms.</p>
              </div>
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center mb-3.5">
                  <Globe className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Self-Serve Order Tracking</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Guests look up vouchers and departure status anytime without emailing staff.</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Included On Every Workspace</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Build your next tour page</span> in under sixty seconds.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Try the AI tour builder, proposal generator, and guest planner with a 7-day free trial.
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
