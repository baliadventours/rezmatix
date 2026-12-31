import CompanyProfile from './CompanyProfile';
import React from "react";
import { ArrowLeft, Users, Mail, Phone, MapPin, Star, Calendar, DollarSign, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import * as LucideIcons from "lucide-react";
const Icons = LucideIcons;
import { cn, formatPrice } from "../../lib/utils";
import { format } from "date-fns";
import { PartnerListing } from "./PartnerListing";

interface PartnerDetailViewProps {
  selectedPartner: any;
  setSelectedPartner: (p: any) => void;
  activeMenu: string;
  tours: any[];
  bookings: any[];
  users: any[];
  handleDeleteUser: (user: any) => void;
  resetForm: () => void;
  setFormData: any;
  formData: any;
  setActiveMenu: (m: string) => void;
  setTourSupplierFilter: (s: string) => void;
}

export const PartnerDetailView: React.FC<PartnerDetailViewProps> = ({
  selectedPartner,
  setSelectedPartner,
  activeMenu,
  tours,
  bookings,
  users,
  handleDeleteUser,
  resetForm,
  setFormData,
  formData,
  setActiveMenu,
  setTourSupplierFilter,
}) => {
  return (
        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2">
          {selectedPartner ? (
            <div className="space-y-6">
              <button 
                onClick={() => setSelectedPartner(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Icons.ArrowLeft className="h-3.5 w-3.5" /> Back to directory
              </button>

              <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs">
                <div className="flex flex-col md:flex-row md:items-center gap-6 border-b border-slate-200/80 pb-6 mb-6">
                  <img
                    src={selectedPartner.photoURL}
                    alt={selectedPartner.displayName || 'Partner'}
                    className="h-16 w-16 rounded-xl border border-slate-200 object-cover bg-slate-100 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 mb-1">
                       <h3 className="text-xl font-semibold text-slate-900 tracking-tight">{selectedPartner.displayName}</h3>
                       <span className={cn(
                         "px-2 py-0.5 rounded-md text-[11px] font-medium capitalize border",
                         selectedPartner.role === 'supplier'
                           ? "bg-amber-50 text-amber-800 border-amber-200/70"
                           : "bg-sky-50 text-sky-800 border-sky-200/70"
                       )}>
                         {selectedPartner.role}
                       </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Joined {selectedPartner.createdAt?.toDate ? format(selectedPartner.createdAt.toDate(), 'MMMM d, yyyy') : 'Unknown'}
                    </p>
                    <div className="flex flex-wrap gap-2.5 mt-4">
                      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg">
                        <Icons.Mail className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs font-medium text-slate-700">{selectedPartner.email}</span>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg">
                        <Icons.Phone className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs font-medium text-slate-700">{selectedPartner.phoneNumber || 'No WhatsApp'}</span>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-lg">
                        <Icons.Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs font-medium text-slate-700">{selectedPartner.companyName || 'No company name'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <button 
                      onClick={() => setSelectedPartner({...selectedPartner, _isEditing: !(selectedPartner as any)._isEditing} as any)}
                      className={cn(
                        "h-9 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                        (selectedPartner as any)._isEditing
                          ? "bg-slate-900 hover:bg-slate-800 text-white"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {(selectedPartner as any)._isEditing ? 'View stats' : 'Edit company details'}
                    </button>
                  </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-8 space-y-6">
                    {(selectedPartner as any)._isEditing ? (
                       <div className="motion-safe:animate-in motion-safe:fade-in">
                          <CompanyProfile userData={selectedPartner} isAdminEdit={true} />
                       </div>
                    ) : (
                       <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-6">
                           {selectedPartner.role === 'supplier' ? (
                             <div className="space-y-3">
                                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                  <Icons.Map className="h-4 w-4 text-slate-500" /> Owned tours ({tours.filter(t => t.supplierId === selectedPartner.uid).length})
                                </h4>
                                <div className="space-y-2">
                                   {tours.filter(t => t.supplierId === selectedPartner.uid).slice(0, 5).map(tour => (
                                     <div key={tour.id} className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/80 flex items-center justify-between hover:border-slate-300 transition-colors">
                                        <div className="flex items-center gap-3 min-w-0">
                                           <img src={tour.gallery?.[0] || ''} alt={tour.title} className="h-9 w-9 rounded-lg object-cover bg-slate-200 shrink-0" />
                                           <div className="min-w-0">
                                              <p className="text-xs font-semibold text-slate-900 truncate">{tour.title}</p>
                                              <p className="text-[11px] text-slate-500 truncate">{tour.location}</p>
                                           </div>
                                        </div>
                                        <Icons.ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                     </div>
                                   ))}
                                </div>
                             </div>
                           ) : (
                             <div className="space-y-3">
                                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                  <Icons.Briefcase className="h-4 w-4 text-slate-500" /> Agent bookings ({bookings.filter(b => b.userId === selectedPartner.uid).length})
                                </h4>
                                <div className="space-y-2">
                                   {bookings.filter(b => b.userId === selectedPartner.uid).slice(0, 5).map(booking => (
                                     <div key={booking.id} className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/80 flex items-center justify-between hover:border-slate-300 transition-colors">
                                        <div className="min-w-0 pr-2">
                                           <p className="text-xs font-semibold text-slate-900 truncate">{booking.tourTitle}</p>
                                           <p className="text-[11px] text-slate-500 tabular-nums">{booking.date} • {(booking.participants?.adults || 0)} pax</p>
                                        </div>
                                        <span className="text-[11px] font-medium capitalize text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md shrink-0">{booking.status}</span>
                                     </div>
                                   ))}
                                </div>
                             </div>
                           )}

                           <div className="space-y-3">
                              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                <Icons.BarChart3 className="h-4 w-4 text-slate-500" /> Performance metrics
                              </h4>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80">
                                   <p className="text-[11px] font-medium text-slate-500 mb-1">Total value</p>
                                   <p className="text-xl font-semibold text-slate-900 tabular-nums">
                                     {formatPrice(bookings.filter(b => (selectedPartner.role === 'supplier' ? b.supplierId : b.userId) === selectedPartner.uid && b.status === 'confirmed').reduce((acc, b) => acc + b.totalAmount, 0))}
                                   </p>
                                </div>
                                <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80">
                                   <p className="text-[11px] font-medium text-slate-500 mb-1">Share value</p>
                                   <p className="text-xl font-semibold text-slate-900 tabular-nums">
                                     {selectedPartner.role === 'supplier' 
                                       ? formatPrice(bookings.filter(b => b.supplierId === selectedPartner.uid && b.status === 'confirmed').reduce((acc, b) => acc + (b.supplierEarnings || 0), 0))
                                       : formatPrice(bookings.filter(b => b.userId === selectedPartner.uid && b.status === 'confirmed').reduce((acc, b) => acc + (b.agentDiscount || 0), 0))}
                                   </p>
                                </div>
                              </div>
                           </div>
                        </div>

                        <div className="p-5 bg-slate-50/70 rounded-xl border border-slate-200/80 h-fit">
                           <div className="flex items-center gap-2 mb-4 text-slate-900">
                              <Icons.Lock className="h-4 w-4 text-slate-500" />
                              <h5 className="font-semibold text-sm">Financial setup</h5>
                           </div>
                           <div className="space-y-4">
                              <div className="flex items-center justify-between p-3.5 bg-white rounded-lg border border-slate-200/80">
                                 <span className="text-xs font-medium text-slate-500">{selectedPartner.role === 'supplier' ? 'Commission rate' : 'Discount rate'}</span>
                                 <span className="text-base font-semibold text-slate-900 tabular-nums">{selectedPartner.role === 'supplier' ? selectedPartner.commissionRate : selectedPartner.discountRate}%</span>
                              </div>
                              <button 
                                onClick={() => setActiveMenu('users')}
                                className="w-full h-9 bg-white border border-slate-200 rounded-lg text-xs font-medium hover:bg-slate-50 transition-colors text-slate-700 cursor-pointer"
                              >
                                Update financial terms
                              </button>
                           </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-4 space-y-4">
                    <div className="bg-slate-50/70 rounded-xl p-5 border border-slate-200/80">
                      <h4 className="text-sm font-semibold text-slate-900 mb-4">Partner info</h4>
                      <div className="space-y-3">
                        <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                          <p className="text-[11px] font-medium text-slate-500 mb-0.5">Company</p>
                          <p className="text-xs font-semibold text-slate-900">{selectedPartner.companyName || 'N/A'}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                          <p className="text-[11px] font-medium text-slate-500 mb-0.5">Public email</p>
                          <p className="text-xs font-semibold text-slate-900 break-all">{selectedPartner.publicEmail || selectedPartner.email}</p>
                        </div>
                        <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                          <p className="text-[11px] font-medium text-slate-500 mb-0.5">WhatsApp</p>
                          <p className="text-xs font-semibold text-slate-900">{selectedPartner.phoneNumber || 'N/A'}</p>
                        </div>
                      </div>
                      
                      {! (selectedPartner as any)._isEditing && (
                        <button 
                          onClick={() => setSelectedPartner({...selectedPartner, _isEditing: true} as any)}
                          className="w-full mt-4 h-9 bg-white border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          Quick edit profile
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <PartnerListing 
              type={activeMenu === 'suppliers' ? 'supplier' : 'agent'} 
              users={users} 
              onSelect={setSelectedPartner} 
              onDelete={handleDeleteUser}
              resetForm={resetForm}
              setFormData={setFormData}
              formData={formData}
              setActiveMenu={setActiveMenu}
              onViewTours={(u) => {
                setTourSupplierFilter(u.uid);
                setActiveMenu('all-tours');
              }}
              allTours={tours}
            />
          )}
        </div>
  );
};

export default PartnerDetailView;
