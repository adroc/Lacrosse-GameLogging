// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

// The tab that holds every game event (shots, ground balls, turnovers, ...).
const EVENTS_SHEET = 'Events';

// The old shot-only tab. Used by "Convert shot log to Events tab", and as a
// fallback while the Events tab doesn't exist yet.
const LEGACY_SHOT_SHEET = '2025NLHSBoys';

// Columns of the Events tab, in order.
const EVENT_COLUMNS = [
  'Game', 'Quarter', 'Time', 'Team', 'Player #', 'Event', 'Result',
  'x', 'y', 'Hand/angles', 'Situation', 'Notes', 'Penalty Time'
];

// Allowed values, used for the dropdowns on the Events tab.
const TEAMS = ['Us', 'Opp'];
const EVENT_TYPES = ['Shot', 'Ground Ball', 'Turnover', 'Caused Turnover', 'Faceoff', 'Penalty'];

// Short or plural spellings accepted in the Event column (case doesn't matter).
const EVENT_ALIASES = {
  'shot': 'Shot', 'shots': 'Shot',
  'gb': 'Ground Ball', 'ground ball': 'Ground Ball', 'ground balls': 'Ground Ball', 'groundball': 'Ground Ball',
  'to': 'Turnover', 'turnover': 'Turnover', 'turnovers': 'Turnover',
  'ct': 'Caused Turnover', 'caused turnover': 'Caused Turnover', 'caused turnovers': 'Caused Turnover',
  'takeaway': 'Caused Turnover', 'forced turnover': 'Caused Turnover',
  'fo': 'Faceoff', 'faceoff': 'Faceoff', 'faceoffs': 'Faceoff', 'face off': 'Faceoff', 'face-off': 'Faceoff',
  'pen': 'Penalty', 'penalty': 'Penalty', 'penalties': 'Penalty', 'foul': 'Penalty'
};

// Rosters: one row per player. Team is 'Us' for your team, or the
// opponent's code (the part of the game ID after the dash, like TC).
const ROSTER_SHEET = 'Roster';
const ROSTER_COLUMNS = ['Team', 'Player #', 'Name', 'Position', 'Grad Year', 'Notes'];

// Season schedule: one row per game. Game is the game ID used on the Events
// tab, built from Date and Code (20250227-TC).
const SCHEDULE_SHEET = 'Schedule';
const SCHEDULE_COLUMNS = ['Game', 'Date', 'Opponent', 'Code', 'Home/Away', 'Location', 'Start', 'Notes'];

// Tab written by "Build possession report tab". It is cleared and rewritten
// each time, so don't type anything else into it.
const POSSESSION_REPORT_SHEET = 'Possession Report';

// Header name -> property name on each event object. The old shot-log headers
// are accepted too, so the old tab can be read the same way.
const HEADER_MAP = {
  'Game': 'game',
  'Quarter': 'quarter',
  'Time': 'time',
  'est time in game': 'time',
  'Team': 'team',
  'Player #': 'player',
  'Event': 'type',
  'Result': 'result',
  'E': 'result',
  'x': 'x',
  'y': 'y',
  'Hand/angles': 'hand_angle',
  'Situation': 'situation',
  'Notes': 'notes',
  'Penalty Time': 'penalty_time'
};

// ---------------------------------------------------------------------------
// Web app / dialog / menu
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

// Every page, by the name used in ?page= on the web app URL.
const PAGES = {
  dashboard: { file: 'Dashboard', title: 'Lacrosse Analytics', label: 'Dashboard' },
  entry: { file: 'Entry', title: 'Log events', label: 'Log events' },
  roster: { file: 'Setup', title: 'Our roster', label: 'Our roster' },
  opponents: { file: 'Setup', title: 'Opponent rosters', label: 'Opponents' },
  schedule: { file: 'Setup', title: 'Schedule', label: 'Schedule' }
};

// Builds a page with the navigation bar (Nav.html) added to it. mode is
// 'web' for the web app (links open other pages), 'sheet' for a dialog or
// sidebar in the spreadsheet (links open the page there).
function buildPage(name, mode) {
  const page = PAGES[name] || PAGES.dashboard;
  if (!PAGES[name]) name = 'dashboard';
  let url = '';
  if (mode === 'web') {
    try { url = ScriptApp.getService().getUrl(); } catch (err) { url = ''; }
  }
  const info = { page: name, mode: mode, url: url,
    pages: Object.keys(PAGES).map(k => ({ name: k, label: PAGES[k].label })) };
  return HtmlService.createHtmlOutputFromFile(page.file)
    .append('<script>window.LAX_NAV = ' + JSON.stringify(info) + ';</script>')
    .append(HtmlService.createHtmlOutputFromFile('Nav').getContent())
    .setTitle(page.title);
}

