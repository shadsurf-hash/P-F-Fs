# Purple Flirt - Lava Lamp of Love + FLASHsignal

## Overview
A visual signals flirt/code game app built with Expo React Native, matching the published web version exactly. Users send flirt signals (Go, Maybe, Stop, Flirt, Wink, Fc, Find) to communicate interest using a traffic light metaphor, centered around an animated lava lamp visual. Includes FLASHsignal hold-to-signal overlay and a real lava lamp shop with cart.

## Architecture
- **Frontend**: Expo Router with file-based routing (React Native), Metro bundler on port 8082
- **Backend**: Express.js server (port 5000) serving landing page and APIs
- **Gateway**: `api-proxy.js` on port 8081 — routes `/api/*` to Express (5000), everything else to Metro (8082). This is necessary because Replit's edge infrastructure only forwards external HTTPS requests to port 8081. The gateway enables phone (Expo Go) API connectivity.
- **State**: Local state with AsyncStorage for persistence
- **Auth**: AuthContext with login/age verification guards
- **Styling**: React Native StyleSheet with custom Poppins font
- **Startup**: `start-expo.py` starts gateway first, then Metro on 8082. Backend workflow starts Express on 5000 separately.

## App Flow
Landing page -> Login/Register -> Age Verification (18+) -> Main App (Tabs)
- Navigation guards enforce this flow

## Key Features
- **New Scrollable Homepage** (app/(tabs)/index.tsx): Hero section with lava lamp + "FLIRT WITHOUT WORDS" title + "Start Flirting" CTA, Signals section (FLIRT/GO/MAYBE icons), How It Works (4 steps), Find Nearby teaser, LAVA Party Mode teaser, Premium section, Safety section, Footer (Privacy/Terms/Contact/Restore Purchases/Shop/Settings/Logout)
- **Full-Screen Signal Mode** (app/signal-mode.tsx): Accessed via "Start Flirting" CTA. Contains the animated lava lamp + all 10 signal buttons in left column. Back button to return to homepage. Screen kept awake via expo-keep-awake.
- 10 signal buttons: Go, Maybe, Stop, Flirt, Lava, Wink, Fs, Party, Find, SOS
  - All use Ionicons (flash, help-circle, hand-left, heart, flame, eye, flash, people, location, shield-checkmark)
  - Dynamic sizing based on available screen height (min 26, max 44, gap 3)
  - Find and Party are gated behind Premium subscription (show PremiumGateModal)
- Full-screen signal display with enhanced visibility:
  - Large icons (22% screen height), 64pt titles, pulsing glow rings, text shadows
  - Go: #22c55e bg, "Go", "Let's get together!", 2500ms auto-dismiss
  - Maybe: #eab308 bg, "Maybe", "Show me what you got!", 2500ms
  - Stop: #ef4444 bg, "STOP", "Not interested.\nThanks Anyway!", 2500ms
  - Flirt: #a855f7 bg, "Flirt", "Hi there! I'm flirting with you.", 2500ms
  - Lava: #ff6b35 bg, "LAVA", "You're on fire!", 2500ms
  - Wink: black bg, animated eye wink then "*WINK*", 2000ms
  - TAP TO RETURN text + click anywhere to dismiss
  - Screen kept awake during signal display
