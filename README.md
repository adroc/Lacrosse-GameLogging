# Lacrosse Analytics

A lacrosse stats system built on **Google Sheets + Google Apps Script**. Log every shot, ground ball, turnover, caused turnover, faceoff and penalty from the sideline by tapping, keep rosters and a season schedule, and get a dashboard with a shot map, shooting percentages, a possession heatmap of where the ball is won and lost, and per-player breakdowns.

Everything runs inside your own Google Sheet. There's no server to set up and nothing to install.

![Shot map](docs/screenshots/shot-map.png)

## Features

### Logging

- **Tap-to-log entry panel.** Pick the game and quarter once. For each play, tap the event, the player's number, the result and the spot on a field diagram, then press **Save**. It runs in a sidebar next to the sheet or on a phone or tablet.
- **Every play type.** Shots (with outcome and hand/stick path), ground balls, turnovers, caused turnovers, faceoffs and penalties. A turnover and the caused turnover that forced it are saved together in one tap.
- **Penalties.** The full 2026 NFHS (high school) boys list of personal, technical and ejection fouls, with time served and non-releasable marking.
- **Rosters and schedule.** Pages to enter your roster, each opponent's roster and the season schedule. The entry panel shows names under jersey numbers, offers the right opponent's numbers for each game, and picks today's game by itself.
- **Works with bad signal.** Plays that can't reach the sheet wait on the device and are sent when the connection comes back. **Undo last** removes a mistake.

### Analysis

- **Shot map.** Every shot plotted at its field position on a 30 × 20 grid in front of the goal, colored by outcome and labeled with the shooter's number. A shaded **Prime Scoring Area** shows the high-percentage zone in front of the cage.
- **Filters.** Game, quarter, team, one or more players, one or more outcomes, and game situation (such as `Unsettled` or `ManUp`).
- **Shooting stats.** Total shots, goals and shooting percentage, goals-by-player cards, and a player chart of goals, saves, wide shots and pipes.
- **Possession heatmap.** Ground balls, turnovers, caused turnovers and faceoffs for both teams on one field map, colored from your side: **blue where you win the ball, red where you lose it**. Each event type has its own marker shape.
- **Zone totals.** The field split into left / center / right and behind the goal / inside 10 / outside 10, with won, lost and net for each zone.
- **Possession cards and player table.** Ground balls, caused turnovers, turnovers, faceoff record, possession margin, and a sortable per-player table with a +/-.
- **Reports and exports.** **Build possession report tab** writes per-player and per-game possession counts into the sheet. Shots and possession plays download as CSV.

### Everywhere

- **Links between pages.** A bar at the top of every page links **Dashboard · Log events · Our roster · Opponents · Schedule**, on the web app and inside the spreadsheet.
- **Light and dark mode.** Follows your system setting, with a toggle.

| Entry panel | Schedule | Opponent roster |
| --- | --- | --- |
| ![Entry panel](docs/screenshots/entry-panel.png) | ![Schedule](docs/screenshots/schedule.png) | ![Opponent roster](docs/screenshots/opponent-roster.png) |

| Possession heatmap | Filters | Player stats |
| --- | --- | --- |
| ![Possession heatmap](docs/screenshots/possession.png) | ![Filters](docs/screenshots/filters.png) | ![Player stats](docs/screenshots/player-stats.png) |

## Files

