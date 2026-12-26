# Elastic Text

[Try it](https://flame7-7.github.io/scrollsense/elastic/) · [Watch the 13-second demo](https://flame7-7.github.io/scrollsense/elastic/elastic.mp4) · [Launch post](launch.md)

Drag either edge. Squeeze the paragraph down to a sentence or a title. Pull it outward to add one or two sentences. Press Escape or click reset to recover the original. The ruler and arrow keys also work.

### Two ways to try it

- **Examples** load immediately. The three fictional paragraphs have four saved variations each, generated with [Liquid AI’s LFM2.5-350M](https://huggingface.co/onnx-community/LFM2.5-350M-ONNX). The video uses the Bookshop example.
- **Your text** accepts 12–90 words. You can also highlight a passage in the editor and choose the selection action. Drag, then release to run the model on your own device. The first generation needs roughly 325 MB of downloads for the weights, tokenizer and runtime. Subsequent drags reuse generated versions while that paragraph remains open.

The worker loads Transformers.js from jsDelivr and public model files from Hugging Face. Input text stays local. A modern desktop browser with WebAssembly, adequate memory, and an internet connection works best. The weight chunks are cached when the browser allows it. A first download can take minutes. There is no server-side inference or API key.

### What the model does

The two shorter settings ask for a headline or a one-sentence summary. Longer settings preserve the source paragraph and append one or two model-generated sentences. The model can invent details and sometimes misses the length target. The app checks word counts and keeps the previous text if a result would break the order of the ruler.

The CPU runtime supports the model's 4-bit GatherBlockQuantized operation directly. The browser runtime used here needs a compatibility step. The worker checks the exact graph and weight digests and replaces just that lookup with standard ONNX operations on the same weights. It gathers the requested rows, unpacks low and high nibbles in order, subtracts block zero points and multiplies by scales. See [the adapter generator](tools/prepare.cjs). No model weights are stored in this repository.

### Run and verify

Serve this directory over localhost, for example with `npx serve .`. HTTPS is required for browser cryptography on remote hosts. Run `node --test tools/test.mjs` to check sample lengths and generation behavior.

To rebuild the graph adapter, install `onnx-proto` in a separate working directory, copy `tools/prepare.cjs` there, and pass the path of the pinned `model_q4.onnx` as the first argument. The script writes `compat.mjs` in the working directory. See [engine.mjs](engine.mjs) for the exact revision and prompts.

Fonts are distributed under the SIL Open Font License. [Inter](Inter-LICENSE.txt) and [Newsreader](Newsreader-LICENSE.txt).
