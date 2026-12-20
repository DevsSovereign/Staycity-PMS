# Request: response shapes for the frontend integration

**From:** PMS frontend
**To:** Backend
**Date:** 2026-12-20
**Related:** `FRONTEND-API-CONTRACT.md`

## Why

The contract defines every request body clearly. For many responses, though, it only
describes them in prose ("the six publication areas, what is outstanding in each…") or
does not mention them at all. The frontend types every response and renders fields by
name, so each screen needs the actual fields before it can be wired to the backend.

The quickest fix for both sides is **an export of the OpenAPI / Swagger document** the
services already validate against, if one exists. Failing that, **one real example
response per endpoint below** (staging data is fine) is enough.

Endpoints whose full shape is already in the contract are not listed here (for example
`/staff/auth/*`, `/hms/context`, `/hms/search`, `/setup/progress`,
`/front-desk/stays/{id}`, `/reservations/calendar`, `/availability`, `/rates/calendar`,
`/finance/overview` and `/reports`).

The list is ordered by the integration phase that needs each endpoint. Phase 2 is blocked
today.

## Phase 2: Setup, publication and dashboard (blocked)

| Endpoint                                     | What the screen shows                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /hms/setup/readiness`                   | Six areas, each with an id, title, status (Not started / In progress / Incomplete / Under review / Complete), a description, a note, the outstanding items, and the module to link to. Also the recommended next step: its kind (recommended, waiting for an external action, automatic publication, StayCity action required), title, description and action. Plus the readiness count (`X of 6`). |
| `GET /hms/publication`                       | Publication status; the payout verification state; the final-checks state (waiting, checking, passed, failed) with each named check and its result (Passed, Unable to verify, Checking, Not started); attempts and next retry; blockers; and the banner, including its `publicationEventId` for dismissing.                                                                                         |
| `GET /hms/setup/records`                     | The opening calendar (dates, confirmed by and at), the agreed terms, and the imported opening bookings.                                                                                                                                                                                                                                                                                             |
| `GET /hms/dashboard`                         | The payload of each section: `occupancy`, `readiness`, `movements`, `preparation`, `maintenance`, `finance`, `alerts`, `setup`. For each one we need the figures, the `state` and `note` envelope, and any list rows (for example the upcoming and overdue movements, the preparation queue, open maintenance work, and attention items with their link).                                           |
| `GET /hms/activities` and `/activities/{id}` | The activity item: module, type, category, title, description, actor, related record, time, and any before/after changes.                                                                                                                                                                                                                                                                           |

## Phase 3: Rooms and inventory

| Endpoint                                          | What the screen shows                                                                                                                                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /hms/inventory/overview`                     | Counts by type, physical state and condition                                                                                                                      |
| `GET /hms/inventory/offers`, `/offers/{id}`       | Every field of an offer: kind, status, approval state, public and internal names, capacity, beds, amenities, images, rates, rules, registered and approved counts |
| `GET /hms/inventory/spaces`, `/spaces/{id}`       | Space: identifier, floor, building, notes, condition, occupancy, `sellingState`, current block, current stay, retirement                                          |
| Space previews (`reclassification`, `retirement`) | `commitments` and `blockers` item shapes                                                                                                                          |
| `POST /hms/inventory/offers/{id}/spaces/preview`  | The numbers it would create, the ones already taken, and the over-limit flag                                                                                      |
| `GET /hms/inventory/restrictions`                 | Restriction item                                                                                                                                                  |
| `GET /hms/inventory/rates`                        | Opening rate and confirmation or proposal state per type                                                                                                          |
| `GET /hms/inventory/amenities`                    | Confirmed as `{ amenities: string[] }`?                                                                                                                           |

## Phase 4: Rates and promotions

| Endpoint                                        | What the screen shows                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `GET /hms/rates/schedules`                      | Schedule row: kind, name, rates, dates, weekdays, status, created by and at, ended |
| `POST /hms/rates/quotes/preview`                | The per-night breakdown, the applied promotion, the totals and the rules checked   |
| `GET /hms/rates/promotions`, `/promotions/{id}` | Promotion with status and revisions                                                |
| `GET /hms/rates/booking-rules`                  | Confirm it matches the `PATCH` body                                                |

## Phase 5: Reservations

