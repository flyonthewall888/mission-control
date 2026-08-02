import Anthropic from "@anthropic-ai/sdk";
import { PlaceInfo, TourNarration } from "./types";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is not set");
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}

const SYSTEM_PROMPT = `You are an enthusiastic, knowledgeable local tour guide speaking directly to a visitor who is physically standing at the location described. Write in a warm, conversational spoken-guide tone (not a Wikipedia summary). Keep the narration grounded only in the location and nearby points of interest given to you -- don't invent specific facts, dates, or figures you aren't given. It's fine to describe general character, atmosphere, and what a visitor would notice.

Respond with ONLY valid JSON matching this exact shape, no markdown fences, no extra commentary:
{
  "title": string,               // short name for this stop
  "narration": string,           // 2-4 sentence spoken-guide introduction
  "highlights": string[],        // 2-4 short interesting notes about the area
  "photoSpots": [{ "title": string, "tip": string }]  // 1-3 best photo spot suggestions, tip explains angle/timing/what to frame
}`;

export async function generateTourNarration(
  place: PlaceInfo
): Promise<TourNarration> {
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

  const poiList = place.pois.length
    ? place.pois
        .map((p) => `- ${p.name} (${p.category}, ~${p.distanceMeters}m away)`)
        .join("\n")
    : "- No specific named points of interest found nearby; speak generally about the area.";

  const userPrompt = `Visitor's current location: ${place.address}
Nearest landmark label: ${place.label}
Coordinates: ${place.coordinates.lat.toFixed(5)}, ${place.coordinates.lon.toFixed(5)}

Nearby points of interest:
${poiList}

Write the tour stop JSON now.`;

  const response = await getClient().messages.create({
    model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from model");
  }

  const jsonText = extractJson(textBlock.text);
  const parsed = JSON.parse(jsonText) as TourNarration;
  return parsed;
}

function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Model response did not contain JSON");
  }
  return text.slice(start, end + 1);
}
