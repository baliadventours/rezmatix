import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { 
  User, 
  MapPin, 
  Calendar, 
  Users, 
  Compass, 
  Globe, 
  Heart, 
  Utensils, 
  Home as HomeIcon, 
  Wallet,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Clock,
  Car,
  Bed,
  UtensilsCrossed,
  Info,
  ChevronRight,
  Plus,
  Printer,
  Mail,
  Phone,
  Check,
  Award,
  BookOpen,
  Map,
  Smile,
  Umbrella,
  HeartHandshake
} from 'lucide-react';
import { cn } from '../lib/utils';
import { generateItinerary, GeneratedItinerary } from '../services/geminiService';
import { useSettings } from '../lib/SettingsContext';
import { Link } from 'react-router-dom';
import { doc, getDoc, collection, addDoc, serverTimestamp } from '@/src/lib/firebase';
import { auth, db } from '../lib/firebase';
import { trackPostHogAIPlanGenerated } from '../lib/posthog';

const STAGES = [
  { id: 'essentials', title: 'Arrival & Contact', subtitle: 'Who are you?', icon: User },
  { id: 'timing_crew', title: 'Dates & Companions', subtitle: 'When and with who?', icon: Calendar },
  { id: 'vibes_stay', title: 'Location & Habitat', subtitle: 'Where to rest?', icon: HomeIcon },
  { id: 'passions_dreams', title: 'Bali Desires & Food', subtitle: 'Sights & tastes', icon: Compass }
];

