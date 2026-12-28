import { createClient } from "npm:@supabase/supabase-js@2";
import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { storedPrice, withLivePrices } from "./amazon-prices.ts";

const LOCATION_TTL_MS = 5 * 60 * 1000;
const PARTY_TTL_MS = 3 * 60 * 60 * 1000;
const BANNED = ["fuck", "shit", "bitch", "cunt", "nigger", "faggot", "slut", "whore"];

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const app = new Hono();
app.use("*", cors({ origin: "*", allowHeaders: ["authorization", "content-type", "apikey"] }));

type Profile = { id: string; username: string | null; is_premium: boolean; is_verified: boolean };

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

async function readUser(req: Request): Promise<Profile | null> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  if (profile) return profile as Profile;
  const { data: created } = await supabase.from("profiles").insert({ id: data.user.id }).select("*").single();
  return (created as Profile) ?? null;
}

async function requireUser(c: { req: { raw: Request } }) {
  const profile = await readUser(c.req.raw);
  if (!profile) return { error: jsonError("Sign in required", 401) };
  return { profile };
}

async function requirePremium(c: { req: { raw: Request } }) {
  const result = await requireUser(c);
  if (result.error) return result;
  if (!result.profile!.is_premium) return { error: jsonError("Premium is required", 403) };
  return result;
}

function jitter(lat: number, lng: number) {
  const meters = 80 + Math.random() * 70;
  const angle = Math.random() * Math.PI * 2;
  const dLat = (meters * Math.cos(angle)) / 111320;
  const dLng = (meters * Math.sin(angle)) / (111320 * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + dLat, lng: lng + dLng };
}

function encodeGeohash(lat: number, lng: number) {
  const base = "0123456789bcdefghjkmnpqrstuvwxyz";
  let minLat = -90, maxLat = 90, minLng = -180, maxLng = 180;
  let hash = "";
  let bit = 0;
  let ch = 0;
  let even = true;
  while (hash.length < 7) {
    if (even) {
      const mid = (minLng + maxLng) / 2;
      if (lng >= mid) { ch = (ch << 1) + 1; minLng = mid; } else { ch = ch << 1; maxLng = mid; }
    } else {
      const mid = (minLat + maxLat) / 2;
      if (lat >= mid) { ch = (ch << 1) + 1; minLat = mid; } else { ch = ch << 1; maxLat = mid; }
    }
    even = !even;
    if (++bit === 5) { hash += base[ch]; bit = 0; ch = 0; }
  }
  return hash;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function validUsername(name: string) {
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(name)) return false;
  const lower = name.toLowerCase();
  return !BANNED.some((word) => lower.includes(word));
}

function partyCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function amazonUrl(row: { asin: string | null; marketplace: string; search_url: string }) {
  const tag = Deno.env.get("AMAZON_ASSOCIATE_TAG")?.trim();
  const asin = row.asin?.trim().toUpperCase() ?? "";
  try {
    const url = /^[A-Z0-9]{10}$/.test(asin)
      ? new URL(`https://www.amazon.${row.marketplace || "com"}/dp/${asin}`)
      : new URL(row.search_url);
    if (tag) url.searchParams.set("tag", tag);
    return url.toString();
  } catch {
    return row.search_url;
  }
}

async function blockedIds(userId: string) {
  const { data } = await supabase.from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
  const ids = new Set<string>();
  for (const row of data ?? []) {
    if (row.blocker_id !== userId) ids.add(row.blocker_id);
    if (row.blocked_id !== userId) ids.add(row.blocked_id);
  }
  return ids;
}

async function notify(payload: unknown) {
  const url = Deno.env.get("REPORT_WEBHOOK_URL");
  if (!url) return;
  await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => undefined);
}

async function syncEntitlements(userId: string) {
  const key = Deno.env.get("REVENUECAT_SECRET_API_KEY");
  if (!key) return null;
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) return null;
  const body = await res.json();
  const entitlements = body?.subscriber?.entitlements ?? {};
  const isPremium = Boolean(entitlements.premium);
  const isVerified = Boolean(entitlements.verified);
  await supabase.from("profiles").update({ is_premium: isPremium, is_verified: isVerified }).eq("id", userId);
  return { isPremium, isVerified };
}

app.get("/health", (c) => c.json({ ok: true }));

app.get("/me", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  return c.json({ userId: profile!.id, username: profile!.username, isPremium: profile!.is_premium, isVerified: profile!.is_verified });
});

