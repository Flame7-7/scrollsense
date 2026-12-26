import { people, chat, stamp } from "./data.mjs";
import { find } from "./search.mjs";
import { avatar } from "./avatars.mjs";
import examples from "./examples.mjs";
const $ = (s) => document.querySelector(s);
const feed = $("#feed"),
  space = $("#space"),
  query = $("#query"),
  rail = $("#rail"),
  thumb = $("#thumb"),
  mode = $("#mode"),
  engine = $("#engine");
const date = (i) =>
  stamp(i).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const time = (i) =>
  stamp(i).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
let matrix,
  worker,
  timer,
  h,
  results = [],
  active = 4825,
  home = active,
  context = true,
  drag = false,
  live = false;
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let cache = new Map(Object.entries(examples));
const key = () => query.value.trim().toLowerCase();
const label = (s, ready = false) => {
  engine.textContent = s;
  engine.classList.toggle("ready", ready);
};
$("#people").innerHTML = people.map((n, i) => avatar(i)).join("");
$("#people").title = people.join(", ");
$("#about").onclick = () => $("dialog").showModal();
$("#close").onclick = () => $("dialog").close();
for (const q of Object.keys(examples).slice(0, 3)) {
  const b = document.createElement("button");
  b.textContent = q[0].toUpperCase() + q.slice(1);
  b.onclick = () => {
    query.value = b.textContent;
    search();
  };
  $("#suggest").append(b);
}
function position() {
  thumb.style.top = (active / 9999) * 100 + "%";
  thumb.firstElementChild.textContent = date(active);
  rail.setAttribute("aria-valuenow", active + 1);
  rail.setAttribute("aria-valuetext", date(active) + " • " + (active + 1));
}
function render() {
  const list = context ? chat : results;
  const start = Math.max(0, Math.floor(feed.scrollTop / h) - 2);
  const end = Math.min(
    list.length,
    start + Math.ceil(feed.clientHeight / h) + 5,
  );
  const current = new Map(
    [...space.children].map((el) => [+el.dataset.id, el]),
  );
  for (let i = start; i < end; i++) {
    const { id, body, person } = list[i];
    let el = current.get(id);
    if (!el) {
      el = document.createElement(context ? "article" : "button");
      el.dataset.id = id;
      el.innerHTML =
        avatar(person) +
        "<div><h3>" +
        people[person] +
        "<time>" +
        date(id) +
        " · " +
        time(id) +
        "</time></h3><p></p></div>";
      el.querySelector("p").textContent = body;
      el.style.top = i * h + "px";
      if (!context) el.onclick = () => show(id, true);
      space.append(el);
    }
    el.className = "row" + (key() && active === id ? " current" : "");
    current.delete(id);
  }
  current.forEach((e) => e.remove());
  position();
}
function show(id, full, animate = true) {
  context = full;
  active = id;
  $("#hint").textContent = key()
    ? full
      ? "Drag between moments"
      : "Select a moment to read the chat"
    : "Drag the scrollbar to explore";
  mode.textContent = context ? "Back to matches" : "Show context";
  space.replaceChildren();
  space.style.height = (context ? chat : results).length * h + "px";
  const target = context ? id : results.findIndex((m) => m.id === id);
  feed.scrollTop = Math.max(0, target * h - (context && key() ? h : 0));
  render();
  if (animate && motion) {
    const visible = [...space.children].filter(
      (el) => el.offsetTop + h > feed.scrollTop,
    );
    visible.forEach((el, i) =>
      el.animate(
        [
          { opacity: 0, transform: "translateY(18px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 370,
          delay: i * 36,
          easing: "cubic-bezier(.17,.73,.25,1)",
          fill: "backwards",
        },
      ),
    );
  }
}
function resize() {
  h = parseFloat(getComputedStyle(document.body).getPropertyValue("--row"));
  const n = Math.max(10, Math.floor(rail.clientHeight / 7));
  $("#ticks").innerHTML = Array.from(
    { length: n + 1 },
    (_, i) => '<i style="top:' + (i / n) * 100 + '%"></i>',
  ).join("");
  show(active, context, false);
}
function setResults(matches) {
  results = matches.sort((a, b) => b.id - a.id);
  $("#status").textContent = results.length
    ? results.length +
      (results.length === 1 ? " moment" : " moments") +
      " found"
    : "No matches. Try another question.";
  mode.hidden = !results.length;
  $("#marks").innerHTML = results
    .map((m) => '<i style="top:' + (100 * m.id) / 9999 + '%"></i>')
    .join("");
  if (motion)
    Array.from($("#marks").children).forEach((e, i) =>
      e.animate(
        [
          { width: "4px", opacity: 0 },
          { width: "40px", opacity: 1 },
        ],
        { duration: 320, delay: i * 35, fill: "backwards", easing: "ease-out" },
      ),
    );
  thumb.hidden = !results.length;
  show(results[0]?.id ?? home, false);
}
function local(q, v) {
  setResults(find(q, matrix, v));
  label(v && matrix ? "MiniLM · On device" : "Word search", !!(v && matrix));
}
function failed() {
  worker?.terminate();
  worker = null;
  if (key() && !cache.has(key())) label("Word search · Model unavailable");
}
function search(immediate = false) {
  clearTimeout(timer);
  const q = key();
  if (!rail.classList.contains("search")) home = active;
  rail.classList.toggle("search", !!q);
  $("#suggest").hidden = !!q;
  $("#results").hidden = !q;
  $("#clear").textContent = q ? "×" : "/";
  $("#hint").textContent = q
    ? "Select a moment to read the chat"
    : "Drag the scrollbar to explore";
  if (!q) {
    results = [];
    thumb.hidden = false;
    $("#marks").replaceChildren();
    show(home, true);
    label(live ? "SubQ Snap enabled" : "Local search");
    return;
  }
  if (!live && cache.has(q)) {
    local(q, cache.get(q));
    return;
  }
  mode.hidden = true;
  $("#status").textContent = "Searching…";
  timer = setTimeout(
    async () => {
      if (live) {
        try {
          const res = await fetch("/api/search", { method: "POST", body: q });
          if (!res.ok) throw Error();
          const ids = await res.json();
          if (key() === q) {
            label("SubQ Snap", true);
            setResults(ids.map((id) => chat[id]));
          }
          return;
        } catch {
          if (key() !== q) return;
          local(q, cache.get(q));
          label("Local results · Snap unavailable");
          return;
        }
      }
      local(q);
      if (!matrix) return;
      label("Word search · Loading MiniLM…");
      if (!worker) {
        worker = new Worker("./worker.mjs", { type: "module" });
        worker.onerror = failed;
        worker.onmessage = ({ data: { q, v } }) => {
          if (!v) {
            failed();
            return;
          }
          cache.set(q, v);
          if (q === key()) local(q, v);
        };
      }
      worker.postMessage(q);
    },
    immediate ? 0 : 320,
  );
}
query.oninput = () => search();
$("form").onsubmit = (e) => {
  e.preventDefault();
  search(true);
  query.blur();
};
$("#clear").onclick = () => {
  if (query.value) {
    query.value = "";
    search();
  } else query.focus();
};
mode.onclick = () => show(active, !context);
feed.onscroll = () => {
  if (!key())
    active = Math.min(
      9999,
      Math.round(feed.scrollTop / h) +
        (feed.scrollTop + feed.clientHeight >= feed.scrollHeight - 1
          ? Math.ceil(feed.clientHeight / h) - 1
          : 0),
    );
  render();
};
function closest(id) {
  return results.length
    ? results.reduce((a, b) =>
        Math.abs(a.id - id) < Math.abs(b.id - id) ? a : b,
      ).id
    : id;
}
function jump(id) {
  if (key() && !results.length) return;
  if (!context) {
    active = id;
    const y = results.findIndex((r) => r.id === id) * h;
    if (y < feed.scrollTop || y + h > feed.scrollTop + feed.clientHeight)
      feed.scrollTop = Math.max(0, y - h);
  } else {
    active = id;
    feed.scrollTop = Math.max(0, id * h - (key() ? h : 0));
  }
  render();
}
function point(e) {
  const r = rail.getBoundingClientRect(),
    t = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  const id = closest(Math.round(t * 9999)),
    p = $("#preview");
  p.textContent =
    date(id) +
    (results.length
      ? "  ·  " + chat[id].body
      : "  ·  " + (id + 1).toLocaleString("en-US"));
  p.style.top = t * 100 + "%";
  if (drag) jump(id);
}
rail.onpointerdown = (e) => {
  rail.setPointerCapture(e.pointerId);
  drag = true;
  point(e);
};
rail.onpointermove = point;
rail.onlostpointercapture = () => (drag = false);
rail.onkeydown = (e) => {
  const dir = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  const ids = results.map((m) => m.id).reverse();
  jump(
    results.length
      ? ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(active) + dir))]
      : Math.max(0, Math.min(9999, active + dir * 5)),
  );
};
document.onkeydown = (e) => {
  if ($("dialog").open) return;
  if (e.key === "/" && document.activeElement !== query) {
    e.preventDefault();
    query.focus();
  }
  if (e.key === "Escape") {
    $("#clear").click();
    query.blur();
  }
};
window.onresize = resize;
resize();
fetch("./vectors.bin")
  .then((r) => r.arrayBuffer())
  .then((buf) => {
    matrix = new Int8Array(buf);
    if (!live && key()) search();
  })
  .catch(() => label("Word search"));
if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
  fetch("/api/config")
    .then((r) => r.json())
    .then((c) => {
      live = c.snap;
      if (live) {
        label("SubQ Snap enabled");
        $("#privacy").textContent =
          "This server sends your question and the fictional chat to SubQ Snap for ranking. The key stays on the server.";
      }
    })
    .catch(() => {});
}
