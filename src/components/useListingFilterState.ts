"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listingSearchQuery, type ListingSearchParams } from "@/lib/listingFilters";

/**
 * Holds the active listing filters in client state and mirrors them into the URL
 * with the native History API, so filtering is instant (no server round trip).
 */
export function useListingFilterState(initialSp: ListingSearchParams) {
  const initialKey = listingSearchQuery(initialSp);
  const [sp, setSp] = useState<ListingSearchParams>(initialSp);
  const lastInitialKey = useRef(initialKey);

  useEffect(() => {
    if (lastInitialKey.current !== initialKey) {
      lastInitialKey.current = initialKey;
      setSp(initialSp);
    }
  }, [initialKey, initialSp]);

  const updateSp = useCallback((next: ListingSearchParams) => {
    setSp(next);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `${window.location.pathname}${listingSearchQuery(next)}`);
    }
  }, []);

  return [sp, updateSp] as const;
}
