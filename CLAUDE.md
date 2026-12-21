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
2. Customer App (mobile) — **in progress**
3. Admin Dashboard (web) — **built, redesigned Dec 2026** (see `admin-web`'s own section
   below): mocked staff auth, shell, and 17 pages — Overview, Businesses, Influencers,
   Customers, Approvals, Disputes & Moderation, Campaigns, Events & Tickets, Featured
   Marketing, Announcements, Payments, Fees & Pricing, Coupons, Reports, Feature Control,
   Staff & Roles, Audit Log. All on mocked data/local state, same as the two mobile apps —
   no backend to persist to yet.

No backend/API integration yet — screens use mocked/static data from `packages/shared`.
See [`docs/10-frontend-phase-plan.md`](docs/10-frontend-phase-plan.md) for the screen
inventory and build order within each phase.

## Repo structure

One monorepo (npm workspaces), not separate repos — all three frontends and the future
backend share types/contracts.

```
apps/
  business-app/   Expo RN app (business + influencer logins) — Phase 1
  customer-app/   Expo RN app (customers) — Phase 2, scaffolded; its own store app
  admin-web/      Next.js app — Phase 3, in progress
packages/
  shared/         @sparkr/shared — TS types + mock data, used by all frontends (and later the backend)
  ui/             @sparkr/ui — design tokens + the shared RN UI kit (components/, lib/utils) used by both mobile apps
                  (admin-web has its own Tailwind config)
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
- **Nothing is a placeholder screen any more**; the only unbuilt actions are `notYet()` calls
  that name the flow (social sign-in, Stripe dashboard, notifications, card entry, support
  channels), all of which need the backend.
- **One theme for both mobile apps: the customer app's** (signed off by the client, Dec 2026;
  the business & influencer app was rebuilt on it). Styling is NativeWind `className` using the
  token names from `packages/ui/theme.js` (`bg-background`, `text-textMuted`, `bg-surface`, …);
  neither app overrides a token. Near-white page (`background` = `paper` `#FDFCFA`; `cream`
  is a legacy token, no longer the page), white floating cards (`surface` + `shadows.card`),
  soft sky-blue fills inside cards and for the search pill (`muted`), hairlines in that same
  soft blue (`border`), controls (field underlines, outline buttons) in the clearer `control`
  blue, and the mascot's gold / cheek coral / green (`gold`, `coral`, `green`, each with a
  `*Tint`) as accents and status colours. Text is ink (`text`), secondary text `textMuted`.
  The colours come from the Sparkr brand — the app tile's cyan → blue gradient and the star
  mascot (`apps/business-app/assets/brand/`); `sample.jpeg` (repo root) was the first,
  cream-and-bands reference and now only describes the signed-out screens.
  **The brand colour is a three-stop ramp off the logo**, not one swatch: `primary` / `teal`
  `#06C3D6` (bright cyan) → `primaryDeep` / `tealDeep` `#0B86D8` → `deepBlue` `#0A6BF5`.
  Which one you reach for is decided by what sits on it, so pick deliberately:
  `primary` only where the colour is a **fill** with nothing small on top (progress fills,
  switch tracks, dots, chart bars, the `Photo` fallback gradient, the splash, the auth band);
  `primaryDeep` wherever it carries **white text** (the default `Button`, the tab bar's centre
  button, badges, selected pills, our chat bubbles, solid avatars) or **is** text / a small
  icon / a 1–2px rule on a light surface (`text-primaryDeep`, `border-primaryDeep`,
  `toneColors("primary")`, the `SlidingTabs` underline); `deepBlue` as the bottom of the auth
  band gradient and for cool accents. `cyan` `#1DE8E0` is the brightest corner of the tile,
  for highlights and sparkles. `blue*` and `peach*` are aliases for `teal*` and `gold*` kept
  from the old palette; `linen` / `navy` / `amber` are legacy aliases only.
  For non-className props (tab tints, SVG, shadows) import `colors`, `shadows`, `radii` from
  `@sparkr/ui`. `theme.js` is plain JS on purpose so `tailwind.config.js` can `require()` it —
  keep it JS and update `theme.d.ts` alongside.
- **Page anatomy (signed in): flat tops, no bands.** The kit `Screen` is `flat` by default:
  a hub screen has no native header and opens on its own pinned top (`Screen hub sticky`
  with a 22px ink `title`, or a `bandContent` row such as Home's avatar + greeting + bell, the
  way the customer Me screen pins its profile row); its `HubStats` card is the first child,
  not a `hero`. A stack screen sits under the plain white native header (ink title, bare back
  arrow; `stackOptions` in both tab navigators) and is a plain `Screen`, with `jumpLinks`
  where it has many sections. Page-level toggles are `SlidingTabs` (one sliding underline),
  pinned with `bandContent` + `bleed` when they switch the whole page; longer filter rows are
  `JumpChips muted`. The header's one action is `useHeaderButton` (a soft-tinted pill).
  `HeaderBand flat={false}`, `bandGradient()` and `Doodles` survive only for the signed-out
  screens: `AuthShell` (in `@sparkr/ui/components/auth/`, shared by both apps) runs the logo
  gradient band with a white card of underlined fields, social pills and a footer link.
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
  restaurant, owner Kenny Moy) — keep new business-side mocks consistent with it. Sample
  photos are hosted Unsplash URLs made with `samplePhoto(id, w, h)` from `mocks/business.ts`;
  `mockBusiness.logo / cover / photos`, `Deal.image`, `Voucher.image`,
  `MemberPromotion.image` and `BusinessEvent.photos` are what the customer app's
  `mocks/customerApp.ts` derives Tang Sushie's pictures from, so a photo set on the business
  side is the one customers see.
