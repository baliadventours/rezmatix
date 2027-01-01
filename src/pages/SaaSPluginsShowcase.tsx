import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Search, Check, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { PLUGINS_REGISTRY } from '../config/pluginsRegistry';

const PLUGIN_CATEGORIES = [
  { id: 'all', label: 'All Modules (30+)' },
  { id: 'sales', label: 'Sales & Conversion' },
  { id: 'operations', label: 'Operations & Dispatch' },
  { id: 'communication', label: 'Guest Communication' },
  { id: 'payments', label: 'Universal Payments (BYOPG)' },
  { id: 'ai', label: 'Gemini AI Engines' },
  { id: 'accounting', label: 'Accounting & Invoicing' },
  { id: 'hardware', label: 'Hardware & RFID / NFC' },
  { id: 'distribution', label: 'OTA & TinyFish Distribution' },
  { id: 'website', label: 'Storefront & Theme Engine' },
];

export default function SaaSPluginsShowcase() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeDemoPlugin, setActiveDemoPlugin] = useState<string | null>('theme_engine');

  const filteredPlugins = useMemo(() => {
    return PLUGINS_REGISTRY.filter((plugin) => {
      const matchesSearch =
        plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        plugin.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        plugin.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = selectedCategory === 'all' || plugin.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#06231D]">
      <Helmet>
        <title>Modular Plugins &amp; Add-Ons Directory | Rezmatix SaaS</title>
        <meta
          name="description"
          content="Explore Rezmatix's 30+ modular plugins. From BYOPG payments to AI Trip Planners, Car Rental fleets, WhatsApp dispatch, and RFID/NFC wristband hardware."
        />
      </Helmet>

      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-24 sm:pb-28 px-6 text-white">
        <div className="max-w-5xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Modular Plugin Architecture
          </p>

          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] font-semibold tracking-[-0.032em] text-white max-w-4xl mx-auto leading-[1.05]"
            style={{ textWrap: 'balance' }}
          >
            Enable what you need.{' '}
            <span className="text-[#9AE600]">Zero bloat.</span>
          </h1>

          <p className="mt-5 text-[16.5px] sm:text-[18px] text-white/72 max-w-2xl mx-auto leading-relaxed">
            Activate 30+ native modules for payments, WhatsApp dispatch, Gemini AI, Car Rental fleets, and RFID wristbands with a single toggle.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[13px] text-white/85">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#9AE600]" />
              <span className="font-medium">30+ Native Plugins</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#9AE600]" />
              <span className="font-medium">0% Take Rate on BYOPG</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#9AE600]" />
              <span className="font-medium">Open JSON Theme Engine</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#9AE600]" />
              <span className="font-medium">RFID / NFC Hardware Ready</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory UI */}
      <section className="max-w-6xl mx-auto px-6 -mt-10 pb-20 relative z-10">
        {/* Floating Search & Filter Bar */}
        <div className="bg-white rounded-[22px] border border-[#DCE7E2] shadow-[0_20px_50px_-22px_rgba(5,35,29,0.2)] p-4 mb-10 space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="relative w-full md:flex-1">
              <Search className="w-4 h-4 text-[#50655F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules (e.g. WhatsApp, Stripe, RFID, Fleet, TinyFish)..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#F4F8F6] border border-[#E3ECE8] rounded-xl text-[14px] text-[#05231D] placeholder:text-[#50655F]/70 focus:outline-none focus:bg-white focus:border-[#126149] transition"
              />
            </div>
            <div className="text-[13px] text-[#50655F] shrink-0 font-mono tabular-nums">
              Showing <span className="font-semibold text-[#05231D]">{filteredPlugins.length}</span>{' '}
              modules
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {PLUGIN_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                  selectedCategory === cat.id
                    ? 'bg-[#05231D] text-[#9AE600] border-[#05231D]'
                    : 'bg-[#F4F8F6] text-[#50655F] border-[#E3ECE8] hover:bg-[#E7F0EC] hover:text-[#05231D]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Highlight Architecture Spotlight */}
        <div className="mb-10 bg-[#F4F8F6] rounded-[22px] border border-[#E3ECE8] p-7 md:p-9">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="soc-eyebrow">Compare vs Tourtify &amp; Competitors</p>
              <h2 className="soc-display text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#05231D]">
                Why operators choose Rezmatix&apos;s open plugin architecture
              </h2>
              <p className="text-[14px] text-[#50655F] max-w-2xl leading-relaxed">
                Instead of rigid templates, 6% booking cuts, or paid basic add-ons, Rezmatix gives you an open theme standard with 1-click JSON import/export and direct multi-gateway payouts.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <Link
                to="/compare/tourtify"
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-[13px] font-semibold bg-white border border-[#DCE7E2] text-[#05231D] hover:border-[#05231D] transition text-center"
              >
                Rezmatix vs Tourtify
              </Link>
              <Link
                to="/signup"
                className="w-full sm:w-auto rz-btn-lime px-5 py-2.5 text-[13px] justify-center"
              >
                Start Free Trial <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Plugins Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlugins.map((plugin) => {
            const IconComponent = plugin.icon;
            const isHighlighted = activeDemoPlugin === plugin.id;

            return (
              <div
                key={plugin.id}
                onClick={() => setActiveDemoPlugin(plugin.id)}
                className={`bg-white rounded-[20px] border p-6 transition-all cursor-pointer flex flex-col justify-between ${
                  isHighlighted
                    ? 'border-[#05231D] ring-2 ring-[#9AE600]/60 shadow-[0_14px_34px_-16px_rgba(5,35,29,0.2)]'
                    : 'border-[#E3ECE8] hover:border-[#126149]/50 hover:shadow-[0_12px_30px_-16px_rgba(5,35,29,0.16)]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isHighlighted
                          ? 'bg-[#05231D] text-[#9AE600]'
                          : 'bg-[#E8F4EE] text-[#126149]'
                      }`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>

                    <div className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-right pt-0.5">
                      {plugin.badge && (
                        <>
                          <span className="text-[#126149]">{plugin.badge}</span>
                          <span className="text-[#50655F]/35 mx-1.5">·</span>
                        </>
                      )}
                      <span className="text-[#50655F]">{plugin.category}</span>
                    </div>
                  </div>

                  <h3 className="soc-display font-semibold text-[#05231D] text-[17px] mb-1.5 tracking-[-0.015em]">
                    {plugin.name}
                  </h3>
                  <p className="text-[13.5px] text-[#50655F] line-clamp-2 leading-relaxed">
                    {plugin.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#EBF2EE] flex items-center justify-between text-[12.5px]">
                  <div className="flex items-center gap-1.5 text-[#126149] font-medium">
                    <Check className="w-3.5 h-3.5 text-[#126149]" />
                    <span>Included in all plans</span>
                  </div>
                  <span className="text-[#05231D] font-semibold inline-flex items-center gap-1">
                    Active <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {filteredPlugins.length === 0 && (
          <div className="text-center py-16 rounded-[22px] border border-[#E3ECE8] bg-[#F4F8F6]">
            <Search className="w-8 h-8 text-[#50655F]/40 mx-auto mb-3" />
            <h4 className="soc-display text-[15px] font-semibold text-[#05231D]">
              No plugins match &ldquo;{searchQuery}&rdquo;
            </h4>
            <p className="text-[13px] text-[#50655F] mt-1">
              Try searching for &ldquo;payment&rdquo;, &ldquo;WhatsApp&rdquo;, &ldquo;AI&rdquo;, or &ldquo;Car Rental&rdquo;
            </p>
          </div>
        )}

        {/* Developer Theme SDK Banner */}
        <div className="mt-20 rz-hero-dark text-white rounded-[28px] p-8 md:p-12 border border-white/10">
          <div className="max-w-2xl space-y-4">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] block">
              For Developers &amp; Design Agencies
            </span>

            <h3 className="soc-display text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1]">
              Build custom themes with our open Theme SDK
            </h3>

            <p className="text-white/72 text-[15px] leading-relaxed">
              Rezmatix includes a complete Developer Theme Specification. External agencies and developers can build customized JSON theme packages and deploy them directly to operator storefronts.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3.5">
              <Link to="/signup" className="rz-btn-lime px-6 py-3 text-[13.5px]">
                Access Theme SDK <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link to="/compare/tourtify" className="rz-btn-outline-dark px-6 py-3 text-[13.5px]">
                See Competitor Breakdown <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
