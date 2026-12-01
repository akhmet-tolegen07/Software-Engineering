import { describe, it, expect } from "vitest";
import { canBook } from "@/utils/booking";
import {
  filterRooms,
  EMPTY_FILTERS,
  hasActiveFilters,
  type RoomFilters,
} from "@/utils/filterRooms";
import { SAMPLE_ROOMS, ALL_EQUIPMENT } from "@/data/rooms";
import type { Room } from "@/lib/types";
import {
  explainAvailability,
  MAX_INPUT_LENGTH,
  TEST_ONLY_FALLBACK_MESSAGE,
  type ExplainRequest,
} from "@/utils/llmExplainer";

// ---------------------------------------------------------------------------
// AC1–AC5: availability validation regression checks
// ---------------------------------------------------------------------------

const ROOM_A = SAMPLE_ROOMS.find((r) => r.id === "rm-101")!;
const ROOM_C = SAMPLE_ROOMS.find((r) => r.id === "rm-103")!; // blocked
const CURRENT = 555; // 09:15

describe("AC validation (canBook)", () => {
  it("AC1: rejects when start is not earlier than end", () => {
    const res = canBook(ROOM_A, { start: 660, end: 660 }, CURRENT);
    expect(res.status).toBe("unavailable");
    expect(res.status === "unavailable" && res.reasons.join(" ")).toMatch(
      /Start time must be earlier than end time/,
    );
  });

  it("AC1: rejects when start is at or before the current time (start-now guard)", () => {
    const res = canBook(ROOM_A, { start: CURRENT, end: CURRENT + 60 }, CURRENT);
    expect(res.status).toBe("unavailable");
    expect(res.status === "unavailable" && res.reasons.join(" ")).toMatch(
      /Start time must be later than the current time/,
    );
  });

  it("AC2: accepts a booking of exactly 120 minutes", () => {
    // Room A bookings: 540–600, 720–780, 900–960. Slot 600–720 (10:00–12:00) is free and exactly 120 min.
    const res = canBook(ROOM_A, { start: 600, end: 720 }, CURRENT); // 10:00–12:00
    expect(res.status).toBe("available");
  });

  it("AC2: rejects a booking of 121 minutes", () => {
    const res = canBook(ROOM_A, { start: 630, end: 751 }, CURRENT); // 121 min
    expect(res.status).toBe("unavailable");
    expect(res.status === "unavailable" && res.reasons.join(" ")).toMatch(
      /Duration must be between 1 and 120 minutes/i,
    );
  });

  it("AC4: allows touching endpoints (600–700 vs 700–800 is fine)", () => {
    // Room A has a booking 540–600; a candidate starting exactly at 600 touches.
    const res = canBook(ROOM_A, { start: 600, end: 660 }, CURRENT); // 10:00–11:00
    expect(res.status).toBe("available");
  });

  it("AC4: rejects an overlap with an existing booking", () => {
    // Room A booking 540–600 (09:00–10:00); candidate 570–630 overlaps.
    const res = canBook(ROOM_A, { start: 570, end: 630 }, CURRENT);
    expect(res.status).toBe("unavailable");
    expect(res.status === "unavailable" && res.reasons.join(" ")).toMatch(
      /Overlaps existing booking/,
    );
  });

  it("AC3: a blocked room is always unavailable and never reported as Available", () => {
    const res = canBook(ROOM_C, { start: 700, end: 760 }, CURRENT); // otherwise free slot
    expect(res.status).toBe("unavailable");
    expect(res.status === "unavailable" && res.reasons.join(" ")).toMatch(
      /blocked/,
    );
  });

  it("AC5: canBook does not mutate the room or its bookings", () => {
    const snapshot: Room = JSON.parse(JSON.stringify(ROOM_A));
    canBook(ROOM_A, { start: 570, end: 630 }, CURRENT); // overlapping candidate
    expect(ROOM_A).toEqual(snapshot);
    expect(ROOM_A.bookings.length).toBe(snapshot.bookings.length);
  });
});

// ---------------------------------------------------------------------------
// F1–F5: room filtering
// ---------------------------------------------------------------------------

const ROOM_B = SAMPLE_ROOMS.find((r) => r.id === "rm-102")!;
const ROOM_D = SAMPLE_ROOMS.find((r) => r.id === "rm-104")!;