// The web app URL opens the dashboard. Add ?page=entry (or roster,
// opponents, schedule) to open another page; the nav bar links them all.
function doGet(e) {
  const name = (e && e.parameter && e.parameter.page) || 'dashboard';
  return buildPage(name, 'web')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Opens a page inside the spreadsheet: the entry panel as a sidebar next to
// the sheet, everything else as a dialog. The nav bar calls this.
function openPage(name) {
  const ui = SpreadsheetApp.getUi();
  if (name === 'entry') {
    ui.showSidebar(buildPage('entry', 'sheet'));
    return;
  }
  const big = name === 'dashboard' || !PAGES[name];
  const html = buildPage(name, 'sheet').setWidth(big ? 1000 : 760).setHeight(big ? 850 : 700);
  ui.showModalDialog(html, PAGES[name] ? PAGES[name].title : PAGES.dashboard.title);
}

function showDashboard() { openPage('dashboard'); }
function showEntryPanel() { openPage('entry'); }
function showRoster() { openPage('roster'); }
function showOpponents() { openPage('opponents'); }
function showSchedule() { openPage('schedule'); }

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('Lacrosse Analytics')
      .addItem('Show Dashboard', 'showDashboard')
      .addItem('Log events (entry panel)', 'showEntryPanel')
      .addItem('Our roster', 'showRoster')
      .addItem('Opponent rosters', 'showOpponents')
      .addItem('Schedule', 'showSchedule')
      .addItem('Build possession report tab', 'buildPossessionReport')
      .addSeparator()
      .addItem('Convert shot log to Events tab', 'convertShotLogToEvents')
      .addItem('Set up Events tab dropdowns', 'setUpEventsSheet')
      .addToUi();
  } catch (error) {
    Logger.log('Error in onOpen: ' + error.message);
  }
}

// ---------------------------------------------------------------------------
// Reading data
// ---------------------------------------------------------------------------

// Returns every event as an object:
// { game, quarter, time, team, player, type, result, x, y, hand_angle, situation, notes }
// If there is no Events tab yet, the old shot log is read instead and every
// row is treated as a shot by "Us", so the dashboard works before converting.
function getEventData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(EVENTS_SHEET);
    let legacy = false;
    if (!sheet) {
      sheet = ss.getSheetByName(LEGACY_SHOT_SHEET);
      legacy = true;
    }
    if (!sheet) {
      throw new Error(`Could not find a sheet named '${EVENTS_SHEET}' or '${LEGACY_SHOT_SHEET}'.`);
    }

    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      throw new Error(`No data found in the '${sheet.getName()}' sheet.`);
    }

    const headers = values[0].map(h => String(h).trim());
    const required = legacy
      ? ['Game', 'Quarter', 'Player #', 'x', 'y', 'E']
      : ['Game', 'Quarter', 'Team', 'Player #', 'Event', 'Result', 'x', 'y'];
    for (const col of required) {
      if (!headers.includes(col)) {
        throw new Error(`Required column '${col}' not found in the '${sheet.getName()}' sheet.`);
      }
    }

    const events = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (row.every(cell => cell === '' || cell === null)) continue; // skip blank rows

      const event = {};
      headers.forEach((header, j) => {
        if (!header) return;
        const prop = HEADER_MAP[header] || header;
        event[prop] = cleanValue(prop, row[j]);
      });

      if (legacy) {
        event.type = 'Shot';
        event.team = 'Us';
      }
      events.push(event);
    }
    return events;
  } catch (error) {
    Logger.log('Error in getEventData: ' + error.message);
    return { error: error.message };
  }
}

// Shots only, with the result also under `outcome` (the old property name).
// Kept so anything built on the old shot data still works.
function getShotData() {
  const events = getEventData();
  if (events.error) return events;
  return events
    .filter(e => e.type === 'Shot')
    .map(e => Object.assign({}, e, { outcome: e.result }));
}

