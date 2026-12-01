# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Sparkr Phase 2

Mobile ecosystem for Sparkr (restaurants, nail salons, spas): a Business & Influencer
app, a Customer app, and a web Admin panel, sharing one backend. Client: Kenny Moy,
Sparkr. Built by VocalEngineAI.

Full project understanding lives in [`docs/`](docs/01-overview.md) — start there.
Source of truth for the proposal itself is `Sparkr Phase 2 Proposal.pptx` in the repo
root; the docs/ files are a structured breakdown of it.

## Current phase

**Frontend-only**, building in this order:
1. Business & Influencer App (mobile) — **in progress**
2. Customer App (mobile)
3. Admin Dashboard (web)

No backend/API integration yet — screens use mocked/static data from `packages/shared`.
See [`docs/10-frontend-phase-plan.md`](docs/10-frontend-phase-plan.md) for the screen
inventory and build order within each phase.

## Repo structure

One monorepo (npm workspaces), not separate repos — all three frontends and the future
backend share types/contracts.

```
apps/
  business-app/   Expo RN app (business + influencer logins) — Phase 1
  customer-app/   Expo RN app — Phase 2 (not started)
  admin-web/      Next.js app — Phase 3 (not started)
packages/
  shared/         @sparkr/shared — TS types + mock data, used by all frontends (and later the backend)
  ui/             @sparkr/ui — design tokens shared by the two RN apps (admin-web has its own Tailwind config)
backend/          NestJS API — not started; placeholder README only
docs/             project documentation (this index continues below)
```

`business-app` uses Expo + NativeWind (Tailwind for RN) + React Navigation (bottom tabs).
Root-level `package.json` defines the npm workspaces; run `npm install` from the repo
root, not inside an individual app, so `@sparkr/shared`/`@sparkr/ui` stay linked.

## Commands

Run from `apps/business-app/`:

```bash
npx expo start            # dev server (also: npm run android | ios | web)
npx tsc --noEmit          # typecheck — the only automated check that exists today
npx expo install <pkg>    # add deps this way (SDK-compatible versions), not npm install
```

There is no test runner and no ESLint config yet. `npx expo lint` would scaffold one on
first run — only do that if asked.

## business-app architecture

- **One binary, two roles.** `src/context/AuthContext.tsx` holds a mock `role`
  (`business` | `influencer` | null). `src/navigation/RootNavigator.tsx` switches on it:
  null → `AuthNavigator` (welcome video reel → sign up / log in), otherwise
  `BusinessTabNavigator` or `InfluencerTabNavigator`. Auth is mocked: submitting the form just
  calls `signInAs(role)`. The animated splash overlays everything on launch; `useSplashDone()`
  tells screens underneath when it has gone.
  Screens live under `src/screens/{auth,business,influencer}/`.
- **Navigation is React Navigation (bottom tabs), not Expo Router.** `apps/business-app/AGENTS.md`
  is the stock Expo template and says to use Expo Router in `src/app/` — ignore that part;
  its Expo-version warnings (check `expo` major in package.json, read versioned docs) still apply.
- **Unbuilt screens** render `src/components/PlaceholderScreen.tsx` with an `upcoming`
  list taken from `docs/10-frontend-phase-plan.md`; replace it when building the feature.
- **Styling** is NativeWind `className` using the token names from `packages/ui/theme.js`
  (`bg-primary`, `text-textMuted`, `bg-surface`, …). The visual language is the reference in
  `sample.jpeg` (repo root): cream page (`background` `#FBF5EC`), periwinkle blue
  (`primary` `#5D78E3`) for header bands, pill buttons and active states, white floating
  cards (`surface` + `shadows.card`), soft fills inside cards (`muted`), and coral / peach /
  green (`coral`, `peach`, `green`, each with a `*Tint`) as accents and status colours. Text is
  ink (`text`), secondary text `textMuted`. `linen` / `navy` / `amber` are legacy aliases only.
  For non-className props (tab tints, SVG, shadows) import `colors`, `shadows`, `radii` from
  `@sparkr/ui`. `theme.js` is plain JS on purpose so `tailwind.config.js` can `require()` it —
  keep it JS and update `theme.d.ts` alongside.
