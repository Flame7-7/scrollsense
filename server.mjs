import { chat, people } from "./data.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const key = process.env.SUBQ_API_KEY;
const state = key ? chat.map((m) => [m.id, people[m.person], m.body]) : null;
const types = {
  html: "text/html",
  mjs: "text/javascript",
  css: "text/css",
  bin: "application/octet-stream",
  woff2: "font/woff2",
  svg: "image/svg+xml",
};
let busy = false;
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const json = (data) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(data));
  };
  if (path === "/api/config") return json({ snap: !!key });
  if (path === "/api/search" && key && req.method === "POST") {
    if (
      busy ||
      req.headers.origin !== "http://" + req.headers.host ||
      !/^127\.0\.0\.1:\d+$/.test(req.headers.host)
    ) {
      res.writeHead(403).end();
      return;
    }
    busy = true;
    try {
      let query = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        query += chunk;
        if (query.length > 140) return res.writeHead(400).end();
      }
      const criteria = Object.fromEntries(
        Array.from({ length: 500 }, (_, i) => [
          "block_" + i,
          "Messages " + i * 20 + " through " + (i * 20 + 19),
        ]),
      );
      const r = await fetch("https://api.subq.ai/v1/systemone", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          model: "subq-snap-1.3",
          state: { query, chat: state },
          questions: {
            match: {
              type: "choice",
              instructions:
                "Which block best answers the search query in this chat? Each message starts with its numeric id. Prefer confirmed decisions over proposals.",
              criteria,
            },
          },
        }),
      });
      if (!r.ok) throw Error("Snap returned " + r.status);
      const { match } = (await r.json()).answers;
      const blocks = Object.entries(match.probabilities)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([k]) => Number(k.slice(6)));
      const passages = blocks
        .map((b) => state.slice(b * 20, b * 20 + 20))
        .flat();
      const second = await fetch("https://api.subq.ai/v1/systemone", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model: "subq-snap-1.3",
          state: { query, passages },
          questions: {
            message: {
              type: "choice",
              instructions:
                "Which individual message most directly answers this query?",
              criteria: Object.fromEntries(
                passages.map(([i]) => ["msg_" + i, "Message " + i]),
              ),
            },
          },
        }),
      });
      if (!second.ok) throw Error("Snap returned " + second.status);
      const ranked = Object.entries(
        (await second.json()).answers.message.probabilities,
      ).sort((a, b) => b[1] - a[1]);
      return json(
        ranked
          .slice(0, 7)
          .filter(([, p]) => p >= ranked[0][1] * 0.01)
          .map(([k]) => Number(k.slice(4))),
      );
    } catch (e) {
      console.error(e.message);
      res.writeHead(502).end();
    } finally {
      busy = false;
    }
    return;
  }
  const file = path === "/" ? "index.html" : path.slice(1);
  if (
    !/^(index.html|style.css|icon.svg|inter.woff2|vectors.bin|(app|avatars|search|worker|examples|data)\.mjs)$/.test(
      file,
    ) ||
    file.includes("/")
  )
    return res.writeHead(404).end();
  try {
    const buf = await readFile(new URL(file, import.meta.url));
    res
      .writeHead(200, { "Content-Type": types[file.split(".").pop()] })
      .end(buf);
  } catch {
    res.writeHead(404).end();
  }
}).listen(47625, "127.0.0.1", () => console.log("http://127.0.0.1:47625"));