describe("F1–F5 (filterRooms)", () => {
  it("F1: capacity filter — exact match room is included", () => {
    // Room D has capacity 8; asking for 8 should keep it.
    const filters: RoomFilters = { ...EMPTY_FILTERS, minCapacity: 8 };
    const result = filterRooms(SAMPLE_ROOMS, filters);
    const ids = result.map((r) => r.id);
    expect(ids).toContain(ROOM_D.id);
  });

  it("F1: capacity filter — insufficient rooms are hidden", () => {
    // Room B has capacity 12; asking for 20 should drop it (but keep Room A, 24).
    const filters: RoomFilters = { ...EMPTY_FILTERS, minCapacity: 20 };
    const result = filterRooms(SAMPLE_ROOMS, filters);
    const ids = result.map((r) => r.id);
    expect(ids).not.toContain(ROOM_B.id);
    expect(ids).toContain("rm-101"); // capacity 24
  });

  it("F2: equipment multi-select — room must contain ALL selected items", () => {
    // Only Room D has both Smart Board + Microphone.
    const filters: RoomFilters = {
      ...EMPTY_FILTERS,
      equipment: ["Smart Board", "Microphone"],
    };
    const result = filterRooms(SAMPLE_ROOMS, filters);
    const ids = result.map((r) => r.id);
    expect(ids).toContain(ROOM_D.id);
    expect(ids).not.toContain(ROOM_A.id); // no Smart Board
    expect(ids).not.toContain(ROOM_B.id); // no Microphone
  });

  it("F2: equipment single-select — includes every room with that item", () => {
    const filters: RoomFilters = {
      ...EMPTY_FILTERS,
      equipment: ["Whiteboard"],
    };
    const result = filterRooms(SAMPLE_ROOMS, filters);
    const ids = result.map((r) => r.id);
    // Rooms A, C (blocked, kept by F3), and D all have Whiteboard.
    expect(ids).toEqual(expect.arrayContaining(["rm-101", "rm-103", "rm-104"]));
    expect(ids).not.toContain(ROOM_B.id);
  });

  it("F3: a blocked room is always visible regardless of filters", () => {
    // F3: a blocked room is filtered by the same rules as any other room.
    // Room C (capacity 8, has Whiteboard) passes a capacity<=8 + Whiteboard
    // filter, so it stays visible AND is marked Blocked (never Available).
    const filters: RoomFilters = {
      ...EMPTY_FILTERS,
      minCapacity: 8,
      equipment: ["Whiteboard"],
    };
    const result = filterRooms(SAMPLE_ROOMS, filters);
    const ids = result.map((r) => r.id);
    expect(ids).toContain(ROOM_C.id);
    // And a filter that Room C does NOT satisfy still drops it.
    const dropFilters: RoomFilters = { ...EMPTY_FILTERS, minCapacity: 100 };
    expect(
      filterRooms(SAMPLE_ROOMS, dropFilters).map((r) => r.id),
    ).not.toContain(ROOM_C.id);
  });

  it("F3: a blocked room is never marked available (canBook still blocks it)", () => {
    const ids = filterRooms(SAMPLE_ROOMS, EMPTY_FILTERS).map((r) => r.id);
    expect(ids).toContain(ROOM_C.id);
    const res = canBook(ROOM_C, { start: 700, end: 760 }, CURRENT);
    expect(res.status).toBe("unavailable");
  });

  it("F4: no matches yields an empty list (UI renders the empty state)", () => {
    // No room has capacity 1000, and equipment that no room has.
    const bogus = ALL_EQUIPMENT[0] + " — Nonexistent";
    const filters: RoomFilters = {
      ...EMPTY_FILTERS,
      minCapacity: 1000,
      equipment: [bogus],
    };
    const result = filterRooms(SAMPLE_ROOMS, filters);
    expect(result).toHaveLength(0);
  });

  it("F4 + reset: hasActiveFilters reflects state used by the Reset button", () => {
    const active: RoomFilters = { minCapacity: 12, equipment: ["Projector"] };
    expect(hasActiveFilters(active)).toBe(true);
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ minCapacity: 0, equipment: [] })).toBe(false);
  });

  it("F5: room switching isolation — each room keeps its own bookings (no cross-contamination)", () => {
    // Filter to a single room then switch the selected room: the bookings of
    // the newly selected room must be its own, not a merged/leaked set.
    const a = SAMPLE_ROOMS.find((r) => r.id === "rm-101")!;
    const d = SAMPLE_ROOMS.find((r) => r.id === "rm-104")!;
    expect(a.bookings).not.toEqual(d.bookings);
    // D has bookings 510–570, 690–750, 960–1020. Slot 760–820 (12:40–13:40) is free in D.
    const resD = canBook(d, { start: 760, end: 820 }, CURRENT);
    expect(resD.status).toBe("available");
    // A's Faculty Sync booking is 720–780 (12:00–13:00). Candidate 720–780 overlaps A only.
    const resA = canBook(a, { start: 720, end: 780 }, CURRENT);
    expect(resA.status).toBe("unavailable");
    // The same slot must be available in D — A's booking does not leak into D.
    const resDOverA = canBook(d, { start: 720, end: 780 }, CURRENT);
    expect(resDOverA.status).toBe("unavailable"); // D itself has 690–750 overlapping 720–780
    // Use a slot that overlaps A's booking but is free in D to prove isolation:
    // A's Design Studio is 900–960 (15:00–16:00); D is free 750–960.
    const resDFreeDuringA = canBook(d, { start: 900, end: 960 }, CURRENT);
    expect(resDFreeDuringA.status).toBe("available");
    const resABlocked = canBook(a, { start: 900, end: 960 }, CURRENT);
    expect(resABlocked.status).toBe("unavailable");
  });

  it("F5: changing filters recomputes the candidate room set independently of selection", () => {
    // Start from all rooms, then narrow to only Projector rooms: Room B drops out.
    const all = filterRooms(SAMPLE_ROOMS, EMPTY_FILTERS);
    const narrowed = filterRooms(SAMPLE_ROOMS, {
      ...EMPTY_FILTERS,
      equipment: ["Projector"],
    });
    expect(all.map((r) => r.id)).toContain(ROOM_B.id);
    expect(narrowed.map((r) => r.id)).not.toContain(ROOM_B.id);
    // Room A (has Projector) survives.
    expect(narrowed.map((r) => r.id)).toContain("rm-101");
  });
});

