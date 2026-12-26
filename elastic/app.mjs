import { count } from "./engine.mjs";
import examples from "./examples.mjs";
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const band = $("#band"),
  words = $("#words"),
  tip = $("#tip"),
  slider = $("#level"),
  stage = $("#stage"),
  sample = $("#sample"),
  status = $("#status");
const names = ["Title", "Summary", "Original", "Extended", "Full scene"];
const clamp = (n) => Math.max(-2, Math.min(2, n));
const saved = "Saved model outputs",
  idle = "Drag either edge of the paragraph";
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let versions = examples[0],
  level = 0,
  shown = 0,
  custom = false,
  drag = null,
  worker = null,
  pending = null,
  id = 0,
  cacheHit = false;
const widthFor = (t) =>
  innerWidth <= 720 ? 78 + t * 6.4 : t <= 0 ? 72 + t * 15 : 72 + t * 11;
const view = (n) => versions[n];
const label = (t) => {
  tip.textContent = t;
};
function layout(t) {
  band.style.width = widthFor(t) + "%";
  $("#needle").style.left = (t + 2) * 25 + "%";
  const scale = stage.clientWidth;
  const gap = innerWidth <= 720 ? 44 : 68;
  const target = Math.max(80, (scale * widthFor(shown)) / 100 - gap);
  words.style.width = target + "px";
  words.style.flex = "none";
  words.style.transform =
    "scaleX(" + ((scale * widthFor(t)) / 100 - gap) / target + ")";
  words.style.textAlign = shown === -2 ? "center" : "left";
  const px = Math.min(1, scale / 1000);
  const n = count(view(shown));
  const desktop =
    n < 11 ? 49 : n < 24 ? 44 : n < 42 ? 39 : n < 61 ? 34 : n < 85 ? 29 : 24;
  const size =
    innerWidth <= 720
      ? Math.min(
          34,
          (n < 14 ? 29 : n < 37 ? 25 : n < 61 ? 22 : 19) *
            Math.max(0.88, scale / 430),
        )
      : Math.max(23, desktop * px);
  words.style.setProperty("--size", size + "px");
}
function paint(next, animate = true) {
  const previousHeight = band.getBoundingClientRect().height;
  band
    .getAnimations()
    .filter((a) => a.id === "elastic-height")
    .forEach((a) => a.cancel());
  const before = new Map();
  for (const el of words.children) {
    const key = el.textContent.toLowerCase();
    if (!before.has(key)) before.set(key, []);
    before.get(key).push(el.getBoundingClientRect());
  }
  shown = next;
  const str = view(next);
  const nodes = str.split(/\s+/).map((token) => {
    const el = document.createElement("span");
    el.textContent = token;
    return el;
  });
  words.replaceChildren(...nodes.flatMap((el, i) => (i ? [" ", el] : [el])));
  layout(level);
  if (animate && motion) {
    const height = band.getBoundingClientRect().height;
    if (Math.abs(height - previousHeight) > 1)
      band.animate(
        [{ height: previousHeight + "px" }, { height: height + "px" }],
        {
          id: "elastic-height",
          duration: 310,
          easing: "cubic-bezier(.15,.8,.2,1)",
        },
      );
    const rects = nodes.map((e) => e.getBoundingClientRect());
    nodes.forEach((el, i) => {
      const old = before.get(el.textContent.toLowerCase())?.shift();
      const x = old ? old.x - rects[i].x : 0,
        y = old ? old.y - rects[i].y : 9;
      const from =
        old && Math.abs(x) < 220 && Math.abs(y) < 100
          ? { transform: "translate(" + x + "px," + y + "px)", opacity: 0.78 }
          : {
              transform: "translateY(8px) scale(.97)",
              opacity: 0,
              filter: "blur(3px)",
            };
      el.animate(
        [from, { transform: "none", opacity: 1, filter: "blur(0px)" }],
        {
          duration: 325,
          delay: Math.min(i * 5, 115),
          easing: "cubic-bezier(.17,.76,.21,1)",
          fill: "backwards",
        },
      );
    });
  }
  const n = count(str),
    diff = Math.round((n / count(view(0)) - 1) * 100);
  $("#delta").textContent =
    n +
    (n === 1 ? " word" : " words") +
    (next ? "   ·   " + (diff > 0 ? "+" : "") + diff + "%" : "");
  $("#undo").disabled = next === 0 && level === 0;
}
function request(n) {
  if (!custom || !n || versions[n] || pending) return;
  if (!worker) {
    worker = new Worker(new URL("./worker.mjs", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data: d }) => {
      if (!pending) return;
      if (d.message) {
        status.textContent = d.message;
        return;
      }
      if (d.id !== pending.id) return;
      const k = pending.level;
      pending = null;
      if (d.error) {
        fail(
          "Could not run the model. Check your connection and retry.",
          d.error,
        );
        return;
      }
      cacheHit = true;
      const valid = Object.entries(versions).every(
        ([index, v]) => (k - Number(index)) * (count(d.value) - count(v)) > 0,
      );
      if (valid) {
        versions[k] = d.value;
      } else if (level === k) {
        fail(
          "The model missed this length. Try another setting or edit the text.",
          "Length mismatch",
          false,
        );
        return;
      }
      status.textContent = "On device · Ready";
      if (versions[level]) {
        if (!drag && level !== shown) paint(level);
        label("Generated locally · Check the wording before using it");
      } else if (!drag) request(level);
    };
    worker.onerror = () =>
      fail(
        "Model unavailable. Check your connection and retry.",
        "Worker error",
      );
  }
  pending = { id: ++id, level: n };
  label(
    "Making it " + (n > 0 ? "longer" : "shorter") + "… Your original is safe.",
  );
  status.textContent = cacheHit
    ? "Rewriting on this device…"
    : "Starting local model…";
  worker.postMessage({ text: view(0), level: n, id });
}
function fail(msg, error, again = true) {
  console.warn(error);
  pending = null;
  if (again) {
    worker?.terminate();
    worker = null;
    cacheHit = false;
  }
  status.textContent = again ? "Load failed" : "Review needed";
  $("#retry").dataset.level = level;
  level = shown;
  layout(shown);
  slider.value = shown;
  $("#length").textContent = names[shown + 2];
  $("#retry").hidden = !again;
  label(msg);
}
function change(value, commit = false) {
  const t = clamp(value);
  level = Math.round(t);
  $("#length").textContent = names[level + 2];
  slider.value = level;
  slider.setAttribute("aria-valuetext", names[level + 2]);
  $("#undo").disabled = !level && shown === 0;
  $("#retry").hidden = true;
  if (view(level) && shown !== level) paint(level);
  layout(commit ? level : t);
  if (!view(level)) {
    if (commit) {
      layout(shown);
      $("#needle").style.left = (level + 2) * 25 + "%";
      request(level);
    } else label("Release to rewrite on this device");
  } else if (!pending) {
    label(
      custom ? "Drag to rewrite · Check model outputs before using them" : idle,
    );
    if (custom)
      status.textContent = cacheHit
        ? "On device · Ready"
        : "Local model · Ready to load";
  }
}
function reset(v) {
  versions = v;
  level = shown = 0;
  if (pending) {
    worker?.terminate();
    worker = null;
    pending = null;
    cacheHit = false;
  }
  custom = !examples.includes(v);
  sample.querySelector("[value=custom]")?.remove();
  if (custom) sample.add(new Option("Your text", "custom", true, true));
  status.textContent = custom ? "Local model · Ready to load" : saved;
  paint(0);
  change(0, true);
}
for (let i = 0; i <= 80; i++) $("#ticks").append(document.createElement("i"));
all(".handle").forEach((h) => {
  h.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    drag = {
      start: e.clientX,
      width: (band.getBoundingClientRect().width / stage.clientWidth) * 100,
      dir: h.id === "r" ? 1 : -1,
    };
    document.body.classList.add("dragging");
  };
  h.onpointermove = (e) => {
    if (!drag || !h.hasPointerCapture(e.pointerId)) return;
    const w =
      drag.width +
      (drag.dir * 200 * (e.clientX - drag.start)) / stage.clientWidth;
    change(
      (w - widthFor(0)) /
        Math.abs(widthFor(w > widthFor(0) ? 1 : -1) - widthFor(0)),
    );
  };
  h.onlostpointercapture = () => {
    if (!drag) return;
    drag = null;
    document.body.classList.remove("dragging");
    change(level, true);
  };
});
slider.oninput = () => change(+slider.value);
slider.onchange = () => change(+slider.value, true);
all("[data-to]").forEach(
  (el) => (el.onclick = () => change(+el.dataset.to, true)),
);
$("#undo").onclick = () => change(0, true);
sample.onchange = () => reset(examples[Number(sample.value)]);
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(view(shown));
    $("#copy span").textContent = "Copied";
    setTimeout(() => ($("#copy span").textContent = "Copy"), 1400);
  } catch {
    const range = new Range();
    range.selectNodeContents(words);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(range);
    label("Press Ctrl+C or ⌘C to copy");
  }
};
const area = $("textarea");
let highlighted = "";
document.addEventListener("selectionchange", () => {
  const s = getSelection();
  highlighted =
    words.contains(s.anchorNode) && words.contains(s.focusNode)
      ? s.toString().trim()
      : "";
  if (
    !pending &&
    !drag &&
    highlighted &&
    count(highlighted) >= 12 &&
    count(highlighted) <= 90
  ) {
    const choose = document.createElement("button");
    choose.textContent = "Stretch these " + count(highlighted) + " words ↗";
    const selected = highlighted;
    choose.onpointerdown = (e) => e.preventDefault();
    choose.onclick = () => {
      $("#own").click();
      area.value = selected;
    };
    tip.replaceChildren(choose);
  } else if (tip.querySelector("button")) label(idle);
});
$("#own").onclick = () => {
  const s = getSelection();
  const selection =
    words.contains(s.anchorNode) && words.contains(s.focusNode)
      ? s.toString().trim()
      : "";
  area.value = selection || (custom ? view(0) : "");
  $("#usage").textContent =
    "Use 12–90 words. The first drag downloads about 325 MB. No sign-in. Your text stays on this device.";
  $("#warning").textContent = "";
  $("#editor").showModal();
  area.focus();
};
$("#use").onclick = () => {
  const s = area.value.trim().replace(/\s+/g, " ");
  if (count(s) < 12 || count(s) > 90) {
    $("#warning").textContent = "Please enter 12 to 90 words.";
    return;
  }
  reset({ 0: s });
  $("#editor").close();
};
$("#info").onclick = $("#about").onclick = () => $("#notes").showModal();
all(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
$("#retry").onclick = () => change(Number($("#retry").dataset.level), true);
document.onkeydown = (e) => {
  if ($("dialog[open]") || e.target === sample || e.target === slider) return;
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    change(level + (e.key === "ArrowLeft" ? -1 : 1), true);
  }
  if (e.key === "Escape") change(0, true);
};
window.onresize = () => layout(level);
document.fonts.ready.then(() => layout(level));
paint(0, false);
