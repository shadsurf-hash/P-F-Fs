import { apiFetch } from "@/lib/api";

export async function syncEntitlementsToServer(flags: {
  isPremium: boolean;
  isVerified: boolean;
}) {
  const res = await apiFetch("/me/entitlements/sync", {
    method: "POST",
    body: JSON.stringify(flags),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Could not sync entitlements");
  }
  return res.json() as Promise<{ isPremium: boolean; isVerified: boolean }>;
}