function cleanValue(prop, value) {
  if (prop === 'x' || prop === 'y') {
    // Blank stays blank (null) so an event with no location isn't drawn at
    // the goal. The shot map still treats a blank as 0, as before.
    if (value === '' || value === null) return null;
    const n = parseFloat(value);
    return isNaN(n) ? null : n;
  }
  if (prop === 'type') {
    const text = String(value).trim();
    return EVENT_ALIASES[text.toLowerCase()] || text;
  }
  if (prop === 'player') {
    if (typeof value === 'number') return value;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? String(value).trim() : parsed;
  }
  // Dates can't be sent to the dashboard (the call fails), so a time that
  // Sheets turned into a date is sent as text.
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'm:ss');
  }
  if (prop === 'team' || prop === 'result' || prop === 'situation') {
    return String(value).trim();
  }
  return value;
}

// ---------------------------------------------------------------------------
// One-time conversion: shot log -> Events tab
// ---------------------------------------------------------------------------

// Copies every row of the old shot log into a new Events tab, with
// Event = Shot and Team = Us. The old tab is not changed. Refuses to run if
// the Events tab already has data, so it can't make duplicates.
function convertShotLogToEvents() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const source = ss.getSheetByName(LEGACY_SHOT_SHEET);
  if (!source) {
    ui.alert(`Could not find the shot log tab '${LEGACY_SHOT_SHEET}'. ` +
      'Set LEGACY_SHOT_SHEET at the top of Code.gs to your tab name.');
    return;
  }

  let target = ss.getSheetByName(EVENTS_SHEET);
  if (target && target.getLastRow() > 1) {
    ui.alert(`The '${EVENTS_SHEET}' tab already has data, so nothing was copied. ` +
      'Delete or rename that tab first if you want to convert again.');
    return;
  }

  const values = source.getDataRange().getValues();
  const headers = values[0].map(h => String(h).trim());
  const col = name => headers.indexOf(name);
  for (const name of ['Game', 'Quarter', 'Player #', 'x', 'y', 'E']) {
    if (col(name) === -1) {
      ui.alert(`Required column '${name}' not found in '${LEGACY_SHOT_SHEET}'.`);
      return;
    }
  }
  const pick = (row, name) => (col(name) === -1 ? '' : row[col(name)]);

  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(cell => cell === '' || cell === null)) continue;
    rows.push([
      pick(row, 'Game'),
      pick(row, 'Quarter'),
      pick(row, 'est time in game'),
      'Us',
      pick(row, 'Player #'),
      'Shot',
      pick(row, 'E'),
      pick(row, 'x'),
      pick(row, 'y'),
      pick(row, 'Hand/angles'),
      pick(row, 'Situation'),
      '',
      ''
    ]);
  }

  if (!target) target = ss.insertSheet(EVENTS_SHEET);
  target.getRange(1, 1, 1, EVENT_COLUMNS.length).setValues([EVENT_COLUMNS]);
  if (rows.length) {
    target.getRange(2, 1, rows.length, EVENT_COLUMNS.length).setValues(rows);
  }
  setUpEventsSheet();

  ui.alert(`Copied ${rows.length} shots into the '${EVENTS_SHEET}' tab. ` +
    `'${LEGACY_SHOT_SHEET}' was not changed. The dashboard now reads '${EVENTS_SHEET}'.`);
}

// Formats the Events tab: bold, frozen header row, and dropdowns for Team,
// Event and Result. Safe to run again at any time.
function setUpEventsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(EVENTS_SHEET) || ss.insertSheet(EVENTS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, EVENT_COLUMNS.length).setValues([EVENT_COLUMNS]);
  }
  sheet.getRange(1, 1, 1, EVENT_COLUMNS.length).setFontWeight('bold');
  sheet.setFrozenRows(1);

  const rows = Math.max(sheet.getMaxRows() - 1, 1);
  const colOf = name => EVENT_COLUMNS.indexOf(name) + 1;
  const dropdown = (list, help, strict) => SpreadsheetApp.newDataValidation()
    .requireValueInList(list, true)
    .setAllowInvalid(!strict)
    .setHelpText(help)
    .build();

  sheet.getRange(2, colOf('Team'), rows, 1)
    .setDataValidation(dropdown(TEAMS, 'Us or Opp', true));
  sheet.getRange(2, colOf('Event'), rows, 1)
    .setDataValidation(dropdown(EVENT_TYPES, EVENT_TYPES.join(', '), true));
  // Result codes depend on the event, so this one only warns.
  // Result codes depend on the event (and penalties use their name), so
  // this one only warns.
  sheet.getRange(2, colOf('Result'), rows, 1)
    .setDataValidation(dropdown(['G', 'S', 'W', 'P', 'L'],
      'Shot: G, S, W or P. Faceoff: W or L. Penalty: the penalty name. Other events: leave blank.', false));
}

