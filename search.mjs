import { people, chat } from "./data.mjs";
const seen = new Set();
const unique = chat.filter((m) => !seen.has(m.body) && seen.add(m.body));
const groups = [
  [
    "stay staying sleep lodging accommodation sleeping accommodations hotels hostel rooms",
    "hotel guesthouse hotel ryokan staying stays nights house booking",
  ],
  ["food dinner meal restaurant eat sushi ate", "sushi dinner"],
  [
    "payment paid money pay cover covered bought bill split cost owes owe",
    "paid deposit send cover owe $ ¥",
  ],
  [
    "fly flying flight plane flights airport land depart landing",
    "flight flights land airport haneda leaves",
  ],
  ["train trains railway transport tickets", "train rail tickets"],
  [
    "destination go going decide decided where trip travel",
    "settled official japan voting",
  ],
  [
    "budget spend spent total expenses spending expensive price",
    "budget spend $ total",
  ],
].map((pair) => pair.map((s) => s.split(" ")));
const tokenize = (s) => s.toLowerCase().match(/[a-z0-9$¥]+/g) || [];
const stop = new Set(
  tokenize(
    "who when is was our a the for i did are do and there any we it what at how much to in on my me about can you us of from were have",
  ),
);
const words = unique.map((m) => tokenize(m.body));
export function find(q, matrix, vector) {
  const tokens = tokenize(q),
    terms = tokens.filter((w) => !stop.has(w));
  const topics = groups
    .filter(([keys]) => terms.some((t) => keys.includes(t)))
    .map((g) => g[1]);
  if (
    topics.length > 1 &&
    terms.includes("where") &&
    topics.includes(groups[5][1])
  )
    topics.splice(
      topics.findIndex((g) => g.includes("settled")),
      1,
    );
  const name = people.findIndex((n) => terms.includes(n.toLowerCase()));
  let scores = [];
  for (let i = 0; i < unique.length; i++) {
    const m = unique[i],
      row = words[i];
    if (
      name >= 0 &&
      name !== m.person &&
      !row.includes(people[name].toLowerCase())
    )
      continue;
    let sim = 0;
    if (vector && matrix)
      for (let j = 0; j < 384; j++)
        sim += (vector[j] * matrix[i * 384 + j]) / 16129;
    let overlap = terms.filter((t) => row.includes(t)).length;
    let hits = topics.filter((g) => g.some((t) => row.includes(t))).length;
    if (
      topics.length > 1 &&
      !groups[1][1].some((t) => row.includes(t)) &&
      topics.includes(groups[1][1])
    )
      continue;
    if (topics.includes(groups[5][1]) && !hits && terms.includes("where"))
      continue;
    let score = sim + 0.22 * overlap + 0.39 * hits;
    if (topics.length === 1 && !hits && !overlap && sim < 0.48) continue;
    if (!hits && !overlap && sim < 0.34 && name === -1) continue;
    if (terms.length === 1 && name !== -1) score += 0.8;
    if (score > 0.32 || overlap || hits) scores.push({ ...m, score });
  }
  scores.sort((a, b) => b.score - a.score || b.id - a.id);
  const best = scores[0]?.score || 0;
  return scores
    .filter((m) => m.score >= Math.min(0.69, best * 0.52))
    .slice(0, 9);
}
