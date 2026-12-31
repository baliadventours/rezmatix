import { useState, useEffect, useMemo } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot } from '../lib/firebase';
import { LocationMeta } from '../types';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Search, Compass } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { useSettings } from '../lib/SettingsContext';
import { formatPageTitle } from '../lib/seoUtils';
import { useDynamicPage } from '../hooks/useDynamicPage';
import DynamicPageLayout from '../components/DynamicPageLayout';

const toTitleCase = (str: string): string => {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/(?:^|[\s\-\/\(\)])\S/g, char => char.toUpperCase());
};

const DEFAULT_DESTINATIONS: LocationMeta[] = [
  {
    id: 'ubud-default',
    name: 'Ubud',
    featuredImage: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
    description: 'The cultural and artistic heart of Bali, famous for lush rice terraces, sacred monkey forests, ancient temples, artisan markets, and wellness retreats.'
  },
  {
    id: 'nusa-penida-default',
    name: 'Nusa Penida',
    featuredImage: 'https://images.unsplash.com/photo-1537953773315-221350741d53?auto=format&fit=crop&w=1200&q=80',
    description: 'An exotic island off Bali’s southeast coast featuring dramatic coastal cliffs, crystal-clear turquoise waters, Kelingking T-Rex beach, and manta ray snorkeling.'
  },
  {
    id: 'uluwatu-default',
    name: 'Uluwatu',
    featuredImage: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1200&q=80',
    description: 'Perched on high limestone cliffs, renowned for ocean sunset panoramas, historic cliffside temples, surf breaks, and authentic Kecak Fire Dance shows.'
  },
  {
    id: 'kintamani-default',
    name: 'Kintamani & Mount Batur',
    featuredImage: 'https://images.unsplash.com/photo-1518548419070-2c61b179ad65?auto=format&fit=crop&w=1200&q=80',
    description: 'Highland volcanic district centered around Mount Batur and Lake Batur, offering early morning sunrise treks and soothing geothermal hot springs.'
  },
  {
    id: 'seminyak-default',
    name: 'Seminyak & Canggu',
    featuredImage: 'https://images.unsplash.com/photo-1512100356356-de1b84283e18?auto=format&fit=crop&w=1200&q=80',
    description: 'Bustling coastal havens known for trendy beach clubs, artisan coffee cafes, vibrant night spots, boutique shops, and world-class surf spots.'
  },
  {
    id: 'nusa-dua-default',
    name: 'Nusa Dua',
    featuredImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    description: 'Tranquil luxury enclave featuring pristine white-sand beaches, calm swimming waters, beachside dining, and premium beachfront resorts.'
  }
];