export default function AIPlanner() {
  const { settings } = useSettings();
  const location = useLocation();
  const [currentStage, setCurrentStage] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Custom active day selection in generated view for high interactive refinement
  const [activeDayIdx, setActiveDayIdx] = useState(0);

  const [formData, setFormData] = useState({
    name: '',
    from: '',
    email: '',
    tripTiming: '',
    duration: '5',
    persons: '2',
    interests: '',
    places: '',
    food: '',
    hotspots: '',
    experience: 'Adventure',
    hotelType: 'Luxury Boutique',
    budget: 'Middle $100-200/day',
    phone: ''
  });

  useEffect(() => {
    if (location.state?.savedPlan) {
      setItinerary(location.state.savedPlan.itinerary);
      if (location.state.savedPlan.userEmail) {
        setFormData(prev => ({ ...prev, email: location.state.savedPlan.userEmail }));
      }
    }
  }, [location.state]);

  const handleNext = () => {
    if (currentStage < STAGES.length - 1) {
      setCurrentStage(currentStage + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStage > 0) {
      setCurrentStage(currentStage - 1);
    }
  };

  const handleSubmit = async () => {
    // Basic validation
    if (!formData.name.trim()) {
      alert("Please provide your name so the AI Assistant knows how to greet you.");
      setCurrentStage(0);
      return;
    }
    if (!formData.email.trim()) {
      alert("Please enter your email so we can send you the itinerary.");
      setCurrentStage(0);
      return;
    }

    setIsGenerating(true);
    setSaveSuccess(false);
    try {
      let apiKey = '';
      const commRef = doc(db, 'settings', 'communication');
      const commSnap = await getDoc(commRef);
      if (commSnap.exists()) {
        apiKey = commSnap.data().geminiApiKey || '';
      }

      // Format persons for the prompt
      const formattedData = {
        ...formData,
        persons: formData.persons === 'Just me' ? '1 Person (Solo Traveler)' : `${formData.persons} People`
      };

      const result = await generateItinerary(formattedData, apiKey);
      setItinerary(result);
      setActiveDayIdx(0);

      try {
        trackPostHogAIPlanGenerated({
          title: result.planTitle || 'Custom Trip Plan',
          days: result.dailyPlans?.length || 3,
          destination: 'Bali',
          pax: formData.persons,
          pace: formData.experience
        });
      } catch (trackErr) {
        console.warn("PostHog plan tracking error:", trackErr);
      }

      // Automatically save to inquiries for admin follow-up
      try {
        await addDoc(collection(db, 'inquiries'), {
          userName: formData.name || 'Anonymous',
          userEmail: formData.email || '',
          userPhone: formData.phone || '',
          planTitle: result.planTitle || 'Bali Trip Plan',
          summary: result.summary || '',
          itinerary: result,
          formData: formattedData,
          createdAt: serverTimestamp(),
          status: 'new',
          userId: auth.currentUser?.uid || 'anonymous'
        });
      } catch (saveErr) {
        console.error("Failed to save inquiry lead:", saveErr);
      }
    } catch (error) {
      console.error("Generation error:", error);
      alert("Failed to generate itinerary. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToAccount = async () => {
    if (!auth.currentUser) {
      alert("Please login to save your trip plans.");
      return;
    }
    
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'saved_itineraries'), {
        userId: auth.currentUser.uid,
        userName: formData.name,
        userEmail: formData.email,
        itinerary: itinerary,
        createdAt: serverTimestamp(),
        planTitle: itinerary?.planTitle,
        summary: itinerary?.summary
      });
      setSaveSuccess(true);
      alert("Trip saved successfully to your account!");
    } catch (error) {
      console.error("Save error:", error);
      alert("Failed to save trip. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!itinerary) return;
    
    setIsSendingEmail(true);
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await auth.currentUser?.getIdToken()}`
        },
        body: JSON.stringify({
          to: formData.email,
          type: 'trip_plan',
          extraInfo: {
            "{{planTitle}}": itinerary.planTitle,
            "{{summary}}": itinerary.summary,
            "{{planContent}}": `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
                <p>You can view your full itinerary anytime in your customer dashboard under "My Plans".</p>
                <a href="${window.location.origin}/customer/my-plans" style="display: inline-block; background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">View My Plans</a>
                <p style="margin-top: 30px; font-size: 12px; color: #999;">Generated by Bali Adventours AI Travel Planner</p>
              </div>
            `
          }
        })
      });

      if (response.ok) {
        alert(`Trip plan sent to ${formData.email} successfully!`);
      } else {
        throw new Error("Failed to send email");
      }
    } catch (error) {
      console.error("Email error:", error);
      alert("Failed to send email. Please check your connection.");
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Helper to quickly append multi-tags
  const handleTagToggle = (field: 'interests' | 'places' | 'food' | 'hotspots', value: string) => {
    const currentList = formData[field] ? formData[field].split(',').map(s => s.trim().toLowerCase()) : [];
    const lowerVal = value.trim().toLowerCase();
    
    if (currentList.includes(lowerVal)) {
      // Remove
      const filtered = currentList.filter(item => item !== lowerVal);
      // Re-capitalize correctly based on tag matching
      const capitalized = filtered.map(item => item.charAt(0).toUpperCase() + item.slice(1)).join(', ');
      setFormData(prev => ({ ...prev, [field]: capitalized }));
    } else {
      // Add
      const updated = [...currentList, lowerVal];
      const capitalized = updated.map(item => item.charAt(0).toUpperCase() + item.slice(1)).join(', ');
      setFormData(prev => ({ ...prev, [field]: capitalized }));
    }
  };

  const isTagSelected = (field: 'interests' | 'places' | 'food' | 'hotspots', value: string) => {
    if (!formData[field]) return false;
    return formData[field].split(',').map(s => s.trim().toLowerCase()).includes(value.trim().toLowerCase());
  };

  // Generated Itinerary Layout
  if (itinerary) {
    return (
      <div className="min-h-screen bg-slate-50/70 pb-24 font-sans text-slate-800">
        {/* Top Hero Showcase Banner */}
        <div className="relative h-[300px] md:h-[380px] flex items-center justify-center text-center overflow-hidden print:hidden">
          <img 
            src="https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=2000" 
            className="absolute inset-0 w-full h-full object-cover brightness-[0.55]"
            alt="Destination overview"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/25 to-slate-950/20" />
          
          <div className="container mx-auto px-4 relative z-10 max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-3"
            >
              <p className="text-xs font-medium tracking-wider uppercase text-white/80">
                Custom Itinerary
              </p>
              <h1 className="text-3xl md:text-5xl font-semibold text-white tracking-tight leading-tight">
                {itinerary.planTitle}
              </h1>
              <p className="text-sm md:text-base text-white/90 leading-relaxed max-w-xl mx-auto">
                {itinerary.summary}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Action Header Nav */}
        <div className="container mx-auto px-4 mt-6 max-w-7xl relative z-20 no-print">
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-white p-3.5 rounded-2xl border border-slate-200/80 mb-8">
            <button 
              onClick={() => setItinerary(null)}
              className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors text-sm font-medium px-3.5 py-2 hover:bg-slate-50 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Edit preferences
            </button>
            
            <div className="flex flex-wrap gap-2 items-center">
              {location.state?.savedPlan && (
                <Link 
                  to="/customer/my-plans"
                  className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 transition-colors px-3.5 py-2 rounded-xl text-xs font-medium"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Saved plans
                </Link>
              )}
              <button 
                onClick={() => window.print()}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Print PDF
              </button>
              <button 
                onClick={handleSendEmail}
                disabled={isSendingEmail}
                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {isSendingEmail ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
                ) : (
                  <Mail className="h-3.5 w-3.5" />
                )} 
                {isSendingEmail ? 'Sending...' : 'Email itinerary'}
              </button>
              <button 
                onClick={handleSaveToAccount}
                disabled={isSaving || saveSuccess}
                className={cn(
                  "rounded-xl px-4 py-2 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer",
                  saveSuccess 
                    ? "bg-emerald-600 text-white cursor-default" 
                    : "bg-primary text-white hover:opacity-95"
                )}
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" /> Save to account
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Main Grid Content */}
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Main Pillar: Chronological Planner Guide */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Day Quick Navigation Tabs */}
              <div className="bg-white p-2 rounded-2xl border border-slate-200/80 overflow-x-auto flex gap-1.5 scrollbar-thin scrollbar-thumb-slate-200 no-print">
                {itinerary.dailyPlans.map((day, idx) => (
                  <button
                    key={day.day}
                    onClick={() => setActiveDayIdx(idx)}
                    className={cn(
                      "px-4 py-2.5 rounded-xl text-xs font-medium transition-colors shrink-0 flex items-center gap-2 cursor-pointer tabular-nums",
                      activeDayIdx === idx 
                        ? "bg-slate-900 text-white" 
                        : "bg-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <span className={cn(
                      "w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-semibold leading-none",
                      activeDayIdx === idx ? "bg-white/15 text-white" : "bg-slate-100 text-slate-700"
                    )}>
                      {day.day}
                    </span>
                    Day {day.day}
                  </button>
                ))}
              </div>

              {/* Day Detail Block */}
              <AnimatePresence mode="wait">
                {itinerary.dailyPlans.map((day, dayIdx) => {
                  if (dayIdx !== activeDayIdx) return null;
                  return (
                    <motion.div
                      key={day.day}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden"
                    >
                      {/* Day Header Block */}
                      <div className="p-6 md:p-7 border-b border-slate-100">
                        <p className="text-xs font-medium text-slate-500 mb-1 tabular-nums">
                          Day {day.day}
                        </p>
                        <h2 className="text-xl md:text-2xl font-semibold text-slate-900 tracking-tight leading-snug">
                          {day.title}
                        </h2>
                      </div>

                      {/* Day Segment Activities */}
                      <div className="p-6 md:p-7 space-y-6 relative">
                        {/* Connecting Timeline Line */}
                        <div className="absolute left-[47px] top-10 bottom-10 w-px bg-slate-200 hidden md:block" />

                        {day.activities.map((activity, idx) => (
                          <div key={idx} className="relative flex flex-col md:flex-row gap-4 md:gap-6 items-start">
                            
                            {/* Visual Symbol Frame */}
                            <div className="flex items-center gap-3.5 shrink-0">
                              <div className="h-10 w-10 rounded-xl bg-slate-50 text-slate-700 border border-slate-200/80 flex items-center justify-center relative z-10">
                                {activity.type === 'activity' && <Compass className="h-4 w-4" />}
                                {activity.type === 'meal' && <UtensilsCrossed className="h-4 w-4" />}
                                {activity.type === 'hotel' && <Bed className="h-4 w-4" />}
                                {activity.type === 'transport' && <Car className="h-4 w-4" />}
                              </div>
                              <div className="md:w-20">
                                <span className="text-xs font-semibold text-slate-900 tabular-nums block">{activity.time}</span>
                                <span className="text-[11px] text-slate-400 capitalize">{activity.type}</span>
                              </div>
                            </div>

                            {/* Core Content Box */}
                            <div className="flex-1 pt-0.5">
                              <h3 className="text-base font-semibold text-slate-900 mb-1">
                                {activity.title}
                              </h3>
                              <p className="text-sm text-slate-600 leading-relaxed">
                                {activity.description}
                              </p>
                            </div>

                          </div>
                        ))}
                      </div>

                      {/* Recommended Stay Box */}
                      <div className="m-6 p-5 bg-slate-50/70 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row gap-4 items-start">
                        <div className="h-10 w-10 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0">
                          <HomeIcon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-medium text-slate-500 mb-0.5">Recommended stay</p>
                          <h4 className="text-base font-semibold text-slate-900 mb-1">{day.accommodationRecommendation.name}</h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {day.accommodationRecommendation.reason}
                          </p>
                          {day.accommodationRecommendation.estimatedPrice && (
                            <p className="mt-2 text-xs font-medium text-slate-700 tabular-nums">
                              Estimated rate: {day.accommodationRecommendation.estimatedPrice}
                            </p>
                          )}
                        </div>
                      </div>

                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Entire Chronology print list (Hidden on screen, shown on print) */}
              <div className="hidden print:block space-y-8">
                {itinerary.dailyPlans.map((day) => (
                  <div key={day.day} className="bg-white p-6 rounded-2xl border border-slate-200 page-break-after">
                    <h2 className="text-xl font-semibold mb-4 border-b pb-2">Day {day.day} - {day.title}</h2>
                    <div className="space-y-4">
                      {day.activities.map((act, i) => (
                        <div key={i} className="flex gap-4 border-b border-slate-100 pb-3 last:border-0">
                          <div className="w-20 shrink-0 text-xs font-semibold tabular-nums">{act.time}</div>
                          <div>
                            <h3 className="text-sm font-semibold">{act.title} ({act.type})</h3>
                            <p className="text-xs text-slate-600">{act.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

            </div>

            {/* Right Side: Summary & Matched Tours */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Estimated Budget Break */}
              <div className="bg-slate-950 rounded-2xl p-6 text-white">
                <p className="text-xs font-medium text-slate-400">Estimated total budget</p>
                <p className="text-3xl font-semibold tracking-tight text-white mt-1 tabular-nums">{itinerary.estimatedTotalBudget.amount}</p>
                <div className="mt-4 pt-4 border-t border-white/10">
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {itinerary.estimatedTotalBudget.breakdown}
                  </p>
                </div>
              </div>

              {/* Recommended Matches */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-1">Matching tours</h3>
                <p className="text-xs text-slate-500 mb-4">Experiences from our catalog that fit your itinerary.</p>
                <div className="space-y-3">
                  {itinerary.recommendedTours && itinerary.recommendedTours.length > 0 ? (
                    itinerary.recommendedTours.map((rec) => {
                      const cleanSlug = (rec.slug && rec.slug !== 'undefined' && rec.slug.trim()) ? rec.slug.trim() : '';
                      const targetSlug = cleanSlug || rec.tourId || '';
                      const safeLink = targetSlug ? `/tour/${encodeURIComponent(targetSlug)}` : '/tours';
                      return (
                        <Link 
                          to={safeLink}
                          key={rec.tourId || rec.slug || Math.random()} 
                          className="block group bg-slate-50/70 hover:bg-slate-100/80 border border-slate-200/70 rounded-xl p-4 transition-colors"
                        >
                          <h4 className="text-sm font-semibold text-slate-900 group-hover:text-primary transition-colors mb-1">
                            {rec.title}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {rec.reason}
                          </p>
                          <div className="mt-2.5 flex items-center gap-1 text-xs font-medium text-slate-900">
                            View tour <ChevronRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </Link>
                      );
                    })
                  ) : (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      No matching catalog tours found. Contact our team for a custom quote.
                    </div>
                  )}
                </div>
              </div>

              {/* Travel Advisory and Local Tips */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">Local travel tips</h3>
                <div className="space-y-3">
                  {itinerary.travelTips.map((tip, i) => (
                    <div key={i} className="flex gap-3 items-start">
                      <span className="text-xs font-semibold text-slate-400 tabular-nums mt-0.5">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {tip}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 flex items-center justify-center px-4 py-20 md:py-24 font-sans text-slate-800">
      
      <div className="w-full max-w-6xl">
        <AnimatePresence mode="wait">
          {isGenerating ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="text-center space-y-6 max-w-md mx-auto bg-white border border-slate-200/80 rounded-2xl p-10"
            >
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-200/80 mx-auto">
                <Loader2 className="h-6 w-6 text-slate-700 animate-spin" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
                  Building your itinerary...
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Matching local routes, pacing daily stops, and pairing relevant private tours.
                </p>
              </div>
              <div className="space-y-2 pt-2 text-left max-w-xs mx-auto">
                {[
                  "Reviewing available private tour routes",
                  "Balancing travel times between regions",
                  "Matching dining and stay preferences",
                  "Estimating daily trip budget"
                ].map((text, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.35 }}
                    className="flex items-center gap-2.5 text-xs text-slate-500"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                    <span>{text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* LEFT SIDE: Clean Editorial Trip Brief Summary */}
              <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200/80 lg:sticky lg:top-28 space-y-6">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">Custom Trip Planner</p>
                  <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Your trip brief</h1>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Share your dates, pace, and interests to generate a day-by-day itinerary matched with local tours.
                  </p>
                </div>

                {/* Live Trip Brief Rows */}
                <div className="pt-5 border-t border-slate-100 space-y-3 text-sm">
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Traveler</span>
                    <span className="font-medium text-slate-900 truncate">{formData.name || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Origin</span>
                    <span className="font-medium text-slate-900 truncate">{formData.from || 'Not set'}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Duration</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{formData.duration} {formData.duration === '1' ? 'day' : 'days'}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Group</span>
                    <span className="font-medium text-slate-900 tabular-nums">
                      {formData.persons === 'Just me' ? 'Solo traveler' : `${formData.persons} travelers`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Travel style</span>
                    <span className="font-medium text-slate-900">{formData.experience}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Stay</span>
                    <span className="font-medium text-slate-900 truncate max-w-[160px]">{formData.hotelType}</span>
                  </div>
                  <div className="flex justify-between items-center gap-4">
                    <span className="text-slate-500">Budget</span>
                    <span className="font-medium text-slate-900 truncate max-w-[160px]">{formData.budget.split(' ')[0]}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                  <HeartHandshake className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>Private itinerary tailored to your group</span>
                </div>
              </div>

              {/* RIGHT SIDE: Progressive Wizard Card */}
              <div className="lg:col-span-8 bg-white rounded-2xl p-6 md:p-8 border border-slate-200/80 flex flex-col justify-between">
                <div>
                  {/* Step Navigation */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-slate-100 pb-5 mb-7">
                    {STAGES.map((s, idx) => (
                      <button
                        key={s.id}
                        disabled={idx > currentStage + 1}
                        onClick={() => setCurrentStage(idx)}
                        className={cn(
                          "pb-2.5 transition-colors outline-none border-b-2 text-left cursor-pointer disabled:cursor-not-allowed",
                          idx === currentStage 
                            ? "border-slate-900 text-slate-900" 
                            : idx < currentStage
                            ? "border-slate-300 text-slate-700"
                            : "border-transparent text-slate-400 hover:text-slate-600"
                        )}
                      >
                        <p className="text-[11px] font-medium text-slate-400 tabular-nums">Step {idx + 1}</p>
                        <p className={cn("text-xs mt-0.5 truncate", idx === currentStage ? "font-semibold text-slate-900" : "font-medium")}>
                          {s.title}
                        </p>
                      </button>
                    ))}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentStage}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-6"
                    >
                      {/* STAGE 1: Essentials */}
                      {currentStage === 0 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
                              Contact details
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">We use these details to personalize and email your itinerary.</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-700 block">
                                Full name
                              </label>
                              <input 
                                type="text"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors"
                                placeholder="e.g. Wayan Smith"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-700 block">
                                Traveling from
                              </label>
                              <input 
                                type="text"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors"
                                placeholder="City or country (e.g. Sydney, Australia)"
                                value={formData.from}
                                onChange={(e) => setFormData(prev => ({ ...prev, from: e.target.value }))}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-700 block">
                                Email address
                              </label>
                              <input 
                                type="email"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors"
                                placeholder="you@example.com"
                                value={formData.email}
                                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-700 block">
                                WhatsApp number (optional)
                              </label>
                              <input 
                                type="tel"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors"
                                placeholder="e.g. +61 400 123 456"
                                value={formData.phone}
                                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* STAGE 2: Dates & Companions */}
                      {currentStage === 1 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
                              Dates, group size & budget
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">Helps us match seasonal weather, vehicle capacity, and stay recommendations.</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-700 block">
                                Target travel dates or month
                              </label>
                              <input 
                                type="text"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors"
                                placeholder="e.g. July 2026 or Oct 12"
                                value={formData.tripTiming}
                                onChange={(e) => setFormData(prev => ({ ...prev, tripTiming: e.target.value }))}
                              />
                            </div>

                            {/* Duration Counter */}
                            <div className="space-y-1.5">
                              <label className="text-xs font-medium text-slate-700 block">
                                Trip duration (days)
                              </label>
                              <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-1 max-w-[180px]">
                                <button 
                                  type="button"
                                  aria-label="Decrease days"
                                  onClick={() => setFormData(prev => ({ ...prev, duration: Math.max(1, parseInt(prev.duration) - 1).toString() }))}
                                  className="w-9 h-9 rounded-lg bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="text-sm font-semibold text-slate-900 flex-1 text-center tabular-nums">{formData.duration}</span>
                                <button 
                                  type="button"
                                  aria-label="Increase days"
                                  onClick={() => setFormData(prev => ({ ...prev, duration: (parseInt(prev.duration) + 1).toString() }))}
                                  className="w-9 h-9 rounded-lg bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* Travelers List */}
                            <div className="space-y-2 md:col-span-2">
                              <label className="text-xs font-medium text-slate-700 block">
                                Group size
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {['Just me', '2', '3', '4', '5', 'More than 5'].map((v) => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, persons: v }))}
                                    className={cn(
                                      "px-4 py-2 rounded-xl text-xs font-medium transition-colors border cursor-pointer",
                                      formData.persons === v 
                                        ? "bg-slate-900 border-slate-900 text-white" 
                                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                                    )}
                                  >
                                    {v}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Budget Range Selection */}
                            <div className="space-y-2 md:col-span-2">
                              <label className="text-xs font-medium text-slate-700 block">
                                Daily budget level
                              </label>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                                {[
                                  { id: 'Budget $50/day', label: 'Budget ($50)' },
                                  { id: 'Middle $100-200/day', label: 'Mid-tier ($100+)' },
                                  { id: 'Upper $300-500/day', label: 'Premium ($300+)' },
                                  { id: 'Luxury $500++/day', label: 'Luxury ($500+)' }
                                ].map((b) => (
                                  <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, budget: b.id }))}
                                    className={cn(
                                      "px-3 py-2.5 rounded-xl text-xs font-medium text-center transition-colors border cursor-pointer tabular-nums",
                                      formData.budget === b.id 
                                        ? "bg-slate-900 border-slate-900 text-white" 
                                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                                    )}
                                  >
                                    {b.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* STAGE 3: Location & Stay Style */}
                      {currentStage === 2 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
                              Regions & accommodation style
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">Select the areas and property styles you prefer to base your trip around.</p>
                          </div>

                          <div className="space-y-5 pt-2">
                            {/* Trip Style Selection */}
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-slate-700 block">
                                Travel style
                              </label>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {[
                                  { id: 'Romantic', label: 'Romantic' },
                                  { id: 'Adventure', label: 'Active & Adventure' },
                                  { id: 'Family', label: 'Family & Group' },
                                  { id: 'Wellness', label: 'Wellness & Calm' }
                                ].map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, experience: item.id }))}
                                    className={cn(
                                      "px-3 py-2.5 rounded-xl text-xs font-medium text-center transition-colors border cursor-pointer",
                                      formData.experience === item.id 
                                        ? "bg-slate-900 border-slate-900 text-white" 
                                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                                    )}
                                  >
                                    {item.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Preferred Places Tags */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-medium text-slate-700">Preferred areas</label>
                                <span className="text-xs text-slate-400">Select multiple</span>
                              </div>
                              
                              <div className="flex flex-wrap gap-2">
                                {['Ubud', 'Canggu', 'Nusa Dua', 'Seminyak', 'Sanur', 'Uluwatu', 'Amed', 'Kintamani'].map((tag) => {
                                  const selected = isTagSelected('places', tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => handleTagToggle('places', tag)}
                                      className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer",
                                        selected 
                                          ? "bg-slate-900 border-slate-900 text-white" 
                                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                                      )}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                              <input 
                                type="text"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors mt-2"
                                placeholder="Other areas (e.g. Nusa Penida, Lovina)"
                                value={formData.places}
                                onChange={(e) => setFormData(prev => ({ ...prev, places: e.target.value }))}
                              />
                            </div>

                            {/* Hotel preference */}
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-slate-700 block">
                                Preferred stay type
                              </label>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                                {[
                                  'Private Pool Villa',
                                  'Luxury Boutique',
                                  'Eco Bamboo Lodge',
                                  'Surf Camp Guesthouse',
                                  'Clifftop Resort'
                                ].map((hotel) => (
                                  <button
                                    key={hotel}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, hotelType: hotel }))}
                                    className={cn(
                                      "px-3 py-2.5 rounded-xl text-center text-xs font-medium transition-colors border truncate cursor-pointer",
                                      formData.hotelType === hotel 
                                        ? "bg-slate-900 border-slate-900 text-white" 
                                        : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                                    )}
                                  >
                                    {hotel}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* STAGE 4: Interests & Food */}
                      {currentStage === 3 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
                              Interests, dining & must-see spots
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">Highlight the activities, cuisines, and landmarks you want included.</p>
                          </div>

                          <div className="space-y-5 pt-2">
                            
                            {/* Interests */}
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-slate-700 block">Interests</label>
                              <div className="flex flex-wrap gap-2">
                                {['Adventure', 'Beach Club', 'Waterfall', 'Temple', 'Photography', 'Hiking', 'Cooking Class', 'Yoga', 'Nightlife', 'Snorkeling'].map((tag) => {
                                  const selected = isTagSelected('interests', tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => handleTagToggle('interests', tag)}
                                      className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer",
                                        selected 
                                          ? "bg-slate-900 border-slate-900 text-white" 
                                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                                      )}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                              <textarea 
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors resize-none h-20"
                                placeholder="Any additional notes (e.g. quiet temples, scenic viewpoints, slower mornings)..."
                                value={formData.interests}
                                onChange={(e) => setFormData(prev => ({ ...prev, interests: e.target.value }))}
                              />
                            </div>

                            {/* Food Preferences */}
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-slate-700 block">Dietary & dining preferences</label>
                              <div className="flex flex-wrap gap-2">
                                {['Local Balinese', 'Vegetarian', 'Vegan', 'Seafood Feast', 'Fine Dining', 'Halal', 'Gluten Free'].map((tag) => {
                                  const selected = isTagSelected('food', tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => handleTagToggle('food', tag)}
                                      className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer",
                                        selected 
                                          ? "bg-slate-900 border-slate-900 text-white" 
                                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                                      )}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                              <input 
                                type="text"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors mt-1"
                                placeholder="Allergies or dietary notes (e.g. nut allergy)"
                                value={formData.food}
                                onChange={(e) => setFormData(prev => ({ ...prev, food: e.target.value }))}
                              />
                            </div>

                            {/* Must-Visit Spots */}
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-slate-700 block">
                                Key landmarks to include
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {['Mount Batur', 'Sacred Monkey Forest', 'Lempuyang Gateway', 'Tukad Cepung', 'Tegallalang', 'Uluwatu Sunset'].map((tag) => {
                                  const selected = isTagSelected('hotspots', tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => handleTagToggle('hotspots', tag)}
                                      className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border cursor-pointer",
                                        selected 
                                          ? "bg-slate-900 border-slate-900 text-white" 
                                          : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                                      )}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                              <input 
                                type="text"
                                className="w-full bg-white border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors mt-1"
                                placeholder="Other landmarks (e.g. Tanah Lot)"
                                value={formData.hotspots}
                                onChange={(e) => setFormData(prev => ({ ...prev, hotspots: e.target.value }))}
                              />
                            </div>

                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Progress Indicators & Controls */}
                <div className="flex items-center justify-between pt-6 mt-8 border-t border-slate-100">
                  <div className="flex gap-1.5">
                    {STAGES.map((_, idx) => (
                      <div 
                        key={idx}
                        className={cn(
                          "h-1.5 rounded-full transition-all duration-300",
                          idx === currentStage ? "w-7 bg-slate-900" : idx < currentStage ? "w-3 bg-slate-400" : "w-1.5 bg-slate-200"
                        )}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    {currentStage > 0 && (
                      <button 
                        type="button"
                        onClick={handlePrev}
                        className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                      >
                        Back
                      </button>
                    )}
                    <button 
                      type="button"
                      onClick={handleNext}
                      className="bg-primary hover:opacity-95 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-opacity flex items-center gap-2 cursor-pointer"
                    >
                      {currentStage === STAGES.length - 1 ? 'Generate itinerary' : 'Continue'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

              </div>
              
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
