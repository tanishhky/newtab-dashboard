<p align="center">
  <img src=".github/readme/banner.svg" width="100%" alt="Home. A private new tab for Chrome, ordered by urgency: deadlines first, then the job hunt, a seven-day calendar, a library, assessment prep and quick links. No extension permissions; the page makes no network calls.">
</p>

<p align="center">
  <img src="https://img.shields.io/static/v1?label=Chrome&message=Manifest%20V3&color=2A2140&labelColor=0B0A11&style=flat-square" alt="Chrome Manifest V3">
  <img src="https://img.shields.io/static/v1?label=permissions&message=none&color=2A2140&labelColor=0B0A11&style=flat-square" alt="Permissions: none">
  <img src="https://img.shields.io/static/v1?label=network&message=none%20from%20the%20page&color=2A2140&labelColor=0B0A11&style=flat-square" alt="Network: none from the page">
  <img src="https://img.shields.io/static/v1?label=framework&message=none&color=2A2140&labelColor=0B0A11&style=flat-square" alt="No framework">
</p>

A private, minimal new tab page for Chrome: deadlines, a job hunt summary, a seven-day calendar agenda, a library of practice and thesis artifacts, assessment prep and quick links. No framework, no accounts, no tracking, no extension permissions. The page reads only local files; a separate script keeps the calendar file current.

## Install

1. Generate the personal data (below).
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select this folder.
3. In the extension's **Details**, turn on **Allow access to file URLs**. The job dashboard and the PDFs are local files, and Chrome only lets an extension open them with this on. The page explains this and links to the setting if it is off.
4. Open a new tab.

## Personal data (all gitignored)

| File | What it holds | How it is made |
|---|---|---|
| `js/data.js` | application log, deadlines, job summary | `python3 tools/build_data.py --csv <applications.csv> --summary <dashboard-summary.json>` |
| `data/deadlines.json` | deadlines | by hand; start from `data/deadlines.example.json` |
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

## Design

- **Palette:** deep violet and midnight blue with soft wine and gold light behind glass, ivory text, and one metal (muted gold) for accents, hairline edges and the primary action.
- **Type:** Didot (Bodoni 72 and Baskerville as fallbacks, all built into macOS) for display only: greeting, clock, card titles and large numerals. Everything you read is SF Pro. Labels are small tracked capitals.
- **Panels:** tinted glass. Each card family owns one hue (`--t` in `styles.css`); the edge is a gold hairline.
- **One tile language:** deadlines, calendar events, job rows and library entries are all bounded rounded rectangles, so every item has a visible edge. Calendar events carry a color bar by source.
- **Hierarchy:** deadlines first and largest (the closer the date, the brighter the tile), then the job hunt beside the calendar, then the library, assessment prep and quick links.

## Layout

| Path | Purpose |
|---|---|
| `newtab.html`, `styles.css` | page and design system |
| `js/app.js` | greeting, clock, `J` shortcut, wiring |
| `js/jobs.js` | job hunt: counts, in motion, ready to submit, deep links into the job dashboard |
| `js/calendar.js` | agenda from `data/calendar.json`, refreshed every minute |
| `js/deadlines.js` | upcoming deadlines |
| `js/prep.js` | assessment prep card |
| `js/links.js` | library tiles and quick links (edit the two lists at the top) |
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
