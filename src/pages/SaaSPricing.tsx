import React from 'react';
import { Link } from 'react-router-dom';
import PricingTab from '../components/SaaS/PricingTab';
import { Check, Minus, ArrowRight, ArrowUpRight } from 'lucide-react';

interface FeatureRow {
  name: string;
  starter: string | boolean;
  professional: string | boolean;
  business: string | boolean;
}

interface FeatureCategory {
  title: string;
  features: FeatureRow[];
}

const comparisonData: FeatureCategory[] = [
  {
    title: 'General Features',
    features: [
      { name: 'Number of tours', starter: '10', professional: '50', business: '200+' },
      { name: 'Bookings per month', starter: '150', professional: '1,000', business: 'Unlimited' },
      { name: 'Media storage', starter: '5 GB', professional: '20 GB', business: '50 GB' },
      { name: 'Direct booking fee', starter: '0%', professional: '0%', business: '0%' },
      { name: 'Service fee', starter: '0%', professional: '0%', business: '0%' },
      { name: 'Custom domain (www.yourtoursite.com)', starter: true, professional: true, business: true },
      { name: 'White-label storefront', starter: true, professional: true, business: true },
      { name: 'Managed cloud hosting & SSL', starter: true, professional: true, business: true },
    ],
  },
  {
    title: 'Design & Storefront',
    features: [
      { name: 'Website builder & presets', starter: true, professional: true, business: true },
      { name: 'Mobile-first checkout', starter: true, professional: true, business: true },
      { name: 'Brand palette & typography control', starter: true, professional: true, business: true },
      { name: 'Custom logo & favicon', starter: true, professional: true, business: true },
      { name: 'Multi-currency conversion', starter: true, professional: true, business: true },
    ],
  },
  {
    title: 'Tour & Itinerary Builder',
    features: [
      { name: 'AI tour generator', starter: true, professional: true, business: true },
      { name: 'Multi-package tiers', starter: true, professional: true, business: true },
      { name: 'Group & age tiered pricing', starter: true, professional: true, business: true },
      { name: 'Checkout add-ons & upsells', starter: true, professional: true, business: true },
      { name: 'Promo & coupon codes', starter: true, professional: true, business: true },
    ],
  },
  {
    title: 'Direct Payment Gateways (BYOPG)',
    features: [
      { name: 'Stripe & PayPal', starter: true, professional: true, business: true },
      { name: 'Midtrans, Xendit & regional gateways', starter: true, professional: true, business: true },
      { name: 'Bank transfer & Pay on arrival', starter: true, professional: true, business: true },
    ],
  },
  {
    title: 'Operations & Automation',
    features: [
      { name: 'Calendar, timeline & daily manifests', starter: true, professional: true, business: true },
      { name: 'WhatsApp & email dispatch automation', starter: true, professional: true, business: true },
      { name: 'Guide & driver assignment portal', starter: true, professional: true, business: true },
      { name: 'VIP proposal generator', starter: true, professional: true, business: true },
      { name: 'Multi-supplier & multi-agent portals', starter: true, professional: true, business: true },
      { name: 'Integrated CRM & support tickets', starter: true, professional: true, business: true },
    ],
  },
  {
    title: 'SEO & Reporting',
    features: [
      { name: 'Schema.org JSON-LD & XML sitemap', starter: true, professional: true, business: true },
      { name: 'AI blog & FAQ generator', starter: true, professional: true, business: true },
      { name: 'Revenue analytics & GA4 integration', starter: true, professional: true, business: true },
    ],
  },
];

