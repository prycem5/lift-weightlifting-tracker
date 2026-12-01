# LIFT Frontend Design Guide

This guide is the source of truth for the `web/` app's design, behavior, and frontend architecture. Keep existing behavior when this guide is silent; when it conflicts with reference images or old styling, follow this guide.

## Principles and boundaries

- Keep the current directory and route structure. Home, History, and Profile are in-page dashboard sections, not separate routes.
- Keep changes in `web/`. Do not change API shapes, entity types, or the Dexie schema. Do not add dependencies without approval.
- Preserve `PwaGate` and its redirect behavior. For Next.js routing or metadata changes, consult the relevant Next.js 16 guide in `node_modules/next/dist/docs/`.
- Use semantic theme classes, not raw colors or `zinc-*`. Avoid shadows, blur, gradients, and emoji. Use `lucide-react` icons and provide pressed states; never rely on hover alone.
- Prioritize readable data, quiet surfaces, and touch targets at least 44×44px. Respect reduced-motion settings.

## Visual system

Use the semantic classes `bg-app`, `bg-surface`, `bg-elevated`, `border-border-subtle`, `text-primary`, `text-secondary`, `text-muted`, `bg-accent`, `text-accent-contrast`, `text-pr`, and `text-danger`.

| Token | Dark | Light | Purpose |
|---|---|---|---|
| `app` | `#0B0B0C` | `#F6F6F7` | Screen background |
| `surface` | `#151517` | `#FFFFFF` | Cards, sheets, navigation |
| `elevated` | `#1E1E21` | `#EFEFF1` | Raised cards, fields, mini-bar |
| `border-subtle` | `#2A2A2E` | `#E2E2E6` | Borders and separators |
| `primary` | `#F5F5F6` | `#0B0B0C` | Main text and values |
| `secondary` | `#A1A1AA` | `#52525B` | Supporting text |
| `muted` | `#8B8B94` | `#6B6B75` | Hints and inactive labels |
| `accent` | `#4C8DFF` | `#2563EB` | Actions, links, selected navigation |
| `accent-contrast` | `#061226` | `#FFFFFF` | Content on accent |
| `pr` | `#F5B544` | `#B45309` | Personal records; in light mode, use on app/surface only |
| `danger` | `#FF6B6B` | `#C62828` | Destructive actions and errors |

Keep the corresponding CSS variables and Tailwind mappings in `app/globals.css`. Inter is the app font. Use `tabular-nums` for timers, reps, weights, volumes, and counts. Inputs must remain at least 16px to prevent mobile browser zoom.

Use 20px screen padding and 16–20px sheet/dialog padding. Cards generally use 16px radii; fields and buttons use 10–12px; sheets use 24px top corners. Prefer 1px token borders over shadows. Use a dark scrim (`rgba(0,0,0,0.6)`) behind overlays.

## App structure and data ownership

- `/dashboard` and `/login` remain under the existing `(pwa)` route group. Its layout provides `AppDataProvider`.
- The Dashboard owns the Home/History/Profile section selection, active-workout state, Dexie restoration, and resume confirmation. Keep these sections in-page so the workout remains mounted while switching sections.
- `AppDataContext` is the shared source for `user`, `prs`, `exercises`, `workouts`, `workoutStats`, and loading state. Use its refresh and preference-update functions rather than adding duplicate requests.
- `BottomNavBar` is mounted by the Dashboard and hosts `ActiveWorkoutSheet`. Do not add route-based tabs, a `WorkoutSessionProvider`, or a separate `WorkoutDock`.
- Navigation order is Profile · center action · History. The center action shows Plus on Home with no active workout; otherwise it returns to Home. The nav is at least 88px tall.
- Use an `h-dvh` app shell, internal screen scrolling, and safe-area insets for navigation and sheet footers.

| Component/helper | Responsibility |
|---|---|
| `bottomNav.tsx` | Profile · center action · History navigation; center button starts a workout on Home or returns to Home elsewhere |
| `activeWorkoutSheet.tsx` | Workout UI, set state, local persistence, finish/cancel actions |
| `workoutTimer.tsx` | Isolated one-second timer updates |
| `exerciseSetCard.tsx` | Memoized exercise header, add/remove controls, reps and weight inputs |
| `searchBar.tsx` | Search exercises and loading/empty states using `AppDataContext` |
| `bottomSheet.tsx` | Shared sheet presentation, drag, focus, Escape, and scroll-lock behavior |
| `workoutSync.ts` | Submit workout, sets, and PR changes; clear local session only after successful writes |
| `cache.ts` | Dexie active-workout and set persistence |
| `workoutHistorySheet.tsx` | Fetch sets on demand and show workout details |

## Screens and behavior

### Home

