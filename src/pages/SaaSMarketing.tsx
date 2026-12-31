import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../lib/firebase';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { Helmet } from 'react-helmet-async';
import { useSettings } from '../lib/SettingsContext';
import { cn } from '../lib/utils';
import {
  Compass, ArrowRight, Play,
  MessageCircle, Check, Globe,
  ChevronRight, Layout,
  CreditCard, Mail,
  X, ChevronDown, Layers, ExternalLink,
  Rocket, Zap, Smartphone, Bot,
  CheckCircle2, Car, ShieldCheck,
  QrCode, Sparkles, Monitor, FileText,
  Clock
} from 'lucide-react';
import {
  trackPostHogMarketingCTA,
  trackPostHogDemoModalOpen,
  trackPostHogDemoLeadSubmit
} from '../lib/posthog';
import { CountryPhoneInput, CountryPhoneValue } from '../components/UI/CountryPhoneInput';
import { detectUserCountry } from '../lib/countryPhoneData';

const WORKFLOW_BLOCKS: Array<{
  id: string;
  title: string;
  desc: string;
  cta: string;
  action?: 'migration';
  href?: string;
}> = [
  {
    id: 'migrate',
    title: 'Migrate',
    desc: 'Paste your Viator, GetYourGuide, or old website URL. Extract photos, itineraries, highlights, and tiered pricing in seconds — or claim our free 24-hour done-for-you migration.',
    cta: 'Start free 24h migration',
    action: 'migration' as const
  },
  {
    id: 'design',
    title: 'Design',
    desc: 'Launch a mobile-first direct booking storefront on your own custom domain with SSL, multi-currency conversion, and 30+ language auto-translation built in.',
    cta: 'Explore storefront builder',
    href: '/features/design'
  },
  {
    id: 'automate',
    title: 'Automate',
    desc: 'Auto-deliver PDF vouchers, digital liability waivers, custom itinerary proposals, and driver pickup cards over WhatsApp and email with zero spreadsheet copying.',
    cta: 'See workflow automation',
    href: '/features/operations'
  },
  {
    id: 'collect',
    title: 'Collect',
    desc: 'Connect your own Stripe, Midtrans (QRIS/VA), Xendit, Razorpay, or PayPal account. Funds settle directly into your bank with 0% Tripbone booking commission.',
    cta: 'View payment gateways',
    href: '/plugins'
  }
];

const HERO_STARBURST_RAYS = Array.from({ length: 72 }, (_, i) => {
  const angle = (i / 72) * Math.PI * 2;
  const seed = Math.sin(i * 12.9898) * 43758.5453;
  const rand = seed - Math.floor(seed);
  const inner = 58 + (rand * 8);
  const outer = 112 + ((Math.sin(i * 7.13) * 0.5 + 0.5) * 78);
  const x1 = 220 + Math.cos(angle) * inner;
  const y1 = 220 + Math.sin(angle) * inner;
  const x2 = 220 + Math.cos(angle) * outer;
  const y2 = 220 + Math.sin(angle) * outer;
  const dotR = i % 3 === 0 ? 2.4 : 1.5;
  const opacity = 0.16 + ((Math.sin(i * 4.7) * 0.5 + 0.5) * 0.34);
  return { i, x1, y1, x2, y2, dotR, opacity, hasExtraDot: i % 4 === 0, mx: 220 + Math.cos(angle) * (inner + (outer - inner) * 0.56), my: 220 + Math.sin(angle) * (inner + (outer - inner) * 0.56) };
});

