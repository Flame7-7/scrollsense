import { pipeline, env } from "@huggingface/transformers";
import { chat } from "./data.mjs";
import fs from "node:fs";
env.allowRemoteModels = true;
env.localModelPath = "./";
const encode = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
  dtype: "q8",
  device: "cpu",
  session_options: { intraOpNumThreads: 3 },
});
const rows = [...new Set(chat.map((m) => m.body))];
const queries = [
  "Where are we staying?",
  "Who paid for dinner?",
  "When do we fly?",
  "Where did we decide to go?",
  "How much did we spend?",
];
const options = { pooling: "mean", normalize: true };
const quantize = (v) => Int8Array.from(v, (x) => Math.round(x * 127));
const out = [];
for (let i = 0; i < rows.length; i += 24) {
  out.push(quantize((await encode(rows.slice(i, i + 24), options)).data));
}
fs.writeFileSync(
  "./vectors.bin",
  Buffer.concat(out.map((v) => Buffer.from(v.buffer))),
);
const cache = {};
for (let q of queries)
  cache[q.toLowerCase()] = Array.from(
    quantize((await encode(q, options)).data),
  );
fs.writeFileSync("./examples.mjs", "export default " + JSON.stringify(cache));
console.log(rows.length);
