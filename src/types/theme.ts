export interface ThemeTokens {
  primaryColor: string;
  secondaryColor: string;
  headingFont: string;
  bodyFont: string;
  borderRadius?: 'sharp' | 'rounded' | 'pill';
  cardStyle?: 'default' | 'minimal' | 'modern' | 'premium';
}

export interface ThemeLayout {
  desktopPreset: string;
  mobilePreset: string;
  heroLayout?: 'search-first' | 'split-showcase' | 'video-backdrop' | 'minimal-headline';
  tourCardVariant?: 'default' | 'minimal' | 'modern' | 'premium';
  headerStyle?: 'transparent' | 'solid-white' | 'floating-pill' | 'bordered';
}

export interface TripboneTheme {
  id: string;
  name: string;
  version: string;
  author: string;
  category: 'adventure' | 'luxury' | 'minimal' | 'modern' | 'editorial' | 'outdoor';
  description: string;
  previewImage: string;
  badge?: string;
  tokens: ThemeTokens;
  layout: ThemeLayout;
  customCSS?: string;
  isCustom?: boolean;
  installedAt?: string;
}

export interface ThemeValidationResult {
  valid: boolean;
  error?: string;
  theme?: TripboneTheme;
}
