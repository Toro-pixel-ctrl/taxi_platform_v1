// MapTiler Geocoding helper — resolves a free-text address to coordinates.
// Client-side utility (uses the public NEXT_PUBLIC_MAPTILER_KEY). This is an
// external enrichment call, NOT the app's Supabase data source, so it lives in
// lib rather than a provider.

export interface GeocodeResult {
  lat: number;
  lng: number;
  label: string; // Human-readable resolved place name for confirmation
}

// Greater London bounding box (west, south, east, north) — biases + restricts
// results to London so "Baker Street" resolves to the London one.
const LONDON_BBOX = "-0.510375,51.286760,0.334015,51.691874";
const LONDON_CENTER = "-0.1278,51.5074"; // proximity bias (lng,lat)

/**
 * Geocode a free-text address, returning the top MapTiler result.
 * @returns the resolved coordinates + label, or `null` if no match was found.
 * @throws if the MapTiler key is missing or the request fails.
 */
export async function geocodeAddress(query: string): Promise<GeocodeResult | null> {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
  if (!key) {
    throw new Error("MapTiler API key is not configured.");
  }

  const trimmed = query.trim();
  if (!trimmed) return null;

  const params = new URLSearchParams({
    key,
    bbox: LONDON_BBOX,
    proximity: LONDON_CENTER,
    country: "gb",
    limit: "5", // fetch a few candidates so we can re-rank (see below)
  });

  const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(trimmed)}.json?${params.toString()}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Geocoding request failed (${res.status}).`);
  }

  const data = await res.json();
  const features = (data?.features ?? []).filter(
    (f: { center?: unknown }) => Array.isArray(f.center) && f.center.length >= 2
  );
  if (features.length === 0) return null;

  // Re-rank: MapTiler sometimes ranks a bare street-name match in outer London
  // above the exact house-number match near the centre (e.g. "221B Baker Street"
  // returns a Baker Street in Enfield ahead of the real Marylebone address).
  // Among candidates within a relevance band of the best, pick the one closest
  // to central London — the correct bias for a London dispatch fleet.
  const [cLng, cLat] = LONDON_CENTER.split(",").map(Number);
  const topRelevance = features[0].relevance ?? 0;
  const band = features.filter(
    (f: { relevance?: number }) => (f.relevance ?? 0) >= topRelevance - 0.2
  );
  const best = band.reduce((closest: typeof band[number], f: typeof band[number]) => {
    const dist = Math.hypot(f.center[0] - cLng, f.center[1] - cLat);
    const bestDist = Math.hypot(closest.center[0] - cLng, closest.center[1] - cLat);
    return dist < bestDist ? f : closest;
  }, band[0]);

  const [lng, lat] = best.center as [number, number];
  return {
    lat,
    lng,
    label: best.place_name || trimmed,
  };
}
