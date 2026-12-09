import { supabase } from "@/lib/supabase";

export function apiBaseUrl() {
  const base = process.env.EXPO_PUBLIC_API_URL;
  if (!base) throw new Error("EXPO_PUBLIC_API_URL is not set");
  return base.replace(/\/$/, "");
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  const route = path.startsWith("/") ? path : `/${path}`;
  return fetch(`${apiBaseUrl()}${route}`, { ...init, headers });
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `${res.status}`);
  return body as T;
}
