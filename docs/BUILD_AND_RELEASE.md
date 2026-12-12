# Mobile Build & Direct APK Release Guide (Android)

> **Distribution Model:** This application will **not** be published on Google Play Store. The sole production deliverable is a **signed release APK** distributed directly to field operators/farmers. AAB generation is not required.

## 1. App Identity & Versioning (`app.json`)

- **App Name:** `Prawn Management`
- **Slug:** `prawn-management`
- **Application ID (`expo.android.package`):** `com.prawnmanager.farmer` *(must never change across releases)*
- **Current Version (`expo.version` / `versionName`):** `1.0.0`
- **Current Version Code (`expo.android.versionCode`):** `1`

### Updating Existing Installations (`versionCode` & `versionName`)
Every future release distributed directly to users **must**:
1. Preserve `com.prawnmanager.farmer` as `expo.android.package`.
2. Sign the APK with the **exact same production release keystore** (`prawn-release.keystore`).
3. Increment `expo.android.versionCode` strictly (e.g., `1` -> `2` -> `3`) and update `expo.version` (`versionName`, e.g., `"1.0.1"`) in `app.json` before running `npx expo prebuild --platform android --clean`.

Android rejects in-place APK upgrades if the signing certificate differs or if `versionCode` is not higher than the installed APK.

## 2. Production API URL Requirement

`src/services/api/http-client.ts` reads `process.env.EXPO_PUBLIC_API_URL` at Metro bundle time:
- In development (`__DEV__ === true`), it falls back to `http://10.0.2.2:4000/api/v1` for the Android emulator.
- In production/release bundles (`__DEV__ === false`), `http-client.ts` **throws immediately** if `EXPO_PUBLIC_API_URL` is missing or contains `10.0.2.2`, `localhost`, or `127.0.0.1`.

Always set `EXPO_PUBLIC_API_URL` before running a production APK build:
```bash
# Linux / macOS
export EXPO_PUBLIC_API_URL="https://api.yourdomain.com/api/v1"

# Windows PowerShell
$env:EXPO_PUBLIC_API_URL="https://api.yourdomain.com/api/v1"
```

## 3. Production Release Keystore Setup (Separate from Debug Signing)

Development/debug builds continue using Android's `debug.keystore` (`CN=Android Debug`) when `PRAWN_RELEASE_*` variables are absent. Production APKs distributed to users **must** use a dedicated production release keystore.

### Step 1: Generate the Production Keystore Once (Outside Git)
Store the generated `.keystore` file securely outside any Git repository (e.g., encrypted CI secret storage / hardware vault) and keep an offline backup. **Never commit `.keystore`, `.jks`, or keystore passwords to Git.**

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore "$HOME/secrets/prawn-release.keystore" \
  -alias prawn-release \
  -keyalg RSA -keysize 2048 -validity 10000
```

### Step 2: Automated Gradle Signing via Expo Plugin (`plugins/withAndroidReleaseSigning.js`)
`app.json` registers `./plugins/withAndroidReleaseSigning`, which automatically configures `android/app/build.gradle` during `npx expo prebuild` to:
- Preserve `signingConfigs.debug` unchanged for local development.
- Add `signingConfigs.release` reading `PRAWN_RELEASE_STORE_FILE`, `PRAWN_RELEASE_STORE_PASSWORD`, `PRAWN_RELEASE_KEY_ALIAS`, and `PRAWN_RELEASE_KEY_PASSWORD` from environment variables / CI secrets.
- Sign `release` builds with `signingConfigs.release` whenever `PRAWN_RELEASE_STORE_FILE` is present.

## 4. Generating the Signed Release APK

```bash
# 1. Inject build-time API URL and production signing secrets
export EXPO_PUBLIC_API_URL="https://api.yourdomain.com/api/v1"
export PRAWN_RELEASE_STORE_FILE="/secure/path/prawn-release.keystore"
export PRAWN_RELEASE_STORE_PASSWORD="<store-password>"
export PRAWN_RELEASE_KEY_ALIAS="prawn-release"
export PRAWN_RELEASE_KEY_PASSWORD="<key-password>"

# 2. Generate native Android project from app.json (includes signing plugin)
npx expo prebuild --platform android --clean

# 3. Build signed release APK
cd android
./gradlew assembleRelease        # Windows PowerShell: .\gradlew.bat assembleRelease
```

- **Production Output Artifact:** `android/app/build/outputs/apk/release/app-release.apk`

## 5. Verifying APK Signature & Signing Identity

Always verify the APK certificate before releasing to users to ensure it was signed by your production keystore (and **not** `CN=Android Debug`):

```bash
# Using Android SDK build-tools apksigner:
"$ANDROID_HOME/build-tools/37.0.0/apksigner" verify --print-certs android/app/build/outputs/apk/release/app-release.apk

# Or using OpenJDK keytool:
keytool -printcert -jarfile android/app/build/outputs/apk/release/app-release.apk
```

Confirm the printed `certificate DN` matches your production keystore issuer and keep the SHA-256 fingerprint recorded for future update verification.

## 6. Direct APK Distribution & User Installation Requirements

Because the APK is distributed directly outside Google Play Store (e.g., private download portal, MDM, or direct file share):
1. Host/share only the verified `app-release.apk` over HTTPS or trusted MDM.
2. **Android "Install unknown apps" Permission:** On each farmer's Android device (Android 8+), users installing the APK from Chrome, Files, WhatsApp, or a file manager will be prompted by Android **Settings -> Apps -> Special app access -> Install unknown apps** to allow installation from that source app once.
3. For updates, farmers simply download and open the new `app-release.apk` — Android updates the installed app in-place (preserving `SecureStore` / `AsyncStorage` session data unless cleared) provided `com.prawnmanager.farmer`, the signing certificate, and a higher `versionCode` match.

## 7. API Backward Compatibility

Because users do not update APKs simultaneously, older installed APKs continue calling `/api/v1/*` until updated; maintain backward compatibility on backend endpoints.
