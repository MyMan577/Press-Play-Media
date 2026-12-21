/* Campaign Table cloud: Firebase (Auth + Firestore) behind the same small database interface the app uses
   inside Claude, so the saving and table-sharing code runs unchanged on either.

   CTCloud.ready()        -> Promise<{uid, email, anon}|null>  loads Firebase, restores the sign-in or signs in anonymously
   CTCloud.user()         -> the same object, or null before ready
   CTCloud.db             -> { collection(path), doc(path) }   (see below)
   CTCloud.signIn(email, password) / signUp(email, password) / signOut() / reset(email)
   CTCloud.onUser(fn)     -> calls fn(user) after every sign-in change

   db.collection(path).doc(id) / db.doc(path):  get() -> {exists, id, data(), metadata:{fromCache}},  set(obj), delete(), watch(fn)
   db.collection(path).orderBy(field, dir).limit(n).onSnapshot(fn, err) and db.collection(path).onSnapshot(fn, err):
     fn gets {docs:[{id, data()}]}; both return an unsubscribe function.

   A document holding a big {json:"..."} string (a whole campaign) is split over several documents, because
   Firestore keeps each document under 1 MiB: the first keeps {json: part 1, parts: n}, the rest are "<id>~1", "<id>~2"... */
(function(){
  'use strict';
  var CONFIG = {
    apiKey: 'AIzaSyCpivObCfE4wcb_0RjvZyHn8bZz0aIWakk',
    authDomain: 'pressplay-c2468.firebaseapp.com',
    projectId: 'pressplay-c2468',
    storageBucket: 'pressplay-c2468.firebasestorage.app',
    messagingSenderId: '628439936361',
    appId: '1:628439936361:web:41ea15fb66185b409a61f8'
  };
  var PART = 240000;   // characters per part: at most 4 bytes each in UTF-8, so a part stays under 1 MiB
  var BASE = (function(){ var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^\/]*$/, '') : 'lib/'; })();

  var F = null, app = null, auth = null, fs = null, U = null, readyP = null, subs = [], PARTS = {};
  function settle(p){ return Promise.race([p.then(function(){ return 'saved'; }), new Promise(function(ok){ setTimeout(function(){ ok('queued'); }, 2000); })]); }

  function load(){
    if (window.CTFB) return Promise.resolve(window.CTFB);
    return new Promise(function(ok, no){
      var s = document.createElement('script'); s.src = BASE + 'firebase.min.js';
      s.onload = function(){ window.CTFB ? ok(window.CTFB) : no(new Error('firebase')); };
      s.onerror = function(){ no(new Error('firebase')); };
      document.head.appendChild(s);
    });
  }
  function toUser(u){ return u ? { uid: u.uid, email: u.email || null, anon: !!u.isAnonymous } : null; }
  function setUser(u){ U = toUser(u); subs.forEach(function(fn){ try { fn(U); } catch(e){} }); }

  function init(){
    return load().then(function(lib){
      F = lib;
      app = F.initializeApp(CONFIG);
      // keep the sign-in across restarts (IndexedDB, then localStorage where IndexedDB is not allowed)
      auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
      // keep a copy of what was read and queue writes on the device, so the app keeps working offline
      var cache;
      try { cache = F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }); } catch(e){ cache = F.memoryLocalCache(); }
      try { fs = F.initializeFirestore(app, { localCache: cache }); }
      catch(e){ fs = F.initializeFirestore(app, { localCache: F.memoryLocalCache() }); }
      var emu = window.CT_FIREBASE_EMULATOR;   // tests only: {host, authPort, firestorePort}
      if (emu){
        F.connectAuthEmulator(auth, 'http://' + emu.host + ':' + emu.authPort, { disableWarnings: true });
        F.connectFirestoreEmulator(fs, emu.host, emu.firestorePort);
      }
      return new Promise(function(ok){
        var first = true;
        F.onAuthStateChanged(auth, function(u){
          if (u){ setUser(u); if (first){ first = false; ok(U); } return; }
          // nobody signed in: sign in anonymously, which is enough to join and use shared tables
          F.signInAnonymously(auth).catch(function(){ if (first){ first = false; ok(null); } });
        });
      });
    });
  }

  // Inside Press Play, its Settings > Privacy & internet switch "Campaign Table online" (and Offline mode) turn this off.
  function allowed(){ try { var P = window.parent !== window && window.parent.ppNet; return !P || P.ok('campaign'); } catch(e){ return true; } }
  function ready(){
    if (!allowed()) return Promise.resolve(null);
    if (!readyP) readyP = init().catch(function(){ readyP = null; return null; });
    return readyP;
  }

  // ---------- the database interface ----------
  function snapOf(s, data){
    return { exists: s.exists(), id: s.id, data: function(){ return data; }, metadata: { fromCache: s.metadata.fromCache, hasPendingWrites: s.metadata.hasPendingWrites } };
  }
  function docRef(path){
    var ref = F.doc(fs, path), parent = path.replace(/\/[^\/]+$/, ''), id = path.split('/').pop();
    function partRef(i){ return F.doc(fs, parent + '/' + id + '~' + i); }
    // how many parts the stored copy has: remembered from the last read or write, else read once (from the device copy when offline)
    function partsBefore(){
      if (PARTS[path] != null) return Promise.resolve(PARTS[path]);
      return F.getDoc(ref).then(function(o){ return o.exists() && o.data().parts > 1 ? o.data().parts : 0; }, function(){ return 0; });
    }
    function assemble(s){
      if (!s.exists()) { PARTS[path] = 0; return Promise.resolve(snapOf(s, undefined)); }
      var d = s.data();
      PARTS[path] = d && d.parts > 1 ? d.parts : 0;
      if (!d || !(d.parts > 1)) return Promise.resolve(snapOf(s, d));
      var reads = [];
      for (var i = 1; i < d.parts; i++) reads.push(F.getDoc(partRef(i)));
      return Promise.all(reads).then(function(ps){
        var json = d.json + ps.map(function(p){ return p.exists() ? (p.data().json || '') : ''; }).join('');
        var out = Object.assign({}, d, { json: json }); delete out.parts;
        return snapOf(s, out);
      });
    }
    return {
      get: function(){ return F.getDoc(ref).then(assemble); },
      // Resolves when the server has it, or with 'queued' after 2 s when offline: Firestore keeps the write on the
      // device and sends it once back online. Part counts are remembered, so a save costs no extra read.
      set: function(obj){
        obj = JSON.parse(JSON.stringify(obj));   // Firestore refuses undefined
        var parts = [];
        if (typeof obj.json === 'string' && obj.json.length > PART) for (var i = 0; i < obj.json.length; i += PART) parts.push(obj.json.slice(i, i + PART));
        var n = parts.length;
        return partsBefore().then(function(before){
          var b = F.writeBatch(fs);
          if (n) { b.set(ref, Object.assign({}, obj, { json: parts[0], parts: n })); for (var k = 1; k < n; k++) b.set(partRef(k), { json: parts[k] }); }
          else b.set(ref, obj);
          for (var j = Math.max(1, n); j < before; j++) b.delete(partRef(j));
          PARTS[path] = n;
          return settle(b.commit());
        });
      },
      delete: function(){
        return partsBefore().then(function(n){
          var b = F.writeBatch(fs); b.delete(ref); for (var i = 1; i < n; i++) b.delete(partRef(i)); PARTS[path] = 0; return settle(b.commit());
        });
      },
      // fn(snapshot) whenever the document changes, here or on another device
      watch: function(fn){
        return F.onSnapshot(ref, function(s){ assemble(s).then(fn, function(){}); }, function(){});
      }
    };
  }
  function querySnap(s){ return { docs: s.docs.map(function(d){ var v = d.data(); return { id: d.id, data: function(){ return v; } }; }) }; }
  function queryOf(path, cons){
    return {
      orderBy: function(f, dir){ return queryOf(path, cons.concat([F.orderBy(f, dir || 'asc')])); },
      limit: function(n){ return queryOf(path, cons.concat([F.limit(n)])); },
      onSnapshot: function(fn, err){
        return F.onSnapshot(F.query.apply(null, [F.collection(fs, path)].concat(cons)), function(s){ fn(querySnap(s)); }, err || function(){});
      }
    };
  }
  var db = {
    collection: function(path){
      var q = queryOf(path, []);
      q.doc = function(id){ return docRef(path + '/' + id); };
      return q;
    },
    doc: function(path){ return docRef(path); }
  };

  // ---------- accounts ----------
  function friendly(e){
    var c = (e && e.code) || '';
    var M = {
      'pp/off': 'Campaign Table online is switched off in Press Play (Settings, Privacy & internet).',
      'auth/invalid-email': 'That email address does not look right.',
      'auth/missing-password': 'Type a password.',
      'auth/weak-password': 'Use a password of at least 6 characters.',
      'auth/email-already-in-use': 'There is already an account with that email. Sign in instead.',
      'auth/credential-already-in-use': 'There is already an account with that email. Sign in instead.',
      'auth/invalid-credential': 'Wrong email or password.',
      'auth/wrong-password': 'Wrong email or password.',
      'auth/user-not-found': 'No account with that email. Make one first.',
      'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
      'auth/network-request-failed': 'No connection. Try again when you are online.',
      'auth/operation-not-allowed': 'Accounts are not switched on for this app yet.'
    };
    var err = new Error(M[c] || 'That did not work. Try again.'); err.code = c; return err;
  }
  function signIn(email, pw){
    return ready().then(function(u){ if (!u) throw { code: allowed() ? 'auth/network-request-failed' : 'pp/off' }; return F.signInWithEmailAndPassword(auth, String(email).trim(), pw); })
      .then(function(r){ setUser(r.user); return U; }, function(e){ throw friendly(e); });
  }
  // Making an account from an anonymous sign-in keeps the same user, so tables already joined stay joined.
  function signUp(email, pw){
    return ready().then(function(u){
      if (!u) throw { code: allowed() ? 'auth/network-request-failed' : 'pp/off' };
      var cur = auth.currentUser;
      if (cur && cur.isAnonymous) return F.linkWithCredential(cur, F.EmailAuthProvider.credential(String(email).trim(), pw));
      return F.createUserWithEmailAndPassword(auth, String(email).trim(), pw);
    }).then(function(r){ setUser(r.user); return U; }, function(e){ throw friendly(e); });
  }
  function signOut(){ return ready().then(function(u){ if (u) return F.signOut(auth); }); }
  function reset(email){
    return ready().then(function(u){ if (!u) throw { code: allowed() ? 'auth/network-request-failed' : 'pp/off' }; return F.sendPasswordResetEmail(auth, String(email).trim()); }).catch(function(e){ throw friendly(e); });
  }

  window.CTCloud = {
    ready: ready,
    user: function(){ return U; },
    off: function(){ return !allowed(); },
    // the Firebase web settings, which are public; lib/google.js reuses the key and project number for Google's file picker
    config: { apiKey: CONFIG.apiKey, projectId: CONFIG.projectId, messagingSenderId: CONFIG.messagingSenderId },
    db: db,
    signIn: signIn, signUp: signUp, signOut: signOut, reset: reset,
    onUser: function(fn){ subs.push(fn); }
  };
})();
