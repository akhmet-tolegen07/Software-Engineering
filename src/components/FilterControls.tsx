import { Users, Wrench, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { RoomFilters } from "@/utils/filterRooms";
import { hasActiveFilters } from "@/utils/filterRooms";

interface Props {
  filters: RoomFilters;
  allEquipment: string[];
  onChange: (next: RoomFilters) => void;
  onReset: () => void;
  matchCount: number;
}

export function FilterControls({
  filters,
  allEquipment,
  onChange,
  onReset,
  matchCount,
}: Props) {
  const toggleEquipment = (item: string) => {
    const set = new Set(filters.equipment);
    if (set.has(item)) set.delete(item);
    else set.add(item);
    onChange({ ...filters, equipment: Array.from(set).sort() });
  };

  const active = hasActiveFilters(filters);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-700">Filter rooms</h3>
        </div>
        {active && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            Reset filters
          </button>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* F1: minimum capacity */}
        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Users className="h-3.5 w-3.5" />
            Minimum capacity (attendees)
          </span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={filters.minCapacity ?? ""}
            onChange={(e) => {
              const v = e.target.value.trim();
              const n = v === "" ? null : Math.max(0, Math.floor(Number(v)));
              onChange({ ...filters, minCapacity: Number.isFinite(n as number) ? n : null });
            }}
            placeholder="Any"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-colors focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
          />
          <span className="mt-1 block text-[11px] text-slate-400">
            Shows only rooms that can seat at least this many people.
          </span>
        </label>

        {/* F2: equipment */}
        <fieldset className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Wrench className="h-3.5 w-3.5" />
            Equipment (must have all selected)
          </span>
          <div className="flex flex-wrap gap-2">
            {allEquipment.map((item) => {
              const checked = filters.equipment.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleEquipment(item)}
                  aria-pressed={checked}
                  className={[
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    checked
                      ? "border-sky-500 bg-sky-50 text-sky-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                  ].join(" ")}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <p className="mt-4 text-[11px] text-slate-400">
        {matchCount} room{matchCount === 1 ? "" : "s"} match the current filters.
      </p>
    </div>
  );
}
