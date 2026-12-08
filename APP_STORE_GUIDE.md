# PurpleFlirt — App Store Submission Guide

This guide walks you through every step to get PurpleFlirt published on the App Store.

---

## Step 1: Create the App in App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Sign in with `shadsurf@gmail.com`
3. Click **My Apps** > **+** (plus button) > **New App**
4. Fill in the details:
   - **Platforms**: iOS
   - **Name**: `PurpleFlirt - Lava Lamp of Love`
   - **Primary Language**: English (U.S.)
   - **Bundle ID**: Select `com.purple-flirt-chat.replit` (if it doesn't appear, you need to register it first — see Step 1b)
   - **SKU**: `purpleflirt` (any unique identifier you choose)
   - **User Access**: Full Access
5. Click **Create**
6. After creation, note the **Apple ID** shown on the App Information page — it's a numeric ID like `6450123456`. You'll need this later.

### Step 1b: Register the Bundle ID (if not already done)

1. Go to [Apple Developer Portal](https://developer.apple.com/account)
2. Navigate to **Certificates, Identifiers & Profiles** > **Identifiers**
3. Click **+** to register a new identifier
4. Select **App IDs** > **App**
5. Enter:
   - **Description**: PurpleFlirt
   - **Bundle ID**: Explicit > `com.purple-flirt-chat.replit`
6. Under **Capabilities**, enable:
   - **In-App Purchase** (required for RevenueCat subscriptions)
7. Click **Continue** > **Register**

---

## Step 2: Create the In-App Purchase Product

1. In App Store Connect, go to your app > **Monetization** > **Subscriptions**
2. Click **+** next to Subscription Groups to create a group:
   - **Reference Name**: `PurpleFlirt Premium`
3. Inside the group, click **Create** to add a subscription:
   - **Reference Name**: `Premium Monthly`
   - **Product ID**: `premium_monthly` (must match exactly — this is what RevenueCat uses)
4. Configure the subscription:
   - **Subscription Duration**: 1 Month
   - **Subscription Prices**: Click **+** to set price — select **$4.99** (Tier 3)
   - **Localization**: Add at least English (US)
     - **Display Name**: `PurpleFlirt Premium`
     - **Description**: `Unlock Find Nearby, Party Mode, and unlimited signals`
5. Click **Save**

---

## Step 3: Connect RevenueCat to App Store Connect

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com)
2. Find the **PurpleFlirt** project
3. Click on the **PurpleFlirt iOS** app
4. Under **App Store Connect App-Specific Shared Secret**:
   - In App Store Connect, go to your app > **General** > **App Information**
   - Scroll to **App-Specific Shared Secret** > click **Manage**
   - Click **Generate** if no secret exists, then copy it
   - Paste it into RevenueCat
5. Under **App Store Connect API Key** (for Server Notifications):
   - In App Store Connect, go to **Users and Access** > **Integrations** > **In-App Purchase**
   - Generate a key if needed, download the `.p8` file
   - Upload it to RevenueCat

---

## Step 4: Set Up Your Expo Account

1. Go to [expo.dev](https://expo.dev) and sign in (or create an account)
2. Install EAS CLI on your local computer (not Replit):
   ```
   npm install -g eas-cli
   ```
3. Log in:
   ```
   eas login
   ```

---

## Step 5: Link Your Expo Project

You need to run this from the project directory on your local machine or Replit shell:

1. Run:
   ```
   npx eas init
   ```
   This will create an EAS project and give you a project ID.

2. Update `app.json` — replace `YOUR_EAS_PROJECT_ID` with the actual project ID from Step 1.

---

## Step 6: Build the iOS App

Run from your terminal:

```
npx eas build --platform ios --profile production
```

EAS will:
- Ask you to log in to your Apple Developer account
- Automatically create provisioning profiles and signing certificates
- Build the `.ipa` file in the cloud (takes 10-20 minutes)

When it finishes, you'll get a download link for the `.ipa` file.

---

## Step 7: Fill Out App Store Connect Metadata

Go to your app in App Store Connect and fill in these sections:

### App Information
- **Category**: Social Networking (Primary), Entertainment (Secondary)
- **Content Rights**: Does not contain third-party content
- **Age Rating**: Complete the questionnaire (select "Infrequent/Mild" for Mature/Suggestive Themes)

### Pricing and Availability
- **Price**: Free (the app itself is free; premium is via in-app purchase)
- **Availability**: Select countries you want to distribute in

### Version Information (iOS App 1.0)

**Screenshots** (required — minimum for iPhone 6.7" and 6.5"):
- You need 3-5 screenshots showing key features:
  1. The lava lamp home screen with signal buttons
  2. A signal being sent (e.g., the "Go" full-screen signal)
  3. The FLASHsignal screen
  4. The Premium paywall modal
  5. The landing page / how it works

Recommended sizes:
- iPhone 6.7" display: 1290 x 2796 pixels
- iPhone 6.5" display: 1284 x 2778 pixels

**App Description**:
```
PurpleFlirt is the real-world social signaling app that lets you express interest to people around you — no swiping, no profiles, just fun signals.

Open your Lava Lamp, pick a signal, and show it to someone nearby:
- GO (green) — Let's get together!
- MAYBE (yellow) — Show me what you got!
- STOP (red) — Not interested, thanks anyway
- FLIRT (purple) — Hi there, I'm flirting with you
- LAVA (orange) — You're on fire!
- WINK — A playful animated wink

Features:
- Animated lava lamp display for signaling
- 6 expressive color-coded signals
- FLASHsignal — hold-to-signal with custom colors
- 10 free signals per day

Premium Features:
- Find Nearby — discover who's signaling around you
- LAVA Party Mode — shared signal spaces for groups
- Unlimited daily signals

PurpleFlirt is a fun, lighthearted way to break the ice in real life. Use it at parties, cafes, events, or anywhere you want to make a connection.
```

**Keywords** (100 characters max):
```
flirt,signals,social,lava lamp,party,dating,meet,love,wink,icebreaker
```

**Promotional Text** (170 characters max):
```
Show your interest with fun signal colors! The real-world social signaling app. No swiping, no profiles — just vibes.
```

**Support URL**: Your deployed Replit app URL + `/contact`
**Privacy Policy URL**: Your deployed Replit app URL + `/privacy-policy`

### App Review Information
- **Contact Information**: Your name, email, phone number
- **Notes for Reviewer**:
```
PurpleFlirt is a social signaling app. Users show their phone screen (animated lava lamp with color signals) to people nearby to express interest — similar to showing a thumbs up or a smile.

To test the premium subscription: The app uses RevenueCat for in-app purchases. A sandbox Apple ID can be used to test the subscription flow.

The app does not collect personal data beyond a self-chosen display name. No real names, photos, or contact information is required.
```

---

## Step 8: Submit the Build to App Store Connect

After the build completes (Step 6), submit it:

```
npx eas submit --platform ios --profile production
```

Or manually upload the `.ipa` using **Transporter** app (free on Mac App Store).

---

## Step 9: Submit for App Review

1. In App Store Connect, go to your app
2. Under the new version, select the uploaded build
3. Fill in all required metadata (Step 7)
4. Click **Add for Review**
5. Click **Submit to App Review**

Review typically takes 24-48 hours. Apple may request changes — common feedback items:
- Screenshots need to accurately represent the app
- Privacy policy must be accessible
- In-app purchases need to work in sandbox mode

---

## Step 10: After Approval — Go Live

Once approved, you can either:
- **Manually release**: Click "Release This Version" when you're ready
- **Auto-release**: It goes live automatically after approval

---

## Quick Reference

| Item | Value |
|------|-------|
| Bundle ID | `com.purple-flirt-chat.replit` |
| Apple Team ID | `UV26JFW32K` |
| Apple ID Email | `shadsurf@gmail.com` |
| RevenueCat Project | PurpleFlirt |
| Product ID | `premium_monthly` |
| Price | $4.99/month |
| Entitlement | `premium` |

---

## Checklist

- [ ] Register Bundle ID in Apple Developer Portal
- [ ] Create app in App Store Connect
- [ ] Note the numeric Apple ID and update `eas.json` (ascAppId field)
- [ ] Create subscription product (`premium_monthly`) in App Store Connect
- [ ] Connect RevenueCat to App Store (shared secret + API key)
- [ ] Set up Expo account and run `eas init`
- [ ] Update `app.json` with EAS project ID
- [ ] Run `eas build --platform ios --profile production`
- [ ] Take screenshots of the app
- [ ] Fill out all App Store Connect metadata
- [ ] Submit build via `eas submit` or Transporter
- [ ] Submit for App Review
