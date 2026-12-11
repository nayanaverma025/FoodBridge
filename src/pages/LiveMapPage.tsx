import React, { useMemo, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { FOOD_CATEGORIES } from '../data/sampleData';
import { calculateDistanceKm } from '../services/matchingEngine';
import {
  LeafletMapView,
  type MapMarkerItem,
  type MapRouteLine,
} from '../components/LeafletMapView';
import { StatusBadge } from '../components/StatusBadge';
import type { AppRoute, DonationListing } from '../types';

interface LiveMapPageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectDonation: (donation: DonationListing) => void;
}

const MANUAL_HUBS = [
  { label: 'San Francisco Downtown', lat: 37.7749, lng: -122.4194 },
  { label: 'Mission District', lat: 37.7623, lng: -122.4193 },
  { label: 'Embarcadero Waterfront', lat: 37.7955, lng: -122.3937 },
  { label: 'Oakland Civic Hub', lat: 37.8044, lng: -122.2699 },
];

export const LiveMapPage: React.FC<LiveMapPageProps> = ({ onNavigate, onSelectDonation }) => {
  const { donations, organisations, volunteerTasks } = useFoodBridge();
  const { showToast } = useToast();

  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([37.7749, -122.4194]);
  const [showDonations, setShowDonations] = useState(true);
  const [showNgos, setShowNgos] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [radiusKm, setRadiusKm] = useState<number>(50);
  const [selectedMarker, setSelectedMarker] = useState<MapMarkerItem | null>(null);

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation unsupported. Select a hub manually.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5)),
        ];
        setUserCoords(coords);
        setMapCenter(coords);
        showToast('Centered map on your browser location.', 'success');
      },
      () => {
        showToast(
          'Location permission denied. Choose a manual neighborhood hub or click on the map.',
          'info'
        );
      }
    );
  };

  const markers = useMemo(() => {
    const list: MapMarkerItem[] = [];
    const refLat = userCoords?.[0] ?? mapCenter[0];
    const refLng = userCoords?.[1] ?? mapCenter[1];

    if (userCoords) {
      list.push({
        id: 'user_pos',
        lat: userCoords[0],
        lng: userCoords[1],
        type: 'user',
        title: 'Your Selected Location',
        subtitle: `${userCoords[0].toFixed(4)}, ${userCoords[1].toFixed(4)}`,
      });
    }

    if (showDonations) {
      for (const d of donations) {
        if (typeof d.lat !== 'number' || typeof d.lng !== 'number') continue;
        if (categoryFilter !== 'All' && d.category !== categoryFilter) continue;
        const dist = calculateDistanceKm(refLat, refLng, d.lat, d.lng);
        if (dist !== null && dist > radiusKm) continue;
        list.push({
          id: d.donationId,
          lat: d.lat,
          lng: d.lng,
          type: 'donation',
          title: d.foodName,
          subtitle: `${d.donorName} · ${d.pickupAddress}`,
          meta: `${d.quantity} ${d.unit} · ${d.status}${dist !== null ? ` · ${dist.toFixed(1)} km` : ''}`,
        });
      }
    }

    if (showNgos) {
      for (const org of organisations.filter((o) => o.orgType === 'ngo')) {
        if (typeof org.lat !== 'number' || typeof org.lng !== 'number') continue;
        const dist = calculateDistanceKm(refLat, refLng, org.lat, org.lng);
        if (dist !== null && dist > radiusKm) continue;
        list.push({
          id: org.orgId,
          lat: org.lat,
          lng: org.lng,
          type: 'ngo',
          title: org.name,
          subtitle: org.address,
          meta: `NGO Capacity: ${org.capacityKg} kg · ${org.availability}`,
        });
      }
    }

    return list;
  }, [donations, organisations, userCoords, mapCenter, showDonations, showNgos, categoryFilter, radiusKm]);

  const routes = useMemo<MapRouteLine[]>(() => {
    if (!showRoutes) return [];
    return volunteerTasks
      .filter(
        (t) =>
          typeof t.pickupLat === 'number' &&
          typeof t.pickupLng === 'number' &&
          typeof t.dropoffLat === 'number' &&
          typeof t.dropoffLng === 'number'
      )
      .map((t) => ({
        id: t.taskId,
        from: [t.pickupLat!, t.pickupLng!],
        to: [t.dropoffLat!, t.dropoffLng!],
        label: `${t.donorName} → ${t.ngoName} (${t.status})`,
      }));
  }, [volunteerTasks, showRoutes]);

  const linkedDonation = selectedMarker
    ? donations.find((d) => d.donationId === selectedMarker.id) || null
    : null;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F2937]">
              Live Food Redistribution Map (OpenStreetMap)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Inspect donor collection locations, NGO facilities, and active delivery routes. Click
              the map to set a manual reference point if GPS is disabled.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRequestGps}
              className="px-3.5 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LocateFixed className="w-4 h-4 text-[#FACC15]" />
              <span>Use Browser GPS</span>
            </button>

            <select
              onChange={(e) => {
                const hub = MANUAL_HUBS.find((h) => h.label === e.target.value);
                if (hub) {
                  setUserCoords([hub.lat, hub.lng]);
                  setMapCenter([hub.lat, hub.lng]);
                }
              }}
              defaultValue=""
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-[#1F2937]"
            >
              <option value="" disabled>
                Manual Location Hub...
              </option>
              {MANUAL_HUBS.map((h) => (
                <option key={h.label} value={h.label}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Layer & Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={showDonations}
              onChange={(e) => setShowDonations(e.target.checked)}
              className="rounded text-[#166534]"
            />
            <span>Food Donors & Donations (D/F)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={showNgos}
              onChange={(e) => setShowNgos(e.target.checked)}
              className="rounded text-[#10B981]"
            />
            <span>NGO Destinations (N)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={showRoutes}
              onChange={(e) => setShowRoutes(e.target.checked)}
              className="rounded text-[#10B981]"
            />
            <span>Delivery Routes</span>
          </label>

          <div className="ml-auto flex flex-wrap items-center gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white"
            >
              <option value="All">All Food Categories</option>
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="px-2.5 py-1 rounded border border-slate-300 bg-white"
            >
              <option value={50}>Within 50 km</option>
              <option value={10}>Within 10 km</option>
              <option value={5}>Within 5 km</option>
              <option value={2}>Within 2 km</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4">
          <LeafletMapView
            center={mapCenter}
            zoom={12}
            heightClass="h-[480px]"
            markers={markers}
            routes={routes}
            onMapClick={(lat, lng) => {
              setUserCoords([lat, lng]);
              setMapCenter([lat, lng]);
            }}
            onMarkerSelect={(m) => setSelectedMarker(m)}
          />
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display text-base font-bold text-[#1F2937]">
              Map Inspector ({markers.length} pins)
            </h3>

            {selectedMarker ? (
              <div className="p-4 rounded-xl bg-[#F8FAF8] border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-[#166534] uppercase">
                  {selectedMarker.type}
                </div>
                <div className="font-bold text-sm text-[#1F2937]">{selectedMarker.title}</div>
                {selectedMarker.subtitle && (
                  <div className="text-xs text-slate-600">{selectedMarker.subtitle}</div>
                )}
                {selectedMarker.meta && (
                  <div className="text-xs font-mono text-[#166534]">{selectedMarker.meta}</div>
                )}
                {linkedDonation && (
                  <div className="pt-2 flex items-center justify-between gap-2">
                    <StatusBadge status={linkedDonation.status} />
                    <button
                      onClick={() => {
                        onSelectDonation(linkedDonation);
                        onNavigate('donation-details');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#166534] text-white text-xs font-semibold"
                    >
                      Open Listing
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click any pin on the OpenStreetMap canvas to view collection details, or click empty
                map space to move your manual reference location.
              </p>
            )}

            <div className="pt-3 border-t border-slate-100 space-y-2 max-h-60 overflow-y-auto">
              <div className="text-xs font-semibold text-slate-700">Visible Locations</div>
              {markers.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setSelectedMarker(m);
                    setMapCenter([m.lat, m.lng]);
                  }}
                  className="w-full text-left p-2.5 rounded-lg hover:bg-[#F8FAF8] border border-transparent hover:border-slate-200 transition-colors flex items-start gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#166534] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1F2937] truncate">{m.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{m.meta || m.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