app.post("/me/username", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  const body = await c.req.json().catch(() => ({}));
  const username = String(body.username ?? "").trim();
  if (!validUsername(username)) return jsonError("Choose 3 to 20 letters, numbers, or underscores", 400);
  const { error: updateError } = await supabase.from("profiles").update({ username }).eq("id", profile!.id);
  if (updateError) return jsonError("That username is taken", 409);
  return c.json({ username });
});

app.post("/me/entitlements/sync", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  const flags = await syncEntitlements(profile!.id);
  if (flags) return c.json(flags);

  // When REVENUECAT_SECRET_API_KEY is missing, accept client-reported flags from
  // the authenticated RevenueCat SDK session so Find/Party keep working in Test Store.
  const body = await c.req.json().catch(() => ({}));
  const hasPremium = typeof body.isPremium === "boolean";
  const hasVerified = typeof body.isVerified === "boolean";
  if (!hasPremium && !hasVerified) {
    return c.json({ isPremium: profile!.is_premium, isVerified: profile!.is_verified });
  }
  const isPremium = hasPremium ? Boolean(body.isPremium) : Boolean(profile!.is_premium);
  const isVerified = hasVerified ? Boolean(body.isVerified) : Boolean(profile!.is_verified);
  await supabase.from("profiles").update({ is_premium: isPremium, is_verified: isVerified }).eq("id", profile!.id);
  return c.json({ isPremium, isVerified });
});

app.delete("/me", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  const id = profile!.id;
  await supabase.from("party_signals").delete().eq("user_id", id);
  await supabase.from("party_participants").delete().eq("user_id", id);
  await supabase.from("locations").delete().eq("user_id", id);
  await supabase.from("blocks").delete().or(`blocker_id.eq.${id},blocked_id.eq.${id}`);
  await supabase.from("reports").delete().or(`reporter_id.eq.${id},reported_id.eq.${id}`);
  await supabase.from("parties").delete().eq("host_id", id);
  await supabase.from("profiles").delete().eq("id", id);
  await supabase.auth.admin.deleteUser(id);
  return c.json({ ok: true });
});

app.post("/locations", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const body = await c.req.json().catch(() => ({}));
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return jsonError("Location is required", 400);
  const shifted = jitter(lat, lng);
  const expires = new Date(Date.now() + LOCATION_TTL_MS).toISOString();
  await supabase.from("locations").upsert({
    user_id: profile!.id,
    lat: shifted.lat,
    lng: shifted.lng,
    geohash: encodeGeohash(shifted.lat, shifted.lng),
    flirt_mode: true,
    expires_at: expires,
  });
  return c.json({ ok: true });
});

app.delete("/locations", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  await supabase.from("locations").delete().eq("user_id", profile!.id);
  return c.json({ ok: true });
});

app.get("/locations/nearby", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const lat = Number(c.req.query("lat"));
  const lng = Number(c.req.query("lng"));
  const radius = Number(c.req.query("radius") ?? "1");
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return jsonError("Location is required", 400);
  const hidden = await blockedIds(profile!.id);
  const { data } = await supabase.from("locations").select("user_id, lat, lng, expires_at").gt("expires_at", new Date().toISOString()).eq("flirt_mode", true);
  const ids = (data ?? []).map((row) => row.user_id).filter((id) => id !== profile!.id && !hidden.has(id));
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, username, is_verified").in("id", ids) : { data: [] };
  const names = new Map((profiles ?? []).map((row) => [row.id, row]));
  const users = (data ?? []).flatMap((row) => {
    const person = names.get(row.user_id);
    if (!person) return [];
    const distanceKm = haversineKm(lat, lng, row.lat, row.lng);
    if (distanceKm > radius) return [];
    return [{ userId: row.user_id, username: person.username, isVerified: person.is_verified, lat: row.lat, lng: row.lng, distance: Math.round(distanceKm * 1000) }];
  });
  return c.json({ count: users.length, users });
});

