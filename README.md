# AEGIS – AI-Powered Women Safety & Surveillance Platform

AEGIS is a privacy-first, production-oriented personal security platform built with **React Native (Expo + TypeScript)**, **Firebase (Auth, Cloud Firestore, Cloud Functions, Cloud Messaging)**, **Google Maps**, and an optional **Python FastAPI AI Backend**.

---

## Website preview

Run `npx @expo/agent-cli dev --web --localhost` with dependencies installed. The signed-out website includes an interactive feature tour at `/?section=guide`. The dashboard lives at `/home`. See the [frontend review](docs/frontend.md) for the route map, editable SVG assets, design references and service limitations.

## Key Features

- **Emergency SOS System**: Press-and-hold countdown SOS button, optional shake-gesture trigger, GPS coordinate capture, Firestore incident logging, Cloud Functions alert dispatch with provider acceptance tracking (`notification_logs`), expiring live-location sharing links, retry for failed notifications, false-alarm cancellation with confirmation, and direct local emergency calling.
- **Live Location & Safe Route Navigation**: Google Maps integration with destination search, multiple walking route options, ETA, live trip sharing, arrival notifications, and transparent safety indicators (explicitly showing when no verified local crime dataset is available rather than fabricating scores).
- **AI Threat Shield**: Contextual area risk analysis with explicit confidence, data source, timestamp, and limitations, plus user-consented movement anomaly detection.
- **AI Audio Guard**: User-controlled local microphone monitoring via `expo-av`, configurable sensitivity, distress keyword detection, visible recording indicator, and mandatory user confirmation before activating SOS.
- **Emergency Contacts**: Full CRUD (add, edit, delete, set primary contact, phone validation, SMS/Push/Live GPS preferences).
- **Fake Call Simulator**: Local incoming call simulation with customizable caller profiles, delay timer, ringing animation, and active call duration screen (clearly labeled as a simulation).
- **Incident History, Profile, Privacy & Help**: Full incident audit trail with per-contact notification status, medical profile notes, live OS permission controls, and emergency guidance.

---

## Project Structure

```text
AEGIS/
├── app/
│   ├── _layout.tsx                 # Root Stack + AuthProvider + SafetyProvider
│   ├── index.tsx                   # Website and native entry routing
│   ├── live.tsx                    # Signed-out recipient of a location link
│   ├── (auth)/
│   │   ├── onboarding.tsx          # 2. Onboarding Screens
│   │   ├── login.tsx               # 3. Login
│   │   ├── register.tsx            # 4. Registration
│   │   └── forgot-password.tsx     # 5. Forgot Password
│   ├── (tabs)/
│   │   ├── _layout.tsx             # Bottom Tab Navigation
│   │   ├── home.tsx                # 6. Home Dashboard
│   │   ├── navigate.tsx            # 9. Safe Route Navigation
│   │   ├── ai-shield.tsx           # 10. AI Threat Shield
│   │   ├── contacts.tsx            # 12. Emergency Contacts
│   │   └── settings.tsx            # 16. Settings
│   ├── sos/
│   │   ├── index.tsx               # 7. Emergency SOS
│   │   ├── history.tsx             # 13. Incident History
│   │   └── fake-call.tsx           # 14. Fake Call
│   ├── location/
│   │   └── live.tsx                # 8. Live Location
│   ├── ai/
│   │   └── audio-guard.tsx         # 11. AI Audio Guard
│   └── settings/
│       ├── profile.tsx             # 15. User Profile
│       ├── privacy.tsx             # 17. Privacy & Permissions
│       └── help.tsx                # 18. Help & Emergency Information
├── components/                     # Reusable UI components (SOSButton, GlassCard, etc.)
├── constants/                      # Theme tokens & environment config
├── context/                        # AuthContext & SafetyContext
├── services/                       # Firebase, Location, Notifications, SOS, AI
├── functions/                      # Firebase Cloud Functions (Node.js + TypeScript)
├── ai_backend/                     # Optional Python FastAPI AI Risk & Audio Service
├── __tests__/                      # Jest unit tests
├── firestore.rules                 # User-scoped Firestore security rules
├── firestore.indexes.json          # Composite Firestore indexes
└── .env.example                    # Environment variable template
```

---

## Setup & Installation

### 1. Mobile App (Expo + TypeScript)

```bash
cd AEGIS
cp .env.example .env
npm install
```

Fill in `.env` with your Firebase Web SDK keys and Google Maps API key:
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (enable **Maps SDK for Android**, **Maps SDK for iOS**, and **Directions API**)

Start the Expo dev server:
```bash
npx expo start
```

### 2. Firebase Backend (Firestore Rules & Cloud Functions)

```bash
cd functions
npm install
npm run build
```

The [sharing setup notes](docs/frontend.md#release-dependencies) describe the recipient page, foreground updates and link revocation. Firebase Hosting serves the web export in `dist`. Set the public Firebase variables and run `npx @expo/agent-cli export --platform web` before releasing the site.

Deploy rules, indexes, and functions using the Firebase CLI:
```bash
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes,functions
```

> **Optional SMS Gateway**: To enable SMS dispatch from `triggerSOS`, configure `SMS_WEBHOOK_URL` and `SMS_WEBHOOK_SECRET` as Cloud Functions environment variables. Never place private secrets in `.env` with `EXPO_PUBLIC_`.

### 3. Python FastAPI AI Backend (Optional)

```bash
cd ai_backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

Set `VERIFIED_INCIDENTS_PATH` to a JSON array of `{ "latitude": number, "longitude": number }` records if you have a verified municipal incident dataset. If unset, AEGIS transparently reports `data_available: false` and never fabricates crime statistics.

---

## Testing & Verification

Run TypeScript type-checking and Jest unit tests:
```bash
npx tsc --noEmit
npx jest
```

Build Cloud Functions TypeScript:
```bash
cd functions && npm run build
```

---

## Android Build Instructions

1. Configure `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` and `google-services.json` (for FCM push notifications on Android) in your EAS / Expo project.
2. Build an Android APK or AAB using EAS Build:
   ```bash
   npx eas-cli build --platform android --profile preview
   ```
3. Or generate native Android project files locally:
   ```bash
   npx expo prebuild --platform android
   npx expo run:android
   ```
