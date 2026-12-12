# Prawn Manager Mobile

Standalone Expo / React Native (`FARM_USER`) Android application for daily pond operations (Feed, Tray, Sampling, History, and Chennai-sunrise Panchang Tithi indicators).

Distributed directly to users as a **signed release APK** (`com.prawnmanager.farmer`) — Google Play Store / AAB distribution is not used.

> **Synchronization Note:** Shared types, API error models, URL builders, constants, and domain calculations live in [`src/shared/`](./src/shared/). Keep shared contracts aligned with `prawn-manager-api` and `prawn-manager-web`.

## Runtime Requirements

- **Node.js:** `>= 20.0.0` (verified with Node v24.18.0)
- **npm:** `>= 10.0.0`
- **Expo SDK / React Native:** `expo ~58.0.26`, `expo-router ~58.0.32`, `react-native 0.88.1`
- **Android Builds:** OpenJDK 17 or 21 (verified with OpenJDK 21.0.8), Android SDK (`ANDROID_HOME` configured)

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   - Android emulator: `EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api/v1`
   - Physical device on LAN: `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:4000/api/v1`
3. **Start Expo Metro server:**
   ```bash
   npm start
   ```
   Or build and run a development build on Android emulator/device:
   ```bash
   npm run android
   ```

## Scripts Reference

| Command | Script | Description |
|---|---|---|
| Clean install | `npm ci --legacy-peer-deps` | Install exact dependencies from `package-lock.json` |
| Start Metro | `npm start` | Start Expo development server (`expo start`) |
| Run Android dev | `npm run android` | Prebuild/compile and run dev app on Android (`expo run:android`) |
| Type check | `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| Lint | `npm run lint` | Run Expo ESLint check (`expo lint`) |
| Test | `npm test` | Run Vitest unit & domain tests (`vitest run`) |

## Production Deliverable (Direct APK)

1. Set `EXPO_PUBLIC_API_URL` to the production HTTPS API URL and set `PRAWN_RELEASE_*` keystore environment variables.
2. Generate native Android project: `npx expo prebuild --platform android --clean`
3. Build signed release APK:
   ```bash
   cd android
   ./gradlew assembleRelease        # Windows: .\gradlew.bat assembleRelease
   ```
4. Output artifact: `android/app/build/outputs/apk/release/app-release.apk`

## Documentation

- [Android Build & Direct APK Release Guide](./docs/BUILD_AND_RELEASE.md)
- [Environment Variables](./docs/ENVIRONMENT_VARIABLES.md)
