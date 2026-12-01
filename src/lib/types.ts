export interface Booking {
  id: string;
  start: number; // minutes since midnight (0–1440)
  end: number;   // exclusive boundary (minutes since midnight)
  label: string; // who/what the booking is for (fictional)
}

export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
  equipment: string[];
  bookings: Booking[];
}

export interface Interval {
  start: number;
  end: number;
}

export type AvailabilityResult =
  | { status: "available" }
  | {
      status: "unavailable";
      reasons: string[];
    };

export const DAY_MINUTES = 1440;
export const MAX_BOOKING_MINUTES = 120;
