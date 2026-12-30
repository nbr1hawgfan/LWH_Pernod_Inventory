/* PERNOD APP - the only server address the Pernod Ricard inventory app calls. It only ever serves HIRFO.
   Sign-in, sign-out and users are passed on to customer-app-v3, which owns PINs and sessions, so that shared
   function doesn't need this app's web address in its list.
     login { pin }, logout, users, user_add, user_update, user_pin   see customer-app-v3
   POST JSON { action, token, ... }
     data       pallets on hand, saved in / out history, load details, load requests
     note       { kind: ask|voice|miss, what }  keeps the question under the person's name (Users > Recent activity)
     req_save   { need_date, lines: [{ i, n }], note }   n = pallets
     req_act    { id, act: confirm|propose|accept|done|cancel, date?, note? }   confirm / propose / done = LWH or admin
   verify_jwt = false: it does its own checks. */
import { createClient } from "npm:@supabase/supabase-js@2";

const C = "HIRFO";
const ALLOWED = ["https://nbr1hawgfan.github.io", "https://pernod.logisticswarehouse.net", "http://localhost:8080"];
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
class UserError extends Error { status: number; constructor(m: string, s = 400) { super(m); this.status = s; } }

function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Access-Control-Allow-Origin": origin && ALLOWED.includes(origin) ? origin : ALLOWED[0], "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
async function sha256Hex(t: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
type Session = { name: string; role: string };
async function session(token: string): Promise<Session | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data } = await db.from("cust_app_sessions").select("expires_at, customer_code, cust_app_users!inner(name, role, active, customer_code)")
    .eq("token_hash", await sha256Hex(token)).maybeSingle();
  // deno-lint-ignore no-explicit-any
  const u = (data as any)?.cust_app_users;
  if (!data || !u?.active || data.customer_code !== C || u.customer_code !== C || new Date(data.expires_at) < new Date()) return null;
  return { name: u.name, role: u.role };
}
/* sign-in and users: handed to customer-app-v3 from here, always as HIRFO */
const AUTH = ["login", "logout", "users", "user_add", "user_update", "user_pin"];
// deno-lint-ignore no-explicit-any
async function auth(b: any, origin: string | null) {
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/customer-app-v3`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...b, customer: C }) });
  return reply(await r.json().catch(() => ({ error: "Something went wrong. Please try again." })), r.status, origin);
}
const text = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const log = (name: string, action: string) => db.from("cust_app_access_log").insert({ customer_code: C, user_name: name, action: action.slice(0, 300) });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" });
function goodDate(v: unknown) {
  const d = String(v ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(Date.parse(d))) throw new UserError("Pick a date.");
  if (d < today()) throw new UserError("Pick a date of today or later.");
  if (Date.parse(d) > Date.now() + 180 * 864e5) throw new UserError("Pick a date within the next 6 months.");
  return d;
}

// deno-lint-ignore no-explicit-any
async function save(b: any, s: Session) {
  const need = goodDate(b.need_date), want = new Map<string, number>();
  for (const l of (Array.isArray(b.lines) ? b.lines : []).slice(0, 40)) {
    const i = text(l?.i, 40), n = Math.floor(Number(l?.n) || 0);
    if (i && n > 0) want.set(i, (want.get(i) ?? 0) + n);
  }
  if (!want.size) throw new UserError("Add at least one product to the load.");
  const lines = [];
  for (const [i, n] of want) {
    const { data, count, error } = await db.from("current_inventory").select("item_description", { count: "exact" }).eq("customer", C).eq("item_number", i).limit(1);
    if (error) throw error;
    if (!count) throw new UserError(`${i} is not on hand right now. Refresh and try again.`);
    if (n > count) throw new UserError(`Only ${count} pallets of ${i} are on hand.`);
    lines.push({ i, n, d: data?.[0]?.item_description ?? "" });
  }
  const { data, error } = await db.from("cust_load_requests").insert({ customer: C, need_date: need, lines, note: text(b.note, 400) || null, created_by: s.name,
    history: [{ at: new Date().toISOString(), by: s.name, what: "Requested" }] }).select("id").single();
  if (error) throw error;
  await log(s.name, `Requested load #${data.id} for ${need} (${lines.reduce((t, l) => t + l.n, 0)} pallets)`);
  return { id: data.id };
}

