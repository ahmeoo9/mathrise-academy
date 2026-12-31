/**
 * MathRise Academy: registration backend for Google Apps Script.
 * Setup: see README.md, section 2.
 */

// Leave empty if this script was created from inside your Sheet (Extensions > Apps Script).
// Otherwise paste the ID from the Sheet's address: /spreadsheets/d/THIS_PART/edit
var SPREADSHEET_ID = '';
var SHEET_NAME = 'Registrations';

var HEADERS = ['Timestamp', 'Reference', 'Student name', 'Class', 'School / College',
  'Parent / Guardian', 'WhatsApp', 'Email', 'Program', 'Interest', 'Demo requested',
  'Preferred timing', 'Learning goals', 'Consent'];

var CLASSES = ['SSC Class 10', 'Intermediate 1st Year', 'Intermediate 2nd Year'];
var PROGRAMS = ['SSC Excellence', 'SSC Concept Builder', 'Intermediate Achievers',
  'Intermediate Concept Mastery', 'Not sure — help me choose'];
var INTERESTS = ['Book a free demo', 'Enroll in a program'];
var TIMINGS = ['Morning', 'Afternoon', 'Evening', 'Flexible'];

/** Health check: open the /exec address in a browser. */
function doGet() {
  try {
    getSheet_();
    return reply_({ ok: true, service: 'MathRise registration', sheet: 'connected' });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'The spreadsheet is not connected.' });
  }
}

function doPost(e) {
  var data;
  try {
    var body = e && e.postData && e.postData.contents;
    if (!body || body.length > 10000) return reply_({ ok: false, error: 'Invalid request.' });
    data = JSON.parse(body);
  } catch (err) {
    return reply_({ ok: false, error: 'Invalid request.' });
  }

  var problem = validate_(data);
  if (problem) return reply_({ ok: false, error: problem });

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var sheet = getSheet_();
    if (!exists_(sheet, data.submissionId)) {
      sheet.appendRow([
        new Date(), data.submissionId, safe_(data.studentName), data.studentClass,
        safe_(data.school), safe_(data.parentName), safe_(data.whatsapp), safe_(data.email),
        data.program, data.interest, data.interest === 'Book a free demo' ? 'Yes' : 'No',
        data.timing, safe_(data.goals), 'Yes'
      ]);
      SpreadsheetApp.flush();
    }
    return reply_({ ok: true, id: data.submissionId });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'We could not save your registration. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

function validate_(d) {
  if (!d || typeof d !== 'object') return 'Invalid request.';
  if (d.website) return 'Invalid request.'; // hidden field that only bots fill in
  var limits = { studentName: 80, school: 120, parentName: 80, whatsapp: 16, email: 120, goals: 600 };
  for (var key in limits) {
    if (typeof d[key] !== 'string' || d[key].length > limits[key]) return 'Please check the details entered.';
  }
  if (!/^MR-[A-Z0-9]+-[A-Z0-9]+$/.test(d.submissionId) || d.submissionId.length > 40) return 'Invalid request.';
  if (d.studentName.trim().length < 2) return 'Student name is required.';
  if (d.parentName.trim().length < 2) return 'Parent or guardian name is required.';
  if (!/^\+[1-9]\d{7,14}$/.test(d.whatsapp)) return 'A valid WhatsApp number is required.';
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return 'The email address is not valid.';
  if (CLASSES.indexOf(d.studentClass) < 0) return 'Please choose the class.';
  if (PROGRAMS.indexOf(d.program) < 0) return 'Please choose a program.';
  var isSsc = d.studentClass === CLASSES[0];
  if ((/^SSC/.test(d.program) && !isSsc) || (/^Intermediate/.test(d.program) && isSsc)) {
    return 'The program does not match the class.';
  }
  if (INTERESTS.indexOf(d.interest) < 0) return 'Please choose demo or enrollment.';
  if (TIMINGS.indexOf(d.timing) < 0) return 'Please choose a batch timing.';
  if (d.consent !== true) return 'Consent is required.';
  return '';
}

function getSheet_() {
  var book = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('No spreadsheet. Set SPREADSHEET_ID.');
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function exists_(sheet, id) {
  var rows = sheet.getLastRow() - 1;
  if (rows < 1) return false;
  return sheet.getRange(2, 2, rows, 1).getValues().some(function (r) { return r[0] === id; });
}

/** Stops typed text from being run as a spreadsheet formula. */
function safe_(value) {
  var text = String(value || '').trim();
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
