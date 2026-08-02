export interface Coordinates {
  lat: number;
  lon: number;
}

export interface Poi {
  name: string;
  category: string;
  distanceMeters: number;
  lat: number;
  lon: number;
}

export interface PlaceInfo {
  label: string;
  address: string;
  coordinates: Coordinates;
  pois: Poi[];
}

export interface PhotoSpot {
  title: string;
  tip: string;
}

export interface TourNarration {
  title: string;
  narration: string;
  highlights: string[];
  photoSpots: PhotoSpot[];
}
