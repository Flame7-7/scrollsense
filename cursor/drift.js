const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const article = $("article"),
  box = $("aside"),
  cursor = $("#cursor"),
  panel = $("#content"),
  apply = $("#apply"),
  trail = $("#trail path");
const defaultText = $(".expenses").innerHTML;
const arrow = cursor.innerHTML;
const symbols = {
  date: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 10h18M8 15h3"/>',
  money: '<path d="M5 8h14M12 1v14M5 20h14"/>',
  translate:
    '<path d="M2 5h12M8 2v3m4 0Q10 15 2 17M5 9l6 6m1 6 5-13 5 13m-8-4h6"/>',
  camera: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
};
function camera(silver) {
  const c = silver ? "#c6c6bf" : "#393738",
    x = silver ? 63 : 73;
  return `<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="12" y="11" width="19" height="6" rx="2" fill="#252429"/><rect x="89" y="9" width="17" height="9" rx="3" fill="#424042"/><rect x="3" y="15" width="114" height="58" rx="${silver ? 4 : 13}" fill="#222226"/><path d="M4 31V21Q4 15 14 15H43L50 ${silver ? 3 : 15}H76L83 15H110Q117 15 116 23V31Z" fill="${c}"/><rect x="6" y="68" height="4" width="108" rx="2" fill="${c}"/><rect x="11" y="20" width="18" height="9" rx="2" fill="#161618"/><rect x="13" y="21" width="9" height="6" rx="1" fill="#74848c"/><path d="M9 35h21v30H9" fill="#353437"/><text x="${silver ? 62 : 90}" y="23" font-family="Georgia" font-weight="bold" text-anchor="middle" font-size="10" fill="${silver ? "#222" : "#fff"}">${silver ? "Canon" : "XA"}</text><g transform="translate(${x} 47)">${[25, 22, 19, 16, 14, 11, 7].map((r, i) => '<circle r="' + r + '" fill="' + ["#121213", "#535152", "#15151b", "#414144", "#17171e", "#363244", "#161828"][i] + '"/>').join("")}<ellipse cx="-4" cy="-5" rx="3" ry="2" fill="#b3e5ef" opacity=".7"/></g><circle cx="98" cy="39" r="2" fill="#cc3b26"/></svg>`;
}
all(".camera").forEach((el, i) =>
  el.insertAdjacentHTML("afterbegin", camera(i)),
);
let active = null,
  picked = [],
  last,
  drag = false,
  startX,
  base,
  day = new Date(Date.UTC(2027, 3, 10)),
  result = "",
  position,
  icon = "",
  touch = false;