| Endpoint                                                             | What the screen shows                                                                                                                                         |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /hms/reservations`                                              | List row: reference, guest, type, room count, dates, nights, source, payment state, status                                                                    |
| `GET /hms/reservations/{id}`                                         | Full reservation: contact, guests, room stays, assignment, ledger summary, guest links, proposals, confirmation email state, cancellation and no-show details |
| `POST /hms/reservations` and `/validate`                             | The created or validated reservation, including pricing                                                                                                       |
| `GET /hms/reservations/events`                                       | Cancellation and no-show record                                                                                                                               |
| `GET /hms/reservations/{id}/proposals`                               | Proposal: status, amounts, expiry                                                                                                                             |
| `POST /cancellations`, `/no-show`, `/late-arrival`, `/reinstatement` | Response of each                                                                                                                                              |

## Phase 6: Front Desk

| Endpoint                                                                                        | What the screen shows                                                                               |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `GET /front-desk/arrivals`, `/departures`, `/in-house`, `/awaiting-assignment`                  | Confirm the row matches the overview's `arrivals[]` item, plus balance, guest counts and room count |
| `GET /front-desk/room-assignment`                                                               | Full payload                                                                                        |
| `POST /check-in`, `/check-out`, `/room-change`, `/late-check-out`, `/extensions` (applied case) | Response of each                                                                                    |
| `GET /front-desk/history`                                                                       | History row                                                                                         |

## Phase 7: Guests and guest requests

| Endpoint                                                         | What the screen shows                                                                         |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `GET /hms/guests`, `/guests/{id}`                                | Guest row and profile: relationship, statistics, current stay, bookings with role and outcome |
| `POST /hms/guests/lookup`                                        | Candidate shape and any ambiguity flag                                                        |
| `GET /hms/guests/{id}/notes`                                     | Note: body, category, author, role, corrected                                                 |
| `GET /hms/guest-requests/categories`, `/guest-requests`, `/{id}` | Enums payload; request with its updates                                                       |

## Phase 8: Housekeeping and maintenance

| Endpoint                                                                                             | What the screen shows                                            |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `GET /housekeeping/overview`, `/assessments`, `/queue`, `/workload`, `/history`, `/readiness-checks` | Each payload; queue task: space, condition, assignee, created at |
| `GET /maintenance/overview`, `/issues`, `/issues/{id}`, `/blocks`, `/history`                        | Each payload; issue detail with notes, evidence and block        |

## Phase 9: Staff, settings, notifications, help and support

| Endpoint                                                                               | What the screen shows                                                    |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `GET /hms/staff`, `/staff/{id}`, `/staff/roles`, `/staff/coverage`                     | Grant: name, email, roles, status, invited and activated dates, activity |
| `GET /hms/settings`                                                                    | The landing areas                                                        |
| `GET /hms/settings/property`, `/stay-policy`, `/history`, `/account`, `/notifications` | Each payload, including the `commercial` block and the history versions  |
| `GET /hms/notifications`                                                               | Notification item, and **the field that carries the unread count**       |
| `GET /hms/help/categories`, `/help/articles`, `/articles/{id}`                         | Article: title, summary, body or steps, updated date, related articles   |
| `GET /hms/support/options`, `/support/cases`, `/cases/{id}`                            | Options payload; case with replies and activity                          |

## Phase 10: Finance and reports

| Endpoint                                                                                                             | What the screen shows                                                               |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /finance/payments`, `/{id}`, `/{id}/receipt`, `/{id}/activity`, `/filters`                                      | Payment row and detail by kind (direct, marketplace, processing, review, corrected) |
| `POST /finance/payments/{id}/correction-preview`                                                                     | The preview figures                                                                 |
| `GET /finance/balances`, `/{reservationId}`                                                                          | Balance row and detail with entries                                                 |
| `GET /finance/refunds`, `/{id}`, `/policy-preview`                                                                   | Refund row and detail; policy preview                                               |
| `GET /finance/commission`, `/payouts`, `/payouts/eligibility`, `/issues` (and each `/{id}`)                          | Row and detail of each                                                              |
| `GET /finance/policies`                                                                                              | Payload                                                                             |
| `GET /reports/overview`, `/occupancy`, `/occupancy/forecast`, `/reservations`, `/rooms`, `/operations`, `/financial` | The cards, series and tables of each report, with the section `state`               |
| `GET /reports/definitions`                                                                                           | Definition item                                                                     |
| `GET /reports/records/{subject}`                                                                                     | Row shape per subject                                                               |
| `GET /reports/exports`, `/{id}`                                                                                      | Export item: status, format, failure reason, retryable                              |

## Small confirmations

1. `GET /hms/notifications`: which field carries the unread count? For now the frontend
   reads `pagination.total` from `?unreadOnly=true&pageSize=1`.
2. `GET /staff/auth/me`: could it include the person's `fullName`? The property picker has
   no other way to show the name.
3. Route ids: the frontend puts backend ids in detail URLs (reservation, guest, space,
   issue), because every detail endpoint takes an id. Please confirm that ids are stable
   and safe to show in URLs.
4. §20.1 says `/api/v1/staff-auth/...`, while §3 says `/api/v1/staff/auth/...`. The
   frontend uses §3.
5. §20.4 says `/front-desk/stays/{stayId}/check-in`, while §6 says `/front-desk/check-in`
   with `reservationId`. The frontend uses §6.
