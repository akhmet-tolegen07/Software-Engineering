import { minutesToLabel } from "@/lib/availability";

/**
 * Mock LLM explainer adapter.
 *
 * The deterministic availability checker (src/utils/booking.ts) remains the
 * sole source of truth. This module NEVER changes the Available/Unavailable
 * decision and NEVER mutates bookings — it only produces an informational
 * explanation string for display.
 */

export type ReasonCode =
  | "AVAILABLE"
  | "OVERLAP"
  | "TOO_LONG"
  | "BLOCKED_ROOM"
  | "INVALID_TIME"
  | "STARTS_IN_PAST"
  | "SIMULATED_ERROR";

export interface ExplainRequest {
  roomLabel: string;
  startTime: number; // minutes since midnight
  endTime: number; // minutes since midnight
  isAvailable: boolean;
  reasonCode: ReasonCode;
}

export interface ExplainResponse {
  explanation: string;
}

export const MAX_INPUT_LENGTH = 500;
export const MAX_OUTPUT_SENTENCES = 2;

const FALLBACK_MESSAGE =
  "The AI assistant is temporarily unavailable, so no explanation can be shown. " +
  "The official availability result above remains accurate.";

class LLMValidationError extends Error {}

function assertValidRequest(req: ExplainRequest): void {
  const keys = ["roomLabel", "startTime", "endTime", "isAvailable", "reasonCode"];
  for (const k of keys) {
    if (!(k in req)) {
      throw new LLMValidationError(`Missing required field: ${k}`);
    }
  }
  if (typeof req.roomLabel !== "string" || req.roomLabel.trim().length === 0) {
    throw new LLMValidationError("roomLabel must be a non-empty string.");
  }
  if (req.roomLabel.length > MAX_INPUT_LENGTH) {
    throw new LLMValidationError(
      `roomLabel exceeds maximum length of ${MAX_INPUT_LENGTH} characters.`
    );
  }
  if (
    typeof req.startTime !== "number" ||
    typeof req.endTime !== "number" ||
    !Number.isFinite(req.startTime) ||
    !Number.isFinite(req.endTime)
  ) {
    throw new LLMValidationError("startTime and endTime must be finite numbers.");
  }
  if (typeof req.isAvailable !== "boolean") {
    throw new LLMValidationError("isAvailable must be a boolean.");
  }
  if (typeof req.reasonCode !== "string" || req.reasonCode.length === 0) {
    throw new LLMValidationError("reasonCode must be a non-empty string.");
  }
  if (req.reasonCode.length > MAX_INPUT_LENGTH) {
    throw new LLMValidationError(
      `reasonCode exceeds maximum length of ${MAX_INPUT_LENGTH} characters.`
    );
  }
}

/**
 * Produces a deterministic, rule-based explanation (mock LLM output).
 * Kept as a pure function so it is trivially testable without network calls.
 */
function generateMockExplanation(req: ExplainRequest): string {
  const room = req.roomLabel.trim();
  const window = `${minutesToLabel(req.startTime)}–${minutesToLabel(req.endTime)}`;

  switch (req.reasonCode) {
    case "AVAILABLE":
      return `${room} is free during ${window}, so this slot is available. ` +
        `It does not exceed the 120-minute limit and does not overlap any existing booking.`;
    case "OVERLAP":
      return `${room} already has a booking that overlaps ${window}. ` +
        `Pick a different time or room to avoid the conflict.`;
    case "TOO_LONG":
      return `The requested slot in ${room} is longer than the 120-minute maximum. ` +
        `Shorten the booking to 120 minutes or less.`;
    case "BLOCKED_ROOM":
      return `${room} is currently blocked and cannot accept new bookings. ` +
        `Try another room.`;
    case "INVALID_TIME":
      return `The requested time for ${room} is outside the valid range (00:00–24:00) or has start after end. ` +
        `Check the start and end times and try again.`;
    case "STARTS_IN_PAST":
      return `The requested start time in ${room} is not later than the current time. ` +
        `Choose a start time after "now" to book.`;
    default:
      return `${room} returned an unrecognized status for ${window}. ` +
        `Refer to the official availability result above for the authoritative decision.`;
  }
}

/**
 * Public adapter: validates input, generates the mock explanation, and
 * validates the output shape. Returns a safe fallback on any simulated
 * failure, malformed input, or oversized output — never throws to the caller.
 */
export async function explainAvailability(
  req: ExplainRequest
): Promise<ExplainResponse> {
  try {
    if (req.reasonCode === "SIMULATED_ERROR") {
      return { explanation: FALLBACK_MESSAGE };
    }
    assertValidRequest(req);
    const raw = generateMockExplanation(req);

    // Output validation: cap at 2 sentences and strip any control characters.
    const sentences = raw
      .replace(/[^\P{C}\n]/gu, "")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 0)
      .slice(0, MAX_OUTPUT_SENTENCES);
    const explanation = sentences.join(" ").trim();

    if (explanation.length === 0 || explanation.length > MAX_INPUT_LENGTH) {
      return { explanation: FALLBACK_MESSAGE };
    }
    return { explanation };
  } catch {
    return { explanation: FALLBACK_MESSAGE };
  }
}

export const TEST_ONLY_FALLBACK_MESSAGE = FALLBACK_MESSAGE;