const dateLabel = () =>
  day.toLocaleDateString("en-US", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const cash = (cents) =>
  "$" +
  (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
function changeIcon(tool) {
  if (icon === tool) return;
  icon = tool;
  cursor.innerHTML = tool
    ? '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="17" fill="#5945ee" stroke="white" stroke-width="2"/><g transform="translate(8 8) scale(.83)" fill="none" stroke="white" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
      symbols[tool] +
      "</g></svg>"
    : arrow;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    cursor.firstElementChild.animate(
      [
        { transform: "scale(.52) rotate(-22deg)" },
        { transform: "scale(1.12)" },
        { transform: "none" },
      ],
      { duration: 218 },
    );
}
function clean() {
  picked = [];
  active = null;
  last = null;
  drag = false;
  all(".item").forEach((e) => e.classList.remove("picked", "over"));
  box.hidden = true;
  box.classList.remove("fixed");
  document.body.classList.remove("aim");
  trail.setAttribute("d", "");
  changeIcon("");
}
function render() {
  const t = active.dataset.tool;
  let title,
    detail,
    html = "";
  apply.textContent = "Copy";
  if (t === "money") {
    const amounts = picked.map((el) =>
      Math.round(100 * Number(el.textContent.replace(/[$,]/g, ""))),
    );
    title = amounts.length > 1 ? amounts.map(cash).join(" + ") : "QUICK SUM";
    result = cash(amounts.reduce((a, b) => a + b, 0));
    detail = drag
      ? "Sweep over another price"
      : box.classList.contains("fixed")
        ? "Total for " +
          picked.length +
          (picked.length === 1 ? " item" : " items")
        : "Hold and drag through prices";
  } else if (t === "camera") {
    title = picked.length === 1 ? "CAMERA" : "SIDE BY SIDE";
    const rows = [
      ["Model", "name"],
      ["Lens", "lens"],
      ["Weight", "weight"],
      ["Per day", "rate"],
    ];
    const data = rows.map(([label, k]) => [
      label,
      ...picked.map(({ dataset: d }) =>
        k === "rate" ? "$" + d[k] : k === "weight" ? d[k] + " g" : d[k],
      ),
    ]);
    result = data.map((r) => r.join("  ")).join("\n");
    html =
      "<table>" +
      data
        .map(
          (r, i) =>
            "<tr>" +
            r
              .map((v) => (i ? "<td>" + v + "</td>" : "<th>" + v + "</th>"))
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table>";
    detail =
      picked.length === 1
        ? "Drag to the other camera"
        : "The XA is 365 g lighter";
  } else if (t === "date") {
    title = day
      .toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })
      .toUpperCase();
    result = dateLabel();
    const first = new Date(
      Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1),
    ).getUTCDay();
    const days = new Date(
      Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0),
    ).getUTCDate();
    html =
      "<b>" +
      result +
      '</b><div class="month">' +
      [..."SMTWTFS"].map((d) => "<span>" + d + "</span>").join("") +
      "<i></i>".repeat(first) +
      Array.from(
        { length: days },
        (_, i) =>
          '<span class="' +
          (i + 1 === day.getUTCDate() ? "today" : "") +
          '">' +
          (i + 1) +
          "</span>",
      ).join("") +
      "</div>";
    detail = drag
      ? "←  Drag to change the day  →"
      : "Drag sideways to change the day";
    apply.textContent = "Save .ics";
  } else {
    title = "JAPANESE → ENGLISH";
    result = "Let’s meet at the central gate.";
    detail = "中央口で会いましょう。";
  }
  panel.innerHTML =
    "<small></small>" + (html || "<strong></strong>") + "<em></em>";
  panel.querySelector("small").textContent = title;
  if (!html) panel.querySelector("strong").textContent = result;
  panel.querySelector("em").textContent = detail;
  picked.forEach((el) => el.classList.add("picked"));
}
function place(x, y) {
  position = [x, y];
  const w = box.offsetWidth,
    h = box.offsetHeight;
  const left = Math.min(innerWidth - w - 9, Math.max(9, x + 20));
  let top = y + 24;
  if (
    top + h > innerHeight - 9 ||
    (touch && y > h + 44) ||
    (active?.dataset.tool === "camera" && y > h + 44)
  )
    top = y - h - 29;
  box.style.transform =
    "translate(" +
    left +
    "px," +
    Math.max(9, Math.min(innerHeight - h - 8, top)) +
    "px)";
}
function updatePointer(x, y, t) {
  document.body.classList.toggle("aim", !touch);
  changeIcon(t);
  const d = t ? 14 : 2;
  cursor.style.transform =
    "translate(" + (x - d) + "px," + (y - d + (t ? 21 : 0)) + "px)";
}
function openTool(el, x, y) {
  active = el;
  picked = [el];
  last = el;
  box.hidden = false;
  render();
  place(x, y);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    box.animate(
      [
        { opacity: 0, scale: ".86" },
        { opacity: 1, scale: "1" },
      ],
      { duration: 165, easing: "ease-out" },
    );
}
function point(x, y) {
  if (drag && ["money", "camera"].includes(active.dataset.tool)) {
    let best = null;
    for (const el of all(".item")) {
      if (el.dataset.tool !== active.dataset.tool) continue;
      const r = el.getBoundingClientRect();
      if (
        x > r.left - 7 &&
        x < r.right + 7 &&
        y > r.top - 14 &&
        y < r.bottom + 14
      )
        best = el;
    }
    return best;
  }
  return document.elementFromPoint(x, y)?.closest(".item");
}
function move(e) {
  const x = e.clientX,
    y = e.clientY;
  if (box.classList.contains("fixed")) return;
  const el = point(x, y);
  if (drag) {
    const t = active.dataset.tool;
    if (t === "date") {
      day = new Date(base + Math.round((x - startX) / 22) * 86400000);
      active.textContent = dateLabel();
      render();
    } else if (t === "money" || t === "camera") {
      if (el && el !== last) {
        if (picked.includes(el) && picked.length > 1) {
          picked = picked.filter((p) => p !== el);
          el.classList.remove("picked");
        } else if (!picked.includes(el)) picked.push(el);
        render();
      }
      last = el;
      const pts = picked.map((p) => {
        const r = p.getBoundingClientRect();
        return [r.x + r.width / 2, r.bottom + 8];
      });
      trail.setAttribute(
        "d",
        "M" +
          pts
            .concat([[x, y]])
            .map((p) => p.join(" "))
            .join(" L"),
      );
    }
    updatePointer(x, y, t);
    place(x, y);
    return;
  }
  if (e.pointerType === "touch") return;
  touch = false;
  if (el !== active) {
    clean();
    if (el) openTool(el, x, y);
  }
  if (!article.contains(e.target)) {
    clean();
    return;
  }
  updatePointer(x, y, el?.dataset.tool || "");
  if (el) place(x, y);
}
document.addEventListener("pointermove", move);
document.addEventListener("pointerdown", (e) => {
  if (box.contains(e.target)) return;
  const el = e.target.closest(".item");
  if (!el || e.button !== 0) {
    clean();
    return;
  }
  e.preventDefault();
  touch = e.pointerType === "touch";
  if (active !== el || box.classList.contains("fixed")) {
    clean();
    openTool(el, e.clientX, e.clientY);
  }
  drag = true;
  startX = e.clientX;
  base = day.getTime();
  el.setPointerCapture(e.pointerId);
  move(e);
});
function pin() {
  drag = false;
  trail.setAttribute("d", "");
  document.body.classList.remove("aim");
  box.classList.add("fixed");
  render();
  place(...position);
}
document.addEventListener("pointerup", (e) => {
  if (drag) {
    move(e);
    pin();
  }
});
document.addEventListener("pointercancel", clean);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") clean();
  if (!e.target.matches(".item")) return;
  const el = e.target;
  if (["Enter", " "].includes(e.key)) {
    e.preventDefault();
    if (
      active &&
      active.dataset.tool === el.dataset.tool &&
      ["camera", "money"].includes(el.dataset.tool)
    ) {
      if (!picked.includes(el)) picked.push(el);
    } else {
      clean();
      const r = el.getBoundingClientRect();
      openTool(el, r.x, r.bottom);
    }
    pin();
  }
  if (
    el.dataset.tool === "date" &&
    ["ArrowRight", "ArrowLeft"].includes(e.key)
  ) {
    e.preventDefault();
    day.setUTCDate(day.getUTCDate() + (e.key === "ArrowRight" ? 1 : -1));
    el.textContent = dateLabel();
    if (active === el) render();
  }
});
$("#close").onclick = clean;
window.addEventListener("resize", clean);
document.documentElement.addEventListener("pointerleave", () => {
  if (!drag && !box.classList.contains("fixed")) clean();
});
window.addEventListener("scroll", () => {
  if (!drag) clean();
});
apply.onclick = async () => {
  if (active.dataset.tool === "date") {
    const compact = (d) => d.toISOString().slice(0, 10).replaceAll("-", "");
    const file = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Drift//Kyoto//EN",
      "BEGIN:VEVENT",
      "UID:kyoto-" + compact(day) + "@drift.local",
      "DTSTAMP:" +
        new Date()
          .toISOString()
          .replace(/[-:]/g, "")
          .replace(/\.\d+Z/, "Z"),
      "DTSTART;VALUE=DATE:" + compact(day),
      "DTEND;VALUE=DATE:" + compact(new Date(+day + 86400000)),
      "SUMMARY:Meet at Kyoto Station",
      "LOCATION:Kyoto Station Central Gate",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
    a.download = "kyoto.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } else {
    try {
      await navigator.clipboard.writeText(result);
      apply.textContent = "Copied";
    } catch {
      prompt("Copy this result", result);
    }
  }
};
$("#reset").onclick = () => {
  clean();
  $(".expenses").innerHTML = defaultText;
  document.querySelector(".expenses").style.whiteSpace = "normal";
  day = new Date(Date.UTC(2027, 3, 10));
  $("[data-tool=date]").textContent = dateLabel();
};
$("#edit").onclick = () => {
  clean();
  $("#editor").showModal();
};
$("#help").onclick = () => {
  clean();
  $("#instructions").showModal();
};
all(".x").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
$("#save").onclick = () => {
  const raw = $("textarea").value;
  const matches = [
    ...raw.matchAll(
      /\$(?:\d{1,3}(?:,\d{3})+|\d{1,8})(?:\.\d{1,2})?(?!\d|[.,]\d)/g,
    ),
  ];
  if (
    !matches.length ||
    matches.length !== raw.split("$").length - 1 ||
    /-\s*\$/.test(raw) ||
    matches.some((m) => Number(m[0].replace(/[$,]/g, "")) > 99999999)
  ) {
    $("#error").textContent = "Use positive dollar amounts like $12 or $4.50.";
    return;
  }
  $("#error").textContent = "";
  const p = $(".expenses");
  p.replaceChildren();
  let start = 0;
  for (const m of matches) {
    const b = document.createElement("button");
    b.className = "item";
    b.dataset.tool = "money";
    b.textContent = m[0];
    p.append(raw.slice(start, m.index), b);
    start = m.index + m[0].length;
  }
  p.append(raw.slice(start));
  p.style.whiteSpace = "pre-line";
  $("#editor").close();
};
if (matchMedia("(pointer:coarse)").matches)
  $("#lead").textContent =
    "Touch a dotted word. Drag through the prices to add them.";
