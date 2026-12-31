import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Zap, TrendingUp, CreditCard, Star, DollarSign, Globe2, BarChart3, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SalesFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Hero Section */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Sales &amp; Booking Engine</p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Maximize conversion</span> &amp; direct revenue.
          </h1>
          <p className="text-[17px] md:text-[18px] text-[#0A0A0B]/65 max-w-2xl mx-auto mb-12 leading-relaxed" style={{ textWrap: 'balance' }}>
            Dynamic tiered pricing, multi-currency support, fee-free BYOPG payment gateways, verified review integration, and native analytics.
          </p>
          <div className="soc-card p-3 max-w-5xl mx-auto">
            <img
              src="https://i.ibb.co.com/MqFL4jW/image.png"
              alt="CRM Interface"
              referrerPolicy="no-referrer"
              className="rounded-[18px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Feature 1: Dynamic Pricing & Multi Packages */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-t border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Yield Pricing Engine</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Dynamic tiered &amp;</span> multi-package pricing
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Maximize revenue per departure. Create custom tour packages (Standard, Deluxe, VIP) with granular pricing tiers for Adults, Children, and Infants plus optional add-on upsells.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><TrendingUp className="w-4 h-4 text-[#0D74CE] shrink-0" /> Multi Package Options: Standard, Deluxe, Private VIP</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Users className="w-4 h-4 text-[#0D74CE] shrink-0" /> Multi Tier Rates: Adult, Child, and Infant pricing tiers</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Zap className="w-4 h-4 text-[#0D74CE] shrink-0" /> Add-on Upsells: Equipment rentals, hotel transfers, lunch upgrades</li>
            </ul>
          </motion.div>
          <div className="soc-card p-3">
            <img src="https://i.ibb.co.com/V0PsRmTM/image.png" alt="Pricing Engine" referrerPolicy="no-referrer" className="rounded-[18px] w-full" />
          </div>
        </div>
      </section>

      {/* Feature 2: Integrated Payment Gateways & Multi Currency */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-t border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/kVMfQVSV/image.png" alt="Checkout Funnel" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">Global Payment Gateways</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Multi currency &amp;</span> direct BYOPG payments
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Accept money globally with zero platform commission fees. Connect Stripe, Midtrans, Xendit, Razorpay, PayPal, Bank Transfer, or Pay on Arrival simultaneously.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><CreditCard className="w-4 h-4 text-[#0D74CE] shrink-0" /> Stripe, Midtrans, Xendit, PayPal, Bank Transfer &amp; Cash on Arrival</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><Globe2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Multi Currency Engine: USD, EUR, AUD, GBP, IDR, SGD &amp; more</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><DollarSign className="w-4 h-4 text-[#0D74CE] shrink-0" /> Direct-to-bank payouts with 0% platform transaction fees</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Integrated TripAdvisor, Google & Airbnb Reviews */}
      <section className="py-24 px-6 bg-[#FFFFFF] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="soc-eyebrow mb-3">Social Proof Integration</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">TripAdvisor, Google</span> &amp; Airbnb reviews
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Build instant trust with first-time website visitors. Sync and showcase verified 5-star reviews directly from TripAdvisor, Google Business Profile, and Airbnb onto your tour checkout pages.
            </p>
            <div className="soc-card-flat p-6 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#0A0A0B] text-sm">
                <Star className="w-4 h-4 text-[#0A0A0B] fill-[#0A0A0B]" /> Auto Review Collector
              </div>
              <p className="text-sm text-[#0A0A0B]/65 leading-relaxed">
                Send post-tour WhatsApp review invitations automatically so verified reviews publish directly to your storefront.
              </p>
            </div>
          </motion.div>
          <div className="flex justify-center">
            <div className="soc-card p-3 w-full max-w-sm">
              <img src="https://i.ibb.co.com/4nrMycfc/IMG-2453.png" alt="Reviews & Social Proof" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Feature 4: Analytics Engine */}
      <section className="py-24 px-6 bg-[#F5F6F8] border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 soc-card p-3">
            <img src="https://i.ibb.co.com/MqFL4jW/image.png" alt="Analytics Dashboard" referrerPolicy="no-referrer" className="rounded-[18px] w-full object-cover" />
          </div>
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="order-1 lg:order-2">
            <p className="soc-eyebrow mb-3">Data &amp; Metrics</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Google Analytics &amp;</span> native reporting
            </h2>
            <p className="text-[16px] text-[#0A0A0B]/65 mb-8 leading-relaxed">
              Understand where your guests originate and which excursions generate the highest margin with tenant-isolated GA4 instrumentation and native booking reports.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><BarChart3 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Real-time pageview logs, source attribution, &amp; conversion metrics</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" /> Tenant-scoped Google Analytics 4 event tracking for checkouts</li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#0A0A0B] font-medium"><TrendingUp className="w-4 h-4 text-[#0D74CE] shrink-0" /> Revenue breakdown reports by tour package and traffic channel</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Keep 100% Of Your Margin</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Connect your own gateways</span> and take direct bookings today.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Zero platform surcharges on travelers or operators across Stripe, Midtrans, Xendit, and PayPal.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/pricing" className="soc-capsule-brand px-7 py-3.5 text-[14px]">
              Start 7-Day Free Trial <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/comparison" className="soc-capsule-paper px-7 py-3.5 text-[14px]">
              Calculate Savings
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
