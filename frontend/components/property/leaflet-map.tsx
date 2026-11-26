"use client";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { resolveImage } from "@/lib/utils";
import type { MapPoint } from "./property-map";

const BISHKEK: [number, number] = [42.8746, 74.5998];

function priceIcon(label: string, active: boolean, rent: boolean) {
  return L.divIcon({
    className: "",
    html: `<span class="eh-marker${active ? " is-active" : ""}${rent ? " is-rent" : ""}">${label}</span>`,
    iconSize: [0, 0],
  });
}

const pinIcon = L.divIcon({
  className: "",
  html: `<svg width="34" height="44" viewBox="0 0 34 44" style="transform:translate(-17px,-44px)"><path d="M17 0C7.6 0 0 7.6 0 17c0 12.7 17 27 17 27s17-14.3 17-27C34 7.6 26.4 0 17 0z" fill="#172D26"/><circle cx="17" cy="17" r="6.5" fill="#B89B72"/></svg>`,
  iconSize: [0, 0],
});

function FitBounds({ points, single }: { points: MapPoint[]; single?: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (single || points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 14);
      return;
    }
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [40, 40], maxZoom: 15 });
  }, [map, points, single]);
  return null;
}

function PickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(7)), Number(e.latlng.lng.toFixed(7)));
    },
  });
  return null;
}

export default function LeafletMap({
  points,
  center,
  zoom = 12,
  single,
  activeId,
  onPick,
}: {
  points: MapPoint[];
  center?: [number, number];
  zoom?: number;
  single?: boolean;
  activeId?: number | null;
  onPick?: (lat: number, lng: number) => void;
}) {
  return (
    <MapContainer center={center ?? BISHKEK} zoom={zoom} scrollWheelZoom={!single} className="size-full" attributionControl>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        className="tile-muted"
      />
      <FitBounds points={points} single={single} />
      {onPick && <PickHandler onPick={onPick} />}
      {points.map((pt) =>
        single || !pt.property ? (
          <Marker key={pt.id} position={[pt.lat, pt.lng]} icon={pinIcon} />
        ) : (
          <Marker key={pt.id} position={[pt.lat, pt.lng]} icon={priceIcon(pt.label, activeId === pt.id, pt.property.deal_type === "rent")}>
            <Popup>
              <Link href={`/properties/${pt.property.id}`} className="block overflow-hidden rounded-md text-ink no-underline">
                {pt.property.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveImage(pt.property.cover_url) ?? ""} alt="" className="h-32 w-full object-cover" loading="lazy" />
                )}
                <span className="block p-3">
                  <span className="block text-[15px] font-bold">{formatPrice(pt.property).main}</span>
                  <span className="mt-1 block text-[13px] leading-snug">{pt.property.title}</span>
                  <span className="mt-1 block text-xs text-[#747A76]">{pt.property.district.name}</span>
                </span>
              </Link>
            </Popup>
          </Marker>
        ),
      )}
    </MapContainer>
  );
}