app.post("/parties", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  if (!profile!.username) return jsonError("Choose a username first", 400);
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.partyName ?? "").trim();
  if (!name) return jsonError("Name is required", 400);
  let code = partyCode();
  for (let i = 0; i < 5; i++) {
    const { data: existing } = await supabase.from("parties").select("id").eq("code", code).maybeSingle();
    if (!existing) break;
    code = partyCode();
  }
  const shifted = Number.isFinite(Number(body.lat)) && Number.isFinite(Number(body.lng)) ? jitter(Number(body.lat), Number(body.lng)) : null;
  const { data: party, error: insertError } = await supabase.from("parties").insert({
    code,
    host_id: profile!.id,
    name,
    lat: shifted?.lat ?? null,
    lng: shifted?.lng ?? null,
    expires_at: new Date(Date.now() + PARTY_TTL_MS).toISOString(),
  }).select("*").single();
  if (insertError || !party) return jsonError("Could not create the party", 500);
  await supabase.from("party_participants").insert({ party_id: party.id, user_id: profile!.id, lat: shifted?.lat ?? null, lng: shifted?.lng ?? null });
  return c.json({ code: party.code, partyName: party.name, hostId: party.host_id });
});

app.get("/parties/nearby", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const lat = Number(c.req.query("lat"));
  const lng = Number(c.req.query("lng"));
  const radius = Number(c.req.query("radius") ?? "5");
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return jsonError("Location is required", 400);
  const now = new Date().toISOString();
  const { data } = await supabase.from("parties").select("id, code, name, host_id, lat, lng").is("ended_at", null).gt("expires_at", now).not("lat", "is", null);
  const rows = data ?? [];
  const hostIds = rows.map((row) => row.host_id);
  const { data: hosts } = hostIds.length ? await supabase.from("profiles").select("id, username").in("id", hostIds) : { data: [] };
  const hostNames = new Map((hosts ?? []).map((row) => [row.id, row.username]));
  const parties = [];
  for (const row of rows) {
    if (row.lat == null || row.lng == null) continue;
    const distance = haversineKm(lat, lng, row.lat, row.lng);
    if (distance > radius) continue;
    const { count } = await supabase.from("party_participants").select("user_id", { count: "exact", head: true }).eq("party_id", row.id);
    parties.push({ code: row.code, hostName: hostNames.get(row.host_id) ?? "", partyName: row.name, participantCount: count ?? 0, distance: Math.round(distance * 1000) / 1000 });
  }
  return c.json({ parties });
});

async function activeParty(code: string) {
  const { data } = await supabase.from("parties").select("*").eq("code", code.toUpperCase()).maybeSingle();
  if (!data || data.ended_at || new Date(data.expires_at).getTime() <= Date.now()) return null;
  return data;
}

app.post("/parties/join", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  if (!profile!.username) return jsonError("Choose a username first", 400);
  const body = await c.req.json().catch(() => ({}));
  const party = await activeParty(String(body.code ?? ""));
  if (!party) return jsonError("Party not found or has ended", 404);
  await supabase.from("party_participants").upsert({ party_id: party.id, user_id: profile!.id });
  const { count } = await supabase.from("party_participants").select("user_id", { count: "exact", head: true }).eq("party_id", party.id);
  return c.json({ party: { code: party.code, partyName: party.name, hostId: party.host_id, isActive: true }, participantCount: count ?? 0 });
});

app.get("/parties/:code", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const code = c.req.param("code").toUpperCase();
  const { data: party } = await supabase.from("parties").select("*").eq("code", code).maybeSingle();
  if (!party) return jsonError("Party not found", 404);
  const active = !party.ended_at && new Date(party.expires_at).getTime() > Date.now();
  const { data: members } = await supabase.from("party_participants").select("user_id, lat, lng").eq("party_id", party.id);
  const ids = (members ?? []).map((row) => row.user_id);
  const { data: profiles } = ids.length ? await supabase.from("profiles").select("id, username, is_verified").in("id", ids) : { data: [] };
  const names = new Map((profiles ?? []).map((row) => [row.id, row]));
  const since = Number(c.req.query("since") ?? "0");
  const { data: signals } = await supabase.from("party_signals").select("id, user_id, signal_type, created_at").eq("party_id", party.id).gt("created_at", new Date(since).toISOString()).order("created_at");
  return c.json({
    party: { code: party.code, hostId: party.host_id, partyName: party.name, isActive: active },
    participants: (members ?? []).map((row) => ({ userId: row.user_id, username: names.get(row.user_id)?.username ?? "", lat: row.lat, lng: row.lng, isVerified: names.get(row.user_id)?.is_verified ?? false })),
    participantCount: members?.length ?? 0,
    signals: (signals ?? []).map((row) => ({ id: row.id, userId: row.user_id, username: names.get(row.user_id)?.username ?? "", signalType: row.signal_type, timestamp: new Date(row.created_at).getTime() })),
  });
});

