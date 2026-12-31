import { Target, Users, ShieldCheck, Heart, Award, Compass, Globe, ArrowRight, Check, Zap } from 'lucide-react';
import { useSettings } from '../lib/SettingsContext';
import { Helmet } from 'react-helmet-async';
import { formatPageTitle } from '../lib/seoUtils';
import { cn } from '../lib/utils';
import { useDynamicPage } from '../hooks/useDynamicPage';
import DynamicPageLayout from '../components/DynamicPageLayout';

export default function About() {
  const { settings } = useSettings();
  const { pageData } = useDynamicPage('about');
  const pageTitle = formatPageTitle('About Us', settings?.siteName || 'Bali Adventours', settings?.pageTitleFormat);
  
  if (pageData && pageData.content) {
    return (
      <DynamicPageLayout
        fallbackTitle="About Us"
        {...pageData}
      />
    );
  }
  
  const themeMode = settings?.themeMode || 'default';
  const styleId = themeMode === 'custom' ? settings?.sectionStyles?.aboutPage : 'default';

  const VALUE_ICON_TONES: Record<string, string> = {
    blue: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-orange-50 text-primary',
    purple: 'bg-slate-100 text-slate-700',
  };

  const renderContent = () => {
    switch (styleId) {
      case 'airbnb-classic':
      case 'airbnb-fluid':
        return (
          <div className="min-h-screen bg-white pb-20">
            <div className="container mx-auto px-4 lg:px-8 pt-28">
              <h1 className="text-4xl md:text-6xl font-bold text-slate-900 tracking-tight mb-14">
                {styleId === 'airbnb-fluid' ? 'Living the Balinese dream.' : 'About us'}
              </h1>
              <div className="grid lg:grid-cols-2 gap-16 items-start">
                <div className="space-y-10">
                   <div className="group">
                      <h2 className="text-2xl font-bold text-slate-900 mb-3 group-hover:text-primary transition-colors">Our Mission</h2>
                      <p className="text-slate-600 leading-relaxed text-lg">
                        At {settings?.siteName}, we connect travelers with the heart of Bali. We believe in travel that is authentic, immersive, and respectful to the island's heritage.
                      </p>
                   </div>
                   <div className="group">
                      <h2 className="text-2xl font-bold text-slate-900 mb-3 group-hover:text-primary transition-colors">Local Experts</h2>
                      <p className="text-slate-600 leading-relaxed">
                        Every experience is vetted by local guides who call Bali home. From early morning treks on Mt. Batur to quiet waterfalls in Munduk, we take you beyond the standard route.
                      </p>
                   </div>
                   <div className="pt-8 border-t border-slate-200 flex gap-12">
                      <div>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">500+</div>
                        <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider mt-1">Experiences</div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">10k+</div>
                        <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider mt-1">Verified Reviews</div>
                      </div>
                   </div>
                </div>
                <div className={cn(
                  "grid grid-cols-2 gap-4",
                   styleId === 'airbnb-fluid' ? "animate-in fade-in slide-in-from-right-8 duration-700" : ""
                )}>
                  <div className="space-y-4">
                     <img src="https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600" className="rounded-2xl shadow-sm border border-slate-100 w-full object-cover" alt="Bali temple scenery" />
                     <div className="aspect-square bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                        <Compass className="h-10 w-10 text-primary mb-3" />
                        <span className="text-sm font-semibold text-slate-900">Guided Locally</span>
                     </div>
                  </div>
                  <div className="space-y-4 pt-10">
                     <div className="aspect-[3/4] bg-slate-900 rounded-2xl overflow-hidden">
                        <img src="https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover opacity-90" alt="Balinese coastline" />
                     </div>
                     <img src="https://images.unsplash.com/photo-1537953391648-7326d0ca012e?auto=format&fit=crop&q=80&w=600" className="rounded-2xl shadow-sm border border-slate-100 w-full object-cover" alt="Terrace landscape" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'modern-dark':
      case 'modern-glass':
        return (
          <div className={cn(
            "min-h-screen py-28 transition-colors duration-300",
            styleId === 'modern-dark' ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"
          )}>
            <div className="container mx-auto px-4 lg:px-8">
              <div className="max-w-4xl">
                 <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary mb-4 block">Our Story</span>
                 <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.06] mb-8">
                   Thoughtful logistics, <span className={cn(
                     "font-normal italic",
                     styleId === 'modern-dark' ? "text-slate-400" : "text-slate-500"
                   )}>memorable</span> journeys.
                 </h1>
                 <p className={cn(
                   "text-lg md:text-xl leading-relaxed max-w-2xl mb-16",
                   styleId === 'modern-dark' ? "text-slate-400" : "text-slate-600"
                 )}>
                   We pair reliable ground operations with deep local knowledge to deliver seamless private tours across Indonesia.
                 </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {[
                   { title: 'The Vision', desc: 'Meaningful travel shaped around real cultural encounters rather than rushed checklists.' },
                   { title: 'The Method', desc: 'Carefully paced routes built alongside trusted local drivers and community guides.' },
                   { title: 'The Impact', desc: 'Responsible operations with direct reinvestment into local Balinese guides and villages.' }
                 ].map((item, i) => (
                   <div key={i} className={cn(
                     "p-8 rounded-2xl border transition-all",
                     styleId === 'modern-dark' ? "bg-white/5 border-white/10 hover:bg-white/[0.08]" : "bg-white border-slate-200/80 shadow-sm hover:border-slate-300"
                   )}>
                      <h3 className="font-semibold text-xs uppercase tracking-[0.14em] mb-3 text-primary">{item.title}</h3>
                      <p className="text-base font-medium leading-relaxed">{item.desc}</p>
                   </div>
                 ))}
              </div>
            </div>
          </div>
        );

      case 'minimal-grid':
      case 'minimal-type':
        return (
          <div className="min-h-screen bg-white">
             <div className="grid lg:grid-cols-2 min-h-screen">
                <div className="p-10 lg:p-20 flex flex-col justify-center border-r border-slate-200">
                   <span className="font-mono text-xs uppercase tracking-[0.24em] text-slate-400 mb-6">About · 01</span>
                   <h1 className="text-5xl md:text-7xl font-bold text-slate-900 tracking-tight leading-[1.05] mb-10">
                     The <br /> Essence
                   </h1>
                   <div className="max-w-md space-y-6">
                      <p className="text-base text-slate-500 leading-relaxed">
                        {settings?.siteName} remains dedicated to the original spirit of Balinese exploration—prioritizing stillness, accuracy, and depth.
                      </p>
                      <p className="text-base font-medium text-slate-900 leading-relaxed">
                        Our collection is small by choice. We only offer journeys that we have personally vetted, refined, and perfected over years on the road.
                      </p>
                      <div className="flex gap-4 items-center pt-6">
                         <div className="h-px bg-slate-900 flex-1" />
                         <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600 tabular-nums">Est. 2012</span>
                      </div>
                   </div>
                </div>
                <div className="bg-slate-50 relative overflow-hidden flex items-center justify-center p-8">
                   <img 
                    src="https://images.unsplash.com/photo-1501179691627-eeaa65ea017c?auto=format&fit=crop&q=80&w=1000" 
                    className="absolute inset-0 w-full h-full object-cover grayscale" 
                    alt="Minimal Bali landscape" 
                   />
                   <div className="absolute inset-0 bg-slate-950/15" />
                   <div className="relative z-10 w-full max-w-md p-10 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/80">
                      <h4 className="font-semibold text-xs uppercase tracking-[0.16em] text-slate-500 mb-6">Directory</h4>
                      <ul className="space-y-4">
                         {['Curation', 'Sustainability', 'Logistics', 'Philosophy'].map(item => (
                           <li key={item} className="flex items-center justify-between group cursor-pointer pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                              <span className="text-sm font-semibold tracking-wide text-slate-900 group-hover:translate-x-1 transition-transform">{item}</span>
                              <ArrowRight className="h-4 w-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                           </li>
                         ))}
                      </ul>
                   </div>
                </div>
             </div>
          </div>
        );

      case 'premium-serif':
      case 'premium-full':
        return (
          <div className={cn(
            "min-h-screen pt-36 pb-20",
            styleId === 'premium-full' ? "bg-[#111] text-[#d4cfc8]" : "bg-white text-slate-900"
          )}>
            <div className="container mx-auto px-4 lg:px-8 text-center mb-24">
               <div className="flex items-center justify-center gap-4 mb-6">
                  <div className={cn("h-px w-8", styleId === 'premium-full' ? "bg-amber-400/30" : "bg-slate-200")} />
                  <span className="font-serif italic text-amber-500 tracking-widest uppercase text-xs">Exclusivity</span>
                  <div className={cn("h-px w-8", styleId === 'premium-full' ? "bg-amber-400/30" : "bg-slate-200")} />
               </div>
               <h1 className={cn(
                 "text-5xl md:text-7xl font-serif tracking-tight leading-[1.08] mb-8",
                 styleId === 'premium-full' ? "text-white" : "text-slate-900"
               )}>
                 A Journey <br /> Less Ordinary
               </h1>
            </div>

            <div className="container mx-auto px-4 lg:px-8">
               <div className="grid lg:grid-cols-12 gap-14 items-center">
                  <div className="lg:col-span-4 space-y-10">
                     <section>
                        <h3 className="font-serif text-2xl italic mb-4">The Pedigree</h3>
                        <p className="text-base leading-relaxed opacity-75">
                          Founded by local specialists and travel connoisseurs, {settings?.siteName} approaches luxury as quiet understanding and unhurried access.
                        </p>
                     </section>
                     <section>
                        <h3 className="font-serif text-2xl italic mb-4">The Stewardship</h3>
                        <p className="text-base leading-relaxed opacity-75">
                          We act as stewards of Balinese culture, ensuring every guest journey creates lasting positive value for the communities we visit.
                        </p>
                     </section>
                  </div>
                  <div className="lg:col-span-8 flex flex-col md:flex-row gap-8">
                     <div className="flex-1 bg-slate-100 aspect-[3/4] rounded-xl overflow-hidden border border-slate-200/30">
                        <img src="https://images.unsplash.com/photo-1537944434965-cf4679d1a598?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" alt="Balinese architecture" />
                     </div>
                     <div className="flex-1 bg-slate-100 aspect-[3/4] rounded-xl overflow-hidden border border-slate-200/30 md:mt-10">
                        <img src="https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700" alt="Tropical coastline" />
                     </div>
                  </div>
               </div>
            </div>
          </div>
        );

      case 'saas-clean':
      case 'saas-dash':
        return (
          <div className="min-h-screen bg-[#fafafa] pt-28 pb-20">
             <div className="container mx-auto px-4 lg:px-8">
                <div className="max-w-3xl mx-auto text-center mb-20">
                   <h1 className="text-4xl md:text-6xl font-bold text-slate-900 tracking-tight mb-6">
                     Built for seamless <span className="text-primary">exploration.</span>
                   </h1>
                   <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                     We manage every detail from route planning to ground transport so you can stay present in the moment.
                   </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                   {[
                     { icon: Users, title: 'Private Coordination', desc: 'Coordinate effortlessly with your travel group.' },
                     { icon: ShieldCheck, title: 'Verified Safety', desc: 'Inspected vehicles and safety protocols on every route.' },
                     { icon: Target, title: 'Precision Timing', desc: 'Pickups, tickets, and transfers synchronized accurately.' },
                     { icon: Zap, title: 'Instant Confirmation', desc: 'Real-time booking confirmation and clear itinerary details.' }
                   ].map((feature, i) => (
                     <div key={i} className="bg-white p-7 rounded-2xl border border-slate-200/80 shadow-sm hover:border-slate-300 transition-all group">
                        <div className="h-11 w-11 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center text-slate-500 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all mb-5">
                           <feature.icon className="h-5 w-5" />
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mb-2">{feature.title}</h4>
                        <p className="text-slate-600 text-sm leading-relaxed">{feature.desc}</p>
                     </div>
                   ))}
                </div>

                <div className="mt-14 bg-slate-950 rounded-2xl p-10 md:p-14 text-white border border-slate-800">
                   <div className="grid md:grid-cols-2 gap-12 items-center">
                      <div>
                         <h3 className="text-3xl font-bold mb-4 tracking-tight">How We Operate</h3>
                         <p className="text-slate-400 leading-relaxed mb-8">
                           We combine trusted local knowledge with clear itinerary management for worry-free travel across Bali.
                         </p>
                         <ul className="space-y-3.5">
                            {['24/7 Priority Guest Support', 'Licensed Local Drivers & Guides', 'Direct Local Community Partners'].map(item => (
                              <li key={item} className="flex items-center gap-3">
                                 <Check className="h-4 w-4 text-primary shrink-0" />
                                 <span className="text-sm font-medium text-slate-200">{item}</span>
                              </li>
                            ))}
                         </ul>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                         <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden">
                            <img src="https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&q=80&w=800" className="w-full h-full object-cover opacity-80" alt="Private tour transport" />
                         </div>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        );

      default:
        return (
          <div className="min-h-screen bg-white">
            <Helmet>
              <title>{pageTitle}</title>
              <meta name="description" content={`Learn more about ${settings?.siteName || 'Bali Adventours'}, our mission to provide authentic Bali experiences and our dedication to sustainable tourism.`} />
            </Helmet>
            {/* Hero */}
            <section className="relative h-[56vh] min-h-[420px] flex items-center justify-center overflow-hidden pt-20">
              <div className="absolute inset-0 z-0">
                <img src={pageData?.heroImage || "https://picsum.photos/seed/bali-about/1920/1080"} className="h-full w-full object-cover" referrerPolicy="no-referrer" alt="Hero background" />
                <div className="absolute inset-0 bg-slate-950/60" />
              </div>
              <div className="relative z-10 container mx-auto px-4 text-center max-w-4xl">
                 <span className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-orange-300 mb-4">
                   {pageData?.pillTitle || "Our Story"}
                 </span>
                 <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight leading-[1.1] whitespace-pre-line">
                   {pageData?.title || "Crafting memories \nbeyond destinations"}
                 </h1>
              </div>
            </section>
      
            {/* Mission & Vision */}
            <section className="container mx-auto px-4 py-20 lg:py-24 max-w-7xl">
              <div className="grid lg:grid-cols-2 gap-16 items-center">
                 <div className="space-y-8">
                    <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight whitespace-pre-line leading-tight">
                      {pageData?.storyTitle || "Experience Bali Like \nA Local Expert"}
                    </h2>
                    <p className="text-lg text-slate-600 leading-relaxed whitespace-pre-line">
                      {pageData?.storyBody || `Founded with a passion for authentic exploration, ${settings?.siteName || 'Smart Bali Tours'} has been at the forefront of sustainable and immersive tourism for over a decade. We don't just sell tours; we curate life-changing experiences that connect you with the soul of Indonesia.`}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-8 pt-6 border-t border-slate-100">
                       <div className="space-y-3">
                          <div className="h-10 w-10 bg-orange-50 rounded-xl flex items-center justify-center text-primary">
                             <Target className="h-5 w-5" />
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm">Our Mission</h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {pageData?.missionText || "To provide world-class travel services while preserving local culture and environment."}
                          </p>
                       </div>
                       <div className="space-y-3">
                          <div className="h-10 w-10 bg-sky-50 rounded-xl flex items-center justify-center text-sky-600">
                             <Globe className="h-5 w-5" />
                          </div>
                          <h4 className="font-bold text-slate-900 text-sm">Our Vision</h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {pageData?.visionText || "Becoming the most trusted gateway for travelers to discover the hidden gems of Indonesia."}
                          </p>
                       </div>
                    </div>
                 </div>
                 <div className="relative">
                    <div className="aspect-[4/5] rounded-2xl overflow-hidden shadow-lg border border-slate-100">
                       <img src={pageData?.featuredImages?.[0] || pageData?.heroImage || "https://picsum.photos/seed/bali-nature/800/1000"} className="h-full w-full object-cover" referrerPolicy="no-referrer" alt="About feature" />
                    </div>
                    <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-xl border border-slate-100 hidden md:block max-w-[260px]">
                       <div className="flex items-center gap-3.5 mb-3">
                          <div className="h-11 w-11 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-lg tabular-nums shrink-0">
                            {pageData?.experienceBadgeNumber || "10+"}
                          </div>
                          <span className="font-bold text-slate-900 text-sm leading-snug whitespace-pre-line">
                            {pageData?.experienceBadgeTitle || "Years of \nExcellence"}
                          </span>
                       </div>
                       <p className="text-xs text-slate-500 leading-relaxed">
                         {pageData?.experienceBadgeDesc || "Serving over 50,000 satisfied travelers from 80+ countries worldwide."}
                       </p>
                    </div>
                 </div>
              </div>
            </section>
      
            {/* Values */}
            <section className="bg-slate-50/70 border-t border-slate-100 py-20 lg:py-24">
              <div className="container mx-auto px-4 max-w-7xl">
                 <div className="text-center max-w-2xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-3">
                      {pageData?.coreValuesTitle || "Our Core Values"}
                    </h2>
                    <p className="text-slate-600">
                      {pageData?.coreValuesSubtitle || "The principles that guide every decision we make and every tour we create."}
                    </p>
                 </div>
                 
                 <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {(pageData?.coreValues && pageData.coreValues.length > 0 ? pageData.coreValues : [
                      { title: 'People First', desc: 'Our guests and our local community are the heart of our business.', color: 'blue' },
                      { title: 'Safety Always', desc: 'Uncompromising standards of safety and professional guidance.', color: 'emerald' },
                      { title: 'Authenticity', desc: 'Real experiences, real people, and real connections.', color: 'orange' },
                      { title: 'Quality Service', desc: 'Continuous improvement in every touchpoint of our journey.', color: 'purple' }
                    ]).map((val, i) => {
                      const icons = [Users, ShieldCheck, Heart, Award];
                      const IconComp = icons[i % icons.length];
                      const colors = ['blue', 'emerald', 'orange', 'purple'];
                      const c = val.color || colors[i % colors.length];
                      const toneClasses = VALUE_ICON_TONES[c] || VALUE_ICON_TONES.orange;
                      return (
                        <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:border-slate-300 transition-all text-center">
                           <div className={cn("h-12 w-12 flex items-center justify-center rounded-xl mx-auto mb-6", toneClasses)}>
                              <IconComp className="h-6 w-6" />
                           </div>
                           <h3 className="text-lg font-bold text-slate-900 mb-2">{val.title}</h3>
                           <p className="text-sm text-slate-600 leading-relaxed">{val.desc}</p>
                        </div>
                      );
                    })}
                 </div>
              </div>
            </section>
          </div>
        );
    }
  };

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={`Learn more about ${settings?.siteName || 'Bali Adventours'}, our mission to provide authentic Bali experiences and our dedication to sustainable tourism.`} />
      </Helmet>
      {renderContent()}
    </>
  );
}
