import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  Maximize2,
  MapPin,
  Clock,
  Info,
  HelpCircle,
  Car,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { Tour, TourPackage } from '../../types';
import { cn } from '../../lib/utils';
import FormattedPrice from '../FormattedPrice';
import SmartImage from '../SmartImage';

export type PackageDetailsTab = 'itinerary' | 'included' | 'important' | 'description';

interface PackageDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  tour: Tour;
  pkg: TourPackage | null;
  initialTab?: PackageDetailsTab;
  onSelectPackage: (pkg: TourPackage) => void;
}

export default function PackageDetailsModal({
  isOpen,
  onClose,
  tour,
  pkg,
  initialTab = 'itinerary',
  onSelectPackage,
}: PackageDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<PackageDetailsTab>(initialTab);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setLightboxImage(null);
    }
  }, [isOpen, initialTab, pkg?.name]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImage) setLightboxImage(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, lightboxImage, onClose]);

  if (!isOpen || !tour) return null;

  const activePkg: TourPackage = pkg ||
    (tour.packages && tour.packages.length > 0
      ? tour.packages[0]
      : {
          name: tour.title,
          details: tour.description,
          description: tour.description,
          inclusions: tour.inclusions || [],
          exclusions: tour.exclusions || [],
          tiers: [],
        });

  const startingRate = (() => {
    if (activePkg.tiers && activePkg.tiers.length > 0) {
      const valid = activePkg.tiers
        .map((t) => Number(t.adultPrice))
        .filter((n) => !isNaN(n) && n > 0);
      if (valid.length > 0) return Math.min(...valid);
    }
    return (
      Number(
        (activePkg as any).price ||
          (activePkg as any).regularPrice ||
          (activePkg as any).adultPrice ||
          tour.discountPrice ||
          tour.regularPrice
      ) || 0
    );
  })();

  const pkgInclusions = (activePkg.inclusions || []).filter((l) => l && l.trim() !== '');
  const pkgExclusions = (activePkg.exclusions || []).filter((l) => l && l.trim() !== '');
  const displayInclusions =
    pkgInclusions.length > 0
      ? pkgInclusions
      : (tour.inclusions || []).filter((l) => l && l.trim() !== '');
  const displayExclusions =
    pkgExclusions.length > 0
      ? pkgExclusions
      : (tour.exclusions || []).filter((l) => l && l.trim() !== '');

  const rawMp = (activePkg.meetingPoint || tour.meetingPoint || '').trim();
  const mpUrlMatch = rawMp.match(/(https?:\/\/[^\s]+)/);
  const mpUrl = mpUrlMatch ? mpUrlMatch[0].trim() : '';
  const mpTitle = rawMp
    .replace(/(https?:\/\/[^\s]+)/g, '')
    .replace(/^[\s\-,.:;]+|[\s\-,.:;]+$/g, '')
    .trim();
  const isPlaceholderMp = /^your\s+hotel$/i.test(mpTitle) && !mpUrl;
  const hasValidMeetingPoint = Boolean(!isPlaceholderMp && (mpTitle || mpUrl));
  const effectiveMpUrl =
    mpUrl || (mpTitle ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mpTitle)}` : '');
  const cleanPickupAreas = (activePkg.pickupAreas || tour.pickupAreas || '').trim();

  const tabs: { id: PackageDetailsTab; label: string }[] = [
    { id: 'itinerary', label: 'Itinerary' },
    { id: 'included', label: "What's included" },
    { id: 'important', label: 'Important info' },
    { id: 'description', label: 'Description' },
  ];

  const isMultiDay =
    tour.tourDurationType === 'multi_day' &&
    Array.isArray(tour.multiDayItinerary) &&
    tour.multiDayItinerary.length > 0;

  const pkgStops = Array.isArray(activePkg.packageItinerary)
    ? activePkg.packageItinerary.filter(
        (s) =>
          s &&
          Boolean(
            s.title?.trim() ||
              s.description?.trim() ||
              s.time?.trim() ||
              s.location?.trim() ||
              s.image?.trim()
          )
      )
    : [];

  const pkgInfoSections = Array.isArray(activePkg.infoSections)
    ? activePkg.infoSections.filter(
        (s) =>
          s &&
          (Boolean(s.title?.trim()) ||
            (Array.isArray(s.content) && s.content.some((line) => line.trim() !== '')))
      )
    : [];
  const pkgImportantInfo = (activePkg.importantInfo || '').trim();

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4 text-left"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="package-details-modal-title"
    >
      <div
        className="w-full sm:max-w-[680px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="relative flex items-center justify-center px-5 py-4 border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close package details"
            className="absolute left-4 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <h2
            id="package-details-modal-title"
            className="text-sm sm:text-base font-semibold text-slate-950 tracking-tight"
          >
            Package details
          </h2>
        </div>

        {/* 4-Tab Navigation Bar */}
        <div className="px-5 border-b border-slate-200/80 flex items-center gap-6 overflow-x-auto no-scrollbar shrink-0 bg-white">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'py-3 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer -mb-px',
                  isActive
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5 bg-white">
          <div className="pb-3.5 border-b border-slate-100">
            <h3 className="text-base sm:text-lg font-bold text-slate-950 tracking-tight">
              {activePkg.name}
            </h3>
          </div>

          {activeTab === 'itinerary' && (
            <div className="space-y-6">
              {pkgStops.length > 0 ? (
                <div className="space-y-0">
                  {pkgStops.map((stop, idx) => {
                    const isLast = idx === pkgStops.length - 1;
                    const stopImg = (stop.image || '').trim();
                    const stopTitle = (stop.title || '').trim();
                    const stopTime = (stop.time || '').trim();
                    const stopLocation = (stop.location || '').trim();
                    const stopDescription = (stop.description || '').trim();

                    return (
                      <div key={idx} className="relative pl-10 pb-6 last:pb-1">
                        {!isLast && (
                          <div className="absolute left-[13px] top-7 bottom-0 w-px bg-primary/25" />
                        )}
                        <div className="absolute left-0 top-0 h-7 w-7 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </div>

                        <div className="space-y-1.5">
                          {stopTime && (
                            <p className="text-xs font-semibold text-primary tabular-nums">
                              {stopTime}
                            </p>
                          )}
                          <h4 className="text-sm font-bold text-slate-950 leading-snug">
                            {stopTitle || `Stop ${idx + 1}`}
                          </h4>
                          {stopLocation && (
                            <p className="text-xs text-slate-500">{stopLocation}</p>
                          )}
                          {stopDescription && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                              {stopDescription}
                            </p>
                          )}
                          {stopImg && (
                            <div className="relative mt-2.5 max-w-md rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100">
                              <SmartImage
                                src={stopImg}
                                alt={stopTitle || `Stop ${idx + 1}`}
                                aspectRatio="video"
                                className="w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => setLightboxImage(stopImg)}
                                aria-label={`Expand ${stopTitle || 'stop'} image`}
                                className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Maximize2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : isMultiDay ? (
                <div className="space-y-6">
                  {(tour.multiDayItinerary || []).map((day, dIdx) => (
                    <div key={dIdx} className="space-y-4">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-semibold tabular-nums">
                          Day {day.dayNumber || dIdx + 1}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-900">{day.title}</h4>
                      </div>
                      {day.description && (
                        <p className="text-xs text-slate-600 leading-relaxed">{day.description}</p>
                      )}
                      <div className="space-y-0">
                        {(day.itineraryItems || []).map((item, idx) => {
                          const isLast = idx === (day.itineraryItems || []).length - 1;
                          return (
                            <div key={idx} className="relative pl-10 pb-6 last:pb-1">
                              {!isLast && (
                                <div className="absolute left-[13px] top-7 bottom-0 w-px bg-primary/25" />
                              )}
                              <div className="absolute left-0 top-0 h-7 w-7 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                                {idx + 1}
                              </div>
                              <div className="space-y-1.5">
                                {item.time && (
                                  <p className="text-xs font-semibold text-primary tabular-nums">
                                    {item.time}
                                  </p>
                                )}
                                <h5 className="text-sm font-bold text-slate-950 leading-snug">
                                  {item.title}
                                </h5>
                                {item.description && (
                                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                                    {item.description}
                                  </p>
                                )}
                                {item.image && (
                                  <div className="relative mt-2.5 max-w-md rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100">
                                    <SmartImage
                                      src={item.image}
                                      alt={item.title}
                                      aspectRatio="video"
                                      className="w-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setLightboxImage(item.image || null)}
                                      aria-label={`Expand ${item.title} image`}
                                      className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Maximize2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : tour.itinerary && tour.itinerary.length > 0 ? (
                <div className="space-y-0">
                  {tour.itinerary.map((step, idx) => {
                    const isLast = idx === tour.itinerary.length - 1;
                    const stepImg =
                      step.image || (typeof step.pickup === 'object' ? (step.pickup as any)?.image : '');
                    const pickupText =
                      typeof step.pickup === 'object'
                        ? (step.pickup as any)?.description
                        : step.pickup;

                    return (
                      <div key={idx} className="relative pl-10 pb-6 last:pb-1">
                        {!isLast && (
                          <div className="absolute left-[13px] top-7 bottom-0 w-px bg-primary/25" />
                        )}
                        <div className="absolute left-0 top-0 h-7 w-7 rounded-full bg-primary text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-primary">
                            {pickupText || step.title || `Stop ${idx + 1}`}
                          </p>
                          <h4 className="text-sm font-bold text-slate-950 leading-snug">
                            {step.title || `Stop ${idx + 1}`}
                          </h4>
                          {pickupText && (
                            <p className="text-xs text-slate-500">{pickupText}</p>
                          )}
                          {step.description && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                              {step.description}
                            </p>
                          )}
                          {stepImg && (
                            <div className="relative mt-2.5 max-w-md rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100">
                              <SmartImage
                                src={stepImg}
                                alt={step.title || `Stop ${idx + 1}`}
                                aspectRatio="video"
                                className="w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => setLightboxImage(stepImg)}
                                aria-label={`Expand ${step.title || 'stop'} image`}
                                className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Maximize2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-500 py-4">
                  Detailed itinerary stops are flexible for this experience. Contact our team for a custom schedule.
                </p>
              )}
            </div>
          )}

          {activeTab === 'included' && (
            <div className="space-y-6">
              {displayInclusions.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    What&apos;s included
                  </h4>
                  <ul className="space-y-2.5">
                    {displayInclusions.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {displayExclusions.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Not included
                  </h4>
                  <ul className="space-y-2.5">
                    {displayExclusions.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-500">
                        <X className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(hasValidMeetingPoint || cleanPickupAreas) && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5 text-xs">
                  {hasValidMeetingPoint && (
                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="text-slate-700 leading-relaxed">
                        <span className="font-semibold text-slate-900">Meeting point: </span>
                        <a
                          href={effectiveMpUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <span>{mpTitle || 'View on Google Maps'}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                    </div>
                  )}
                  {cleanPickupAreas && (
                    <div className="flex items-start gap-2.5">
                      <Car className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="text-slate-700 leading-relaxed">
                        <span className="font-semibold text-slate-900">Covered pickup areas: </span>
                        <span>{cleanPickupAreas}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'important' && (
            <div className="space-y-5">
              {pkgInfoSections.map((section, idx) => (
                <div key={`pkg-sec-${idx}`} className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                    {section.title}
                  </h4>
                  <ul className="space-y-1.5">
                    {(section.content || [])
                      .filter((line) => line.trim() !== '')
                      .map((line, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2 text-sm text-slate-600">
                          <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}

              {pkgImportantInfo && (
                <div
                  className={cn(
                    'space-y-2',
                    pkgInfoSections.length > 0 && 'pt-2 border-t border-slate-100'
                  )}
                >
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 text-primary" /> Package Policy &amp; Important Notes
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {pkgImportantInfo}
                  </p>
                </div>
              )}

              {(tour.infoSections || []).map((section, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'space-y-2',
                    idx === 0 && (pkgInfoSections.length > 0 || Boolean(pkgImportantInfo)) && 'pt-3 border-t border-slate-100'
                  )}
                >
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                    {section.title}
                  </h4>
                  <ul className="space-y-1.5">
                    {(section.content || [])
                      .filter((line) => line.trim() !== '')
                      .map((line, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2 text-sm text-slate-600">
                          <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}

              {tour.importantInfo && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 text-primary" /> Policy &amp; Terms
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {tour.importantInfo}
                  </p>
                </div>
              )}

              {tour.cutOffNotice && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>{tour.cutOffNotice}</span>
                </div>
              )}

              {tour.languages && tour.languages.filter(Boolean).length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                    Languages offered
                  </h4>
                  <p className="text-sm text-slate-600">
                    {tour.languages.filter(Boolean).join(', ')}
                  </p>
                </div>
              )}

              {tour.faqs && tour.faqs.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-primary" /> Frequently asked questions
                  </h4>
                  <div className="space-y-2.5">
                    {tour.faqs.map((faq, fIdx) => (
                      <div key={fIdx} className="rounded-xl border border-slate-200/80 p-3.5 bg-slate-50/50 space-y-1">
                        <p className="text-xs font-semibold text-slate-900">{faq.question}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'description' && (
            <div className="space-y-5">
              {(activePkg.description || activePkg.details) && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    About this package
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {activePkg.description || activePkg.details}
                  </p>
                </div>
              )}

              {tour.description && (
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Experience overview
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {tour.description}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                {tour.location && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-primary" /> Location
                    </span>
                    <p className="text-xs font-semibold text-slate-900">{tour.location}</p>
                  </div>
                )}
                {tour.duration && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 space-y-1">
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-primary" /> Duration
                    </span>
                    <p className="text-xs font-semibold text-slate-900">{String(tour.duration)}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="border-t border-slate-200/80 bg-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="tabular-nums">
            <span className="text-[11px] font-medium text-slate-500 block">From</span>
            <span className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
              <FormattedPrice amount={startingRate} />
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectPackage(activePkg);
              onClose();
            }}
            className="px-6 py-3 rounded-xl bg-primary hover:opacity-95 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0"
          >
            Select this package
          </button>
        </div>
      </div>

      {/* Expand Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[130] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Itinerary stop preview"
            className="max-h-[85vh] max-w-[92vw] rounded-xl object-contain"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
