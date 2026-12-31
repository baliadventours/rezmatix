import { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, limit } from '@/src/lib/firebase';
import { Tour } from '../../types';
import TourCard from '../TourCard';
import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useSettings } from '../../lib/SettingsContext';

export default function TopRatedTours() {
  const [tours, setTours] = useState<Tour[]>([]);
  const { settings, builderSettings } = useSettings();

  const guestFavsBlock = builderSettings?.blocks?.find(b => b.id === 'guestFavorites');
  const themeMode = settings?.themeMode || 'default';
  const styleId = guestFavsBlock?.design || (themeMode === 'custom' ? settings?.sectionStyles?.guestFavorites : 'default') || 'default';

  useEffect(() => {
    // Fetch active tours and filter/sort client-side to prevent composite index errors
    const q = query(collection(db, 'tours'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allTours = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as Tour))
        .filter(t => {
          const st = (t.status || 'published').toLowerCase();
          return st !== 'draft' && st !== 'archived';
        });
      
      const guestFavsBlock = builderSettings?.blocks?.find(b => b.id === 'guestFavorites');
      if (guestFavsBlock?.tourIds && guestFavsBlock.tourIds.length > 0) {
        const selected = guestFavsBlock.tourIds
          .map(id => allTours.find(t => t.id === id))
          .filter((t): t is Tour => !!t);
        setTours(selected);
      } else {
        let ratedTours = allTours
          .filter(t => (t.rating ?? 4.9) >= 4.5)
          .sort((a, b) => (b.rating ?? 4.9) - (a.rating ?? 4.9));
        
        if (ratedTours.length === 0) {
          ratedTours = allTours;
        }
        setTours(ratedTours.slice(0, 8));
      }
    }, (error) => {
      console.error("Error in TopRatedTours onSnapshot:", error);
    });
    return unsubscribe;
  }, [builderSettings]);

  const headline = (guestFavsBlock?.headline && guestFavsBlock.headline.trim()) ? guestFavsBlock.headline.trim() : "Guest Favorites";
  const subheadline = (guestFavsBlock?.subheadline && guestFavsBlock.subheadline.trim())
    ? guestFavsBlock.subheadline.trim()
    : ((guestFavsBlock?.description && guestFavsBlock.description.trim()) ? guestFavsBlock.description.trim() : "The most loved tours by our explorers");
  const badgeText = (guestFavsBlock?.badge && guestFavsBlock.badge.trim()) ? guestFavsBlock.badge.trim() : "Top rated experiences";

  const renderContent = () => {
    switch (styleId) {
      case 'airbnb-classic':
      case 'airbnb-fluid':
        return (
          <section className="container mx-auto px-4 py-16 lg:px-8 border-t border-slate-200/70">
            <h2 className="text-2xl font-semibold text-slate-950 tracking-tight mb-1.5">{headline}</h2>
            {subheadline && <p className="text-sm text-slate-500 mb-8">{subheadline}</p>}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {tours.slice(0, 4).map((tour, index) => (
                <TourCard key={tour.id} tour={tour} index={index} variant="minimal" />
              ))}
            </div>
          </section>
        );

      case 'modern-dark':
      case 'modern-glass':
        return (
          <section className="py-20 overflow-hidden relative">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                <div>
                  <span className="text-slate-500 font-semibold text-xs uppercase tracking-[0.14em]">Highly Rated</span>
                  <h2 className="text-3xl md:text-4xl font-semibold text-slate-950 tracking-tight mt-2">{headline}</h2>
                </div>
                <p className="max-w-sm text-sm text-slate-500 leading-relaxed">{subheadline}</p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {tours.map((tour, index) => (
                  <TourCard key={tour.id} tour={tour} index={index} variant="modern" />
                ))}
              </div>
            </div>
          </section>
        );

      case 'minimal-grid':
      case 'minimal-type':
        return (
          <section className="container mx-auto px-4 py-20 lg:px-8 border-y border-slate-200/70">
            <div className="grid lg:grid-cols-[1fr,3fr] gap-14">
              <div className="sticky top-24 h-fit">
                <h2 className="text-3xl font-semibold text-slate-950 tracking-tight mb-3 leading-tight">{headline}</h2>
                <p className="text-sm text-slate-500 leading-relaxed">{subheadline}</p>
              </div>
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {tours.slice(0, 6).map((tour, index) => (
                  <TourCard key={tour.id} tour={tour} index={index} variant="minimal" />
                ))}
              </div>
            </div>
          </section>
        );

      case 'premium-serif':
      case 'premium-full':
        return (
          <section className="py-20 bg-[#faf8f5]">
            <div className="container mx-auto px-4 lg:px-8">
               <div className="text-center mb-14">
                  <h2 className="font-serif text-3xl md:text-4xl text-stone-900">{headline}</h2>
                  {subheadline && <p className="text-sm text-stone-500 mt-2">{subheadline}</p>}
               </div>
               <div className="grid gap-8 sm:grid-cols-2">
                  {tours.slice(0, 4).map((tour) => (
                     <div key={tour.id} className="flex flex-col md:flex-row gap-6 items-center bg-white p-4 rounded-2xl border border-stone-200/70">
                        <div className="w-full md:w-1/2 aspect-video overflow-hidden rounded-xl bg-stone-100">
                           <img src={tour.gallery?.[0] || tour.featuredImage} className="w-full h-full object-cover" alt={tour.title} />
                        </div>
                        <div className="w-full md:w-1/2 space-y-3">
                           <div className="flex items-center gap-1 text-amber-500">
                              {[1,2,3,4,5].map(s => <Star key={s} className="h-3 w-3 fill-amber-500" />)}
                           </div>
                           <h3 className="text-lg font-serif text-stone-900 leading-snug">{tour.title}</h3>
                           <p className="text-xs text-stone-500 leading-relaxed line-clamp-3">{tour.description}</p>
                           <Link to={`/tour/${tour.slug}`} className="inline-block text-xs font-semibold text-stone-900 border-b border-stone-900 pb-0.5 hover:text-primary hover:border-primary transition-colors">View Experience</Link>
                        </div>
                     </div>
                  ))}
               </div>
            </div>
          </section>
        );

      case 'saas-clean':
      case 'saas-dash':
        return (
          <section className="py-20 container mx-auto px-4 lg:px-8">
             <div className="bg-slate-950 rounded-2xl p-8 md:p-14 border border-slate-800">
                <div className="mb-10">
                   <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-2">{headline}</h2>
                   <p className="text-sm text-slate-400">{subheadline}</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                   {tours.slice(0, 4).map((tour, index) => (
                      <div key={tour.id} className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/8 transition-colors flex flex-col justify-between">
                         <div>
                            <span className="text-xs font-medium text-slate-400 tabular-nums mb-3 block">0{index + 1}</span>
                            <h3 className="text-base font-semibold text-white mb-2 leading-snug line-clamp-2">{tour.title}</h3>
                            <div className="flex items-center gap-1.5 mb-5 text-xs tabular-nums">
                               <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                               <span className="font-semibold text-white">{tour.rating || '4.9'}</span>
                               {tour.reviewsCount !== undefined && (
                                 <span className="text-slate-400">({tour.reviewsCount})</span>
                               )}
                            </div>
                         </div>
                         <Link to={`/tour/${tour.slug}`} className="block w-full py-2.5 bg-white text-slate-950 hover:bg-slate-100 rounded-lg text-center text-xs font-semibold transition-colors">View Tour</Link>
                      </div>
                   ))}
                </div>
             </div>
          </section>
        );

      default:
        return (
          <section className="py-16 md:py-20 bg-slate-50/70 border-y border-slate-200/70">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="mb-10 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-2">
                  {badgeText}
                </p>
                <h2 className="text-3xl md:text-4xl font-semibold text-slate-950 tracking-tight leading-tight">{headline}</h2>
                <p className="mt-2 text-slate-500 text-base">{subheadline}</p>
              </div>

              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                {tours.map((tour, index) => (
                  <TourCard key={tour.id} tour={tour} index={index} />
                ))}
              </div>
            </div>
          </section>
        );
    }
  };

  return renderContent();
}