| File | Purpose |
| --- | --- |
| `Code.gs` | Apps Script backend. Adds the **Lacrosse Analytics** menu, reads and writes the sheet tabs, and serves every page (as a dialog, a sidebar or a web app). |
| `Dashboard.html` | The dashboard. Uses [Tailwind CSS](https://tailwindcss.com/) and [Chart.js](https://www.chartjs.org/) from a CDN; the maps are drawn on an HTML canvas. |
| `Entry.html` | The tap-to-log entry panel. Writes new rows to the `Events` tab. |
| `Setup.html` | The roster and schedule pages. Writes the `Roster` and `Schedule` tabs. |
| `Nav.html` | The bar of links at the top of every page. `Code.gs` adds it to each page. |

The spreadsheet holds your data in three tabs: **`Events`** (one row per play), **`Roster`** and **`Schedule`**. The pages create them when they're first needed. See [Data format](#data-format).

## Setup

1. **Create a Google Sheet** (or open the one you already use).
2. Open **Extensions → Apps Script**.
3. Replace the contents of `Code.gs` with the `Code.gs` from this repo.
4. Add the four HTML files: click **+ → HTML**, type the name **without** `.html` (Apps Script adds it), and paste in the file. The names must be exactly `Dashboard`, `Entry`, `Setup` and `Nav`.
5. Save, then reload the spreadsheet. A **Lacrosse Analytics** menu appears. The first time you use it, Google asks you to authorize the script.
6. Optional: choose **Lacrosse Analytics → Set up Events tab dropdowns** to add dropdowns for `Team`, `Event` and `Result` on the `Events` tab.

The **Lacrosse Analytics** menu has:

| Menu item | What it does |
| --- | --- |
| Show Dashboard | Opens the dashboard as a dialog |
| Log events (entry panel) | Opens the entry panel as a sidebar next to the sheet |
| Our roster / Opponent rosters / Schedule | Opens the roster and schedule pages as a dialog |
| Build possession report tab | Writes the `Possession Report` tab |
| Convert shot log to Events tab | One-time copy from the old shot-only tab (see [below](#moving-from-the-old-shot-log)) |
| Set up Events tab dropdowns | Adds the dropdowns on the `Events` tab |

### Use it on a phone or tablet (web app)

1. In the Apps Script editor, choose **Deploy → New deployment → Web app**.
2. Set **Execute as: Me**, so the pages can write to your sheet. **Who has access: Only myself** is enough if you're the only one using it. Pick **Anyone with a Google account** only if a stat keeper should log too, since anyone with the link can then add rows.
3. **Deploy** and open the URL. It opens the dashboard, and the bar at the top links the other pages.
4. To open a page directly, add `?page=` and its name to the URL: `entry`, `roster`, `opponents`, `schedule` or `dashboard`. For example, `…/exec?page=entry`. Bookmark it or add it to your phone's home screen.

After you change any file, choose **Deploy → Manage deployments → Edit → Version: New version → Deploy** so the web app picks up the change.

### Upgrading from an earlier version

Paste the new `Code.gs` and `Dashboard.html` over the old ones, and add `Entry`, `Setup` and `Nav` as new HTML files if you don't have them. Save and reload the spreadsheet. Your `Events` tab keeps working as it is. Then:

- If you had set `LEGACY_SHOT_SHEET` at the top of `Code.gs`, set it again.
- If you added the `Events` dropdowns before penalties existed, run **Set up Events tab dropdowns** again so `Event` accepts `Penalty`.
- If you use the web app, deploy a new version.

## Game-day workflow

1. **Before the season:** enter the schedule and your roster.
2. **Before each game:** enter the opponent's roster, if you have it.
3. **During the game:** open the entry panel. It picks today's game. Set the quarter and log each play.
4. **After the game:** open the dashboard, or build the possession report tab.

## Rosters and schedule

Open them from the bar at the top of any page, or from the menu. Each page has a **Save** button, and nothing is written until you press it.

![Our roster](docs/screenshots/our-roster.png)

- **Schedule:** one card per game: date, opponent name, opponent code, home or away, location, start time and notes. The code is filled in from the name (Lincoln High becomes `LIN`) and can be changed. The game ID is built from the date and code, like `20261217-LIN`, the same format as the `Game` column on the `Events` tab. Games already on the `Events` tab show up here the first time, so you can fill in their details. Once a game has events, its date and code are locked, so those events keep their game.
- **Our roster:** jersey number, name, position and grad year. **Paste a list** adds several players at once, one per line or separated by commas, like `4 Sam Lee`.
- **Opponent rosters:** pick the opponent (from the schedule, or **+ New opponent…** with a code) and enter their numbers the same way. A roster belongs to the opponent code, so it's reused for every game against that team.

## Logging with the entry panel

Open it with **Lacrosse Analytics → Log events (entry panel)**, from the bar at the top of any page, or on a phone with the web app URL plus `?page=entry`.

1. **Set up once:** pick the **game**, the **quarter** (OT is saved as quarter 5) and the **situation**. Scheduled games are listed as `Dec 17 @ Lincoln High`, and on game day today's game is picked for you. **+ New game…** adds a game that isn't on the schedule. The game, quarter and situation stay set between plays, so switch the situation back to **Set play** when a man-up ends.
2. **Each play:** tap the **event**, **Us** or **Opponent**, the **player number**, the **result** for shots and faceoffs, and the **spot** on the field. Then press **Save**. Your roster's numbers come first, with last names under them. For the opponent, you get their roster plus any number already logged for them in this game. Type any number that isn't listed.
3. **Shots** also take an optional hand and stick path (Right/Left/Cross, then High/Mid/Low from and to), saved as the `Hand/angles` code, like `RHL`. Shots need a spot. Other plays can be saved with **No spot**.
4. **Turnovers and caused turnovers:** pick the other team's player under **Forced by** (on a turnover) or **Ball lost by** (on a caused turnover), and both rows are saved at the same spot. Leave it empty for an unforced turnover.
5. **Faceoffs** are logged for your player only, so **Opponent** is turned off for them.
6. **Penalties (PEN):** pick the team, the player who committed it (leave the number empty for a team or bench penalty like too many players) and the penalty. Picking one fills in its usual time served, which you can change to what the official gave. **NR** marks it non-releasable. A penalty that isn't on the list can be typed in. Switch the situation to `ManUp` or `ManDown` yourself while the penalty is served.
7. **Time and notes** are optional, under **Time and notes**.

**Recent** lists the last plays for the game, with the sheet row each one went to. **Undo last** removes the newest play (both rows of a turnover pair). It only deletes a row that still holds that play, so it's safe after sorting or editing the sheet.

**Bad signal:** a play that can't reach the sheet waits on the device, and the badge at the top shows how many are waiting. They're sent automatically when the connection comes back, even if the panel was closed and reopened on the same device. A play that gets sent twice is only written once.

### The field

The field uses the dashboard's coordinates, in yards. The goal you attack is at `0, 0` at the bottom, `x` runs from left (negative) to right (positive), and `y` grows up the field. Taps snap to whole yards.

| View | Covers |
| --- | --- |
| Shot area | `x` −16 to 16, `y` −4 to 21: the dashboard's shot map area |
| Our end | Sideline to sideline, from your end line (`y` = −15) to midfield (`y` = 40) |
| Full field | All of it, up to the goal you defend at `y` = 80 |

Shots open in **Shot area**, and other plays open in the last view you used for them.

![Penalty picker](docs/screenshots/penalty.png)

## Data format

### Events tab

All plays go in one tab named **`Events`**, one row per play. The first row must be headers:

| Column | Meaning | Example |
| --- | --- | --- |
| `Game` | Game ID: date as `YYYYMMDD`, a dash, then an opponent code | `20250227-TC` |
| `Quarter` | Quarter, 1 to 4 (5 for overtime) | `1` |
| `Time` | Estimated time in the quarter. Used to sort events. Optional. | `5.31` |
| `Team` | Whose player made the play: `Us` or `Opp` | `Us` |
| `Player #` | Jersey number of the player who made the play. Can be blank for a team penalty. | `4` |
| `Event` | `Shot`, `Ground Ball`, `Turnover`, `Caused Turnover`, `Faceoff` or `Penalty` | `Shot` |
| `Result` | Shots: outcome code (see below). Faceoffs: `W` or `L`. Penalties: the penalty name. Other events: blank. | `P` |
| `x` | Horizontal position; `0` is the center of the goal | `-7` |
| `y` | Distance up the field from the goal you attack | `7` |
| `Hand/angles` | Shots only: shooting hand and stick path (see below). Optional. | `LHL` |
| `Situation` | Game situation; blank means a set play. Optional. | `Unsettled`, `ManUp`, `ManDown`, `EmptyNet` |
| `Notes` | Anything else. Optional. | |
| `Penalty Time` | Penalties only: `0:30`, `1:00`, `2:00`, `3:00` or `Poss` (possession only), plus ` NR` if non-releasable. Optional; the entry panel adds this column the first time it logs a penalty. | `1:00 NR` |

`Game`, `Quarter`, `Team`, `Player #`, `Event`, `Result`, `x` and `y` are required columns. A possession play or penalty with a blank `x`/`y` still counts in the cards and tables; it just isn't drawn on a map. The `Event` column also accepts short forms: `GB`, `TO`, `CT`, `FO`, `PEN`.

The dashboard's **Team** filter (which shows `Us` by default) and **Outcome** filter apply only to shots. The possession section always shows both teams' plays from your side, and uses the Game, Quarter, Players and Situation filters.

### Logging possession plays

`Team` is always the team of the player who made the play. The dashboard works out whether each play won or lost the ball for you:

| Event | Team = `Us` | Team = `Opp` |
| --- | --- | --- |
| `Ground Ball` | won | lost |
| `Turnover` | lost | won |
| `Caused Turnover` | won | lost |
| `Faceoff`, Result `W` | won | lost |
| `Faceoff`, Result `L` | lost | won |

- **Turnovers and caused turnovers:** a forced turnover is two rows at the same spot: the `Turnover` by the player who lost it, and the `Caused Turnover` by the player who took it away. The entry panel does this for you. The **All possession plays** map leaves caused turnovers out so the same ball isn't counted twice. An unforced turnover is one `Turnover` row.
- **Faceoffs:** log each faceoff **once**, for your player who took it (`Team` = `Us`, `Result` = `W` or `L`). Logging the opponent's row too would count it twice.
- **Ground balls:** one row per ground ball, by whoever picked it up.

**Player +/-** = ground balls + caused turnovers + faceoff wins − turnovers − faceoff losses.
**Possession margin** = (your ground balls − theirs) + (their turnovers − yours) + (faceoffs won − lost). Caused turnovers are left out of the margin because each one is already the other team's turnover.

The shot map keeps its fixed 30 × 20 area in front of the goal. The possession map grows to fit wherever plays were logged.

### Penalties

The entry panel's list follows the 2026 NFHS (high school) boys rules. Picking a penalty fills in the usual time shown here; change it to what the official called.

| Group | Usual time | Penalties |
| --- | --- | --- |
| Personal fouls | 1:00 (1 to 3 minutes, the official's call) | Slashing, cross-check, tripping, illegal body check, check involving the head/neck, defenseless player (2:00), unnecessary roughness, unsportsmanlike conduct (NR), illegal crosse (NR), illegal equipment (NR), defender in the crease as goalie, faceoff ball/stick grab |
| Technical fouls | 0:30, or `Poss` when only possession changes | Holding, interference, pushing, offside, crease violation, illegal procedure, illegal screen, warding off, stalling, conduct foul, delay of game, too many players, faceoff violation, withholding the ball from play, loss of helmet, illegal mouthpiece |
| Ejection fouls | 3:00 NR | Targeting, fighting, other ejection foul |

To change the list or a penalty's usual time, edit `PENALTIES` and `PENALTY_DEFAULTS` near the top of the script in `Entry.html`.

### Roster and Schedule tabs

| Tab | Columns |
| --- | --- |
| `Roster` | `Team` (`Us`, or the opponent code), `Player #`, `Name`, `Position`, `Grad Year`, `Notes` |
| `Schedule` | `Game`, `Date`, `Opponent`, `Code`, `Home/Away`, `Location`, `Start`, `Notes` |

You can edit these in the sheet too. Saving a roster page rewrites that team's rows, and saving the schedule rewrites the whole `Schedule` tab.

### Outcome codes

| Code | Outcome | Map color |
| --- | --- | --- |
| `G` | Goal | Green |
| `S` | Save | Blue |
| `W` | Wide (missed the cage) | Red |
| `P` | Pipe (hit the post or crossbar) | Orange |

Any other value still appears on the map in gray, but isn't counted in the outcome filters or the player chart.

### Hand/angles codes

The first letter is the shooting hand: `R` (right), `L` (left) or `C` (cross). The next two letters are the stick path: where the shot started, then where it finished, each as `H` (high), `M` (mid) or `L` (low). So `RHL` is a right-handed shot going high to low, and `LMH` is a left-handed shot going mid to high.

### Example data

| Game | Quarter | Time | Team | Player # | Event | Result | x | y | Hand/angles | Situation | Notes | Penalty Time |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 20250227-TC | 1 | 3.45 | Us | 4 | Shot | P | -7 | 7 | LHL |  |  |  |
| 20250227-TC | 1 | 5.05 | Us | 33 | Shot | S | 7 | 6 | RLH |  |  |  |
| 20250227-TC | 1 | 7.32 | Us | 4 | Shot | G | -3 | 3 |  | Unsettled |  |  |
| 20250227-TC | 1 | 14.10 | Opp | 22 | Turnover |  | 6 | 14 |  |  |  |  |
| 20250227-TC | 1 | 14.10 | Us | 12 | Caused Turnover |  | 6 | 14 |  |  |  |  |
| 20250227-TC | 1 | 14.40 | Opp | 9 | Ground Ball |  | 9 | 17 |  |  |  |  |
| 20250227-TC | 2 | 0.00 | Us | 7 | Faceoff | W | 0 | 40 |  |  |  |  |
| 20250227-TC | 2 | 3.20 | Opp | 15 | Penalty | Slashing |  |  |  |  |  | 1:00 |
| 20250227-TC | 2 | 3.50 | Us | 33 | Shot | G | 2 | 4 | RHL | ManUp |  |  |

### Prime Scoring Area

The shaded zone on the shot map is the polygon with corners at (-3, 0), (-5, 10), (0, 12), (5, 10) and (3, 0). To change it, edit the polygon points in `renderShotMap()` in `Dashboard.html`, and the same points in `drawField()` in `Entry.html`.

## Moving from the old shot log

If your shots are in the old one-tab-per-season layout (`Game`, `Quarter`, `Player #`, `x`, `y`, `E`, ...), set `LEGACY_SHOT_SHEET` at the top of `Code.gs` to that tab's name:

```js
const LEGACY_SHOT_SHEET = '2025NLHSBoys'; // your old shot tab here
```

Then choose **Lacrosse Analytics → Convert shot log to Events tab**. It copies every shot into a new `Events` tab with `Event` = `Shot` and `Team` = `Us`, and leaves the old tab as it was. It won't run if `Events` already has data. Until the `Events` tab exists, the dashboard keeps reading the old tab.

## Troubleshooting

- **"Required column … not found"**: check that the `Events` header row spells the required columns exactly as above, including `Player #`.
- **"Could not find a sheet"**: there is no `Events` tab, and `LEGACY_SHOT_SHEET` doesn't match your old tab's name.
- **No menu after reloading**: run `onOpen` once from the Apps Script editor to authorize the script, then reload.
- **A page is blank, or says a file wasn't found**: check that the HTML files are named exactly `Dashboard`, `Entry`, `Setup` and `Nav`.
- **The web app doesn't show a change**: deploy a new version (**Deploy → Manage deployments → Edit → Version: New version**).
- **The entry panel says plays are waiting**: it can't reach the sheet. Plays are kept and retried about every 15 seconds; leave the panel open, or reopen it on the same device, once you have signal.
- **`Penalty` is rejected in the Event column**: run **Set up Events tab dropdowns** again.

## License

[MIT](LICENSE)
