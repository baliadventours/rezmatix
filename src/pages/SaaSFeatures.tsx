import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Navigation,
  BriefcaseBusiness,
  LayoutTemplate,
  ShieldCheck,
  Search,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { FeatureClosingCTA } from '../components/SaaS/FeatureSubpageChrome';

export default function SaaSFeatures() {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const featureCategories = [
    { id: 'all', label: 'All Capabilities', icon: Layers },
    { id: 'ai', label: 'AI Automation', icon: Bot },
    { id: 'design', label: 'Web Design & Builder', icon: LayoutTemplate },
    { id: 'sales', label: 'Sales & Booking Engine', icon: BriefcaseBusiness },
    { id: 'operations', label: 'Operations & Dispatch', icon: Navigation },
    { id: 'infrastructure', label: 'Infrastructure & B2B', icon: ShieldCheck },
  ];

  const allFeatures = [
    // AI Category
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: '1-Click AI Tour Page Generator',
      desc: 'Type a brief prompt like "3-Day Ubud Cultural Tour" and AI instantly generates itineraries, inclusions, highlights, FAQ, and pricing options.',
      badge: 'AI Core',
      link: '/features/ai',
    },
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: 'AI Travel Planner for Guests',
      desc: 'Allow website visitors to design custom multi-day trips with AI on your storefront. Saved itineraries drop into your CRM as high-intent sales leads.',
      badge: 'Lead Gen',
      link: '/features/ai',
    },
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: 'AI Tour Proposal Generator',
      desc: 'Receive customer trip requests and generate tailor-made interactive tour proposals with pricing & deposit links in under 30 seconds.',
      badge: 'Sales Automation',
      link: '/features/ai',
    },
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: 'AI Chatbot & Order Tracker',
      desc: '24/7 AI chatbot handles guest questions, checks live departure calendars, and enables travelers to track booking status using their reference code.',
      badge: '24/7 Support',
      link: '/features/ai',
    },

    // Design & Builder Category
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: '2 Minutes to Go Live',
      desc: 'Instant workspace provisioning with pre-loaded tours, demo media, and localized currency settings so tour operators launch on day one.',
      badge: 'Speed',
      link: '/features/design',
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: '10 Curated UI Design Presets',
      desc: 'Choose from 10 professionally crafted typography and color theme presets engineered for trust, clarity, and rapid mobile conversion.',
      badge: 'Branding',
      link: '/features/design',
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: '8 Dynamic Hero Banner Styles',
      desc: 'Pick from full-screen video, multi-image gallery, interactive search widget, or minimal editorial hero layouts for your homepage.',
      badge: 'Customization',
      link: '/features/design',
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: 'Advanced Tour Page Section Editor',
      desc: 'Duplicate, clone, reorder, or edit any section on your tour detail page with instant preview and modular component controls.',
      badge: 'Flexibility',
      link: '/features/design',
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: 'Image Compression & Gallery Optimization',
      desc: 'Automated client-side and server-side image compression converts uploads into ultra-fast WebP format with crisp retina quality.',
      badge: 'Performance',
      link: '/features/design',
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: 'Custom Pages & Navigation Menus',
      desc: 'Add custom landing pages, policy documents, customized header navigation menus, and video hero section embeds with zero code.',
      badge: 'CMS',
      link: '/features/design',
    },

    // Sales & Booking Category
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Dynamic Tiered & Multi-Package Pricing',
      desc: 'Offer Standard, Deluxe, and VIP packages per tour. Configure Adult, Child, and Infant pricing tiers with seasonal surcharges.',
      badge: 'Yield Mgmt',
      link: '/features/sales',
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Integrated Payment Gateways (BYOPG)',
      desc: 'Accept global payments with Stripe, Midtrans, Xendit, PayPal, bank wire transfers, or cash on arrival with zero platform transaction fees.',
      badge: 'Payments',
      link: '/features/sales',
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Multi-Currency Conversion Engine',
      desc: 'Display prices in USD, EUR, AUD, IDR, GBP, and more with real-time exchange rates so international travelers book in their home currency.',
      badge: 'Global',
      link: '/features/sales',
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Integrated TripAdvisor, Google & Airbnb Reviews',
      desc: 'Import and highlight verified 5-star reviews from TripAdvisor, Google Business, and Airbnb directly on your tour checkout pages.',
      badge: 'Social Proof',
      link: '/features/sales',
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Google Analytics & Built-in Analytics',
      desc: 'Track visitor traffic, conversion funnels, top-performing tours, and total revenue with native privacy-first charts and Google Analytics 4.',
      badge: 'Data',
      link: '/features/sales',
    },

    // Operations Category
    {
      category: 'operations',
      categoryLabel: 'Operations & Dispatch',
      title: 'Advanced Dispatch Booking Management',
      desc: 'Manage thousands of departures with Calendar, Timeline, and Daily List views. Instant filters, manual booking creation, and QR e-tickets.',
      badge: 'Operations',
      link: '/features/operations',
    },
    {
      category: 'operations',
      categoryLabel: 'Operations & Dispatch',
      title: 'WhatsApp & Email Automated Briefings',
      desc: 'Dispatch driver assignments, pickup confirmations, and e-vouchers directly to guests and tour guides via automated WhatsApp messages.',
      badge: 'Automation',
      link: '/features/operations',
    },
    {
      category: 'operations',
      categoryLabel: 'Operations & Dispatch',
      title: 'Integrated CRM & Ticket Support System',
      desc: 'Manage customer support requests, log contact interactions, track lead stages, and resolve open support tickets inside your admin suite.',
      badge: 'CRM',
      link: '/features/operations',
    },

    // Infrastructure & B2B Category
    {
      category: 'infrastructure',
      categoryLabel: 'Infrastructure & B2B',
      title: 'Multi-Supplier Portal & Cost Tracking',
      desc: 'Assign external tour suppliers, calculate vendor cost breakdowns, and give suppliers isolated portals to manage their departure schedules.',
      badge: 'B2B Network',
      link: '/features/infrastructure',
    },
    {
      category: 'infrastructure',
      categoryLabel: 'Infrastructure & B2B',
      title: 'Multi-Agent Portal & Commission Engine',
      desc: 'Provide hotel concierges, travel agents, and affiliates dedicated portals with custom commission tiers and discount vouchers.',
      badge: 'Agent Network',
      link: '/features/infrastructure',
    },
    {
      category: 'infrastructure',
      categoryLabel: 'Infrastructure & B2B',
      title: 'SEO Friendly & Schema.org Architecture',
      desc: 'Automatic XML sitemaps, fast Core Web Vitals page speeds, clean semantic code, and Schema.org Tour JSON-LD structured data for Google.',
      badge: 'SEO',
      link: '/features/infrastructure',
    },
  ];

  const filteredFeatures = allFeatures.filter((f) => {
    const matchesCategory = activeCategory === 'all' || f.category === activeCategory;
    const matchesSearch =
      searchQuery === '' ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.badge.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const pillars = [
    {
      to: '/features/ai',
      icon: Bot,
      title: 'AI Automation',
      subtitle: 'Tour generator, guest planner, interactive proposals & 24/7 concierge',
      count: '4 modules',
    },
    {
      to: '/features/design',
      icon: LayoutTemplate,
      title: 'Web Design',
      subtitle: '10 curated presets, 8 hero banners & mobile-first booking checkout',
      count: '6 modules',
    },
    {
      to: '/features/sales',
      icon: BriefcaseBusiness,
      title: 'Sales Engine',
      subtitle: 'Dynamic pricing, BYOPG gateways, multi-currency & verified reviews',
      count: '5 modules',
    },
    {
      to: '/features/operations',
      icon: Navigation,
      title: 'Operations',
      subtitle: 'Live departure dispatch, WhatsApp guide alerts & integrated CRM',
      count: '3 modules',
    },
    {
      to: '/features/infrastructure',
      icon: ShieldCheck,
      title: 'Infrastructure',
      subtitle: 'Zero commission, Schema.org SEO & multi-agent/supplier portals',
      count: '3 modules',
    },
  ];

  return (
    <div className="bg-[#FFFFFF] min-h-screen text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-24 sm:pb-28 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Complete Platform Directory
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold tracking-[-0.032em] text-white mb-6"
            style={{ textWrap: 'balance' }}
          >
            Everything tour operators need to run{' '}
            <span className="text-[#9AE600]">100% direct.</span>
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 leading-relaxed max-w-2xl mx-auto mb-9"
            style={{ textWrap: 'balance' }}
          >
            From 1-click AI tour generation and multi-currency BYOPG checkout to WhatsApp guide dispatch and B2B agent portals — all included under one flat subscription.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-6 py-3.5 text-[14.5px]">
              Start 7-Day Free Trial <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/pricing" className="rz-btn-outline-dark px-6 py-3.5 text-[14.5px]">
              View Plans &amp; Pricing <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Floating Search & Category Filter Bar */}
      <section className="px-6 -mt-10 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-[20px] border border-[#DCE7E2] shadow-[0_20px_50px_-22px_rgba(5,35,29,0.2)] p-3 flex flex-col lg:flex-row items-center justify-between gap-3">
            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-[#50655F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search capabilities (WhatsApp, AI, Pricing)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-[13.5px] bg-[#F4F8F6] border border-[#E3ECE8] rounded-xl focus:outline-none focus:bg-white focus:border-[#126149] text-[#06231D] placeholder:text-[#50655F]/70 transition"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto w-full lg:w-auto bg-[#F4F8F6] p-1 rounded-xl scrollbar-none">
              {featureCategories.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3.5 py-2 rounded-lg text-[12.5px] font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-[#05231D] text-[#9AE600] shadow-xs'
                        : 'text-[#50655F] hover:text-[#05231D]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="py-14 sm:py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6 text-xs font-mono text-[#50655F]">
            <span>
              SHOWING <strong className="text-[#05231D] tabular-nums">{filteredFeatures.length}</strong> OF{' '}
              <span className="tabular-nums">{allFeatures.length}</span> CAPABILITIES
            </span>
            {activeCategory !== 'all' || searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setSearchQuery('');
                }}
                className="text-[#126149] hover:text-[#05231D] font-semibold cursor-pointer"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          {filteredFeatures.length === 0 ? (
            <div className="text-center py-20 rounded-[22px] border border-[#E3ECE8] bg-[#F4F8F6]">
              <Search className="w-10 h-10 text-[#50655F]/40 mx-auto mb-4" />
              <h3 className="soc-display text-base font-semibold text-[#05231D] mb-1">
                No matching features found
              </h3>
              <p className="text-sm text-[#50655F]">
                Try adjusting your search term or selecting another module category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredFeatures.map((feature, idx) => (
                <motion.div
                  key={`${feature.category}-${feature.title}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.015 }}
                  className="bg-white rounded-[20px] border border-[#E3ECE8] p-6 flex flex-col justify-between hover:border-[#126149]/45 hover:shadow-[0_16px_38px_-20px_rgba(5,35,29,0.18)] transition-all duration-200 group"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-3.5 text-[11px] font-mono font-semibold uppercase tracking-[0.08em]">
                      <span className="text-[#126149]">{feature.badge}</span>
                      <span className="text-[#50655F]/35">·</span>
                      <span className="text-[#50655F]">{feature.categoryLabel}</span>
                    </div>

                    <h3 className="soc-display text-[18px] font-semibold text-[#05231D] mb-2.5 tracking-[-0.02em] group-hover:text-[#126149] transition-colors">
                      {feature.title}
                    </h3>
                    <p className="text-[13.5px] text-[#50655F] leading-relaxed mb-6">
                      {feature.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#EBF2EE] flex items-center justify-between mt-auto">
                    <span className="text-xs font-medium text-[#50655F] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#126149]" />
                      Included in All Plans
                    </span>
                    <Link
                      to={feature.link}
                      className="text-xs font-semibold text-[#05231D] hover:text-[#126149] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-all"
                    >
                      Deep Dive <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Five Module Pillars */}
      <section className="bg-[#F4F8F6] py-20 border-t border-[#E3ECE8] px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="soc-eyebrow mb-2">Core Architecture Pillars</p>
              <h2 className="soc-display text-3xl sm:text-4xl font-semibold text-[#05231D] tracking-[-0.028em]">
                Explore every dedicated module
              </h2>
            </div>
            <p className="text-sm text-[#50655F] max-w-md">
              Select any pillar for workflow diagrams, operator tooling breakdowns, and live interface previews.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Link
                  key={pillar.to}
                  to={pillar.to}
                  className="bg-white rounded-[20px] border border-[#E3ECE8] p-5 hover:border-[#05231D] hover:shadow-[0_14px_34px_-18px_rgba(5,35,29,0.2)] transition-all text-left group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-mono text-[#50655F]">{pillar.count}</span>
                    </div>
                    <h4 className="soc-display font-semibold text-[#05231D] text-[15.5px] mb-1.5 group-hover:text-[#126149] transition-colors">
                      {pillar.title}
                    </h4>
                    <p className="text-xs text-[#50655F] leading-relaxed">{pillar.subtitle}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#EBF2EE] inline-flex items-center gap-1 text-xs font-semibold text-[#126149]">
                    Explore pillar <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <FeatureClosingCTA
        eyebrow="Ready in Two Minutes"
        headlineStart="Every module included."
        headlineAccent="Zero booking commissions."
        description="Start a 7-day free trial and see how fast your tour storefront, AI builder, and WhatsApp dispatch go live."
        secondaryLabel="Browse Live Storefronts"
        secondaryTo="/directory"
      />
    </div>
  );
}
