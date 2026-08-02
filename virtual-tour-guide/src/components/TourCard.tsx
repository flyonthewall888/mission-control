"use client";

import { PlaceInfo, TourNarration } from "@/lib/types";

interface TourCardProps {
  place: PlaceInfo;
  narration: TourNarration;
  isSpeaking: boolean;
  onSpeak: () => void;
  onStopSpeaking: () => void;
}

export default function TourCard({
  place,
  narration,
  isSpeaking,
  onSpeak,
  onStopSpeaking,
}: TourCardProps) {
  return (
    <article className="rounded-2xl border border-black/10 bg-white shadow-sm overflow-hidden">
      <div className="px-5 pt-5 pb-4 border-b border-black/5">
        <p className="text-xs uppercase tracking-widest text-brass font-semibold">
          Now at
        </p>
        <h2 className="text-2xl font-serif font-semibold leading-tight mt-1">
          {narration.title}
        </h2>
        <p className="text-sm text-ink/60 mt-1">{place.address}</p>
      </div>

      <div className="px-5 py-4 space-y-4">
        <div className="flex items-start gap-3">
          <p className="text-base leading-relaxed flex-1">
            {narration.narration}
          </p>
          <button
            type="button"
            onClick={isSpeaking ? onStopSpeaking : onSpeak}
            className="shrink-0 rounded-full border border-black/15 h-10 w-10 flex items-center justify-center text-lg hover:bg-black/5 transition"
            aria-label={isSpeaking ? "Stop reading aloud" : "Read aloud"}
            title={isSpeaking ? "Stop reading aloud" : "Read aloud"}
          >
            {isSpeaking ? "⏹" : "🔊"}
          </button>
        </div>

        {narration.highlights.length > 0 && (
          <div>
            <h3 className="text-xs uppercase tracking-widest text-ink/50 font-semibold mb-2">
              Worth knowing
            </h3>
            <ul className="space-y-1.5">
              {narration.highlights.map((h, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-brass">•</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {narration.photoSpots.length > 0 && (
          <div>
            <h3 className="text-xs uppercase tracking-widest text-ink/50 font-semibold mb-2">
              Best photo spots
            </h3>
            <ul className="space-y-2">
              {narration.photoSpots.map((spot, i) => (
                <li
                  key={i}
                  className="rounded-lg bg-paper border border-black/5 px-3 py-2"
                >
                  <p className="text-sm font-medium">📸 {spot.title}</p>
                  <p className="text-sm text-ink/70 mt-0.5">{spot.tip}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {place.pois.length > 0 && (
          <div>
            <h3 className="text-xs uppercase tracking-widest text-ink/50 font-semibold mb-2">
              Nearby
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {place.pois.map((poi) => (
                <span
                  key={poi.name}
                  className="text-xs rounded-full bg-black/5 px-2.5 py-1"
                >
                  {poi.name} · {poi.distanceMeters}m
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
