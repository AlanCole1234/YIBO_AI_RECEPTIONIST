# Isolated 7001 booking retest

## Failure boundary

Two availability checks and contact updates succeeded. Both create attempts failed before the booking request trace, with no appointment, mutation, or appointment event rows. Google received no booking from those attempts. The previous log category was OTHER, so the specific rejected input is unknown. Do not retain caller arguments or transcripts to diagnose this.

The old creation instructions described a required staff identifier as optional and required the model to repeat an exact UTC instant. The phone agent now sends the reference from the latest exact check. The server binds it to the call, customer, tenant, location, service, professional and instant. A new availability check invalidates the previous reference. A reference does not reserve a time or replace consent, contact collection, or the final scheduling check.

## Evidence and remaining acceptance

The offline suite covers synthetic phone calls, consent, invalid references, calendar errors, and pending writes. The opt-in verify-test-calendar-lifecycle script used the phone agent tools with synthetic contact details and a fresh tenant. It verified one confirmed appointment at 09:00 Denver, read the matching dedicated Google test event, moved the same event to 10:00 and verified cancellation. This bypasses live speech and does not prove the Realtime model will follow instructions.

On the next isolated call, request one available consultation with fictional details. Confirm contact and the exact Mountain time, then end the call after the result. Verify one confirmed row and the matching Google event before testing changes. If the outcome is unclear, check both systems before retrying. Reschedule and cancel only the newly verified test appointment.
