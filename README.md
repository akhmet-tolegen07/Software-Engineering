# Smart Campus Room Availability Checker

A lightweight web application and low-code prototype for checking whether a campus study room is available for a requested time window using fictional in-memory booking data. No real personal data (PII), authentication, payment processing, or production databases are used.

## Scope & Acceptance Criteria

- **Scope:** Single fictional campus room (`Smart Room A-101`) with a fixed set of fictional bookings in memory, deterministic validation, interval overlap and room-block checks, and responsive UI across desktop and mobile viewports.
- **AC1:** Requested start time must be in the future.
- **AC2:** Duration must be strictly greater than `0` and at most `120` minutes (`0 < duration <= 120`).
- **AC3:** Intervals overlapping with an existing booking must return `Unavailable`; adjacent non-overlapping intervals (touching endpoints) are allowed.
- **AC4:** A blocked room must return `Unavailable`.
- **AC5:** Clear `Available` / `Unavailable` decision with a reason code and message without mutating existing bookings.
- **AC6:** Invalid or out-of-range inputs return understandable validation feedback.

## Project Structure

- Input validation: checks future start time, duration bounds (`1..120` minutes), and input validity.
- Availability logic: pure read-only evaluation against fictional bookings without mutating state.
- User interface: form/inputs, trigger action, result display, and existing bookings view.
- Tests: unit and boundary tests covering availability, overlap, blocked room, duration limits, and non-mutation.

## Setup & Run Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
