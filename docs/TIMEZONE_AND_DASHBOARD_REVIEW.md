# Local review: booking timezones and dashboard

## Findings

The AI tool handoff previously accepted model-calculated UTC times and silently replaced a mismatched booking argument with a cached requested time. This could conceal a misunderstanding rather than ask the caller. Local-time parsing also needed explicit protection against daylight-saving gaps and repeated hours. The office view used the UTC date for “today” and did not consistently label displayed timezones.

The original reported Google event was not available for forensic comparison, so these confirmed code defects should not be presented as a proven diagnosis of that particular event. Google calendar display timezone and the appointment's business timezone may differ; the same instant should display at different clock times in different zones.

## Changes

- Business timezone defaults to America/Denver (El Paso) in the default fixture/factory. Existing explicitly saved timezones are preserved.
- Settings → Business offers a searchable IANA timezone selector using the existing backend save path.
- AI availability requests send the requested local date and clock time. The backend calculates UTC using the business timezone, or an explicitly stated caller timezone.
- Booking and rescheduling reject a mismatch with the checked exact request, instead of silently replacing it. A changed business timezone requires a fresh check.
- Nonexistent spring-forward times require clarification. Repeated fall-back times require the caller to choose first or second occurrence. Availability can represent both instants.
- Timestamps remain UTC; display uses the selected location timezone and labels it. Calendar provider tests verify outbound event instants and their round trip.
- Four primary sections: Dashboard, Calendar, AI Receptionist, Settings. Existing pages remain reachable through secondary navigation; technical receptionist controls and diagnostics are under Advanced Settings.
- White and baby-blue responsive styling, prominent booking/calendar actions, and simplified receptionist steps.

## Verification

- Full local suite: 899 passed, 1 skipped across 111 files (110 passed, 1 skipped).
- Backend TypeScript and Vue type checks passed.
- Production dashboard build passed; git diff whitespace check passed.
- Coverage includes booking, availability, rescheduling, cancellation, winter/summer offsets, Denver, Chicago, UTC, Phoenix, Kolkata, daylight-saving gaps/folds, explicit caller timezone, and mocked Google Calendar requests.
- Browser checks: desktop 1440×1000, mobile 390×844; selected Chicago in the disposable local business, saved and reloaded successfully, then restored Denver. Simplified receptionist Next navigation shows Step 2 of 3.
- Live provider test skipped; no real calendar writes or live voice calls performed. No deployment, credential edits, or AWS changes.

## Review locally

From this checkout run:

```sh
pnpm build
./node_modules/.bin/tsx scripts/local-review.mts
```

Open http://127.0.0.1:5185. This preview uses disposable in-memory data and deliberately does not load .env or call Google/OpenAI. Preview login: `review@yibo.test`, password `LocalReviewOnly!2026` (synthetic demo credentials only). The preview may already be running.

Review Dashboard, Settings → Business → Business time zone, Calendar → Book appointment, and AI Receptionist. Real integrations correctly show setup required in this isolated preview.

Before a later approved release, perform a controlled live voice/Google Calendar acceptance test in staging, confirming the spoken clock time, UTC event instant, and calendar display timezone. Existing live business timezone settings have not been changed by this work.
