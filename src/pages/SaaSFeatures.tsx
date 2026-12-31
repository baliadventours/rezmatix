import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, Bot, Globe, Navigation, Calendar, MessageCircle, Truck, 
  BriefcaseBusiness, Users, Zap, TrendingUp, CreditCard, Star, 
  LayoutTemplate, Smartphone, Palette, ShieldCheck, Server, DollarSign, 
  Network, Copy, Search, ArrowRight, BarChart3, Ticket, Share2, 
  Layers, Lock, CheckCircle2
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function SaaSFeatures() {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const featureCategories = [
    { id: 'all', label: 'All Capabilities' },
    { id: 'ai', label: 'AI Automation', icon: Bot },
    { id: 'design', label: 'Web Design & Builder', icon: LayoutTemplate },
    { id: 'sales', label: 'Sales & Booking Engine', icon: BriefcaseBusiness },
    { id: 'operations', label: 'Operations & Automation', icon: Navigation },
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
      link: '/features/ai'
    },
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: 'AI Travel Planner for Guests',
      desc: 'Allow website visitors to design custom multi-day trips with AI on your storefront. Saved itineraries drop into your CRM as high-intent sales leads.',
      badge: 'Lead Gen',
      link: '/features/ai'
    },
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: 'AI Tour Proposal Generator',
      desc: 'Receive customer trip requests and generate tailor-made interactive tour proposals with pricing & deposit links in under 30 seconds.',
      badge: 'Sales Automation',
      link: '/features/ai'
    },
    {
      category: 'ai',
      categoryLabel: 'AI Automation',
      title: 'AI Chatbot & Order Tracker',
      desc: '24/7 AI chatbot handles guest questions, checks live departure calendar, and enables travelers to track booking status using their reference code.',
      badge: '24/7 Support',
      link: '/features/ai'
    },

    // Design & Builder Category
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: '2 Minutes to Go Live',
      desc: 'Instant workspace provisioning with pre-loaded tours, demo media, and localized currency settings so tour operators launch on day one.',
      badge: 'Speed',
      link: '/features/design'
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: '10 Swiss UI Design Presets',
      desc: 'Choose from 10 professionally curated typography and color theme presets designed for trust, clarity, and rapid conversion.',
      badge: 'Branding',
      link: '/features/design'
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: '8 Dynamic Hero Banner Styles',
      desc: 'Pick from full-screen video, multi-image gallery, interactive search widget, or minimal hero layouts for your homepage.',
      badge: 'Customization',
      link: '/features/design'
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: 'Advanced Tour Page Section Editor',
      desc: 'Duplicate, clone, reorder, or edit any section on your tour detail page with instant preview and modular component controls.',
      badge: 'Flexibility',
      link: '/features/design'
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: 'Image Compression & Gallery Optimization',
      desc: 'Automated client-side and server-side image compression converts uploads into ultra-fast WebP format with crisp retina quality.',
      badge: 'Performance',
      link: '/features/design'
    },
    {
      category: 'design',
      categoryLabel: 'Web Design & Builder',
      title: 'Custom Pages & Navigation Menus',
      desc: 'Add custom landing pages, policy documents, customized header navigation menus, and video hero section embeds with zero code.',
      badge: 'CMS',
      link: '/features/design'
    },

    // Sales & Booking Category
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Dynamic Tiered & Multi-Package Pricing',
      desc: 'Offer Standard, Deluxe, and VIP packages per tour. Configure Adult, Child, and Infant pricing tiers with seasonal surcharges.',
      badge: 'Yield Mgmt',
      link: '/features/sales'
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Integrated Payment Gateways',
      desc: 'Accept global payments with Stripe, PayPal, manual bank wire transfers, or cash on arrival with zero platform transaction fees.',
      badge: 'Payments',
      link: '/features/sales'
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Multi-Currency Conversion Engine',
      desc: 'Display prices in USD, EUR, AUD, IDR, GBP, and more with real-time exchange rates so international tourists book in their home currency.',
      badge: 'Global',
      link: '/features/sales'
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Integrated TripAdvisor, Google & Airbnb Reviews',
      desc: 'Import and highlight verified 5-star reviews from TripAdvisor, Google Business, and Airbnb directly on your tour checkout pages.',
      badge: 'Social Proof',
      link: '/features/sales'
    },
    {
      category: 'sales',
      categoryLabel: 'Sales & Booking Engine',
      title: 'Google Analytics & Built-in Analytics',
      desc: 'Track visitor traffic, conversion funnels, top performing tours, and total revenue with native privacy-first charts and Google Analytics 4.',
      badge: 'Data',
      link: '/features/sales'
    },

    // Operations Category
    {
      category: 'operations',
      categoryLabel: 'Operations & Automation',
      title: 'Advanced Dispatch Booking Management',
      desc: 'Manage thousands of departures with Calendar, Timeline, and Daily List views. Instant filters, manual booking creation, and e-ticket generation.',
      badge: 'Operations',
      link: '/features/operations'
    },
    {
      category: 'operations',
      categoryLabel: 'Operations & Automation',
      title: 'WhatsApp & Email Automated Briefings',
      desc: 'Dispatch driver assignments, pickup confirmations, and e-vouchers directly to guests and tour guides via automated WhatsApp messages.',
      badge: 'Automation',
      link: '/features/operations'
    },
    {
      category: 'operations',
      categoryLabel: 'Operations & Automation',
      title: 'Integrated CRM & Ticket Support System',
      desc: 'Manage customer support requests, log contact interactions, track lead stages, and manage open support tickets directly in your admin suite.',
      badge: 'CRM',
      link: '/features/operations'
    },

    // Infrastructure & B2B Category
    {
      category: 'infrastructure',
      categoryLabel: 'Infrastructure & B2B',
      title: 'Multi-Supplier Portal & Cost Tracking',
      desc: 'Assign external tour suppliers, calculate vendor cost breakdowns, and give suppliers isolated portals to manage their schedules.',
      badge: 'B2B Network',
      link: '/features/infrastructure'
    },
    {
      category: 'infrastructure',
      categoryLabel: 'Infrastructure & B2B',
      title: 'Multi-Agent Portal & Commission Engine',
      desc: 'Provide hotel concierges, travel agents, and affiliates dedicated portals with custom commission tiers and discount vouchers.',
      badge: 'Agent Network',
      link: '/features/infrastructure'
    },
    {
      category: 'infrastructure',
      categoryLabel: 'Infrastructure & B2B',
      title: 'SEO Friendly & Schema.org Architecture',
      desc: 'Automatic XML sitemaps, fast page load speeds, clean semantic code, and Schema.org Tour JSON-LD structured data for Google rankings.',
      badge: 'SEO',
      link: '/features/infrastructure'
    }
  ];

  const filteredFeatures = allFeatures.filter(f => {
    const matchesCategory = activeCategory === 'all' || f.category === activeCategory;
    const matchesSearch = searchQuery === '' ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.desc.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="bg-[#FFFFFF] min-h-screen text-[#0A0A0B]">
      {/* Soft Teal Sky Hero + Search/Filter Bar */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-14">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto">
            <p className="soc-eyebrow mb-4">Complete Platform Directory</p>
            <h1
              className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold text-[#0A0A0B] tracking-[-0.03em] mb-5"
              style={{ textWrap: 'balance' }}
            >
              <span className="text-[#0A0A0B]/46">Everything tour operators</span> need to run direct.
            </h1>
            <p className="text-[17px] text-[#0A0A0B]/65 leading-relaxed max-w-2xl mx-auto" style={{ textWrap: 'balance' }}>
              From 1-click AI tour generation to WhatsApp dispatch automation and multi-agent commission portals.
            </p>
          </div>

          {/* Search & Filter Bar */}
          <div className="mt-12 soc-card p-3 flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-88">
              <Search className="w-4 h-4 text-[#0A0A0B]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search capabilities (e.g. WhatsApp, AI, Pricing)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-[13.5px] bg-[#F5F6F8] border border-[#ECEEF1] rounded-xl focus:outline-none focus:bg-white focus:border-[#0D74CE] text-[#0A0A0B] placeholder:text-[#0A0A0B]/40 transition"
              />
            </div>

            {/* Category Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto bg-[#F5F6F8] p-1 rounded-xl scrollbar-none">
              {featureCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeCategory === cat.id
                      ? 'bg-[#0A0A0B] text-white shadow-xs'
                      : 'text-[#0A0A0B]/65 hover:text-[#0A0A0B]'
                  }`}
                >
                  {cat.icon && <cat.icon className="w-3.5 h-3.5" />}
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-12 px-6">
        <div className="max-w-7xl mx-auto">
          {filteredFeatures.length === 0 ? (
            <div className="text-center py-20 soc-card-flat">
              <Search className="w-10 h-10 text-[#0A0A0B]/25 mx-auto mb-4" />
              <h3 className="soc-display text-base font-semibold text-[#0A0A0B] mb-1">No matching features found</h3>
              <p className="text-sm text-[#0A0A0B]/60">Try adjusting your search term or filter category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredFeatures.map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.02 }}
                  className="soc-card-flat p-6 flex flex-col justify-between hover:border-[#0A0A0B]/20 transition-all duration-200 group"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-3.5 text-[11px] font-semibold uppercase tracking-[0.1em]">
                      <span className="text-[#0D74CE]">{feature.badge}</span>
                      <span className="text-[#0A0A0B]/25">·</span>
                      <span className="text-[#0A0A0B]/50">{feature.categoryLabel}</span>
                    </div>

                    <h3 className="soc-display text-[18px] font-semibold text-[#0A0A0B] mb-2 tracking-[-0.02em]">
                      {feature.title}
                    </h3>
                    <p className="text-[13.5px] text-[#0A0A0B]/65 leading-relaxed mb-6">
                      {feature.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#ECEEF1] flex items-center justify-between mt-auto">
                    <span className="text-xs font-medium text-[#0A0A0B]/60 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0D74CE]" />
                      Included in All Plans
                    </span>
                    <Link
                      to={feature.link}
                      className="text-xs font-semibold text-[#0A0A0B] hover:text-[#0A5EA8] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-all"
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

      {/* Five Module Navigation Banners */}
      <section className="bg-[#F5F6F8] py-20 mt-10 border-t border-b border-[#0A0A0B]/[0.06] px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <p className="soc-eyebrow mb-2">Core Pillars</p>
            <h2 className="soc-display text-2xl sm:text-3xl font-semibold text-[#0A0A0B] tracking-[-0.02em]">
              <span className="text-[#0A0A0B]/46">Explore</span> feature modules
            </h2>
            <p className="text-sm text-[#0A0A0B]/60 mt-1.5">Select any core pillar for technical breakdowns and workflows</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
            <Link to="/features/ai" className="soc-card-flat p-5 hover:border-[#0D74CE]/40 transition text-left group">
              <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] flex items-center justify-center mb-3.5 text-[#0D74CE]">
                <Bot className="w-5 h-5" />
              </div>
              <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px] mb-1 group-hover:text-[#0A5EA8] transition-colors">AI Tools</h4>
              <p className="text-xs text-[#0A0A0B]/60">Generator, Planner, Proposal</p>
            </Link>

            <Link to="/features/design" className="soc-card-flat p-5 hover:border-[#0D74CE]/40 transition text-left group">
              <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] flex items-center justify-center mb-3.5 text-[#0D74CE]">
                <LayoutTemplate className="w-5 h-5" />
              </div>
              <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px] mb-1 group-hover:text-[#0A5EA8] transition-colors">Web Design</h4>
              <p className="text-xs text-[#0A0A0B]/60">10 Presets, Mobile First</p>
            </Link>

            <Link to="/features/sales" className="soc-card-flat p-5 hover:border-[#0D74CE]/40 transition text-left group">
              <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] flex items-center justify-center mb-3.5 text-[#0A0A0B]">
                <BriefcaseBusiness className="w-5 h-5" />
              </div>
              <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px] mb-1 group-hover:text-[#0A5EA8] transition-colors">Sales Engine</h4>
              <p className="text-xs text-[#0A0A0B]/60">BYOPG, Reviews, Multi-Currency</p>
            </Link>

            <Link to="/features/operations" className="soc-card-flat p-5 hover:border-[#0D74CE]/40 transition text-left group">
              <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] flex items-center justify-center mb-3.5 text-[#0D74CE]">
                <Navigation className="w-5 h-5" />
              </div>
              <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px] mb-1 group-hover:text-[#0A5EA8] transition-colors">Operations</h4>
              <p className="text-xs text-[#0A0A0B]/60">WhatsApp, Dispatch, CRM</p>
            </Link>

            <Link to="/features/infrastructure" className="soc-card-flat p-5 hover:border-[#0D74CE]/40 transition text-left group">
              <div className="w-10 h-10 rounded-xl bg-[#F1F3F5] flex items-center justify-center mb-3.5 text-[#0D74CE]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h4 className="soc-display font-semibold text-[#0A0A0B] text-[15px] mb-1 group-hover:text-[#0A5EA8] transition-colors">Infrastructure</h4>
              <p className="text-xs text-[#0A0A0B]/60">Agents, Suppliers, SEO</p>
            </Link>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Ready in Two Minutes</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Every module included.</span> Zero booking commissions.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Start a 7-day free trial and see how fast your tour storefront goes live.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/pricing" className="soc-capsule-brand px-7 py-3.5 text-[14px]">
              View Plans &amp; Pricing <ArrowRight className="w-4 h-4" />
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
