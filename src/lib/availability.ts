import {
  DAY_MINUTES,
  MAX_BOOKING_MINUTES,
  type AvailabilityResult,
  type Interval,
  type Room,
} from "./types";

export function minutesToLabel(min: number): string {
  const m = Math.max(0, Math.min(DAY_MINUTES, min));
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function labelToMinutes(label: string): number | null {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const mm = Number(match[2]);
  if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
  return h * 60 + mm;
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return "0 min";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

function overlaps(a: Interval, b: Interval): boolean {
  // touching endpoints are allowed (e.g. 600–700 vs 700–800 is fine)
  return a.start < b.end && b.start < a.end;
}

/**
 * Checks a candidate booking interval against a room's rules.
 * `currentMinutes` represents "now" in minutes since midnight.
 * Does NOT mutate any room/booking data.
 */
export function checkAvailability(
  room: Room,
  candidate: Interval,
  currentMinutes: number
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
      `Start time must be later than the current time (${minutesToLabel(currentMinutes)}).`
    );
  }

  // AC2: reject bookings longer than 120 minutes
  const duration = candidate.end - candidate.start;
  if (duration > MAX_BOOKING_MINUTES) {
    reasons.push(
      `Bookings cannot be longer than 120 minutes (requested ${duration} min).`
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
        `Overlaps existing booking ${minutesToLabel(b.start)}–${minutesToLabel(b.end)} (${b.label}).`
      );
    }
  }

  if (reasons.length > 0) {
    return { status: "unavailable", reasons };
  }
  return { status: "available" };
}