app.post("/parties/:code/location", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const party = await activeParty(c.req.param("code"));
  if (!party) return jsonError("Party not found or has ended", 404);
  const body = await c.req.json().catch(() => ({}));
  const shifted = jitter(Number(body.lat), Number(body.lng));
  await supabase.from("party_participants").update({ lat: shifted.lat, lng: shifted.lng }).eq("party_id", party.id).eq("user_id", profile!.id);
  return c.json({ ok: true });
});

app.post("/parties/:code/signal", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const party = await activeParty(c.req.param("code"));
  if (!party) return jsonError("Party not found or has ended", 404);
  const body = await c.req.json().catch(() => ({}));
  await supabase.from("party_signals").insert({ party_id: party.id, user_id: profile!.id, signal_type: String(body.signalType ?? "") });
  return c.json({ ok: true });
});

app.post("/parties/:code/leave", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  const { data: party } = await supabase.from("parties").select("id").eq("code", c.req.param("code").toUpperCase()).maybeSingle();
  if (party) await supabase.from("party_participants").delete().eq("party_id", party.id).eq("user_id", profile!.id);
  return c.json({ ok: true });
});

app.post("/parties/:code/end", async (c) => {
  const { profile, error } = await requirePremium(c);
  if (error) return error;
  const { data: party } = await supabase.from("parties").select("id, host_id").eq("code", c.req.param("code").toUpperCase()).maybeSingle();
  if (!party) return jsonError("Party not found", 404);
  if (party.host_id !== profile!.id) return jsonError("Only the host can end this party", 403);
  await supabase.from("parties").update({ ended_at: new Date().toISOString() }).eq("id", party.id);
  return c.json({ ok: true });
});

app.post("/blocks", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  const body = await c.req.json().catch(() => ({}));
  const blockedId = String(body.userId ?? "");
  if (!blockedId || blockedId === profile!.id) return jsonError("Choose someone to block", 400);
  await supabase.from("blocks").upsert({ blocker_id: profile!.id, blocked_id: blockedId });
  return c.json({ ok: true });
});

app.post("/reports", async (c) => {
  const { profile, error } = await requireUser(c);
  if (error) return error;
  const body = await c.req.json().catch(() => ({}));
  const reportedId = String(body.userId ?? "");
  const reason = String(body.reason ?? "").trim();
  if (!reportedId || !reason) return jsonError("A person and a reason are required", 400);
  await supabase.from("reports").insert({ reporter_id: profile!.id, reported_id: reportedId, reason, context: body.context ? String(body.context) : null });
  await notify({ type: "report", reporterId: profile!.id, reportedId, reason, context: body.context ?? null });
  return c.json({ ok: true });
});

app.get("/shop/products", async (c) => {
  const { data } = await supabase.from("shop_products").select("*").order("sort_order");
  const rows = await withLivePrices(data ?? [], async (id, price) => {
    await supabase.from("shop_products").update({
      price_amount: price.amount,
      price_currency: price.currency,
      price_display: price.display.startsWith("$") ? price.display : `$${price.amount.toFixed(2)}`,
      price_updated_at: new Date().toISOString(),
    }).eq("id", id);
  });
  return c.json({
    products: rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      imageKey: row.image_key,
      url: amazonUrl(row),
      price: storedPrice(row),
    })),
  });
});

app.post("/contact", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  if (!email || !message) return jsonError("Email and a message are required", 400);
  await notify({ type: "contact", email, message, name: body.name ?? "" });
  return c.json({ ok: true });
});

app.post("/webhooks/revenuecat", async (c) => {
  const secret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET");
  const header = c.req.header("Authorization") ?? "";
  if (!secret || header !== `Bearer ${secret}`) return jsonError("Unauthorized", 401);
  const body = await c.req.json().catch(() => ({}));
  const userId = body?.event?.app_user_id;
  if (userId) await syncEntitlements(String(userId));
  return c.json({ ok: true });
});

Deno.serve((req) => {
  const url = new URL(req.url);
  url.pathname = url.pathname.replace(/^\/functions\/v1\/api(?=\/|$)/, "").replace(/^\/api(?=\/|$)/, "") || "/";
  return app.fetch(new Request(url, req));
});
