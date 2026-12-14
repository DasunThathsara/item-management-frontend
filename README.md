# Home inventory frontend

The Expo React Native app is in [mobile/](mobile/README.md). Run its commands from that folder; the web app commands below remain independent.

Standalone React + TypeScript + Vite application. Push this folder as your frontend repository.

## Development

1. `npm ci`
2. `npm run dev`
3. Open http://localhost:5173.

By default, the web app connects to `https://item-management-backend.vercel.app/api`. To use a local backend instead, set `VITE_API_URL` to `http://localhost:4000/api`.

## Deploy

To use a different backend, set `VITE_API_URL` to its URL including `/api`, for example `https://your-api.example.com/api`. This public setting is embedded at build time and must be configured before running `npm run build`.

Use build command `npm ci && npm run build` and publish directory `dist`. Any static host can serve this app. `npm run preview` previews the build locally.

Configure the backend's `CLIENT_ORIGIN` to match the frontend's deployed origin exactly, without a trailing slash. MongoDB credentials belong only on the backend.

Manage household items with just a name, quantity and category. Create and delete categories from the Categories page. Add Item and Edit Item load saved categories into a dropdown. A category must be empty before it can be deleted. Quantity is edited directly on the item. Search, category filters and CSV export are included.

## Login

Sign in using the account configured on the backend (`ADMIN_EMAIL` and `ADMIN_PASSWORD`). The initial local account is `admin@home.local`; find the generated password in `server/.env` in your backend repository. Login returns a 15-minute access JWT and a rotating refresh token with a 30-day absolute session lifetime. Both are stored in session storage for the current tab. Never put JWT secrets or account passwords in frontend environment variables.

Use **Create an account** on the login screen to register with your email and a password of at least 12 characters. Confirm your password in the form. Registration signs you in immediately; each account sees only its own items and categories. Existing inventory remains with the original admin account.

When a protected request returns 401, the request client silently exchanges the refresh token for a new pair and retries the exact original request once. Concurrent failures share one refresh request; late failures reuse the new token. Session restoration after reload uses the same logic. Temporary refresh errors preserve the session, while expired, invalid or revoked refresh sessions require login. Sign out invalidates the account's access and refresh sessions. Existing access-only sessions from the previous version need one fresh login.

`npm test` checks automatic refresh, concurrent requests, request replay, retry limits, temporary failures and logout during refresh.
