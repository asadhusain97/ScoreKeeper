/* Scorekeeper — game night score tracker.
   Plain JS, no build step. All data lives in localStorage on the device. */
(() => {
  'use strict';

  // ---------------------------------------------------------------- constants
  const KEY = 'scorekeeper.v2';
  const OLD_KEY = 'scorekeeper.v1';
  // Order matters: neighbours are checked for colour-blind separation as chart lines.
  const COLORS = ['#d7263d', '#2364d2', '#f08a24', '#0f9d8a', '#7b3fc4', '#e2569b', '#c99a1e', '#8a5a2b', '#5b6b7a', '#1d1b22'];
  const GAME_PRESETS = ['Cabo', 'Phase 10', 'Rummy'];
  const TARGETS = [50, 100, 250, 500];
  const TITLES = [
    'Certified card shark',
    'Supreme overlord of the deck',
    'Undisputed boss of the table',
    'Shuffle royalty',
    'The final boss of game night',
    'Professional trash talker, now with receipts',
    'Too good. Frankly suspicious.',
    'Ruler of the felt',
    'An absolute menace with a deck',
    'Champion of the known universe (this table)'
  ];
  const TIE_TITLES = [
    'Shared custody of the crown',
    'Co-champions. Nobody is happy about it.',
    'A tie. Rematch required by law.'
  ];
  const SPOON_LINES = [
    'Snacks are on you next time.',
    'A character-building performance.',
    'Bold strategy. Did not work.',
    'There is always the rematch.',
    'The cards simply did not love you tonight.'
  ];
  // Animal celebration GIFs hosted by GIPHY. If one fails to load we try the next.
  const GIFS = [
    't6Xs8TjV7YiHBoDGqf', 'oCcBoM5GLOp4GhyKBn', '2SYc7mttUnWWaqvWz8', 'Dg4TxjYikCpiGd7tYs',
    'l2bUfEDJAhJ3IarZ4M', 'ZXWZ6q1HYYpR6', 'wjcOOCvaUt8E2htAdf', 'ff8KmACQdpHVxRgQJr',
    'IZvx2hQzGyivExjSQo', 'kumJBjGBaFxas6LC6p', 'ZJPSFNLmADueHvzoZ8'
  ];
  const gifUrl = id => `https://media.giphy.com/media/${id}/giphy.gif`;

  // ---------------------------------------------------------------- helpers
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
  const fmt = n => String(Math.round(n * 100) / 100);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  const uniq = arr => arr.filter((x, i) => arr.findIndex(y => same(x, y)) === i);
  const clamp = n => Math.max(0, Math.min(100, n));
  const initial = name => (String(name || '?').trim()[0] || '?').toUpperCase();
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const joinNames = list => list.length < 2 ? (list[0] || '') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];

  const svg = (d, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    back: svg('<path d="M15 18l-6-6 6-6"/>'),
    next: svg('<path d="M9 6l6 6-6 6"/>'),
    home: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
    more: svg('<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>'),
    pin: svg('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    crown: svg('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="currentColor" stroke="none"/>'),
    edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>'),
    flag: svg('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    download: svg('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    upload: svg('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
    share: svg('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/>'),
    shuffle: svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>')
  };
  const MARK = `<svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="7" width="15" height="21" rx="3" transform="rotate(-14 11.5 17.5)" fill="#f2b33d"/><g transform="rotate(8 19 15)"><rect x="12" y="4" width="15" height="21" rx="3" fill="#fffdf7"/><path d="M19.5 11.6c-.9-1.7-3.5-1.3-3.5.8 0 1.7 2 3.1 3.5 4.5 1.5-1.4 3.5-2.8 3.5-4.5 0-2.1-2.6-2.5-3.5-.8z" fill="#d7263d"/></g></svg>`;
  const SHADES = `<svg class="shades" viewBox="0 0 64 15" aria-hidden="true" shape-rendering="crispEdges"><g fill="#111"><rect x="0" y="0" width="64" height="3"/><rect x="3" y="3" width="25" height="6"/><rect x="5" y="9" width="21" height="2"/><rect x="8" y="11" width="15" height="2"/><rect x="36" y="3" width="25" height="6"/><rect x="38" y="9" width="21" height="2"/><rect x="41" y="11" width="15" height="2"/></g><g fill="#fff"><rect x="7" y="4" width="3" height="2"/><rect x="10" y="6" width="3" height="2"/><rect x="40" y="4" width="3" height="2"/><rect x="43" y="6" width="3" height="2"/></g></svg>`;

  const chip = (p, cls = '') => `<span class="chip ${cls}" style="--c:${esc(p.color)}" aria-hidden="true"><b>${esc(initial(p.name))}</b></span>`;

  // dates
  const pad2 = n => String(n).padStart(2, '0');
  const toLocalInput = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const fmtTime = ms => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const fmtFull = ms => new Date(ms).toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const fmtMonth = ms => new Date(ms).toLocaleDateString(undefined, { month: 'short' });
  const fmtWeekdayTime = ms => new Date(ms).toLocaleDateString(undefined, { weekday: 'long' }) + ', ' + fmtTime(ms);
  const partOfDay = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'this morning' : h >= 12 && h < 17 ? 'this afternoon' : 'tonight'; };
  const duration = (a, b) => {
    const m = Math.max(1, Math.round((b - a) / 60000));
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} hr ${r} min` : `${h} hr`;
  };

  // ---------------------------------------------------------------- state
  const blank = () => ({ v: 2, current: null, games: [], draft: null, known: { names: [], places: [], games: [] } });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = Object.assign(blank(), JSON.parse(raw));
        s.known = Object.assign(blank().known, s.known || {});
        return s;
      }
    } catch (e) {}
    const s = blank();
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
      if (old) migrate(old, s);
    } catch (e) {}
    return s;
  }

  // Bring games over from the first version of the app.
  function migrate(o, s) {
    s.known.names = (o.knownNames || []).slice(0, 30);
    (o.history || []).forEach(h => {
      const players = (h.scores || []).map((sc, i) => ({ id: uid(), name: sc.name, color: COLORS[i % COLORS.length] }));
      const round = { id: uid(), at: h.at, scores: {} };
      players.forEach((p, i) => { round.scores[p.id] = h.scores[i].total; });
      s.games.push({
        id: uid(), name: h.name || 'Game night', notes: '', place: '', when: h.at, startedAt: h.at, endedAt: h.at,
        target: h.target || 0, mode: h.mode || 'high', players, rounds: [round], legacy: true, legacyRounds: h.rounds,
        status: 'done', title: pick(TITLES), spoonLine: pick(SPOON_LINES), gif: Math.floor(Math.random() * GIFS.length)
      });
    });
    if (o.players && o.players.length && o.rounds && o.rounds.length) {
      const t = o.startedAt || Date.now();
      s.current = {
        id: uid(), name: o.gameName || 'Game night', notes: '', place: '', when: t, startedAt: t,
        target: o.target || 0, mode: o.mode || 'high', players: o.players.map(p => ({ ...p })), rounds: o.rounds, status: 'live'
      };
    }
  }

  let S = load();
  ensureGameTypes();

  // Game pills: one entry per game type, with the scoring style last used for it.
  function ensureGameTypes() {
    if (Array.isArray(S.gameTypes)) return;
    const types = GAME_PRESETS.map(name => ({ name }));
    const played = S.games.slice().sort((a, b) => (a.when || a.startedAt) - (b.when || b.startedAt));
    if (S.current) played.push(S.current);
    played.forEach(g => {
      let t = types.find(x => same(x.name, g.name));
      if (!t) { t = { name: g.name }; types.push(t); }
      t.target = g.target; t.mode = g.mode;
    });
    S.gameTypes = types;
  }
  const findType = name => (S.gameTypes || []).find(t => same(t.name, name));
  function upsertType(name, style) {
    name = String(name || '').trim();
    if (!name) return;
    let t = findType(name);
    if (!t) { t = { name }; S.gameTypes.push(t); }
    if (style) { t.target = style.target; t.mode = style.mode; }
  }
  const styleText = t => t && t.mode
    ? `${t.mode === 'high' ? 'Most' : 'Fewest'} points win${t.target ? `, ${t.mode === 'high' ? 'first to' : 'ends at'} ${t.target}` : ', no target'}`
    : '';
  function renameEverywhere(from, to) {
    let n = 0;
    S.games.forEach(g => { if (same(g.name, from)) { g.name = to; n++; } });
    if (S.current && same(S.current.name, from)) S.current.name = to;
    if (S.draft && same(S.draft.name, from)) S.draft.name = to;
    return n;
  }
  const gamesNamed = name => S.games.filter(g => same(g.name, name)).length;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('Could not save. Storage may be full.'); }
  }
  function remember(kind, value) {
    value = String(value || '').trim();
    if (!value) return;
    S.known[kind] = [value, ...S.known[kind].filter(v => !same(v, value))].slice(0, 30);
  }

  function newDraft() {
    const last = S.games[0];
    return {
      name: '', notes: '', place: '', lat: null, lon: null, placeAuto: false,
      when: Date.now(), whenEdited: false,
      players: last ? last.players.map(p => ({ id: uid(), name: p.name, color: p.color })) : [],
      target: last ? last.target : 50,
      mode: last ? last.mode : 'high'
    };
  }
  function ensureDraft() {
    if (!S.draft) S.draft = newDraft();
    if (!S.draft.whenEdited) S.draft.when = Date.now();
    return S.draft;
  }

  // ---------------------------------------------------------------- scoring
  function standings(g, upto) {
    const rounds = upto == null ? g.rounds : g.rounds.slice(0, upto);
    const t = {};
    g.players.forEach(p => { t[p.id] = 0; });
    rounds.forEach(r => g.players.forEach(p => { const v = r.scores[p.id]; if (typeof v === 'number') t[p.id] += v; }));
    const arr = g.players.map((p, i) => ({ ...p, total: t[p.id], order: i }));
    arr.sort((a, b) => (g.mode === 'high' ? b.total - a.total : a.total - b.total) || a.order - b.order);
    arr.forEach((p, i) => { p.rank = i > 0 && arr[i - 1].total === p.total ? arr[i - 1].rank : i + 1; });
    return arr;
  }
  const totals = g => Object.fromEntries(standings(g).map(p => [p.id, p.total]));
  const targetHitters = g => g.target > 0 && g.rounds.length ? standings(g).filter(p => p.total >= g.target) : [];

  function awards(g) {
    const out = [];
    if (g.legacy || g.players.length < 2 || !g.rounds.length) return out;
    const st = standings(g);
    const byId = Object.fromEntries(g.players.map(p => [p.id, p]));

    let best = null;
    g.rounds.forEach((r, i) => g.players.forEach(p => {
      const v = r.scores[p.id];
      if (typeof v === 'number' && (!best || v > best.v)) best = { p, v, i };
    }));
    if (best && best.v > 0) {
      out.push(g.mode === 'high'
        ? { suit: '♥', title: 'Hot hand', who: best.p.name, text: `Scored ${fmt(best.v)} in round ${best.i + 1}` }
        : { suit: '♦', title: 'Ouch', who: best.p.name, text: `Took ${fmt(best.v)} in round ${best.i + 1}` });
    }

    if (g.rounds.length >= 4) {
      const mid = standings(g, Math.floor(g.rounds.length / 2));
      const midRank = Object.fromEntries(mid.map(p => [p.id, p.rank]));
      let cb = null;
      st.forEach(p => { const d = midRank[p.id] - p.rank; if (d >= 2 && (!cb || d > cb.d)) cb = { p, d }; });
      if (cb) out.push({ suit: '♣', title: 'Comeback kid', who: cb.p.name, text: `Climbed ${cb.d} places in the second half` });
    }

    const zeros = {};
    g.rounds.forEach(r => g.players.forEach(p => { if (r.scores[p.id] === 0) zeros[p.id] = (zeros[p.id] || 0) + 1; }));
    const z = Object.entries(zeros).sort((a, b) => b[1] - a[1])[0];
    if (z && z[1] >= 2 && byId[z[0]]) {
      out.push(g.mode === 'high'
        ? { suit: '♠', title: 'Ice cold', who: byId[z[0]].name, text: `${z[1]} rounds of zero` }
        : { suit: '♠', title: 'Untouchable', who: byId[z[0]].name, text: `${z[1]} rounds without a point` });
    }

    if (st.length >= 3) {
      const last = st[st.length - 1];
      if (last.rank !== 1) out.push({ suit: '🥄', spoon: true, title: 'Wooden spoon', who: last.name, text: g.spoonLine || SPOON_LINES[0] });
    }
    return out;
  }

  // ---------------------------------------------------------------- views
  let view = S.current ? { name: 'game' } : { name: 'setup1' };
  const app = $('#app'), bar = $('#bar');

  function go(name, params = {}) {
    view = { name, ...params };
    window.scrollTo(0, 0);
    render({ animate: true });
  }

  function render(opts = {}) {
    const r = (VIEWS[view.name] || VIEWS.home)();
    app.innerHTML = r.html;
    bar.innerHTML = r.bar || '';
    bar.hidden = !r.bar;
    document.body.dataset.view = view.name;
    if (opts.animate && !reduceMotion) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); }
    if (r.mount) r.mount(app);
    if (opts.focus) { const el = $(opts.focus); if (el) el.focus(); }
  }

  const VIEWS = {
    setup1: vSetup1,
    setup2: vSetup2,
    game: vGame,
    results: vSummary,
    detail: vSummary,
    home: vHome,
    stats: vStats
  };

  // ----- New game, step 1: the details
  function vSetup1() {
    const d = ensureDraft();
    const n = S.games.length;
    return {
      html: `
        <header class="topbar">
          <div class="brand">${MARK}Scorekeeper</div>
          <button class="pill" data-go="home">Past games${n ? `<span class="badge">${n}</span>` : ''}</button>
        </header>
        <div class="hero">
          <p class="step"><span class="pips"><i class="on"></i><i></i></span>Step 1 of 2</p>
          <h1 class="display">What are we playing ${partOfDay()}?</h1>
        </div>
        <section class="paper form">${detailsEditor(d, { applyStyle: true })}</section>`,
      bar: `<button class="btn primary wide" data-act="to-setup2">Next: who's playing</button>`,
      mount: root => {
        mountDetails(root, d, save, { applyStyle: true });
        if (!d.place && navigator.permissions && navigator.permissions.query) {
          navigator.permissions.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted') locate(d, root); }).catch(() => {});
        }
      }
    };
  }

  function detailsEditor(o, opts = {}) {
    const games = S.gameTypes.map(t => t.name);
    const t = opts.applyStyle ? findType(o.name) : null;
    const places = S.known.places.filter(p => !same(p, o.place)).slice(0, 6);
    return `
      <label class="lbl" for="f-name">Game</label>
      <input class="input xl" id="f-name" value="${esc(o.name)}" placeholder="Name the game" autocomplete="off" autocapitalize="words" enterkeyhint="next">
      <div class="chips">${games.map(g => `<button type="button" class="tag ${same(g, o.name) ? 'on' : ''}" data-name="${esc(g)}">${esc(g)}</button>`).join('')}<button type="button" class="tag edit" data-edit-games>${ICON.edit}Edit</button></div>
      ${opts.applyStyle ? `<p class="hint" id="style-hint">${t && t.mode ? esc(`Uses your last ${t.name} setup: ${styleText(t).toLowerCase()}.`) : ''}</p>` : ''}

      <label class="lbl" for="f-when">When</label>
      <input class="input" type="datetime-local" id="f-when" value="${toLocalInput(o.when)}">

      <label class="lbl" for="f-place">Where</label>
      <div class="with-btn">
        <input class="input" id="f-place" value="${esc(o.place || '')}" placeholder="Living room, the cabin, the usual spot" autocomplete="off">
        <button type="button" class="icon-btn" data-locate aria-label="Use my current location">${ICON.pin}</button>
      </div>
      <p class="hint" id="loc-status">${o.lat != null && o.placeAuto ? 'Filled in from your current location.' : ''}</p>
      ${places.length ? `<div class="chips">${places.map(p => `<button type="button" class="tag" data-place="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}

      <label class="lbl" for="f-notes">Notes</label>
      <textarea class="input" id="f-notes" rows="3" placeholder="House rules, the bet, who owes snacks">${esc(o.notes || '')}</textarea>`;
  }

  function mountDetails(root, o, changed, opts = {}) {
    const name = $('#f-name', root), when = $('#f-when', root), place = $('#f-place', root), notes = $('#f-notes', root);
    const syncTags = () => $$('[data-name]', root).forEach(b => b.classList.toggle('on', same(b.dataset.name, o.name)));
    // On a new game, picking a known game also brings back how it's scored.
    const applyStyle = () => {
      if (!opts.applyStyle) return;
      const t = findType(o.name);
      const hint = $('#style-hint', root);
      if (t && t.mode) {
        o.target = t.target || 0; o.mode = t.mode;
        if (hint) hint.textContent = `Uses your last ${t.name} setup: ${styleText(t).toLowerCase()}.`;
      } else if (hint) hint.textContent = '';
    };
    name.addEventListener('input', () => { o.name = name.value; syncTags(); applyStyle(); changed(); });
    $$('[data-name]', root).forEach(b => b.addEventListener('click', () => { o.name = b.dataset.name; name.value = o.name; syncTags(); applyStyle(); changed(); }));
    $('[data-edit-games]', root).addEventListener('click', () => sheetGameTypes(opts.onTypesChanged || (() => render())));
    when.addEventListener('change', () => { const t = new Date(when.value).getTime(); if (isFinite(t)) { o.when = t; o.whenEdited = true; changed(); } });
    place.addEventListener('input', () => { o.place = place.value; o.placeAuto = false; changed(); });
    $$('[data-place]', root).forEach(b => b.addEventListener('click', () => { o.place = b.dataset.place; o.placeAuto = false; place.value = o.place; changed(); }));
    notes.addEventListener('input', () => { o.notes = notes.value; changed(); });
    $('[data-locate]', root).addEventListener('click', () => locate(o, root, true));
  }

  function locate(o, root, manual) {
    const status = $('#loc-status', root);
    const say = t => { if (status) status.textContent = t; };
    if (!('geolocation' in navigator)) { say('Location is not available here. Type the place instead.'); return; }
    if (manual) say('Finding you…');
    navigator.geolocation.getCurrentPosition(async pos => {
      const lat = pos.coords.latitude, lon = pos.coords.longitude;
      o.lat = lat; o.lon = lon;
      let label = '';
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 6000);
        const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`, { signal: ctl.signal });
        clearTimeout(timer);
        const j = await res.json();
        const area = j.locality || j.city || '';
        const region = j.principalSubdivisionCode ? j.principalSubdivisionCode.split('-').pop() : (j.principalSubdivision || j.countryName || '');
        label = [area, region].filter(Boolean).join(', ');
      } catch (e) {}
      if (!label) label = `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
      if (manual || !o.place || o.placeAuto) {
        o.place = label; o.placeAuto = true;
        const inp = $('#f-place', root);
        if (inp) inp.value = label;
      }
      save();
      say('Filled in from your current location.');
    }, err => {
      if (!manual) return;
      say(err.code === 1
        ? 'Location access is off. Type the place, or allow location for this app in Settings.'
        : 'Could not find your location. Type the place instead.');
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 });
  }

  // ----- New game, step 2: players and scoring
  function vSetup2() {
    const d = ensureDraft();
    const ready = d.players.length >= 2;
    return {
      html: `
        <header class="topbar">
          <button class="icon-btn" data-go="setup1" aria-label="Back to game details">${ICON.back}</button>
          <div class="topbar-title"><strong>${esc(d.name || 'New game')}</strong>${d.place ? `<span>${esc(d.place)}</span>` : ''}</div>
          <span style="width:44px"></span>
        </header>
        <div class="hero">
          <p class="step"><span class="pips"><i class="on"></i><i class="on"></i></span>Step 2 of 2</p>
          <h1 class="display">Who's playing?</h1>
        </div>
        <section class="paper form">${playersEditor(d)}</section>
        <h2 class="felt-h">How do you win?</h2>
        <section class="paper form">${rulesEditor(d)}</section>`,
      bar: `<button class="btn primary wide" data-act="deal" ${ready ? '' : 'disabled'}>${ready ? 'Deal me in' : 'Add at least 2 players'}</button>`,
      mount: root => {
        const refresh = focus => { save(); render({ focus }); };
        mountPlayers(root, d, refresh);
        mountRules(root, d, refresh);
      }
    };
  }

  function playersEditor(o) {
    const recent = S.known.names.filter(n => !o.players.some(p => same(p.name, n))).slice(0, 10);
    return `
      <ul class="plist">${o.players.map(p => `
        <li class="prow" data-pid="${p.id}">
          <button type="button" class="chip-btn" data-recolor aria-label="Change ${esc(p.name)}'s chip color">${chip(p)}</button>
          <input class="input" data-rename value="${esc(p.name)}" aria-label="Player name" autocomplete="off" autocapitalize="words" enterkeyhint="done">
          <button type="button" class="icon-btn plain" data-remove aria-label="Remove ${esc(p.name)}">${ICON.x}</button>
        </li>`).join('')}
      </ul>
      ${o.players.length ? '' : '<p class="empty-players">Add everyone at the table.</p>'}
      <form class="with-btn add-row" data-add-form>
        <input class="input" id="new-player" placeholder="Add a player" autocomplete="off" autocapitalize="words" enterkeyhint="done">
        <button class="btn small" type="submit">Add</button>
      </form>
      ${recent.length ? `<div class="chips">${recent.map(n => `<button type="button" class="tag add" data-add-name="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}`;
  }

  function mountPlayers(root, o, refresh) {
    $$('.prow', root).forEach(row => {
      const p = o.players.find(x => x.id === row.dataset.pid);
      if (!p) return;
      $('[data-recolor]', row).addEventListener('click', () => {
        const used = o.players.filter(x => x !== p).map(x => x.color);
        let i = COLORS.indexOf(p.color);
        for (let k = 0; k < COLORS.length; k++) { i = (i + 1) % COLORS.length; if (!used.includes(COLORS[i])) break; }
        p.color = COLORS[i];
        refresh();
      });
      const inp = $('[data-rename]', row);
      const rename = () => {
        const v = inp.value.trim();
        if (v === p.name) return;
        if (!v) { inp.value = p.name; return; }
        if (o.players.some(x => x !== p && same(x.name, v))) { toast(`${v} is already at the table.`); inp.value = p.name; return; }
        p.name = v; refresh();
      };
      inp.addEventListener('change', rename);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); rename(); } });
      $('[data-remove]', row).addEventListener('click', async () => {
        const scored = (o.rounds || []).some(r => typeof r.scores[p.id] === 'number' && r.scores[p.id] !== 0);
        if (scored && !(await ask({ title: `Remove ${p.name}?`, body: 'Their scores in this game go with them.', ok: 'Remove', danger: true }))) return;
        o.players = o.players.filter(x => x.id !== p.id);
        refresh();
      });
    });
    $('[data-add-form]', root).addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('#new-player', root);
      if (addPlayer(o, inp.value)) refresh('#new-player');
      else inp.select();
    });
    $$('[data-add-name]', root).forEach(b => b.addEventListener('click', () => { if (addPlayer(o, b.dataset.addName)) refresh(); }));
  }

  function addPlayer(o, name) {
    name = String(name || '').trim();
    if (!name) return false;
    if (o.players.some(p => same(p.name, name))) { toast(`${name} is already at the table.`); return false; }
    const used = o.players.map(p => p.color);
    const color = COLORS.find(c => !used.includes(c)) || COLORS[o.players.length % COLORS.length];
    o.players.push({ id: uid(), name, color });
    return true;
  }

  function modeHint(o) {
    if (o.mode === 'high') return o.target > 0 ? `First to ${o.target} ends it. Highest total wins.` : 'Play as long as you like. Highest total wins when you end the game.';
    return o.target > 0 ? `The game ends when someone reaches ${o.target}. Lowest total wins.` : 'Lowest total wins when you end the game.';
  }

  function rulesEditor(o) {
    const custom = o.target > 0 && !TARGETS.includes(o.target);
    return `
      <p class="lbl" style="margin-top:0">Target score</p>
      <div class="chips" style="margin-top:0">
        ${TARGETS.map(t => `<button type="button" class="tag ${o.target === t ? 'on' : ''}" data-target="${t}">${t}</button>`).join('')}
        <button type="button" class="tag ${!o.target ? 'on' : ''}" data-target="0">No target</button>
      </div>
      <input class="input" id="f-target" inputmode="numeric" placeholder="Or type your own" value="${custom ? o.target : ''}" style="margin-top:10px" aria-label="Custom target score">
      <p class="lbl">Who wins</p>
      <div class="seg" role="group" aria-label="Who wins">
        <button type="button" data-mode="high" class="${o.mode === 'high' ? 'on' : ''}" aria-pressed="${o.mode === 'high'}">Most points</button>
        <button type="button" data-mode="low" class="${o.mode === 'low' ? 'on' : ''}" aria-pressed="${o.mode === 'low'}">Fewest points</button>
      </div>
      <p class="hint">${esc(modeHint(o))}</p>`;
  }

  function mountRules(root, o, refresh) {
    $$('[data-target]', root).forEach(b => b.addEventListener('click', () => { o.target = +b.dataset.target; refresh(); }));
    const ti = $('#f-target', root);
    ti.addEventListener('change', () => {
      const n = parseInt(ti.value.replace(/\D/g, ''), 10);
      if (n > 0) { o.target = n; refresh(); }
    });
    ti.addEventListener('keydown', e => { if (e.key === 'Enter') ti.blur(); });
    $$('[data-mode]', root).forEach(b => b.addEventListener('click', () => { o.mode = b.dataset.mode; refresh(); }));
  }

  function deal() {
    const d = S.draft;
    if (!d || d.players.length < 2) return;
    const now = Date.now();
    const g = {
      id: uid(),
      name: (d.name || '').trim() || 'Game night',
      notes: (d.notes || '').trim(),
      place: (d.place || '').trim(), lat: d.lat, lon: d.lon, placeAuto: d.placeAuto,
      when: d.whenEdited ? d.when : now,
      startedAt: now,
      target: d.target, mode: d.mode,
      players: d.players.map(p => ({ ...p, name: p.name.trim() })).filter(p => p.name),
      rounds: [], status: 'live'
    };
    upsertType(g.name, { target: g.target, mode: g.mode });
    remember('places', g.place);
    g.players.forEach(p => remember('names', p.name));
    S.current = g;
    S.draft = null;
    save();
    go('game');
  }

  // ----- The game in progress
  function vGame() {
    const g = S.current;
    if (!g) { view = { name: 'home' }; return vHome(); }
    const st = standings(g);
    const n = g.rounds.length;
    const hit = targetHitters(g);
    const sub = g.place || `Started ${fmtTime(g.startedAt)}`;
    let banner = '';
    if (hit.length) {
      const who = joinNames(hit.map(p => p.name));
      banner = `<div class="banner"><p>${esc(who)} ${g.mode === 'high' ? 'hit' : 'reached'} ${g.target}. ${g.mode === 'high' ? 'Call it?' : 'That ends it.'}</p><button data-act="end-game">See who won</button></div>`;
    }
    return {
      html: `
        <header class="topbar">
          <button class="icon-btn" data-go="home" aria-label="Past games">${ICON.home}</button>
          <div class="topbar-title"><strong>${esc(g.name)}</strong><span>${esc(sub)}</span></div>
          <button class="icon-btn" data-act="game-menu" aria-label="Game options">${ICON.more}</button>
        </header>
        ${banner}
        <section class="paper standings" aria-label="Standings">${st.map(p => standRow(g, p, n, st[0], false)).join('')}</section>
        <h2 class="felt-h">Score pad <small>${n ? 'Tap a round to fix it' : ''}</small></h2>
        ${scorePad(g, true)}`,
      bar: `<button class="btn ghost" data-act="end-game">End game</button><button class="btn primary grow" data-act="add-round">Add round ${n + 1}</button>`
    };
  }

  function standRow(g, p, n, lead, final, count) {
    let meta = '';
    if (!final) {
      if (!n) meta = 'Waiting for round 1';
      else if (p.rank === 1) {
        if (g.target > 0 && g.mode === 'high') meta = p.total >= g.target ? `Hit ${g.target}` : `${fmt(g.target - p.total)} to go`;
        else meta = 'In the lead';
      }
      else meta = `${fmt(Math.abs(p.total - lead.total))} behind`;
    } else if (p.rank !== 1) {
      meta = `${fmt(Math.abs(p.total - lead.total))} behind the winner`;
    } else meta = 'Winner';
    const pct = g.target > 0 ? clamp(p.total / g.target * 100) : 0;
    let rank;
    if (final) {
      const medals = ['🥇', '🥈', '🥉'];
      rank = p.rank <= 3 ? `<span class="medal">${medals[p.rank - 1]}</span>` : p.rank;
      if (count >= 3 && p.rank === count && p.rank !== 1) rank = '<span class="medal" title="Wooden spoon">🥄</span>';
    } else {
      rank = p.rank === 1 && n ? ICON.crown : p.rank;
    }
    return `
      <div class="srow ${p.rank === 1 && n ? 'lead' : ''}">
        <span class="srank">${rank}</span>
        ${chip(p)}
        <div class="sname"><strong>${esc(p.name)}</strong><span>${esc(meta)}</span>${g.target > 0 && !final ? `<i class="track"><i style="width:${pct}%;background:${esc(p.color)}"></i></i>` : ''}</div>
        <span class="stotal">${fmt(p.total)}</span>
      </div>`;
  }

  function scorePad(g, editable) {
    if (!g.rounds.length) return `<section class="pad empty"><p class="pad-empty">Round 1 goes here.</p></section>`;
    const t = totals(g);
    let h = `<section class="pad"><div class="pad-scroll"><table><thead><tr><th class="rn">#</th>`;
    g.players.forEach(p => { h += `<th scope="col"><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</th>`; });
    h += `</tr></thead><tbody>`;
    if (!g.legacy) {
      g.rounds.forEach((r, i) => {
        h += `<tr ${editable ? `class="tap" data-round="${r.id}"` : ''}><td class="rn">${i + 1}</td>`;
        g.players.forEach(p => {
          const v = r.scores[p.id];
          h += typeof v === 'number' ? `<td class="${v < 0 ? 'neg' : ''}">${fmt(v)}</td>` : `<td class="blank">–</td>`;
        });
        h += `</tr>`;
      });
    }
    h += `</tbody><tfoot><tr><td class="rn">Total</td>`;
    g.players.forEach(p => { h += `<td>${fmt(t[p.id])}</td>`; });
    h += `</tr></tfoot></table></div>`;
    if (g.legacy) h += `<p class="pad-note">Round-by-round scores weren't kept for this game, only the totals.</p>`;
    return h + `</section>`;
  }

  // Add or fix a round, with a built-in number pad (digits, + and −) so the
  // phone keyboard never opens and quick sums can be typed right in.
  const MINUS = '−';
  const exprFromNumber = v => (v < 0 ? MINUS : '') + fmt(Math.abs(v));
  function evalExpr(expr) {
    const s = expr.replace(/−/g, '-').replace(/[+-]+$/, '');
    if (!s) return { value: 0, empty: true, ops: false };
    const parts = s.match(/[+-]?\d+/g) || [];
    const value = parts.reduce((a, t) => a + Number(t), 0);
    const ops = /\d[+-]/.test(s);
    return { value, empty: false, ops };
  }
  const prettyExpr = expr => expr.replace(/([+−])/g, ' $1 ').replace(/^ − /, MINUS).trim();
  // Long sums keep their most recent part visible.
  const tailExpr = expr => { const p = prettyExpr(expr); return p.length > 18 ? '…' + p.slice(-17) : p; };

  function sheetRound(roundId) {
    const g = S.current;
    if (!g) return;
    const editing = roundId ? g.rounds.find(r => r.id === roundId) : null;
    const idx = editing ? g.rounds.indexOf(editing) + 1 : g.rounds.length + 1;
    const t = totals(g);
    const entries = g.players.map(p => ({
      pid: p.id,
      name: p.name,
      expr: editing && typeof editing.scores[p.id] === 'number' ? exprFromNumber(editing.scores[p.id]) : ''
    }));
    let active = 0;

    const html = `
      <h3><span>Round ${idx}</span><button data-close>Cancel</button></h3>
      <div class="entries-scroll"><div class="entries">${g.players.map((p, i) => `
        <button type="button" class="entry" data-i="${i}">
          ${chip(p)}
          <span class="who"><strong>${esc(p.name)}</strong><span>${editing ? 'Total ' : 'Has '}${fmt(t[p.id])}</span></span>
          <span class="field" data-field="${i}"></span>
        </button>`).join('')}
      </div>
      ${editing ? '<button type="button" class="del-link" data-del>Delete this round</button>' : ''}
      </div>
      <div class="pad-dock">
        <div class="keypad" role="group" aria-label="Number pad">
          ${['1', '2', '3'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}
          <button type="button" class="op" data-k="back" aria-label="Delete">⌫</button>
          ${['4', '5', '6'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}
          <button type="button" class="op" data-k="minus" aria-label="Minus">−</button>
          ${['7', '8', '9'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}
          <button type="button" class="op" data-k="plus" aria-label="Plus">+</button>
          <button type="button" class="op" data-k="clear" aria-label="Clear this score">C</button>
          <button type="button" data-k="0">0</button>
          <button type="button" class="next" data-k="next"></button>
        </div>
        <button class="btn primary wide" data-save>${editing ? 'Save round' : `Add round ${idx}`}</button>
      </div>`;

    openSheet(html, sh => {
      const rows = $$('.entry', sh);
      const nextKey = $('[data-k="next"]', sh);

      const paint = i => {
        const e = entries[i];
        const field = $(`[data-field="${i}"]`, sh);
        const r = evalExpr(e.expr);
        if (!e.expr) field.innerHTML = '<b class="ph">0</b>';
        else if (r.ops) field.innerHTML = `<small>${esc(tailExpr(e.expr))}</small><b class="${r.value < 0 ? 'neg' : ''}">${fmt(r.value)}</b>`;
        else field.innerHTML = `<b class="${r.value < 0 ? 'neg' : ''}">${esc(prettyExpr(e.expr))}</b>`;
        rows[i].setAttribute('aria-label', `${e.name}: ${e.expr ? fmt(r.value) : 'no score yet'}`);
      };
      const setActive = i => {
        active = i;
        rows.forEach((r, j) => r.classList.toggle('active', j === i));
        nextKey.textContent = i < entries.length - 1 ? 'Next' : 'Done';
        // Keep the player being scored fully visible above the number pad.
        const sc = $('.entries-scroll', sh);
        const box = sc.getBoundingClientRect(), rb = rows[i].getBoundingClientRect();
        if (rb.bottom > box.bottom) sc.scrollTop += rb.bottom - box.bottom + 8;
        else if (rb.top < box.top) sc.scrollTop -= box.top - rb.top + 8;
      };

      const press = k => {
        const e = entries[active];
        if (/^\d$/.test(k)) {
          const digits = (e.expr.match(/\d+$/) || [''])[0];
          if (digits.length >= 6) return;
          e.expr = digits === '0' ? e.expr.slice(0, -1) + k : e.expr + k;
        } else if (k === 'plus' || k === 'minus') {
          const sym = k === 'plus' ? '+' : MINUS;
          if (!e.expr) { if (sym === MINUS) e.expr = MINUS; }
          else if (/[+−]$/.test(e.expr)) e.expr = e.expr.length === 1 ? (sym === MINUS ? MINUS : '') : e.expr.slice(0, -1) + sym;
          else e.expr += sym;
        } else if (k === 'back') {
          e.expr = e.expr.slice(0, -1);
        } else if (k === 'clear') {
          e.expr = '';
        } else if (k === 'next') {
          if (active < entries.length - 1) setActive(active + 1);
          else commit();
          return;
        }
        paint(active);
      };

      const commit = async () => {
        const scores = {};
        let any = false;
        entries.forEach(e => {
          const r = evalExpr(e.expr);
          scores[e.pid] = r.value;
          if (!r.empty) any = true;
        });
        if (editing) {
          editing.scores = Object.assign({}, editing.scores, scores);
        } else {
          if (!any && !(await ask({ title: 'Everyone scored zero?', body: 'All the boxes are empty. Add the round as all zeros?', ok: 'Add round' }))) return;
          g.rounds.push({ id: uid(), scores, at: Date.now() });
        }
        save();
        closeSheet();
        render();
      };

      rows.forEach((r, i) => r.addEventListener('click', () => setActive(i)));
      $$('[data-k]', sh).forEach(b => b.addEventListener('click', () => press(b.dataset.k)));
      $('[data-save]', sh).addEventListener('click', commit);
      sh.onkeydown = ev => {
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const map = { Backspace: 'back', Delete: 'clear', Enter: 'next', '+': 'plus', '-': 'minus', '=': 'plus' };
        const k = /^\d$/.test(ev.key) ? ev.key : map[ev.key];
        if (k) { ev.preventDefault(); press(k); }
        else if (ev.key === 'ArrowDown' || ev.key === 'Tab' && !ev.shiftKey) { if (active < entries.length - 1) { ev.preventDefault(); setActive(active + 1); } }
        else if (ev.key === 'ArrowUp' || ev.key === 'Tab' && ev.shiftKey) { if (active > 0) { ev.preventDefault(); setActive(active - 1); } }
      };
      const del = $('[data-del]', sh);
      if (del) del.addEventListener('click', async () => {
        if (!(await ask({ title: `Delete round ${idx}?`, body: 'Its scores come off everyone\u2019s total.', ok: 'Delete', danger: true }))) return;
        g.rounds = g.rounds.filter(r => r.id !== editing.id);
        save(); closeSheet(); render();
      });

      entries.forEach((_, i) => paint(i));
      setActive(0);
      sh.focus({ preventScroll: true });
    }, { pad: true });
  }

  function sheetGameMenu() {
    const g = S.current;
    if (!g) return;
    openSheet(`
      <h3><span>${esc(g.name)}</span><button data-close>Close</button></h3>
      <ul class="menu">
        <li><button data-m="details">${ICON.edit}<span>Edit game details<small>Name, time, place and notes</small></span></button></li>
        <li><button data-m="players">${ICON.users}<span>Players and scoring<small>Add or remove players, change the target</small></span></button></li>
        <li><button data-m="end">${ICON.flag}<span>End game<small>Crown the winner and save the game</small></span></button></li>
        <li><button data-m="discard" class="danger">${ICON.trash}<span>Discard game<small>Delete it without saving</small></span></button></li>
      </ul>`, sh => {
      $$('[data-m]', sh).forEach(b => b.addEventListener('click', async () => {
        const m = b.dataset.m;
        if (m === 'details') sheetDetails(g);
        else if (m === 'players') sheetPlayers(g);
        else if (m === 'end') { closeSheet(); endGame(); }
        else if (m === 'discard') {
          closeSheet();
          if (await ask({ title: 'Discard this game?', body: 'Every score in it will be deleted. This can\u2019t be undone.', ok: 'Discard', danger: true })) {
            S.current = null; save(); go('home'); toast('Game discarded.');
          }
        }
      }));
    });
  }

  function sheetDetails(g) {
    openSheet(`<h3><span>Game details</span><button data-close>Done</button></h3>${detailsEditor(g)}`,
      sh => mountDetails(sh, g, () => { save(); render(); }, { onTypesChanged: () => { render(); } }));
  }

  // Manage the game pills: rename (fix typos), merge (rename to an existing name), delete.
  function sheetGameTypes(onChanged) {
    const draw = () => `
      <h3><span>Your games</span><button data-close>Done</button></h3>
      <p class="sheet-note">Fix a typo by renaming. Rename one game to match another to merge them. Past games and stats follow along.</p>
      <ul class="gt-list">${S.gameTypes.map((t, i) => {
        const n = gamesNamed(t.name);
        return `
          <li class="gt-row" data-i="${i}">
            <input class="input" value="${esc(t.name)}" aria-label="Game name" autocomplete="off" autocapitalize="words" enterkeyhint="done">
            <span class="gt-meta">${n ? `${n} game${n === 1 ? '' : 's'}` : 'Not played'}${t.mode ? `<br>${esc(styleText(t))}` : ''}</span>
            <button type="button" class="icon-btn plain" data-del-type aria-label="Remove ${esc(t.name)}">${ICON.trash}</button>
          </li>`;
      }).join('')}
      </ul>
      ${S.gameTypes.length ? '' : '<p class="empty-players">No games yet. Add one below.</p>'}
      <form class="with-btn add-row" data-add-type>
        <input class="input" id="new-type" placeholder="Add a game" autocomplete="off" autocapitalize="words" enterkeyhint="done">
        <button class="btn small" type="submit">Add</button>
      </form>`;
    const mount = sh => {
      const refresh = focus => {
        save(); onChanged();
        const top = sh.scrollTop;
        sh.innerHTML = '<div class="grab"></div>' + draw();
        mount(sh);
        sh.scrollTop = top;
        if (focus) { const el = $(focus, sh); if (el) el.focus(); }
      };
      $$('.gt-row', sh).forEach(row => {
        const t = S.gameTypes[+row.dataset.i];
        const inp = $('input', row);
        let busy = false;
        const apply = async () => {
          if (busy || !S.gameTypes.includes(t)) return;
          const to = inp.value.trim();
          if (!to || to === t.name) { inp.value = t.name; return; }
          busy = true;
          const other = S.gameTypes.find(x => x !== t && same(x.name, to));
          const n = gamesNamed(t.name);
          if (other) {
            const ok = await ask({
              title: `Merge ${t.name} into ${other.name}?`,
              body: n ? `${n} past game${n === 1 ? '' : 's'} will be renamed ${other.name}, and the stats combine.` : `${t.name} disappears from the list.`,
              ok: 'Merge'
            });
            if (!ok) { inp.value = t.name; busy = false; return; }
            renameEverywhere(t.name, other.name);
            if (!other.mode && t.mode) { other.mode = t.mode; other.target = t.target; }
            S.gameTypes = S.gameTypes.filter(x => x !== t);
            toast(`Merged into ${other.name}.`);
          } else {
            const from = t.name;
            t.name = to;
            const moved = renameEverywhere(from, to);
            toast(moved ? `Renamed. ${moved} past game${moved === 1 ? '' : 's'} updated.` : 'Renamed.');
          }
          refresh();
        };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
        inp.addEventListener('change', apply);
        $('[data-del-type]', row).addEventListener('click', async () => {
          const n = gamesNamed(t.name);
          if (n && !(await ask({ title: `Remove ${t.name}?`, body: n === 1 ? 'It leaves the list of pills. The 1 past game with this name keeps it and stays in your stats.' : `It leaves the list of pills. The ${n} past games with this name keep it and stay in your stats.`, ok: 'Remove', danger: true }))) return;
          S.gameTypes = S.gameTypes.filter(x => x !== t);
          refresh();
        });
      });
      $('[data-add-type]', sh).addEventListener('submit', e => {
        e.preventDefault();
        const inp = $('#new-type', sh);
        const v = inp.value.trim();
        if (!v) return;
        if (findType(v)) { toast(`${v} is already on the list.`); inp.select(); return; }
        S.gameTypes.push({ name: v });
        refresh('#new-type');
      });
    };
    openSheet(draw(), mount);
  }

  function sheetPlayers(g) {
    const draw = () => `<h3><span>Players and scoring</span><button data-close>Done</button></h3>${playersEditor(g)}<div class="sep"></div>${rulesEditor(g)}`;
    const mount = sh => {
      const refresh = focus => {
        save(); render();
        const top = sh.scrollTop;
        sh.innerHTML = '<div class="grab"></div>' + draw();
        mount(sh);
        sh.scrollTop = top;
        if (focus) { const el = $(focus, sh); if (el) el.focus(); }
      };
      mountPlayers(sh, g, refresh);
      mountRules(sh, g, refresh);
    };
    openSheet(draw(), mount);
  }

  async function endGame() {
    const g = S.current;
    if (!g) return;
    if (!g.rounds.length) {
      if (await ask({ title: 'No rounds yet', body: 'There\u2019s nothing to record. Discard this game?', ok: 'Discard', danger: true })) {
        S.current = null; save(); go('home');
      }
      return;
    }
    const st = standings(g);
    const winners = st.filter(p => p.rank === 1);
    const body = winners.length > 1
      ? `${joinNames(winners.map(w => w.name))} share the crown with ${fmt(winners[0].total)}.`
      : `${winners[0].name} takes the crown with ${fmt(winners[0].total)}.`;
    if (!(await ask({ title: 'End the game?', body, ok: 'End game', cancel: 'Keep playing' }))) return;
    finalize(g);
    go('results', { id: g.id });
  }

  function finalize(g) {
    const st = standings(g);
    g.status = 'done';
    g.endedAt = Date.now();
    g.winners = st.filter(p => p.rank === 1).map(p => p.id);
    g.title = g.winners.length > 1 ? pick(TIE_TITLES) : pick(TITLES);
    g.spoonLine = pick(SPOON_LINES);
    g.gif = Math.floor(Math.random() * GIFS.length);
    S.games.unshift(g);
    S.current = null;
    save();
  }

  // If a game is in progress, settle it before starting another.
  async function settleCurrent() {
    const c = S.current;
    if (!c) return true;
    const hasRounds = c.rounds.length > 0;
    const ok = await ask({
      title: `${c.name} is still going`,
      body: hasRounds ? 'End it now and save the scores so far?' : 'It has no rounds yet. Drop it and start fresh?',
      ok: hasRounds ? 'End and save' : 'Drop it',
      cancel: 'Keep playing'
    });
    if (!ok) { go('game'); return false; }
    if (hasRounds) finalize(c); else { S.current = null; save(); }
    return true;
  }

  async function newGame() {
    if (!(await settleCurrent())) return;
    S.draft = newDraft();
    save();
    go('setup1');
  }

  async function rematch(g) {
    if (!(await settleCurrent())) return;
    const now = Date.now();
    S.current = {
      id: uid(), name: g.name, notes: '', place: g.place || '', lat: g.lat ?? null, lon: g.lon ?? null, placeAuto: g.placeAuto,
      when: now, startedAt: now, target: g.target, mode: g.mode,
      players: g.players.map(p => ({ id: uid(), name: p.name, color: p.color })),
      rounds: [], status: 'live', rematchOf: g.id
    };
    save();
    go('game');
    toast('Rematch on. Same crew, clean slate.');
  }

  // ----- Results and past-game recap
  function vSummary() {
    const g = S.games.find(x => x.id === view.id);
    if (!g) { view = { name: 'home' }; return vHome(); }
    const fresh = view.name === 'results';
    const st = standings(g);
    const winners = st.filter(p => p.rank === 1);
    const aw = awards(g);
    const roundsCount = g.legacy ? g.legacyRounds : g.rounds.length;
    const firstName = winners[0].name.split(' ')[0];
    const mapLink = g.lat != null ? `https://maps.apple.com/?ll=${g.lat},${g.lon}&q=${encodeURIComponent(g.place || 'Game night')}` : '';

    const facts = [
      ['When', esc(fmtFull(g.when || g.startedAt))],
      g.place ? ['Where', `${esc(g.place)}${mapLink ? `<br><a class="maplink" href="${mapLink}" target="_blank" rel="noopener">Open in Maps</a>` : ''}`] : null,
      !g.legacy && g.endedAt ? ['Played for', esc(duration(g.startedAt, g.endedAt))] : null,
      roundsCount ? ['Rounds', String(roundsCount)] : null,
      ['Scoring', esc(g.target > 0 ? `${g.mode === 'high' ? 'First to' : 'Ends at'} ${g.target}, ${g.mode === 'high' ? 'highest' : 'lowest'} wins` : `${g.mode === 'high' ? 'Highest' : 'Lowest'} total wins`)],
      g.notes ? ['Notes', esc(g.notes), 'notes'] : null
    ].filter(Boolean);

    return {
      html: `
        <header class="topbar">
          ${fresh
            ? `<span style="width:44px"></span><div class="topbar-title"><strong>Game over</strong><span>${esc(g.name)}</span></div><span style="width:44px"></span>`
            : `<button class="icon-btn" data-go="home" aria-label="Back to past games">${ICON.back}</button><div class="topbar-title"><strong>${esc(g.name)}</strong><span>${esc(fmtWeekdayTime(g.when || g.startedAt))}</span></div><span style="width:44px"></span>`}
        </header>

        <section class="champ ${fresh ? 'celebrate' : ''}">
          <div class="champ-chips">${winners.map((w, i) => `
            <div class="champ-chip">${chip(w, 'xl')}${SHADES}${i === 0 ? '<span class="sticker">deal with it</span>' : ''}</div>`).join('')}
          </div>
          <p class="kicker">${winners.length > 1 ? 'Winners, plural' : 'Winner winner'}</p>
          <h1 class="champ-name">${esc(joinNames(winners.map(w => w.name)))}</h1>
          <p class="champ-title">${esc(g.title || TITLES[0])}</p>
          <p class="champ-score">${fmt(winners[0].total)} points${g.mode === 'low' ? ', the lowest at the table' : ''}</p>
          <button class="share-btn" data-act="share">${ICON.share}Share the win</button>
        </section>

        <figure class="polaroid">
          <div class="gif-frame loading" id="gif-frame"><img id="gif" alt="A dancing animal, celebrating the win"></div>
          <figcaption>${esc(winners.length > 1 ? 'The winners right now' : `${firstName} right now`)}</figcaption>
        </figure>
        <div class="gif-actions">
          <button class="link-btn" data-act="next-gif">${ICON.shuffle}Another one</button>
          <span class="credit">GIFs via GIPHY</span>
        </div>

        <h2 class="felt-h">Final standings</h2>
        <section class="paper standings">${st.map(p => standRow(g, p, 1, st[0], true, st.length)).join('')}</section>

        ${aw.length ? `<h2 class="felt-h">Awards</h2><div class="awards">${aw.map(awardCard).join('')}</div>` : ''}

        <h2 class="felt-h">The details</h2>
        <dl class="paper facts">${facts.map(([k, v, cls]) => `<div class="fact ${cls || ''}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>

        ${raceChart(g)}

        <h2 class="felt-h">Score pad</h2>
        ${scorePad(g, false)}
        ${fresh ? '' : `<button class="quiet-danger" data-act="delete-game">Delete this game</button>`}`,
      bar: fresh
        ? `<button class="btn ghost" data-act="rematch">Rematch</button><button class="btn primary grow" data-go="home">Done</button>`
        : `<button class="btn primary wide" data-act="rematch">Rematch</button>`,
      mount: root => {
        loadGif(g);
        mountRace(root, g);
        if (fresh && !view.celebrated) { view.celebrated = true; setTimeout(confetti, 350); }
      }
    };
  }

  function awardCard(a) {
    const red = a.suit === '♥' || a.suit === '♦';
    return `
      <article class="award">
        <span class="pip ${red ? 'red' : ''}" aria-hidden="true">${a.suit}</span>
        <h3>${esc(a.title)}</h3>
        <p class="who">${esc(a.who)}</p>
        <p>${esc(a.text)}</p>
        <span class="pip br ${red ? 'red' : ''}" aria-hidden="true">${a.suit}</span>
      </article>`;
  }

  const TROPHY = `
    <div class="trophy-dance">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g class="wob">
          <path d="M34 30H22c0 16 7 23 16 25M86 30h12c0 16-7 23-16 25" fill="none" stroke="#1d1b22" stroke-width="4" stroke-linecap="round"/>
          <path d="M34 22h52v20c0 18-11 31-26 31S34 60 34 42z" fill="#f2b33d" stroke="#1d1b22" stroke-width="4" stroke-linejoin="round"/>
          <rect x="53" y="72" width="14" height="14" fill="#f2b33d" stroke="#1d1b22" stroke-width="4"/>
          <rect x="38" y="86" width="44" height="13" rx="3" fill="#d7263d" stroke="#1d1b22" stroke-width="4"/>
          <g fill="#1d1b22"><rect x="40" y="35" width="40" height="4"/><rect x="42" y="39" width="15" height="7"/><rect x="63" y="39" width="15" height="7"/></g>
          <path d="M50 56q10 7 20 0" fill="none" stroke="#1d1b22" stroke-width="3.5" stroke-linecap="round"/>
        </g>
        <path class="spark" d="M14 16l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#f2b33d"/>
        <path class="spark" d="M104 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#d7263d"/>
        <path class="spark" d="M106 70l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#2364d2"/>
      </svg>
      <p>No signal, so the trophy is dancing instead.</p>
    </div>`;

  function loadGif(g) {
    const frame = $('#gif-frame');
    if (!frame) return;
    const fallback = () => { frame.classList.remove('loading'); frame.innerHTML = TROPHY; };
    if (!navigator.onLine) return fallback();
    let img = $('#gif', frame);
    if (!img) { frame.innerHTML = '<img id="gif" alt="A dancing animal, celebrating the win">'; img = $('#gif', frame); }
    frame.classList.add('loading');
    let idx = ((g.gif || 0) % GIFS.length + GIFS.length) % GIFS.length;
    let tries = 0;
    const timer = setTimeout(() => { if (frame.classList.contains('loading')) fallback(); }, 12000);
    img.onload = () => { clearTimeout(timer); frame.classList.remove('loading'); };
    img.onerror = () => {
      if (++tries >= 3) { clearTimeout(timer); return fallback(); }
      idx = (idx + 1) % GIFS.length;
      if (g.gif !== idx) { g.gif = idx; save(); }
      img.src = gifUrl(GIFS[idx]);
    };
    img.src = gifUrl(GIFS[idx]);
  }

  // ----- Home: past games
  function vHome() {
    const games = S.games;
    const live = S.current;
    const tally = {};
    games.forEach(g => {
      (g.winners || standings(g).filter(p => p.rank === 1).map(p => p.id)).forEach(id => {
        const p = g.players.find(x => x.id === id);
        if (!p) return;
        const k = p.name.trim().toLowerCase();
        if (!tally[k]) tally[k] = { name: p.name, color: p.color, wins: 0 };
        tally[k].wins++;
      });
    });
    const hall = Object.values(tally).sort((a, b) => b.wins - a.wins).slice(0, 12);

    let resume = '';
    if (live) {
      const st = standings(live);
      const n = live.rounds.length;
      const line = n ? `Round ${n} done. ${st[0].name} leads with ${fmt(st[0].total)}.` : 'No rounds yet.';
      resume = `
        <button class="resume" data-go="game">
          <span class="resume-body"><span class="live">In progress</span><strong>${esc(live.name)}</strong><small>${esc(line)}</small></span>
          <span class="go" aria-hidden="true">${ICON.next}</span>
        </button>`;
    }

    return {
      html: `
        <header class="topbar">
          <div class="brand">${MARK}Scorekeeper</div>
          <span class="spacer"></span>
          <button class="icon-btn" data-act="home-menu" aria-label="Back up or restore games">${ICON.more}</button>
        </header>
        <div class="hero">
          <h1 class="display">Past games</h1>
          <p class="sub">${games.length ? `${games.length} game${games.length === 1 ? '' : 's'} on the books` : 'Nothing on the books yet'}</p>
        </div>
        ${homeTabs('home')}
        ${resume}
        ${hall.length ? `
          <h2 class="felt-h">Bragging rights</h2>
          <div class="hall">${hall.map((h, i) => `
            <button class="hall-item ${i === 0 ? 'top' : ''}" data-player="${esc(pkey(h.name))}">${chip(h)}<strong>${esc(h.name)}</strong><span><b>${h.wins}</b> ${h.wins === 1 ? 'win' : 'wins'}</span></button>`).join('')}
          </div>` : ''}
        ${games.length ? `<h2 class="felt-h">Every game</h2><ul class="slips">${games.map(slip).join('')}</ul>` : `
          <div class="empty-home">
            <svg viewBox="0 0 150 120" aria-hidden="true">
              <rect x="26" y="18" width="58" height="82" rx="8" transform="rotate(-12 55 59)" fill="#f2b33d"/>
              <g transform="rotate(9 85 58)"><rect x="58" y="14" width="58" height="82" rx="8" fill="#fffdf7"/>
              <text x="70" y="38" font-family="Kalam, cursive" font-weight="700" font-size="20" fill="#d7263d">?</text>
              <path d="M87 50c-2.6-4.6-10-3.6-10 2.2 0 4.6 5.6 8.4 10 12.2 4.4-3.8 10-7.6 10-12.2 0-5.8-7.4-6.8-10-2.2z" fill="#d7263d"/></g>
            </svg>
            <h2>No games yet</h2>
            <p>Finish a game and it lands here, with the winner, the place and every round.</p>
          </div>`}`,
      bar: `<button class="btn primary wide" data-act="new-game">Start a new game</button>`
    };
  }

  const pkey = name => String(name || '').trim().toLowerCase();

  function homeHeader() {
    return `
      <header class="topbar">
        <div class="brand">${MARK}Scorekeeper</div>
        <span class="spacer"></span>
        <button class="icon-btn" data-act="home-menu" aria-label="Back up or restore games">${ICON.more}</button>
      </header>`;
  }
  function homeTabs(active) {
    return `
      <div class="tabs" role="tablist" aria-label="Past games or stats">
        <button role="tab" aria-selected="${active === 'home'}" data-go="home">Games</button>
        <button role="tab" aria-selected="${active === 'stats'}" data-go="stats">Stats</button>
      </div>`;
  }

  function slip(g) {
    const when = g.when || g.startedAt;
    const st = standings(g);
    const winners = st.filter(p => p.rank === 1);
    const shown = g.players.slice(0, 4);
    const extra = g.players.length - shown.length;
    return `
      <li>
        <button class="slip" data-open="${g.id}">
          <span class="slip-date"><b>${new Date(when).getDate()}</b><small>${esc(fmtMonth(when))}</small></span>
          <span class="slip-main">
            <strong>${esc(g.name)}</strong>
            <span class="slip-meta">${g.place ? `${ICON.pin}<span>${esc(g.place)}</span>` : `<span>${esc(fmtWeekdayTime(when))}</span>`}</span>
            <span class="slip-win">${ICON.crown}<span>${esc(joinNames(winners.map(w => w.name)))}</span><em>${fmt(winners[0] ? winners[0].total : 0)}</em></span>
          </span>
          <span class="slip-chips">${shown.map(p => chip(p)).join('')}${extra > 0 ? `<small>+${extra}</small>` : ''}</span>
        </button>
      </li>`;
  }

  function sheetHomeMenu() {
    openSheet(`
      <h3><span>Your games</span><button data-close>Close</button></h3>
      <p class="sheet-note">Games are saved on this phone only. Back them up now and then so a new phone doesn't wipe your history.</p>
      <ul class="menu">
        <li><button data-m="export">${ICON.download}<span>Back up games<small>Save a file with every game</small></span></button></li>
        <li><button data-m="import">${ICON.upload}<span>Restore a backup<small>Replaces the games on this phone</small></span></button></li>
        <li><button data-m="erase" class="danger">${ICON.trash}<span>Erase everything<small>Delete every game and player</small></span></button></li>
      </ul>
      <input type="file" id="import-file" accept="application/json,.json" hidden>`, sh => {
      const file = $('#import-file', sh);
      $$('[data-m]', sh).forEach(b => b.addEventListener('click', async () => {
        const m = b.dataset.m;
        if (m === 'export') exportData();
        else if (m === 'import') file.click();
        else if (m === 'erase') {
          closeSheet();
          if (await ask({ title: 'Erase everything?', body: 'Every game, player and score on this phone will be deleted. This can\u2019t be undone.', ok: 'Erase', danger: true })) {
            S = blank(); ensureGameTypes(); save(); go('setup1'); toast('All clear.');
          }
        }
      }));
      file.addEventListener('change', async () => {
        const f = file.files[0];
        if (!f) return;
        try {
          const data = JSON.parse(await f.text());
          if (!data || !Array.isArray(data.games)) throw new Error('bad file');
          closeSheet();
          if (await ask({ title: 'Restore this backup?', body: `It has ${data.games.length} game${data.games.length === 1 ? '' : 's'}. Everything on this phone will be replaced.`, ok: 'Restore', danger: true })) {
            S = Object.assign(blank(), data);
            S.known = Object.assign(blank().known, data.known || {});
            ensureGameTypes();
            save();
            go(S.current ? 'game' : 'home');
            toast('Backup restored.');
          }
        } catch (e) {
          toast('That file isn\u2019t a Scorekeeper backup.');
        }
        file.value = '';
      });
    });
  }

  async function exportData() {
    const d = new Date();
    const name = `scorekeeper-backup-${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}.json`;
    const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
    try {
      const fileObj = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [fileObj] })) {
        await navigator.share({ files: [fileObj], title: 'Scorekeeper backup' });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------------------------------------------------------------- score race chart
  function raceGeom(g) {
    const series = g.players.map(p => ({ id: p.id, name: p.name, color: p.color, vals: [0] }));
    g.rounds.forEach(r => series.forEach(s => {
      const v = r.scores[s.id];
      s.vals.push(s.vals[s.vals.length - 1] + (typeof v === 'number' ? v : 0));
    }));
    const n = g.rounds.length;
    const all = series.flatMap(s => s.vals);
    let lo = Math.min(0, ...all), hi = Math.max(...all);
    if (g.target > 0 && g.target <= Math.max(hi, 1) * 1.5) hi = Math.max(hi, g.target);
    if (hi === lo) hi = lo + 10;
    const raw = (hi - lo) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / mag;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const direct = series.length <= 4;
    const W = 340, H = 220;
    const m = { l: 32, r: direct ? 80 : 14, t: 12, b: 24 };
    const dx = (W - m.l - m.r) / n;
    const X = i => m.l + i * dx;
    const Y = v => m.t + (hi - v) / (hi - lo) * (H - m.t - m.b);
    return { series, n, lo, hi, step, direct, W, H, m, dx, X, Y };
  }

  function leadStory(g, geo) {
    let last = null, changes = 0;
    for (let i = 1; i <= geo.n; i++) {
      const vals = geo.series.map(s => s.vals[i]);
      const best = g.mode === 'high' ? Math.max(...vals) : Math.min(...vals);
      const leaders = geo.series.filter(s => s.vals[i] === best);
      if (leaders.length === 1) {
        if (last && last !== leaders[0].id) changes++;
        last = leaders[0].id;
      }
    }
    const winner = geo.series.find(s => s.id === last);
    if (!changes && winner) return `${winner.name} led from start to finish.`;
    return changes === 1 ? 'The lead changed hands once.' : `The lead changed hands ${changes} times.`;
  }

  function raceChart(g) {
    if (g.legacy || g.rounds.length < 2 || g.players.length < 1) return '';
    const geo = raceGeom(g);
    const { W, H, m, n, X, Y } = geo;
    let svgs = `<svg class="race" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="Score race: each player's running total after every round. Use the arrow keys to step through rounds.">`;
    for (let v = geo.lo; v <= geo.hi + 1e-9; v += geo.step) {
      const y = Y(v).toFixed(1);
      svgs += `<line class="grid ${Math.abs(v) < 1e-9 ? 'zero' : ''}" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
      svgs += `<text class="tick" x="${m.l - 6}" y="${y}" dy="3.5" text-anchor="end">${fmt(v)}</text>`;
    }
    const every = Math.ceil(n / 8);
    for (let i = 0; i <= n; i++) {
      const isLast = i === n;
      if (i % every === 0 && !(isLast === false && n - i < every && n % every !== 0) || isLast) {
        svgs += `<text class="tick" x="${X(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${i}</text>`;
      }
    }
    if (g.target > 0 && g.target <= geo.hi) {
      const y = Y(g.target).toFixed(1);
      svgs += `<line class="target" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/><text class="tlabel" x="${m.l + 4}" y="${(+y - 5).toFixed(1)}">Target ${g.target}</text>`;
    }
    geo.series.forEach(s => {
      const d = s.vals.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
      svgs += `<path class="halo" d="${d}"/><path class="line" d="${d}" stroke="${esc(s.color)}"/>`;
    });
    geo.series.forEach(s => {
      svgs += `<circle class="end" cx="${X(n).toFixed(1)}" cy="${Y(s.vals[n]).toFixed(1)}" r="4.5" fill="${esc(s.color)}"/>`;
    });
    if (geo.direct) {
      const labels = geo.series.map(s => ({ s, y: Y(s.vals[n]) })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 15) labels[i].y = labels[i - 1].y + 15;
      const over = labels.length ? labels[labels.length - 1].y - (H - m.b) : 0;
      if (over > 0) labels.forEach(l => { l.y = Math.max(m.t, l.y - over); });
      labels.forEach(l => {
        const nm = l.s.name.length > 9 ? l.s.name.slice(0, 8) + '…' : l.s.name;
        svgs += `<text class="dlabel" x="${(X(n) + 9).toFixed(1)}" y="${l.y.toFixed(1)}" dy="4"><tspan class="dl-name">${esc(nm)}</tspan> <tspan class="dl-val">${fmt(l.s.vals[n])}</tspan></text>`;
      });
    }
    svgs += `<line class="xhair" x1="0" x2="0" y1="${m.t}" y2="${H - m.b}"/><g class="hdots"></g></svg>`;
    const legend = geo.series.length >= 2
      ? `<div class="legend">${geo.series.map(s => `<span><i style="background:${esc(s.color)}"></i>${esc(s.name)}</span>`).join('')}</div>`
      : '';
    return `
      <h2 class="felt-h">Score race</h2>
      <section class="paper race-card">
        <p class="race-note">${esc(leadStory(g, geo))}</p>
        ${legend}
        <div class="race-wrap" data-race>${svgs}<div class="race-tip" hidden></div></div>
        <p class="race-hint">Touch the chart to see the scores after any round.</p>
      </section>`;
  }

  function mountRace(root, g) {
    const wrap = $('[data-race]', root);
    if (!wrap) return;
    const geo = raceGeom(g);
    const svgEl = $('svg', wrap), tip = $('.race-tip', wrap), xh = $('.xhair', svgEl), dots = $('.hdots', svgEl);
    let idx = null;
    const show = i => {
      idx = Math.max(0, Math.min(geo.n, i));
      const x = geo.X(idx);
      xh.setAttribute('x1', x); xh.setAttribute('x2', x);
      xh.style.visibility = 'visible';
      dots.innerHTML = geo.series.map(s => `<circle cx="${x}" cy="${geo.Y(s.vals[idx])}" r="4.5" fill="${esc(s.color)}"/>`).join('');
      tip.replaceChildren();
      const h = document.createElement('p');
      h.className = 'tip-h';
      h.textContent = idx === 0 ? 'Start' : `After round ${idx}`;
      tip.append(h);
      [...geo.series]
        .sort((a, b) => g.mode === 'high' ? b.vals[idx] - a.vals[idx] : a.vals[idx] - b.vals[idx])
        .forEach(s => {
          const row = document.createElement('div'); row.className = 'tip-row';
          const k = document.createElement('i'); k.style.background = s.color;
          const v = document.createElement('b'); v.textContent = fmt(s.vals[idx]);
          const nm = document.createElement('span'); nm.textContent = s.name;
          row.append(k, v, nm);
          tip.append(row);
        });
      tip.hidden = false;
      const rect = svgEl.getBoundingClientRect();
      const px = x * rect.width / geo.W;
      const tw = tip.offsetWidth;
      let left = px + 14;
      if (left + tw > rect.width) left = px - 14 - tw;
      tip.style.left = Math.max(0, left) + 'px';
    };
    const hide = () => { xh.style.visibility = 'hidden'; dots.innerHTML = ''; tip.hidden = true; idx = null; };
    wrap._hide = hide;
    const at = e => {
      const rect = svgEl.getBoundingClientRect();
      const x = (e.clientX - rect.left) * geo.W / rect.width;
      return Math.round((x - geo.m.l) / geo.dx);
    };
    svgEl.addEventListener('pointerdown', e => show(at(e)));
    svgEl.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) show(at(e)); });
    svgEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
    svgEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(idx == null ? 0 : idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx == null ? geo.n : idx - 1); }
      else if (e.key === 'Escape') hide();
    });
    svgEl.addEventListener('blur', hide);
  }

  // ---------------------------------------------------------------- share card
  let shareUrl = null;

  function shareText(g) {
    const st = standings(g);
    const winners = st.filter(p => p.rank === 1);
    const who = joinNames(winners.map(w => w.name));
    return `🏆 ${who} won ${g.name}${g.place ? ' at ' + g.place : ''}! ` + st.map(p => `${p.name} ${fmt(p.total)}`).join(', ');
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitFont(ctx, text, weight, size, family, maxW) {
    let s = size;
    do { ctx.font = `${weight} ${s}px ${family}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 18);
  }

  function drawChip(ctx, cx, cy, r, color, letter) {
    const segs = 16;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + 0.19;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a, a + Math.PI * 2 / segs); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#ffffff' : color; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.lineWidth = r * 0.05; ctx.strokeStyle = color; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2); ctx.lineWidth = r * 0.035; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(r * 0.8)}px Bricolage, sans-serif`;
    ctx.fillText(letter, cx, cy + r * 0.04);
    ctx.textBaseline = 'alphabetic';
  }

  function drawShades(ctx, cx, top, w) {
    const s = w / 64, x0 = cx - w / 2;
    const px = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x0 + x * s, top + y * s, ww * s, hh * s); };
    [[0, 0, 64, 3], [3, 3, 25, 6], [5, 9, 21, 2], [8, 11, 15, 2], [36, 3, 25, 6], [38, 9, 21, 2], [41, 11, 15, 2]].forEach(r => px(...r, '#111'));
    [[7, 4, 3, 2], [10, 6, 3, 2], [40, 4, 3, 2], [43, 6, 3, 2]].forEach(r => px(...r, '#fff'));
  }

  function drawRace(ctx, g, geo, box) {
    const { series, n } = geo;
    const lo = geo.lo, hi = geo.hi;
    const L = box.x + 70, R = box.x + box.w - (geo.direct ? 190 : 30), T = box.y, B = box.y + box.h;
    const X = i => L + i * (R - L) / n;
    const Y = v => T + (hi - v) / (hi - lo) * (B - T);
    ctx.font = '600 22px Bricolage, sans-serif';
    for (let v = lo; v <= hi + 1e-9; v += geo.step) {
      ctx.strokeStyle = Math.abs(v) < 1e-9 ? '#d9d0bf' : '#ece5d7'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(R, Y(v)); ctx.stroke();
      ctx.fillStyle = '#625d69'; ctx.textAlign = 'right'; ctx.fillText(fmt(v), L - 14, Y(v) + 8);
    }
    const every = Math.ceil(n / 8);
    ctx.textAlign = 'center';
    for (let i = 0; i <= n; i++) if (i % every === 0 || i === n) ctx.fillText(String(i), X(i), B + 38);
    if (g.target > 0 && g.target <= hi) {
      ctx.setLineDash([10, 10]); ctx.strokeStyle = '#625d69'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(L, Y(g.target)); ctx.lineTo(R, Y(g.target)); ctx.stroke(); ctx.setLineDash([]);
      ctx.textAlign = 'left'; ctx.fillText(`Target ${g.target}`, L + 8, Y(g.target) - 12);
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    series.forEach(s => {
      const path = () => { ctx.beginPath(); s.vals.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))); };
      path(); ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 14; ctx.stroke();
      path(); ctx.strokeStyle = s.color; ctx.lineWidth = 6; ctx.stroke();
    });
    series.forEach(s => {
      ctx.beginPath(); ctx.arc(X(n), Y(s.vals[n]), 11, 0, Math.PI * 2);
      ctx.fillStyle = s.color; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fffdf7'; ctx.stroke();
    });
    if (geo.direct) {
      const labels = series.map(s => ({ s, y: Y(s.vals[n]) })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 34) labels[i].y = labels[i - 1].y + 34;
      const over = labels.length ? labels[labels.length - 1].y - B : 0;
      if (over > 0) labels.forEach(l => { l.y = Math.max(T, l.y - over); });
      ctx.textAlign = 'left';
      labels.forEach(l => {
        const nm = l.s.name.length > 9 ? l.s.name.slice(0, 8) + '…' : l.s.name;
        ctx.font = '750 26px Bricolage, sans-serif'; ctx.fillStyle = '#1d1b22';
        ctx.fillText(nm, X(n) + 22, l.y + 9);
        const w = ctx.measureText(nm + ' ').width;
        ctx.font = '600 26px Bricolage, sans-serif'; ctx.fillStyle = '#625d69';
        ctx.fillText(fmt(l.s.vals[n]), X(n) + 22 + w, l.y + 9);
      });
    } else {
      // legend row under the plot
      let lx = L, ly = B + 84;
      ctx.font = '600 24px Bricolage, sans-serif'; ctx.textAlign = 'left';
      series.forEach(s => {
        const w = ctx.measureText(s.name).width + 64;
        if (lx + w > box.x + box.w) { lx = L; ly += 38; }
        ctx.fillStyle = s.color; ctx.fillRect(lx, ly - 10, 26, 6);
        ctx.fillStyle = '#625d69'; ctx.fillText(s.name, lx + 34, ly);
        lx += w;
      });
    }
  }

  async function buildShareCard(g) {
    try {
      await Promise.all([
        document.fonts.load('700 100px Kalam'),
        document.fonts.load('800 60px Bricolage'),
        document.fonts.load('600 30px Bricolage')
      ]);
    } catch (e) {}
    const st = standings(g);
    const winners = st.filter(p => p.rank === 1);
    const geo = !g.legacy && g.rounds.length >= 2 ? raceGeom(g) : null;
    const W = 1080, P = 72, rowH = 100;
    const standTop = 900;
    const standH = 40 + st.length * rowH;
    const chartTop = standTop + standH + 44;
    const legendRows = geo && !geo.direct ? Math.ceil(geo.series.length / 3) : 0;
    const chartH = geo ? 560 + legendRows * 38 : 0;
    const H = (geo ? chartTop + chartH : standTop + standH) + 120;

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const bg = x.createRadialGradient(W / 2, 0, 80, W / 2, H * 0.45, H);
    bg.addColorStop(0, '#17644b'); bg.addColorStop(1, '#0a3528');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);

    // header
    const when = g.when || g.startedAt;
    x.textAlign = 'left'; x.fillStyle = '#ebf3ee'; x.font = '800 34px Bricolage, sans-serif';
    x.fillText('Scorekeeper', P, 96);
    x.textAlign = 'right'; x.fillStyle = '#a3c4b5'; x.font = '600 30px Bricolage, sans-serif';
    x.fillText(new Date(when).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), W - P, 96);
    x.textAlign = 'center'; x.fillStyle = '#ebf3ee';
    fitFont(x, g.name, 800, 68, 'Bricolage, sans-serif', W - 2 * P);
    x.fillText(g.name, W / 2, 196);
    if (g.place) {
      x.fillStyle = '#a3c4b5';
      fitFont(x, g.place, 600, 32, 'Bricolage, sans-serif', W - 2 * P);
      x.fillText(g.place, W / 2, 246);
    }

    // winner chips with shades
    const r = 116, cy = 420;
    const gap = 40, totalW = winners.length * 2 * r + (winners.length - 1) * gap;
    winners.slice(0, 3).forEach((w, i) => {
      const cx = W / 2 - totalW / 2 + r + i * (2 * r + gap);
      x.save(); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowOffsetY = 12; x.shadowBlur = 0;
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = w.color; x.fill(); x.restore();
      drawChip(x, cx, cy, r, w.color, initial(w.name));
      drawShades(x, cx, cy - r * 0.18, r * 1.55);
    });
    x.textAlign = 'center';
    x.fillStyle = '#f2b33d'; x.font = '750 34px Bricolage, sans-serif';
    x.fillText(winners.length > 1 ? 'Winners, plural' : 'Winner winner', W / 2, 610);
    x.save(); x.translate(W / 2, 730); x.rotate(-0.035);
    fitFont(x, joinNames(winners.map(w => w.name)), 700, 140, 'Kalam, cursive', W - 2 * P);
    x.fillStyle = 'rgba(0,0,0,.28)'; x.fillText(joinNames(winners.map(w => w.name)), 0, 6);
    x.fillStyle = '#ffffff'; x.fillText(joinNames(winners.map(w => w.name)), 0, 0);
    x.restore();
    x.fillStyle = '#ebf3ee';
    fitFont(x, g.title || '', 750, 40, 'Bricolage, sans-serif', W - 2 * P);
    x.fillText(g.title || '', W / 2, 808);
    x.fillStyle = '#a3c4b5'; x.font = '600 30px Bricolage, sans-serif';
    x.fillText(`${fmt(winners[0].total)} points${g.mode === 'low' ? ', lowest at the table' : ''}`, W / 2, 854);

    // standings card
    x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 18;
    rr(x, P, standTop, W - 2 * P, standH, 36); x.fillStyle = '#fffdf7'; x.fill(); x.restore();
    const medals = ['🥇', '🥈', '🥉'];
    st.forEach((p, i) => {
      const cyRow = standTop + 20 + i * rowH + rowH / 2;
      if (i > 0) {
        x.setLineDash([8, 8]); x.strokeStyle = '#e4ddcf'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(P + 32, cyRow - rowH / 2); x.lineTo(W - P - 32, cyRow - rowH / 2); x.stroke(); x.setLineDash([]);
      }
      const spoon = st.length >= 3 && p.rank === st.length && p.rank !== 1;
      x.textAlign = 'center';
      if (p.rank <= 3 || spoon) { x.font = '44px system-ui, sans-serif'; x.fillText(spoon ? '🥄' : medals[p.rank - 1], P + 62, cyRow + 16); }
      else { x.fillStyle = '#625d69'; x.font = '750 34px Bricolage, sans-serif'; x.fillText(String(p.rank), P + 62, cyRow + 12); }
      drawChip(x, P + 142, cyRow, 32, p.color, initial(p.name));
      x.textAlign = 'left'; x.fillStyle = '#1d1b22';
      fitFont(x, p.name, 750, 40, 'Bricolage, sans-serif', W - 2 * P - 400);
      x.fillText(p.name, P + 196, cyRow + 14);
      x.textAlign = 'right';
      x.font = '700 60px Kalam, cursive';
      x.fillStyle = p.rank === 1 ? '#d7263d' : '#233a78';
      const tx = W - P - 48;
      x.fillText(fmt(p.total), tx, cyRow + 22);
      if (p.rank === 1) {
        const tw = x.measureText(fmt(p.total)).width;
        x.save(); x.translate(tx - tw / 2, cyRow + 2); x.rotate(-0.09);
        x.beginPath(); x.ellipse(0, 0, tw / 2 + 26, 40, 0, 0, Math.PI * 2);
        x.strokeStyle = '#d7263d'; x.lineWidth = 4; x.stroke(); x.restore();
      }
    });

    // race chart card
    if (geo) {
      x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 40; x.shadowOffsetY = 18;
      rr(x, P, chartTop, W - 2 * P, chartH, 36); x.fillStyle = '#fffdf7'; x.fill(); x.restore();
      x.textAlign = 'left'; x.fillStyle = '#1d1b22'; x.font = '800 36px Bricolage, sans-serif';
      x.fillText('Score race', P + 40, chartTop + 66);
      x.fillStyle = '#625d69'; x.font = '550 28px Bricolage, sans-serif';
      x.fillText(leadStory(g, geo), P + 40, chartTop + 108);
      drawRace(x, g, geo, { x: P + 20, y: chartTop + 150, w: W - 2 * P - 40, h: 330 });
    }

    x.textAlign = 'center'; x.fillStyle = '#a3c4b5'; x.font = '600 28px Bricolage, sans-serif';
    x.fillText('Kept with Scorekeeper', W / 2, H - 52);

    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    const slugName = (g.name || 'game').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';
    const file = new File([blob], `${slugName}-winner.png`, { type: 'image/png' });
    return { blob, file, text: shareText(g) };
  }

  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function openShare(g) {
    openSheet(`
      <h3><span>Share the win</span><button data-close>Close</button></h3>
      <div class="share-preview loading" id="share-prev"></div>
      <div class="sheet-actions">
        <button class="btn quiet" data-save-img disabled>Save image</button>
        <button class="btn primary grow" data-share-img disabled>${ICON.share}Share</button>
      </div>
      <p class="sheet-note share-hint">You can also press and hold the picture to save or share it.</p>`, async sh => {
      let card;
      try { card = await buildShareCard(g); }
      catch (e) { toast('Could not make the picture.'); return; }
      if (!sh.classList.contains('open') || !$('#share-prev', sh)) return;
      if (shareUrl) URL.revokeObjectURL(shareUrl);
      shareUrl = URL.createObjectURL(card.blob);
      const prev = $('#share-prev', sh);
      prev.classList.remove('loading');
      prev.innerHTML = `<img src="${shareUrl}" alt="Result card for ${esc(g.name)}">`;
      const shareBtn = $('[data-share-img]', sh), saveBtn = $('[data-save-img]', sh);
      shareBtn.disabled = false; saveBtn.disabled = false;
      shareBtn.addEventListener('click', async () => {
        const data = { files: [card.file], text: card.text };
        if (navigator.canShare && navigator.canShare({ files: [card.file] })) {
          try { await navigator.share(data); } catch (e) { if (e.name !== 'AbortError') downloadBlob(card.blob, card.file.name); }
        } else if (navigator.share) {
          try { await navigator.share({ text: card.text }); } catch (e) {}
        } else {
          downloadBlob(card.blob, card.file.name);
        }
      });
      saveBtn.addEventListener('click', () => downloadBlob(card.blob, card.file.name));
    });
  }

  // ---------------------------------------------------------------- player stats
  function computeStats(filter) {
    const games = S.games
      .filter(g => !filter || same(g.name, filter))
      .slice()
      .sort((a, b) => (a.when || a.startedAt) - (b.when || b.startedAt));
    const P = {};
    let rounds = 0, ms = 0;
    const placeCount = {}, gameCount = {};
    let closest = null;

    games.forEach(g => {
      rounds += g.legacy ? (g.legacyRounds || 0) : g.rounds.length;
      if (!g.legacy && g.endedAt) ms += Math.max(0, g.endedAt - g.startedAt);
      if (g.place) placeCount[g.place] = (placeCount[g.place] || 0) + 1;
      gameCount[g.name] = (gameCount[g.name] || 0) + 1;
      const st = standings(g);
      const count = st.length;
      if (count >= 2 && st[0].rank === 1 && st[1].rank === 2) {
        const margin = Math.abs(st[0].total - st[1].total);
        if (!closest || margin < closest.margin) closest = { margin, game: g.name, who: st[0].name, when: g.when || g.startedAt };
      }
      st.forEach(p => {
        const k = pkey(p.name);
        const o = P[k] || (P[k] = { key: k, name: p.name, color: p.color, played: 0, wins: 0, placeSum: 0, spoons: 0, cur: 0, best: 0, form: [], h2h: {}, bestRound: null, byGame: {} });
        o.name = p.name; o.color = p.color;
        o.played++; o.placeSum += p.rank;
        const bg = o.byGame[g.name] || (o.byGame[g.name] = { played: 0, wins: 0 });
        bg.played++;
        if (p.rank === 1) { o.wins++; bg.wins++; o.cur++; o.best = Math.max(o.best, o.cur); } else o.cur = 0;
        const spoon = count >= 3 && p.rank === count && p.rank !== 1;
        if (spoon) o.spoons++;
        o.form.push({ rank: p.rank, spoon, game: g.name, when: g.when || g.startedAt });
        st.forEach(q => {
          if (q === p) return;
          const kq = pkey(q.name);
          const h = o.h2h[kq] || (o.h2h[kq] = { key: kq, name: q.name, color: q.color, w: 0, l: 0, t: 0 });
          h.name = q.name; h.color = q.color;
          if (p.rank < q.rank) h.w++; else if (p.rank > q.rank) h.l++; else h.t++;
        });
      });
      if (!g.legacy && g.mode === 'high') {
        g.rounds.forEach(r => g.players.forEach(p => {
          const v = r.scores[p.id];
          const o = P[pkey(p.name)];
          if (o && typeof v === 'number' && (!o.bestRound || v > o.bestRound.v)) o.bestRound = { v, game: g.name };
        }));
      }
    });

    const players = Object.values(P).map(o => ({ ...o, rate: o.played ? o.wins / o.played : 0, avg: o.played ? o.placeSum / o.played : 0 }));
    players.sort((a, b) => b.wins - a.wins || b.rate - a.rate || a.avg - b.avg || b.played - a.played);
    const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0];
    return {
      games, players, rounds, ms,
      topPlace: top(placeCount), topGame: top(gameCount), closest
    };
  }

  const pct = r => `${Math.round(r * 100)}%`;
  const avgPlace = a => a ? (Math.round(a * 10) / 10).toFixed(1) : '–';
  const timeTotal = ms => {
    const m = Math.round(ms / 60000);
    if (!m) return '–';
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h}h ${r}m` : `${h} hr`;
  };

  function vStats() {
    const filter = view.filter || '';
    const types = uniq(S.games.map(g => g.name));
    const d = computeStats(filter);
    const scopeText = filter ? `${filter} only` : 'Across every game';

    let body = '';
    if (!d.games.length) {
      body = `
        <div class="empty-home">
          <h2>No numbers yet</h2>
          <p>Finish a game and the stats start counting.</p>
        </div>`;
    } else {
      const fourth = filter
        ? ['Favorite spot', d.topPlace ? d.topPlace[0] : '–']
        : ['Most played', d.topGame ? d.topGame[0] : '–'];
      body += `
        <div class="tiles">
          <div class="tile"><b>${d.games.length}</b><span>${d.games.length === 1 ? 'Game' : 'Games'} played</span></div>
          <div class="tile"><b>${d.rounds}</b><span>Rounds dealt</span></div>
          <div class="tile"><b class="${timeTotal(d.ms).length > 6 ? 'sm' : ''}">${esc(timeTotal(d.ms))}</b><span>At the table</span></div>
          <div class="tile"><b class="sm">${esc(fourth[1])}</b><span>${fourth[0]}</span></div>
        </div>

        <h2 class="felt-h">Leaderboard <small>Tap a player</small></h2>
        <section class="paper">
          <table class="lb">
            <thead><tr><th scope="col">Player</th><th scope="col">Wins</th><th scope="col">Played</th><th scope="col">Win %</th><th scope="col">Avg place</th></tr></thead>
            <tbody>${d.players.map((p, i) => `
              <tr class="tap" data-player="${esc(p.key)}" tabindex="0">
                <td><span class="who"><span class="r">${i + 1}</span>${chip(p, 'sm')}<span class="nm">${esc(p.name)}</span></span></td>
                <td class="wins">${p.wins}</td>
                <td>${p.played}</td>
                <td>${pct(p.rate)}</td>
                <td>${avgPlace(p.avg)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </section>`;

      const records = [];
      const streak = d.players.slice().sort((a, b) => b.best - a.best)[0];
      if (streak && streak.best >= 2) records.push({ suit: '♥', title: 'Longest win streak', who: streak.name, text: `${streak.best} wins in a row` });
      const big = d.players.filter(p => p.bestRound).sort((a, b) => b.bestRound.v - a.bestRound.v)[0];
      if (big) records.push({ suit: '♦', title: 'Biggest round', who: big.name, text: `${fmt(big.bestRound.v)} points in ${big.bestRound.game}` });
      if (d.closest && d.games.length >= 2) records.push({ suit: '♣', title: 'Closest finish', who: d.closest.who, text: `Won ${d.closest.game} by ${fmt(d.closest.margin)}` });
      const spoon = d.players.slice().sort((a, b) => b.spoons - a.spoons)[0];
      if (spoon && spoon.spoons >= 1) records.push({ suit: '♠', title: 'Most wooden spoons', who: spoon.name, text: `${spoon.spoons} last-place finish${spoon.spoons === 1 ? '' : 'es'}` });
      if (records.length) body += `<h2 class="felt-h">Records</h2><div class="awards">${records.map(awardCard).join('')}</div>`;
    }

    return {
      html: `
        ${homeHeader()}
        <div class="hero">
          <h1 class="display">Stats</h1>
          <p class="sub">${esc(scopeText)}</p>
        </div>
        ${homeTabs('stats')}
        ${types.length > 1 ? `
          <div class="filters" role="group" aria-label="Filter by game">
            <button class="ftag ${!filter ? 'on' : ''}" data-filter="">All games</button>
            ${types.map(t => `<button class="ftag ${same(t, filter) ? 'on' : ''}" data-filter="${esc(t)}">${esc(t)}</button>`).join('')}
          </div>` : ''}
        ${body}`,
      bar: `<button class="btn primary wide" data-act="new-game">Start a new game</button>`
    };
  }

  function sheetPlayer(key, filter) {
    const d = computeStats(filter || '');
    const p = d.players.find(x => x.key === key);
    if (!p) { toast(filter ? `No ${filter} games for this player yet.` : 'No games for this player yet.'); return; }
    const form = p.form.slice(-10).reverse();
    const h2h = Object.values(p.h2h).sort((a, b) => (b.w + b.l + b.t) - (a.w + a.l + a.t));
    const favGame = !filter ? Object.entries(p.byGame).sort((a, b) => b[1].wins - a[1].wins || b[1].played - a[1].played)[0] : null;
    const facts = [
      ['Current streak', p.cur ? `${p.cur} win${p.cur === 1 ? '' : 's'} in a row` : 'No active streak'],
      ['Best streak', p.best ? `${p.best} win${p.best === 1 ? '' : 's'} in a row` : 'Still waiting on the first win'],
      ['Wooden spoons', String(p.spoons)],
      p.bestRound ? ['Biggest round', `${fmt(p.bestRound.v)} in ${p.bestRound.game}`] : null,
      favGame && favGame[1].wins ? ['Best game', `${favGame[0]}, ${favGame[1].wins} of ${favGame[1].played} won`] : null
    ].filter(Boolean);

    openSheet(`
      <h3><span class="ps-head">${chip(p)}<span>${esc(p.name)}</span></span><button data-close>Done</button></h3>
      <p class="sheet-note">${esc(filter ? `${filter} only` : 'Across every game')}</p>
      <div class="tiles">
        <div class="tile"><b>${p.played}</b><span>Played</span></div>
        <div class="tile"><b>${p.wins}</b><span>Wins</span></div>
        <div class="tile"><b>${pct(p.rate)}</b><span>Win rate</span></div>
        <div class="tile"><b>${avgPlace(p.avg)}</b><span>Average place</span></div>
      </div>

      <p class="lbl">Recent form <span class="lbl-note">newest first</span></p>
      <div class="form-row">${form.map(f => `<span class="form-chip ${f.rank === 1 ? 'win' : f.spoon ? 'spoon' : ''}" title="${esc(f.game)}">${f.rank === 1 ? ICON.crown : f.rank}</span>`).join('')}</div>

      <dl class="facts plain">${facts.map(([k, v]) => `<div class="fact"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>

      ${h2h.length ? `
        <p class="lbl">Head to head <span class="lbl-note">times finished above, below</span></p>
        <ul class="h2h">${h2h.map(h => `
          <li>${chip(h, 'sm')}<span class="h2h-name">vs ${esc(h.name)}</span><span class="rec">${h.w}–${h.l}${h.t ? `<small>, ${h.t} tie${h.t === 1 ? '' : 's'}</small>` : ''}</span></li>`).join('')}
        </ul>` : ''}`);
  }

  // ---------------------------------------------------------------- sheet, dialog, toast
  const sheet = $('#sheet'), backdrop = $('#backdrop');
  function openSheet(html, mount, opts = {}) {
    sheet.onkeydown = null;
    sheet.classList.toggle('with-pad', !!opts.pad);
    sheet.innerHTML = '<div class="grab"></div>' + html;
    sheet.scrollTop = 0;
    backdrop.classList.add('open');
    sheet.classList.add('open');
    if (mount) mount(sheet);
  }
  function closeSheet() {
    backdrop.classList.remove('open');
    sheet.classList.remove('open');
    if (document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
  }
  backdrop.addEventListener('click', closeSheet);

  function ask({ title, body = '', ok = 'OK', cancel = 'Cancel', danger = false }) {
    return new Promise(resolve => {
      const d = $('#dialog');
      d.innerHTML = `
        <div class="dialog-card" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
          <h2 id="dlg-title">${esc(title)}</h2>
          ${body ? `<p>${esc(body)}</p>` : ''}
          <div class="dialog-actions">
            <button class="btn quiet" data-r="0">${esc(cancel)}</button>
            <button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button>
          </div>
        </div>`;
      d.hidden = false;
      requestAnimationFrame(() => d.classList.add('open'));
      const done = v => {
        d.classList.remove('open');
        d.onclick = null;
        document.removeEventListener('keydown', onKey);
        setTimeout(() => { d.hidden = true; d.innerHTML = ''; }, 180);
        resolve(v);
      };
      const onKey = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      d.onclick = e => {
        const b = e.target.closest('[data-r]');
        if (b) done(b.dataset.r === '1');
        else if (e.target === d) done(false);
      };
      $('[data-r="1"]', d).focus();
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------------------------------------------------------------- confetti
  function confetti() {
    if (reduceMotion) return;
    const c = $('#confetti');
    const ctx = c.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr; c.style.display = 'block';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#f2b33d', '#d7263d', '#fffdf7', '#2364d2', '#7b3fc4', '#f08a24'];
    const suits = ['♠', '♥', '♦', '♣'];
    const parts = Array.from({ length: 160 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.35,
      y: H * 0.3,
      vx: (Math.random() - 0.5) * 13,
      vy: -Math.random() * 13 - 5,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      s: 6 + Math.random() * 7,
      color: pick(colors),
      suit: Math.random() < 0.25 ? pick(suits) : null,
      wob: Math.random() * 6
    }));
    const start = performance.now();
    const frame = now => {
      const el = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = el > 3600 ? Math.max(0, 1 - (el - 3600) / 900) : 1;
      parts.forEach(p => {
        p.vy += 0.2; p.vx *= 0.975; p.vy *= 0.975;
        p.x += p.vx + Math.sin(el / 280 + p.wob) * 0.7;
        p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        if (p.suit) {
          ctx.fillStyle = p.suit === '♥' || p.suit === '♦' ? '#d7263d' : '#fffdf7';
          ctx.font = `700 ${Math.round(p.s * 2.1)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(p.suit, 0, p.s * 0.7);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        }
        ctx.restore();
      });
      if (el < 4500) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, W, H); c.style.display = 'none'; }
    };
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- events
  document.addEventListener('click', async e => {
    const close = e.target.closest('[data-close]');
    if (close) { closeSheet(); return; }

    const nav = e.target.closest('[data-go]');
    if (nav) { closeSheet(); go(nav.dataset.go); return; }

    const open = e.target.closest('[data-open]');
    if (open) { go('detail', { id: open.dataset.open }); return; }

    const filt = e.target.closest('[data-filter]');
    if (filt) { view.filter = filt.dataset.filter; render(); return; }

    const pl = e.target.closest('[data-player]');
    if (pl) { sheetPlayer(pl.dataset.player, view.name === 'stats' ? view.filter : ''); return; }

    const row = e.target.closest('tr[data-round]');
    if (row && view.name === 'game') { sheetRound(row.dataset.round); return; }

    const a = e.target.closest('[data-act]');
    if (!a) return;
    const act = a.dataset.act;
    if (act === 'to-setup2') {
      const d = ensureDraft();
      if (!d.name.trim()) d.name = 'Game night';
      save();
      go('setup2');
    }
    else if (act === 'deal') deal();
    else if (act === 'add-round') sheetRound(null);
    else if (act === 'end-game') endGame();
    else if (act === 'game-menu') sheetGameMenu();
    else if (act === 'new-game') newGame();
    else if (act === 'home-menu') sheetHomeMenu();
    else if (act === 'next-gif') {
      const g = S.games.find(x => x.id === view.id);
      if (!g) return;
      g.gif = ((g.gif || 0) + 1) % GIFS.length;
      save();
      loadGif(g);
    }
    else if (act === 'share') {
      const g = S.games.find(x => x.id === view.id);
      if (g) openShare(g);
    }
    else if (act === 'rematch') {
      const g = S.games.find(x => x.id === view.id);
      if (g) rematch(g);
    }
    else if (act === 'delete-game') {
      const g = S.games.find(x => x.id === view.id);
      if (!g) return;
      if (await ask({ title: `Delete ${g.name}?`, body: 'It disappears from your past games and the win counts. This can\u2019t be undone.', ok: 'Delete', danger: true })) {
        S.games = S.games.filter(x => x.id !== g.id);
        save(); go('home'); toast('Game deleted.');
      }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sheet.classList.contains('open')) closeSheet();
    const pl = e.target.closest && e.target.closest('tr[data-player]');
    if (pl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sheetPlayer(pl.dataset.player, view.filter || ''); }
  });
  // Tapping anywhere else hides an open chart readout.
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('[data-race]')) $$('[data-race]').forEach(w => w._hide && w._hide());
  });

  render();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
})();
