import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  LayoutTemplate,
  BriefcaseBusiness,
  Navigation,
  ShieldCheck,
  ArrowUpRight,
  ArrowRight,
  Layers,
  CheckCircle2,
} from 'lucide-react';

export const FEATURE_MODULES = [
  { id: 'all', label: 'All Capabilities', short: 'Directory', path: '/features', icon: Layers },
  { id: 'ai', label: 'AI Automation', short: 'AI Tools', path: '/features/ai', icon: Bot },
  { id: 'design', label: 'Web Design & Builder', short: 'Web Design', path: '/features/design', icon: LayoutTemplate },
  { id: 'sales', label: 'Sales & Booking Engine', short: 'Sales Engine', path: '/features/sales', icon: BriefcaseBusiness },
  { id: 'operations', label: 'Operations & Dispatch', short: 'Operations', path: '/features/operations', icon: Navigation },
  { id: 'infrastructure', label: 'Infrastructure & B2B', short: 'Infrastructure', path: '/features/infrastructure', icon: ShieldCheck },
] as const;

export function FeatureSubnavBar({ activeId }: { activeId: string }) {
  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-sm">
      {FEATURE_MODULES.map((mod) => {
        const Icon = mod.icon;
        const isActive = mod.id === activeId;
        return (
          <Link
            key={mod.id}
            to={mod.path}
            className={`px-3.5 py-2 rounded-xl text-[12.5px] font-semibold transition-all inline-flex items-center gap-1.5 ${
              isActive
                ? 'bg-[#9AE600] text-[#05231D] shadow-xs'
                : 'text-white/75 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{mod.short}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function FeaturePreviewFrame({
  src,
  alt,
  caption,
  badge,
  compact = false,
}: {
  src: string;
  alt: string;
  caption?: string;
  badge?: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`bg-white rounded-[22px] border border-[#DCE7E2] shadow-[0_24px_60px_-24px_rgba(5,35,29,0.22)] overflow-hidden ${
        compact ? 'w-full max-w-sm mx-auto' : 'w-full'
      }`}
    >
      <div className="px-4 py-2.5 bg-[#F4F8F6] border-b border-[#E3ECE8] flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D1DFD9]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#D1DFD9]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#D1DFD9]" />
        </div>
        <span className="text-[11px] font-mono text-[#50655F] truncate">
          {caption || alt}
        </span>
        {badge ? (
          <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.06em] text-[#126149] bg-[#E8F4EE] px-2 py-0.5 rounded-md shrink-0">
            {badge}
          </span>
        ) : (
          <span className="w-8" />
        )}
      </div>

      {!failed ? (
        <div className="p-2.5 bg-white">
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="rounded-[14px] w-full object-cover border border-[#EBF2EE]"
          />
        </div>
      ) : (
        <div className="p-8 bg-gradient-to-br from-[#F4F8F6] to-white text-left space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.08em] text-[#126149] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Live Rezmatix Workspace
          </div>
          <p className="text-[16px] font-semibold text-[#05231D]">{alt}</p>
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-white border border-[#E3ECE8]">
              <div className="text-[10px] font-mono text-[#50655F] uppercase">Status</div>
              <div className="text-sm font-bold text-[#05231D] mt-1 tabular-nums">Active</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E3ECE8]">
              <div className="text-[10px] font-mono text-[#50655F] uppercase">Commission</div>
              <div className="text-sm font-bold text-[#126149] mt-1 tabular-nums">0%</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E3ECE8]">
              <div className="text-[10px] font-mono text-[#50655F] uppercase">Sync</div>
              <div className="text-sm font-bold text-[#05231D] mt-1 tabular-nums">Real-Time</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function FeatureClosingCTA({
  eyebrow,
  headlineStart,
  headlineAccent,
  description,
  secondaryLabel = 'All Platform Capabilities',
  secondaryTo = '/features',
}: {
  eyebrow: string;
  headlineStart: string;
  headlineAccent: string;
  description: string;
  secondaryLabel?: string;
  secondaryTo?: string;
}) {
  return (
    <section className="rz-hero-dark py-20 sm:py-24 px-6 text-white border-t border-white/10">
      <div className="max-w-3xl mx-auto text-center">
        <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
          {eyebrow}
        </p>
        <h2
          className="soc-display text-3xl sm:text-4xl md:text-[44px] font-semibold leading-[1.1] tracking-[-0.03em] text-white mb-5"
          style={{ textWrap: 'balance' }}
        >
          {headlineStart}{' '}
          <span className="text-[#9AE600]">{headlineAccent}</span>
        </h2>
        <p className="text-[16px] text-white/70 mb-9 max-w-xl mx-auto leading-relaxed">
          {description}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <Link to="/signup" className="rz-btn-lime px-7 py-3.5 text-[14.5px]">
            Start 7-Day Free Trial <ArrowUpRight className="w-4 h-4" />
          </Link>
          <Link to={secondaryTo} className="rz-btn-outline-dark px-7 py-3.5 text-[14.5px]">
            {secondaryLabel} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
