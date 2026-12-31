import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { 
  Star, 
  MessageCircle, 
  Send, 
  Globe, 
  Calendar, 
  Image as ImageIcon, 
  Camera, 
  Loader2, 
  User, 
  Flag,
  CheckCircle2,
  Plus,
  X
} from 'lucide-react';
import { db, auth } from '../../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, getDoc, where } from '@/src/lib/firebase';
import { Review } from '../../types';
import { cn } from '../../lib/utils';
import { uploadImage } from '../../lib/imgbb';
import SmartImage from '../SmartImage';
import { motion, AnimatePresence } from 'motion/react';

interface ReviewSectionProps {
  tourId: string;
  variant?: 'classic' | 'grid';
}

const COUNTRIES = [
  "Australia", "United States", "United Kingdom", "Germany", "France", "Japan", 
  "Singapore", "Malaysia", "China", "Indonesia", "Canada", "Netherlands", 
  "Russia", "South Korea", "India", "Other"
];

const DEFAULT_TOUR_REVIEWS: Review[] = [
  {
    id: 'tr-1',
    userId: 'guest-1',
    userName: 'Sarah Jenkins',
    nationality: 'Australia',
    rating: 5,
    title: 'Unforgettable experience!',
    comment: 'An absolute highlight of our trip to Bali! Our guide was deeply knowledgeable, friendly, and brought us to breathtaking spots away from tourist crowds.',
    tourDate: '2025-05-12',
    status: 'approved',
    createdAt: new Date()
  },
  {
    id: 'tr-2',
    userId: 'guest-2',
    userName: 'Markus & Lisa',
    nationality: 'Germany',
    rating: 5,
    title: 'Top notch private tour',
    comment: 'Everything from hotel pickup to drop-off was handled with extreme care. The vehicle was immaculate and our driver Made took incredible photos for us!',
    tourDate: '2025-06-02',
    status: 'approved',
    createdAt: new Date()
  },
  {
    id: 'tr-3',
    userId: 'guest-3',
    userName: 'Claire Dupont',
    nationality: 'France',
    rating: 5,
    title: 'Smooth booking & great value',
    comment: 'Super easy communication over WhatsApp and flexible itinerary adjustments on the fly. Highly recommend booking with Bali Adventours.',
    tourDate: '2025-07-19',
    status: 'approved',
    createdAt: new Date()
  }
];

