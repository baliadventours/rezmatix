import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Rocket, CheckCircle2, Circle, ArrowRight, ExternalLink, 
  Mail, MessageSquare, Globe, Sparkles, Palette, CreditCard, 
  Building, Search, ChevronDown, ChevronUp, X, ShieldAlert, 
  BookOpen, Check, AlertTriangle
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSettings } from '../../lib/SettingsContext';
import { useTenant } from '../../lib/TenantContext';

interface FundamentalOnboardingBannerProps {
  setActiveMenu: (menu: string) => void;
  setSettingsActiveTab?: (tab: string) => void;
  setWebsiteBuilderTab?: (tab: any) => void;
  className?: string;
}

interface OnboardingTask {
  id: string;
  number: number;
  title: string;
  category: string;
  description: string;
  icon: any;
  targetMenu: string;
  targetTab?: string;
  docAnchor: string;
  checkCompleted: (settings: any, tenant: any) => boolean;
}

export const FundamentalOnboardingBanner: React.FC<FundamentalOnboardingBannerProps> = ({
  setActiveMenu,
  setSettingsActiveTab,
  setWebsiteBuilderTab,
  className
}) => {
  const navigate = useNavigate();
  const { settings, builderSettings } = useSettings();
  const { tenant } = useTenant();

  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tripbone_onboarding_collapsed') === 'true';
    }
    return false;
  });

  const [isDismissed, setIsDismissed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tripbone_onboarding_dismissed') === 'true';
    }
    return false;
  });

  // Master List of the 8 Core Fundamentals
  const tasks: OnboardingTask[] = [
    {
      id: 'email',
      number: 1,
      title: 'Setup Email for Notification',
      category: 'Notifications',
      description: 'Configure Resend, Mailjet, or SMTP for instant guest vouchers, PDF tickets & invoices.',
      icon: Mail,
      targetMenu: 'communication',
      targetTab: 'email',
      docAnchor: 'email',
      checkCompleted: (s, t) => Boolean(s?.emailProvider || s?.senderEmail || s?.resendApiKey || s?.mailjetApiKey)
    },
    {
      id: 'whatsapp',
      number: 2,
      title: 'Setup WhatsApp Messaging',
      category: 'Automation',
      description: 'Send automated booking vouchers, pickup times & driver dispatch notifications.',
      icon: MessageSquare,
      targetMenu: 'communication',
      targetTab: 'whatsapp',
      docAnchor: 'whatsapp',
      checkCompleted: (s, t) => Boolean(s?.whapiToken || s?.openwaApiKey || s?.whatsappNumber || t?.whatsappNumber)
    },
    {
      id: 'domain',
      number: 3,
      title: 'Setup Custom Domain',
      category: 'Branding',
      description: 'Connect your own domain (e.g. yourbrand.com) with automated Cloudflare/Vercel SSL.',
      icon: Globe,
      targetMenu: 'custom-domain',
      targetTab: 'domain',
      docAnchor: 'custom-domain',
      checkCompleted: (s, t) => Boolean(t?.customDomain || s?.customDomain)
    },
    {
      id: 'gemini',
      number: 4,
      title: 'Google Gemini AI Engine',
      category: 'AI Engine',
      description: 'Platform AI is active. Optionally connect your personal Google AI Studio key in Communication Settings.',
      icon: Sparkles,
      targetMenu: 'communication',
      targetTab: 'gemini',
      docAnchor: 'gemini',
      checkCompleted: () => true
    },
    {
      id: 'dress-site',
      number: 5,
      title: 'Dress Your Site (Brand & Mobile)',
      category: 'Website Builder',
      description: 'Upload logo & favicon, choose signature brand colors, and pick mobile JoyTime preset.',
      icon: Palette,
      targetMenu: 'website-builder',
      targetTab: 'siteSettings',
      docAnchor: 'dress-site',
      checkCompleted: (s, t) => Boolean(s?.logoUrl || s?.primaryColor || t?.primaryColor || (builderSettings as any)?.logoUrl)
    },
    {
      id: 'payment',
      number: 6,
      title: 'Setup Payment Gateways (BYOPG)',
      category: 'Finance',
      description: 'Connect Stripe, Midtrans, Xendit, PayPal, or Bank Transfer with 0% platform fee.',
      icon: CreditCard,
      targetMenu: 'payment-settings',
      targetTab: 'gateways',
      docAnchor: 'payment',
      checkCompleted: (s, t) => {
        const p = s?.paymentGateways || s?.providerConfigs || {};
        return Boolean(
          s?.stripeEnabled || s?.midtransEnabled || s?.xenditEnabled || 
          s?.paypalEnabled || s?.bankTransferEnabled || Object.keys(p).length > 0
        );
      }
    },
    {
      id: 'company',
      number: 7,
      title: 'Setup Company Information',
      category: 'Business Profile',
      description: 'Legal registered business name, support phone, physical office address & social links.',
      icon: Building,
      targetMenu: 'general-settings',
      targetTab: 'company-info',
      docAnchor: 'company',
      checkCompleted: (s, t) => Boolean(s?.companyName || s?.companyEmail || t?.businessName)
    },
    {
      id: 'seo',
      number: 8,
      title: 'Setup SEO & Analytics',
      category: 'Growth & Traffic',
      description: 'Global meta title, 155-character summary, OpenGraph social card & Google Analytics 4.',
      icon: Search,
      targetMenu: 'general-settings',
      targetTab: 'seo',
      docAnchor: 'seo',
      checkCompleted: (s, t) => Boolean(s?.seoTitle || s?.seoDescription || s?.googleAnalyticsId)
    }
  ];

  // Calculate live completion progress
  const completedCount = tasks.filter(t => t.checkCompleted(settings, tenant)).length;
  const progressPercent = Math.round((completedCount / tasks.length) * 100);
  const isAllCompleted = completedCount === tasks.length;

  const toggleCollapse = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    localStorage.setItem('tripbone_onboarding_collapsed', String(next));
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('tripbone_onboarding_dismissed', 'true');
  };

  const handleTaskClick = (task: OnboardingTask) => {
    setActiveMenu(task.targetMenu);
    if (task.targetTab && setSettingsActiveTab) {
      setSettingsActiveTab(task.targetTab);
    }
    if (task.targetMenu === 'website-builder' && setWebsiteBuilderTab) {
      setWebsiteBuilderTab('siteSettings');
    }
  };

  const handleOpenDocs = () => {
    navigate('/docs/fundamental-setup');
  };

  if (isDismissed) {
    return (
      <div className={cn(
        "flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white border border-slate-200/80 rounded-xl px-4 py-2.5 shadow-2xs transition-colors hover:border-slate-300 gap-3",
        className
      )}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={cn(
            "h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border",
            isAllCompleted
              ? "bg-emerald-50 text-emerald-600 border-emerald-200/70"
              : "bg-slate-50 text-slate-700 border-slate-200"
          )}>
            {isAllCompleted ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <span className="text-xs font-semibold text-slate-900">Workspace setup</span>
            <div className="flex items-center gap-2">
              <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-500", isAllCompleted ? "bg-emerald-500" : "bg-slate-900")}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {completedCount} of {tasks.length} complete ({progressPercent}%)
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setIsDismissed(false);
            if (typeof window !== 'undefined') {
              localStorage.removeItem('tripbone_onboarding_dismissed');
            }
          }}
          className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <span>{isAllCompleted ? "Review setup" : "Resume setup"}</span>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    );
  }

  return (
    <div className={cn(
      "relative rounded-xl border border-slate-200/80 bg-white transition-all duration-200 overflow-hidden shadow-2xs",
      className
    )}>
      {/* Top Banner Header Bar */}
      <div className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start md:items-center gap-3.5">
          <div className={cn(
            "h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border",
            isAllCompleted 
              ? "bg-emerald-50 text-emerald-600 border-emerald-200" 
              : "bg-slate-900 text-white border-slate-900"
          )}>
            {isAllCompleted ? <Check className="h-4 w-4 stroke-[2.5]" /> : <Rocket className="h-4 w-4" />}
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                {isAllCompleted 
                  ? "Workspace setup complete" 
                  : "Complete your workspace setup"}
              </h3>
              <span className={cn(
                "px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums border",
                isAllCompleted 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/70" 
                  : "bg-slate-100 text-slate-700 border-slate-200/80"
              )}>
                {completedCount} / {tasks.length} · {progressPercent}%
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-2xl">
              Configure notifications, custom domain, branding, and payment gateways to start accepting live bookings.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-start md:self-auto shrink-0 flex-wrap">
          <button
            onClick={handleOpenDocs}
            className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Read Complete Setup Documentation"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden lg:inline">Setup guide</span>
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </button>

          <button
            onClick={toggleCollapse}
            aria-label={isCollapsed ? "Expand setup checklist" : "Collapse setup checklist"}
            className="p-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            title={isCollapsed ? "Expand Checklist" : "Minimize Checklist"}
          >
            {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>

          <button
            onClick={handleDismiss}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200"
            title={isAllCompleted ? "Dismiss setup checklist" : "Hide setup checklist"}
          >
            <X className="h-3.5 w-3.5 text-slate-400" />
            <span>{isAllCompleted ? "Dismiss" : "Hide"}</span>
          </button>
        </div>
      </div>

      {/* Progress Bar Line */}
      <div className="w-full bg-slate-100 h-1 overflow-hidden">
        <div 
          className={cn(
            "h-full transition-all duration-500 ease-out",
            isAllCompleted ? "bg-emerald-500" : "bg-slate-900"
          )}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Expandable Task Checklist Grid */}
      {!isCollapsed && (
        <div className="p-5 bg-slate-50/50 border-t border-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {tasks.map((task) => {
              const isDone = task.checkCompleted(settings, tenant);
              const TaskIcon = task.icon;

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleTaskClick(task)}
                  className={cn(
                    "group relative p-3.5 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between space-y-3 text-left bg-white",
                    isDone 
                      ? "border-slate-200/80 hover:border-slate-300" 
                      : "border-slate-200 hover:border-slate-400 shadow-2xs"
                  )}
                >
                  <div className="space-y-2.5 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                        {task.number}. {task.category}
                      </span>
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="h-3 w-3" /> Done
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                          <Circle className="h-2 w-2 fill-amber-500 text-amber-500" /> Pending
                        </span>
                      )}
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className={cn(
                        "p-2 rounded-lg shrink-0 transition-colors border",
                        isDone
                          ? "bg-slate-50 text-slate-500 border-slate-200/60"
                          : "bg-slate-50 text-slate-700 border-slate-200 group-hover:bg-slate-900 group-hover:text-white group-hover:border-slate-900"
                      )}>
                        <TaskIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-slate-900 leading-snug">
                          {task.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed mt-1 line-clamp-2">
                          {task.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-medium w-full">
                    <span className={cn(
                      "transition-colors",
                      isDone ? "text-slate-400 group-hover:text-slate-700" : "text-slate-900"
                    )}>
                      {isDone ? "Review settings" : "Configure"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Footer Link Bar */}
          <div className="mt-4 pt-3.5 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <p className="text-slate-500 text-xs">
              Need step-by-step instructions? DNS records, webhook endpoints, and gateway guides are available in docs.
            </p>

            <button
              onClick={handleOpenDocs}
              className="inline-flex items-center gap-1.5 text-slate-900 hover:text-slate-700 font-semibold text-xs transition-colors self-start sm:self-auto cursor-pointer"
            >
              <span>Open setup documentation</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
