# Picture activities

Open Mind Activities as a patient to choose My Kitchen or Everyday Objects. As a connected caregiver choose the patient's Mind Activities tab, save the desired difficulty, and select either new activity. Preview uses the saved content and does not create a patient session. A caregiver's guided demonstration from Care Plan also leaves history unchanged.

## Deployment

Install dependencies with `npm ci` in server and client. Restart the API and rebuild the client. No API key, data import or manual migration is required. Keep the four PNG sheets under client/public/recall. Use HTTPS or localhost for browser audio. Some browsers require a tap on Listen again before playback. Review the GPL-3.0 terms in the server speech dependency before redistribution.

## Storage and API

The shared default catalogue lives in client/src/recall/catalog.js. Built-in IDs use the zero-based sheet order. Keep them stable when changing the catalogue and update the allowed IDs in recallRoutes and the counts in dailyCarePlanService when extending the defaults. Translations use English, Telugu and Hindi in that order.

Under /api/mind-activities/:patientId/recall the existing patient middleware verifies ownership or an accepted caregiver connection.

- GET reads the current catalogue overrides and difficulty. Patient.disabledRecall holds disabled IDs. New mind activity preferences default to Easy.
- Caregivers POST /:id with a 24-digit hex item ID, a multipart details JSON field and named files. The RecallItem document holds translated content and private binary assets. Image and audio limits are 3 MiB each and 12 MiB combined. PATCH /:id toggles enabled. DELETE /:id removes a custom item. GET /:id/media/:key reads an authenticated asset.
- POST /speech returns WAV using local eSpeak NG when a matching device voice is missing or fails. Optional recipe name recordings play via the recipe speaker. Step and object recordings should contain the whole spoken instruction or explanation.
- Patients POST /sessions. A patient and session ID index prevents duplicate records. Existing engagement history includes the new modes. Learning counts unique pictures reached. Recognition accuracy is first-attempt correct divided by questions solved, excluding skips. If no questions were solved, no score is assigned. Retries and hints are recorded separately. These are engagement measures only.
- Completion and Exit submit the session. In-app navigation also attempts a save. Abrupt tab closure, offline navigation or process termination can lose an unfinished session.

## Checks

In server use `node --test test/*.test.js`. Set TEST_RECALL_MONGO=1 to include the optional local integration test. It creates and drops its own uniquely named test database on localhost port 27017. In client use `npm run build` and serve with Vite. Open /test/recall.html on localhost in an isolated browser profile for the simulated UI checks. Verify speech intelligibility, accessibility and real device playback with native speakers before patient deployment.

## Sort the Basket

The sixth activity uses Basket.jsx, basket.css and basketCatalog.js under client/src/recall. Two additional local image sheets live in client/public/recall. The Telugu manifest in recall/telugu.js includes the built-in sorting prompts. The optional test/generateTelugu.py script only generates missing files for built-in phrases and is unnecessary at runtime.

Caregiver settings are saved by PUT /api/mind-activities/:patientId/recall/basket with enabled, pairs (one or more unique indices from 0 through 3), and count (0 for automatic or 1–8). GET settings exposes basketEnabled. GET recall includes the full configuration. New patients default to enabled with all pairs and automatic length. The shared difficulty caps sessions at 3, 5 or 8 items. Advanced adds a third compatible basket only when the corresponding pair is enabled.

Custom items reuse RecallItem with kind basket and category 0–7 in the order shown in the editor. Optional recordings pronounce the object name when its picture is tapped. Session mode and gameType are basket. Topic records the actual basket names. Scoring, sessions, authorisation and private media follow the same rules as other picture activities. No additional environment variables or manual database migration are needed.
