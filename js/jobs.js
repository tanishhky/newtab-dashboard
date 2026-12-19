// Job hunt: four counts that open the matching dashboard view, what is in motion, and the next
// applications ready to send. Numbers come from js/data.js, which Applications/build_dashboard.py
// regenerates on every rebuild, so this panel is as fresh as the dashboard itself.

import { openUrl, modifierNewTab } from "./open.js";
import { el, icon, parseDay, fmtDay, loadData, reportSource, fit, onLayout } from "./ui.js";

const MOTION = 4; // as many as fit
const READY = 4;

let jobs = null;

function note(text, actions = []) {
  const box = document.getElementById("jobs-note");
  if (!box) return;
  box.replaceChildren(el("span", null, text), ...actions);
  box.hidden = false;
}

export async function openJobs(hash = "", newTab = false) {
  const base = jobs?.dashboard;
  if (!base) {
    note("No dashboard yet. Run: python3 Applications/build_dashboard.py");
    return;
  }
  await openUrl(hash ? `${base}#${hash}` : base, { sameTab: !newTab, onProblem: note });
}

function row(main, sub, tagText, tagClass, onActivate) {
  const li = el("li", "row is-link");
  const body = el("div", "row-main");
  body.append(el("span", "row-title", main), el("span", "row-sub", sub));
  li.append(body, el("span", `tag ${tagClass}`, tagText));
  li.title = `${main}\n${sub}`;
  li.tabIndex = 0;
  li.addEventListener("click", onActivate);
  li.addEventListener("keydown", (event) => event.key === "Enter" && onActivate(event));
  return li;
}

function moreRow(text, onActivate) {
  const li = el("li", "row more is-link", text);
  li.tabIndex = 0;
  li.addEventListener("click", onActivate);
  li.addEventListener("keydown", (event) => event.key === "Enter" && onActivate(event));
  return li;
}

function renderStats() {
  const tiles = [
    ["To submit", jobs.toSubmit, "pipeline/ready", "send"],
    ["In motion", jobs.inMotion, "pipeline/active", "activity"],
    ["New leads", jobs.newLeads, "leads/new", "sparkles"],
    ["Follow up", jobs.followUps, "pipeline/waiting", "reply"],
  ];
  document.getElementById("jobs-stats").replaceChildren(
    ...tiles.map(([label, value, hash, glyph]) => {
      const tile = el("button", `stat${value ? "" : " is-zero"}`);
      tile.type = "button";
      tile.title = `Open ${label.toLowerCase()} in the dashboard`;
      const dt = el("dt", null, label);
      dt.prepend(icon(glyph));
      tile.append(el("dd", null, String(value ?? 0)), dt);
      tile.addEventListener("click", (event) => openJobs(hash, modifierNewTab(event)));
      return tile;
    }),
  );
}

// "Assessment 2026-10-31" -> ["Assessment", "Oct 31"]
function splitStatus(status) {
  const match = /^(.*?)\s*(\d{4}-\d{2}-\d{2})/.exec(status || "");
  return match ? [match[1] || "In motion", fmtDay(parseDay(match[2]), { month: "short", day: "numeric" })] : [status || "In motion", ""];
}

function renderMotion(applications) {
  const list = document.getElementById("jobs-motion");
  // Live assessments and interviews only: skip completed ones and anything older than 45 days.
  const recent = (status) => {
    const when = /(\d{4}-\d{2}-\d{2})/.exec(status || "");
    return when ? Date.now() - parseDay(when[1]).getTime() < 45 * 86_400_000 : true;
  };
  const active = applications.filter((a) => a.bucket === "assessment" && !/completed/i.test(a.status) && recent(a.status));
  const open = (event) => openJobs("pipeline/active", modifierNewTab(event));
  const shown = active.slice(0, MOTION).map((app) => {
    const [stage, when] = splitStatus(app.status);
    return row(app.company, app.role, when ? `${stage} · ${when}` : stage, "tag-violet", open);
  });
  if (active.length > MOTION) shown.push(moreRow(`+${active.length - MOTION} more`, open));
  list.replaceChildren(...(shown.length ? shown : [el("li", "empty", "Nothing in motion yet.")]));
}

function renderReady() {
  const list = document.getElementById("jobs-ready");
  const picks = (jobs.next || []).filter((item) => item.kind === "submit").slice(0, READY);
  const shown = picks.map((item) => row(item.company, item.role, "Apply", "tag-gold", () => item.url && openUrl(item.url, { onProblem: note })));
  const rest = (jobs.toSubmit ?? 0) - picks.length;
  if (rest > 0) shown.push(moreRow(`${rest} more in the dashboard`, (event) => openJobs("pipeline/ready", modifierNewTab(event))));
  list.replaceChildren(...(shown.length ? shown : [el("li", "empty", "Nothing queued. Good day for outreach.")]));
}

export async function initJobs() {
  const data = await loadData();
  jobs = data.jobs ?? null;
  document.getElementById("jobs-open")?.addEventListener("click", (event) => openJobs("today", modifierNewTab(event)));
  if (!jobs) {
    document.getElementById("jobs-motion").replaceChildren(el("li", "empty", "Run python3 Applications/build_dashboard.py once to connect this panel."));
    reportSource("Jobs", { missing: true });
    return;
  }
  renderStats();
  renderMotion(data.applications ?? []);
  renderReady();
  const lists = ["jobs-motion", "jobs-ready"].map((id) => document.getElementById(id));
  onLayout(() => {
    for (const list of lists) fit(list, { keepLast: Boolean(list.lastElementChild?.classList.contains("more")) });
  }, ...lists);
  const built = jobs.built ? new Date(jobs.built.replace(" ", "T")) : null;
  const stale = !built || Date.now() - built.getTime() > 30 * 3_600_000;
  reportSource("Jobs", { at: built, stale, issues: jobs.issues || [] });
}
