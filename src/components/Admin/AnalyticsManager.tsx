import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Target, 
  Layers, 
  Activity, 
  ShieldCheck, 
  Radio, 
  Globe, 
  ArrowUpRight,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SimpleAnalyticsDashboard from './SimpleAnalyticsDashboard';
import ConversionFunnelTracker from './ConversionFunnelTracker';
import GoogleAnalytics from '../../pages/Dashboard/GoogleAnalytics';
import PostHogManager from './PostHogManager';
import { Booking } from '../../types';
import { Video } from 'lucide-react';

interface AnalyticsManagerProps {
  initialTab?: 'traffic' | 'funnel' | 'ga4' | 'posthog';
  bookings?: Booking[];
}

export default function AnalyticsManager({
  initialTab = 'traffic',
  bookings = []
}: AnalyticsManagerProps) {
  const [activeTab, setActiveTab] = useState<'traffic' | 'funnel' | 'ga4' | 'posthog'>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const tabs = [
    {
      id: 'traffic' as const,
      label: 'Traffic & Visitor Insights',
      shortLabel: 'Site Traffic',
      icon: Globe,
      badge: 'Live',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      description: 'Real-time pageviews, visitor sessions, devices & acquisition channels'
    },
    {
      id: 'funnel' as const,
      label: 'Checkout Conversion Funnel',
      shortLabel: 'Drop-off Funnel',
      icon: Target,
      badge: 'Growth',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      description: '6-stage booking drop-off tracker, bottlenecks & optimization advice'
    },
    {
      id: 'ga4' as const,
      label: 'Google Analytics & GTM Tracking',
      shortLabel: 'GA4 / GTM / Ads',
      icon: Activity,
      badge: 'Enterprise',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      description: 'GA4 Measurement ID, GTM Container, Google Ads conversion & live event stream'
    },
    {
      id: 'posthog' as const,
      label: 'PostHog Product Analytics & Session Replay',
      shortLabel: 'PostHog Replays',
      icon: Video,
      badge: 'Heatmaps',
      badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
      description: 'Session replay videos, live heatmaps, autocapture & funnel drop-off analytics'
    }
  ];

  return (
    <div className="space-y-6 text-left">
      {/* Header & Sub-Navigation Tabs */}
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-200/80">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
              Analytics & growth
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Storefront visitor tracking, checkout conversion funnels, Google Analytics / GTM, and PostHog replays.
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer text-left ${
                  isSelected
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200/80 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className={`h-8 w-8 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                  isSelected ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold truncate">{tab.shortLabel}</span>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                      isSelected
                        ? 'bg-white/10 text-slate-200 border-white/15'
                        : 'bg-slate-50 text-slate-500 border-slate-200/80'
                    }`}>
                      {tab.badge}
                    </span>
                  </div>
                  <p className={`text-[11px] line-clamp-1 mt-0.5 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {tab.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab View */}
      <div>
        {activeTab === 'traffic' && (
          <div className="motion-safe:animate-in motion-safe:fade-in">
            <SimpleAnalyticsDashboard />
          </div>
        )}

        {activeTab === 'funnel' && (
          <div className="motion-safe:animate-in motion-safe:fade-in">
            <ConversionFunnelTracker bookings={bookings} />
          </div>
        )}

        {activeTab === 'ga4' && (
          <div className="motion-safe:animate-in motion-safe:fade-in">
            <GoogleAnalytics />
          </div>
        )}

        {activeTab === 'posthog' && (
          <div className="motion-safe:animate-in motion-safe:fade-in">
            <PostHogManager />
          </div>
        )}
      </div>
    </div>
  );
}
