import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { useSettings } from '../../lib/SettingsContext';
import DualHeroSearch from './DualHeroSearch';

export default function SearchForm() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [keyword, setKeyword] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const rentalModuleActive = settings?.carRentalModule?.enabled !== false && settings?.carRentalModule?.heroSearchTab !== false;

  if (rentalModuleActive) {
    return <DualHeroSearch />;
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) {
      params.append('search', keyword.trim());
    }
    navigate(`/tours?${params.toString()}`);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="w-full relative z-40"
    >
      <form onSubmit={handleSearch} className="w-full">
        <div className={cn(
          "bg-white rounded-2xl p-2 pl-5 shadow-[0_20px_45px_-15px_rgba(15,23,42,0.14)] border transition-all duration-200 flex items-center gap-3",
          isFocused ? "border-primary/50 ring-4 ring-primary/10" : "border-slate-200/90"
        )}>
          <Search className="h-5 w-5 text-slate-400 shrink-0" />
          <input 
            type="text"
            placeholder="What do you want to experience?"
            value={keyword}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => setKeyword(e.target.value)}
            aria-label="Search tours and activities"
            className="flex-1 bg-transparent border-none py-2.5 text-sm md:text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
          />
          <button 
            type="submit"
            className="bg-primary hover:brightness-95 text-white font-semibold py-2.5 px-6 md:px-7 rounded-xl transition-all duration-200 text-sm flex items-center gap-2 shrink-0"
          >
            <span>Search</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

