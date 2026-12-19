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

## Design (v5, three themes and icons, 2026-12-19)

One layout, three looks, chosen with the switch at the top right of the masthead (or `T` to cycle). The choice is kept in `localStorage`; Auto follows the macOS appearance.

- **Light and Dark: the site's language.** The page speaks the language of [tanishkyadav.me](https://www.tanishkyadav.me): Newsreader for display (greeting, clock, panel titles, big numerals), Inter for everything read, JetBrains Mono for labels, times and small numbers; the Prussian blueprint masthead over paper (Light) or navy (Dark); flat cards with hairline rules and a 14px radius.
- **Terminal: a Bloomberg-style screen.** Black, all mono, square edges, amber for the interface's own labels and white for data, a function code on every panel (DUE, CAL, JOBS, PREP, LIB) in the kind's colour, an amber command-line masthead with a block cursor, a function-key row for the dock, and reverse video on hover.
- **Icons:** Lucide line icons (ISC licence in `icons/LUCIDE-LICENSE.txt`) from one sprite at the top of `newtab.html`, drawn with `icon("name")` from `js/ui.js`: on panel titles, buttons, the source line, job counts, prep groups, library tiles (by kind: artifact, PDF, local) and the dock. Lucide has no brand marks, so GitHub and LinkedIn use generic icons.
- **One screen.** Built for a 1440 x 820 Chrome window: masthead, two rows of panels, a dock. Lists fit their panel by whole rows (`fit()` in `js/ui.js`), so nothing shows half cut, and a busy day ends in "+n more". Short or narrow windows scroll and stack instead of squeezing.
- **Colour means one kind everywhere.** Light and Dark use the site's four-colour key: amber = due, blue = calendar, claret = job hunt, green = study, vermilion for warnings (light `#C9690C` `#085491` `#86304A` `#2D9C70` on `#FCFBF8`, dark `#DC8818` `#4B99D7` `#CE6489` `#2F8247` on `#0E1D31`). Terminal uses yellow `#FBD530` = due, blue `#5590F3`, magenta `#CD509F`, green `#43CBA4` on `#0A0A0A`, red for warnings. Each set passes a colour-blind and contrast check (Terminal's yellow and green sit above the chart lightness band on purpose, since a terminal is bright on black); each kind also carries a text or icon cue.
- **Urgency first.** Next leads with one hero countdown (in the due colour as it nears, with hours and minutes left inside two days), then as many of the following deadlines as fit. Items marked `open` that passed their date sit in an Overdue strip above it.
- **One timeline.** This week joins deadlines (due-coloured chips) and calendar events (bar coloured by source: NYU blue, TA green, personal neutral) on a seven-day grid, today first.
- **Fonts and network:** the three faces are bundled in `fonts/` (SIL Open Font License, licences beside them); the page makes no network calls.
- **Freshness:** the masthead says when the calendar and the job data last updated, and turns to the warning colour when either is stale or a job check failed.
- Earlier designs stay on branches: v4 (site language, no icons) on `home-v4-site`, v3 "one glance" (Didot, aurora glass) on `home-v3`, v2 (royal glass, long scroll) on `home-v2-royal`.

## Layout

| Path | Purpose |
|---|---|
| `newtab.html`, `styles.css` | page and design system |
| `fonts/` | Newsreader, Inter and JetBrains Mono (latin subsets, woff2) with their OFL licences |
| `js/theme.js` | sets the theme before first paint (plain script in `<head>`) |
| `js/app.js` | greeting, clock, source freshness, theme switch, `J` and `T` shortcuts, wiring |
| `js/ui.js` | shared helpers: dates, data loading, `fit()`, `icon()` |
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

**Keyboard:** `J` opens the job dashboard in this tab (`Shift+J` or Cmd-click for a new tab). `T` cycles the theme: Auto, Light, Dark, Terminal.

The earlier Interstellar version (timer, tasks, inbox, soundscape) is on the `interstellar-current` branch.

<br>

<p align="center"><sub>Tanishk Yadav · <a href="https://www.tanishkyadav.me">tanishkyadav.me</a></sub></p>
