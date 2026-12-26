import {
  pipeline,
  env,
} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
const load = pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", {
  dtype: "q8",
});
onmessage = async ({ data: q }) => {
  try {
    const embed = await load;
    const v = await embed(q, { pooling: "mean", normalize: true });
    postMessage({ q, v: Int8Array.from(v.data, (x) => Math.round(x * 127)) });
  } catch {
    postMessage({ q });
  }
};
