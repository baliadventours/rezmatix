import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { db, collection, getDocs, addDoc } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { useSettings } from '../lib/SettingsContext';
import { cn } from '../lib/utils';
import {
  Compass,
  ArrowRight,
  ArrowUpRight,
  Play,
  MessageCircle,
  Check,
  Globe,
  ChevronRight,
  X,
  ChevronDown,
  Layers,
  ExternalLink,
  Rocket,
  Smartphone,
  CheckCircle2,
  Car,
  ShieldCheck,
  QrCode,
  Sparkles,
  Monitor,
  FileText,
} from 'lucide-react';
import {
  trackPostHogMarketingCTA,
  trackPostHogDemoModalOpen,
  trackPostHogDemoLeadSubmit,
} from '../lib/posthog';
import { CountryPhoneInput, CountryPhoneValue } from '../components/UI/CountryPhoneInput';
import { detectUserCountry } from '../lib/countryPhoneData';
import { RezmatixHeroDashboard } from '../components/SaaS/RezmatixHeroDashboard';
import { RezmatixMark } from '../components/SaaS/RezmatixLogo';

const WORKFLOW_BLOCKS: Array<{
  id: string;
  step: string;
  title: string;
  desc: string;
  cta: string;
  action?: 'migration';
  href?: string;
  highlightMetric: string;
  highlightSub: string;
}> = [
  {
    id: 'migrate',
    step: '01',
    title: 'Migrate existing tours',
    desc: 'Paste your Viator, GetYourGuide, or current website URL. Extract photos, itineraries, inclusions, and tiered pricing in seconds — or claim our free 24-hour done-for-you migration.',
    cta: 'Start free 24h migration',
    action: 'migration',
    highlightMetric: '30 sec',
    highlightSub: 'AI listing extraction from Viator & GYG',
  },
  {
    id: 'design',
    step: '02',
    title: 'Launch your direct storefront',
    desc: 'Publish a mobile-first booking website on your custom domain with automatic SSL, live multi-currency conversion, and 30+ language support built in.',
    cta: 'Explore storefront builder',
    href: '/features/design',
    highlightMetric: '2 min',
    highlightSub: 'Provisioned with SSL & 10 presets',
  },
  {
    id: 'automate',
    step: '03',
    title: 'Automate WhatsApp & dispatch',
    desc: 'Auto-deliver QR vouchers, digital liability waivers, interactive proposals, and driver pickup cards over WhatsApp and email with zero spreadsheet copying.',
    cta: 'See workflow automation',
    href: '/features/operations',
    highlightMetric: '100%',
    highlightSub: 'Automated guide & guest briefings',
  },
  {
    id: 'collect',
    step: '04',
    title: 'Collect direct bank payouts',
    desc: 'Connect your own Stripe, Midtrans (QRIS/VA), Xendit, Razorpay, or PayPal account. Funds settle directly into your bank with 0% Rezmatix booking commission.',
    cta: 'View payment gateways',
    href: '/plugins',
    highlightMetric: '0% Fee',
    highlightSub: 'Direct-to-bank BYOPG settlements',
  },
];

const TRUST_PARTNERS = [
  'Stripe Direct',
  'Midtrans QRIS',
  'Xendit',
  'PayPal',
  'Viator OCTO',
  'GetYourGuide',
  'WhatsApp Cloud',
];

