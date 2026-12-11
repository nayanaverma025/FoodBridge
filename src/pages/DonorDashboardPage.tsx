import React from 'react';
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ClipboardCheck, Compass, PackagePlus, Utensils } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { StatusBadge } from '../components/StatusBadge';
import type { AppRoute, DonationListing } from '../types';

interface DonorDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectDonation: (donation: DonationListing) => void;
}

export const DonorDashboardPage: React.FC<DonorDashboardPageProps> = ({
  onNavigate,
  onSelectDonation,
}) => {
  const { profile, isDemoMode } = useAuth();
  const { donations, requests, impactRecords, notifications } = useFoodBridge();

  const myDonations = donations.filter(
    (d) => d.donorId === profile?.userId || isDemoMode
  );
  const activeCount = myDonations.filter((d) =>
    ['AVAILABLE', 'REQUESTED', 'ACCEPTED', 'PICKUP SCHEDULED', 'COLLECTED', 'DELIVERED'].includes(d.status)
  ).length;
  const completedCount = myDonations.filter((d) => d.status === 'COMPLETED').length;
  const pendingRequests = requests.filter(
    (r) => (r.donorId === profile?.userId || isDemoMode) && r.status === 'PENDING'
  );
  const totalKgRedistributed = impactRecords.reduce((sum, r) => sum + r.quantityKg, 0);

  const categoryTotals = Object.entries(
    myDonations.reduce<Record<string, number>>((acc, d) => {
      acc[d.category] = (acc[d.category] || 0) + d.estimatedKg;
      return acc;
    }, {})
  ).map(([category, kg]) => ({ category, kg: Number(kg.toFixed(1)) }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#166534]">
            Food Donor Workspace · {isDemoMode ? 'Sample Mode' : 'Live Database'}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#1F2937] mt-1">
            {profile?.organisationName || profile?.fullName || 'Food Donor'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Publish surplus food with AI recognition, approve NGO requests, and track collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('requests')}
            className="px-4 py-2 rounded-lg border border-slate-200 hover:border-[#166534] text-sm font-medium text-[#1F2937] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <ClipboardCheck className="w-4 h-4 text-[#166534]" />
            <span>Requests ({pendingRequests.length})</span>
          </button>
          <button
            onClick={() => onNavigate('add-donation')}
            className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <PackagePlus className="w-4 h-4 text-[#FACC15]" />
            <span>Add New Donation</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Total Listings</div>
          <div className="font-mono text-2xl font-bold text-[#1F2937] mt-1 tabular-nums">
            {myDonations.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Across all statuses</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Active Surplus</div>
          <div className="font-mono text-2xl font-bold text-[#166534] mt-1 tabular-nums">
            {activeCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Available or in transit</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Pending NGO Requests</div>
          <div className="font-mono text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {pendingRequests.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Awaiting donor approval</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500 font-medium">Food Redistributed</div>
          <div className="font-mono text-2xl font-bold text-[#10B981] mt-1 tabular-nums">
            {totalKgRedistributed.toFixed(1)} kg
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {completedCount} completed rescues
          </div>
        </div>
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#1F2937]">
                Listed Surplus Volume by Category (kg)
              </h3>
              <p className="text-xs text-slate-500">
                Includes live listings and clearly marked sample baseline items
              </p>
            </div>
            <button
              onClick={() => onNavigate('smart-matching')}
              className="text-xs font-semibold text-[#166534] hover:underline inline-flex items-center gap-1"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Smart Match NGOs</span>
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryTotals} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#4B5563' }} />
                <YAxis tick={{ fontSize: 11, fill: '#4B5563' }} />
                <Tooltip />
                <Bar dataKey="kg" name="Estimated kg" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-[#1F2937] mb-3">
              Recent Activity & Alerts
            </h3>
            <div className="divide-y divide-slate-100">
              {notifications.slice(0, 4).map((n) => (
                <div key={n.notificationId} className="py-2.5">
                  <div className="text-xs font-semibold text-[#1F2937]">{n.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                </div>
              ))}
              {notifications.length === 0 && (
                <p className="text-xs text-slate-500 py-4">No recent alerts yet.</p>
              )}
            </div>
          </div>

          <button
            onClick={() => onNavigate('tracking')}
            className="mt-4 w-full py-2.5 rounded-lg border border-slate-200 hover:border-[#166534] text-xs font-semibold text-[#1F2937] inline-flex items-center justify-center gap-1.5"
          >
            <span>Open Full Lifecycle Tracker</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Active Listings Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#1F2937]">
            Your Surplus Food Donations
          </h3>
          <button
            onClick={() => onNavigate('donations')}
            className="text-xs font-semibold text-[#166534] hover:underline"
          >
            View Marketplace
          </button>
        </div>

        {myDonations.length === 0 ? (
          <div className="p-8 text-center">
            <Utensils className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No donations listed yet</p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Upload a photo of surplus food to auto-fill details with Gemini AI.
            </p>
            <button
              onClick={() => onNavigate('add-donation')}
              className="px-4 py-2 rounded-lg bg-[#166534] text-white text-xs font-semibold"
            >
              Create First Donation
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAF8] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Food Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned NGO</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {myDonations.map((d) => (
                  <tr key={d.donationId} className="hover:bg-[#F8FAF8] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1F2937]">{d.foodName}</div>
                      <div className="text-xs text-slate-500">
                        {d.isSample ? 'Sample Record' : 'Live Record'} · Deadline{' '}
                        {new Date(d.pickupDeadline).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{d.category}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {d.quantity} {d.unit} ({d.estimatedKg} kg)
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {d.acceptedNgoName || 'Unassigned'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          onSelectDonation(d);
                          onNavigate('donation-details');
                        }}
                        className="text-xs font-semibold text-[#166534] hover:underline whitespace-nowrap"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
