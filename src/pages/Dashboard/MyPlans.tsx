import React, { useState, useEffect } from 'react';
import { db, auth } from '../../lib/firebase';
import { collection, query, where, getDocs, orderBy, deleteDoc, doc } from '@/src/lib/firebase';
import { Compass, Calendar, Trash2, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { Link } from 'react-router-dom';

export default function MyPlans() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      if (!auth.currentUser) return;
      
      try {
        const q = query(
          collection(db, 'saved_itineraries'),
          where('userId', '==', auth.currentUser.uid)
        );
        
        const querySnapshot = await getDocs(q);
        const fetchedPlans = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        fetchedPlans.sort((a: any, b: any) => {
          const getTimestampMillis = (val: any): number => {
            if (!val) return 0;
            if (val instanceof Date) return val.getTime();
            if (typeof val.toMillis === 'function') return val.toMillis();
            if (typeof val.seconds === 'number') return val.seconds * 1000;
            if (typeof val === 'string' || typeof val === 'number') return new Date(val).getTime() || 0;
            return 0;
          };
          return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
        });
        
        setPlans(fetchedPlans);
      } catch (error) {
        console.error("Error fetching plans:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this plan?")) return;
    
    try {
      await deleteDoc(doc(db, 'saved_itineraries', id));
      setPlans(plans.filter(p => p.id !== id));
    } catch (error) {
      console.error("Delete error:", error);
      alert("Failed to delete plan");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Compass className="h-6 w-6 text-primary" />
          Saved Travel Plans
        </h1>
        <p className="text-slate-500 text-sm mt-1">Manage your custom travel itineraries and trip drafts.</p>
      </div>

      {plans.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80">
          <div className="bg-slate-100 h-14 w-14 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-600">
            <Compass className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No saved plans yet</h3>
          <p className="text-slate-500 text-sm mt-2 max-w-sm mx-auto">
            Use our Trip Planner to build and save a custom day-by-day itinerary.
          </p>
          <Link 
            to="/planner"
            className="mt-6 inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-xl text-sm font-semibold hover:brightness-95 transition-all"
          >
            Create Your First Plan
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map((plan) => (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              key={plan.id}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-slate-300 transition-colors group"
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Custom Itinerary
                  </span>
                  <button 
                    onClick={() => handleDelete(plan.id)}
                    aria-label="Delete travel plan"
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-2 leading-snug group-hover:text-primary transition-colors">
                  {plan.planTitle}
                </h3>
                <p className="text-slate-600 text-sm line-clamp-2 mb-4 leading-relaxed">
                  {plan.summary}
                </p>

                <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {plan.createdAt?.toDate ? plan.createdAt.toDate().toLocaleDateString() : 'Recent'}
                  </div>
                </div>
              </div>

              <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
                <Link 
                  to="/planner"
                  state={{ savedPlan: plan }}
                  className="text-slate-900 font-semibold text-sm inline-flex items-center gap-1 hover:text-primary transition-colors"
                >
                  View Full Plan <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
