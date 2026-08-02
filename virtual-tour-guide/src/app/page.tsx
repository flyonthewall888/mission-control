"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TourCard from "@/components/TourCard";
import { distanceMeters } from "@/lib/geo";
import { Coordinates, PlaceInfo, TourNarration } from "@/lib/types";

type Status = "idle" | "locating" | "loading" | "ready" | "error";

const REFETCH_DISTANCE_METERS = 120;

interface Stop {
  title: string;
  address: string;
  at: string;
}

export default function Home() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [narration, setNarration] = useState<TourNarration | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]);
  const [isTracking, setIsTracking] = useState(false);

  const lastFetchedRef = useRef<Coordinates | null>(null);
  const inFlightRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);

  const fetchTour = useCallback(async (coords: Coordinates) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setStatus("loading");
    setErrorMessage(null);

    try {
      const nearbyRes = await fetch(
        `/api/nearby?lat=${coords.lat}&lon=${coords.lon}`
      );
      if (!nearbyRes.ok) {
        const body = await nearbyRes.json().catch(() => ({}));
        throw new Error(body.error || "Could not identify this location");
      }
      const placeData = (await nearbyRes.json()) as PlaceInfo;

      const narrateRes = await fetch("/api/narrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(placeData),
      });
      if (!narrateRes.ok) {
        const body = await narrateRes.json().catch(() => ({}));
        throw new Error(body.error || "Could not generate the tour guide");
      }
      const narrationData = (await narrateRes.json()) as TourNarration;

      setPlace(placeData);
      setNarration(narrationData);
      setStatus("ready");
      lastFetchedRef.current = coords;
      setStops((prev) => [
        {
          title: narrationData.title,
          address: placeData.address,
          at: new Date().toLocaleTimeString(),
        },
        ...prev,
      ].slice(0, 20));
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const handlePosition = useCallback(
    (position: GeolocationPosition, force = false) => {
      const coords: Coordinates = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
      };

      const last = lastFetchedRef.current;
      const moved = last ? distanceMeters(last, coords) : Infinity;

      if (!force && moved < REFETCH_DISTANCE_METERS) return;
      fetchTour(coords);
    },
    [fetchTour]
  );

  const handleGeoError = useCallback((err: GeolocationPositionError) => {
    setStatus("error");
    if (err.code === err.PERMISSION_DENIED) {
      setErrorMessage(
        "Location access was denied. Enable location permissions for this site to start the tour."
      );
    } else {
      setErrorMessage("Could not determine your location. Try again.");
    }
  }, []);

  const startTour = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("error");
      setErrorMessage("Geolocation is not supported in this browser.");
      return;
    }

    setStatus("locating");
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handlePosition(pos, true);
        setIsTracking(true);
        watchIdRef.current = navigator.geolocation.watchPosition(
          (p) => handlePosition(p, false),
          () => {
            /* ignore transient watch errors, keep last known tour visible */
          },
          { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
        );
      },
      handleGeoError,
      { enableHighAccuracy: true, timeout: 20000 }
    );
  }, [handleGeoError, handlePosition]);

  const stopTour = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  }, []);

  const refreshHere = useCallback(() => {
    if (!lastFetchedRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => handlePosition(pos, true),
      handleGeoError,
      { enableHighAccuracy: true, timeout: 20000 }
    );
  }, [handleGeoError, handlePosition]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback(() => {
    if (!narration || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = [
      narration.title,
      narration.narration,
      ...narration.highlights,
    ].join(". ");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  }, [narration]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md space-y-6">
        <header className="text-center space-y-1">
          <h1 className="text-3xl font-serif font-bold">Wayfarer</h1>
          <p className="text-sm text-ink/60">
            Switch on your location for a tour guide of wherever you are.
          </p>
        </header>

        {status === "idle" && (
          <button
            type="button"
            onClick={startTour}
            className="w-full rounded-xl bg-ink text-paper py-3.5 font-medium text-base hover:opacity-90 transition"
          >
            📍 Switch on location
          </button>
        )}

        {status === "locating" && (
          <div className="text-center py-8 text-ink/60">
            Finding you on the map…
          </div>
        )}

        {status === "loading" && !narration && (
          <div className="text-center py-8 text-ink/60">
            Scouting the area and writing your tour…
          </div>
        )}

        {status === "loading" && narration && (
          <div className="text-center text-xs text-ink/50">
            Updating for your new spot…
          </div>
        )}

        {status === "error" && (
          <div className="rounded-xl border border-red-200 bg-red-50 text-red-800 px-4 py-3 text-sm space-y-2">
            <p>{errorMessage}</p>
            <button
              type="button"
              onClick={startTour}
              className="underline font-medium"
            >
              Try again
            </button>
          </div>
        )}

        {place && narration && (status === "ready" || status === "loading") && (
          <>
            <TourCard
              place={place}
              narration={narration}
              isSpeaking={isSpeaking}
              onSpeak={speak}
              onStopSpeaking={stopSpeaking}
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={refreshHere}
                className="flex-1 rounded-lg border border-black/15 py-2.5 text-sm font-medium hover:bg-black/5 transition"
              >
                🔄 Refresh guide
              </button>
              <button
                type="button"
                onClick={isTracking ? stopTour : startTour}
                className="flex-1 rounded-lg border border-black/15 py-2.5 text-sm font-medium hover:bg-black/5 transition"
              >
                {isTracking ? "⏸ Pause tracking" : "▶ Resume tracking"}
              </button>
            </div>
          </>
        )}

        {stops.length > 1 && (
          <div>
            <h3 className="text-xs uppercase tracking-widest text-ink/50 font-semibold mb-2">
              Today&apos;s stops
            </h3>
            <ul className="space-y-1">
              {stops.slice(1).map((stop, i) => (
                <li
                  key={i}
                  className="text-xs text-ink/60 flex justify-between border-b border-black/5 pb-1"
                >
                  <span>{stop.title}</span>
                  <span>{stop.at}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
