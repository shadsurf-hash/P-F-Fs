import type { ExpoConfig } from "expo/config";

const brand = require("./shared/brand.json") as {
  APP_NAME: string;
  APP_SLUG: string;
  IOS_BUNDLE_ID: string;
  ANDROID_PACKAGE: string;
};

const locationPurpose = `${brand.APP_NAME} uses your location while Find Nearby or Lava Party is open. Other people only see a shifted position, not your exact spot.`;

const config: ExpoConfig = {
  name: brand.APP_NAME,
  slug: brand.APP_SLUG,
  owner: "purple-flirt",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: brand.APP_SLUG,
  userInterfaceStyle: "dark",
  backgroundColor: "#1a0a2e",
  ios: {
    supportsTablet: false,
    backgroundColor: "#1a0a2e",
    bundleIdentifier: brand.IOS_BUNDLE_ID,
    requireFullScreen: true,
    usesAppleSignIn: true,
    infoPlist: {
      NSLocationWhenInUseUsageDescription: locationPurpose,
      ITSAppUsesNonExemptEncryption: false,
    },
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
      ],
    },
  },
  android: {
    package: brand.ANDROID_PACKAGE,
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: "#1a0a2e",
      foregroundImage: "./assets/images/icon.png",
    },
    permissions: [
      "android.permission.INTERNET",
      "android.permission.ACCESS_NETWORK_STATE",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_COARSE_LOCATION",
    ],
    config: {
      googleMaps: {
        apiKey: process.env.GOOGLE_MAPS_API_KEY,
      },
    },
  },
  web: {
    favicon: "./assets/images/icon.png",
  },
  plugins: [
    [
      "expo-router",
      {
        origin: process.env.EXPO_PUBLIC_WEB_ORIGIN || "http://localhost:8081",
      },
    ],
    "expo-font",
    "expo-image",
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        resizeMode: "contain",
        backgroundColor: "#1a0a2e",
        imageWidth: 200,
        dark: {
          image: "./assets/images/splash-icon.png",
          backgroundColor: "#1a0a2e",
        },
      },
    ],
    "expo-status-bar",
    "expo-web-browser",
    "expo-secure-store",
    "expo-location",
    "expo-apple-authentication",
    ["@sentry/react-native", { disableAutoUpload: true }],
    [
      "expo-build-properties",
      {
        android: {
          minSdkVersion: 24,
          extraProguardRules: [
            "-keep class * extends androidx.room.RoomDatabase { <init>(); }",
            "-keep class * extends androidx.work.InputMerger { <init>(); }",
            "-keep class androidx.work.impl.WorkDatabase_Impl { <init>(); }",
          ].join("\n"),
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    eas: {
      projectId: process.env.EAS_PROJECT_ID || "7e4ce791-0256-4bfb-9780-8ee4405d5ec4",
    },
    // Local simulator / Expo Go only. Release and EAS builds must not embed the Test Store key.
    revenueCatTestApiKey:
      process.env.EAS_BUILD === "true" || process.env.NODE_ENV === "production"
        ? undefined
        : process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY || undefined,
  },
};

export default config;
