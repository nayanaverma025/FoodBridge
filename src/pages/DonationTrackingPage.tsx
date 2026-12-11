import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Route } from 'lucide-react';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import type { AppRoute, DonationListing, DonationStatus } from '../types';

interface DonationTrackingPageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectDonation: (donation: DonationListing) => void;
}

const TRACK_STAGES: DonationStatus[] = [
  'AVAILABLE',
  'REQUESTED',
  'ACCEPTED',
  'PICKUP SCHEDULED',
  'COLLECTED',
  'DELIVERED',
  'COMPLETED',
];

export const DonationTrackingPage: React.FC<DonationTrackingPageProps> = ({
  onNavigate,
  onSelectDonation,
}) => {
  const { donations, volunteerTasks, claimAndAdvanceTask } = useFoodBridge();
  const { showToast } = useToast();
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleDonations = donations.filter((d) =>
    filterStatus === 'ALL' ? true : d.status === filterStatus
  );

  const handleQuickAdvance = async (donation: DonationListing) => {
    const task = volunteerTasks.find((t) => t.donationId === donation.donationId);
    if (!task) {
      showToast('Volunteer task is created once a donor accepts an NGO request.', 'info');
      return;
    }
    const nextMap: Partial<Record<DonationStatus, 'PICKUP SCHEDULED' | 'COLLECTED' | 'DELIVERED' | 'COMPLETED'>> = {
      ACCEPTED: 'PICKUP SCHEDULED',
      'PICKUP SCHEDULED': 'COLLECTED',
      COLLECTED: 'DELIVERED',
      DELIVERED: 'COMPLETED',
    };
    const nextStatus = nextMap[donation.status];
    if (!nextStatus) return;

    setBusyId(donation.donationId);
    try {
      await claimAndAdvanceTask(task, nextStatus);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F2937]">
              Donation Lifecycle Tracking
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Follow every surplus batch from listing through collection, NGO handoff, and verified impact.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', ...TRACK_STAGES, 'CANCELLED', 'EXPIRED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filterStatus === st
                    ? 'bg-[#166534] text-white'
                    : 'bg-[#F8FAF8] text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {visibleDonations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Route className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#1F2937]">No donations in this status</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleDonations.map((don) => {
            const idx = TRACK_STAGES.indexOf(don.status);
            const canAdvance = ['ACCEPTED', 'PICKUP SCHEDULED', 'COLLECTED', 'DELIVERED'].includes(
              don.status
            );

            return (
              <div
                key={don.donationId}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      {don.isSample ? 'Sample Record' : 'Live Record'} · {don.donorName}
                      {don.acceptedNgoName ? ` → ${don.acceptedNgoName}` : ''}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#1F2937] mt-0.5">
                      {don.foodName}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusBadge status={don.status} />
                    {canAdvance && (
                      <button
                        disabled={busyId === don.donationId}
                        onClick={() => handleQuickAdvance(don)}
                        className="px-3 py-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>Advance Stage</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        onSelectDonation(don);
                        onNavigate('donation-details');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#1F2937] hover:border-[#166534] inline-flex items-center gap-1"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
                  {TRACK_STAGES.map((stage, sIdx) => {
                    const done = idx >= sIdx;
                    return (
                      <div
                        key={stage}
                        className={`px-2 py-1.5 rounded text-[11px] font-medium text-center border ${
                          done
                            ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#166534]'
                            : 'bg-[#F8FAF8] border-slate-200 text-slate-400'
                        }`}
                      >
                        {stage}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
