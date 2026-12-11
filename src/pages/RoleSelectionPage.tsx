import React, { useState } from 'react';
import { Building2, Check, HeartHandshake, MapPin, Truck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { FOOD_CATEGORIES } from '../data/sampleData';
import type { FoodCategory } from '../types';

interface RoleSelectionPageProps {
  onComplete: (role: 'donor' | 'ngo' | 'volunteer') => void;
}

export const RoleSelectionPage: React.FC<RoleSelectionPageProps> = ({ onComplete }) => {
  const { user, completeRoleOnboarding } = useAuth();
  const { showToast } = useToast();

  const [role, setRole] = useState<'donor' | 'ngo' | 'volunteer'>('donor');
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [organisationName, setOrganisationName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('120 Market St, San Francisco, CA');
  const [city, setCity] = useState('San Francisco');
  const [lat, setLat] = useState<number | undefined>(37.7936);
  const [lng, setLng] = useState<number | undefined>(-122.3965);
  const [capacityKg, setCapacityKg] = useState(100);
  const [vehicleType, setVehicleType] = useState('Insulated Van');
  const [preferredCategories, setPreferredCategories] = useState<FoodCategory[]>([
    'Prepared Meals',
    'Bakery & Bread',
  ]);
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleCategory = (cat: FoodCategory) => {
    setPreferredCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported by this browser. Enter coordinates manually.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLng(Number(pos.coords.longitude.toFixed(5)));
        showToast('Location coordinates captured.', 'success');
      },
      () => {
        showToast('Location permission denied. Using manual address and coordinates.', 'info');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('Please enter your full name.', 'error');
      return;
    }
    if ((role === 'donor' || role === 'ngo') && !organisationName.trim()) {
      showToast('Please enter your restaurant or organisation name.', 'error');
      return;
    }
    setSaving(true);
    try {
      await completeRoleOnboarding({
        fullName: fullName.trim(),
        email: user?.email || 'member@foodbridge.org',
        phone: phone.trim(),
        role,
        organisationName: organisationName.trim() || fullName.trim(),
        address: address.trim(),
        city: city.trim(),
        lat,
        lng,
        preferredCategories: preferredCategories.length > 0 ? preferredCategories : ['Prepared Meals'],
        capacityKg: Number(capacityKg) || 50,
        vehicleType: role === 'volunteer' ? vehicleType : undefined,
        bio: bio.trim(),
      });
      showToast('Profile configured! Welcome to FoodBridge.', 'success');
      onComplete(role);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <div className="text-xs font-semibold text-[#166534]">Step 2 of 2 · Role Setup</div>
          <h1 className="font-display text-2xl font-bold text-[#1F2937] mt-1">
            Select your FoodBridge role
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure your operational details so Smart Matching and Live Map routing work accurately.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'donor' as const,
                title: 'Food Donor',
                desc: 'Restaurant, hotel, bakery, or grocer donating surplus food',
                icon: HeartHandshake,
              },
              {
                id: 'ngo' as const,
                title: 'NGO / Charity',
                desc: 'Shelter, pantry, or community kitchen receiving donations',
                icon: Building2,
              },
              {
                id: 'volunteer' as const,
                title: 'Volunteer',
                desc: 'Courier transporting rescued food from donors to NGOs',
                icon: Truck,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const selected = role === opt.id;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setRole(opt.id)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'border-[#166534] bg-[#166534]/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-2 ${selected ? 'text-[#166534]' : 'text-slate-500'}`} />
                  <div className="text-sm font-bold text-[#1F2937]">{opt.title}</div>
                  <div className="text-xs text-slate-600 mt-1">{opt.desc}</div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {role === 'volunteer' ? 'Team / Network Name' : 'Restaurant / Organisation Name *'}
              </label>
              <input
                type="text"
                value={organisationName}
                onChange={(e) => setOrganisationName(e.target.value)}
                placeholder={
                  role === 'donor'
                    ? 'e.g., Harbor Grand Bistro'
                    : role === 'ngo'
                    ? 'e.g., Mission Community Table'
                    : 'e.g., Bay Rescue Couriers'
                }
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (415) 555-0100"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {role === 'ngo'
                  ? 'Daily Intake Capacity (kg)'
                  : role === 'volunteer'
                  ? 'Cargo Capacity (kg)'
                  : 'Typical Daily Surplus (kg)'}
              </label>
              <input
                type="number"
                min={5}
                max={10000}
                value={capacityKg}
                onChange={(e) => setCapacityKg(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  className="px-3 py-2 rounded-lg border border-slate-300 hover:border-[#166534] text-xs font-medium text-[#1F2937] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                  <span>Use GPS</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
              />
            </div>

            {role === 'volunteer' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
                <input
                  type="text"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  placeholder="Insulated Van / SUV / Cargo Bike"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Food Category Focus
            </label>
            <div className="flex flex-wrap gap-2">
              {FOOD_CATEGORIES.map((cat) => {
                const active = preferredCategories.includes(cat);
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#166534] text-white border-[#166534]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Operational Notes / Bio
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Loading dock instructions, cold storage capability, or preferred pickup hours..."
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving Profile...' : 'Complete Setup & Open Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};