export default function SaaSPricing() {
  const renderValue = (val: string | boolean) => {
    if (typeof val === 'boolean') {
      return val ? (
        <div className="flex justify-center items-center w-6 h-6 rounded-full bg-[#E8F4EE] text-[#126149] mx-auto">
          <Check className="w-3.5 h-3.5" />
        </div>
      ) : (
        <div className="flex justify-center items-center w-6 h-6 mx-auto text-[#50655F]/35">
          <Minus className="w-4 h-4" />
        </div>
      );
    }
    return (
      <span className="text-[#05231D] font-semibold text-sm tabular-nums font-mono">{val}</span>
    );
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#06231D]">
      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-28 sm:pb-32 px-6 text-white">
        <div className="text-center max-w-3xl mx-auto">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Transparent 0% Commission Plans
          </p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] leading-[1.05] font-semibold tracking-[-0.032em] mb-6 text-white"
            style={{ textWrap: 'balance' }}
          >
            Simple flat pricing.{' '}
            <span className="text-[#9AE600]">Keep every dollar</span> you earn.
          </h1>
          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 leading-relaxed max-w-2xl mx-auto"
            style={{ textWrap: 'balance' }}
          >
            Choose the right workspace for your tour or fleet operation. Start with a 7-day free trial and keep 100% of your direct booking revenue.
          </p>
        </div>
      </section>

      {/* Overlapping Pricing Cards */}
      <section className="-mt-20 pb-20 px-4 relative z-10">
        <PricingTab />
      </section>

      {/* Feature Comparison Table */}
      <section className="bg-[#F4F8F6] py-20 sm:py-24 border-t border-b border-[#E3ECE8]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <p className="soc-eyebrow mb-3">Detailed Specifications</p>
            <h2
              className="soc-display text-3xl md:text-4xl font-semibold text-[#05231D] tracking-[-0.03em] mb-3"
              style={{ textWrap: 'balance' }}
            >
              Compare every built-in capability
            </h2>
            <p className="text-[15px] text-[#50655F]">
              Everything included in your Rezmatix storefront and dispatch console.
            </p>
          </div>

          <div className="bg-white rounded-[24px] border border-[#DCE7E2] shadow-[0_18px_46px_-22px_rgba(5,35,29,0.12)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#E3ECE8]">
                    <th className="py-5 px-6 bg-[#F4F8F6] w-1/3">
                      <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#50655F]">
                        Capabilities
                      </span>
                    </th>
                    <th className="py-5 px-6 bg-[#F4F8F6] text-center w-1/5">
                      <div className="soc-display text-base font-semibold text-[#05231D]">Starter</div>
                    </th>
                    <th className="py-5 px-6 bg-[#05231D] text-center w-1/5">
                      <div className="soc-display text-base font-semibold text-[#9AE600]">
                        Professional
                      </div>
                    </th>
                    <th className="py-5 px-6 bg-[#F4F8F6] text-center w-1/5">
                      <div className="soc-display text-base font-semibold text-[#05231D]">
                        Business
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF2EE]">
                  {comparisonData.map((category, catIdx) => (
                    <React.Fragment key={catIdx}>
                      <tr>
                        <td
                          colSpan={4}
                          className="py-3 px-6 bg-[#F9FCFA] text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#126149]"
                        >
                          {category.title}
                        </td>
                      </tr>
                      {category.features.map((feature, featIdx) => (
                        <tr key={featIdx} className="hover:bg-[#F9FCFA] transition-colors">
                          <td className="py-3.5 px-6 text-[13.5px] text-[#05231D] font-medium">
                            {feature.name}
                          </td>
                          <td className="py-3.5 px-6 text-center">{renderValue(feature.starter)}</td>
                          <td className="py-3.5 px-6 text-center bg-[#F4F8F6] border-x border-[#DCE7E2]">
                            {renderValue(feature.professional)}
                          </td>
                          <td className="py-3.5 px-6 text-center">{renderValue(feature.business)}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8 text-center max-w-xl mx-auto">
            <p className="text-[12.5px] text-[#50655F] leading-relaxed">
              All plans include zero Rezmatix booking fees, custom domain SSL, and managed cloud hosting. Upgrade, downgrade, or cancel anytime.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-[#FFFFFF] py-20 sm:py-24">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="soc-eyebrow mb-3">Billing &amp; Setup</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold text-[#05231D] tracking-[-0.03em] mb-3">
              Frequently asked questions
            </h2>
            <p className="text-[15px] text-[#50655F]">
              Clear answers on payments, plan flexibility, and infrastructure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            <div className="space-y-8">
              <div className="border-t border-[#E3ECE8] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2">
                  What payment methods do you accept?
                </h3>
                <p className="text-[14px] text-[#50655F] leading-relaxed">
                  We accept all major credit cards securely processed via our billing gateway. Annual subscriptions can also be arranged via wire transfer upon request.
                </p>
              </div>
              <div className="border-t border-[#E3ECE8] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2">
                  Can I switch plans later?
                </h3>
                <p className="text-[14px] text-[#50655F] leading-relaxed">
                  Yes. You can upgrade or downgrade at any time directly from your admin console, with prorated adjustments handled automatically.
                </p>
              </div>
              <div className="border-t border-[#E3ECE8] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2">
                  Are there any setup fees?
                </h3>
                <p className="text-[14px] text-[#50655F] leading-relaxed">
                  Zero setup fees, zero booking commissions, and zero hidden charges. The rate displayed on your selected plan is all you pay.
                </p>
              </div>
            </div>
            <div className="space-y-8">
              <div className="border-t border-[#E3ECE8] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2">
                  What happens if I exceed my booking limit?
                </h3>
                <p className="text-[14px] text-[#50655F] leading-relaxed">
                  Your storefront stays online without disruption. If you consistently exceed your monthly quota, our team reaches out to recommend a matching tier.
                </p>
              </div>
              <div className="border-t border-[#E3ECE8] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2">
                  Do I need to host my own website?
                </h3>
                <p className="text-[14px] text-[#50655F] leading-relaxed">
                  Managed cloud hosting, global edge caching, and automatic SSL certificates are included out of the box on every plan.
                </p>
              </div>
              <div className="border-t border-[#E3ECE8] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2">
                  Do you offer migration support?
                </h3>
                <p className="text-[14px] text-[#50655F] leading-relaxed">
                  Integrated support tickets are included on every workspace, with priority onboarding and white-glove catalog migration on Professional and Business tiers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Forest Closing CTA */}
      <section className="rz-hero-dark py-20 sm:py-24 px-6 text-white border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Zero Commission Direct Bookings
          </p>
          <h2
            className="soc-display text-3xl sm:text-4xl md:text-[44px] font-semibold tracking-[-0.03em] leading-[1.1] text-white mb-5"
            style={{ textWrap: 'balance' }}
          >
            Need help choosing a plan?{' '}
            <span className="text-[#9AE600]">Talk with our team.</span>
          </h2>
          <p className="text-[16px] text-white/72 mb-9">
            Compare your current OTA and booking software costs or request a guided migration in 24 hours.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/compare" className="rz-btn-lime px-7 py-3.5 text-[14.5px]">
              Compare vs Legacy Software <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/contact" className="rz-btn-outline-dark px-7 py-3.5 text-[14.5px]">
              Contact Sales <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
