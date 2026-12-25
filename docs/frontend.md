# Aegis frontend review

## Try the website

With the project dependencies installed, run `npx @expo/agent-cli dev --web --localhost` and open the address Expo prints. The signed-out home page and feature tour work without Firebase, Maps, GPS or a microphone. Select a feature, then use the previous and next controls to compare the four examples. The illustrated tour never dispatches an SOS.

| Route | What to review | Source |
| --- | --- | --- |
| `/` | Signed-out website, mobile menu, animated hero, privacy and FAQ | [Entry screen](../app/index.tsx) and [public components](../components/public) |
| `/?section=guide` | Feature tour and illustrative map | [Tour](../components/public/tour.tsx) |
| `/login`, `/register`, `/forgot-password` | Form layouts, validation and missing configuration messages | [Account layout](../components/public/account.tsx) and [auth screens](../app/%28auth%29) |
| `/onboarding` | First-run mobile introduction | [Onboarding](../app/%28auth%29/onboarding.tsx) |
| `/home` | Safety dashboard, signed-out state and links to the other four tabs | [Dashboard](../app/%28tabs%29/home.tsx) |
| `/location/live` | Start, copy and stop a manual share | [Sender](../app/location/live.tsx) |
| `/live` | Recipient page for a link with session and token parameters | [Viewer](../app/live.tsx) |
| `/settings/help` | What SOS dispatch status means | [Help](../app/settings/help.tsx) |

Expo Router reads the existing `app/` directory. Signed-in users enter the dashboard at `/home`. Native launches wait for the saved onboarding state before selecting the introduction or sign-in screen. Deployments of the single-page web export need to serve `index.html` for application routes, including direct visits to `/login`.

## Design and artwork

The riverfront scene shows an everyday walk with a phone. Violet points to the next action. Red draws attention to emergency controls and errors. The feature strip doubles as the tour selector, so a visitor can preview the experience before granting permissions.

The [Figma layout guide](https://www.figma.com/resource-library/website-layout-ideas/) informed the split composition. [Pinterest’s color guide](https://guide.pinterest.com/design/colors/) and [night city references](https://guide.pinterest.com/design/neon-japan-city/) informed the dusk palette. The illustration and vectors were created for Aegis.

- Drag the [shield and compass](../assets/aegis.svg) and [four grouped icons](aegis-icons.svg) into Figma for editing. The app renders the matching paths in [brand.tsx](../components/brand.tsx) and [tour.tsx](../components/public/tour.tsx).
- [Theme tokens](../constants/theme.ts) define Plus Jakarta Sans, colors, spacing and corner radii. Public content caps at 1280 pixels and switches to the compact layout below 860 pixels after accounting for font scale.
- Motion includes a compass pulse, a short entrance and drifting petals. Reduced motion disables the decorative animations and smooth section scrolling. The [riverfront image](../assets/riverwalk.webp) stays still.

## SOS and live sharing

- [SOS acquisition](../services/location/locationService.ts) waits up to five seconds for a position. Missing permission or a timeout sends a location-free alert. Older, unmarked zero-coordinate requests are treated as unavailable.
- [Dispatch](../functions/src/index.ts) uses one incident ID for initial submission and retry. The provider must accept a message for it to count as accepted. Acknowledgement does not establish receipt. Use incident history to review failures. An interrupted dispatch may remain unconfirmed. Call directly if needed.
- New contacts start with location sharing off. Only contacts with location sharing enabled can receive coordinates or a link through SOS, including retries. Changing this preference does not revoke a link already sent. Cancel or resolve the incident to end its link.
- [Foreground tracking](../services/location/tracking.ts) stops updating when the app closes. A valid link can still show the last recorded point. Stop sharing before closing the app to revoke a manual link immediately. The recipient page checks every ten seconds and clears the position on expiry, revocation or a failed check.
- [The reader](../functions/src/sharing.ts) accepts epoch milliseconds and Firestore timestamps. Both manual and SOS links use server-generated tokens and expire after one to 24 hours. Anyone holding an active link can view the shared point. Keep URLs out of logs, analytics and screenshots.

## Release dependencies

The client and hosted viewer use the same Firebase project. Deploy the updated Firestore rules, indexes and Cloud Functions alongside the app. The new ownership filter on notification history needs the index in [firestore.indexes.json](../firestore.indexes.json). Wait for that index to be ready.

The default link points to `https://<project-id>.web.app/live`. Export the web app to `dist` with the correct public Firebase settings. The [Firebase Hosting configuration](../firebase.json) serves the single-page app on direct visits. For another host, set Functions `SHARE_BASE_URL` and client `EXPO_PUBLIC_SHARE_BASE_URL` to the same HTTPS viewer URL. Keep the query string intact and disable referrer forwarding for that route.

Use a staging Firebase project, test contacts and a development build to verify GPS, push and SMS before live use. The local tests use simulated GPS fixes and stubbed messaging. Production delivery and background tracking are outside their scope.

## Checks

```sh
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
npx jest --runInBand --detectOpenHandles
npx @expo/agent-cli export --platform web
npm --prefix functions run build
npx firebase-tools emulators:exec --only firestore --project demo-aegis-ui 'node --test functions/test/sharing.test.cjs'
```

For native runtime checks, use a development build with the existing audio module. Use `npx @expo/agent-cli dev --android` followed by `npx @expo/agent-cli smoke --android` on a configured Android development machine.
