import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Compass, MapPin, Store } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { calculateDistanceKm } from '../services/matchingEngine';
import { StatusBadge } from '../components/StatusBadge';
import type { AppRoute, DonationListing } from '../types';

interface NgoDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectDonation: (donation: DonationListing) => void;
}

export const NgoDashboardPage: React.FC<NgoDashboardPageProps> = ({
  onNavigate,
  onSelectDonation,
}) => {
  const { profile, isDemoMode } = useAuth();
  const { donations, requests, impactRecords } = useFoodBridge();

  const availableDonations = donations.filter((d) =>
    ['AVAILABLE', 'REQUESTED'].includes(d.status)
  );
  const myRequests = requests.filter((r) => r.ngoId === profile?.userId || isDemoMode);
  const acceptedCount = myRequests.filter((r) => r.status === 'ACCEPTED').length;
  const totalRescuedKg = impactRecords.reduce((s, r) => s + r.quantityKg, 0);

  const chartData = impactRecords.map((rec, i) => ({
    label: `Rescue ${i + 1}`,
    kg: rec.quantityKg,
    meals: rec.estimatedMeals,
  }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#166534]">
            NGO & Charity Workspace · {isDemoMode ? 'Sample Mode' : 'Live Database'}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#1F2937] mt-1">
            {profile?.organisationName || profile?.fullName || 'Community NGO'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Discover nearby surplus food, evaluate transparent match scores, and track incoming pickups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('smart-matching')}
            className="px-4 py-2 rounded-lg border border-slate-200 hover:border-[#166534] text-sm font-medium text-[#1F2937] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#166534]" />
            <span>Smart Matching</span>
          </button>
          <button
            onClick={() => onNavigate('donations')}
            className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Store className="w-4 h-4 text-[#FACC15]" />
            <span>Browse Surplus ({availableDonations.length})</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Available Nearby</div>
          <div className="font-mono text-2xl font-bold text-[#166534] mt-1 tabular-nums">
            {availableDonations.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Open for requests</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Submitted Requests</div>
          <div className="font-mono text-2xl font-bold text-[#1F2937] mt-1 tabular-nums">
            {myRequests.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Active & past claims</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Accepted Pickups</div>
          <div className="font-mono text-2xl font-bold text-[#10B981] mt-1 tabular-nums">
            {acceptedCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Confirmed collections</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Community Intake</div>
          <div className="font-mono text-2xl font-bold text-[#1F2937] mt-1 tabular-nums">
            {totalRescuedKg.toFixed(0)} kg
          </div>
          <div className="text-xs text-slate-500 mt-1">
            ~{Math.round(totalRescuedKg * 2)} estimated meals
          </div>
        </div>
      </div>

      {/* Chart & Quick Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-1">
            Food Intake Trend (kg per Completed Rescue)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Meals estimated at 0.5 kg per meal from completed redistribution records
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4B5563' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4B5563' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="kg"
                  name="Quantity (kg)"
                  stroke="#166534"
                  fill="#10B981"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-[#1F2937] mb-3">
              Upcoming Collection Deadlines
            </h3>
            <div className="space-y-3">
              {availableDonations.slice(0, 4).map((d) => {
                const dist = calculateDistanceKm(profile?.lat, profile?.lng, d.lat, d.lng);
                return (
                  <button
                    key={d.donationId}
                    onClick={() => {
                      onSelectDonation(d);
                      onNavigate('donation-details');
                    }}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-[#166534] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1F2937] truncate">
                        {d.foodName}
                      </span>
                      <StatusBadge status={d.status} />
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                      <span>
                        {d.quantity} {d.unit} · {d.donorName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <MapPin className="w-3 h-3 text-[#166534]" />
                        {dist !== null ? `${dist.toFixed(1)} km` : 'Distance N/A'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => onNavigate('live-map')}
            className="mt-4 w-full py-2.5 rounded-lg border border-slate-200 hover:border-[#166534] text-xs font-semibold text-[#1F2937] inline-flex items-center justify-center gap-1.5"
          >
            <span>Explore Donors on Live Map</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
