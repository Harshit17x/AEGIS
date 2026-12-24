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
| `/settings/help` | What SOS dispatch status means | [Help](../app/settings/help.tsx) |

Expo Router reads the existing `app/` directory. Signed-in users enter the dashboard at `/home`. Native launches wait for the saved onboarding state before selecting the introduction or sign-in screen. Deployments of the single-page web export need to serve `index.html` for application routes, including direct visits to `/login`.

## Design and artwork

The riverfront scene shows an everyday walk with a phone. Violet points to the next action. Red draws attention to emergency controls and errors. The feature strip doubles as the tour selector, so a visitor can preview the experience before granting permissions.

The [Figma layout guide](https://www.figma.com/resource-library/website-layout-ideas/) informed the split composition. [Pinterest’s color guide](https://guide.pinterest.com/design/colors/) and [night city references](https://guide.pinterest.com/design/neon-japan-city/) informed the dusk palette. The illustration and vectors were created for Aegis.

- Drag the [shield and compass](../assets/aegis.svg) and [four grouped icons](aegis-icons.svg) into Figma for editing. The app renders the matching paths in [brand.tsx](../components/brand.tsx) and [tour.tsx](../components/public/tour.tsx).
- [Theme tokens](../constants/theme.ts) define Plus Jakarta Sans, colors, spacing and corner radii. Public content caps at 1280 pixels and switches to the compact layout below 860 pixels after accounting for font scale.
- Motion includes a compass pulse, a short entrance and drifting petals. Reduced motion disables the decorative animations and smooth section scrolling. The [riverfront image](../assets/riverwalk.webp) stays still.

## Integration findings

The website can be reviewed independently of these existing service issues. Verify them in a development environment before relying on live safety features.

| Finding | Implication |
| --- | --- |
| [SafetyContext](../context/SafetyContext.tsx) substitutes coordinates `0, 0` when location acquisition fails. [SOS dispatch](../functions/src/index.ts) accepts those coordinates. | An alert could display a false location. The client and server need an explicit location-unavailable state. |
| [Manual sharing](../services/firebase/firestore.ts) stores expiration in milliseconds. The [shared-location reader](../functions/src/index.ts) expects a Firestore timestamp. | A manually created link may be treated as expired. Test both manual and SOS links with the configured recipient site. |
| The SOS function includes a location link in alerts independently of the trip-sharing preference. The provider response alone determines the stored delivery flag. | The contact editor and FAQ explain the sharing behavior. The dashboard and incident views report provider acceptance. A recipient may still miss an alert. |
| [Location services](../services/location/locationService.ts), [Firebase configuration](../constants/config.ts) and [AI services](../services/ai/aiService.ts) rely on external configuration. | Test authenticated trips and dispatch with dedicated test accounts and messaging providers. Inspect the data source before interpreting any area assessment. |

## Checks

```sh
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
npx jest --runInBand --detectOpenHandles
npx @expo/agent-cli export --platform web
```

For native runtime checks, use a development build with the existing audio module. Use `npx @expo/agent-cli dev --android` followed by `npx @expo/agent-cli smoke --android` on a configured Android development machine.
