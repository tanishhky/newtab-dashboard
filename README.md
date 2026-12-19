<p align="center">
  <img src=".github/readme/banner.svg" width="100%" alt="Home. A private new tab for Chrome on one screen, ordered by urgency: what is due next, the week ahead, the job hunt, assessment prep, a library and quick links. No extension permissions; the page makes no network calls.">
</p>

<p align="center">
  <img src="https://img.shields.io/static/v1?label=Chrome&message=Manifest%20V3&color=2A2140&labelColor=0B0A11&style=flat-square" alt="Chrome Manifest V3">
  <img src="https://img.shields.io/static/v1?label=permissions&message=none&color=2A2140&labelColor=0B0A11&style=flat-square" alt="Permissions: none">
  <img src="https://img.shields.io/static/v1?label=network&message=none%20from%20the%20page&color=2A2140&labelColor=0B0A11&style=flat-square" alt="Network: none from the page">
  <img src="https://img.shields.io/static/v1?label=framework&message=none&color=2A2140&labelColor=0B0A11&style=flat-square" alt="No framework">
</p>

A private new tab page for Chrome that fits on one screen: what is due next, the week ahead (deadlines and calendar on one grid), the job hunt, assessment prep, a library of practice, thesis and data links, and a dock of quick links. No framework, no accounts, no tracking, no extension permissions. The page reads only local files; a separate script keeps the calendar file current.

## Install

1. Generate the personal data (below).
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select this folder.
3. In the extension's **Details**, turn on **Allow access to file URLs**. The job dashboard and the PDFs are local files, and Chrome only lets an extension open them with this on. The page explains this and links to the setting if it is off.
4. Open a new tab.

## Personal data (all gitignored)

| File | What it holds | How it is made |
|---|---|---|
| `js/data.js` | application log, deadlines, job summary | `python3 tools/build_data.py --csv <applications.csv> --summary <dashboard-summary.json>` |
| `data/deadlines.json` | deadlines | by hand; start from `data/deadlines.example.json`. Fields: `title`, `date`, optional `time` ("11:59 PM"), `note`, `short` (name for the week grid), `open: true` (still owed after its date: shows as overdue), `app` (ties it to an application in the job dashboard) |
| `data/calendar.json` | the next two weeks of events from every calendar the account can see | `tools/fetch_calendar.py`; shape in `data/calendar.example.json` |

### Live calendar

`tools/fetch_calendar.py` reads every calendar on a Google account (calendars shared to it included), lets Google expand recurring events and rewrites `data/calendar.json`. The page re-reads that file every minute, so the agenda follows the account with at most a ten-minute lag. It needs a Google OAuth desktop client with the Calendar API enabled; it asks only for the read-only calendar scope.

```sh
pip install google-api-python-client google-auth-oauthlib
python3 tools/fetch_calendar.py --auth --client-secret <client.json>   # once: sign in
python3 tools/fetch_calendar.py --client-secret <client.json>          # writes data/calendar.json
```

To refresh it every ten minutes on macOS, set the paths in `tools/com.tanishk.newtab-calendar.plist`, then:

```sh
cp tools/com.tanishk.newtab-calendar.plist ~/Library/LaunchAgents/
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.tanishk.newtab-calendar.plist
```

If the repository lives under `~/Documents`, the python binary needs Full Disk Access. Logs go to `~/Library/Logs/com.tanishk.newtab-calendar.*`. The calendar card says when it last synced and warns after three hours.

## Design (v4, the site's language, 2026-12-19)

The page now speaks the language of [tanishkyadav.me](https://www.tanishkyadav.me): its type, its Cyanotype colours, its flat cards. The layout and behaviour of v3 are unchanged.

- **One screen.** Built for a 1440 x 820 Chrome window: masthead, two rows of panels, a dock. Lists fit their panel by whole rows (`fit()` in `js/ui.js`), so nothing shows half cut, and a busy day ends in "+n more". Short or narrow windows scroll and stack instead of squeezing.
- **Type:** the site's three faces, bundled in `fonts/` (SIL Open Font License, licences beside them), so nothing loads from the network. Newsreader for display (greeting, clock, panel titles, big numerals), Inter for everything read, JetBrains Mono for labels, times and small numbers.
- **Surfaces:** the site's Prussian blueprint masthead over paper in light mode and navy in dark mode, following the system setting as the site does. Flat cards with hairline rules and a 14px radius; every item is a bounded tile. No glass, no animated background.
- **Colour means one kind everywhere,** taken from the site's four-colour key: amber = due, blue = calendar, claret = job hunt, green = study. Each panel wears its kind as a 3px top edge, like the site's stat strip; a deadline is amber in Next and amber on its day in the week. Vermilion, the site's mark colour, is kept for warnings (overdue, stale sources). The mark colours were stepped from the site's palette until they pass a colour-blind and contrast check as a set on both surfaces (light `#C9690C` `#085491` `#86304A` `#2D9C70` on `#FCFBF8`, dark `#DC8818` `#4B99D7` `#CE6489` `#2F8247` on `#0E1D31`); each kind also carries a text or shape cue.
- **Urgency first.** Next leads with one hero countdown (amber as it nears, with hours and minutes left inside two days), then as many of the following deadlines as fit. Items marked `open` that passed their date sit in a vermilion Overdue strip above it.
- **One timeline.** This week joins deadlines (amber chips) and calendar events (bar coloured by source: NYU blue, TA green, personal neutral) on a seven-day grid, today first.
- **Freshness:** the masthead says when the calendar and the job data last updated, and turns vermilion when either is stale or a job check failed.
- Earlier designs stay on branches: v3 "one glance" (Didot, aurora glass) on `home-v3`, v2 (royal glass, long scroll) on `home-v2-royal`.

## Layout

| Path | Purpose |
|---|---|
| `newtab.html`, `styles.css` | page and design system |
| `fonts/` | Newsreader, Inter and JetBrains Mono (latin subsets, woff2) with their OFL licences |
| `js/app.js` | greeting, clock, source freshness, `J` shortcut, wiring |
| `js/ui.js` | shared helpers: dates, data loading, `fit()` |
| `js/deadlines.js` | Next: overdue strip, hero countdown, the following deadlines |
| `js/calendar.js` | This week: deadlines and `data/calendar.json` on a seven-day grid, refreshed every minute |
| `js/jobs.js` | Job hunt: counts, in motion, ready to submit, deep links into the job dashboard |
| `js/prep.js` | Assessment prep: progress and up next in the panel, the whole plan in a sheet |
| `js/links.js` | Library shelf and the quick-link dock (edit the two lists at the top) |
| `js/open.js` | opening web and `file://` links, with the file-access hint |
| `tools/build_data.py` | builds `js/data.js` |
| `tools/fetch_calendar.py` | live calendar fetch, with `test_fetch_calendar.py` and a launchd plist |

## Develop

```sh
python3 -m unittest tools/test_build_data.py tools/test_fetch_calendar.py
python3 -m http.server 8000   # then open http://localhost:8000/newtab.html
```

**Keyboard:** `J` opens the job dashboard in this tab (`Shift+J` or Cmd-click for a new tab).

The earlier Interstellar version (timer, tasks, inbox, soundscape) is on the `interstellar-current` branch.

<br>

<p align="center"><sub>Tanishk Yadav · <a href="https://www.tanishkyadav.me">tanishkyadav.me</a></sub></p>
