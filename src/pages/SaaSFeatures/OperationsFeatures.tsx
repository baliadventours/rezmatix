import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MessageCircle, Zap, Users, Ticket, Headset, CheckCircle2, ShieldCheck, Building2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function OperationsFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Hero Section */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Operations &amp; Fleet Command</p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Streamline every</span> daily departure.
          </h1>
          <p className="text-[17px] md:text-[18px] text-[#0A0A0B]/65 max-w-2xl mx-auto mb-12 leading-relaxed" style={{ textWrap: 'balance' }}>
            Advanced booking management, WhatsApp guide &amp; guest notifications, integrated support tickets, multi-supplier cost tracking, and agent portals.
          </p>
          <div className="soc-card p-3 max-w-5xl mx-auto">
            <img
              src="https://i.ibb.co.com/Tx0Bpk4s/image.png"
              alt="Dispatch Console"
              referrerPolicy="no-referrer"
              className="rounded-[18px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Feature 1: Advanced Booking Management */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-t border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Dispatch Control Hub</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Advanced</span> booking management
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Effortlessly track and organize thousands of traveler reservations with our high-speed administrative console. Toggle instantly between Calendar view, Daily Timeline, and Filterable Lists.
            </p>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-[14.5px] text-[#0A0A0B]/75">
                <Calendar className="w-5 h-5 text-[#0D74CE] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#0A0A0B]">Calendar &amp; Timeline Scheduling:</span> Real-time departure slots, seat capacity monitoring, and pickup location search.
                </div>
              </li>
              <li className="flex items-start gap-3 text-[14.5px] text-[#0A0A0B]/75">
                <Ticket className="w-5 h-5 text-[#0D74CE] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#0A0A0B]">Digital Voucher Generator:</span> Auto-generates QR-coded e-tickets with full itinerary details and meeting point links.
                </div>
              </li>
              <li className="flex items-start gap-3 text-[14.5px] text-[#0A0A0B]/75">
                <Zap className="w-5 h-5 text-[#0D74CE] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#0A0A0B]">Manual Booking Creation:</span> Easily log walk-in customers or custom phone orders directly into your system.
                </div>
              </li>
            </ul>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/FkNYsFxz/image.png" alt="Command Center" referrerPolicy="no-referrer" className="rounded-[18px] w-full" />
          </div>
        </div>
      </section>

      {/* Feature 2: WhatsApp & Email Automation */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-t border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/hxwx5pS1/IMG-2452.png" alt="WhatsApp Automation" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">WhatsApp Dispatch</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Email &amp; WhatsApp</span> automation
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Eliminate manual phone calls and lost guests. When a booking is confirmed, WhatsApp notifications and e-ticket vouchers are instantly broadcast to the guest and assigned driver or tour guide.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><MessageCircle className="w-4 h-4 text-[#0D74CE] shrink-0" /> WhatsApp booking confirmations &amp; e-vouchers sent directly to traveler</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><MessageCircle className="w-4 h-4 text-[#0D74CE] shrink-0" /> Automated driver and tour guide briefing notes sent to mobile</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Reduces no-shows and pickup confusion to near zero</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Integrated CRM & Ticket Support System */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Integrated CRM</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Integrated support</span> ticket &amp; CRM
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Maintain a complete record of every guest interaction. Your tenant portal includes a built-in customer support ticket system where staff can resolve inquiries, track communication history, and update booking details in one workspace.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center mb-3.5">
                  <Headset className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Support Ticket System</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">Log customer tickets, assign support reps, and track resolution statuses.</p>
              </div>
              <div className="soc-card-flat p-6">
                <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center mb-3.5">
                  <Users className="w-5 h-5" />
                </div>
                <h4 className="soc-display font-semibold mb-1.5 text-[#0A0A0B] text-[15px]">Guest History Log</h4>
                <p className="text-xs text-[#0A0A0B]/60 leading-relaxed">View past tours, total lifetime spend, dietary notes, and custom preferences.</p>
              </div>
            </div>
          </motion.div>
          <div className="flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/M58dD84y/IMG-2455.png" alt="CRM Management" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Feature 4: Multi Suppliers & Multi Agents Portals */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/pjk8TdWP/image.png" alt="Multi Suppliers & Agents" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">B2B Network</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Multi suppliers</span> &amp; multi agents
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Expand your distribution channels seamlessly. Assign external tour suppliers, log cost breakdowns, and grant travel agents or hotel concierges dedicated portals with custom commission rates.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Building2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Isolated Supplier portal with vendor cost tracking and payout logs</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Users className="w-4 h-4 text-[#0D74CE] shrink-0" /> Agent portal with automated commission calculations and vouchers</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><ShieldCheck className="w-4 h-4 text-[#0D74CE] shrink-0" /> Role-based access control protecting your proprietary guest data</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Dispatch Without Spreadsheets</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Run guides, vehicles, and agents</span> from one desk.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Start your 7-day free trial with WhatsApp automation and dispatch portals included.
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
