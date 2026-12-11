import React, { useState } from 'react';
import { Check, ClipboardList, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import type { AppRoute } from '../types';

interface RequestManagementPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const RequestManagementPage: React.FC<RequestManagementPageProps> = ({ onNavigate }) => {
  const { profile, isDemoMode } = useAuth();
  const { requests, donations, acceptRequest, rejectOrCancelRequest } = useFoodBridge();
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewTab, setViewTab] = useState<'incoming' | 'outgoing'>(
    profile?.role === 'ngo' ? 'outgoing' : 'incoming'
  );

  const incomingRequests = requests.filter(
    (r) => r.donorId === profile?.userId || isDemoMode
  );
  const outgoingRequests = requests.filter(
    (r) => r.ngoId === profile?.userId || isDemoMode
  );

  const listToShow = viewTab === 'incoming' ? incomingRequests : outgoingRequests;

  const handleAccept = async (reqItem: (typeof requests)[number]) => {
    setBusyId(reqItem.requestId);
    try {
      await acceptRequest(reqItem);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not accept request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectOrCancel = async (
    reqItem: (typeof requests)[number],
    action: 'REJECTED' | 'CANCELLED'
  ) => {
    setBusyId(reqItem.requestId);
    try {
      await rejectOrCancelRequest(reqItem, action);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            Request Management
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Review NGO claims and prevent double-booking with single-winner acceptance locks.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8FAF8] rounded-lg border border-slate-200 shrink-0">
          <button
            onClick={() => setViewTab('incoming')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewTab === 'incoming' ? 'bg-white text-[#166534] shadow-sm' : 'text-slate-600'
            }`}
          >
            Donor Inbox ({incomingRequests.length})
          </button>
          <button
            onClick={() => setViewTab('outgoing')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              viewTab === 'outgoing' ? 'bg-white text-[#166534] shadow-sm' : 'text-slate-600'
            }`}
          >
            NGO Outgoing ({outgoingRequests.length})
          </button>
        </div>
      </div>

      {listToShow.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#1F2937]">
            {viewTab === 'incoming'
              ? 'No incoming NGO requests yet'
              : 'No outgoing donation requests yet'}
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            {viewTab === 'incoming'
              ? 'When an NGO requests one of your listings, it appears here for one-click approval.'
              : 'Browse available surplus listings to submit your first pickup request.'}
          </p>
          <button
            onClick={() => onNavigate(viewTab === 'incoming' ? 'add-donation' : 'donations')}
            className="px-4 py-2 rounded-lg bg-[#166534] text-white text-xs font-semibold"
          >
            {viewTab === 'incoming' ? 'Add Donation' : 'Browse Marketplace'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {listToShow.map((reqItem) => {
            const linkedDonation = donations.find((d) => d.donationId === reqItem.donationId);
            const alreadyReservedOther =
              linkedDonation?.acceptedRequestId &&
              linkedDonation.acceptedRequestId !== reqItem.requestId;

            return (
              <div
                key={reqItem.requestId}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500">
                      {reqItem.isSample ? 'Sample Request' : 'Live Request'} · Pickup{' '}
                      {reqItem.pickupWindow}
                    </span>
                    <StatusBadge status={reqItem.status} />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#1F2937]">
                    {reqItem.foodName}
                  </h3>
                  <div className="text-xs text-slate-600">
                    NGO: <strong className="text-[#1F2937]">{reqItem.ngoName}</strong> · Requested{' '}
                    <span className="font-mono tabular-nums">{reqItem.requestedQuantity}</span>{' '}
                    {linkedDonation?.unit || 'units'}
                  </div>
                  {reqItem.notes && (
                    <div className="text-xs text-slate-500">Note: {reqItem.notes}</div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {viewTab === 'incoming' && reqItem.status === 'PENDING' && !alreadyReservedOther && (
                    <>
                      <button
                        disabled={busyId === reqItem.requestId}
                        onClick={() => handleAccept(reqItem)}
                        className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>Accept & Dispatch Volunteer</span>
                      </button>
                      <button
                        disabled={busyId === reqItem.requestId}
                        onClick={() => handleRejectOrCancel(reqItem, 'REJECTED')}
                        className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  )}

                  {viewTab === 'outgoing' && reqItem.status === 'PENDING' && (
                    <button
                      disabled={busyId === reqItem.requestId}
                      onClick={() => handleRejectOrCancel(reqItem, 'CANCELLED')}
                      className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      Cancel Request
                    </button>
                  )}

                  {reqItem.status === 'ACCEPTED' && (
                    <button
                      onClick={() => onNavigate('tracking')}
                      className="px-3.5 py-2 rounded-lg border border-[#166534] text-[#166534] text-xs font-semibold hover:bg-[#166534]/5"
                    >
                      Track Delivery
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