// ---------------------------------------------------------------------------
// Possession report
// ---------------------------------------------------------------------------

// Which side a possession event helped: 'won' (good for us), 'lost', or null.
// Team is whoever made the play, so an Opp turnover is a ball we won.
// Faceoff Result is from that player's side: an Opp faceoff W is a loss for us.
// The dashboard uses the same rules.
function possessionSide(e) {
  const opp = e.team === 'Opp';
  switch (e.type) {
    case 'Ground Ball':
    case 'Caused Turnover':
      return opp ? 'lost' : 'won';
    case 'Turnover':
      return opp ? 'won' : 'lost';
    case 'Faceoff': {
      const r = String(e.result).toUpperCase();
      if (r !== 'W' && r !== 'L') return null;
      return (r === 'W') !== opp ? 'won' : 'lost';
    }
  }
  return null;
}

function emptyPossessionCounts() {
  return { gb: 0, ct: 0, to: 0, foW: 0, foL: 0 };
}

// Adds one event to a counts object, from the point of view of whoever made
// the play (so for an Opp row, foW is a faceoff the opponent won).
function addPossessionEvent(counts, e) {
  switch (e.type) {
    case 'Ground Ball': counts.gb++; break;
    case 'Caused Turnover': counts.ct++; break;
    case 'Turnover': counts.to++; break;
    case 'Faceoff': {
      const r = String(e.result).toUpperCase();
      if (r === 'W') counts.foW++;
      else if (r === 'L') counts.foL++;
      break;
    }
  }
}

// Player +/-: ground balls + caused turnovers + faceoff wins,
// minus turnovers and faceoff losses.
function playerPlusMinus(c) {
  return c.gb + c.ct + c.foW - c.to - c.foL;
}

function pct(won, total) {
  return total ? Math.round(won / total * 1000) / 10 : '';
}

