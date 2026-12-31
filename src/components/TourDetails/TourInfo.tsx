import { useState } from 'react';
import { Check, X, MapPin, Clock, Globe, HelpCircle, MessageSquare, Info, ShieldCheck, Calendar, Bed, Hotel, UserCheck, ChevronDown, ChevronUp, Layers, Compass, Navigation, Car, ExternalLink } from 'lucide-react';
import { Tour } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { useSettings } from '../../lib/SettingsContext';
import SmartImage from '../SmartImage';
import FormattedPrice from '../FormattedPrice';

interface TourInfoProps {
  tour: Tour;
}

export default function TourInfo({ tour }: TourInfoProps) {
  const { settings } = useSettings();
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 0: true });
  const [activeDayFilter, setActiveDayFilter] = useState<number | 'all'>('all');
  const [expandedPackages, setExpandedPackages] = useState<Record<number, boolean>>({});

  const toggleDay = (index: number) => {
    setExpandedDays(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const expandAllDays = () => {
    const items = tour.tourDurationType === 'multi_day'
      ? (tour.multiDayItinerary || [])
      : (tour.itinerary || []);
    const allExpanded: Record<number, boolean> = {};
    items.forEach((_, idx) => {
      allExpanded[idx] = true;
    });
    setExpandedDays(allExpanded);
  };

  const collapseAllDays = () => {
    setExpandedDays({});
  };

  const togglePackage = (idx: number) => {
    setExpandedPackages(prev => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const expandAllPackages = () => {
    if (!tour.packages) return;
    const allExp: Record<number, boolean> = {};
    tour.packages.forEach((_, idx) => {
      allExp[idx] = true;
    });
    setExpandedPackages(allExp);
  };

  const collapseAllPackages = () => {
    const allCol: Record<number, boolean> = {};
    tour.packages?.forEach((_, idx) => {
      allCol[idx] = false;
    });
    setExpandedPackages(allCol);
  };

  const handleWhatsAppContact = () => {
    if (!settings?.whatsappNumber) return;
    
    // Remove non-numeric characters from the phone number for the wa.me link
    const cleanNumber = settings.whatsappNumber.replace(/\D/g, '');
    const message = encodeURIComponent(`Hi! I'm interested in the "${tour.title}" tour. Can you help me with some questions?`);
    window.open(`https://wa.me/${cleanNumber}?text=${message}`, '_blank');
  };
  const sections = [
    { id: 'overview', title: 'Tour Overview', content: tour.description },
    { id: 'highlights', title: 'Tour Highlights', items: tour.highlights },
    { id: 'inclusion', title: 'Inclusion & Exclusion', inclusions: tour.inclusions, exclusions: tour.exclusions },
    { id: 'itinerary', title: 'Tour Itinerary', itinerary: tour.itinerary },
    { id: 'info', title: 'Important Information', content: tour.importantInfo },
    { id: 'languages', title: 'Languages', items: tour.languages },
    { id: 'faq', title: 'FAQ', faqs: tour.faqs },
  ];

  return (
    <div className="space-y-12">
      {/* Overview */}
      <section id="overview" className="scroll-mt-[116px]">
        <h2 className="mb-4 text-xl font-semibold tracking-tight text-slate-900">Overview</h2>
        <p className="text-[15px] leading-relaxed text-slate-600 whitespace-pre-wrap">{tour.description}</p>
      </section>

      {/* Highlights */}
      <section id="highlights" className="scroll-mt-[116px] pt-8 border-t border-slate-100">
        <h2 className="mb-4 text-xl font-semibold tracking-tight text-slate-900">Highlights</h2>
        <ul className="grid gap-y-3 gap-x-8 sm:grid-cols-2">
          {(tour.highlights || []).filter(line => line.trim() !== '').map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <Check className="h-4 w-4 shrink-0 text-emerald-600 mt-1" />
              <span className="text-sm text-slate-700 leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Tour Packages & Options */}
      {tour.packages && tour.packages.length > 0 && (
        <section id="packages" className="scroll-mt-[116px] pt-8 border-t border-slate-100 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Packages & options</h2>
              <p className="text-sm text-slate-500 mt-1">
                {tour.packages.length} {tour.packages.length === 1 ? 'option' : 'options'} available for your group
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={expandAllPackages}
                className="text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={collapseAllPackages}
                className="text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
              >
                Collapse all
              </button>
            </div>
          </div>

          <div className="grid gap-3">
            {tour.packages.map((pkg, idx) => {
              const hasTiers = pkg.tiers && pkg.tiers.length > 0;
              const validTierPrices = hasTiers
                ? pkg.tiers.map(t => Number(t.adultPrice)).filter(n => !isNaN(n) && n > 0)
                : [];
              const startingRate = validTierPrices.length > 0
                ? Math.min(...validTierPrices)
                : (Number((pkg as any).price || (pkg as any).adultPrice || tour.discountPrice || tour.regularPrice) || 0);
              const pkgInclusions = (pkg.inclusions || []).filter(item => item && item.trim() !== '');
              const pkgExclusions = (pkg.exclusions || []).filter(item => item && item.trim() !== '');
              const packageDesc = pkg.description || pkg.details;
              const isExpanded = !!expandedPackages[idx];
              const rawMp = (pkg.meetingPoint || '').trim();
              const mpUrlMatch = rawMp.match(/(https?:\/\/[^\s]+)/);
              const mpUrl = mpUrlMatch ? mpUrlMatch[0].trim() : '';
              const mpTitle = rawMp.replace(/(https?:\/\/[^\s]+)/g, '').replace(/^[\s\-,.:;]+|[\s\-,.:;]+$/g, '').trim();
              const isPlaceholderMp = /^your\s+hotel$/i.test(mpTitle) && !mpUrl;
              const hasValidMeetingPoint = Boolean(!isPlaceholderMp && (mpTitle || mpUrl));
              const effectiveMpUrl = mpUrl || (mpTitle ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mpTitle)}` : '');
              const cleanPickupAreas = (pkg.pickupAreas || '').trim();
              const hasValidPickup = Boolean(cleanPickupAreas);

              return (
                <div 
                  key={idx}
                  className="rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition-colors overflow-hidden group text-left"
                >
                  {/* Compact Header Row */}
                  <button
                    type="button"
                    onClick={() => togglePackage(idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-6 w-6 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <h3 className="text-sm sm:text-[15px] font-semibold text-slate-900 tracking-tight truncate">
                        {pkg.name || `Package Option ${idx + 1}`}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {startingRate > 0 && (
                        <div className="text-right flex items-baseline gap-1.5">
                          <span className="text-xs text-slate-400">From</span>
                          <span className="text-base font-semibold text-slate-900 tabular-nums">
                            <FormattedPrice amount={startingRate} />
                          </span>
                        </div>
                      )}
                      <div className="h-7 w-7 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-500">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Collapsible Details Content */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 space-y-4 border-t border-gray-100 bg-gray-50/30 animate-fade-in">
                      {(hasValidMeetingPoint || hasValidPickup) && (
                        <div className="bg-white rounded-xl p-3.5 border border-gray-200/80 space-y-2.5 text-xs">
                          {hasValidMeetingPoint && (
                            <div className="flex items-start gap-2.5">
                              <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <div className="text-gray-700 leading-relaxed">
                                <span className="font-bold text-gray-900">Meeting point: </span>
                                <a
                                  href={effectiveMpUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                                >
                                  <span>{mpTitle || 'View on Google Maps'}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              </div>
                            </div>
                          )}
                          {hasValidPickup && (
                            <div className="flex items-start gap-2.5">
                              <Car className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                              <div className="text-gray-700 leading-relaxed space-y-1">
                                <div>
                                  <span className="font-bold text-gray-900">Pick up: </span>
                                  <span className="font-semibold text-gray-800">{cleanPickupAreas}</span>
                                </div>
                                <p className="text-[11px] text-gray-500 font-medium">
                                  Please provide your hotel name or villa pickup address during checkout so our driver can coordinate your transfer.
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Multi-line / Paragraph Package Description */}
                      {packageDesc && (
                        <div className="bg-white rounded-xl p-3.5 border border-gray-100">
                          <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line font-medium">
                            {packageDesc}
                          </p>
                        </div>
                      )}

                      {/* Group Pricing Tiers Table/Badges if applicable */}
                      {hasTiers && pkg.tiers.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 block">
                            Package Rates
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                            {pkg.tiers.map((tier, tIdx) => (
                              <div key={tIdx} className="bg-white p-2.5 rounded-xl border border-gray-100 text-xs">
                                <div className="text-gray-500 font-semibold text-[11px]">
                                  {tier.maxParticipants >= 99
                                    ? `${tier.minParticipants}+ pax`
                                    : tier.minParticipants === tier.maxParticipants
                                      ? `${tier.minParticipants} pax`
                                      : `${tier.minParticipants}–${tier.maxParticipants} pax`}
                                </div>
                                <div className="font-bold text-gray-900 mt-0.5">
                                  <FormattedPrice amount={tier.adultPrice} />
                                  <span className="text-[10px] text-gray-400 font-normal"> / pax</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Specific Inclusions / Exclusions for this package */}
                      {(pkgInclusions.length > 0 || pkgExclusions.length > 0) && (
                        <div className="grid sm:grid-cols-2 gap-3 pt-1 text-xs">
                          {pkgInclusions.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-green-700">Package Inclusions:</span>
                              <ul className="space-y-1">
                                {pkgInclusions.map((inc, iIdx) => (
                                  <li key={iIdx} className="flex items-start gap-1.5 text-gray-600">
                                    <Check className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />
                                    <span>{inc}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {pkgExclusions.length > 0 && (
                            <div className="space-y-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Not Included:</span>
                              <ul className="space-y-1">
                                {pkgExclusions.map((exc, eIdx) => (
                                  <li key={eIdx} className="flex items-start gap-1.5 text-gray-600">
                                    <X className="h-3.5 w-3.5 text-rose-500 shrink-0 mt-0.5" />
                                    <span>{exc}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Booking shortcut */}
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const bookingForm = document.getElementById('package') || document.getElementById('tour-booking-form');
                            if (bookingForm) {
                              bookingForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-orange-50 hover:bg-primary hover:text-white text-primary text-xs font-bold transition-all border border-orange-200/80 cursor-pointer"
                        >
                          Book with this package &rarr;
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Inclusion & Exclusion */}
      <section id="inclusion" className="scroll-mt-[116px] pt-8 border-t border-slate-100">
        <h2 className="mb-5 text-xl font-semibold tracking-tight text-slate-900">What&apos;s included</h2>
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Included</h3>
            <ul className="space-y-2.5">
              {(tour.inclusions || []).filter(line => line.trim() !== '').map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-600 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Not included</h3>
            <ul className="space-y-2.5">
              {(tour.exclusions || []).filter(line => line.trim() !== '').map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <X className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-600 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Itinerary */}
      <section id="itinerary" className="scroll-mt-[116px] pt-8 border-t border-slate-100 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Itinerary</h2>
            <p className="text-sm text-slate-500 mt-1">
              {tour.tourDurationType === 'multi_day' 
                ? `${tour.multiDayItinerary?.length || 0}-day schedule and stops` 
                : 'Planned stops and experience timeline'}
            </p>
          </div>

          {((tour.tourDurationType === 'multi_day' && (tour.multiDayItinerary?.length || 0) > 0) ||
            (tour.tourDurationType !== 'multi_day' && (tour.itinerary?.length || 0) > 0)) && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={expandAllDays}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs rounded-lg transition-colors border border-slate-200 cursor-pointer"
              >
                Expand all
              </button>
              <button
                type="button"
                onClick={collapseAllDays}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-600 font-medium text-xs rounded-lg transition-colors border border-slate-200 cursor-pointer"
              >
                Collapse all
              </button>
            </div>
          )}
        </div>

        {/* Day Quick Navigation Filter for Multi-day */}
        {tour.tourDurationType === 'multi_day' && tour.multiDayItinerary && tour.multiDayItinerary.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveDayFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors whitespace-nowrap cursor-pointer border ${
                activeDayFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All days ({tour.multiDayItinerary.length})
            </button>
            {tour.multiDayItinerary.map((day, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setActiveDayFilter(idx);
                  setExpandedDays(prev => ({ ...prev, [idx]: true }));
                }}
                className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors whitespace-nowrap cursor-pointer border ${
                  activeDayFilter === idx
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Day {day.dayNumber || idx + 1}: {(day.title || '').split(' ')[0]}
              </button>
            ))}
          </div>
        )}

        {tour.tourDurationType === 'multi_day' && tour.multiDayItinerary && tour.multiDayItinerary.length > 0 ? (
          <div className="space-y-4">
            {tour.multiDayItinerary.map((day, dIdx) => {
              if (activeDayFilter !== 'all' && activeDayFilter !== dIdx) return null;
              const isExpanded = Boolean(expandedDays[dIdx]);

              return (
                <div 
                  key={dIdx} 
                  className="border border-slate-200/80 rounded-2xl bg-white overflow-hidden transition-colors hover:border-slate-300"
                >
                  {/* Day Header Bar */}
                  <button
                    type="button"
                    onClick={() => toggleDay(dIdx)}
                    className="w-full text-left p-5 bg-white flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="px-2.5 py-1 bg-slate-900 text-white font-semibold rounded-lg text-xs tabular-nums shrink-0">
                        Day {day.dayNumber || dIdx + 1}
                      </span>
                      <div>
                        <h3 className="text-base md:text-lg font-semibold text-slate-900 leading-snug">{day.title}</h3>
                        <span className="text-xs text-slate-500">
                          {day.itineraryItems?.length || 0} scheduled activities
                        </span>
                      </div>
                    </div>

                    <div className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-500 shrink-0">
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </button>

                  {/* Day Content Body */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-5 pb-6 md:px-6 md:pb-6 space-y-5 border-t border-slate-100"
                      >
                        {day.description && (
                          <div className="pt-4">
                            <p className="text-sm text-slate-600 leading-relaxed">
                              {day.description}
                            </p>
                          </div>
                        )}

                        {/* Day Schedule Items */}
                        <div className="space-y-4 pt-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Schedule
                          </h4>
                          <div className="space-y-0 relative">
                            {(day.itineraryItems || []).map((item, itemIdx) => (
                              <div key={itemIdx} className="relative pl-7 space-y-2.5 group pb-6 last:pb-1">
                                {/* Vertical Line */}
                                {itemIdx !== (day.itineraryItems || []).length - 1 && (
                                  <div className="absolute left-[7px] top-4 bottom-0 w-px bg-slate-200 z-0" />
                                )}
                                {/* Timeline Dot */}
                                <div className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full bg-white border-2 border-slate-400 z-10" />
                                
                                <div className="flex flex-wrap items-baseline gap-2.5">
                                  {item.time && (
                                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                                      {item.time}
                                    </span>
                                  )}
                                  <h5 className="font-semibold text-slate-900 text-sm sm:text-base">{item.title}</h5>
                                </div>

                                {item.image && (
                                  <div className="max-w-lg aspect-video rounded-xl overflow-hidden bg-slate-50 border border-slate-200/70">
                                    <SmartImage src={item.image} alt={item.title} aspectRatio="auto" />
                                  </div>
                                )}

                                {item.description && (
                                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                                    {item.description}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3 pl-1">
            {(tour.itinerary || []).map((item, idx) => {
              const isExpanded = Boolean(expandedDays[idx]);
              const itemImage = item.image || (typeof item.pickup === 'object' ? (item.pickup as any)?.image : '');
              const pickupText = typeof item.pickup === 'object' ? (item.pickup as any)?.description : item.pickup;

              return (
                <div key={idx} className="relative group">
                  {idx !== (tour.itinerary || []).length - 1 && (
                    <div className="absolute left-[15px] top-9 bottom-[-12px] w-px bg-slate-200" />
                  )}
                  <div className="flex gap-4">
                    <div className="relative z-10 pt-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-slate-300 font-semibold text-slate-800 text-xs tabular-nums ring-4 ring-white">
                        {idx + 1}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200/80 hover:border-slate-300 transition-colors overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className="w-full p-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
                          <h3 className="text-sm md:text-[15px] font-semibold text-slate-900 leading-snug">
                            {item.title || `Stop ${idx + 1}`}
                          </h3>
                          {pickupText && (
                            <div className="flex items-center gap-1 text-slate-500 text-xs shrink-0">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate max-w-[220px]">{pickupText}</span>
                            </div>
                          )}
                        </div>
                        <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (itemImage || item.description) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="px-4 pb-4 pt-3 space-y-3 border-t border-slate-100 bg-slate-50/40"
                          >
                            {itemImage && (
                              <div className="w-full max-w-lg aspect-video bg-slate-50 overflow-hidden rounded-xl border border-slate-200/70">
                                <SmartImage 
                                  src={itemImage} 
                                  alt={item.title} 
                                  aspectRatio="auto"
                                />
                              </div>
                            )}
                            {item.description && (
                              <p className="text-sm leading-relaxed text-slate-600">
                                {item.description}
                              </p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Accommodations Preview if Multi-Day */}
      {tour.tourDurationType === 'multi_day' && tour.accommodations && tour.accommodations.length > 0 && (
        <section id="accommodations" className="scroll-mt-[116px]">
          <h2 className="mb-6 text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <Hotel className="h-6 w-6 text-primary" /> Accommodation Options
          </h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {tour.accommodations.map((acc, idx) => (
              <div key={idx} className="border border-gray-100 rounded-2xl bg-white p-5 shadow-xs space-y-3">
                {acc.image && (
                  <div className="aspect-video rounded-xl overflow-hidden bg-gray-100">
                    <SmartImage src={acc.image} alt={acc.name} className="hover:scale-105 transition-transform" />
                  </div>
                )}
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-primary bg-orange-50 px-2 py-0.5 rounded">
                    {acc.category}
                  </span>
                  <h3 className="font-extrabold text-gray-900 text-lg mt-1">{acc.name}</h3>
                  {acc.description && <p className="text-xs text-gray-500 mt-1">{acc.description}</p>}
                </div>
                {acc.roomTypes && acc.roomTypes.length > 0 && (
                  <div className="pt-2 border-t border-gray-50 space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Available Rooms</span>
                    <div className="flex flex-wrap gap-2">
                      {acc.roomTypes.map((rt, rtIdx) => (
                        <span key={rtIdx} className="text-xs bg-gray-50 font-bold text-gray-700 px-2.5 py-1 rounded-lg border border-gray-100">
                          {rt.name} (${rt.price})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Important Information */}
      <section id="info" className="scroll-mt-[116px] pt-8 border-t border-slate-100">
        <h2 className="mb-5 text-xl font-semibold text-slate-900 tracking-tight">Important information</h2>

        <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Dynamic Info Sections */}
          {(tour.infoSections || []).length > 0 && (
            <div className="space-y-6">
              {(tour.infoSections || []).map((section, idx) => (
                <div key={idx} className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {section.title}
                  </h3>
                  <ul className="space-y-2">
                    {(section.content || []).filter(line => line.trim() !== '').map((point, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0 mt-2" />
                        <span className="text-sm text-slate-600 leading-relaxed">
                          {point}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {(tour.importantInfo || (tour.languages && tour.languages.length > 0)) && (
            <div className={`space-y-6 ${(tour.infoSections || []).length > 0 ? 'pt-6 border-t border-slate-200/80' : ''}`}>
              {/* General Info (Legacy support or fallback) */}
              {tour.importantInfo && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">Policy & terms</h3>
                  <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">
                    {tour.importantInfo}
                  </p>
                </div>
              )}

              {/* Languages offered */}
              {tour.languages && tour.languages.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">Languages offered</h3>
                  <div className="flex flex-wrap gap-2">
                    {tour.languages.filter(l => l.trim() !== '').map((lang, idx) => (
                      <span key={idx} className="px-3 py-1 bg-white border border-slate-200/80 font-medium text-slate-700 rounded-lg text-xs">
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Map */}
      <section id="map" className="scroll-mt-[116px] pt-8 border-t border-slate-100">
        <h2 className="mb-4 text-xl font-semibold text-slate-900 tracking-tight">Meeting area & map</h2>
        <div className="overflow-hidden rounded-2xl bg-slate-100 border border-slate-200/80 aspect-[21/9] relative">
          <iframe 
            src={tour.locationMapUrl || "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3151.835434509374!2d144.9537353153166!3d-37.81033277975171!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6ad642af0f11fd81%3A0x5045675218ce6e0!2sMelbourne%20VIC%2C%20Australia!5e0!3m2!1sen!2sid!4v1625123456789!5m2!1sen!2sid"}
            width="100%" 
            height="100%" 
            style={{ border: 0 }} 
            allowFullScreen 
            loading="lazy"
            title="Location Map"
          />
        </div>
      </section>

      {/* FAQ */}
      {tour.faqs && tour.faqs.length > 0 && (
        <section id="faq" className="scroll-mt-[116px] pt-8 border-t border-slate-100">
          <h2 className="mb-5 text-xl font-semibold text-slate-900 tracking-tight">Frequently asked questions</h2>
          <div className="space-y-3">
            {(tour.faqs || []).map((faq, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200/80 bg-white p-5">
                <h3 className="mb-1.5 text-sm font-semibold text-slate-900">{faq.question}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Custom Itinerary CTA */}
      <section className="rounded-2xl bg-slate-950 p-7 sm:p-8 text-white">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-1.5 max-w-lg">
            <h2 className="text-xl font-semibold tracking-tight text-white">Need a custom itinerary or have questions?</h2>
            <p className="text-sm text-slate-300 leading-relaxed">Speak directly with our local travel specialists to tailor pickup times, stops, or group sizes.</p>
          </div>
          <button 
            onClick={handleWhatsAppContact}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <MessageSquare className="h-4 w-4" /> Chat with a specialist
          </button>
        </div>
      </section>
    </div>
  );
}
