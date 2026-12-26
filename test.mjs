import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chat } from "./data.mjs";
import { find } from "./search.mjs";
import examples from "./examples.mjs";
const matrix = new Int8Array(
  readFileSync(new URL("./vectors.bin", import.meta.url)),
);
test("one embedding per distinct message", () => {
  assert.equal(chat.length, 10000);
  assert.equal(matrix.length, new Set(chat.map((m) => m.body)).size * 384);
});
for (const [q, id] of Object.entries({
  "where are we staying?": 9042,
  "when do we fly?": 2437,
  "who paid for dinner?": 9815,
  "how much did we spend?": 9904,
  "where did we decide to go?": 3240,
})) {
  test(q, () => {
    const results = find(q, matrix, examples[q]);
    assert.ok(results.some((m) => m.id === id));
    if (id === 9815)
      assert.ok(results.every((m) => /dinner|sushi/i.test(m.body)));
  });
}
test("word search works without embeddings", () => {
  assert.equal(find("whale sounds")[0].id, 4834);
  assert.equal(find("zzzzz").length, 0);
});