- **Tiers are for businesses, not customers.** Customers have no Bronze/Silver/Gold or any
  other tier: every member of a business gets the same card and the same offers. Tiers will be
  business plans that unlock different features; they are not designed yet, so don't build
  them or add customer tiers back. Member Promotions holds the member offers; it lives in the Marketing
  stack only (not Customers), with its offers in `context/MemberPromotionsContext.tsx`.
  Customer segments live with SMS on Marketing → SMS & Segments, not under Customers.
- **Business tabs** are Marketing · Customers · **Home** (the raised centre button) ·
  Bookings · More, on the shared floating tab bar (`@sparkr/ui/components/TabBar`: one white
  bar with a cradle scooped out for the brand-blue centre button, labels under the icons; the
  customer app uses the same bar with Discover in the middle). Both role navigators wrap their
  tabs in `BottomSpaceContext.Provider value={useTabBarSpace()}` so every `Screen` leaves room
  under the overlaying bar. Every tab except Home is a native stack: a hub screen
  (`*HubScreen`, pinned title, `HubStats`, list of `FeatureCard`s) → feature screens under the
  white native header. Param lists and screen-prop types live in
  `src/navigation/businessTypes.ts`; screens are in
  `src/screens/business/{marketing,customers,bookings,more}/`. Cross-tab links use
  `navigate("<Tab>", { screen, initial: false })` so the hub stays underneath.
- **Shared UI kit (`packages/ui`).** The generic components live in the `@sparkr/ui` package so
  the customer app uses the same ones; import them by path, e.g. `@sparkr/ui/components/kit`,
  `@sparkr/ui/components/ui/button`, `@sparkr/ui/lib/utils` (`cn`). Bare `@sparkr/ui` is only
  the theme tokens: there is deliberately no barrel, so an app bundles (and must install the
  native deps of) only what it imports. Inside the package, files import each other and
  `../theme` relatively and never reach into an app; the package's `peerDependencies` list
  what the apps must install. Both apps' `tailwind.config.js` scan `packages/ui/components`.
  Business-only components (marketing, deals, events, Google kit, `Terms`, `BankCard`,
  `RadiusMap`) stay in `apps/business-app/src/components/business/`.
- **UI kit:** `@sparkr/ui/components/kit` — build screens from it:
  shells `Screen` (props `hub`, `title`, `hero`, `bandContent`, `overlap`, and `jumpLinks` —
  the row of section chips under the band; each `Section` with a matching `id` is a scroll
  target, as on the Google screen), `HeaderBand`, `Page`, `Section`; surfaces `Card` (tones white / tint / primary / accent / warning — use it rather
  than hand-writing `bg-surface rounded-card`), `OptionCard` (the one tappable/selectable white
  card: pickers, FAQ rows, platform toggles, post cards; `selected` draws the brand ring,
  `column` stacks, `pad` retunes padding) with `CheckCircle` for its trailing tick,
  `ListCard` (flat row group),
  `Badge`, `Avatar`, `InfoBanner` (only for a live state, never an explanation),
  `ProgressBar`, `Dots`, `Doodles` (auth only); `IconCircle` / `IconTile` exist but **rows,
  feeds and action cards lead with a plain ink outline `Icon`**, never a tinted tile (the
  customer rule): `ListRow` / `SwitchRow` `icon=` and `FeatureCard` draw that glyph themselves,
  `iconTone` colours it only where colour means something (green in, coral out / urgent);
  stats `StatGrid`, `StatStrip`, `ColorTile`, `BarChart`, `Trend`, `Metric` (a
  figure + unit for a card's numbers row), `HubStats` (the three-figure card every hub and
  Home open with; the one place tinted circles remain); `EmptyState` takes an `action` (the
  one "New …" button) — never hand-roll an empty block;
  rows & controls `ListRow`, `SwitchRow`, `Toggle`, `Segmented` (sheets and forms only, 2–3
  short options; page toggles are `SlidingTabs`), `Chips`, `JumpChips` (`muted` filter
  pills), `FeatureCard`, `ActionCircle` (legacy; use `ActionTile`), `EmptyState`,
  `LinkButton`, `Actions`,
  `useHeaderButton`, and for sheet forms `FieldGroup` (small-caps label + controls + error/hint
  line), `Preset` (the small pill that fills a form or picks one of a few short options: light
  brand tint, solid brand blue while `selected`, i.e. while the form holds its value) laid out
  in a wrapping `PresetRow` (not the scrolling `Chips`, which is for page filters), `PresetChoice`
  (single-select row of them), and
  `DayPicker` (Mo–Su circles, picked days soft grey, plus Weekdays / Weekends / Every day); helpers `money`, `compact`, `initialsOf`, `toneColors`, `tileTone`,
  `notYet`. Tones are `primary | accent | warning | success | neutral` (teal / gold / coral /
  green / grey). `components/QrScanner.tsx` is the shared camera scanner (ticket entry + cashier coins).
  Everything tappable is the ui `Button` (pill; variants default / secondary / outline /
  ghost / destructive), an `OptionCard`/`FeatureCard`/`ListRow`, a `LinkButton` (standalone
  text link) or `FooterLink` (prompt + action in one line, `onBand` for the white version),
  or a native RN control (`Switch`, `TextInput` via ui `Input`) — don't hand-style
  `Pressable`s. A raw `Pressable` is only right for a backdrop scrim, a chart hit target or
  an inline affordance inside a field, and those say so in a comment.
  **Icons** go through `@sparkr/ui/components/icons` `Icon` (also re-exported by the kit),
  never a direct `Ionicons` / Lucide import in a screen. Name icons the Ionicons way
  (`"calendar-outline"`). Both sides draw **Ionicons** (the client preferred them after
  trying Lucide on the influencer side). `Icon` can still draw Lucide for a subtree wrapped
  in `<IconSet value="lucide">` (outline, 1.75px stroke, sizes snapped to 16 / 20 / 24, ink
  glyphs in tinted tiles) via the `LUCIDE` map there, but nothing turns it on; don't without
  being asked. Brand logos (`logo-*`, `PlatformIcon`) are always the real marks.
  Happy Hours & Deals is laid out like Member Promotions: `StatGrid`, Live / Scheduled /
  Ended `SlidingTabs` with counts, one `deals/DealTicket` per deal (the customer `DealPoster`
  shape: the deal's photo under a scrim with the kind and status chips and the headline, a
  white body with the switch, countdown and metrics), tap → action menu (edit, sponsor,
  delete); `DealCard` remains only as the editor's review preview. The deal editor opens on a
  `PhotoField` (`Deal.image`), as the promotion editor (`MemberPromotion.image`, square) and
  the voucher editor (`Voucher.image`) do; `PromoCard` and the business `VoucherTicket` show
  that photo the way the customer tiles and coupons do.
  The Deals (`deals/common.ts` `D`) and Google (`google.tsx` `G`) sub-kits are palettes
  derived from the same theme tokens; don't put raw hex values in screens. Google-styled
  screens use the G kit's own surfaces — `GCard`, and `GTapCard` for a tappable one — rather
  than reaching into the Sparkr kit, so the two design languages stay apart.