// Writes per-player and per-game possession counts to the Possession Report
// tab, so they can be read, sorted or charted in Sheets.
function buildPossessionReport() {
  const ui = SpreadsheetApp.getUi();
  const events = getEventData();
  if (events.error) {
    ui.alert(events.error);
    return;
  }
  const types = ['Ground Ball', 'Turnover', 'Caused Turnover', 'Faceoff'];
  const plays = events.filter(e => types.includes(e.type));
  if (!plays.length) {
    ui.alert(`No ground balls, turnovers, caused turnovers or faceoffs found in '${EVENTS_SHEET}'.`);
    return;
  }

  // By player (our team).
  const players = {};
  const opp = emptyPossessionCounts();
  plays.forEach(e => {
    if (e.team === 'Opp') {
      addPossessionEvent(opp, e);
      return;
    }
    const key = String(e.player);
    if (!players[key]) players[key] = { counts: emptyPossessionCounts(), games: new Set() };
    addPossessionEvent(players[key].counts, e);
    players[key].games.add(e.game);
  });
  const team = emptyPossessionCounts();
  Object.values(players).forEach(p => {
    for (const k in team) team[k] += p.counts[k];
  });

  const playerHeader = ['Player #', 'Games', 'Ground Balls', 'Caused TOs', 'Turnovers',
    'FO Won', 'FO Lost', 'FO %', '+/-'];
  const playerRow = (label, games, c) => [label, games, c.gb, c.ct, c.to, c.foW, c.foL,
    pct(c.foW, c.foW + c.foL), playerPlusMinus(c)];
  const playerRows = Object.keys(players)
    .map(k => playerRow(isNaN(Number(k)) ? k : Number(k), players[k].games.size, players[k].counts))
    .sort((a, b) => b[8] - a[8] || String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true }));
  const allGames = new Set(plays.map(e => e.game));
  playerRows.push(playerRow('Team total', allGames.size, team));
  playerRows.push(playerRow('Opponents', allGames.size, opp));

  // By game, from our side.
  const games = {};
  plays.forEach(e => {
    if (!games[e.game]) {
      games[e.game] = { us: emptyPossessionCounts(), opp: emptyPossessionCounts() };
    }
    const g = games[e.game];
    addPossessionEvent(e.team === 'Opp' ? g.opp : g.us, e);
  });
  const gameHeader = ['Game', 'GB Us', 'GB Opp', 'TO Us', 'TO Opp', 'CT Us', 'CT Opp',
    'FO Won', 'FO Lost', 'FO %', 'Possession margin'];
  const gameRows = Object.keys(games).sort().map(id => {
    const g = games[id];
    const foW = g.us.foW + g.opp.foL;
    const foL = g.us.foL + g.opp.foW;
    // Caused turnovers are left out of the margin: each one is already
    // counted as the other team's turnover.
    const margin = (g.us.gb - g.opp.gb) + (g.opp.to - g.us.to) + (foW - foL);
    return [id, g.us.gb, g.opp.gb, g.us.to, g.opp.to, g.us.ct, g.opp.ct,
      foW, foL, pct(foW, foW + foL), margin];
  });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(POSSESSION_REPORT_SHEET) || ss.insertSheet(POSSESSION_REPORT_SHEET);
  sheet.clear();

  let row = 1;
  sheet.getRange(row, 1).setValue('Possession by player (our team)').setFontWeight('bold').setFontSize(12);
  row++;
  sheet.getRange(row, 1, 1, playerHeader.length).setValues([playerHeader]).setFontWeight('bold');
  sheet.getRange(row + 1, 1, playerRows.length, playerHeader.length).setValues(playerRows);
  sheet.getRange(row + playerRows.length - 1, 1, 2, playerHeader.length).setFontStyle('italic');
  row += playerRows.length + 2;

  sheet.getRange(row, 1).setValue('Possession by game (from our side)').setFontWeight('bold').setFontSize(12);
  row++;
  sheet.getRange(row, 1, 1, gameHeader.length).setValues([gameHeader]).setFontWeight('bold');
  if (gameRows.length) {
    sheet.getRange(row + 1, 1, gameRows.length, gameHeader.length).setValues(gameRows);
  }
  row += gameRows.length + 2;

  sheet.getRange(row, 1).setValue(
    '+/- = ground balls + caused turnovers + faceoff wins - turnovers - faceoff losses. ' +
    'Possession margin = (our GB - their GB) + (their TO - our TO) + (FO won - FO lost). ' +
    `Rebuilt from '${EVENTS_SHEET}' on ` + new Date().toLocaleString() + '.'
  ).setFontStyle('italic');
  sheet.autoResizeColumns(1, gameHeader.length);
  ss.setActiveSheet(sheet);
}

// ---------------------------------------------------------------------------
// Entry panel (Entry.html)
// ---------------------------------------------------------------------------

// What the entry panel needs to fill its pickers: the games (from the
// Schedule tab and the Events tab), our player numbers and names (Roster tab
// first, then anyone else seen on the Events tab, most used first), opponent
// numbers for each game (their roster, plus numbers seen in that game), and
// the situations used so far. Works with empty or missing tabs.
function getEntrySetup() {
  const result = { games: [], gameInfo: {}, usPlayers: [], names: { Us: {} }, oppPlayers: {},
    situations: [], eventsSheet: EVENTS_SHEET, today: todayString() };
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const roster = readTable(ROSTER_SHEET, ROSTER_COLUMNS);
  const schedule = readTable(SCHEDULE_SHEET, SCHEDULE_COLUMNS);
  const rosterBy = {};
  roster.forEach(p => {
    const team = String(p['Team']).trim() === 'Us' ? 'Us' : String(p['Team']).trim().toUpperCase();
    const num = String(p['Player #']).trim();
    if (!team || !num) return;
    (rosterBy[team] = rosterBy[team] || []).push(num);
    if (p['Name']) (result.names[team] = result.names[team] || {})[num] = String(p['Name']);
  });
  const byNumber = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  Object.values(rosterBy).forEach(list => list.sort(byNumber));

  const games = {};
  schedule.forEach(g => {
    if (!g['Game']) return;
    games[g['Game']] = true;
    result.gameInfo[g['Game']] = { date: g['Date'], opponent: g['Opponent'], code: g['Code'],
      homeAway: g['Home/Away'] };
  });

  const events = ss.getSheetByName(EVENTS_SHEET) && ss.getSheetByName(EVENTS_SHEET).getLastRow() > 1
    ? getEventData() : [];
  if (events.error) result.error = events.error;
  const us = {};
  const seenOpp = {};
  const situations = {};
  (events.error ? [] : events).forEach(e => {
    const game = String(e.game || '').trim();
    if (game) games[game] = true;
    const player = e.player === '' || e.player === null || e.player === undefined ? '' : String(e.player);
    if (player) {
      if (e.team === 'Opp') (seenOpp[game] = seenOpp[game] || []).push(player);
      else us[player] = (us[player] || 0) + 1;
    }
    if (e.situation) situations[e.situation] = true;
  });

  result.games = Object.keys(games).sort().reverse();
  const usRoster = rosterBy.Us || [];
  result.usPlayers = usRoster.concat(Object.keys(us)
    .filter(p => !usRoster.includes(p))
    .sort((a, b) => us[b] - us[a] || byNumber(a, b)));
  result.games.forEach(game => {
    const code = opponentCode(game, result.gameInfo[game]);
    const list = (rosterBy[code] || []).slice();
    (seenOpp[game] || []).forEach(p => { if (!list.includes(p)) list.push(p); });
    if (list.length) result.oppPlayers[game] = list.sort(byNumber);
    result.gameInfo[game] = Object.assign({ code: code }, result.gameInfo[game] || {});
  });
  result.situations = Object.keys(situations).sort();
  return result;
}

