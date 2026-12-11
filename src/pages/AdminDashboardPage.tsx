import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { checkApiHealth } from '../services/apiService';
import { listAllUsersAdmin } from '../services/firestoreService';
import { StatusBadge } from '../components/StatusBadge';
import type { UserProfile } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const { isDemoMode, user } = useAuth();
  const { donations, organisations, requests, cancelDonation, resetDemoSandbox } = useFoodBridge();

  const [health, setHealth] = useState<{
    status: string;
    geminiConfigured: boolean;
    firebaseConfigured: boolean;
  } | null>(null);
  const [liveUsers, setLiveUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    checkApiHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
    if (user && !isDemoMode) {
      listAllUsersAdmin()
        .then(setLiveUsers)
        .catch(() => setLiveUsers([]));
    }
  }, [user, isDemoMode]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#166534] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Platform Administration Console</span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] mt-1">
            FoodBridge Oversight & Operations
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Inspect active donations, verified partner directories, and integration readiness.
          </p>
        </div>

        <button
          onClick={resetDemoSandbox}
          className="px-4 py-2 rounded-lg border border-slate-200 hover:border-[#166534] text-xs font-semibold text-[#1F2937] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#166534]" />
          <span>Reset Sample Demo Dataset</span>
        </button>
      </div>

      {/* Platform Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Total Donations</div>
          <div className="font-mono text-2xl font-bold text-[#1F2937] mt-1 tabular-nums">
            {donations.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Registered Organisations</div>
          <div className="font-mono text-2xl font-bold text-[#166534] mt-1 tabular-nums">
            {organisations.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Donation Requests</div>
          <div className="font-mono text-2xl font-bold text-[#1F2937] mt-1 tabular-nums">
            {requests.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="text-xs text-slate-500">Backend Integrations</div>
          <div className="text-xs font-semibold text-[#1F2937] mt-2 space-y-1">
            <div>Gemini API: {health?.geminiConfigured ? 'Configured' : 'Unavailable'}</div>
            <div>Firestore: {health?.firebaseConfigured ? 'Configured' : 'Unavailable'}</div>
          </div>
        </div>
      </div>

      {/* Donations Moderation Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-[#1F2937]">
            All Donation Listings ({donations.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAF8] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Food Item</th>
                <th className="py-3 px-4">Donor</th>
                <th className="py-3 px-4">Origin</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {donations.map((d) => (
                <tr key={d.donationId}>
                  <td className="py-3 px-4 font-semibold text-[#1F2937]">{d.foodName}</td>
                  <td className="py-3 px-4 text-slate-600">{d.donorName}</td>
                  <td className="py-3 px-4 text-slate-500">{d.isSample ? 'Sample' : 'Live DB'}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    {!['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(d.status) && (
                      <button
                        onClick={() => cancelDonation(d.donationId)}
                        className="text-red-700 hover:underline font-semibold"
                      >
                        Cancel Listing
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Organisations Directory */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-bold text-[#1F2937]">
            Partner Organisations ({organisations.length})
            {liveUsers.length > 0 ? ` · ${liveUsers.length} Live Accounts` : ''}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAF8] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4 text-right">Capacity</th>
                <th className="py-3 px-4">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {organisations.map((org) => (
                <tr key={org.orgId}>
                  <td className="py-3 px-4 font-semibold text-[#1F2937]">
                    {org.name} {org.isSample ? '(Sample)' : ''}
                  </td>
                  <td className="py-3 px-4 uppercase text-slate-600">{org.orgType}</td>
                  <td className="py-3 px-4 text-slate-600">{org.city}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{org.capacityKg} kg</td>
                  <td className="py-3 px-4 capitalize text-slate-700">{org.availability}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
