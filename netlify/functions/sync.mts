import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

// Tiny generic sync endpoint for small personal lists (Tasks / Notes / Groceries) so the
// same list shows up whether an item is added from the computer or the phone. The client
// owns the data shape entirely (id/text/done for Tasks, id/text/ts for Notes, id/text/
// category for Groceries) -- this endpoint just stores and returns whatever array it's
// given, scoped by collection + owner. No auth: this mirrors the console's existing model
// (each list already lived in the visiting browser's own localStorage, unauthenticated) --
// centralizing it doesn't lower that trust boundary, since anyone who could already open
// the page could already see/edit the data client-side.
const COLLECTIONS = new Set(["todos", "log", "groceries", "reminders"]);
// "main" = Andrew (English page), "sylvain" = French page, "shared" = the joint Groceries list
// used by those two pages only. Peter and Susie each keep their own, fully separate.
// "aviva" / "andrea" are the personal lists of those two pages; "aa-shared" is the live-shared
// Groceries + Reminders list (collections "groceries" and "reminders") between them.
// "julia" is Julia's personal list; "pj-shared" is the live-shared Groceries + Reminders between Peter and Julia
// (seeded once from Peter's earlier personal grocery list).
const OWNERS = new Set(["main", "sylvain", "shared", "peter", "susie", "aviva", "andrea", "aa-shared", "julia", "pj-shared", "maria"]);
const MAX_ITEMS = 500;
const MAX_BODY_BYTES = 256 * 1024;
// Generic Start grocery app: a pair (or family) shares one list under a private random code.
// 10 characters from an alphabet without I/L/O/0/1 (~49 bits). Only the "groceries" collection,
// with tighter caps than the fixed owners above. The code is the only protection.
const CODE_RE = /^[A-HJKMNP-Z2-9]{10}$/;
const CODE_MAX_ITEMS = 300;
const CODE_MAX_BODY_BYTES = 96 * 1024;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export default async (req: Request) => {
  const url = new URL(req.url);
  const collection = url.searchParams.get("collection") || "";
  const owner = url.searchParams.get("owner") || "main";

  if (!COLLECTIONS.has(collection)) {
    return jsonResponse({ error: "invalid_collection" }, 400);
  }
  const isCode = collection === "groceries" && CODE_RE.test(owner);
  if (!OWNERS.has(owner) && !isCode) {
    return jsonResponse({ error: "invalid_owner" }, 400);
  }

  const store = getStore("console-sync");
  const key = collection + ":" + owner;

  if (req.method === "GET") {
    try {
      let data = await store.get(key, { type: "json" });
      // One-time seed: the first time the joint Groceries list is ever read, start it from the
      // list the English + French pages already shared (stored under "main"). A list that was
      // written and later emptied is [] (not null), so it never re-seeds.
      if (data === null && collection === "groceries" && owner === "shared") {
        const legacy = await store.get("groceries:main", { type: "json" });
        if (Array.isArray(legacy) && legacy.length > 0) {
          await store.setJSON(key, legacy);
          data = legacy;
        }
      }
      // x-sync-exists tells the client the list has really been written before (even if it is
      // now empty), so an emptied shared list is not mistaken for a never-used one and refilled
      // from a stale device.
      // Same one-time seed for Peter + Julia: start their shared Groceries from Peter's old personal list.
      if (data === null && collection === "groceries" && owner === "pj-shared") {
        const legacy = await store.get("groceries:peter", { type: "json" });
        if (Array.isArray(legacy) && legacy.length > 0) {
          await store.setJSON(key, legacy);
          data = legacy;
        }
      }
      const res = jsonResponse(Array.isArray(data) ? data : []);
      if (data !== null) res.headers.set("x-sync-exists", "1");
      return res;
    } catch (err) {
      return jsonResponse({ error: "read_failed", message: String(err) }, 502);
    }
  }

  if (req.method === "PUT") {
    const raw = await req.text();
    if (raw.length > (isCode ? CODE_MAX_BODY_BYTES : MAX_BODY_BYTES)) {
      return jsonResponse({ error: "payload_too_large" }, 413);
    }
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return jsonResponse({ error: "invalid_json" }, 400);
    }
    if (!Array.isArray(body)) {
      return jsonResponse({ error: "expected_array" }, 400);
    }
    const cleaned = body.slice(0, isCode ? CODE_MAX_ITEMS : MAX_ITEMS).filter((it) => it && typeof it === "object");
    try {
      await store.setJSON(key, cleaned);
      return jsonResponse(cleaned);
    } catch (err) {
      return jsonResponse({ error: "write_failed", message: String(err) }, 502);
    }
  }

  return new Response("Method not allowed", { status: 405, headers: { allow: "GET, PUT" } });
};

export const config: Config = { path: "/api/sync" };
