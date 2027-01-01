import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Check,
  X,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  DollarSign,
  Zap,
  Calculator,
  Lock,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { useSettings } from '../lib/SettingsContext';

interface Competitor {
  id: string;
  name: string;
  feeLabel: string;
  avgFeePct: number;
  guestBookingFee: string;
  websiteBuildTime: string;
  whatsAppIntegration: boolean | string;
  reviewSync: boolean | string;
  customDomain: string;
  payoutSpeed: string;
  tagline: string;
  drawbacks: string[];
}

const COMPETITORS: Competitor[] = [
  {
    id: 'tourtify',
    name: 'Tourtify',
    feeLabel: 'US$99/yr + Platform Tier Caps',
    avgFeePct: 2.5,
    guestBookingFee: 'Locked feature tiers & strict plan limits',
    websiteBuildTime: '1 - 3 Days (Rigid template blocks, no custom theme upload)',
    whatsAppIntegration: 'Basic webhook notifications only (No 2-way AI Concierge)',
    reviewSync: 'Manual widget embed',
    customDomain: 'Supported on paid tiers',
    payoutSpeed: 'Payment gateway dependent',
    tagline:
      'Starter tool that lacks deep Fleet/Car Rental, Hardware RFID/NFC Dispatch, and an Open Installable Theme Engine.',
    drawbacks: [
      'No native Car Rental & Fleet Dispatch module (no vehicle calendars, security deposits, or mileage logs)',
      'Closed theme structure: no installable JSON Theme Engine or Developer SDK for custom storefront code',
      'No hardware RFID/NFC wristband ticket verification for theme parks, water sports, and beach clubs',
      'No TinyFish OTA Tour Importer (cannot 1-click scrape/import from TripAdvisor, Viator, or GetYourGuide)',
      'No catalog-grounded AI Trip Planner or autonomous 24/7 AI Concierge chatbot',
    ],
  },
  {
    id: 'bokun',
    name: 'Bókun (TripAdvisor)',
    feeLabel: '1.5% + TripAdvisor Marketplace Fee',
    avgFeePct: 3.5,
    guestBookingFee: '1.5% - 4.0% marketplace cut',
    websiteBuildTime: 'Self-serve template (Basic design)',
    whatsAppIntegration: 'None',
    reviewSync: 'TripAdvisor reviews only',
    customDomain: 'Subdomain or basic custom domain mapping',
    payoutSpeed: '3 - 7 Business Days',
    tagline: 'Heavily biased toward TripAdvisor marketplace listings over your direct brand.',
    drawbacks: [
      'Pushes TripAdvisor marketplace distribution instead of direct website sales',
      'Rigid, outdated website templates that look generic and unoptimized for mobile',
      'No native WhatsApp order dispatches or driver cash-on-delivery tracking',
      'Limited customization for custom experience packages and AI itinerary planners',
    ],
  },
  {
    id: 'fareharbor',
    name: 'FareHarbor',
    feeLabel: '6% + Credit Card Processing',
    avgFeePct: 6.0,
    guestBookingFee: '6.0% added to guest checkout price',
    websiteBuildTime: '3 - 6 Weeks (Requires FareHarbor Lightframe setup)',
    whatsAppIntegration: 'None (Email / SMS only via expensive add-ons)',
    reviewSync: 'Basic static TripAdvisor widget',
    customDomain: 'Embedded iFrame widget on client site',
    payoutSpeed: '2 - 5 Business Days',
    tagline: 'High guest fees and locked-in ecosystem that inflates final checkout price.',
    drawbacks: [
      'Adds hidden 6% fee directly onto your guest checkout, reducing conversion rates',
      'Requires waiting weeks for their internal design team to build or modify your site',
      'No native WhatsApp booking automation or driver pickup coordinate dispatching',
      'No real-time 3-in-1 review synchronization (Google, TripAdvisor, Airbnb)',
    ],
  },
  {
    id: 'rezdy',
    name: 'Rezdy',
    feeLabel: '2% - 6% per online booking + Marketplace fee',
    avgFeePct: 4.5,
    guestBookingFee: '2% - 6% booking engine commission',
    websiteBuildTime: 'Self-serve integration (Requires existing website or basic builder)',
    whatsAppIntegration: 'None',
    reviewSync: 'Basic widget embed',
    customDomain: 'Embedded iframe on client site',
    payoutSpeed: '3 - 5 Business Days',
    tagline: 'High commission cut on direct sales with complex marketplace distribution tiers.',
    drawbacks: [
      'Takes a percentage cut from your own direct website traffic',
      'Requires an existing custom website to embed booking widgets',
      'No built-in WhatsApp automated driver dispatch or pickup drop-pins',
      'No AI-assisted tour copy generator or multi-currency converter',
    ],
  },
  {
    id: 'peek-pro',
    name: 'Peek Pro',
    feeLabel: '5% - 7% per online booking',
    avgFeePct: 6.0,
    guestBookingFee: '6.0% online booking tax',
    websiteBuildTime: '1 - 3 Weeks',
    whatsAppIntegration: 'Limited third-party webhooks',
    reviewSync: 'Native Peek review widget only',
    customDomain: 'iFrame modal overlay on existing site',
    payoutSpeed: '2 - 4 Business Days',
    tagline: 'Costly per-booking fees and expensive enterprise tier locks.',
    drawbacks: [
      'High per-booking commission eats into operator profit margins',
      'Requires manual configuration for multi-supplier or sub-agent channels',
      'Expensive monthly platform fee for white-label branding',
      'No AI-powered tour website generator or instant multi-language translation',
    ],
  },
  {
    id: 'regiondo',
    name: 'Regiondo',
    feeLabel: '4% - 6% per booking + monthly subscription fee',
    avgFeePct: 5.0,
    guestBookingFee: '4% - 6% ticket transaction fee',
    websiteBuildTime: '1 - 2 Weeks',
    whatsAppIntegration: 'None (Email notifications only)',
    reviewSync: 'Basic review widget',
    customDomain: 'Subdomain or iframe widget',
    payoutSpeed: '3 - 7 Business Days',
    tagline: 'Dual penalty: monthly software subscription plus steep transaction fees.',
    drawbacks: [
      'Double charges with both a monthly software fee and per-booking percentages',
      'Complex back-office interface with steep learning curve for staff',
      'No native WhatsApp driver dispatch or instant guest waiver signing',
      'Lacks AI website generation capabilities',
    ],
  },
  {
    id: 'checkfront',
    name: 'Checkfront / Xola',
    feeLabel: '3.5% - 5% per transaction',
    avgFeePct: 4.5,
    guestBookingFee: '3.0% - 5.0% guest fee',
    websiteBuildTime: 'Self-serve integration',
    whatsAppIntegration: 'None',
    reviewSync: 'None (Requires Zapier integration)',
    customDomain: 'Embedded widget or WordPress plugin',
    payoutSpeed: '3 Business Days',
    tagline: 'Complex setup with missing local market features like WhatsApp dispatches.',
    drawbacks: [
      'Requires technical knowledge or WordPress developer to set up booking forms',
      'No built-in AI copy generator or automated multi-currency exchanger',
      'Lacks native driver dispatch console and cash collection logging',
      'Charges extra for advanced reporting and custom domain routing',
    ],
  },
];

