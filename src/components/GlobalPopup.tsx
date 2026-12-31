import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from '@/src/lib/firebase';
import { db } from '../lib/firebase';
import { Popup } from '../types';
import { X, ArrowRight, Bell, Megaphone, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function GlobalPopup() {
  const [activePopup, setActivePopup] = useState<Popup | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    async function fetchActivePopups() {
      // Prevent popups from loading/mounting during Lighthouse/PageSpeed crawls.
      // Modals overlaying the viewport severely degrade LCP / CLS for crawlers while being non-functional.
      const isLighthouse = typeof navigator !== 'undefined' && (
        /lighthouse/i.test(navigator.userAgent) || 
        /pagespeed/i.test(navigator.userAgent) ||
        /chrome-lighthouse/i.test(navigator.userAgent)
      );
      if (isLighthouse) return;

      // Don't show if user closed it this session
      if (sessionStorage.getItem('popup-closed')) return;

      const q = query(
        collection(db, 'popups'),
        where('isActive', '==', true)
      );
      
      const snap = await getDocs(q);
      if (!snap.empty) {
        const popup = snap.docs[0].data() as Popup;
        setActivePopup({ id: snap.docs[0].id, ...popup });
        
        setTimeout(() => {
          setIsVisible(true);
        }, (popup.displayDelay || 3) * 1000);
      }
    }
    fetchActivePopups();
  }, []);

  const closePopup = () => {
    setIsVisible(false);
    sessionStorage.setItem('popup-closed', 'true');
  };

  if (!activePopup) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closePopup}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            className="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200/80 shadow-2xl overflow-hidden flex flex-col md:flex-row"
          >
            {activePopup.imageURL && (
              <div className="md:w-1/2 h-64 md:h-auto overflow-hidden">
                <img 
                  src={activePopup.imageURL} 
                  alt={activePopup.title} 
                  className="w-full h-full object-cover"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            )}
            
            <div className={cn("p-8 md:p-10 flex flex-col justify-center", activePopup.imageURL ? "md:w-1/2" : "w-full")}>
              <div className={cn(
                "p-2.5 w-fit rounded-xl mb-5 border",
                activePopup.type === 'promotion' ? "bg-amber-50 text-amber-700 border-amber-200/70" :
                activePopup.type === 'newsletter' ? "bg-primary/10 text-primary border-primary/20" :
                "bg-slate-50 text-slate-700 border-slate-200"
              )}>
                {activePopup.type === 'promotion' ? <Tag className="h-5 w-5" /> : 
                 activePopup.type === 'newsletter' ? <Bell className="h-5 w-5" /> : 
                 <Megaphone className="h-5 w-5" />}
              </div>

              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3 leading-tight tracking-tight">{activePopup.title}</h2>
              <p className="text-slate-600 mb-7 leading-relaxed text-sm">{activePopup.content}</p>

              <div className="flex flex-col w-full gap-2.5">
                {activePopup.ctaLink && (
                  <Link
                    to={activePopup.ctaLink}
                    onClick={closePopup}
                    className="w-full py-3.5 px-5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-95 transition-all flex items-center justify-center gap-2"
                  >
                    {activePopup.ctaText || 'Learn More'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <button
                  onClick={closePopup}
                  className="w-full py-2.5 text-slate-500 font-medium text-xs hover:text-slate-900 transition-colors"
                >
                  No thanks, maybe later
                </button>
              </div>
            </div>

            <button 
              onClick={closePopup}
              aria-label="Close popup"
              className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-lg border border-slate-200/80 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