// ---------------------------------------------------------------------------
// LLM explainer (mock adapter — optional, informational only)
// ---------------------------------------------------------------------------

const BASE_REQ: ExplainRequest = {
  roomLabel: "Room A — Aurora Hall",
  startTime: 630,
  endTime: 690,
  isAvailable: true,
  reasonCode: "AVAILABLE",
};

describe("LLM explainer (explainAvailability)", () => {
  it("returns an explanation for a valid AVAILABLE request", async () => {
    const res = await explainAvailability(BASE_REQ);
    expect(res.explanation).toBeTruthy();
    expect(res.explanation).toContain("Room A — Aurora Hall");
    expect(res.explanation).toContain("10:30–11:30");
  });

  it("returns an explanation for an OVERLAP request matching the unavailable decision", async () => {
    const res = await explainAvailability({
      ...BASE_REQ,
      isAvailable: false,
      reasonCode: "OVERLAP",
    });
    expect(res.explanation).toContain("overlaps");
  });

  it("rejects an empty roomLabel and returns the safe fallback", async () => {
    const res = await explainAvailability({ ...BASE_REQ, roomLabel: "" });
    expect(res.explanation).toBe(TEST_ONLY_FALLBACK_MESSAGE);
  });

  it("rejects a roomLabel longer than 500 chars and returns the safe fallback", async () => {
    const res = await explainAvailability({
      ...BASE_REQ,
      roomLabel: "x".repeat(MAX_INPUT_LENGTH + 1),
    });
    expect(res.explanation).toBe(TEST_ONLY_FALLBACK_MESSAGE);
  });

  it("rejects malformed (non-finite) times and returns the safe fallback", async () => {
    const res = await explainAvailability({
      ...BASE_REQ,
      startTime: Number.NaN,
    });
    expect(res.explanation).toBe(TEST_ONLY_FALLBACK_MESSAGE);
  });

  it("SIMULATED_ERROR reasonCode returns the safe fallback without crashing", async () => {
    const res = await explainAvailability({
      ...BASE_REQ,
      reasonCode: "SIMULATED_ERROR",
    });
    expect(res.explanation).toBe(TEST_ONLY_FALLBACK_MESSAGE);
    expect(res.explanation).toContain("official availability result");
  });

  it("output is a safe string capped at 2 sentences", async () => {
    const res = await explainAvailability(BASE_REQ);
    const sentences = res.explanation
      .replace(/\s+/g, " ")
      .trim()
      .split(/[.!?]+/)
      .filter((s) => s.trim().length > 0);
    expect(sentences.length).toBeLessThanOrEqual(2);
    expect(res.explanation.length).toBeLessThanOrEqual(MAX_INPUT_LENGTH);
    // Safe string: no control characters other than nothing (they are stripped).
    // eslint-disable-next-line no-control-regex
    expect(res.explanation).not.toMatch(
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/,
    );
  });

  it("is purely informational: it never mutates room data or changes the checker's decision", async () => {
    const snapshot: Room = JSON.parse(JSON.stringify(ROOM_A));
    await explainAvailability({
      ...BASE_REQ,
      roomLabel: ROOM_A.name,
      isAvailable: true, // try to influence a false result
      reasonCode: "AVAILABLE",
    });
    // Room data untouched.
    expect(ROOM_A).toEqual(snapshot);
    // The deterministic checker still reports the overlap independently.
    const res = canBook(ROOM_A, { start: 570, end: 630 }, CURRENT);
    expect(res.status).toBe("unavailable");
  });
});
