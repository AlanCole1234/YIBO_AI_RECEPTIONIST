# YIBO phone test

**Use only the test line and fictional details.** Wait for the operator to confirm the new version is running on 7001 and that the test calendar is ready. The previous January 4 booking was cancelled. Start fresh.

## Before calling

1. Keep the Mac awake and connected to the internet. Open Linphone. Use the same test account for every call.
2. Pick a future weekday when the business is open. Have the full date handy. Ask for Mountain Time. The operator should first find a day with three free half-hour slots at 9, 10 and 11 AM.
3. Use **Alex Test** and **915-555-0123**. No real names, medical information, recordings or real email addresses. If an email is needed, use only the operator's test inbox.
4. Call **7001**. Wait for the greeting. Tell the operator when you finish each call. Wait for the calendar check before continuing.

## Make these calls in order

| Call | What to say or do | What should happen |
|---|---|---|
| 1. Change your mind | “Is 9 AM Mountain available for a consultation on [date]?” Then say “Never mind. Please don't book anything.” Hang up yourself. | No appointment. The line should be free for the next call. |
| 2. Book once | Ask for the same date and time. Give your test name and say the ten digits without the country code. Check the number, date, time and service before agreeing. After confirmation ask “Can you repeat the time?” | One consultation at 9 AM. The repeat should not create another booking. |
| 3. Move it | “This is Alex Test. Please move my 9 AM consultation on [date] to 10 AM Mountain that day.” Confirm only the correct time. | YIBO finds the booking without help. The same calendar entry moves to 10 AM. |
| 4. Move it again | Ask to move the 10 AM appointment to 11 AM on the same date. | The same entry moves to 11 AM. No extra entry remains at 9 or 10. |
| 5. Cancel | “Please cancel only my 11 AM consultation on [date].” Confirm the correct booking. Say “That's all, goodbye.” Stay on the line. | One cancellation, one goodbye, then YIBO hangs up. |
| 6. Interrupt | Ask about opening hours. While YIBO speaks, say “Sorry, what appointments do I have coming up?” | YIBO stops speaking over you, answers the new question and doesn't list the cancelled booking. |

If a time is taken, YIBO should ask before changing it. **Stop if YIBO cannot find an appointment, reports a failure, or gives the wrong time.** Don't book a replacement or repeat a change. Tell the operator the call number, approximate time, what you requested and what you heard. If Linphone shows a call already in progress, return to that call and hang up before retrying.

## With the operator present

- Only when a test staff member is ready and transfers are enabled on an approved test line, ask “Can I speak with someone?” Confirm you can hear each other. An announcement alone does not count. Transfers are disabled on the current isolated 7001 setup.
- If Spanish is offered, repeat a short conversation in Spanish and check the spoken time, tone and goodbye.
- The operator handles connection and provider failure tests. Leave network and account settings alone.

After each call, report **call number, pass or problem, any long pause or clipped speech, and who hung up**. The operator checks YIBO and Google Calendar, verifies the original event identity and confirms the line cleared. Use the [operator checklist](PRODUCTION_RELEASE_ACCEPTANCE.md) for sign-off.
