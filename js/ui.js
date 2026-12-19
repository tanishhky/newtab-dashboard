// Small helpers shared by every panel.

// A Lucide icon from the sprite at the top of newtab.html: icon("calendar").
const SVG = "http://www.w3.org/2000/svg";
export function icon(name, className = "ic") {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG, "use");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
}

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// "2026-12-17" -> local midnight that day.
export function parseDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function daysUntil(iso, now = new Date()) {
  return Math.round((parseDay(iso) - startOfDay(now)) / 86_400_000);
}

// "11:59 PM", "6:00 PM", "midnight" -> minutes after midnight, or null.
export function minutesOf(time) {
  if (!time) return null;
  if (/midnight/i.test(time)) return 23 * 60 + 59;
  if (/noon/i.test(time)) return 12 * 60;
  const m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(time);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (/pm/i.test(m[3])) h += 12;
  return h * 60 + Number(m[2] || 0);
}

// The moment a deadline falls due: its time that day, else the end of the day.
export function dueAt(item) {
  const day = parseDay(item.date);
  const mins = minutesOf(item.time) ?? 24 * 60 - 1;
  return new Date(day.getTime() + mins * 60_000);
}

export const fmtDay = (d, opts = { weekday: "short", month: "short", day: "numeric" }) => d.toLocaleDateString("en-US", opts);
export const fmtTime = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// The private data module (gitignored). Missing on a fresh clone: every panel says so instead of failing.
let cached = null;
export async function loadData() {
  if (!cached) {
    cached = import("./data.js").then((m) => m.DATA ?? {}).catch(() => ({}));
  }
  return cached;
}

// Panels report how fresh their source is; the header shows it.
export function reportSource(name, detail) {
  document.dispatchEvent(new CustomEvent("home:source", { detail: { name, ...detail } }));
}

// Hide whole rows that would spill out of a list's box, so nothing shows half cut. With
// keepLast, the last row (a "+n more" line) stays and earlier rows give way to it.
// Returns how many rows were hidden.
export function fit(list, { keepLast = false } = {}) {
  if (!list) return 0;
  const kids = [...list.children];
  kids.forEach((k) => (k.hidden = false));
  const limit = () => list.getBoundingClientRect().bottom + 1;
  const over = (k) => k.getBoundingClientRect().bottom > limit();
  let hidden = 0;
  if (keepLast && kids.length > 1) {
    const last = kids[kids.length - 1];
    for (let i = kids.length - 2; i >= 0 && over(last); i -= 1) {
      kids[i].hidden = true;
      hidden += 1;
    }
    return hidden;
  }
  for (const k of kids) {
    if (over(k)) {
      k.hidden = true;
      hidden += 1;
    }
  }
  return hidden;
}

// Run fn now, once fonts are in, and whenever any of the boxes changes size (first layout,
// window resize, a header line appearing). fit() only hides rows, which never resizes the box
// itself, so this cannot loop.
export function onLayout(fn, ...boxes) {
  fn();
  document.fonts?.ready.then(fn);
  let frame = 0;
  const later = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fn);
  };
  const ro = new ResizeObserver(later);
  boxes.filter(Boolean).forEach((b) => ro.observe(b));
  window.addEventListener("resize", later);
}
