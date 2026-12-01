import { useEffect, useMemo, useState } from "react";
import { Clock, ArrowRight, Building2, Sparkles, SearchX } from "lucide-react";
import { SAMPLE_ROOMS, ALL_EQUIPMENT } from "@/data/rooms";
import { canBook } from "@/utils/booking";
import { filterRooms, EMPTY_FILTERS, type RoomFilters } from "@/utils/filterRooms";
import { labelToMinutes, minutesToLabel } from "@/lib/availability";
import type { AvailabilityResult, Interval } from "@/lib/types";
import { RoomSelector } from "@/components/RoomSelector";
import { FilterControls } from "@/components/FilterControls";
import { Timeline } from "@/components/Timeline";
import { BookingList } from "@/components/BookingList";
import { ResultPanel } from "@/components/ResultPanel";
import { ExplainerPanel } from "@/components/ExplainerPanel";
import type { ReasonCode } from "@/utils/llmExplainer";

const DEFAULT_CURRENT = 555; // 09:15 — fictional "now"

// Derives a structured reason code from the deterministic result so the mock
// LLM explainer receives clean input. The checker remains the source of truth.
function deriveReasonCode(
  result: AvailabilityResult,
  candidate: Interval,
  currentMinutes: number
): ReasonCode {
  if (result.status === "available") return "AVAILABLE";
  const reasons = result.reasons.join(" ");
  if (reasons.includes("blocked")) return "BLOCKED_ROOM";
  if (reasons.includes("cannot be longer than")) return "TOO_LONG";
  if (reasons.includes("Overlaps existing booking")) return "OVERLAP";
  if (reasons.includes("Start time must be earlier")) return "INVALID_TIME";
  if (reasons.includes("later than the current time")) return "STARTS_IN_PAST";
  if (reasons.includes("must fall within the day")) return "INVALID_TIME";
  if (candidate.start <= currentMinutes) return "STARTS_IN_PAST";
  return "INVALID_TIME";
}