// The opponent code of a game: from the schedule if it's there, otherwise
// the part of the game ID after the dash.
function opponentCode(game, info) {
  if (info && info.code) return String(info.code).trim().toUpperCase();
  const dash = String(game).indexOf('-');
  return dash === -1 ? '' : String(game).slice(dash + 1).trim().toUpperCase();
}

function todayString() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

// Appends events from the entry panel to the Events tab. Each entry is
// { uid, game, quarter, time, team, player, type, result, x, y, hand_angle,
//   situation, notes }. uid is made by the panel; if the same uid arrives
// twice (a retry after a dropped connection), it isn't written again.
// Returns [{ uid, row }] with the sheet row of each entry.
function addEvents(entries) {
  if (!Array.isArray(entries) || !entries.length) return [];
  const lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(EVENTS_SHEET);
    if (!sheet || sheet.getLastRow() === 0) {
      setUpEventsSheet();
      sheet = ss.getSheetByName(EVENTS_SHEET);
    }
    let lastCol = sheet.getLastColumn();
    let headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
    // Sheets made before penalties existed have no Penalty Time column; add
    // it at the end the first time a penalty is logged.
    if (!headers.includes('Penalty Time') && entries.some(e => e.penalty_time)) {
      sheet.getRange(1, lastCol + 1).setValue('Penalty Time').setFontWeight('bold');
      lastCol++;
      headers = headers.concat('Penalty Time');
    }
    // Property on the entry -> column index on the sheet.
    const columnOf = {};
    headers.forEach((h, i) => {
      const prop = HEADER_MAP[h];
      if (prop && columnOf[prop] === undefined) columnOf[prop] = i;
    });
    for (const prop of ['game', 'quarter', 'team', 'player', 'type', 'result', 'x', 'y']) {
      if (columnOf[prop] === undefined) {
        throw new Error(`The '${EVENTS_SHEET}' tab is missing a required column (${prop}). Check its header row.`);
      }
    }

    const cache = CacheService.getDocumentCache();
    const saved = [];
    const rows = [];
    entries.forEach(entry => {
      const seen = entry.uid ? cache.get('entry:' + entry.uid) : null;
      if (seen) {
        saved.push({ uid: entry.uid, row: Number(seen), duplicate: true });
        return;
      }
      const clean = cleanEntry(entry);
      const row = new Array(lastCol).fill('');
      Object.keys(columnOf).forEach(prop => {
        if (clean[prop] !== undefined) row[columnOf[prop]] = clean[prop];
      });
      rows.push({ uid: entry.uid, row: row });
    });

    if (rows.length) {
      const start = sheet.getLastRow() + 1;
      sheet.getRange(start, 1, rows.length, lastCol).setValues(rows.map(r => r.row));
      rows.forEach((r, i) => {
        if (r.uid) cache.put('entry:' + r.uid, String(start + i), 21600);
        saved.push({ uid: r.uid, row: start + i });
      });
    }
    return saved;
  } finally {
    lock.releaseLock();
  }
}