export default function SaaSComparison() {
  const { slug } = useParams<{ slug?: string }>();
  const { globalBrand } = useSettings();

  const matchedCompetitor = slug
    ? COMPETITORS.find(
        (c) => c.id === slug.toLowerCase() || c.name.toLowerCase().includes(slug.toLowerCase())
      )
    : null;

  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string>(
    matchedCompetitor ? matchedCompetitor.id : 'fareharbor'
  );
  const [monthlyRevenue, setMonthlyRevenue] = useState<number>(15000);

  useEffect(() => {
    if (matchedCompetitor) {
      setSelectedCompetitorId(matchedCompetitor.id);
    }
  }, [slug, matchedCompetitor]);

  const competitor = COMPETITORS.find((c) => c.id === selectedCompetitorId) || COMPETITORS[0];

  const competitorFeeAmount = (monthlyRevenue * competitor.avgFeePct) / 100;
  const rezmatixMonthlyFee = 49;
  const monthlySavings = Math.max(0, competitorFeeAmount - rezmatixMonthlyFee);
  const annualSavings = monthlySavings * 12;

  return (
    <div className="bg-[#FFFFFF] min-h-screen text-[#06231D]">
      <Helmet>
        <title>
          {matchedCompetitor
            ? `Rezmatix vs ${matchedCompetitor.name} | Direct Tour Booking Software Comparison`
            : 'Rezmatix vs Legacy Tour Booking Systems | Compare FareHarbor, Peek Pro & Bokun'}
        </title>
        <meta
          name="description"
          content={`Compare Rezmatix against ${competitor.name}. Save thousands in booking fees with 0% commission plans, AI website builder, and WhatsApp automation.`}
        />
      </Helmet>

      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-24 sm:pb-28 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          {matchedCompetitor && (
            <div className="mb-6 flex justify-center">
              <Link
                to="/compare"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[12.5px] font-medium text-white/80 hover:text-white bg-white/[0.06] border border-white/15 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Platform Comparisons</span>
              </Link>
            </div>
          )}

          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Platform Comparison · Fee &amp; Capability Audit
          </p>

          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] font-semibold tracking-[-0.032em] text-white leading-[1.05] mb-6"
            style={{ textWrap: 'balance' }}
          >
            Rezmatix vs <span className="text-[#9AE600]">{competitor.name}</span>
          </h1>

          <p className="text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto leading-relaxed">
            Stop losing up to 6% of every direct booking to legacy booking engines. Launch a fast direct storefront with 0% commission plans and native WhatsApp automation.
          </p>
        </div>
      </section>

      {/* Overlapping Interactive Savings Calculator */}
      <section className="px-6 -mt-12 pb-16 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-[24px] border border-[#DCE7E2] shadow-[0_22px_54px_-22px_rgba(5,35,29,0.2)] p-7 md:p-10">
            <div className="flex items-center gap-3.5 mb-8">
              <div className="w-11 h-11 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h2 className="soc-display text-[22px] font-semibold tracking-[-0.02em] text-[#05231D]">
                  Annual Commission Savings Calculator
                </h2>
                <p className="text-[13.5px] text-[#50655F]">
                  Estimate how much revenue stays with your business when switching to Rezmatix
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Input Slider */}
              <div className="md:col-span-7 space-y-6">
                <div>
                  <div className="flex justify-between items-baseline mb-3">
                    <label className="text-[13px] font-medium text-[#50655F]">
                      Monthly direct booking sales
                    </label>
                    <span className="soc-display text-[26px] font-semibold text-[#05231D] tracking-[-0.02em] font-mono tabular-nums">
                      ${monthlyRevenue.toLocaleString()} / mo
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2000"
                    max="100000"
                    step="1000"
                    value={monthlyRevenue}
                    onChange={(e) => setMonthlyRevenue(Number(e.target.value))}
                    className="w-full h-2 bg-[#E3ECE8] rounded-full appearance-none cursor-pointer accent-[#05231D]"
                  />
                  <div className="flex justify-between text-[11px] text-[#50655F] font-mono tabular-nums mt-2">
                    <span>$2,000</span>
                    <span>$25,000</span>
                    <span>$50,000</span>
                    <span>$100,000+</span>
                  </div>
                </div>

                <div className="bg-[#F4F8F6] rounded-2xl p-4 border border-[#E3ECE8]">
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#50655F] block mb-3">
                    Comparing against
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {COMPETITORS.map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => setSelectedCompetitorId(comp.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer border ${
                          selectedCompetitorId === comp.id
                            ? 'bg-[#05231D] text-[#9AE600] border-[#05231D]'
                            : 'bg-white text-[#50655F] border-[#DCE7E2] hover:text-[#05231D]'
                        }`}
                      >
                        {comp.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Savings Output Box */}
              <div className="md:col-span-5 bg-[#05231D] text-white rounded-[22px] p-8 text-center">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] block">
                  Estimated annual savings
                </span>
                <div className="my-4">
                  <span className="soc-display text-[46px] sm:text-[52px] font-semibold text-white tracking-[-0.03em] font-mono tabular-nums leading-none">
                    ${Math.round(annualSavings).toLocaleString()}
                  </span>
                  <span className="text-[13px] font-medium text-white/65 block mt-2">
                    retained every year
                  </span>
                </div>
                <p className="text-[13px] text-white/70 leading-relaxed pt-4 border-t border-dashed border-white/15">
                  Instead of paying{' '}
                  <span className="text-[#9AE600] font-semibold font-mono tabular-nums">
                    ${Math.round(competitorFeeAmount * 12).toLocaleString()}/yr
                  </span>{' '}
                  in fees on {competitor.name}, you pay flat monthly pricing on Rezmatix.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Comparison Matrix */}
      <section className="bg-[#F4F8F6] py-20 border-t border-b border-[#E3ECE8] px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="soc-eyebrow mb-3">Feature Breakdown</p>
            <h2
              className="soc-display text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] text-[#05231D] mb-3"
              style={{ textWrap: 'balance' }}
            >
              Side-by-side comparison
            </h2>
            <p className="text-[#50655F] text-[15.5px]">
              How Rezmatix compares against traditional tour booking software
            </p>
          </div>

          <div className="bg-white rounded-[24px] border border-[#DCE7E2] shadow-[0_18px_46px_-22px_rgba(5,35,29,0.12)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="border-b border-[#E3ECE8] bg-[#F4F8F6]">
                    <th className="py-5 px-6 text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#50655F] w-1/3">
                      Capability
                    </th>
                    <th className="py-5 px-6 soc-display text-[15px] font-semibold text-[#9AE600] bg-[#05231D] w-1/3 text-center">
                      {globalBrand?.platformName || 'Rezmatix'}
                    </th>
                    <th className="py-5 px-6 soc-display text-[15px] font-semibold text-[#50655F] w-1/3 text-center">
                      {competitor.name}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF2EE] text-[13.5px]">
                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      Online booking commission
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Direct website booking transaction fees
                      </span>
                    </td>
                    <td className="py-5 px-6 font-semibold text-[#126149] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center">
                      0% Commission Plan Option
                    </td>
                    <td className="py-5 px-6 font-medium text-[#50655F] text-center">
                      {competitor.feeLabel}
                    </td>
                  </tr>

                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      Website launch speed &amp; AI builder
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Time required to launch custom storefront
                      </span>
                    </td>
                    <td className="py-5 px-6 font-semibold text-[#05231D] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center">
                      Instant (under 2 minutes with AI)
                    </td>
                    <td className="py-5 px-6 text-[#50655F] text-center">
                      {competitor.websiteBuildTime}
                    </td>
                  </tr>

                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      Native WhatsApp booking &amp; dispatches
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Automated pickup coordinates &amp; driver notifications
                      </span>
                    </td>
                    <td className="py-5 px-6 text-[#05231D] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center font-semibold">
                      <Check className="w-4 h-4 mx-auto text-[#126149] mb-1" />
                      Built-in WhatsApp Dispatch Bot
                    </td>
                    <td className="py-5 px-6 text-[#50655F] text-center">
                      <X className="w-4 h-4 mx-auto text-rose-500 mb-1" />
                      {typeof competitor.whatsAppIntegration === 'string'
                        ? competitor.whatsAppIntegration
                        : 'None'}
                    </td>
                  </tr>

                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      3-in-1 review auto-sync
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Google Maps, TripAdvisor &amp; Airbnb 5-star reviews
                      </span>
                    </td>
                    <td className="py-5 px-6 text-[#05231D] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center font-semibold">
                      <Check className="w-4 h-4 mx-auto text-[#126149] mb-1" />
                      Automated 3-Platform Review Sync
                    </td>
                    <td className="py-5 px-6 text-[#50655F] text-center">{competitor.reviewSync}</td>
                  </tr>

                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      Custom domain &amp; full white-label
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Your domain name with automatic SSL &amp; SEO
                      </span>
                    </td>
                    <td className="py-5 px-6 text-[#126149] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center font-semibold">
                      Full Native Custom Domain
                    </td>
                    <td className="py-5 px-6 text-[#50655F] text-center">
                      {competitor.customDomain}
                    </td>
                  </tr>

                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      Payout speed &amp; direct settlement
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Funds deposited straight into your bank account
                      </span>
                    </td>
                    <td className="py-5 px-6 text-[#126149] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center font-semibold">
                      Instant Direct Payouts (Stripe / Local QR)
                    </td>
                    <td className="py-5 px-6 text-[#50655F] text-center">
                      {competitor.payoutSpeed}
                    </td>
                  </tr>

                  <tr className="hover:bg-[#F9FCFA] transition-colors">
                    <td className="py-5 px-6 font-medium text-[#05231D]">
                      Digital safety waivers &amp; logs
                      <span className="block text-[12px] font-normal text-[#50655F] mt-0.5">
                        Mobile waiver signing for adventure tours
                      </span>
                    </td>
                    <td className="py-5 px-6 text-[#05231D] bg-[#F4F8F6] border-x border-[#DCE7E2] text-center font-semibold">
                      <Check className="w-4 h-4 mx-auto text-[#126149] mb-1" />
                      Included free on all plans
                    </td>
                    <td className="py-5 px-6 text-[#50655F] text-center">
                      Usually requires paid 3rd-party integration
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Why Switch Section */}
      <section className="py-20 px-6 bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="soc-eyebrow mb-3">Why Operators Switch</p>
            <h2
              className="soc-display text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] text-[#05231D] mb-3"
              style={{ textWrap: 'balance' }}
            >
              Built for tour guides, DMCs, and activity fleets
            </h2>
            <p className="text-[#50655F] text-[15.5px]">
              Four operational reasons teams migrate away from percentage-based engines
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#F4F8F6] rounded-[22px] border border-[#E3ECE8] p-8">
              <div className="w-11 h-11 rounded-2xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-6">
                <DollarSign className="w-5 h-5" />
              </div>
              <h3 className="soc-display text-[19px] font-semibold text-[#05231D] mb-2.5">
                1. Eliminate high guest booking fees
              </h3>
              <p className="text-[14px] text-[#50655F] leading-relaxed">
                Legacy platforms add a 6% fee onto your guest&apos;s total price at checkout. On a $500 private tour booking, that adds $30 in unnecessary fees that lower conversion. With Rezmatix, keep 100% of your ticket sales.
              </p>
            </div>

            <div className="bg-[#F4F8F6] rounded-[22px] border border-[#E3ECE8] p-8">
              <div className="w-11 h-11 rounded-2xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-6">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="soc-display text-[19px] font-semibold text-[#05231D] mb-2.5">
                2. Instant AI storefront builder
              </h3>
              <p className="text-[14px] text-[#50655F] leading-relaxed">
                Skip waiting weeks for an onboarding team. Describe your tour in plain English and generate a structured storefront with galleries, itineraries, and booking forms in minutes.
              </p>
            </div>

            <div className="bg-[#F4F8F6] rounded-[22px] border border-[#E3ECE8] p-8">
              <div className="w-11 h-11 rounded-2xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-6">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="soc-display text-[19px] font-semibold text-[#05231D] mb-2.5">
                3. Automated WhatsApp dispatch bot
              </h3>
              <p className="text-[14px] text-[#50655F] leading-relaxed">
                Most modern travelers coordinate tours on WhatsApp rather than email. Rezmatix sends booking vouchers, hotel pickup coordinates, and driver details straight to WhatsApp.
              </p>
            </div>

            <div className="bg-[#F4F8F6] rounded-[22px] border border-[#E3ECE8] p-8">
              <div className="w-11 h-11 rounded-2xl bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-6">
                <RefreshCw className="w-5 h-5" />
              </div>
              <h3 className="soc-display text-[19px] font-semibold text-[#05231D] mb-2.5">
                4. Free white-glove migration
              </h3>
              <p className="text-[14px] text-[#50655F] leading-relaxed">
                Import existing tour listings, customer reviews, and pricing rules from FareHarbor, Peek Pro, or Bokun within 24 hours at zero additional cost.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Forest Switch Guarantee Callout */}
      <section className="rz-hero-dark py-20 sm:py-24 px-6 text-white border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.08] border border-white/15 text-[#9AE600] flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2
            className="soc-display text-3xl sm:text-4xl md:text-[44px] font-semibold tracking-[-0.03em] text-white mb-4"
            style={{ textWrap: 'balance' }}
          >
            Switch with <span className="text-[#9AE600]">zero disruption.</span>
          </h2>
          <p className="text-white/72 text-[16px] max-w-xl mx-auto mb-9 leading-relaxed">
            Run Rezmatix alongside your current software for 7 days. Our migration team transfers your catalog so live bookings continue uninterrupted.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-7 py-3.5 text-[14.5px]">
              <span>Start 7-Day Free Trial</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/contact" className="rz-btn-outline-dark px-7 py-3.5 text-[14.5px]">
              Book Migration Demo <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
