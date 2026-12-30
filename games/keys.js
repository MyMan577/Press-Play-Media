/* The keyboard, everywhere: the app, its games and any page opened in it (each loads this file).
   Ring: Tab or the arrows put a ring round something that can be tapped, the arrows move it, Enter taps it (held down, it is a
   long press). Pointer: F2 gives a pointer the arrows move and Enter presses, drags with and holds, for what is drawn on a
   canvas or has to be dragged. A game that has keys of its own keeps them while a round is on. F1 lists the keys.
   What to do in which game is GAMES below. Nothing here runs until a key is pressed. */
(function () {
  'use strict';
  if (window.__ppKeys) return;
  var D = document, ID = 7707, game = (/\/games\/(\w+)\//.exec(location.pathname) || [])[1] || '', inApp = !!D.getElementById('pp-installed') || !!D.getElementById('pp-extras-boot');
  var up = null; try { if (parent !== window && parent.document) up = parent; } catch (e) { /* a page of another site around this one */ }

  // play: whose the arrows are while a round is on ('keys': the game's own, 'pointer': the pointer; without it the ring stays).
  // tap: a key of its own for something on the screen. on: a round is on (without it: a canvas is in the middle of the screen). esc: the game does something with Escape itself.
  var GAMES = {
    obby: { play: 'keys', esc: 1, help: [['← → or A D', 'Run'], ['↑, W or Space', 'Jump'], ['S', 'Hit'], ['Shift', 'Dash'], ['V', 'Grapple'], ['R', 'Start again (in Build: turn the block)'], ['E', 'Build or play'], ['Tab', 'The buttons on screen'], ['F2', 'Pointer, to build and to drag']] },
    cube: { play: 'keys', help: [['→, D or Space', 'Dash forward'], ['← or A', 'Dash back'], ['Q', 'Next weapon']] },
    blob: { play: 'keys', help: [['← →', 'Move'], ['↑ ↓', 'Aim'], ['Space', 'Hold and let go to fire'], ['Enter', 'Jump'], ['W', 'Weapons'], ['H', 'Hover'], ['B', 'Pass the baton']] },
    kitchen: { play: 'keys', esc: 1, help: [['Arrows or W A S D', 'Walk'], ['Space or E', 'Pick up, put down, hold to cook'], ['Q or Shift', 'Chef power'], ['W A S D and F', 'The second cook, with two on one keyboard']] },
    rhythm: { play: 'keys', tap: { escape: '#pauseBtn' }, help: [['Esc', 'Pause'], ['D F J K', 'The four lanes'], ['← ↓ ↑ →', 'The four lanes too']] },
    bastion: { play: 'pointer', esc: 1, help: [['1 2 3 4', 'Pick a card'], ['Arrows', 'Move the pointer'], ['Enter', 'Place it there'], ['Esc', 'Put the card back']] },
    nebula: { play: 'pointer', help: [['Arrows', 'Move the pointer'], ['Enter', 'Hold to touch, let go to release'], ['Tab', 'The buttons']] },
    toque: { play: 'pointer', help: [['Arrows', 'Move the pointer'], ['Enter', 'Tap'], ['Tab', 'The buttons on screen']] },
    campaign: { esc: 1 }, lastcard: { esc: 1 }, anteup: { help: [['F2', 'Pointer: hold Enter and move to drag a card to another place']] }, beats: { tap: { ' ': '#arena' }, help: [['Arrows, Enter', 'Pick a move'], ['Space', 'Tap on the beat while a move is playing']] },
    weaponball: { tap: { z: '#btnShootRed', x: '#btnAbilityRed', n: '#btnShootBlue', m: '#btnAbilityBlue' }, help: [['Z X', 'Red: shoot, ability (with Play mode on)'], ['N M', 'Blue: shoot, ability (with Play mode on)']] }
  };
  var cfg = GAMES[game] || (inApp || game ? {} : { play: 'keys' });

  // ---------- what can be tapped ----------
  var NATIVE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,iframe,[contenteditable=""],[contenteditable=true],[role=button],[role=tab],[role=switch],[role=menuitem],[role=menuitemradio],[role=option],[role=slider],[role=checkbox],[role=radio],[role=link],[tabindex]:not([tabindex="-1"]),[onclick],[data-ring]';
  var heard = new WeakSet(), add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (t) { if ((t === 'click' || t === 'pointerdown' || t === 'touchstart' || t === 'mousedown') && this instanceof Element) heard.add(this); return add.apply(this, arguments); };
  function scrolls(cs, el) { return (/auto|scroll/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2) || (/auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2); }
  var last = null, lastAt = 0;
  function all(fresh) {
    if (!fresh && last && performance.now() - lastAt < 120) return last;
    var W = innerWidth, H = innerHeight, out = [], set = new Set(), root = D.scrollingElement || D.documentElement;
    var full = D.fullscreenElement, start = full || D.body; if (!start) return [];
    (function walk(el, sc, ptr, dead) {
      for (var k = el.firstElementChild; k; k = k.nextElementSibling) {
        if (k.id === 'pp-keys-ring' || k.id === 'pp-keys-help' || /^(SCRIPT|STYLE|TEMPLATE|svg)$/.test(k.tagName) && k.tagName !== 'svg') continue;
        if (k.hidden || k.inert || k.getAttribute('aria-hidden') === 'true' && k.tagName === 'IFRAME') continue;
        var cs = getComputedStyle(k); if (cs.display === 'none') continue;
        var r = k.getBoundingClientRect(), far = r.width && (r.bottom < -H * 1.2 || r.top > H * 2.2 || r.right < -W * 1.2 || r.left > W * 2.2); if (far) continue;
        var see = cs.visibility === 'visible' && +cs.opacity > 0.02, p = cs.cursor === 'pointer', no = dead || cs.pointerEvents === 'none' && !p, nat = k.matches(NATIVE);
        var can = nat || (p && !ptr) || k.onclick || k.onpointerdown || heard.has(k);
        if (can && see && cs.pointerEvents !== 'none' && r.width > 5 && (r.height > 5 || (k.type === 'range' && r.height > 1)) && !k.disabled && (nat || (r.width * r.height < W * H * 0.6 && (p || r.width * r.height < W * H * 0.15)))) { out.push({ el: k, r: r, sc: sc, nat: nat, p: p }); set.add(k); }
        if (k.tagName !== 'svg' && k.tagName !== 'IFRAME' && k.firstElementChild) walk(k, scrolls(cs, k) ? k : sc, p, no);
      }
    })(start, null, false, false);
    // Something that only listens and has things to tap in it is their box, not a thing to tap
    out = out.filter(function (c) { return c.nat || c.p || !out.some(function (o) { return o !== c && c.el.contains(o.el); }); }); set = new Set(out.map(function (c) { return c.el; }));
    var open = new Map();
    out = out.filter(function (c) {
      c.at = spot(c.el, c.r, set); if (c.at) return true;
      var s = c.sc, b = s ? s.getBoundingClientRect() : { left: 0, top: 0, right: W, bottom: H };
      if (!s && root.scrollHeight <= H + 2 && root.scrollWidth <= W + 2) return false;
      var r = c.r, out1 = r.bottom <= b.top + 6 || r.top >= b.bottom - 6 || r.right <= b.left + 6 || r.left >= b.right - 6 || r.top >= H - 6 || r.bottom <= 6; if (!out1) { c.under = true; if (s && r.bottom < b.bottom && r.top > b.top) return false; }
      var key = s || root; if (!open.has(key)) open.set(key, !s || seen(s, b)); return open.get(key);   // out of view, in a list that is itself in view
    });
    last = out; lastAt = performance.now(); return out;
  }
  function seen(s, b) { for (var i = 1; i < 10; i += 2) for (var j = 1; j < 10; j += 4) { var x = b.left + (b.right - b.left) * j / 10, y = b.top + (b.bottom - b.top) * i / 10, t = D.elementFromPoint(x, y); if (t && s.contains(t)) return true; } return false; }
  /** A point where a finger would land on this thing and not on something in or over it. */
  function spot(el, r, set) {
    var X = [0.5, 0.25, 0.75, 0.08, 0.92], Y = [0.5, 0.2, 0.8];
    for (var j = 0; j < Y.length; j++) for (var i = 0; i < X.length; i++) {
      var x = r.left + r.width * X[i], y = r.top + r.height * Y[j]; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      var t = D.elementFromPoint(x, y), n = t; while (n && !set.has(n)) n = n.parentElement;
      if (n === el) return { x: x, y: y, t: t };
      if (n && n.tagName === 'LABEL' && n.control === el) return null;
    }
    return null;
  }

  // ---------- the ring ----------
  var cur = null, at = null, ringOn = false, box = null, follow = 0;
  function host() { return D.fullscreenElement || (cur && cur.closest && cur.closest('dialog[open]')) || D.body; }
  function draw() {
    if (!box) { box = D.createElement('div'); box.id = 'pp-keys-ring'; box.setAttribute('aria-hidden', 'true'); }
    if (box.parentNode !== host()) host().appendChild(box);
    var r = null, rad = '8px';
    if (ptr.on) { box.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #fff;outline:2px solid #000;background:' + (held ? '#ffffff66' : 'radial-gradient(circle,#fff 0 3px,#000 3px 5px,transparent 5px)') + ';box-sizing:border-box;transform:translate(' + ptr.x + 'px,' + ptr.y + 'px)' + (held ? ' scale(.75)' : ''); return; }
    if (ringOn && cur && cur.isConnected) { r = cur.getBoundingClientRect(); rad = getComputedStyle(cur).borderRadius; }
    if (!r || r.width < 2) { box.style.display = 'none'; return; }
    if (r.width * r.height > innerWidth * innerHeight * 0.9) r = { left: 6, top: 6, width: innerWidth - 12, height: innerHeight - 12 };
    if (!/^[\d.]+(px|%)/.test(rad) || parseFloat(rad) < 6) rad = '6px';
    box.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;left:' + (r.left - 4) + 'px;top:' + (r.top - 4) + 'px;width:' + (r.width + 8) + 'px;height:' + (r.height + 8) + 'px;box-sizing:border-box;border-radius:' + rad + ';border:3px solid #fff;outline:2px solid #000;box-shadow:inset 0 0 0 2px #000';
  }
  function chase(ms) { var end = performance.now() + (ms || 450); if (follow) { follow = end; return; } follow = end; (function f() { draw(); if (performance.now() < follow) requestAnimationFrame(f); else follow = 0; })(); }
  add.call(window, 'scroll', function () { if (ringOn) draw(); }, { capture: true, passive: true }); add.call(window, 'resize', function () { if (ringOn) chase(); });
  function hide() { ringOn = false; ptr.on = false; if (box) box.style.display = 'none'; }
  function put(c) {
    cur = c.el; ringOn = true; at = c.r;
    if (!c.at) { cur.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); }
    else if (c.sc && c.r.height < innerHeight * 0.5 && Math.abs(c.at.y - c.r.top - c.r.height / 2) > 2) cur.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });   // something floats over a part of it
    else { var b = c.sc && c.sc.getBoundingClientRect(); if (b && (c.r.top < b.top || c.r.bottom > b.bottom || c.r.left < b.left || c.r.right > b.right || c.r.bottom > innerHeight)) cur.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); }
    if (cur.tagName !== 'IFRAME' && cur.tabIndex >= 0) cur.focus({ preventScroll: true }); else if (D.activeElement && D.activeElement !== D.body && D.activeElement.tagName !== 'IFRAME') D.activeElement.blur();
    last = null; at = cur.getBoundingClientRect(); chase(260); return true;
  }
  /** Where the ring is; when what it was on is gone or covered, the nearest thing to it. */
  function here(l) {
    var c = l.find(function (c) { return c.el === cur; }); if (c) return c;
    if (!at || !ringOn) return null; var bx = at.left + at.width / 2, by = at.top + at.height / 2, best = null, bd = 1e9;
    l.forEach(function (c) { if (!c.at) return; var d = Math.hypot(c.at.x - bx, c.at.y - by); if (d < bd) { bd = d; best = c; } }); return best;
  }
  function first(l) {
    var a = D.activeElement, v = l.filter(function (c) { return c.at && c.el.tagName !== 'IFRAME'; });
    return v.find(function (c) { return c.el === a; }) || v.find(function (c) { return !/tabbar|topbar|header/i.test((c.el.closest('nav,header,[id]') || {}).id || ''); }) || v[0] || l[0];
  }
  function move(dx, dy) {
    var l = all(true), c = here(l); if (!l.length) return false;
    if (!c || !ringOn || c.el !== cur) return put(c && ringOn ? c : (cur && l.find(function (x) { return x.el === cur && x.at; })) || first(l));
    var r = c.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = null, bs = 1e9;
    l.forEach(function (o) {
      if (o === c) return; var q = o.r, nest = c.el.contains(o.el) || o.el.contains(c.el), ox = q.left + q.width / 2, oy = q.top + q.height / 2, go, gap, side, off;
      if (dx) { go = (ox - cx) * dx; gap = dx > 0 ? q.left - r.right : r.left - q.right; side = Math.max(0, q.top - r.bottom, r.top - q.bottom); off = Math.abs(oy - cy); }
      else { if (nest) return; go = (oy - cy) * dy; gap = dy > 0 ? q.top - r.bottom : r.top - q.bottom; side = Math.max(0, q.left - r.right, r.left - q.right); off = Math.abs(ox - cx); }
      if (go < 4 || (!nest && gap < -Math.min(dx ? r.width : r.height, dx ? q.width : q.height) * 0.6)) return;
      if (dx && side > 0 && gap < side) return;
      var s = Math.max(0, gap) + side * 3 + off * 0.2; if (s < bs) { bs = s; best = o; }
    });
    if (best) return put(best);
    var s = c.sc || D.scrollingElement, a = s.scrollTop, b = s.scrollLeft; s.scrollBy({ top: dy * s.clientHeight * 0.6, left: dx * s.clientWidth * 0.6, behavior: 'instant' });
    if (s.scrollTop !== a || s.scrollLeft !== b) { last = null; chase(300); return true; }
    if (dy < 0 && up && up.__ppKeys) up.__ppKeys.out();
    return true;
  }
  function step(d) {
    var l = all(true), c = here(l); if (!l.length) return false;   // a loading screen: F6 is the way to the bar above
    if (!c || !ringOn || c.el !== cur) return put(c && ringOn ? c : first(l));
    return put(l[(l.indexOf(c) + d + l.length) % l.length]);
  }

  // ---------- a finger ----------
  var held = null, grabbed = null, P = Element.prototype, own = P.setPointerCapture, rel = P.releasePointerCapture, has = P.hasPointerCapture;
  P.setPointerCapture = function (id) { if (id === ID) { grabbed = this; return; } return own.call(this, id); };
  P.releasePointerCapture = function (id) { if (id === ID) { grabbed = null; return; } return rel.call(this, id); };
  P.hasPointerCapture = function (id) { return id === ID ? grabbed === this : has.call(this, id); };
  function fire(t, kind, x, y, o) {
    var i = Object.assign({ bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: /up|click|over|menu/.test(kind) ? 0 : 1, detail: /click|mouse/.test(kind) ? 1 : 0 }, o), e;
    if (/^touch/.test(kind)) { var f = new Touch({ identifier: ID, target: t, clientX: x, clientY: y, pageX: x + scrollX, pageY: y + scrollY, radiusX: 8, radiusY: 8, force: 1 }), l = kind === 'touchend' || kind === 'touchcancel' ? [] : [f]; e = new TouchEvent(kind, { bubbles: true, cancelable: true, composed: true, view: window, touches: l, targetTouches: l, changedTouches: [f] }); }
    else if (/^mouse|^wheel/.test(kind)) e = kind === 'wheel' ? new WheelEvent(kind, i) : new MouseEvent(kind, i);
    else e = new PointerEvent(kind, Object.assign(i, { pointerId: ID, pointerType: 'touch', isPrimary: true, pressure: i.buttons ? 0.5 : 0, width: 16, height: 16 }));
    e.ppKey = true; return t.dispatchEvent(e);
  }
  function down(t, x, y) {
    if (held) lift(true); held = { t: t, x: x, y: y, x0: x, y0: y, at: performance.now(), prevent: false, menu: false }; grabbed = null;
    fire(t, 'pointerdown', x, y); held.prevent = !fire(t, 'touchstart', x, y);
    var h = held; h.timer = setTimeout(function () { if (held !== h || Math.hypot(h.x - h.x0, h.y - h.y0) > 10) return; h.menu = true; fire(h.t, 'contextmenu', h.x, h.y); }, 520);
    draw();
  }
  function drag(x, y) { if (!held) return; held.x = x; held.y = y; fire(grabbed || held.t, 'pointermove', x, y); fire(held.t, 'touchmove', x, y); }
  function lift(cancel) {
    var h = held; if (!h) return; held = null; clearTimeout(h.timer); var t = h.t, x = h.x, y = h.y;
    fire(grabbed || t, cancel ? 'pointercancel' : 'pointerup', x, y); grabbed = null; if (!fire(t, cancel ? 'touchcancel' : 'touchend', x, y)) h.prevent = true;
    if (!cancel && !h.menu && !h.prevent && Math.hypot(x - h.x0, y - h.y0) < 12 && t.isConnected) {
      if (fire(t, 'mousedown', x, y)) { var f = t.closest('input,textarea,select,[contenteditable=true],[contenteditable=""]'); if (f) f.focus({ preventScroll: true }); }
      fire(t, 'mouseup', x, y); fire(t, 'click', x, y);
    }
    last = null; draw();
  }
  function after() {      // what the ring does once something was tapped (a box that opened with its field ready keeps it, and so does a game that opened)
    [120, 420, 900].forEach(function (ms) { setTimeout(function () { if (!ringOn || held || ptr.on) return; if (cfg.play && playing() || eyes() || D.activeElement && D.activeElement.tagName === 'IFRAME') return hide(); var l = all(true), f = D.activeElement, c = f !== cur && l.find(function (c) { return c.el === f && /^(INPUT|TEXTAREA)$/.test(f.tagName); }) || here(l); if (c && c.el !== cur) put(c); else chase(120); }, ms); });
  }

  // ---------- the pointer ----------
  var ptr = { on: false, x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, keys: {}, raf: 0, v: 0 };
  function pointer(on) {
    if (on && !ptr.on) { if (ringOn && cur && at) { ptr.x = at.left + at.width / 2; ptr.y = at.top + at.height / 2; } ptr.x = Math.max(4, Math.min(innerWidth - 4, ptr.x)); ptr.y = Math.max(4, Math.min(innerHeight - 4, ptr.y)); ringOn = false; }
    ptr.on = on; if (!on) { if (held) lift(true); ptr.keys = {}; if (box) box.style.display = 'none'; } else draw();
  }
  function glide(k, dn, slow) {
    if (dn) { ptr.keys[k] = 1; ptr.slow = slow; } else delete ptr.keys[k];
    if (ptr.raf || !dn) return; ptr.v = 0; var t0 = performance.now();
    (function f(now) {
      var K = ptr.keys, dx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), dy = (K.ArrowDown ? 1 : 0) - (K.ArrowUp ? 1 : 0), dt = Math.min(50, Math.max(0, (now || t0) - t0)); t0 = now || t0;
      if (!ptr.on || !Object.keys(K).length) { ptr.raf = 0; return; }
      ptr.v = Math.min(ptr.slow ? 0.12 : 1.1, ptr.v + dt * 0.0022 + 0.012); var n = Math.hypot(dx, dy) || 1;
      ptr.x = Math.max(1, Math.min(innerWidth - 2, ptr.x + dx / n * ptr.v * dt)); ptr.y = Math.max(1, Math.min(innerHeight - 2, ptr.y + dy / n * ptr.v * dt));
      if (held) drag(ptr.x, ptr.y); else { var t = D.elementFromPoint(ptr.x, ptr.y); if (t) { fire(t, 'pointermove', ptr.x, ptr.y, { buttons: 0 }); fire(t, 'mousemove', ptr.x, ptr.y, { buttons: 0 }); } }
      draw(); ptr.raf = requestAnimationFrame(f);
    })();
  }

  // ---------- whose keys these are ----------
  function vis(q) { return [].some.call(D.querySelectorAll(q), function (e) { return !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05; }); }
  function playing() {
    if (cfg.on) return cfg.on();
    var t = D.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (inApp) return D.body.hasAttribute('data-pl-player') && !!t && !!t.closest('#main') && !vis('#menu-panel.open');
    return !!t && (t.tagName === 'CANVAS' || t === D.body || t === D.documentElement || !!t.querySelector('canvas'));
  }
  function typing(t) { return t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(button|checkbox|radio|range|color|file|submit|reset|image)$/.test(t.type))); }
  function pod() { if (!inApp || !window.PPPod || !PPPod.on()) return false; var t = D.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!t && !!t.closest('#pp-pod'); }
  function back() { var w = window; try { while (w !== w.parent && w.parent.document) w = w.parent; } catch (e) { /* as far up as it goes */ } if (w.ppBack) return w.ppBack(); if (w !== window) { w.history.back(); return true; } return false; }
  function into(f) { hide(); try { f.contentWindow.focus(); if (f.contentWindow.__ppKeys) f.contentWindow.__ppKeys.start(); } catch (e) { f.focus(); } }
  // ---------- a game that holds the mouse (looking around in 3D) ----------
  // Arrows look, Enter is the left button and / the right one, for as long as the game has the pointer locked and nothing covers its picture.
  var eye = { keys: {}, btn: 0, raf: 0, t: 0, x: 0, y: 0, el: null }, ask = P.requestPointerLock;
  if (ask) P.requestPointerLock = function () { eye.el = this; return ask.apply(this, arguments); };
  add.call(D, 'pointerlockchange', function () { if (D.pointerLockElement) { eye.el = D.pointerLockElement; hide(); } else blink(); });
  function eyes() { return D.pointerLockElement ? open3() : null; }
  /** What is on top of the game's picture where nothing covers it, or null. */
  function open3() {
    var el = eye.el; if (!el || !el.isConnected) return null;
    var l = D.elementsFromPoint(innerWidth / 2, innerHeight / 2), i = l.indexOf(el); if (i < 0) return l[0] && l[0].contains(el) ? el : null;
    for (var j = 0; j < i; j++) { var c = getComputedStyle(l[j]), a = /rgba\(.*,\s*([\d.]+)\)/.exec(c.backgroundColor); if (l[j].tagName === 'CANVAS' || (a ? +a[1] : c.backgroundColor === 'transparent' ? 0 : 1) > 0.4) return null; }
    return l[0];
  }
  function mouse(t, kind, button, dx, dy) {
    var o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: innerWidth / 2, clientY: innerHeight / 2, button: button, buttons: eye.btn, movementX: dx || 0, movementY: dy || 0 }, m = /cancel$/.test(kind) ? 'mouseup' : 'mouse' + kind.slice(7);
    [new PointerEvent(kind, Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true }, o)), new MouseEvent(m, o)].forEach(function (e) { e.ppKey = true; t.dispatchEvent(e); });
  }
  function click3(b, on) { var bit = b ? 2 : 1, t = open3(); if (on ? !t || eye.btn & bit : !(eye.btn & bit)) return; eye.btn ^= bit; mouse(t || D.body, on ? 'pointerdown' : 'pointerup', b ? 2 : 0); }
  function look(k, on) {
    if (!on) { delete eye.keys[k]; return; } if (!eye.keys[k]) eye.keys[k] = performance.now(); if (eye.raf) return; eye.t = performance.now(); eye.raf = requestAnimationFrame(turn);
  }
  /** Slow at first, for small corrections, then up to a half turn in about a second and a half. */
  function turn(now) {
    var t = eyes(), dt = Math.max(0, Math.min(0.1, (now - eye.t) / 1000)), any = false; eye.t = now;
    for (var k in eye.keys) { any = true; var v = 170 + 780 * Math.min(1, Math.max(0, now - eye.keys[k] - 90) / 420); eye.x += DIR[k][0] * v * dt; eye.y += DIR[k][1] * v * 0.6 * dt; }
    if (!any || !t) { eye.raf = 0; eye.x = eye.y = 0; if (!t) eye.keys = {}; return; }
    var x = Math.trunc(eye.x), y = Math.trunc(eye.y); if (x || y) { eye.x -= x; eye.y -= y; mouse(t, 'pointermove', -1, x, y); } eye.raf = requestAnimationFrame(turn);
  }
  function blink() { eye.keys = {}; click3(0, false); click3(1, false); }

  var DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, enterDown = false;

  function key(e) {
    if (!e.isTrusted || e.isComposing || window.__ppKeyAsk) return;
    var k = e.key, t = e.target, type = typing(t), did = true, mod = e.ctrlKey || e.metaKey;
    if (helpBox) { if (k === 'Escape' || k === 'F1' || k === 'Enter' || k === '?') help(false); else if (DIR[k]) helpBox.firstChild.scrollBy(0, DIR[k][1] * 80); return eat(e); }
    if (k === 'F1' || (k === '?' && !type)) { help(true); return eat(e); }
    if (k === 'F2') { pointer(!ptr.on); return eat(e); }
    if (k === 'F6') { if (up && up.__ppKeys) up.__ppKeys.out(); else { var f = D.querySelector('#pp-game iframe,iframe.on') || [].find.call(D.querySelectorAll('iframe'), function (f) { return f.getClientRects().length && f.offsetWidth > 100; }); if (f) into(f); } return eat(e); }
    if (e.altKey && k === 'ArrowLeft' || k === 'BrowserBack') { back(); return eat(e); }
    if (mod || e.altKey) return;
    if (!type && !ptr.on && eyes()) {
      if (k !== 'Tab' && ringOn) hide();
      if (DIR[k]) { look(k, true); return eat(e); }
      if (k === 'Enter' || e.code === 'Slash') { if (!e.repeat) click3(k === 'Enter' ? 0 : 1, true); return eat(e); }
      if (k !== 'Tab') return;      // the rest, Esc too, is the game's own
    }
    // It let the mouse go but still shows its picture (a small puzzle, say): the keys are its own until Tab brings the ring
    else if (!type && !ptr.on && eye.el && k !== 'Tab' && open3() && (!ringOn || k === 'Escape')) { hide(); if (k === 'Enter' && !e.repeat) click3(0, true); return; }
    var own1 = cfg.tap && !type && cfg.tap[k.toLowerCase()], b1 = own1 && !e.repeat && D.querySelector(own1); if (own1 && !b1 && k !== 'Escape') return eat(e);
    if (b1 && b1.getClientRects().length) { var q1 = b1.getBoundingClientRect(); down(b1, q1.left + q1.width / 2, q1.top + q1.height / 2); lift(); return eat(e); }
    if (ptr.on || (cfg.play === 'pointer' && !ringOn && !type && playing())) {
      if (DIR[k] || k === 'Enter' && !e.repeat) { if (!ptr.on) pointer(true); }
      if (DIR[k]) glide(k, true, e.shiftKey);
      else if (k === 'Enter' || k === ' ' && ptr.on) { if (!e.repeat) { var h = D.elementFromPoint(ptr.x, ptr.y); if (h && h.tagName === 'IFRAME') into(h); else if (h) { if (e.shiftKey) fire(h, 'contextmenu', ptr.x, ptr.y, { button: 2 }); else down(h, ptr.x, ptr.y); } } }
      else if (ptr.on && (k === 'PageUp' || k === 'PageDown' || k === '+' || k === '-' || k === '=')) { var w = D.elementFromPoint(ptr.x, ptr.y), zoom = k.length === 1, d = k === 'PageUp' || k === '+' || k === '=' ? -120 : 120; if (w && fire(w, 'wheel', ptr.x, ptr.y, { buttons: 0, deltaY: d, ctrlKey: zoom }) && !zoom) { for (; w && w !== D.documentElement; w = w.parentElement) if (scrolls(getComputedStyle(w), w)) { w.scrollBy(0, d * 2); break; } } }
      else if (k === 'Tab') { pointer(false); step(e.shiftKey ? -1 : 1); }
      else if (k === 'Escape' && ptr.on && !(cfg.esc && cfg.play === 'pointer')) pointer(false);
      else did = false;
      if (did) eat(e); return;
    }
    if (pod()) { if (ringOn) hide(); return; }
    if (k === 'Tab') { if (t.isContentEditable || t.tagName === 'TEXTAREA') return; tip(); step(e.shiftKey ? -1 : 1); return eat(e); }
    if (k === 'Escape') {
      if (type) { if (!inApp && cfg.esc) return; setTimeout(function () { if (D.activeElement === t) t.blur(); }, 0); return; }
      if (ringOn && playing()) { hide(); return eat(e); }
      if (!inApp && cfg.esc) return;
      if (back()) { after(); eat(e); } return;
    }
    if (k === 'Backspace' && !inApp && !type && !playing() && !cfg.esc) { back(); return eat(e); }
    var free = !playing() || (!cfg.play && !inApp);
    if (DIR[k]) {
      if (e.shiftKey && inApp) return;                                            // the app's next and previous song
      if (!ringOn && !free) return;
      if (type && (t.isContentEditable || t.tagName === 'TEXTAREA' || DIR[k][0] || /number|date|time|month|week/.test(t.type) || t.list)) return;
      if (DIR[k][0] && ringOn && t === cur && (t.type === 'range' || t.getAttribute('role') === 'slider' || t.hasAttribute('data-arrows'))) return;
      if (DIR[k][1] && ringOn && t === cur && t.getAttribute('aria-orientation') === 'vertical') return;
      if (move(DIR[k][0], DIR[k][1])) eat(e); return;
    }
    if (ringOn && (k === 'PageDown' || k === 'PageUp' || k === 'Home' || k === 'End') && !type) {
      var l0 = all(true), c0 = here(l0), s = (c0 && c0.sc) || D.scrollingElement; if (k === 'Home' || k === 'End') s.scrollTop = k === 'Home' ? 0 : 1e9; else s.scrollBy({ top: s.clientHeight * (k === 'PageDown' ? 0.85 : -0.85), behavior: 'instant' });
      var bx = s.getBoundingClientRect ? s.getBoundingClientRect() : at; at = { left: bx.left, top: k === 'End' ? Math.min(innerHeight, bx.bottom) : Math.max(0, bx.top), width: bx.width, height: 0 }; if (s !== D.scrollingElement || k === 'Home' || k === 'End') cur = null; var c1 = here(all(true)); if (c1) put(c1); return eat(e);
    }
    if ((k === 'Enter' || k === 'ContextMenu') && ringOn && !type) {
      if (e.repeat) return eat(e); var l = all(true), c = here(l); if (!c) return;
      if (c.el !== cur) { put(c); return eat(e); }
      if (cur.tagName === 'IFRAME') { into(cur); return eat(e); }
      if (!c.at) { cur.scrollIntoView({ block: 'center', behavior: 'instant' }); c = here(all(true)); if (!c || !c.at) { cur.click(); after(); return eat(e); } }
      if (cur.tagName === 'SELECT') { try { cur.showPicker(); } catch (x) { cur.focus(); } return eat(e); }
      if (k === 'ContextMenu') { var q = c.at; down(q.t, q.x, q.y); setTimeout(function () { lift(); after(); }, 620); return eat(e); }
      enterDown = true; down(c.at.t, c.at.x, c.at.y); return eat(e);
    }
  }
  function eat(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  add.call(window, 'keydown', key, true);
  add.call(window, 'keyup', function (e) {
    if (!e.isTrusted) return;
    if (eye.keys[e.key]) { look(e.key, false); return eat(e); }
    if (eye.btn && (e.key === 'Enter' || e.code === 'Slash')) { click3(e.key === 'Enter' ? 0 : 1, false); return eat(e); }
    if (ptr.on && DIR[e.key]) { glide(e.key, false); return eat(e); }
    if (held && (e.key === 'Enter' || (e.key === ' ' && ptr.on))) { var r = enterDown; enterDown = false; lift(); if (r) after(); return eat(e); }
  }, true);
  add.call(window, 'blur', function () { if (held) lift(true); blink(); ptr.keys = {}; enterDown = false; });
  add.call(window, 'pointerdown', function (e) { if (e.isTrusted && (ringOn || ptr.on)) hide(); }, true);

  // ---------- the list of keys ----------
  var helpBox = null;
  function tip() { try { if (localStorage.getItem('ppKeysTold')) return; localStorage.setItem('ppKeysTold', '1'); } catch (e) { return; } var T = window.ppToast || (up && up.ppToast); if (T) T('Arrows move, Enter opens, Esc goes back. F1 shows every key.'); }
  function help(on) {
    if (!on) { if (helpBox) helpBox.remove(); helpBox = null; return; }
    var L = [];
    if (cfg.help) L.push(['While playing', cfg.help]);
    if (eye.el) L.push(['While playing', [['Arrows', 'Look around'], ['Enter', 'Left mouse button'], ['/', 'Right mouse button'], ['The other keys', 'The game’s own']]]);
    L.push(['Everywhere', [['Tab, arrows', 'Move to what you want to press'], ['Enter', 'Press it. Hold for a long press'], ['Esc', 'Back'], ['← → on a slider', 'Change it'], ['Page Up, Page Down', 'Scroll'], ['F2', 'Pointer: arrows move it, Enter presses, holds and drags. Shift is slow, + and − zoom'], ['F6', 'Between a game and the bar above it'], ['F1 or ?', 'This list'], ['F11', 'Whole screen']]]);
    if (inApp) L.push(['Player', [['Space', 'Play or pause'], ['← →', 'Back or forward 5 seconds'], ['J L', 'Back or forward 10 seconds'], ['Shift ← →', 'Previous or next song'], ['↑ ↓', 'Volume'], ['M', 'Mute'], ['F', 'Fullscreen'], ['[ ]', 'Slower or faster'], ['0 to 9', 'Jump to that part of the song'], [', .', 'One video frame back or on'], ['A Z R', 'Video fit, zoom, reset'], ['Tab', 'The player’s buttons (Esc: back to these keys)']]],
      ['PressPod', [['↑ ↓', 'Turn the wheel'], ['Enter', 'Center button (hold it for options)'], ['Esc', 'MENU (hold it to go to the song)'], ['← →', 'The wheel in lists; Page Up and Page Down are the ⏮ ⏭ buttons'], ['Space', 'Play or pause']]]);
    helpBox = D.createElement('div'); helpBox.id = 'pp-keys-help'; helpBox.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000000b0;display:flex;align-items:center;justify-content:center;font:15px/1.45 system-ui,sans-serif;color:#e8e8ea;text-align:left';
    var b = D.createElement('div'); b.style.cssText = 'background:#16171b;border-radius:16px;padding:18px 22px;max-width:min(620px,92vw);max-height:86vh;overflow:auto;box-sizing:border-box'; helpBox.appendChild(b);
    L.forEach(function (s) { var h = D.createElement('div'); h.textContent = s[0]; h.style.cssText = 'font-weight:700;font-size:17px;margin:10px 0 6px'; b.appendChild(h); s[1].forEach(function (r) { var d = D.createElement('div'); d.style.cssText = 'display:flex;gap:14px;padding:3px 0'; [r[0], r[1]].forEach(function (x, i) { var q = D.createElement('span'); q.textContent = x; q.style.cssText = i ? 'color:#b9bac0' : 'flex:0 0 42%;font-weight:600'; d.appendChild(q); }); b.appendChild(d); }); });
    add.call(helpBox, 'click', function () { help(false); }); (D.fullscreenElement || D.body).appendChild(helpBox);
  }

  window.__ppKeys = {
    start: function () { if (!playing() || !cfg.play) step(1); }, help: function () { help(true); }, hide: hide, playing: playing, all: all, cfg: cfg, cur: function () { return ringOn ? cur : null; },
    /** From a page inside this one: the ring goes to what is around it. */
    out: function () { window.focus(); if (D.activeElement && D.activeElement.tagName === 'IFRAME') D.activeElement.blur(); var l = all(true).filter(function (c) { return c.at && c.el.tagName !== 'IFRAME'; }); return l.length ? put(l[0]) : false; }
  };
})();
