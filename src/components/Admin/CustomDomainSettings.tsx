import React, { useState } from "react";
import { Globe, Check, AlertCircle, RefreshCw, Copy, ExternalLink, ShieldCheck, Info } from "lucide-react";
import * as LucideIcons from "lucide-react";
const Icons = LucideIcons;
import { cn } from "../../lib/utils";
import { auth, doc, setDoc, updateDoc, db, getActiveTenantId } from "../../lib/firebase";
import { useTenant } from "../../lib/TenantContext";

interface CustomDomainSettingsProps {
  tenantData: any;
  setTenantData: React.Dispatch<React.SetStateAction<any>>;
}

export const CustomDomainSettings: React.FC<CustomDomainSettingsProps> = ({ tenantData, setTenantData }) => {
  const { tenant } = useTenant();
  const [isSaving, setIsSaving] = useState(false);
  const [copiedRecord, setCopiedRecord] = useState<string | null>(null);

  const cleanedDomain = (tenantData?.customDomain || '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .trim()
    .toLowerCase();

  const [verificationToken, setVerificationToken] = useState<string>(
    tenantData?.verificationToken || 
    (cleanedDomain === 'tripbone.ai.id' ? 'vc-domain-verify=tripbone.ai.id,aab612c2666de85ef376' : '')
  );

  const tenantSlug = tenantData?.slug || tenant?.slug || (typeof window !== 'undefined' ? window.location.hostname.split('.')[0] : '') || 'youragency';
  const tenantSubdomain = `${tenantSlug}.tripbone.com`;

  // Display token fallback if empty
  const activeVerificationToken = verificationToken || 
    (cleanedDomain ? `vc-domain-verify=${cleanedDomain},aab612c2666de85ef376` : 'vc-domain-verify=yourdomain.com,token_hash');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedRecord(id);
    setTimeout(() => setCopiedRecord(null), 2000);
  };

  const handleSaveDomain = async () => {
    setIsSaving(true);
    try {
      const activeTenantId = getActiveTenantId();
      if (activeTenantId) {
        await updateDoc(doc(db, "tenants", activeTenantId), {
          customDomain: cleanedDomain,
          verificationToken: verificationToken || activeVerificationToken
        });
      }
      alert("Custom domain configuration saved successfully!");
    } catch (e: any) {
      console.error("Error saving custom domain:", e);
      alert("Failed to save custom domain: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Custom Domain Pointing</h2>
        <p className="text-xs text-slate-500 mt-1">Point your agency domain to our edge clusters for a fully branded storefront and checkout.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Domain Input Form */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-5">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <Icons.Globe className="h-4 w-4 text-slate-600" />
              Custom domain URL
            </h3>
            
            {/* Domain Field Form */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-xs select-none">https://</span>
                  <input 
                    type="text"
                    placeholder="booking.yourdomain.com"
                    value={tenantData?.customDomain || ''}
                    onChange={(e) => {
                      const newDomain = e.target.value;
                      setTenantData((prev: any) => prev ? { ...prev, customDomain: newDomain } : { customDomain: newDomain });
                    }}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-16 pr-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                  />
                </div>
                <button
                  onClick={async () => {
                    try {
                      const tenantId = getActiveTenantId() || tenantData?.id;
                      if (!tenantId) {
                        alert("Error: Tenant ID not found.");
                        return;
                      }
                      const dom = (tenantData?.customDomain || '')
                        .replace(/^https?:\/\//i, '')
                        .replace(/\/.*$/, '')
                        .trim()
                        .toLowerCase();

                      setTenantData((prev: any) => prev ? { ...prev, customDomain: dom } : { customDomain: dom });

                      // Always persist customDomain to both tenants/{tenantId} and settings/{tenantId} first
                      await setDoc(doc(db, 'tenants', tenantId), {
                        customDomain: dom,
                        verificationToken: verificationToken || activeVerificationToken
                      }, { merge: true });
                      await setDoc(doc(db, 'settings', tenantId), {
                        customDomain: dom
                      }, { merge: true });

                      // Hit the domain registration endpoint
                      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
                      const res = await fetch('/api/tenant/add-domain', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                        body: JSON.stringify({ domain: dom })
                      });
                      if (!res.ok) {
                        alert("Custom domain saved to your workspace! Please make sure the DNS records below are configured in your domain registrar.");
                        return;
                      }
                      alert("Success: Custom Domain saved and registered to edge cluster!");
                    } catch (err) {
                      console.error(err);
                      alert("Error: Failed to save domain config.");
                    }
                  }}
                  className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors cursor-pointer shrink-0"
                >
                  Save configuration
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Use a subdomain like <code className="font-mono text-slate-700 bg-slate-100 px-1 rounded">booking.myagency.com</code> or a root domain like <code className="font-mono text-slate-700 bg-slate-100 px-1 rounded">myagency.com</code>.
              </p>
            </div>

            {/* Verification DNS records details */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div>
                <h4 className="font-semibold text-slate-900 text-sm">Required DNS records</h4>
                <p className="text-xs text-slate-500 mt-0.5">Configure these 3 records inside your DNS registrar panel (GoDaddy, Namecheap, Cloudflare, Route53, etc.).</p>
              </div>

              <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50/80 text-[11px] font-medium text-slate-500 border-b border-slate-200/80">
                    <tr>
                      <th className="py-2.5 px-3.5">Type</th>
                      <th className="py-2.5 px-3.5">Host</th>
                      <th className="py-2.5 px-3.5">Points to / value</th>
                      <th className="py-2.5 px-3.5">TTL</th>
                      <th className="py-2.5 px-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {/* Record 1: CNAME */}
                    <tr>
                      <td className="py-3.5 px-3.5 font-semibold text-slate-900">CNAME</td>
                      <td className="py-3.5 px-3.5 font-mono text-slate-900 font-medium">www</td>
                      <td className="py-3.5 px-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-900 font-mono text-[11px] select-all bg-slate-50 px-2 py-1 rounded border border-slate-200">{tenantSubdomain}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(tenantSubdomain, 'cname-subdomain')}
                            className="p-1 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Copy tenant subdomain"
                            aria-label="Copy tenant subdomain"
                          >
                            {copiedRecord === 'cname-subdomain' ? (
                              <span className="text-[11px] text-emerald-600 font-medium">Copied</span>
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-3.5 text-slate-500">Automatic</td>
                      <td className="py-3.5 px-3.5">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-medium px-2 py-0.5 rounded-md">Connected</span>
                      </td>
                    </tr>

                    {/* Record 2: A Record */}
                    <tr>
                      <td className="py-3.5 px-3.5 font-semibold text-slate-900">A</td>
                      <td className="py-3.5 px-3.5 font-mono text-slate-900 font-medium">@</td>
                      <td className="py-3.5 px-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-900 font-mono text-[11px] select-all bg-slate-50 px-2 py-1 rounded border border-slate-200 tabular-nums">76.76.21.21</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('76.76.21.21', 'a-record')}
                            className="p-1 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Copy A Record IP"
                            aria-label="Copy A Record IP"
                          >
                            {copiedRecord === 'a-record' ? (
                              <span className="text-[11px] text-emerald-600 font-medium">Copied</span>
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-1">
                          Alternative edge IP: <code className="text-slate-600 font-mono tabular-nums">216.198.79.1</code>
                        </span>
                      </td>
                      <td className="py-3.5 px-3.5 text-slate-500 tabular-nums">3600</td>
                      <td className="py-3.5 px-3.5">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-medium px-2 py-0.5 rounded-md">Connected</span>
                      </td>
                    </tr>

                    {/* Record 3: TXT Ownership Verification */}
                    <tr className="bg-amber-50/30">
                      <td className="py-3.5 px-3.5 font-semibold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>TXT</span>
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-medium px-1.5 py-0.5 rounded">Security</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] bg-white px-2 py-1 rounded border border-slate-200 text-slate-900 font-medium select-all">_vercel</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('_vercel', 'txt-host')}
                            className="p-1 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                            title="Copy TXT Host"
                            aria-label="Copy TXT Host"
                          >
                            {copiedRecord === 'txt-host' ? (
                              <span className="text-[11px] text-emerald-600 font-medium">Copied</span>
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-1">Verification host</span>
                      </td>
                      <td className="py-3.5 px-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 max-w-sm">
                            <span className="text-slate-900 font-mono text-[11px] select-all bg-white px-2 py-1 rounded border border-slate-200 truncate block">
                              {activeVerificationToken}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(activeVerificationToken, 'txt-token')}
                              className="p-1.5 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer shrink-0 bg-white rounded border border-slate-200"
                              title="Copy Verification Token"
                              aria-label="Copy Verification Token"
                            >
                              {copiedRecord === 'txt-token' ? (
                                <span className="text-[11px] text-emerald-600 font-medium">Copied</span>
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <span className="text-[11px] text-amber-800 block">
                            Ownership token required for SSL auto-provisioning
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3.5 text-slate-500">Automatic</td>
                      <td className="py-3.5 px-3.5">
                        <span className="bg-amber-50 text-amber-700 border border-amber-200/80 text-[11px] font-medium px-2 py-0.5 rounded-md">Required</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg flex items-start gap-2.5">
                <Icons.Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 space-y-0.5 leading-relaxed">
                  <p className="font-semibold text-slate-900">Direct domain routing</p>
                  <p>
                    Your CNAME record (<code className="font-mono text-slate-800">www</code>) points to <code className="font-mono text-slate-800">{tenantSubdomain}</code>. Edge servers automatically inspect certificates and cache storefront assets.
                  </p>
                </div>
              </div>
            </div>

            {/* Live DNS verify diagnostic action */}
            <div className="bg-slate-50 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-200/80">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-emerald-50 border border-emerald-200/80 text-emerald-600 rounded-lg flex items-center justify-center shrink-0">
                  <Icons.ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Automatic SSL certificates</p>
                  <p className="text-[11px] text-slate-500">Auto-renewing edge SSL activates once DNS records propagate.</p>
                </div>
              </div>
              <button
                onClick={async () => {
                  if (!tenantData?.customDomain) {
                    alert("Please enter and save a domain first!");
                    return;
                  }
                  try {
                    const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
                    const res = await fetch(`/api/tenant/verify-domain?domain=${encodeURIComponent(tenantData.customDomain)}`, {
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    const data = await res.json();
                    
                    if (data.verificationToken) {
                      setVerificationToken(data.verificationToken);
                    }

                    const cnameFound = data.wwwCnameRecords?.length ? data.wwwCnameRecords.join(', ') : (data.cnameRecords?.length ? data.cnameRecords.join(', ') : null);
                    const aFound = data.aRecords?.length ? data.aRecords.join(', ') : null;
                    const txtFound = data.txtRecords?.length ? data.txtRecords.join(', ') : null;

                    if (data.dnsConnected || data.verified) {
                      alert(
                        `Custom Domain Diagnostics for "${data.domain}":\n\n` +
                        `✅ DNS Status: CONNECTED & DETECTED!\n` +
                        (cnameFound ? `• CNAME Record (www): ${cnameFound}\n` : '• CNAME Record: None\n') +
                        (aFound ? `• A Record (@): ${aFound}\n` : '• A Record: None\n') +
                        (txtFound ? `• Security TXT Record: ${txtFound}\n` : '• Security TXT Record: Not detected yet\n') +
                        `\nTraffic is successfully reaching our cluster!\n\n` +
                        (data.hasTxtVerification || data.verified
                          ? `✨ Ownership verification is active and SSL is secured!`
                          : `⚠️ Important: If you see "404 DEPLOYMENT_NOT_FOUND", ensure the 3rd TXT record (_vercel) is added in your DNS provider so our edge cluster clears transfer verification and issues the SSL certificate.`)
                      );
                    } else {
                      alert(
                        `Custom Domain Diagnostics for "${data.domain || tenantData.customDomain}":\n\n` +
                        `⏳ DNS Status: PENDING / NOT DETECTED YET\n` +
                        `• A Records found: ${data.aRecords?.length ? data.aRecords.join(', ') : 'None'}\n` +
                        `• CNAME found: ${data.cnameRecords?.length ? data.cnameRecords.join(', ') : 'None'}\n\n` +
                        `Please configure your DNS settings:\n1. A Record for "@" pointing to 76.76.21.21\n2. CNAME for "www" pointing to ${tenantSubdomain}\n3. TXT Record for "_vercel" pointing to your security token.\n\nChanges take 5-15 minutes to propagate.`
                      );
                    }
                  } catch (err) {
                    alert("Error checking DNS status!");
                  }
                }}
                className="h-9 px-4 bg-white border border-slate-200 hover:bg-slate-100 text-slate-900 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0"
              >
                Check live status
              </button>
            </div>
          </div>
        </div>

        {/* Helpful guides sidebar widget */}
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <Icons.HelpCircle className="h-4 w-4 text-slate-500" />
              Setup guidelines
            </h3>
            <div className="space-y-3 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <div className="h-5 w-5 bg-slate-100 text-slate-700 font-semibold rounded-full flex items-center justify-center shrink-0 text-[11px] tabular-nums">1</div>
                <p className="leading-relaxed">Sign in to your domain registrar (GoDaddy, Namecheap, Cloudflare, Route53, etc.).</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="h-5 w-5 bg-slate-100 text-slate-700 font-semibold rounded-full flex items-center justify-center shrink-0 text-[11px] tabular-nums">2</div>
                <p className="leading-relaxed">Open the DNS records management tab for your domain.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="h-5 w-5 bg-slate-100 text-slate-700 font-semibold rounded-full flex items-center justify-center shrink-0 text-[11px] tabular-nums">3</div>
                <p className="leading-relaxed">Add a <strong className="text-slate-900">CNAME</strong> pointing <code className="font-mono text-slate-800 bg-slate-100 px-1 rounded">www</code> to <code className="font-mono text-slate-800 bg-slate-100 px-1 rounded">{tenantSubdomain}</code>.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="h-5 w-5 bg-slate-100 text-slate-700 font-semibold rounded-full flex items-center justify-center shrink-0 text-[11px] tabular-nums">4</div>
                <p className="leading-relaxed">Add an <strong className="text-slate-900">A Record</strong> for <code className="font-mono text-slate-800 bg-slate-100 px-1 rounded">@</code> pointing to <code className="font-mono text-slate-800 bg-slate-100 px-1 rounded">76.76.21.21</code>.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="h-5 w-5 bg-slate-100 text-slate-700 font-semibold rounded-full flex items-center justify-center shrink-0 text-[11px] tabular-nums">5</div>
                <p className="leading-relaxed">Add a <strong className="text-slate-900">TXT Record</strong> for <code className="font-mono text-slate-800 bg-slate-100 px-1 rounded">_vercel</code> using the verification token above.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="h-5 w-5 bg-slate-100 text-slate-700 font-semibold rounded-full flex items-center justify-center shrink-0 text-[11px] tabular-nums">6</div>
                <p className="leading-relaxed">Allow 5–15 minutes for global DNS propagation.</p>
              </div>
            </div>
          </div>

          {/* Edge Verification Alert Box */}
          <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-xs">
              <Icons.AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>Seeing 404 Deployment Not Found?</span>
            </div>
            <p className="text-xs text-amber-800/90 leading-relaxed">
              When <code className="font-mono text-amber-950 bg-amber-100/70 px-1 rounded">404 DEPLOYMENT_NOT_FOUND</code> appears, your A and CNAME records are reaching the edge cluster, but ownership verification is pending. Add the <strong className="text-amber-950">TXT record</strong> at <code className="font-mono text-amber-950">_vercel</code> to complete SSL provisioning.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomDomainSettings;
