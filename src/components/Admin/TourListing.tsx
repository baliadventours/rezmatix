import React, { useState, useRef } from 'react';
import { Plus, Copy, Edit2, Trash2, LayoutGrid, List, FileDown, FileUp, Loader2, X, AlertCircle, CheckCircle2, Clock, Globe } from 'lucide-react';
import { Tour, Category, UserProfile } from '../../types';
import { cn } from '../../lib/utils';
import { TinyFishTourImportModal } from './Modals/TinyFishTourImportModal';

interface TourListingProps {
  tours: Tour[];
  categories: Category[];
  handleEdit: (tour: Tour) => void;
  handleDelete: (id: string) => Promise<void>;
  handleCloneTour: (tour: Tour) => void;
  handleImportTours?: (importedTours: Partial<Tour>[]) => Promise<number>;
  resetForm: () => void;
  setActiveMenu: (menu: any) => void;
  currentUserProfile?: UserProfile | null;
  userRole?: string;
}

const TourListing = ({
  tours,
  categories,
  handleEdit,
  handleDelete,
  handleCloneTour,
  handleImportTours,
  resetForm,
  setActiveMenu,
  currentUserProfile,
  userRole
}: TourListingProps) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const role = userRole || currentUserProfile?.role;
  const canDelete = role !== 'staff' && role !== 'agent';

  // State for Import Preview Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [tinyFishModalOpen, setTinyFishModalOpen] = useState(false);
  const [importCandidateTours, setImportCandidateTours] = useState<Partial<Tour>[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importStatusMessage, setImportStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Single tour JSON export
  const handleExportSingleTour = (tour: Tour) => {
    const cleanTour = { ...tour };
    delete (cleanTour as any).id;
    const slug = tour.slug || tour.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cleanTour, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tour-${slug}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Export all tours JSON
  const handleExportAllTours = () => {
    if (!tours || tours.length === 0) {
      alert("No tours available to export.");
      return;
    }
    const cleanTours = tours.map(tour => {
      const { id, ...rest } = tour as any;
      return rest;
    });
    const dateStr = new Date().toISOString().split('T')[0];
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cleanTours, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tours-export-${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Handle file select for import
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportStatusMessage(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const jsonContent = event.target?.result as string;
        const parsed = JSON.parse(jsonContent);

        let parsedArray: any[] = [];
        if (Array.isArray(parsed)) {
          parsedArray = parsed;
        } else if (parsed && typeof parsed === 'object') {
          parsedArray = [parsed];
        }

        // Validate basic tour fields
        const validTours: Partial<Tour>[] = [];
        for (const item of parsedArray) {
          if (item && typeof item === 'object' && item.title) {
            validTours.push(item);
          }
        }

        if (validTours.length === 0) {
          alert("No valid tour objects found in the JSON file. Ensure items have a 'title' property.");
          if (fileInputRef.current) fileInputRef.current.value = '';
          return;
        }

        setImportCandidateTours(validTours);
        setImportModalOpen(true);
      } catch (err) {
        console.error("Failed to parse JSON file:", err);
        alert("Invalid JSON file format. Please check your file and try again.");
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (!handleImportTours || importCandidateTours.length === 0) return;
    setIsImporting(true);
    try {
      const count = await handleImportTours(importCandidateTours);
      if (count > 0) {
        setImportStatusMessage({ type: 'success', text: `Successfully imported ${count} tour(s)!` });
        setTimeout(() => {
          setImportModalOpen(false);
          setImportCandidateTours([]);
          setImportStatusMessage(null);
        }, 1500);
      } else {
        setImportStatusMessage({ type: 'error', text: 'No tours were imported. Please check permissions or quota.' });
      }
    } catch (err) {
      console.error(err);
      setImportStatusMessage({ type: 'error', text: 'Failed to import tours. Please try again.' });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Tours</h1>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium tabular-nums">
              {tours.length}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">Manage itineraries, pricing tiers, availability, and OTA publishing.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 flex gap-0.5 mr-1">
            <button 
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={cn(
                "p-1.5 rounded-md transition-all cursor-pointer",
                viewMode === 'grid' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              )}
              title="Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button 
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={cn(
                "p-1.5 rounded-md transition-all cursor-pointer",
                viewMode === 'list' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
              )}
              title="List View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button 
            type="button"
            onClick={handleExportAllTours}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Export all listed tours as JSON"
          >
            <FileDown className="h-3.5 w-3.5 text-slate-500" /> Export
          </button>

          <label className="cursor-pointer bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors border border-slate-200">
            <FileUp className="h-3.5 w-3.5 text-slate-500" /> Import JSON
            <input 
              ref={fileInputRef}
              type="file" 
              accept=".json,application/json" 
              onChange={handleFileSelect} 
              className="hidden"
            />
          </label>

          <button 
            type="button"
            onClick={() => setTinyFishModalOpen(true)}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Import a tour directly from Viator, GetYourGuide, or Airbnb"
          >
            <Globe className="h-3.5 w-3.5 text-slate-500" /> Import OTA
          </button>

          <button 
            type="button"
            onClick={() => { resetForm(); setActiveMenu('tours'); }} 
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New tour
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {tours.map(tour => {
            const coverImg = tour.gallery?.[0];
            const categoryName = categories.find(c => c.id === tour.categoryId)?.name || 'General';
            return (
              <div key={tour.id} className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs transition-all hover:border-slate-300 hover:shadow-md">
                <div className="aspect-[16/10] w-full overflow-hidden relative bg-slate-100">
                  {coverImg ? (
                    <img 
                      src={coverImg} 
                      alt={tour.title} 
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" 
                      referrerPolicy="no-referrer" 
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 gap-1.5">
                      <LayoutGrid className="h-6 w-6 opacity-50" />
                      <span className="text-[11px] font-medium">No cover photo</span>
                    </div>
                  )}

                  {tour.status && (
                    <span className={cn(
                      "absolute top-3 left-3 inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-md backdrop-blur-md border capitalize shadow-2xs",
                      tour.status === 'published' ? "bg-white/95 text-emerald-700 border-emerald-200/60" :
                      tour.status === 'pending' ? "bg-white/95 text-amber-700 border-amber-200/60" :
                      tour.status === 'draft' ? "bg-white/95 text-slate-600 border-slate-200" :
                      "bg-white/95 text-rose-700 border-rose-200/60"
                    )}>
                      <span className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        tour.status === 'published' ? "bg-emerald-500" :
                        tour.status === 'pending' ? "bg-amber-500" :
                        tour.status === 'draft' ? "bg-slate-400" :
                        "bg-rose-500"
                      )} />
                      {tour.status}
                    </span>
                  )}

                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      type="button"
                      onClick={() => handleEdit(tour)} 
                      aria-label={`Edit ${tour.title}`}
                      className="p-1.5 bg-white/95 backdrop-blur-xs rounded-lg text-slate-700 shadow-sm border border-slate-200/80 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer" 
                      title="Edit Tour"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleCloneTour(tour)} 
                      aria-label={`Clone ${tour.title}`}
                      className="p-1.5 bg-white/95 backdrop-blur-xs rounded-lg text-slate-700 shadow-sm border border-slate-200/80 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer" 
                      title="Duplicate Tour"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleExportSingleTour(tour)} 
                      aria-label={`Export ${tour.title}`}
                      className="p-1.5 bg-white/95 backdrop-blur-xs rounded-lg text-slate-700 shadow-sm border border-slate-200/80 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer" 
                      title="Export JSON"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                    </button>
                    {canDelete && (
                      <button 
                        type="button"
                        onClick={() => handleDelete(tour.id)} 
                        aria-label={`Delete ${tour.title}`}
                        className="p-1.5 bg-white/95 backdrop-blur-xs rounded-lg text-rose-600 shadow-sm border border-slate-200/80 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer" 
                        title="Delete Tour"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500 truncate">{categoryName}</span>
                      {tour.supplierName && (
                        <span className="text-[10px] font-medium text-slate-400 truncate max-w-[110px]">
                          {tour.supplierName}
                        </span>
                      )}
                    </div>
                    <h3
                      onClick={() => handleEdit(tour)}
                      className="font-semibold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-slate-700 cursor-pointer"
                    >
                      {tour.title}
                    </h3>
                  </div>

                  <div className="flex items-end justify-between pt-3 border-t border-slate-100">
                    <div>
                      <span className="text-[11px] text-slate-400 block">From</span>
                      <span className="text-base font-semibold text-slate-900 tabular-nums">${tour.discountPrice || tour.regularPrice}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block">Duration</span>
                      <span className="text-xs font-medium text-slate-700">{tour.duration || 'Flexible'}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-2xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200/80">
                <th className="px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Tour</th>
                <th className="px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Vendor</th>
                <th className="px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider text-right">Starting Price</th>
                <th className="px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tours.map(tour => (
                <tr key={tour.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3.5">
                      <div className="h-10 w-14 rounded-lg overflow-hidden shrink-0 bg-slate-100 border border-slate-200/70">
                        {tour.gallery?.[0] ? (
                          <img 
                            src={tour.gallery[0]} 
                            className="h-full w-full object-cover"
                            alt=""
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-slate-400">
                            <LayoutGrid className="h-4 w-4 opacity-50" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(tour)}
                          className="font-semibold text-sm text-slate-900 hover:underline text-left truncate block max-w-[300px] cursor-pointer"
                        >
                          {tour.title}
                        </button>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-slate-500">{tour.duration || 'Flexible'}</span>
                          <span className="text-slate-300">·</span>
                          {tour.cutOffHours !== undefined && tour.cutOffHours > 0 ? (
                            <span className="text-[11px] font-medium text-amber-700 inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {tour.cutOffHours}h cut-off
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-emerald-700">
                              Instant confirmation
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs font-medium text-slate-600">
                      {categories.find(c => c.id === tour.categoryId)?.name || 'General'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={cn(
                      "inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-md border capitalize",
                      tour.status === 'published' ? "bg-emerald-50 text-emerald-700 border-emerald-200/60" :
                      tour.status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-200/60" :
                      tour.status === 'draft' ? "bg-slate-100 text-slate-600 border-slate-200" :
                      "bg-rose-50 text-rose-700 border-rose-200/60"
                    )}>
                      <span className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        tour.status === 'published' ? "bg-emerald-500" :
                        tour.status === 'pending' ? "bg-amber-500" :
                        tour.status === 'draft' ? "bg-slate-400" :
                        "bg-rose-500"
                      )} />
                      {tour.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {tour.supplierName || 'Direct'}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span className="text-sm font-semibold text-slate-900 tabular-nums">${tour.discountPrice || tour.regularPrice}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => handleEdit(tour)} aria-label={`Edit ${tour.title}`} className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer" title="Edit"><Edit2 className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => handleCloneTour(tour)} aria-label={`Clone ${tour.title}`} className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => handleExportSingleTour(tour)} aria-label={`Export ${tour.title}`} className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer" title="Export JSON"><FileDown className="h-3.5 w-3.5" /></button>
                      {canDelete && (
                        <button type="button" onClick={() => handleDelete(tour.id)} aria-label={`Delete ${tour.title}`} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Import Preview Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-xl border border-slate-200 space-y-5 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 tracking-tight">Import Tours from JSON</h2>
                <p className="text-xs text-slate-500 mt-0.5">File: <span className="font-mono text-slate-700">{importFileName}</span></p>
              </div>
              <button 
                type="button"
                onClick={() => { setImportModalOpen(false); setImportCandidateTours([]); }}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {importStatusMessage && (
              <div className={cn(
                "p-3.5 rounded-lg flex items-center gap-2.5 text-xs font-medium border",
                importStatusMessage.type === 'success' ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"
              )}>
                {importStatusMessage.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />}
                <span>{importStatusMessage.text}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-700">
                Ready to import ({importCandidateTours.length})
              </p>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/40">
                {importCandidateTours.map((t, idx) => (
                  <div key={idx} className="p-3 bg-white flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{t.duration || 'Full Day'} · ${t.regularPrice || 0} · {t.packages?.length || 0} packages</p>
                    </div>
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-medium text-[11px] rounded-md">Ready</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setImportModalOpen(false); setImportCandidateTours([]); }}
                disabled={isImporting}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isImporting}
                className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Importing...
                  </>
                ) : (
                  <>
                    <FileUp className="h-3.5 w-3.5" /> Import {importCandidateTours.length} tour{importCandidateTours.length === 1 ? '' : 's'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TinyFish 1-Click Tour Importer Modal */}
      <TinyFishTourImportModal
        isOpen={tinyFishModalOpen}
        onClose={() => setTinyFishModalOpen(false)}
        onImportComplete={async (tourData) => {
          if (handleImportTours) {
            await handleImportTours([tourData]);
          } else {
            handleEdit(tourData as Tour);
            setActiveMenu('tours');
          }
        }}
        onEditInForm={(tourData) => {
          handleEdit(tourData as Tour);
          setActiveMenu('tours');
        }}
      />
    </div>
  );
};

export default TourListing;
