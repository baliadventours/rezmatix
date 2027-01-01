import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { db, collection, query, orderBy, onSnapshot, where, limit } from "../lib/firebase";
import { Tour, Category, Review, BlogPost } from "../types";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Leaf,
  Play,
  Compass,
  Clock,
  Globe,
  Zap,
} from "lucide-react";
import * as LucideIcons from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import TourCard from "../components/TourCard";
import { useSettings } from "../lib/SettingsContext";
import SearchForm from "../components/Home/SearchForm";
import { Helmet } from "react-helmet-async";
import FormattedPrice from "../components/FormattedPrice";
import { cn } from "../lib/utils";

import MobileHomeHeader from "../components/Home/MobileHomeHeader";
import MobileHomePresets from "../components/Home/MobileHomePresets";
import SmartImage from "../components/SmartImage";
import LazySection from "../components/LazySection";

// Lazy load non-critical home sections
const TopRatedTours = lazy(() => import("../components/Home/TopRatedTours"));
const ReviewSlider = lazy(() => import("../components/Home/ReviewSlider"));
const BlogSection = lazy(() => import("../components/Home/BlogSection"));
const CarRentalShowcase = lazy(() => import("../components/Home/CarRentalShowcase"));

const CategoryIcon = ({
  iconName,
  className,
}: {
  iconName?: string;
  className: string;
}) => {
  if (!iconName) return <LucideIcons.LayoutGrid className={className} />;

  if (iconName.startsWith("http")) {
    return (
      <img
        src={iconName}
        className={cn("object-contain", className)}
        referrerPolicy="no-referrer"
      />
    );
  }

  const IconComponent = (LucideIcons as any)[iconName] || LucideIcons.Compass;
  return <IconComponent className={className} />;
};

const SliderTourCard = ({ tour }: { tour: Tour }) => {
  return (
    <Link
      to={`/tour/${tour.slug || tour.id}`}
      className="block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <SmartImage
          src={
            tour.featuredImage ||
            tour.gallery?.[0] ||
            "https://picsum.photos/seed/placeholder/800/600"
          }
          alt={tour.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          aspectRatio="auto"
          width={400}
          quality={75}
        />
        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-xs font-black text-gray-900 flex items-center gap-1 shadow-sm">
          <LucideIcons.Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
          <span>{tour.rating ? Number(tour.rating).toFixed(1) : "4.9"}</span>
        </div>
        <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] font-black text-white uppercase tracking-wider">
          {tour.duration}
        </div>
      </div>

      <div className="p-4 space-y-2 text-left">
        <h4 className="text-base font-black text-gray-900 line-clamp-1 leading-tight group-hover:text-primary transition-colors">
          {tour.title}
        </h4>
        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
          {tour.description}
        </p>
        <div className="pt-2 border-t border-gray-50 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
              Price Starts At
            </span>
            <span className="text-lg font-black text-primary leading-none mt-0.5">
              <FormattedPrice
                amount={tour.discountPrice || tour.regularPrice}
              />
            </span>
          </div>
          <div className="inline-flex items-center gap-1 text-[10px] font-black text-white bg-primary px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm hover:bg-orange-600 transition-colors">
            Book Now <ArrowRight className="h-3 w-3" />
          </div>
        </div>
      </div>
    </Link>
  );
};

import { generateOrganizationSchema } from "../lib/seoUtils";

