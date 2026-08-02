import { NextRequest, NextResponse } from "next/server";
import { lookupPlace } from "@/lib/places";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json(
      { error: "lat and lon query params are required numbers" },
      { status: 400 }
    );
  }

  try {
    const place = await lookupPlace({ lat, lon });
    return NextResponse.json(place);
  } catch (err) {
    console.error("nearby lookup failed", err);
    return NextResponse.json(
      { error: "Failed to look up nearby location" },
      { status: 502 }
    );
  }
}
