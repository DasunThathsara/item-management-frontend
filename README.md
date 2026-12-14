# Home inventory frontend

Standalone React + TypeScript + Vite application. Push this folder as your frontend repository.

## Development

1. `npm ci`
2. `npm run dev`
3. Open http://localhost:5173.

By default, Vite proxies `/api` to http://localhost:4000. Start the backend separately.

## Deploy

Set `VITE_API_URL` to your deployed backend URL including `/api`, for example `https://your-api.example.com/api`. This public setting is embedded at build time and must be configured before running `npm run build`.

Use build command `npm ci && npm run build` and publish directory `dist`. Any static host can serve this app. `npm run preview` previews the build locally.

Configure the backend's `CLIENT_ORIGIN` to match the frontend's deployed origin exactly, without a trailing slash. MongoDB credentials belong only on the backend.

Manage household items with just a name, quantity and category. Create and delete categories from the Categories page. Add Item and Edit Item load saved categories into a dropdown. A category must be empty before it can be deleted. Quantity is edited directly on the item. Search, category filters and CSV export are included.
