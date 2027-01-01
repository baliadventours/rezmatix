import React, { useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Compass,
  Car,
  FileCheck2,
  Wallet,
  MessageCircle,
  Search,
  TrendingUp,
  ArrowUpRight,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { RezmatixMark } from './RezmatixLogo';

type PreviewTab = 'dashboard' | 'bookings' | 'fleet' | 'payouts';

const MONTHLY_FLOW = [
  { m: 'Jan', direct: 68, ota: 28 },
  { m: 'Feb', direct: 44, ota: 36 },
  { m: 'Mar', direct: 58, ota: 30 },
  { m: 'Apr', direct: 72, ota: 22 },
  { m: 'May', direct: 54, ota: 26 },
  { m: 'Jun', direct: 74, ota: 24 },
  { m: 'Jul', direct: 48, ota: 32 },
  { m: 'Aug', direct: 84, ota: 20, highlight: true },
  { m: 'Sep', direct: 64, ota: 28 },
  { m: 'Oct', direct: 60, ota: 24 },
  { m: 'Nov', direct: 46, ota: 34 },
  { m: 'Dec', direct: 62, ota: 22 },
];

const TAB_METRICS: Record<
  PreviewTab,
  {
    title: string;
    cardLabel: string;
    cardValue: string;
    cardMetaLeft: string;
    cardMetaRight: string;
    kpis: Array<{ label: string; value: string; delta: string; positive: boolean; note: string }>;
    donutTitle: string;
    donutTotal: string;
    breakdown: Array<{ pct: string; label: string; amount: string }>;
    recent: Array<{ name: string; channel: string; date: string; amount: string; status: string }>;
  }
> = {
  dashboard: {
    title: 'Dashboard',
    cardLabel: 'Direct Revenue (YTD)',
    cardValue: '$432,568',
    cardMetaLeft: 'BYOPG',
    cardMetaRight: '0% FEE',
    kpis: [
      { label: 'Direct Bookings', value: '$42,560', delta: '+28.4%', positive: true, note: 'Last month $33,140' },
      { label: 'OTA Fees Saved', value: '$14,202', delta: '+19.8%', positive: true, note: 'Vs 20% OTA cut' },
      { label: 'Fleet & Tours', value: '184', delta: '+14.2%', positive: true, note: 'Departures this month' },
    ],
    donutTitle: 'Channel Mix',
    donutTotal: '$42,560',
    breakdown: [
      { pct: '62%', label: 'Direct Web', amount: '$26,387' },
      { pct: '18%', label: 'Car & Fleet', amount: '$7,660' },
      { pct: '12%', label: 'OCTO OTAs', amount: '$5,107' },
      { pct: '8%', label: 'Agents B2B', amount: '$3,406' },
    ],
    recent: [
      { name: 'Mt Batur Sunrise Jeep (4 Pax)', channel: 'Stripe Direct', date: 'Today, 05:30', amount: '$240.00', status: 'Paid · 0% fee' },
      { name: 'Nusa Penida Private Yacht', channel: 'Midtrans QRIS', date: 'Today, 08:15', amount: '$1,450.00', status: 'Waiver signed' },
      { name: 'Toyota Alphard + Driver (3d)', channel: 'Xendit VA', date: 'Today, 10:00', amount: '$390.00', status: 'Driver dispatched' },
    ],
  },
  bookings: {
    title: 'Live Departures',
    cardLabel: 'Confirmed This Week',
    cardValue: '128 Trips',
    cardMetaLeft: 'WAIVERS',
    cardMetaRight: '98% SIGNED',
    kpis: [
      { label: 'Today Departures', value: '24', delta: '+6 trips', positive: true, note: '18 Tours · 6 Charters' },
      { label: 'WhatsApp Dispatched', value: '100%', delta: 'Instant', positive: true, note: 'Guides & guests synced' },
      { label: 'Avg Group Size', value: '3.6 Pax', delta: '+12.1%', positive: true, note: 'Up from 3.2 pax' },
    ],
    donutTitle: 'Booking Source',
    donutTotal: '128 Trips',
    breakdown: [
      { pct: '58%', label: 'Direct Site', amount: '74 Trips' },
      { pct: '20%', label: 'AI Planner', amount: '26 Trips' },
      { pct: '14%', label: 'Viator / GYG', amount: '18 Trips' },
      { pct: '8%', label: 'Hotel Desk', amount: '10 Trips' },
    ],
    recent: [
      { name: 'Ubud ATV Tandem + Rafting', channel: 'Direct Checkout', date: 'Tomorrow, 08:00', amount: '$195.00', status: 'NFC ready' },
      { name: 'Uluwatu Sunset Private Tour', channel: 'AI Proposal', date: 'Tomorrow, 13:30', amount: '$165.00', status: 'Deposit paid' },
      { name: 'Airport VIP Transfer (2 Vans)', channel: 'WhatsApp Link', date: 'Tomorrow, 16:45', amount: '$110.00', status: 'Driver assigned' },
    ],
  },
  fleet: {
    title: 'Car & Boat Fleet',
    cardLabel: 'Active Fleet Utilization',
    cardValue: '91.4%',
    cardMetaLeft: 'UNITS',
    cardMetaRight: '34 ACTIVE',
    kpis: [
      { label: 'Self-Drive Rentals', value: '$18,940', delta: '+24.0%', positive: true, note: '14 vehicles on road' },
      { label: 'With-Driver Charters', value: '$23,620', delta: '+16.5%', positive: true, note: '12 chauffeurs active' },
      { label: 'Extensions Won', value: '+22%', delta: 'WhatsApp', positive: true, note: '1-click renewal links' },
    ],
    donutTitle: 'Fleet Revenue',
    donutTotal: '$42,560',
    breakdown: [
      { pct: '44%', label: 'Private Vans', amount: '$18,726' },
      { pct: '26%', label: 'Self-Drive SUV', amount: '$11,065' },
      { pct: '19%', label: 'Scooters', amount: '$8,086' },
      { pct: '11%', label: 'Speedboats', amount: '$4,683' },
    ],
    recent: [
      { name: 'Yamaha NMAX 155 (5 Days)', channel: 'Self-Drive', date: 'Active · Villa Drop', amount: '$85.00', status: 'IDP verified' },
      { name: 'Toyota HiAce Commuter', channel: 'With Driver', date: 'Active · Full Day', amount: '$125.00', status: 'On route' },
      { name: 'Catamaran 42ft Private', channel: 'Harbor Manifest', date: 'Booked · 12 Pax', amount: '$2,100.00', status: 'Hull locked' },
    ],
  },
  payouts: {
    title: 'Direct Payouts',
    cardLabel: 'Settled Directly to Bank',
    cardValue: '$432,568',
    cardMetaLeft: 'REZMATIX CUT',
    cardMetaRight: '$0.00',
    kpis: [
      { label: 'Stripe Payouts', value: '$24,180', delta: 'T+1 Day', positive: true, note: 'USD · EUR · AUD' },
      { label: 'Midtrans & Xendit', value: '$13,820', delta: 'Instant', positive: true, note: 'QRIS & Virtual Account' },
      { label: 'PayPal & Wire', value: '$4,560', delta: '0% Cut', positive: true, note: 'Direct merchant account' },
    ],
    donutTitle: 'Gateway Split',
    donutTotal: '$42,560',
    breakdown: [
      { pct: '57%', label: 'Stripe Cards', amount: '$24,180' },
      { pct: '22%', label: 'Midtrans QRIS', amount: '$9,360' },
      { pct: '11%', label: 'Xendit VA', amount: '$4,460' },
      { pct: '10%', label: 'PayPal / Cash', amount: '$4,560' },
    ],
    recent: [
      { name: 'Stripe Settlement #STR-9821', channel: 'Direct Merchant', date: 'Today, 09:00', amount: '$4,820.00', status: 'Settled' },
      { name: 'Midtrans QRIS Batch #MD-412', channel: 'Instant IDR', date: 'Yesterday', amount: '$2,190.00', status: 'Settled' },
      { name: 'B2B Agent Invoice #INV-209', channel: 'Bank Transfer', date: 'Yesterday', amount: '$1,650.00', status: 'Paid' },
    ],
  },
};

export function RezmatixHeroDashboard() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('dashboard');
  const current = TAB_METRICS[activeTab];

  const navItems: Array<{ id: PreviewTab; label: string; icon: React.ElementType; interactive?: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, interactive: true },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck, interactive: true },
    { id: 'fleet', label: 'Fleet & Tours', icon: Car, interactive: true },
    { id: 'payouts', label: 'Payouts', icon: Wallet, interactive: true },
  ];

  const secondaryItems = [
    { label: 'Tour Catalog', icon: Compass },
    { label: 'Digital Waivers', icon: FileCheck2 },
    { label: 'WhatsApp CRM', icon: MessageCircle },
  ];

  return (
    <div className="relative mx-auto max-w-[1080px] px-2 sm:px-4">
      {/* Frosted dark emerald outer bezel matching reference */}
      <div className="rounded-[22px] sm:rounded-[28px] bg-white/[0.11] p-2 sm:p-3 border border-white/15 shadow-[0_32px_90px_-24px_rgba(3,18,14,0.65)] backdrop-blur-md">
        <div className="rounded-[16px] sm:rounded-[22px] bg-white text-[#06231D] overflow-hidden border border-[#E4ECE8] relative">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left App Sidebar */}
            <aside className="hidden md:flex md:col-span-3 lg:col-span-2 flex-col justify-between border-r border-[#EEF2F0] bg-[#FAFDFB] p-3.5 text-left">
              <div className="space-y-4">
                <div className="flex items-center gap-2 px-2 py-1">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#05231D]">
                    <RezmatixMark className="w-3.5 h-3.5" color="#9AE600" />
                  </span>
                  <span className="soc-display text-[13px] font-bold tracking-[0.04em] uppercase text-[#05231D]">
                    REZMATIX
                  </span>
                </div>

                <div className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#9AE600] text-[#05231D] shadow-xs'
                            : 'text-[#52655F] hover:bg-[#EEF4F1] hover:text-[#05231D]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  <div className="pt-2 mt-2 border-t border-[#EDF2EF] space-y-1">
                    {secondaryItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.label}
                          className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[11.5px] font-medium text-[#7A8C86]"
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Dark Callout inside Sidebar */}
              <div className="mt-6 rounded-2xl bg-[#0B3027] text-white p-3.5 space-y-2.5">
                <p className="text-[11px] leading-snug text-[#D6E7E1]">
                  Keep 100% of every direct booking with BYOPG payouts.
                </p>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#9AE600] text-[#05231D] text-[10.5px] font-bold">
                  <span>0% Commission</span>
                </div>
              </div>
            </aside>

            {/* Right Main Dashboard Viewport */}
            <div className="md:col-span-9 lg:col-span-10 p-4 sm:p-6 bg-[#FCFEFD] text-left">
              {/* Top App Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#EEF3F0]">
                <div className="flex items-center gap-3">
                  <span className="soc-display text-[17px] sm:text-[19px] font-bold text-[#05231D] tracking-tight">
                    {current.title}
                  </span>
                  {/* Mobile Tab Switcher */}
                  <div className="flex md:hidden items-center gap-1 bg-[#F1F5F3] p-0.5 rounded-lg">
                    {navItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
                          activeTab === item.id ? 'bg-[#9AE600] text-[#05231D]' : 'text-[#52655F]'
                        }`}
                      >
                        {item.label.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E6ECE9] text-[11.5px] text-[#7A8C86] w-48">
                    <Search className="w-3.5 h-3.5 shrink-0" />
                    <span>Search bookings...</span>
                  </div>
                  <div className="flex items-center gap-2 pl-1">
                    <div className="w-7 h-7 rounded-full bg-[#0A3127] text-[#9AE600] flex items-center justify-center text-[11px] font-bold">
                      BH
                    </div>
                    <span className="text-[12px] font-semibold text-[#05231D]">Bali Horizon</span>
                  </div>
                </div>
              </div>

              {/* Row 1: Dark Forest Revenue Card + 3 White KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                {/* Signature Deep Forest Balance Card */}
                <div className="rounded-2xl bg-gradient-to-br from-[#0A3429] via-[#072921] to-[#05201A] text-white p-4 relative overflow-hidden flex flex-col justify-between min-h-[126px]">
                  <div
                    className="pointer-events-none absolute -right-6 -bottom-10 w-28 h-28 rounded-full border border-[#9AE600]/20"
                    aria-hidden="true"
                  />
                  <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.08em] uppercase text-[#B9D5CC]">
                    <span>BALI HORIZON</span>
                    <span className="inline-flex items-center gap-1 text-[#9AE600]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-[10.5px] text-[#9DBDB2]">{current.cardLabel}</p>
                    <div className="flex items-end justify-between mt-0.5">
                      <span className="soc-display text-[22px] sm:text-[24px] font-bold tracking-tight tabular-nums text-white leading-none">
                        {current.cardValue}
                      </span>
                      <div className="text-right text-[9.5px] font-mono leading-tight text-[#9AE600]">
                        <div>{current.cardMetaLeft}</div>
                        <div className="text-white/80">{current.cardMetaRight}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3 Crisp KPI Cards */}
                {current.kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl bg-white border border-[#E7EFEA] p-4 flex flex-col justify-between min-h-[126px]"
                  >
                    <p className="text-[11.5px] font-medium text-[#5C706A]">{kpi.label}</p>
                    <div>
                      <p className="soc-display text-[22px] sm:text-[25px] font-bold text-[#05231D] tracking-tight tabular-nums leading-tight">
                        {kpi.value}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-[10.5px]">
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#EBF9CC] text-[#1A4D1A] font-semibold tabular-nums">
                          <TrendingUp className="w-2.5 h-2.5" />
                          {kpi.delta}
                        </span>
                        <span className="text-[#7A8C86] truncate">{kpi.note}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Row 2: Cashflow Bar Chart + Channel Donut */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 mb-4">
                {/* Stacked Cashflow Bar Chart */}
                <div className="lg:col-span-8 rounded-2xl bg-white border border-[#E7EFEA] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <p className="text-[12.5px] font-bold text-[#05231D]">Booking Cashflow</p>
                      <p className="soc-display text-[19px] font-bold text-[#05231D] tabular-nums leading-tight mt-0.5">
                        $432,568
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[#5C706A]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#9AE600]" />
                        Direct (0% fee)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#1C4D3E]" />
                        OCTO Channels
                      </span>
                      <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E7EFEA] text-[10.5px] font-medium text-[#05231D]">
                        This Year <ChevronDown className="w-3 h-3" />
                      </span>
                    </div>
                  </div>

                  {/* Bar Visualization */}
                  <div className="relative pt-4 pb-1">
                    {/* Floating highlight callout matching reference */}
                    <div className="hidden sm:block absolute left-[46%] top-0 z-10 rounded-xl bg-white border border-[#E2EBE6] shadow-md px-3 py-1.5 text-[10px] tabular-nums">
                      <p className="font-semibold text-[#05231D] mb-0.5">Peak Season · Aug</p>
                      <div className="flex items-center justify-between gap-4 text-[#5C706A]">
                        <span>Direct</span>
                        <span className="font-bold text-[#05231D]">$48,540</span>
                      </div>
                      <div className="flex items-center justify-between gap-4 text-[#5C706A]">
                        <span>OCTO</span>
                        <span className="font-semibold text-[#1C4D3E]">$11,230</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 items-end h-[138px] pt-6 border-b border-[#EEF3F0]">
                      {MONTHLY_FLOW.map((bar) => (
                        <div key={bar.m} className="flex flex-col items-center justify-end h-full gap-0.5">
                          <div className="w-full max-w-[18px] flex flex-col justify-end h-full gap-0.5">
                            <div
                              style={{ height: `${bar.direct}%` }}
                              className={`w-full rounded-t-[4px] transition-opacity ${
                                bar.highlight ? 'bg-[#9AE600]' : 'bg-[#A6EB1A]/85'
                              }`}
                            />
                            <div
                              style={{ height: `${bar.ota}%` }}
                              className="w-full rounded-b-[4px] bg-[#1E4F40]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-12 gap-1.5 sm:gap-2.5 mt-1.5 text-center text-[9.5px] font-medium text-[#7A8C86]">
                      {MONTHLY_FLOW.map((bar) => (
                        <span key={bar.m} className={bar.highlight ? 'text-[#05231D] font-bold' : ''}>
                          {bar.m}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Channel Breakdown Donut Card */}
                <div className="lg:col-span-4 rounded-2xl bg-white border border-[#E7EFEA] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[12.5px] font-bold text-[#05231D]">{current.donutTitle}</p>
                    <span className="text-[10.5px] text-[#7A8C86] font-medium">This Month</span>
                  </div>

                  {/* SVG Ring Chart */}
                  <div className="flex items-center justify-center py-2">
                    <div className="relative w-[108px] h-[108px] flex items-center justify-center">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                        <circle cx="50" cy="50" r="38" fill="none" stroke="#EEF3F0" strokeWidth="11" />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#184739"
                          strokeWidth="11"
                          strokeDasharray="148 240"
                          strokeDashoffset="0"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#9AE600"
                          strokeWidth="11"
                          strokeDasharray="58 240"
                          strokeDashoffset="-152"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke="#5FB848"
                          strokeWidth="11"
                          strokeDasharray="24 240"
                          strokeDashoffset="-214"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[9px] text-[#7A8C86]">Volume</span>
                        <span className="text-[13px] font-bold text-[#05231D] tabular-nums">{current.donutTotal}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    {current.breakdown.map((row, idx) => (
                      <div key={row.label} className="flex items-center justify-between text-[11px] tabular-nums">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                              idx === 0
                                ? 'bg-[#0A3429] text-white'
                                : idx === 1
                                  ? 'bg-[#9AE600] text-[#05231D]'
                                  : 'bg-[#E9F4EE] text-[#184739]'
                            }`}
                          >
                            {row.pct}
                          </span>
                          <span className="text-[#4F635D] truncate">{row.label}</span>
                        </div>
                        <span className="font-semibold text-[#05231D]">{row.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 3: Recent Bookings Table (fades cleanly into white at bottom like reference) */}
              <div className="rounded-2xl bg-white border border-[#E7EFEA] overflow-hidden relative">
                <div className="px-4 py-2.5 border-b border-[#EEF3F0] flex items-center justify-between">
                  <span className="text-[12px] font-bold text-[#05231D]">Recent Bookings &amp; Dispatches</span>
                  <span className="text-[11px] font-medium text-[#184739] inline-flex items-center gap-1">
                    Live Feed <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F3] text-[11.5px]">
                  {current.recent.map((row) => (
                    <div key={row.name} className="px-4 py-2.5 grid grid-cols-12 items-center gap-2">
                      <span className="col-span-5 font-semibold text-[#05231D] truncate">{row.name}</span>
                      <span className="col-span-3 text-[#657973] truncate hidden sm:block">{row.channel}</span>
                      <span className="col-span-4 sm:col-span-2 font-mono font-semibold text-[#05231D] text-right tabular-nums">
                        {row.amount}
                      </span>
                      <span className="col-span-3 sm:col-span-2 text-right text-[10.5px] font-medium text-[#1B5E3A] truncate">
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
                {/* Soft bottom fade to seamlessly merge into white lower section */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/75 to-transparent"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RezmatixHeroDashboard;
