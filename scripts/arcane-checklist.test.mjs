import { test } from "node:test";
import assert from "node:assert/strict";
import { createArcaneHandler } from "../netlify/functions/arcane-checklist.mjs";
import catalog from "../arcanearchive/checklist.json" with { type: "json" };

const request = (body, method = body ? "PUT" : "GET") => new Request("https://example.test/.netlify/functions/arcane-checklist", {
  method,
  ...(body && { body: JSON.stringify(body), headers: { "content-type": "application/json" } })
});

test("Arcane checklist catalog has unique IDs, posters, batch Act updates, and stats", async () => {
  const ids = new Set();
  for (const item of catalog.items) {
    assert.ok(item.id && !ids.has(item.id), `Duplicate or missing id: ${item.id}`);
    assert.ok(item.poster && item.poster.startsWith("https://"), `Missing poster on ${item.id}`);
    ids.add(item.id);
    for (const ep of item.episodes || []) {
      assert.ok(ep.id && !ids.has(ep.id), `Duplicate or missing episode id: ${ep.id}`);
      ids.add(ep.id);
    }
  }

  const values = new Map();
  const store = {
    get: async key => values.get(key) ?? null,
    setJSON: async (key, value) => values.set(key, value)
  };
  const handler = createArcaneHandler({ data: catalog, getProgressStore: () => store });

  const initial = await (await handler(request())).json();
  assert.equal(initial.items.length, 19);
  assert.equal(initial.stats.watched, 0);
  assert.equal(initial.stats.total, 18);
  assert.equal(initial.stats.nextId, "s1-e01");

  const batchSave = await handler(request({ ids: ["s1-e01", "s1-e02", "s1-e03"], done: true }));
  assert.equal(batchSave.status, 200);

  const saveDoc = await handler(request({ id: "btr-e01", done: true }));
  assert.equal(saveDoc.status, 200);

  const updated = await (await handler(request())).json();
  assert.equal(updated.stats.watched, 3);
  assert.equal(updated.stats.nextId, "s1-e04");
  assert.ok(updated.stats.updatedAt);
  assert.equal(updated.items.find(item => item.id === "btr-doc").episodes[0].done, true);
  assert.equal(updated.items.find(item => item.id === "btr-doc").done, false);
});
