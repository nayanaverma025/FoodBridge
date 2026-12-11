import React, { useMemo, useState } from 'react';
import { MapPin, PackagePlus, Search, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { FOOD_CATEGORIES } from '../data/sampleData';
import { calculateDistanceKm } from '../services/matchingEngine';
import { FoodImage } from '../components/FoodImage';
import { StatusBadge } from '../components/StatusBadge';
import type { AppRoute, DonationListing } from '../types';

interface DonationsListPageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectDonation: (donation: DonationListing) => void;
}

export const DonationsListPage: React.FC<DonationsListPageProps> = ({
  onNavigate,
  onSelectDonation,
}) => {
  const { profile } = useAuth();
  const { donations } = useFoodBridge();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'active' | 'all'>('active');
  const [minKg, setMinKg] = useState<number>(0);
  const [maxDistKm, setMaxDistKm] = useState<number>(100);

  const filtered = useMemo(() => {
    return donations
      .map((d) => ({
        donation: d,
        distanceKm: calculateDistanceKm(profile?.lat, profile?.lng, d.lat, d.lng),
      }))
      .filter(({ donation, distanceKm }) => {
        if (statusFilter === 'active' && !['AVAILABLE', 'REQUESTED'].includes(donation.status)) {
          return false;
        }
        if (selectedCategory !== 'All' && donation.category !== selectedCategory) {
          return false;
        }
        if (donation.estimatedKg < minKg) {
          return false;
        }
        if (maxDistKm < 100 && distanceKm !== null && distanceKm > maxDistKm) {
          return false;
        }
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            donation.foodName.toLowerCase().includes(q) ||
            donation.donorName.toLowerCase().includes(q) ||
            donation.pickupAddress.toLowerCase().includes(q) ||
            donation.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      });
  }, [donations, profile?.lat, profile?.lng, statusFilter, selectedCategory, minKg, maxDistKm, search]);

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search surplus food, donor name, tags, or neighborhood..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#F8FAF8] rounded-lg border border-slate-200">
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === 'active'
                    ? 'bg-white text-[#166534] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Available & Requested
              </button>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === 'all'
                    ? 'bg-white text-[#166534] shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                All Listings
              </button>
            </div>

            <button
              onClick={() => onNavigate('add-donation')}
              className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <PackagePlus className="w-4 h-4 text-[#FACC15]" />
              <span>List Food</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Category:</span>
          </div>
          <button
            onClick={() => setSelectedCategory('All')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              selectedCategory === 'All'
                ? 'bg-[#166534] text-white'
                : 'bg-[#F8FAF8] text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            All
          </button>
          {FOOD_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#166534] text-white'
                  : 'bg-[#F8FAF8] text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}

          <div className="ml-auto flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <label className="flex items-center gap-1.5">
              <span>Min kg:</span>
              <input
                type="number"
                min={0}
                max={500}
                value={minKg}
                onChange={(e) => setMinKg(Number(e.target.value) || 0)}
                className="w-16 px-2 py-1 rounded border border-slate-300 font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>Max distance:</span>
              <select
                value={maxDistKm}
                onChange={(e) => setMaxDistKm(Number(e.target.value))}
                className="px-2 py-1 rounded border border-slate-300 bg-white"
              >
                <option value={100}>Any distance</option>
                <option value={3}>Within 3 km</option>
                <option value={8}>Within 8 km</option>
                <option value={20}>Within 20 km</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-base font-semibold text-[#1F2937]">No matching food donations found</p>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing your category or distance filters, or add a new surplus listing.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(({ donation, distanceKm }) => (
            <article
              key={donation.donationId}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-[#10B981] transition-colors"
            >
              <div>
                <FoodImage
                  src={donation.imageUrl}
                  alt={donation.foodName}
                  className="w-full h-44 object-cover"
                  fallbackTitle={donation.foodName}
                />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-slate-500">
                      {donation.isSample ? 'Sample Listing' : 'Live Listing'} · {donation.category}
                    </span>
                    <StatusBadge status={donation.status} />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#1F2937] line-clamp-2">
                    {donation.foodName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">{donation.description}</p>
                  {donation.tags.length > 0 && (
                    <div className="mt-2.5 text-xs text-slate-500 truncate">
                      {donation.tags.join(' · ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-mono font-semibold text-[#1F2937] tabular-nums">
                    {donation.quantity} {donation.unit} ({donation.estimatedKg} kg)
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                    {distanceKm !== null ? `${distanceKm.toFixed(1)} km` : 'Distance N/A'}
                  </span>
                </div>

                <button
                  onClick={() => {
                    onSelectDonation(donation);
                    onNavigate('donation-details');
                  }}
                  className="w-full py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold transition-colors"
                >
                  View Details & Actions
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