- **Text fields:** `@sparkr/ui/components/Field` is the one text input. The `label` sits in
  the field while empty and lifts on focus; pass a `hint` (example text, e.g.
  "name@example.com") that appears once it lifts, and `helper` / `error` for the line beneath.
  It is the same underline look everywhere (auth cards, business forms, sheets): no box per
  field. `auth/IconField.tsx` is a thin wrapper, and the Google kit's `GTextField` and the
  picker's `SelectField` render the same shape. Plain ui `Input` is only for the search pill.
- **Choosing one option:** `@sparkr/ui/components/Picker` — `PickerSheet` (bottom sheet of
  option cards; single-select with `value`/`onSelect`, multi with `values`/`onToggle`, or an
  action menu with no `value` and `destructive` options) and `SelectField` (the field that
  opens it; `underline` variant for auth cards). Use it instead of `Alert.alert` option lists.
  `Chips` / `Segmented` remain right for 2–4 short options.
- **Feedback:** `@sparkr/ui/components/Toast` — `ToastProvider` is mounted in `App.tsx` (its
  `aboveTabBar` prop is set while signed in);
  call `useToast()` and `toast.success / error / info(message, detail?)` (or `show(msg,
  "neutral")`) for non-blocking confirmations. Native `Alert.alert` is only for decisions
  (log out, cancel a booking, disconnect) and for `notYet` placeholders. Form validation
  errors stay inline under the field.
