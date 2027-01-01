# Isolated 7001 booking retest

## Failure boundary

Two availability checks and contact updates succeeded. Both create attempts failed before the booking request trace, with no appointment, mutation, or appointment event rows. Google received no booking from those attempts. The previous log category was OTHER, so the specific rejected input is unknown. Do not retain caller arguments or transcripts to diagnose this.

The old creation instructions described a required staff identifier as optional and required the model to repeat an exact UTC instant. The phone agent now sends the reference from the latest exact check. The server binds it to the call, customer, tenant, location, service, professional and instant. A new availability check invalidates the previous reference. A reference does not reserve a time or replace consent, contact collection, or the final scheduling check.

## Evidence and remaining acceptance

The offline suite covers synthetic phone calls, consent, invalid references, calendar errors, and pending writes. The opt-in verify-test-calendar-lifecycle script used the phone agent tools with synthetic contact details and a fresh tenant. It verified one confirmed appointment at 09:00 Denver, read the matching dedicated Google test event, moved the same event to 10:00 and verified cancellation. This bypasses live speech and does not prove the Realtime model will follow instructions.

On the next isolated call, request one available consultation with fictional details. Confirm contact and the exact Mountain time, then end the call after the result. Verify one confirmed row and the matching Google event before testing changes. If the outcome is unclear, check both systems before retrying. Reschedule and cancel only the newly verified test appointment.

## Returning caller

The live creation call produced one confirmed appointment at the requested time. The next call used the same inbound number and location but a different customer ID. The booking call saved a domestic callback number in place of the original +1 number. Exact lookup on the return call created an empty customer, so listing that customer's appointments correctly returned none.

The fix retains the existing +1 identity only when the supplied callback is the same number in domestic or 11-digit form. It does not search other customers by suffix, automatically consolidate existing records, or grant access by name. Both synthetic voice scenarios now perform a second agent lookup after the domestic-format contact update. All 959 offline tests passed, as did both typechecks and the dashboard build.

An existing duplicate needs separate review. A rollback-only trial on a private SQLite copy restored the original booking lookup and verified that the appointment row was unchanged. Keep the current isolated calendar process alive through the move and cancellation because its test-event ownership guard is held in memory. Load the new customer normalization code on the next clean test session. A live return call remains necessary.
