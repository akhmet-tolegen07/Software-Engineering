import type { Room } from "@/lib/types";

export interface RoomFilters {
  /** Minimum number of attendees the room must seat (F1). null/0 = no constraint. */
  minCapacity: number | null;
  /** Equipment the room must contain ALL of (F2). Empty = no constraint. */
  equipment: string[];
}

export const EMPTY_FILTERS: RoomFilters = {
  minCapacity: null,
  equipment: [],
};

/**
 * F1: room capacity must be >= requested attendees.
 * F2: room must contain every selected equipment item.
 * F3: blocked rooms are filtered by the same rules as any other room; they are
 *      never hidden *because* they are blocked, and when shown they must be
 *      marked Blocked (a display concern) and canBook must reject them (AC3).
 * F4: when nothing matches, callers render an empty state with a reset button.
 *
 * Returns the subset of `rooms` matching the active filters, preserving order.
 */
export function filterRooms(rooms: Room[], filters: RoomFilters): Room[] {
  const minCapacity = filters.minCapacity ?? 0;
  return rooms.filter((room) => {
    if (room.capacity < minCapacity) return false; // F1
    if (filters.equipment.length > 0) {
      const hasAll = filters.equipment.every((item) =>
        room.equipment.includes(item)
      );
      if (!hasAll) return false; // F2
    }
    return true;
  });
}

/** True when any filter is actively constraining the list. */
export function hasActiveFilters(filters: RoomFilters): boolean {
  return (filters.minCapacity ?? 0) > 0 || filters.equipment.length > 0;
}
