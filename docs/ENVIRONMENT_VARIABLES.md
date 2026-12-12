# Mobile Environment Variables

## 1. Application Bundle Variable (Embedded in APK)

| Variable | Purpose | Required | Example Format | Embedded in App? | Build / Runtime |
|---|---|---|---|---|---|
| `EXPO_PUBLIC_API_URL` | Base URL for the standalone Prawn Manager REST API (`/api/v1`) | **Required for Staging/Prod APK builds** (dev defaults to `http://10.0.2.2:4000/api/v1`) | `https://api.yourdomain.com/api/v1` | **Yes** (inlined by Metro into JS bundle) | **Build time** |

### `EXPO_PUBLIC_API_URL` Values by Environment

| Environment | `EXPO_PUBLIC_API_URL` | Notes |
|---|---|---|
| **Development (Android Emulator)** | `http://10.0.2.2:4000/api/v1` | Emulator loopback to host `localhost:4000` |
| **Development (Physical Device)** | `http://<LAN_IP>:4000/api/v1` | Device and host must be on the same Wi-Fi/LAN |
| **Staging APK** | `https://staging-api.yourdomain.com/api/v1` | Must use HTTPS |
| **Production APK** | `https://api.yourdomain.com/api/v1` | Required; release bundle (`__DEV__ === false`) rejects `10.0.2.2`, `localhost`, `127.0.0.1`, or empty value |

## 2. Android Gradle Release Signing Variables (CI / Local Release Shell Only)

Used **only** by Gradle (`android/app/build.gradle` injected via `plugins/withAndroidReleaseSigning.js`) during `./gradlew assembleRelease`. They are **never** prefixed with `EXPO_PUBLIC_` and are **never** bundled into JavaScript.

| Variable | Purpose | Required for Production APK | Safe Example Placeholder | Secret |
|---|---|---|---|---|
| `PRAWN_RELEASE_STORE_FILE` | Absolute path to `.keystore` file outside Git | **Yes** | `/secure/ci/prawn-release.keystore` | Path |
| `PRAWN_RELEASE_STORE_PASSWORD` | Keystore password | **Yes** | `<ci-secret-store-password>` | **Yes** |
| `PRAWN_RELEASE_KEY_ALIAS` | Key alias inside keystore | **Yes** | `prawn-release` | No |
| `PRAWN_RELEASE_KEY_PASSWORD` | Key password for the alias | **Yes** | `<ci-secret-key-password>` | **Yes** |

When `PRAWN_RELEASE_STORE_FILE` is omitted, Gradle keeps using Android's `debug.keystore` so local developer builds require zero signing setup.

## Security Rules

- Metro embeds all `EXPO_PUBLIC_*` variables as readable strings inside compiled Hermes bytecode (`index.android.bundle`).
- **NEVER** prefix keystore passwords, JWT secrets, database URLs, or private API keys with `EXPO_PUBLIC_`.
- Do **not** commit `.env`, `.env.*.local`, `.keystore`, or `.jks` files; only `.env.example` is tracked in Git.
