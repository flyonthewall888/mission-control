import { Coordinates, PlaceInfo, Poi } from "./types";
import { distanceMeters } from "./geo";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";
const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const SEARCH_RADIUS_METERS = 400;
const MAX_POIS = 6;

function userAgent(): string {
  const contact = process.env.OSM_CONTACT_EMAIL || "no-reply@example.com";
  return `virtual-tour-guide/0.1 (${contact})`;
}

async function reverseGeocode(coords: Coordinates): Promise<string> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("lat", String(coords.lat));
  url.searchParams.set("lon", String(coords.lon));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");

  const res = await fetch(url, {
    headers: { "User-Agent": userAgent(), Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Reverse geocoding failed: ${res.status}`);
  }

  const data = (await res.json()) as {
    display_name?: string;
    name?: string;
  };

  return data.display_name || data.name || "Unknown location";
}

const POI_TAGS = [
  "tourism",
  "historic",
  "amenity=place_of_worship",
  "leisure=park",
  "natural=beach",
  "man_made=tower",
];

function buildOverpassQuery(coords: Coordinates, radius: number): string {
  const around = `around:${radius},${coords.lat},${coords.lon}`;
  const clauses = POI_TAGS.map((tag) => {
    if (tag.includes("=")) {
      const [key, value] = tag.split("=");
      return `node[${key}=${value}](${around});way[${key}=${value}](${around});`;
    }
    return `node[${tag}](${around});way[${tag}](${around});`;
  }).join("\n");

  return `[out:json][timeout:15];(\n${clauses}\n);out center ${MAX_POIS * 4};`;
}

interface OverpassElement {
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

async function nearbyPois(coords: Coordinates): Promise<Poi[]> {
  const query = buildOverpassQuery(coords, SEARCH_RADIUS_METERS);

  const res = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: {
      "User-Agent": userAgent(),
      "Content-Type": "text/plain",
    },
    body: query,
  });

  if (!res.ok) {
    throw new Error(`Overpass query failed: ${res.status}`);
  }

  const data = (await res.json()) as { elements: OverpassElement[] };

  const pois: Poi[] = data.elements
    .map((el) => {
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      const name = el.tags?.name;
      if (lat === undefined || lon === undefined || !name) return null;

      const category =
        el.tags?.tourism ||
        el.tags?.historic ||
        el.tags?.leisure ||
        el.tags?.natural ||
        el.tags?.man_made ||
        el.tags?.amenity ||
        "point of interest";

      return {
        name,
        category,
        lat,
        lon,
        distanceMeters: Math.round(distanceMeters(coords, { lat, lon })),
      } satisfies Poi;
    })
    .filter((poi): poi is Poi => poi !== null);

  const seen = new Set<string>();
  const deduped = pois.filter((poi) => {
    if (seen.has(poi.name)) return false;
    seen.add(poi.name);
    return true;
  });

  deduped.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return deduped.slice(0, MAX_POIS);
}

export async function lookupPlace(coords: Coordinates): Promise<PlaceInfo> {
  const [address, pois] = await Promise.all([
    reverseGeocode(coords),
    nearbyPois(coords).catch(() => [] as Poi[]),
  ]);

  const label = pois[0]?.name || address.split(",")[0] || "Nearby";

  return {
    label,
    address,
    coordinates: coords,
    pois,
  };
}
