import { NextRequest, NextResponse } from "next/server";
import { generateTourNarration } from "@/lib/anthropic";
import { PlaceInfo } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let place: PlaceInfo;
  try {
    place = (await req.json()) as PlaceInfo;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!place?.coordinates || !place.address) {
    return NextResponse.json(
      { error: "Request body must be a PlaceInfo object" },
      { status: 400 }
    );
  }

  try {
    const narration = await generateTourNarration(place);
    return NextResponse.json(narration);
  } catch (err) {
    console.error("narration generation failed", err);
    const message =
      err instanceof Error && err.message === "ANTHROPIC_API_KEY is not set"
        ? "Server is missing ANTHROPIC_API_KEY"
        : "Failed to generate tour narration";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
