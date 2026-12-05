  // ---------- General settings persistence (everything except PiP state,
  // which is a live OS/browser window mode, not a preference to restore) ----------
  function saveSettings(){
    const settings = {
      shuffleOn,
      repeatMode,
      playbackSpeed,
      volume: volume.value,
      subtitleSize,
      subtitlePos,
      subtitleX,
      subtitleY,
      subtitleColor,
      subtitleFont,
      subtitleStyle,
      subtitleTrMode,
      activeFilter,
      filterStrength,
      duotoneDark,
      duotoneLight,
      sharpenAmount,
      clarityAmount,
      autoLevelsOn,
      vizSensitivity: globalVizSensitivity,
      eqGains: globalEqGains,
      eqEnabled: globalEqEnabled,
      masterBoost,
      bassBoost,
      reverbMix,
      filterAmount,
      distortionAmount,
      bitcrushAmount,
      echoMix,
      tremoloAmount,
      subtitleLatencyMs,
      latencyPresetMs,
      detailedPlaylistMode,
      activePlaylistView,
      keepMp3Conversions,
      rememberPlaybackPosition,
      playbackPositionSaveIntervalMs
    };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch(e){ /* storage full or unavailable */ }
  }
  function loadSettings(){
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; }
    catch(e){ return {}; }
  }
  let dbPromise = null;
  function openDB(){
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('playerMediaDB', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('media');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }
  async function dbPut(id, value){
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('media', 'readwrite');
      tx.objectStore('media').put(value, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function dbGet(id){
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('media', 'readonly');
      const req = tx.objectStore('media').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
  /** Many records in one transaction (Map id -> value, missing ones left out). One read each, one after another,
   *  cost a round trip per track at every start. */
  async function dbGetMany(ids){
    const out = new Map(), want = [...new Set(ids.filter(Boolean))];
    if (!want.length) return out;
    const db = await openDB();
    return new Promise(resolve => {
      const tx = db.transaction('media', 'readonly'), st = tx.objectStore('media');
      want.forEach(id => { const r = st.get(id); r.onsuccess = () => { if (r.result) out.set(id, r.result); }; });
      tx.oncomplete = () => resolve(out);
      tx.onerror = tx.onabort = () => resolve(out);
    });
  }
  async function dbDelete(id){
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('media', 'readwrite');
      tx.objectStore('media').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // ---------- Toasts ----------
  function showToast(msg, kind){
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? (' toast-' + kind) : '');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4300);
  }
  // Beat Bubble quick pop: a short message just above the mini-player, with Undo. Other layouts get a plain toast.
  let popTimer = 0;
  function ppBubblePop(msg, undo){
    if (!document.body.classList.contains('player-layout') || document.body.hasAttribute('data-pl-player')){ showToast(msg); return; }
    let el = document.getElementById('bb-pop');
    if (!el){ el = document.createElement('div'); el.id = 'bb-pop'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = '';
    const text = document.createElement('span'); text.textContent = msg; el.appendChild(text);
    const hide = () => { clearTimeout(popTimer); el.classList.remove('shown'); };
    if (undo){
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo';
      b.addEventListener('click', e => { e.stopPropagation(); hide(); undo(); });
      el.appendChild(b);
    }
    void el.offsetWidth;
    el.classList.add('shown');
    clearTimeout(popTimer);
    popTimer = setTimeout(hide, 5000);
  }
  window.ppToast = showToast;   // for scripts outside this one (Customize > Layout)

  // Ask the browser not to evict our IndexedDB library under storage
  // pressure. Silent - no UI, just improves reliability in the background.
  function requestPersistentStorage(){
    if (navigator.storage && navigator.storage.persist){
      navigator.storage.persist().catch(() => {});
    }
  }

  async function refreshStorageEstimate(){
    const textEl = document.getElementById('storage-usage-text');
    const fillEl = document.getElementById('storage-usage-fill');
    if (!textEl || !fillEl) return;
    // Android app: show the phone's real storage, not the WebView's small quota.
    try {
      const SP = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.PPStorage;
      if (SP && Capacitor.isNativePlatform && Capacitor.isNativePlatform()){
        const d = await SP.info();
        const pct = d.total ? Math.min(100, ((d.total - d.free) / d.total) * 100) : 0;
        fillEl.style.width = pct + '%';
        fillEl.classList.toggle('storage-warn', pct >= 85 && pct < 95);
        fillEl.classList.toggle('storage-danger', pct >= 95);
        textEl.textContent = 'App ' + formatBytes(d.used) + ' · ' + formatBytes(d.free) + ' free of ' + formatBytes(d.total);
        return;
      }
    } catch(e){ /* fall back to the browser estimate */ }
    if (!(navigator.storage && navigator.storage.estimate)) return;
    try {
      const { usage, quota } = await navigator.storage.estimate();
      const pct = quota ? Math.min(100, (usage / quota) * 100) : 0;
      fillEl.style.width = pct + '%';
      fillEl.classList.toggle('storage-warn', pct >= 70 && pct < 90);
      fillEl.classList.toggle('storage-danger', pct >= 90);
      textEl.textContent = formatBytes(usage) + ' / ' + formatBytes(quota);
    } catch(e){ /* ignore */ }
  }
  function formatBytes(n){
    if (n == null) return '?';
    if (n < 1024) return n + ' B';
    const units = ['KB','MB','GB','TB'];
    let u = -1;
    do { n /= 1024; u++; } while (n >= 1024 && u < units.length - 1);
    return n.toFixed(n < 10 ? 2 : 1) + ' ' + units[u];
  }

  // A save that silently fails (quota exceeded, private browsing limits,
  // etc.) means the track plays fine this session but is gone on reload
  // with zero warning. Surface it instead, and try once to get persistent
  // storage before giving up, since some browsers only enforce the tight
  // "best-effort" quota until persistence is granted.
  async function persistTrackBytes(dbId, blob, label){
    try {
      await dbPut(dbId, blob);
      return true;
    } catch(e){
      try {
        await navigator.storage.persist();
        await dbPut(dbId, blob);
        return true;
      } catch(e2){
        showToast('"' + (label || 'Track') + '" couldn\u2019t be saved to storage (probably full). It will disappear on reload.', 'error');
        refreshStorageEstimate();
        return false;
      }
    }
  }

  let jszipReadyPromise = null;
  function loadJSZip(){
    if (window.JSZip) return Promise.resolve(window.JSZip);
    if (jszipReadyPromise) return jszipReadyPromise;
    jszipReadyPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      s.onload = () => resolve(window.JSZip);
      s.onerror = () => reject(new Error('Failed to load JSZip'));
      document.head.appendChild(s);
    });
    return jszipReadyPromise;
  }

  // Streaming, store-only ZIP writer. JSZip reads every file fully into RAM
  // (and then builds the whole archive in RAM again), which crashes the tab
  // on any sizeable library. Here each file is only read in small slices to
  // compute its CRC; the final archive is a Blob that just references the
  // original (disk-backed) blobs, so memory use stays tiny.
  const BACKUP_SPEED_KEY = 'pp_backup_speed';
  function getBackupSpeed(){
    try {
      const v = parseInt(localStorage.getItem(BACKUP_SPEED_KEY), 10);
      if (v >= 1 && v <= 10) return v;
    } catch (e){}
    return 10;
  }
  // Pause (ms) after each 4 MB slice. Speed 10 = just yield to the browser.
  function backupThrottleMs(){ return (10 - getBackupSpeed()) * 25; }
  function backupPause(ms){
    return new Promise(r => setTimeout(r, Math.max(ms, 0)));
  }
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++){
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  // Slicing-by-8: handles 8 bytes per step instead of 1 (about 4-6x faster than the plain table loop; identical result).
  const CRC8 = (() => {
    const t = new Int32Array(8 * 256);
    for (let i = 0; i < 256; i++) t[i] = CRC_TABLE[i] | 0;
    for (let i = 0; i < 256; i++){
      let c = t[i];
      for (let k = 1; k < 8; k++){ c = t[c & 0xFF] ^ (c >>> 8); t[k * 256 + i] = c; }
    }
    return t;
  })();
  function crc32Update(crc, bytes){
    const t = CRC8, n = bytes.length, end = n - (n & 7);
    let i = 0;
    for (; i < end; i += 8){
      const lo = crc ^ (bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24));
      crc = t[1792 + (lo & 0xFF)] ^ t[1536 + ((lo >>> 8) & 0xFF)] ^ t[1280 + ((lo >>> 16) & 0xFF)] ^ t[1024 + (lo >>> 24)]
          ^ t[768 + bytes[i + 4]] ^ t[512 + bytes[i + 5]] ^ t[256 + bytes[i + 6]] ^ t[bytes[i + 7]];
    }
    for (; i < n; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return crc;
  }
  async function crc32OfBlob(blob){
    let crc = 0xFFFFFFFF;
    const CHUNK = 8 * 1024 * 1024, ms = backupThrottleMs();
    // read the next slice while the current one is being checksummed
    let next = blob.size ? blob.slice(0, CHUNK).arrayBuffer() : null;
    for (let off = 0; off < blob.size; off += CHUNK){
      const buf = await next;
      next = (off + CHUNK < blob.size) ? blob.slice(off + CHUNK, off + 2 * CHUNK).arrayBuffer() : null;
      crc = crc32Update(crc, new Uint8Array(buf));
      if (ms > 0) await backupPause(ms);          // only the gentler speed settings pause; Max just keeps going
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function createStoreZip(){
    const parts = [], central = [];
    let offset = 0;
    const enc = new TextEncoder();
    const d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    async function add(name, data){
      const isBlob = (typeof Blob !== 'undefined') && data instanceof Blob;
      const size = isBlob ? data.size : data.length;
      if (size >= 0xFFFFFFFF || offset >= 0xFFFFFFFF) throw new Error('Library is too large for a single backup file (4 GB limit).');
      const crc = isBlob ? await crc32OfBlob(data) : (crc32Update(0xFFFFFFFF, data) ^ 0xFFFFFFFF) >>> 0;
      const nameBytes = enc.encode(name);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, nameBytes.length, true); lh.setUint16(28, 0, true);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dosTime, true);
      ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true); ch.setUint32(20, size, true);
      ch.setUint32(24, size, true); ch.setUint16(28, nameBytes.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), nameBytes);
      parts.push(new Uint8Array(lh.buffer), nameBytes, data);
      offset += 30 + nameBytes.length + size;
    }
    function finish(){
      if (central.length / 2 > 0xFFFF) throw new Error('Too many files for a single backup.');
      let cdSize = 0;
      central.forEach(c => { cdSize += c.length; });
      const e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true);
      e.setUint16(8, central.length / 2, true); e.setUint16(10, central.length / 2, true);
      e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
      return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/zip' });
    }
    return { add, finish };
  }

  // Streams the backup straight into Download/Press Play with the native PPBackup plugin, entry by entry.
  // Songs the library only links to (picked from the phone: t.nativeUri) and thumbnails the app keeps as files
  // (t.nativeArt) are not in IndexedDB at all; the plugin copies those bytes itself (copyUri) so they never pass
  // through the page. Zip64 is written when the archive passes 4 GB, which a whole library easily does.
  function createStreamZip(P){
    const central = [], enc = new TextEncoder();
    let offset = 0, count = 0, big = false;
    const d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const M32 = 0xFFFFFFFF, LIM = M32;   // LIM: where zip64 starts (a test can lower it)
    const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
    const blobB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
    const cat = arrs => { let n = 0; arrs.forEach(x => { n += x.length; }); const o = new Uint8Array(n); let p = 0; arrs.forEach(x => { o.set(x, p); p += x.length; }); return o; };
    // flags: bit 11 = UTF-8 names; bit 3 = sizes and CRC follow the data (entries copied natively)
    function localHeader(nameBytes, crc, size, desc){
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 45, true); h.setUint16(6, desc ? 0x0808 : 0x0800, true);
      h.setUint16(8, 0, true); h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true);
      h.setUint32(14, desc ? 0 : crc, true); h.setUint32(18, desc ? 0 : Math.min(size, M32), true); h.setUint32(22, desc ? 0 : Math.min(size, M32), true);
      h.setUint16(26, nameBytes.length, true); h.setUint16(28, 0, true);
      return cat([new Uint8Array(h.buffer), nameBytes]);
    }
    function record(nameBytes, crc, size, at, desc){
      const z64 = size >= LIM || at >= LIM;
      if (z64) big = true;
      const ex = z64 ? new DataView(new ArrayBuffer(4 + 8 * ((size >= LIM ? 2 : 0) + (at >= LIM ? 1 : 0)))) : null;
      if (ex){ let q = 4; ex.setUint16(0, 1, true); ex.setUint16(2, ex.byteLength - 4, true);
        if (size >= LIM){ ex.setBigUint64(q, BigInt(size), true); ex.setBigUint64(q + 8, BigInt(size), true); q += 16; }
        if (at >= LIM) ex.setBigUint64(q, BigInt(at), true); }
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 45, true); c.setUint16(6, 45, true);
      c.setUint16(8, desc ? 0x0808 : 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dosTime, true);
      c.setUint16(14, dosDate, true); c.setUint32(16, crc, true); c.setUint32(20, size >= LIM ? M32 : size, true);
      c.setUint32(24, size >= LIM ? M32 : size, true); c.setUint16(28, nameBytes.length, true); c.setUint16(30, ex ? ex.byteLength : 0, true);
      c.setUint32(42, at >= LIM ? M32 : at, true);
      central.push(new Uint8Array(c.buffer), nameBytes); if (ex) central.push(new Uint8Array(ex.buffer));
      count++;
    }
    async function write(u8){ await P.write({ data: b64(u8) }); offset += u8.length; }
    async function add(name, data){
      const isBlob = data instanceof Blob, size = isBlob ? data.size : data.length;
      if (size >= LIM) throw new Error('"' + name + '" is over 4 GB.');
      const crc = isBlob ? await crc32OfBlob(data) : (crc32Update(M32, data) ^ M32) >>> 0;
      const nb = enc.encode(name), at = offset;
      await write(localHeader(nb, crc, size, false));
      if (isBlob){
        const CH = 6 * 1024 * 1024;   // a multiple of 3, so the base64 pieces line up
        let next = blobB64(data.slice(0, CH));
        for (let off = 0; off < size; off += CH){
          const b = await next;
          next = off + CH < size ? blobB64(data.slice(off + CH, off + 2 * CH)) : null;
          await P.write({ data: b });
        }
        offset += size;
      } else { await P.write({ data: b64(data) }); offset += size; }
      record(nb, crc, size, at, false);
    }
    // A linked file: copied by the plugin. Resolves false (and adds nothing) when the file cannot be opened.
    async function addUri(name, uri){
      const nb = enc.encode(name), at = offset, head = localHeader(nb, 0, 0, true);
      let r;
      try { r = await P.copyUri({ uri, head: b64(head) }); }
      catch (e){ if (e && e.code === 'missing') return false; throw e; }
      const size = +r.size, crc = (+r.crc) >>> 0;
      offset += head.length + size;
      // data descriptor: 8-byte sizes once they no longer fit in 4 (the local header has no zip64 field, so readers take the directory's)
      const dd = new DataView(new ArrayBuffer(size >= LIM ? 24 : 16));
      dd.setUint32(0, 0x08074b50, true); dd.setUint32(4, crc, true);
      if (size >= LIM){ dd.setBigUint64(8, BigInt(size), true); dd.setBigUint64(16, BigInt(size), true); }
      else { dd.setUint32(8, size, true); dd.setUint32(12, size, true); }
      await write(new Uint8Array(dd.buffer));
      record(nb, crc, size, at, true);
      return true;
    }
    async function finish(){
      const cd = cat(central), cdOff = offset, z64 = big || cdOff >= LIM || count >= 0xFFFF;
      const tailParts = [cd];
      if (z64){
        const r = new DataView(new ArrayBuffer(56));
        r.setUint32(0, 0x06064b50, true); r.setBigUint64(4, 44n, true); r.setUint16(12, 45, true); r.setUint16(14, 45, true);
        r.setBigUint64(24, BigInt(count), true); r.setBigUint64(32, BigInt(count), true);
        r.setBigUint64(40, BigInt(cd.length), true); r.setBigUint64(48, BigInt(cdOff), true);
        const l = new DataView(new ArrayBuffer(20));
        l.setUint32(0, 0x07064b50, true); l.setBigUint64(8, BigInt(cdOff + cd.length), true); l.setUint32(16, 1, true);
        tailParts.push(new Uint8Array(r.buffer), new Uint8Array(l.buffer));
      }
      const e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true);
      e.setUint16(8, Math.min(count, 0xFFFF), true); e.setUint16(10, Math.min(count, 0xFFFF), true);
      e.setUint32(12, Math.min(cd.length, M32), true); e.setUint32(16, z64 ? M32 : cdOff, true);
      tailParts.push(new Uint8Array(e.buffer));
      const tail = cat(tailParts);
      for (let i = 0; i < tail.length; i += 3 * 1024 * 1024) await write(tail.subarray(i, i + 3 * 1024 * 1024));
      return await P.end({});
    }
    return { add, addUri, finish, abort: () => P.abort({}).catch(() => {}) };
  }

  async function exportLibraryBackup(){
    const btn = document.getElementById('storage-export-btn');
    if (tracks.length === 0){ showToast('Library is empty.'); return; }
    const originalLabel = btn ? btn.textContent : '';
    if (btn){ btn.disabled = true; btn.textContent = 'Preparing…'; }
    const C = window.Capacitor, BP = C && C.Plugins && C.Plugins.PPBackup;
    const fileName = 'press-play-library-backup-' + new Date().toISOString().slice(0,10) + '.zip';
    let sz = null;
    try {
      // On the phone: stream it (every song, linked or not). Elsewhere: build a Blob as before.
      if (BP && BP.copyUri){
        try { await BP.begin({ name: fileName, mime: 'application/zip' }); sz = createStreamZip(BP); } catch(e){ sz = null; }
      }
      const zip = sz || createStoreZip();
      // Blob route only: a linked file the page itself can read (an app file); content:// picks cannot be read from here.
      const pageRead = async (uri) => {
        if (!/^(file:|\/)/.test(uri || '') || !(C && C.convertFileSrc)) return null;
        try { const r = await fetch(C.convertFileSrc('file://' + uri.replace(/^file:\/\//, ''))); return r.ok ? await r.blob() : null; } catch(e){ return null; }
      };
      const put = async (name, blob, uri) => {
        if (blob){ await zip.add(name, blob); return true; }
        if (!uri) return false;
        if (sz) return await sz.addUri(name, uri);
        const b = await pageRead(uri); if (!b) return false;
        await zip.add(name, b); return true;
      };
      const manifest = [];
      let done = 0, songs = 0, arts = 0, streams = 0;
      const missing = [];
      for (const t of tracks){
        if (btn) btn.textContent = (sz ? 'Saving ' : 'Preparing ') + (++done) + '/' + tracks.length + '…';
        await backupPause(backupThrottleMs() * 2);
        // Human-readable names in the zip itself, with a short dbId suffix so two tracks with the same title cannot collide.
        const label = (t.artist && t.artist !== 'Unknown artist' && t.artist !== 'Video')
          ? `${t.artist} - ${t.title}` : (t.title || 'track');
        const idSuffix = String(t.dbId).slice(-6);
        const mediaName = safeFilename(label) + '_' + idSuffix + '.' + (t.ext || 'bin');
        // Where the song is: still in IndexedDB (older imports), or a file on the phone the library links to.
        const blob = t.nativeUri ? null : await dbGet(t.dbId);
        let mediaFile = null;
        if (await put('media/' + mediaName, blob, blob ? null : t.nativeUri)){ mediaFile = 'media/' + mediaName; songs++; }
        else if (t.remoteUrl){ streams++; }                       // a web stream: nothing to copy, the link is in the manifest
        else { missing.push(t.title || 'track'); continue; }
        let artFile = null;
        const artBlob = t.artDbId ? await dbGet(t.artDbId) : null;
        const artUri = !artBlob && t.nativeArt ? 'file://' + String(t.nativeArt).replace(/^file:\/\//, '') : null;
        const artName = safeFilename(label) + '_' + idSuffix + '.img';
        if ((artBlob || artUri) && await put('art/' + artName, artBlob, artUri)){ artFile = 'art/' + artName; arts++; }
        manifest.push({
          dbId: t.dbId, artDbId: artFile ? (t.artDbId || (t.dbId + '_art')) : (t.artDbId || null), kind: t.kind, ext: t.ext || 'mp4',
          title: t.title, artist: t.artist, duration: t.duration, size: t.size != null ? t.size : null,
          width: t.width || null, height: t.height || null, playlistIds: t.playlistIds || [],
          stem: t.stem || undefined, stemOf: t.stemOf || undefined, stemSrc: t.stemSrc || undefined,
          album: t.album || undefined, genre: t.genre || undefined, trackNo: t.trackNo || undefined, disc: t.disc || undefined,
          year: t.year || undefined, folder: t.folder || undefined, fileName: t.fileName || undefined, remoteUrl: t.remoteUrl || undefined,
          convertedFromVideo: t.convertedFromVideo || undefined,
          origExt: t.convertedFromVideo ? (t._origExt || 'mp4') : undefined,
          origArtist: t.convertedFromVideo ? (t._origArtist != null ? t._origArtist : 'Video') : undefined,
          origWidth: t.convertedFromVideo ? (t._origWidth || null) : undefined,
          origHeight: t.convertedFromVideo ? (t._origHeight || null) : undefined,
          mediaFile, artFile: artFile
        });
      }
      if (btn) btn.textContent = 'Finishing…';
      await zip.add('manifest.json', new TextEncoder().encode(JSON.stringify({ version: 2, playlists, tracks: manifest }, null, 2)));
      // Every setting and all progress too (per-song EQ, overrides, loops, subtitles, XP...), so one file restores everything.
      try { await zip.add('settings.json', new TextEncoder().encode(JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), data: progressBackupData() }))); } catch(e){ if (typeof ppCaught === "function") ppCaught(e); }
      if (sz){
        const r = await sz.finish(); sz = null;
        if (window.PPNative && PPNative.hooks && PPNative.hooks.toast) PPNative.hooks.toast('Saved to ' + ((r && r.location) || 'Downloads'));
      } else {
        const out = zip.finish();
        await backupPause(0);
        await window.ppSaveBlob(out, fileName, (f, phase) => {
          if (btn) btn.textContent = phase === 'finish' ? 'Saving to device…' : 'Saving ' + Math.round(f * 100) + '%…';
        });
      }
      const n = (k, w) => k + ' ' + w + (k === 1 ? '' : 's');
      showToast('Backup saved: ' + n(songs, 'file') + ', ' + n(arts, 'thumbnail') + (streams ? ', ' + n(streams, 'web stream') : '') +
        (missing.length ? '. ' + n(missing.length, 'file') + ' could not be found: ' + missing.slice(0, 3).join(', ') + (missing.length > 3 ? '…' : '') : '.'),
        missing.length ? 'warn' : undefined);
    } catch(e){
      if (sz) await sz.abort();
      showToast('Backup failed: ' + (e && e.message ? e.message : 'unknown error'), 'error');
    } finally {
      if (btn){ btn.disabled = false; btn.textContent = originalLabel; }
    }
  }

  // Low-memory ZIP reader for store-only archives (what the exporter writes).
  // JSZip.loadAsync(file) reads the entire backup into RAM, which can crash the
  // tab on big libraries. This reads just the directory, then slices out each
  // entry on demand. Anything it can't handle (compressed or zip64 archives)
  // falls back to JSZip.
  async function openBackupZip(file){
    try {
      const tailLen = Math.min(file.size, 65557);
      const tail = new Uint8Array(await file.slice(file.size - tailLen).arrayBuffer());
      const tv = new DataView(tail.buffer);
      let e = -1;
      for (let i = tail.length - 22; i >= 0; i--){
        if (tv.getUint32(i, true) === 0x06054b50){ e = i; break; }
      }
      if (e < 0) throw new Error('no EOCD');
      let count = tv.getUint16(e + 10, true);
      let cdSize = tv.getUint32(e + 12, true);
      let cdOff = tv.getUint32(e + 16, true);
      // Zip64 (backups over 4 GB, or with very many files): the real numbers are in the zip64 record the locator points to.
      if (count === 0xFFFF || cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF){
        if (e < 20 || tv.getUint32(e - 20, true) !== 0x07064b50) throw new Error('zip64 without locator');
        const recOff = Number(tv.getBigUint64(e - 20 + 8, true));
        const rv = new DataView(await file.slice(recOff, recOff + 56).arrayBuffer());
        if (rv.getUint32(0, true) !== 0x06064b50) throw new Error('bad zip64 record');
        count = Number(rv.getBigUint64(32, true)); cdSize = Number(rv.getBigUint64(40, true)); cdOff = Number(rv.getBigUint64(48, true));
      }
      const cd = new Uint8Array(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
      const cv = new DataView(cd.buffer);
      const dec = new TextDecoder('utf-8');
      const entries = new Map();
      let p = 0;
      for (let i = 0; i < count; i++){
        if (cv.getUint32(p, true) !== 0x02014b50) throw new Error('bad directory');
        const method = cv.getUint16(p + 10, true);
        let csize = cv.getUint32(p + 20, true);
        const usize = cv.getUint32(p + 24, true);
        const nlen = cv.getUint16(p + 28, true), xlen = cv.getUint16(p + 30, true), clen = cv.getUint16(p + 32, true);
        let off = cv.getUint32(p + 42, true);
        if (csize === 0xFFFFFFFF || usize === 0xFFFFFFFF || off === 0xFFFFFFFF){   // zip64 extra field: the sizes and offset that did not fit
          for (let x = p + 46 + nlen; x + 4 <= p + 46 + nlen + xlen; ){
            const id = cv.getUint16(x, true), len = cv.getUint16(x + 2, true);
            if (id === 1){
              let q = x + 4;
              if (usize === 0xFFFFFFFF){ q += 8; }
              if (csize === 0xFFFFFFFF){ csize = Number(cv.getBigUint64(q, true)); q += 8; }
              if (off === 0xFFFFFFFF){ off = Number(cv.getBigUint64(q, true)); }
              break;
            }
            x += 4 + len;
          }
        }
        if (method !== 0) throw new Error('compressed');
        entries.set(dec.decode(cd.subarray(p + 46, p + 46 + nlen)), { csize, off });
        p += 46 + nlen + xlen + clen;
      }
      const dataBlob = async (name) => {
        const en = entries.get(name);
        if (!en) return null;
        const lh = new DataView(await file.slice(en.off, en.off + 30).arrayBuffer());
        const start = en.off + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
        return file.slice(start, start + en.csize);
      };
      return {
        has: (name) => entries.has(name),
        blob: dataBlob,
        text: async (name) => { const b = await dataBlob(name); return b ? await b.text() : null; }
      };
    } catch (err){
      const JSZip = await loadJSZip();
      const zip = await JSZip.loadAsync(file);
      return {
        has: (name) => !!zip.file(name),
        blob: async (name) => { const f = zip.file(name); return f ? await f.async('blob') : null; },
        text: async (name) => { const f = zip.file(name); return f ? await f.async('string') : null; }
      };
    }
  }

  async function importLibraryBackup(file){
    const btn = document.getElementById('storage-import-btn');
    const originalLabel = btn ? btn.textContent : '';
    if (btn){ btn.disabled = true; btn.textContent = 'Restoring…'; }
    try {
      const zip = await openBackupZip(file);
      if (!zip.has('manifest.json')) throw new Error('Invalid backup file');
      const manifest = JSON.parse(await zip.text('manifest.json'));
      let restored = 0, failed = 0, done = 0;
      const total = (manifest.tracks || []).length;
      for (const m of (manifest.tracks || [])){
        if (btn) btn.textContent = 'Restoring ' + (++done) + '/' + total + '…';
        await backupPause(backupThrottleMs() * 2);
        if (tracks.some(t => t.dbId === m.dbId)) continue;            // already here: do not store its bytes a second time
        const mediaBlob = (m.mediaFile && zip.has(m.mediaFile)) ? await zip.blob(m.mediaFile) : null;
        if (!mediaBlob && m.remoteUrl && !m.mediaFile){                // a web stream: the link is all there is
          tracks.push({ dbId: m.dbId, artDbId: null, url: m.remoteUrl, artUrl: null, kind: m.kind, ext: m.ext, title: m.title, artist: m.artist,
            duration: m.duration, size: m.size, width: m.width, height: m.height, playlistIds: m.playlistIds || [], album: m.album || '',
            genre: m.genre || '', trackNo: m.trackNo || null, disc: m.disc || null, year: m.year || null, folder: m.folder || '',
            fileName: m.fileName || null, remoteUrl: m.remoteUrl });
          restored++; continue;
        }
        if (!mediaBlob){ failed++; continue; }
        const ok = await persistTrackBytes(m.dbId, mediaBlob, m.title);
        await backupPause(backupThrottleMs());
        if (!ok){ failed++; continue; }
        let artUrl = null;
        if (m.artFile){
          const artBlob = zip.has(m.artFile) ? await zip.blob(m.artFile) : null;
          if (artBlob){
            await persistTrackBytes(m.artDbId, artBlob, m.title + ' artwork');
            artUrl = URL.createObjectURL(artBlob);
          }
        }
        if (tracks.some(t => t.dbId === m.dbId)) continue;
        tracks.push({
          dbId: m.dbId, artDbId: m.artDbId || null, url: URL.createObjectURL(mediaBlob), artUrl,
          kind: m.kind, ext: m.ext, title: m.title, artist: m.artist, duration: m.duration,
          size: m.size, width: m.width, height: m.height, playlistIds: m.playlistIds || [],
          stem: m.stem || undefined, stemOf: m.stemOf || null, stemSrc: m.stemSrc || null,
          album: m.album || '', genre: m.genre || '', trackNo: m.trackNo || null, disc: m.disc || null, year: m.year || null,
          folder: m.folder || '', fileName: m.fileName || null, remoteUrl: m.remoteUrl || null,
          convertedFromVideo: !!m.convertedFromVideo,
          _origExt: m.convertedFromVideo ? (m.origExt || 'mp4') : undefined, _origArtist: m.convertedFromVideo ? (m.origArtist != null ? m.origArtist : 'Video') : undefined,
          _origWidth: m.convertedFromVideo ? (m.origWidth != null ? m.origWidth : null) : undefined,
          _origHeight: m.convertedFromVideo ? (m.origHeight != null ? m.origHeight : null) : undefined
        });
        restored++;
      }
      if (btn) btn.textContent = 'Finishing…';
      await backupPause(0);
      // Each closing step is guarded on its own, so one failing screen refresh can no longer leave the restore hanging on the last track.
      const step = fn => { try { fn(); } catch(err){ console.error('restore finish step failed', err); } };
      if (manifest.playlists && Array.isArray(manifest.playlists)){
        manifest.playlists.forEach(p => {
          if (!playlists.some(existing => existing.id === p.id)) playlists.push(p);
        });
        step(savePlaylists);
        step(renderPlaylistsManager);
      }
      step(saveLibraryMeta);
      step(renderPlaylist);
      step(renderPlaylistViewSelect);
      step(refreshStorageEstimate);
      showToast('Restored ' + restored + ' track' + (restored === 1 ? '' : 's') + (failed ? (', ' + failed + ' failed') : '') + '.', failed ? 'warn' : undefined);
      // Settings and progress from the same backup (newer backups carry them). The track and playlist lists were just
      // merged above, so those two are left alone. Applying needs a reload, so it asks first.
      if (zip.has('settings.json')){
        let sdata = null;
        try { const sj = JSON.parse(await zip.text('settings.json')); sdata = sj && typeof sj.data === 'object' ? sj.data : null; } catch(e){ if (typeof ppCaught === "function") ppCaught(e); }
        if (sdata && Object.keys(sdata).length && window.confirm('This backup also has your settings and progress (EQ, per-song settings, loops, XP and more). Restore those too? The app will reload.')){
          const n = progressBackupApply(sdata, [PLAYLIST_KEY, PLAYLISTS_KEY]);
          if (n){
            showToast('Settings and progress restored. Reloading\u2026');
            window.__ppSkipUnloadSave = true;
            setTimeout(() => location.reload(), 900);
          }
        }
      }
    } catch(e){
      showToast('Restore failed: ' + (e && e.message ? e.message : 'invalid file'), 'error');
    } finally {
      if (btn){ btn.disabled = false; btn.textContent = originalLabel; }
    }
  }

