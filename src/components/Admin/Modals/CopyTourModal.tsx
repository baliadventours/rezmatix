import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Copy, Check } from "lucide-react";
import { Tour } from "../../../types";
import { cn } from "../../../lib/utils";

interface CopyOptions {
  itinerary: boolean;
  pricing: boolean;
  inclusions: boolean;
  exclusions: boolean;
  info: boolean;
  faq: boolean;
  seo: boolean;
  addOns: boolean;
  transports: boolean;
}

interface CopyTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  tours: Tour[];
  selectedSourceId: string;
  setSelectedSourceId: (id: string) => void;
  copyOptions: CopyOptions;
  setCopyOptions: React.Dispatch<React.SetStateAction<CopyOptions>>;
  onExecuteCopy: () => void;
}

export const CopyTourModal: React.FC<CopyTourModalProps> = ({
  isOpen,
  onClose,
  tours,
  selectedSourceId,
  setSelectedSourceId,
  copyOptions,
  setCopyOptions,
  onExecuteCopy,
}) => {
  if (!isOpen) return null;

  const toggleOption = (key: keyof CopyOptions) => {
    setCopyOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectAll = () => {
    setCopyOptions({
      itinerary: true,
      pricing: true,
      inclusions: true,
      exclusions: true,
      info: true,
      faq: true,
      seo: true,
      addOns: true,
      transports: true,
    });
  };

  const deselectAll = () => {
    setCopyOptions({
      itinerary: false,
      pricing: false,
      inclusions: false,
      exclusions: false,
      info: false,
      faq: false,
      seo: false,
      addOns: false,
      transports: false,
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative w-full max-w-xl bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xl z-10"
        >
          <div className="px-6 py-5 border-b border-slate-200/80 bg-slate-50/50">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center shrink-0">
                <Copy className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 tracking-tight">Fast Copy Elements</h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  Copy selected modules from another existing tour into this draft.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                Select Source Tour
              </label>
              <select
                value={selectedSourceId}
                onChange={(e) => setSelectedSourceId(e.target.value)}
                className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-400 focus:outline-none cursor-pointer"
              >
                <option value="">-- Choose a tour to duplicate from --</option>
                {tours.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700 block">
                  Select Modules to Overwrite
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={selectAll}
                    className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300 text-xs">|</span>
                  <button
                    type="button"
                    onClick={deselectAll}
                    className="text-xs font-medium text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { key: "itinerary" as const, label: "Itinerary / Schedule" },
                  { key: "pricing" as const, label: "Pricing & Packages" },
                  { key: "inclusions" as const, label: "Included Services" },
                  { key: "exclusions" as const, label: "Excluded Services" },
                  { key: "info" as const, label: "Important Information" },
                  { key: "faq" as const, label: "Frequently Asked Questions" },
                  { key: "seo" as const, label: "SEO Meta Tags" },
                  { key: "addOns" as const, label: "Add-Ons" },
                  { key: "transports" as const, label: "Transport Options" },
                ].map((item) => {
                  const isSelected = !!copyOptions[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleOption(item.key)}
                      className={cn(
                        "p-2.5 rounded-lg border text-left flex items-center justify-between transition-colors cursor-pointer",
                        isSelected
                          ? "bg-slate-900/5 border-slate-900 text-slate-900 font-medium"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      <span className="text-xs truncate mr-1">{item.label}</span>
                      <div
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                          isSelected
                            ? "bg-slate-900 border-slate-900 text-white"
                            : "border-slate-300 bg-white"
                        )}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white font-medium text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedSourceId || !Object.values(copyOptions).some(Boolean)}
                onClick={onExecuteCopy}
                className="h-9 px-5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Selected Modules
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default CopyTourModal;
