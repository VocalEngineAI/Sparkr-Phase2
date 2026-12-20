"use client";

import { useEffect, useState } from "react";

/**
 * Reads a `?key=1` flag from the address bar once on mount (the sidebar's Create menu opens
 * a page's "new" modal this way) and clears it from the URL without a navigation. Plain
 * `window.location` rather than `useSearchParams`, so pages need no Suspense boundary.
 */
export function useQueryFlag(key: string) {
  const [flag, setFlag] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has(key)) return;
    setFlag(true);
    params.delete(key);
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [key]);
  return [flag, () => setFlag(false)] as const;
}

/**
 * Reads a `?key=value` once on mount (the top-bar search opens a list page with `?q=`
 * pre-filled this way) and clears it from the URL without a navigation.
 */
export function useQueryValue(key: string, onValue: (value: string) => void) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get(key);
    if (value === null) return;
    onValue(value);
    params.delete(key);
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    // Only on mount: the value is consumed once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
