# Today's Care Insights

Open the caregiver dashboard's progress page. Insights use the selected patient and the caregiver device's current calendar day. The existing chart date selector applies to the charts only. The first three cards prioritize current, high-attention items. Expand the list to see the rest. Previous plans covers the preceding six calendar dates.

## Hackathon demonstration

1. Run the updated API and client together. Use separate browser profiles for a demo patient and a caregiver with an accepted connection. Use the same time zone for both.
2. For a quick demonstration, save a sad or worried check-in with the demo account. The dashboard reports the recorded label. The database does not distinguish manual and camera-based check-ins.
3. For a performance comparison, complete six scored rounds of Sort the Basket at the same level. Try to score differently across the first and last three rounds. Use real completed rounds, including at least one answered question in each. A clean demo account makes the comparison easier to explain.
4. In Today's Care Insights, point out the dates, level, previous and recent averages, change in percentage points, and suggested practice. Change patients to demonstrate isolation.
5. Select Add to Care Plan. Edit the task name and instructions, optionally choose a time, then save. The task appears on the patient's existing daily plan. The time is a plan label and does not schedule an alarm.
6. Mark the task complete from the patient account. The caregiver sees the completion timestamp. Play another scored round at the same level to show a separate follow-up result. A check mark only records the patient's action.
7. Dismiss another suggestion. It stays dismissed for that patient for the current day across linked caregivers and does not appear as a patient task.

## Evidence and boundaries

- The caregiver action service reads up to 500 completed game records and 500 engagement records, newest first. The daily planner's availability checks account for family content, visible media, enabled recall items and basket settings.
- Performance requires at least six scored sessions overall, four in a matching activity, mode and level, and a latest observation within seven days. The most recently practiced qualifying group per activity is used. Equal halves omit the oldest odd session. Displayed means are rounded. Change uses the unrounded means. The existing trend rule uses a five percentage point difference in either direction. Repeated difficulty highlights recent scores all below the adaptive service's 50% accuracy threshold, except for improving trends.
- Participation compares the last seven days against the preceding seven. Music and photo visits count as participation. They receive no accuracy scores. The two latest mood observations and up to 30 reminder logs inform separate cards. Reminder improvement needs two or more observations per half. Reminder priority follows the existing 80% and 50% completion thresholds. No diagnosis or external AI service is involved.
- GET /api/caregiver-action-plan/:patientId/insights?timeZone=Asia%2FKolkata returns the current date, evidence, status and recent assignments. Existing bearer authorization and accepted connections are required.
- POST /api/daily-care-plan/:patientId/items accepts insightId and version alongside date, timeZone, title, instructions and optional time. A dismissal uses dismiss=true with the same identifiers. The server recalculates the evidence. A stale or duplicate decision returns HTTP 409. A single insert uses the existing unique patient, date and task key index. Keep that index enabled.
- CarePlanTask.insight holds a server-generated snapshot. CarePlanTask.dismissed hides a dismissal from the plan. These optional fields need no historical backfill. Patient completion uses the unchanged PUT /api/daily-care-plan/:patientId/items/:itemKey/complete endpoint. DailyCarePlanCompletion joins by patient, date and item key. The original evidence stays visible after later activity.
- Socket.IO plan:changed, activity:updated, mood:updated and reminder:updated events refresh the cards. Reconnection, visibility changes and a visible-page minute timer cover missed events.

## Checks

Run node --test server/test/*.test.js client/test/*.test.js from the repository root. Set TEST_RECALL_MONGO=1 only with a disposable local MongoDB on port 27017 to include the database tests. These tests create and remove their own randomly named databases. Run npm run lint and npm run build in client. With Vite running, open /test/insights.html at phone and desktop widths and check the tab title for PASS. That page uses synthetic data and mocked requests.
