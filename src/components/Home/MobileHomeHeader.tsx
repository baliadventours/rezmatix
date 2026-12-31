import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as LucideIcons from 'lucide-react';
import { cn, getSafeImageUrl } from '../../lib/utils';
import { collection, onSnapshot, query, orderBy } from '@/src/lib/firebase';
import { db } from '../../lib/firebase';
import { Category } from '../../types';

interface MobileHomeHeaderProps {
  onCategoryChange?: (categoryId: string) => void;
  selectedCategoryId?: string;
}

export default function MobileHomeHeader({ onCategoryChange, selectedCategoryId = 'all' }: MobileHomeHeaderProps) {
  const [categories, setCategories] = useState<Category[]>(() => {
    if (typeof window !== 'undefined' && (window as any).__PRELOADED_DATA__?.categories) {
      return (window as any).__PRELOADED_DATA__.categories;
    }
    return [];
  });
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    navigate(`/tours?search=${encodeURIComponent(searchTerm)}`);
  };

  useEffect(() => {
    const q = query(collection(db, 'categories'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
      setCategories(cats);
    });
    return unsubscribe;
  }, []);

  const IconDisplay = ({ icon, isActive }: { icon?: string, isActive: boolean }) => {
    if (!icon) return <LucideIcons.LayoutGrid className={cn("h-5 w-5", isActive && "stroke-[2.25]")} />;
    
    if (icon.startsWith('http')) {
      return (
        <div className="h-5 w-5 relative">
          <img src={getSafeImageUrl(icon)} alt="" className="h-full w-full object-contain" referrerPolicy="no-referrer" />
        </div>
      );
    }
    
    const IconComponent = (LucideIcons as any)[icon] || LucideIcons.LayoutGrid;
    return <IconComponent className={cn("h-5 w-5", isActive && "stroke-[2.25]")} />;
  };

  return (
    <div className="md:hidden bg-white px-4 pb-5 pt-2 border-b border-slate-100">
      {/* Search Input */}
      <form onSubmit={handleSearch} className="relative mb-5">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          <LucideIcons.Search className="h-4 w-4" />
        </div>
        <input 
          type="text" 
          placeholder="Where to go?"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          aria-label="Search destinations"
          className="w-full bg-slate-50 border border-slate-200/80 rounded-xl py-3.5 pl-10 pr-12 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary/40 focus:outline-none transition-all"
        />
        <button type="submit" aria-label="Search tours" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-primary">
          <div className="p-1.5 bg-white border border-slate-200 rounded-lg transition-colors">
            <LucideIcons.SlidersHorizontal className="h-4 w-4" />
          </div>
        </button>
      </form>

      {/* Categories Horizontal Scroll */}
      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar -mx-4 px-4">
        {categories.length === 0 ? (
          // Skeleton for categories
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 min-w-[68px] shrink-0 animate-pulse">
              <div className="p-3 rounded-xl bg-slate-100 h-11 w-11" />
              <div className="h-2 bg-slate-100 rounded w-8" />
            </div>
          ))
        ) : (
          <>
            <button 
              onClick={() => onCategoryChange?.('all')}
              className={cn(
                "flex flex-col items-center gap-1.5 min-w-[68px] shrink-0 pb-1 border-b-2 transition-colors",
                selectedCategoryId === 'all' ? "text-primary border-primary" : "text-slate-500 border-transparent"
              )}
            >
              <div className={cn(
                "p-2.5 rounded-xl transition-colors",
                selectedCategoryId === 'all' ? "bg-primary/10" : "bg-slate-50"
              )}>
                <LucideIcons.Compass className="h-5 w-5" />
              </div>
              <span className={cn(
                "text-[11px] tracking-tight",
                selectedCategoryId === 'all' ? "text-primary font-semibold" : "text-slate-500 font-medium"
              )}>
                All
              </span>
            </button>

            {categories.map((cat) => {
              const isActive = selectedCategoryId === cat.id;
              return (
                <button 
                  key={cat.id}
                  onClick={() => onCategoryChange?.(cat.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 min-w-[68px] shrink-0 pb-1 border-b-2 transition-colors",
                    isActive ? "text-primary border-primary" : "text-slate-500 border-transparent"
                  )}
                >
                  <div className={cn(
                    "p-2.5 rounded-xl transition-colors",
                    isActive ? "bg-primary/10" : "bg-slate-50"
                  )}>
                    <IconDisplay icon={cat.icon} isActive={isActive} />
                  </div>
                  <span className={cn(
                    "text-[11px] tracking-tight whitespace-nowrap",
                    isActive ? "text-primary font-semibold" : "text-slate-500 font-medium"
                  )}>
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