export default function SaaSMarketing() {
  const { settings, globalBrand } = useSettings();
  const navigate = useNavigate();

  // FAQ & Showcase States
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showcases, setShowcases] = useState<any[]>([]);
  const [loadingShowcases, setLoadingShowcases] = useState(true);

  // Expo.dev Interactive Workflow & Device Log States
  const [activeWorkflow, setActiveWorkflow] = useState<string>('migrate');
  const [activeLogTab, setActiveLogTab] = useState<'whatsapp' | 'payments'>('whatsapp');

  // Interactive BYOPG ROI Calculator States
  const [calcMonthlyRevenue, setCalcMonthlyRevenue] = useState<number>(20000);
  const [calcOtaCutPercentage, setCalcOtaCutPercentage] = useState<number>(20);
  const [activeGatewayTab, setActiveGatewayTab] = useState<'stripe' | 'midtrans' | 'xendit' | 'paypal' | 'manual'>('stripe');

  // Watch Demo Modal state
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoLead, setDemoLead] = useState({
    name: '',
    email: '',
    companyName: '',
    monthlyBookings: '10-50'
  });
  const [demoPhoneData, setDemoPhoneData] = useState<CountryPhoneValue>(() => {
    const detected = detectUserCountry();
    return {
      phone: '',
      rawPhone: '',
      whatsapp: '',
      isSameAsWhatsapp: true,
      country: detected.name,
      countryCode: detected.code,
      dialCode: detected.dialCode
    };
  });
  const [submittingLead, setSubmittingLead] = useState(false);

  // Free 24-Hour Done-For-You OTA Migration Modal state
  const [showMigrationModal, setShowMigrationModal] = useState(false);
  const [migrationSuccess, setMigrationSuccess] = useState(false);
  const [migrationLead, setMigrationLead] = useState({
    name: '',
    email: '',
    companyName: '',
    sourceUrl: '',
    fleetType: 'both'
  });

  const handleMigrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!migrationLead.name || !migrationLead.email || !migrationLead.sourceUrl) return;
    setSubmittingLead(true);
    try {
      trackPostHogDemoLeadSubmit({
        name: migrationLead.name,
        email: migrationLead.email,
        phone: demoPhoneData.phone,
        country: demoPhoneData.country,
        companyName: migrationLead.companyName,
        source: 'free_24h_ota_migration'
      });
      await addDoc(collection(db, 'demoLeads'), {
        name: migrationLead.name.trim(),
        email: migrationLead.email.trim(),
        phone: demoPhoneData.phone || '',
        whatsapp: demoPhoneData.whatsapp || demoPhoneData.phone || '',
        country: demoPhoneData.country || 'Unknown',
        countryCode: demoPhoneData.countryCode || '',
        dialCode: demoPhoneData.dialCode || '',
        companyName: migrationLead.companyName.trim() || 'Migration Request',
        sourceUrl: migrationLead.sourceUrl.trim(),
        fleetType: migrationLead.fleetType,
        status: 'new',
        source: 'free_24h_ota_migration',
        createdAt: new Date().toISOString()
      });
      setMigrationSuccess(true);
    } catch (err) {
      console.error('Error saving migration request:', err);
      setMigrationSuccess(true);
    } finally {
      setSubmittingLead(false);
    }
  };

  const handleWatchDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoLead.name || !demoLead.email) return;
    setSubmittingLead(true);
    try {
      trackPostHogDemoLeadSubmit({
        name: demoLead.name,
        email: demoLead.email,
        phone: demoPhoneData.phone,
        country: demoPhoneData.country,
        companyName: demoLead.companyName,
        source: 'main_hero_modal'
      });
      await addDoc(collection(db, 'demoLeads'), {
        name: demoLead.name.trim(),
        email: demoLead.email.trim(),
        phone: demoPhoneData.phone || '',
        whatsapp: demoPhoneData.whatsapp || demoPhoneData.phone || '',
        country: demoPhoneData.country || 'Unknown',
        countryCode: demoPhoneData.countryCode || '',
        dialCode: demoPhoneData.dialCode || '',
        companyName: demoLead.companyName.trim() || 'Pending Workspace',
        monthlyBookings: demoLead.monthlyBookings || '10-50',
        status: 'new',
        source: 'marketing_demo_modal',
        createdAt: new Date().toISOString()
      });
      window.location.href = 'https://demo.tripbone.com';
    } catch (err) {
      console.error('Error saving lead:', err);
      window.location.href = 'https://demo.tripbone.com';
    } finally {
      setSubmittingLead(false);
      setShowDemoModal(false);
    }
  };

  const handleGetStarted = () => {
    trackPostHogMarketingCTA({
      ctaName: 'Start Saving Today',
      location: 'bottom_comparison_banner',
      destination: '/signup',
      section: 'savings_calculator'
    });
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const isAiStudioPlatform =
      hostname.includes('run.app') ||
      hostname.includes('ai.studio') ||
      hostname.includes('aistudio.google.com') ||
      hostname.includes('vercel.app') ||
      hostname.includes('web.app') ||
      hostname.includes('firebaseapp.com');

    if (isAiStudioPlatform) {
      window.location.href = '/signup';
    } else {
      window.location.href = hostname === 'localhost'
        ? `http://app.localhost${port}/signup`
        : 'https://app.tripbone.com/signup';
    }
  };

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  useEffect(() => {
    async function loadShowcases() {
      try {
        const snap = await getDocs(collection(db, 'clientShowcase'));
        const list: any[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() });
        });
        list.sort((a, b) => {
          const wA = a.weight || 0;
          const wB = b.weight || 0;
          if (wA !== wB) return wB - wA;
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
        setShowcases(list);
      } catch (err) {
        console.error('Error loading showcases on homepage:', err);
      } finally {
        setLoadingShowcases(false);
      }
    }
    loadShowcases();
  }, []);

  const annualSaved = useMemo(
    () => Math.round(calcMonthlyRevenue * (calcOtaCutPercentage / 100) * 12),
    [calcMonthlyRevenue, calcOtaCutPercentage]
  );

  const monthlySaved = useMemo(
    () => Math.round(calcMonthlyRevenue * (calcOtaCutPercentage / 100)),
    [calcMonthlyRevenue, calcOtaCutPercentage]
  );

  const faqs = [
    {
      q: 'Can you migrate my existing tours from Viator, GetYourGuide, or my old website?',
      a: "Yes! With Tripbone's 1-Click OTA Importer, you can paste any Viator, GetYourGuide, or website URL to extract your photos, itineraries, inclusions, and pricing in seconds. Or request our Free 24-Hour Done-For-You Migration and our team will set up your top 5 tours for you."
    },
    {
      q: 'How does Tripbone compare to FareHarbor, Bokun, or Rezdy?',
      a: 'FareHarbor charges up to 6% booking fees and holds your payouts, while Bokun and Rezdy charge monthly fees plus transaction cuts and only give you embeddable widgets. Tripbone charges 0% commission, gives you a complete storefront + booking engine, and sends 100% of funds directly to your own payment gateway.'
    },
    {
      q: 'Can I sell both Tours and Car Rentals / Private Drivers on the same site?',
      a: 'Yes. Tripbone includes both a native Tour & Activity Engine and a dedicated Car Rental & Charter Fleet Module (with self-drive or with-driver pricing, security deposits, and availability calendars) under one roof.'
    },
    {
      q: 'What payment gateways does Tripbone support, and when do I get paid?',
      a: 'Tripbone supports Bring-Your-Own-Payment-Gateway (BYOPG) with Stripe, Midtrans (QRIS, Virtual Accounts, Cards), Xendit, Razorpay, PayPal, Bank Transfer, and Pay on Arrival simultaneously. Every customer payment goes directly into your merchant account with 0% Tripbone cut.'
    },
    {
      q: "Why shouldn't I just build my own website with WordPress or AI coding tools?",
      a: 'Building a landing page is easy, but maintaining live payment webhooks, multi-currency checkout, PDF voucher & invoice engines, digital liability waivers, OTA email extraction, and custom domain SSL takes months of engineering. Tripbone gives you a production-tested booking system in 2 minutes.'
    },
    {
      q: 'Is there a free trial available?',
      a: 'Yes, every account starts with a full-featured 7-day free trial with no credit card required, or you can claim our Free 24-Hour Done-For-You Storefront Migration.'
    }
  ];

  const brandLogo = globalBrand?.logoUrl || settings?.logoURL;
  const activeWfIndex = WORKFLOW_BLOCKS.findIndex((b) => b.id === activeWorkflow);

  const logoTiles = [
    { label: 'Stripe', bg: 'bg-[#635BFF]', text: 'text-white', short: 'S' },
    { label: 'PayPal', bg: 'bg-[#003087]', text: 'text-white', short: 'P' },
    { label: 'Midtrans', bg: 'bg-[#002855]', text: 'text-white', short: 'M' },
    { label: 'Xendit', bg: 'bg-[#1D4ED8]', text: 'text-white', short: 'X' },
    { label: 'WhatsApp', bg: 'bg-[#16A34A]', text: 'text-white', short: 'W' },
    { label: 'QRIS', bg: 'bg-[#DC2626]', text: 'text-white', short: 'Q' },
    { label: 'Firebase', bg: 'bg-[#F59E0B]', text: 'text-[#0A0A0B]', short: 'F' },
    { label: 'Gemini', bg: 'bg-[#0A0A0B]', text: 'text-white', short: 'AI' },
    { label: 'Resend', bg: 'bg-[#18181B]', text: 'text-white', short: 'R' },
    { label: 'Viator', bg: 'bg-[#00AA6C]', text: 'text-white', short: 'V' },
    { label: 'GYG', bg: 'bg-[#FF5533]', text: 'text-white', short: 'G' },
    { label: 'Klook', bg: 'bg-[#FF5B00]', text: 'text-white', short: 'K' },
    { label: 'SSL', bg: 'bg-[#0D74CE]', text: 'text-white', short: 'SSL' }
  ];

  return (
    <>
      <Helmet>
        <title>Tripbone - Direct Booking Infrastructure for Tour Operators</title>
        <meta
          name="description"
          content="Tripbone is the 0%-commission direct booking platform for tour operators and car rental fleets with instant mobile checkout, WhatsApp dispatch, and AI itinerary tools."
        />
        <meta name="keywords" content="tour operator software, travel saas, custom booking engine, ai website builder" />
      </Helmet>

      <div className="bg-white min-h-screen text-[#0A0A0B] antialiased pt-[64px]">
        {/* --- 1. SIGNATURE EXPO.DEV 3-COLUMN HERO --- */}
        <section id="hero" className="soc-sky-hero relative overflow-hidden">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-10 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
              {/* Left Column: Stacked Headline + Dual Pill CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="lg:col-span-4 space-y-6 text-left z-10"
              >
                <h1
                  className="soc-display text-[40px] sm:text-[48px] xl:text-[54px] font-semibold leading-[1.03] tracking-[-0.038em] text-[#0A0A0B]"
                  style={{ textWrap: 'balance' }}
                >
                  Direct booking infrastructure
                </h1>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      trackPostHogMarketingCTA({
                        ctaName: 'Get started (Hero)',
                        location: 'hero_top',
                        destination: '/signup',
                        section: 'hero'
                      });
                      navigate('/signup');
                    }}
                    className="soc-capsule-ink h-[42px] px-5 text-[13.5px] cursor-pointer whitespace-nowrap"
                  >
                    <span>Get started</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackPostHogMarketingCTA({
                        ctaName: 'Free 24h migration (Hero)',
                        location: 'hero_top_migration',
                        destination: 'migration_modal',
                        section: 'hero'
                      });
                      setMigrationSuccess(false);
                      setShowMigrationModal(true);
                    }}
                    className="soc-capsule-paper h-[42px] px-5 text-[13.5px] cursor-pointer whitespace-nowrap"
                  >
                    <span>Free 24h migration</span>
                  </button>
                </div>
              </motion.div>

              {/* Center Column: Expo-Style Radial Starburst + Center Emblem Tile */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-4 flex items-center justify-center relative py-2"
              >
                <div className="relative w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] lg:w-[380px] lg:h-[380px] flex items-center justify-center">
                  <svg
                    viewBox="0 0 440 440"
                    className="absolute inset-0 w-full h-full pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    {HERO_STARBURST_RAYS.map((ray) => (
                      <g key={ray.i}>
                        <line
                          x1={ray.x1}
                          y1={ray.y1}
                          x2={ray.x2}
                          y2={ray.y2}
                          stroke="#94A3B8"
                          strokeOpacity={ray.opacity * 0.55}
                          strokeWidth="1"
                        />
                        <circle
                          cx={ray.x2}
                          cy={ray.y2}
                          r={ray.dotR}
                          fill="#64748B"
                          fillOpacity={ray.opacity}
                        />
                        {ray.hasExtraDot && (
                          <rect
                            x={ray.mx - 1.5}
                            y={ray.my - 1.5}
                            width="3"
                            height="3"
                            rx="0.6"
                            fill="#0A0A0B"
                            fillOpacity={ray.opacity * 0.55}
                          />
                        )}
                      </g>
                    ))}
                  </svg>

                  {/* Centered Elevated White Emblem Tile */}
                  <div className="relative z-10 w-[108px] h-[108px] sm:w-[122px] sm:h-[122px] rounded-[28px] bg-white shadow-[0_2px_8px_rgba(10,10,11,0.06),0_20px_48px_-16px_rgba(15,23,42,0.16),0_0_0_1px_rgba(15,23,42,0.06)] flex items-center justify-center soc-float-slow">
                    {brandLogo ? (
                      <img
                        src={brandLogo}
                        alt={globalBrand?.platformName || 'Tripbone'}
                        className="w-16 h-16 object-contain select-none"
                      />
                    ) : (
                      <Compass className="w-14 h-14 text-[#0A0A0B]" strokeWidth={2.2} />
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Right Column: Announcement Badge + Short Pitch */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: 0.05 }}
                className="lg:col-span-4 space-y-4 text-left lg:pl-4 z-10"
              >
                <Link
                  to="/features/ai"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5E7EB] shadow-[0_1px_2px_rgba(10,10,11,0.04)] text-[12.5px] text-[#0A0A0B] hover:border-[#D1D5DB] transition-colors"
                >
                  <span className="font-semibold text-[#15803D]">New</span>
                  <span className="text-[#D1D5DB]" aria-hidden="true">|</span>
                  <span className="font-medium text-[#525866]">Try AI Tour Studio</span>
                  <ArrowRight className="w-3 h-3 text-[#6B7280]" />
                </Link>

                <p className="text-[15px] text-[#525866] leading-[1.6] max-w-sm">
                  Stop losing 25% to OTAs. Launch a direct booking storefront for tours and car rentals, collect direct payouts via Stripe, Midtrans, or Xendit, and automate WhatsApp tickets.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    trackPostHogDemoModalOpen({ source: 'hero_top_button' });
                    setShowDemoModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0D74CE] hover:text-[#0A5EA8] cursor-pointer transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Watch live interactive demo</span>
                </button>
              </motion.div>
            </div>

            {/* Bottom Partner / Integration Icon Tile Strip */}
            <div id="logos" className="mt-10 sm:mt-14 text-center space-y-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.09em] text-[#6B7280]">
                0% commission · Direct payouts · Integrated with infrastructure operators trust:
              </p>

              <div className="relative overflow-hidden py-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white to-transparent z-10" />
                <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white to-transparent z-10" />
                <div className="flex items-center justify-center gap-3 sm:gap-3.5 overflow-x-auto scrollbar-hide px-4">
                  {logoTiles.map((tile) => (
                    <div
                      key={tile.label}
                      title={tile.label}
                      className={cn(
                        'w-10 h-10 sm:w-11 sm:h-11 rounded-[12px] shrink-0 flex items-center justify-center text-[13px] font-bold shadow-[0_1px_2px_rgba(10,10,11,0.08),0_0_0_1px_rgba(15,23,42,0.05)] select-none',
                        tile.bg,
                        tile.text
                      )}
                    >
                      {tile.short}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- 2. BUILDING BLOCKS INTERACTIVE WORKFLOW BENTO --- */}
        <section id="how-it-works" className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto soc-bento p-7 sm:p-11 lg:p-14 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left: Title + Interactive Vertical Accordion Tabs */}
              <div className="lg:col-span-5 space-y-8">
                <h2
                  className="soc-display text-[30px] sm:text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0A0A0B]"
                  style={{ textWrap: 'balance' }}
                >
                  Building blocks
                  <br />
                  for direct bookings
                </h2>

                <div className="space-y-4">
                  {WORKFLOW_BLOCKS.map((item) => {
                    const isActive = activeWorkflow === item.id;
                    return (
                      <div key={item.id} className="text-left">
                        <button
                          type="button"
                          onClick={() => setActiveWorkflow(item.id)}
                          className={cn(
                            'flex items-center gap-2.5 text-left transition-colors cursor-pointer w-full py-0.5',
                            isActive
                              ? 'text-[#0A0A0B] font-semibold text-[21px]'
                              : 'text-[#8B93A1] hover:text-[#525866] font-medium text-[20px]'
                          )}
                        >
                          <span>{item.title}</span>
                          {isActive && (
                            <span className="inline-flex w-4 h-4 rounded-full border-2 border-[#0D74CE] border-t-transparent opacity-80" aria-hidden="true" />
                          )}
                        </button>
                        {isActive && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.18 }}
                            className="mt-2.5 space-y-3"
                          >
                            <p className="text-[14.5px] text-[#525866] leading-[1.6] max-w-md">
                              {item.desc}
                            </p>
                            {item.action === 'migration' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setMigrationSuccess(false);
                                  setShowMigrationModal(true);
                                }}
                                className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8] cursor-pointer"
                              >
                                <span>{item.cta}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <Link
                                to={item.href || '/features'}
                                className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8]"
                              >
                                <span>{item.cta}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Crisp Isometric Wireframe Cube Diagram */}
              <div className="lg:col-span-7 flex items-center justify-center">
                <svg
                  viewBox="0 0 540 360"
                  className="w-full max-w-[500px] h-auto select-none"
                  aria-hidden="true"
                >
                  {/* Concentric isometric guide rings */}
                  {[0, 1, 2, 3].map((ring) => {
                    const rx = 140 + ring * 24;
                    const ry = 80 + ring * 14;
                    const isBlue = ring === activeWfIndex;
                    return (
                      <ellipse
                        key={ring}
                        cx="275"
                        cy={175 + ring * 14}
                        rx={rx}
                        ry={ry}
                        fill="none"
                        stroke={isBlue ? '#60A5FA' : '#CBD5E1'}
                        strokeWidth={isBlue ? '1.6' : '1'}
                        strokeOpacity={isBlue ? 0.9 : 0.6}
                      />
                    );
                  })}

                  {/* Outer Wireframe Box */}
                  <polygon
                    points="275,78 395,148 275,218 155,148"
                    fill="#FFFFFF"
                    fillOpacity="0.65"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="155,148 275,218 275,305 155,235"
                    fill="#EFF6FF"
                    fillOpacity={activeWfIndex % 2 === 0 ? '0.65' : '0.35'}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="395,148 275,218 275,305 395,235"
                    fill="#FFFFFF"
                    fillOpacity="0.82"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />

                  {/* Inner Core Isometric Module */}
                  <polygon
                    points="275,134 328,165 275,196 222,165"
                    fill="#FFFFFF"
                    stroke="#0D74CE"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points="222,165 275,196 275,244 222,213"
                    fill="#DBEAFE"
                    stroke="#0D74CE"
                    strokeWidth="1.3"
                  />
                  <polygon
                    points="328,165 275,196 275,244 328,213"
                    fill="#FFFFFF"
                    stroke="#0D74CE"
                    strokeWidth="1.3"
                  />

                  {/* Node Badge Accent */}
                  <circle cx="205" cy="285" r="19" fill="#0A0A0B" />
                  <rect x="197" y="278" width="4" height="12" rx="2" fill="#FFFFFF" />
                  <rect x="208" y="278" width="4" height="12" rx="2" fill="#FFFFFF" />

                  {/* Active Label Node */}
                  <g transform="translate(332, 68)">
                    <rect
                      x="0"
                      y="0"
                      width="112"
                      height="34"
                      rx="17"
                      fill="#FFFFFF"
                      stroke="#E2E8F0"
                    />
                    <circle cx="17" cy="17" r="4" fill="#0D74CE" />
                    <text
                      x="28"
                      y="21"
                      fill="#0A0A0B"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {WORKFLOW_BLOCKS[activeWfIndex]?.title}
                    </text>
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* --- 3. ASYMMETRIC EXPO.DEV BENTO SHOWCASE GRID --- */}
        <section id="features" className="py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Tall Card: Tripbone OS */}
            <div className="lg:col-span-5 soc-bento p-8 sm:p-10 flex flex-col items-center justify-between text-center min-h-[460px]">
              <div className="flex-1 flex items-center justify-center w-full py-6">
                <div className="relative w-44 h-44 rounded-[44px] bg-gradient-to-br from-[#0A0A0B] via-[#1E293B] to-[#0D74CE] shadow-[0_24px_50px_-18px_rgba(15,23,42,0.35)] flex items-center justify-center">
                  <div className="w-[104px] h-[104px] rounded-[28px] bg-white/95 flex items-center justify-center shadow-inner">
                    <Compass className="w-14 h-14 text-[#0A0A0B]" strokeWidth={2.1} />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="soc-display text-[30px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[#0A0A0B]">
                  Tripbone OS
                </h3>
                <p className="text-[15.5px] text-[#525866] max-w-[260px] mx-auto leading-snug">
                  Built for tour operators &amp; fleets. 0% booking commission.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="soc-capsule-ink h-[42px] px-6 text-[13.5px] cursor-pointer mt-1"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Start 7-day free trial</span>
                </button>
              </div>
            </div>

            {/* Right Column: Top Wide + Bottom 2 Square */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Top Wide Card */}
              <div className="sm:col-span-2 soc-bento p-8 sm:p-10 relative overflow-hidden flex flex-col sm:flex-row items-center gap-7 min-h-[215px]">
                <div className="pointer-events-none absolute -bottom-16 left-8 w-64 h-40 rounded-full bg-[#BFDBFE]/45 blur-3xl" />
                <div className="relative flex items-center -space-x-3 shrink-0">
                  <div className="w-16 h-16 rounded-2xl bg-[#EA580C] text-white flex items-center justify-center shadow-lg -rotate-6">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-[#0A0A0B] text-white flex items-center justify-center shadow-lg rotate-6">
                    <MessageCircle className="w-7 h-7" />
                  </div>
                </div>

                <div className="relative text-center sm:text-left space-y-3">
                  <h3 className="soc-display text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] text-[#0A0A0B]">
                    Powering AI-native operators
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setMigrationSuccess(false);
                      setShowMigrationModal(true);
                    }}
                    className="soc-capsule-paper bg-[#E5E8EC] hover:bg-[#D8DCE2] h-[38px] px-4 text-[13px] cursor-pointer"
                  >
                    Try free 24h migration
                  </button>
                </div>
              </div>

              {/* Bottom Left Square: AI Tour Studio */}
              <div className="soc-bento px-6 pt-0 pb-7 flex flex-col items-center justify-between text-center overflow-hidden min-h-[260px]">
                <div className="w-full max-w-[230px] bg-[#0A0A0B] text-white rounded-b-[22px] p-4 shadow-[0_14px_30px_-10px_rgba(10,10,11,0.3)] mb-5 text-left">
                  <div className="bg-white/10 rounded-xl px-3 py-2 text-[11px] font-mono text-white/80 mb-3">
                    Mt Batur sunrise jeep...
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-white/55">
                    <span>Itinerary</span>
                    <span>Pricing</span>
                    <span className="text-white font-semibold">Live</span>
                  </div>
                </div>

                <div>
                  <h3 className="soc-display text-[20px] font-semibold tracking-[-0.025em] text-[#0A0A0B]">
                    100+ operator tools
                  </h3>
                  <p className="text-[14px] text-[#525866] mt-1">
                    one <span className="font-mono text-[#0A0A0B] bg-white px-1.5 py-0.5 rounded border border-[#E5E7EB] text-[12px]">click</span> away
                  </p>
                </div>
              </div>

              {/* Bottom Right Square: All Payment Rails */}
              <div className="soc-bento px-6 pt-6 pb-7 flex flex-col items-center justify-between text-center overflow-hidden min-h-[260px]">
                <div className="flex items-center justify-center -space-x-2 py-4">
                  <div className="w-12 h-12 rounded-xl bg-[#635BFF] text-white text-[12px] font-bold flex items-center justify-center -rotate-12 shadow-md">
                    Stripe
                  </div>
                  <div className="w-13 h-13 rounded-xl bg-[#FACC15] text-[#0A0A0B] text-[12px] font-bold flex items-center justify-center -rotate-3 shadow-md z-10">
                    QRIS
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#0D74CE] text-white text-[12px] font-bold flex items-center justify-center rotate-6 shadow-md z-20">
                    Pay
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#EA580C] text-white text-[11px] font-bold flex items-center justify-center rotate-12 shadow-md">
                    Xendit
                  </div>
                </div>

                <div>
                  <h3 className="soc-display text-[20px] font-semibold tracking-[-0.025em] text-[#0A0A0B] leading-tight">
                    All payment rails
                    <br />
                    welcome
                  </h3>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- 4. CENTERED INFRASTRUCTURE STRIP --- */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 text-center">
          <div className="max-w-3xl mx-auto space-y-6">
            <h2
              className="soc-display text-[32px] sm:text-[42px] font-semibold tracking-[-0.034em] leading-[1.08] text-[#0A0A0B]"
              style={{ textWrap: 'balance' }}
            >
              Infrastructure for your tours
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[13.5px] font-medium text-[#525866]">
              <span className="inline-flex items-center gap-1.5 text-[#0A0A0B]">
                <Compass className="w-4 h-4" /> Tours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Car className="w-4 h-4 text-[#0D74CE]" /> Car Rentals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-[#16A34A]" /> WhatsApp
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0A0A0B]" /> Waivers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#6366F1]" /> Proposals
              </span>
            </div>

            <div>
              <Link
                to="/features"
                className="soc-capsule-ink h-[42px] px-6 text-[13.5px]"
              >
                Learn more
              </Link>
            </div>
          </div>
        </section>

        {/* --- 5. TWO-COLUMN FEATURE BENTO CARDS --- */}
        <section className="py-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Card: Branching Channels Diagram */}
            <div className="soc-bento p-8 sm:p-11 flex flex-col items-center justify-between text-center min-h-[420px]">
              <div className="w-full max-w-[340px] py-6 flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-white shadow-[0_6px_20px_-6px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.06)] flex items-center justify-center mb-2">
                  <Compass className="w-8 h-8 text-[#0A0A0B]" />
                </div>

                <svg viewBox="0 0 300 46" className="w-full h-11" aria-hidden="true">
                  <path d="M150,0 C150,24 50,18 50,46" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
                  <path d="M150,0 L150,46" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
                  <path d="M150,0 C150,24 250,18 250,46" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
                </svg>

                <div className="grid grid-cols-3 gap-4 w-full">
                  {[
                    { label: 'mobile', icon: Smartphone },
                    { label: 'web', icon: Monitor },
                    { label: 'whatsapp', icon: MessageCircle }
                  ].map((ch) => (
                    <div
                      key={ch.label}
                      className="rounded-2xl bg-[#EAECEF] py-4 px-2 flex flex-col items-center gap-1.5 text-[#525866]"
                    >
                      <ch.icon className="w-5 h-5" />
                      <span className="text-[11px] font-mono">{ch.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 max-w-sm">
                <h3 className="soc-display text-[26px] sm:text-[28px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#0A0A0B]">
                  Get your tours on every channel
                </h3>
                <p className="text-[14.5px] text-[#525866] leading-relaxed">
                  Publish once and accept bookings from mobile, desktop web, and WhatsApp links from a single catalog.
                </p>
                <Link
                  to="/features/design"
                  className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8] pt-1"
                >
                  <span>Learn more</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Right Card: Instant Live Updates Card */}
            <div className="soc-bento p-8 sm:p-11 flex flex-col items-center justify-between text-center min-h-[420px]">
              <div className="w-full max-w-[330px] py-8 relative flex flex-col items-center">
                <div className="w-[88%] rounded-xl bg-white/80 border border-[#E5E7EB] px-4 py-2.5 flex items-center justify-between text-[11px] text-[#6B7280] -mb-3">
                  <span className="font-mono">Catalog sync #124</span>
                  <span>2m ago</span>
                </div>
                <div className="relative z-10 w-full rounded-2xl bg-white shadow-[0_14px_34px_-12px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.06)] p-5 text-left space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13.5px] font-semibold text-[#0A0A0B] inline-flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#0A0A0B]" />
                      Instant rate update
                    </span>
                    <span className="text-[11px] font-mono text-[#6B7280]">Live</span>
                  </div>
                  <div className="grid grid-cols-3 text-[11px] text-[#6B7280] border-t border-[#F1F3F5] pt-2.5">
                    <span>Channel</span>
                    <span>Status</span>
                    <span className="text-right">Synced</span>
                  </div>
                  <div className="grid grid-cols-3 items-center text-[12.5px]">
                    <span className="font-medium text-[#0A0A0B]">Direct Site</span>
                    <span className="font-mono text-[#525866]">0.4s</span>
                    <span className="text-right font-mono font-semibold text-[#15803D]">100%</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 max-w-sm">
                <h3 className="soc-display text-[26px] sm:text-[28px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#0A0A0B]">
                  Get the latest rates live, instantly
                </h3>
                <p className="text-[14.5px] text-[#525866] leading-relaxed">
                  Push seasonal pricing, availability slots, and promo codes across your storefront in real time.
                </p>
                <Link
                  to="/features/operations"
                  className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8] pt-1"
                >
                  <span>Learn more</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* --- 6. FULL-WIDTH CENTERED PHONE + BOOKING + ACTIVITY LOG SHOWCASE --- */}
        <section className="py-5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto soc-bento pt-12 sm:pt-14 px-5 sm:px-10 overflow-hidden">
            <div className="text-center max-w-xl mx-auto space-y-3 mb-10">
              <h2
                className="soc-display text-[30px] sm:text-[38px] font-semibold tracking-[-0.032em] leading-[1.08] text-[#0A0A0B]"
                style={{ textWrap: 'balance' }}
              >
                An AI concierge in every traveler&rsquo;s pocket
              </h2>
              <p className="text-[15px] text-[#525866] leading-relaxed">
                Answer inquiries 24/7 from your live tour catalog, build multi-day itineraries, and send direct payment links that convert on mobile.
              </p>
              <Link
                to="/features/ai"
                className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8] pt-1"
              >
                <span>Learn more</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
              {/* Left Floating Booking Session Card */}
              <div className="lg:col-span-4 pb-8 space-y-3 hidden lg:block">
                <div className="soc-card p-5 space-y-3.5 text-left">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[13.5px] font-semibold text-[#0A0A0B]">Direct booking session</p>
                      <p className="text-[11px] font-mono text-[#6B7280]">Mt Batur Sunrise Jeep · 2 Pax</p>
                    </div>
                    <span className="text-[11px] font-medium text-[#15803D] bg-[#F0FDF4] px-2.5 py-0.5 rounded-full">
                      Paid
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-[12px] border-t border-[#F1F3F5] pt-3">
                    <div>
                      <p className="text-[#6B7280]">Gateway</p>
                      <p className="font-semibold text-[#0A0A0B]">Stripe Direct</p>
                    </div>
                    <div>
                      <p className="text-[#6B7280]">Tripbone Fee</p>
                      <p className="font-mono font-semibold text-[#0D74CE] tabular-nums">$0.00 (0%)</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="soc-card-flat p-3 text-left">
                    <div className="h-14 rounded-lg bg-[#F5F6F8] mb-2 flex items-center justify-center">
                      <QrCode className="w-6 h-6 text-[#0A0A0B]" />
                    </div>
                    <p className="text-[11px] font-mono text-[#6B7280]">voucher-pdf</p>
                  </div>
                  <div className="soc-card-flat p-3 text-left">
                    <div className="h-14 rounded-lg bg-[#EFF6FF] mb-2 flex items-center justify-center">
                      <ShieldCheck className="w-6 h-6 text-[#0D74CE]" />
                    </div>
                    <p className="text-[11px] font-mono text-[#6B7280]">waiver-signed</p>
                  </div>
                </div>
              </div>

              {/* Center Phone Mockup */}
              <div className="lg:col-span-4 flex justify-center -mb-6">
                <img
                  src="https://i.ibb.co.com/200fvQDY/iphone-17-pro-max-flat-mockup.png"
                  alt="Tripbone Mobile Storefront Preview"
                  referrerPolicy="no-referrer"
                  className="w-[245px] sm:w-[270px] h-auto object-contain select-none drop-shadow-[0_18px_36px_rgba(15,23,42,0.18)]"
                />
              </div>

              {/* Right Interactive Activity Log Panel */}
              <div className="lg:col-span-4 pb-8">
                <div className="soc-card overflow-hidden text-left">
                  <div className="flex border-b border-[#ECEEF1] bg-[#F8F9FB]">
                    <button
                      type="button"
                      onClick={() => setActiveLogTab('whatsapp')}
                      className={cn(
                        'flex-1 py-2.5 text-[12px] font-medium cursor-pointer transition-colors',
                        activeLogTab === 'whatsapp'
                          ? 'bg-white text-[#0A0A0B] border-b-2 border-[#0A0A0B]'
                          : 'text-[#6B7280] hover:text-[#0A0A0B]'
                      )}
                    >
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLogTab('payments')}
                      className={cn(
                        'flex-1 py-2.5 text-[12px] font-medium cursor-pointer transition-colors',
                        activeLogTab === 'payments'
                          ? 'bg-white text-[#0A0A0B] border-b-2 border-[#0A0A0B]'
                          : 'text-[#6B7280] hover:text-[#0A0A0B]'
                      )}
                    >
                      Payments
                    </button>
                  </div>

                  <div className="p-4 space-y-2.5 font-mono text-[11px] tabular-nums">
                    {activeLogTab === 'whatsapp' ? (
                      <>
                        <p className="text-[#0A0A0B] font-semibold">Dispatch flow · 4 events</p>
                        <p className="text-[#525866]">
                          <span className="text-[#9CA3AF]">0:01</span> Guest inquiry answered by AI
                        </p>
                        <p className="text-[#525866]">
                          <span className="text-[#9CA3AF]">0:14</span> Proposal link sent via WhatsApp
                        </p>
                        <p className="bg-[#0A0A0B] text-white px-2 py-1 rounded">
                          <span className="text-white/60">0:46</span> PDF voucher delivered
                        </p>
                        <p className="text-[#525866]">
                          <span className="text-[#9CA3AF]">07:00</span> Driver pickup card dispatched
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[#0A0A0B] font-semibold">BYOPG ledger · 0% cut</p>
                        <p className="text-[#525866]">
                          <span className="text-[#9CA3AF]">0:02</span> Checkout initialized · $140.00
                        </p>
                        <p className="text-[#525866]">
                          <span className="text-[#9CA3AF]">0:08</span> 3DS card verified via Stripe
                        </p>
                        <p className="bg-[#0D74CE] text-white px-2 py-1 rounded">
                          <span className="text-white/75">0:09</span> Tripbone commission: $0.00
                        </p>
                        <p className="text-[#525866]">
                          <span className="text-[#9CA3AF]">T+1</span> Settled to operator bank
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- 7. TWO-COLUMN CLOSING BENTO: INTERACTIVE ROI CALCULATOR + ANALYTICS --- */}
        <section id="calculator" className="py-5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left Card: Live Interactive Commission Savings Calculator */}
            <div className="soc-bento p-7 sm:p-10 space-y-6">
              <div className="space-y-2">
                <h2 className="soc-display text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#0A0A0B]">
                  Keep 100% of every booking
                </h2>
                <p className="text-[14.5px] text-[#525866]">
                  Estimate how much stays in your bank when switching from OTAs to Tripbone BYOPG.
                </p>
              </div>

              <div className="soc-card p-5 space-y-4">
                <div className="flex justify-between items-baseline">
                  <label className="text-[12.5px] font-medium text-[#525866]">
                    Monthly tour sales
                  </label>
                  <span className="text-[20px] font-semibold font-mono text-[#0A0A0B] tabular-nums">
                    ${calcMonthlyRevenue.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min="2000"
                  max="100000"
                  step="1000"
                  value={calcMonthlyRevenue}
                  onChange={(e) => setCalcMonthlyRevenue(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#E5E7EB] rounded-lg appearance-none cursor-pointer accent-[#0A0A0B]"
                />

                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  {[
                    { rate: 6, label: '6%' },
                    { rate: 18, label: '18%' },
                    { rate: 20, label: '20%' },
                    { rate: 25, label: '25%' }
                  ].map((ota) => (
                    <button
                      key={ota.rate}
                      type="button"
                      onClick={() => setCalcOtaCutPercentage(ota.rate)}
                      className={cn(
                        'py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors tabular-nums',
                        calcOtaCutPercentage === ota.rate
                          ? 'bg-[#0A0A0B] text-white'
                          : 'bg-[#F5F6F8] text-[#525866] hover:bg-[#E5E7EB]'
                      )}
                    >
                      {ota.label} cut
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'stripe', name: 'Stripe' },
                    { id: 'midtrans', name: 'Midtrans' },
                    { id: 'xendit', name: 'Xendit' },
                    { id: 'paypal', name: 'PayPal' }
                  ].map((gw) => (
                    <button
                      key={gw.id}
                      type="button"
                      onClick={() => setActiveGatewayTab(gw.id as any)}
                      className={cn(
                        'py-1.5 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors',
                        activeGatewayTab === gw.id
                          ? 'bg-[#EFF6FF] text-[#0D74CE] ring-1 ring-[#0D74CE]/30'
                          : 'bg-[#F5F6F8] text-[#6B7280] hover:text-[#0A0A0B]'
                      )}
                    >
                      {gw.name}
                    </button>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#ECEEF1] flex items-center justify-between">
                  <div>
                    <p className="text-[11.5px] text-[#6B7280]">Annual savings recovered</p>
                    <p className="text-[28px] font-semibold font-mono text-[#0A0A0B] tabular-nums leading-tight">
                      +${annualSaved.toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGetStarted}
                    className="soc-capsule-ink h-[40px] px-5 text-[13px] cursor-pointer whitespace-nowrap"
                  >
                    Start free
                  </button>
                </div>
              </div>
            </div>

            {/* Right Card: Built-in Analytics Sparkline Mockup */}
            <div className="soc-bento p-7 sm:p-10 flex flex-col justify-between text-center">
              <div className="soc-card p-5 text-left mb-7">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-[12px] font-medium text-[#525866]">Direct revenue retained</p>
                    <p className="text-[24px] font-semibold font-mono text-[#0A0A0B] tabular-nums">
                      ${monthlySaved.toLocaleString()}/mo
                    </p>
                    <p className="text-[11.5px] font-medium text-[#15803D]">
                      +{calcOtaCutPercentage}% margin vs OTAs
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-[#6B7280] bg-[#F5F6F8] px-2.5 py-1 rounded-md">
                    0% fee
                  </span>
                </div>

                <svg viewBox="0 0 360 110" className="w-full h-24" aria-hidden="true">
                  <defs>
                    <linearGradient id="expoChartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0D74CE" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#0D74CE" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,84 C45,76 75,92 120,62 C165,34 195,58 240,40 C285,22 320,38 360,18 L360,110 L0,110 Z"
                    fill="url(#expoChartFill)"
                  />
                  <path
                    d="M0,84 C45,76 75,92 120,62 C165,34 195,58 240,40 C285,22 320,38 360,18"
                    fill="none"
                    stroke="#0D74CE"
                    strokeWidth="2.2"
                  />
                  <circle cx="120" cy="62" r="3.5" fill="#FFFFFF" stroke="#0D74CE" strokeWidth="2" />
                  <circle cx="240" cy="40" r="3.5" fill="#FFFFFF" stroke="#0D74CE" strokeWidth="2" />
                  <circle cx="360" cy="18" r="3.5" fill="#FFFFFF" stroke="#0D74CE" strokeWidth="2" />
                </svg>

                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#ECEEF1] text-center font-mono tabular-nums">
                  {[
                    { k: 'Setup', v: '2 min' },
                    { k: 'Cut', v: '0%' },
                    { k: 'Gateways', v: '8+' },
                    { k: 'Migration', v: '24h' }
                  ].map((m) => (
                    <div key={m.k}>
                      <p className="text-[10px] text-[#6B7280]">{m.k}</p>
                      <p className="text-[12.5px] font-semibold text-[#0A0A0B]">{m.v}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-w-sm mx-auto">
                <h3 className="soc-display text-[26px] sm:text-[28px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#0A0A0B]">
                  Built-in monitoring and booking analytics
                </h3>
                <p className="text-[14px] text-[#525866]">
                  Track direct conversions, driver assignments, and revenue payouts from one clean console.
                </p>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8] pt-1"
                >
                  <span>View pricing</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* --- 8. LIVE PRODUCTION STOREFRONTS --- */}
        <section id="showcases" className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-xl space-y-2">
                <p className="soc-eyebrow">Live production storefronts</p>
                <h2 className="soc-display text-[32px] sm:text-[40px] font-semibold tracking-[-0.032em] leading-[1.08] text-[#0A0A0B]">
                  Built with Tripbone
                </h2>
              </div>
              <Link
                to="/directory"
                className="soc-capsule-paper h-[40px] px-5 text-[13px] whitespace-nowrap shrink-0"
              >
                <span>Explore directory</span>
                <Globe className="w-3.5 h-3.5 text-[#525866]" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {showcases.length > 0 ? (
                showcases.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="soc-bento p-3 flex flex-col justify-between group"
                  >
                    <div className="bg-white rounded-[20px] overflow-hidden border border-[#E5E7EB]/80 flex flex-col flex-1">
                      <div className="h-8 bg-[#F8F9FB] border-b border-[#ECEEF1] flex items-center px-3.5 justify-between">
                        <span className="text-[11px] font-mono text-[#6B7280] truncate max-w-[200px]">
                          {item.url ? item.url.replace(/^https?:\/\//i, '') : 'partner-site'}
                        </span>
                        <Globe className="w-3 h-3 text-[#9CA3AF]" />
                      </div>
                      <div className="relative h-[200px] w-full overflow-hidden bg-[#F5F6F8]">
                        {item.screenshotUrl ? (
                          <img
                            src={item.screenshotUrl}
                            alt={item.title}
                            className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#9CA3AF]">
                            <Layers className="w-8 h-8 stroke-1" />
                            <span className="text-[11px] font-medium mt-2">Verified Partner</span>
                          </div>
                        )}
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between text-left">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <h3 className="text-[15px] font-semibold text-[#0A0A0B] truncate">{item.title}</h3>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#0D74CE] shrink-0" />
                          </div>
                          <p className="text-[12px] text-[#6B7280] mb-2">
                            {item.location || 'Global Operations'} · {item.category || 'Tours & Excursions'}
                          </p>
                          <p className="text-[13px] text-[#525866] leading-relaxed line-clamp-2">
                            {item.description || 'Verified Tripbone partner website.'}
                          </p>
                        </div>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#0D74CE] hover:text-[#0A5EA8]"
                        >
                          <span>Visit site</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))
              ) : !loadingShowcases ? (
                [
                  {
                    title: 'Bali Gorilla ATV Adventure',
                    domain: 'baligorillaatv.com',
                    location: 'Bali, Indonesia',
                    category: 'Adventure & ATV',
                    desc: 'Direct booking platform for ATV rides, rafting, and volcano sunrise excursions.',
                    img: 'https://i.ibb.co.com/8hnJ2jy/Bali-Gorilla-ATV-Adventure-Adventure-Tours-in-Bali-07-25-2026-10-30-PM-optimized.webp'
                  },
                  {
                    title: 'Bali Dream Trip',
                    domain: 'balidreamtrip.com',
                    location: 'Bali, Indonesia',
                    category: 'Boat & Island Charters',
                    desc: 'Private island hopping and luxury boat charter storefront with instant multi-currency checkout.',
                    img: 'https://i.ibb.co.com/PzbSvVB4/Book-Bali-Adventure-Activities-and-Tours-in-Bali-Bali-Dream-Trip-07-25-2026-10-29-PM-optimized.webp'
                  },
                  {
                    title: 'Smart Bali Tours',
                    domain: 'smartbalitours.com',
                    location: 'Indonesia',
                    category: 'Custom Itineraries',
                    desc: 'Tailor-made private excursion storefront with automated WhatsApp dispatch.',
                    img: 'https://i.ibb.co.com/fYYSHPsS/Smart-Bali-Tours-Tours-Adventure-in-Bali-07-25-2026-10-28-PM-optimized.webp'
                  }
                ].map((item, i) => (
                  <div key={i} className="soc-bento p-3">
                    <div className="bg-white rounded-[20px] overflow-hidden border border-[#E5E7EB]/80">
                      <div className="h-8 bg-[#F8F9FB] border-b border-[#ECEEF1] flex items-center px-3.5 justify-between">
                        <span className="text-[11px] font-mono text-[#6B7280]">{item.domain}</span>
                        <Globe className="w-3 h-3 text-[#9CA3AF]" />
                      </div>
                      <div className="relative h-[200px] w-full overflow-hidden bg-[#F5F6F8]">
                        <img
                          src={item.img}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="p-5 text-left">
                        <div className="flex items-center gap-1.5 mb-1">
                          <h3 className="text-[15px] font-semibold text-[#0A0A0B] truncate">{item.title}</h3>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0D74CE] shrink-0" />
                        </div>
                        <p className="text-[12px] text-[#6B7280] mb-2">
                          {item.location} · {item.category}
                        </p>
                        <p className="text-[13px] text-[#525866] leading-relaxed line-clamp-2">{item.desc}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                [1, 2, 3].map((n) => (
                  <div key={n} className="soc-bento p-3 animate-pulse">
                    <div className="h-[310px] rounded-[20px] bg-[#EAECEF]" />
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* --- 9. CLEAN COMPARISON TABLE (Legacy OTAs vs Tripbone) --- */}
        <section className="py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="soc-bento p-8 sm:p-10 text-left">
              <div className="flex items-center justify-between mb-6">
                <h3 className="soc-display text-[22px] font-semibold text-[#0A0A0B]">Fragmented Tools &amp; OTAs</h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6B7280]">Legacy</span>
              </div>
              <ul className="space-y-3.5">
                {[
                  'Pay 20% to 25% commission on every booking to OTAs',
                  'Hire developers ($3,000+) to maintain WordPress sites',
                  'Patch together 8+ separate plugins, hosting & SSL',
                  'Manual WhatsApp messaging & driver spreadsheets',
                  'Delayed OTA payouts held for 30–60 days'
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-[14px] text-[#525866]">
                    <X className="w-4 h-4 text-[#9CA3AF] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="soc-card p-8 sm:p-10 text-left">
              <div className="flex items-center justify-between mb-6">
                <h3 className="soc-display text-[22px] font-semibold text-[#0A0A0B]">The Tripbone Platform</h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#0D74CE]">0% Fee</span>
              </div>
              <ul className="space-y-3.5">
                {[
                  '0% booking commission — keep 100% of direct revenue',
                  'Launch your complete website & tour catalog in 2 minutes',
                  'Universal BYOPG: direct bank payouts via Stripe/Midtrans',
                  'Automated WhatsApp tickets & driver pickup cards',
                  'Custom domain, cloud hosting, SSL & AI tools included'
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-[14px] font-medium text-[#0A0A0B]">
                    <Check className="w-4 h-4 text-[#0D74CE] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* --- 10. EDITORIAL FAQ ACCORDION --- */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <h2 className="soc-display mb-10 text-[30px] sm:text-[38px] font-semibold leading-[1.08] tracking-[-0.032em] text-[#0A0A0B] text-center">
              Frequently asked questions
            </h2>

            <div className="divide-y divide-[#ECEEF1] border-t border-b border-[#ECEEF1]">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="flex items-center justify-between w-full py-5 font-medium text-left text-[#0A0A0B] cursor-pointer hover:text-[#0D74CE] transition-colors"
                    >
                      <span className="text-[15.5px] pr-4">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0A0A0B]' : 'text-[#9CA3AF]'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-5 text-[14.5px] text-[#525866] leading-relaxed">
                        <p>{faq.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* --- 11. MINIMALIST CLOSING CTA --- */}
        <section className="py-10 px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-[1200px] mx-auto soc-bento py-16 sm:py-20 px-6 text-center">
            <h2
              className="soc-display text-[32px] sm:text-[46px] font-semibold tracking-[-0.035em] leading-[1.06] text-[#0A0A0B] max-w-2xl mx-auto mb-4"
              style={{ textWrap: 'balance' }}
            >
              Keep 100% of your direct bookings
            </h2>
            <p className="text-[15.5px] text-[#525866] max-w-xl mx-auto mb-8 leading-relaxed">
              Launch your custom storefront with direct bank payouts, digital waivers, and automated WhatsApp driver dispatch in minutes.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="soc-capsule-ink w-full sm:w-auto h-[46px] px-7 text-[14px] cursor-pointer"
              >
                <span>Get started free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMigrationSuccess(false);
                  setShowMigrationModal(true);
                }}
                className="soc-capsule-paper bg-white hover:bg-[#F1F3F5] border border-[#E5E7EB] w-full sm:w-auto h-[46px] px-7 text-[14px] cursor-pointer"
              >
                <span>Claim free 24h migration</span>
              </button>
            </div>
            <p className="text-[12px] text-[#6B7280] mt-5">
              No credit card required · Free 7-day trial · Cancel anytime
            </p>
          </div>
        </section>
      </div>

      {/* Lead Capture Modal for Watch Demo */}
      <AnimatePresence>
        {showDemoModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDemoModal(false)}
              className="absolute inset-0 bg-[#0A0A0B]/45 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              className="relative w-full max-w-md soc-card p-7 overflow-hidden text-[#0A0A0B]"
            >
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                aria-label="Close modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F5F6F8] text-[#525866] hover:text-[#0A0A0B] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative text-center mb-6">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 bg-[#F5F6F8] text-[#0A0A0B]">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <h3 className="soc-display text-xl font-semibold text-[#0A0A0B] tracking-tight">
                  Access Live Interactive Demo
                </h3>
                <p className="text-[#525866] text-xs mt-1.5">
                  See how Tripbone provisions complete multi-tenant websites in under 2 minutes.
                </p>
              </div>

              <form onSubmit={handleWatchDemoSubmit} className="space-y-3.5 max-h-[75vh] overflow-y-auto px-0.5">
                <div>
                  <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={demoLead.name}
                    onChange={(e) => setDemoLead({ ...demoLead, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Business / Agency Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Bali Gorilla Adventure"
                    value={demoLead.companyName}
                    onChange={(e) => setDemoLead({ ...demoLead, companyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Work Email</label>
                  <input
                    type="email"
                    required
                    placeholder="john@example.com"
                    value={demoLead.email}
                    onChange={(e) => setDemoLead({ ...demoLead, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0A0A0B] mb-1">WhatsApp / Phone Number</label>
                  <CountryPhoneInput
                    value={demoPhoneData}
                    onChange={setDemoPhoneData}
                    theme="light"
                    showWhatsappToggle={false}
                    className="border-[#E5E7EB] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Monthly Booking Volume</label>
                  <select
                    value={demoLead.monthlyBookings}
                    onChange={(e) => setDemoLead({ ...demoLead, monthlyBookings: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-[13px] outline-none text-[#0A0A0B]"
                  >
                    <option value="1-20">Just starting out (1-20 bookings/mo)</option>
                    <option value="20-100">Growing operator (20-100 bookings/mo)</option>
                    <option value="100-500">Established agency (100-500 bookings/mo)</option>
                    <option value="500+">High volume / Enterprise (500+ bookings/mo)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingLead}
                  className="soc-capsule-ink w-full mt-3 h-[44px] text-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingLead ? (
                    <span>Redirecting to Demo...</span>
                  ) : (
                    <>
                      <span>Launch Live Demo</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <p className="text-center text-[11px] text-[#6B7280] mt-3.5">
                Instant access · We respect your privacy
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Free 24-Hour Done-For-You OTA Migration Modal */}
      <AnimatePresence>
        {showMigrationModal && (
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMigrationModal(false)}
              className="absolute inset-0 bg-[#0A0A0B]/45 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              className="relative w-full max-w-lg soc-card p-7 overflow-hidden text-[#0A0A0B]"
            >
              <button
                type="button"
                onClick={() => setShowMigrationModal(false)}
                aria-label="Close modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F5F6F8] text-[#525866] hover:text-[#0A0A0B] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {migrationSuccess ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="soc-display text-xl font-semibold text-[#0A0A0B]">
                    Migration Request Received
                  </h3>
                  <p className="text-sm text-[#525866] max-w-sm mx-auto leading-relaxed">
                    Our onboarding team is importing your listings from{' '}
                    <span className="font-mono font-semibold text-[#0A0A0B]">{migrationLead.sourceUrl}</span>. We will send your live preview link via WhatsApp &amp; Email within 24 hours.
                  </p>
                  <div className="pt-3 flex flex-col sm:flex-row gap-2.5 justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMigrationModal(false);
                        navigate('/signup');
                      }}
                      className="soc-capsule-ink px-6 h-[42px] text-xs cursor-pointer"
                    >
                      Or Create Self-Serve Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMigrationModal(false)}
                      className="soc-capsule-paper px-5 h-[42px] text-xs cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="relative text-left mb-6">
                    <p className="soc-eyebrow mb-2">Free 24-hour white-glove setup</p>
                    <h3 className="soc-display text-xl sm:text-2xl font-semibold text-[#0A0A0B] tracking-tight">
                      We&rsquo;ll Migrate Your Tours for Free in 24 Hours
                    </h3>
                    <p className="text-[#525866] text-xs mt-1.5 leading-relaxed">
                      Paste your Viator, GetYourGuide, TripAdvisor, Instagram, or current website link. We&rsquo;ll build your ready-to-book Tripbone storefront with 0% commission.
                    </p>
                  </div>

                  <form onSubmit={handleMigrationSubmit} className="space-y-3.5 max-h-[75vh] overflow-y-auto px-0.5">
                    <div>
                      <label className="block text-xs font-medium text-[#0A0A0B] mb-1">
                        Viator / GetYourGuide / Website / Instagram Link *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. viator.com/operator/... or instagram.com/yourtours"
                        value={migrationLead.sourceUrl}
                        onChange={(e) => setMigrationLead({ ...migrationLead, sourceUrl: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Your Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Made Wijaya"
                          value={migrationLead.name}
                          onChange={(e) => setMigrationLead({ ...migrationLead, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Company Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Bali Horizon Tours"
                          value={migrationLead.companyName}
                          onChange={(e) => setMigrationLead({ ...migrationLead, companyName: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#0A0A0B] mb-1">Work Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="you@yourcompany.com"
                        value={migrationLead.email}
                        onChange={(e) => setMigrationLead({ ...migrationLead, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#F5F6F8] focus:bg-white border border-[#E5E7EB] focus:border-[#0A0A0B] rounded-xl text-[13px] transition outline-none text-[#0A0A0B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#0A0A0B] mb-1">WhatsApp Number (For Live Preview Link) *</label>
                      <CountryPhoneInput
                        value={demoPhoneData}
                        onChange={setDemoPhoneData}
                        theme="light"
                        showWhatsappToggle={false}
                        className="border-[#E5E7EB] text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#0A0A0B] mb-1">What Do You Offer?</label>
                      <select
                        value={migrationLead.fleetType}
                        onChange={(e) => setMigrationLead({ ...migrationLead, fleetType: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#F5F6F8] border border-[#E5E7EB] rounded-xl text-[13px] outline-none text-[#0A0A0B]"
                      >
                        <option value="both">Tours &amp; Activities + Car/Driver Rentals</option>
                        <option value="tours">Tours, Activities &amp; Excursions Only</option>
                        <option value="rentals">Car, Van, Scooter or Boat Rentals Only</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingLead}
                      className="soc-capsule-ink w-full mt-3 h-[44px] text-sm cursor-pointer disabled:opacity-50"
                    >
                      {submittingLead ? (
                        <span>Submitting Request...</span>
                      ) : (
                        <>
                          <span>Build My Free Preview Site in 24h</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="text-center text-[11px] text-[#6B7280] mt-3.5">
                    100% Free Migration · Zero obligation · Keep 100% of direct bookings
                  </p>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