export default function SaaSMarketing() {
  const { settings, globalBrand } = useSettings();
  const navigate = useNavigate();

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showcases, setShowcases] = useState<any[]>([]);
  const [loadingShowcases, setLoadingShowcases] = useState(true);

  const [activeWorkflow, setActiveWorkflow] = useState<string>('migrate');
  const [activeLogTab, setActiveLogTab] = useState<'whatsapp' | 'payments'>('whatsapp');

  const [calcMonthlyRevenue, setCalcMonthlyRevenue] = useState<number>(20000);
  const [calcOtaCutPercentage, setCalcOtaCutPercentage] = useState<number>(20);
  const [activeGatewayTab, setActiveGatewayTab] = useState<'stripe' | 'midtrans' | 'xendit' | 'paypal' | 'manual'>('stripe');

  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoLead, setDemoLead] = useState({
    name: '',
    email: '',
    companyName: '',
    monthlyBookings: '10-50',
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
      dialCode: detected.dialCode,
    };
  });
  const [submittingLead, setSubmittingLead] = useState(false);

  const [showMigrationModal, setShowMigrationModal] = useState(false);
  const [migrationSuccess, setMigrationSuccess] = useState(false);
  const [migrationLead, setMigrationLead] = useState({
    name: '',
    email: '',
    companyName: '',
    sourceUrl: '',
    fleetType: 'both',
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
        source: 'free_24h_ota_migration',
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
        createdAt: new Date().toISOString(),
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
        source: 'main_hero_modal',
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
        createdAt: new Date().toISOString(),
      });
      window.location.href = `https://demo.rezmatix.com`;
    } catch (err) {
      console.error('Error saving lead:', err);
      window.location.href = `https://demo.rezmatix.com`;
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
      section: 'savings_calculator',
    });
    window.location.href = '/signup';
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
      a: "Yes. With Rezmatix's 1-Click OTA Importer, paste any Viator, GetYourGuide, or website URL to extract photos, itineraries, inclusions, and pricing in seconds — or request our Free 24-Hour Done-For-You Migration.",
    },
    {
      q: 'How does Rezmatix compare to FareHarbor, Bokun, or Rezdy?',
      a: 'FareHarbor charges up to 6% booking fees and holds payouts, while Bokun and Rezdy add transaction cuts on top of widgets. Rezmatix charges 0% commission, gives you a complete storefront and booking engine, and sends 100% of funds directly to your own payment gateway.',
    },
    {
      q: 'Can I sell both Tours and Car Rentals / Private Drivers on the same site?',
      a: 'Yes. Rezmatix includes both a native Tour & Activity Engine and a dedicated Car Rental & Charter Fleet Module with self-drive or with-driver pricing, deposits, and live availability calendars.',
    },
    {
      q: 'What payment gateways does Rezmatix support, and when do I get paid?',
      a: 'Rezmatix supports Bring-Your-Own-Payment-Gateway (BYOPG) with Stripe, Midtrans (QRIS, Virtual Accounts, Cards), Xendit, Razorpay, PayPal, Bank Transfer, and Pay on Arrival simultaneously. Every customer payment settles straight to your merchant account.',
    },
    {
      q: "Why shouldn't I just build my own website with WordPress or generic builders?",
      a: 'Maintaining live payment webhooks, multi-currency checkout, PDF vouchers, digital liability waivers, OCTO OTA sync, and custom domain SSL takes months of engineering. Rezmatix gives you production booking infrastructure in 2 minutes.',
    },
    {
      q: 'Is there a free trial available?',
      a: 'Yes. Every account starts with a full-featured 7-day free trial with no credit card required, or you can claim our Free 24-Hour Done-For-You Storefront Migration.',
    },
  ];

  const activeWfIndex = WORKFLOW_BLOCKS.findIndex((b) => b.id === activeWorkflow);
  const currentWf = WORKFLOW_BLOCKS[activeWfIndex] || WORKFLOW_BLOCKS[0];
  const platformName = globalBrand?.platformName || settings?.siteName || 'Rezmatix';

  return (
    <>
      <Helmet>
        <title>{platformName} - Direct Booking Infrastructure for Tour Operators &amp; Fleets</title>
        <meta
          name="description"
          content="Rezmatix is the 0%-commission direct booking platform for tour operators and car rental fleets with instant mobile checkout, WhatsApp dispatch, and AI itinerary tools."
        />
        <meta name="keywords" content="tour operator software, car rental booking software, direct booking engine, ai travel saas" />
      </Helmet>

      <div className="bg-white min-h-screen text-[#06231D] antialiased">
        {/* --- 1. SIGNATURE DARK-FOREST HERO WITH OVERLAPPING WHITE DASHBOARD --- */}
        <section id="hero" className="relative">
          {/* Dark Forest Top Backdrop (stops mid-way behind the floating dashboard) */}
          <div className="rz-hero-dark pt-[118px] sm:pt-[138px] pb-[190px] sm:pb-[260px] lg:pb-[320px] px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="max-w-4xl mx-auto relative z-10"
            >
              <h1
                className="soc-display text-[38px] sm:text-[54px] lg:text-[66px] font-bold leading-[1.06] tracking-[-0.038em] text-white mb-6"
                style={{ textWrap: 'balance' }}
              >
                Revolutionize the Way You{' '}
                <br className="hidden sm:block" />
                Run <span className="text-[#9AE600]">Direct Bookings</span>
              </h1>

              <p
                className="text-[15.5px] sm:text-[18px] text-[#CBE0D9] max-w-2xl mx-auto leading-[1.6] mb-9"
                style={{ textWrap: 'balance' }}
              >
                Direct. Automated. Commission-free. Manage tours, car rentals, WhatsApp dispatch, and instant bank payouts with confidence.
              </p>

              {/* Dual Centered Hero CTAs matching reference */}
              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    trackPostHogMarketingCTA({
                      ctaName: 'Get Started (Hero)',
                      location: 'hero_top',
                      destination: '/signup',
                      section: 'hero',
                    });
                    navigate('/signup');
                  }}
                  className="rz-btn-lime h-[48px] px-7 text-[14.5px] cursor-pointer whitespace-nowrap"
                >
                  <span>Get Started</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    trackPostHogDemoModalOpen({ source: 'hero_top_button' });
                    setShowDemoModal(true);
                  }}
                  className="rz-btn-outline-dark h-[48px] px-7 text-[14.5px] cursor-pointer whitespace-nowrap"
                >
                  <span>Watch Demo</span>
                </button>
              </div>
            </motion.div>
          </div>

          {/* Overlapping Floating White Dashboard Frame */}
          <div className="-mt-[155px] sm:-mt-[215px] lg:-mt-[265px] relative z-20 pb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
            >
              <RezmatixHeroDashboard />
            </motion.div>
          </div>

          {/* Trusted By Strip on Crisp White Canvas */}
          <div id="logos" className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-16 sm:pb-20 text-center">
            <p className="text-[15px] sm:text-[17px] font-medium text-[#3B524B] mb-8">
              Trusted by tour operators, charter fleets &amp; payment rails worldwide
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-9 sm:gap-x-12 gap-y-4">
              {TRUST_PARTNERS.map((partner) => (
                <span
                  key={partner}
                  className="soc-display text-[17px] sm:text-[19px] font-bold tracking-[-0.02em] text-[#9AAEA7] hover:text-[#06231D] transition-colors select-none"
                >
                  {partner}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* --- 2. BUILDING BLOCKS INTERACTIVE WORKFLOW --- */}
        <section id="how-it-works" className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8 bg-[#F4F8F6] border-y border-[#E3ECE8]">
          <div className="max-w-[1200px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              {/* Left: Editorial Numbered Interactive Workflow List */}
              <div className="lg:col-span-6 space-y-8">
                <div className="space-y-3">
                  <p className="soc-eyebrow">End-to-End Direct Stack</p>
                  <h2
                    className="soc-display text-[32px] sm:text-[42px] font-bold leading-[1.08] tracking-[-0.032em] text-[#05231D]"
                    style={{ textWrap: 'balance' }}
                  >
                    Everything required to own your bookings
                  </h2>
                </div>

                <div className="space-y-3">
                  {WORKFLOW_BLOCKS.map((item) => {
                    const isActive = activeWorkflow === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'rounded-2xl transition-all duration-200 border',
                          isActive
                            ? 'bg-white border-[#CFE0D8] p-5 shadow-[0_10px_28px_-14px_rgba(5,35,29,0.12)]'
                            : 'bg-transparent border-transparent px-4 py-3 hover:bg-white/60'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveWorkflow(item.id)}
                          className="flex items-center justify-between gap-3 text-left w-full cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5">
                            <span
                              className={cn(
                                'font-mono text-[12px] font-bold tabular-nums px-2 py-0.5 rounded-md',
                                isActive ? 'bg-[#9AE600] text-[#05231D]' : 'text-[#6A8079]'
                              )}
                            >
                              {item.step}
                            </span>
                            <span
                              className={cn(
                                'soc-display text-[18px] sm:text-[20px] font-bold tracking-[-0.02em]',
                                isActive ? 'text-[#05231D]' : 'text-[#5C706A]'
                              )}
                            >
                              {item.title}
                            </span>
                          </div>
                          <ChevronRight
                            className={cn(
                              'w-4 h-4 shrink-0 transition-transform',
                              isActive ? 'rotate-90 text-[#05231D]' : 'text-[#8FA39C]'
                            )}
                          />
                        </button>

                        {isActive && (
                          <div className="mt-3 pl-11 space-y-3">
                            <p className="text-[14.5px] text-[#4C615B] leading-[1.65]">{item.desc}</p>
                            {item.action === 'migration' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setMigrationSuccess(false);
                                  setShowMigrationModal(true);
                                }}
                                className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#0F5B43] hover:text-[#05231D] cursor-pointer"
                              >
                                <span>{item.cta}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <Link
                                to={item.href || '/features'}
                                className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#0F5B43] hover:text-[#05231D]"
                              >
                                <span>{item.cta}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Deep Forest Live Workflow Spec Panel */}
              <div className="lg:col-span-6">
                <div className="rounded-[26px] bg-[#05231D] text-white p-7 sm:p-9 border border-white/10 shadow-[0_24px_60px_-20px_rgba(5,35,29,0.35)] space-y-7">
                  <div className="flex items-center justify-between border-b border-white/10 pb-5">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#9AE600] text-[#05231D] flex items-center justify-center font-mono font-bold text-sm">
                        {currentWf.step}
                      </span>
                      <div>
                        <p className="text-[11px] font-mono text-[#8FB3A7]">Active Module</p>
                        <h3 className="soc-display text-[19px] font-bold text-white">{currentWf.title}</h3>
                      </div>
                    </div>
                    <span className="text-[12px] font-mono font-semibold text-[#9AE600] tabular-nums">
                      0% Commission
                    </span>
                  </div>

                  {/* Highlight Outcome Box */}
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="soc-display text-[36px] sm:text-[42px] font-bold text-[#9AE600] tabular-nums leading-none">
                        {currentWf.highlightMetric}
                      </p>
                      <p className="text-[13.5px] text-[#CBE0D9] mt-2">{currentWf.highlightSub}</p>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-[#0D3D31] flex items-center justify-center shrink-0">
                      <RezmatixMark className="w-6 h-6" color="#9AE600" />
                    </div>
                  </div>

                  {/* Real Capabilities Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                    {[
                      'Tours & Car Rental Fleet CRUD',
                      'OCTO v2 OTA Channel Sync',
                      'Mobile Digital Waivers & NFC',
                      'Multi-Currency + 8 Gateways',
                    ].map((cap) => (
                      <div
                        key={cap}
                        className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] border border-white/[0.07] px-3.5 py-2.5 text-[#E3F1EC]"
                      >
                        <Check className="w-4 h-4 text-[#9AE600] shrink-0" />
                        <span>{cap}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/signup')}
                      className="rz-btn-lime h-[44px] px-5 text-[13.5px] cursor-pointer"
                    >
                      <span>Start 7-Day Free Trial</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMigrationSuccess(false);
                        setShowMigrationModal(true);
                      }}
                      className="rz-btn-outline-dark h-[44px] px-5 text-[13.5px] cursor-pointer"
                    >
                      <span>Free 24h Migration</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- 3. ASYMMETRIC CAPABILITY BENTO GRID --- */}
        <section id="features" className="py-18 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-[1200px] mx-auto">
            <div className="max-w-2xl mb-12 space-y-3">
              <p className="soc-eyebrow">Built for Tours &amp; Fleets</p>
              <h2
                className="soc-display text-[32px] sm:text-[42px] font-bold tracking-[-0.032em] leading-[1.08] text-[#05231D]"
                style={{ textWrap: 'balance' }}
              >
                One operating system from checkout to field dispatch
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Tall Dark Forest Anchor Card */}
              <div className="lg:col-span-5 rounded-[26px] bg-[#05231D] text-white p-8 sm:p-10 flex flex-col justify-between min-h-[440px] relative overflow-hidden">
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#9AE600] text-[#05231D] flex items-center justify-center">
                    <Compass className="w-6 h-6" strokeWidth={2.2} />
                  </div>
                  <h3 className="soc-display text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] leading-[1.1]">
                    Rezmatix OS for Tour &amp; Fleet Operators
                  </h3>
                  <p className="text-[15px] text-[#B8D2C9] leading-relaxed">
                    Replace fragmented WordPress sites, manual WhatsApp spreadsheets, and 25% OTA cuts with a unified direct booking engine.
                  </p>
                </div>

                <div className="pt-8 space-y-5">
                  <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5 font-mono tabular-nums">
                    <div>
                      <p className="text-[24px] font-bold text-[#9AE600]">0%</p>
                      <p className="text-[12px] text-[#A2C1B7]">Booking commission</p>
                    </div>
                    <div>
                      <p className="text-[24px] font-bold text-white">8+</p>
                      <p className="text-[12px] text-[#A2C1B7]">Native payment rails</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/signup')}
                    className="rz-btn-lime h-[44px] px-6 text-[14px] w-full sm:w-auto cursor-pointer"
                  >
                    <Rocket className="w-4 h-4" />
                    <span>Launch Workspace</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Top Wide + Bottom 2 Cards */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Top Wide Card */}
                <div className="sm:col-span-2 rounded-[26px] bg-[#F4F8F6] border border-[#E2ECE8] p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div className="space-y-2.5 max-w-md">
                    <p className="soc-eyebrow">AI-Native Operations</p>
                    <h3 className="soc-display text-[24px] font-bold tracking-[-0.025em] text-[#05231D]">
                      7 specialized AI agents grounded in your catalog
                    </h3>
                    <p className="text-[14.5px] text-[#4C615B] leading-relaxed">
                      Generate full tour pages, extract OTA booking emails, and let travelers build bookable itineraries with your live rates.
                    </p>
                  </div>
                  <Link
                    to="/features/ai"
                    className="rz-btn-forest h-[42px] px-5 text-[13.5px] whitespace-nowrap shrink-0"
                  >
                    <span>Explore AI Suite</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Bottom Left Card: Multi-Channel Distribution */}
                <div className="rounded-[26px] bg-white border border-[#E2ECE8] p-7 flex flex-col justify-between min-h-[240px]">
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { label: 'Mobile', icon: Smartphone },
                        { label: 'Web', icon: Monitor },
                        { label: 'WhatsApp', icon: MessageCircle },
                      ].map((ch) => (
                        <div
                          key={ch.label}
                          className="rounded-xl bg-[#F4F8F6] border border-[#E6EFEA] py-3 px-2 flex flex-col items-center gap-1.5 text-[#0F5B43]"
                        >
                          <ch.icon className="w-4 h-4" />
                          <span className="text-[11px] font-semibold text-[#05231D]">{ch.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 space-y-1.5">
                    <h3 className="soc-display text-[19px] font-bold text-[#05231D]">Every channel synced</h3>
                    <p className="text-[13.5px] text-[#50655F] leading-relaxed">
                      Publish tours &amp; vehicles once; sync availability across web, mobile, and OCTO OTAs.
                    </p>
                  </div>
                </div>

                {/* Bottom Right Card: All Payment Rails */}
                <div className="rounded-[26px] bg-white border border-[#E2ECE8] p-7 flex flex-col justify-between min-h-[240px]">
                  <div className="flex flex-wrap gap-2">
                    {['Stripe', 'Midtrans QRIS', 'Xendit', 'PayPal', 'Razorpay', 'Cash / Deposit'].map((rail) => (
                      <span
                        key={rail}
                        className="px-3 py-1.5 rounded-lg bg-[#F4F8F6] border border-[#E2ECE8] text-[12px] font-semibold text-[#05231D]"
                      >
                        {rail}
                      </span>
                    ))}
                  </div>

                  <div className="pt-6 space-y-1.5">
                    <h3 className="soc-display text-[19px] font-bold text-[#05231D]">Bring your own gateway</h3>
                    <p className="text-[13.5px] text-[#50655F] leading-relaxed">
                      Connect global cards and local QRIS/VA payouts directly to your merchant account.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- 4. AI CONCIERGE & REAL-TIME DISPATCH LOG SHOWCASE --- */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[#F4F8F6] border-y border-[#E3ECE8]">
          <div className="max-w-[1200px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Copy & Booking Proof */}
              <div className="lg:col-span-5 space-y-6">
                <p className="soc-eyebrow">24/7 Traveler Experience</p>
                <h2
                  className="soc-display text-[30px] sm:text-[38px] font-bold tracking-[-0.032em] leading-[1.08] text-[#05231D]"
                  style={{ textWrap: 'balance' }}
                >
                  An AI concierge &amp; instant dispatch desk in one workflow
                </h2>
                <p className="text-[15.5px] text-[#4C615B] leading-relaxed">
                  Answer guest questions around the clock from your live catalog, send shareable proposals, and trigger WhatsApp vouchers plus driver pickup cards the moment payment clears.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-2xl bg-white border border-[#E2ECE8] p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-[#05231D]">QR E-Vouchers</p>
                      <p className="text-[11.5px] text-[#5C706A]">Auto PDF &amp; WA</p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E2ECE8] p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[13px] font-bold text-[#05231D]">Digital Waivers</p>
                      <p className="text-[11.5px] text-[#5C706A]">Pre-arrival e-Sign</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    to="/features/operations"
                    className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#0F5B43] hover:text-[#05231D]"
                  >
                    <span>Explore Operations &amp; Dispatch</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/industries"
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#50655F] hover:text-[#05231D]"
                  >
                    <span>See Industry Solutions</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Right Interactive Activity Stream + Session Card */}
              <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                {/* Booking Session Card */}
                <div className="rounded-2xl bg-white border border-[#E2ECE8] p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-bold text-[#05231D]">Direct booking session</p>
                        <p className="text-[12px] font-mono text-[#5C706A]">Mt Batur Sunrise Jeep · 2 Pax</p>
                      </div>
                      <span className="text-[11.5px] font-bold text-[#05231D] bg-[#9AE600] px-2.5 py-1 rounded-lg">
                        Paid
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[12.5px] border-y border-[#EEF3F0] py-4">
                      <div>
                        <p className="text-[#657973] text-[11.5px]">Payment Gateway</p>
                        <p className="font-bold text-[#05231D] mt-0.5">Stripe Direct</p>
                      </div>
                      <div>
                        <p className="text-[#657973] text-[11.5px]">Rezmatix Fee</p>
                        <p className="font-mono font-bold text-[#0F5B43] tabular-nums mt-0.5">$0.00 (0%)</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-[12.5px] text-[#4C615B]">
                      <div className="flex items-center justify-between">
                        <span>Liability waiver</span>
                        <span className="font-semibold text-[#05231D]">Signed on mobile</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Driver assignment</span>
                        <span className="font-semibold text-[#05231D]">Wayan · Jeep #04</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Pickup dispatch</span>
                        <span className="font-semibold text-[#0F5B43]">WhatsApp delivered</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[12px] text-[#5C706A] border-t border-[#EEF3F0]">
                    <span>Tour + Car Rental Native</span>
                    <span className="font-mono font-semibold text-[#05231D] tabular-nums">$140.00 Net</span>
                  </div>
                </div>

                {/* Interactive WhatsApp / Payments Event Feed */}
                <div className="rounded-2xl bg-[#05231D] text-white border border-white/10 overflow-hidden flex flex-col">
                  <div className="flex border-b border-white/10 bg-white/[0.03] p-1.5 gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveLogTab('whatsapp')}
                      className={cn(
                        'flex-1 py-2 rounded-xl text-[12.5px] font-bold cursor-pointer transition-colors',
                        activeLogTab === 'whatsapp'
                          ? 'bg-[#9AE600] text-[#05231D]'
                          : 'text-[#B8D2C9] hover:text-white'
                      )}
                    >
                      WhatsApp Flow
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLogTab('payments')}
                      className={cn(
                        'flex-1 py-2 rounded-xl text-[12.5px] font-bold cursor-pointer transition-colors',
                        activeLogTab === 'payments'
                          ? 'bg-[#9AE600] text-[#05231D]'
                          : 'text-[#B8D2C9] hover:text-white'
                      )}
                    >
                      BYOPG Payouts
                    </button>
                  </div>

                  <div className="p-5 space-y-3 font-mono text-[12px] tabular-nums flex-1">
                    {activeLogTab === 'whatsapp' ? (
                      <>
                        <p className="text-[#9AE600] font-semibold">Dispatch sequence · 4 automated steps</p>
                        <p className="text-[#CFE3DC]">
                          <span className="text-[#7B9E93]">00:01</span> Guest inquiry answered by AI Concierge
                        </p>
                        <p className="text-[#CFE3DC]">
                          <span className="text-[#7B9E93]">00:14</span> Custom proposal link sent on WhatsApp
                        </p>
                        <p className="bg-[#9AE600] text-[#05231D] font-semibold px-3 py-2 rounded-lg">
                          <span className="opacity-70">00:46</span> QR PDF voucher + waiver link delivered
                        </p>
                        <p className="text-[#CFE3DC]">
                          <span className="text-[#7B9E93]">07:00</span> Driver pickup card &amp; hotel pin dispatched
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[#9AE600] font-semibold">Merchant settlement · 0% platform cut</p>
                        <p className="text-[#CFE3DC]">
                          <span className="text-[#7B9E93]">00:02</span> Checkout initialized · $140.00 USD
                        </p>
                        <p className="text-[#CFE3DC]">
                          <span className="text-[#7B9E93]">00:08</span> 3DS verified via Stripe / Midtrans
                        </p>
                        <p className="bg-[#9AE600] text-[#05231D] font-semibold px-3 py-2 rounded-lg">
                          <span className="opacity-70">00:09</span> Rezmatix booking fee: $0.00
                        </p>
                        <p className="text-[#CFE3DC]">
                          <span className="text-[#7B9E93]">T+1d</span> Settled directly into operator bank
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- 5. INTERACTIVE COMMISSION SAVINGS CALCULATOR --- */}
        <section id="calculator" className="py-18 sm:py-24 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Controls */}
            <div className="lg:col-span-7 rounded-[26px] bg-[#F4F8F6] border border-[#E2ECE8] p-7 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-2">
                <p className="soc-eyebrow">Commission Calculator</p>
                <h2 className="soc-display text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.1] text-[#05231D]">
                  Calculate how much revenue stays in your bank
                </h2>
                <p className="text-[14.5px] text-[#50655F]">
                  Slide your monthly sales to compare legacy OTA &amp; booking fees against Rezmatix 0%-commission direct checkout.
                </p>
              </div>

              <div className="rounded-2xl bg-white border border-[#E2ECE8] p-6 space-y-5">
                <div className="flex justify-between items-baseline">
                  <label className="text-[13px] font-semibold text-[#4C615B]">Monthly direct &amp; OTA sales</label>
                  <span className="soc-display text-[24px] font-bold font-mono text-[#05231D] tabular-nums">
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
                  aria-label="Monthly tour sales"
                  className="w-full h-2 bg-[#E3ECE8] rounded-lg appearance-none cursor-pointer accent-[#05231D]"
                />

                <div>
                  <p className="text-[12px] font-medium text-[#5C706A] mb-2">Current OTA / legacy booking fee rate</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { rate: 6, label: '6%' },
                      { rate: 18, label: '18%' },
                      { rate: 20, label: '20%' },
                      { rate: 25, label: '25%' },
                    ].map((ota) => (
                      <button
                        key={ota.rate}
                        type="button"
                        onClick={() => setCalcOtaCutPercentage(ota.rate)}
                        className={cn(
                          'py-2 rounded-xl text-[12.5px] font-bold cursor-pointer transition-colors tabular-nums',
                          calcOtaCutPercentage === ota.rate
                            ? 'bg-[#05231D] text-[#9AE600]'
                            : 'bg-[#F4F8F6] text-[#4C615B] hover:bg-[#E5EFEA]'
                        )}
                      >
                        {ota.label} cut
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[12px] font-medium text-[#5C706A] mb-2">Preferred direct payout gateway</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'stripe', name: 'Stripe' },
                      { id: 'midtrans', name: 'Midtrans' },
                      { id: 'xendit', name: 'Xendit' },
                      { id: 'paypal', name: 'PayPal' },
                    ].map((gw) => (
                      <button
                        key={gw.id}
                        type="button"
                        onClick={() => setActiveGatewayTab(gw.id as any)}
                        className={cn(
                          'py-2 rounded-xl text-[12px] font-semibold cursor-pointer transition-colors border',
                          activeGatewayTab === gw.id
                            ? 'bg-[#EEF9D6] text-[#05231D] border-[#9AE600]'
                            : 'bg-[#F8FBF9] text-[#5C706A] border-[#E6EFEA] hover:text-[#05231D]'
                        )}
                      >
                        {gw.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Deep-Forest Savings Output Card */}
            <div className="lg:col-span-5 rounded-[26px] bg-[#05231D] text-white p-8 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-mono text-[#9AE600] font-semibold">Annual Profit Recovered</span>
                  <span className="text-[11.5px] font-mono text-[#A6C4BA]">0% Rezmatix Fee</span>
                </div>

                <div>
                  <p className="soc-display text-[44px] sm:text-[52px] font-bold text-[#9AE600] tracking-[-0.03em] font-mono tabular-nums leading-none">
                    +${annualSaved.toLocaleString()}
                  </p>
                  <p className="text-[14px] text-[#CBE0D9] mt-2.5">
                    That is <strong className="text-white font-mono tabular-nums">${monthlySaved.toLocaleString()}/mo</strong> kept in your {activeGatewayTab.toUpperCase()} merchant account instead of lost to {calcOtaCutPercentage}% commissions.
                  </p>
                </div>

                {/* Clean Area Sparkline */}
                <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-4">
                  <svg viewBox="0 0 360 96" className="w-full h-24" aria-hidden="true">
                    <defs>
                      <linearGradient id="rzLimeFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#9AE600" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#9AE600" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,78 C50,70 80,82 125,55 C170,30 205,48 250,32 C295,18 325,28 360,12 L360,96 L0,96 Z"
                      fill="url(#rzLimeFill)"
                    />
                    <path
                      d="M0,78 C50,70 80,82 125,55 C170,30 205,48 250,32 C295,18 325,28 360,12"
                      fill="none"
                      stroke="#9AE600"
                      strokeWidth="2.5"
                    />
                    <circle cx="125" cy="55" r="4" fill="#05231D" stroke="#9AE600" strokeWidth="2.2" />
                    <circle cx="250" cy="32" r="4" fill="#05231D" stroke="#9AE600" strokeWidth="2.2" />
                    <circle cx="360" cy="12" r="4" fill="#05231D" stroke="#9AE600" strokeWidth="2.2" />
                  </svg>
                  <div className="grid grid-cols-4 gap-2 pt-3 border-t border-white/10 text-center font-mono tabular-nums">
                    {[
                      { k: 'Setup', v: '2 min' },
                      { k: 'Cut', v: '0%' },
                      { k: 'Gateways', v: '8+' },
                      { k: 'Migration', v: '24h' },
                    ].map((m) => (
                      <div key={m.k}>
                        <p className="text-[10px] text-[#8FB3A7]">{m.k}</p>
                        <p className="text-[12.5px] font-bold text-white">{m.v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleGetStarted}
                  className="rz-btn-lime w-full h-[46px] text-[14.5px] cursor-pointer"
                >
                  <span>Start Keeping 100%</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <Link
                  to="/pricing"
                  className="block text-center text-[13px] font-medium text-[#B8D2C9] hover:text-[#9AE600] transition-colors"
                >
                  Compare transparent flat monthly plans →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* --- 6. LIVE PRODUCTION STOREFRONTS --- */}
        <section id="showcases" className="py-18 sm:py-22 px-4 sm:px-6 lg:px-8 bg-[#F4F8F6] border-y border-[#E3ECE8]">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-xl space-y-2">
                <p className="soc-eyebrow">Live Production Storefronts</p>
                <h2 className="soc-display text-[32px] sm:text-[40px] font-bold tracking-[-0.032em] leading-[1.08] text-[#05231D]">
                  Built with {platformName}
                </h2>
              </div>
              <Link
                to="/directory"
                className="rz-btn-forest h-[42px] px-5 text-[13.5px] whitespace-nowrap shrink-0"
              >
                <span>Explore Directory</span>
                <Globe className="w-4 h-4 text-[#9AE600]" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {showcases.length > 0 ? (
                showcases.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white border border-[#E2ECE8] overflow-hidden flex flex-col justify-between group hover:border-[#0F5B43]/40 transition-colors"
                  >
                    <div>
                      <div className="h-9 bg-[#FAFDFB] border-b border-[#EEF3F0] flex items-center px-4 justify-between">
                        <span className="text-[11px] font-mono text-[#5C706A] truncate max-w-[210px]">
                          {item.url ? item.url.replace(/^https?:\/\//i, '') : 'partner-site'}
                        </span>
                        <Globe className="w-3.5 h-3.5 text-[#8FA39C]" />
                      </div>
                      <div className="relative h-[200px] w-full overflow-hidden bg-[#EEF4F1]">
                        {item.screenshotUrl ? (
                          <img
                            src={item.screenshotUrl}
                            alt={item.title}
                            className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#7A8F88]">
                            <Layers className="w-8 h-8 stroke-1" />
                            <span className="text-[11px] font-medium mt-2">Verified Partner</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between text-left">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <h3 className="text-[15.5px] font-bold text-[#05231D] truncate">{item.title}</h3>
                          <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                        </div>
                        <p className="text-[12px] text-[#5C706A] mb-2">
                          {item.location || 'Global Operations'} · {item.category || 'Tours & Excursions'}
                        </p>
                        <p className="text-[13.5px] text-[#4C615B] leading-relaxed line-clamp-2">
                          {item.description || 'Verified Rezmatix partner website.'}
                        </p>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0F5B43] hover:text-[#05231D]"
                      >
                        <span>Visit live site</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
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
                    img: 'https://i.ibb.co.com/8hnJ2jy/Bali-Gorilla-ATV-Adventure-Adventure-Tours-in-Bali-07-25-2026-10-30-PM-optimized.webp',
                  },
                  {
                    title: 'Bali Dream Trip',
                    domain: 'balidreamtrip.com',
                    location: 'Bali, Indonesia',
                    category: 'Boat & Island Charters',
                    desc: 'Private island hopping and luxury boat charter storefront with instant multi-currency checkout.',
                    img: 'https://i.ibb.co.com/PzbSvVB4/Book-Bali-Adventure-Activities-and-Tours-in-Bali-Bali-Dream-Trip-07-25-2026-10-29-PM-optimized.webp',
                  },
                  {
                    title: 'Smart Bali Tours',
                    domain: 'smartbalitours.com',
                    location: 'Indonesia',
                    category: 'Custom Itineraries',
                    desc: 'Tailor-made private excursion storefront with automated WhatsApp dispatch.',
                    img: 'https://i.ibb.co.com/fYYSHPsS/Smart-Bali-Tours-Tours-Adventure-in-Bali-07-25-2026-10-28-PM-optimized.webp',
                  },
                ].map((item, i) => (
                  <div key={i} className="rounded-2xl bg-white border border-[#E2ECE8] overflow-hidden">
                    <div className="h-9 bg-[#FAFDFB] border-b border-[#EEF3F0] flex items-center px-4 justify-between">
                      <span className="text-[11px] font-mono text-[#5C706A]">{item.domain}</span>
                      <Globe className="w-3.5 h-3.5 text-[#8FA39C]" />
                    </div>
                    <div className="relative h-[200px] w-full overflow-hidden bg-[#EEF4F1]">
                      <img
                        src={item.img}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="p-5 text-left">
                      <div className="flex items-center gap-1.5 mb-1">
                        <h3 className="text-[15.5px] font-bold text-[#05231D] truncate">{item.title}</h3>
                        <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
                      </div>
                      <p className="text-[12px] text-[#5C706A] mb-2">
                        {item.location} · {item.category}
                      </p>
                      <p className="text-[13.5px] text-[#4C615B] leading-relaxed line-clamp-2">{item.desc}</p>
                    </div>
                  </div>
                ))
              ) : (
                [1, 2, 3].map((n) => (
                  <div key={n} className="rounded-2xl bg-white border border-[#E2ECE8] p-3">
                    <div className="h-[310px] rounded-xl bg-[#EAF1EE]" />
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* --- 7. LEGACY OTAS VS REZMATIX COMPARISON --- */}
        <section className="py-18 sm:py-22 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[24px] bg-[#F4F8F6] border border-[#E2ECE8] p-8 sm:p-10 text-left">
              <div className="flex items-center justify-between mb-6">
                <h3 className="soc-display text-[22px] font-bold text-[#05231D]">Fragmented Tools &amp; OTAs</h3>
                <span className="font-mono text-[11.5px] text-[#6A8079]">Legacy Stack</span>
              </div>
              <ul className="space-y-4">
                {[
                  'Pay 20% to 25% commission on every booking to OTAs',
                  'Spend $3,000+ building & maintaining custom WordPress sites',
                  'Patch together 8+ separate plugins, hosting & SSL',
                  'Manual WhatsApp messaging & driver spreadsheets',
                  'Delayed OTA payouts held for 30 to 60 days',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-[14.5px] text-[#50655F]">
                    <X className="w-4 h-4 text-[#8FA39C] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[24px] bg-[#05231D] text-white border border-white/10 p-8 sm:p-10 text-left">
              <div className="flex items-center justify-between mb-6">
                <h3 className="soc-display text-[22px] font-bold text-white">The {platformName} Platform</h3>
                <span className="font-mono text-[12px] font-bold text-[#9AE600]">0% Commission</span>
              </div>
              <ul className="space-y-4">
                {[
                  '0% booking commission — keep 100% of direct revenue',
                  'Launch your complete website & tour catalog in 2 minutes',
                  'Universal BYOPG: direct bank payouts via Stripe/Midtrans',
                  'Automated WhatsApp tickets, waivers & driver pickup cards',
                  'Custom domain, cloud hosting, SSL & AI tools included',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-[14.5px] font-medium text-[#E5F2ED]">
                    <Check className="w-4 h-4 text-[#9AE600] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* --- 8. EDITORIAL FAQ ACCORDION --- */}
        <section className="py-16 sm:py-22 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10 space-y-2">
              <p className="soc-eyebrow">Questions &amp; Answers</p>
              <h2 className="soc-display text-[30px] sm:text-[38px] font-bold leading-[1.08] tracking-[-0.032em] text-[#05231D]">
                Frequently asked questions
              </h2>
            </div>

            <div className="divide-y divide-[#E3ECE8] border-y border-[#E3ECE8]">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="flex items-center justify-between w-full py-5 font-semibold text-left text-[#05231D] cursor-pointer hover:text-[#126149] transition-colors"
                    >
                      <span className="text-[15.5px] pr-4">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#05231D]' : 'text-[#8FA39C]'
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-5 text-[14.5px] text-[#50655F] leading-relaxed">
                        <p>{faq.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* --- 9. DEEP-FOREST CLOSING CTA BANNER --- */}
        <section className="py-10 px-4 sm:px-6 lg:px-8 pb-24 bg-white">
          <div className="max-w-[1200px] mx-auto rz-hero-dark rounded-[28px] py-16 sm:py-20 px-6 text-center text-white border border-white/10">
            <h2
              className="soc-display text-[32px] sm:text-[46px] font-bold tracking-[-0.035em] leading-[1.06] text-white max-w-2xl mx-auto mb-4"
              style={{ textWrap: 'balance' }}
            >
              Keep <span className="text-[#9AE600]">100%</span> of your direct bookings
            </h2>
            <p className="text-[15.5px] text-[#CBE0D9] max-w-xl mx-auto mb-8 leading-relaxed">
              Launch your custom storefront with direct bank payouts, digital waivers, and automated WhatsApp driver dispatch in minutes.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="rz-btn-lime w-full sm:w-auto h-[48px] px-7 text-[14.5px] cursor-pointer"
              >
                <span>Get Started Free</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMigrationSuccess(false);
                  setShowMigrationModal(true);
                }}
                className="rz-btn-outline-dark w-full sm:w-auto h-[48px] px-7 text-[14.5px] cursor-pointer"
              >
                <span>Claim Free 24h Migration</span>
              </button>
            </div>
            <p className="text-[12.5px] text-[#8FB3A7] mt-6">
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
              className="absolute inset-0 bg-[#05231D]/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              className="relative w-full max-w-md soc-card p-7 overflow-hidden text-[#05231D]"
            >
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                aria-label="Close modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F4F8F6] text-[#50655F] hover:text-[#05231D] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative text-center mb-6">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-3 bg-[#05231D] text-[#9AE600]">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <h3 className="soc-display text-xl font-bold text-[#05231D] tracking-tight">
                  Access Live Interactive Demo
                </h3>
                <p className="text-[#50655F] text-xs mt-1.5">
                  See how {platformName} provisions complete multi-tenant storefronts in under 2 minutes.
                </p>
              </div>

              <form onSubmit={handleWatchDemoSubmit} className="space-y-3.5 max-h-[75vh] overflow-y-auto px-0.5">
                <div>
                  <label className="block text-xs font-semibold text-[#05231D] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={demoLead.name}
                    onChange={(e) => setDemoLead({ ...demoLead, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#05231D] mb-1">Business / Agency Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Bali Gorilla Adventure"
                    value={demoLead.companyName}
                    onChange={(e) => setDemoLead({ ...demoLead, companyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#05231D] mb-1">Work Email</label>
                  <input
                    type="email"
                    required
                    placeholder="john@example.com"
                    value={demoLead.email}
                    onChange={(e) => setDemoLead({ ...demoLead, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#05231D] mb-1">WhatsApp / Phone Number</label>
                  <CountryPhoneInput
                    value={demoPhoneData}
                    onChange={setDemoPhoneData}
                    theme="light"
                    showWhatsappToggle={false}
                    className="border-[#DCE7E2] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#05231D] mb-1">Monthly Booking Volume</label>
                  <select
                    value={demoLead.monthlyBookings}
                    onChange={(e) => setDemoLead({ ...demoLead, monthlyBookings: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DCE7E2] rounded-xl text-[13px] outline-none text-[#05231D]"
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
                  className="rz-btn-lime w-full mt-3 h-[44px] text-sm cursor-pointer disabled:opacity-50"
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

              <p className="text-center text-[11px] text-[#6A8079] mt-3.5">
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
              className="absolute inset-0 bg-[#05231D]/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              className="relative w-full max-w-lg soc-card p-7 overflow-hidden text-[#05231D]"
            >
              <button
                type="button"
                onClick={() => setShowMigrationModal(false)}
                aria-label="Close modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F4F8F6] text-[#50655F] hover:text-[#05231D] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {migrationSuccess ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EEF9D6] text-[#05231D] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="soc-display text-xl font-bold text-[#05231D]">Migration Request Received</h3>
                  <p className="text-sm text-[#50655F] max-w-sm mx-auto leading-relaxed">
                    Our onboarding team is importing your listings from{' '}
                    <span className="font-mono font-semibold text-[#05231D]">{migrationLead.sourceUrl}</span>. We will send your live preview link via WhatsApp &amp; Email within 24 hours.
                  </p>
                  <div className="pt-3 flex flex-col sm:flex-row gap-2.5 justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMigrationModal(false);
                        navigate('/signup');
                      }}
                      className="rz-btn-lime px-6 h-[42px] text-xs cursor-pointer"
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
                    <h3 className="soc-display text-xl sm:text-2xl font-bold text-[#05231D] tracking-tight">
                      We&rsquo;ll Migrate Your Tours for Free in 24 Hours
                    </h3>
                    <p className="text-[#50655F] text-xs mt-1.5 leading-relaxed">
                      Paste your Viator, GetYourGuide, TripAdvisor, Instagram, or current website link. We&rsquo;ll build your ready-to-book {platformName} storefront with 0% commission.
                    </p>
                  </div>

                  <form onSubmit={handleMigrationSubmit} className="space-y-3.5 max-h-[75vh] overflow-y-auto px-0.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#05231D] mb-1">
                        Viator / GetYourGuide / Website / Instagram Link *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. viator.com/operator/... or instagram.com/yourtours"
                        value={migrationLead.sourceUrl}
                        onChange={(e) => setMigrationLead({ ...migrationLead, sourceUrl: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#05231D] mb-1">Your Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Made Wijaya"
                          value={migrationLead.name}
                          onChange={(e) => setMigrationLead({ ...migrationLead, name: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#05231D] mb-1">Company Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Bali Horizon Tours"
                          value={migrationLead.companyName}
                          onChange={(e) => setMigrationLead({ ...migrationLead, companyName: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#05231D] mb-1">Work Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="you@yourcompany.com"
                        value={migrationLead.email}
                        onChange={(e) => setMigrationLead({ ...migrationLead, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#F4F8F6] focus:bg-white border border-[#DCE7E2] focus:border-[#05231D] rounded-xl text-[13px] transition outline-none text-[#05231D]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#05231D] mb-1">
                        WhatsApp Number (For Live Preview Link) *
                      </label>
                      <CountryPhoneInput
                        value={demoPhoneData}
                        onChange={setDemoPhoneData}
                        theme="light"
                        showWhatsappToggle={false}
                        className="border-[#DCE7E2] text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#05231D] mb-1">What Do You Offer?</label>
                      <select
                        value={migrationLead.fleetType}
                        onChange={(e) => setMigrationLead({ ...migrationLead, fleetType: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DCE7E2] rounded-xl text-[13px] outline-none text-[#05231D]"
                      >
                        <option value="both">Tours &amp; Activities + Car/Driver Rentals</option>
                        <option value="tours">Tours, Activities &amp; Excursions Only</option>
                        <option value="rentals">Car, Van, Scooter or Boat Rentals Only</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingLead}
                      className="rz-btn-lime w-full mt-3 h-[44px] text-sm cursor-pointer disabled:opacity-50"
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

                  <p className="text-center text-[11px] text-[#6A8079] mt-3.5">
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
