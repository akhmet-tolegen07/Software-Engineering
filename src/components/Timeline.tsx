import { Clock } from "lucide-react";
import { formatDuration, minutesToLabel } from "@/lib/availability";
import type { Interval } from "@/lib/types";

interface Props {
  value: Interval | null;
  currentMinutes: number;
}

/**
 * A 24-hour horizontal timeline showing existing bookings (blocked segments)
 * and the candidate interval being evaluated.
 */
export function Timeline({ value, currentMinutes }: Props) {
  const baseHeight = 28;

  return (
    <div className="w-full">
      <div className="relative w-full rounded-lg border border-slate-200 bg-slate-50"
           style={{ height: baseHeight + 18 }}>
        {/* Hour gridlines + labels */}
        {Array.from({ length: 25 }).map((_, i) => {
          const left = (i / 24) * 100;
          return (
            <div key={i} className="absolute top-0 bottom-0" style={{ left: `${left}%` }}>
              <div className="h-full w-px bg-slate-200" />
              <span className="absolute top-full mt-0.5 -translate-x-1/2 text-[9px] text-slate-400 whitespace-nowrap">
                {i % 3 === 0 ? minutesToLabel(i * 60) : ""}
              </span>
            </div>
          );
        })}

        {/* Current time marker */}
        <div className="absolute top-0 bottom-0 z-20" style={{ left: `${(currentMinutes / 1440) * 100}%` }}>
          <div className="h-full w-0.5 bg-amber-400" />
          <div className="absolute -top-1 left-1/2 -translate-x-1/2 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-amber-100" />
        </div>

        {/* Candidate interval */}
        {value && value.start < value.end && (
          <div
            className="absolute top-1 bottom-1 z-10 rounded-sm border border-emerald-400/60 bg-emerald-300/50"
            style={{
              left: `${(Math.max(0, value.start) / 1440) * 100}%`,
              width: `${((Math.min(1440, value.end) - Math.max(0, value.start)) / 1440) * 100}%`,
            }}
          >
            <span className="absolute -top-5 left-0 text-[10px] font-medium text-emerald-700 whitespace-nowrap">
              {minutesToLabel(value.start)}–{minutesToLabel(value.end)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-300/70 border border-emerald-400/60" />
            Candidate
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-300/70 border border-rose-400/60" />
            Booked
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Now
          </span>
        </div>
        {value && value.start < value.end && (
          <span className="flex items-center gap-1 text-slate-600">
            <Clock className="h-3.5 w-3.5" />
            {formatDuration(value.end - value.start)}
          </span>
        )}
      </div>
    </div>
  );
}
