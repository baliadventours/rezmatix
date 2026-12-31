import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  Car, 
  Users, 
  Briefcase, 
  Fuel, 
  ArrowRight, 
  ShieldCheck, 
  Check, 
  UserCheck, 
  Key, 
  Star, 
  ChevronRight,
  Zap,
  Clock,
  Compass,
  CheckCircle2
} from 'lucide-react';
import { RentalVehicle, RentalCategory, RentalServiceMode } from '../../types';
import { getRentalVehicles } from '../../lib/carRentalService';
import { useSettings } from '../../lib/SettingsContext';
import { useTenant } from '../../lib/TenantContext';
import RentalBookingModal from '../CarRental/RentalBookingModal';
import RentalVehicleCard from '../CarRental/RentalVehicleCard';
import { cn } from '../../lib/utils';

export default function CarRentalShowcase() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { tenantId } = useTenant();

  const [vehicles, setVehicles] = useState<RentalVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeMode, setActiveMode] = useState<RentalServiceMode>('with_driver');

  // Selected vehicle for booking modal
  const [bookingVehicle, setBookingVehicle] = useState<RentalVehicle | null>(null);

  const isModuleEnabled = settings?.carRentalModule?.enabled ?? true;
  const isHomepageShowcaseEnabled = (settings?.carRentalModule?.showOnHomepage ?? true) && isModuleEnabled;

  const sectionTitle = settings?.carRentalModule?.moduleTitle || "Private Car Rentals & Chauffeur Charters";
  const sectionSubtitle = settings?.carRentalModule?.moduleSubtitle || "Explore Bali at your own pace with clean modern fleet vehicles and licensed private drivers.";

  useEffect(() => {
    async function loadFleet() {
      try {
        setLoading(true);
        const data = await getRentalVehicles(tenantId);
        setVehicles(data.filter(v => v.status !== 'hidden'));
      } catch (err) {
        console.error('Error loading rental fleet:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFleet();
  }, [tenantId]);

  const categories = useMemo(() => {
    const list: { id: string; label: string }[] = [
      { id: 'all', label: 'All Fleet' },
      { id: 'standard_mpv', label: 'Family MPV' },
      { id: 'executive', label: 'Executive' },
      { id: 'luxury_vip', label: 'Luxury VIP' },
      { id: 'minibus', label: 'Minibus / Van' },
      { id: 'economy', label: 'City Compact' },
    ];
    return list;
  }, []);

  const filteredVehicles = useMemo(() => {
    let list = vehicles;
    if (selectedCategory !== 'all') {
      list = list.filter(v => v.category === selectedCategory);
    }
    return list;
  }, [vehicles, selectedCategory]);

  if (!isHomepageShowcaseEnabled) return null;

  return (
    <section id="car-rental-showcase" className="py-16 md:py-20 bg-white relative overflow-hidden border-y border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-6">
          <div className="max-w-2xl text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-2">
              Chauffeur &amp; Fleet Rental
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold text-slate-950 tracking-tight leading-tight">
              {sectionTitle}
            </h2>
            <p className="text-sm md:text-base text-slate-500 mt-2">
              {sectionSubtitle}
            </p>
          </div>

          {/* Service Mode Toggle Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 self-start md:self-auto bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setActiveMode('with_driver')}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                activeMode === 'with_driver'
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <UserCheck className="w-3.5 h-3.5 text-slate-700" />
              <span>With Driver &amp; Fuel</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('self_drive')}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                activeMode === 'self_drive'
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Key className="w-3.5 h-3.5 text-slate-700" />
              <span>Self-Drive</span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-6 text-left">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border cursor-pointer",
                selectedCategory === cat.id
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Fleet Display Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="bg-slate-50/70 rounded-2xl p-12 text-center border border-slate-200/80">
            <Car className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">No vehicles found in this category</h3>
            <p className="text-xs text-slate-500 mt-1">Please choose another category or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVehicles.map((vehicle) => (
              <RentalVehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                activeMode={activeMode}
                onBook={(v, mode) => {
                  setActiveMode(mode);
                  setBookingVehicle(v);
                }}
              />
            ))}
          </div>
        )}

        {/* Value Prop Highlights Bar */}
        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-6 py-6 px-6 bg-slate-50/70 rounded-2xl border border-slate-200/80 text-left">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Full Insurance</h4>
              <p className="text-xs text-slate-500 mt-0.5">Collision &amp; liability protected</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <UserCheck className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Licensed Drivers</h4>
              <p className="text-xs text-slate-500 mt-0.5">Experienced &amp; English-fluent</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Free Cancellation</h4>
              <p className="text-xs text-slate-500 mt-0.5">Up to 24 hours prior</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Sanitized Fleet</h4>
              <p className="text-xs text-slate-500 mt-0.5">Inspected &amp; AC checked daily</p>
            </div>
          </div>
        </div>

        {/* View All Fleet Footer CTA */}
        <div className="mt-8 text-center">
          <Link
            to="/rentals"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
          >
            <span>View All Fleet &amp; Custom Charters</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Booking Modal */}
      {bookingVehicle && (
        <RentalBookingModal
          isOpen={!!bookingVehicle}
          onClose={() => setBookingVehicle(null)}
          vehicle={bookingVehicle}
          initialMode={activeMode}
        />
      )}
    </section>
  );
}