export default function Destinations() {
  const { settings } = useSettings();
  const { pageData } = useDynamicPage('destinations');
  const [locations, setLocations] = useState<LocationMeta[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const pageTitle = formatPageTitle('Our Destinations', settings?.siteName || 'Bali Adventours', settings?.pageTitleFormat);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'locationMeta'), (snapshot) => {
      const fetched = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as LocationMeta));
      setLocations(fetched);
      setLoading(false);
    }, (error) => {
      console.warn("Error loading locationMeta from Firestore:", error);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Merge Firestore data with default fallback items if Firestore has fewer items
  const displayLocations = useMemo(() => {
    if (locations.length > 0) {
      return locations;
    }
    return DEFAULT_DESTINATIONS;
  }, [locations]);

  const filteredLocations = useMemo(() => {
    if (!searchTerm.trim()) return displayLocations;
    const term = searchTerm.toLowerCase();
    return displayLocations.filter(loc => {
      const name = (loc?.name || '').toLowerCase();
      const desc = (loc?.description || '').toLowerCase();
      return name.includes(term) || desc.includes(term);
    });
  }, [displayLocations, searchTerm]);

  if (pageData && pageData.content) {
    return (
      <DynamicPageLayout
        fallbackTitle="Our Destinations"
        {...pageData}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={`Explore top handpicked destinations with ${settings?.siteName || 'Bali Adventours'}. From Ubud's jungles to Uluwatu's cliffs and Nusa Penida.`} />
      </Helmet>

      {/* Hero */}
      <section className="bg-slate-950 pt-36 pb-16 px-4">
        <div className="container mx-auto max-w-5xl text-center space-y-5">
          <span className="text-xs font-semibold tracking-wider uppercase text-orange-400 block">
            {pageData?.pillTitle || "Curated regions"}
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
            {pageData?.title || "Explore our destinations"}
          </h1>
          <p className="text-slate-300 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed">
            {pageData?.subtitle || `From the emerald terraces of Ubud to the limestone cliffs of Uluwatu, discover memorable sights across ${settings?.siteName || 'Bali'}.`}
          </p>

          {/* Search bar */}
          <div className="pt-3 max-w-xl mx-auto">
            <div className="relative flex items-center">
              <Search className="absolute left-4 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search destinations by region or highlight..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/10 text-white placeholder-slate-400 text-sm font-medium pl-11 pr-16 py-3.5 rounded-xl border border-white/15 focus:outline-none focus:border-white/40 transition-colors"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-4 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Grid Section */}
      <section className="container mx-auto px-4 py-14 sm:py-16 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Popular regions
            </h2>
            <p className="text-slate-500 text-sm mt-1 tabular-nums">
              Showing {filteredLocations.length} featured {filteredLocations.length === 1 ? 'destination' : 'destinations'}
            </p>
          </div>
        </div>

        {filteredLocations.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm max-w-md mx-auto space-y-4">
            <div className="h-16 w-16 bg-orange-50 rounded-2xl flex items-center justify-center text-primary mx-auto">
              <MapPin className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-black text-gray-900">No destinations match your search</h3>
            <p className="text-xs text-gray-500">Try searching for a different keyword or view all destinations.</p>
            <button
              onClick={() => setSearchTerm('')}
              className="bg-primary text-white font-black text-xs px-6 py-3 rounded-xl shadow-md hover:bg-orange-600 transition-colors"
            >
              Reset Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredLocations.map((loc, i) => {
              const locName = loc?.name || 'Destination';
              let rawImage = loc?.featuredImage || loc?.image || loc?.imageUrl;
              if (rawImage && rawImage.startsWith('api/')) {
                rawImage = '/' + rawImage;
              }
              const imageSrc = rawImage || `https://picsum.photos/seed/${encodeURIComponent(locName.toLowerCase())}/800/1000`;
              const description = loc?.description || `Discover the breathtaking natural beauty, local culture, and memorable tour experiences in ${locName}.`;

              return (
                <div 
                  key={loc?.id || i} 
                  className="group relative bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col"
                >
                  {/* Featured Image Container */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <img 
                      src={imageSrc} 
                      alt={locName}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  </div>

                  {/* Card Content */}
                  <div className="p-6 flex flex-col flex-1 justify-between space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-slate-950 tracking-tight group-hover:text-primary transition-colors">
                        {toTitleCase(locName)}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">Guided experiences</span>
                      <Link 
                        to={`/tours?location=${encodeURIComponent(loc?.id || locName)}`}
                        className="inline-flex items-center gap-1.5 bg-slate-950 hover:bg-primary text-white px-4 py-2 rounded-xl font-semibold text-xs transition-colors"
                      >
                        <span>View tours</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer Banner */}
      <section className="py-16 bg-white border-t border-slate-200/80">
        <div className="container mx-auto px-4 text-center max-w-3xl space-y-4">
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">Need a custom itinerary?</h3>
          <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
            Whether you want a multi-day island hopping route or a tailored day tour across top locations, our local team can plan it with you.
          </p>
          <div className="pt-2">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-slate-950 text-white font-semibold text-sm px-6 py-3 rounded-xl hover:bg-slate-800 transition-colors"
            >
              <span>Contact travel specialist</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

