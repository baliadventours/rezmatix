import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Zap,
  TrendingUp,
  CreditCard,
  Star,
  DollarSign,
  Globe2,
  BarChart3,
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

export default function SalesFeatures() {
  return (
    <div className="bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-32 sm:pb-40 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="mb-8 flex justify-center">
            <FeatureSubnavBar activeId="sales" />
          </div>
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Sales &amp; Booking Engine
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold mb-6 tracking-[-0.032em] text-white"
            style={{ textWrap: 'balance' }}
          >
            Maximize conversion &amp;{' '}
            <span className="text-[#9AE600]">direct revenue.</span>
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto mb-9 leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            Dynamic tiered pricing, multi-currency checkout, fee-free BYOPG payment gateways, verified review integration, and tenant-isolated analytics.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-6 py-3.5 text-[14.5px]">
              Start 7-Day Free Trial <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/compare" className="rz-btn-outline-dark px-6 py-3.5 text-[14.5px]">
              Compare Commission Savings <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Overlapping Showcase Frame */}
      <section className="px-6 -mt-20 sm:-mt-28 pb-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <FeaturePreviewFrame
            src="https://i.ibb.co.com/MqFL4jW/image.png"
            alt="Rezmatix Sales & Revenue Engine"
            caption="sales.rezmatix.com / checkout-analytics"
            badge="0% Fee Engine"
          />
        </div>
      </section>

      {/* Feature 1: Dynamic Pricing & Multi Packages */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-t border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">01 · Yield Pricing Engine</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Dynamic tiered &amp; multi-package pricing
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Maximize revenue per departure. Create custom tour packages (Standard, Deluxe, Private VIP) with granular pricing tiers for Adults, Children, and Infants plus optional high-margin add-on upsells.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <TrendingUp className="w-4 h-4 text-[#126149] shrink-0" />
                Multi-Package Options: Standard, Deluxe, and Private VIP charters
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Users className="w-4 h-4 text-[#126149] shrink-0" />
                Multi-Tier Rates: Group volume brackets plus Adult, Child, and Infant tiers
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Zap className="w-4 h-4 text-[#126149] shrink-0" />
                Add-on Upsells: GoPro rentals, private hotel transfers, and lunch upgrades
              </li>
            </ul>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/V0PsRmTM/image.png"
            alt="Dynamic Pricing Matrix"
            caption="tours / pricing-tiers"
            badge="Yield Rules"
          />
        </div>
      </section>

      {/* Feature 2: Integrated Payment Gateways & Multi Currency */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-t border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/kVMfQVSV/image.png"
              alt="Multi-Currency Direct Checkout Funnel"
              caption="yourbrand.com / checkout"
              badge="BYOPG Direct"
              compact
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">02 · Global Payment Gateways</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Multi-currency &amp; direct BYOPG payments
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Accept money globally with zero platform commission fees. Connect Stripe, Midtrans, Xendit, Razorpay, PayPal, Bank Transfer, or Pay on Arrival simultaneously under your own merchant keys.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <CreditCard className="w-4 h-4 text-[#126149] shrink-0" />
                Stripe, Midtrans, Xendit, PayPal, Bank Transfer &amp; Cash on Arrival
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <Globe2 className="w-4 h-4 text-[#126149] shrink-0" />
                Multi-Currency Engine: USD, EUR, AUD, GBP, IDR, SGD &amp; more
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <DollarSign className="w-4 h-4 text-[#126149] shrink-0" />
                Direct-to-bank payouts with 0% platform transaction fees
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Feature 3: Integrated TripAdvisor, Google & Airbnb Reviews */}
      <section className="py-20 sm:py-24 px-6 bg-[#FFFFFF] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="soc-eyebrow mb-3">03 · Social Proof Integration</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              TripAdvisor, Google &amp; Airbnb reviews
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Build immediate trust with first-time website visitors. Sync and showcase verified 5-star reviews directly from TripAdvisor, Google Business Profile, and Airbnb right beside your checkout button.
            </p>
            <div className="bg-[#05231D] text-white rounded-[20px] p-6 space-y-2.5">
              <div className="flex items-center gap-2 font-semibold text-[#9AE600] text-sm">
                <Star className="w-4 h-4 fill-[#9AE600]" /> Auto Review Collector
              </div>
              <p className="text-sm text-white/75 leading-relaxed">
                Send post-tour WhatsApp review invitations automatically so verified guest testimonials publish straight to your storefront.
              </p>
            </div>
          </motion.div>

          <FeaturePreviewFrame
            src="https://i.ibb.co.com/4nrMycfc/IMG-2453.png"
            alt="Verified Reviews & Social Proof"
            caption="yourbrand.com / reviews"
            badge="5-Star Proof"
            compact
          />
        </div>
      </section>

      {/* Feature 4: Analytics Engine */}
      <section className="py-20 sm:py-24 px-6 bg-[#F4F8F6] border-b border-[#E3ECE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="order-2 lg:order-1">
            <FeaturePreviewFrame
              src="https://i.ibb.co.com/MqFL4jW/image.png"
              alt="Revenue & Conversion Analytics Dashboard"
              caption="analytics.rezmatix.com / funnels"
              badge="GA4 Ready"
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2"
          >
            <p className="soc-eyebrow mb-3">04 · Data &amp; Attribution</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold mb-5 tracking-[-0.03em] text-[#05231D]"
              style={{ textWrap: 'balance' }}
            >
              Google Analytics &amp; native reporting
            </h2>
            <p className="text-[16px] text-[#50655F] mb-8 leading-relaxed">
              Understand where your guests originate and which excursions generate the highest net margin with tenant-isolated GA4 instrumentation and native booking reports.
            </p>
            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <BarChart3 className="w-4 h-4 text-[#126149] shrink-0" />
                Real-time pageview logs, source attribution, &amp; conversion funnels
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                Tenant-scoped Google Analytics 4 event tracking for checkouts
              </li>
              <li className="flex items-center gap-3 text-[14.5px] text-[#05231D] font-medium">
                <TrendingUp className="w-4 h-4 text-[#126149] shrink-0" />
                Revenue breakdown reports by tour package and traffic channel
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      <FeatureClosingCTA
        eyebrow="Keep 100% Of Your Margin"
        headlineStart="Connect your own gateways"
        headlineAccent="and take direct bookings today."
        description="Zero platform surcharges on travelers or operators across Stripe, Midtrans, Xendit, and PayPal."
        secondaryLabel="Calculate Savings"
        secondaryTo="/compare"
      />
    </div>
  );
}
