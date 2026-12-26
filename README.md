# GenWeb.ai

Build a single-page HTML site from a prompt. Reopen drafts, request changes, inspect the source, download HTML, or publish a snapshot at /s/:slug. Edits stay private until republished. Anyone with the public URL can view the snapshot until it is unpublished. Review generated code before hosting it independently.

## Local development

Use Node 24 and npm. Install both sets of dependencies.

    npm ci --prefix client
    npm ci --prefix server

For a fresh checkout, copy each .env.example to .env in the same folder. Preserve any existing settings.

- Use the web API key for the Firebase project in client/firebase.js. Enable Google sign-in and authorize localhost and your production hostname in Firebase. When switching projects, also update the project ID in server/Controllers/auth.controller.js.
- Use MongoDB Atlas or a replica set with transaction support. Allow database connections from your host.
- Set JWT_SECRET to a long random secret and OPENROUTER_API to an OpenRouter API key. Choose a model with OPENROUTER_MODEL if desired. Prompts and existing HTML are sent to that provider.
- Keep the server on port 8000 for the Vite proxy. Start each command in its own terminal.

    npm run dev --prefix server
    npm run dev --prefix client

## Checks

    npm test --prefix server
    npm run lint --prefix client
    npm run build --prefix client

The API tests simulate external services and database operations. For a live check, sign in with a new account, generate a site (100 → 50 credits), edit (50 → 25), reopen from the dashboard, download, publish and open the public URL signed out. Edit again and verify the public snapshot stays unchanged until republished. Unpublish and check for HTTP 404.

## Hosting

### Render

The root `render.yaml` defines one free Node.js web service in Singapore, using the existing Git repository and its main branch. Import it as a Render Blueprint. Provide the Firebase web API key, MongoDB connection string and OpenRouter key via Render's environment settings; Render generates its own JWT signing secret. Do not commit environment credentials.

After the service is created, authorize its actual HTTPS hostname under Firebase Authentication → Settings → Authorized domains. Allow the service's outbound IP ranges in MongoDB Atlas Network Access. Keep database credentials restricted to the required database.

The readiness endpoint is `/healthz` and returns HTTP 200 when MongoDB is connected. Free services can pause when idle, so the initial request may take a little longer. This is intended for a portfolio demo.

Deploy as one HTTPS web service. Build the client with VITE_FIREBASE_API_KEY set, then start with NODE_ENV=production npm start --prefix server. Express serves client/dist, browser routes, the API and snapshots. Set the server variables through the hosting platform. Allow long AI requests at the reverse proxy.

Alternatively build the included Dockerfile with the public Firebase web key as a build argument. Supply server credentials only at runtime.

    docker build --build-arg VITE_FIREBASE_API_KEY -t genweb .
    docker run --env-file server/.env -p 8000:8000 genweb

Use an environment file with KEY=value syntax for Docker. Terminate HTTPS at the proxy for secure cookies. The free plan includes 100 initial credits. No payment processor or automatic refill is configured.