function App() {
  const [filters, setFilters] = useState<RoomFilters>(EMPTY_FILTERS);
  const [roomId, setRoomId] = useState(SAMPLE_ROOMS[0].id);
  const [startTime, setStartTime] = useState("10:30");
  const [endTime, setEndTime] = useState("11:30");
  const [currentMinutes] = useState(DEFAULT_CURRENT);

  // F1 + F2: derived filtered list (F3 keeps blocked rooms visible)
  const filteredRooms = useMemo(() => filterRooms(SAMPLE_ROOMS, filters), [filters]);

  // If the currently selected room is no longer in the filtered list, fall back
  // to the first available room (F5: keep result + bookings consistent).
  const room = useMemo(() => {
    const found = filteredRooms.find((r) => r.id === roomId) ?? filteredRooms[0];
    return found ?? SAMPLE_ROOMS[0];
  }, [filteredRooms, roomId]);

  // F5: when the selected room falls out of the filtered set, move selection.
  useEffect(() => {
    if (room.id !== roomId) {
      setRoomId(room.id);
    }
  }, [room.id, roomId]);

  const startMin = labelToMinutes(startTime);
  const endMin = labelToMinutes(endTime);

  const candidate: Interval = useMemo(
    () =>
      startMin !== null && endMin !== null
        ? { start: startMin, end: endMin }
        : { start: -1, end: -1 },
    [startMin, endMin]
  );

  // F5: result recomputes whenever room (selection/filter change) or time changes.
  const result: AvailabilityResult | null = useMemo(() => {
    if (startMin === null || endMin === null) return null;
    return canBook(room, candidate, currentMinutes);
  }, [room, startMin, endMin, candidate, currentMinutes]);

  const startError = startMin === null ? "Enter a valid time like 09:00." : null;
  const endError = endMin === null ? "Enter a valid time like 10:00." : null;

  const noMatches = filteredRooms.length === 0;

  const resetFilters = () => setFilters(EMPTY_FILTERS);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 to-slate-200">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">
                Smart Campus Room Availability Checker
              </h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                Check whether a room is free for your requested time slot.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Current time banner */}
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Clock className="h-4 w-4 shrink-0" />
          <span>
            Current time (sample): <strong className="font-semibold">{minutesToLabel(currentMinutes)}</strong>. Booking start must be later than this.
          </span>
        </div>

        {/* Step 1: Filter + room selection */}
        <section className="mb-6">
          <div className="mb-3 flex items-center gap-2">
            <StepBadge>1</StepBadge>
            <h2 className="text-sm font-semibold text-slate-700">Select a room</h2>
          </div>

          <div className="mb-3">
            <FilterControls
              filters={filters}
              allEquipment={ALL_EQUIPMENT}
              onChange={setFilters}
              onReset={resetFilters}
              matchCount={filteredRooms.length}
            />
          </div>

          {noMatches ? (
            // F4: empty state
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
              <SearchX className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                No rooms match the selected filters.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try lowering the minimum capacity or removing some equipment requirements.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
              >
                <RotateCcwInline /> Reset filters
              </button>
            </div>
          ) : (
            <RoomSelector rooms={filteredRooms} selectedId={room.id} onSelect={setRoomId} />
          )}
        </section>

        {/* Step 2: Time input */}
        <section className="mb-6">
          <div className="mb-3 flex items-center gap-2">
            <StepBadge>2</StepBadge>
            <h2 className="text-sm font-semibold text-slate-700">Enter your requested time</h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <TimeField
                label="Start time"
                value={startTime}
                onChange={setStartTime}
                error={startError}
                hint="Format HH:MM, 00:00–24:00"
              />
              <TimeField
                label="End time"
                value={endTime}
                onChange={setEndTime}
                error={endError}
                hint="Must be after start time"
              />
            </div>

            <div className="mt-5">
              <Timeline value={candidate} currentMinutes={currentMinutes} />
            </div>

            {/* Quick presets */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Quick fill:</span>
              {[
                { s: "10:30", e: "11:30" },
                { s: "13:00", e: "14:00" },
                { s: "16:00", e: "17:30" },
              ].map((p) => (
                <button
                  key={`${p.s}-${p.e}`}
                  type="button"
                  onClick={() => {
                    setStartTime(p.s);
                    setEndTime(p.e);
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                >
                  {p.s}–{p.e}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Step 3: Result */}
        <section className="mb-6">
          <div className="mb-3 flex items-center gap-2">
            <StepBadge>3</StepBadge>
            <h2 className="text-sm font-semibold text-slate-700">Availability result</h2>
          </div>
          <ResultPanel result={result} candidate={candidate} room={room} />

          {/* Optional AI explanation — informational only, never changes the result */}
          <ExplainerPanel
            request={
              result
                ? {
                    roomLabel: room.name,
                    startTime: candidate.start,
                    endTime: candidate.end,
                    isAvailable: result.status === "available",
                    reasonCode: deriveReasonCode(result, candidate, currentMinutes),
                  }
                : null
            }
          />
        </section>

        {/* Existing bookings (F5: refreshes with the selected room) */}
        <section className="mb-2">
          <BookingList room={room} />
        </section>

        <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Sparkles className="h-3.5 w-3.5" />
          Uses fictional sample data only · No booking is created · Read-only check
        </p>
      </main>
    </div>
  );
}

function StepBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
      {children}
    </span>
  );
}

function RotateCcwInline() {
  // Tiny inline reset icon kept local so the empty state stays self-contained.
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error: string | null;
  hint: string;
}

function TimeField({ label, value, onChange, error, hint }: TimeFieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <div className="relative">
        <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={[
            "w-full rounded-lg border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition-colors",
            error
              ? "border-rose-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
              : "border-slate-200 focus:border-sky-400 focus:ring-2 focus:ring-sky-100",
          ].join(" ")}
        />
      </div>
      {error ? (
        <span className="mt-1 flex items-center gap-1 text-xs text-rose-600">
          <ArrowRight className="h-3 w-3" /> {error}
        </span>
      ) : (
        <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>
      )}
    </label>
  );
}

export default App;
