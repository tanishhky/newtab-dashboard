// Greeting, clock, how fresh each source is, the J shortcut, and wiring for each panel.

import { initJobs, openJobs } from "./jobs.js";
import { initCalendar } from "./calendar.js";
import { initDeadlines } from "./deadlines.js";
import { initLinks } from "./links.js";
import { initPrep } from "./prep.js";
import { el, sameDay, fmtTime, fmtDay } from "./ui.js";

const dateEl = document.getElementById("date");
const greetingEl = document.getElementById("greeting");
const clockEl = document.getElementById("clock");

function greetingFor(hour) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 22) return "Good evening";
  return "Good night";
}

function tick() {
  const now = new Date();
  clockEl.textContent = fmtTime(now);
  clockEl.dateTime = now.toISOString();
  dateEl.textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  greetingEl.textContent = `${greetingFor(now.getHours())}, Tanishk`;
}

// Sources report in as they load: "Calendar 8:05 PM", "Jobs 8:03 PM", and anything failing.
const sources = new Map();
function renderSources() {
  const list = document.getElementById("sources");
  const now = new Date();
  const items = [];
  const order = ["Calendar", "Jobs"];
  const entries = [...sources].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b));
  for (const [name, s] of entries) {
    const li = el("li", `src${s.stale || s.missing ? " is-stale" : ""}`);
    let text = `${name} not connected`;
    if (s.at) text = `${name} ${sameDay(s.at, now) ? fmtTime(s.at) : `${fmtDay(s.at, { month: "short", day: "numeric" })}, ${fmtTime(s.at)}`}`;
    li.textContent = text;
    li.title = s.stale ? `${name} is out of date` : s.missing ? `${name} has no data yet` : `${name} updated ${s.at.toLocaleString("en-US")}`;
    items.push(li);
    if (s.issues?.length) {
      const warn = el("li", "src is-stale", `${s.issues.length} ${s.issues.length === 1 ? "check needs" : "checks need"} a look`);
      warn.title = `${s.issues.join(", ")}\nLogs: ~/Library/Logs/com.tanishk.*.err`;
      items.push(warn);
    }
  }
  list.replaceChildren(...items);
}
document.addEventListener("home:source", (event) => {
  const { name, ...rest } = event.detail;
  sources.set(name, rest);
  renderSources();
});

function isTyping(target) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
  if (document.querySelector("dialog[open]")) return;
  if (event.key.toLowerCase() === "j") {
    event.preventDefault();
    openJobs("today", event.shiftKey);
  }
});

tick();
setInterval(tick, 10_000);

initLinks();
initPrep();
await Promise.all([initDeadlines(), initCalendar(), initJobs()]);
