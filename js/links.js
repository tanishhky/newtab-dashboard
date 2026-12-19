// Library and the quick-link dock. Static on purpose: edit the two lists below.

import { openUrl } from "./open.js";
import { fit, icon, onLayout } from "./ui.js";

const BOOKS = "file:///Users/tanishkyadav/Documents/SecondBrain/GitHub";

const ART = "https://claude.ai/artifact/";

// Everything you still reach for, grouped by what you are doing. Edit freely.
const LIBRARY = [
  {
    heading: "Practice",
    items: [
      { title: "Quant Dojo", short: "Quant Dojo", sub: "Adaptive practice: probability, statistics, quant finance", badge: "Artifact", url: `${ART}8McuMGKU5HN2LLHY7XbTEy` },
      { title: "Quant Dojo book", short: "Dojo book", sub: "20 chapters that go with the practice site", badge: "PDF", url: `${BOOKS}/quant-dojo/book/Quant-Dojo.pdf` },
      { title: "Quant Interview Handbook", short: "Handbook", sub: "Mental math, probability, trading games, brainteasers, with solutions", badge: "PDF", url: `${BOOKS}/quant-interview-handbook/Quant-Interview-Handbook.pdf` },
      { title: "Trexquant QR Prep", short: "Trexquant prep", sub: "Prep for the Trexquant QR role", badge: "Artifact", url: `${ART}Lft59a5W2UDPregDUuCw9r` },
    ],
  },
  {
    heading: "Thesis",
    items: [
      { title: "Doom Loop Thesis Status", short: "Thesis status", sub: "Status of the MS thesis", badge: "Artifact", url: `${ART}BntKDr9K9oCAswtr7BM7hS` },
      { title: "Doom Loop Research Tree", short: "Research tree", sub: "The research questions, mapped as a tree", badge: "Artifact", url: `${ART}GftXrwF1RjM2wHbWM1TVd8` },
      { title: "Bond_Sim Architecture", short: "Bond_Sim", sub: "Current state of the engine behind the thesis", badge: "Artifact", url: `${ART}2EwsQwY6HRgVCe2DR511uN` },
    ],
  },
  {
    heading: "Data",
    items: [
      // The yf-lake page on this Mac (`yflake serve`, kept running at login); shows data only with the SSD attached.
      { title: "Market data", short: "Market data", sub: "Every Yahoo symbol, option chains and minute bars; update in one click", badge: "Local", url: "http://127.0.0.1:8777" },
    ],
  },
  {
    heading: "Job search",
    into: "jobs-reference",
    items: [
      { title: "Quant Job Search Master Profile", short: "Master profile", sub: "Source of truth for the search", badge: "Artifact", url: `${ART}CRhPkvP1DsjcKceRBe5Fwe` },
    ],
  },
];

const LINKS = [
  // [label, url, icon]: icon names from the sprite in newtab.html (Lucide has no brand marks).
  ["Gmail", "https://mail.google.com/mail/u/?authuser=ty2766@nyu.edu", "mail"],
  ["Calendar", "https://calendar.google.com/calendar/r?authuser=ty2766@nyu.edu", "calendar"],
  ["Todoist", "https://app.todoist.com", "list-checks"],
  ["Brightspace", "https://brightspace.nyu.edu", "graduation-cap"],
  ["Overleaf", "https://www.overleaf.com/project", "leaf"],
  ["GitHub", "https://github.com/tanishhky", "git-branch"],
  ["LinkedIn", "https://www.linkedin.com/feed/", "network"],
  ["WRDS", "https://wrds-www.wharton.upenn.edu", "database"],
  ["SSRN", "https://hq.ssrn.com", "scroll-text"],
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function problem(message, actions = []) {
  const box = document.getElementById("library-note");
  box.replaceChildren(el("span", null, message), ...actions);
  box.hidden = false;
}

const TONE = { PDF: "tag-quiet", Local: "tag-blue", Artifact: "tag-rose" };
const GLYPH = { PDF: "file-text", Local: "hard-drive", Artifact: "app-window" };

function activate(node, url) {
  node.addEventListener("click", (event) => {
    event.preventDefault();
    openUrl(url, { onProblem: problem });
  });
}

// One tile per item on a shelf: short name, then group and kind.
function row(item, group) {
  const li = el("li", "lib-item");
  const a = el("a", `lib-link ${TONE[item.badge] || "tag-rose"}`);
  a.href = item.url;
  a.title = `${item.title}\n${item.sub}`;
  const text = el("span", "lib-text");
  const sub = el("span", "lib-sub", group);
  sub.append(el("span", "lib-badge", ` · ${item.badge}`));
  text.append(el("span", "lib-title", item.short || item.title), sub);
  a.append(icon(GLYPH[item.badge] || "app-window", "ic lib-ic"), text);
  activate(a, item.url);
  li.append(a);
  return li;
}

export function initLinks() {
  const rows = [];
  for (const group of LIBRARY) {
    if (group.into) {
      // Groups that belong in another panel render there as plain links.
      const host = document.getElementById(group.into);
      host?.replaceChildren(
        ...group.items.map((item) => {
          const a = el("a", "text-link", item.short || item.title);
          a.prepend(icon("user"));
          a.href = item.url;
          a.title = `${item.title}\n${item.sub}`;
          activate(a, item.url);
          return a;
        }),
      );
      continue;
    }
    group.items.forEach((item) => rows.push(row(item, group.heading)));
  }
  const shelf = document.getElementById("library");
  shelf.replaceChildren(...rows);
  onLayout(() => fit(shelf), shelf);

  document.getElementById("link-list").replaceChildren(
    ...LINKS.map(([label, url, glyph]) => {
      const li = el("li");
      const a = el("a", "pill", label);
      if (glyph) a.prepend(icon(glyph));
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      li.append(a);
      return li;
    }),
  );
}
