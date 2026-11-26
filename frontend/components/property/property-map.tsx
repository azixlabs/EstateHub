"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/misc";
import type { PropertyListItem } from "@/types";

export interface MapPoint {
  id: number;
  lat: number;
  lng: number;
  label: string;
  property?: PropertyListItem;
}

const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

/** Карта OpenStreetMap (Leaflet загружается только в браузере). */
export function PropertyMap(props: {
  points: MapPoint[];
  center?: [number, number];
  zoom?: number;
  className?: string;
  single?: boolean;
  activeId?: number | null;
  onPick?: (lat: number, lng: number) => void;
}) {
  return (
    <div className={props.className ?? "h-[420px] w-full"}>
      <LeafletMap {...props} />
    </div>
  );
}
