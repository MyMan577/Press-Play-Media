  // ---------- Helpers ----------
  function fmtTime(s){
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s/60);
    const sec = Math.floor(s%60).toString().padStart(2,'0');
    return `${m}:${sec}`;
  }

  function updateSeekFill(){
    const pct = seek.max > 0 ? (seek.value/seek.max)*100 : 0;
    seek.style.setProperty('--seek-pct', pct + '%');
  }

  // Line icons for the song buttons (Library rows and the Home playlist page)
  const ppSvgI = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const TRK_IC = {
    conv: ppSvgI('<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'),
    rev: ppSvgI('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>'),
    pl: ppSvgI('<path d="M4 6h12M4 12h12M4 18h8M18 15v6M15 18h6"/>'),
    thumb: ppSvgI('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
    edit: ppSvgI('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>'),
    rm: ppSvgI('<path d="M6 6l12 12M18 6L6 18"/>')
  };
  window.__ppTrkIcons = TRK_IC;
  // "Hidden until tapped": the first tap on a row's button area only shows its buttons; tapping elsewhere hides them again.
  document.addEventListener('click', e => {
    if (document.body.getAttribute('data-lsl-acts') !== 'tap') return;
    const box = e.target.closest && e.target.closest('#playlist .track-detailed-actions, .ph-trk-acts');
    document.querySelectorAll('.acts-open').forEach(b => { if (b !== box) b.classList.remove('acts-open'); });
    if (box && !box.classList.contains('acts-open')){ box.classList.add('acts-open'); e.stopPropagation(); e.preventDefault(); }
  }, true);
    // Rebuilding the list empties it for a moment, which can throw the page back to the top. When the same list is
  // redrawn (a song opened, moved, added to a playlist, edited), put every scroller around it back where it was.
  let ppListShown = null;
  function renderPlaylist(){
    const spots = [];
    for (let el = playlistEl; el; el = el.parentElement) if (el.scrollTop > 0) spots.push([el, el.scrollTop]);
    buildPlaylist();
    const br = ppBrowseActive(effectiveView() === STEMS_VIEW);
    const shown = JSON.stringify([effectiveView(), br && br.mode, br && br.key, trackSearchQuery]);
    if (shown === ppListShown) for (const [el, y] of spots) if (el.scrollTop !== y) el.scrollTop = y;
    ppListShown = shown;
  }
  function buildPlaylist(){
    if (window.__ppOnChange) window.__ppOnChange();
    if (selectMode){
      for (const st of [...selectedTracks]) if (!tracks.includes(st)) selectedTracks.delete(st);
      if (selectedTracks.size === 0) exitSelectMode();
    }
    playlistEl.innerHTML = '';
    const libCount = tracks.filter(t => !t.stem).length;
    const curView = effectiveView(), stemsView = curView === STEMS_VIEW;
    ppSyncBrowseRow(stemsView);
    if (tracks.length === 0 || (libCount === 0 && curView === '__all__')){
      playlistEl.appendChild(emptyState);
      trackCount.textContent = tracks.length === 0 ? 'No tracks loaded' : 'No tracks loaded · ' + (tracks.length) + ' split';
      return;
    }

    let indices = tracks.map((_, i) => i);
    const filteringByPlaylist = curView !== '__all__';
    const activePl = (filteringByPlaylist && !stemsView) ? playlists.find(p => p.id === curView) : null;
    if (stemsView){
      indices = indices.filter(i => tracks[i].stem);
    } else if (filteringByPlaylist){
      indices = indices.filter(i => (tracks[i].playlistIds||[]).includes(curView));
      indices = orderIndicesForPlaylist(indices, activePl);
    } else {
      indices = indices.filter(i => !tracks[i].stem);
    }
    // Albums / Artists / Genres / Folders: either the list of groups, or the tracks of the one that was opened.
    const br = ppBrowseActive(stemsView);
    if (br && br.key != null){
      const inGroup = indices.filter(i => ppInGroup(tracks[i], br.mode, br.key));
      if (inGroup.length) indices = inGroup; else br.key = null;   // the group is gone (its last track was removed)
    }
    if (br && br.key == null){ selectContextIndices = []; dragScopeIndices = []; markActiveSort(); ppRenderGroups(indices, br.mode); return; }
    // Snapshot the playlist-ordered indices before the search box narrows
    // things down further - this is the actual queue a click should start
    // playing through, so a track started mid-search still plays out the
    // whole playlist afterward rather than just the search results.
    // Title/artist/duration sorts are a view over the saved order, never a
    // rewrite of it, so "Default order" always brings the original back.
    const sortMode = activeSortMode();
    if (sortMode){
      const cmp = sortCompareFor(sortMode);
      indices = indices.slice().sort((a, b) => cmp(tracks[a], tracks[b]));
    } else if (br && br.mode === 'albums'){
      indices = indices.map((i, n) => [i, n]).sort((a, b) => ppAlbumOrder(tracks[a[0]], tracks[b[0]]) || (a[1] - b[1])).map(x => x[0]);
    }
    markActiveSort();
    const contextIndices = indices.slice();
    selectContextIndices = contextIndices;
    if (br) playlistEl.appendChild(ppGroupHeader(br, contextIndices));
    const searching = trackSearchQuery.length > 0;
    if (searching){
      indices = indices.filter(i => {
        const t = tracks[i];
        const hay = (t.title + ' ' + t.artist + ' ' + (window.__ppTagText ? window.__ppTagText(t.dbId) : '')).toLowerCase();
        return trackSearchQuery.split(/\s+/).every(w => hay.includes(w));
      });
    }

    trackCount.textContent = stemsView
      ? `${indices.length}${searching ? ' of ' + tracks.filter(t => t.stem).length : ''} split track${indices.length!==1?'s':''}`
      : (filteringByPlaylist || searching)
        ? `${indices.length} of ${libCount} track${libCount>1?'s':''}`
        : `${libCount} track${libCount>1?'s':''}`;
    if (br && !searching) trackCount.textContent = `${indices.length} track${indices.length!==1?'s':''}`;
    if (sortMode) trackCount.textContent += ` · sorted by ${sortMode}`;

    if (indices.length === 0){
      const empty = document.createElement('div');
      empty.className = 'playlist-filter-empty';
      empty.textContent = searching
        ? `No tracks match “${trackSearchInput.value.trim()}”.`
        : 'No tracks in this playlist yet. Use the 🗂️ icon on a track to add one.';
      playlistEl.appendChild(empty);
      return;
    }

    // Reordering by drag needs a stable, unambiguous list of positions -
    // that holds for the full library or a single playlist, just not
    // while a text search is narrowing things down.
    if (stemsView && stemSections){          // keep each song's stems together, groups in order of first appearance
      const order = new Map(); indices.forEach(i => { const k = stemKey(tracks[i]); if (!order.has(k)) order.set(k, order.size); });
      indices = indices.map((i, n) => [i, n]).sort((a, b) => (order.get(stemKey(tracks[a[0]])) - order.get(stemKey(tracks[b[0]]))) || (a[1] - b[1])).map(x => x[0]);
    }
    let lastStemKey = null, stemSecHidden = false;
    const dragEnabled = !searching && !sortMode && !stemsView && !br;
    dragScopeIndices = indices;
    dragScopePlaylist = filteringByPlaylist ? activePl : null;

    const buildRow = (i, pos) => {
      const t = tracks[i];
      const row = document.createElement('div');
      row.className = 'track' + (i === currentIndex ? ' active' : '') + (detailedPlaylistMode ? ' detailed' : '');
      row.dataset.dragIdx = i;
      if (selectedTracks.has(t)) row.classList.add('selected');
      const typeIcon = t.kind === 'video'
        ? '<svg class="track-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3"/></svg>'
        : '<svg class="track-type-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
      const dragHandle = dragEnabled ? `<span class="track-drag-handle" title="Drag to reorder">⠿</span>` : '';

      if (detailedPlaylistMode){
        const thumbInner = t._artLazy ? '<img data-lazy-art alt="" decoding="async">'   // cover made when it scrolls near
          : t.artUrl ? `<img src="${t.artUrl}" alt="" loading="lazy" decoding="async">` : typeIcon;
        const metaLine = buildTrackMetaLine(t);
        const removeTitle = filteringByPlaylist ? 'Remove from this playlist' : 'Remove';
        const hasPl = (t.playlistIds||[]).length > 0;
        row.innerHTML = `
          ${dragHandle}
          <span class="track-num">${pos+1}</span>
          <div class="track-thumb">${thumbInner}</div>
          <div class="track-info">
            <div class="track-title marquee"><span class="marquee-track">${escapeHtml(t.title)}</span></div>
            <div class="track-artist">${escapeHtml(t.artist)}</div>
            ${metaLine ? `<div class="track-meta">${metaLine}</div>` : ''}
          </div>
          <div class="track-detailed-actions">
            ${t.kind === 'video' ? `<span class="track-convert-btn" data-idx="${i}" title="Convert to MP3 (audio only)">${TRK_IC.conv}</span>` : ''}
            ${t.convertedFromVideo ? `<span class="track-revert-btn" data-idx="${i}" title="Revert to video">${TRK_IC.rev}</span>` : ''}
            <span class="track-pl-btn${hasPl ? ' has-playlists' : ''}" data-idx="${i}" title="Add to playlist">${TRK_IC.pl}</span>
            <span class="track-thumb-btn" data-idx="${i}" title="Change thumbnail">${TRK_IC.thumb}</span>
            <span class="track-edit-btn" data-idx="${i}" title="Edit title/artist">${TRK_IC.edit}</span>
            <span class="track-remove" data-idx="${i}" title="${removeTitle}">${TRK_IC.rm}</span>
          </div>
        `;
        if (t._artLazy) ppObserveArt(row.querySelector('img[data-lazy-art]'), t);
      } else {
        row.innerHTML = `
          ${dragHandle}
          <span class="track-num">${pos+1}</span>
          ${typeIcon}
          <div class="track-info">
            <div class="track-title marquee"><span class="marquee-track">${escapeHtml(t.title)}</span></div>
            <div class="track-artist">${escapeHtml(t.artist)}</div>
          </div>
          <span class="track-dur">${t.duration ? fmtTime(t.duration) : ''}</span>
          <div class="track-detailed-actions">
          ${t.kind === 'video' ? `<span class="track-convert-btn" data-idx="${i}" title="Convert to MP3 (audio only)">${TRK_IC.conv}</span>` : ''}
          ${t.convertedFromVideo ? `<span class="track-revert-btn" data-idx="${i}" title="Revert to video">${TRK_IC.rev}</span>` : ''}
          <span class="track-pl-btn${(t.playlistIds||[]).length ? ' has-playlists' : ''}" data-idx="${i}" title="Add to playlist">${TRK_IC.pl}</span>
          <span class="track-thumb-btn" data-idx="${i}" title="Change thumbnail">${TRK_IC.thumb}</span>
          <span class="track-edit-btn" data-idx="${i}" title="Edit title/artist">${TRK_IC.edit}</span>
          <span class="track-remove" data-idx="${i}" title="Remove">${TRK_IC.rm}</span>
          </div>
        `;
      }

      const selCheck = document.createElement('span');
      selCheck.className = 'track-sel-check';
      row.insertBefore(selCheck, row.firstChild);

      row.addEventListener('click', (e) => {
        if (performance.now() < selectSuppressClickUntil) return;
        if (selectMode){ toggleSelected(t, row); return; }
        if (e.target.classList.contains('track-remove')
          || e.target.classList.contains('track-pl-btn')
          || e.target.classList.contains('track-edit-btn')
          || e.target.classList.contains('track-thumb-btn')
          || e.target.classList.contains('track-convert-btn')
          || e.target.classList.contains('track-revert-btn')
          || e.target.classList.contains('track-drag-handle')) return;
        playQueue = contextIndices;
        shuffleOrder = []; // rebuilt lazily against the new queue on next shuffle-advance
        loadTrack(i, true);
      });
      const convertBtn = row.querySelector('.track-convert-btn');
      if (convertBtn){
        convertBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          convertToMp3(i);
        });
      }
      const revertBtn = row.querySelector('.track-revert-btn');
      if (revertBtn){
        revertBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          revertToVideo(i);
        });
      }
      row.querySelector('.track-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        if (filteringByPlaylist) removeTrackFromPlaylist(i, activePlaylistView);
        else removeTrack(i);
      });
      const plBtn = row.querySelector('.track-pl-btn');
      if (plBtn){
        plBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openTrackPlPopover(plBtn, i);
        });
      }
      const editBtn = row.querySelector('.track-edit-btn');
      if (editBtn){
        editBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openTrackEditPopover(editBtn, i);
        });
      }
      const thumbBtn = row.querySelector('.track-thumb-btn');
      if (thumbBtn){
        thumbBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openThumbnailModal(i);
        });
      }
      attachDragHandlers(row, i);
      attachSelectHandlers(row, t);
      if (stemsView && stemSections){
        const k = stemKey(t);
        if (k !== lastStemKey){
          lastStemKey = k;
          const n = indices.filter(j => stemKey(tracks[j]) === k).length;
          stemSecHidden = stemCollapsed.has(k);
          const head = document.createElement('div');
          head.className = 'stem-section-head';
          head.innerHTML = `<span class="stem-section-caret">${stemSecHidden ? '\u25b8' : '\u25be'}</span><span class="stem-section-name">${escapeHtml(t.stemSrc || 'Other splits')}</span><span class="stem-section-count">${n}</span>`;
          head.addEventListener('click', () => { if (stemCollapsed.has(k)) stemCollapsed.delete(k); else stemCollapsed.add(k); renderPlaylist(); });
          playlistEl.appendChild(head);
        }
        if (stemSecHidden) return;
      }
      playlistEl.appendChild(row);
    };
    ppBuildRows(indices, buildRow);
    updateSelectBar();
    // Measure after layout so scrollWidth is accurate.
    // One pass at most is ever waiting. Frames do not run while the app is in the background, and the list is rebuilt
    // on every track change there, so these passes used to pile up (one per rebuild) and all ran at once on coming
    // back: the app looked frozen for a while after music had played with the screen off.
    if (!marqueePassQueued){
      marqueePassQueued = true;
      requestAnimationFrame(() => { marqueePassQueued = false; setupMarquees(playlistEl.querySelectorAll('.marquee')); });
    }
  }
  var marqueePassQueued = false;   // var: the list can be drawn before this line is reached
  // Building the Library's rows. While the Library is on screen they are all built at once, as always (building them in
  // steps there would make the list jump under the finger). While it is hidden (Home, the player, a page) they are built
  // in small steps with a pause between, so taps and the screen that IS showing are not held up: building 3000 rows in
  // one go blocked the app for a long while at every start and at every track change. Opening the Library while steps
  // are still waiting builds the rest straight away. A newer drawing of the list stops an older one's steps.
  var ppRowsGen = 0, ppRowsRest = null;   // var: the list can be drawn before this line is reached
  function ppBuildRows(list, build){
    const gen = ppRowsGen = (ppRowsGen || 0) + 1, STEP = 150;   // || 0: may run before the var line above has
    ppRowsRest = null;
    // While the loading screen is up (window.__ppLoading, from loader-finish.js; not yet set while the page itself is
    // still loading) it covers everything: build them all at once, so it is done before the app can be touched.
    const loading = document.readyState === 'loading' || window.__ppLoading !== false;
    const shown = !loading && (!playlistEl.checkVisibility || playlistEl.checkVisibility({ visibilityProperty: true }));
    if (loading || shown || list.length <= STEP){ list.forEach(build); return; }
    let at = 0;
    const step = (all) => {
      if (gen !== ppRowsGen) return;
      const end = all ? list.length : Math.min(list.length, at + STEP);
      for (; at < end; at++) build(list[at], at);
      if (at < list.length){ ppRowsRest = () => step(true); setTimeout(step, 0); }
      else {
        ppRowsRest = null;
        if (!marqueePassQueued){ marqueePassQueued = true; requestAnimationFrame(() => { marqueePassQueued = false; setupMarquees(playlistEl.querySelectorAll('.marquee')); }); }
      }
    };
    step(false);
    ppWatchRowsShown();
  }
  var ppRowsWatch = null;
  function ppWatchRowsShown(){
    if (ppRowsWatch) return;
    // The Library comes into view through the view / page / player attributes on <body>.
    ppRowsWatch = new MutationObserver(() => {
      if (!ppRowsRest) return;
      if (!playlistEl.checkVisibility || playlistEl.checkVisibility({ visibilityProperty: true })) ppRowsRest();
    });
    ppRowsWatch.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-pl-view', 'data-pw-page', 'data-pl-player'] });
    // The app opened straight onto the Library: finish it as soon as the page is ready.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => {
      if (ppRowsRest && (!playlistEl.checkVisibility || playlistEl.checkVisibility({ visibilityProperty: true }))) ppRowsRest();
    }, { once: true });
  }
  // Only rows that are (nearly) on screen are measured, when they get there: measuring a whole big library at once
  // laid out every row of it, which took seconds on a phone at every start. Within a batch every row is measured
  // first and only then changed: measuring and changing row by row made the page lay itself out again for each row.
  var marqueeObserver = null, marqueeWaiting = new Set();
  function setupMarquees(list){
    if (!('IntersectionObserver' in window)){ measureMarquees(Array.from(list)); return; }
    if (!marqueeObserver) marqueeObserver = new IntersectionObserver(entries => {
      const seen = entries.filter(e => e.isIntersecting).map(e => e.target);
      seen.forEach(c => { marqueeObserver.unobserve(c); marqueeWaiting.delete(c); });
      if (seen.length) measureMarquees(seen);
    }, { rootMargin: '300px 0px' });
    // Rows of an earlier drawing of the list that never came on screen: stop watching them.
    marqueeWaiting.forEach(c => { if (!c.isConnected){ marqueeObserver.unobserve(c); marqueeWaiting.delete(c); } });
    list.forEach(c => { marqueeWaiting.add(c); marqueeObserver.observe(c); });
  }
  function measureMarquees(list){
    const jobs = [];
    list.forEach(c => { const tr = c.querySelector('.marquee-track'); if (tr) jobs.push([c, tr.scrollWidth - c.clientWidth]); });
    jobs.forEach(j => applyMarquee(j[0], j[1]));
  }

  // ---------- Shared marquee helper ----------
  // Applies a slow back-and-forth scroll to any .marquee > .marquee-track
  // whose content overflows its container. No-ops (and cleans up) otherwise.
  function setupMarquee(container){
    const track = container.querySelector('.marquee-track');
    if (!track) return;
    applyMarquee(container, track.scrollWidth - container.clientWidth);
  }
  function applyMarquee(container, overflow){
    if (overflow > 2){
      const distance = overflow + 4; // small buffer past the edge
      const duration = Math.max(4, distance / 22); // ~22px/sec, floor for short overflows
      container.style.setProperty('--marquee-shift', `-${distance}px`);
      container.style.setProperty('--marquee-duration', `${duration}s`);
      container.classList.add('marquee-active');
    } else {
      container.classList.remove('marquee-active');
      container.style.removeProperty('--marquee-shift');
      container.style.removeProperty('--marquee-duration');
    }
  }

  function escapeHtml(s){
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ---------- Drag-to-reorder ----------
  // Pointer Events (not native HTML5 drag-and-drop) so this works with
  // touch as well as mouse - plain HTML5 DnD largely doesn't fire from
  // touch input on mobile browsers, and this player is used on mobile.
  let dragFromIndex = null;
  let dragActive = false;
  let dragoverRow = null;
  let dragInsertAfter = false;
  let dragScopeIndices = [];   // absolute track indices, in the order currently displayed
  let dragScopePlaylist = null; // the playlist object being viewed, or null for "All tracks"

  // Auto-scroll while dragging near the top/bottom edge of the list.
  // Speed ramps up the longer the finger/pointer is held over the edge,
  // reaching full speed after AUTOSCROLL_RAMP_MS.
  const dragScrollContainer = document.getElementById('sidebar-pane-playlist');
  const AUTOSCROLL_EDGE = 10;
  const AUTOSCROLL_MIN_SPEED = 1.5;
  const AUTOSCROLL_MAX_SPEED = 9;
  const AUTOSCROLL_RAMP_MS = 3000;
  let dragClientX = 0;
  let dragClientY = 0;
  let autoScrollDirection = 0;
  let autoScrollHeldSince = null;
  let autoScrollRAF = null;

  // In the normal layout the playlist pane scrolls. In the media player layout the
  // pane is overflow:visible and the whole #sidebar scrolls instead, with a docked
  // tab bar / mini-player covering its bottom, so that is the container (and the
  // visible area) the edge check has to use.
  const sidebarScrollEl = document.getElementById('sidebar');
  function getDragScroller(){
    return document.body.classList.contains('player-layout') ? sidebarScrollEl : dragScrollContainer;
  }
  function getAutoScrollZone(){
    const scroller = getDragScroller();
    const rect = scroller.getBoundingClientRect();
    if (!document.body.classList.contains('player-layout')){
      return { scroller, top: rect.top + AUTOSCROLL_EDGE, bottom: rect.bottom - AUTOSCROLL_EDGE };
    }
    const EDGE = 64; // wider zone: a thumb covers the 10px strip used on desktop
    let bottomLimit = rect.bottom;
    const mini = document.getElementById('pl-mini');
    if (mini && mini.getClientRects().length){
      bottomLimit = Math.min(bottomLimit, mini.getBoundingClientRect().top);
    }
    return { scroller, top: rect.top + EDGE, bottom: bottomLimit - EDGE };
  }

  function clearDragIndicators(){
    playlistEl.querySelectorAll('.drag-target-before, .drag-target-after').forEach(el => {
      el.classList.remove('drag-target-before', 'drag-target-after');
    });
  }

  function updateDragTarget(clientX, clientY, draggedRow){
    if (dragSlide){ moveSlide(draggedRow, clientY); return; }
    const target = document.elementFromPoint(clientX, clientY);
    const targetRow = target ? target.closest('.track') : null;
    clearDragIndicators();
    if (targetRow && targetRow !== draggedRow && playlistEl.contains(targetRow)){
      const rect = targetRow.getBoundingClientRect();
      const before = clientY < rect.top + rect.height / 2;
      targetRow.classList.add(before ? 'drag-target-before' : 'drag-target-after');
      dragoverRow = targetRow;
      dragInsertAfter = !before;
    } else {
      dragoverRow = null;
    }
  }

  function autoScrollStep(draggedRow){
    if (!dragActive){ autoScrollRAF = null; autoScrollHeldSince = null; autoScrollDirection = 0; return; }
    const zone = getAutoScrollZone();
    const scroller = zone.scroller;
    if (dragClientY < zone.top) autoScrollDirection = -1;
    else if (dragClientY > zone.bottom) autoScrollDirection = 1;
    else autoScrollDirection = 0;

    if (autoScrollDirection !== 0){
      if (autoScrollHeldSince == null) autoScrollHeldSince = performance.now();
      const heldMs = performance.now() - autoScrollHeldSince;
      const ramp = Math.pow(Math.min(1, heldMs / AUTOSCROLL_RAMP_MS), 2);
      const speed = AUTOSCROLL_MIN_SPEED + (AUTOSCROLL_MAX_SPEED - AUTOSCROLL_MIN_SPEED) * ramp;
      const before = scroller.scrollTop;
      scroller.scrollTop += speed * autoScrollDirection;
      // Content shifted under a possibly-stationary pointer, so recheck the drop target.
      if (scroller.scrollTop !== before){
        updateDragTarget(dragClientX, dragClientY, draggedRow);
      }
    } else {
      autoScrollHeldSince = null;
    }
    autoScrollRAF = requestAnimationFrame(() => autoScrollStep(draggedRow));
  }

  // Smooth reordering for one-column lists: the held row rides under the finger and the others slide out of its way.
  // Grids keep the plain drop markers.
  let dragSlide = null, dragSettling = false;
  function startSlide(row, y){
    const rows = [...playlistEl.querySelectorAll('.track')];
    const boxes = rows.map(r => r.getBoundingClientRect());
    const from = rows.indexOf(row);
    if (from < 0 || boxes.some(b => Math.abs(b.left - boxes[0].left) > 4)) return null;
    const step = rows.length < 2 ? 0 : from < rows.length - 1 ? boxes[from + 1].top - boxes[from].top : boxes[from].top - boxes[from - 1].top;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    rows.forEach(r => { if (r !== row) r.style.transition = calm ? 'none' : 'transform .18s cubic-bezier(.2,.8,.2,1)'; });
    row.style.transition = 'none';
    const scroller = getDragScroller();
    return { rows, boxes, from, to: from, step, y, scroller, top: scroller.scrollTop, calm };
  }
  function moveSlide(row, clientY){
    const g = dragSlide, dy = clientY - g.y + g.scroller.scrollTop - g.top;
    row.style.transform = 'translateY(' + dy + 'px) scale(1.02)';
    const own = g.boxes[g.from], mid = own.top + own.height / 2 + dy;
    let to = 0;
    g.boxes.forEach((b, k) => { if (k !== g.from && b.top + b.height / 2 < mid) to++; });
    g.to = to;
    g.rows.forEach((r, k) => {
      if (r === row) return;
      const shift = (k > g.from && k <= to) ? -g.step : (k < g.from && k >= to) ? g.step : 0;
      r.style.transform = shift ? 'translateY(' + shift + 'px)' : '';
    });
    dragoverRow = to === g.from ? null : g.rows[to];
    dragInsertAfter = to > g.from;
  }
  function endSlide(row, done){
    const g = dragSlide; dragSlide = null;
    const rest = g.to === g.from ? 0 : g.boxes[g.to].top - g.boxes[g.from].top + (g.to > g.from ? g.boxes[g.to].height - g.boxes[g.from].height : 0);
    dragSettling = true;
    row.style.transition = g.calm ? 'none' : 'transform .16s ease-out';
    row.style.transform = 'translateY(' + rest + 'px)';
    setTimeout(() => {
      g.rows.forEach(r => { r.style.transition = ''; r.style.transform = ''; });
      row.classList.remove('dragging-row');
      dragSettling = false;
      done();
    }, g.calm ? 0 : 170);
  }

  function attachDragHandlers(row, i){
    const handle = row.querySelector('.track-drag-handle');
    if (!handle) return; // dragging disabled for this render (filtered/searching)

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (dragSettling) return;
      dragSlide = startSlide(row, e.clientY);
      dragFromIndex = i;
      dragActive = true;
      dragoverRow = null;
      dragClientX = e.clientX;
      dragClientY = e.clientY;
      autoScrollDirection = 0;
      autoScrollHeldSince = null;
      row.classList.add('dragging-row');
      document.body.classList.add('track-drag-active');
      try { handle.setPointerCapture(e.pointerId); } catch(err){ /* ignore */ }
      if (autoScrollRAF == null) autoScrollRAF = requestAnimationFrame(() => autoScrollStep(row));
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragActive) return;
      dragClientX = e.clientX;
      dragClientY = e.clientY;
      updateDragTarget(e.clientX, e.clientY, row);
    });

    function finishDrag(e){
      if (!dragActive) return;
      dragActive = false;
      if (autoScrollRAF != null){ cancelAnimationFrame(autoScrollRAF); autoScrollRAF = null; }
      autoScrollDirection = 0;
      autoScrollHeldSince = null;
      if (!dragSlide) row.classList.remove('dragging-row');
      document.body.classList.remove('track-drag-active');
      clearDragIndicators();
      try { handle.releasePointerCapture(e.pointerId); } catch(err){ /* ignore */ }
      const from = dragFromIndex, over = dragoverRow, after = dragInsertAfter, pl = dragScopePlaylist;
      const drop = () => {
        if (!over) return;
        const targetIdx = parseInt(over.dataset.dragIdx, 10);
        if (pl) reorderWithinPlaylist(from, targetIdx, after, pl);
        else reorderTrack(from, targetIdx, after);
      };
      if (dragSlide) endSlide(row, drop); else drop();
      dragFromIndex = null;
      dragoverRow = null;
    }
    handle.addEventListener('pointerup', finishDrag);
    handle.addEventListener('pointercancel', finishDrag);
  }

  function reorderTrack(fromIdx, targetIdx, after){
    if (fromIdx === targetIdx) return;
    const currentTrack = currentIndex !== -1 ? tracks[currentIndex] : null;
    const queuedTracks = playQueue.map(i => tracks[i]);
    const shuffledTracks = shuffleOrder.map(i => tracks[i]);
    const [moved] = tracks.splice(fromIdx, 1);
    let insertAt = targetIdx;
    if (fromIdx < targetIdx) insertAt -= 1; // account for the removed slot shifting later indices down
    if (after) insertAt += 1;
    insertAt = Math.max(0, Math.min(tracks.length, insertAt));
    tracks.splice(insertAt, 0, moved);
    if (currentTrack) currentIndex = tracks.indexOf(currentTrack);
    { const sameCtx = queueCtxArr === playQueue;   // same queue, re-pointed: not a new context for the queue board
      playQueue = queuedTracks.map(t => tracks.indexOf(t)).filter(i => i !== -1);
      if (sameCtx) queueCtxArr = playQueue; }
    shuffleOrder = shuffledTracks.map(t => tracks.indexOf(t)).filter(i => i !== -1);
    saveLibraryMeta();
    renderPlaylist();
  }

  // Reordering inside a single custom playlist doesn't touch the global
  // library order - it just records a per-playlist manual order (by
  // track dbId, since library order can change independently).
  function reorderWithinPlaylist(fromAbsIdx, targetAbsIdx, after, pl){
    if (fromAbsIdx === targetAbsIdx) return;
    const orderIds = dragScopeIndices.map(i => tracks[i].dbId);
    const fromDbId = tracks[fromAbsIdx].dbId;
    const targetDbId = tracks[targetAbsIdx].dbId;
    const fromPos = orderIds.indexOf(fromDbId);
    if (fromPos === -1) return;
    orderIds.splice(fromPos, 1);
    let targetPos = orderIds.indexOf(targetDbId);
    if (targetPos === -1) return;
    if (after) targetPos += 1;
    orderIds.splice(targetPos, 0, fromDbId);
    pl.order = orderIds;
    savePlaylists();
    renderPlaylist();
  }

