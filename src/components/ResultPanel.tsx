import { CheckCircle2, XCircle } from "lucide-react";
import type { AvailabilityResult } from "@/lib/types";
import { minutesToLabel, formatDuration } from "@/lib/availability";
import type { Interval, Room } from "@/lib/types";

interface Props {
  result: AvailabilityResult | null;
  candidate: Interval;
  room: Room;
}

export function ResultPanel({ result, candidate, room }: Props) {
  if (!result) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
        <p className="text-sm text-slate-400">
          Pick a room and enter a start and end time to see the availability result.
        </p>
      </div>
    );
  }

  const available = result.status === "available";
  const duration = Math.max(0, candidate.end - candidate.start);

  return (
    <div
      className={[
        "rounded-xl border p-5 transition-colors duration-200",
        available
          ? "border-emerald-200 bg-emerald-50"
          : "border-rose-200 bg-rose-50",
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        {available ? (
          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
        ) : (
          <XCircle className="h-6 w-6 text-rose-600" />
        )}
        <div>
          <p
            className={[
              "text-base font-semibold",
              available ? "text-emerald-800" : "text-rose-800",
            ].join(" ")}
          >
            {available ? "Available" : "Unavailable"}
          </p>
          <p className={["text-xs", available ? "text-emerald-700/80" : "text-rose-700/80"].join(" ")}>
            {room.name} · {minutesToLabel(candidate.start)}–{minutesToLabel(candidate.end)} · {formatDuration(duration)}
          </p>
        </div>
      </div>

      {!available && (
        <div className="mt-4 border-t border-rose-200/60 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-600">
            Why this time isn't available
          </p>
          <ul className="space-y-1.5">
            {result.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-rose-700">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-rose-500" />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {available && (
        <p className="mt-3 border-t border-emerald-200/60 pt-3 text-xs text-emerald-700">
          This time slot is valid and does not conflict with existing bookings. No booking is created —
          this is a read-only availability check.
        </p>
      )}
    </div>
  );
}
