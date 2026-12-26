import test from "node:test";
import assert from "node:assert/strict";
import examples from "../examples.mjs";
import { count, rewrite } from "../engine.mjs";
for (const example of examples) {
  test(example[-2], () => {
    const sizes = [-2, -1, 0, 1, 2].map((level) => count(example[level]));
    for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] > sizes[i - 1]);
    assert.ok(example[1].startsWith(example[0]));
    assert.ok(example[2].startsWith(example[1]));
  });
}
test("keep complete continuation sentences only", async () => {
  const generator = async () => [
    {
      generated_text: [
        { content: "First detail. Second detail! dangling fragment" },
      ],
    },
  ];
  assert.equal(
    await rewrite(generator, "Original.", 1),
    "Original. First detail.",
  );
  assert.equal(
    await rewrite(generator, "Original.", 2),
    "Original. First detail. Second detail!",
  );
});
