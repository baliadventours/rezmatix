import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  MessageCircle,
  Zap,
  Users,
  Ticket,
  Headset,
  CheckCircle2,
  ShieldCheck,
  Building2,
  ArrowUpRight,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  FeatureSubnavBar,
  FeaturePreviewFrame,
  FeatureClosingCTA,
} from '../../components/SaaS/FeatureSubpageChrome';

export default function OperationsFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-32 sm:pb-40 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="mb-8 flex justify-center">
            <FeatureSubnavBar activeId="operations" />
          </div>
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Operations &amp; Fleet Command
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold mb-6 tracking-[-0.032em] text-white"
            style={{ textWrap: 'balance' }}
          >
            Streamline every{' '}
            <span className="text-[#9AE600]">daily departure.</span>
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto mb-9 leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            Advanced booking management, automated WhatsApp guide &amp; guest dispatches, integrated support tickets, multi-supplier cost tracking, and B2B agent portals.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-6 py-3.5 text-[14.5px]">
              Start 7-Day Free Trial <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/features/infrastructure" className="rz-btn-outline-dark px-6 py-3.5 text-[14.5px]">
              Next: Infrastructure &amp; B2B <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Overlapping Showcase Frame */}
      <section className="px-6 -mt-20 sm:-mt-28 pb-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <FeaturePreviewFrame
            src="https://i.ibb.co.com/Tx0Bpk4s/image.png"
            alt="Rezmatix Dispatch Console"
            caption="ops.rezmatix.com / daily-manifest"
            badge="Live Dispatch"
          />
        </div>
      </section>

      {/* Feature 1: Advanced Booking Management */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-t border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">01 · Dispatch Control Hub</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Advanced booking management
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Effortlessly track and organize thousands of traveler reservations with our high-speed operations console. Toggle instantly between Calendar view, Daily Timeline, and Filterable Manifests.
            </p>
            <ul className="space-y-4">
              <li className="flex items-start gap-3.5 text-[14.5px] text-[#50655F]">
                <div className="w-9 h-9 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0 mt-0.5">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-[#05231D]">Calendar &amp; Timeline Scheduling:</span>{' '}
                  Real-time departure slots, seat capacity monitoring, and pickup location search.
                </div>
              </li>
              <li className="flex items-start gap-3.5 text-[14.5px] text-[#50655F]">
                <div className="w-9 h-9 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0 mt-0.5">
                  <Ticket className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-[#05231D]">Digital QR Voucher Generator:</span>{' '}
                  Auto-generates scannable e-tickets with full itinerary details and GPS meeting point links.
                </div>
              </li>
              <li className="flex items-start gap-3.5 text-[14.5px] text-[#50655F]">
                <div className="w-9 h-9 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-[#05231D]">Manual &amp; AI Email Import:</span>{' '}
                  Log walk-in customers or paste OTA booking emails to populate manifests in seconds.
                </div>
              </li>
            </ul>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/FkNYsFxz/image.png"
            alt="Rezmatix Command Center"
            caption="ops.rezmatix.com / bookings"
            badge="Calendar + List"
          />
        </div>
      </section>

      {/* Feature 2: WhatsApp & Email Automation */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-t border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/hxwx5pS1/IMG-2452.png"
              alt="WhatsApp Dispatch Automation"
              caption="whatsapp-crm / guide-dispatch"
              badge="Auto-Alert"
              compact
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">02 · WhatsApp Dispatch</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Email &amp; WhatsApp automation
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Eliminate manual phone calls and missed pickups. When a booking is confirmed, WhatsApp alerts and e-ticket vouchers are instantly sent to the guest and assigned driver or tour guide.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <MessageCircle className="w-4 h-4 text-[#126149] shrink-0" />
                WhatsApp booking confirmations &amp; e-vouchers delivered directly to travelers
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <MessageCircle className="w-4 h-4 text-[#126149] shrink-0" />
                Automated driver and guide briefing manifests dispatched to mobile
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                Reduces no-shows and hotel lobby pickup confusion to near zero
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Integrated CRM & Ticket Support System */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">03 · Integrated CRM</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Integrated support ticket &amp; CRM
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Maintain a complete record of every guest interaction. Your workspace includes a built-in customer support ticket system where staff resolve inquiries, track communication logs, and update reservations cleanly.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-[#F4F8F6] rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-3.5">
                  <Headset className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Support Ticket System
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  Log customer tickets, assign support reps, and track resolution statuses end-to-end.
                </p>
              </div>
              <div className="bg-[#F4F8F6] rounded-[18px] border border-[#E3ECE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#E8F4EE] text-[#126149] flex items-center justify-center mb-3.5">
                  <Users className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#05231D] text-[15px]">
                  Guest History Log
                </h4>
                <p className="text-xs text-[#50655F] leading-relaxed">
                  View past tours, lifetime spend, dietary notes, waiver records, and VIP preferences.
                </p>
              </div>
            </div>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/M58dD84y/IMG-2455.png"
            alt="CRM & Guest History Management"
            caption="ops.rezmatix.com / crm-tickets"
            badge="Unified CRM"
            compact
          />
        </div>
      </section>

      {/* Feature 4: Multi Suppliers & Multi Agents Portals */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/pjk8TdWP/image.png"
              alt="Multi Suppliers & Agents Portals"
              caption="partners.rezmatix.com / b2b-network"
              badge="Role Isolated"
              compact
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">04 · B2B Network</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Multi-supplier &amp; multi-agent portals
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Expand your distribution channels cleanly. Assign external tour suppliers, log vendor cost breakdowns, and give hotel concierges or travel agents dedicated portals with automatic commission splits.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Building2 className="w-4 h-4 text-[#126149] shrink-0" />
                Isolated Supplier portal with vendor cost tracking and payout logs
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Users className="w-4 h-4 text-[#126149] shrink-0" />
                Agent portal with automated commission calculations and booking links
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <ShieldCheck className="w-4 h-4 text-[#126149] shrink-0" />
                Role-based access control protecting your proprietary customer lists
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      <FeatureClosingCTA
        eyebrow="Dispatch Without Spreadsheets"
        headlineStart="Run guides, vehicles, and agents"
        headlineAccent="from one desk."
        description="Start your 7-day free trial with automated WhatsApp alerts, QR check-in, and dispatch portals included."
        secondaryLabel="All Platform Capabilities"
        secondaryTo="/features"
      />
    </div>
  );
}
