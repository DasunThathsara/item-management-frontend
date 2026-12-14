# Home Inventory mobile

Native Android/iOS app built with React Native, Expo and Expo Router. It connects to the existing Express backend; your web and mobile accounts and inventory are the same. This app lives inside the frontend repository so the Inventory root still contains only `client` and `server`.

## Run on your phone with Expo Go

1. Start the backend from `server`: `npm install`, then `npm run dev`.
2. In a separate terminal, open this `client/mobile` folder and run `npm install`.
3. Run `npm run setup` to create `.env` using a detected LAN address. Verify the address matches your computer's Wi-Fi IPv4 address (`ipconfig` on Windows). Alternatively copy `.env.example` to `.env` and edit it manually.
4. `EXPO_PUBLIC_API_URL` must point to the backend, including `/api`, for example `http://192.168.1.10:4000/api`. **Do not use localhost on a physical phone**: that points to the phone itself. For a deployed API use its HTTPS URL.
5. Connect the phone and computer to the same Wi-Fi. Open `http://YOUR_COMPUTER_IP:4000/api/health` in the phone's browser to confirm the API is reachable. Allow Node.js/port 4000 on your private network if your firewall blocks it.
6. Run `npm start`, then scan the QR code with Expo Go on Android or the Camera app on iOS. Use an Expo Go version compatible with the SDK declared in `package.json`; the official template generated this project with SDK 58.

If your API URL changes, edit `.env` and restart Metro with `npm start -- --clear`. `EXPO_PUBLIC_` variables are public app configuration: never put MongoDB credentials, passwords or JWT secrets in them. Expo's tunnel exposes Metro, not your local API; if you use a tunnel, point the API URL to a separately reachable backend.

## Features

- Login and registration, including password confirmation.
- SecureStore persistence of the access/refresh token pair, session restoration and logout.
- Silent refresh with one shared refresh request and one retry of failed requests.
- Dashboard with item counts, total quantity and categories.
- Create, edit and delete items with saved category selection.
- Create/delete categories, in-use deletion protection, search, filtering and pull to refresh.
- Each account sees only its own inventory, enforced by the backend.

The phone must be online to load or change inventory. Temporary network failures preserve your saved session. A refresh session expires 30 days after login; revoked/expired refresh sessions require login. Signing out also invalidates that account's other web/mobile sessions, matching the backend's existing behavior.

## Checks

`npm run typecheck`, `npm run lint`, and `npm test` verify types, lint and request/session behavior. `npm run export` bundles Android and iOS JavaScript. A successful bundle is not a physical-device test. Use Expo Go to verify keyboard, safe-area and touch behavior on your own phone.

## Documentation

[Expo Go setup](https://docs.expo.dev/get-started/create-a-project/), [Expo Router](https://docs.expo.dev/router/installation/), [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/).
