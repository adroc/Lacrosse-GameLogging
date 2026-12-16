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
  'x', 'y', 'Hand/angles', 'Situation', 'Notes'
];
 
// Allowed values, used for the dropdowns on the Events tab.
const TEAMS = ['Us', 'Opp'];
const EVENT_TYPES = ['Shot', 'Ground Ball', 'Turnover', 'Caused Turnover', 'Faceoff'];
 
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
  'Notes': 'notes'
};
 
// ---------------------------------------------------------------------------
// Web app / dialog / menu
// ---------------------------------------------------------------------------
 
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Dashboard')
    .setTitle('Lacrosse Shot Analysis')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
 
function showDashboard() {
  const html = HtmlService.createHtmlOutputFromFile('Dashboard')
    .setWidth(1000)
    .setHeight(800)
    .setTitle('Lacrosse Shot Analysis Dashboard');
  SpreadsheetApp.getUi().showModalDialog(html, 'Lacrosse Shot Analysis Dashboard');
}
 
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('Lacrosse Analytics')
      .addItem('Show Shot Dashboard', 'showDashboard')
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
    return parseFloat(value) || 0;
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
  if (prop === 'type' || prop === 'team' || prop === 'result' || prop === 'situation') {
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
  sheet.getRange(2, colOf('Result'), rows, 1)
    .setDataValidation(dropdown(['G', 'S', 'W', 'P', 'L'],
      'Shot: G, S, W or P. Faceoff: W or L. Other events: leave blank.', false));
}
 
