/* Campaign Table and Google: Google sign-in and the Drive, Docs and Slides calls, straight from the browser.
   No server and no Claude in between. The app only asks for "drive.file": the files it made itself and the ones
   the user picks in Google's file picker. Google treats that as a non-sensitive permission, so there is no
   "unverified app" screen, and the app never sees the rest of the user's Drive.

   CTGoogle.configured()         -> true once CLIENT_ID below is filled in
   CTGoogle.supported()          -> false inside an Android app's web view, where Google blocks its sign-in page
   CTGoogle.load()               -> Promise: loads Google's sign-in script (call early, so a tap can open the sign-in at once)
   CTGoogle.connect(pick)        -> Promise<token>: opens Google's sign-in; call it from a tap. pick (or a first sign-in) shows the account chooser
   CTGoogle.token()              -> the current access token, or '' when it has run out (no window opens)
   CTGoogle.wasConnected()       -> true when this device has signed in to Google for the app before
   CTGoogle.email()              -> the Google account, once known
   CTGoogle.renewOnTap(on)       -> while on, the next tap quietly gets a fresh token (Google's tokens last an hour)
   CTGoogle.disconnect()         -> signs out of Google for the app and forgets the token
   CTGoogle.api(method, url, {body, json, type, raw, query}) -> Promise: one call to a Google API with the token
   CTGoogle.pick({kind, fileId}) -> Promise<{id, name, url}|null>: Google's file picker; picking a file gives the app access to it
   CTGoogle.onChange(fn)         -> calls fn() after every sign-in change
   CTGoogle.relay() / setRelay({url, key}) / relayOn() / relayWho()
                                 -> "your Google link": an Apps Script web app in the user's own Google account
                                    (google-relay.gs). While it is set, every call goes through it and no device
                                    ever opens Google's sign-in, so a school Chromebook or Press Play works too.

   Errors are thrown as {code, status, message}: code is 'setup' (not set up yet), 'unsupported', 'auth' (needs a
   sign-in), 'off' (an API is not turned on in Google Cloud), 'gone' (no such file, or no access), 'busy'
   (Google asked to slow down, or a server error) or 'http'. */
