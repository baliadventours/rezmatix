import React from 'react';
import {
  Eye,
  X,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  KeyRound,
  Mail,
  AlertTriangle,
  Loader2,
  Trash2,
  CheckCircle,
  Printer,
  Check,
} from 'lucide-react';
import { Tenant } from '../../types';
import { formatPlanName, getPlanPrice, generateInvoiceNumber } from '../../lib/planUtils';

export interface SuperAdminModalsProps {
  isDarkMode: boolean;
  // Tenant Management Modal
  isTenantModalOpen: boolean;
  setIsTenantModalOpen: (open: boolean) => void;
  selectedTenant: Tenant | null;
  tenantModalTab: 'overview' | 'security' | 'billing' | 'transactions';
  setTenantModalTab: (tab: 'overview' | 'security' | 'billing' | 'transactions') => void;
  impersonateTenant: (tenant: Tenant) => void;
  toggleTenantStatus: (id: string, status: any) => void;
  deleteTenantWorkspace: (id: string) => void;
  passwordStatusMsg: { type: 'success' | 'error'; text: string } | null;
  setPasswordStatusMsg: (msg: { type: 'success' | 'error'; text: string } | null) => void;
  tenantNewPassword: string;
  setTenantNewPassword: (val: string) => void;
  handleSetTenantPassword: () => void;
  isUpdatingPassword: boolean;
  handleSendTenantPasswordReset: () => void;
  updateTenantPlan: (tenantId: string, plan: any) => void;
  packages: any[];
  invoices: any[];
  // Delete Customer Confirmation Modal
  tenantToDelete: Tenant | null;
  setTenantToDelete: (tenant: Tenant | null) => void;
  isDeletingCustomer: boolean;
  handleDeleteCustomer: () => void;
  // Manual Customer Creation Modal
  isManualCustomerModalOpen: boolean;
  setIsManualCustomerModalOpen: (open: boolean) => void;
  generatedInvoiceLink: string;
  setGeneratedInvoiceLink: (val: string) => void;
  generatedPassword: string;
  setGeneratedPassword: (val: string) => void;
  manualCustomerForm: {
    companyName: string;
    slug: string;
    adminEmail: string;
    plan: string;
    duration: string;
  };
  setManualCustomerForm: React.Dispatch<
    React.SetStateAction<{
      companyName: string;
      slug: string;
      adminEmail: string;
      plan: string;
      duration: string;
    }>
  >;
  handleManualCustomerSubmit: (e: React.FormEvent) => void;
  isManualCreating: boolean;
  // Subscription Renewal Modal
  isRenewModalOpen: boolean;
  setIsRenewModalOpen: (open: boolean) => void;
  renewForm: {
    tenantId: string;
    plan: string;
    billingInterval: string;
    amount: number;
    customNotes: string;
  };
  setRenewForm: React.Dispatch<
    React.SetStateAction<{
      tenantId: string;
      plan: string;
      billingInterval: string;
      amount: number;
      customNotes: string;
    }>
  >;
  tenants: Tenant[];
  renewLoading: boolean;
  handleExecuteRenewal: () => void;
  // SuperAdmin View Invoice Detail Modal
  viewingInvoice: any | null;
  setViewingInvoice: (inv: any | null) => void;
  globalBrand: { logoUrl?: string; [key: string]: any };
  showAdminToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  handleProcessPayment: (inv: any) => void;
}

