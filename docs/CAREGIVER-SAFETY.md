# MindCare caregiver safety

## Set up a supervised trial

1. Keep the existing MongoDB, authentication and SMTP settings in server/.env. Use HTTPS on devices and grant location and notification permissions.
2. For walking guidance run a private [Valhalla service](https://github.com/valhalla/valhalla/blob/master/docker/README.md) covering the entire test area. With Docker using Linux containers, create an empty directory outside the repository, place a regional OpenStreetMap .osm.pbf extract there and run the following from that directory in PowerShell. Allow the tile build to finish. Pin a tested image version for deployment.

~~~powershell
docker run -d --name mindcare-routing -p 127.0.0.1:8002:8002 -v "${PWD}:/custom_files" ghcr.io/valhalla/valhalla-scripted:latest
docker logs -f mindcare-routing
~~~

3. Add these settings to **server/.env**. Use the service base URL reachable from Node. The server appends /route. Leave the URL empty to disable route generation. Check [pedestrian routing](https://valhalla.github.io/valhalla/api/route/api-reference/) with non-sensitive test locations before enabling walking. The integration requires OSRM output with GeoJSON geometry and walking steps. Unsupported turns, missing paths and endpoints snapped over 25 m away suppress guidance.

~~~dotenv
VALHALLA_URL=http://127.0.0.1:8002/
~~~

4. Keep the routing service private and check coverage using test locations.
5. Restart Node with npm start in server. Run npm run dev in client for development or deploy the rebuilt client. No change to SMTP is needed. Existing alert email directions point to the recorded patient position and do not follow later movement.
6. Sign in as an accepted caregiver. In Patient Safety, save the safe-zone center and radius. In Home and assistance, select the actual entrance independently, verify coordinates, name, address, primary and backup numbers and optional photo. Independent navigation defaults off. Enable it only after assessing suitability with the caregiver and verifying the walking route under supervision. Default stale, inactivity and deviation thresholds are 90 seconds, 180 seconds and 3 deviations. The server checks timers every 15 seconds.
7. With consenting test accounts, check the caregiver dashboard, email, map, stale GPS status and return event. The patient app reports foreground locations while monitoring is enabled.

## Data and API

Back up MongoDB first. The new HomeSafety model uses one document per patient, created on first write. Ensure the unique patientId index and the gps plus location.capturedAt index exist before deployment if automatic index creation is disabled. The embedded journey stores the current or most recent session including its own ID, event link, start, destination, timestamps, route, distance, ETA and confirmation. Starting a new session replaces the previous one. WanderingAlert retains history and adds optional initialLocation, patientShownAt, announcedAt, patientAcknowledgedAt, caregiverShownAt, resolutionReason and homeArrivalAt. Older records can lack these fields. No backfill, destructive migration or automatic home inference is required. Preserve the existing unique sparse openFor index.

Authenticated routes use the existing patient link checks. Under /api/home-safety/:patientId the following operations are available.

| Method | Suffix | Function |
|---|---|---|
| GET | base | Patient or authorized caregiver snapshot with active event, settings, GPS, zone and latest journey |
| PUT | /home | Caregiver home, contacts, optional image, permission and thresholds |
| POST | /action | Send action and, for display or acknowledgement, eventId. Caregiver uses seen. Patient uses shown, announced, heard, start, pause, stop, gpsLost, assist or confirm |

Existing /api/wandering/:patientId endpoints remain in use for POST /location, PUT or PATCH /safe-zone, GET /alerts and PUT /alerts/:alertId/:action. Socket.IO uses wandering:alertCreated, wandering:alertUpdated and safety:changed with authenticated snapshot refresh after reconnect. A displayed alert, spoken announcement or recorded request does not establish that someone responded.

## Verification and limits

- In server run node --test test/*.test.js. All 11 passed, including mocked wandering email, boundary jitter, authorization, routing, deviation, disconnection, inactivity and arrival checks.
- Live MongoDB concurrency, real GPS, voice quality, end-to-end socket and SMTP delivery, routing coverage, device background behavior and full legacy regression still need field verification. Test each device and language. Compass arrows show geographic bearing, independent of handset orientation.
- Tracking depends on foreground browser or Capacitor execution. Lock, suspension, permission loss or closure can interrupt it. Reliable background tracking and closed-app remote push require separate native services. Local and browser notifications depend on permissions and running clients. No delivery guarantee or emergency dispatch. Use a direct call if assistance is needed.
- Review location retention and consent. Public map tiles can expose the viewed area, opening external directions shares coordinates. Keep routing private. Infrastructure, data and phone charges may apply.

## File inventory

New server files include models/HomeSafety.js, routes/homeSafetyRoutes.js, services/homeSafety.js, services/walkingRoute.js and test/homeSafety.test.js. Updated server files include .env.example, server.js, models/WanderingAlert.js, routes/wanderingRoutes.js and test/wanderingEmail.test.js.

