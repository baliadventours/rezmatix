import React, { useState, useEffect } from 'react';
import { db, collection, getDocs } from '../../lib/firebase';
import { Check, ArrowRight, ArrowUpRight, ShieldCheck, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { trackPostHogPricingSelect, trackPostHogBillingIntervalChange } from '../../lib/posthog';

interface PlanData {
  id?: string;
  slug?: string;
  name: string;
  interval?: string;
  price?: number;
  monthlyPrice?: number;
  currency?: string;
  maxTours?: number;
  maxBookings?: number;
  features?: string[];
  popular?: boolean;
  badge?: string;
  isActive?: boolean;
}

const DEFAULT_PLANS: Record<'monthly' | 'annual' | 'lifetime', PlanData[]> = {
  monthly: [
    {
      id: 'starter-monthly',
      slug: 'starter',
      name: 'Starter Operator',
      interval: 'monthly',
      price: 29,
      currency: 'USD',
      maxTours: 10,
      maxBookings: 150,
      badge: 'For Solo Guides',
      features: [
        'AI Website Builder & Custom Domain',
        'Direct Booking Engine (0% Commission)',
        'Stripe, PayPal & Bank Transfer BYOPG',
        'WhatsApp Automated Vouchers',
        'SSL Security & Fast Cloud Hosting',
      ],
    },
    {
      id: 'pro-monthly',
      slug: 'pro',
      name: 'Professional Agency',
      interval: 'monthly',
      price: 79,
      currency: 'USD',
      popular: true,
      badge: 'Most Popular',
      maxTours: 50,
      maxBookings: 1000,
      features: [
        'Everything in Starter +',
        'Gemini AI Tour Studio & SEO Blog Writer',
        'Multi-Gateway (Midtrans, Xendit, Razorpay)',
        'Driver & Tour Guide Dispatch Portal',
        'Real-time Inventory Cut-off Lock',
        'Multilingual Auto-Translation (30+ Languages)',
        'Priority 24/7 Operator Support',
      ],
    },
    {
      id: 'business-monthly',
      slug: 'business',
      name: 'Enterprise Fleet',
      interval: 'monthly',
      price: 199,
      currency: 'USD',
      badge: 'High Volume',
      maxTours: 999999,
      maxBookings: 999999,
      features: [
        'Everything in Professional +',
        'Unlimited Tours & Unlimited Bookings',
        'Multi-Vendor & Sub-Agent Distribution',
        'Custom Webhooks & REST API Access',
        'Dedicated Cloud Architecture & SLA',
        'Personal Account Manager',
      ],
    },
  ],
  annual: [
    {
      id: 'starter-annual',
      slug: 'starter-annual',
      name: 'Starter Operator',
      interval: 'annual',
      price: 23,
      currency: 'USD',
      maxTours: 10,
      maxBookings: 150,
      badge: 'Billed Annually ($276/yr)',
      features: [
        'AI Website Builder & Custom Domain',
        'Direct Booking Engine (0% Commission)',
        'Stripe, PayPal & Bank Transfer BYOPG',
        'WhatsApp Automated Vouchers',
        'SSL Security & Fast Cloud Hosting',
      ],
    },
    {
      id: 'pro-annual',
      slug: 'pro-annual',
      name: 'Professional Agency',
      interval: 'annual',
      price: 63,
      currency: 'USD',
      popular: true,
      badge: 'Save 20% · Best Value',
      maxTours: 50,
      maxBookings: 1000,
      features: [
        'Everything in Starter +',
        'Gemini AI Tour Studio & SEO Blog Writer',
        'Multi-Gateway (Midtrans, Xendit, Razorpay)',
        'Driver & Tour Guide Dispatch Portal',
        'Real-time Inventory Cut-off Lock',
        'Multilingual Auto-Translation (30+ Languages)',
        'Priority 24/7 Operator Support',
      ],
    },
    {
      id: 'business-annual',
      slug: 'business-annual',
      name: 'Enterprise Fleet',
      interval: 'annual',
      price: 159,
      currency: 'USD',
      badge: 'Billed Annually ($1,908/yr)',
      maxTours: 999999,
      maxBookings: 999999,
      features: [
        'Everything in Professional +',
        'Unlimited Tours & Unlimited Bookings',
        'Multi-Vendor & Sub-Agent Distribution',
        'Custom Webhooks & REST API Access',
        'Dedicated Cloud Architecture & SLA',
        'Personal Account Manager',
      ],
    },
  ],
  lifetime: [
    {
      id: 'founder-lifetime',
      slug: 'founder-lifetime',
      name: 'Lifetime Founder',
      interval: 'lifetime',
      price: 499,
      currency: 'USD',
      popular: true,
      badge: 'Limited 50 Licenses Only',
      maxTours: 999999,
      maxBookings: 999999,
      features: [
        'Pay Once · Use Forever (No Monthly Fees)',
        'All Pro & Enterprise Modules Included',
        '0% Commission on All Direct Bookings Forever',
        'Gemini AI Tour Studio & Multi-Gateway BYOPG',
        'Free Future Feature Upgrades Guaranteed',
        'VIP WhatsApp Founder Support Channel',
      ],
    },
  ],
};

export default function PricingTab() {
  const [plans, setPlans] = useState<PlanData[]>([]);
  const [, setLoading] = useState(true);
  const [period, setPeriod] = useState<'monthly' | 'annual' | 'lifetime'>('monthly');

  useEffect(() => {
    async function fetchPlans() {
      try {
        const querySnapshot = await getDocs(collection(db, 'billingPlans'));
        const plansList: PlanData[] = [];
        querySnapshot.forEach((docSnap) => {
          plansList.push({ id: docSnap.id, ...docSnap.data() } as PlanData);
        });
        if (plansList.length > 0) {
          plansList.sort(
            (a, b) => (a.price || a.monthlyPrice || 0) - (b.price || b.monthlyPrice || 0)
          );
          setPlans(plansList);
        } else {
          setPlans([]);
        }
      } catch (err) {
        console.error('Error fetching billing plans:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, []);

  const handlePeriodChange = (newPeriod: 'monthly' | 'annual' | 'lifetime') => {
    setPeriod(newPeriod);
    trackPostHogBillingIntervalChange({ interval: newPeriod });
  };

  const handleGetNow = (planSlug: string) => {
    const activePlansList = plans.length > 0 ? plans : DEFAULT_PLANS[period];
    const selectedPlan = activePlansList.find((p) => p.slug === planSlug || p.id === planSlug);

    trackPostHogPricingSelect({
      planSlug,
      planName: selectedPlan?.name,
      period,
      price: selectedPlan?.price || selectedPlan?.monthlyPrice,
      currency: selectedPlan?.currency || 'USD',
    });

    const host = window.location.host;
    const protocol = window.location.protocol;
    const port = window.location.port ? `:${window.location.port}` : '';

    let targetUrl = '';
    const isAiStudioPlatform =
      host.includes('run.app') ||
      host.includes('ai.studio') ||
      host.includes('aistudio.google.com') ||
      host.includes('vercel.app') ||
      host.includes('web.app') ||
      host.includes('firebaseapp.com');

    if (isAiStudioPlatform) {
      targetUrl = `${protocol}//${host}/signup?plan=${planSlug}`;
    } else if (host.includes('localhost') || host.includes('127.0.0.1')) {
      targetUrl = `http://app.localhost${port}/signup?plan=${planSlug}`;
    } else {
      const cleanHost = host.replace(/^(www)\./, '');
      targetUrl = `${protocol}//app.${cleanHost}/signup?plan=${planSlug}`;
    }

    window.location.href = targetUrl;
  };

  const currentDisplayPlans =
    plans.length > 0 && plans.filter((p) => p.interval === period).length > 0
      ? plans.filter((p) => p.interval === period)
      : DEFAULT_PLANS[period];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-4">
      {/* Segmented Billing Control */}
      <div className="flex justify-center mb-12">
        <div className="inline-flex items-center p-1.5 bg-white rounded-2xl border border-[#DCE7E2] shadow-[0_10px_30px_-14px_rgba(5,35,29,0.18)]">
          <button
            type="button"
            onClick={() => handlePeriodChange('monthly')}
            className={`px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-200 cursor-pointer ${
              period === 'monthly'
                ? 'bg-[#05231D] text-[#9AE600] shadow-xs'
                : 'text-[#50655F] hover:text-[#05231D]'
            }`}
          >
            Monthly
          </button>

          <button
            type="button"
            onClick={() => handlePeriodChange('annual')}
            className={`px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-200 cursor-pointer flex items-center gap-2 ${
              period === 'annual'
                ? 'bg-[#05231D] text-[#9AE600] shadow-xs'
                : 'text-[#50655F] hover:text-[#05231D]'
            }`}
          >
            <span>Annual</span>
            <span
              className={`text-[11px] font-mono font-bold ${
                period === 'annual' ? 'text-white' : 'text-[#126149]'
              }`}
            >
              Save 20%
            </span>
          </button>

          <button
            type="button"
            onClick={() => handlePeriodChange('lifetime')}
            className={`px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-200 cursor-pointer ${
              period === 'lifetime'
                ? 'bg-[#05231D] text-[#9AE600] shadow-xs'
                : 'text-[#50655F] hover:text-[#05231D]'
            }`}
          >
            Lifetime License
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div
        className={`grid grid-cols-1 ${
          period === 'lifetime' ? 'max-w-lg mx-auto' : 'md:grid-cols-3'
        } gap-6 items-stretch`}
      >
        {currentDisplayPlans.map((plan, idx) => {
          const price = plan.price || plan.monthlyPrice || 0;
          const isPopular = plan.popular || (period !== 'lifetime' && idx === 1);

          return (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.06 }}
              key={plan.id || plan.slug}
              className={`relative rounded-[24px] p-8 flex flex-col justify-between transition-all duration-200 ${
                isPopular
                  ? 'bg-[#05231D] text-white border border-[#12463A] shadow-[0_24px_60px_-20px_rgba(5,35,29,0.38)]'
                  : 'bg-white text-[#05231D] border border-[#DCE7E2] shadow-[0_14px_38px_-22px_rgba(5,35,29,0.14)] hover:border-[#126149]/50'
              }`}
            >
              <div>
                {/* Plan Header */}
                <div className="mb-6">
                  {plan.badge && (
                    <p
                      className={`text-[11px] font-mono font-semibold uppercase tracking-[0.12em] mb-2 ${
                        isPopular ? 'text-[#9AE600]' : 'text-[#126149]'
                      }`}
                    >
                      {plan.badge}
                    </p>
                  )}
                  <h3
                    className={`soc-display text-[22px] font-semibold tracking-[-0.02em] mb-1.5 ${
                      isPopular ? 'text-white' : 'text-[#05231D]'
                    }`}
                  >
                    {plan.name}
                  </h3>
                  <p className={`text-[13px] ${isPopular ? 'text-white/65' : 'text-[#50655F]'}`}>
                    {period === 'monthly'
                      ? 'Billed monthly · Cancel anytime'
                      : period === 'annual'
                      ? 'Billed annually · 2 months free'
                      : 'One-time payment · Lifetime access'}
                  </p>
                </div>

                {/* Price Display */}
                <div
                  className={`mb-6 pb-6 border-b border-dashed ${
                    isPopular ? 'border-white/15' : 'border-[#DCE7E2]'
                  }`}
                >
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`soc-display text-[46px] leading-none font-semibold tracking-[-0.03em] tabular-nums ${
                        isPopular ? 'text-white' : 'text-[#05231D]'
                      }`}
                    >
                      ${price}
                    </span>
                    <span
                      className={`text-[14px] ${isPopular ? 'text-white/65' : 'text-[#50655F]'}`}
                    >
                      {period === 'lifetime' ? 'USD one-time' : '/ month'}
                    </span>
                  </div>
                  <p
                    className={`text-[12px] font-mono font-semibold mt-3 ${
                      isPopular ? 'text-[#9AE600]' : 'text-[#126149]'
                    }`}
                  >
                    0% direct booking commission
                  </p>
                </div>

                {/* Core Capacity */}
                <div className="space-y-2.5 mb-7">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className={isPopular ? 'text-white/65' : 'text-[#50655F]'}>
                      Active tour packages
                    </span>
                    <span
                      className={`font-semibold font-mono tabular-nums ${
                        isPopular ? 'text-white' : 'text-[#05231D]'
                      }`}
                    >
                      {plan.maxTours === 999999 ? 'Unlimited' : `Up to ${plan.maxTours}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className={isPopular ? 'text-white/65' : 'text-[#50655F]'}>
                      Monthly bookings
                    </span>
                    <span
                      className={`font-semibold font-mono tabular-nums ${
                        isPopular ? 'text-white' : 'text-[#05231D]'
                      }`}
                    >
                      {plan.maxBookings === 999999 ? 'Unlimited' : `Up to ${plan.maxBookings}`}
                    </span>
                  </div>
                </div>

                {/* Feature List */}
                <div className="space-y-3 mb-8">
                  <p
                    className={`text-[11px] font-mono font-semibold uppercase tracking-[0.12em] ${
                      isPopular ? 'text-white/50' : 'text-[#50655F]'
                    }`}
                  >
                    Included in plan
                  </p>
                  {plan.features?.map((feature: string, i: number) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <Check
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isPopular ? 'text-[#9AE600]' : 'text-[#126149]'
                        }`}
                      />
                      <span
                        className={`text-[13px] leading-relaxed ${
                          isPopular ? 'text-white/88' : 'text-[#05231D]/80'
                        }`}
                      >
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div>
                <button
                  type="button"
                  onClick={() => handleGetNow(plan.slug || plan.name.toLowerCase().split(' ')[0])}
                  className={`w-full py-3.5 text-[14px] justify-center cursor-pointer ${
                    isPopular ? 'rz-btn-lime' : 'rz-btn-forest'
                  }`}
                >
                  <span>
                    {period === 'lifetime' ? 'Claim Lifetime Access' : 'Start 7-Day Free Trial'}
                  </span>
                  {isPopular ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
                <p
                  className={`text-[11px] text-center mt-2.5 ${
                    isPopular ? 'text-white/50' : 'text-[#50655F]'
                  }`}
                >
                  No credit card required · Instant setup
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Trust & Guarantee Reassurance Footer */}
      <div className="mt-12 pt-8 border-t border-[#E3ECE8] text-center flex flex-wrap items-center justify-center gap-8 text-[13px] text-[#50655F]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#126149]" />
          <span>Keep 100% of your earnings with 0% commission on all tiers</span>
        </div>
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#05231D]" />
          <span>Switch or cancel your subscription anytime</span>
        </div>
      </div>
    </div>
  );
}
