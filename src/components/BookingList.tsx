import { CalendarClock } from "lucide-react";
import { minutesToLabel, formatDuration } from "@/lib/availability";
import type { Room } from "@/lib/types";

interface Props {
  room: Room;
}

export function BookingList({ room }: Props) {
  const sorted = [...room.bookings].sort((a, b) => a.start - b.start);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-slate-500" />
        <h4 className="text-sm font-semibold text-slate-700">Existing bookings today</h4>
      </div>

      {room.blocked && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 border border-rose-200">
          This room is blocked and cannot accept new bookings.
        </p>
      )}

      {sorted.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">No existing bookings for this room.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {sorted.map((b) => (
            <li
              key={b.id}
              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
            >
              <span className="font-medium text-slate-700">{b.label}</span>
              <span className="flex items-center gap-2 text-slate-500">
                <span className="tabular-nums">
                  {minutesToLabel(b.start)}–{minutesToLabel(b.end)}
                </span>
                <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {formatDuration(b.end - b.start)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