export default function ReviewSection({ tourId, variant = 'classic' }: ReviewSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Form State
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [name, setName] = useState(auth.currentUser?.displayName || '');
  const [nationality, setNationality] = useState('');
  const [tourDate, setTourDate] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [userAvatar, setUserAvatar] = useState(auth.currentUser?.photoURL || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [honeypot, setHoneypot] = useState(''); // Anti-spam honeypot

  const [isMobile, setIsMobile] = useState(false);
  const [showAllModal, setShowAllModal] = useState(false);
  const [showWriteModal, setShowWriteModal] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    try {
      const q = collection(db, 'reviews');

      const unsubscribe = onSnapshot(q, 
        (snapshot) => {
          const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Review[];
          const filtered = data
            .filter((r: any) => (!r.tourId || r.tourId === tourId) && (!r.status || r.status === 'approved'))
            .sort((a: any, b: any) => {
              const timeA = a.createdAt?.seconds 
                ? a.createdAt.seconds * 1000 + (a.createdAt.nanoseconds || 0) / 1000000
                : (a.createdAt instanceof Date ? a.createdAt.getTime() : typeof a.createdAt === 'number' ? a.createdAt : 0);
              const timeB = b.createdAt?.seconds 
                ? b.createdAt.seconds * 1000 + (b.createdAt.nanoseconds || 0) / 1000000
                : (b.createdAt instanceof Date ? b.createdAt.getTime() : typeof b.createdAt === 'number' ? b.createdAt : 0);
              return timeB - timeA;
            });
          setReviews(filtered);
        },
        (error) => {
          console.warn("Reviews snapshot notice:", error);
        }
      );

      return unsubscribe;
    } catch (err) {
      console.warn("Error setting up reviews listener:", err);
    }
  }, [tourId]);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > 5) {
      alert("Maximum 5 images allowed per review");
      return;
    }

    setIsUploading(true);
    try {
      const uploadPromises = Array.from(files).map(file => uploadImage(file));
      const urls = await Promise.all(uploadPromises);
      setImages(prev => [...prev, ...urls]);
    } catch (error) {
      alert("Failed to upload some images. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Anti-spam check: Honeypot
    if (honeypot) {
      console.warn("Spam detected via honeypot");
      return;
    }

    if (!auth.currentUser) {
      alert("Please login to leave a review");
      return;
    }

    if (!nationality) {
      alert("Please select your nationality");
      return;
    }

    if (comment.length < 50) {
      alert("Feedback is too short. Please provide at least 50 characters to help other travelers.");
      return;
    }

    // Anti-spam: Check for repetitive characters or words
    const repetitiveCharRegex = /(.)\1{9,}/; // Same character 10+ times
    if (repetitiveCharRegex.test(comment)) {
      alert("Please provide a more detailed and natural review.");
      return;
    }

    const words = comment.toLowerCase().split(/\s+/);
    const uniqueWords = new Set(words);
    if (words.length > 20 && uniqueWords.size / words.length < 0.3) {
      alert("Please provide a more detailed and unique review.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Get tour title for the review record
      const tourSnap = await getDoc(doc(db, 'tours', tourId));
      const tourTitle = tourSnap.exists() ? tourSnap.data().title : 'Unknown Tour';

      await addDoc(collection(db, 'reviews'), {
        tourId,
        tourTitle,
        userId: auth.currentUser.uid,
        userName: name || 'Anonymous',
        userPhoto: userAvatar || auth.currentUser.photoURL || '',
        nationality,
        tourDate,
        rating,
        title,
        comment,
        image: images[0] || '', // Keep for backward compatibility
        images: images,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      
      alert("Review submitted! It will be visible after approval.");
      
      // Reset form
      setComment('');
      setTitle('');
      setRating(5);
      setNationality('');
      setTourDate('');
      setImages([]);
      setUserAvatar(auth.currentUser?.photoURL || '');
    } catch (error) {
      console.error("Error adding review", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayReviews = reviews.length > 0 ? reviews : DEFAULT_TOUR_REVIEWS;

  const averageRating = displayReviews.filter(r => r.rating).length > 0 
    ? (displayReviews.reduce((acc, r) => acc + (r.rating || 0), 0) / displayReviews.length).toFixed(1)
    : "5.0";

  if (variant === 'grid') {
    return (
      <div id="reviews" className="space-y-6 pt-8 border-t border-slate-100 scroll-mt-[116px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-primary shrink-0" />
              <h2 className="text-lg sm:text-xl font-bold text-slate-950 tracking-tight">Traveler reviews</h2>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 pl-3.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950 text-white font-semibold tabular-nums">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {averageRating}
              </span>
              <span className="tabular-nums font-medium">{displayReviews.length} {displayReviews.length === 1 ? 'review' : 'reviews'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowWriteModal(true)}
            className="inline-flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer w-full sm:w-auto shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Write a Review
          </button>
        </div>

        {displayReviews.length === 0 ? (
          <div className="w-full py-12 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 text-center flex flex-col justify-center items-center">
            <MessageCircle className="h-7 w-7 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-500">No reviews yet</p>
            <button
              type="button"
              onClick={() => setShowWriteModal(true)}
              className="mt-2.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Be the first to share a review
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayReviews.slice(0, 4).map((review) => (
                <div
                  key={review.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-3.5 w-3.5",
                              i < (review.rating || 5) ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-200"
                            )}
                          />
                        ))}
                      </div>
                      {review.tourDate && (
                        <span className="text-[11px] text-slate-400 tabular-nums">{review.tourDate}</span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-slate-600 line-clamp-3">
                      {review.comment}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-semibold text-xs border border-slate-200/80 overflow-hidden shrink-0">
                      {review.userPhoto ? (
                        <img src={review.userPhoto} alt={review.userName} className="w-full h-full object-cover" />
                      ) : (
                        review.userName?.charAt(0) || <User className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-xs font-semibold text-slate-900 truncate">{review.userName}</h5>
                      <p className="text-[11px] text-slate-500 truncate">{review.nationality || 'Verified traveler'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {displayReviews.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowAllModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  <span>See all reviews ({displayReviews.length})</span>
                  <span aria-hidden="true">&rsaquo;</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div id="reviews" className="space-y-6 pt-8 border-t border-slate-100 scroll-mt-[116px]">
      {/* Header with stats and Write Review Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Traveler reviews</h2>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {averageRating}
            </span>
            <span className="text-slate-300">&middot;</span>
            <span className="tabular-nums">{displayReviews.length} {displayReviews.length === 1 ? 'review' : 'reviews'}</span>
          </div>
        </div>
        
        <button 
          onClick={() => setShowWriteModal(true)}
          className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 px-4 py-2 rounded-xl font-medium text-sm transition-colors cursor-pointer w-full sm:w-auto"
        >
          <Plus className="h-4 w-4 text-slate-500" /> Write a review
        </button>
      </div>

      {/* Reviews Slider */}
      <div className="relative group -mx-4 px-4 overflow-hidden">
        <div className="flex overflow-x-auto gap-4 pb-4 scroll-smooth snap-x snap-mandatory no-scrollbar">
          {displayReviews.length === 0 ? (
            <div className="w-full py-14 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 text-center flex flex-col justify-center items-center">
              <MessageCircle className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-500">No reviews yet</p>
              <button 
                onClick={() => setShowWriteModal(true)}
                className="mt-3 text-sm font-medium text-primary hover:underline cursor-pointer"
              >
                Be the first to share a review
              </button>
            </div>
          ) : (
            <>
              {displayReviews.slice(0, 5).map((review) => (
                <div 
                  key={review.id} 
                  className="w-[290px] sm:w-[320px] shrink-0 snap-start snap-always bg-white p-5 rounded-2xl flex flex-col border border-slate-200/80"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star 
                          key={i} 
                          className={cn(
                            "h-3.5 w-3.5",
                            i < (review.rating || 5) ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-200"
                          )} 
                        />
                      ))}
                    </div>
                    {review.tourDate && (
                      <span className="text-xs text-slate-400 tabular-nums">{review.tourDate}</span>
                    )}
                  </div>
                  
                  <blockquote className="flex-1 space-y-2 mb-5">
                    {review.title && (
                      <h4 className="text-sm font-semibold text-slate-900 leading-snug">{review.title}</h4>
                    )}
                    <p className="text-sm leading-relaxed text-slate-600 line-clamp-4">
                      {review.comment}
                    </p>
                  </blockquote>

                  <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                    <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-semibold text-xs border border-slate-200/80 overflow-hidden shrink-0">
                      {review.userPhoto ? (
                        <img src={review.userPhoto} alt={review.userName} className="w-full h-full object-cover" />
                      ) : (
                        review.userName?.charAt(0) || <User className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-sm font-medium text-slate-900 truncate">{review.userName}</h5>
                      <p className="text-xs text-slate-500 truncate">{review.nationality || 'Verified traveler'}</p>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* View All Card */}
              {displayReviews.length > 5 && (
                <button 
                  onClick={() => setShowAllModal(true)}
                  className="w-[200px] shrink-0 snap-start snap-always bg-slate-50/70 p-6 rounded-2xl flex flex-col items-center justify-center border border-slate-200/80 hover:border-slate-300 transition-colors cursor-pointer"
                >
                  <div className="h-10 w-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 mb-3">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-slate-900">View all reviews</span>
                  <span className="text-xs text-slate-500 mt-0.5 tabular-nums">{displayReviews.length} total</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* All Reviews Modal */}
      <AnimatePresence>
        {showAllModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAllModal(false)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              className="relative w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl shadow-xl border border-slate-200 flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 tracking-tight">Verified traveler reviews</h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">Based on {displayReviews.length} guest reviews</p>
                </div>
                <button
                  onClick={() => setShowAllModal(false)}
                  aria-label="Close reviews modal"
                  className="h-9 w-9 flex items-center justify-center bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
                {displayReviews.map((review) => (
                  <div key={review.id} className="flex gap-4 pb-6 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className="shrink-0">
                      <div className="h-11 w-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-semibold text-sm border border-slate-200/80 overflow-hidden">
                        {review.userPhoto ? (
                          <img src={review.userPhoto} alt={review.userName} className="w-full h-full object-cover" />
                        ) : (
                          review.userName?.charAt(0) || 'U'
                        )}
                      </div>
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">{review.userName}</h4>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                            <span>{review.nationality || 'Verified guest'}</span>
                            {review.tourDate && (
                              <>
                                <span className="text-slate-300">&middot;</span>
                                <span className="tabular-nums">{review.tourDate}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={cn(
                                "h-3.5 w-3.5",
                                i < (review.rating || 5) ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-200"
                              )} 
                            />
                          ))}
                        </div>
                      </div>
                      
                      <div className="space-y-1.5">
                        {review.title && <h5 className="text-sm font-semibold text-slate-900">{review.title}</h5>}
                        <p className="text-sm leading-relaxed text-slate-600">{review.comment}</p>
                      </div>

                      {review.images && review.images.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                          {review.images.map((img, i) => (
                            <div key={i} className="aspect-square rounded-lg overflow-hidden bg-slate-50 border border-slate-200/70 group cursor-zoom-in" onClick={() => window.open(img, '_blank')}>
                              <SmartImage src={img} alt={`Review ${i}`} aspectRatio="square" className="group-hover:scale-105 transition-transform duration-300" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Write Review Modal */}
      <AnimatePresence>
        {showWriteModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWriteModal(false)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              className="relative w-full max-w-xl max-h-[90vh] bg-white rounded-2xl shadow-xl border border-slate-200 flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 tracking-tight">Write a review</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Share your experience with fellow travelers</p>
                </div>
                <button
                  onClick={() => setShowWriteModal(false)}
                  aria-label="Close write review modal"
                  className="h-9 w-9 flex items-center justify-center bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {auth.currentUser ? (
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 no-scrollbar pb-8">
                  {/* Rating Selector */}
                  <div className="flex flex-col items-center justify-center space-y-2.5 py-4 bg-slate-50/70 rounded-xl border border-slate-200/70">
                    <span className="text-xs font-medium text-slate-600">How was your experience?</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-label={`Rate ${s} out of 5 stars`}
                          onClick={() => setRating(s)}
                          className="transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                        >
                          <Star className={cn("h-8 w-8 transition-colors", rating >= s ? "fill-amber-400 text-amber-400" : "text-slate-200 fill-slate-100")} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Your name</label>
                      <input 
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none transition-colors"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Nationality</label>
                      <select 
                        required
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none transition-colors"
                      >
                        <option value="">Select country</option>
                        {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Tour date</label>
                    <input 
                      type="date"
                      required
                      value={tourDate}
                      onChange={(e) => setTourDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Headline</label>
                    <input 
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Memorable sunrise trek"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Review details</label>
                    <textarea 
                      required
                      rows={4}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share details about the guide, locations, and pacing of your trip..."
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-slate-700">Photos (up to 5)</label>
                    <div className="flex flex-wrap gap-2.5">
                      {images.map((url, idx) => (
                        <div key={idx} className="relative h-18 w-18 rounded-xl overflow-hidden border border-slate-200 group">
                          <img src={url} alt={`Upload ${idx + 1}`} className="h-full w-full object-cover" />
                          <button 
                            type="button" 
                            aria-label="Remove photo"
                            onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute inset-0 bg-slate-950/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="h-4 w-4 text-white" />
                          </button>
                        </div>
                      ))}
                      {images.length < 5 && (
                        <div className="relative h-18 w-18 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center gap-1 bg-slate-50/70 transition-colors hover:border-slate-400 cursor-pointer group">
                          {isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
                          ) : (
                            <>
                              <Camera className="h-4 w-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
                              <span className="text-[10px] font-medium text-slate-500">Add</span>
                            </>
                          )}
                          <input 
                            type="file" 
                            multiple 
                            accept="image/*" 
                            disabled={isUploading}
                            onChange={handleImageUpload}
                            className="absolute inset-0 opacity-0 cursor-pointer" 
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || isUploading}
                    className="w-full bg-primary hover:opacity-95 text-white py-3 rounded-xl font-semibold text-sm transition-opacity disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                      </span>
                    ) : 'Submit review'}
                  </button>
                </form>
              ) : (
                <div className="p-10 text-center space-y-5">
                  <div className="h-14 w-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                    <User className="h-6 w-6" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-lg font-semibold text-slate-900">Sign in required</h4>
                    <p className="text-sm text-slate-500 max-w-sm mx-auto">Sign in to your account to share a verified guest review.</p>
                  </div>
                  <button 
                    onClick={() => window.location.href = '/login'}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl font-medium text-sm transition-colors cursor-pointer"
                  >
                    Sign in to continue
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