// Checks and tidies one entry from the panel. Throws with a readable message
// if something required is missing.
function cleanEntry(entry) {
  const text = v => (v === null || v === undefined ? '' : String(v).trim());
  const num = v => {
    const t = text(v);
    if (t === '') return '';
    const n = Number(t);
    return isNaN(n) ? t : n;
  };
  const type = EVENT_ALIASES[text(entry.type).toLowerCase()] || text(entry.type);
  if (!EVENT_TYPES.includes(type)) throw new Error(`Unknown event '${entry.type}'.`);
  const team = text(entry.team) === 'Opp' ? 'Opp' : 'Us';
  if (!text(entry.game)) throw new Error('Pick a game first.');
  if (!text(entry.quarter)) throw new Error('Pick a quarter first.');
  // A penalty can be on the team or bench (too many players, a coach's
  // conduct foul), so only other events need a player.
  if (!text(entry.player) && type !== 'Penalty') throw new Error('Pick a player number.');

  let result = text(entry.result).toUpperCase();
  if (type === 'Shot' && !['G', 'S', 'W', 'P'].includes(result)) {
    throw new Error('Pick a shot result (G, S, W or P).');
  }
  if (type === 'Faceoff' && !['W', 'L'].includes(result)) {
    throw new Error('Pick a faceoff result (W or L).');
  }
  // A penalty's Result is the penalty name, as picked in the panel.
  if (type === 'Penalty') {
    result = text(entry.result);
    if (!result) throw new Error('Pick which penalty.');
  } else if (type !== 'Shot' && type !== 'Faceoff') {
    result = '';
  }

  // Time is kept as typed (5.31). A number is written as a number so Sheets
  // doesn't read 5:31 style text as a clock time.
  let time = text(entry.time);
  if (time !== '' && !isNaN(Number(time))) time = Number(time);
  else if (time !== '') time = "'" + time;

  return {
    game: text(entry.game),
    quarter: num(entry.quarter),
    time: time,
    team: team,
    player: num(entry.player),
    type: type,
    result: result,
    x: num(entry.x),
    y: num(entry.y),
    hand_angle: type === 'Shot' ? text(entry.hand_angle).toUpperCase() : '',
    situation: text(entry.situation),
    notes: text(entry.notes),
    // Penalties only: time served, like 1:00, 3:00 NR or Poss. Written as
    // text so Sheets doesn't turn 1:00 into a clock time.
    penalty_time: type === 'Penalty' && text(entry.penalty_time) ? "'" + text(entry.penalty_time) : ''
  };
}

// Deletes rows the entry panel just wrote (its Undo button). Each item is
// { row, game, player, type } as returned when it was saved; a row is only
// deleted if it still holds that event, so a sorted or edited sheet is safe.
// Returns the rows actually deleted.
function undoEvents(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(EVENTS_SHEET);
    if (!sheet) return [];
    const lastCol = sheet.getLastColumn();
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
    const col = prop => headers.findIndex(h => HEADER_MAP[h] === prop);
    const deleted = [];
    // Bottom row first so the row numbers above stay right.
    items.slice().sort((a, b) => b.row - a.row).forEach(item => {
      if (!item.row || item.row < 2 || item.row > sheet.getLastRow()) return;
      const values = sheet.getRange(item.row, 1, 1, lastCol).getValues()[0];
      const same = String(values[col('game')]).trim() === String(item.game).trim() &&
        String(values[col('player')]).trim() === String(item.player).trim() &&
        (EVENT_ALIASES[String(values[col('type')]).trim().toLowerCase()] || String(values[col('type')]).trim()) === item.type;
      if (same) {
        sheet.deleteRow(item.row);
        deleted.push(item.row);
      }
    });
    return deleted;
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Rosters and schedule (Setup.html)
// ---------------------------------------------------------------------------

// Reads a tab as a list of objects keyed by the given column names. A
// missing tab or column gives an empty list or blank values. Dates are
// returned as text (yyyy-MM-dd, or h:mm AM for a time of day).
function readTable(sheetName, columns) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(h => String(h).trim());
  const tz = Session.getScriptTimeZone();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(c => c === '' || c === null)) continue;
    const item = {};
    columns.forEach(name => {
      const j = headers.indexOf(name);
      let v = j === -1 ? '' : row[j];
      if (v instanceof Date) {
        // Sheets stores a time of day as a date in 1899.
        v = v.getFullYear() < 1901
          ? Utilities.formatDate(v, tz, 'h:mm a')
          : Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      }
      item[name] = v === null || v === undefined ? '' : (typeof v === 'number' ? v : String(v).trim());
    });
    rows.push(item);
  }
  return rows;
}

