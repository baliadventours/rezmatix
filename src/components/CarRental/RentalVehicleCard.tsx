import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Briefcase, 
  Fuel, 
  Check, 
  Star, 
  ChevronRight,
  ChevronLeft,
  Zap,
  Wind,
  ArrowRight
} from 'lucide-react';
import { RentalVehicle, RentalServiceMode } from '../../types';
import FormattedPrice from '../FormattedPrice';
import SmartImage from '../SmartImage';
import { cn } from '../../lib/utils';

interface RentalVehicleCardProps {
  vehicle: RentalVehicle;
  activeMode?: RentalServiceMode;
  onBook: (vehicle: RentalVehicle, mode: RentalServiceMode) => void;
  className?: string;
}

export default function RentalVehicleCard({
  vehicle,
  activeMode = 'with_driver',
  onBook,
  className,
}: RentalVehicleCardProps) {
  const [localMode, setLocalMode] = useState<RentalServiceMode>(activeMode);
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);

  // Sync mode if parent activeMode changes
  React.useEffect(() => {
    setLocalMode(activeMode);
  }, [activeMode]);

  const allPhotos = React.useMemo(() => {
    const list = [
      ...(vehicle.featuredImage ? [vehicle.featuredImage] : []),
      ...(vehicle.images || [])
    ];
    return Array.from(new Set(list));
  }, [vehicle.featuredImage, vehicle.images]);

  const hasMultiplePhotos = allPhotos.length > 1;

  const withDriverPricing = vehicle.pricing?.withDriver;
  const selfDrivePricing = vehicle.pricing?.selfDrive;

  const isWithDriverAvailable = withDriverPricing?.enabled !== false;
  const isSelfDriveAvailable = selfDrivePricing?.enabled === true;

  // Selected mode fallback
  const effectiveMode: RentalServiceMode = 
    localMode === 'self_drive' && !isSelfDriveAvailable
      ? 'with_driver'
      : localMode === 'with_driver' && !isWithDriverAvailable
      ? 'self_drive'
      : localMode;

  const displayRate = effectiveMode === 'with_driver'
    ? (withDriverPricing?.fullDayPrice || withDriverPricing?.halfDayPrice || 48)
    : (selfDrivePricing?.dailyPrice || 25);

  const durationText = effectiveMode === 'with_driver'
    ? (withDriverPricing?.fullDayPrice ? '/10h day' : '/half day')
    : '/24h day';

  const categoryLabelMap: Record<string, string> = {
    standard_mpv: 'Family MPV',
    executive: 'Executive',
    luxury_vip: 'Luxury VIP',
    minibus: 'Minibus / Van',
    economy: 'City Compact',
  };

  const categoryBadge = categoryLabelMap[vehicle.category] || vehicle.category.replace('_', ' ');

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPhotoIdx(prev => (prev === 0 ? allPhotos.length - 1 : prev - 1));
  };

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentPhotoIdx(prev => (prev === allPhotos.length - 1 ? 0 : prev + 1));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "50px" }}
      transition={{ duration: 0.3 }}
      onClick={() => onBook(vehicle, effectiveMode)}
      className={cn(
        "group relative bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 hover:border-slate-300 hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer",
        className
      )}
    >
      <div>
        {/* Sleek Photo Container - matching TourCard radius & ratio */}
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-gray-100 select-none mb-3">
          <SmartImage
            src={allPhotos[currentPhotoIdx] || vehicle.featuredImage}
            alt={`${vehicle.name} - Photo ${currentPhotoIdx + 1}`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />

          {/* Subtle Scrim for readable badges */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 pointer-events-none" />

          {/* Top-Left Category Tag */}
          <div className="absolute top-3 left-3 z-10 pointer-events-none">
            <span className="rounded-md bg-white/95 backdrop-blur-sm px-2 py-0.5 text-[10px] font-semibold text-slate-900 shadow-xs">
              {categoryBadge}
            </span>
          </div>

          {/* Bottom Vehicle Identity */}
          <div className="absolute bottom-2 left-2.5 z-10 pointer-events-none">
            <span className="text-[10px] font-bold text-white/95 drop-shadow-sm uppercase tracking-wide">
              {vehicle.brand} {vehicle.year ? `· ${vehicle.year}` : ''}
            </span>
          </div>

          {/* Carousel Arrows on Hover */}
          {hasMultiplePhotos && (
            <>
              <button
                type="button"
                onClick={handlePrevPhoto}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNextPhoto}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              {/* Dot Indicators */}
              <div className="absolute bottom-2 right-2.5 flex items-center gap-1 z-10 px-1.5 py-0.5 rounded-full bg-black/40 backdrop-blur-xs">
                {allPhotos.map((_, pIdx) => (
                  <span
                    key={pIdx}
                    className={cn(
                      "h-1 rounded-full transition-all duration-200",
                      currentPhotoIdx === pIdx ? "w-3 bg-white" : "w-1 bg-white/50"
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Content Area - streamlined space-y-2 */}
        <div className="space-y-2 text-left">
          {/* Title Row + Micro Service Mode Switcher */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="font-black text-gray-900 text-base leading-snug group-hover:text-primary transition-colors line-clamp-1">
                {vehicle.name}
              </h3>
              {vehicle.model && vehicle.model !== vehicle.name && (
                <p className="text-[11px] text-gray-400 font-medium truncate mt-0.5">
                  {vehicle.model}
                </p>
              )}
            </div>

            {/* Micro Toggle when both modes available */}
            {isWithDriverAvailable && isSelfDriveAvailable && (
              <div 
                className="inline-flex items-center p-0.5 bg-gray-100 rounded-lg text-[9px] font-black shrink-0 border border-gray-200/60"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setLocalMode('with_driver')}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    effectiveMode === 'with_driver' 
                      ? "bg-white text-gray-950 shadow-xs" 
                      : "text-gray-400 hover:text-gray-700"
                  )}
                >
                  Driver
                </button>
                <button
                  type="button"
                  onClick={() => setLocalMode('self_drive')}
                  className={cn(
                    "px-2 py-0.5 rounded-md transition-all cursor-pointer",
                    effectiveMode === 'self_drive' 
                      ? "bg-white text-gray-950 shadow-xs" 
                      : "text-gray-400 hover:text-gray-700"
                  )}
                >
                  Self
                </button>
              </div>
            )}
          </div>

          {/* Clean Specs Row - unboxed typographic separators matching TourCard */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-gray-500 font-bold">
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span>{vehicle.passengerCapacity} Seats</span>
            </div>
            <span className="text-gray-300">·</span>
            <div className="flex items-center gap-1 capitalize">
              <Zap className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span>{vehicle.transmission === 'automatic' ? 'Auto' : 'Manual'}</span>
            </div>
            <span className="text-gray-300">·</span>
            <div className="flex items-center gap-1 capitalize">
              <Fuel className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span>{vehicle.fuelType || 'Petrol'}</span>
            </div>
            {vehicle.hasAC && (
              <>
                <span className="text-gray-300">·</span>
                <div className="flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span>AC</span>
                </div>
              </>
            )}
            {vehicle.luggageCapacity ? (
              <>
                <span className="text-gray-300">·</span>
                <div className="flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span>{vehicle.luggageCapacity} Bags</span>
                </div>
              </>
            ) : null}
          </div>

          {/* Quiet 1-Line Key Inclusion Highlight */}
          <div className="flex items-center gap-1.5 text-[11px] text-gray-600 font-medium pt-0.5">
            <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5] shrink-0" />
            <span className="truncate">
              {effectiveMode === 'with_driver'
                ? 'English Chauffeur, Petrol & Hotel Pick-up'
                : '24h Rental · Unlimited KM · Insurance included'}
            </span>
          </div>
        </div>
      </div>

      {/* Pricing & CTA Footer */}
      <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 tabular-nums">
        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1 flex-wrap">
            <span className="font-bold tracking-tight text-slate-950 text-base sm:text-lg shrink-0">
              <FormattedPrice amount={displayRate} />
            </span>
            <span className="text-[11px] font-medium text-slate-500 shrink-0">
              {durationText}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 truncate">
            {effectiveMode === 'with_driver' ? 'Chauffeur charter' : 'Self-drive hire'} · ★ {Number(vehicle.rating || 5.0).toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBook(vehicle, effectiveMode);
          }}
          className="inline-flex items-center gap-1.5 bg-slate-950 text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:bg-primary transition-colors shrink-0 cursor-pointer"
        >
          <span>Select</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
