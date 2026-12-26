import { modelId, revision, rewrite } from "./engine.mjs";
import { compatibleGraph } from "./compat.mjs";
const progress = (message) => self.postMessage({ message });
const size = 293629952;
// Resume failed ranges instead of restarting the entire weights transfer.
async function weights(url) {
  const cache = await self.caches
    ?.open("elastic-" + revision)
    .catch(() => null);
  const part = 8388608,
    bytes = new Uint8Array(size);
  let next = 0,
    loaded = 0;
  async function download() {
    while (next < size) {
      const start = next;
      next += part;
      const end = Math.min(start + part, size) - 1;
      for (let i = 0; i < 4; i++) {
        try {
          const key = url + "?offset=" + start;
          const cached = await cache?.match(key).catch(() => null);
          const response =
            cached ||
            (await fetch(url, {
              headers: { Range: "bytes=" + start + "-" + end },
              signal: AbortSignal.timeout(90000),
            }));
          if (!cached && response.status !== 206)
            throw Error("Range unavailable");
          const chunk = new Uint8Array(await response.arrayBuffer());
          if (chunk.length !== end - start + 1) throw Error("Incomplete range");
          bytes.set(chunk, start);
          loaded += chunk.length;
          if (cache && !cached)
            await cache.put(key, new Response(chunk)).catch(() => {});
          progress(
            "Loading model · " + Math.floor((loaded / size) * 100) + "%",
          );
          break;
        } catch (error) {
          if (i === 3) throw error;
          await new Promise((r) => setTimeout(r, 600 * (i + 1)));
        }
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, download));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  if (
    Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("") !==
    "71ec6ad38a4c463dcb3dba671d06a1d9861be3a23e51290d818b95c0b7d2a5db"
  )
    throw Error("Weight checksum mismatch");
  return new Response(bytes, {
    headers: {
      "content-length": String(size),
      "content-type": "application/octet-stream",
    },
  });
}
async function load() {
  progress("Starting local model…");
  const { pipeline, env } =
    await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js");
  env.allowLocalModels = false;
  env.useBrowserCache = false;
  env.backends.onnx.wasm.numThreads = 1;
  env.fetch = async (url, init) => {
    const path = String(url).replace(
      "/resolve/main/",
      "/resolve/" + revision + "/",
    );
    if (path.endsWith("model_q4.onnx_data") && init?.method !== "HEAD")
      return weights(path);
    if (path.endsWith("model_q4.onnx") && init?.method !== "HEAD")
      return compatibleGraph(await fetch(path));
    return fetch(path, init);
  };
  return pipeline("text-generation", modelId, {
    revision,
    dtype: "q4",
    device: "wasm",
  });
}
let ready;
self.onmessage = async ({ data: { text, level, id } }) => {
  try {
    ready ??= load();
    const gen = await ready;
    progress("Rewriting on this device…");
    const value = await rewrite(gen, text, level);
    if (!value) throw Error("Empty model output");
    self.postMessage({ id, level, value });
  } catch (e) {
    ready = null;
    self.postMessage({ id, error: String(e.message || e) });
  }
};