(function(){
  'use strict';
  // The one thing to fill in: the OAuth client ID from Google Cloud console, APIs & Services, Credentials
  // (type "Web application"). It is not a secret; every web app that uses Google sign-in ships its client ID.
  var CLIENT_ID = '628439936361-46upob4po5umar3jg6c2bodoqcl1iggo.apps.googleusercontent.com';
  // The file picker also needs a browser API key and the Cloud project number. Campaign Table's Firebase
  // project is the same Google Cloud project, so it reuses the Firebase web key and project number from lib/cloud.js.
  // Fill these in only to use a different key or project.
  var API_KEY = '';
  var APP_ID = '';

  var SCOPE = 'https://www.googleapis.com/auth/drive.file openid email';
  var STORE = 'ct_google';
  var tokenClient = null, gisP = null, pickP = null, pending = null, subs = [], renewOn = false, lastRenew = 0;
  var S = (function(){ try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch(e){ return {}; } })();
  function keep(){ try { localStorage.setItem(STORE, JSON.stringify(S)); } catch(e){} }
  // Your Google link: {url, key, email}. Campaign Table keeps it with your account, so every device signed in as you has it.
  var RSTORE = 'ct_google_link';
  var R = (function(){ try { return JSON.parse(localStorage.getItem(RSTORE) || 'null'); } catch(e){ return null; } })();
  function relayOn(){ return !!(R && R.url && R.key); }
  function setRelay(o, quiet){
    R = o && o.key ? { url: String(o.url || ''), key: String(o.key), email: String(o.email || '') } : null;
    try { if (R) localStorage.setItem(RSTORE, JSON.stringify(R)); else localStorage.removeItem(RSTORE); } catch(e){}
    changed();
  }
  function changed(){ subs.forEach(function(fn){ try { fn(); } catch(e){} }); }

  function cfg(){
    var c = (window.CTCloud && window.CTCloud.config) || {};
    return { clientId: CLIENT_ID, apiKey: API_KEY || c.apiKey || '', appId: APP_ID || c.messagingSenderId || '' };
  }
  function configured(){ return relayOn() || !!cfg().clientId; }
  // Google refuses its sign-in page inside embedded web views ("disallowed_useragent"), such as an Android app's.
  function supported(){
    if (relayOn()) return true;
    var ua = navigator.userAgent || '';
    return !(/; wv\)/.test(ua) || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()));
  }

  function script(src, ok){
    return new Promise(function(res, no){
      if (ok()) return res();
      var s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = function(){ ok() ? res() : no({ code: 'http', message: 'Google did not load.' }); };
      s.onerror = function(){ no({ code: 'busy', message: 'Could not reach Google. Check the connection.' }); };
      document.head.appendChild(s);
    });
  }
  function load(){
    if (!configured()) return Promise.reject({ code: 'setup' });
    if (!supported()) return Promise.reject({ code: 'unsupported' });
    return gisP || (gisP = script('https://accounts.google.com/gsi/client', function(){ return window.google && google.accounts && google.accounts.oauth2; }).then(function(){
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: cfg().clientId, scope: SCOPE,
        callback: function(r){ var p = pending; pending = null; if (!p) return;
          if (r && r.access_token && google.accounts.oauth2.hasGrantedAllScopes(r, 'https://www.googleapis.com/auth/drive.file')) {
            S.t = r.access_token; S.exp = Date.now() + (Number(r.expires_in) || 3600) * 1000; S.ok = 1; keep(); changed(); p.ok(S.t);
            if (!S.email) whoAmI();
          } else p.no({ code: 'auth', message: r && r.error ? String(r.error_description || r.error) : 'Google access was not allowed.' });
        },
        error_callback: function(e){ var p = pending; pending = null; if (p) p.no({ code: 'auth', message: e && e.type === 'popup_closed' ? 'The Google window was closed.' : e && e.type === 'popup_failed_to_open' ? 'The browser blocked the Google window. Allow pop-ups for this site.' : 'Google sign-in did not finish.' }); }
      });
    }, function(e){ gisP = null; throw e; }));
  }
  function whoAmI(){
    api('GET', 'https://www.googleapis.com/oauth2/v3/userinfo').then(function(u){ if (u && u.email) { S.email = u.email; keep(); changed(); } }, function(){});
  }
  // Opens Google's sign-in window. Browsers only allow that right after a tap, so call it from one.
  // Someone who has said yes before sees the window open and close by itself.
  // Google's account chooser shows the first time and whenever pick is set, so a device's signed-in
  // (often school) account is never picked for you: "Use another account" lets you type any Google account.
  function connect(pick){
    if (relayOn()) return Promise.resolve('relay');
    return load().then(function(){
      if (pending) pending.no({ code: 'auth', message: 'Replaced by a newer sign-in.' });
      return new Promise(function(ok, no){
        pending = { ok: ok, no: no };
        var choose = pick || !S.ok, o = { prompt: choose ? 'select_account consent' : '' }; if (!choose && S.email) o.login_hint = S.email;
        try { tokenClient.requestAccessToken(o); } catch(e){ pending = null; no({ code: 'auth', message: 'Google sign-in did not open.' }); }
      });
    });
  }
  function token(){ if (relayOn()) return 'relay'; return S.t && S.exp - Date.now() > 60000 ? S.t : ''; }
  // Google's tokens last an hour and only a tap may open the sign-in window, so the first tap after (or just
  // before) a token runs out gets a new one, as long as sync has something to do.
  function onTap(){
    if (!renewOn || relayOn() || !S.ok || !configured() || !supported() || !tokenClient || pending) return;
    if (S.t && S.exp - Date.now() > 5 * 60000) return;
    if (Date.now() - lastRenew < 60000) return;
    lastRenew = Date.now(); connect().catch(function(){});
  }
  document.addEventListener('click', onTap, true);
  function renewOnTap(on){ renewOn = !!on; if (on && S.ok && configured() && supported()) load().catch(function(){}); }
  function disconnect(){
    var t = S.t; S = {}; keep(); changed();
    try { if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t, function(){}); } catch(e){}
  }

  function fail(status, j, fallback){
    var e = (j && j.error) || {}, reason = ((e.errors && e.errors[0] && e.errors[0].reason) || (e.details && e.details[0] && e.details[0].reason) || e.status || '') + '';
    var msg = String(e.message || fallback || ('Google answered ' + status)).slice(0, 300);
    if (status === 401) return { code: 'auth', status: status, message: msg };
    if (status === 403 && /accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(reason + ' ' + msg)) return { code: 'off', status: status, message: msg };
    if (status === 403 && /rateLimit|userRateLimit|quota/i.test(reason)) return { code: 'busy', status: status, message: msg };
    if (status === 403 && /insufficient|PERMISSION_DENIED|appNotAuthorized|forbidden/i.test(reason + ' ' + msg)) return { code: 'gone', status: status, message: msg };
    if (status === 404) return { code: 'gone', status: status, message: msg };
    if (status === 429 || status >= 500) return { code: 'busy', status: status, message: msg };
    return { code: 'http', status: status, message: msg };
  }
  // One call to a Google API. opts.body: a Blob/string sent as is with opts.type; opts.json: an object sent as JSON;
  // opts.raw: give back the Response (for downloads); opts.query: an object added to the URL.
  function b64(blob){
    return (blob instanceof Blob ? blob : new Blob([blob])).arrayBuffer().then(function(ab){
      var u = new Uint8Array(ab), s = '', n = 0x8000;
      for (var i = 0; i < u.length; i += n) s += String.fromCharCode.apply(null, u.subarray(i, i + n));
      return btoa(s);
    });
  }
  function unb64(t){ var s = atob(t || ''), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  // One request to your Google link. Sent as plain text, which browsers send to another site without a preflight.
  function relayCall(q){
    if (!relayOn()) return Promise.reject({ code: 'setup' });
    return fetch(R.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: R.key }, q)), redirect: 'follow' })
      .then(function(r){ return r.text(); }, function(){ throw { code: 'busy', message: 'Could not reach your Google link. Check the connection.' }; })
      .then(function(t){
        var j; try { j = JSON.parse(t); } catch(e){ throw { code: 'relay', message: 'Your Google link answered with a Google page instead of data. Check it is deployed as a web app with "Who has access: Anyone".' }; }
        if (j && j.status === 403 && j.error === 'wrong key') throw { code: 'relay', message: 'Your Google link has a different key. Copy the script again and redeploy it.' };
        return j;
      });
  }
  function relayWho(){
    return relayCall({ op: 'who' }).then(function(j){
      if (!j || !j.ok) throw { code: 'relay', message: (j && j.error) || 'Your Google link did not answer.' };
      if (j.email && R && R.email !== j.email) { R.email = j.email; try { localStorage.setItem(RSTORE, JSON.stringify(R)); } catch(e){} changed(); }
      return j.email || '';
    });
  }
  function relayApi(method, url, opts){
    var body = opts.json !== undefined ? Promise.resolve({ json: opts.json }) : opts.body !== undefined ? b64(opts.body).then(function(t){ return { b64: t, type: opts.type || '' }; }) : Promise.resolve({});
    return body.then(function(b){ return relayCall(Object.assign({ op: 'api', method: method, url: url, raw: !!opts.raw }, b)); }).then(function(j){
      if (!j || typeof j.status !== 'number') throw { code: 'relay', message: 'Your Google link did not answer properly.' };
      if (!j.ok) { var e = null; try { e = JSON.parse(j.text || ''); } catch(x){} throw fail(j.status, e, j.error || j.text); }
      if (opts.raw) { var u = unb64(j.b64); return { ok: true, status: j.status, arrayBuffer: function(){ return Promise.resolve(u.buffer); }, text: function(){ return Promise.resolve(new TextDecoder().decode(u)); } }; }
      if (!j.text) return null; try { return JSON.parse(j.text); } catch(e){ return j.text; }
    });
  }
  function api(method, url, opts){
    opts = opts || {};
    if (!configured()) return Promise.reject({ code: 'setup' });
    if (relayOn()) {
      if (opts.query) { var rq = Object.keys(opts.query).filter(function(k){ return opts.query[k] != null; }).map(function(k){ return encodeURIComponent(k) + '=' + encodeURIComponent(opts.query[k]); }).join('&'); if (rq) url += (url.indexOf('?') < 0 ? '?' : '&') + rq; }
      return relayApi(method, url, opts);
    }
    var t = token(); if (!t) return Promise.reject({ code: 'auth', message: 'Needs a Google sign-in.' });
    if (opts.query) { var q = Object.keys(opts.query).filter(function(k){ return opts.query[k] != null; }).map(function(k){ return encodeURIComponent(k) + '=' + encodeURIComponent(opts.query[k]); }).join('&'); if (q) url += (url.indexOf('?') < 0 ? '?' : '&') + q; }
    var h = { Authorization: 'Bearer ' + t }, body;
    if (opts.json !== undefined) { h['Content-Type'] = 'application/json'; body = JSON.stringify(opts.json); }
    else if (opts.body !== undefined) { if (opts.type) h['Content-Type'] = opts.type; body = opts.body; }
    return fetch(url, { method: method, headers: h, body: body }).then(function(r){
      if (r.ok) { if (opts.raw) return r; if (r.status === 204) return null; return r.text().then(function(s){ try { return s ? JSON.parse(s) : null; } catch(e){ return s; } }); }
      if (r.status === 401) { S.t = ''; S.exp = 0; keep(); changed(); }
      return r.text().then(function(s){ var j = null; try { j = JSON.parse(s); } catch(e){} throw fail(r.status, j, s); });
    }, function(){ throw { code: 'busy', message: 'Could not reach Google. Check the connection.' }; });
  }

  // Google's file picker. Picking a file is what lets the app open a doc it did not make (drive.file).
  function loadPicker(){
    return pickP || (pickP = script('https://apis.google.com/js/api.js', function(){ return window.gapi && gapi.load; }).then(function(){
      return new Promise(function(ok, no){ gapi.load('picker', { callback: ok, onerror: function(){ no({ code: 'busy', message: 'The Google file picker did not load.' }); } }); });
    }, function(e){ pickP = null; throw e; }));
  }
  function pick(o){
    o = o || {};
    var c = cfg(), t = relayOn() ? '' : token();
    if (relayOn()) return Promise.reject({ code: 'nopick', message: 'Paste the link of the file instead.' });
    if (!t) return Promise.reject({ code: 'auth', message: 'Needs a Google sign-in.' });
    if (!c.apiKey) return Promise.reject({ code: 'setup', message: 'The file picker needs an API key.' });
    return loadPicker().then(function(){
      return new Promise(function(ok){
        var P = google.picker, mime = o.kind === 'deck' ? 'application/vnd.google-apps.presentation' : 'application/vnd.google-apps.document';
        var view = new P.DocsView(o.kind === 'deck' ? P.ViewId.PRESENTATIONS : P.ViewId.DOCUMENTS).setMimeTypes(mime).setOwnedByMe(false);
        if (o.fileId && view.setFileIds) view.setFileIds(o.fileId);
        var mine = new P.DocsView(o.kind === 'deck' ? P.ViewId.PRESENTATIONS : P.ViewId.DOCUMENTS).setMimeTypes(mime).setOwnedByMe(true);
        var b = new P.PickerBuilder().setOAuthToken(t).setDeveloperKey(c.apiKey).setOrigin(location.protocol + '//' + location.host)
          .setTitle(o.kind === 'deck' ? 'Choose a Google Slides presentation' : 'Choose a Google Doc')
          .setCallback(function(d){
            var a = d[P.Response.ACTION];
            if (a === P.Action.PICKED) { var f = d[P.Response.DOCUMENTS][0]; ok({ id: f[P.Document.ID], name: f[P.Document.NAME], url: f[P.Document.URL] }); }
            else if (a === P.Action.CANCEL) ok(null);
          });
        if (c.appId) b.setAppId(c.appId);
        if (o.fileId) b.addView(view); else { b.addView(mine); b.addView(view); }
        b.build().setVisible(true);
      });
    });
  }

  window.CTGoogle = {
    configured: configured, supported: supported, load: load, connect: connect, token: token,
    wasConnected: function(){ return relayOn() || !!S.ok; }, email: function(){ return relayOn() ? (R.email || '') : (S.email || ''); },
    relay: function(){ return R ? { url: R.url, key: R.key, email: R.email } : null; }, setRelay: setRelay, relayOn: relayOn, relayWho: relayWho,
    renewOnTap: renewOnTap, disconnect: disconnect, api: api, pick: pick,
    onChange: function(fn){ subs.push(fn); }
  };
})();
