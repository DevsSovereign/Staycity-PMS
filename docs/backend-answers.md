# Backend answers to the PMS frontend requirements (2026-12-23)

Received from the backend team in reply to the final requirements list. Where these answers and `FRONTEND-API-CONTRACT.md` disagree, these answers win.

## 1. Endpoints

- **`GET /api/v1/hms/options`:** built (31 groups). See §4.
- **`GET /api/v1/reports/exports`:** the route exists. The 500 on staging is an environment fault; re-test after the deploy.

## 2. The user's name

- `GET /staff/auth/me` returns `fullName`.
- `GET /hms/context` returns `actor.name`.
- `GET /hms/settings/account` returns `actorName`.
- `null` means the profile has no name recorded. People set their own with `PATCH /hms/settings/account`.

## 3. Response formats

- **Pagination:** standard `{ items, pagination: { page, pageSize, total, totalPages } }` everywhere.
  - `GET /hms/staff` still sends `pagination.limit`, which is deprecated; read `pageSize`.
  - `GET /hms/support/cases` uses the standard shape, plus `available` and `reason`.
  - `GET /hms/help/articles` returns `items` + `pagination`. The old `articles` key is a duplicate; read `items`. `noResults` means "answered, matched nothing", which is not the same as `available:false`.
- **Money:** every `Decimal` is a JSON number on every endpoint of hms-service, finance-service and reporting-service.
- **Status labels:**
  - Reservation, list and detail: `statusLabel`, `sourceLabel`
  - Room stay (Front Desk rows, reservation detail): `statusLabel`, `sourceLabel`
  - Room: `conditionLabel`, `occupancyLabel`
  - Maintenance issue: `statusLabel`, `severityLabel`
  - A value with no wording yet comes back as the raw value.
  - Payment and refund labels are not provided yet.

## 4. Options: `GET /api/v1/hms/options?groups=a,b`

Response:

```json
{ "groups": { "<group>": [{ "value", "label", "description?", "requiresNote?", "selectable?", "permitted?" }] },
  "unknownGroups": [], "availableGroups": [], "date": "YYYY-MM-DD", "timezone": "Africa/Lagos" }
```

- **Request:** omit `groups` to get everything.
- **Unknown groups:** they come back in `unknownGroups` and the rest are still served. Asking for only unknown groups is a 422.
- **`requiresNote: true`:** collect a note.
- **`selectable: false`:** label the value but don't offer it.
- **`finance.refundBases`:** each basis carries `permitted` for the caller; grey out the false ones.
- **`reservation.sources`:** only `DIRECT`, `WALK_IN` and `OPENING_CALENDAR` are selectable, and staff create and validate accept only those.
- **`reservation.guestLimits`:** adults 1–20, children 0–20, rooms 1–30.
- **`inventory.registrationLimits`:** `maxPerBatch: 500`.
- **Validation:** `reason` and `method` fields still accept free text. Tell the backend per endpoint once the option `value` is sent, and they will tighten that endpoint.
- **Groups:**
  - Reservation: `reservation.cancellationReasons`, `reservation.paymentMethods`, `reservation.sources`, `reservation.guestLimits`
  - Front Desk: `frontDesk.paymentMethods`, `frontDesk.lateCheckOutReasons`, `frontDesk.roomChangeReasons`, `frontDesk.extensionReasons`, `frontDesk.departureNoteMethods`, `frontDesk.departureNoteOutcomes`
  - Inventory: `inventory.bedTypes`, `inventory.extraBedTypes`, `inventory.services`, `inventory.accommodationRules`, `inventory.unitTypes`, `inventory.offerRetirementReasons`, `inventory.spaceRetirementReasons`, `inventory.sellingPauseReasons`, `inventory.photoLimits`, `inventory.registrationLimits`
  - Maintenance: `maintenance.blockReasons`
  - Settings: `settings.checkInTimes`, `settings.checkInCutOffTimes`, `settings.lateCheckOutUntilTimes`, `settings.preparationMinutes`
  - Booking rules: `bookingRules.sameDayCutOffTimes`, `bookingRules.minimumStayNights`, `bookingRules.advanceWindowDays`
  - Shared: `common.phoneCountryCodes`
  - Finance: `finance.receiptMethods`, `finance.refundBases`

## 5. Response shapes

There is no OpenAPI export yet. The field lists in these answers are authoritative.

## 6. Test data

Create test records on Ocean View Hotel Space (`STC-P-273100`) using the normal flows. Role logins are an operational request that is still open.

## 7. Data gaps (built)

- **Front Desk rows** (arrivals, departures, in-house) add:
  - `source`, `sourceLabel`, `currency`
  - `balance`, `balanceOutstanding`. The balance is the reservation's own, shown on each of its rows.
  - `expectedArrivalTime` (`HH:MM` or null), `statusLabel`
  - `assignedRoom.condition`, `assignedRoom.conditionLabel`
  - The arrivals list is ordered by `expectedArrivalTime`, with unknown times last.
- **`expectedArrivalTime` on reservations:** new, nullable. Send it on `POST /hms/reservations` and change it with `PATCH /hms/reservations/{id}/contact`.
- **Uploads:** `POST /upload/property-assets`. This is a gateway path outside `/api/v1`.
  - Staff session; `multipart/form-data`, field `files`; up to 10 files of 5 MB each; images and PDF.
  - Returns `{ files: [{ url, filename, originalName, mimeType, sizeBytes }] }`.
  - Files are public with unguessable names, so don't upload anything confidential. Send the returned URL to the HMS endpoint.
- **Maintenance filters:** `search`, `technicianId` and `blockId` on `GET /hms/maintenance/issues`, `/history` and `/history/export`.
  - Issue search covers reference, title, description, facility location, technician name and room identifier.
- **Property-local `date`:** on the dashboard, Front Desk overview and lists, housekeeping overview, maintenance overview and issue list, inventory overview, reservation detail and the guest list. The dashboard and options also return `timezone`.
  - The Front Desk overview also has `countedForUtcDate`.

## 8. Confirmations

- `POST /hms/guest-requests/{id}/route`: `{ team, note }`.
- `POST /hms/guest-requests/{id}/escalation`: `{ reason, detail?, supportCaseId?, supportCaseReference? }`. It is strict.
  - `reason` is one of `UNABLE_TO_FULFIL`, `REQUIRES_SUPPORT_INTERVENTION`, `GUEST_COMPLAINT_NEEDS_FOLLOW_UP`, `BOOKING_OR_PAYMENT_DECISION`, `OTHER`.
  - It raises no support case: raise one with `POST /support/cases` first and pass its reference.
- `POST /finance/payments/{id}/discrepancy-reports`: `{ reportedAmount, note (3–1000 chars), evidenceReference? }`.
  - The backend computes the discrepancy.
  - Marketplace payments are rejected.
  - It changes no amount; it opens a management issue.
- **Paths:** `/staff/auth/...`, and `POST /front-desk/check-in` with `reservationId` and `stays[]`.
- **IDs:** reservation, guest, space and issue IDs are UUID v4, stable and safe to put in URLs.

## Open items on the backend side

1. Staging logins, one per role.
2. The OpenAPI export.
3. A Flutterwave test key on staging (Host subscription checkout only).
4. Tightening the option validators once the frontend sends `value`.
