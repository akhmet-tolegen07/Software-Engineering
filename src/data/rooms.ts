import type { Room } from "@/lib/types";

export const SAMPLE_ROOMS: Room[] = [
  {
    id: "rm-101",
    name: "Room A — Aurora Hall",
    building: "Block A · Floor 1",
    capacity: 24,
    blocked: false,
    equipment: ["Projector", "Whiteboard", "Microphone"],
    bookings: [
      { id: "b1", start: 540, end: 600, label: "Intro to Algorithms" }, // 09:00–10:00
      { id: "b2", start: 720, end: 780, label: "Faculty Sync" }, // 12:00–13:00
      { id: "b3", start: 900, end: 960, label: "Design Studio" }, // 15:00–16:00
    ],
  },
  {
    id: "rm-102",
    name: "Room B — Beacon Hall",
    building: "Block B · Floor 2",
    capacity: 12,
    blocked: false,
    equipment: ["Smart Board", "TV Screen"],
    bookings: [
      { id: "b4", start: 480, end: 540, label: "Morning Seminar" }, // 08:00–09:00
      { id: "b5", start: 840, end: 930, label: "Project Review" }, // 14:00–15:30
    ],
  },
  {
    id: "rm-103",
    name: "Room C — Cypress Hall",
    building: "Block C · Floor 3",
    capacity: 8,
    blocked: true,
    equipment: ["Whiteboard"],
    bookings: [
      { id: "b6", start: 600, end: 660, label: "Maintenance Reserved" },
    ],
  },
  {
    id: "rm-104",
    name: "Room D — Delta Seminar",
    building: "Block D · Floor 4",
    capacity: 8,
    blocked: false,
    equipment: ["Smart Board", "Microphone", "TV Screen", "Whiteboard"],
    bookings: [
      { id: "b7", start: 510, end: 570, label: "Graduate Colloquium" }, // 08:30–09:30
      { id: "b8", start: 690, end: 750, label: "Research Workshop" }, // 11:30–12:30
      { id: "b9", start: 960, end: 1020, label: "Journal Club" }, // 16:00–17:00
    ],
  },
];

/** Unique, sorted list of all equipment across the catalog (for filter UI). */
export const ALL_EQUIPMENT: string[] = Array.from(
  new Set(SAMPLE_ROOMS.flatMap((r) => r.equipment))
).sort();