- **Explaining things.** Three levels, nothing else: anything about Sparkr itself (fees, who
  pays whom, what's free, what Sparkr tracks or approves) goes on the **Terms & Conditions**
  page (business: More → Settings → Legal; influencer: More → Terms & Conditions; both render
  `components/business/Terms.tsx` `TermsPage`, one `Section` per feature), never as a banner
  on the feature screen; a one-sentence tip sits under its control as a kit `Note` (small
  grey text); anything longer goes behind the ⓘ beside a section title, `Section`'s `help`
  prop (`HelpItem[]`, rendered by `@sparkr/ui/components/Help` as a "How this section works"
  sheet of titled paragraphs). No other explanatory paragraphs, no banners mid-page, no
  descriptions under picker options.
  **Create / edit sheets carry no explanation at all** (the client found them congested): no
  sheet `subtitle` saying what the thing does, no `helper` / `Note` lines explaining a field,
  no descriptions on type choices. Keep only labels, `e.g.` hints, inline errors, live counts
  ("12/160", "3 sold so far") and money breakdowns (fee, you receive).
- **More tab.** `MoreHubScreen` pins the business row (logo `Photo`, name, owner; tap → Business
  Profile) and lists Wallet, Business Profile, One-Tab, Settings, Help as plain `ListRow`s.
  `BusinessProfileScreen` opens the way customers see the business (the customer `CoverTop`):
  the cover photo full-bleed under a transparent header that turns white on scroll, the
  near-white sheet riding up over it with the round logo straddling the edge; tapping the cover
  or logo picks a new one (`pickPhoto({ wide })` / `pickPhoto({ square })`); then `ProfileTabs`
  (Photos as a `PhotoStrip` with a Lead photo + menu pages as a portrait `PhotoStrip`, About,
  Contact, Hours, Locations) and Save. It seeds from `mockBusiness.cover / logo / photos`, so
  the customer app's Tang Sushie shows the same pictures. The Wallet is the `BankCard` first,
  then Transactions / Top up / Cards `SlidingTabs`.
- **Marketing create/edit flows are built**: the campaign builder (`CampaignSheet`, pass
  `campaignId` to edit), vouchers / gift cards, posts, social posts, SMS scheduling,
  influencer profiles and change requests are all sheets in `components/business/marketing/`.
  `context/MarketingContext.tsx` (mounted round the Marketing stack) holds what more than one
  screen reads: `campaigns` (+ add / update / remove) and `vouchers` / `giftCards` (Vouchers &
  Gift Cards edits them; a post links to a live voucher). `context/WalletContext.tsx` wraps
  the whole business tab navigator: `balance`, `transactions`, `dues`, `methods`, `topUp`,
  `payDue` and `spend(amount, title, kind?)`, which every in-app purchase goes through
  (sponsored posts and deals, SMS bundles): check `price > balance` first and send them to top
  up with `toast.error`, confirm with an `Alert` whose action reads `Pay $X`, then `spend` and
  `toast.success`. The Wallet ledger shows the row by direction, so no per-kind icon is needed.
  Media picking goes through `lib/media.ts` (a re-export of `@sparkr/ui/lib/media`, on
  expo-image-picker); the Analytics report PDF and text share through `lib/report.ts`
  (expo-print + expo-sharing). Wizards elsewhere
  (phone bookings, member promotions, profile photos, settings) still call
  `notYet()` with a description of the flow.
  **Events & Tickets** (`components/business/events/`) are business-facing and follow proposal
  slides 48–51; the layout follows a dark "Explore events" reference the client gave, redrawn
  on the near-white page with the same pieces the customer app draws events with (`Photo`,
  `ScrimPhoto`, the shared `DateTile`): `EventsScreen` opens on `NextUpCard` (the next event
  as a white card on its own photo, with countdown, sales bar and the door scanner), then jump
  links and `Section`s like every other page: Popular, a horizontal carousel of the top three
  other events on sale as `PosterCard`s (cover photo, white `DateTile`, status and title over a
  scrim); the venues as selectable `OptionCard`s that narrow the page; and Upcoming / Drafts /
  Past `SlidingTabs` of `EventTile`s (the customer `EventRow` shape: photo on top, details
  below, 20px corners). `NewEventSheet`'s photos are a `PhotoStrip` (first = cover). No search
  bar, date line, filter sheet or "for you" banner: this is the business's own list, not a
  discovery feed.
  `EventDetailScreen` opens on `HeroPoster` + title and pill jump links, with Scan tickets /
  Share (or Publish for a draft), then Sales, the first guests (View all → `EventGuestsScreen`:
  search, filter, check in by name), Location, promo codes (each a tappable card with an
  edit / pause / delete menu) and influencer promotion (a bare `SwitchRow`, no description;
  approve / decline requests, approved codes with referrals). The header's **Manage** menu
  (`PickerSheet`) edits, exports a sales PDF (`lib/report.ts`), takes an unsold event off
  sale, cancels a published one (status `cancelled`, kept as a record) or deletes a draft.
  All poster pieces live in `EventPoster.tsx`; an event with no photo gets the brand gradient.
  `NewEventSheet` creates **and edits** an event (title, description, photos, date, times,
  venue/branch (`branchId`), address, price, quantity; draft or publish with the 10% fee shown;
  quantity can't drop below tickets sold) and `requirePayouts()` blocks publishing until
  `mockBusiness.payoutsConnected` (Stripe Connect). `PromoCodeSheet` adds / edits a code
  (percent/fixed, use limit, ISO expiry, `active`), `InfluencerOfferSheet` sets the commission
  per ticket (`openToInfluencers` / `influencerCommission`). Promo codes and `eventInfluencers`
  (with `status: requested | approved`) live in `BookingsContext`. `common.ts` has the phase
  from the event's `date`, `isClosed` (past or cancelled), countdown and money split, so a
  published event moves to Past on its own.
  Customers → Import Customers is also real: it picks a CSV (expo-document-picker, read with
  expo-file-system's `File`), and `lib/csvImport.ts` parses it, matches the file's columns to
  Sparkr fields, and sorts every row into ready / already a member (named) / repeated / can't
  import; any row can be corrected in a sheet before importing, and the welcome-message
  switch asks for consent in an alert. **The Customers tab shares one store**,
  `context/CustomersContext.tsx` (wraps the whole tab navigator, like the wallet, because Member
  Promotions in Marketing reads the member count): the member
  list (imports land in it; a member's record is read-only on the business side),
  `coinSettings` (reward rate, expiry months, reminder, top-ups: the cashier scanner
  awards at this rate and `recordCoins` moves the balance, ledger, coin history and activity;
  wallet top-up is an opt-in switch only for now, packages come later). Coins & Rewards is the
  day-to-day view (balance + scanner, this month's tiles, the ledger with a Statement export);
  its header Settings button opens `CoinSettingsScreen` (rate, expiry, top-ups), the way
  Reservations keeps its settings. The store also holds the member `card` setup (fields, join details, `logoUri`, `color` from `CARD_COLORS` in
  `MembershipCard.tsx`), and `memberCount` / `coinsOutstanding` for the hub, derived from the
  mock totals plus whatever changed since launch. Customer Data is the plain member list;
  a member's visits and coin history are on their page, not a separate Activity screen.
- **Other shared components** (in `packages/ui/components/`): `BottomSheet` (modal
  sheet with a keyboard-safe `footer`; base for sheets/pickers), `DateTimeSheets` (date via
  `react-native-calendars`, time via hour·minute·AM/PM columns, both opened from a
  `SelectField`; dates are `"YYYY-MM-DD"` strings), `motion.tsx` (Reanimated `Reveal` etc.,
  respect reduce-motion; they take `style` only, **never `className`**), `MembershipCard` /
  `Coin` (loyalty visuals; every member gets one standard brand-teal card), `GiftCardArt` (the
  wrapped-present gift card, used by the business app's Vouchers & Gift Cards and the customer
  app's business page), `SocialLogo` (a platform's real app tile: Instagram gradient, TikTok,
  Facebook, YouTube, RedNote's 小红书 tile), `map/MapPreview` (keyless Google Maps embed +
  "Open in Maps"), and the pieces that moved out of the customer app so both apps draw them
  the same way: `Photo` (`Photo`, `ScrimPhoto`: a photo that falls back to the brand
  gradient, never a broken image), `DateTile` (month over day; `tint`, `muted`),
  `SlidingTabs`, `ProfileTabs` + `ActionTile` (white or tinted icon-over-label tiles),
  `DetailRows` (the one label / bold-value facts table), `TabBar`, `auth/` (`AuthShell`,
  `Checkbox`, `Social`, `GoogleLogo`), and `PhotoPicker`: **`PhotoField`** (one photo in a
  rounded frame: empty = tinted dashed frame with a camera and "Add photo", filled = the
  photo with a Change pill and ✕; `square` for logos and tiles) and **`PhotoStrip`** (several
  photos behind an add tile, the first is the cover, tap another to make it the cover;
  `portrait`, `max`, `inset` inside sheets). They pick through `@sparkr/ui/lib/media`
  (`pickPhoto({ square | wide })`, `pickPhotos`, `takePhoto`, `pickMedia({ video, edit })`),
  which each app's `lib/media.ts` re-exports. **Rule: anything the customer app shows a
  business photo for has a `PhotoField` / `PhotoStrip` in its business-side editor and an
  `image` / `photos` field on the shared type** — deals, member promotions, vouchers, events,
  posts, the profile's cover / logo / gallery / menu pages. Each app's old copies of these
  files are two-line re-exports.
- **Scrollers never glow.** Every `ScrollView` / `FlatList` sets `overScrollMode="never"` (the
  Android edge glow is painted in the system accent colour and reads as a stray blue wash over
  the band or a carousel), and horizontal ones add `alwaysBounceHorizontal={false}` so a strip
  whose content fits doesn't bounce on iOS. Keep both on any new scroller.
- **Platform splits** use the `.web.tsx` suffix (e.g. `map/MapFrame.tsx` uses WebView,
  `MapFrame.web.tsx` an iframe). Keep the web build working — `npm run web` is a supported target.
- **Influencer side** (`screens/influencer/`, `components/influencer/`) is built from the same
  kit and rules. Tabs: Discover · Campaigns · **Home** (the centre button) · Inbox · More on
  the shared `TabBar` (types in `navigation/influencerTypes.ts`); every tab but Home is a
  native stack with a hub. Home and More pin the creator's row (`bandContent`) the way the
  customer Me screen does; Discover pins a search pill; a campaign is a `CampaignCard` led by
  `BusinessMark` (round initials tinted by category: `CreatorCampaign` has no business photo
  yet).
  `CampaignDetail` is registered in Discover and Campaigns; chats live in the Inbox stack and
  are opened cross-tab. All state (pipeline stages invited → applied → hired → scheduled →
  posted → completed, chats, wallet, event codes, disputes) is in
  `context/InfluencerContext.tsx` on the `mockCreator*` / `mockPromoEvents` data in
  `packages/shared` (demo creator Sam Nakamura, @sushiwithsam, hired by Tang Sushie with code
  SAM10). `components/influencer/common.tsx` has `CampaignCard`, `STAGES`, `eligibility`
  (verified platforms + follower minimum) and the "YYYY-MM-DD" date helpers;
  `sheets.tsx` the apply / book visit / proof of posting (`ProofSheet`: live links + Story
  screenshots through the shared `PhotoStrip`, re-sendable) / dispute / filters / cash-out
  sheets; `AccountSheet` links a social account (also used by the influencer-only
  `auth/LinkSocialsScreen` step after Fill Profile).
  More → **Referrals & Events** (`EventsScreen`, route `Events`, param `tab: active | completed`)
  lists every code, Active / Completed (a campaign is done at `completed`, an event once its
  date has passed). Per campaign code `referrals` (`joined` = got the app and became a member
  of the business, `visits`, `revenue` those members spent there) plus `redemptions`; per event
  code clicks, tickets, ticket revenue and commission. There is no event browsing tab any more
  (EventDetail's request flow is still there). More's FeatureCards carry no meta stats.
  Counts and totals only, never customer details.

## customer-app

A **separate store app** from business-app (own `app.json` identity "Sparkr" /
`com.sparkr.customer`, both placeholders; own `package.json`, icon, splash, builds and
releases). It shares only `@sparkr/shared` and `@sparkr/ui` with business-app, never screens.
Same stack and wiring (Expo SDK 58, NativeWind, React Navigation, the same Metro/Tailwind/Babel
config); run `npx expo start` / `npx tsc --noEmit` from `apps/customer-app/`, or `npm run
customer` from the root. Build its screens from the shared kit in `@sparkr/ui` under the same
rules as above.

- **Flow:** the same animated splash → `screens/auth/LoginScreen.tsx` (one `AuthShell` card with
  a Log in / Sign up `Segmented`; no welcome screen, by request) → `CustomerTabNavigator`. Mock
  `AuthContext`: log in = demo customer **Maya Rodriguez** (`mockCustomers` c_1); sign up passes
  the form's name / email / phone / birthday as `account`, and the store then starts empty.
- **Tabs:** Reels · Events · Discover (the centre button) · Activity (route name `Wallet`) · Me,
  on the shared floating bar (`@sparkr/ui/components/TabBar`, `center="Discover"`). Each is a
  native stack whose hub has no native header and opens on a flat top (`Screen hub sticky`); every detail
  screen (`DetailParamList` in `navigation/types.ts`: Place, Event, Ticket, Membership, Voucher,
  GiftCard, Booking, Search, Deals, Leaderboard, …) is registered in **every** tab's stack, so a
  place opened from a tab stays in it. Use `useAppNavigation()` and `useParams<"Route">()` from
  there; cross-tab hubs are `navigate("Me", { screen: "MeHub" })`. Page-level two-to-four-way
  toggles are the shared `SlidingTabs` (underlined, sliding) pinned in the band with `bleed`;
  longer filter rows are `ProfileTabs scroll`; rows lead with a plain ink outline `Icon`, never
  an `IconTile`. `Photo`, `SlidingTabs`, `ProfileTabs`, `DetailRows`, `GoogleLogo`, the auth
  shell and `lib/media` moved to `@sparkr/ui`; the files here only re-export them.
- **Activity** (`screens/wallet/WalletScreen.tsx`) is laid out like Discover: one `Section` per
  thing the customer holds (bookings + waitlist, tickets, vouchers, gift cards, saved deals,
  their own Memories photos), each showing up to three current items with a "View all"
  `LinkButton` opening the full list, where the past ones live (`Bookings` and `Tickets`
  Upcoming / Past, `Vouchers` Active / Past, `MyGiftCards` Received / Sent, `Saved`,
  `MyMemories`). Bookings are the
  exception to cards-when-tappable, by request: "Coming up" is a timeline on one shared panel
  (`components/BookingTimeline.tsx`, `BookingTimelineRow`). Shared rows live in `components/ActivityRows.tsx`. Member cards are on Me
  (`components/CardStack`), not here.
- **Discover** opens, under the band (no hero card, no jump links), on a plain search pill (no location picker; location stays
  mocked) and `components/CategoryNav` under it, whose pictures are Fluent Emoji 3D PNGs
  (MIT) in `assets/categories/`, artwork rather than `Icon` glyphs (Hot Deals →
  `Deals`, which holds every customer-facing offer kind: happy hours, deals, member promotions,
  vouchers / coupons; Gift Cards → `GiftCards`; All Stores / Restaurants / Salons → `Stores`
  with an optional `category`), then Your businesses, On now, events, featured, Top visited,
  and the map last (a pin opens that business's card over the map; nothing under it).
- **Member card pop-up:** tapping any member card on Me zooms it up over a blurred app
  (`components/CardPopup.tsx`: `CardPopupProvider` wraps the tab navigator in an expo-blur
  `BlurTargetView`, which Android needs, and draws the pop-up over it, tab bar included; the
  card is the business-designed `MemberCard` from `Sheets.tsx`, as on the Membership page, with
  "Tap to view details" under it; tapping the card again opens Membership). Close by tapping
  outside, ✕ or Back.
- **Redeeming takes a membership.** Anyone can view a business's happy hours, deals, promotions
  and vouchers (and buy a voucher), but Redeem is switched off until they join (free), with
  Become a member beside it: `components/Redeem.tsx` is the one place that rule lives. Nothing is
  labelled "members only". A business's Offers tab is Happy hours, Promotions and deals, Vouchers,
  Gift cards. A bought voucher's page, and the page Redeem opens for a happy hour,
  deal or promotion (`RedeemScreen`), are the same `CounterPage`: QR at the top, then details.
- **State:** `context/CustomerContext.tsx` (`useCustomer()`, wraps the tab navigator) holds the
  profile, follows, saves and likes, memberships (join / top-up), owned vouchers, gift cards
  (send / claim), bookings and waitlist, tickets (promo codes), check-ins, Memories and
  notifications. Data comes from `packages/shared` `types/customerApp.ts` + `mocks/customerApp.ts`
  (`mockPlaces`: Tang Sushie, built from the business mocks, plus eight other NYC places;
  `mockPlaceDeals`, `mockPlaceEvents`, …). Keep Tang Sushie's customer-side data derived from the
  business mocks so the two apps agree.
- **App components** (`src/components/`): `PlaceCards`, `DealCards` (+ `DealSheet`), `OfferCards` (the business profile's
  `DealBanners` promo carousel and `CouponCard`s for member promotions, vouchers and gift cards), `EventCards`,
  `PostCard`, `Photo` (photo with a gradient fallback), `QrBlock`, `TicketList`, `Memories`,
  `PaySheet` (mock checkout: every purchase, top-up and deposit goes through it), `Sheets` (join,
  voucher, gift card, reserve, waitlist, top-up, tickets) and `map/PlacesMap` (keyless Leaflet
  in a WebView, an iframe on web; pins post back taps). Helpers: `lib/places.ts` (categories,
  distance, open/closed, directions/call/share hand-offs, booking slots), `lib/format.ts` (dates).
- Sparkr policy for customers lives on Me → Terms & Conditions (`TermsPage`); feature screens
  carry no policy banners. Not wired yet: real payments, GPS (location is mocked to SoHo),
  social sign-in, push.

## admin-web

Next.js 16 (App Router) + React 19 + Tailwind v4, staff-only, **not mobile** — a separate
stack from the two Expo apps (no `@sparkr/ui`, no NativeWind). Run `npx next dev` /
`npx tsc --noEmit` from `apps/admin-web/`, or `npm run admin` from the root. **Never run
`next build`** (or any production build) — the typecheck is the only check. `next.config.ts`
sets `transpilePackages: ["@sparkr/shared"]` so Next can consume that package's raw `.ts`
exports the same way both mobile apps do.

- **Design: plain and professional, designed for admin work, not a copy of the mobile apps.**
  The layout is the Google Drive reference the client gave (Dec 2026): a white top bar
  across the whole window with the logo in its left corner, and under it one solid blue
  sidebar (`rounded-tr-band` where it meets the white) beside a white page. No gradients,
  doodles, shadows or cream — hairline borders (`line`) and a cool light grey (`fill`) for
  soft surfaces. Only the **colours** come from the mobile theme (`packages/ui/theme.js`):
  `deep-blue` is the apps' `primaryDeep` `#0B86D8` (sidebar, every primary control, active
  states, links), `green` / `gold` / `coral` (+ `*-tint`) are the status colours, text is
  `ink` / `slate`. All tokens live in `app/globals.css`' `@theme inline` block (radii `card`
  16 / `tile` 12 / `band` 28; `shadow-float` only for menus, modals and toasts). Never put
  raw hex in a page. **DM Sans** via `next/font/google` (`--font-dm-sans`), weights 400–800,
  `font-bold` at most (no extra-bold). The shell's fluid sizes (`--admin-sidebar-w`,
  `--admin-topbar-h`, `.admin-gutter-x/y`, `.admin-section-gap`, `.admin-title`,
  `.admin-stat-value`) are `clamp()`s; don't reintroduce fixed breakpoints for the shell
  itself. `public/images/sparkr-tile.png` is the real app-icon mark in the top bar and on
  sign-in.
- **Auth is mocked**, same approach as both mobile apps' role pickers: `lib/auth-context.tsx`
  `AuthProvider`/`useAuth` holds `{ name, email }` in React state, persisted to
  `localStorage` only so a browser refresh doesn't bounce the admin back to `/login` — not a
  security boundary. `app/login/page.tsx` (blue side panel + a plain form on white) accepts
  any name + email. `app/(admin)/layout.tsx` client-side-redirects to `/login` when signed
  out and otherwise mounts `ToastProvider` → `AdminProvider` → `AdminShell`; `app/page.tsx`
  redirects `/` to `/dashboard` or `/login`.
- **Shared admin state** lives in `lib/admin-context.tsx` (`useAdmin()`), mounted by the
  persistent admin layout so it survives navigating between pages: the audit log,
  influencer approvals + per-platform verification, One-Tab approvals, suspensions
  (businesses, influencers, customers), disputes and unpaid campaigns. Every mutation goes
  through `act(area, action, target, tone?)`, which appends an `AuditEntry` **and** shows the
  toast — pages never call `toast` directly for an action. `useAttention()` derives the
  "needs attention" set (pending approvals, open disputes, unpaid campaigns) that the
  Overview, the bell and the sidebar's bottom block all read. Everything else is page-local
  React state: no backend to persist to yet, same "frontend-only, mocked data" rule as the
  mobile apps.
- **Shell**: `components/admin/AdminShell.tsx` (`h-screen`: `TopBar` across the top, then
  `Sidebar` + scrolling `main`), `TopBar.tsx` (logo in the sidebar's column, the search pill
  — an index of pages + businesses + influencers + campaigns, records open their list page
  with `?q=` pre-filled via `lib/query.ts`' `useQueryValue`; clock; bell listing the
  attention items; help; admin avatar menu with log out), `Sidebar.tsx` (the white **Create**
  pill — a `Menu` with New coupon / New announcement / Invite staff, which open the target
  page's sheet via `?new=1` / `?invite=1` read by `useQueryFlag`; nav groups from
  `lib/nav.ts` `NAV_GROUPS` — Overview · People (Businesses, Influencers, Customers) ·
  Review (Approvals, Disputes & Moderation) · Content (Campaigns, Events & Tickets, Featured
  Marketing, Announcements) · Money (Payments, Fees & Pricing, Coupons, Reports) · Platform
  (Feature Control, Staff & Roles, Audit Log); active item is a lighter row; the bottom
  block is the attention counts with bars, where the reference keeps storage details;
  off-canvas drawer below `lg`), `Page.tsx` (`Page` = `PageHeader` title / one-line
  description / the page's one `action`, then sections at `admin-section-gap`; `EmptyState`
  takes an `action`).
- **UI kit (`components/ui/`)**: `Button` (pills: `primary` blue + white text, `secondary`
  grey fill, `outline`, `ghost`, `success`, `destructive`, `softDanger` for quiet
  reject/remove, `onBrand` white-on-blue; sizes `md` 44 / `compact` 40 / `sm` 36 / `icon`;
  plus `TrashButton`, `LinkButton`), `Card` (`white` = bordered, `tint` = grey fill, `brand`
  = solid blue, `gold` / `coral` / `green` / `ink`; `flush` for tables and row lists) with
  `CardHeader`, `SectionLabel` (small-caps grey, the reference's "QUICK ACCESS"), `Section`
  (label row + content), `Metric`, `Rows` (hairline-divided flat rows), `Badge` (tinted
  pill) and `StatusBadge` (dot + label + sub; tones `success` / `warning` / `danger` /
  `info` / `neutral` / `gold`), `StatTile` (the figure card; `href` makes it a quick-access
  link, `tone="brand"` the one highlighted blue tile, `trendPct`), `Avatar` (initials or
  image; `square` for logos), `Field.tsx` (`Input` / `Select` / `Textarea` — underline
  fields with a small-caps label; `FieldLabel`, `PillInput` for one editable figure in a
  row, `SearchInput`), `Switch` + `SwitchRow`, `Tabs` (underlined page tabs with counts),
  `Chips` / `ToggleChips` (filter pills), `Table` (`THead`/`TR`/`TH`/`TD`/`TActions`;
  small-caps headings, hairline rows, hover; sticky first column below `md`; `TR onClick`
  opens the row's drawer), `Menu` (the "…" action menu; secondary and destructive row
  actions go here, the one primary action stays a button), `Modal` + `ConfirmModal` (one
  sentence, two buttons; every destructive action confirms), `Drawer` + `DetailRow` (the
  right-hand detail sheet behind a table row), `ProgressBar` + `BarRow` (the only chart
  primitives — plain divs, no chart library), `Toast` (`useToast().success / error / info /
  show`). **Cards = discrete items; everything else flat**: a queue item, a stat, a table is
  a card; settings rows, fee rows and forms sit flat with hairlines. Create / edit sheets
  carry labels, `e.g.` placeholders, live counts and inline errors only — no explanatory
  copy.
- **Pages** (all under `app/(admin)/`), each seeded from `@sparkr/shared` and the admin
  mocks in `mocks/admin.ts` (`mockStaff`, `mockAuditLog`, `mockInfluencerApplications`,
  `mockOneTabRequests`, `mockPricing`, `mockPlatformRevenue`, plus `mockCoupons` /
  `mockAnnouncements`; types in `types/admin.ts`). The mobile apps don't read any of these
  yet; wiring that up is a separate, explicit follow-up.
  - **Overview** (`dashboard`) — quick-access tiles (Approvals highlighted, open disputes,
    unpaid campaigns, events on sale), this month's platform numbers, the attention queue,
    revenue by stream, recent audit entries.
  - **Businesses** — every `mockPlaces` entry with category chips, search, Stripe / wallet /
    members (demo wallet + Stripe values are fixed arrays in `mockPlaces` order); drawer
    with account, profile and features in use; suspend / reactivate, message owner.
  - **Influencers** — the demo creator + `mockInfluencerDirectory` + sign-ups; tabs
    All / Pending / Approved / Rejected & suspended; drawer with approve / reject (reason)
    and a **Verified** switch per linked platform (slide 41: campaigns only show on
    verified platforms).
  - **Customers** — `mockCustomers` with joined-via filter, drawer, suspend, password reset.
  - **Approvals** — Pending / Decided; influencer sign-ups and One-Tab requests as cards
    with Approve / Reject (reason sheet); approved One-Tab pages get a **Mark live** step
    (admin sets the page up and mails the NFC tag, slide 23); reply-by date = 5 business days.
  - **Disputes & Moderation** — disputes (Start review → Resolve with a resolution note,
    Message both sides) and tabs for posts, vouchers, happy hours & deals and Memories
    photos across every business (`mockPlacePosts` / `mockPlaceVouchers` / `mockPlaceDeals`
    / `mockMemories`): remove (confirm) or pause / resume.
  - **Campaigns** — all 14 `mockCreatorCampaigns`: pays, Sparkr fee (`splitPayout`), slots
    bar, status (live / paused / ended / removed); drawer; pause / remove.
  - **Events & Tickets** — `mockPlaceEvents` across businesses with tickets sold bar, gross,
    Sparkr's 10%, Upcoming / Past; cancel (confirm) or message the business.
  - **Featured Marketing** — tabs: featured campaigns (switch), sponsored posts and deals
    (1 / 3 / 7-day picker + Stop), business top spots (`Place.sponsored`).
  - **Announcements** — new-announcement sheet (title, 160-char message, audiences, optional
    take-down date), per-audience live counts, live switch, delete.
  - **Payments** — unpaid-campaign alerts (remind; disable / ban behind the menu with a
    confirm; coral when past 72 h), then tabs: Stripe accounts (businesses + influencers,
    "Send link"), influencer payouts (`mockCreatorPayouts`), business wallets (add
    goodwill credit).
  - **Fees & Pricing** — the adjustable 5% voucher / gift-card fee (`PillInput` + Save), the
    fixed ticket / campaign-tier / barter rates, every `mockPricing` price editable (SMS &
    MMS, featured & sponsored spots, add-ons; "Price TBD" where docs/08 says it's open),
    customer top-up packages.
  - **Coupons** — new-coupon sheet (code, percent / amount, every or chosen businesses, one
    time / capped / unlimited, expiry), filter chips, copy / disable / re-enable / delete.
  - **Reports** — Sparkr revenue by month (stacked bars, tap a month) and by stream, Tang
    Sushie's KPIs, invoices, and the two automatic business-email switches.
  - **Feature Control** — one `SwitchRow` per feature grouped by app in tabs, "Paid" tags,
    All on / All off per app.
  - **Staff & Roles** — `mockStaff` with role menu, invite sheet, remove (last owner can't
    be removed), and what each role can do.
  - **Audit Log** — `mockAuditLog` + everything done this session, area chips, search.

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
