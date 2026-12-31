import React, { useState } from "react";
import { ShieldCheck, UserCheck, Users, Plus, Check, Trash2, Edit2, ShieldAlert } from "lucide-react";
import * as LucideIcons from "lucide-react";
const Icons = LucideIcons;
import { cn } from "../../lib/utils";

interface AccessRolesManagerProps {
  currentUserProfile?: any;
  setActiveMenu?: (menu: string) => void;
}

export const AccessRolesManager: React.FC<AccessRolesManagerProps> = ({ currentUserProfile, setActiveMenu = () => {} }) => {
  return (
            <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in">
                <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
                    <div className="flex items-center gap-3 pb-5 border-b border-slate-200/80">
                      <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Icons.ShieldAlert className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Access control & roles</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Define and review system permissions for each user type.</p>
                      </div>
                    </div>
                    
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                        {[
                            { 
                              role: 'Administrator', 
                              id: 'users-admins',
                              icon: Icons.ShieldCheck,
                              color: 'bg-rose-50 text-rose-700 border-rose-200/70',
                              permissions: [
                                'Full system access & settings',
                                'Manage all users, staff & partners',
                                'Configure payment gateways & tenant',
                                'Financial reporting & revenue analytics',
                                'Fine-tune granular staff permissions'
                              ]
                            },
                            { 
                              role: 'Operations Staff', 
                              id: 'users-staff',
                              icon: Icons.Headset,
                              color: 'bg-slate-100 text-slate-700 border-slate-200',
                              permissions: [
                                'View & change customer bookings',
                                'Assign guides & dispatch drivers',
                                'Check tour prices & seasonal tiers',
                                'Manage car rentals & inquiries',
                                'Handle support & dispute tickets'
                              ]
                            },
                            { 
                              role: 'Supplier / Partner', 
                              id: 'users-suppliers',
                              icon: Icons.Briefcase,
                              color: 'bg-amber-50 text-amber-800 border-amber-200/70',
                              permissions: [
                                'Manage company tours & packages',
                                'View & update booking status',
                                'Manage assigned guides',
                                'Payout & earnings tracking',
                                'Tour review management'
                              ]
                            },
                            { 
                              role: 'Travel Agent', 
                              id: 'users-agents',
                              icon: Icons.Users2,
                              color: 'bg-sky-50 text-sky-800 border-sky-200/70',
                              permissions: [
                                'Special agent discount rates',
                                'Manage client bookings',
                                'Bulk booking capabilities',
                                'Commission-based dashboard',
                                'Advanced booking priority'
                              ]
                            },
                            { 
                              role: 'Customer / Traveler', 
                              id: 'users-customers',
                              icon: Icons.Users,
                              color: 'bg-emerald-50 text-emerald-800 border-emerald-200/70',
                              permissions: [
                                'Book any public tour/package',
                                'View personal booking history',
                                'Leave reviews & ratings',
                                'Manage personal profile',
                                'Favorite tours wishlist'
                              ]
                            }
                        ].map((r) => (
                            <div key={r.id} className="flex flex-col p-5 bg-white rounded-xl border border-slate-200/80 hover:border-slate-300 transition-colors">
                                <div className="flex items-center justify-between mb-4">
                                  <div className={cn("h-9 w-9 rounded-lg flex items-center justify-center border", r.color)}>
                                      <r.icon className="h-4 w-4" />
                                  </div>
                                  <button 
                                    onClick={() => setActiveMenu(r.id)}
                                    className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1 cursor-pointer"
                                  >
                                    Manage users <Icons.ArrowRight className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                
                                <h3 className="text-sm font-semibold text-slate-900 mb-3">{r.role}</h3>
                                <div className="space-y-2 flex-1">
                                  {r.permissions.map((p, pi) => (
                                    <div key={pi} className="flex items-start gap-2 text-xs text-slate-600">
                                      <Icons.CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                      <span>{p}</span>
                                    </div>
                                  ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex items-start gap-3">
                      <Icons.ShieldCheck className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-slate-900 font-semibold">
                          Customizable staff access matrix
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Admins can adjust individual staff privileges in <strong>Users &gt; Staff &gt; Permissions</strong> to restrict or grant access to bookings, guide dispatch, tour pricing, inquiries, and tickets.
                        </p>
                      </div>
                    </div>
                </div>
            </div>
          );
};

export default AccessRolesManager;
