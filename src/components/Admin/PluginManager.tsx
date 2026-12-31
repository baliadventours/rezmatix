import React, { useState, useMemo } from 'react';
import {
  Search,
  Check,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  SlidersHorizontal,
  Zap,
  Info,
  CheckCircle2,
  Lock,
  Puzzle,
  Filter
} from 'lucide-react';
import {
  PLUGINS_REGISTRY,
  CATEGORY_LABELS,
  PluginCategory,
  TripbonePlugin,
  isPluginActive
} from '../../config/pluginsRegistry';
import { useSettings } from '../../lib/SettingsContext';
import { useTenant } from '../../lib/TenantContext';
import { db } from '../../lib/firebase';
import { doc, setDoc } from '@/src/lib/firebase';
import { sanitizeFirestoreData } from '../../services/payment/PaymentService';
import { cn } from '../../lib/utils';

interface PluginManagerProps {
  onNavigate: (menuId: string, tabId?: string) => void;
  paymentSettings?: any;
}

export default function PluginManager({ onNavigate, paymentSettings }: PluginManagerProps) {
  const { settings } = useSettings();
  const { tenantId } = useTenant();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PluginCategory>('all');
  const [savingPluginId, setSavingPluginId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Local optimistic state for plugins to feel instantaneous
  const [localPlugins, setLocalPlugins] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    PLUGINS_REGISTRY.forEach(p => {
      initial[p.id] = isPluginActive(settings, p.id, paymentSettings);
    });
    return initial;
  });

  // Keep local state in sync if settings update from remote
  React.useEffect(() => {
    const updated: Record<string, boolean> = {};
    PLUGINS_REGISTRY.forEach(p => {
      updated[p.id] = isPluginActive(settings, p.id, paymentSettings);
    });
    setLocalPlugins(updated);
  }, [settings, paymentSettings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 3500);
  };

  // Toggle handler with Firestore persistence
  const handleToggle = async (plugin: TripbonePlugin) => {
    if (plugin.isCore) return;

    const currentVal = localPlugins[plugin.id] ?? false;
    const newVal = !currentVal;

    // Optimistic update
    setLocalPlugins(prev => ({ ...prev, [plugin.id]: newVal }));
    setSavingPluginId(plugin.id);

    try {
      const effectiveTenantId = tenantId || 'general';
      const updatedDict = {
        ...(settings?.plugins || {}),
        [plugin.id]: newVal
      };

      const payload: any = {
        plugins: updatedDict
      };

      // Also sync dedicated legacy module fields for complete backward compatibility
      if (plugin.id === 'car_rental') {
        payload.carRentalModule = {
          ...(settings?.carRentalModule || {}),
          enabled: newVal
        };
      }

      await setDoc(doc(db, 'settings', effectiveTenantId), sanitizeFirestoreData(payload), { merge: true });

      showToast(`${plugin.name} is now ${newVal ? 'Active' : 'Disabled'}`);
    } catch (err: any) {
      console.error('Failed to toggle plugin:', err);
      // Revert optimistic update
      setLocalPlugins(prev => ({ ...prev, [plugin.id]: currentVal }));
      alert(`Failed to update ${plugin.name}: ${err.message || 'Permission denied'}`);
    } finally {
      setSavingPluginId(null);
    }
  };

  // Compute counts
  const totalInstalled = useMemo(() => {
    return PLUGINS_REGISTRY.filter(p => localPlugins[p.id]).length;
  }, [localPlugins]);

  // Plugins needing attention (enabled, but missing required configuration)
  const attentionList = useMemo(() => {
    return PLUGINS_REGISTRY.filter(p => {
      const isEnabled = localPlugins[p.id];
      if (!isEnabled) return false;
      if (!p.attentionCheck) return false;
      const warning = p.attentionCheck(settings as any, paymentSettings);
      return Boolean(warning);
    }).map(p => ({
      plugin: p,
      message: p.attentionCheck!(settings as any, paymentSettings)!
    }));
  }, [localPlugins, settings, paymentSettings]);

  // Filtered plugins
  const filteredPlugins = useMemo(() => {
    return PLUGINS_REGISTRY.filter(p => {
      // Category filter
      if (selectedCategory === 'installed') {
        if (!localPlugins[p.id]) return false;
      } else if (selectedCategory !== 'all') {
        if (p.category !== selectedCategory) return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(query);
        const matchDesc = p.description.toLowerCase().includes(query);
        const matchCat = p.category.toLowerCase().includes(query);
        const matchBadge = p.badge?.toLowerCase().includes(query) ?? false;
        if (!matchName && !matchDesc && !matchCat && !matchBadge) return false;
      }

      return true;
    });
  }, [selectedCategory, searchQuery, localPlugins]);

  // Recommended plugins for top spotlight
  const recommendedPlugins = useMemo(() => {
    return PLUGINS_REGISTRY.filter(p => p.recommended).slice(0, 4);
  }, []);

  return (
    <div className="space-y-8 text-left pb-16 motion-safe:animate-in motion-safe:fade-in">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-gray-950 text-white text-xs font-bold rounded-2xl shadow-2xl border border-gray-800 animate-in fade-in slide-in-from-top-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-150">
              <Puzzle className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              Plugins & Modules
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 font-medium">
            Add modular capabilities to your business and storefront. <span className="font-bold text-gray-800">{totalInstalled} active</span> on your workspace.
          </p>
        </div>

        {/* Global Search Bar (⌘K style) */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plugins..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-xs transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 hover:text-gray-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Attention Alert Banner (Tourtify style) */}
      {attentionList.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-amber-900 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1.5 text-left">
            <h4 className="text-xs sm:text-sm font-black text-amber-950">
              {attentionList.length} {attentionList.length === 1 ? 'plugin needs' : 'plugins need'} your attention
            </h4>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {attentionList.map(({ plugin, message }) => (
                <span key={plugin.id} className="inline-flex items-center gap-1.5">
                  <span className="font-bold text-amber-950">{plugin.name}</span>
                  <span className="text-amber-700">· {message}</span>
                  {plugin.configureTarget && (
                    <button
                      type="button"
                      onClick={() => onNavigate(plugin.configureTarget!.menu, plugin.configureTarget!.tab)}
                      className="text-amber-900 font-bold underline hover:text-amber-950 ml-0.5 cursor-pointer"
                    >
                      Configure &rarr;
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Category Pills Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide text-left">
        {(Object.keys(CATEGORY_LABELS) as PluginCategory[]).map(catKey => {
          const isSelected = selectedCategory === catKey;
          const count = catKey === 'all'
            ? PLUGINS_REGISTRY.length
            : catKey === 'installed'
            ? totalInstalled
            : PLUGINS_REGISTRY.filter(p => p.category === catKey).length;

          return (
            <button
              key={catKey}
              type="button"
              onClick={() => setSelectedCategory(catKey)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap flex items-center gap-1.5 cursor-pointer border",
                isSelected
                  ? "bg-gray-900 text-white border-gray-900 shadow-sm"
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
              )}
            >
              <span>{CATEGORY_LABELS[catKey]}</span>
              <span className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-black",
                isSelected ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
              )}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Recommended for You Spotlight (shown on 'all' or 'installed' tab) */}
      {(selectedCategory === 'all' || selectedCategory === 'installed') && !searchQuery && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Puzzle className="w-3.5 h-3.5 text-slate-500" />
            <span>Recommended for your business</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendedPlugins.map(plugin => {
              const isEnabled = localPlugins[plugin.id] ?? false;
              const isSaving = savingPluginId === plugin.id;
              const Icon = plugin.icon;

              return (
                <div
                  key={plugin.id}
                  className="bg-white rounded-xl p-5 border border-slate-200/80 hover:border-slate-300 shadow-2xs transition-colors flex flex-col justify-between gap-4 text-left group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/80 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm text-slate-900 leading-snug">
                            {plugin.name}
                          </h3>
                          <span className="text-[11px] font-medium text-slate-500">
                            {CATEGORY_LABELS[plugin.category]}
                          </span>
                        </div>
                      </div>

                      {/* Interactive Toggle Switch */}
                      <button
                        type="button"
                        disabled={plugin.isCore || isSaving}
                        onClick={() => handleToggle(plugin)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                          isEnabled ? "bg-primary" : "bg-gray-200",
                          plugin.isCore && "opacity-60 cursor-not-allowed"
                        )}
                        aria-label={`Toggle ${plugin.name}`}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                            isEnabled ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-gray-600 font-medium leading-relaxed">
                      {plugin.description}
                    </p>
                  </div>

                  {/* Card Bottom: Status & Configure button */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full",
                        isEnabled ? "bg-emerald-600" : "bg-gray-300"
                      )} />
                      <span className="text-[11px] font-bold text-gray-600">
                        {isEnabled ? 'Active' : 'Off'}
                      </span>
                    </div>

                    {plugin.configureTarget && (
                      <button
                        type="button"
                        onClick={() => onNavigate(plugin.configureTarget!.menu, plugin.configureTarget!.tab)}
                        className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-black transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <span>Configure</span>
                        <ArrowRight className="w-3 h-3 text-gray-500" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* All Plugins Grid Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-wider text-gray-500">
            {selectedCategory === 'installed' ? 'Installed plugins' : 'All available plugins'} ({filteredPlugins.length})
          </h2>
        </div>

        {filteredPlugins.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-slate-200/80 shadow-2xs">
            <Puzzle className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900">No plugins found</h3>
            <p className="text-xs text-slate-500 mt-1">Try refining your search or category filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlugins.map(plugin => {
              const isEnabled = localPlugins[plugin.id] ?? false;
              const isSaving = savingPluginId === plugin.id;
              const Icon = plugin.icon;
              const attentionWarning = isEnabled && plugin.attentionCheck ? plugin.attentionCheck(settings as any, paymentSettings) : null;

              return (
                <div
                  key={plugin.id}
                  className={cn(
                    "bg-white rounded-xl p-4.5 border transition-colors flex flex-col justify-between gap-3 text-left group",
                    isEnabled
                      ? "border-slate-200/80 shadow-2xs hover:border-slate-300"
                      : "border-slate-200/70 opacity-90 hover:opacity-100"
                  )}
                >
                  <div className="space-y-2.5">
                    {/* Header Row: Icon, Title, Badge, Toggle */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={cn(
                          "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border",
                          isEnabled
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-100 text-slate-500 border-slate-200/80"
                        )}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-xs sm:text-sm text-slate-900 leading-snug truncate">
                            {plugin.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[9px] uppercase font-bold tracking-wider text-gray-400">
                              {CATEGORY_LABELS[plugin.category]}
                            </span>
                            {plugin.badge && (
                              <span className={cn(
                                "px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-tight",
                                plugin.badge === 'Core'
                                  ? "bg-slate-100 text-slate-700"
                                  : plugin.badge === 'AI'
                                  ? "bg-purple-50 text-purple-700 border border-purple-200"
                                  : plugin.badge === 'BYOPG'
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : plugin.badge === 'Hardware'
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-orange-50 text-orange-700 border border-orange-200"
                              )}>
                                {plugin.badge}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Interactive Toggle Switch */}
                      <button
                        type="button"
                        disabled={plugin.isCore || isSaving}
                        onClick={() => handleToggle(plugin)}
                        className={cn(
                          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-0.5",
                          isEnabled ? "bg-primary" : "bg-gray-200",
                          plugin.isCore && "opacity-50 cursor-not-allowed"
                        )}
                        aria-label={`Toggle ${plugin.name}`}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                            isEnabled ? "translate-x-4" : "translate-x-0"
                          )}
                        />
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 font-medium leading-relaxed line-clamp-2">
                      {plugin.description}
                    </p>

                    {attentionWarning && (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-900 text-[11px] font-medium flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">{attentionWarning}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Status & Configure action */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 text-xs">
                    <div className="flex items-center gap-1.5">
                      {plugin.isCore ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-400">
                          <Lock className="w-3 h-3" /> Core System
                        </span>
                      ) : (
                        <span className={cn(
                          "inline-flex items-center gap-1 text-[10px] font-black",
                          isEnabled ? "text-emerald-600" : "text-gray-400"
                        )}>
                          <span className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            isEnabled ? "bg-emerald-500" : "bg-gray-300"
                          )} />
                          {isEnabled ? 'Active' : 'Off'}
                        </span>
                      )}
                    </div>

                    {plugin.configureTarget && (
                      <button
                        type="button"
                        onClick={() => onNavigate(plugin.configureTarget!.menu, plugin.configureTarget!.tab)}
                        className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-black transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <span>Configure</span>
                        <ArrowRight className="w-3 h-3 text-gray-400" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
