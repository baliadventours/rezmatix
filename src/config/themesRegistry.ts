import { TripboneTheme, ThemeValidationResult } from '../types/theme';

export const BUILT_IN_THEMES: TripboneTheme[] = [
  {
    id: 'joytime-adventure',
    name: 'Bali JoyTime Adventure',
    version: '2.1.0',
    author: 'Rezmatix Official',
    category: 'adventure',
    description: 'High-energy outdoor adventure theme optimized for ATV tours, river rafting, volcano treks, and diving charters.',
    badge: 'Popular',
    previewImage: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#FF7A00',
      secondaryColor: '#1F3B1F',
      headingFont: 'Plus Jakarta Sans',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 'rounded',
      cardStyle: 'modern'
    },
    layout: {
      desktopPreset: 'default',
      mobilePreset: 'joytime-special',
      heroLayout: 'search-first',
      tourCardVariant: 'modern',
      headerStyle: 'floating-pill'
    }
  },
  {
    id: 'swiss-minimalist',
    name: 'Swiss Minimalist Studio',
    version: '1.4.0',
    author: 'Rezmatix Official',
    category: 'minimal',
    description: 'Ultra-clean, crisp editorial typography with high contrast borders, generous whitespace, and luxury restraint.',
    badge: 'Pro',
    previewImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#0F172A',
      secondaryColor: '#475569',
      headingFont: 'Inter',
      bodyFont: 'Inter',
      borderRadius: 'sharp',
      cardStyle: 'minimal'
    },
    layout: {
      desktopPreset: 'swiss-minimalist',
      mobilePreset: 'boutique-minimalist',
      heroLayout: 'minimal-headline',
      tourCardVariant: 'minimal',
      headerStyle: 'solid-white'
    }
  },
  {
    id: 'luxury-concierge',
    name: 'Luxury Concierge & Private Villa',
    version: '1.2.0',
    author: 'Rezmatix Official',
    category: 'luxury',
    description: 'Refined champagne accents, serif editorial headings, and high-touch VIP concierge booking presentation.',
    badge: 'Luxury',
    previewImage: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#9A7B38',
      secondaryColor: '#1C1917',
      headingFont: 'Playfair Display',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 'rounded',
      cardStyle: 'premium'
    },
    layout: {
      desktopPreset: 'elegant-editorial',
      mobilePreset: 'luxury-concierge',
      heroLayout: 'split-showcase',
      tourCardVariant: 'premium',
      headerStyle: 'bordered'
    }
  },
  {
    id: 'nordic-forest',
    name: 'Nordic Forest & Highlands',
    version: '1.1.0',
    author: 'Rezmatix Official',
    category: 'outdoor',
    description: 'Muted sage greens, earth tones, and warm natural styling for mountain trekking and eco-tourism operators.',
    badge: 'Eco',
    previewImage: 'https://images.unsplash.com/photo-1511497584788-87676104235f?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#2D5A27',
      secondaryColor: '#1B3A17',
      headingFont: 'Outfit',
      bodyFont: 'Inter',
      borderRadius: 'rounded',
      cardStyle: 'modern'
    },
    layout: {
      desktopPreset: 'nordic-forest',
      mobilePreset: 'nordic-adventure',
      heroLayout: 'video-backdrop',
      tourCardVariant: 'modern',
      headerStyle: 'transparent'
    }
  },
  {
    id: 'mediterranean-breeze',
    name: 'Mediterranean Coastal Yacht & Breeze',
    version: '1.0.0',
    author: 'Rezmatix Official',
    category: 'luxury',
    description: 'Deep cobalt blue and crisp white nautical design designed for boat charters, island hopping, and sunset cruises.',
    badge: 'Nautical',
    previewImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#0284C7',
      secondaryColor: '#0369A1',
      headingFont: 'Outfit',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 'pill',
      cardStyle: 'modern'
    },
    layout: {
      desktopPreset: 'mediterranean-breeze',
      mobilePreset: 'island-breeze',
      heroLayout: 'search-first',
      tourCardVariant: 'default',
      headerStyle: 'solid-white'
    }
  },
  {
    id: 'tokyo-cyber-neon',
    name: 'Tokyo Cyber Nightlife & City Explorer',
    version: '1.3.0',
    author: 'Rezmatix Official',
    category: 'modern',
    description: 'Stark dark mode backdrop with electric neon accents for culinary food tours, pub crawls, and nightlife experiences.',
    badge: 'Dark Mode',
    previewImage: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#06B6D4',
      secondaryColor: '#0F172A',
      headingFont: 'Outfit',
      bodyFont: 'Inter',
      borderRadius: 'rounded',
      cardStyle: 'modern'
    },
    layout: {
      desktopPreset: 'tokyo-neon',
      mobilePreset: 'tokyo-cyber',
      heroLayout: 'split-showcase',
      tourCardVariant: 'modern',
      headerStyle: 'floating-pill'
    }
  },
  {
    id: 'safari-expedition',
    name: 'Royal Safari & Wildlife Expedition',
    version: '1.0.0',
    author: 'Rezmatix Official',
    category: 'adventure',
    description: 'Warm terracotta, desert khaki, and wildlife textures ideal for safaris, birdwatching, and national park expeditions.',
    badge: 'Outdoor',
    previewImage: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#C2410C',
      secondaryColor: '#78350F',
      headingFont: 'Outfit',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 'rounded',
      cardStyle: 'modern'
    },
    layout: {
      desktopPreset: 'royal-safari',
      mobilePreset: 'viator-classic',
      heroLayout: 'search-first',
      tourCardVariant: 'default',
      headerStyle: 'solid-white'
    }
  },
  {
    id: 'klook-explorer',
    name: 'Activity Marketplace Explorer',
    version: '1.1.0',
    author: 'Rezmatix Official',
    category: 'modern',
    description: 'Fast-paced, high-density activity marketplace layout inspired by leading global OTAs with instant category tabs.',
    badge: 'OTA Style',
    previewImage: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=1200&auto=format&fit=crop',
    tokens: {
      primaryColor: '#FF5722',
      secondaryColor: '#1E293B',
      headingFont: 'Plus Jakarta Sans',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 'rounded',
      cardStyle: 'default'
    },
    layout: {
      desktopPreset: 'default',
      mobilePreset: 'klook-explorer',
      heroLayout: 'search-first',
      tourCardVariant: 'default',
      headerStyle: 'solid-white'
    }
  }
];

