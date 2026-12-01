import { Calendar, CheckCircle2, Clock3, MapPin, Users, XCircle, Wrench } from "lucide-react";
import type { Room } from "@/lib/types";

interface Props {
  rooms: Room[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function RoomSelector({ rooms, selectedId, onSelect }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => {
        const active = room.id === selectedId;
        return (
          <button
            key={room.id}
            type="button"
            onClick={() => onSelect(room.id)}
            className={[
              "group relative text-left rounded-xl border p-4 transition-all duration-200",
              active
                ? "border-sky-500 bg-sky-50/70 ring-2 ring-sky-200 shadow-sm"
                : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm",
            ].join(" ")}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Calendar
                  className={active ? "h-4 w-4 text-sky-600" : "h-4 w-4 text-slate-400"}
                />
                <h3
                  className={active ? "text-sm font-semibold text-sky-900" : "text-sm font-semibold text-slate-700"}
                >
                  {room.name}
                </h3>
              </div>
              {active && <CheckCircle2 className="h-4 w-4 text-sky-600" />}
            </div>

            <dl className="mt-3 space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> {room.building}
              </div>
              <div className="flex items-center gap-1.5 text-slate-500">
                <Users className="h-3.5 w-3.5" /> {room.capacity} seats
              </div>
              <div className="flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" />
                {room.blocked ? (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                    <XCircle className="h-3 w-3" /> Blocked
                  </span>
                ) : (
                  <span className="text-slate-500">
                    {room.bookings.length} existing booking{room.bookings.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </dl>

            {room.equipment.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Wrench className={active ? "h-3 w-3 text-sky-500" : "h-3 w-3 text-slate-400"} />
                {room.equipment.map((item) => (
                  <span
                    key={item}
                    className={[
                      "rounded-full px-2 py-0.5 text-[10px] font-medium",
                      active
                        ? "bg-sky-100 text-sky-700"
                        : "bg-slate-100 text-slate-600",
                    ].join(" ")}
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
