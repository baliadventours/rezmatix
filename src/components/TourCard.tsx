import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star, Clock, Globe, CheckCircle2, ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';
import FormattedPrice from './FormattedPrice';
import { Tour } from '../types';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, updateDoc, arrayUnion, arrayRemove } from '@/src/lib/firebase';
import { useSettings } from '../lib/SettingsContext';
import { useAuth } from '../lib/AuthContext';

import SmartImage from './SmartImage';

interface TourCardProps {
  tour: Tour;
  index?: number;
  viewMode?: 'grid' | 'list';
  variant?: 'default' | 'minimal' | 'modern' | 'premium';
}

export default function TourCard({ tour, index = 0, viewMode = 'grid', variant = 'default' }: TourCardProps) {
  const { labels } = useSettings();
  const { user, profile, wishlist } = useAuth();
  const navigate = useNavigate();
  
  const isWishlisted = wishlist.includes(tour.id);
  const agentDiscount = profile?.role === 'agent' ? (profile.discountRate || 0) : 0;

  const basePrice = tour.discountPrice || tour.regularPrice;
  const agentPrice = agentDiscount > 0 ? basePrice * (1 - agentDiscount / 100) : null;

  const hasDiscount = tour.regularPrice && tour.discountPrice && (tour.regularPrice > tour.discountPrice);
  const discountPercent = hasDiscount ? Math.round(((tour.regularPrice - tour.discountPrice || 0) / (tour.regularPrice || 1)) * 105) : 0;

  // Filter labels for this tour
  const imageLabel = labels.find(l => l.id === tour.imageLabelId);
  const belowTitleLabel = labels.find(l => l.id === tour.belowTitleLabelId);
  const priceLabel = labels.find(l => l.id === tour.priceLabelId);

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      navigate('/login');
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    try {
      if (isWishlisted) {
        await updateDoc(userRef, {
          wishlist: arrayRemove(tour.id)
        });
      } else {
        await updateDoc(userRef, {
          wishlist: arrayUnion(tour.id)
        });
      }
    } catch (err) {
      console.error("Error updating wishlist:", err);
    }
  };

  if (variant === 'minimal') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.35 }}
        className="group"
      >
        <Link to={`/tour/${tour.slug || tour.id}`} className="block">
          <div className="relative aspect-square overflow-hidden rounded-2xl mb-3 bg-slate-100">
             <SmartImage 
               src={tour.featuredImage || tour.gallery?.[0]} 
               alt={tour.title}
               className="group-hover:scale-[1.03] transition-transform duration-500"
               aspectRatio="square"
             />
             <button
               onClick={toggleWishlist}
               aria-label={isWishlisted ? `Remove ${tour.title} from wishlist` : `Save ${tour.title} to wishlist`}
               className="absolute top-3 right-3 p-2 rounded-full bg-white/85 backdrop-blur-sm text-slate-700 hover:bg-white hover:text-rose-500 transition-colors"
             >
                <Heart className={cn("h-4 w-4", isWishlisted && "fill-rose-500 text-rose-500")} />
             </button>
          </div>
          <div className="flex justify-between items-start gap-3">
             <div className="min-w-0">
                <h4 className="font-semibold text-slate-900 group-hover:text-primary transition-colors line-clamp-1 text-sm">{tour.title}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{tour.duration}</p>
             </div>
             <p className="font-semibold text-slate-900 text-sm tabular-nums shrink-0"><FormattedPrice amount={tour.discountPrice || tour.regularPrice} /></p>
          </div>
        </Link>
      </motion.div>
    );
  }

  if (variant === 'modern') {
     return (
       <motion.div
         initial={{ opacity: 0, y: 16 }}
         whileInView={{ opacity: 1, y: 0 }}
         viewport={{ once: true }}
         transition={{ duration: 0.4 }}
         className="group relative bg-white rounded-2xl overflow-hidden border border-slate-200/80 hover:border-slate-300 hover:shadow-md transition-all duration-300"
       >
          <Link to={`/tour/${tour.slug || tour.id}`} className="block">
             <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                <SmartImage 
                  src={tour.featuredImage || tour.gallery?.[0]} 
                  alt={tour.title}
                  className="group-hover:scale-[1.03] transition-transform duration-500"
                />
                <button
                  onClick={toggleWishlist}
                  aria-label={isWishlisted ? `Remove ${tour.title} from wishlist` : `Save ${tour.title} to wishlist`}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-sm text-slate-600 hover:bg-white hover:text-rose-500 transition-colors"
                >
                  <Heart className={cn("h-4 w-4", isWishlisted && "fill-rose-500 text-rose-500")} />
                </button>
             </div>
             <div className="p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                   <span>{tour.duration}</span>
                   <span aria-hidden="true">·</span>
                   <span className="inline-flex items-center gap-1 text-slate-700 font-medium tabular-nums">
                     <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                     {tour.rating ? Number(tour.rating).toFixed(1) : '4.9'}
                   </span>
                </div>
                <h4 className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-primary transition-colors">{tour.title}</h4>
                <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                   <span className="text-xs text-slate-500">From</span>
                   <span className="font-semibold text-slate-900 text-base tabular-nums">
                     <FormattedPrice amount={tour.discountPrice || tour.regularPrice} />
                   </span>
                </div>
             </div>
          </Link>
       </motion.div>
     );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "40px" }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.2), ease: "easeOut" }}
      className="h-full"
    >
      <div className="group relative h-full flex flex-col bg-transparent">
        <Link 
          to={`/tour/${tour.slug || tour.id}`}
          className={cn(
            "flex flex-col h-full",
            viewMode === 'list' && "md:flex-row gap-6 md:items-center"
          )}
        >
          {/* Image Container */}
          <div className={cn(
            "relative overflow-hidden rounded-2xl bg-slate-100",
            viewMode === 'grid' ? "mb-3.5" : "md:w-72 shrink-0"
          )}>
            <SmartImage 
              src={tour.featuredImage || tour.gallery?.[0] || "https://picsum.photos/seed/placeholder/800/600"} 
              alt={tour.title} 
              className="group-hover:scale-[1.03] transition-transform duration-500"
              aspectRatio={viewMode === 'grid' ? "standard" : "video"}
              containerClassName="rounded-2xl"
              width={viewMode === 'grid' ? 600 : 400}
              priority={index < 4}
            />
            
            {/* Wishlist Button */}
            <button 
              onClick={toggleWishlist}
              aria-label={isWishlisted ? `Remove ${tour.title} from wishlist` : `Save ${tour.title} to wishlist`}
              className={cn(
                "absolute top-3 right-3 p-2 rounded-full backdrop-blur-sm transition-colors z-10",
                isWishlisted 
                  ? "bg-white text-rose-500 shadow-sm" 
                  : "bg-white/85 text-slate-700 hover:bg-white hover:text-rose-500"
              )}
            >
              <Heart className={cn("h-4 w-4", isWishlisted && "fill-current")} />
            </button>

            {/* Single quiet contextual tag only when explicitly set */}
            {(imageLabel || tour.isPopular || priceLabel) && (
              <div className="absolute top-3 left-3 z-10 pointer-events-none">
                <span className="inline-flex items-center rounded-md bg-white/92 backdrop-blur-sm px-2.5 py-1 text-[11px] font-medium text-slate-900 shadow-xs">
                  {imageLabel ? imageLabel.name : priceLabel ? priceLabel.name : 'Popular'}
                </span>
              </div>
            )}
          </div>

          {/* Content Area */}
          <div className={cn(
            "flex flex-col flex-1 justify-between space-y-3",
            viewMode === 'list' && "py-1"
          )}>
            <div className="space-y-1.5">
              {/* Unboxed inline metadata row */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span>{tour.duration || 'Full Day'}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>English</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1 text-slate-700 font-medium tabular-nums">
                  <Star className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />
                  {tour.rating ? Number(tour.rating).toFixed(1) : '4.9'}
                </span>
              </div>

              <h3 className={cn(
                "font-semibold text-slate-900 leading-snug tracking-[-0.01em] group-hover:text-primary transition-colors",
                viewMode === 'grid' ? "text-[15px] line-clamp-2" : "text-lg line-clamp-1"
              )}>
                {tour.title}
              </h3>

              {belowTitleLabel && (
                <p className="text-xs font-medium text-slate-500">
                  {belowTitleLabel.name}
                </p>
              )}

              {viewMode === 'list' && tour.description && (
                <p className="text-slate-500 text-sm leading-relaxed line-clamp-2 pr-8 pt-1">{tour.description}</p>
              )}
            </div>
            
            {/* Pricing and Restrained Action Row */}
            <div className={cn(
              "flex items-end justify-between gap-3 pt-3 border-t border-slate-100",
              viewMode === 'list' && "pt-4"
            )}>
              <div className="flex flex-col min-w-0">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className={cn(
                    "font-semibold tracking-tight tabular-nums shrink-0",
                    viewMode === 'list' ? "text-xl" : "text-[17px]",
                    agentPrice ? "text-primary" : "text-slate-900"
                  )}>
                    <FormattedPrice amount={agentPrice || basePrice} />
                  </span>
                  <span className="text-xs text-slate-500 shrink-0">/ person</span>
                </div>
                {agentPrice ? (
                   <div className="flex items-center gap-1.5 mt-0.5 text-xs tabular-nums">
                      <span className="font-medium text-primary">Agent rate</span>
                      <span className="text-slate-400 line-through">
                        <FormattedPrice amount={basePrice} />
                      </span>
                   </div>
                ) : tour.regularPrice && tour.discountPrice && (tour.regularPrice > tour.discountPrice) ? (
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs tabular-nums">
                    <span className="text-slate-400 line-through">
                      <FormattedPrice amount={tour.regularPrice} />
                    </span>
                    <span className="font-medium text-emerald-700">
                      Save {discountPercent}%
                    </span>
                  </div>
                ) : null}
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 group-hover:border-slate-900 group-hover:bg-slate-900 group-hover:text-white transition-colors shrink-0">
                <span>View</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </Link>
      </div>
    </motion.div>
  );
}

