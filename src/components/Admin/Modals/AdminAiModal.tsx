import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Wand2, Lightbulb, Loader2 } from "lucide-react";
import { cn } from "../../../lib/utils";

interface AdminAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditing: boolean;
  aiPrompt: string;
  setAiPrompt: (p: string) => void;
  aiGenMode: "partial" | "complete";
  setAiGenMode: (m: "partial" | "complete") => void;
  isAiBuilding: boolean;
  onGenerate: () => void;
}

export const AdminAiModal: React.FC<AdminAiModalProps> = ({
  isOpen,
  onClose,
  isEditing,
  aiPrompt,
  setAiPrompt,
  aiGenMode,
  setAiGenMode,
  isAiBuilding,
  onGenerate,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !isAiBuilding && onClose()}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative w-full max-w-xl bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xl"
        >
          <div className="px-6 py-5 border-b border-slate-200/80 bg-slate-50/50">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center shrink-0">
                <Wand2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 tracking-tight">AI Tour Generator</h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  Describe your tour and generate structured itinerary, highlights, and inclusions.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                <Wand2 className="h-3.5 w-3.5 text-slate-500" /> Tour Prompt or Itinerary Outline
              </label>
              <textarea
                rows={5}
                placeholder="e.g. Create a 3-day luxury tour in Ubud featuring Tegalalang Rice Terrace, Monkey Forest, and private yoga sessions. High-end dining included."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-3.5 focus:border-slate-400 focus:outline-none bg-white transition-colors text-xs text-slate-900 leading-relaxed"
              />
              <div className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
                <Lightbulb className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs text-slate-800 font-semibold">
                    Prompt Tip
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Tell a story about a day in Bali—for example, starting with coffee at a local farm, hiking the ridge, and finishing with a sunset dinner. Pick-up, highlights, and itinerary will be formatted automatically.
                  </p>
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="space-y-2.5 p-4 bg-slate-50 rounded-xl border border-slate-200/80">
                <label className="text-xs font-medium text-slate-700 block">
                  Generation Mode
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/60 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setAiGenMode("partial")}
                    className={cn(
                      "px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer",
                      aiGenMode === "partial"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Rewrite Details Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiGenMode("complete")}
                    className={cn(
                      "px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer",
                      aiGenMode === "complete"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Complete Rebuild
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {aiGenMode === "partial"
                    ? "Updates description, highlights, inclusions, exclusions, and terms while preserving existing pricing packages and daily itinerary."
                    : "Replaces every setting of this tour with freshly generated content, including Title and Itinerary."}
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                disabled={isAiBuilding}
                onClick={onClose}
                className="h-9 px-4 rounded-lg border border-slate-200 bg-white font-medium text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                disabled={isAiBuilding || !aiPrompt.trim()}
                onClick={onGenerate}
                className="h-9 px-5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isAiBuilding ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating Tour...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" />
                    Generate Tour
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AdminAiModal;
