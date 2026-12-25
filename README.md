# <img src="client/public/mindcare-home.svg" alt="MindCare" width="48" valign="middle"> MindCare

### Cognitive care for a more familiar tomorrow

MindCare is a patient-and-caregiver platform for supporting memory, routine, wellbeing and safety. It combines an accessible React experience, a protected Express/MongoDB API, real-time caregiver alerts and an installable Capacitor Android client.

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](client/package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](client/package.json)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](server/package.json)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](server/package.json)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)](client/package.json)

> MindCare is designed to keep the patient experience simple and reassuring while giving caregivers clear, actionable context.

## Try MindCare

| Live website | Android APK |
| --- | --- |
| **[Open the MindCare web app](https://mind-care-lake-rho.vercel.app/)** | **[Download the latest APK from GitHub Releases](https://github.com/Tarun200608/MindCare/releases/latest)** |

**Backend service:** [mindcare-s6fm.onrender.com](https://mindcare-s6fm.onrender.com/)

> Evaluators can start with the live website. The APK button opens the official release page so the latest Android build can be downloaded without using an untrusted file host.

## Why MindCare?

Memory loss and cognitive decline affect the whole care network. Patients may need familiar activities, predictable routines, reminders and a simple way to call for help. Caregivers need consent-based visibility into activity, wellbeing, reminders and safety without turning care into surveillance.

### A typical scenario

An older adult completes a guided memory activity, listens to a familiar voice note and acknowledges a reminder. Their caregiver can review engagement, reminder history, mood check-ins and safety status. If the patient has already synchronized content, selected activities, reminders and voice notes can continue working when the connection is temporarily unavailable and synchronize later.

## What is implemented

### Patient experience

- **Mind Activities** — My Loved Ones, Musical Memories, Memory Lane, My Kitchen, Everyday Objects and My Daily Routine.
- Familiar-person recognition content with private photographs and optional name audio.
- Guided recall activities with scoring, accuracy, response time, completion and engagement records.
- **Reminders** with recurrence, images, caregiver-recorded voice instructions, acknowledgement and completion history.
- **Voice Notes** — record, upload, play, rename and delete personal audio notes.
- **Mood check-in** with selectable mood and optional camera-based facial-expression estimate.
- **Elder Connect** — consent-based caregiver connections, encrypted text messages, audio messages and audio/video call history.
- **Take Me Home** — location-aware route guidance, safe-zone status, stale-GPS handling and wrong-turn/inactivity feedback.
- Emergency Call opens the configured caregiver number in the device dialer.
- Patient profile, profile photo, language selection, notifications and offline status feedback.

### Caregiver experience

- Connect to patients through a patient code and accepted connection requests.
- Configure reminders, recurrence, private images and voice instructions.
- Review reminder completion, missed reminders, adherence and weekly trends.
- Manage activity content, familiar people and patient-facing settings.
- Review cognitive activity sessions, engagement, mood and explainable risk indicators.
- Configure safe zones and review wandering/safety alerts on the map.
- Review protected patient media and caregiver profile settings.
- Receive configured real-time push, email and Socket.IO alerts.

The application does not treat reminder acknowledgement as proof that medication or another task was actually completed.

## Product visuals

These screenshots are included in [docs/images](docs/images) and show the main evaluation paths on both sides of the platform.

### Patient home

<p align="center">
  <img src="docs/images/patient-home.jpg" alt="MindCare patient home screen" width="360">
</p>

### Patient Mind Activities

<p align="center">
  <img src="docs/images/patient-mind-activities.jpg" alt="MindCare patient Mind Activities screen" width="360">
</p>

### Caregiver dashboard

<p align="center">
  <img src="docs/images/caregiver-dashboard.png" alt="MindCare caregiver dashboard" width="900">
</p>

Additional activity artwork and Telugu guidance audio remain available under [client/public/recall](client/public/recall).

## User flow

~~~mermaid
flowchart LR
    A[Patient or caregiver opens MindCare] --> B{Account}
    B -->|Patient| P[Patient workspace]
    B -->|Caregiver| C[Caregiver workspace]
    P --> PA[Activities, reminders, voice notes and mood]
    P --> PS[Messages, calls and safety tools]
    C --> CC[Connect and configure patient care]
    C --> CA[Review activity, reminder, mood and safety data]
    PA --> D[(Protected API and MongoDB)]
    PS --> D
    CC --> D
    CA --> D
    D --> N[Push, email and real-time events]
    N --> P
    N --> C
~~~

## Technical workflow

~~~mermaid
sequenceDiagram
    participant UI as React / Capacitor UI
    participant API as Express API
    participant Auth as JWT middleware
    participant Service as Domain service
    participant DB as MongoDB
    participant Notify as FCM / email / Socket.IO

    UI->>API: HTTPS request with bearer token
    API->>Auth: Validate token and patient/caregiver access
    Auth-->>API: Authorized user context
    API->>Service: Validate and execute business operation
    Service->>DB: Read or write Mongoose model
    DB-->>Service: Result
    Service-->>API: JSON or protected media response
    API-->>UI: Updated feature state
    API-)Notify: Alert or real-time event when required
~~~

## System architecture

~~~mermaid
flowchart TB
    subgraph Clients
      PW[Patient web client]
      CW[Caregiver web client]
      AND[Android app via Capacitor]
    end
    subgraph Frontend
      REACT[React 19 + Vite]
      OFF[Encrypted IndexedDB + Capacitor Filesystem]
      NATIVE[Android alarms, notifications, audio and dialer]
    end
    subgraph Backend
      EXPRESS[Express 5 REST API]
      SOCKET[Authenticated Socket.IO]
      SERVICES[Reminder, safety, analytics, encryption and notification services]
    end
    DB[(MongoDB via Mongoose)]
    FCM[Firebase Cloud Messaging]
    MAIL[Resend or SMTP]

    PW --> REACT
    CW --> REACT
    AND --> REACT
    REACT --> OFF
    AND --> NATIVE
    REACT -->|HTTPS| EXPRESS
    REACT <-->|WebSocket| SOCKET
    EXPRESS --> SERVICES
    SOCKET --> SERVICES
    SERVICES --> DB
    SERVICES --> FCM
    SERVICES --> MAIL
~~~

## Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Client | React 19, React DOM, Vite 8 | Single-page patient and caregiver interfaces |
| Mobile | Capacitor 8, Android native Java services | Android packaging, alarms, push, recording and full-screen call flow |
| API | Node.js, Express 5, CORS | REST endpoints and request handling |
| Real time | Socket.IO 4 | Authenticated connection, chat and alert events |
| Data | MongoDB, Mongoose 9 | Users, patients, reminders, sessions, media metadata, safety and messages |
| Authentication | JWT, bcryptjs | Session tokens, password hashing and authorization |
| Media | Multer, protected media routes | Image, audio and profile uploads |
| Offline | IndexedDB, Web Crypto, Capacitor Filesystem | Account-scoped cache, encrypted pending data and activity media |
| Notifications | Firebase Admin, Capacitor Local Notifications | Push and local reminder notifications |
| Speech | Capacitor Text to Speech, browser SpeechSynthesis, bundled audio | Multilingual guidance and voice instructions |
| Vision and maps | face-api, Leaflet, React Leaflet | Local expression estimate and safety maps |
| Charts | Recharts | Caregiver trends and analytics |

Dependency versions are declared in [client/package.json](client/package.json) and [server/package.json](server/package.json).

## Offline functionality

MindCare supports an offline-first path for data that has already synchronized:

1. **Reminders** cache schedule metadata and private image/voice media. Native or browser alarms can notify from synchronized data.
2. **Reminder completion** is written to an encrypted, account-scoped local queue and retried after connectivity returns.
3. **Voice Notes** can be recorded, played, renamed and deleted locally. Pending changes synchronize later.
4. **Mind Activities** download JSON and media through Capacitor Filesystem. Results can be queued offline and uploaded later.
5. **Synchronization** uses per-account stores, retry logic, in-flight locks and server-side unique indexes to avoid duplicate records.
6. **Offline status** is surfaced in the patient UI.

Offline operation has boundaries: a new reminder, new caregiver message, call, live safety event or content change cannot be fetched until connectivity returns. Permissions, OS process suspension, storage limits and whether content was downloaded beforehand also affect behavior.

Relevant implementation files include [client/src/offlineStore.js](client/src/offlineStore.js), [client/src/offlinePatient.js](client/src/offlinePatient.js), [client/src/activityOffline.js](client/src/activityOffline.js) and [client/src/components/OfflineStatus.jsx](client/src/components/OfflineStatus.jsx).

## Security and privacy

- Passwords are hashed with bcryptjs; JWT secrets and database credentials remain server-side.
- Route middleware verifies bearer tokens and checks patient ownership or an accepted caregiver connection.
- Chat text uses AES-256-GCM with participant-bound authenticated data in [server/services/messageCrypto.js](server/services/messageCrypto.js).
- Patient images and audio are served through protected endpoints rather than public upload URLs.
- Local offline stores are account-scoped and encrypted with Web Crypto.
- Use synthetic accounts for demonstrations. Never commit .env files, Firebase credentials, JWTs, database URIs or real patient data.

## Installation and local execution

### Prerequisites

- Node.js 22.12 or newer
- MongoDB (local or hosted)
- Git
- Optional Android development: Android Studio, Android SDK and a device/emulator

### Start the API

~~~powershell
cd server
npm ci
Copy-Item .env.example .env
# Set MONGO_URI, JWT_SECRET and other server-side values in .env.
npm start
~~~

### Start the web client

~~~powershell
cd client
npm ci
npm run dev
~~~

Open the Vite URL printed in the terminal. The client uses the configured API URL; keep all secrets out of VITE_* variables.

### Build the web client

~~~powershell
cd client
npm run build
~~~

For an Android build on a machine with the Capacitor Android project available:

~~~powershell
cd client
npx cap sync android
npx cap open android
~~~

Android signing and release packaging should be configured in Android Studio with private keystore material kept outside Git.

### Run checks

~~~powershell
cd client
npm run lint

cd ..\server
node --test test/*.test.js
~~~

## Repository map

| Path | Purpose |
| --- | --- |
| [client/src](client/src) | React screens, feature services, offline logic and styles |
| [client/public](client/public) | Logo, activity media, multilingual audio and face-api assets |
| [server/routes](server/routes) | Protected REST route modules |
| [server/models](server/models) | Mongoose schemas and indexes |
| [server/services](server/services) | Encryption, reminders, safety, analytics, push and email logic |
| [server/middleware](server/middleware) | Authentication and authorization middleware |
| [server/test](server/test) | Node test cases for core API and service behavior |
| [docs](docs) | Feature-specific technical notes |

## Current limitations and future scope

### Current limitations

- Offline support applies to previously synchronized content; live messaging, calls and server safety alerts still need connectivity.
- Camera expression estimates depend on lighting, model availability and device capability and are not medical diagnoses.
- GPS behavior depends on permission, accuracy, route availability and OS background policies.
- Push, exact alarms, microphone, camera and full-screen call behavior vary by Android version and user permissions.
- Caregiver email and Firebase push require correctly configured deployment credentials.
- The repository is primarily a web source tree; a clean Android release still requires local Android SDK/signing configuration.

### Future scope

- Add stronger background synchronization observability and operational monitoring.
- Expand accessibility testing with older devices and assistive technologies.
- Add consent-focused audit logs and clearer caregiver escalation policies.
- Improve offline conflict resolution and content versioning.
- Add reproducible mobile CI builds and signed release automation.

## Evaluation snapshot

MindCare’s strongest technical story is the connected care loop: accessible patient activities and reminders, caregiver-configured support, explainable analytics, protected communication, account-scoped offline queues and safety-aware location handling. The system intentionally keeps recommendations transparent and bounded rather than presenting unsupported medical conclusions.

For a live demonstration, use synthetic patient/caregiver accounts and show:

1. Connect a caregiver to a patient.
2. Configure a reminder with image and voice.
3. Complete an activity and review the caregiver session.
4. Disable connectivity and replay previously synchronized reminder/activity/voice-note data.
5. Reconnect and verify queued synchronization.
6. Demonstrate the safe-zone state and explain the permission and accuracy boundaries.

## License and responsible use

This repository is a hackathon project. It is not a medical device and does not replace professional medical, emergency or caregiving advice. Use consent, synthetic data and appropriate safeguards when evaluating or extending it.
