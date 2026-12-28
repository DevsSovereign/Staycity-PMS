# Request: form options endpoint

**From:** PMS frontend
**To:** Backend
**Date:** 2026-12-20
**Related:** `FRONTEND-API-CONTRACT.md`

## Why

The frontend now loads all of its data from the backend. Several dropdowns still have
no endpoint, so their values are hard-coded in the frontend. This document lists every
one of them, with the values used today, so the backend can own them.

The contract already serves some lists, and those are **not** part of this request:

- amenities (`GET /hms/inventory/amenities`)
- guest request categories (`GET /hms/guest-requests/categories`)
- support options (`GET /hms/support/options`)
- staff roles (`GET /hms/staff/roles`)
- report periods (`GET /reports`)
- metric definitions (`GET /reports/definitions`)
- help categories (`GET /hms/help/categories`)
- payment filters (`GET /finance/payments/filters`)

## Proposed endpoint

```
GET /api/v1/hms/options?groups=reservation.cancellationReasons,frontDesk.roomChangeReasons
x-property-id: <uuid>
```

Leave out `groups` to get every group. The answer may differ per property, for example
when a property type or a policy narrows a list.

```json
{
  "success": true,
  "data": {
    "reservation.cancellationReasons": [
      { "value": "GUEST_REQUESTED", "label": "Guest requested cancellation" },
      { "value": "OTHER", "label": "Other", "requiresNote": true }
    ],
    "settings.checkInTimes": [{ "value": "12:00", "label": "12:00 PM" }]
  }
}
```

Each option has this shape:

| Field          | Type              | Notes                                                     |
| -------------- | ----------------- | --------------------------------------------------------- |
| `value`        | string or number  | What the frontend sends back                              |
| `label`        | string            | What the frontend displays                                |
| `description`  | string, optional  | Helper text under the option                              |
| `requiresNote` | boolean, optional | When true, the frontend makes the free-text note required |

The endpoint that receives the choice should accept the `value` and validate it against
this same list. That way the list and the check cannot drift apart.

## Groups requested

### Reservations

| Group                             | Used on                                                          | Current values                                                                                                                                                                                                                                                                                 |
| --------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reservation.cancellationReasons` | Reservation details → Cancel                                     | Guest requested cancellation · Duplicate booking · Payment not received · Change of travel plans · Property unable to host · Other                                                                                                                                                             |
| `reservation.paymentMethods`      | New reservation → Booking and payment                            | Bank transfer · Card · Cash · POS                                                                                                                                                                                                                                                              |
| `reservation.paymentTerms`        | New reservation → Booking and payment                            | Pay on arrival · Deposit received · Paid in full (`PAY_ON_ARRIVAL`, `DEPOSIT`, `FULL_PAYMENT`)                                                                                                                                                                                                 |
| `reservation.sources`             | New reservation (staff-selectable sources only) and list filters | Labels for `MARKETPLACE`, `DIRECT`, `WALK_IN`, `OPENING_CALENDAR`, `SPREADSHEET_IMPORT`, `UNKNOWN`. Today we show: StayCity Marketplace · Phone booking · Walk-in · Property website · Booking.com. **Please confirm whether phone, website and Booking.com still exist as separate sources.** |
| `reservation.guestLimits`         | New reservation → Stay; Modify reservation                       | Not a list. It is the limits: adults 1–20, children 0–20, rooms 1–10 (modify: children 0–4, rooms up to 5). Return as `{ adults: {min,max}, children: {min,max}, rooms: {min,max} }`                                                                                                           |

### Front Desk

| Group                                 | Used on                                                      | Current values                                                                                           |
| ------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `frontDesk.paymentMethods`            | Check-in and check-out → Record payment                      | Cash · Bank transfer · POS (Card on departures)                                                          |
| `frontDesk.lateCheckOutReasons`       | Stay details → Late check-out                                | Guest request · Flight or travel delay · Business meeting · Medical reason · Other                       |
| `frontDesk.roomChangeReasons`         | Stay details → Change room                                   | Guest request · Maintenance issue · Housekeeping issue · Upgrade · Other                                 |
| `frontDesk.extensionReasons`          | Stay details → Extend stay                                   | Free text today (default "Guest requested one additional night."). A list would be welcome.              |
| `frontDesk.departureFollowUpMethods`  | Departures → Overdue follow-up (now sent as `departureNote`) | Phone call · SMS · Email · In person                                                                     |
| `frontDesk.departureFollowUpOutcomes` | Same                                                         | No response · Guest confirmed departure · Guest still occupying room · Guest requested more time · Other |

### Rooms and inventory

| Group                              | Used on                                                                   | Current values                                                                                                                                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `inventory.bedTypes`               | Room type create and edit → Bed configuration (`bedConfiguration[].type`) | King bed · Queen bed · Double bed · Twin bed · Single bed                                                                                                                                                                                |
| `inventory.extraBedTypes`          | Same → Additional bed                                                     | None · Sofa bed · Single bed · Rollaway bed · Baby cot                                                                                                                                                                                   |
| `inventory.services`               | Room type → Included services                                             | Hotel: Daily housekeeping · Housekeeping on request · Breakfast included · Room service · Laundry service · Airport pickup. Shortlet: Housekeeping on request · Daily housekeeping · Laundry service · Airport pickup · Grocery delivery |
| `inventory.accommodationRules`     | Room type → Accommodation rules                                           | Hotel: No smoking · No parties or events in the room · No pets · Quiet hours from 10:00 pm · No visitors after 10:00 pm. Shortlet: No parties or events · No smoking · No pets · Quiet hours from 10:00 pm · No visitors after 10:00 pm  |
| `inventory.photoLabels`            | Room type → Photos (label on each image)                                  | Bedroom · Second bedroom · Bathroom · Work area · Balcony · Seating area · Living area · Dining area · Wardrobe · View · Entrance                                                                                                        |
| `inventory.photoLimits`            | Room type → Photos                                                        | Not a list: `{ min: 7, max: 15 }`                                                                                                                                                                                                        |
| `inventory.unitTypes`              | Shortlet unit offer → Unit type                                           | Apartment / Flat · Penthouse · Studio · Duplex · Townhouse · Villa                                                                                                                                                                       |
| `inventory.offerRetirementReasons` | Room type → Retire                                                        | Accommodation no longer offered · Merged into another room type · Converted to another use · Permanent closure                                                                                                                           |
| `inventory.spaceRetirementReasons` | Physical room → Retire                                                    | Permanent conversion to office · Permanent conversion to storage · Merged with another room · Structural change · Long-term unusable                                                                                                     |
| `inventory.sellingPauseReasons`    | Blocks → Stop selling                                                     | Operational sales pause · Rate or content update · Overbooking protection · Group or event hold                                                                                                                                          |
| `inventory.registrationLimits`     | Register rooms                                                            | Not a list: `{ maxPerBatch: 200 }` for rooms, `{ maxPerBatch: 50 }` for shortlet units                                                                                                                                                   |

**Amenities:** `GET /hms/inventory/amenities` returns one list. The frontend currently
uses different lists for hotel rooms and shortlet units (shortlet adds Kitchen, Washing
machine, Dishwasher and Parking). Please confirm that the single list covers both, or
let it take `?kind=`.

### Maintenance and blocks

| Group                      | Used on                       | Current values                                                                                                                                                            |
| -------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maintenance.blockReasons` | Block dates (rooms and units) | Owner / private use · Renovation · Temporary closure · Operational closure · Other closure. The backend takes `reason` as free text; a list keeps the reports consistent. |
| `maintenance.severities`   | Report issue                  | Labels for `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` (Low · Medium · High · Critical)                                                                                           |