- Show the localized date, `Hello, {displayName}!`, and a **GET STARTED.** card when no workout is active. Its subtitle is **Tap + below to start an empty workout.**
- Show weekly workouts and lbs lifted plus **Total PRs** (`prs.length`, an all-time count). Recent shows the latest three workouts with date, duration, and a chevron.
- While data loads, show skeletons. Empty Recent copy: **No workouts found.**

### History

- Show the total workout and PR counts, with workouts grouped by month.
- Rows show date and duration only; the `Workout` entity has no per-workout volume, exercise count, or PR data. Do not fetch sets for each row.
- Selecting a row opens workout details. Fetch and group its sets on demand, then show set values and total volume. Empty copy: **No completed workouts found.**

### Active workout

- A new workout opens in an expanded **85dvh** sheet. A restored workout first asks whether to resume; on resume, show the collapsed mini-bar.
- While active, the mini-bar appears above the bottom navigation on every section. It shows **Workout in progress**, a live timer, and **Resume**.
- The sheet has a dated header and timer, exercise search, memoized exercise cards, and pinned Cancel/Finish actions. `WorkoutTimer` owns its one-second state so timer ticks do not re-render the sheet's search and exercise cards.
- Each exercise card has **+ Set**, an X that removes the entire exercise, and labeled reps/weight inputs. Ask for confirmation before removing if any set has non-zero reps or weight; otherwise remove immediately.
- Keep Dexie write-through when sets are added or edited and when exercises are removed. Cancel and finish require confirmation.
- Finish uses `submitWorkoutSession`: `POST /workout`, then `POST /set` for all sets in parallel, then `POST /pr` or `PUT /pr/:id` for broken records. Compare against PRs from `AppDataContext`; do not add a PR fetch. Clear the active cache only after the writes succeed. On success, show the completion sheet and refresh AppData.

### Workout completion and workout details

- Completion is a **70dvh** sheet with **Workout complete**, time, rounded volume, set count, and any broken PRs. Show **NEW PERSONAL RECORDS** only when there are PRs. PR rows use `bg-surface`; Done, scrim dismissal, or dragging down ends the workout.
- Workout details use a **75dvh** sheet. Load sets when the sheet opens and show loading, error, and empty states.

### Profile and username

- The avatar is 88px. Use `/pfp.jpg` in dark mode and `/pfp_light.jpg` in light mode. Show the display name and **Change username**.
- Dark mode reads `user?.darkMode ?? true` and saves through `updateUserPreferences`. Metric system stays disabled with the note **\* Metric system customization will arrive in v1.2.**
- Stats show total workouts and personal records. Sign out routes to `/login`.
- Username changes use the existing `updateUserPreferences` / `PUT /user` path. Trim the value, cap it at 30 characters, disable Save for empty or unchanged values, and show save errors in the dialog.

### Login and public splash

- Keep existing authentication logic, including the `buttonType` state machine. Use the same theme tokens and Inter; login copy includes **Let's get to work.**
- Keep the public splash's existing copy, install steps, and QR code on a white tile. Do not change PWA gate behavior.

## Sheets, motion, and accessibility

- `BottomSheet` accepts `isOpen`, `onClose`, optional `height` (`"auto"` or a `dvh` value), children, and an accessible label. It uses a grab handle, scrim, and 200ms transition.
- Drag from the handle or explicitly marked header targets, not scrolling content. Close/collapse after a downward drag over 80px or velocity over 0.5px/ms; otherwise snap back. Dragging the active workout collapses it; dragging other sheets closes them. Tapping the handle also closes/collapses.
- Sheets and dialogs lock body scrolling, move focus inside, trap focus, restore focus on close, and close with Escape. Use real buttons, labels, and accessible names; hide decorative icons from assistive technology.
- Use skeletons instead of empty states during loading. Keep pinned actions reachable with the mobile keyboard open.
- Use short pressed states and 200ms sheet/dialog transitions; disable motion appropriately for `prefers-reduced-motion`.

## Copy and status

Preserve the exact bolded copy in this guide. Important confirmation text:

- Resume: **Resume Active Workout?** / **An in-progress workout was found from a previous session. Would you like to resume it?**
- Cancel: **Cancel this workout?** / **Your progress won't be saved.**
- Finish: **Finish this workout?** / **This will end and save your session.**
- Remove: **Remove {exerciseName}?** / **This removes the exercise and its sets from this workout.**

Resolved decisions: the PR tile is all-time and labeled **Total PRs**; history rows omit unavailable per-workout metrics; X removes an exercise, not an individual set; username uses the existing user endpoint; both themes are implemented. The written spec takes precedence over conflicting reference artwork. Sample values in images are placeholders.

## Verification

For code changes, run `npm run lint`, `npx tsc --noEmit`, and `npm run build`. This package currently has no test script or frontend test files. For affected UI paths, manually check theme switching, username updates, workout persistence/restoration and submission, history details, mobile safe areas, keyboard access, and reduced motion.
