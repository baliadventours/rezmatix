import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Share2,
  Star,
  MapPin,
  Clock,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar,
  FileText,
  Layers,
  Info,
} from 'lucide-react';
import { Tour, TourPackage, UrgencyPoint } from '../../types';
import { cn } from '../../lib/utils';
import FormattedPrice from '../FormattedPrice';
import SmartImage from '../SmartImage';
import TourGallery from './TourGallery';
import ReviewSection from './ReviewSection';
import TourCard from '../TourCard';
import PackageDetailsModal, { PackageDetailsTab } from './PackageDetailsModal';
import BookingOptionsModal from './BookingOptionsModal';
import {
  getEffectiveCutOffHours,
  isDateFullyCutOff,
  isSlotCutOff,
} from '../../lib/cutOffUtils';

interface TourDetailPackageModalViewProps {
  tour: Tour;
  similarTours: Tour[];
  urgencyPoints: UrgencyPoint[];
  galleryImages: string[];
  tourRatingFormatted: string;
  safeDuration: string;
  onShare: () => void;
}

const toLocalYMD = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatChipDate = (dateStr: string) => {
  if (!dateStr) return '';
  const dt = new Date(dateStr + 'T00:00:00');
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function TourDetailPackageModalView({
  tour,
  similarTours,
  galleryImages,
  tourRatingFormatted,
  safeDuration,
  onShare,
}: TourDetailPackageModalViewProps) {
  const navigate = useNavigate();

  const packages: TourPackage[] = useMemo(() => {
    if (tour.packages && tour.packages.length > 0) return tour.packages;
    return [
      {
        name: tour.title || 'Standard Package',
        details: tour.description || '',
        description: tour.description || '',
        inclusions: tour.inclusions || [],
        exclusions: tour.exclusions || [],
        meetingPoint: tour.meetingPoint || '',
        meetingPointType: 'Pick up Location',
        tiers: [
          {
            minParticipants: 1,
            maxParticipants: 99,
            adultPrice: Number(tour.discountPrice || tour.regularPrice) || 0,
            childPrice: Math.round((Number(tour.discountPrice || tour.regularPrice) || 0) * 0.75),
          },
        ],
      },
    ];
  }, [tour]);

  const cutOffHours = useMemo(() => getEffectiveCutOffHours(tour), [tour]);

  const quickDates = useMemo(() => {
    const results: string[] = [];
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30 && results.length < 3; i++) {
      const candidate = new Date(cursor);
      candidate.setDate(cursor.getDate() + i);
      const ymd = toLocalYMD(candidate);
      if (!isDateFullyCutOff(ymd, tour.timeSlots, cutOffHours)) {
        results.push(ymd);
      }
    }
    return results;
  }, [tour.timeSlots, cutOffHours]);

  const [selectedDate, setSelectedDate] = useState<string>(() => quickDates[0] || '');
  const [selectedPackage, setSelectedPackage] = useState<TourPackage>(() => packages[0]);
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    if (tour.timeSlots && tour.timeSlots.length > 0) {
      const validSlot = tour.timeSlots.find(
        (t) => !quickDates[0] || !isSlotCutOff(quickDates[0], t, cutOffHours)
      );
      return validSlot || tour.timeSlots[0];
    }
    return '';
  });

  const [showAllHighlights, setShowAllHighlights] = useState(false);
  const [showInlineCalendar, setShowInlineCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Modals State
  const [detailsModalState, setDetailsModalState] = useState<{
    isOpen: boolean;
    pkg: TourPackage | null;
    initialTab: PackageDetailsTab;
  }>({
    isOpen: false,
    pkg: null,
    initialTab: 'itinerary',
  });
  const [showBookingModal, setShowBookingModal] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);

  const getPkgStartingRate = (pkg: TourPackage) => {
    if (pkg.tiers && pkg.tiers.length > 0) {
      const valid = pkg.tiers.map((t) => Number(t.adultPrice)).filter((n) => !isNaN(n) && n > 0);
      if (valid.length > 0) return Math.min(...valid);
    }
    return (
      Number(
        (pkg as any).price ||
          (pkg as any).regularPrice ||
          (pkg as any).adultPrice ||
          tour.discountPrice ||
          tour.regularPrice
      ) || 0
    );
  };

  const overallStartingRate = useMemo(() => {
    const rates = packages.map(getPkgStartingRate).filter((r) => r > 0);
    if (rates.length > 0) return Math.min(...rates);
    return Number(tour.discountPrice || tour.regularPrice) || 0;
  }, [packages, tour.discountPrice, tour.regularPrice]);

  const activePkgIndex = Math.max(
    0,
    packages.findIndex((p) => p.name === selectedPackage.name)
  );

  const scrollToPackage = (idx: number) => {
    const clamped = Math.max(0, Math.min(packages.length - 1, idx));
    const target = packages[clamped];
    if (target) setSelectedPackage(target);
    if (carouselRef.current) {
      const cardEl = carouselRef.current.children[clamped] as HTMLElement | undefined;
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  };

  const openPackageDetails = (pkg: TourPackage, initialTab: PackageDetailsTab = 'itinerary') => {
    setDetailsModalState({ isOpen: true, pkg, initialTab });
  };

  const handleOpenBookingModal = (pkg?: TourPackage) => {
    if (pkg) setSelectedPackage(pkg);
    setShowBookingModal(true);
  };

  const handleResetPackages = () => {
    setSelectedDate(quickDates[0] || '');
    setSelectedPackage(packages[0]);
    setShowInlineCalendar(false);
    scrollToPackage(0);
  };

  const handleBookingConfirm = ({
    pkg,
    date,
    time,
    adults,
    children,
  }: {
    pkg: TourPackage;
    date: string;
    time: string;
    adults: number;
    children: number;
  }) => {
    setSelectedPackage(pkg);
    setSelectedDate(date);
    setSelectedTime(time);
    setShowBookingModal(false);

    const targetTourId = tour.id || (tour as any).slug || (tour as any)._id;
    const pkgParam = pkg ? `&package=${encodeURIComponent(pkg.name)}` : '';
    const timeParam = time ? `&time=${encodeURIComponent(time)}` : '';
    navigate(
      `/checkout/${targetTourId}?date=${date}&adults=${adults}&children=${children}${timeParam}${pkgParam}&step=customer`
    );
  };

  const activePkgInclusions = useMemo(() => {
    const list = (selectedPackage.inclusions || []).filter((l) => l && l.trim() !== '');
    if (list.length > 0) return list;
    return (tour.inclusions || []).filter((l) => l && l.trim() !== '');
  }, [selectedPackage, tour.inclusions]);

  const activePkgStops = useMemo(() => {
    if (!Array.isArray(selectedPackage.packageItinerary)) return [];
    return selectedPackage.packageItinerary.filter(
      (s) =>
        s &&
        Boolean(
          s.title?.trim() ||
            s.description?.trim() ||
            s.time?.trim() ||
            s.location?.trim() ||
            s.image?.trim()
        )
    );
  }, [selectedPackage]);

  const tourInclusions = useMemo(
    () => (tour.inclusions || []).filter((l) => l && l.trim() !== ''),
    [tour.inclusions]
  );
  const tourExclusions = useMemo(
    () => (tour.exclusions || []).filter((l) => l && l.trim() !== ''),
    [tour.exclusions]
  );

  const displayedDateChips = useMemo(() => {
    if (selectedDate && !quickDates.includes(selectedDate)) {
      return [...quickDates.slice(0, 2), selectedDate];
    }
    return quickDates;
  }, [selectedDate, quickDates]);

  const whatToExpectStops = useMemo(() => {
    if (
      tour.tourDurationType === 'multi_day' &&
      Array.isArray(tour.multiDayItinerary) &&
      tour.multiDayItinerary.length > 0
    ) {
      return tour.multiDayItinerary.flatMap((day) =>
        (day.itineraryItems || []).map((item) => ({
          title: `Day ${day.dayNumber}: ${item.title}`,
          description: item.description || '',
          image: item.image || '',
        }))
      );
    }
    return (tour.itinerary || []).map((step) => ({
      title: step.title,
      description: step.description,
      image:
        step.image || (typeof step.pickup === 'object' ? (step.pickup as any)?.image : '') || '',
    }));
  }, [tour]);

  const highlights = useMemo(
    () => (tour.highlights || []).filter((h) => h && h.trim() !== ''),
    [tour.highlights]
  );

  return (
    <div className="w-full bg-white text-left pb-24 lg:pb-16">
      {/* Breadcrumb Bar */}
      <div className="border-b border-slate-100 bg-white py-3.5">
        <div className="container mx-auto px-4 lg:px-8">
          <nav className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            <Link to="/tours" className="hover:text-slate-900 transition-colors">
              Tours
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            <span className="text-slate-900 font-medium truncate max-w-[220px] md:max-w-none">
              {tour.title}
            </span>
          </nav>
        </div>
      </div>

      <main className="container mx-auto px-4 lg:px-8 py-6 sm:py-8">
        {/* Title, Metadata & Share */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl lg:text-[34px] leading-tight max-w-4xl">
              {tour.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs sm:text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold text-slate-950">{tourRatingFormatted}</span>
                <span className="text-slate-500">({tour.reviewsCount || 0} reviews)</span>
              </span>
              {tour.location && (
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>{tour.location}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>{safeDuration}</span>
              </span>
              <span className="font-semibold text-slate-800 tabular-nums">
                {packages.length} {packages.length === 1 ? 'package' : 'packages'} available
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onShare}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer shrink-0 w-fit"
          >
            <Share2 className="h-4 w-4 text-slate-500" />
            <span>Share</span>
          </button>
        </div>

        {/* 1+4 Bento Gallery */}
        <TourGallery images={galleryImages} />

        {/* 2-Column Main Content + Sticky Booking Sidebar */}
        <div className="mt-8 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Content Column */}
          <div className="lg:col-span-8 space-y-10 min-w-0">
            {/* 1. Highlights Well */}
            {highlights.length > 0 && (
              <section className="rounded-2xl bg-primary/[0.04] border border-primary/15 p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-4 w-1 rounded-full bg-primary shrink-0" />
                  <h2 className="text-base font-bold text-slate-950 tracking-tight">
                    Highlights
                  </h2>
                </div>
                <ul className="space-y-2">
                  {(showAllHighlights ? highlights : highlights.slice(0, 4)).map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 mt-2" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                {highlights.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllHighlights(!showAllHighlights)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-primary underline underline-offset-4 transition-colors cursor-pointer pt-1"
                  >
                    <span>{showAllHighlights ? 'See less' : 'See more'}</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform',
                        showAllHighlights && 'rotate-180'
                      )}
                    />
                  </button>
                )}
              </section>
            )}

            {/* 2. Package Options Section */}
            <section
              id="package-options"
              className="rounded-2xl border border-slate-200/80 bg-slate-50/45 p-5 sm:p-6 space-y-5 scroll-mt-24"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-primary shrink-0" />
                  <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">
                    Package options
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleResetPackages}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  Reset
                </button>
              </div>

              {/* Quick Date Filter Chips */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {displayedDateChips.map((dStr) => {
                    const isSelected = selectedDate === dStr;
                    return (
                      <button
                        key={dStr}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dStr);
                          setShowInlineCalendar(false);
                        }}
                        className={cn(
                          'py-1.5 px-3.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer tabular-nums whitespace-nowrap',
                          isSelected
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                        )}
                      >
                        {formatChipDate(dStr)}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowInlineCalendar(!showInlineCalendar)}
                    className={cn(
                      'py-1.5 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap',
                      showInlineCalendar
                        ? 'border-primary text-primary bg-primary/[0.04]'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>More Date</span>
                  </button>
                </div>

                {/* Inline Expandable Calendar */}
                {showInlineCalendar && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 max-w-[272px] shadow-xs">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        aria-label="Previous month"
                        onClick={() => {
                          const prev = new Date(calendarMonth);
                          prev.setMonth(prev.getMonth() - 1);
                          const now = new Date();
                          if (
                            prev.getFullYear() > now.getFullYear() ||
                            (prev.getFullYear() === now.getFullYear() &&
                              prev.getMonth() >= now.getMonth())
                          ) {
                            setCalendarMonth(prev);
                          }
                        }}
                        className="h-6 w-6 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-xs font-semibold text-slate-900">
                        {calendarMonth.toLocaleString('en-US', {
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                      <button
                        type="button"
                        aria-label="Next month"
                        onClick={() => {
                          const next = new Date(calendarMonth);
                          next.setMonth(next.getMonth() + 1);
                          setCalendarMonth(next);
                        }}
                        className="h-6 w-6 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400">
                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                        <div key={d}>{d}</div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 tabular-nums">
                      {(() => {
                        const year = calendarMonth.getFullYear();
                        const month = calendarMonth.getMonth();
                        const firstDay = new Date(year, month, 1).getDay();
                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        const cells = [];

                        for (let i = 0; i < firstDay; i++) {
                          cells.push(<div key={`cal-empty-${i}`} />);
                        }
                        for (let d = 1; d <= daysInMonth; d++) {
                          const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                          const isPast = new Date(year, month, d) < today;
                          const isCutOff = isDateFullyCutOff(dStr, tour.timeSlots, cutOffHours);
                          const isDisabled = isPast || isCutOff;
                          const isSelected = selectedDate === dStr;

                          cells.push(
                            <button
                              key={`cal-${d}`}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => {
                                setSelectedDate(dStr);
                                setShowInlineCalendar(false);
                              }}
                              className={cn(
                                'h-7 rounded-md text-[11px] font-medium flex items-center justify-center transition-colors cursor-pointer',
                                isSelected
                                  ? 'bg-primary text-white font-semibold'
                                  : isDisabled
                                    ? 'text-slate-300 line-through cursor-not-allowed'
                                    : 'bg-slate-50 text-slate-800 hover:bg-primary/10 hover:text-primary'
                              )}
                            >
                              {d}
                            </button>
                          );
                        }
                        return cells;
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Package Carousel Header & Pagination */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">
                    Select a package ({packages.length} available)
                  </span>
                  {packages.length > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {activePkgIndex + 1} / {packages.length}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => scrollToPackage(activePkgIndex - 1)}
                          disabled={activePkgIndex <= 0}
                          aria-label="Previous package option"
                          className="h-7 w-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-950 disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollToPackage(activePkgIndex + 1)}
                          disabled={activePkgIndex >= packages.length - 1}
                          aria-label="Next package option"
                          className="h-7 w-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-950 disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Horizontal Carousel Cards */}
                <div
                  ref={carouselRef}
                  className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
                >
                  {packages.map((pkgItem, idx) => {
                    const isSelected = selectedPackage.name === pkgItem.name;
                    const startRate = getPkgStartingRate(pkgItem);

                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedPackage(pkgItem)}
                        className={cn(
                          'snap-start shrink-0 rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all cursor-pointer',
                          packages.length === 1 ? 'w-full' : 'w-[250px] sm:w-[270px]',
                          isSelected
                            ? 'border-primary bg-primary/[0.04] ring-1 ring-inset ring-primary/25 shadow-xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300'
                        )}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={cn(
                                  'h-4 w-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                                  isSelected
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-slate-300 bg-white'
                                )}
                              >
                                {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                              </span>
                              <h3 className="text-xs sm:text-sm font-semibold text-slate-950 leading-snug line-clamp-2">
                                {pkgItem.name}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openPackageDetails(pkgItem, 'itinerary');
                              }}
                              className="text-[11px] font-medium text-slate-700 hover:text-primary inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                            >
                              Details <ChevronRight className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="space-y-1 pl-6 text-[11px] text-slate-500">
                            {Array.isArray(pkgItem.packageItinerary) &&
                              pkgItem.packageItinerary.filter((s) => s && (s.title || s.time || s.image)).length > 0 && (
                                <p className="font-medium text-slate-700 tabular-nums">
                                  {pkgItem.packageItinerary.filter((s) => s && (s.title || s.time || s.image)).length}{' '}
                                  itinerary{' '}
                                  {pkgItem.packageItinerary.filter((s) => s && (s.title || s.time || s.image)).length === 1
                                    ? 'stop'
                                    : 'stops'}
                                </p>
                              )}
                            <p>Free cancellation (24h)</p>
                            <p>Instant confirmation</p>
                          </div>
                        </div>

                        <div className="flex items-end justify-between gap-2 pt-3 border-t border-slate-200/60 tabular-nums">
                          <div>
                            <span className="text-[10px] text-slate-500">From </span>
                            <span className="text-sm sm:text-base font-bold text-slate-950">
                              <FormattedPrice amount={startRate} />
                            </span>
                            <span className="text-[10px] text-slate-500 block">/person</span>
                          </div>

                          {isSelected ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenBookingModal(pkgItem);
                              }}
                              className="px-3.5 py-2 rounded-lg bg-primary hover:opacity-95 text-white text-xs font-semibold transition-all cursor-pointer shrink-0"
                            >
                              Book now
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPackage(pkgItem);
                              }}
                              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                            >
                              Select
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {packages.length > 1 && (
                  <div className="flex items-center justify-center gap-1.5 pt-1">
                    {packages.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`View package ${idx + 1}`}
                        onClick={() => scrollToPackage(idx)}
                        className={cn(
                          'h-1.5 rounded-full transition-all cursor-pointer',
                          idx === activePkgIndex ? 'w-5 bg-primary' : 'w-1.5 bg-slate-300'
                        )}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Expanded SELECTED PACKAGE Box */}
              <div className="rounded-2xl border border-primary/20 bg-primary/[0.03] p-5 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-primary block">
                    Selected package
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-950 tracking-tight">
                    {selectedPackage.name}
                  </h3>
                </div>

                <div className="space-y-2 text-xs text-slate-700">
                  {tour.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>{tour.location}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span>{safeDuration}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span>
                      Departure type: {selectedPackage.meetingPointType || 'Pick up Location'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span>
                      {selectedDate ? `Selected ${formatChipDate(selectedDate)}` : 'Flexible dates'} &middot; Free cancellation (24h notice) &middot; Instant confirmation
                    </span>
                  </div>
                </div>

                {(selectedPackage.description || selectedPackage.details || tour.description) && (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {selectedPackage.description || selectedPackage.details || tour.description}
                  </p>
                )}

                {activePkgStops.length > 0 && (
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-slate-900 tabular-nums">
                        Package itinerary ({activePkgStops.length}{' '}
                        {activePkgStops.length === 1 ? 'stop' : 'stops'})
                      </h4>
                      <button
                        type="button"
                        onClick={() => openPackageDetails(selectedPackage, 'itinerary')}
                        className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Photos &amp; details
                      </button>
                    </div>
                    <div className="space-y-0">
                      {activePkgStops.map((stop, sIdx) => {
                        const isLast = sIdx === activePkgStops.length - 1;
                        return (
                          <div key={sIdx} className="relative pl-7 pb-3.5 last:pb-0 flex items-start justify-between gap-3">
                            {!isLast && (
                              <div className="absolute left-[9px] top-5 bottom-0 w-px bg-primary/25" />
                            )}
                            <div className="absolute left-0 top-0.5 h-5 w-5 rounded-full bg-primary text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                              {sIdx + 1}
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              {stop.time && (
                                <p className="text-[11px] font-semibold text-primary tabular-nums">
                                  {stop.time}
                                </p>
                              )}
                              <p className="text-xs font-semibold text-slate-900 leading-snug">
                                {stop.title || `Stop ${sIdx + 1}`}
                              </p>
                              {stop.location && (
                                <p className="text-[11px] text-slate-500">{stop.location}</p>
                              )}
                            </div>
                            {stop.image && (
                              <button
                                type="button"
                                onClick={() => openPackageDetails(selectedPackage, 'itinerary')}
                                aria-label={`View ${stop.title || 'stop'} itinerary photo`}
                                className="h-11 w-14 rounded-lg overflow-hidden border border-slate-200/80 shrink-0 bg-slate-100 cursor-pointer"
                              >
                                <img
                                  src={stop.image}
                                  alt={stop.title || `Stop ${sIdx + 1}`}
                                  className="h-full w-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => openPackageDetails(selectedPackage, 'itinerary')}
                  className="w-full py-2.5 px-4 rounded-xl bg-white border border-slate-200/90 hover:border-primary/50 text-slate-800 hover:text-primary text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{activePkgStops.length > 0 ? 'View full itinerary & photos' : 'View full itinerary'}</span>
                </button>

                {activePkgInclusions.length > 0 && (
                  <div className="pt-2 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-slate-900">What&apos;s included</h4>
                      <button
                        type="button"
                        onClick={() => openPackageDetails(selectedPackage, 'included')}
                        className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        See all details
                      </button>
                    </div>
                    <ul className="space-y-1.5">
                      {activePkgInclusions.slice(0, 4).map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-slate-700"
                        >
                          <Check className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-4 border-t border-primary/15 flex flex-wrap items-center justify-between gap-3">
                  <div className="tabular-nums">
                    <span className="text-xs text-slate-500">From </span>
                    <span className="text-xl sm:text-2xl font-bold text-slate-950">
                      <FormattedPrice amount={getPkgStartingRate(selectedPackage)} />
                    </span>
                    <span className="text-xs text-slate-500"> /person</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openPackageDetails(selectedPackage, 'itinerary')}
                      className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Package details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenBookingModal(selectedPackage)}
                      className="px-5 py-2.5 rounded-xl bg-primary hover:opacity-95 text-white text-xs font-semibold transition-all cursor-pointer"
                    >
                      Book now
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Inclusion & Exclusion Section */}
            {(tourInclusions.length > 0 || tourExclusions.length > 0) && (
              <section className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-primary shrink-0" />
                  <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">
                    Inclusion &amp; Exclusion
                  </h2>
                </div>
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 space-y-6">
                  {tourInclusions.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        What&apos;s included
                      </h3>
                      <ul className="space-y-2">
                        {tourInclusions.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700"
                          >
                            <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {tourExclusions.length > 0 && (
                    <div
                      className={cn(
                        'space-y-3',
                        tourInclusions.length > 0 && 'pt-5 border-t border-slate-100'
                      )}
                    >
                      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Not included
                      </h3>
                      <ul className="space-y-2">
                        {tourExclusions.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-500"
                          >
                            <X className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* 4. What to expect Section */}
            {(tour.description || whatToExpectStops.length > 0) && (
              <section className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-primary shrink-0" />
                  <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">
                    What to expect
                  </h2>
                </div>

                {tour.description && (
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {tour.description}
                  </p>
                )}

                {whatToExpectStops.length > 0 && (
                  <div className="space-y-7 pt-1">
                    {whatToExpectStops.map((stop, idx) => (
                      <div key={idx} className="space-y-3">
                        {stop.image && (
                          <div className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-slate-200/70 bg-slate-100">
                            <SmartImage
                              src={stop.image}
                              alt={stop.title || `Stop ${idx + 1}`}
                              aspectRatio="auto"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 mt-2" />
                          <p>
                            <strong className="font-semibold text-slate-950">
                              {stop.title || `Stop ${idx + 1}`}
                            </strong>
                            {stop.description ? ` \u2014 ${stop.description}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Compact FAQ / Important Info Section (if present) */}
            {tour.faqs && tour.faqs.length > 0 && (
              <section className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="h-5 w-1 rounded-full bg-primary shrink-0" />
                  <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">
                    Frequently asked questions
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {tour.faqs.map((faq, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200/80 bg-white overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-slate-900">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 text-slate-400 shrink-0 transition-transform',
                            activeFaq === i && 'rotate-180'
                          )}
                        />
                      </button>
                      {activeFaq === i && (
                        <div className="px-4 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 5. Traveler Reviews (2x2 Grid Variant) */}
            <ReviewSection tourId={tour.id} variant="grid" />
          </div>

          {/* Right Sticky Booking Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 self-start z-20">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-5">
              <div>
                <span className="text-xs font-medium text-slate-500 block">Starting from</span>
                <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                  <span className="text-3xl font-bold text-slate-950 tracking-tight">
                    <FormattedPrice amount={overallStartingRate} />
                  </span>
                  <span className="text-xs text-slate-500">/ person</span>
                </div>
              </div>

              <div className="rounded-xl bg-primary/[0.04] border border-primary/15 p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-primary">Selected package</span>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('package-options');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="text-[11px] font-semibold text-slate-700 hover:text-primary transition-colors cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
                <p className="text-sm font-semibold text-slate-950 leading-snug">
                  {selectedPackage.name}
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Free cancellation (24 hours notice)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Instant booking confirmation</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpenBookingModal(selectedPackage)}
                className="w-full py-3.5 rounded-xl bg-primary hover:opacity-95 text-white text-sm font-semibold transition-all cursor-pointer"
              >
                Book now
              </button>

              {tour.cutOffNotice && (
                <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
                  <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{tour.cutOffNotice}</span>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* 6. You might like (4-Column Grid) */}
        {similarTours.length > 0 && (
          <section className="mt-16 pt-12 border-t border-slate-200/80 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full bg-primary shrink-0" />
                <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">
                  You might like
                </h2>
              </div>
              <Link
                to="/tours"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-slate-700 hover:text-primary transition-colors"
              >
                <span>See all</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {similarTours.slice(0, 4).map((st, idx) => (
                <TourCard key={st.id} tour={st} index={idx} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Sticky Bottom Booking Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.08)] flex items-center justify-between gap-3">
        <div className="tabular-nums">
          <span className="text-[11px] font-medium text-slate-500 block">Starting from</span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-slate-950">
              <FormattedPrice amount={overallStartingRate} />
            </span>
            <span className="text-xs text-slate-500">/ person</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleOpenBookingModal(selectedPackage)}
          className="px-6 py-3 rounded-xl bg-primary hover:opacity-95 text-white text-sm font-semibold transition-all cursor-pointer"
        >
          Book now
        </button>
      </div>

      {/* Package Details 4-Tab Modal */}
      <PackageDetailsModal
        isOpen={detailsModalState.isOpen}
        onClose={() => setDetailsModalState((prev) => ({ ...prev, isOpen: false }))}
        tour={tour}
        pkg={detailsModalState.pkg}
        initialTab={detailsModalState.initialTab}
        onSelectPackage={(pkg) => setSelectedPackage(pkg)}
      />

      {/* Booking Options Modal */}
      <BookingOptionsModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        tour={tour}
        selectedPackage={selectedPackage}
        onSelectPackage={(pkg) => setSelectedPackage(pkg)}
        date={selectedDate}
        selectedTime={selectedTime}
        adults={0}
        childrenCount={0}
        onOpenPackageDetails={(pkg) => openPackageDetails(pkg, 'itinerary')}
        onConfirm={handleBookingConfirm}
      />
    </div>
  );
}
