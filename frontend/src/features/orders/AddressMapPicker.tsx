import { useEffect, useRef } from 'react';
import L from 'leaflet';

export function AddressMapPicker({
  lat,
  lng,
  onSelect,
}: {
  lat: number;
  lng: number;
  onSelect: (coords: { lat: number; lng: number }) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const marker = L.circleMarker([lat, lng], {
      radius: 9,
      color: '#243B6B',
      fillColor: '#0F8A5F',
      fillOpacity: 0.9,
      weight: 3,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      onSelect({
        lat: Number(e.latlng.lat.toFixed(4)),
        lng: Number(e.latlng.lng.toFixed(4)),
      });
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng]);
    }
  }, [lat, lng]);

  return (
    <div className="overflow-hidden rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)]">
      <div ref={containerRef} className="h-52 w-full z-10" aria-label="Delivery pin map" />
      <div className="flex items-center justify-between border-t border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-3 py-2 text-[11px] text-[var(--sk-text-secondary)]">
        <span>Click map to move delivery pin (OpenStreetMap)</span>
        <span className="font-mono">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
