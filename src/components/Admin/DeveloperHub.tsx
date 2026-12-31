import React, { useState } from "react";
import { Copy, Check, Terminal, ExternalLink, ShieldCheck, Key, RefreshCw, Layers } from "lucide-react";
import { cn } from "../../lib/utils";

interface DeveloperHubProps {
  tenantId: string;
}

export const DeveloperHub: React.FC<DeveloperHubProps> = ({ tenantId }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState("tb_live_" + (tenantId ? tenantId.slice(0, 16) : "demo_api_key_849204"));
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRegenerate = () => {
    if (!window.confirm("Are you sure you want to regenerate your API Key? Any existing widget or API integrations will need to be updated.")) return;
    setIsRegenerating(true);
    setTimeout(() => {
      const newKey = "tb_live_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      setApiKey(newKey);
      setIsRegenerating(false);
    }, 600);
  };

  const widgetSnippet = `<script src="https://tripbone.com/widget.js" data-tenant="${tenantId || "demo"}" async></script>
<div id="tripbone-booking-widget" data-theme="light"></div>`;

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Developer & API Hub</h2>
        <p className="text-xs text-slate-500 mt-1">Connect your Tripbone booking engine to external websites, custom apps, or workflow automations.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Embed Widget Section */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center shrink-0">
                  <Layers className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">Embeddable booking widget</h3>
                  <p className="text-xs text-slate-500">Embed your tour booking catalog into any external site.</p>
                </div>
              </div>
              <button
                onClick={() => handleCopy(widgetSnippet, "widget")}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                {copiedKey === "widget" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
                {copiedKey === "widget" ? "Copied" : "Copy code"}
              </button>
            </div>

            <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-200 relative overflow-x-auto border border-slate-800">
              <pre className="whitespace-pre-wrap leading-relaxed">{widgetSnippet}</pre>
            </div>
          </div>

          {/* REST API & Secret Key */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center shrink-0">
                  <Key className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">REST API keys</h3>
                  <p className="text-xs text-slate-500">Use this secret key to authenticate server-side API requests.</p>
                </div>
              </div>
              <button
                onClick={handleRegenerate}
                disabled={isRegenerating}
                className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={cn("h-3.5 w-3.5 text-slate-500", isRegenerating && "animate-spin")} />
                Regenerate
              </button>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 rounded-lg px-3.5 py-2.5 border border-slate-200/80">
              <input
                type="password"
                readOnly
                value={apiKey}
                className="flex-1 bg-transparent font-mono text-xs text-slate-800 font-medium focus:outline-none"
              />
              <button
                onClick={() => handleCopy(apiKey, "apikey")}
                className="h-7 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              >
                {copiedKey === "apikey" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
                {copiedKey === "apikey" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>

        {/* API Docs Quick Card */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
              <Terminal className="h-4 w-4 text-slate-600" /> API endpoints
            </div>
            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70 space-y-1">
                <span className="font-semibold text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-1.5 py-0.5 rounded font-mono">GET</span>
                <p className="font-mono font-medium text-xs text-slate-900">/api/v1/tours</p>
                <p className="text-slate-500 text-[11px]">Fetch all active tour listings</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70 space-y-1">
                <span className="font-semibold text-[10px] text-blue-700 bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 rounded font-mono">POST</span>
                <p className="font-mono font-medium text-xs text-slate-900">/api/v1/bookings</p>
                <p className="text-slate-500 text-[11px]">Create an instant tour booking</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeveloperHub;
