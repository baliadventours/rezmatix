import React from 'react';
import { Link } from 'react-router-dom';
import PricingTab from '../components/SaaS/PricingTab';
import { Check, Minus, ArrowRight } from 'lucide-react';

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
    title: "General Features",
    features: [
      { name: "No of tour", starter: "10", professional: "50", business: "200" },
      { name: "Booking per month", starter: "100", professional: "500", business: "5000" },
      { name: "Storage", starter: "5GB", professional: "20 GB", business: "50GB" },
      { name: "Booking fee", starter: "0", professional: "0", business: "0" },
      { name: "Service fee", starter: "0", professional: "0", business: "0" },
      { name: "Custom domain (www.yourtoursite.com)", starter: true, professional: true, business: true },
      { name: "Whitelabel", starter: true, professional: true, business: true },
      { name: "Hosting included", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Design",
    features: [
      { name: "Website builder", starter: true, professional: true, business: true },
      { name: "Mobile first design", starter: true, professional: true, business: true },
      { name: "Design customization", starter: true, professional: true, business: true },
      { name: "Responsive design", starter: true, professional: true, business: true },
      { name: "Custom logo & favicon", starter: true, professional: true, business: true },
      { name: "Custom fonts", starter: true, professional: true, business: true },
      { name: "Multi currency", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Tour & Itinerary Builder",
    features: [
      { name: "AI tour builder", starter: true, professional: true, business: true },
      { name: "Multi package", starter: true, professional: true, business: true },
      { name: "Multi tier price", starter: true, professional: true, business: true },
      { name: "Tour add ons", starter: true, professional: true, business: true },
      { name: "Tour categories", starter: true, professional: true, business: true },
      { name: "Tour location", starter: true, professional: true, business: true },
      { name: "Urgency features", starter: true, professional: true, business: true },
      { name: "Min-max participant", starter: true, professional: true, business: true },
      { name: "Coupon code", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Payment Integration",
    features: [
      { name: "Paypal", starter: true, professional: true, business: true },
      { name: "Stripe", starter: true, professional: true, business: true },
      { name: "Bank transfer", starter: true, professional: true, business: true },
      { name: "Pay on arrival", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Booking",
    features: [
      { name: "Booking automation", starter: true, professional: true, business: true },
      { name: "Import booking", starter: true, professional: true, business: true },
      { name: "Booking calendar", starter: true, professional: true, business: true },
      { name: "Booking report", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Operation",
    features: [
      { name: "Financial report", starter: true, professional: true, business: true },
      { name: "Analytics", starter: true, professional: true, business: true },
      { name: "Guide management", starter: true, professional: true, business: true },
      { name: "Guide assignment", starter: true, professional: true, business: true },
      { name: "Integrated inquiry", starter: true, professional: true, business: true },
      { name: "Proposal generator", starter: true, professional: true, business: true },
      { name: "Multi supplier", starter: true, professional: true, business: true },
      { name: "Multi agen", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Automation",
    features: [
      { name: "Whatsapp automation", starter: true, professional: true, business: true },
      { name: "Email notification", starter: true, professional: true, business: true },
      { name: "Guide assignment", starter: true, professional: true, business: true },
      { name: "Trip reminder", starter: true, professional: true, business: true },
      { name: "AI itinerary generator", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Customer Relations",
    features: [
      { name: "Integrated ticket support", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Content & SEO",
    features: [
      { name: "SEO optimization", starter: true, professional: true, business: true },
      { name: "AI blog generator", starter: true, professional: true, business: true },
      { name: "AI FAQ generator", starter: true, professional: true, business: true }
    ]
  },
  {
    title: "Reporting",
    features: [
      { name: "Detail booking report", starter: true, professional: true, business: true },
      { name: "Analytics", starter: true, professional: true, business: true }
    ]
  }
];

export default function SaaSPricing() {
  const renderValue = (val: string | boolean) => {
    if (typeof val === 'boolean') {
      return val ? (
        <div className="flex justify-center items-center w-6 h-6 rounded-full bg-[#F1F3F5] text-[#0D74CE] mx-auto">
          <Check className="w-3.5 h-3.5" />
        </div>
      ) : (
        <div className="flex justify-center items-center w-6 h-6 mx-auto text-[#0A0A0B]/25">
          <Minus className="w-4 h-4" />
        </div>
      );
    }
    return <span className="text-[#0A0A0B] font-semibold text-sm tabular-nums font-mono">{val}</span>;
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      {/* Soft Teal Sky Hero + Pricing Cards */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-20">
        <div className="text-center mb-12 px-6 max-w-3xl mx-auto">
          <p className="soc-eyebrow mb-4">Transparent 0% Commission Plans</p>
          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[56px] leading-[1.06] font-semibold tracking-[-0.03em] mb-5 text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Simple flat pricing.</span> Keep every dollar you earn.
          </h1>
          <p className="text-[17px] text-[#0A0A0B]/65 leading-relaxed max-w-2xl mx-auto" style={{ textWrap: 'balance' }}>
            Choose the right workspace for your tour or fleet operation. Start with a 7-day free trial and keep 100% of your direct booking revenue.
          </p>
        </div>

        {/* Main Pricing Cards */}
        <div className="max-w-7xl mx-auto px-6">
          <PricingTab />
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="bg-[#F5F6F8] py-24 border-t border-b border-[#0A0A0B]/[0.06]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 max-w-2xl mx-auto">
            <p className="soc-eyebrow mb-3">Detailed Specifications</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold text-[#0A0A0B] tracking-[-0.03em] mb-3" style={{ textWrap: 'balance' }}>
              <span className="text-[#0A0A0B]/46">Compare every</span> built-in capability
            </h2>
            <p className="text-[15px] text-[#0A0A0B]/65">Everything included in your Rezmatix storefront and dispatch console.</p>
          </div>

          <div className="soc-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#0A0A0B]/[0.08]">
                    <th className="py-5 px-6 bg-[#F8F9FB] w-1/3">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0B]/50">Capabilities</span>
                    </th>
                    <th className="py-5 px-6 bg-[#F8F9FB] text-center w-1/5">
                      <div className="soc-display text-base font-semibold text-[#0A0A0B]">Starter</div>
                    </th>
                    <th className="py-5 px-6 bg-[#F1F3F5] text-center w-1/5 border-x border-[#0D74CE]/15">
                      <div className="soc-display text-base font-semibold text-[#0A5EA8]">Professional</div>
                    </th>
                    <th className="py-5 px-6 bg-[#F8F9FB] text-center w-1/5">
                      <div className="soc-display text-base font-semibold text-[#0A0A0B]">Business</div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0A0A0B]/[0.06]">
                  {comparisonData.map((category, catIdx) => (
                    <React.Fragment key={catIdx}>
                      <tr>
                        <td colSpan={4} className="py-3 px-6 bg-[#FFFFFF] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0B]/70">
                          {category.title}
                        </td>
                      </tr>
                      {category.features.map((feature, featIdx) => (
                        <tr key={featIdx} className="hover:bg-[#F8F9FB] transition-colors">
                          <td className="py-3.5 px-6 text-[13.5px] text-[#0A0A0B]/80 font-medium">
                            {feature.name}
                          </td>
                          <td className="py-3.5 px-6 text-center">
                            {renderValue(feature.starter)}
                          </td>
                          <td className="py-3.5 px-6 text-center bg-[#F1F3F5]/50 border-x border-[#0D74CE]/10">
                            {renderValue(feature.professional)}
                          </td>
                          <td className="py-3.5 px-6 text-center">
                            {renderValue(feature.business)}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-8 text-center max-w-xl mx-auto">
            <p className="text-[12.5px] text-[#0A0A0B]/55 leading-relaxed">
              All plans include zero Rezmatix booking fees, custom domain SSL, and automated hosting. Upgrade, downgrade, or cancel anytime.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-[#FFFFFF] py-24">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="soc-eyebrow mb-3">Billing &amp; Setup</p>
            <h2 className="soc-display text-3xl md:text-4xl font-semibold text-[#0A0A0B] tracking-[-0.03em] mb-3">
              <span className="text-[#0A0A0B]/46">Frequently asked</span> questions
            </h2>
            <p className="text-[15px] text-[#0A0A0B]/65">Clear answers on payments, plan flexibility, and infrastructure.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            <div className="space-y-8">
              <div className="border-t border-[#ECEEF1] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] mb-2">What payment methods do you accept?</h3>
                <p className="text-[14px] text-[#0A0A0B]/65 leading-relaxed">We accept all major credit cards securely processed via our billing gateway. Annual subscriptions can also be arranged via wire transfer upon request.</p>
              </div>
              <div className="border-t border-[#ECEEF1] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] mb-2">Can I switch plans later?</h3>
                <p className="text-[14px] text-[#0A0A0B]/65 leading-relaxed">Yes. You can upgrade or downgrade at any time directly from your admin console, with prorated adjustments handled automatically.</p>
              </div>
              <div className="border-t border-[#ECEEF1] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] mb-2">Are there any setup fees?</h3>
                <p className="text-[14px] text-[#0A0A0B]/65 leading-relaxed">Zero setup fees, zero booking commissions, and zero hidden charges. The rate displayed on your selected plan is all you pay.</p>
              </div>
            </div>
            <div className="space-y-8">
              <div className="border-t border-[#ECEEF1] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] mb-2">What happens if I exceed my booking limit?</h3>
                <p className="text-[14px] text-[#0A0A0B]/65 leading-relaxed">Your storefront stays online without disruption. If you consistently exceed your monthly quota, our team reaches out to recommend a matching tier.</p>
              </div>
              <div className="border-t border-[#ECEEF1] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] mb-2">Do I need to host my own website?</h3>
                <p className="text-[14px] text-[#0A0A0B]/65 leading-relaxed">Managed cloud hosting, global CDN, and automatic SSL certificates are included out of the box on every plan.</p>
              </div>
              <div className="border-t border-[#ECEEF1] pt-6">
                <h3 className="soc-display text-[17px] font-semibold text-[#0A0A0B] mb-2">Do you offer customer support?</h3>
                <p className="text-[14px] text-[#0A0A0B]/65 leading-relaxed">Integrated support tickets are included on every workspace, with priority onboarding and migration support on Professional and Business tiers.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="soc-sky-closing py-20 px-6 border-t border-[#0A0A0B]/[0.06]">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-3">Zero Commission Direct Bookings</p>
          <h2 className="soc-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#0A0A0B] mb-4" style={{ textWrap: 'balance' }}>
            <span className="text-[#0A0A0B]/46">Need help choosing a plan?</span> Talk with our onboarding team.
          </h2>
          <p className="text-[15.5px] text-[#0A0A0B]/65 mb-8">
            Compare your current OTA and booking software costs or request a guided migration in 24 hours.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/comparison" className="soc-capsule-brand px-7 py-3.5 text-[14px]">
              Compare vs Legacy Software <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/contact" className="soc-capsule-paper px-7 py-3.5 text-[14px]">
              Contact Sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
