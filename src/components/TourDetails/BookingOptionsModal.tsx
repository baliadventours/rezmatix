import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Minus,
  Plus,
  Clock,
} from 'lucide-react';
import { Tour, TourPackage, PricingTier } from '../../types';
import { cn } from '../../lib/utils';
import FormattedPrice from '../FormattedPrice';
import {
  getEffectiveCutOffHours,
  isDateFullyCutOff,
  isSlotCutOff,
} from '../../lib/cutOffUtils';

interface BookingOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  tour: Tour;
  selectedPackage: TourPackage | null;
  onSelectPackage: (pkg: TourPackage) => void;
  date: string;
  selectedTime: string;
  adults: number;
  childrenCount: number;
  onOpenPackageDetails: (pkg: TourPackage) => void;
  onConfirm: (payload: {
    pkg: TourPackage;
    date: string;
    time: string;
    adults: number;
    children: number;
  }) => void;
  confirmLabel?: string;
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

export default function BookingOptionsModal({
  isOpen,
  onClose,
  tour,
  selectedPackage,
  onSelectPackage,
  date,
  selectedTime,
  adults,
  childrenCount,
  onOpenPackageDetails,
  onConfirm,
  confirmLabel = 'Book now',
}: BookingOptionsModalProps) {
  const packages: TourPackage[] = useMemo(() => {
    if (tour.packages && tour.packages.length > 0) return tour.packages;
    return [
      {
        name: tour.title || 'Standard Package',
        details: tour.description || '',
        inclusions: tour.inclusions || [],
        exclusions: tour.exclusions || [],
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

  const [localPkg, setLocalPkg] = useState<TourPackage>(() => selectedPackage || packages[0]);
  const [localDate, setLocalDate] = useState<string>(() => date || quickDates[0] || '');
  const [localTime, setLocalTime] = useState<string>(() => selectedTime || tour.timeSlots?.[0] || '');
  const [localAdults, setLocalAdults] = useState<number>(() => adults);
  const [localChildren, setLocalChildren] = useState<number>(() => childrenCount);
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() =>
    date ? new Date(date + 'T00:00:00') : new Date()
  );

  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const nextPkg = selectedPackage || packages[0];
      setLocalPkg(nextPkg);
      setLocalDate(date || quickDates[0] || '');
      const validTime =
        selectedTime ||
        (tour.timeSlots && tour.timeSlots.length > 0
          ? tour.timeSlots.find((t) => !isSlotCutOff(date || quickDates[0] || '', t, cutOffHours)) ||
            tour.timeSlots[0]
          : '');
      setLocalTime(validTime);
      setLocalAdults(adults);
      setLocalChildren(childrenCount);
      setShowCalendar(false);
    }
  }, [isOpen, selectedPackage, packages, date, selectedTime, adults, childrenCount, quickDates, tour.timeSlots, cutOffHours]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const activePkgIndex = Math.max(
    0,
    packages.findIndex((p) => p.name === localPkg.name)
  );

  const scrollToPackageIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(packages.length - 1, idx));
    const target = packages[clamped];
    if (target) {
      setLocalPkg(target);
      onSelectPackage(target);
    }
    if (carouselRef.current) {
      const cardEl = carouselRef.current.children[clamped] as HTMLElement | undefined;
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  };

  const getPkgStartingRate = (pkg: TourPackage) => {
    if (pkg.tiers && pkg.tiers.length > 0) {
      const valid = pkg.tiers.map((t) => Number(t.adultPrice)).filter((n) => !isNaN(n) && n > 0);
      if (valid.length > 0) return Math.min(...valid);
    }
    return Number((pkg as any).price || (pkg as any).regularPrice || tour.discountPrice || tour.regularPrice) || 0;
  };

  const pkgTiers: PricingTier[] = Array.isArray(localPkg.tiers) && localPkg.tiers.length > 0
    ? localPkg.tiers
    : [
        {
          minParticipants: 1,
          maxParticipants: 99,
          adultPrice: getPkgStartingRate(localPkg),
          childPrice: Math.round(getPkgStartingRate(localPkg) * 0.75),
        },
      ];

  const isMultiTier = pkgTiers.length > 1;
  const totalPax = localAdults + localChildren;

  // Determine active tier when totalPax > 0
  const matchedTier = useMemo(() => {
    if (totalPax <= 0) return null;
    const sorted = [...pkgTiers].sort((a, b) => a.minParticipants - b.minParticipants);
    return (
      sorted.find((t) => totalPax >= t.minParticipants && totalPax <= t.maxParticipants) ||
      (totalPax < sorted[0].minParticipants ? sorted[0] : sorted[sorted.length - 1])
    );
  }, [pkgTiers, totalPax]);

  const computedTotal = useMemo(() => {
    if (totalPax <= 0 || !matchedTier) return 0;
    return localAdults * (matchedTier.adultPrice || 0) + localChildren * (matchedTier.childPrice || 0);
  }, [totalPax, matchedTier, localAdults, localChildren]);

  const minRequiredForPkg = useMemo(
    () => Math.min(...pkgTiers.map((t) => Math.max(1, Number(t.minParticipants) || 1))),
    [pkgTiers]
  );

  if (!isOpen) return null;

  const isValidSelection =
    Boolean(localDate) &&
    totalPax >= minRequiredForPkg &&
    !isDateFullyCutOff(localDate, tour.timeSlots, cutOffHours) &&
    (!tour.timeSlots || tour.timeSlots.length === 0 || (Boolean(localTime) && !isSlotCutOff(localDate, localTime, cutOffHours)));

  const formatTierLabel = (tier: PricingTier) => {
    if (tier.label && tier.label.trim()) return tier.label.trim();
    const minP = Math.max(1, tier.minParticipants);
    const maxP = tier.maxParticipants;
    if (maxP >= 99) return `Group of ${minP}+ (Price Per Person)`;
    if (minP === maxP) return `${minP} Traveler${minP > 1 ? 's' : ''} (Price Per Person)`;
    return `Group of ${minP}\u2013${maxP} (Price Per Person)`;
  };

  const handleTierDelta = (tier: PricingTier, delta: number) => {
    const tierMin = Math.max(1, Number(tier.minParticipants) || 1);
    const tierMax = Number(tier.maxParticipants) || 99;
    const isCurrentlyThisTier =
      totalPax > 0 && totalPax >= tierMin && totalPax <= tierMax;

    if (delta > 0) {
      if (!isCurrentlyThisTier) {
        setLocalAdults(tierMin);
        setLocalChildren(0);
      } else {
        const nextTotal = totalPax + 1;
        if (nextTotal <= tierMax) {
          setLocalAdults(localAdults + 1);
        }
      }
    } else if (isCurrentlyThisTier) {
      const nextTotal = totalPax - 1;
      if (nextTotal < tierMin) {
        setLocalAdults(0);
        setLocalChildren(0);
      } else if (localChildren > 0) {
        setLocalChildren(localChildren - 1);
      } else {
        setLocalAdults(Math.max(0, localAdults - 1));
      }
    }
  };

  const displayedDateChips = (() => {
    if (localDate && !quickDates.includes(localDate)) {
      return [...quickDates.slice(0, 2), localDate];
    }
    return quickDates;
  })();

  return (
    <div
      className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4 text-left"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-options-modal-title"
    >
      <div
        className="w-full sm:max-w-[560px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="relative flex items-center justify-center px-5 py-4 border-b border-slate-100 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking options"
            className="absolute left-4 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <h2
            id="booking-options-modal-title"
            className="text-sm sm:text-base font-semibold text-slate-950 tracking-tight"
          >
            Booking options
          </h2>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto bg-slate-50/70 p-4 sm:p-5 space-y-4">
          {/* 1. Package Carousel Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">
                Select package ({packages.length} available)
              </span>
              {packages.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {activePkgIndex + 1} / {packages.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => scrollToPackageIndex(activePkgIndex - 1)}
                      disabled={activePkgIndex <= 0}
                      aria-label="Previous package"
                      className="h-7 w-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-950 disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToPackageIndex(activePkgIndex + 1)}
                      disabled={activePkgIndex >= packages.length - 1}
                      aria-label="Next package"
                      className="h-7 w-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-slate-950 disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div
              ref={carouselRef}
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1"
            >
              {packages.map((pkgItem, idx) => {
                const isSelected = localPkg.name === pkgItem.name;
                const pkgPrice = getPkgStartingRate(pkgItem);
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setLocalPkg(pkgItem);
                      onSelectPackage(pkgItem);
                    }}
                    className={cn(
                      'snap-start shrink-0 rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-all cursor-pointer',
                      packages.length === 1 ? 'w-full' : 'w-[250px] sm:w-[270px]',
                      isSelected
                        ? 'border-primary bg-primary/[0.03] ring-1 ring-inset ring-primary/25'
                        : 'border-slate-200/90 bg-white hover:border-slate-300'
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          {isSelected && (
                            <span className="h-4 w-4 rounded-full bg-primary text-white flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          )}
                          <h3 className="text-xs sm:text-sm font-semibold text-slate-950 leading-snug line-clamp-2">
                            {pkgItem.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenPackageDetails(pkgItem);
                          }}
                          className="text-[11px] font-medium text-slate-700 hover:text-primary whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          Details <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex flex-col gap-1 text-[11px] text-slate-500">
                        <span>Free cancellation (24h)</span>
                        <span>Instant confirmation</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 tabular-nums">
                      <div className="text-xs text-slate-600">
                        From{' '}
                        <span className="font-bold text-sm text-slate-950">
                          <FormattedPrice amount={pkgPrice} />
                        </span>
                      </div>
                      <span
                        className={cn(
                          'px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors',
                          isSelected
                            ? 'bg-primary text-white'
                            : 'bg-slate-100 text-slate-700'
                        )}
                      >
                        {isSelected ? 'Selected' : 'Tap to select'}
                      </span>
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
                    aria-label={`Select package ${idx + 1}`}
                    onClick={() => scrollToPackageIndex(idx)}
                    className={cn(
                      'h-1.5 rounded-full transition-all cursor-pointer',
                      idx === activePkgIndex ? 'w-5 bg-primary' : 'w-1.5 bg-slate-300'
                    )}
                  />
                ))}
              </div>
            )}
          </div>

          {/* 2. Date & Departure Time Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <p className="text-xs text-slate-500">Please select a participation date</p>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-950">Check availability</h3>
              <button
                type="button"
                onClick={() => setShowCalendar(!showCalendar)}
                className="text-xs font-medium text-slate-700 hover:text-primary inline-flex items-center gap-1 cursor-pointer tabular-nums"
              >
                {localDate ? formatChipDate(localDate) : 'Choose date'}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {displayedDateChips.map((dStr) => {
                const isSelected = localDate === dStr;
                return (
                  <button
                    key={dStr}
                    type="button"
                    onClick={() => {
                      setLocalDate(dStr);
                      setShowCalendar(false);
                    }}
                    className={cn(
                      'py-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer tabular-nums whitespace-nowrap',
                      isSelected
                        ? 'border-primary text-primary bg-primary/[0.04]'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    )}
                  >
                    {formatChipDate(dStr)}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowCalendar(!showCalendar)}
                className={cn(
                  'py-1.5 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
                  showCalendar
                    ? 'border-primary text-primary bg-primary/[0.04]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                )}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>More Date</span>
              </button>
            </div>

            {/* Inline Monthly Calendar */}
            {showCalendar && (
              <div className="pt-2 border-t border-slate-100">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2 max-w-[272px]">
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
                      className="h-7 w-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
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
                      className="h-7 w-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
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
                        cells.push(<div key={`empty-${i}`} />);
                      }
                      for (let d = 1; d <= daysInMonth; d++) {
                        const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                        const isPast = new Date(year, month, d) < today;
                        const isCutOff = isDateFullyCutOff(dStr, tour.timeSlots, cutOffHours);
                        const isDisabled = isPast || isCutOff;
                        const isSelected = localDate === dStr;

                        cells.push(
                          <button
                            key={d}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => {
                              setLocalDate(dStr);
                              setShowCalendar(false);
                            }}
                            className={cn(
                              'h-8 rounded-lg text-xs font-medium flex items-center justify-center transition-colors cursor-pointer',
                              isSelected
                                ? 'bg-primary text-white font-semibold'
                                : isDisabled
                                  ? 'text-slate-300 line-through cursor-not-allowed'
                                  : 'bg-white text-slate-800 border border-slate-200/70 hover:border-primary/60'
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
              </div>
            )}

            {/* Departure Time Slots (if configured on tour) */}
            {tour.timeSlots && tour.timeSlots.length > 0 && (
              <div className="pt-2.5 border-t border-slate-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Departure time</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tour.timeSlots.map((slot) => {
                    const cutOff = Boolean(localDate && isSlotCutOff(localDate, slot, cutOffHours));
                    const isSelected = localTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={cutOff}
                        onClick={() => setLocalTime(slot)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-primary text-white border-primary'
                            : cutOff
                              ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed line-through'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-primary/60'
                        )}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. Tier / Guest Quantity Rows */}
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            {isMultiTier ? (
              <>
                {pkgTiers.map((tier, idx) => {
                  const tierMin = Math.max(1, Number(tier.minParticipants) || 1);
                  const tierMax = Number(tier.maxParticipants) || 99;
                  const isActiveTier =
                    totalPax > 0 && totalPax >= tierMin && totalPax <= tierMax;
                  const rowCount = isActiveTier ? totalPax : 0;

                  return (
                    <div
                      key={idx}
                      className="px-4 py-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-950">
                          {formatTierLabel(tier)}
                        </p>
                        {isActiveTier && tierMin > 1 && (
                          <p className="text-[11px] font-medium text-primary mt-0.5 tabular-nums">
                            Minimum {tierMin} participants
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="text-sm font-semibold text-slate-950">
                          <FormattedPrice amount={tier.adultPrice || 0} />
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleTierDelta(tier, -1)}
                            disabled={rowCount === 0}
                            aria-label={`Decrease guests for ${formatTierLabel(tier)}`}
                            className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold text-slate-950">
                            {rowCount}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTierDelta(tier, 1)}
                            disabled={isActiveTier && tierMax < 99 && totalPax >= tierMax}
                            aria-label={`Increase guests for ${formatTierLabel(tier)}`}
                            className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {matchedTier && matchedTier.childPrice > 0 && totalPax > 0 && (
                  <div className="px-4 py-3 bg-slate-50/70 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-700">
                        Include Children (Age 2&ndash;11)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Child rate applied within selected group tier
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="text-xs font-semibold text-slate-800">
                        <FormattedPrice amount={matchedTier.childPrice} />
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (localChildren > 0 && localAdults > 1) {
                              setLocalChildren(localChildren - 1);
                              setLocalAdults(localAdults + 1);
                            } else if (localChildren > 0) {
                              setLocalChildren(localChildren - 1);
                            }
                          }}
                          disabled={localChildren === 0}
                          aria-label="Decrease children"
                          className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-semibold text-slate-900">
                          {localChildren}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (localAdults > 1) {
                              setLocalAdults(localAdults - 1);
                              setLocalChildren(localChildren + 1);
                            }
                          }}
                          disabled={localAdults <= 1}
                          aria-label="Convert one adult spot to child"
                          className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 disabled:opacity-35 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Single Tier Adults Row */}
                <div className="px-4 py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-950">
                      Adults (Price Per Person)
                    </p>
                    {minRequiredForPkg > 1 && localAdults > 0 && (
                      <p className="text-[11px] font-medium text-primary mt-0.5 tabular-nums">
                        Minimum {minRequiredForPkg} participants
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span className="text-sm font-semibold text-slate-950">
                      <FormattedPrice amount={pkgTiers[0]?.adultPrice || 0} />
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (localAdults <= minRequiredForPkg && localChildren === 0) {
                            setLocalAdults(0);
                          } else {
                            setLocalAdults(Math.max(0, localAdults - 1));
                          }
                        }}
                        disabled={localAdults === 0}
                        aria-label="Decrease adults"
                        className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold text-slate-950">
                        {localAdults}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (localAdults === 0) {
                            setLocalAdults(Math.max(1, minRequiredForPkg));
                          } else {
                            const maxCap = Number(pkgTiers[0]?.maxParticipants) || 99;
                            if (maxCap >= 99 || totalPax < maxCap) {
                              setLocalAdults(localAdults + 1);
                            }
                          }
                        }}
                        aria-label="Increase adults"
                        className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Children Row if childPrice > 0 */}
                {(pkgTiers[0]?.childPrice || 0) > 0 && (
                  <div className="px-4 py-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-950">
                        Children (Age 2&ndash;11)
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="text-sm font-semibold text-slate-950">
                        <FormattedPrice amount={pkgTiers[0]?.childPrice || 0} />
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setLocalChildren(Math.max(0, localChildren - 1))}
                          disabled={localChildren === 0}
                          aria-label="Decrease children"
                          className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold text-slate-950">
                          {localChildren}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (localAdults === 0) {
                              setLocalAdults(1);
                            }
                            setLocalChildren(localChildren + 1);
                          }}
                          aria-label="Increase children"
                          className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="border-t border-slate-200/80 bg-white px-5 py-4 space-y-3 shrink-0">
          {totalPax === 0 || !localDate ? (
            <p className="text-lg font-bold text-slate-950">Select date &amp; guests</p>
          ) : (
            <div className="flex items-baseline justify-between gap-3 tabular-nums">
              <span className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
                <FormattedPrice amount={computedTotal} />
              </span>
              <span className="text-xs font-medium text-slate-500">
                {totalPax} traveler{totalPax > 1 ? 's' : ''}
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={!isValidSelection}
            onClick={() => {
              if (!isValidSelection) return;
              onConfirm({
                pkg: localPkg,
                date: localDate,
                time: localTime,
                adults: localAdults,
                children: localChildren,
              });
            }}
            className="w-full py-3.5 rounded-xl bg-primary hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold transition-all cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