- **Page anatomy:** every signed-in screen opens on a blue `HeaderBand` with rounded bottom
  corners and `Doodles` (little shapes). Hub screens draw the big white title in it; stack
  screens sit under the blue native header and get the band's tail. A `hero` card floats over
  the band edge (the sample's balance card). Signed-out screens use `AuthShell`: blue band,
  white card with underlined `IconField`s, social pills and footer link on the cream page.
- **Cards = tappable or expandable; everything else flat.** Anything you can tap or expand is
  its own white card (a `ListRow` with `onPress`, `FeatureCard`, FAQ items, review and deal
  cards, hub entries), stacked with a 12px gap. Static rows, switch rows, forms, charts and
  notes sit directly on the cream page with a hairline between rows. `Card` is also used for a
  single highlight (hero balance, stat tiles, action items). Don't wrap a group in a card just
  to group it; `ListCard` is a plain stack and does the right thing per row.
- **Monorepo wiring:** `metro.config.js` adds the repo root to `watchFolders`/`nodeModulesPaths`
  so Metro resolves the workspace packages; `@sparkr/shared` is consumed as raw TS (`main: index.ts`).
- **Mock data:** lives in `packages/shared`, split by area — types in `types/*.ts`, data in
  `mocks/*.ts` (business, home, marketing, customers, bookings, account), re-exported by the
  `types.ts` / `mocks.ts` barrels. The demo business is **Tang Sushie** (NYC sushi
  restaurant, owner Kenny Moy) — keep new business-side mocks consistent with it.
- **Business tabs** are Home · Marketing · Customers · Bookings · More. Every tab except
  Home is a native stack: a hub screen (`*HubScreen`, no header, large title, list of
  `FeatureCard`s) → feature screens under the native header. Param lists and screen-prop
  types live in `src/navigation/businessTypes.ts`; screens are in
  `src/screens/business/{marketing,customers,bookings,more}/`. Cross-tab links use
  `navigate("<Tab>", { screen, initial: false })` so the hub stays underneath.
- **Business UI kit:** `src/components/business/kit.tsx` — build business screens from it:
  shells `Screen` (props `hub`, `title`, `hero`, `bandContent`), `HeaderBand`, `Page`,
  `Section`; surfaces `Card` (tones white / tint / primary / accent / warning), `ListCard` (flat row group),
  `Badge`, `IconCircle`, `IconTile`, `Avatar`, `InfoBanner`, `ProgressBar`, `Dots`,
  `Doodles`; stats `StatTile`, `StatGrid`, `StatStrip`, `ColorTile`, `BarChart`, `Trend`;
  rows & controls `ListRow`, `SwitchRow`, `Toggle`, `Segmented` (`onBand` for the blue band),
  `Chips`, `FeatureCard`, `ActionCircle`, `EmptyState`, `LinkButton`, `Actions`,
  `useHeaderButton`; helpers `money`, `compact`, `initialsOf`, `toneColors`, `tileTone`,
  `notYet`. Tones are `primary | accent | warning | success | neutral` (blue / peach / coral /
  green / grey). `QrScanner.tsx` is the shared camera scanner (ticket entry + cashier coins).
  Everything tappable is the ui `Button` (pill; variants default / secondary / outline /
  ghost / destructive) or a native RN control (`Switch`, `TextInput` via ui `Input`) — don't
  hand-style `Pressable`s. Icons come from `@expo/vector-icons` (Ionicons).
  The Deals (`deals/common.ts` `D`) and Google (`google.tsx` `G`) sub-kits are palettes
  derived from the same theme tokens; don't put raw hex values in screens.
- **Text fields:** `components/business/Field.tsx` is the one text input. The `label` sits in
  the field while empty and lifts on focus; pass a `hint` (example text, e.g.
  "name@example.com") that appears once it lifts, and `helper` / `error` for the line beneath.
  It is the same underline look everywhere (auth cards, business forms, sheets): no box per
  field. `auth/IconField.tsx` is a thin wrapper, and the Google kit's `GTextField` and the
  picker's `SelectField` render the same shape. Plain ui `Input` is only for the search pill.
- **Choosing one option:** `components/business/Picker.tsx` — `PickerSheet` (bottom sheet of
  option cards; single-select with `value`/`onSelect`, multi with `values`/`onToggle`, or an
  action menu with no `value` and `destructive` options) and `SelectField` (the field that
  opens it; `underline` variant for auth cards). Use it instead of `Alert.alert` option lists.
  `Chips` / `Segmented` remain right for 2–4 short options.
- **Feedback:** `components/business/Toast.tsx` — `ToastProvider` is mounted in `App.tsx`;
  call `useToast()` and `toast.success / error / info(message, detail?)` (or `show(msg,
  "neutral")`) for non-blocking confirmations. Native `Alert.alert` is only for decisions
  (log out, cancel a booking, disconnect) and for `notYet` placeholders. Form validation
  errors stay inline under the field.
- **Marketing create/edit flows are built**: the campaign builder is a stack screen
  (`NewCampaignScreen`, route `NewCampaign { campaignId? }`, campaigns live in
  `context/MarketingContext.tsx`); vouchers / gift cards, posts, social posts, SMS scheduling,
  influencer profiles and change requests are sheets in `components/business/marketing/`.
  Media picking goes through `lib/media.ts` (expo-image-picker); the Analytics report PDF
  and text share through `lib/report.ts` (expo-print + expo-sharing). Wizards elsewhere
  (promo codes, phone bookings, tier thresholds, profile photos, settings) still call
  `notYet()` with a description of the flow. `NewEventScreen` (Bookings) is the other built
  create flow.
- **Other shared business components** (in `src/components/business/`): `BottomSheet` (modal
  sheet with a keyboard-safe `footer`; base for sheets/pickers), `DateTimeSheets` (date via
  `react-native-calendars`, time via hour·minute·AM/PM columns, both opened from a
  `SelectField`; dates are `"YYYY-MM-DD"` strings), `motion.tsx` (Reanimated `Reveal` etc.,
  respect reduce-motion; they take `style` only, **never `className`**), `MembershipCard` /
  `TierBadge` / `Coin` (loyalty visuals; every member gets one standard brand-blue card,
  not one per tier; `TierBadge`'s metal colours are fixed, not tokens),
  `map/MapPreview` (keyless Google Maps embed + "Open in Maps").
- **Platform splits** use the `.web.tsx` suffix (e.g. `map/MapFrame.tsx` uses WebView,
  `MapFrame.web.tsx` an iframe). Keep the web build working — `npm run web` is a supported target.
- The influencer side is mostly placeholders (`screens/influencer/`) until Phase 1 business
  screens are done.

## Docs index

- `docs/01-overview.md` — project summary, problem/solution, doc map
- `docs/02-apps-and-architecture.md` — the three apps, proposed tech stack, dependencies
- `docs/03-business-app-features.md` — business features 1–16 (campaigns, Google,
  social, SMS, vouchers, deals, posts, One-Tab, customers, membership, coins, NFC, reservations)
- `docs/04-customer-app-features.md` — customer features 17–19 (discover, profiles, map)
- `docs/05-influencer-app-features.md` — influencer features 20–23
- `docs/06-admin-panel-features.md` — admin features 24–26
- `docs/07-events-and-tickets.md` — events/ticketing (cross-app)
- `docs/08-business-model.md` — revenue/fee structure, money-flow rules
- `docs/09-timeline-and-scope.md` — schedule, scope, assumptions, client responsibilities
- `docs/10-frontend-phase-plan.md` — our implementation plan (this is what to follow when building)
