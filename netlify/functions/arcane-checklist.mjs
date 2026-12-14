import { getStore } from "@netlify/blobs";
import catalog from "../../arcanearchive/checklist.json" with { type: "json" };

function jsonResponse(status, data, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

export function createArcaneHandler({
  data = catalog,
  getProgressStore
}) {
  const requests = new Map();
  const items = new Map(data.items.map(item => [item.id, item]));
  const episodes = new Map(data.items.flatMap(item => (item.episodes || []).map(ep => [ep.id, ep])));

  return async (request, context) => {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: { allow: "GET, PUT, OPTIONS" } });
    }
    if (!["GET", "PUT"].includes(request.method)) {
      return jsonResponse(405, { ok: false, error: "METHOD_NOT_ALLOWED" });
    }

    const now = Date.now();
    for (const [key, times] of requests) {
      if (times.at(-1) <= now - 60_000) requests.delete(key);
    }
    const rateKey = `${request.method}:${request.headers.get("x-nf-client-connection-ip") || "unknown"}`;
    const recent = (requests.get(rateKey) || []).filter(time => now - time < 60_000);
    if (recent.length >= (request.method === "GET" ? 60 : 40)) {
      return jsonResponse(429, { ok: false, error: "RATE_LIMITED" });
    }
    requests.set(rateKey, [...recent, now]);

    try {
      const store = getProgressStore(context);

      if (request.method === "PUT") {
        const body = await request.json().catch(() => null);
        if (!body || typeof body.done !== "boolean") {
          return jsonResponse(400, { ok: false, error: "INVALID_REQUEST" });
        }

        const keys = Object.keys(body);
        const isSingle = keys.length === 2 && typeof body.id === "string" && body.id.trim();
        const isBatch = keys.length === 2 && Array.isArray(body.ids) && body.ids.length > 0 && body.ids.length <= 30;
        if (!isSingle && !isBatch) {
          return jsonResponse(400, { ok: false, error: "INVALID_REQUEST" });
        }

        const targetIds = isSingle ? [body.id.trim()] : [...new Set(body.ids.map(id => (typeof id === "string" ? id.trim() : "")))];
        if (targetIds.some(id => !id)) {
          return jsonResponse(400, { ok: false, error: "INVALID_REQUEST" });
        }

        for (const id of targetIds) {
          const target = items.get(id) || episodes.get(id);
          if (!target) return jsonResponse(404, { ok: false, error: "ITEM_NOT_FOUND" });
          if (target.episodes) return jsonResponse(400, { ok: false, error: "USE_EPISODE_CHECKLIST" });
        }

        const updatedAt = new Date().toISOString();
        await Promise.all([
          ...targetIds.map(id => store.setJSON(`progress/${id}`, body.done)),
          store.setJSON("meta/updatedAt", updatedAt)
        ]);

        if (isSingle) {
          return jsonResponse(200, { ok: true, item: { id: targetIds[0], done: body.done }, updatedAt });
        }
        return jsonResponse(200, {
          ok: true,
          items: targetIds.map(id => ({ id, done: body.done })),
          updatedAt
        });
      }

      const [savedItems, updatedAt] = await Promise.all([
        Promise.all(data.items.map(async item => {
          const saved = await store.get(`progress/${item.id}`, { type: "json" });
          if (saved !== null && typeof saved !== "boolean") throw new Error("INVALID_PROGRESS");
          const done = saved ?? false;
          if (!item.episodes) return { ...item, done };

          const savedEpisodes = await Promise.all(item.episodes.map(async ep => {
            const epSaved = await store.get(`progress/${ep.id}`, { type: "json" });
            if (epSaved !== null && typeof epSaved !== "boolean") throw new Error("INVALID_PROGRESS");
            return { ...ep, done: epSaved ?? done };
          }));
          return { ...item, episodes: savedEpisodes, done: savedEpisodes.every(ep => ep.done) };
        })),
        store.get("meta/updatedAt", { type: "json" }).catch(() => null)
      ]);

      const mainItems = savedItems.filter(item => !item.optional);
      const watched = mainItems.filter(item => item.done).length;
      const total = mainItems.length;
      const next = savedItems.find(item => !item.done && (!item.episodes || item.episodes.some(ep => !ep.done)));

      return jsonResponse(200, {
        ...data,
        items: savedItems,
        stats: {
          watched,
          total,
          percent: total ? Math.round((watched / total) * 100) : 0,
          nextId: next ? next.id : null,
          updatedAt: typeof updatedAt === "string" ? updatedAt : null
        }
      });
    } catch (error) {
      console.error("[arcane-checklist]", error.name);
      return jsonResponse(502, {
        ok: false,
        error: request.method === "GET" ? "STORAGE_READ_FAILED" : "STORAGE_WRITE_FAILED"
      });
    }
  };
}

export default createArcaneHandler({
  getProgressStore: context => getStore({
    name: context?.deploy?.context === "production" ? "arcane-progress" : "arcane-progress-preview",
    consistency: "strong"
  })
});
