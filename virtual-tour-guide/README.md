# Wayfarer -- Virtual Tour Guide

A mobile-first web app that turns on your device location, figures out where
you're standing, and gives you a spoken-style tour guide introduction to the
spot -- plus tips on the best nearby photo spots. As you walk, it updates
automatically.

Standalone Next.js app, independent from the rest of this repository.

## How it works

1. The browser's Geolocation API reports your coordinates (with your
   permission).
2. The server reverse-geocodes the coordinates and looks up nearby points of
   interest via OpenStreetMap (Nominatim + Overpass), no API key required.
3. That context is sent to Claude, which writes a short spoken-guide style
   narration, a few highlights, and 1-3 best-photo-spot tips.
4. The app re-runs this whenever you move more than ~120m, or when you tap
   "Refresh guide".

## Setup

```bash
cd virtual-tour-guide
pnpm install
cp .env.example .env.local
# then set ANTHROPIC_API_KEY in .env.local
pnpm dev
```

Visit `http://localhost:3000` on a device with location services enabled.
Geolocation requires HTTPS (or `localhost`) in the browser, so for testing on
a phone you'll need to deploy it or tunnel it over HTTPS.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes | Used to call Claude for tour narration. |
| `ANTHROPIC_MODEL` | no | Defaults to `claude-sonnet-5`. |
| `OSM_CONTACT_EMAIL` | no | Sent in the User-Agent header to OpenStreetMap per their usage policy. |

## Notes

- Nominatim/Overpass are free public OpenStreetMap services with fair-use
  rate limits -- fine for personal/demo use, but swap in a commercial places
  API (Google Places, Mapbox, etc.) if you need higher volume or reliability.
- The narration is grounded in the named POIs found nearby; if none are
  found, Claude is instructed to speak generally rather than invent facts.
- "Read aloud" uses the browser's built-in `speechSynthesis` API, no extra
  service required.
