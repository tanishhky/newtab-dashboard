// This week: seven day columns, today first. Deadlines sit on their day as amber chips; calendar
// events (data/calendar.json, written every 10 minutes by tools/fetch_calendar.py) sit beside
// them with a bar coloured by source. Re-read every minute and when the tab comes back.

import { el, parseDay, startOfDay, addDays, sameDay, daysUntil, fmtTime, loadData, reportSource, fit, onLayout } from "./ui.js";

const CALENDAR_URL = "https://calendar.google.com/calendar/r?authuser=ty2766@nyu.edu";
const DAYS = 7;
const STALE_HOURS = 3;
const REFRESH_MS = 60_000;

let deadlines = [];

// All-day events carry plain dates (end exclusive); timed events carry offsets.
function normalize(raw) {
  if (raw.allDay) return { ...raw, from: parseDay(raw.start), to: parseDay(raw.end || raw.start) };
  return { ...raw, from: new Date(raw.start), to: new Date(raw.end || raw.start) };
}

function overlapsDay(event, day) {
  const next = addDays(day, 1);
  if (event.allDay) return event.from < next && event.to > day;
  return event.from < next && (event.to > day || event.from >= day);
}

// Bar colour by source: NYU calendar blue, TA shifts green, personal neutral.
function source(event) {
  if (/^TA\b/i.test(event.title)) return "src-ta";
  if (/gmail\.com/i.test(event.calendar || "")) return "src-personal";
  return "src-nyu";
}

// "11:59 PM" -> "11:59pm", "6:00 PM" -> "6pm": fits a narrow day column.
function compactTime(time) {
  return time.replace(/:00(?=\s*[ap]m)/i, "").replace(/\s*(am|pm)/i, (_, ap) => ap.toLowerCase());
}

function deadlineChip(item) {
  const li = el("li", "ev is-due");
  li.append(el("span", "ev-time", item.time ? `Due ${compactTime(item.time)}` : "Due"), el("span", "ev-title", item.short || item.title));
  li.title = [item.title, item.time, item.note].filter(Boolean).join("\n");
  return li;
}

function eventChip(event, now) {
  const li = el("li", `ev ${source(event)}`);
  const live = !event.allDay && event.from <= now && now < event.to;
  if (live) li.classList.add("is-live");
  if (!event.allDay && event.to <= now) li.classList.add("is-past");
  li.append(el("span", "ev-time", event.allDay ? "All day" : live ? "Now" : fmtTime(event.from)), el("span", "ev-title", event.title));
  li.title = [event.title, event.allDay ? "All day" : `${fmtTime(event.from)} to ${fmtTime(event.to)}`, event.location]
    .filter(Boolean)
    .join("\n");
  return li;
}

function renderWeek(events) {
  const box = document.getElementById("week");
  const now = new Date();
  const today = startOfDay(now);
  const cols = [];
  let anything = false;
  for (let i = 0; i < DAYS; i += 1) {
    const day = addDays(today, i);
    const dues = deadlines.filter((d) => sameDay(parseDay(d.date), day));
    const evs = events
      .filter((e) => overlapsDay(e, day))
      .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.from - b.from);
    const chips = [...dues.map(deadlineChip), ...evs.map((e) => eventChip(e, now))];
    anything ||= chips.length > 0;

    const col = el("section", `day${i === 0 ? " is-today" : ""}${day.getDay() % 6 === 0 ? " is-weekend" : ""}`);
    if (dues.length) col.classList.add("has-due");
    const head = el("header", "day-head");
    head.append(
      el("span", "day-name", i === 0 ? "Today" : day.toLocaleDateString("en-US", { weekday: "short" })),
      el("span", "day-num", String(day.getDate())),
    );
    const list = el("ul", "day-list");
    list.append(...chips);
    if (!chips.length) list.append(el("li", "ev-free", i === 0 ? "Clear" : ""));
    col.append(head, list);
    cols.push(col);
  }
  box.replaceChildren(...cols);
  box.classList.toggle("is-quiet", !anything);
  fitDays();
}

// A busy day shows what fits, then "+n more" (hover it for the rest).
function fitDays() {
  for (const list of document.querySelectorAll("#week .day-list")) {
    list.querySelector(".ev-more")?.remove();
    const chips = [...list.querySelectorAll(".ev")];
    if (!fit(list)) continue;
    const more = el("li", "ev-more");
    list.append(more);
    fit(list, { keepLast: true });
    const rest = chips.filter((c) => c.hidden);
    more.textContent = `+${rest.length} more`;
    more.title = rest.map((c) => c.title.split("\n")[0]).join("\n");
  }
}

function stamp(snapshot) {
  const box = document.getElementById("cal-stamp");
  if (!snapshot.generated) return;
  const made = new Date(snapshot.generated.replace(" ", "T"));
  const late = (Date.now() - made.getTime()) / 3_600_000 > STALE_HOURS;
  reportSource("Calendar", { at: made, stale: late, live: snapshot.live !== false });
  box.hidden = !late;
  if (late) {
    const when = made.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    box.textContent = `Calendar last synced ${when}. The sync job has stopped; run tools/fetch_calendar.py --auth to sign in again.`;
  }
}

async function loadAndRender() {
  try {
    const response = await fetch("data/calendar.json", { cache: "no-store" });
    if (!response.ok) throw new Error("missing");
    const snapshot = await response.json();
    renderWeek((snapshot.events || []).map(normalize));
    stamp(snapshot);
  } catch {
    renderWeek([]);
    reportSource("Calendar", { missing: true });
  }
}

export async function initCalendar() {
  const link = document.getElementById("cal-open");
  if (link) {
    link.href = CALENDAR_URL;
    link.target = "_blank";
    link.rel = "noopener";
  }
  const data = await loadData();
  deadlines = (data.deadlines ?? []).filter((d) => daysUntil(d.date) >= 0);
  await loadAndRender();
  onLayout(fitDays, document.getElementById("week"));
  setInterval(loadAndRender, REFRESH_MS);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadAndRender();
  });
}