// deno-lint-ignore no-explicit-any
async function act(b: any, s: Session) {
  const id = Number(b.id), a = String(b.act ?? ""), note = text(b.note, 400), lwh = s.role === "lwh" || s.role === "admin";
  if (!Number.isSafeInteger(id) || id < 1) throw new UserError("That request was not found.");
  const { data: r } = await db.from("cust_load_requests").select("*").eq("customer", C).eq("id", id).maybeSingle();
  if (!r) throw new UserError("That request was not found.");
  if (r.status === "done" || r.status === "cancelled") throw new UserError(`This request is already ${r.status}.`);
  if (["confirm", "propose", "done"].includes(a) && !lwh) throw new UserError("Only the Logistics Warehouse team can do that.", 403);
  // deno-lint-ignore no-explicit-any
  const p: any = { updated_at: new Date().toISOString() }; let what = "";
  if (a === "confirm") { p.status = "confirmed"; p.proposed_date = null; what = `Confirmed for ${r.need_date}`; }
  else if (a === "propose") { p.proposed_date = goodDate(b.date); if (p.proposed_date === r.need_date) throw new UserError("That is the date they asked for. Use Confirm instead."); p.status = "proposed"; what = `Asked to move it to ${p.proposed_date}`; }
  else if (a === "accept") { if (r.status !== "proposed") throw new UserError("There is no new date to accept."); p.status = "confirmed"; p.need_date = r.proposed_date; p.proposed_date = null; what = `Accepted ${r.proposed_date}`; }
  else if (a === "done") { p.status = "done"; what = "Marked delivered"; }
  else if (a === "cancel") { p.status = "cancelled"; what = "Cancelled"; }
  else throw new UserError("Unknown action.");
  if (note && lwh) p.lwh_note = note;
  p.history = [...(r.history ?? []), { at: p.updated_at, by: s.name, what: note ? `${what}: ${note}` : what }];
  const { data: ok, error } = await db.from("cust_load_requests").update(p).eq("id", id).eq("updated_at", r.updated_at).select("id");   // someone else may have just changed it
  if (error) throw error;
  if (!ok?.length) throw new UserError("Someone just changed this request. Refresh and look again.", 409);
  await log(s.name, `Load request #${id}: ${what}`);
  return { ok: true };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return reply({ ok: true }, 200, origin);
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405, origin);
  try {
    const b = await req.json().catch(() => ({})), a = String(b.action ?? "");
    if (a === "login") return await auth(b, origin);
    const s = await session(String(b.token ?? ""));
    if (!s) return reply({ error: "SESSION_EXPIRED" }, 401, origin);
    if (AUTH.includes(a)) return await auth(b, origin);
    switch (a) {
      case "data": { const { data, error } = await db.rpc("pernod_app_data"); if (error) throw error; return reply({ ...data, role: s.role }, 200, origin); }
      case "note": await log(s.name, `${b.kind === "voice" ? "Asked by voice" : b.kind === "miss" ? "Asked (no answer)" : "Asked"}: ${text(b.what, 200)}`); return reply({ ok: true }, 200, origin);
      case "req_save": return reply(await save(b, s), 200, origin);
      case "req_act": return reply(await act(b, s), 200, origin);
    }
    return reply({ error: "Unknown action" }, 400, origin);
  } catch (e) {
    if (e instanceof UserError) return reply({ error: e.message }, e.status, origin);
    console.error(e);
    return reply({ error: "Something went wrong. Please try again." }, 500, origin);
  }
});
