import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { 
  Puzzle, Search, Check, ArrowRight, CheckCircle2
} from 'lucide-react';
import { PLUGINS_REGISTRY, TripbonePlugin } from '../config/pluginsRegistry';
import { useSettings } from '../lib/SettingsContext';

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
  const { globalBrand } = useSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeDemoPlugin, setActiveDemoPlugin] = useState<string | null>('theme_engine');

  const filteredPlugins = useMemo(() => {
    return PLUGINS_REGISTRY.filter(plugin => {
      const matchesSearch = 
        plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        plugin.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        plugin.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = selectedCategory === 'all' || plugin.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      <Helmet>
        <title>Modular Plugins & Add-Ons Directory | Tripbone SaaS</title>
        <meta
          name="description"
          content="Explore Tripbone's 30+ modular plugins. From BYOPG payments to AI Trip Planners, Car Rental fleets, WhatsApp dispatch, and RFID/NFC wristband hardware."
        />
      </Helmet>

      {/* Soft Teal Sky Hero */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-16 sm:pb-20 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Modular Plugin Architecture</p>

          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] font-semibold tracking-[-0.03em] text-[#0A0A0B] max-w-4xl mx-auto leading-[1.06]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Enable what you need.</span> Zero bloat.
          </h1>

          <p className="mt-5 text-[17px] sm:text-[18px] text-[#0A0A0B]/65 max-w-2xl mx-auto leading-relaxed">
            Activate 30+ native modules for payments, WhatsApp dispatch, Gemini AI, Car Rental fleets, and RFID wristbands with a single toggle.
          </p>

          {/* Clean Proof Strip */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[13px] text-[#0A0A0B]/75">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0D74CE]" />
              <span className="font-medium">30+ Native Plugins</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0D74CE]" />
              <span className="font-medium">0% Take Rate on BYOPG</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0D74CE]" />
              <span className="font-medium">Open JSON Theme Engine</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0D74CE]" />
              <span className="font-medium">RFID / NFC Hardware Ready</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory UI */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        {/* Search & Filter Bar */}
        <div className="soc-card p-4 mb-10 space-y-4">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="relative w-full md:flex-1">
              <Search className="w-4 h-4 text-[#0A0A0B]/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules (e.g. WhatsApp, Stripe, RFID, Fleet, TinyFish)..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#F5F6F8] border border-[#ECEEF1] rounded-xl text-[14px] text-[#0A0A0B] placeholder:text-[#0A0A0B]/40 focus:outline-none focus:bg-white focus:border-[#0D74CE] transition"
              />
            </div>
            <div className="text-[13px] text-[#0A0A0B]/60 shrink-0 font-mono tabular-nums">
              Showing <span className="font-semibold text-[#0A0A0B]">{filteredPlugins.length}</span> modules
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {PLUGIN_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                  selectedCategory === cat.id
                    ? 'bg-[#0A0A0B] text-white border-[#0A0A0B]'
                    : 'bg-[#F5F6F8] text-[#0A0A0B]/70 border-[#ECEEF1] hover:bg-[#EBEDF0] hover:text-[#0A0A0B]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Highlight Architecture Spotlight */}
        <div className="mb-10 soc-card-flat p-7 md:p-9">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="soc-eyebrow">Compare vs Tourtify &amp; Competitors</p>
              <h2 className="soc-display text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#0A0A0B]">
                Why operators choose Tripbone&apos;s open plugin architecture
              </h2>
              <p className="text-[14px] text-[#0A0A0B]/65 max-w-2xl leading-relaxed">
                Instead of rigid templates, 6% booking cuts, or paid basic add-ons, Tripbone gives you an open theme standard with 1-click JSON import/export and direct multi-gateway payouts.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <Link to="/compare/tourtify" className="w-full sm:w-auto soc-capsule-paper px-5 py-2.5 text-[13px] justify-center">
                Tripbone vs Tourtify
              </Link>
              <Link to="/signup" className="w-full sm:w-auto soc-capsule-brand px-5 py-2.5 text-[13px] justify-center">
                Start Free Trial
              </Link>
            </div>
          </div>
        </div>

        {/* Plugins Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlugins.map(plugin => {
            const IconComponent = plugin.icon;
            const isHighlighted = activeDemoPlugin === plugin.id;

            return (
              <div
                key={plugin.id}
                onClick={() => setActiveDemoPlugin(plugin.id)}
                className={`soc-card-flat p-6 transition-all cursor-pointer flex flex-col justify-between ${
                  isHighlighted
                    ? 'ring-2 ring-[#0D74CE]/35 shadow-[0_12px_30px_-14px_rgba(13,116,206,0.22)]'
                    : 'hover:shadow-[0_10px_28px_-14px_rgba(10,10,11,0.12)]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#F5F6F8] text-[#0D74CE] flex items-center justify-center shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>

                    <div className="text-[11px] font-mono font-medium uppercase tracking-[0.08em] text-right pt-0.5">
                      {plugin.badge && (
                        <>
                          <span className="text-[#0D74CE]">{plugin.badge}</span>
                          <span className="text-[#0A0A0B]/25 mx-1.5">·</span>
                        </>
                      )}
                      <span className="text-[#525866]">{plugin.category}</span>
                    </div>
                  </div>

                  <h3 className="soc-display font-semibold text-[#0A0A0B] text-[17px] mb-1.5 tracking-[-0.015em]">
                    {plugin.name}
                  </h3>
                  <p className="text-[13.5px] text-[#525866] line-clamp-2 leading-relaxed">
                    {plugin.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#ECEEF1] flex items-center justify-between text-[12.5px]">
                  <div className="flex items-center gap-1.5 text-[#0D74CE] font-medium">
                    <Check className="w-3.5 h-3.5 text-[#0D74CE]" />
                    <span>Included in all plans</span>
                  </div>
                  <span className="text-[#0A0A0B]/60 font-medium inline-flex items-center gap-1">
                    Preview <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {filteredPlugins.length === 0 && (
          <div className="text-center py-16 soc-card-flat">
            <Search className="w-8 h-8 text-[#0A0A0B]/30 mx-auto mb-3" />
            <h4 className="soc-display text-[15px] font-semibold text-[#0A0A0B]">No plugins match &ldquo;{searchQuery}&rdquo;</h4>
            <p className="text-[13px] text-[#0A0A0B]/60 mt-1">Try searching for &ldquo;payment&rdquo;, &ldquo;WhatsApp&rdquo;, &ldquo;AI&rdquo;, or &ldquo;Car Rental&rdquo;</p>
          </div>
        )}

        {/* Developer Theme SDK Banner */}
        <div className="mt-20 bg-[#0A0A0B] text-white rounded-[28px] p-8 md:p-12">
          <div className="max-w-2xl space-y-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#60A5FA] block">
              For Developers &amp; Design Agencies
            </span>

            <h3 className="soc-display text-[28px] md:text-[36px] font-semibold tracking-[-0.03em] leading-[1.1]">
              Build custom themes with our open Theme SDK
            </h3>

            <p className="text-white/65 text-[15px] leading-relaxed">
              Tripbone includes a complete Developer Theme Specification. External agencies and developers can build customized JSON theme packages and deploy them directly to operator storefronts.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <Link to="/signup" className="inline-flex items-center gap-2 rounded-full bg-white text-[#0A0A0B] hover:bg-[#F1F3F5] font-semibold px-6 py-3 text-[13.5px] transition">
                Access Theme SDK <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/compare/tourtify"
                className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/15 text-white text-[13.5px] font-medium transition"
              >
                See Competitor Breakdown
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
