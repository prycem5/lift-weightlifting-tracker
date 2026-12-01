# Frontend (`web/`)

LIFT's frontend is a mobile-first Next.js Progressive Web App for logging workouts, tracking personal records, and reviewing training history.

## Development

```bash
npm install
npm run dev
```

Set these variables in `web/.env.local` (or in the hosting environment):

| Variable | Source |
|---|---|
| `NEXT_PUBLIC_USER_POOL_ID` | CDK output `UserPoolId` |
| `NEXT_PUBLIC_USER_POOL_CLIENT_ID` | CDK output `UserPoolClientId` |
| `NEXT_PUBLIC_LIFT_ENDPOINT` | CDK output `ApiUrl` |
| `NEXT_PUBLIC_REGION` | AWS region of the stack |

Available checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

The package has no `test` script or frontend test files.

## Stack and routes

| Area | Implementation |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript |
| Styling and icons | Tailwind CSS 4, semantic theme tokens, `lucide-react` |
| Font | Inter via `next/font` |
| Authentication | AWS Amplify v6 and Amazon Cognito |
| Local workout storage | Dexie 4 over IndexedDB |
| Hosting | Vercel |

| Route | Group | Purpose |
|---|---|---|
| `/` | `(public)` | Install instructions and QR code for browser sessions |
| `/login` | `(pwa)` | Sign in, sign up, email confirmation, and password reset |
| `/dashboard` | `(pwa)` | Home, History, Profile, and workout tracking |

`components/pwaGate.tsx` directs users based on install and sign-in state. The PWA manifest uses standalone display mode and starts at `/dashboard`; the viewport enables safe-area insets. The gate is a UX control, not a security boundary—API access is enforced by the backend.

## Data and persistence

- `context/AppDataContext.tsx`, mounted by `app/(pwa)/layout.tsx`, loads the user, PRs, exercises, workouts, and workout statistics. Dashboard components use `useAppData()` instead of duplicating shared requests.
- `utils/api.ts` is the authenticated REST client. It obtains the current Amplify ID token and sends it as a bearer token to `NEXT_PUBLIC_LIFT_ENDPOINT`.
- `types/liftEntities.ts` mirrors the backend `User`, `Workout`, `Exercise`, `Set`, and `PR` entities. Backend/API shapes are unchanged by the frontend UI.
- `utils/db.ts` defines the `LiftCache` IndexedDB database:

  | Table | Key | Contents |
  |---|---|---|
  | `activeWorkout` | `&localId` (`"active-session"`) | In-progress workout metadata |
  | `activeSets` | `++localId`, indexed by `exerciseId` | Logged sets and display names |

- `utils/cache.ts` persists active workouts and sets as they are created or edited. Dashboard startup offers to resume or discard a cached session. Removing an exercise deletes its active sets; canceling or successfully syncing clears the session.
- Completed workouts live on the server. History details fetch sets when opened; AppData also loads sets for recent workouts to calculate weekly volume.

## Dashboard and workout flow

- The dashboard is one page with persistent in-page Home, History, and Profile sections. Bottom navigation order is Profile · center action · History. The center action starts a workout on Home or returns to Home from another section.
- A new workout opens in an expanded sheet. A restored workout prompts for resume/discard; resumed sessions appear in a compact bar above navigation. Workout state and the Dexie restore check remain owned by the dashboard.
- `components/themed/workoutTimer.tsx` isolates one-second timer updates. `exerciseSetCard.tsx` is memoized and handles set entry, adding sets, and whole-exercise removal.
- `searchBar.tsx` uses exercises from `AppDataContext`. `workoutHistorySheet.tsx` loads a selected workout's sets on demand.
- Finishing calls `utils/workoutSync.ts`: create the workout, post its sets in parallel, create or update any broken PRs using PRs already in AppData, and clear the local session only after writes succeed. The completion sheet then shows workout stats and any new PRs, and AppData refreshes.
- Profile theme preference controls the global dark/light palette and avatar (`/pfp.jpg` in dark mode, `/pfp_light.jpg` in light mode). Username changes use the existing user-update endpoint.

For detailed visual tokens, screen behavior, and accessibility requirements, see [the design guide](./docs/design/design.md).