// Replaces everything under the header row of a tab with rows (lists of
// values in column order). Makes the tab, with a bold frozen header, if it
// doesn't exist.
function writeTable(sheetName, columns, rows) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  sheet.getRange(1, 1, 1, columns.length).setValues([columns]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  const last = sheet.getLastRow();
  if (last > 1) sheet.getRange(2, 1, last - 1, Math.max(columns.length, sheet.getLastColumn())).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, columns.length).setValues(rows);
}

// Everything the roster and schedule page shows.
function getSetupData() {
  const roster = readTable(ROSTER_SHEET, ROSTER_COLUMNS).map(p => ({
    team: String(p['Team']).trim() === 'Us' ? 'Us' : String(p['Team']).trim().toUpperCase(),
    number: String(p['Player #']), name: String(p['Name']), position: String(p['Position']),
    grad: String(p['Grad Year']), notes: String(p['Notes'])
  }));
  const schedule = readTable(SCHEDULE_SHEET, SCHEDULE_COLUMNS).map(g => ({
    game: String(g['Game']), date: String(g['Date']), opponent: String(g['Opponent']),
    code: String(g['Code']).toUpperCase(), homeAway: String(g['Home/Away']),
    location: String(g['Location']), start: String(g['Start']), notes: String(g['Notes'])
  }));
  // Games that already have events: their date and code can't change, or
  // the events would point at a game that no longer exists.
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const events = ss.getSheetByName(EVENTS_SHEET) && ss.getSheetByName(EVENTS_SHEET).getLastRow() > 1
    ? getEventData() : [];
  const logged = {};
  if (!events.error) events.forEach(e => { if (e.game) logged[String(e.game).trim()] = (logged[String(e.game).trim()] || 0) + 1; });
  return { roster: roster, schedule: schedule, logged: logged };
}

// Replaces one team's roster ('Us' or an opponent code) and leaves the other
// teams' rows as they are. players: [{ number, name, position, grad, notes }].
function saveRoster(team, players) {
  team = String(team || '').trim();
  team = team === 'Us' ? 'Us' : team.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!team) throw new Error('Pick a team first.');
  const seen = {};
  const rows = (players || []).filter(p => String(p.number || '').trim() !== '').map(p => {
    const num = String(p.number).trim();
    if (seen[num]) throw new Error(`#${num} is on the list twice.`);
    seen[num] = true;
    return [team, isNaN(Number(num)) ? num : Number(num), String(p.name || '').trim(),
      String(p.position || '').trim(), String(p.grad || '').trim(), String(p.notes || '').trim()];
  });
  const lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try {
    const others = readTable(ROSTER_SHEET, ROSTER_COLUMNS)
      .filter(p => {
        const t = String(p['Team']).trim();
        return (t === 'Us' ? 'Us' : t.toUpperCase()) !== team;
      })
      .map(p => ROSTER_COLUMNS.map(c => p[c]));
    const all = others.concat(rows).sort((a, b) =>
      (a[0] === 'Us' ? '' : String(a[0])).localeCompare(b[0] === 'Us' ? '' : String(b[0])) ||
      String(a[1]).localeCompare(String(b[1]), undefined, { numeric: true }));
    writeTable(ROSTER_SHEET, ROSTER_COLUMNS, all);
  } finally {
    lock.releaseLock();
  }
  return getSetupData();
}

// Replaces the whole schedule. games: [{ date (yyyy-MM-dd), opponent, code,
// homeAway, location, start, notes }]. The game ID is built from date and code.
function saveSchedule(games) {
  const ids = {};
  const rows = (games || []).map(g => {
    const date = String(g.date || '').trim();
    const code = String(g.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Each game needs a date.');
    if (!code) throw new Error(`The game on ${date} needs an opponent code.`);
    const id = date.replace(/-/g, '') + '-' + code;
    if (ids[id]) throw new Error(`${id} is on the schedule twice.`);
    ids[id] = true;
    // Text values start with ' so Sheets keeps them as typed.
    return [id, date, String(g.opponent || '').trim(), code, String(g.homeAway || '').trim(),
      String(g.location || '').trim(), g.start ? "'" + String(g.start).trim() : '',
      String(g.notes || '').trim()];
  }).sort((a, b) => a[1].localeCompare(b[1]));
  const lock = LockService.getDocumentLock();
  lock.waitLock(20000);
  try {
    writeTable(SCHEDULE_SHEET, SCHEDULE_COLUMNS, rows);
  } finally {
    lock.releaseLock();
  }
  return getSetupData();
}