/**
 * Validates any uploaded or external theme.json manifest.
 */
export function validateThemeManifest(json: any): ThemeValidationResult {
  if (!json || typeof json !== 'object') {
    return { valid: false, error: 'Theme manifest must be a valid JSON object.' };
  }

  if (!json.id || typeof json.id !== 'string') {
    return { valid: false, error: 'Theme manifest missing required "id" string.' };
  }

  if (!json.name || typeof json.name !== 'string') {
    return { valid: false, error: 'Theme manifest missing required "name" string.' };
  }

  if (!json.tokens || typeof json.tokens !== 'object') {
    return { valid: false, error: 'Theme manifest missing required "tokens" object.' };
  }

  if (!json.tokens.primaryColor || !json.tokens.secondaryColor) {
    return { valid: false, error: 'Theme tokens must define primaryColor and secondaryColor.' };
  }

  const theme: TripboneTheme = {
    id: String(json.id).toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
    name: String(json.name),
    version: json.version || '1.0.0',
    author: json.author || 'Custom Studio',
    category: json.category || 'modern',
    description: json.description || 'Custom installable theme for Rezmatix storefronts.',
    previewImage: json.previewImage || 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?q=80&w=1200&auto=format&fit=crop',
    badge: json.badge || 'Custom',
    tokens: {
      primaryColor: json.tokens.primaryColor,
      secondaryColor: json.tokens.secondaryColor,
      headingFont: json.tokens.headingFont || 'Plus Jakarta Sans',
      bodyFont: json.tokens.bodyFont || 'Plus Jakarta Sans',
      borderRadius: json.tokens.borderRadius || 'rounded',
      cardStyle: json.tokens.cardStyle || 'modern'
    },
    layout: {
      desktopPreset: json.layout?.desktopPreset || 'default',
      mobilePreset: json.layout?.mobilePreset || 'joytime-special',
      heroLayout: json.layout?.heroLayout || 'search-first',
      tourCardVariant: json.layout?.tourCardVariant || 'modern',
      headerStyle: json.layout?.headerStyle || 'floating-pill'
    },
    customCSS: json.customCSS || '',
    isCustom: true,
    installedAt: new Date().toISOString()
  };

  return { valid: true, theme };
}

/**
 * Packages the tenant's current live settings into an exportable theme.json manifest.
 */
export function exportActiveThemeAsManifest(settings: any, brandName = 'My Brand'): TripboneTheme {
  const primary = settings?.primaryColor || '#FF7A00';
  const secondary = settings?.secondaryColor || '#1F3B1F';
  const heading = settings?.headingFont || 'Plus Jakarta Sans';
  const body = settings?.bodyFont || 'Plus Jakarta Sans';
  const desktopPreset = settings?.brandingPreset || 'default';
  const mobilePreset = settings?.mobilePreset || 'joytime-special';

  return {
    id: `custom-${brandName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-theme`,
    name: `${brandName} Custom Theme`,
    version: '1.0.0',
    author: brandName,
    category: 'adventure',
    description: `Exported customized theme from ${brandName} workspace on Rezmatix.`,
    previewImage: settings?.heroImage || 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?q=80&w=1200&auto=format&fit=crop',
    badge: 'Exported',
    tokens: {
      primaryColor: primary,
      secondaryColor: secondary,
      headingFont: heading,
      bodyFont: body,
      borderRadius: 'rounded',
      cardStyle: 'modern'
    },
    layout: {
      desktopPreset: desktopPreset,
      mobilePreset: mobilePreset,
      heroLayout: 'search-first',
      tourCardVariant: 'modern',
      headerStyle: 'floating-pill'
    },
    customCSS: settings?.sectionStyles?.customCSS || ''
  };
}
