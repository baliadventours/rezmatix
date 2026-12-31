import { Mail, Phone, MapPin, Send, MessageSquare, Globe, LayoutGrid, Zap } from 'lucide-react';
import { useSettings } from '../lib/SettingsContext';
import { Helmet } from 'react-helmet-async';
import { formatPageTitle } from '../lib/seoUtils';
import { cn } from '../lib/utils';
import { useDynamicPage } from '../hooks/useDynamicPage';
import DynamicPageLayout from '../components/DynamicPageLayout';

export default function Contact() {
  const { settings } = useSettings();
  const { pageData } = useDynamicPage('contact');
  const pageTitle = formatPageTitle('Contact Us', settings?.siteName || 'Bali Adventours', settings?.pageTitleFormat);
  
  if (pageData && pageData.content) {
    return (
      <DynamicPageLayout
        fallbackTitle="Contact Us"
        {...pageData}
      />
    );
  }
  
  const themeMode = settings?.themeMode || 'default';
  const styleId = themeMode === 'custom' ? settings?.sectionStyles?.contactPage : 'default';

  const CONTACT_ICON_TONES: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700',
    blue: 'bg-sky-50 text-sky-700',
    orange: 'bg-orange-50 text-primary',
  };

  const renderContent = () => {
    switch (styleId) {
      case 'airbnb-classic':
      case 'airbnb-fluid':
        return (
          <div className="min-h-screen bg-white">
            <div className="container mx-auto px-4 lg:px-8 py-28 max-w-6xl">
              <h1 className="text-4xl md:text-5xl font-bold text-slate-900 tracking-tight mb-4">Contact Us</h1>
              <p className="text-lg text-slate-600 mb-12 max-w-2xl">We are here to help with your booking, answer questions, and help plan a smooth stay in Bali.</p>
              <div className="grid md:grid-cols-2 gap-14">
                <div className="space-y-8">
                  <div className="border-b border-slate-200 pb-8">
                    <h3 className="text-lg font-bold text-slate-900 mb-2">Customer Support</h3>
                    <p className="text-slate-600 mb-5">Our team is available daily to assist you via WhatsApp or Email.</p>
                    <a href={`https://wa.me/${settings?.whatsappNumber?.replace(/\D/g, '')}`} className="inline-block px-5 py-2.5 border border-slate-900 text-slate-900 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors">Chat with us</a>
                  </div>
                  <div className="border-b border-slate-200 pb-8">
                    <h3 className="text-lg font-bold text-slate-900 mb-2">Office Address</h3>
                    <p className="text-slate-600">{settings?.officeAddress || 'Jl. Raya Ubud, Gianyar'}</p>
                    <p className="text-slate-500 mt-1">Bali, Indonesia</p>
                  </div>
                </div>
                <div className={cn(
                  "p-8 rounded-2xl border",
                  styleId === 'airbnb-fluid' ? "bg-white border-slate-200 shadow-lg" : "bg-slate-50 border-slate-200/80"
                )}>
                  <h3 className="text-xl font-bold text-slate-900 mb-6">Send a message</h3>
                  <div className="space-y-4">
                    <input aria-label="Full Name" placeholder="Full Name" className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
                    <input aria-label="Email Address" type="email" placeholder="Email Address" className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
                    <textarea aria-label="Message" placeholder="How can we help?" rows={4} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10" />
                    <button type="button" className="w-full py-3.5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-95 transition-all">Send Message</button>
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
             "min-h-screen pt-32 pb-24 transition-colors duration-300",
             styleId === 'modern-dark' ? "bg-slate-950 text-white" : "bg-[#fafafa] text-slate-900"
          )}>
            <div className="max-w-5xl mx-auto px-4">
              <div className="text-center mb-16">
                 <h1 className="text-4xl sm:text-6xl font-bold tracking-tight mb-4 leading-tight">Get in Touch</h1>
                 <p className={cn(
                   "leading-relaxed max-w-md mx-auto text-base",
                   styleId === 'modern-dark' ? "text-slate-400" : "text-slate-600"
                 )}>Reach out to our dedicated local travel specialists for itinerary advice or booking assistance.</p>
              </div>
              <div className="grid md:grid-cols-3 gap-6 mb-10">
                 {[
                   { icon: MessageSquare, label: 'Direct Chat', val: 'WhatsApp & Concierge' },
                   { icon: Mail, label: 'Email', val: settings?.supportEmail || 'support@tripbone.com' },
                   { icon: Phone, label: 'Phone', val: settings?.supportPhone || '+62 812 3456 7890' }
                 ].map((item, i) => (
                    <div key={i} className={cn(
                      "p-7 rounded-2xl border transition-all text-center",
                      styleId === 'modern-dark' ? "bg-white/5 border-white/10" : "bg-white border-slate-200/80 shadow-sm"
                    )}>
                       <item.icon className="h-5 w-5 text-primary mx-auto mb-3.5" />
                       <h4 className="font-semibold text-xs uppercase tracking-wider mb-1 text-slate-400">{item.label}</h4>
                       <p className="font-medium text-sm truncate">{item.val}</p>
                    </div>
                 ))}
              </div>
              <div className={cn(
                "rounded-2xl p-8 md:p-12 border transition-all",
                styleId === 'modern-dark' ? "bg-white text-slate-900 border-slate-200 shadow-xl" : "bg-slate-950 text-white border-slate-800 shadow-xl"
              )}>
                 <h3 className="text-2xl font-bold mb-6 tracking-tight">Direct Inquiry</h3>
                 <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                       <input aria-label="Full Name" placeholder="Full Name" className={cn(
                         "w-full border rounded-xl p-4 text-sm focus:outline-none focus:border-primary transition-colors",
                         styleId === 'modern-dark' ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-white/5 border-white/15 text-white placeholder:text-slate-400"
                       )} />
                       <input aria-label="Email Address" type="email" placeholder="Email Address" className={cn(
                         "w-full border rounded-xl p-4 text-sm focus:outline-none focus:border-primary transition-colors",
                         styleId === 'modern-dark' ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-white/5 border-white/15 text-white placeholder:text-slate-400"
                       )} />
                    </div>
                    <textarea aria-label="Message" placeholder="Tell us about your plans" rows={5} className={cn(
                      "w-full border rounded-xl p-4 text-sm focus:outline-none focus:border-primary transition-colors h-full",
                      styleId === 'modern-dark' ? "bg-slate-50 border-slate-200 text-slate-900" : "bg-white/5 border-white/15 text-white placeholder:text-slate-400"
                    )} />
                 </div>
                 <button type="button" className={cn(
                   "mt-6 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all hover:opacity-95",
                   styleId === 'modern-dark' ? "bg-slate-950 text-white" : "bg-primary text-white"
                 )}>Send Inquiry</button>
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
                   <span className="font-mono text-xs uppercase tracking-[0.24em] text-slate-400 mb-6">Contact · Desk</span>
                   <h1 className="text-5xl md:text-7xl font-bold text-slate-900 tracking-tight leading-[1.05] mb-10">
                     Guest <br /> Concierge
                   </h1>
                   <div className="max-w-md space-y-10">
                      <div className="grid grid-cols-2 gap-8">
                         <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider mb-3 text-slate-400">Direct</h4>
                            <p className="text-sm font-medium text-slate-900 underline underline-offset-4 mb-2 break-all">{settings?.supportEmail || 'support@tripbone.com'}</p>
                            <p className="text-sm font-medium text-slate-900 underline underline-offset-4 tabular-nums">{settings?.supportPhone || '+62 812 3456 7890'}</p>
                         </div>
                         <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider mb-3 text-slate-400">Location</h4>
                            <p className="text-sm font-medium text-slate-900 leading-relaxed">{settings?.officeAddress || 'Jl. Raya Ubud, Gianyar'}</p>
                         </div>
                      </div>
                      <div className="flex gap-4 items-center pt-6">
                         <div className="h-px bg-slate-900 flex-1" />
                         <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">Bali, Indonesia</span>
                      </div>
                   </div>
                </div>
                <div className="bg-slate-50 p-10 lg:p-20 flex flex-col justify-center">
                   <div className="max-w-md w-full space-y-6">
                      <h3 className="font-semibold text-xs uppercase tracking-[0.16em] text-slate-500 mb-8">Send a Message</h3>
                      <input aria-label="Subject" placeholder="Subject" className="w-full bg-transparent border-b border-slate-300 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" />
                      <input aria-label="Email Address" type="email" placeholder="Email address" className="w-full bg-transparent border-b border-slate-300 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" />
                      <textarea aria-label="Message" placeholder="Your message" rows={4} className="w-full bg-transparent border-b border-slate-300 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900" />
                      <button type="button" className="pt-6 flex items-center gap-4 group">
                         <span className="h-px w-10 bg-slate-900 transition-all group-hover:w-16" />
                         <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-900">Send Message</span>
                      </button>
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
            <div className="container mx-auto px-4 lg:px-8 text-center mb-20">
               <div className="flex items-center justify-center gap-4 mb-6">
                  <div className={cn("h-px w-8", styleId === 'premium-full' ? "bg-amber-400/30" : "bg-slate-200")} />
                  <span className="font-serif italic text-amber-500 tracking-widest uppercase text-xs">Assistance</span>
                  <div className={cn("h-px w-8", styleId === 'premium-full' ? "bg-amber-400/30" : "bg-slate-200")} />
               </div>
               <h1 className={cn(
                 "text-5xl md:text-7xl font-serif tracking-tight leading-[1.08] mb-8",
                 styleId === 'premium-full' ? "text-white" : "text-slate-900"
               )}>
                 A Personal <br /> Dialogue
               </h1>
            </div>

            <div className="container mx-auto px-4 lg:px-8">
               <div className="max-w-4xl mx-auto">
                  <div className="grid md:grid-cols-2 gap-16">
                     <div className="space-y-10">
                        <section>
                           <h3 className="font-serif text-2xl italic mb-4">Private Desk</h3>
                           <p className="text-base leading-relaxed opacity-75 mb-4">
                             For bespoke itinerary design or private group arrangements, reach our dedicated concierge desk directly.
                           </p>
                           <p className="text-lg font-serif italic text-amber-500">{settings?.supportEmail || 'concierge@tripbone.com'}</p>
                        </section>
                        <section>
                           <h3 className="font-serif text-2xl italic mb-4">Headquarters</h3>
                           <p className="text-base leading-relaxed opacity-75">
                             {settings?.officeAddress || 'Jl. Raya Ubud'}<br />
                             Ubud, Gianyar · Bali
                           </p>
                        </section>
                     </div>
                     <div className="space-y-6">
                        <div className="space-y-2">
                           <label htmlFor="premium-contact-name" className="text-xs font-semibold uppercase tracking-[0.14em] opacity-60 block">Full Name</label>
                           <input id="premium-contact-name" className="w-full bg-transparent border-b border-slate-300/40 py-2.5 text-sm focus:outline-none focus:border-amber-500 font-serif" />
                        </div>
                        <div className="space-y-2">
                           <label htmlFor="premium-contact-email" className="text-xs font-semibold uppercase tracking-[0.14em] opacity-60 block">Email Address</label>
                           <input id="premium-contact-email" type="email" className="w-full bg-transparent border-b border-slate-300/40 py-2.5 text-sm focus:outline-none focus:border-amber-500 font-serif" />
                        </div>
                        <div className="space-y-2">
                           <label htmlFor="premium-contact-msg" className="text-xs font-semibold uppercase tracking-[0.14em] opacity-60 block">Message</label>
                           <textarea id="premium-contact-msg" rows={4} className="w-full bg-transparent border-b border-slate-300/40 py-2.5 text-sm focus:outline-none focus:border-amber-500 font-serif" />
                        </div>
                        <button type="button" className="text-xs font-semibold uppercase tracking-[0.2em] border-b border-amber-500 pb-2 text-amber-500 hover:opacity-80 transition-opacity">Request Contact</button>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        );

      case 'saas-clean':
      case 'saas-dash':
        return (
          <div className="min-h-screen bg-[#fafafa] pt-28 pb-20 text-slate-900">
             <div className="container mx-auto px-4 lg:px-8">
                <div className="max-w-3xl mx-auto text-center mb-16">
                   <h1 className="text-4xl md:text-6xl font-bold text-slate-900 tracking-tight mb-5">
                     Guest <span className="text-primary">Support.</span>
                   </h1>
                   <p className="text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                     Our local hospitality desk handles schedule updates, custom transfers, and group requests promptly.
                   </p>
                </div>

                <div className="grid lg:grid-cols-12 gap-8 items-stretch">
                   <div className="lg:col-span-4 space-y-4">
                      {[
                        { title: 'Multilingual Desk', desc: 'Daily assistance in English and Indonesian.', icon: Globe },
                        { title: 'Clear Itineraries', desc: 'Confirm pickup windows, routes, and inclusions.', icon: LayoutGrid },
                        { title: 'Rapid Response', desc: 'Prompt WhatsApp and email updates before your trip.', icon: Zap }
                      ].map((card, i) => (
                        <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:border-slate-300 transition-all">
                           <card.icon className="h-5 w-5 text-primary mb-3" />
                           <h4 className="font-bold text-sm text-slate-900 mb-1.5">{card.title}</h4>
                           <p className="text-slate-600 text-sm leading-relaxed">{card.desc}</p>
                        </div>
                      ))}
                   </div>
                   <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 md:p-10">
                      <div className="flex items-center justify-between mb-8 pb-5 border-b border-slate-100">
                         <h3 className="text-xl font-bold text-slate-900 tracking-tight">Send a Request</h3>
                         <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">Online Desk</span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-6 mb-6">
                         <div className="space-y-2">
                            <label htmlFor="saas-contact-name" className="text-xs font-semibold text-slate-600 block">Name</label>
                            <input id="saas-contact-name" placeholder="Full Name" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
                         </div>
                         <div className="space-y-2">
                            <label htmlFor="saas-contact-email" className="text-xs font-semibold text-slate-600 block">Email</label>
                            <input id="saas-contact-email" type="email" placeholder="you@example.com" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
                         </div>
                      </div>
                      <div className="space-y-2 mb-6">
                         <label htmlFor="saas-contact-topic" className="text-xs font-semibold text-slate-600 block">Topic</label>
                         <select id="saas-contact-topic" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15">
                            <option>Booking Modification</option>
                            <option>Payment Assistance</option>
                            <option>Custom Private Tour</option>
                            <option>General Question</option>
                         </select>
                      </div>
                      <button type="button" className="w-full py-3.5 bg-slate-950 text-white rounded-xl font-semibold text-sm hover:bg-primary transition-colors">Submit Support Request</button>
                   </div>
                </div>
             </div>
          </div>
        );

      default:
        return (
          <div className="min-h-screen bg-white">
            {/* Hero */}
            <section className="bg-slate-950 pt-36 pb-20 px-4 text-center border-b border-slate-900">
              <div className="max-w-3xl mx-auto">
                <span className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-orange-300 mb-4">
                  Concierge & Support
                </span>
                <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-4">
                  {pageData?.title || "Get in Touch"}
                </h1>
                <p className="text-slate-300 max-w-xl mx-auto text-base md:text-lg leading-relaxed">
                  {pageData?.subtitle || "We are here to help you plan your itinerary, arrange pickups, and answer any booking questions."}
                </p>
              </div>
            </section>
      
            <section className="container mx-auto px-4 py-20 max-w-7xl">
              <div className="grid lg:grid-cols-3 gap-10">
                {/* Contact Info Cards */}
                <div className="lg:col-span-1 space-y-5">
                  {[
                    { icon: Phone, title: 'Call Us', detail: pageData?.phone || settings?.supportPhone || '+62 123 456 789', desc: 'Mon–Sun, 8am–8pm WITA', color: 'emerald' },
                    { icon: Mail, title: 'Email Us', detail: pageData?.email || settings?.supportEmail || 'info@gorillaatvadventure.com', desc: 'Typical reply within 24 hours', color: 'blue' },
                    { icon: MapPin, title: 'Visit Us', detail: pageData?.address || settings?.officeAddress || 'Jl. Raya Ubud, Gianyar', desc: 'Bali, Indonesia 80571', color: 'orange' }
                  ].map((item, i) => {
                    const tone = CONTACT_ICON_TONES[item.color] || CONTACT_ICON_TONES.orange;
                    return (
                      <div key={i} className="bg-slate-50/80 border border-slate-200/80 p-7 rounded-2xl transition-all hover:border-slate-300">
                        <div className={cn("h-11 w-11 rounded-xl flex items-center justify-center mb-5", tone)}>
                          <item.icon className="h-5 w-5" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-1">{item.title}</h3>
                        <p className="text-base font-semibold text-slate-900 mb-1 break-words">{item.detail}</p>
                        <p className="text-xs text-slate-500 font-medium">{item.desc}</p>
                      </div>
                    );
                  })}
                </div>
      
                {/* Contact Form */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-8 md:p-12 shadow-sm">
                   <div>
                      <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight mb-2">Send us a Message</h2>
                      <p className="text-sm text-slate-500 mb-8">Share your preferred travel dates, pickup area, or questions below.</p>
                      <form className="space-y-5">
                         <div className="grid md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                               <label htmlFor="contact-full-name" className="text-xs font-semibold text-slate-600 block">Full Name</label>
                               <input id="contact-full-name" placeholder="John Doe" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 transition-all" />
                            </div>
                            <div className="space-y-1.5">
                               <label htmlFor="contact-email" className="text-xs font-semibold text-slate-600 block">Email Address</label>
                               <input id="contact-email" type="email" placeholder="john@example.com" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 transition-all" />
                            </div>
                         </div>
                         <div className="space-y-1.5">
                            <label htmlFor="contact-subject" className="text-xs font-semibold text-slate-600 block">Subject</label>
                            <input id="contact-subject" placeholder="What are you interested in?" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 transition-all" />
                         </div>
                         <div className="space-y-1.5">
                            <label htmlFor="contact-message" className="text-xs font-semibold text-slate-600 block">Your Message</label>
                            <textarea id="contact-message" rows={5} placeholder="Tell us about your travel plans..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 transition-all" />
                         </div>
                         <button type="button" className="bg-primary text-white px-7 py-3.5 rounded-xl font-semibold text-sm hover:brightness-95 transition-all inline-flex items-center gap-2.5">
                            Send Message <Send className="h-4 w-4" />
                         </button>
                      </form>
                   </div>
                </div>
              </div>
            </section>
      
            {/* Map Section */}
            <section className="bg-slate-100 h-[420px] w-full mt-8 relative flex items-center justify-center overflow-hidden border-t border-slate-200">
               {pageData?.mapsEmbed ? (
                 <iframe 
                   src={pageData.mapsEmbed} 
                   className="w-full h-full border-0" 
                   allowFullScreen 
                   loading="lazy" 
                   referrerPolicy="no-referrer-when-downgrade" 
                   title="Google Maps Location"
                 />
               ) : (
                 <div className="text-center px-4">
                    <MapPin className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                    <h4 className="text-slate-500 font-medium text-sm">Google Map link can be configured in Website Builder</h4>
                 </div>
               )}
            </section>
          </div>
        );
    }
  };

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={`Get in touch with the team at ${settings?.siteName || 'Bali Adventours'}. We are here to help you plan your perfect Bali adventure tour.`} />
      </Helmet>
      {renderContent()}
    </>
  );
}
