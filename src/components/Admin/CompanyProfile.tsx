import React, { useState, useEffect } from 'react';
import { db, doc, updateDoc, serverTimestamp } from '../../lib/firebase';
import { UserProfile } from '../../types';

interface CompanyProfileProps {
  userData: UserProfile;
  isAdminEdit?: boolean;
  currentUserUid?: string;
  onPartnerUpdated?: (updatedProfile: UserProfile) => void;
}

export function CompanyProfile({
  userData,
  isAdminEdit = false,
  currentUserUid,
  onPartnerUpdated,
}: CompanyProfileProps) {
  const [profile, setProfile] = useState<UserProfile>(userData);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setProfile(userData);
  }, [userData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        companyName: profile.companyName || '',
        publicEmail: profile.publicEmail || '',
        phoneNumber: profile.phoneNumber || '',
        website: profile.website || '',
        instagramUrl: profile.instagramUrl || '',
        facebookUrl: profile.facebookUrl || '',
        twitterUrl: profile.twitterUrl || '',
        tiktokUrl: profile.tiktokUrl || '',
        updatedAt: serverTimestamp(),
      });
      alert('Success: Profile updated!');
      if (isAdminEdit && !profile.uid.includes(currentUserUid || '')) {
        onPartnerUpdated?.({ ...profile });
      }
    } catch (err) {
      console.error(err);
      alert('Error: Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Profile Information</h2>
        <p className="text-xs text-slate-500 mt-1">Public brand details and direct contact channels.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Display name</label>
              <div className="h-9 px-3 bg-slate-50 rounded-lg text-xs font-medium text-slate-500 border border-slate-200/80 flex items-center">
                {profile.displayName}
              </div>
              <p className="text-[11px] text-slate-400">Primary name is managed by system</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Email address</label>
              <div className="h-9 px-3 bg-slate-50 rounded-lg text-xs font-medium text-slate-500 border border-slate-200/80 flex items-center">
                {profile.email}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Company / brand name</label>
              <input
                type="text"
                value={profile.companyName || ''}
                onChange={e => setProfile({ ...profile, companyName: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="Official brand name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Public / support email</label>
              <input
                type="email"
                value={profile.publicEmail || ''}
                onChange={e => setProfile({ ...profile, publicEmail: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="contact@yourcompany.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">WhatsApp / contact phone</label>
              <input
                type="text"
                value={profile.phoneNumber || ''}
                onChange={e => setProfile({ ...profile, phoneNumber: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="+62 8..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Official website</label>
              <input
                type="url"
                value={profile.website || ''}
                onChange={e => setProfile({ ...profile, website: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="https://www.yourwebsite.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Instagram</label>
              <input
                type="text"
                value={profile.instagramUrl || ''}
                onChange={e => setProfile({ ...profile, instagramUrl: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="@handle"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Facebook</label>
              <input
                type="url"
                value={profile.facebookUrl || ''}
                onChange={e => setProfile({ ...profile, facebookUrl: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="https://facebook.com/..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">TikTok</label>
              <input
                type="text"
                value={profile.tiktokUrl || ''}
                onChange={e => setProfile({ ...profile, tiktokUrl: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                placeholder="@handle"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving changes...' : 'Update profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
export default CompanyProfile;
