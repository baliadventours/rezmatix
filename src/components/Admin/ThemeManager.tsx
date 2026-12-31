import React, { useState, useMemo, useRef } from 'react';
import {
  Palette,
  Upload,
  Download,
  Check,
  Eye,
  ExternalLink,
  Layers,
  CheckCircle2,
  AlertCircle,
  X,
  Compass,
  Monitor,
  Smartphone,
  Trash2,
  Sliders,
  Type
} from 'lucide-react';
import { TripboneTheme } from '../../types/theme';
import {
  BUILT_IN_THEMES,
  validateThemeManifest,
  exportActiveThemeAsManifest
} from '../../config/themesRegistry';
import { useSettings } from '../../lib/SettingsContext';
import { useTenant } from '../../lib/TenantContext';
import { db, doc, setDoc } from '../../lib/firebase';
import { sanitizeFirestoreData } from '../../services/payment/PaymentService';
import { cn } from '../../lib/utils';
import SmartImage from '../SmartImage';

interface ThemeManagerProps {
  onLivePreview?: (theme: TripboneTheme) => void;
}

export default function ThemeManager({ onLivePreview }: ThemeManagerProps) {
  const { settings } = useSettings();
  const { tenantId } = useTenant();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [previewTheme, setPreviewTheme] = useState<TripboneTheme | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Custom themes loaded from tenant settings
  const customThemes: TripboneTheme[] = useMemo(() => {
    return (settings as any)?.customThemes || [];
  }, [settings]);

  const allThemes: TripboneTheme[] = useMemo(() => {
    return [...customThemes, ...BUILT_IN_THEMES];
  }, [customThemes]);

  // Determine which theme is currently active
  const activeThemeId = useMemo(() => {
    const curDesktop = settings?.brandingPreset || 'default';
    const curMobile = settings?.mobilePreset || 'joytime-special';
    const found = allThemes.find(t => 
      t.layout.desktopPreset === curDesktop || 
      (t.tokens.primaryColor === settings?.primaryColor && t.tokens.headingFont === settings?.headingFont)
    );
    return found?.id || 'joytime-adventure';
  }, [settings, allThemes]);

  const activeTheme = useMemo(() => {
    return allThemes.find(t => t.id === activeThemeId) || allThemes[0];
  }, [allThemes, activeThemeId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 4000);
  };

  // 1-Click Theme Activation Handler
  const handleActivateTheme = async (theme: TripboneTheme) => {
    setActivatingId(theme.id);
    try {
      const effectiveTenantId = tenantId || 'general';
      const payload: any = {
        primaryColor: theme.tokens.primaryColor,
        secondaryColor: theme.tokens.secondaryColor,
        headingFont: theme.tokens.headingFont,
        bodyFont: theme.tokens.bodyFont,
        brandingPreset: theme.layout.desktopPreset,
        mobilePreset: theme.layout.mobilePreset,
      };

      if (theme.customCSS) {
        payload.sectionStyles = {
          ...(settings?.sectionStyles || {}),
          customCSS: theme.customCSS
        };
      }

      await setDoc(doc(db, 'settings', effectiveTenantId), sanitizeFirestoreData(payload), { merge: true });

      // Apply live CSS variables immediately
      document.documentElement.style.setProperty('--primary-color', theme.tokens.primaryColor);
      document.documentElement.style.setProperty('--color-primary', theme.tokens.primaryColor);
      document.documentElement.style.setProperty('--primary', theme.tokens.primaryColor);
      document.documentElement.style.setProperty('--secondary-color', theme.tokens.secondaryColor);
      document.documentElement.style.setProperty('--font-heading', theme.tokens.headingFont);
      document.documentElement.style.setProperty('--font-body', theme.tokens.bodyFont);

      showToast(`"${theme.name}" theme activated successfully!`);
      setPreviewTheme(null);
    } catch (err: any) {
      console.error('Failed to activate theme:', err);
      alert('Error activating theme: ' + (err.message || 'Permission denied'));
    } finally {
      setActivatingId(null);
    }
  };

  // Export Active Theme as theme.json
  const handleExportTheme = () => {
    const manifest = exportActiveThemeAsManifest(settings, settings?.siteName || 'My Brand');
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifest, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `theme-${manifest.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast(`Downloaded theme manifest: theme-${manifest.id}.json`);
  };

  // Upload Custom Theme JSON
  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateThemeManifest(parsed);

      if (!result.valid || !result.theme) {
        alert('Invalid theme manifest: ' + (result.error || 'Schema validation failed'));
        return;
      }

      const newTheme = result.theme;
      const effectiveTenantId = tenantId || 'general';
      const updatedCustomThemes = [
        newTheme,
        ...customThemes.filter(t => t.id !== newTheme.id)
      ];

      await setDoc(doc(db, 'settings', effectiveTenantId), sanitizeFirestoreData({
        customThemes: updatedCustomThemes
      }), { merge: true });

      const shouldActivate = window.confirm(
        `Theme "${newTheme.name}" installed successfully!\n\nWould you like to activate this theme right now?`
      );

      if (shouldActivate) {
        await handleActivateTheme(newTheme);
      } else {
        showToast(`Theme "${newTheme.name}" installed into your library!`);
      }
    } catch (err: any) {
      console.error('Failed to parse theme file:', err);
      alert('Failed to read theme JSON: ' + err.message);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Delete Custom Theme
  const handleDeleteCustomTheme = async (themeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this custom theme from your workspace?')) return;

    try {
      const effectiveTenantId = tenantId || 'general';
      const updated = customThemes.filter(t => t.id !== themeId);
      await setDoc(doc(db, 'settings', effectiveTenantId), sanitizeFirestoreData({
        customThemes: updated
      }), { merge: true });
      showToast('Custom theme removed.');
    } catch (err: any) {
      alert('Failed to delete custom theme: ' + err.message);
    }
  };

  // Categories
  const categories = useMemo(() => {
    return [
      { id: 'all', label: 'All Themes' },
      { id: 'custom', label: 'Custom Installed', count: customThemes.length },
      { id: 'adventure', label: 'Adventure' },
      { id: 'luxury', label: 'Luxury VIP' },
      { id: 'minimal', label: 'Minimalist' },
      { id: 'modern', label: 'Modern OTA' },
      { id: 'outdoor', label: 'Outdoor' }
    ];
  }, [customThemes.length]);

  const filteredThemes = useMemo(() => {
    if (selectedCategory === 'all') return allThemes;
    if (selectedCategory === 'custom') return customThemes;
    return allThemes.filter(t => t.category === selectedCategory);
  }, [selectedCategory, allThemes, customThemes]);

  return (
    <div className="space-y-6 text-left pb-12 motion-safe:animate-in motion-safe:fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg border border-slate-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hidden File Input for Theme Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleUploadFile}
        className="hidden"
      />

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Theme Marketplace & Engine
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Activate curated storefront themes or upload custom <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-mono">theme.json</code> packages.
          </p>
        </div>

        {/* Action Buttons: Upload & Export */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={handleExportTheme}
            className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export active theme</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload theme JSON</span>
          </button>
        </div>
      </div>

      {/* Active Theme Spotlight Card */}
      <div className="bg-white rounded-xl p-5 shadow-2xs border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-200/80">
            <img src={activeTheme.previewImage} alt={activeTheme.name} className="w-full h-full object-cover" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-medium inline-flex items-center gap-1">
                <Check className="w-3 h-3 stroke-[2.5]" /> Active live theme
              </span>
              <span className="text-xs text-slate-500 font-mono">v{activeTheme.version}</span>
            </div>
            <h2 className="text-base font-semibold text-slate-900 tracking-tight">{activeTheme.name}</h2>
            <p className="text-xs text-slate-500 max-w-xl line-clamp-1">{activeTheme.description}</p>
          </div>
        </div>

        {/* Tokens Snapshot: Colors & Typography */}
        <div className="flex items-center gap-4 bg-slate-50 border border-slate-200/80 px-4 py-2.5 rounded-lg shrink-0">
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500 block">Palette</span>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full border border-slate-300 block" style={{ backgroundColor: activeTheme.tokens.primaryColor }} />
              <span className="w-4 h-4 rounded-full border border-slate-300 block" style={{ backgroundColor: activeTheme.tokens.secondaryColor }} />
            </div>
          </div>
          <div className="h-7 w-px bg-slate-200" />
          <div className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500 block">Typography</span>
            <span className="text-xs font-medium text-slate-900 block truncate max-w-[120px]">
              {activeTheme.tokens.headingFont}
            </span>
          </div>
          <div className="h-7 w-px bg-slate-200" />
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            aria-label="View live storefront"
            className="h-8 w-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center transition-colors"
            title="View Live Storefront"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide text-left">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "h-8 px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer border",
                isSelected
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <span>{cat.label}</span>
              {typeof cat.count === 'number' && (
                <span className={cn(
                  "px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums",
                  isSelected ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                )}>
                  {cat.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Themes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredThemes.map((theme) => {
          const isActive = theme.id === activeThemeId;
          const isActivating = activatingId === theme.id;

          return (
            <div
              key={theme.id}
              className={cn(
                "group bg-white rounded-xl overflow-hidden border transition-all flex flex-col justify-between text-left shadow-2xs",
                isActive
                  ? "border-slate-900 ring-1 ring-slate-900/10"
                  : "border-slate-200/80 hover:border-slate-300 hover:shadow-sm"
              )}
            >
              <div>
                {/* Visual Thumbnail */}
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 select-none">
                  <img
                    src={theme.previewImage}
                    alt={theme.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

                  {/* Top Left Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10 pointer-events-none">
                    <span className="rounded-md bg-slate-900/80 backdrop-blur-sm px-2 py-0.5 text-[10px] font-medium capitalize text-white border border-white/10">
                      {theme.category}
                    </span>
                    {theme.badge && (
                      <span className="rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-900">
                        {theme.badge}
                      </span>
                    )}
                  </div>

                  {/* Active Indicator Top Right */}
                  {isActive && (
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-medium flex items-center gap-1 z-10">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      <span>Active</span>
                    </div>
                  )}

                  {/* Delete button if custom */}
                  {theme.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteCustomTheme(theme.id, e)}
                      aria-label={`Delete custom theme ${theme.name}`}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-900/75 hover:bg-red-600 text-white backdrop-blur-sm transition-colors z-10 cursor-pointer"
                      title="Delete Custom Theme"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Bottom Swatch bar overlay */}
                  <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-3.5 rounded-full border border-white/70" style={{ backgroundColor: theme.tokens.primaryColor }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-white/70" style={{ backgroundColor: theme.tokens.secondaryColor }} />
                      <span className="text-[11px] font-medium text-white drop-shadow-xs ml-1 truncate">
                        {theme.tokens.headingFont}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-white/85">
                      v{theme.version}
                    </span>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="p-4 space-y-2.5">
                  <div>
                    <h3 className="font-semibold text-sm text-slate-900 leading-snug">
                      {theme.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      by {theme.author}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                    {theme.description}
                  </p>

                  {/* Specs Matrix */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-medium text-slate-600">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {theme.layout.heroLayout}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      Card: {theme.layout.tourCardVariant || 'modern'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {theme.tokens.borderRadius}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer: Action Buttons */}
              <div className="p-4 pt-0">
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTheme(theme)}
                    className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    <span>Preview</span>
                  </button>

                  {isActive ? (
                    <button
                      type="button"
                      disabled
                      className="h-8 px-3 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium flex items-center gap-1.5 border border-emerald-200/80 cursor-default"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Active theme</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isActivating}
                      onClick={() => handleActivateTheme(theme)}
                      className="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-50"
                    >
                      <span>{isActivating ? 'Activating...' : 'Activate'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Preview Modal */}
      {previewTheme && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full overflow-hidden shadow-xl border border-slate-200 text-left flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Live preview</span>
                <h3 className="font-semibold text-base text-slate-900">{previewTheme.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTheme(null)}
                aria-label="Close theme preview"
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Modal Body: Mock Visual Sandbox */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* Simulated Hero */}
              <div
                className="rounded-xl p-6 text-white text-center relative overflow-hidden"
                style={{ backgroundColor: previewTheme.tokens.secondaryColor }}
              >
                <div className="relative z-10 space-y-2">
                  <span
                    className="px-2.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider inline-block text-white"
                    style={{ backgroundColor: previewTheme.tokens.primaryColor }}
                  >
                    Curated Experiences
                  </span>
                  <h4
                    className="text-2xl font-bold text-white"
                    style={{ fontFamily: previewTheme.tokens.headingFont }}
                  >
                    Explore The Island In Style
                  </h4>
                  <p className="text-xs text-slate-200 max-w-md mx-auto">
                    Handcrafted tours and adventures styled with {previewTheme.name}.
                  </p>
                </div>
              </div>

              {/* Simulated Tour Card */}
              <div className="border border-slate-200 rounded-xl p-4 flex gap-4 items-center">
                <img
                  src={previewTheme.previewImage}
                  alt="Tour preview"
                  className="w-24 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <h5
                    className="font-semibold text-sm text-slate-900 truncate"
                    style={{ fontFamily: previewTheme.tokens.headingFont }}
                  >
                    Quad Bike Jungle Safari & Waterfall Trek
                  </h5>
                  <p className="text-xs text-slate-500">6 Hours · All Inclusions</p>
                  <div className="flex items-center justify-between pt-1">
                    <span
                      className="font-semibold text-base tabular-nums"
                      style={{ color: previewTheme.tokens.primaryColor }}
                    >
                      $85.00
                    </span>
                    <button
                      type="button"
                      className="px-3 py-1.5 rounded-lg text-white text-xs font-medium cursor-pointer"
                      style={{ backgroundColor: previewTheme.tokens.primaryColor }}
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </div>

              {/* Tokens breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs text-center">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">Primary</span>
                  <span className="font-mono font-semibold text-slate-900">{previewTheme.tokens.primaryColor}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">Secondary</span>
                  <span className="font-mono font-semibold text-slate-900">{previewTheme.tokens.secondaryColor}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">Heading font</span>
                  <span className="font-semibold text-slate-900">{previewTheme.tokens.headingFont}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-500 block">Body font</span>
                  <span className="font-semibold text-slate-900">{previewTheme.tokens.bodyFont}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-200/80 bg-slate-50/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPreviewTheme(null)}
                className="h-9 px-4 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={activatingId === previewTheme.id}
                onClick={() => handleActivateTheme(previewTheme)}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <span>{activatingId === previewTheme.id ? 'Activating...' : 'Activate this theme'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