- FLASHsignal (purple overlay, NOT a chat messaging screen):
  - Purple gradient background (#2a0050)
  - "FLASHsignal" header (signal in cyan)
  - Center: "Signal Your Friends" / "Create your own FLASHcode!" / "HOLD TO SIGNAL"
  - Bottom: GREEN (#22c55e), YELLOW (#eab308), RED (#ef4444) hold-to-signal buttons
  - RETURN button (P heart F + BACK) goes back to home
  - Hold a color button → screen fills with that color; release → returns to purple
- Find Nearby: Premium-gated. Uses expo-location for real GPS tracking. Toggle "Start Flirt Mode" to share location with backend, polls for nearby users every 5s. Shows radar animation with expanding rings, nearby user count, distance indicators. Web uses navigator.geolocation fallback.
- Full-screen signal flash: When signal button is tapped on lamp screen, the entire screen briefly flashes with the signal's color (Animated overlay, 450ms total). Debounced to prevent double-tap consuming extra signals.
- Party Mode: Premium-gated. Fully functional with backend. "Create Party" creates a real room on the server and returns a 4-character code. "Enter Party Code" joins a validated party room. Signals (go, maybe, hot, vibe, flash) are sent to the backend and visible to all participants via 4s polling. Shows participant count and live signal feed.
- Landing page includes:
  - Trimmed text (~35% reduction), punchy descriptions throughout
  - Live activity counter ("X signalling now") with pulse animation near premium header
  - Fixed "Start Flirting" bottom button always visible on welcome page
  - Glowing premium badges with gold shadow effect
  - "Find (Premium)" section — "Who's signalling around you?"
  - "LAVA Party Mode" section — "Live signal rooms. No messages. Just vibes."
  - All copy is App Store safe — no dating/chat/hookup framing
- FC button on home navigates to FLASHsignal tab (not /signal/fc)
- Lava Lamp Shop (8 products): Ember Classic, Violet Storm, Nova Pink, Sunrise Retro, Arctic LED, Glitter Rose, Grande Tower, Colormax Shift
  - Shows 4 initially, "Show More Lamps" reveals all 8
  - Product detail modal, cart drawer, subtotal, checkout
  - Exit/close button in header
- Tab navigation: Flirt (home), Shop, FLASHsignal (orange accent)
- Premium subscription prompt
- Auth guards (login required + age verification 18+)

## Assets
- assets/images/lamp-ember-glow.png - Red-orange retro lava lamp
- assets/images/lamp-violet-storm.png - Blue-violet modern lava lamp
- assets/images/lamp-neon-pulse.png - Hot pink modern lava lamp
- assets/images/lamp-sunset-blaze.png - Orange amber retro lava lamp
- assets/images/lamp-ocean-dream.png - Teal aqua modern lava lamp
- assets/images/lamp-cosmic-purple.png - Deep purple retro lava lamp

## File Structure
```
app/
  _layout.tsx          - Root layout with fonts, providers, auth guards
  index.tsx            - Landing page (hero, shop preview, signal codes, CTA)
  login.tsx            - Login/Register screen
  age-verify.tsx       - Age verification (18+)
  (tabs)/
    _layout.tsx        - Tab navigation (Flirt, Shop, FLASHsignal)
    index.tsx          - Scrollable homepage (hero, signals, how-it-works, find, party, premium, footer)
    shop.tsx           - Lava lamp product shop (8 products, cart, detail modal)
    chat.tsx           - FLASHsignal overlay (hold-to-signal, NOT messaging)
  signal/
    [type].tsx         - Full-screen signal display (2500ms auto-dismiss, tap to return)
  signal-mode.tsx      - Full-screen signal mode (lava lamp + signal buttons, accessed via "Start Flirting")
  find.tsx             - Find Nearby screen (real GPS via expo-location, polls backend, radar UI)
  party.tsx            - Party Mode (create/join real rooms, shared signals via polling, participant tracking)
  settings.tsx         - Settings screen (account, legal links, restore purchases, manage subscription)
  how-it-works.tsx     - How It Works guide (4 steps, info card, safety tip)
components/
  LavaLamp.tsx         - Animated lava lamp with floating hearts
  SignalButton.tsx     - Signal action buttons (Ionicons, mixed case labels, premium gating)
  PremiumGateModal.tsx - Premium paywall modal (monthly/yearly plans, feature list)
  ErrorBoundary.tsx    - Error boundary wrapper
  ErrorFallback.tsx    - Error fallback UI
contexts/
  AuthContext.tsx       - Auth state management
  FindPassContext.tsx   - Premium gating state (subscription check, premium gate modal)
  SignalLimitContext.tsx - Signal usage tracking (10/day free, unlimited premium, daily reset)
constants/
  colors.ts            - Dark theme color palette
server/
  index.ts             - Express server setup
  routes.ts            - API routes (location, party CRUD, signals)
  storage.ts           - In-memory storage (users, locations, parties, signals)
  templates/landing-page.html - Landing page
```

## Theme
- Dark purple background (#0d0520)
- Signal colors: Lime (#84cc16 Go), Yellow (#facc15 Maybe), Red (#ef4444 Stop), Fuchsia (#d946ef Flirt), Pink (#f472b6 Wink), Orange (#fb923c Fc), Cyan (#22d3ee Find)
- Font: Poppins family (400, 500, 600, 700, 800 weights)

## RevenueCat Integration
- **Package**: `react-native-purchases` (client), `@replit/revenuecat-sdk` (server scripts)
- **Project**: PurpleFlirt (projf7ef42c9)
- **Entitlement**: `premium` — gates Find, Party, and unlimited signals; `verified` — verification badge + 25 signals/day
- **Offering**: `default` with `$rc_monthly` package ($4.99/mo)
- **Bundle ID (iOS)**: `com.purple-flirt-chat.replit`
- **Env vars**: EXPO_PUBLIC_REVENUECAT_TEST_API_KEY, EXPO_PUBLIC_REVENUECAT_IOS_API_KEY, EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY, REVENUECAT_PROJECT_ID, REVENUECAT_TEST_STORE_APP_ID, REVENUECAT_APPLE_APP_STORE_APP_ID, REVENUECAT_GOOGLE_PLAY_STORE_APP_ID
- **Client lib**: `lib/revenuecat.tsx` — SubscriptionProvider, useSubscription hook, initializeRevenueCat
- **Seed script**: `scripts/seedRevenueCat.ts` — creates project, apps, products, entitlements, offerings, packages
- **Premium check**: All files use `useSubscription().isSubscribed` instead of `useAuth().isPremium`
- **PremiumGateModal**: Shows real RevenueCat pricing, handles purchase via `Purchases.purchasePackage`, includes Restore Purchases

## Important Notes
- NO emojis in the app - use @expo/vector-icons
- Reanimated: useAnimatedStyle must NOT be called inside .map()
- FLASHsignal is a hold-to-signal overlay, NOT a messaging/chat screen
- Signal auto-dismiss: 2500ms for regular signals, 2000ms for wink
- Find and Party Mode are Premium-only features
  - Tapping any Premium feature shows PremiumGateModal with consistent message: "This is a Premium feature. Unlock Party Mode and Find Nearby."
  - PremiumGateModal: Uses RevenueCat pricing (derived from offerings, not hardcoded), "Start Premium" button triggers real purchase, "Restore Purchases" button included
  - Two tiers only: Free (basic signals with 10/day limit, lava lamp, FLASHsignal) and Premium (Find, Party Mode, unlimited signals, premium effects)
  - No day passes or hourly passes — simplified to one subscription
  - Signal tracking: Free users signal usage is tracked (10/day counter, Verified 25/day); basic signals always fire (never blocked by premium gate). Premium users unlimited (not tracked).
  - Signal counter badge shows usage on home screen for non-premium users
- FC button navigates to FLASHsignal tab, not to /signal/fc route
- Signal button labels are mixed case matching web (Go, Maybe, Stop, etc.)
- Premium/Logout use Modal dialogs (not Alert.alert - Alert has limited web support)
- LavaLamp accepts availableHeight prop for responsive sizing
- Signal button sizes are computed from onLayout of mainContent area
- Tab bar is position:absolute; home screen adds spacer View at bottom to account for it
- Shop uses real Image assets (not animated CSS blobs)
- Native (Expo Go) font sizes are significantly smaller than web — landing page uses 9-16px text, 12-18px icons
- Landing page hero image: 220px height (not 340px) for native fit
- Header overlap fix: paddingBottom: 4 on main screen header
- Home screen has 3 bottom-right corner buttons: Settings (gear), How It Works (?), Logout
- Settings screen includes: Profile card (with verified badge if applicable), Go Premium banner, Get Verified banner, Manage Subscription, Restore Purchases, How It Works, Privacy Policy, Terms, Community Safety, User Safety
- Verification badge: Blue checkmark (similar to X). Purchased via RevenueCat "verified" entitlement. Shows on settings profile card, main lamp page header, party map/member list, and Find nearby users list. Verified users get 2.5x daily signals (25 vs 10). Stored in AuthContext via AsyncStorage (`@auth_verified`). Verified status is sent with location data so other users see the tick on maps and nearby lists.
- How It Works screen: 4-step guide (See someone, Open Lava Lamp, Send a signal, Let them respond) + info card + safety tip
