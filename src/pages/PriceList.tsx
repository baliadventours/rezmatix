import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, where, getDocs, orderBy } from '@/src/lib/firebase';
import { db } from '../lib/firebase';
import { Tour } from '../types';
import { motion } from 'motion/react';
import { Loader2, Users, ChevronRight, Search, Filter, MapPin, Car } from 'lucide-react';
import { Link } from 'react-router-dom';
import FormattedPrice from '../components/FormattedPrice';
import { cn } from '../lib/utils';
import { Helmet } from 'react-helmet-async';
import { useSettings } from '../lib/SettingsContext';
import { formatPageTitle } from '../lib/seoUtils';

export default function PriceList() {
  const { settings } = useSettings();
  const [tours, setTours] = useState<Tour[]>([]);
  const pageTitle = formatPageTitle('Price List', settings?.siteName || 'Bali Adventours', settings?.pageTitleFormat);
  const [categories, setCategories] = useState<{id: string, name: string}[]>([]);
  const [globalTransports, setGlobalTransports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [toursSnap, catsSnap, transportsSnap] = await Promise.all([
          getDocs(query(collection(db, 'tours'), where('status', 'in', ['published', 'active']), orderBy('title', 'asc'))),
          getDocs(collection(db, 'categories')),
          getDocs(collection(db, 'globalTransports'))
        ]);

        setTours(toursSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tour)));
        setCategories(catsSnap.docs.map(doc => ({ id: doc.id, name: doc.data().name })));
        setGlobalTransports(transportsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error('Error fetching data for price list:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const categoryList = useMemo(() => {
    return [{ id: 'all', name: 'All' }, ...categories];
  }, [categories]);

  const filteredTours = useMemo(() => {
    return tours.filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategoryId === 'all' || t.categoryId === selectedCategoryId;
      return matchesSearch && matchesCategory;
    });
  }, [tours, searchTerm, selectedCategoryId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="h-9 w-9 text-primary animate-spin mb-3" />
        <p className="text-slate-600 font-medium text-sm">Preparing current price list...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-16">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={`View our complete list of tour prices at ${settings?.siteName || 'Bali Adventours'}. Transparent, tiered pricing for the best Bali experiences.`} />
      </Helmet>
      {/* Header Section */}
      <div className="mb-8">
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-2"
        >
          Tour Price Directory
        </motion.h1>
        <p className="text-slate-600 text-sm md:text-base">
          Transparent tiered pricing based on your group size with no hidden fees.
        </p>
      </div>

      {/* Controls Area */}
      <div className="flex flex-col md:flex-row gap-3.5 mb-8 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input 
            type="text" 
            aria-label="Search tours"
            placeholder="Search tours..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary transition-all font-medium"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categoryList.slice(0, 5).map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-semibold transition-all",
                selectedCategoryId === cat.id 
                  ? "bg-slate-950 text-white" 
                  : "bg-white text-slate-600 hover:border-slate-300 border border-slate-200"
              )}
            >
              {cat.name}
            </button>
          ))}
          {categoryList.length > 5 && (
            <div className="relative group">
              <button type="button" className="h-full px-4 py-2 bg-white text-slate-600 hover:border-slate-300 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5" />
                More
              </button>
              <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 p-1.5">
                {categoryList.slice(5).map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={cn(
                      "w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors",
                      selectedCategoryId === cat.id ? "bg-slate-950 text-white" : "text-slate-700 hover:bg-slate-50 hover:text-primary"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Directory List */}
      <div className="space-y-6">
        {filteredTours.length > 0 ? (
          filteredTours.map((tour, idx) => (
            <motion.div
              key={tour.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.025 }}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight mb-1">
                    {tour.title}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="text-slate-700 font-semibold">
                      {categoryList.find(c => c.id === tour.categoryId)?.name || 'General'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Duration: {tour.duration}</span>
                  </div>
                </div>
                <Link 
                  to={`/tour/${tour.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 hover:bg-slate-950 hover:text-white hover:border-slate-950 transition-all group shrink-0"
                >
                  View tour
                  <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {/* Pricing Grid */}
              <div className="p-4 sm:p-5 overflow-x-auto">
                <div className="min-w-[600px] grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tour.packages.map((pkg, pIdx) => (
                    <div key={pIdx} className="bg-slate-50/40 border border-slate-200/80 rounded-xl p-4 flex flex-col gap-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                        <h3 className="text-sm font-bold text-slate-900">{pkg.name}</h3>
                      </div>

                      {(pkg.description || pkg.details) && (
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {pkg.description || pkg.details}
                        </p>
                      )}
                      
                      {pkg.meetingPoint && (
                        <div className="flex items-start gap-2 px-3 py-2 bg-orange-50/60 rounded-lg border border-orange-100/80">
                          <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <div className="flex flex-col">
                            <span className="text-[11px] font-semibold text-primary leading-none mb-1">{pkg.meetingPointType || 'Meeting Point'}</span>
                            <span className="text-xs font-medium text-slate-700 leading-snug">{pkg.meetingPoint}</span>
                          </div>
                        </div>
                      )}

                      {pkg.pickupAreas && (
                        <div className="flex items-start gap-2 px-3 py-2 bg-sky-50/60 rounded-lg border border-sky-100/80">
                          <Car className="h-3.5 w-3.5 text-sky-700 shrink-0 mt-0.5" />
                          <div className="flex flex-col">
                            <span className="text-[11px] font-semibold text-sky-700 leading-none mb-1">Pick Up Areas Served</span>
                            <span className="text-xs font-medium text-slate-700 leading-snug">{pkg.pickupAreas}</span>
                          </div>
                        </div>
                      )}

                      {(() => {
                        const pkgTransports = pkg.transportIds && pkg.transportIds.length > 0
                          ? globalTransports.filter(gt => pkg.transportIds!.includes(gt.id))
                          : globalTransports;

                        if (!pkgTransports || pkgTransports.length === 0) return null;

                        return (
                          <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-slate-200/80 text-xs">
                            <Car className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span className="font-medium text-slate-500">Transports:</span>
                            <span className="font-semibold text-slate-800 truncate">
                              {pkgTransports.map(t => t.name).join(', ')}
                            </span>
                          </div>
                        );
                      })()}
                      
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <div className="text-[11px] font-semibold text-slate-500 px-2.5">Group Size</div>
                        <div className="text-[11px] font-semibold text-slate-500 text-right px-2">Adult</div>
                        <div className="text-[11px] font-semibold text-slate-500 text-right px-2">Child</div>
                        
                        {pkg.tiers.map((tier, tIdx) => (
                          <React.Fragment key={tIdx}>
                            <div className="px-2.5 py-2 bg-white border border-slate-200/70 rounded-lg flex items-center gap-1.5 text-xs font-medium text-slate-800 tabular-nums">
                              <Users className="h-3 w-3 text-slate-400 shrink-0" />
                              {tier.minParticipants === tier.maxParticipants 
                                ? `${tier.minParticipants} Person`
                                : `${tier.minParticipants}-${tier.maxParticipants} Ppl`
                              }
                            </div>
                            <div className="px-2.5 py-2 bg-orange-50/50 border border-orange-100/60 rounded-lg text-right text-xs font-bold text-primary tabular-nums">
                              <FormattedPrice amount={tier.adultPrice} />
                            </div>
                            <div className="px-2.5 py-2 bg-white border border-slate-200/70 rounded-lg text-right text-xs font-semibold text-slate-600 tabular-nums">
                              <FormattedPrice amount={tier.childPrice} />
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="text-center py-20 bg-slate-50 rounded-2xl border border-slate-200/80">
            <Search className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900">No tours found</h3>
            <p className="text-sm text-slate-600 mt-1">Try adjusting your search query or clearing the category filter.</p>
            <button 
              onClick={() => { setSearchTerm(''); setSelectedCategoryId('all'); }}
              className="mt-5 px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-primary hover:border-primary transition-colors"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Footer Hint */}
      <div className="mt-14 text-center text-slate-500">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] mb-4 flex items-center justify-center gap-4 text-slate-400">
          <span className="h-px w-10 bg-slate-200" />
          End of Price Directory
          <span className="h-px w-10 bg-slate-200" />
        </p>
        <p className="text-sm text-slate-600 max-w-sm mx-auto mb-5 leading-relaxed">
          Need help picking the best option for your group? Ask our travel concierge.
        </p>
        <button 
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-chat'))}
          className="px-6 py-3 bg-slate-950 text-white rounded-xl text-sm font-semibold hover:bg-primary transition-colors"
        >
          Ask Travel Concierge
        </button>
      </div>
    </div>
  );
}
