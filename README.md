# MindCare

Web client and API for patients and caregivers. Native mobile projects are maintained separately.

## Run locally

Use Node.js 22.12+ and MongoDB. Open two terminals at the repository root.

### API

Run these PowerShell commands on first setup.

    cd server
    npm ci
    Copy-Item .env.example .env
    node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"

Set JWT_SECRET in server/.env to the generated value. Set MONGO_URI to your own database connection string. Configure SMTP for email alerts. Start the API with npm start from server.

### Web client

    cd client
    npm ci
    npm run dev

Open the URL printed by Vite. The web client defaults to port 5000 for the API. For another port, set VITE_API_URL in client/.env.development.local to the backend URL, for example http://localhost:5008. Keep secrets out of VITE_ variables.

Run npm run build in client to build the web app. Run node --test in server to check the API tests.
