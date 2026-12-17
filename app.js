/* Scorekeeper — game night score tracker.
   Plain JS, no build step. All data lives in localStorage on the device. */
(() => {
  'use strict';

  // ---------------------------------------------------------------- constants
  const KEY = 'scorekeeper.v2';
  const OLD_KEY = 'scorekeeper.v1';
  const COLORS = ['#d7263d', '#2364d2', '#7b3fc4', '#f08a24', '#1d1b22', '#e2569b', '#0f9d8a', '#c99a1e', '#5b6b7a', '#8a5a2b'];
  const GAME_PRESETS = ['Uno', 'Rummy', 'Hearts', 'Spades', 'Phase 10', 'Yahtzee', 'Poker', 'Skip-Bo'];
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
    home: vHome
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
        <section class="paper form">${detailsEditor(d)}</section>`,
      bar: `<button class="btn primary wide" data-act="to-setup2">Next: who's playing</button>`,
      mount: root => {
        mountDetails(root, d, save);
        if (!d.place && navigator.permissions && navigator.permissions.query) {
          navigator.permissions.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted') locate(d, root); }).catch(() => {});
        }
      }
    };
  }

  function detailsEditor(o) {
    const games = uniq([...S.known.games, ...GAME_PRESETS]).slice(0, 8);
    const places = S.known.places.filter(p => !same(p, o.place)).slice(0, 6);
    return `
      <label class="lbl" for="f-name">Game</label>
      <input class="input xl" id="f-name" value="${esc(o.name)}" placeholder="Name the game" autocomplete="off" autocapitalize="words" enterkeyhint="next">
      <div class="chips">${games.map(g => `<button type="button" class="tag ${same(g, o.name) ? 'on' : ''}" data-name="${esc(g)}">${esc(g)}</button>`).join('')}</div>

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

  function mountDetails(root, o, changed) {
    const name = $('#f-name', root), when = $('#f-when', root), place = $('#f-place', root), notes = $('#f-notes', root);
    const syncTags = () => $$('[data-name]', root).forEach(b => b.classList.toggle('on', same(b.dataset.name, o.name)));
    name.addEventListener('input', () => { o.name = name.value; syncTags(); changed(); });
    $$('[data-name]', root).forEach(b => b.addEventListener('click', () => { o.name = b.dataset.name; name.value = o.name; syncTags(); changed(); }));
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
      inp.addEventListener('change', () => {
        const v = inp.value.trim();
        if (!v) { inp.value = p.name; return; }
        if (o.players.some(x => x !== p && same(x.name, v))) { toast(`${v} is already at the table.`); inp.value = p.name; return; }
        p.name = v; refresh();
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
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
    remember('games', g.name);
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

  // Add or fix a round
  function sheetRound(roundId) {
    const g = S.current;
    if (!g) return;
    const editing = roundId ? g.rounds.find(r => r.id === roundId) : null;
    const idx = editing ? g.rounds.indexOf(editing) + 1 : g.rounds.length + 1;
    const t = totals(g);
    const html = `
      <h3><span>Round ${idx}</span><button data-close>Cancel</button></h3>
      <div>${g.players.map(p => {
        const v = editing && typeof editing.scores[p.id] === 'number' ? fmt(editing.scores[p.id]) : '';
        return `
          <div class="entry">
            ${chip(p)}
            <div class="who"><strong>${esc(p.name)}</strong><span>${editing ? 'Total ' + fmt(t[p.id]) : 'Has ' + fmt(t[p.id])}</span></div>
            <button type="button" class="pm" data-pm aria-label="Make ${esc(p.name)}'s score negative">±</button>
            <input class="input" data-pid="${p.id}" inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="0" value="${esc(v)}" aria-label="${esc(p.name)}'s score">
          </div>`;
      }).join('')}</div>
      <div class="sheet-actions">
        ${editing ? '<button class="btn quiet" data-del>Delete round</button>' : ''}
        <button class="btn primary grow" data-save>${editing ? 'Save round' : `Add round ${idx}`}</button>
      </div>`;
    openSheet(html, sh => {
      const inputs = $$('input[data-pid]', sh);
      $$('[data-pm]', sh).forEach((b, i) => b.addEventListener('click', () => {
        const inp = inputs[i];
        inp.value = inp.value.startsWith('-') ? inp.value.slice(1) : '-' + inp.value;
        inp.focus();
      }));
      const commit = async () => {
        const scores = {};
        let ok = true, any = false;
        inputs.forEach(inp => {
          const raw = inp.value.trim().replace(',', '.');
          if (raw === '' || raw === '-') { scores[inp.dataset.pid] = 0; return; }
          const num = Number(raw);
          if (!isFinite(num)) { ok = false; inp.classList.add('bad'); return; }
          scores[inp.dataset.pid] = num;
          any = true;
        });
        if (!ok) { toast('Scores need to be numbers.'); return; }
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
      inputs.forEach((inp, i) => {
        inp.addEventListener('input', () => inp.classList.remove('bad'));
        inp.addEventListener('keydown', e => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          if (inputs[i + 1]) inputs[i + 1].focus(); else commit();
        });
      });
      $('[data-save]', sh).addEventListener('click', commit);
      const del = $('[data-del]', sh);
      if (del) del.addEventListener('click', async () => {
        if (!(await ask({ title: `Delete round ${idx}?`, body: 'Its scores come off everyone\u2019s total.', ok: 'Delete', danger: true }))) return;
        g.rounds = g.rounds.filter(r => r.id !== editing.id);
        save(); closeSheet(); render();
      });
      if (!editing && inputs[0]) setTimeout(() => inputs[0].focus(), 300);
    });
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
      sh => mountDetails(sh, g, () => { save(); render(); }));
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

        <h2 class="felt-h">Score pad</h2>
        ${scorePad(g, false)}
        ${fresh ? '' : `<button class="quiet-danger" data-act="delete-game">Delete this game</button>`}`,
      bar: fresh
        ? `<button class="btn ghost" data-act="rematch">Rematch</button><button class="btn primary grow" data-go="home">Done</button>`
        : `<button class="btn primary wide" data-act="rematch">Rematch</button>`,
      mount: () => {
        loadGif(g);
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
        ${resume}
        ${hall.length ? `
          <h2 class="felt-h">Bragging rights</h2>
          <div class="hall">${hall.map((h, i) => `
            <div class="hall-item ${i === 0 ? 'top' : ''}">${chip(h)}<strong>${esc(h.name)}</strong><span><b>${h.wins}</b> ${h.wins === 1 ? 'win' : 'wins'}</span></div>`).join('')}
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
            S = blank(); save(); go('setup1'); toast('All clear.');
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

  // ---------------------------------------------------------------- sheet, dialog, toast
  const sheet = $('#sheet'), backdrop = $('#backdrop');
  function openSheet(html, mount) {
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
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) closeSheet(); });

  render();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
})();
