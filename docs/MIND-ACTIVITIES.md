# Mind Activities

## Run locally

Use the existing MongoDB and JWT configuration in `server/.env`. For a new checkout, copy `server/.env.example` to `server/.env` and supply a MongoDB URI and a JWT secret.

From `mindset-ner`, open two PowerShell terminals.

```powershell
cd server
npm.cmd ci
npm.cmd start
```

```powershell
cd client
npm.cmd ci
npm.cmd run dev
```

When the backend uses a port other than 5000, set `VITE_API_URL` in `client/.env.local` to its local URL before starting Vite. The shared Socket.IO client uses the same URL unless `VITE_SOCKET_URL` is set separately. Open the address printed by Vite.

## Test with a linked patient and caregiver

1. Sign in as a patient and open **Mind Activities**. Confirm the three cards appear, along with the care plan and patient code.
2. Try a picture activity. Test a retry, a hint, a skip, pause and resume, and finish the round. Check **History** from the linked caregiver account.
3. In the caregiver account, open **Care Plan** to add familiar people and optional relationships. Open **Mind Activities** to choose a difficulty, enable or disable face recognition, add a song you can share, and add a memory. Preview both media items.
4. From the patient account, open **My Loved Ones** and try both modes, then listen to the song and browse the memory. Check that these visits appear as engagement in **Mind Activities** on the caregiver account. Hiding a memory removes it from the patient's view and leaves it available for an authorized caregiver to manage.
5. Switch to Telugu and replay a standard question. Try the speaker manually if the browser blocks autoplay. Check keyboard focus and a narrow viewport.

## Implementation inventory

- `client/src/App.jsx` routes the eight cards through the existing logged-in workspace. `MemoryGame.jsx` provides the restored picture-matching game. The shared picture engine handles Everyday Objects, Listen and Find, and What Goes Together?.
- `MindActivityUI.jsx`, `MindActivities.css`, `MindPictureActivities.jsx`, `mindActivityContent.js`, `mindActivityServices.js`, and `mindTeluguAudio.json` share presentation, localized prompts, media, and tracking.
- `DailyRoutineRecall.jsx` and `dailyRoutineContent.js` implement My Daily Routine using the existing activity route and Telugu recordings. `FamilyFamiliarityTraining.jsx` implements both My Loved Ones modes on the original familiarity route.
- `MindMediaActivities.jsx` implements Musical Memories and Memory Lane. `MindActivityManager.jsx`, `CaregiverDashboard.jsx`, and `FamiliarPeopleManager.jsx` expose caregiver settings, previews, and content editing.
- `WorkspaceShell.jsx` and `uiTranslations.js` provide shared icons and updated labels. `client/src/assets/mind/` contains original object illustrations, synthesized familiar sounds, and bundled Telugu speech for fixed prompts.

## API and database

- Authenticated `GET /api/mind-activities/:patientId/settings` reads preferences. `PUT` updates them for caregivers with an accepted patient connection.
- Under the same prefix, `GET /content?kind=music|memory` lists media metadata. `POST /content` and `PUT /content/:itemId` accept multipart uploads from linked caregivers. `GET /content/:itemId/photo|audio` serves protected files. `DELETE /content/:itemId` lets caregivers remove media and patients hide their own memories.
- `POST /api/mind-activities/:patientId/engagement` records patient visits to passive activities. Linked caregivers can read recent visits via `GET`. These records contain duration and mode without an accuracy score.
- Existing familiar-person endpoints accept an optional relationship. Existing game session endpoints accept two new activity types and optional mode, duration, hints, and skip counts. Historical activity IDs and fields remain valid.
- `Patient` gains optional Mind Activities preferences, and `FamiliarPerson` and `GameSession` gain optional fields. The new `MindActivityContent` and `MindActivityEngagement` models create collections on first use. Existing records need no migration. Upload limits are 4 MB for photos and 8 MB for audio.

## Voice and routine coverage

Standard Telugu prompts for the picture activities and My Daily Routine have bundled recordings. Personal names and descriptions use the available device speech voice or a family recording. The matching transcript is available when speech cannot play. The routine reminders API currently supplies typed medicine and hydration reminders for personalized questions. Other prompts ask about familiar activities without grading a patient's personal schedule.