### Settings

| Group                             | Used on                                  | Current values                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settings.checkInTimes`           | Stay policies → Check-in window opens    | 12:00 to 18:00, every 30 minutes                                                                                                                                                                                                                                                                                                                                                                   |
| `settings.checkInCutOffTimes`     | Stay policies → Check-in cut-off         | 10:00 to 24:00, hourly                                                                                                                                                                                                                                                                                                                                                                             |
| `settings.lateCheckOutUntilTimes` | Stay policies → Late check-out until     | Not shown today; `lateCheckOutUntil` is new in the contract                                                                                                                                                                                                                                                                                                                                        |
| `settings.preparationMinutes`     | Stay policies → Room preparation window  | 30 · 45 · 60 · 90 · 120 · 150 · 180                                                                                                                                                                                                                                                                                                                                                                |
| `settings.noShowGraceMinutes`     | Stay policies                            | Not a list: `{ min: 120 }` (the floor the contract states)                                                                                                                                                                                                                                                                                                                                         |
| `settings.houseRuleSuggestions`   | Property → House rules                   | Today a fixed form: Smoking (Not permitted indoors · Not permitted · Permitted in designated areas), Pets and Parties (Not permitted · Permitted on request · Permitted), Quiet hours (free text), Additional rules (free text). The contract stores `houseRules: string[]` plus `quietHoursFrom`/`quietHoursTo`, so the frontend will switch to a list. Suggested rules to pick from are welcome. |
| `bookingRules.sameDayCutOffTimes` | Booking rules → Same-day cut-off         | 12:00 to 23:00, hourly                                                                                                                                                                                                                                                                                                                                                                             |
| `bookingRules.minimumStayNights`  | Booking rules; opening rate confirmation | 1–7 (setup) and 1–30 (operational)                                                                                                                                                                                                                                                                                                                                                                 |
| `bookingRules.advanceWindowDays`  | Booking rules → Latest check-in          | 30 · 60 · 90 · 180 · 365                                                                                                                                                                                                                                                                                                                                                                           |

The contract's booking rules have no **earliest check-in** field. The frontend shows
1 · 2 · 3 · 7 · 14 days today. Please confirm whether it is dropped or is still to come.

### Shared

| Group                      | Used on                                            | Current values                                                                                                                     |
| -------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `common.phoneCountryCodes` | Every phone field (guest, reservation, technician) | +234 · +233 · +254 · +27 · +44 · +1. Please return `{ value: "+234", label: "Nigeria (+234)" }` with the property's country first. |

### Finance

| Group                    | Used on                       | Current values                                                                                                                                                                  |
| ------------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `finance.receiptMethods` | Record payment; record refund | `CASH`, `BANK_TRANSFER`, `POS`, `CARD`, `CHEQUE`, `MOBILE_MONEY`, with labels, and with `requiresReference: true` on every method except cash (the rule stated in contract §16) |
| `finance.refundBases`    | Refunds → Record entitlement  | Labels for `BOOKED_TERMS`, `CANCELLATION`, `AMENDMENT`, `AUTHORISED_DECISION`, `EARLY_DEPARTURE`, `NO_SHOW`, `DEFERRED_PAYMENT`, with a flag for those this caller may use      |

## Optional: status labels on records

The subscription endpoints already return `stateLabel` next to `state`. Doing the same on
the other records (reservation, stay, space condition, issue, payment and refund
statuses) would let the frontend show the backend's wording everywhere, without keeping
its own label table. Example: `"status": "CHECKED_IN", "statusLabel": "Checked in"`.
If this is not planned, the frontend will keep a single label map per enum.

## Until this ships

The frontend will build every one of these dropdowns from `GET /hms/options`. While a
group is missing, that field is shown as a free-text input. That works because the
contract accepts `reason` as text everywhere listed above. No values will be hard-coded
in the meantime.