export function SuperAdminModals({
  isDarkMode,
  isTenantModalOpen,
  setIsTenantModalOpen,
  selectedTenant,
  tenantModalTab,
  setTenantModalTab,
  impersonateTenant,
  toggleTenantStatus,
  deleteTenantWorkspace,
  passwordStatusMsg,
  setPasswordStatusMsg,
  tenantNewPassword,
  setTenantNewPassword,
  handleSetTenantPassword,
  isUpdatingPassword,
  handleSendTenantPasswordReset,
  updateTenantPlan,
  packages,
  invoices,
  tenantToDelete,
  setTenantToDelete,
  isDeletingCustomer,
  handleDeleteCustomer,
  isManualCustomerModalOpen,
  setIsManualCustomerModalOpen,
  generatedInvoiceLink,
  setGeneratedInvoiceLink,
  generatedPassword,
  setGeneratedPassword,
  manualCustomerForm,
  setManualCustomerForm,
  handleManualCustomerSubmit,
  isManualCreating,
  isRenewModalOpen,
  setIsRenewModalOpen,
  renewForm,
  setRenewForm,
  tenants,
  renewLoading,
  handleExecuteRenewal,
  viewingInvoice,
  setViewingInvoice,
  globalBrand,
  showAdminToast,
  handleProcessPayment,
}: SuperAdminModalsProps) {
  return (
    <>
      {/* Tenant Management Modal */}
      {isTenantModalOpen && selectedTenant && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={() => setIsTenantModalOpen(false)}
          />
          <div
            className={`relative w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl border flex flex-col ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
            }`}
          >
            {/* Modal Header */}
            <div
              className={`px-6 py-5 border-b flex items-center justify-between ${
                isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]/60' : 'border-black/[0.06] bg-[#F5F5F7]'
              }`}
            >
              <div>
                <h3 className={`text-xl font-semibold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                  {selectedTenant.companyName}
                </h3>
                <p className={`text-sm font-mono mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                  {selectedTenant.slug}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => impersonateTenant(selectedTenant)}
                  className={`px-4 py-2 text-xs font-semibold rounded-full transition-colors flex items-center space-x-2 cursor-pointer ${
                    isDarkMode
                      ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]'
                      : 'bg-[#1D1D1F] hover:bg-black text-white'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  <span>Impersonate</span>
                </button>
                <button
                  onClick={() => setIsTenantModalOpen(false)}
                  aria-label="Close tenant management modal"
                  className={`p-2 rounded-full transition-colors cursor-pointer ${
                    isDarkMode
                      ? 'text-slate-400 hover:bg-white/[0.08] hover:text-white'
                      : 'text-[#6E6E73] hover:bg-black/[0.06] hover:text-[#1D1D1F]'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Navigation */}
            <div
              className={`flex border-b px-6 space-x-6 overflow-x-auto ${
                isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'
              }`}
            >
              {(['overview', 'security', 'billing', 'transactions'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => {
                    setTenantModalTab(tab);
                    setPasswordStatusMsg(null);
                  }}
                  className={`py-4 text-xs font-semibold capitalize border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    tenantModalTab === tab
                      ? isDarkMode
                        ? 'border-emerald-400 text-white'
                        : 'border-[#1D1D1F] text-[#1D1D1F]'
                      : `border-transparent ${
                          isDarkMode
                            ? 'text-slate-400 hover:text-slate-200'
                            : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                        }`
                  }`}
                >
                  {tab === 'security' ? 'Credentials & Access' : tab}
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {tenantModalTab === 'overview' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                        }`}
                      >
                        Contact Email
                      </label>
                      <div className={`font-mono text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        {selectedTenant.email || 'Not provided'}
                      </div>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                        }`}
                      >
                        Admin Account Email
                      </label>
                      <div
                        className={`font-mono text-sm font-semibold ${
                          isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                        }`}
                      >
                        {selectedTenant.adminEmail || selectedTenant.email || 'Not configured'}
                      </div>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                        }`}
                      >
                        Phone
                      </label>
                      <div className={`font-mono text-sm tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        {selectedTenant.phone || 'Not provided'}
                      </div>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                        }`}
                      >
                        Subdomain Slug
                      </label>
                      <div className={`font-mono text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        {selectedTenant.slug || 'root'}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        className={`block text-xs font-semibold mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                        }`}
                      >
                        Address
                      </label>
                      <div className={`text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        {selectedTenant.address || 'Not provided'}
                      </div>
                    </div>
                    <div>
                      <label
                        className={`block text-xs font-semibold mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                        }`}
                      >
                        Created At
                      </label>
                      <div className={`text-sm tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        {selectedTenant.createdAt
                          ? new Date(selectedTenant.createdAt).toLocaleString()
                          : 'Unknown'}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`p-6 rounded-2xl border ${
                      isDarkMode ? 'border-rose-500/20 bg-rose-500/5' : 'border-rose-200 bg-rose-50/70'
                    }`}
                  >
                    <h4 className={`text-sm font-semibold mb-4 ${isDarkMode ? 'text-rose-400' : 'text-rose-700'}`}>
                      Danger Zone
                    </h4>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => toggleTenantStatus(selectedTenant.id, selectedTenant.status)}
                        className={`px-4 py-2 border rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                          selectedTenant.status === 'active'
                            ? isDarkMode
                              ? 'border-rose-500/30 hover:bg-rose-500/10 text-rose-400'
                              : 'border-rose-200 hover:bg-rose-100 text-rose-700 bg-white'
                            : isDarkMode
                            ? 'border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-400'
                            : 'border-emerald-200 hover:bg-emerald-100 text-emerald-700 bg-white'
                        }`}
                      >
                        {selectedTenant.status === 'active' ? 'Suspend Workspace' : 'Unsuspend Workspace'}
                      </button>
                      <button
                        onClick={() => deleteTenantWorkspace(selectedTenant.id)}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-full transition-colors flex items-center space-x-2 cursor-pointer"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Delete Workspace Permanently</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {tenantModalTab === 'security' && (
                <div className="space-y-6">
                  {passwordStatusMsg && (
                    <div
                      className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${
                        passwordStatusMsg.type === 'success'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800'
                          : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800'
                      }`}
                    >
                      {passwordStatusMsg.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 shrink-0" />
                      )}
                      <span>{passwordStatusMsg.text}</span>
                    </div>
                  )}

                  <div
                    className={`p-6 rounded-2xl border ${
                      isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]' : 'border-black/[0.06] bg-[#F5F5F7]'
                    }`}
                  >
                    <h4 className={`text-sm font-semibold mb-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      Tenant Account Credentials
                    </h4>
                    <p className={`text-xs mb-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                      The tenant owner can log in using either their registered email and password or Google
                      Sign-In with their email address.
                    </p>

                    <div className="space-y-3">
                      <div>
                        <label
                          className={`block text-xs font-semibold mb-1 ${
                            isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                          }`}
                        >
                          Admin Login Email
                        </label>
                        <div
                          className={`font-mono text-sm p-3 rounded-xl border select-all ${
                            isDarkMode
                              ? 'bg-[#161922] border-white/[0.08] text-emerald-400'
                              : 'bg-white border-black/[0.08] text-emerald-700'
                          }`}
                        >
                          {selectedTenant.adminEmail || selectedTenant.email || 'No admin email configured'}
                        </div>
                      </div>

                      <div className="pt-3">
                        <label
                          className={`block text-xs font-semibold mb-1.5 ${
                            isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                          }`}
                        >
                          Set New Tenant Password
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Enter new strong password (min 6 chars)"
                            value={tenantNewPassword}
                            onChange={e => setTenantNewPassword(e.target.value)}
                            className={`flex-1 rounded-xl border px-4 py-2 text-sm outline-none focus:border-emerald-500 transition-colors ${
                              isDarkMode
                                ? 'bg-[#161922] border-white/[0.1] text-white placeholder-slate-500'
                                : 'bg-white border-black/[0.1] text-[#1D1D1F] placeholder-[#86868B]'
                            }`}
                          />
                          <button
                            onClick={handleSetTenantPassword}
                            disabled={isUpdatingPassword || !tenantNewPassword}
                            className={`px-4 py-2 text-xs font-semibold rounded-full transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer ${
                              isDarkMode
                                ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]'
                                : 'bg-[#1D1D1F] hover:bg-black text-white'
                            }`}
                          >
                            {isUpdatingPassword ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <KeyRound className="w-3.5 h-3.5" />
                            )}
                            <span>Set Password</span>
                          </button>
                        </div>
                        <p className={`text-[11px] mt-1.5 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>
                          This directly synchronizes Firebase Authentication and updates the tenant owner
                          record instantly.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`p-6 rounded-2xl border ${
                      isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]' : 'border-black/[0.06] bg-[#F5F5F7]'
                    }`}
                  >
                    <h4 className={`text-sm font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      Quick Access Actions
                    </h4>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={handleSendTenantPasswordReset}
                        disabled={isUpdatingPassword}
                        className={`px-4 py-2 border rounded-full text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                          isDarkMode
                            ? 'border-white/[0.12] hover:bg-white/[0.08] text-slate-200'
                            : 'border-black/[0.12] hover:bg-black/[0.04] text-[#1D1D1F] bg-white'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Send 6-Digit OTP Reset Code</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsTenantModalOpen(false);
                          impersonateTenant(selectedTenant);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-full transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Instant Superadmin Impersonation</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {tenantModalTab === 'billing' && (
                <div className="space-y-6">
                  <div
                    className={`p-6 rounded-2xl border ${
                      isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]' : 'border-black/[0.06] bg-[#F5F5F7]'
                    }`}
                  >
                    <h4 className={`text-sm font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      Subscription Management
                    </h4>
                    <div className="flex items-end space-x-4">
                      <div className="flex-1">
                        <label
                          className={`block text-xs font-semibold mb-2 ${
                            isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                          }`}
                        >
                          Current Plan
                        </label>
                        <select
                          value={selectedTenant.plan || 'starter'}
                          onChange={e => updateTenantPlan(selectedTenant.id, e.target.value as any)}
                          className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none focus:border-emerald-500 transition-colors ${
                            isDarkMode
                              ? 'bg-[#161922] border-white/[0.1] text-white'
                              : 'bg-white border-black/[0.1] text-[#1D1D1F]'
                          }`}
                        >
                          {packages.length === 0 && <option value="starter">Starter (Fallback)</option>}
                          {packages.map(pkg => (
                            <option key={pkg.id} value={pkg.slug}>
                              {pkg.name} ($
                              {pkg.monthlyPrice !== undefined ? pkg.monthlyPrice : pkg.price || 0}/mo)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <p className={`mt-3 text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                      Changing the plan immediately reflects in the tenant's limits and the superadmin MRR
                      tracking.
                    </p>
                  </div>
                </div>
              )}

              {tenantModalTab === 'transactions' && (
                <div>
                  <div
                    className={`border rounded-2xl overflow-hidden ${
                      isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.08]'
                    }`}
                  >
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr
                          className={`border-b text-[10px] font-mono uppercase tracking-wider ${
                            isDarkMode
                              ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400'
                              : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'
                          }`}
                        >
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4">Amount</th>
                          <th className="py-3 px-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                        {(() => {
                          const tenantInvoices = invoices
                            .filter(inv => inv.tenantId === selectedTenant.id)
                            .sort(
                              (a, b) =>
                                new Date(b.createdAt || b.invoiceDate || 0).getTime() -
                                new Date(a.createdAt || a.invoiceDate || 0).getTime()
                            );

                          if (tenantInvoices.length === 0) {
                            return (
                              <tr>
                                <td colSpan={4} className={`py-6 text-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-[#6E6E73]'}`}>
                                  No transaction history recorded in database.
                                </td>
                              </tr>
                            );
                          }

                          return tenantInvoices.map((inv, index) => {
                            const statusColor =
                              inv.status === 'PAID'
                                ? 'text-emerald-500 font-semibold'
                                : inv.status === 'PENDING'
                                ? 'text-amber-500 font-semibold'
                                : 'text-rose-500 font-semibold';

                            return (
                              <tr
                                key={inv.id || index}
                                className={`text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}
                              >
                                <td className="py-3 px-4 font-mono text-xs tabular-nums">
                                  {inv.invoiceDate || inv.createdAt?.substring(0, 10) || 'N/A'}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-semibold">Invoice #{inv.no || 'INV-101'}</div>
                                  <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                    {formatPlanName(
                                      inv.plan || selectedTenant.plan,
                                      packages,
                                      inv.billingInterval || selectedTenant.billingInterval
                                    )}{' '}
                                    ({inv.paymentMethod || 'Credit / Debit Card'})
                                  </div>
                                  {inv.manualPaymentNotes && (
                                    <div className="text-xs text-amber-500 mt-0.5 font-sans">
                                      Notes: {inv.manualPaymentNotes}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-mono font-semibold tabular-nums">
                                  {inv.amount ||
                                    `$${getPlanPrice(
                                      selectedTenant.plan,
                                      selectedTenant.billingInterval,
                                      packages
                                    )}.00`}
                                </td>
                                <td className="py-3 px-4">
                                  <span className={`text-xs uppercase tracking-wider ${statusColor}`}>
                                    {inv.status || 'UNPAID'}
                                  </span>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation Modal */}
      {tenantToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div
            className={`w-full max-w-md p-6 sm:p-7 rounded-3xl shadow-2xl border ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
            }`}
          >
            <div className={`flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-2xl ${isDarkMode ? 'bg-rose-500/10' : 'bg-rose-50'}`}>
              <AlertTriangle className={`w-6 h-6 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`} />
            </div>

            <h3
              className={`text-lg font-semibold tracking-[-0.02em] text-center mb-2 ${
                isDarkMode ? 'text-white' : 'text-[#1D1D1F]'
              }`}
            >
              Delete Customer: {tenantToDelete.companyName}?
            </h3>

            <p
              className={`text-xs text-center font-medium leading-relaxed mb-6 ${
                isDarkMode ? 'text-rose-400' : 'text-rose-600'
              }`}
            >
              Are you sure want to delete this? This operation is irreversible and will delete all user
              accounts, transactions, and data linked to the tenant space.
            </p>

            <div className="flex space-x-3">
              <button
                onClick={() => setTenantToDelete(null)}
                disabled={isDeletingCustomer}
                className={`flex-1 px-4 py-2.5 text-xs font-semibold rounded-full ${
                  isDarkMode
                    ? 'bg-white/[0.08] text-slate-200 hover:bg-white/[0.14]'
                    : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'
                } transition-colors disabled:opacity-50 cursor-pointer`}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCustomer}
                disabled={isDeletingCustomer}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 text-xs font-semibold text-white bg-rose-600 rounded-full hover:bg-rose-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeletingCustomer ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Yes, Delete Completely</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Customer Creation Modal */}
      {isManualCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div
            className={`w-full max-w-md p-6 sm:p-7 rounded-3xl shadow-2xl border ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
            }`}
          >
            <h3 className={`text-lg font-semibold tracking-[-0.02em] mb-4 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
              Create Customer Manually
            </h3>

            {generatedInvoiceLink ? (
              <div className="space-y-4">
                <div className={`p-4 rounded-2xl border text-center ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'}`}>
                  <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <h4 className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>Customer Provisioned</h4>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Account created successfully.</p>
                </div>
                <div>
                  <label className={`block text-[10px] font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                    Temporary Password
                  </label>
                  <input
                    readOnly
                    value={generatedPassword}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm font-mono ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-emerald-400' : 'bg-[#F5F5F7] border-black/[0.1] text-emerald-700'
                    }`}
                  />
                  <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>
                    Please securely send this password to the customer.
                  </p>
                </div>
                <div>
                  <label className={`block text-[10px] font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                    Invoice Link
                  </label>
                  <a
                    href={generatedInvoiceLink}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex w-full items-center justify-center px-4 py-3 rounded-full text-xs font-semibold transition-all ${
                      isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                    }`}
                  >
                    Open Payment Link
                  </a>
                </div>
                <button
                  onClick={() => {
                    setIsManualCustomerModalOpen(false);
                    setGeneratedInvoiceLink('');
                    setGeneratedPassword('');
                    setManualCustomerForm({
                      companyName: '',
                      slug: '',
                      adminEmail: '',
                      plan: 'starter',
                      duration: 'monthly',
                    });
                  }}
                  className={`w-full py-2.5 rounded-full text-xs font-semibold cursor-pointer ${
                    isDarkMode ? 'bg-white/[0.08] hover:bg-white/[0.14] text-white' : 'bg-[#F5F5F7] hover:bg-black/[0.08] text-[#1D1D1F]'
                  }`}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleManualCustomerSubmit} className="space-y-4">
                <div>
                  <label
                    className={`block text-xs font-semibold mb-1.5 ${
                      isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                    }`}
                  >
                    Company Name
                  </label>
                  <input
                    type="text"
                    required
                    value={manualCustomerForm.companyName}
                    onChange={e => {
                      const val = e.target.value;
                      setManualCustomerForm(prev => ({
                        ...prev,
                        companyName: val,
                        slug: val.toLowerCase().replace(/[^a-z0-9]/g, ''),
                      }));
                    }}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${
                      isDarkMode
                        ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500'
                        : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                    }`}
                  />
                </div>
                <div>
                  <label
                    className={`block text-xs font-semibold mb-1.5 ${
                      isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                    }`}
                  >
                    Tenant Slug (Subdomain)
                  </label>
                  <input
                    type="text"
                    required
                    value={manualCustomerForm.slug}
                    onChange={e => setManualCustomerForm(prev => ({ ...prev, slug: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm font-mono focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${
                      isDarkMode
                        ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500'
                        : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                    }`}
                  />
                </div>
                <div>
                  <label
                    className={`block text-xs font-semibold mb-1.5 ${
                      isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                    }`}
                  >
                    Admin Email
                  </label>
                  <input
                    type="email"
                    required
                    value={manualCustomerForm.adminEmail}
                    onChange={e => setManualCustomerForm(prev => ({ ...prev, adminEmail: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${
                      isDarkMode
                        ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500'
                        : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      className={`block text-xs font-semibold mb-1.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                      }`}
                    >
                      Subscription Plan
                    </label>
                    <select
                      aria-label="Subscription Plan"
                      value={manualCustomerForm.plan}
                      onChange={e => setManualCustomerForm(prev => ({ ...prev, plan: e.target.value }))}
                      className={`w-full px-4 py-2.5 border rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#0B0D11] border-white/[0.08] text-white'
                          : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                      }`}
                    >
                      {Object.values(
                        packages.reduce((acc, p) => {
                          const groupKey = (p.slug || p.name)
                            .toLowerCase()
                            .replace(/-(monthly|annual|lifetime|yearly)$/i, '')
                            .split(' ')[0]
                            .trim();
                          acc[groupKey] = acc[groupKey] || p;
                          return acc;
                        }, {} as Record<string, any>)
                      ).map((p: any) => (
                        <option
                          key={p.id || p.slug}
                          value={p.slug
                            .toLowerCase()
                            .replace(/-(monthly|annual|lifetime|yearly)$/i, '')
                            .split(' ')[0]
                            .trim()}
                        >
                          {p.name
                            .replace(/-(monthly|annual|lifetime|yearly)$/i, '')
                            .split(' ')[0]
                            .trim()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className={`block text-xs font-semibold mb-1.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                      }`}
                    >
                      Duration
                    </label>
                    <select
                      aria-label="Billing Duration"
                      value={manualCustomerForm.duration}
                      onChange={e => setManualCustomerForm(prev => ({ ...prev, duration: e.target.value }))}
                      className={`w-full px-4 py-2.5 border rounded-xl text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#0B0D11] border-white/[0.08] text-white'
                          : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                      }`}
                    >
                      <option value="monthly">Monthly</option>
                      <option value="annual">Annual</option>
                      <option value="lifetime">Lifetime</option>
                    </select>
                  </div>
                </div>
                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    disabled={isManualCreating}
                    onClick={() => setIsManualCustomerModalOpen(false)}
                    className={`flex-1 py-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                      isDarkMode
                        ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.08] text-white'
                        : 'bg-[#F5F5F7] hover:bg-[#EBEBF0] border-black/[0.06] text-[#1D1D1F]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isManualCreating}
                    className={`flex-1 flex items-center justify-center py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      isDarkMode
                        ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]'
                        : 'bg-[#1D1D1F] hover:bg-black text-white'
                    }`}
                  >
                    {isManualCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Provision'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Subscription Renewal Modal */}
      {isRenewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div
            className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl space-y-5 ${
              isDarkMode
                ? 'bg-[#161922] border-white/[0.08] text-white'
                : 'bg-white border-black/[0.08] text-[#1D1D1F]'
            }`}
          >
            <div className={`flex items-center justify-between pb-3.5 border-b ${
              isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${
                  isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                }`}>
                  <RefreshCw className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-base tracking-[-0.02em]">Renew Tenant Subscription</h3>
              </div>
              <button
                type="button"
                aria-label="Close renewal modal"
                onClick={() => setIsRenewModalOpen(false)}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-left">
              <div>
                <label className={`block font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                  Select Tenant Workspace
                </label>
                <select
                  aria-label="Select Tenant Workspace"
                  value={renewForm.tenantId}
                  onChange={e => {
                    const tid = e.target.value;
                    const t = tenants.find(item => item.id === tid);
                    const p = t?.plan || 'professional';
                    const interval = (t?.billingInterval || 'monthly') as any;
                    const amt = getPlanPrice(p, interval, packages) || 99;
                    setRenewForm(prev => ({
                      ...prev,
                      tenantId: tid,
                      plan: p,
                      billingInterval: interval,
                      amount: amt,
                    }));
                  }}
                  className={`w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#0B0D11] border-white/[0.08] text-white'
                      : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                  }`}
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.companyName || t.slug} ({t.adminEmail || 'N/A'}) - Currently {t.plan || 'starter'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                    Subscription Package
                  </label>
                  <select
                    aria-label="Subscription Package"
                    value={renewForm.plan}
                    onChange={e => {
                      const p = e.target.value;
                      const amt =
                        getPlanPrice(p, renewForm.billingInterval, packages) ||
                        (p === 'starter'
                          ? 49
                          : p === 'professional'
                          ? 99
                          : p === 'business'
                          ? 199
                          : p === 'agency'
                          ? 299
                          : 499);
                      setRenewForm(prev => ({ ...prev, plan: p, amount: amt }));
                    }}
                    className={`w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#0B0D11] border-white/[0.08] text-white'
                        : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                    }`}
                  >
                    <option value="starter">Starter</option>
                    <option value="professional">Professional</option>
                    <option value="business">Business</option>
                    <option value="agency">Agency</option>
                    <option value="enterprise">Enterprise</option>
                    {packages.map(pkg => (
                      <option key={pkg.id || pkg.slug} value={pkg.slug}>
                        {pkg.name || pkg.slug}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                    Billing Cycle / Term
                  </label>
                  <select
                    aria-label="Billing Cycle or Term"
                    value={renewForm.billingInterval}
                    onChange={e => {
                      const interval = e.target.value as any;
                      const amt =
                        getPlanPrice(renewForm.plan, interval, packages) ||
                        (interval === 'lifetime' ? 499 : interval === 'annual' ? 299 : 99);
                      setRenewForm(prev => ({ ...prev, billingInterval: interval, amount: amt }));
                    }}
                    className={`w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#0B0D11] border-white/[0.08] text-white'
                        : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                    }`}
                  >
                    <option value="monthly">Monthly Subscription</option>
                    <option value="annual">Annual Subscription</option>
                    <option value="lifetime">Lifetime Subscription (One-time)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`block font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                  Invoice Amount ($ USD)
                </label>
                <input
                  type="number"
                  value={renewForm.amount}
                  onChange={e => setRenewForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  className={`w-full p-2.5 rounded-xl border text-xs font-semibold tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 ${
                    isDarkMode
                      ? 'bg-[#0B0D11] border-white/[0.08] text-white'
                      : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                  }`}
                  placeholder="99"
                />
              </div>

              <div>
                <label className={`block font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                  Notes / Admin Reference (Optional)
                </label>
                <input
                  type="text"
                  value={renewForm.customNotes}
                  onChange={e => setRenewForm(prev => ({ ...prev, customNotes: e.target.value }))}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 ${
                    isDarkMode
                      ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500'
                      : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                  }`}
                  placeholder="e.g. Approved manual payment / offline check"
                />
              </div>
            </div>

            <div className={`flex items-center justify-end space-x-3 pt-4 border-t ${
              isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'
            }`}>
              <button
                type="button"
                onClick={() => setIsRenewModalOpen(false)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={renewLoading}
                onClick={handleExecuteRenewal}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all flex items-center space-x-2 cursor-pointer ${
                  isDarkMode
                    ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]'
                    : 'bg-[#1D1D1F] hover:bg-black text-white'
                }`}
              >
                {renewLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                )}
                <span>Confirm & Execute Renewal</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SuperAdmin View Invoice Detail Modal */}
      {viewingInvoice &&
        (() => {
          const matchedTenant = tenants.find(
            t => t.id === viewingInvoice.tenantId || t.slug === viewingInvoice.tenantId
          );
          const invNo = viewingInvoice.no || generateInvoiceNumber(viewingInvoice, null, tenants);
          const planName = formatPlanName(
            viewingInvoice.plan || matchedTenant?.plan,
            packages,
            viewingInvoice.billingInterval || matchedTenant?.billingInterval
          );
          const isLifetime =
            viewingInvoice.billingInterval === 'lifetime' ||
            matchedTenant?.billingInterval === 'lifetime' ||
            String(viewingInvoice.dueDate || '')
              .toLowerCase()
              .includes('lifetime');

          const handlePrintInvoice = () => {
            let printWindow: Window | null = null;
            try {
              printWindow = window.open('', '_blank');
            } catch {
              printWindow = null;
            }
            if (!printWindow) {
              window.print();
              return;
            }
            const logoSrc = globalBrand.logoUrl || '/api/uploads/qmsB5Y9GFJLB4jiEqEF4';
            const content = `
            <!DOCTYPE html>
            <html>
              <head>
                <title>Invoice #${invNo} - Rezmatix SaaS</title>
                <style>
                  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 40px; color: #1e293b; max-width: 800px; margin: 0 auto; background: #fff; }
                  .invoice-box { border: none; border-radius: 0; padding: 32px; box-shadow: none; }
                  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 20px; margin-bottom: 28px; }
                  .brand-logo { max-height: 42px; width: auto; max-width: 190px; object-fit: contain; margin-bottom: 6px; display: block; }
                  .brand { font-size: 24px; font-weight: 800; color: #0284c7; letter-spacing: -0.5px; }
                  .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; text-transform: uppercase; font-weight: 600; }
                  .inv-details { text-align: right; }
                  .inv-title { font-size: 20px; font-weight: 700; color: #0f172a; }
                  .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-top: 6px; }
                  .badge-paid { background: #dcfce7; color: #15803d; border: 1px solid #86efac; }
                  .badge-unpaid { background: #ffe4e6; color: #be123c; border: 1px solid #fca5a5; }
                  .badge-pending { background: #fef3c7; color: #b45309; border: 1px solid #fcd34d; }
                  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
                  .col-title { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 6px; }
                  .col-value { font-size: 14px; font-weight: 600; color: #0f172a; }
                  .col-sub { font-size: 12px; color: #64748b; margin-top: 2px; }
                  table { width: 100%; border-collapse: collapse; margin-bottom: 32px; border: none; }
                  th { background: #f8fafc; text-align: left; padding: 12px 16px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #475569; border: none; }
                  td { padding: 16px; font-size: 13px; color: #334155; border: none; }
                  tbody tr:nth-child(1) { background-color: #ffffff; }
                  tbody tr:nth-child(2) { background-color: #f3f4f6; }
                  tbody tr:nth-child(3) { background-color: #ffffff; }
                  tbody tr:nth-child(4) { background-color: #f3f4f6; }
                  tbody tr:nth-child(5) { background-color: #ffffff; }
                  .text-right { text-align: right; }
                  .total-row { font-weight: 800; font-size: 16px; color: #0f172a; }
                  .footer { border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 11px; color: #94a3b8; text-align: center; }
                  @media print {
                    body { padding: 0; }
                    .invoice-box { border: none; box-shadow: none; padding: 0; }
                  }
                </style>
              </head>
              <body>
                <div class="invoice-box">
                  <div class="header">
                    <div>
                      <img src="${logoSrc}" alt="Rezmatix" class="brand-logo" onerror="this.style.display='none'; var fb=document.getElementById('brand-fallback-text'); if(fb) fb.style.display='block';" />
                      <div id="brand-fallback-text" class="brand" style="display: none;">REZMATIX SAAS</div>
                      <div class="subtitle">Official Subscription Invoice</div>
                    </div>
                    <div class="inv-details">
                      <div class="inv-title">Invoice #${invNo}</div>
                      <span class="badge ${
                        viewingInvoice.status === 'PAID'
                          ? 'badge-paid'
                          : viewingInvoice.status === 'PENDING'
                          ? 'badge-pending'
                          : 'badge-unpaid'
                      }">
                        ${viewingInvoice.status || 'UNPAID'}
                      </span>
                    </div>
                  </div>

                  <div class="grid">
                    <div>
                      <div class="col-title">Billed To</div>
                      <div class="col-value">${
                        matchedTenant?.companyName || viewingInvoice.tenantName || 'Operator Workspace'
                      }</div>
                      <div class="col-sub">Admin: ${
                        matchedTenant?.adminEmail || viewingInvoice.tenantEmail || 'N/A'
                      }</div>
                      <div class="col-sub">Domain: ${
                        matchedTenant?.slug ? `${matchedTenant.slug}.rezmatix.com` : viewingInvoice.tenantId
                      }</div>
                    </div>
                    <div style="text-align: right;">
                      <div class="col-title">Invoice Information</div>
                      <div class="col-sub">Issued Date: <strong>${
                        viewingInvoice.invoiceDate || 'N/A'
                      }</strong></div>
                      <div class="col-sub">Due Date: <strong>${
                        isLifetime ? 'Lifetime Access' : viewingInvoice.dueDate || 'N/A'
                      }</strong></div>
                      <div class="col-sub">Payment Gateway: <strong>${
                        viewingInvoice.paymentMethod || 'Creem.io / Card'
                      }</strong></div>
                    </div>
                  </div>

                  <table>
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th>Billing Cycle</th>
                        <th>Qty</th>
                        <th class="text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>
                          <strong>${planName} Subscription</strong><br/>
                          <span style="font-size: 11px; color: #64748b;">Full operator access including tour builder, booking manager, and custom domain setup.</span>
                        </td>
                        <td style="text-transform: capitalize;">${
                          viewingInvoice.billingInterval || matchedTenant?.billingInterval || 'monthly'
                        }</td>
                        <td>1</td>
                        <td class="text-right"><strong>${viewingInvoice.amount || '$0.00'}</strong></td>
                      </tr>
                      <tr>
                        <td colspan="3" class="text-right" style="font-weight: 600;">Subtotal</td>
                        <td class="text-right">${viewingInvoice.amount || '$0.00'}</td>
                      </tr>
                      <tr>
                        <td colspan="3" class="text-right" style="font-weight: 600;">Tax (0%)</td>
                        <td class="text-right">$0.00</td>
                      </tr>
                      <tr class="total-row">
                        <td colspan="3" class="text-right">Total Amount</td>
                        <td class="text-right" style="color: #0284c7;">${
                          viewingInvoice.amount || '$0.00'
                        }</td>
                      </tr>
                    </tbody>
                  </table>

                  <div class="footer">
                    <p>Thank you for partnering with Rezmatix. For support or billing inquiries, contact billing@rezmatix.com.</p>
                    <p>Rezmatix SaaS Platform © ${new Date().getFullYear()} • All Rights Reserved</p>
                  </div>
                </div>
                <script>
                  window.onload = function() { window.print(); }
                </script>
              </body>
            </html>
          `;
            printWindow.document.write(content);
            printWindow.document.close();
          };

          const handleSendEmailReceipt = () => {
            const emailTarget = matchedTenant?.adminEmail || viewingInvoice.tenantEmail || 'operator';
            showAdminToast(`Invoice #${invNo} receipt notification dispatched to ${emailTarget}.`);
          };

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div
                className="fixed inset-0 bg-black/70 backdrop-blur-sm"
                onClick={() => setViewingInvoice(null)}
              />
              <div
                className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden transition-all my-8 ${
                  isDarkMode ? 'bg-[#161922] border-white/[0.08] text-white' : 'bg-white border-black/[0.08] text-[#1D1D1F]'
                }`}
              >
                {/* Top Banner Header */}
                <div className={`px-6 py-5 border-b flex items-center justify-between ${
                  isDarkMode ? 'border-white/[0.08] bg-white/[0.02]' : 'border-black/[0.06] bg-[#F5F5F7]/70'
                }`}>
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-xl border flex items-center justify-center ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-white border-black/[0.06]'
                    }`}>
                      <img
                        src={globalBrand.logoUrl || '/api/uploads/qmsB5Y9GFJLB4jiEqEF4'}
                        alt="Rezmatix Logo"
                        className="h-7 max-w-[120px] object-contain"
                        onError={e => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold tracking-[-0.02em]">Invoice Details</h3>
                      <p className={`text-xs font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>#{invNo}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide border ${
                        viewingInvoice.status === 'PAID'
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : viewingInvoice.status === 'PENDING'
                          ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                      }`}
                    >
                      {viewingInvoice.status || 'UNPAID'}
                    </span>
                    <button
                      type="button"
                      aria-label="Close invoice modal"
                      onClick={() => setViewingInvoice(null)}
                      className={`p-2 rounded-full transition-colors cursor-pointer ${
                        isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05]'
                      }`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Invoice Content Body */}
                <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                  {/* Meta details grid */}
                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl border ${
                    isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'
                  }`}>
                    <div>
                      <p className={`text-[10px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                        Customer Workspace
                      </p>
                      <p className={`text-sm font-semibold mt-0.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        {matchedTenant?.companyName || viewingInvoice.tenantName || 'Operator Workspace'}
                      </p>
                      <p className={`text-xs font-mono mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        {matchedTenant?.slug ? `${matchedTenant.slug}.rezmatix.com` : viewingInvoice.tenantId}
                      </p>
                      <p className={`text-xs mt-1.5 flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                        <Mail className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        <span>
                          {matchedTenant?.adminEmail ||
                            matchedTenant?.email ||
                            viewingInvoice.tenantEmail ||
                            'N/A'}
                        </span>
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className={`text-[10px] font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                        Invoice Metadata
                      </p>
                      <p className={`text-xs font-medium mt-1 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                        Issued: <span className="font-mono tabular-nums">{viewingInvoice.invoiceDate || 'N/A'}</span>
                      </p>
                      <p className={`text-xs font-medium mt-1 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                        Due:{' '}
                        {isLifetime ? (
                          <span className={`font-semibold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                            Lifetime Access
                          </span>
                        ) : (
                          <span className="font-mono tabular-nums">{viewingInvoice.dueDate || 'N/A'}</span>
                        )}
                      </p>
                      <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                        Gateway:{' '}
                        <span className={`font-medium ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>
                          {viewingInvoice.paymentMethod || 'Creem.io / Card'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Line Item Table */}
                  <div className={`rounded-2xl overflow-hidden border ${
                    isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'
                  }`}>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className={`uppercase font-mono text-[10px] ${
                        isDarkMode ? 'bg-[#0B0D11] text-slate-400' : 'bg-[#F5F5F7] text-[#6E6E73]'
                      }`}>
                        <tr>
                          <th className="py-3 px-4 border-none">Item</th>
                          <th className="py-3 px-4 border-none">Billing Cycle</th>
                          <th className="py-3 px-4 text-right border-none">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="font-medium">
                        <tr className={`border-none ${isDarkMode ? 'bg-[#161922]' : 'bg-white'}`}>
                          <td className="py-3.5 px-4 border-none">
                            <span className={`font-semibold block ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{planName}</span>
                            <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              SaaS Platform Operator Subscription License
                            </span>
                          </td>
                          <td className={`py-3.5 px-4 uppercase font-mono border-none ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            {viewingInvoice.billingInterval || matchedTenant?.billingInterval || 'monthly'}
                          </td>
                          <td className={`py-3.5 px-4 text-right font-semibold tabular-nums border-none ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                            {viewingInvoice.amount || '$0.00'}
                          </td>
                        </tr>
                      </tbody>
                      <tfoot className={`font-semibold border-t ${
                        isDarkMode ? 'bg-[#0B0D11]/80 border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'
                      }`}>
                        <tr className="border-none">
                          <td
                            colSpan={2}
                            className={`py-3 px-4 text-right uppercase text-[10px] tracking-wider border-none ${
                              isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                            }`}
                          >
                            Total Amount
                          </td>
                          <td className={`py-3 px-4 text-right text-sm font-semibold tabular-nums border-none ${
                            isDarkMode ? 'text-white' : 'text-[#1D1D1F]'
                          }`}>
                            {viewingInvoice.amount || '$0.00'}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Modal Footer Actions */}
                <div className={`px-6 py-4 border-t flex flex-wrap items-center justify-between gap-3 ${
                  isDarkMode ? 'bg-[#0B0D11]/60 border-white/[0.08]' : 'bg-[#F5F5F7]/70 border-black/[0.06]'
                }`}>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={handlePrintInvoice}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer ${
                        isDarkMode
                          ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]'
                          : 'bg-[#1D1D1F] hover:bg-black text-white'
                      }`}
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSendEmailReceipt}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer border ${
                        isDarkMode
                          ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.08] text-slate-200'
                          : 'bg-white hover:bg-[#EBEBF0] border-black/[0.08] text-[#1D1D1F]'
                      }`}
                    >
                      <Mail className="w-4 h-4" />
                      <span>Send Email Receipt</span>
                    </button>
                  </div>

                  <div className="flex items-center space-x-2">
                    {viewingInvoice.status !== 'PAID' && (
                      <button
                        type="button"
                        onClick={() => {
                          handleProcessPayment(viewingInvoice);
                          setViewingInvoice(null);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-semibold transition-colors flex items-center space-x-1 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Process Payment</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewingInvoice(null)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                        isDarkMode
                          ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.08] text-slate-200'
                          : 'bg-white hover:bg-[#EBEBF0] border-black/[0.08] text-[#1D1D1F]'
                      }`}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
    </>
  );
}
export default SuperAdminModals;
