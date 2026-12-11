import type {
  DonationListing,
  MatchRecommendation,
  OrganisationProfile,
} from '../types';

/**
 * Haversine distance in kilometers between two valid lat/lng points.
 * Returns null if either coordinate is missing (never invents locations).
 */
export function calculateDistanceKm(
  lat1?: number,
  lng1?: number,
  lat2?: number,
  lng2?: number
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return null;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function estimateKgFromQuantity(quantity: number, unit: DonationListing['unit']): number {
  const safeQty = Math.max(0.5, Number(quantity) || 1);
  switch (unit) {
    case 'kg':
      return Number(safeQty.toFixed(1));
    case 'meals':
      return Number((safeQty * 0.5).toFixed(1));
    case 'trays':
      return Number((safeQty * 3.5).toFixed(1));
    case 'boxes':
      return Number((safeQty * 7).toFixed(1));
    case 'liters':
      return Number((safeQty * 1.0).toFixed(1));
    default:
      return Number(safeQty.toFixed(1));
  }
}

/**
 * Transparent weighted NGO matching algorithm:
 * - Geographic proximity: 30%
 * - Food category compatibility: 20%
 * - Quantity compatibility: 20%
 * - NGO availability: 15%
 * - Pickup timing / urgency fit: 15%
 */
export function computeSmartMatches(
  donation: DonationListing,
  ngos: OrganisationProfile[],
  sortBy: 'score' | 'distance' | 'urgency' = 'score'
): MatchRecommendation[] {
  const deadlineMs = new Date(donation.pickupDeadline).getTime();
  const hoursUntilDeadline = Number.isFinite(deadlineMs)
    ? Math.max(0, (deadlineMs - Date.now()) / 3600_000)
    : 6;

  const urgencyLevel: 'Critical' | 'High' | 'Moderate' =
    hoursUntilDeadline <= 3 ? 'Critical' : hoursUntilDeadline <= 8 ? 'High' : 'Moderate';

  const recs: MatchRecommendation[] = ngos
    .filter((org) => org.orgType === 'ngo')
    .map((ngo) => {
      const reasons: string[] = [];

      // 1. Geographic proximity (30 pts)
      const distKm = calculateDistanceKm(donation.lat, donation.lng, ngo.lat, ngo.lng);
      let proximity = 12; // neutral baseline when coordinates are unavailable
      if (distKm !== null) {
        if (distKm <= 2) {
          proximity = 30;
          reasons.push(`Close pickup radius (${distKm.toFixed(1)} km away)`);
        } else if (distKm <= 5) {
          proximity = 26;
          reasons.push(`Nearby delivery route (${distKm.toFixed(1)} km)`);
        } else if (distKm <= 12) {
          proximity = 20;
          reasons.push(`Regional match (${distKm.toFixed(1)} km)`);
        } else if (distKm <= 25) {
          proximity = 12;
          reasons.push(`Extended distance (${distKm.toFixed(1)} km)`);
        } else {
          proximity = 5;
          reasons.push(`Farther route (${distKm.toFixed(1)} km)`);
        }
      } else {
        reasons.push('Distance unavailable (missing coordinate pair)');
      }

      // 2. Food category compatibility (20 pts)
      const categoryMatch = ngo.categoryPreferences.includes(donation.category);
      const category = categoryMatch ? 20 : 7;
      if (categoryMatch) {
        reasons.push(`Actively accepts ${donation.category}`);
      } else {
        reasons.push(`${donation.category} outside primary NGO preference`);
      }

      // 3. Quantity compatibility (20 pts)
      const cap = Math.max(10, ngo.capacityKg || 50);
      const ratio = donation.estimatedKg / cap;
      let quantity = 10;
      if (ratio <= 0.75) {
        quantity = 20;
        reasons.push(`Fits well within ${cap} kg intake capacity (${donation.estimatedKg} kg)`);
      } else if (ratio <= 1.0) {
        quantity = 16;
        reasons.push(`Near full intake capacity (${donation.estimatedKg} / ${cap} kg)`);
      } else {
        quantity = 6;
        reasons.push(`Exceeds listed NGO capacity (${donation.estimatedKg} kg vs ${cap} kg)`);
      }

      // 4. NGO availability (15 pts)
      let availability = 0;
      if (ngo.availability === 'open') {
        availability = 15;
        reasons.push(`Intake status is Open (${ngo.pickupHours})`);
      } else if (ngo.availability === 'limited') {
        availability = 8;
        reasons.push(`Limited intake window (${ngo.pickupHours})`);
      } else {
        availability = 0;
        reasons.push('Currently marked Closed for intake');
      }

      // 5. Pickup timing & urgency fit (15 pts)
      let timing = 10;
      if (ngo.availability === 'open' && distKm !== null && distKm <= 6 && hoursUntilDeadline <= 6) {
        timing = 15;
        reasons.push('Rapid local dispatch fits urgent pickup deadline');
      } else if (ngo.availability !== 'closed' && hoursUntilDeadline > 4) {
        timing = 13;
      } else if (ngo.availability === 'closed') {
        timing = 2;
      }

      const totalScore = Math.min(100, Math.round(proximity + category + quantity + availability + timing));

      return {
        ngo,
        totalScore,
        distanceKm: distKm,
        hoursUntilDeadline: Number(hoursUntilDeadline.toFixed(1)),
        urgencyLevel,
        breakdown: {
          proximity,
          category,
          quantity,
          availability,
          timing,
        },
        reasons,
      };
    });

  return recs.sort((a, b) => {
    if (sortBy === 'distance') {
      if (a.distanceKm === null && b.distanceKm === null) return b.totalScore - a.totalScore;
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      return a.distanceKm - b.distanceKm;
    }
    if (sortBy === 'urgency') {
      // Prioritize open + closest NGOs for urgent windows
      const urgA = (a.ngo.availability === 'open' ? 100 : 0) - (a.distanceKm ?? 50);
      const urgB = (b.ngo.availability === 'open' ? 100 : 0) - (b.distanceKm ?? 50);
      return urgB - urgA;
    }
    return b.totalScore - a.totalScore;
  });
}
