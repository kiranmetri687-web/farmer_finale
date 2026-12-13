import { useState, useEffect } from 'react';
import { Profile } from '../types';
import { dbService, isSupabaseConfigured } from '../lib/supabase';
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Building,
  Globe,
  Hash,
  CheckCircle,
  AlertCircle,
  Shield,
  Save,
} from 'lucide-react';

interface ProfileModalProps {
  profile: Profile;
  onClose: () => void;
  onProfileUpdated: (updatedProfile: Profile) => void;
}

export function ProfileModal({ profile, onClose, onProfileUpdated }: ProfileModalProps) {
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [email, setEmail] = useState('');
  const [initialEmail, setInitialEmail] = useState('');
  const [village, setVillage] = useState(profile.village || '');
  const [district, setDistrict] = useState(profile.district || '');
  const [stateName, setStateName] = useState(profile.state || '');
  const [pincode, setPincode] = useState(profile.pincode || '');

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [emailNotice, setEmailNotice] = useState('');

  useEffect(() => {
    let active = true;

    const loadLatestDetails = async () => {
      setLoadingInitial(true);
      try {
        const [freshProfile, authEmail] = await Promise.all([
          dbService.getProfile(profile.id),
          dbService.getCurrentAuthEmail(profile.id),
        ]);

        if (!active) return;

        if (freshProfile) {
          setFullName(freshProfile.full_name || '');
          setPhone(freshProfile.phone || '');
          setVillage(freshProfile.village || '');
          setDistrict(freshProfile.district || '');
          setStateName(freshProfile.state || '');
          setPincode(freshProfile.pincode || '');
        }

        if (authEmail) {
          setEmail(authEmail);
          setInitialEmail(authEmail);
        }
      } catch (err) {
        console.error('Error loading profile details:', err);
      } finally {
        if (active) setLoadingInitial(false);
      }
    };

    loadLatestDetails();
    return () => {
      active = false;
    };
  }, [profile.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setEmailNotice('');

    if (!fullName.trim() || !phone.trim() || !village.trim() || !district.trim() || !stateName.trim() || !pincode.trim()) {
      setError('Please fill in all required profile and location fields.');
      return;
    }

    setSaving(true);
    try {
      const { profile: updated, emailChangeNotice } = await dbService.updateProfile(
        profile.id,
        {
          full_name: fullName,
          phone,
          village,
          district,
          state: stateName,
          pincode,
        },
        {
          newEmail: email,
          currentEmail: initialEmail,
        }
      );

      onProfileUpdated(updated);
      setInitialEmail(email.trim());
      setSuccessMsg('Profile details saved successfully!');
      if (emailChangeNotice) {
        setEmailNotice(emailChangeNotice);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update profile details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base leading-tight">My Profile &amp; Details</h3>
              <p className="text-[11px] text-slate-500">View and update your account &amp; location info</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            aria-label="Close profile modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Read-only Role Display */}
          <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-emerald-950 font-medium">
              <Shield className="w-4 h-4 text-emerald-700" />
              <span>Account Role</span>
            </div>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold capitalize bg-emerald-600 text-white">
              {profile.role === 'farmer' ? 'Farmer' : 'Buyer'}
            </span>
          </div>

          {loadingInitial && (
            <div className="text-xs text-slate-500 text-center py-2">Loading latest profile details...</div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {emailNotice && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl flex items-start gap-2">
              <Mail className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{emailNotice}</span>
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Mobile & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address {isSupabaseConfigured ? '' : '(Optional in Demo)'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Village & District */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Village Name *</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Rampur"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District *</label>
              <div className="relative">
                <Building className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Anand"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* State & PIN Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State *</label>
              <div className="relative">
                <Globe className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Gujarat"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PIN Code *</label>
              <div className="relative">
                <Hash className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="388001"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving || loadingInitial}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Changes...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
