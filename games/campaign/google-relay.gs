/* Campaign Table: your Google link.
   Paste this into a new Google Apps Script project in YOUR personal Google account and deploy it as a web app
   (Execute as: Me, Who has access: Anyone). Campaign Table then reaches your Google Docs, Slides and Drive
   through it from any device signed in to your Campaign Table account, with no Google sign-in on that device.
   It is free: Apps Script runs on Google's servers at no cost, with no billing account.

   Only someone holding the key below can use it, and only for Google Drive, Docs and Slides calls.
   Campaign Table made the key when you copied this script and keeps it with your Campaign Table account.
   To shut it off: Deploy, Manage deployments, Archive. */

const KEY = '__CAMPAIGN_TABLE_KEY__';

// The only Google addresses this script will call for Campaign Table.
const ALLOW = /^https:\/\/(www\.googleapis\.com\/(drive\/v3\/|upload\/drive\/v3\/|oauth2\/v3\/userinfo)|docs\.googleapis\.com\/v1\/documents\/|slides\.googleapis\.com\/v1\/presentations\/)/;

function doGet() {
  return out({ ok: true, app: 'Campaign Table Google link', running: true });
}

function doPost(e) {
  try {
    const q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!q || typeof q.key !== 'string' || q.key !== KEY || KEY.indexOf('__') === 0) return out({ ok: false, status: 403, error: 'wrong key' });
    if (q.op === 'who') return out({ ok: true, status: 200, email: Session.getEffectiveUser().getEmail() });
    if (q.op !== 'api') return out({ ok: false, status: 400, error: 'unknown request' });
    const url = String(q.url || '');
    if (!ALLOW.test(url)) return out({ ok: false, status: 400, error: 'that address is not allowed' });
    const o = {
      method: String(q.method || 'GET').toLowerCase(),
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true,
      followRedirects: true
    };
    if (q.json !== undefined) { o.contentType = 'application/json'; o.payload = JSON.stringify(q.json); }
    else if (typeof q.b64 === 'string') { o.contentType = String(q.type || 'application/octet-stream'); o.payload = Utilities.base64Decode(q.b64); }
    const r = UrlFetchApp.fetch(url, o), st = r.getResponseCode(), h = r.getHeaders() || {};
    const body = q.raw && st < 300 ? { b64: Utilities.base64Encode(r.getContent()) } : { text: r.getContentText() };
    return out(Object.assign({ ok: st < 300, status: st, type: String(h['Content-Type'] || h['content-type'] || '') }, body));
  } catch (err) {
    return out({ ok: false, status: 500, error: String((err && err.message) || err) });
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Names Google Drive, with a call that writes, so Google asks for full Drive access (see, edit and create files)
// when you deploy. Reading alone would only get read access, and syncing could not write. Nothing here runs on its own.
function authorize() {
  DriveApp.getRootFolder();
  if (KEY === '') DriveApp.createFile('Campaign Table', '');
}
