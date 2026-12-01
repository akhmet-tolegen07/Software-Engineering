import {
  DAY_MINUTES,
  MAX_BOOKING_MINUTES,
  type AvailabilityResult,
  type Interval,
  type Room,
} from "@/lib/types";
import { minutesToLabel } from "@/lib/availability";

function overlaps(a: Interval, b: Interval): boolean {
  // Touching endpoints are allowed (e.g. 600–700 vs 700–800 is fine)
  return a.start < b.end && b.start < a.end;
}

/**
 * Pure availability check. Given a room, a candidate interval, and the current
 * time in minutes since midnight, returns the validation result without ever
 * mutating the room or its bookings.
 *
 * Implements AC1–AC4.
 */
export function canBook(
  room: Room,
  candidate: Interval,
  currentMinutes: number,
): AvailabilityResult {
  const reasons: string[] = [];

  // AC1: 0 ≤ start < end ≤ 1440 and start must be after current time
  if (candidate.start < 0 || candidate.end > DAY_MINUTES) {
    reasons.push("The time must fall within the day (00:00–24:00).");
  }
  if (!(candidate.start < candidate.end)) {
    reasons.push("Start time must be earlier than end time.");
  }
  if (candidate.start <= currentMinutes) {
    reasons.push(
      `Start time must be later than the current time (${minutesToLabel(currentMinutes)}).`,
    );
  }

  // AC2: reject bookings longer than 120 minutes
  const duration = candidate.end - candidate.start;
  if (duration > MAX_BOOKING_MINUTES) {
    reasons.push(
      `Duration must be between 1 and 120 minutes (${duration} minutes exceeds the 120-minute limit)`,
    );
  }

  // AC3: reject when the room is blocked
  if (room.blocked) {
    reasons.push("This room is currently blocked and cannot be booked.");
  }

  // AC4: reject overlapping existing bookings (touching endpoints OK)
  for (const b of room.bookings) {
    if (overlaps(candidate, b)) {
      reasons.push(
        `Overlaps existing booking ${minutesToLabel(b.start)}–${minutesToLabel(b.end)} (${b.label}).`,
      );
    }
  }

  if (reasons.length > 0) {
    return { status: "unavailable", reasons };
  }
  return { status: "available" };
}
