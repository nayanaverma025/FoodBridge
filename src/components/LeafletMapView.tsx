import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  type: 'donor' | 'ngo' | 'donation' | 'user' | 'dropoff';
  title: string;
  subtitle?: string;
  meta?: string;
}

export interface MapRouteLine {
  id: string;
  from: [number, number];
  to: [number, number];
  label?: string;
}

interface LeafletMapViewProps {
  center?: [number, number];
  zoom?: number;
  markers: MapMarkerItem[];
  routes?: MapRouteLine[];
  heightClass?: string;
  onMapClick?: (lat: number, lng: number) => void;
  onMarkerSelect?: (marker: MapMarkerItem) => void;
}

function createPinIcon(type: MapMarkerItem['type']): L.DivIcon {
  const colors: Record<MapMarkerItem['type'], { bg: string; border: string; label: string }> = {
    donor: { bg: '#166534', border: '#ffffff', label: 'D' },
    donation: { bg: '#166534', border: '#FACC15', label: 'F' },
    ngo: { bg: '#10B981', border: '#ffffff', label: 'N' },
    dropoff: { bg: '#10B981', border: '#ffffff', label: 'N' },
    user: { bg: '#1F2937', border: '#FACC15', label: 'U' },
  };
  const c = colors[type];
  return L.divIcon({
    className: 'foodbridge-custom-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${c.bg};border:2.5px solid ${c.border};color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.25);">${c.label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export const LeafletMapView: React.FC<LeafletMapViewProps> = ({
  center = [37.7749, -122.4194],
  zoom = 12,
  markers,
  routes = [],
  heightClass = 'h-[440px]',
  onMapClick,
  onMarkerSelect,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const handleClick = (e: L.LeafletMouseEvent) => {
      if (onMapClick) {
        onMapClick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      }
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [onMapClick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  }, [center[0], center[1], zoom]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const r of routes) {
      const line = L.polyline([r.from, r.to], {
        color: '#10B981',
        weight: 3,
        dashArray: '6 6',
        opacity: 0.9,
      });
      if (r.label) {
        line.bindTooltip(r.label, { sticky: true });
      }
      line.addTo(group);
    }

    for (const m of markers) {
      if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) continue;
      const marker = L.marker([m.lat, m.lng], { icon: createPinIcon(m.type) });
      const escapeHtml = (s: string) =>
        s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const popupHtml = `
        <div style="min-width:160px;font-family:'DM Sans',sans-serif;">
          <div style="font-weight:700;color:#1F2937;font-size:13px;">${escapeHtml(m.title)}</div>
          ${m.subtitle ? `<div style="color:#4B5563;font-size:12px;margin-top:2px;">${escapeHtml(m.subtitle)}</div>` : ''}
          ${m.meta ? `<div style="color:#166534;font-size:11px;font-weight:600;margin-top:4px;">${escapeHtml(m.meta)}</div>` : ''}
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        if (onMarkerSelect) onMarkerSelect(m);
      });
      marker.addTo(group);
    }
  }, [markers, routes, onMarkerSelect]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-slate-200 overflow-hidden bg-slate-100`}
    />
  );
};
