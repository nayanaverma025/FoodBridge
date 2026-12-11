import React, { useMemo, useState } from 'react';
import { Compass, Loader2, MapPin, Send, Sparkles } from 'lucide-react';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { computeSmartMatches } from '../services/matchingEngine';
import { explainMatchRationale } from '../services/apiService';
import { StatusBadge } from '../components/StatusBadge';
import type { DonationListing, MatchRecommendation } from '../types';

interface SmartMatchingPageProps {
  initialDonation: DonationListing | null;
}

export const SmartMatchingPage: React.FC<SmartMatchingPageProps> = ({ initialDonation }) => {
  const { donations, organisations, requestDonation } = useFoodBridge();
  const { showToast } = useToast();

  const candidateDonations = useMemo(
    () => donations.filter((d) => ['AVAILABLE', 'REQUESTED'].includes(d.status)),
    [donations]
  );

  const [selectedDonationId, setSelectedDonationId] = useState<string>(
    initialDonation?.donationId || candidateDonations[0]?.donationId || donations[0]?.donationId || ''
  );
  const [sortBy, setSortBy] = useState<'score' | 'distance' | 'urgency'>('score');
  const [aiRationales, setAiRationales] = useState<Record<string, string>>({});
  const [explainingOrgId, setExplainingOrgId] = useState<string | null>(null);
  const [requestingOrgId, setRequestingOrgId] = useState<string | null>(null);

  const selectedDonation =
    donations.find((d) => d.donationId === selectedDonationId) ||
    candidateDonations[0] ||
    donations[0] ||
    null;

  const recommendations = useMemo(() => {
    if (!selectedDonation) return [];
    return computeSmartMatches(selectedDonation, organisations, sortBy);
  }, [selectedDonation, organisations, sortBy]);

  const handleExplainAi = async (rec: MatchRecommendation) => {
    if (!selectedDonation) return;
    setExplainingOrgId(rec.ngo.orgId);
    try {
      const { explanation } = await explainMatchRationale({
        foodName: selectedDonation.foodName,
        category: selectedDonation.category,
        quantityLabel: `${selectedDonation.quantity} ${selectedDonation.unit} (${selectedDonation.estimatedKg} kg)`,
        ngoName: rec.ngo.name,
        totalScore: rec.totalScore,
        distanceKm: rec.distanceKm,
        breakdown: rec.breakdown,
      });
      setAiRationales((prev) => ({ ...prev, [rec.ngo.orgId]: explanation }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to explain match.', 'error');
    } finally {
      setExplainingOrgId(null);
    }
  };

  const handleQuickRequest = async (rec: MatchRecommendation) => {
    if (!selectedDonation) return;
    setRequestingOrgId(rec.ngo.orgId);
    try {
      await requestDonation({
        donation: selectedDonation,
        requestedQuantity: selectedDonation.quantity,
        pickupWindow: `Matched dispatch (${rec.ngo.pickupHours})`,
        notes: `Matched via Smart Matching (${rec.totalScore}% compatibility score).`,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Request failed.', 'error');
    } finally {
      setRequestingOrgId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Transparent Weight Formula Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#166534] flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>Transparent Weighted NGO Matching Engine</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#1F2937] mt-1">
              Intelligent NGO Recommendations
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Deterministic scoring using verified coordinates and NGO profiles—AI never invents
              locations or availability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono">
            <span>Proximity 30%</span>
            <span aria-hidden="true">·</span>
            <span>Category 20%</span>
            <span aria-hidden="true">·</span>
            <span>Quantity 20%</span>
            <span aria-hidden="true">·</span>
            <span>Availability 15%</span>
            <span aria-hidden="true">·</span>
            <span>Timing 15%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-slate-100 items-end">
          <div className="md:col-span-7">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Donation Listing to Match
            </label>
            <select
              value={selectedDonation?.donationId || ''}
              onChange={(e) => setSelectedDonationId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            >
              {donations.map((d) => (
                <option key={d.donationId} value={d.donationId}>
                  [{d.status}] {d.foodName} — {d.quantity} {d.unit} ({d.donorName})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sort Recommendations By
            </label>
            <div className="flex items-center gap-1 p-1 bg-[#F8FAF8] rounded-lg border border-slate-200">
              {(
                [
                  { id: 'score', label: 'Match Score' },
                  { id: 'distance', label: 'Distance' },
                  { id: 'urgency', label: 'Urgency Fit' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSortBy(opt.id)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    sortBy === opt.id
                      ? 'bg-white text-[#166534] shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Donation Summary */}
      {selectedDonation && (
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-sm text-[#1F2937]">{selectedDonation.foodName}</span>
            <span className="text-slate-500">
              {selectedDonation.category} · {selectedDonation.estimatedKg} kg ·{' '}
              {selectedDonation.pickupAddress}
            </span>
          </div>
          <StatusBadge status={selectedDonation.status} />
        </div>
      )}

      {/* Ranked NGOs */}
      <div className="space-y-4">
        {recommendations.map((rec, index) => (
          <div
            key={rec.ngo.orgId}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-bold text-[#166534]">#{index + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{rec.ngo.isSample ? 'Sample NGO Profile' : 'Verified Live NGO'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">Intake: {rec.ngo.availability}</span>
                  <span aria-hidden="true">·</span>
                  <span>Urgency: {rec.urgencyLevel} ({rec.hoursUntilDeadline}h left)</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#1F2937] mt-1">
                  {rec.ngo.name}
                </h3>
                <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#166534]" />
                    {rec.ngo.address}
                  </span>
                  <span className="font-mono font-semibold text-[#1F2937] tabular-nums">
                    {rec.distanceKm !== null
                      ? `Est. ${rec.distanceKm.toFixed(1)} km`
                      : 'Distance unavailable'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-[11px] text-slate-500 font-medium">Match Score</div>
                  <div className="font-mono text-2xl font-bold text-[#166534] tabular-nums">
                    {rec.totalScore}%
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    disabled={explainingOrgId === rec.ngo.orgId}
                    onClick={() => handleExplainAi(rec)}
                    className="px-3 py-2 rounded-lg border border-slate-200 hover:border-[#166534] text-xs font-semibold text-[#1F2937] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                  >
                    {explainingOrgId === rec.ngo.orgId ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#166534]" />
                    )}
                    <span>AI Brief</span>
                  </button>

                  {selectedDonation &&
                    ['AVAILABLE', 'REQUESTED'].includes(selectedDonation.status) && (
                      <button
                        disabled={requestingOrgId === rec.ngo.orgId}
                        onClick={() => handleQuickRequest(rec)}
                        className="px-3.5 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>Request Match</span>
                      </button>
                    )}
                </div>
              </div>
            </div>

            {/* Weighted Breakdown Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <div className="text-slate-500">Proximity (30)</div>
                <div className="font-mono font-bold text-[#1F2937] tabular-nums">
                  {rec.breakdown.proximity} / 30
                </div>
              </div>
              <div>
                <div className="text-slate-500">Category (20)</div>
                <div className="font-mono font-bold text-[#1F2937] tabular-nums">
                  {rec.breakdown.category} / 20
                </div>
              </div>
              <div>
                <div className="text-slate-500">Quantity (20)</div>
                <div className="font-mono font-bold text-[#1F2937] tabular-nums">
                  {rec.breakdown.quantity} / 20
                </div>
              </div>
              <div>
                <div className="text-slate-500">Availability (15)</div>
                <div className="font-mono font-bold text-[#1F2937] tabular-nums">
                  {rec.breakdown.availability} / 15
                </div>
              </div>
              <div>
                <div className="text-slate-500">Timing (15)</div>
                <div className="font-mono font-bold text-[#1F2937] tabular-nums">
                  {rec.breakdown.timing} / 15
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <strong className="text-[#1F2937]">Why recommended:</strong>{' '}
              {rec.reasons.join(' · ')}
            </div>

            {aiRationales[rec.ngo.orgId] && (
              <div className="p-3.5 rounded-xl bg-[#F8FAF8] border border-slate-200 text-xs text-[#1F2937] leading-relaxed">
                <strong className="text-[#166534]">Gemini Coordination Brief:</strong>{' '}
                {aiRationales[rec.ngo.orgId]}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
