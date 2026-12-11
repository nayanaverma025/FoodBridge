import React, { useState } from 'react';
import { Check, MapPin, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { FOOD_CATEGORIES } from '../data/sampleData';
import type { FoodCategory } from '../types';

export const ProfilePage: React.FC = () => {
  const { profile, isDemoMode, saveProfileChanges } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [organisationName, setOrganisationName] = useState(profile?.organisationName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || '');
  const [capacityKg, setCapacityKg] = useState<number>(profile?.capacityKg ?? 100);
  const [availabilityStatus, setAvailabilityStatus] = useState<'available' | 'busy' | 'offline'>(
    profile?.availabilityStatus || 'available'
  );
  const [vehicleType, setVehicleType] = useState(profile?.vehicleType || '');
  const [preferredCategories, setPreferredCategories] = useState<FoodCategory[]>(
    profile?.preferredCategories || ['Prepared Meals']
  );
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);

  const toggleCat = (cat: FoodCategory) => {
    setPreferredCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileChanges({
        fullName,
        organisationName,
        phone,
        address,
        city,
        capacityKg,
        availabilityStatus,
        vehicleType,
        preferredCategories,
        bio,
      });
      showToast('Profile settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            User & Organisation Profile
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Role: <strong className="capitalize">{profile?.role}</strong> ·{' '}
            {isDemoMode ? 'Sample Demo Account' : 'Live Firebase Account'}
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500">{profile?.email}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Organisation / Venue Name
          </label>
          <input
            type="text"
            value={organisationName}
            onChange={(e) => setOrganisationName(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Availability Status
          </label>
          <select
            value={availabilityStatus}
            onChange={(e) => setAvailabilityStatus(e.target.value as 'available' | 'busy' | 'offline')}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white"
          >
            <option value="available">Available / Open</option>
            <option value="busy">Limited Capacity</option>
            <option value="offline">Offline / Closed</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#166534] shrink-0" />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Capacity (kg)
          </label>
          <input
            type="number"
            min={5}
            max={50000}
            value={capacityKg}
            onChange={(e) => setCapacityKg(Number(e.target.value))}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
          />
        </div>

        {profile?.role === 'volunteer' && (
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
            <input
              type="text"
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-2">
          Food Category Preferences
        </label>
        <div className="flex flex-wrap gap-2">
          {FOOD_CATEGORIES.map((cat) => {
            const active = preferredCategories.includes(cat);
            return (
              <button
                type="button"
                key={cat}
                onClick={() => toggleCat(cat)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#166534] text-white border-[#166534]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 text-[#FACC15]" />}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Operational Bio</label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4 text-[#FACC15]" />
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </form>
  );
};