const DEFAULT_FALLBACK_TOURS: Tour[] = [
  {
    id: "ubud-day-tour-seed",
    slug: "ubud-day-tour",
    title: "Ubud Day Tour: Monkey Forest, Rice Terraces & Waterfall",
    description: "Spend a day getting to know the real Ubud, the place everyone falls in love with.",
    duration: "6-8 Hours",
    regularPrice: 45,
    discountPrice: 35,
    featuredImage: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80",
    gallery: ["https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80"],
    rating: 4.9,
    reviewsCount: 124,
    isPopular: true,
    categoryId: "culture-fallback",
    status: "published",
    highlights: ["Sacred Monkey Forest Sanctuary", "Tegalalang Rice Terraces", "Tegenungan Waterfall"],
    inclusions: ["AC transport", "Driver guide", "Entrance tickets"],
    exclusions: ["Lunch", "Personal expenses"],
    itinerary: [],
    location: "Ubud, Bali",
    locationMapUrl: "",
    languages: ["English", "Indonesian"],
    packages: [],
    faqs: [],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "mount-batur-trek-seed",
    slug: "mount-batur-sunrise-trek",
    title: "Mount Batur Sunrise Trekking with Natural Hot Spring",
    description: "Hike up to the active volcano Mount Batur to see an incredibly spectacular sunrise over Bali island.",
    duration: "8-10 Hours",
    regularPrice: 65,
    discountPrice: 49,
    featuredImage: "https://images.unsplash.com/photo-1518548419070-2c61b179ad65?auto=format&fit=crop&w=600&q=80",
    gallery: ["https://images.unsplash.com/photo-1518548419070-2c61b179ad65?auto=format&fit=crop&w=600&q=80"],
    rating: 4.8,
    reviewsCount: 96,
    isPopular: true,
    categoryId: "history-fallback",
    status: "published",
    highlights: ["Sunrise view from volcanic peak", "Natural thermal hot spring soak", "Coffee plantation visit"],
    inclusions: ["Hotel pickup/dropoff", "Local trekking guide", "Breakfast at summit", "Hot spring tickets"],
    exclusions: ["Gratuities"],
    itinerary: [],
    location: "Kintamani, Bali",
    locationMapUrl: "",
    languages: ["English", "Indonesian"],
    packages: [],
    faqs: [],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "nusa-penida-tour-seed",
    slug: "nusa-penida-one-day-tour",
    title: "Nusa Penida One Day Tour with Snorkeling Activities",
    description: "Sail away to exotic Nusa Penida island and visit iconic Kelingking Beach, Broken Beach, and snorkel with mantas.",
    duration: "10-12 Hours",
    regularPrice: 75,
    discountPrice: 59,
    featuredImage: "https://images.unsplash.com/photo-1537953773315-221350741d53?auto=format&fit=crop&w=600&q=80",
    gallery: ["https://images.unsplash.com/photo-1537953773315-221350741d53?auto=format&fit=crop&w=600&q=80"],
    rating: 4.9,
    reviewsCount: 148,
    isPopular: true,
    categoryId: "beach-fallback",
    status: "published",
    highlights: ["Kelingking T-Rex Beach", "Broken Beach / Angel Billabong", "Snorkeling with Manta Rays"],
    inclusions: ["Fast boat ticket return", "Island private transport", "Lunch", "Snorkeling gear and boat"],
    exclusions: ["Retribution fee"],
    itinerary: [],
    location: "Nusa Penida, Bali",
    locationMapUrl: "",
    languages: ["English", "Indonesian"],
    packages: [],
    faqs: [],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "uluwatu-kecak-seed",
    slug: "uluwatu-temple-sunset-kecak-dance",
    title: "Uluwatu Temple Sunset Tour with Kecak Fire Dance Show",
    description: "Watch the incredible sunset over the Indian Ocean from Uluwatu cliff temple, then watch the legendary Kecak dance.",
    duration: "5-6 Hours",
    regularPrice: 39,
    discountPrice: 29,
    featuredImage: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=600&q=80",
    gallery: ["https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=600&q=80"],
    rating: 4.7,
    reviewsCount: 82,
    isPopular: false,
    categoryId: "culture-fallback",
    status: "published",
    highlights: ["Uluwatu cliff-top temple", "Sunset ocean panorama", "Kecak Fire Dance performance"],
    inclusions: ["AC private car", "Driver guide", "Uluwatu temple tickets", "Kecak dance tickets"],
    exclusions: ["Dinner"],
    itinerary: [],
    location: "Uluwatu, Bali",
    locationMapUrl: "",
    languages: ["English", "Indonesian"],
    packages: [],
    faqs: [],
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const DEFAULT_FALLBACK_REVIEWS: Review[] = [
  {
    id: "review-1",
    userName: "Emma Watson",
    nationality: "United Kingdom",
    rating: 5,
    title: "Absolutely incredible experience!",
    comment: "The Ubud Day Tour was the highlight of our Bali trip. Our guide was incredibly knowledgeable and the rice terraces were stunning.",
    tourTitle: "Ubud Day Tour: Monkey Forest & Rice Terraces",
    tourDate: "May 2026",
    userPhoto: "",
    userId: "user-1",
    status: "approved",
    createdAt: new Date()
  },
  {
    id: "review-2",
    userName: "David Miller",
    nationality: "Australia",
    rating: 5,
    title: "Breathtaking sunrise trekking!",
    comment: "Hiking Mount Batur is tough but 100% worth it. The view at the peak was stunning and the natural hot spring afterwards was perfect.",
    tourTitle: "Mount Batur Sunrise Trekking",
    tourDate: "May 2026",
    userPhoto: "",
    userId: "user-2",
    status: "approved",
    createdAt: new Date()
  }
];

const DEFAULT_FALLBACK_POSTS: BlogPost[] = [
  {
    id: "post-1",
    title: "10 Most Beautiful Places to Visit in Ubud, Bali",
    slug: "beautiful-places-to-visit-in-ubud",
    excerpt: "Ubud is renowned as Bali's cultural heart filled with beautiful rice fields, monkey sanctuaries, stunning waterfalls and palaces.",
    featuredImage: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80",
    category: "Travel Guide",
    tags: ["Ubud", "Bali", "Travel Tips"],
    author: "Bali Admin",
    status: "published",
    content: "Ubud is the spiritual and cultural heart of Bali...",
    publishedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "post-2",
    title: "The Ultimate Guide to Hiking Mount Batur for Sunrise",
    slug: "ultimate-mount-batur-sunrise-trek-guide",
    excerpt: "Everything you need to know before trekking Mount Batur's active volcanic peak to catch one of the most stunning sunrises of your life.",
    featuredImage: "https://images.unsplash.com/photo-1518548419070-2c61b179ad65?auto=format&fit=crop&w=600&q=80",
    category: "Adventure Tours",
    tags: ["Mount Batur", "Trekking", "Sunrise"],
    author: "Bali Admin",
    status: "published",
    content: "Hiking Mount Batur is one of Bali’s highly-rated activities...",
    publishedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const SLIDES = [
  {
    image: "",
    subtitle: "WELCOME TO BALI ADVENTURES",
    title: "Where Adrenaline Meets Natural Beauty",
    description: "Experience an unforgettable off-road journey through lush jungles, scenic rice fields, muddy trails, rivers, and exciting jungle tracks designed for riders of all skill levels.",
    badge: "Ubud, Bali",
    link: "/tours?search=atv"
  },
  {
    image: "",
    subtitle: "UNFORGETTABLE OFF-ROAD JOURNEYS",
    title: "Explore the Wild Side of Ubud",
    description: "Get ready to discover why we offer some of Bali's most exciting and action-packed outdoor experiences.",
    badge: "Exciting Trails",
    link: "/tours?search=atv"
  },
  {
    image: "",
    subtitle: "MUDDY TRAILS & RICE FIELDS",
    title: "Conquer Scenic Bali Landscapes",
    description: "Ride through exciting muddy tracks, scenic rivers, and traditional villages on our high-performance quad bikes.",
    badge: "Adrenaline Rush",
    link: "/tours?search=atv"
  },
  {
    image: "",
    subtitle: "RIDE WITH CONFIDENCE",
    title: "Designed for All Skill Levels",
    description: "Whether you're traveling solo, as a couple, with family, or in a group, our professional team ensures a safe, fun, and thrilling experience.",
    badge: "Safe & Professional",
    link: "/tours?search=atv"
  },
  {
    image: "",
    subtitle: "MEMORIES TO LAST A LIFETIME",
    title: "Bali's Ultimate Outdoor Adventure",
    description: "Our dedicated professional guides deliver non-stop fun and support as you navigate Ubud's best ATV trails.",
    badge: "Top Rated",
    link: "/tours?search=atv"
  }
];

export default function Home() {
  const { settings, builderSettings } = useSettings();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeVideoModal, setActiveVideoModal] = useState<string | null>(null);

  const heroBlock = builderSettings?.blocks.find(b => b.id === 'hero');
  const imagesToUse = heroBlock?.heroImages?.length ? heroBlock.heroImages : settings?.heroImages;
  const singleImageToUse = heroBlock?.image || settings?.heroImage;

  const getHeroTitle = () => {
    const val = heroBlock?.headline || settings?.heroTitle;
    return typeof val === 'string' && val.trim() !== '' ? val : null;
  };
  const getHeroSubtitle = () => {
    const val = heroBlock?.subheadline || settings?.heroSubtitle;
    return typeof val === 'string' && val.trim() !== '' ? val : null;
  };
  const getHeroDescription = () => {
    const val = heroBlock?.description || settings?.heroDescription;
    return typeof val === 'string' && val.trim() !== '' ? val : null;
  };

  const getHeroBadge = () => {
    const val = heroBlock?.badge;
    return typeof val === 'string' && val.trim() !== '' ? val : null;
  };
  const getPrimaryButtonText = (fallback: string) => {
    const val = heroBlock?.primaryButtonText;
    return typeof val === 'string' && val.trim() !== '' ? val : fallback;
  };
  const getPrimaryButtonLink = (fallback: string) => {
    const val = heroBlock?.primaryButtonLink;
    return typeof val === 'string' && val.trim() !== '' ? val : fallback;
  };
  const getSecondaryButtonText = (fallback: string) => {
    const val = heroBlock?.secondaryButtonText;
    return typeof val === 'string' && val.trim() !== '' ? val : fallback;
  };
  const getSecondaryButtonLink = (fallback: string) => {
    const val = heroBlock?.secondaryButtonLink;
    return typeof val === 'string' && val.trim() !== '' ? val : fallback;
  };

  const getHeroBullets = () => {
    if (heroBlock?.heroBullets && heroBlock.heroBullets.length > 0) return heroBlock.heroBullets;
    return ['Free Cancellation up to 24h', 'Verified English Speaking Guides', 'Instant Confirmation'];
  };

  const getHeroOverlayClass = () => {
    const opacity = heroBlock?.overlayOpacity || 'gradient';
    switch(opacity) {
      case 'dark': return 'bg-black/80';
      case 'medium': return 'bg-black/55';
      case 'light': return 'bg-black/25';
      case 'none': return 'bg-transparent';
      case 'gradient':
      default: return 'bg-gradient-to-t from-black/90 via-black/50 to-black/30';
    }
  };

  const slidesToUse = useMemo(() => {
    const baseTitle = getHeroTitle() || "Where Adrenaline Meets Natural Beauty";
    const baseSubtitle = getHeroSubtitle() || (settings?.siteName ? `WELCOME TO ${settings.siteName.toUpperCase()}` : "WELCOME TO REZMATIX");
    const baseDesc = getHeroDescription() || "Experience an unforgettable off-road journey through lush jungles, scenic rice fields, muddy trails, rivers, and exciting jungle tracks designed for riders of all skill levels.";

    const hasCustomTitle = !!getHeroTitle();
    const hasCustomSubtitle = !!getHeroSubtitle();
    const hasCustomDesc = !!getHeroDescription();

    let result = [...SLIDES];

    if (imagesToUse && Array.isArray(imagesToUse) && imagesToUse.length > 0) {
      result = imagesToUse.map((image, idx) => {
        const baseSlide = SLIDES[idx % SLIDES.length] || SLIDES[0];
        return { ...baseSlide, image };
      });
    } else if (singleImageToUse) {
      result = SLIDES.map((slide, idx) => {
        if (idx === 0) return { ...slide, image: singleImageToUse };
        return slide;
      });
    }

    return result.map(slide => ({
      ...slide,
      badge: getHeroBadge() || slide.badge,
      title: hasCustomTitle ? baseTitle : slide.title,
      subtitle: hasCustomSubtitle ? baseSubtitle : (slide.subtitle.includes('GORILLA') ? baseSubtitle : slide.subtitle),
      description: hasCustomDesc ? baseDesc : slide.description.replace(/Gorilla ATV Adventure/ig, settings?.siteName || 'Rezmatix'),
    }));
  }, [imagesToUse, singleImageToUse, heroBlock?.headline, heroBlock?.subheadline, heroBlock?.description, settings?.heroImages, settings?.heroImage, settings?.heroTitle, settings?.heroSubtitle, settings?.heroDescription, settings?.siteName]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slidesToUse.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slidesToUse.length]);

  const [tours, setTours] = useState<Tour[]>(() => {
    if (
      typeof window !== "undefined" &&
      (window as any).__PRELOADED_DATA__?.featuredTours
    ) {
      return (window as any).__PRELOADED_DATA__.featuredTours;
    }
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("bali_cached_tours");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return DEFAULT_FALLBACK_TOURS;
  });
  const [loading, setLoading] = useState(() => {
    if (
      typeof window !== "undefined" &&
      (window as any).__PRELOADED_DATA__?.featuredTours
    ) {
      return false;
    }
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("bali_cached_tours");
        if (cached && JSON.parse(cached).length > 0) {
          return false;
        }
      } catch (e) {}
    }
    return true;
  });
  const [selectedMobileCategory, setSelectedMobileCategory] = useState("all");
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);

  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("bali_cached_categories");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    // Elegant default categories to prevent any skeletons on first-ever load
    return [
      { id: "culture-fallback", name: "Art & Culture", icon: "Compass" },
      { id: "beach-fallback", name: "Beach", icon: "Sun" },
      { id: "food-fallback", name: "Food & Drink", icon: "Tag" },
      { id: "history-fallback", name: "History", icon: "Activity" }
    ] as Category[];
  });
  const [reviews, setReviews] = useState<Review[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("bali_cached_reviews");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return [];
  });
  const [posts, setPosts] = useState<BlogPost[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("bali_cached_posts");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }
    return DEFAULT_FALLBACK_POSTS;
  });
  const [mobileSearchTerm, setMobileSearchTerm] = useState("");
  const [isAllCategoriesModalOpen, setIsAllCategoriesModalOpen] =
    useState(false);

  const siteUrl = window.location.origin;
  const organizationSchema = generateOrganizationSchema(siteUrl);

  const handleMobileSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileSearchTerm.trim()) return;
    navigate(`/tours?search=${encodeURIComponent(mobileSearchTerm)}`);
  };

  const homeTitle = (
    settings?.homeTitleFormat || "{{siteName}} - Adventure Tours in Bali"
  ).replace("{{siteName}}", settings?.siteName || "Bali Adventours");

  const getYoutubeId = (url: string) => {
    if (!url) return null;
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };


  
  const videoId = heroBlock?.youtubeUrl 
    ? getYoutubeId(heroBlock.youtubeUrl) 
    : (settings?.heroYoutubeUrl ? getYoutubeId(settings.heroYoutubeUrl) : null);

  useEffect(() => {
    const q = query(collection(db, "tours"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tourData = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Tour)
        .filter((t) => {
          const st = (t.status || "published").toLowerCase();
          return st !== "draft" && st !== "archived";
        });
      tourData.sort((a, b) => {
        const getTimestampMillis = (val: any): number => {
          if (!val) return 0;
          if (typeof val.toMillis === "function") return val.toMillis();
          if (typeof val.seconds === "number") return val.seconds * 1000;
          if (val instanceof Date) return val.getTime();
          if (typeof val === "string" || typeof val === "number") return new Date(val).getTime() || 0;
          return 0;
        };
        return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
      });
      setTours(tourData);
      setLoading(false);
      try {
        localStorage.setItem("bali_cached_tours", JSON.stringify(tourData.slice(0, 48)));
      } catch (e) {}
    }, (error) => {
      console.error("[Home Tours Snapshot Error]:", error);
      setLoading(false);
    });

    const timer = setTimeout(() => {
      setIsVideoLoaded(true);
    }, 1000);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    // 1. Fetch Categories
    const unsubCats = onSnapshot(collection(db, "categories"), (snapshot) => {
      const catData = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }) as Category)
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      if (catData.length > 0) {
        setCategories(catData);
        try {
          localStorage.setItem("bali_cached_categories", JSON.stringify(catData));
        } catch (e) {}
      }
    }, (err) => {
      console.warn("Categories onSnapshot error:", err);
    });

    // 2. Fetch Reviews (approved)
    const reviewQuery = query(
      collection(db, "reviews"),
      where("status", "==", "approved"),
    );
    const unsubReviews = onSnapshot(reviewQuery, (snapshot) => {
      const reviewData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Review);
      const sorted = reviewData
        .sort((a: any, b: any) => {
          const timeA = a.createdAt?.seconds 
            ? a.createdAt.seconds * 1000 + (a.createdAt.nanoseconds || 0) / 1000000
            : (a.createdAt instanceof Date ? a.createdAt.getTime() : typeof a.createdAt === 'number' ? a.createdAt : 0);
          const timeB = b.createdAt?.seconds 
            ? b.createdAt.seconds * 1000 + (b.createdAt.nanoseconds || 0) / 1000000
            : (b.createdAt instanceof Date ? b.createdAt.getTime() : typeof b.createdAt === 'number' ? b.createdAt : 0);
          return timeB - timeA;
        })
        .slice(0, 6);
      setReviews(sorted);
      try {
        localStorage.setItem("bali_cached_reviews", JSON.stringify(sorted));
      } catch (e) {}
    });

    // 3. Fetch Blog Posts (published)
    const postQuery = query(
      collection(db, "posts"),
      where("status", "in", ["published", "active"]),
    );
    const unsubPosts = onSnapshot(postQuery, (snapshot) => {
      const postData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as BlogPost);
      postData.sort((a, b) => {
        const getTimestampMillis = (val: any): number => {
          if (!val) return 0;
          if (typeof val.toMillis === "function") return val.toMillis();
          if (typeof val.seconds === "number") return val.seconds * 1000;
          if (val instanceof Date) return val.getTime();
          if (typeof val === "string" || typeof val === "number") return new Date(val).getTime() || 0;
          return 0;
        };
        return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
      });
      const limitedPosts = postData.slice(0, 6);
      setPosts(limitedPosts);
      try {
        localStorage.setItem("bali_cached_posts", JSON.stringify(limitedPosts));
      } catch (e) {}
    }, (error) => {
      console.error("[Home Posts Snapshot Error]:", error);
    });

    return () => {
      unsubCats();
      unsubReviews();
      unsubPosts();
    };
  }, []);

  const filteredTours = tours.filter(
    (t) =>
      selectedMobileCategory === "all" ||
      t.categoryId === selectedMobileCategory,
  );

  const getFavoriteTours = () => {
    let favs = tours.filter((t) => (t.rating || 0) >= 4.5);
    if (favs.length === 0) favs = tours;
    return favs.sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6);
  };
  const favoriteTours = getFavoriteTours();

  const getFeaturedToursData = () => {
    const block = builderSettings?.blocks?.find(b => b.id === 'featuredTours');
    if (block?.tourIds && block.tourIds.length > 0) {
      const tourMap = new Map(tours.map(t => [t.id, t]));
      const selected = block.tourIds.map(id => tourMap.get(id)).filter((t): t is Tour => !!t);
      if (selected.length > 0) return selected;
    }
    return filteredTours;
  };

  const getGuestFavoritesData = () => {
    const block = builderSettings?.blocks?.find(b => b.id === 'guestFavorites');
    if (block?.tourIds && block.tourIds.length > 0) {
      const tourMap = new Map(tours.map(t => [t.id, t]));
      const selected = block.tourIds.map(id => tourMap.get(id)).filter((t): t is Tour => !!t);
      if (selected.length > 0) return selected;
    }
    return favoriteTours;
  };

  const showEmptyState = !loading && tours.length === 0;

  // Theme Logic
  const getBlock = (id: string) => builderSettings?.blocks.find(b => b.id === id);
  const heroStyle = getBlock('hero')?.design || "slideshow-atv";
  const featuredToursStyle = getBlock('featuredTours')?.design || "default";
  const reviewsStyle = getBlock('reviews')?.design || "slider";
  const blogStyle = getBlock('blog')?.design || "carousel";

  const renderHero = () => {
    switch (heroStyle) {
      case "youtube-video": {
        const heroBlock = getBlock('hero');
        const headline = getHeroTitle() || settings?.siteName || "Adventure Awaits";
        const subheadline = getHeroSubtitle() || settings?.siteDescription || "Explore the best tours with us.";
        return (
          <section className="relative h-screen min-h-[650px] w-full overflow-hidden bg-black flex items-center justify-center">
            {/* Background Video */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {videoId ? (
                <iframe
                  className="absolute w-[300vw] h-[300vh] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none md:w-[150vw] md:h-[150vh]"
                  src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${videoId}&playsinline=1`}
                  allow="autoplay; encrypted-media"
                  frameBorder="0"
                  allowFullScreen
                />
              ) : (
                <div className="absolute inset-0 bg-gray-900" />
              )}
              <div className="absolute inset-0 bg-black/50 z-10" />
            </div>

              {/* Content Overlay */}
              <div className="relative z-20 container mx-auto px-6 lg:px-12 flex flex-col justify-center h-full text-center items-center">
                <span className="text-white/80 font-medium tracking-wide text-sm mb-4 block">
                  {getHeroSubtitle() || "Curated Travel Experiences"}
                </span>
                <motion.h1 
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7 }}
                  className="text-4xl md:text-6xl lg:text-7xl font-semibold text-white tracking-tight max-w-4xl leading-[1.08]"
                >
                  {headline}
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.15 }}
                  className="mt-5 text-base md:text-xl text-white/85 max-w-2xl leading-relaxed"
                >
                  {getHeroDescription() || subheadline}
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                  className="mt-9"
                >
                  <Link
                    to={getPrimaryButtonLink("/tours")}
                    className="px-7 py-3.5 bg-primary text-white rounded-xl font-semibold text-sm hover:opacity-95 transition-opacity inline-flex items-center gap-2"
                  >
                    Explore Tours <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              </div>
          </section>
        );
      }
      
      case "slideshow-atv": {
        return (
          <section className="relative h-screen min-h-[650px] w-full overflow-hidden bg-slate-950 flex items-center justify-center">
            {/* Background Slideshow */}
            <div className="absolute inset-0">
              <AnimatePresence initial={false}>
                <motion.div
                  key={currentSlide}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.0, ease: "easeInOut" }}
                  className="absolute inset-0"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/15 z-10" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10 z-10" />
                  {slidesToUse[currentSlide]?.image ? (
                    <img
                      src={slidesToUse[currentSlide]?.image}
                      alt={slidesToUse[currentSlide]?.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-slate-950" />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Content Overlay */}
            <div className="relative z-20 container mx-auto px-6 lg:px-12 flex flex-col justify-center h-full text-left pt-16">
              <div className="max-w-3xl space-y-5">
                {/* Eyebrow & Subtitle */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={`badge-${currentSlide}`}
                  transition={{ duration: 0.5 }}
                  className="flex items-center gap-3 text-xs font-medium text-white/80 tracking-wide"
                >
                  <span>{slidesToUse[currentSlide]?.badge}</span>
                  {slidesToUse[currentSlide]?.subtitle && (
                    <>
                      <span aria-hidden="true" className="text-white/40">·</span>
                      <span className="text-white/70">{slidesToUse[currentSlide]?.subtitle}</span>
                    </>
                  )}
                </motion.div>

                {/* Heading */}
                <motion.h1
                  key={`title-${currentSlide}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.08 }}
                  className="text-4xl md:text-6xl font-semibold text-white leading-[1.08] tracking-tight"
                >
                  {slidesToUse[currentSlide]?.title}
                </motion.h1>

                {/* Description */}
                <motion.p
                  key={`desc-${currentSlide}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.16 }}
                  className="text-base md:text-lg text-white/80 max-w-2xl leading-relaxed"
                >
                  {slidesToUse[currentSlide]?.description}
                </motion.p>

                {/* Call To Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.24 }}
                  className="flex flex-wrap items-center gap-3.5 pt-3"
                >
                  <Link
                    to={getPrimaryButtonLink("/tours?search=atv")}
                    className="px-6 py-3.5 bg-primary text-white hover:opacity-95 transition-opacity rounded-xl font-semibold text-sm inline-flex items-center gap-2"
                  >
                    <span>{getPrimaryButtonText("Explore Tours")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to={getSecondaryButtonLink("/contact")}
                    className="px-6 py-3.5 bg-white/12 backdrop-blur-md text-white hover:bg-white/20 transition-colors rounded-xl border border-white/20 font-medium text-sm inline-flex items-center gap-2"
                  >
                    <span>{getSecondaryButtonText("Inquire / Contact")}</span>
                    <LucideIcons.MessageSquare className="h-4 w-4 text-white/80" />
                  </Link>
                </motion.div>
              </div>
            </div>

            {/* Slider Navigation Arrows */}
            <button
              onClick={() =>
                setCurrentSlide((prev) => (prev === 0 ? slidesToUse.length - 1 : prev - 1))
              }
              className="absolute left-6 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-black/35 hover:bg-black/60 border border-white/15 text-white transition-colors"
              aria-label="Previous Slide"
            >
              <LucideIcons.ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() =>
                setCurrentSlide((prev) => (prev + 1) % slidesToUse.length)
              }
              className="absolute right-6 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full bg-black/35 hover:bg-black/60 border border-white/15 text-white transition-colors"
              aria-label="Next Slide"
            >
              <LucideIcons.ChevronRight className="h-5 w-5" />
            </button>

            {/* Dot Indicators */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
              {slidesToUse.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    currentSlide === idx ? "w-7 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"
                  )}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </section>
        );
      }

      case "airbnb-classic":
      case "airbnb-fluid": {
        const getPhotoTourLink = (keyword: string, fallbackTerm: string) => {
          const found = tours.find((t) =>
            t.title?.toLowerCase().includes(keyword.toLowerCase()),
          );
          if (found) return `/tour/${found.slug || found.id}`;
          return `/tours?search=${encodeURIComponent(fallbackTerm)}`;
        };

        return (
          <section className="relative min-h-[88vh] flex items-center pt-28 pb-16 bg-slate-50/70 text-slate-950 w-full overflow-hidden border-b border-slate-200/70">
            <div
              className={cn(
                "w-full flex flex-col lg:flex-row items-center gap-12 lg:gap-16 justify-center",
                heroStyle === "airbnb-fluid"
                  ? "px-6"
                  : "container mx-auto px-4 lg:px-8",
              )}
            >
              {/* Left Side: Title & Integrated Search Form */}
              <div className="w-full lg:w-[46%] flex flex-col justify-center space-y-6 z-10">
                <div>
                  <h1 className="text-4xl md:text-6xl font-semibold text-slate-950 leading-[1.08] tracking-tight whitespace-pre-wrap">
                    {getHeroTitle() || (
                      <>
                        Discover <br />
                        <span className="text-primary">Balinese</span> Wonders
                      </>
                    )}
                  </h1>
                  <p className="mt-4 text-base text-slate-600 leading-relaxed whitespace-pre-wrap">
                    {getHeroDescription() || "Curated private tours and small-group adventures hosted by vetted local guides with transparent pricing and flexible schedules."}
                  </p>
                </div>

                {/* Search form embedded directly inside the Hero page flow */}
                <div className="w-full">
                  <SearchForm />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
                  <span>Private Local Guides</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>Flexible Schedules</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>Instant Confirmation</span>
                </div>
              </div>

              {/* Right Side: Dynamic 3-Photo Staggered Masonry Board */}
              {(() => {
                const configuredImages = (imagesToUse && imagesToUse.length > 0)
                  ? imagesToUse
                  : (singleImageToUse ? [singleImageToUse] : []);

                const tourImages = tours.map(t => t.featuredImage || t.gallery?.[0] || (t as any).coverImage || (t as any).image).filter(Boolean);

                const defaultUnsplash = [
                  "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80",
                  "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80",
                  "https://images.unsplash.com/photo-1539367628448-4bc5c9d171c8?auto=format&fit=crop&w=800&q=80"
                ];

                const img1 = configuredImages[0] || tourImages[0] || defaultUnsplash[0];
                const img2 = configuredImages[1] || tourImages[1] || defaultUnsplash[1];
                const img3 = configuredImages[2] || tourImages[2] || defaultUnsplash[2];

                const title1 = tours[0]?.title || "Exploring Rice Terrace";
                const title2 = tours[1]?.title || "Best Sunrise Trekking";
                const title3 = tours[2]?.title || "Scenic Island Highlights";

                return (
                  <div className="w-full lg:w-[54%] grid grid-cols-2 gap-4 select-none">
                    {/* Column 1 */}
                    <div className="space-y-4 pt-4 md:pt-8 flex flex-col justify-center">
                      <Link
                        to={getPhotoTourLink("rice", title1)}
                        className="block relative overflow-hidden rounded-2xl group shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer aspect-[3/4] bg-slate-200"
                      >
                        <SmartImage
                          src={img1}
                          alt={title1}
                          className="w-full h-full object-cover transform group-hover:scale-[1.03] transition-transform duration-500"
                          aspectRatio="portrait"
                          priority={true}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 min-h-[38%] flex flex-col justify-end z-[5]">
                          <span className="text-white font-semibold text-sm line-clamp-2">
                            {title1}
                          </span>
                          <span className="text-white/80 text-xs mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            View experience →
                          </span>
                        </div>
                      </Link>
                    </div>

                    {/* Column 2 */}
                    <div className="space-y-4">
                      <Link
                        to={getPhotoTourLink("trekking", title2)}
                        className="block relative overflow-hidden rounded-2xl group shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer aspect-square bg-slate-200"
                      >
                        <SmartImage
                          src={img2}
                          alt={title2}
                          className="w-full h-full object-cover transform group-hover:scale-[1.03] transition-transform duration-500"
                          aspectRatio="square"
                          priority={true}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 min-h-[38%] flex flex-col justify-end z-[5]">
                          <span className="text-white font-semibold text-sm line-clamp-2">
                            {title2}
                          </span>
                          <span className="text-white/80 text-xs mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            View experience →
                          </span>
                        </div>
                      </Link>
                      <Link
                        to={getPhotoTourLink("instagram", title3)}
                        className="block relative overflow-hidden rounded-2xl group shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer aspect-square bg-slate-200"
                      >
                        <SmartImage
                          src={img3}
                          alt={title3}
                          className="w-full h-full object-cover transform group-hover:scale-[1.03] transition-transform duration-500"
                          aspectRatio="square"
                          priority={true}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 min-h-[38%] flex flex-col justify-end z-[5]">
                          <span className="text-white font-semibold text-sm line-clamp-2">
                            {title3}
                          </span>
                          <span className="text-white/80 text-xs mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            View experience →
                          </span>
                        </div>
                      </Link>
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>
        );
      }

      case "modern-dark":
      case "modern-glass":
        const isGlass = heroStyle === "modern-glass";
        return (
          <section className="relative min-h-[88vh] flex items-center justify-center overflow-hidden bg-slate-950 px-4 pt-24 pb-16">
            <div className="absolute inset-0 opacity-35">
              {(singleImageToUse || imagesToUse?.[0]) ? (
                <img
                  src={singleImageToUse || imagesToUse?.[0]}
                  className="w-full h-full object-cover"
                  alt="Destination landscape"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="absolute inset-0 bg-slate-950" />
              )}
            </div>
            {isGlass && (
              <div className="absolute inset-0 backdrop-blur-[4px]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-slate-950" />

            <div className="relative z-10 max-w-4xl mx-auto text-center">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-300 mb-5">
                {getHeroSubtitle() || "Curated Local Expeditions"}
              </p>
              <h1 className="text-5xl md:text-7xl font-semibold text-white leading-[1.06] tracking-tight mb-6">
                {getHeroTitle() ? (
                  <span dangerouslySetInnerHTML={{__html: getHeroTitle()!.replace(/\n/g, '<br />')}} />
                ) : (
                  <>Journeys Crafted <br /> by Local Experts</>
                )}
              </h1>
              <p className="text-slate-300 text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
                {getHeroDescription() || "Private itineraries, verified local guides, and seamless logistics designed around your pace."}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to={getPrimaryButtonLink("/tours")}
                  className="px-7 py-3.5 bg-primary text-white rounded-xl font-semibold text-sm hover:opacity-95 transition-opacity"
                >
                  Browse Tours
                </Link>
                <Link
                  to="/planner"
                  className="px-7 py-3.5 bg-white/10 text-white rounded-xl font-medium text-sm hover:bg-white/15 transition-colors border border-white/15"
                >
                  Custom Trip Planner
                </Link>
              </div>
            </div>
          </section>
        );

      case "minimal-grid":
      case "minimal-type":
        const isType = heroStyle === "minimal-type";
        return (
          <section className="bg-white min-h-[82vh] flex flex-col md:flex-row border-b border-slate-200/80 pt-20">
            <div className="flex-1 p-8 md:p-16 lg:p-20 flex flex-col justify-center border-r border-slate-200/70">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400 mb-6">
                {getHeroSubtitle() || "Curated Editions"}
              </span>
              <h1
                className={cn(
                  "text-5xl md:text-7xl font-semibold tracking-tight leading-[1.04] text-slate-950 mb-8",
                  isType ? "font-serif font-normal" : "",
                )}
              >
                {getHeroTitle() ? (
                  <span dangerouslySetInnerHTML={{__html: getHeroTitle()!.replace(/\n/g, '<br />')}} />
                ) : (
                  <>Uncommon <br /> Perspectives.</>
                )}
              </h1>
              <div className="max-w-md">
                <p className="text-base text-slate-600 leading-relaxed mb-10">
                  {getHeroDescription() || "Thoughtfully paced cultural immersions and nature journeys guided by people who call the island home."}
                </p>
                <Link
                  to={getPrimaryButtonLink("/tours")}
                  className="inline-flex items-center gap-3 text-sm font-semibold text-slate-950 border-b border-slate-950 pb-1.5 hover:text-primary hover:border-primary transition-colors"
                >
                  <span>Explore Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="flex-1 hidden md:block overflow-hidden">
              {(singleImageToUse || imagesToUse?.[0]) ? (
                <img
                  src={singleImageToUse || imagesToUse?.[0]}
                  className="w-full h-full object-cover"
                  alt="Destination editorial view"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-slate-100 flex items-center justify-center p-8">
                  <div className="text-center text-xs text-slate-400">
                    Add a hero image in Website Builder
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case "premium-serif":
      case "premium-full":
        const isFull = heroStyle === "premium-full";
        return (
          <section
            className={cn(
              "relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-20",
              isFull ? "bg-stone-950" : "bg-stone-900",
            )}
          >
            <div className="absolute inset-0 opacity-45">
              {(singleImageToUse || imagesToUse?.[0]) ? (
                <img
                  src={singleImageToUse || imagesToUse?.[0]}
                  className="w-full h-full object-cover"
                  alt="Luxury Destination"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="absolute inset-0 bg-stone-950" />
              )}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/60" />

            <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
              <p className="font-serif italic text-amber-200/90 text-lg mb-5">
                {getHeroSubtitle() || "The Signature Collection"}
              </p>
              <h1 className="text-5xl md:text-7xl font-serif text-white leading-[1.08] mb-6">
                {getHeroTitle() ? (
                  <span dangerouslySetInnerHTML={{__html: getHeroTitle()!.replace(/\n/g, '<br />')}} />
                ) : (
                  <>Timeless Journeys <br /> in Motion</>
                )}
              </h1>
              <p className="max-w-xl mx-auto text-stone-200/85 text-base leading-relaxed mb-10">
                {getHeroDescription() || "Bespoke private travel crafted with local access, quiet hospitality, and unhurried pacing."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-8 text-sm font-medium text-white">
                <Link
                  to={getPrimaryButtonLink("/tours")}
                  className="border-b border-white/40 pb-1 hover:border-white transition-colors"
                >
                  Destinations
                </Link>
                <Link
                  to="/about"
                  className="border-b border-white/40 pb-1 hover:border-white transition-colors"
                >
                  Our Philosophy
                </Link>
                <Link
                  to={getSecondaryButtonLink("/contact")}
                  className="border-b border-white/40 pb-1 hover:border-white transition-colors"
                >
                  Private Inquiry
                </Link>
              </div>
            </div>
          </section>
        );

      case "saas-clean":
      case "saas-dash":
        return (
          <section className="relative pt-36 pb-24 overflow-hidden bg-slate-50/70 border-b border-slate-200/70">
            <div className="container mx-auto px-4 lg:px-8 relative z-10">
              <div className="flex flex-col lg:flex-row items-center gap-14">
                <div className="lg:w-1/2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-4">
                    {getHeroSubtitle() || "Direct Local Booking"}
                  </p>
                  <h1 className="text-4xl md:text-6xl font-semibold text-slate-950 tracking-tight leading-[1.08] mb-6">
                    {getHeroTitle() ? (
                      <span dangerouslySetInnerHTML={{__html: getHeroTitle()!.replace(/\n/g, '<br />')}} />
                    ) : (
                      <>Thoughtfully Planned <br /> Local Adventures</>
                    )}
                  </h1>
                  <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-lg mb-8">
                    {getHeroDescription() || "Book private day tours, drivers, and tailored itineraries directly with real-time availability and instant confirmation."}
                  </p>
                  <div className="flex flex-wrap gap-3.5">
                    <Link
                      to={getPrimaryButtonLink("/tours")}
                      className="px-6 py-3.5 bg-primary text-white rounded-xl font-semibold text-sm hover:opacity-95 transition-opacity"
                    >
                      Explore Tours
                    </Link>
                    <Link
                      to="/planner"
                      className="px-6 py-3.5 bg-white text-slate-900 border border-slate-200 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-colors"
                    >
                      Build Custom Itinerary
                    </Link>
                  </div>
                </div>
                <div className="lg:w-1/2 relative">
                  <img
                    src={singleImageToUse || imagesToUse?.[0] || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80"}
                    className="w-full aspect-[4/3] object-cover rounded-2xl shadow-md border border-slate-200/80"
                    alt="Featured destination"
                  />
                </div>
              </div>
            </div>
          </section>
        );

      case "split-media-right": {
        const headline = getHeroTitle() || "Curated Expeditions & Private Custom Adventures";
        const subtitle = getHeroSubtitle() || (getHeroBadge() || "Top-Rated Local Tour Operator");
        const desc = getHeroDescription() || "Hand-vetted tours, reliable private transport, and flexible schedules crafted for discerning travelers.";
        const mediaSrc = singleImageToUse || imagesToUse?.[0] || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80";
        const videoBg = heroBlock?.videoUrl || heroBlock?.youtubeUrl;

        return (
          <section className="relative min-h-[88vh] flex items-center pt-28 pb-16 bg-slate-950 text-white overflow-hidden">
            <div className="container mx-auto px-6 lg:px-12 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
                {/* Left Side: Copy & Actions */}
                <div className="lg:col-span-7 space-y-6">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-300">
                    {subtitle}
                  </p>

                  <h1 className="text-4xl md:text-6xl font-semibold leading-[1.08] tracking-tight text-white">
                    {headline}
                  </h1>

                  <p className="text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl">
                    {desc}
                  </p>

                  {/* Bullet Highlights */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {getHeroBullets().map((bullet, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 text-sm text-slate-200">
                        <LucideIcons.CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        <span>{bullet}</span>
                      </div>
                    ))}
                  </div>

                  {/* Actions & Search */}
                  <div className="flex flex-wrap items-center gap-3.5 pt-2">
                    <Link
                      to={getPrimaryButtonLink("/tours")}
                      className="px-6 py-3.5 bg-primary hover:opacity-95 text-white rounded-xl font-semibold text-sm transition-opacity inline-flex items-center gap-2 group"
                    >
                      <span>{getPrimaryButtonText("Explore All Tours")}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                    <Link
                      to={getSecondaryButtonLink("/contact")}
                      className="px-6 py-3.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-xl font-medium text-sm transition-colors inline-flex items-center gap-2"
                    >
                      <span>{getSecondaryButtonText("Custom Inquiry")}</span>
                      <LucideIcons.MessageSquare className="w-4 h-4 text-white/80" />
                    </Link>
                  </div>

                  {heroBlock?.showSearch !== false && (
                    <div className="pt-3 max-w-2xl">
                      <SearchForm />
                    </div>
                  )}
                </div>

                {/* Right Side: Clean Media Frame */}
                <div className="lg:col-span-5 relative">
                  <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-slate-900 shadow-xl group">
                    <div className="relative aspect-[4/5] overflow-hidden bg-slate-900">
                      {videoBg ? (
                        <div className="relative w-full h-full">
                          {videoId ? (
                            <iframe
                              className="w-full h-full object-cover scale-[1.3]"
                              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videoId}&playsinline=1`}
                              allow="autoplay; encrypted-media"
                            />
                          ) : (
                            <video src={videoBg} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                          )}
                        </div>
                      ) : (
                        <img src={mediaSrc} alt="Hero Media" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white text-xs font-medium">
                        <span className="inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-sm px-3 py-1.5 rounded-lg tabular-nums">
                          <LucideIcons.Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          4.9 / 5.0 · 1,200+ Verified Guests
                        </span>
                      </div>

                      {videoBg && (
                        <button
                          type="button"
                          aria-label="Play hero video"
                          onClick={() => setActiveVideoModal(videoBg)}
                          className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-white/90 text-slate-950 flex items-center justify-center shadow-lg hover:bg-white transition-colors"
                        >
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case "centered-overlay": {
        const headline = getHeroTitle() || "Experience Unmatched Balinese Wonders";
        const subtitle = getHeroSubtitle() || (getHeroBadge() || "Private Adventures & Local Hosts");
        const desc = getHeroDescription() || "Handpicked expeditions with instant confirmation and dedicated local support.";
        const bgImage = singleImageToUse || imagesToUse?.[0] || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=80";

        return (
          <section className="relative min-h-screen w-full flex flex-col justify-between pt-32 pb-16 bg-slate-950 text-white overflow-hidden">
            {/* Background Image / Overlay */}
            <div className="absolute inset-0 z-0">
              <img src={bgImage} className="w-full h-full object-cover" alt="Hero Cover" />
              <div className={cn("absolute inset-0 z-10", getHeroOverlayClass())} />
            </div>

            {/* Main Center Content */}
            <div className="relative z-20 container mx-auto px-6 lg:px-12 flex flex-col items-center text-center my-auto max-w-4xl space-y-6">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/80">
                {subtitle}
              </p>

              <h1 className="text-4xl md:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.06] text-white">
                {headline}
              </h1>

              <p className="text-base md:text-xl text-white/85 max-w-2xl leading-relaxed">
                {desc}
              </p>

              {/* Embedded Search Widget */}
              {heroBlock?.showSearch !== false && (
                <div className="w-full max-w-4xl pt-4">
                  <div className="p-2.5 bg-white/12 backdrop-blur-xl rounded-2xl border border-white/15">
                    <SearchForm />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Trust Metrics Bar */}
            <div className="relative z-20 container mx-auto px-6 lg:px-12 pt-10 border-t border-white/15">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center tabular-nums">
                <div className="space-y-1">
                  <span className="text-2xl md:text-3xl font-semibold text-white">10,000+</span>
                  <p className="text-xs text-white/70">Happy Travelers</p>
                </div>
                <div className="space-y-1">
                  <span className="text-2xl md:text-3xl font-semibold text-white">100+</span>
                  <p className="text-xs text-white/70">Handpicked Tours</p>
                </div>
                <div className="space-y-1">
                  <span className="text-2xl md:text-3xl font-semibold text-white">4.9 / 5.0</span>
                  <p className="text-xs text-white/70">Guest Rating</p>
                </div>
                <div className="space-y-1">
                  <span className="text-2xl md:text-3xl font-semibold text-white">24/7</span>
                  <p className="text-xs text-white/70">Local Concierge</p>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case "bento-grid-hero": {
        const headline = getHeroTitle() || "Explore Bali’s Peak Destinations";
        const desc = getHeroDescription() || "Private drivers, volcano sunrise treks, and curated cultural day trips across the island.";
        const bgImage = singleImageToUse || imagesToUse?.[0] || "https://images.unsplash.com/photo-1518548419070-2c61b179ad65?auto=format&fit=crop&w=1200&q=80";
        const topTour = tours[0];

        return (
          <section className="relative min-h-[88vh] pt-28 pb-16 bg-slate-950 text-white flex items-center overflow-hidden">
            <div className="container mx-auto px-6 lg:px-12 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Bento Card 1: Main Banner (Span 8) */}
                <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900 p-8 md:p-12 flex flex-col justify-between min-h-[480px] group">
                  <img src={bgImage} className="absolute inset-0 w-full h-full object-cover brightness-50 group-hover:scale-[1.02] transition-transform duration-500" alt="Featured destination" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent z-10" />

                  <div className="relative z-20 space-y-3">
                    <span className="text-xs font-medium uppercase tracking-[0.18em] text-white/75 block">
                      {getHeroBadge() || "Featured Experience"}
                    </span>
                    <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight text-white max-w-2xl">
                      {headline}
                    </h1>
                  </div>

                  <div className="relative z-20 space-y-5 pt-8">
                    <p className="text-base text-slate-200 max-w-xl leading-relaxed">
                      {desc}
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                      <Link
                        to={getPrimaryButtonLink("/tours")}
                        className="px-6 py-3 bg-primary hover:opacity-95 text-white rounded-xl font-semibold text-sm transition-opacity inline-flex items-center gap-2"
                      >
                        <span>{getPrimaryButtonText("Explore Tours")}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Right Column: Bento Cards 2 & 3 (Span 4) */}
                <div className="lg:col-span-4 grid grid-cols-1 gap-5">
                  {/* Bento Card 2: Spotlight Tour */}
                  <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900 p-6 flex flex-col justify-between min-h-[230px] group">
                    <img
                      src={topTour?.gallery?.[0] || topTour?.featuredImage || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80"}
                      className="absolute inset-0 w-full h-full object-cover brightness-50 group-hover:scale-[1.03] transition-transform duration-500"
                      alt="Spotlight Tour"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent z-10" />

                    <div className="relative z-20 flex items-center justify-between text-xs font-medium">
                      <span className="text-white/80">Top Rated</span>
                      {topTour?.regularPrice && (
                        <span className="text-white font-semibold tabular-nums">
                          <FormattedPrice amount={topTour.discountPrice || topTour.regularPrice} />
                        </span>
                      )}
                    </div>

                    <div className="relative z-20 space-y-2">
                      <h3 className="text-lg font-semibold text-white line-clamp-1">
                        {topTour?.title || "Mount Batur Sunrise Volcano Trek"}
                      </h3>
                      <Link
                        to={topTour ? `/tour/${topTour.slug || topTour.id}` : "/tours"}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90 hover:text-white transition-colors"
                      >
                        <span>View details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Bento Card 3: Direct Concierge */}
                  <div className="rounded-2xl border border-white/10 bg-slate-900/90 p-6 flex flex-col justify-between min-h-[230px]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Local Concierge Desk
                      </span>
                      <LucideIcons.ShieldCheck className="w-5 h-5 text-slate-400" />
                    </div>

                    <div className="space-y-4">
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Need custom itineraries or private driver arrangements? Speak directly with our local travel team.
                      </p>
                      <Link
                        to="/contact"
                        className="w-full py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-xl font-medium text-xs text-center block transition-colors"
                      >
                        Contact Concierge
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case "floating-card-hero": {
        const headline = getHeroTitle() || "Explore Bali Like Never Before";
        const desc = getHeroDescription() || "Hand-vetted local guides, private transport, and instant confirmation for all activities.";
        const bgImage = singleImageToUse || imagesToUse?.[0] || "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1600&q=80";

        return (
          <section className="relative min-h-[88vh] w-full flex items-center justify-start pt-28 pb-16 bg-slate-950 overflow-hidden">
            {/* Full Bleed Background Media */}
            <div className="absolute inset-0 z-0">
              <img src={bgImage} className="w-full h-full object-cover" alt="Floating Hero Cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent z-10" />
            </div>

            {/* Elevated Floating Search Island */}
            <div className="relative z-20 container mx-auto px-6 lg:px-12">
              <div className="max-w-xl bg-white/95 backdrop-blur-xl border border-slate-200/80 p-8 md:p-10 rounded-2xl shadow-xl text-slate-950 space-y-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {getHeroBadge() || "Private & Small-Group Tours"}
                </p>

                <h1 className="text-3xl md:text-5xl font-semibold text-slate-950 leading-tight tracking-tight">
                  {headline}
                </h1>

                <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                  {desc}
                </p>

                <div className="pt-2">
                  <SearchForm />
                </div>
              </div>
            </div>
          </section>
        );
      }

      default:
        return (
          <section className="relative h-[82vh] w-full overflow-hidden hidden md:block bg-slate-950">
            {videoId && isVideoLoaded ? (
              <div className="absolute inset-0 w-full h-full pointer-events-none scale-[1.05]">
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&controls=0&showinfo=0&rel=0&modestbranding=1&playlist=${videoId}&iv_load_policy=3&enablejsapi=1`}
                  title="Hero Background Video"
                  className="w-full h-full scale-[1.35] md:scale-[1.5]"
                  allow="autoplay; encrypted-media"
                />
              </div>
            ) : (
              <div className="absolute inset-0 w-full h-full">
                <SmartImage
                  src={
                    videoId
                      ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
                      : settings?.ogImage ||
                        "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1600&q=80"
                  }
                  alt="Bali Landscape"
                  className="h-full w-full object-cover"
                  priority
                  aspectRatio="auto"
                  width={1920}
                  quality={80}
                />
              </div>
            )}
            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white px-4 pb-20">
              <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-white/80">
                Explore Bali
              </p>
              <h1 className="mb-5 text-4xl font-semibold md:text-6xl leading-[1.08] tracking-tight max-w-4xl">
                Discover the Hidden Treasures of Bali
              </h1>
              <p className="mb-10 max-w-xl text-base md:text-lg text-white/85 leading-relaxed">
                Curated expeditions through active volcanoes, emerald rice
                terraces, and ancient water temples.
              </p>
            </div>

            <div className="absolute bottom-[130px] left-0 w-full z-30">
              <SearchForm />
            </div>
          </section>
        );
    }
  };

  const renderFeaturedTours = () => {
    const featuredBlock = getBlock('featuredTours');
    const hasCustomSelection = Boolean(featuredBlock?.tourIds && featuredBlock.tourIds.length > 0);
    const featuredToursData = getFeaturedToursData();
    const featuredHeadline = (featuredBlock?.headline && featuredBlock.headline.trim()) ? featuredBlock.headline.trim() : null;
    const featuredSubheadline = (featuredBlock?.subheadline && featuredBlock.subheadline.trim())
      ? featuredBlock.subheadline.trim()
      : ((featuredBlock?.description && featuredBlock.description.trim()) ? featuredBlock.description.trim() : null);
    const featuredBadge = (featuredBlock?.badge && featuredBlock.badge.trim()) ? featuredBlock.badge.trim() : null;

    switch (featuredToursStyle) {
      case "airbnb-classic":
      case "airbnb-fluid":
        return (
          <section className="container mx-auto px-4 py-16 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {featuredHeadline || "Featured Guest Favorites"}
                </h2>
                {featuredSubheadline && (
                  <p className="text-sm text-gray-500 mt-1">{featuredSubheadline}</p>
                )}
              </div>
              <Link
                to={getPrimaryButtonLink("/tours")}
                className="text-sm font-bold text-gray-900 underline underline-offset-4"
              >
                Show all ({tours.length || "50+"})
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {(hasCustomSelection ? featuredToursData : featuredToursData.slice(0, 4)).map((tour, index) => (
                <TourCard
                  key={tour.id}
                  tour={tour}
                  index={index}
                  variant="minimal"
                />
              ))}
            </div>
          </section>
        );

      case "modern-dark":
      case "modern-glass":
        return (
          <section className="py-20 bg-slate-950 overflow-hidden">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6 text-white">
                <div>
                  <span className="text-slate-400 font-medium text-xs uppercase tracking-[0.18em]">
                    {featuredBadge || "Signature Selection"}
                  </span>
                  <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mt-2">
                    {featuredHeadline || "Featured Journeys"}
                  </h2>
                </div>
                <p className="text-sm text-slate-400 max-w-sm">
                  {featuredSubheadline || "Private day tours and cultural experiences vetted by local hosts."}
                </p>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(hasCustomSelection ? featuredToursData : featuredToursData.slice(0, 3)).map((tour, index) => (
                  <TourCard
                    key={tour.id}
                    tour={tour}
                    index={index}
                    variant="modern"
                  />
                ))}
              </div>
            </div>
          </section>
        );

      case "minimal-grid":
      case "minimal-type":
        const isType = featuredToursStyle === "minimal-type";
        return (
          <section className="py-20 border-b border-slate-200/70">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="flex flex-col md:flex-row gap-14">
                <div className="md:w-1/4">
                  <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400 mb-3 block">
                    {featuredBadge || "Curated Selection"}
                  </span>
                  <h2 className="text-3xl font-semibold text-slate-950 tracking-tight leading-tight mb-4">
                    {featuredHeadline || "Signature Tours"}
                  </h2>
                  {featuredSubheadline && (
                    <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                      {featuredSubheadline}
                    </p>
                  )}
                  <Link
                    to={getPrimaryButtonLink("/tours")}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 border-b border-slate-900 pb-0.5 hover:text-primary hover:border-primary transition-colors"
                  >
                    View all tours
                  </Link>
                </div>
                <div className="md:w-3/4">
                  <div className="grid gap-10 sm:grid-cols-2">
                    {(hasCustomSelection ? featuredToursData : featuredToursData.slice(0, 4)).map((tour, index) => (
                      <Link key={tour.id} to={`/tour/${tour.slug || tour.id}`} className="group cursor-pointer block">
                        <div className="aspect-[16/10] bg-slate-100 rounded-2xl overflow-hidden mb-4">
                          <img
                            src={tour.gallery?.[0] || tour.featuredImage}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                            alt={tour.title}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-400 tabular-nums mb-1 block">
                          0{index + 1} · {tour.duration || "Full Day"}
                        </span>
                        <h3
                          className={cn(
                            "text-lg font-semibold text-slate-950 tracking-tight group-hover:text-primary transition-colors",
                            isType ? "font-serif font-normal" : "",
                          )}
                        >
                          {tour.title}
                        </h3>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case "premium-serif":
      case "premium-full":
        return (
          <section className="py-24 bg-[#faf8f5]">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="text-center mb-16">
                <h2 className="text-3xl md:text-5xl font-serif text-stone-900 mb-4 leading-tight">
                  {featuredHeadline || "The Signature Portfolio"}
                </h2>
                {featuredSubheadline && (
                  <p className="text-sm text-stone-500 font-serif italic max-w-xl mx-auto">
                    {featuredSubheadline}
                  </p>
                )}
              </div>
              <div className="grid gap-16">
                {(hasCustomSelection ? featuredToursData : featuredToursData.slice(0, 3)).map((tour, index) => (
                  <div
                    key={tour.id}
                    className={cn(
                      "flex flex-col lg:flex-row items-center gap-12",
                      index % 2 === 1 ? "lg:flex-row-reverse" : "",
                    )}
                  >
                    <div className="lg:w-1/2 aspect-[16/10] rounded-2xl overflow-hidden bg-stone-200">
                      <img
                        src={tour.gallery?.[0] || tour.featuredImage}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
                        alt={tour.title}
                      />
                    </div>
                    <div className="lg:w-1/2 space-y-5">
                      <span className="text-stone-400 font-serif italic text-base tabular-nums">
                        Edition 0{index + 1}
                      </span>
                      <h3 className="text-3xl font-serif text-stone-900 leading-snug">
                        {tour.title}
                      </h3>
                      <p className="text-stone-600 text-sm leading-relaxed max-w-md line-clamp-3">
                        {tour.description}
                      </p>
                      <Link
                        to={`/tour/${tour.slug || tour.id}`}
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-900 border-b border-stone-900 pb-1 hover:text-primary hover:border-primary transition-colors"
                      >
                        Explore journey <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case "saas-clean":
      case "saas-dash":
        return (
          <section className="py-20 container mx-auto px-4 lg:px-8">
            <div className="mb-12">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                {featuredBadge || "Featured Catalog"}
              </p>
              <h2 className="text-3xl md:text-4xl font-semibold text-slate-950 tracking-tight">
                {featuredHeadline || "Curated Experiences"}
              </h2>
              {featuredSubheadline && (
                <p className="mt-2 text-slate-500 text-base">
                  {featuredSubheadline}
                </p>
              )}
            </div>
            <div className="divide-y divide-slate-200/80 border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
              {(hasCustomSelection ? featuredToursData : featuredToursData.slice(0, 6)).map((tour, index) => (
                <div
                  key={tour.id}
                  className="p-6 md:p-8 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center gap-6 group"
                >
                  <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 font-semibold text-sm tabular-nums shrink-0">
                    0{index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-slate-950 mb-1 group-hover:text-primary transition-colors">
                      {tour.title}
                    </h3>
                    <p className="text-slate-500 text-sm line-clamp-1">
                      {tour.description}
                    </p>
                  </div>
                  <Link
                    to={`/tour/${tour.slug || tour.id}`}
                    className="px-4 py-2.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0 text-center"
                  >
                    View Tour
                  </Link>
                </div>
              ))}
            </div>
          </section>
        );

      default:
        return (
          <section className="container mx-auto px-4 py-14 md:py-20 lg:px-8">
            <div className="mb-10 hidden md:flex md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 mb-2">
                  {featuredBadge || "Handpicked Experiences"}
                </p>
                <h2 className="text-3xl md:text-4xl font-semibold text-slate-950 tracking-tight leading-tight">
                  {featuredHeadline || "Most Booked Tours"}
                </h2>
                <p className="mt-2 text-slate-500 text-base">
                  {featuredSubheadline || "Curated journeys our guests return to most"}
                </p>
              </div>
              <Link
                to={getPrimaryButtonLink("/tours")}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-primary transition-colors group shrink-0"
              >
                <span>View all tours</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 min-h-[400px]">
              {loading && tours.length === 0
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-3 animate-pulse">
                      <div className="aspect-[4/3] w-full bg-slate-100 rounded-2xl" />
                      <div className="space-y-2">
                        <div className="h-3 bg-slate-100 rounded w-1/3" />
                        <div className="h-4 bg-slate-100 rounded w-full" />
                      </div>
                    </div>
                  ))
                : (hasCustomSelection ? featuredToursData : featuredToursData.slice(0, 8)).map((tour, index) => (
                    <TourCard key={tour.id} tour={tour} index={index} />
                  ))}
            </div>
          </section>
        );
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Helmet>
        <title>{settings?.metaTitle || homeTitle}</title>
        <meta
          name="description"
          content={
            settings?.siteDescription ||
            `Discover the hidden treasures of Bali with ${settings?.siteName || "Bali Adventours"}.`
          }
        />
        <meta name="keywords" content={settings?.siteKeywords} />
        <link rel="canonical" href={siteUrl} />

        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content={siteUrl} />
        <meta property="og:title" content={settings?.metaTitle || homeTitle} />
        <meta
          property="og:description"
          content={
            settings?.siteDescription ||
            "Expertly curated expeditions through Bali."
          }
        />
        <meta
          property="og:image"
          content={settings?.ogImage || settings?.heroImage || settings?.logoURL || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80"}
        />

        {/* Twitter */}
        <meta property="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content={siteUrl} />
        <meta
          property="twitter:title"
          content={settings?.metaTitle || homeTitle}
        />
        <meta
          property="twitter:description"
          content={
            settings?.siteDescription ||
            "Expertly curated expeditions through Bali."
          }
        />
        <meta
          property="twitter:image"
          content={settings?.ogImage || settings?.heroImage || settings?.logoURL || "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80"}
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema).replace(/</g, '\\u003c') }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              url: siteUrl,
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: `${siteUrl}/tours?search={search_term_string}`,
                },
                "query-input": "required name=search_term_string",
              },
            }).replace(/</g, '\\u003c'),
          }}
        />
      </Helmet>

      {/* Mobile Redesigned View Layout with 10 Presets */}
      <div className="block md:hidden bg-white pt-0 pb-0">
        <MobileHomePresets
          preset={settings?.mobilePreset || builderSettings?.mobilePreset || 'joytime-special'}
          tours={tours}
          filteredTours={filteredTours}
          favoriteTours={getGuestFavoritesData()}
          categories={categories}
          reviews={reviews}
          posts={posts}
          selectedCategory={selectedMobileCategory}
          onSelectCategory={setSelectedMobileCategory}
          loading={loading}
          settings={settings}
          builderSettings={builderSettings}
          onOpenCategoriesModal={() => setIsAllCategoriesModalOpen(true)}
          heroSlides={slidesToUse}
        />
      </div>

      {/* Categories modal selection bottom-sheet */}
      <AnimatePresence>
        {isAllCategoriesModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/45 backdrop-blur-xs"
              onClick={() => setIsAllCategoriesModalOpen(false)}
            />

            {/* Modal Drawer Sheet */}
            <motion.div
              initial={{ y: "110%" }}
              animate={{ y: 0 }}
              exit={{ y: "110%" }}
              transition={{ type: "spring", damping: 28, stiffness: 240 }}
              className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl z-10 max-h-[85vh] flex flex-col overflow-hidden text-left"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
                <h3 className="text-lg font-black text-gray-900 flex items-center gap-2">
                  <LucideIcons.LayoutGrid className="h-5 w-5 text-primary" />
                  Choose Category
                </h3>
                <button
                  onClick={() => setIsAllCategoriesModalOpen(false)}
                  className="p-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <LucideIcons.X className="h-6 w-6" />
                </button>
              </div>

              <div className="overflow-y-auto py-2 space-y-2 flex-1 scrollbar-hidden pb-8">
                {/* "All" Option */}
                <button
                  onClick={() => {
                    setSelectedMobileCategory("all");
                    setIsAllCategoriesModalOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center gap-4 p-3 rounded-xl transition-all text-left",
                    selectedMobileCategory === "all"
                      ? "bg-primary/5 border border-primary/20 text-primary"
                      : "hover:bg-gray-50 border border-transparent text-gray-700",
                  )}
                >
                  <div
                    className={cn(
                      "p-2.5 rounded-lg",
                      selectedMobileCategory === "all"
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-gray-500",
                    )}
                  >
                    <LucideIcons.Compass className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-black text-sm block">
                      All Destinations & Tours
                    </span>
                    <span className="text-xs text-gray-400">
                      View all available curated expeditions
                    </span>
                  </div>
                </button>

                {/* Categories list */}
                {categories.map((cat) => {
                  const isActive = selectedMobileCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSelectedMobileCategory(cat.id);
                        setIsAllCategoriesModalOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-4 p-3 rounded-xl transition-all text-left",
                        isActive
                          ? "bg-primary/5 border border-primary/20 text-primary"
                          : "hover:bg-gray-50 border border-transparent text-gray-700",
                      )}
                    >
                      <div
                        className={cn(
                          "p-2.5 rounded-lg",
                          isActive
                            ? "bg-primary text-white"
                            : "bg-gray-100 text-gray-500",
                        )}
                      >
                        <CategoryIcon iconName={cat.icon} className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="font-black text-sm block">
                          {cat.name}
                        </span>
                        <span className="text-xs text-gray-400">
                          Discover active {cat.name.toLowerCase()} tours
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop Sections */}
      <div className="hidden md:block">
        {(!builderSettings || builderSettings.blocks.find(b => b.id === 'hero')?.active !== false) && renderHero()}
        {(!builderSettings || builderSettings.blocks.find(b => b.id === 'featuredTours')?.active !== false) && renderFeaturedTours()}

        {/* Car Rental & Chauffeur Charter Showcase (Positioned between Featured Tours & Guest Favorites) */}
        {settings?.carRentalModule?.enabled !== false && settings?.carRentalModule?.showOnHomepage !== false && (
          <LazySection>
            <CarRentalShowcase />
          </LazySection>
        )}

        {(!builderSettings || builderSettings.blocks.find(b => b.id === 'guestFavorites')?.active !== false) && (
          <LazySection>
            <TopRatedTours />
          </LazySection>
        )}

        {(!builderSettings || builderSettings.blocks.find(b => b.id === 'reviews')?.active !== false) && (
          <LazySection>
            <ReviewSlider />
          </LazySection>
        )}

        {(!builderSettings || builderSettings.blocks.find(b => b.id === 'blog')?.active !== false) && (
          <LazySection>
            <BlogSection />
          </LazySection>
        )}
      </div>

      {/* Video Lightbox Modal */}
      <AnimatePresence>
        {activeVideoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 md:p-10"
            onClick={() => setActiveVideoModal(null)}
          >
            <div className="relative w-full max-w-5xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/20" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setActiveVideoModal(null)}
                className="absolute top-4 right-4 z-50 p-3 rounded-full bg-black/60 text-white hover:bg-white hover:text-black transition-all"
              >
                <LucideIcons.X className="w-6 h-6" />
              </button>
              {activeVideoModal.includes('youtube') || activeVideoModal.includes('youtu.be') ? (
                <iframe
                  className="w-full h-full"
                  src={`${activeVideoModal.replace('watch?v=', 'embed/')}?autoplay=1`}
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                />
              ) : (
                <video src={activeVideoModal} autoPlay controls className="w-full h-full object-contain" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
