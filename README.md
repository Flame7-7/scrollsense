# Scrollsense

[Try the scrollbar](https://flame7-7.github.io/scrollsense/) · [Watch the 13-second demo](https://flame7-7.github.io/scrollsense/scrollsense.mp4) · [Launch post](launch.md)

Four friends planned a Japan trip in a chat with 10,000 messages. Find the hotel they actually booked.

1. Pick **Where are we staying?** or type a question.
2. Drag the orange handle to move between matches. The ruler always represents the full chat.
3. Select a message to read what came before and after. Press Escape to reset.

Press / to focus search. With the ruler focused, use ↑ and ↓ to move through matches.

## Run locally

Use Node 22 or newer. Run `node server.mjs` and open [localhost](http://127.0.0.1:47625/). No install or key needed. Run `node --test test.mjs` for ranking tests.

## How search works

The public demo uses a synthetic chat with 10,000 rows over 200 days. It includes repeated generated banter and a hand-written story. To avoid repeated results, the index keeps one row per distinct message text. Local ranking blends matching words, trip-specific vocabulary and the dot product of quantized MiniLM embeddings. Results appear newest first. It retrieves messages and can surface outdated plans alongside updates.

Five example questions have precomputed query vectors. Matches are calculated at runtime. For other questions a worker loads [Transformers.js](https://github.com/huggingface/transformers.js) and [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) from jsDelivr and Hugging Face. The first load may take a while. The query stays on the device. Word search works while the model loads or if the network fails.

After editing the chat, install `npm install --no-save @huggingface/transformers@3.8.1` and run `node build.mjs` to regenerate the vectors.

## Optional SubQ Snap experiment

On a local machine, set the environment variable `SUBQ_API_KEY` before starting the server. Open the exact loopback URL above. With this option enabled, searches send the question and fictional history to the [SubQ Decisions API](https://docs.subq.ai/using-the-api/make-a-decision/). Each search can incur API charges. Snap ranks blocks of 20 messages, then selects individual messages from the top blocks. This adapter has not been verified with a live key. GitHub Pages runs the local model only.

Keep keys out of the repository. The server binds to loopback for local testing.

Inter is distributed under the [SIL Open Font License](Inter-LICENSE.txt).
