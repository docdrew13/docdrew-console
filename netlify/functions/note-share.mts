import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";

// Per-note share links for the Notes panel. One blob per shared note ("note:<id>"):
//   { lang, from, text, created, adds: [{ text, ts }], token }
// - POST   {text, from, lang}          -> create a share, returns { id, token }
// - GET    ?id=                         -> public view (token is never returned)
// - POST   {id, add}                    -> anyone with the link appends a line to the note
// - POST   {id, token, unshare:true}    -> the owner stops sharing (blob deleted; link dies)
// Like the rest of the console there is no login: the link is the access, and the owner's
// token (kept in the note itself, which syncs across their own devices) is what lets only
// them stop sharing. Additions are append-only so a recipient can never alter the original.

const MAX_TEXT = 4000;
const MAX_ADD = 500;
const MAX_ADDS = 200;
const MAX_BODY_BYTES = 32 * 1024;
const ID_CHARS = "abcdefghijkmnpqrstuvwxyz23456789"; // no look-alikes (l, 1, o, 0)

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function rand(n: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(bytes, (b) => ID_CHARS[b % ID_CHARS.length]).join("");
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const validId = (id: unknown) => typeof id === "string" && /^[a-z0-9]{6,20}$/.test(id);

function publicView(data: any) {
  return {
    lang: data.lang,
    from: data.from,
    text: data.text,
    created: data.created,
    adds: Array.isArray(data.adds) ? data.adds : [],
  };
}

export default async (req: Request) => {
  const store = getStore("note-shares");

  if (req.method === "GET") {
    const id = new URL(req.url).searchParams.get("id") || "";
    if (!validId(id)) return json({ error: "invalid_id" }, 400);
    try {
      const data: any = await store.get("note:" + id, { type: "json" });
      if (!data) return json({ error: "not_found" }, 404);
      return json(publicView(data));
    } catch (err) {
      return json({ error: "read_failed", message: String(err) }, 502);
    }
  }

  if (req.method === "POST") {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return json({ error: "payload_too_large" }, 413);
    let body: any;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    if (body && body.id !== undefined) {
      if (!validId(body.id)) return json({ error: "invalid_id" }, 400);
      const key = "note:" + body.id;
      try {
        const data: any = await store.get(key, { type: "json" });
        if (!data) return json({ error: "not_found" }, 404);

        if (body.unshare === true) {
          if (typeof body.token !== "string" || body.token !== data.token) return json({ error: "forbidden" }, 403);
          await store.delete(key);
          return json({ ok: true });
        }

        const add = str(body.add, MAX_ADD);
        if (!add) return json({ error: "empty_add" }, 400);
        const adds: any[] = Array.isArray(data.adds) ? data.adds : [];
        if (adds.length >= MAX_ADDS) return json({ error: "note_full" }, 409);
        adds.push({ text: add, ts: new Date().toISOString() });
        data.adds = adds;
        await store.setJSON(key, data);
        return json(publicView(data));
      } catch (err) {
        return json({ error: "write_failed", message: String(err) }, 502);
      }
    }

    const text = str(body && body.text, MAX_TEXT);
    if (!text) return json({ error: "empty_note" }, 400);
    const snapshot = {
      lang: body.lang === "fr" ? "fr" : "en",
      from: str(body.from, 40),
      text,
      created: new Date().toISOString(),
      adds: [] as any[],
      token: rand(24),
    };
    try {
      const id = rand(10);
      await store.setJSON("note:" + id, snapshot);
      return json({ id, token: snapshot.token });
    } catch (err) {
      return json({ error: "write_failed", message: String(err) }, 502);
    }
  }

  return new Response("Method not allowed", { status: 405, headers: { allow: "GET, POST" } });
};

export const config: Config = { path: "/api/note-share" };
