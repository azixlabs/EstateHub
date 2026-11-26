"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { lookupService } from "@/services";

const LONG = 10 * 60 * 1000;

export const useDistricts = () => useQuery({ queryKey: ["districts"], queryFn: lookupService.districts, staleTime: LONG });
export const usePropertyTypes = () => useQuery({ queryKey: ["property-types"], queryFn: lookupService.propertyTypes, staleTime: LONG });
export const useAmenities = () => useQuery({ queryKey: ["amenities"], queryFn: lookupService.amenities, staleTime: LONG });
export const useSiteInfo = () => useQuery({ queryKey: ["site"], queryFn: lookupService.site, staleTime: LONG });

export function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}
