import { Platform } from "react-native";
import { router } from "expo-router";

export function webUrl(path: string) {
  const base = (process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function openInsideApp(path: string) {
  const route = path.startsWith("/") ? path : `/${path}`;
  router.push({ pathname: "/site-page", params: { path: route } });
}

export function openWebPath(path: string) {
  const url = webUrl(path);
  if (!/^https?:\/\//i.test(url)) {
    openInsideApp(path);
    return;
  }
  if (Platform.OS === "web") {
    window.open(url, "_blank");
    return;
  }
  import("expo-web-browser").then((mod) => mod.openBrowserAsync(url)).catch(() => openInsideApp(path));
}
