import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Send,
  ShieldCheck,
  Thermometer,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { calculateDistanceKm } from '../services/matchingEngine';
import { FoodImage } from '../components/FoodImage';
import { StatusBadge } from '../components/StatusBadge';
import { LeafletMapView } from '../components/LeafletMapView';
import type { AppRoute, DonationListing, DonationStatus } from '../types';

interface DonationDetailsPageProps {
  donation: DonationListing | null;
  onNavigate: (route: AppRoute) => void;
  onOpenSmartMatch: (donation: DonationListing) => void;
}

const LIFECYCLE_STEPS: DonationStatus[] = [
  'AVAILABLE',
  'REQUESTED',
  'ACCEPTED',
  'PICKUP SCHEDULED',
  'COLLECTED',
  'DELIVERED',
  'COMPLETED',
];

export const DonationDetailsPage: React.FC<DonationDetailsPageProps> = ({
  donation,
  onNavigate,
  onOpenSmartMatch,
}) => {
  const { profile } = useAuth();
  const { donations, requests, requestDonation, cancelDonation } = useFoodBridge();
  const { showToast } = useToast();

  const liveDonation =
    donations.find((d) => d.donationId === donation?.donationId) || donation;

  const [requestedQuantity, setRequestedQuantity] = useState<number>(
    liveDonation?.quantity || 10
  );
  const [pickupWindow, setPickupWindow] = useState('Today, within 2 hours');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (liveDonation) {
      setRequestedQuantity(liveDonation.quantity);
    }
  }, [liveDonation?.donationId, liveDonation?.quantity]);

  if (!liveDonation) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p className="text-base font-semibold text-[#1F2937]">Select a donation to view details</p>
        <button
          onClick={() => onNavigate('donations')}
          className="mt-4 px-4 py-2 rounded-lg bg-[#166534] text-white text-xs font-semibold"
        >
          Browse Food Marketplace
        </button>
      </div>
    );
  }

  const isReserved = Boolean(liveDonation.acceptedNgoId);
  const canRequest = ['AVAILABLE', 'REQUESTED'].includes(liveDonation.status) && !isReserved;
  const alreadyRequestedByMe = requests.some(
    (r) =>
      r.donationId === liveDonation.donationId &&
      r.ngoId === profile?.userId &&
      r.status !== 'CANCELLED' &&
      r.status !== 'REJECTED'
  );
  const isOwner = liveDonation.donorId === profile?.userId;
  const distKm = calculateDistanceKm(
    profile?.lat,
    profile?.lng,
    liveDonation.lat,
    liveDonation.lng
  );
  const currentStepIdx = LIFECYCLE_STEPS.indexOf(liveDonation.status);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await requestDonation({
        donation: liveDonation,
        requestedQuantity: Math.min(liveDonation.quantity, Math.max(1, requestedQuantity)),
        pickupWindow,
        notes,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to request donation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => onNavigate('donations')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#166534]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <button
          onClick={() => onOpenSmartMatch(liveDonation)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-[#166534] text-xs font-semibold text-[#1F2937]"
        >
          <Compass className="w-4 h-4 text-[#166534]" />
          <span>Run Smart Matching for This Donation</span>
        </button>
      </div>

      {/* Main Details Card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 min-h-[260px]">
          <FoodImage
            src={liveDonation.imageUrl}
            alt={liveDonation.foodName}
            className="w-full h-full object-cover"
            fallbackTitle={liveDonation.foodName}
          />
        </div>

        <div className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs text-slate-500">
                {liveDonation.isSample ? 'Sample Listing' : 'Live Database Listing'} ·{' '}
                {liveDonation.category} · ID {liveDonation.donationId}
              </span>
              <StatusBadge status={liveDonation.status} />
            </div>

            <h2 className="font-display text-2xl font-bold text-[#1F2937]">
              {liveDonation.foodName}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {liveDonation.description}
            </p>

            {liveDonation.tags.length > 0 && (
              <div className="mt-3 text-xs text-slate-500">
                Tags: {liveDonation.tags.join(' · ')}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
              <div>
                <div className="text-slate-500">Quantity</div>
                <div className="font-mono font-bold text-sm text-[#1F2937] mt-0.5 tabular-nums">
                  {liveDonation.quantity} {liveDonation.unit} ({liveDonation.estimatedKg} kg)
                </div>
              </div>

              <div>
                <div className="text-slate-500">Prepared</div>
                <div className="font-mono font-semibold text-[#1F2937] mt-0.5 tabular-nums">
                  {new Date(liveDonation.preparedAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>

              <div>
                <div className="text-slate-500">Pickup Deadline</div>
                <div className="font-mono font-semibold text-amber-800 mt-0.5 tabular-nums flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(liveDonation.pickupDeadline).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#166534]">
              <ShieldCheck className="w-4 h-4" />
              <span>Donor Safety & Storage Verification Confirmed</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Thermometer className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{liveDonation.storageCondition}</span>
            </div>
            {liveDonation.handlingNotes && (
              <div className="text-slate-600 pl-5">Note: {liveDonation.handlingNotes}</div>
            )}
          </div>
        </div>
      </div>

      {/* 7-Stage Lifecycle Progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-sm font-bold text-[#1F2937]">
            Donation Status Lifecycle
          </h3>
          {liveDonation.acceptedNgoName && (
            <span className="text-xs font-medium text-[#166534]">
              Reserved by: {liveDonation.acceptedNgoName}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {LIFECYCLE_STEPS.map((step, idx) => {
            const reached = currentStepIdx >= idx;
            return (
              <div
                key={step}
                className={`p-2.5 rounded-lg border text-center ${
                  reached
                    ? 'bg-[#166534] text-white border-[#166534]'
                    : 'bg-[#F8FAF8] text-slate-500 border-slate-200'
                }`}
              >
                <div className="font-mono text-[10px] opacity-80">0{idx + 1}</div>
                <div className="text-[11px] font-semibold mt-0.5 leading-tight">{step}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Request Action + Pickup Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-1">
            NGO Collection Request
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Single-NGO lock: once a donor accepts one request, competing claims are automatically closed.
          </p>

          {isReserved ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#166534] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Reserved:</strong> Accepted for{' '}
                <strong>{liveDonation.acceptedNgoName}</strong>. Follow progress in Donation Tracking.
              </div>
            </div>
          ) : isOwner ? (
            <div className="p-4 rounded-xl bg-[#F8FAF8] border border-slate-200 text-xs text-slate-700 space-y-2">
              <p>
                <strong>You published this listing.</strong> Review incoming NGO collection requests
                or run Smart Matching to invite nearby partner charities.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('requests')}
                className="px-3.5 py-2 rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532d]"
              >
                Manage Incoming Requests
              </button>
            </div>
          ) : alreadyRequestedByMe ? (
            <div className="p-4 rounded-xl bg-[#FACC15]/20 border border-[#FACC15]/50 text-xs text-[#1F2937]">
              Your organisation already has a pending request for this donation. View status in
              Requests.
            </div>
          ) : !canRequest ? (
            <div className="p-4 rounded-xl bg-slate-100 text-xs text-slate-600">
              This donation is currently {liveDonation.status} and is no longer accepting requests.
            </div>
          ) : (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Requested Quantity ({liveDonation.unit})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={liveDonation.quantity}
                    value={requestedQuantity}
                    onChange={(e) => setRequestedQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pickup Window
                  </label>
                  <input
                    type="text"
                    required
                    value={pickupWindow}
                    onChange={(e) => setPickupWindow(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Distribution / Transport Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Specify thermal bags, volunteer vehicle, or direct shelter serving plan..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4 text-[#FACC15]" />
                <span>{submitting ? 'Submitting Request...' : 'Request Food Donation'}</span>
              </button>
            </form>
          )}

          {isOwner && ['AVAILABLE', 'REQUESTED'].includes(liveDonation.status) && (
            <button
              onClick={() => cancelDonation(liveDonation.donationId)}
              className="mt-4 w-full py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
            >
              Cancel My Donation Listing
            </button>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#1F2937]">Pickup Location</h3>
              <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                <span>{liveDonation.pickupAddress}</span>
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              {distKm !== null ? `${distKm.toFixed(1)} km from you` : 'Distance N/A'}
            </span>
          </div>

          {typeof liveDonation.lat === 'number' && typeof liveDonation.lng === 'number' ? (
            <LeafletMapView
              center={[liveDonation.lat, liveDonation.lng]}
              zoom={14}
              heightClass="h-56"
              markers={[
                {
                  id: liveDonation.donationId,
                  lat: liveDonation.lat,
                  lng: liveDonation.lng,
                  type: 'donor',
                  title: liveDonation.donorName,
                  subtitle: liveDonation.pickupAddress,
                  meta: `${liveDonation.quantity} ${liveDonation.unit}`,
                },
              ]}
            />
          ) : (
            <div className="h-56 rounded-xl bg-[#F8FAF8] border border-slate-200 flex items-center justify-center text-xs text-slate-500">
              Map coordinates unavailable for this listing.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
