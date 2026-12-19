// Next: everything owed, by urgency. An overdue strip for items still marked open after their
// date, one hero (the nearest), then the next few. Data: DATA.deadlines, from data/deadlines.json
// via tools/build_data.py. Item fields: title, date, optional time, note, short, open, app.

import { icon, el, parseDay, daysUntil, dueAt, fmtDay, loadData, fit, onLayout } from "./ui.js";

const THEN = 6; // as many as fit

export function urgency(days) {
  if (days <= 1) return "is-hot";
  if (days <= 7) return "is-soon";
  return "is-far";
}

// [big, small]: "Today", "Tomorrow", or a number of days.
function countdown(days) {
  if (days === 0) return ["Today", ""];
  if (days === 1) return ["Tomorrow", ""];
  return [String(days), days === 1 ? "day" : "days"];
}

// Within two days: the hours and minutes left, ticking.
function timeLeft(item, now) {
  const ms = dueAt(item) - now;
  if (ms <= 0) return "due now";
  if (ms > 48 * 3_600_000) return "";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return h ? `${h} h ${m} min left` : `${m} min left`;
}

const whenLine = (item) => [fmtDay(parseDay(item.date)), item.time].filter(Boolean).join(" · ");

function hero(item, now) {
  const days = daysUntil(item.date, now);
  const [big, unit] = countdown(days);
  const box = el("div", `hero-card ${urgency(days)}`);
  const count = el("div", "hero-count");
  count.append(el("span", `hero-num${unit ? "" : " is-word"}`, big));
  if (unit) count.append(el("span", "hero-unit", unit));
  const body = el("div", "hero-body");
  body.append(el("span", "hero-when", whenLine(item)), el("span", "hero-title", item.title));
  if (item.note) body.append(el("span", "hero-note", item.note));
  const left = timeLeft(item, now);
  if (left) body.append(el("span", "hero-left", left));
  box.append(count, body);
  box.title = [item.title, whenLine(item), item.note].filter(Boolean).join("\n");
  return box;
}

function thenRow(item, now) {
  const days = daysUntil(item.date, now);
  const li = el("li", `then-row ${urgency(days)}`);
  const n = el("span", "then-num", days === 0 ? "now" : String(days));
  const u = el("span", "then-unit", days === 0 ? "" : days === 1 ? "day" : "days");
  const body = el("span", "then-body");
  body.append(el("span", "then-title", item.title), el("span", "then-when", whenLine(item)));
  li.append(n, u, body);
  li.title = [item.title, whenLine(item), item.note].filter(Boolean).join("\n");
  return li;
}

let items = [];

function render() {
  const now = new Date();
  const heroBox = document.getElementById("hero");
  const then = document.getElementById("then");
  const meta = document.getElementById("next-meta");
  const overdueBox = document.getElementById("overdue");

  const overdue = items.filter((i) => i.open && daysUntil(i.date, now) < 0);
  overdueBox.hidden = !overdue.length;
  overdueBox.replaceChildren(
    (() => {
      const label = el("span", "od-label", "Overdue");
      label.prepend(icon("triangle-alert"));
      return label;
    })(),
    ...overdue.map((i) => {
      const chip = el("span", "od-item");
      const late = -daysUntil(i.date, now);
      chip.append(el("strong", null, i.short || i.title), ` ${late} ${late === 1 ? "day" : "days"}`);
      chip.title = [i.title, `was due ${fmtDay(parseDay(i.date))}`, i.note].filter(Boolean).join("\n");
      return chip;
    }),
  );

  const upcoming = items.filter((i) => daysUntil(i.date, now) >= 0); // today's stay up until midnight
  if (!upcoming.length) {
    heroBox.replaceChildren(el("p", "empty", "Nothing due. Clear runway."));
    then.replaceChildren();
    meta.textContent = "";
    return;
  }
  heroBox.replaceChildren(hero(upcoming[0], now));
  then.replaceChildren(...upcoming.slice(1, 1 + THEN).map((i) => thenRow(i, now)));
  meta.textContent = `${upcoming.length} ahead`;
  fit(then);
}

export async function initDeadlines() {
  const data = await loadData();
  items = [...(data.deadlines ?? [])].sort((a, b) => dueAt(a) - dueAt(b));
  render();
  onLayout(() => fit(document.getElementById("then")), document.getElementById("then"));
  setInterval(render, 30_000);
}
