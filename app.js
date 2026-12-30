/* The app itself: reminders, gallery, score, settings and the editor. */
(async function () {
  'use strict';
  const YD = window.YD, $ = (s, el) => (el || document).querySelector(s), esc = YD.esc;
  const view = $('#view'), sheet = $('#sheet'), demo = $('#demo');
  const em = (e) => 'emoji/' + e + '.webp', th = (e) => 'thumb/' + e + '.webp';
  const look = (r) => { const t = YD.THEMES[r.theme]; return '--c:' + t.bg + ';--ry:' + t.ray + ';--i:' + t.ink; };
  if (YD.platform === 'android' || (YD.platform === 'web' && innerWidth < 600)) document.body.classList.add('phone');

  /* ---------- Load ---------- */
  let data = (await YD.call('load')) || {}, C, tab = 'home', shows = [], swReg = null;
  data.events = data.events || []; data.snooze = data.snooze || {}; data.info = data.info || {};
  if (data.info.mediaBase) YD.mediaBase = data.info.mediaBase;
  let hello = '';
  try { C = data.config ? YD.clean(JSON.parse(data.config)) : null; } catch (e) { C = null; hello = 'Your saved setup could not be read, so I started fresh. The old file is kept as a backup.'; }
  if (!C) {
    if (data.old && data.old.length) { C = YD.fromOld(data.old); hello = data.old.length + ' reminders brought over from Jal Lijiye'; } else C = YD.defaults();
    save();
  }
  C.reminders = C.reminders.filter((r) => r.kind !== 'once' || r.at > Date.now() - 43200000 || data.snooze[r.id]);

  // 'say' holds the lines a plain phone notification can use
  function save() { C.reminders.forEach((r) => (r.say = YD.lines(r))); if (swReg) setTimeout(warm, 300); return YD.call('save', JSON.stringify(C)); }
  let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
  const byId = (id) => C.reminders.find((r) => r.id === id);
  const paused = () => C.settings.pausedUntil > Date.now();
  function nextOf(r) {
    const n = YD.nextFire(r, Math.max(Date.now(), C.settings.pausedUntil || 0)), s = r.on ? data.snooze[r.id] : 0;
    return s && s > Date.now() - 60000 && (!n || s < n) ? s : n;
  }
  const regular = () => C.reminders.filter((r) => r.kind !== 'once');
  const timers = () => C.reminders.filter((r) => r.kind === 'once' && nextOf(r));
  const soonest = () => C.reminders.map((r) => [r, nextOf(r)]).filter((x) => x[1]).sort((a, b) => a[1] - b[1])[0];

  /* ---------- Screens ---------- */
  const TABS = [['home', 'Reminders', '1f514'], ['gallery', 'Dhamaka', '1f4a5'], ['score', 'Score', '1f3c6'], ['settings', 'Settings', '1f916']];
  function nav() { $('#nav').innerHTML = TABS.map((t) => '<button data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : '') + '><img src="' + th(t[2]) + '" alt="">' + t[1] + '</button>').join(''); }
  function clearShows() { shows.forEach((s) => s.destroy()); shows = []; }
  const sw = (on, attr, label) => '<button class="sw" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" ' + attr + '></button>';

  function render() { clearShows(); nav(); view.innerHTML = SCREENS[tab](); if (tab === 'gallery') startGallery(); tickNow(); }

  const SCREENS = {
    home() {
      const s = soonest(), sc = YD.score(data.events), g = sc.today.glass, goal = C.settings.goal, i = data.info, s0 = C.settings;
      let h = '';
      if (i.platform === 'web' && !s0.webNote) h += '<div class="note"><img src="' + em('1f440') + '" alt=""><div>Keep this page open. In a browser, reminders can only show while Yaad Dhamaka is open.</div><button class="btn" data-do="gotit">Got it</button></div>';
      if (i.platform === 'android' && !(i.overlay && i.notify)) h += '<div class="note"><img src="' + em('1f97a') + '" alt=""><div>Reminders cannot fill your screen yet. Your phone needs to allow it once.</div><button class="btn" data-tab="settings">Allow it</button></div>';
      if (i.oldApp) h += '<div class="note"><img src="' + em('1f47b') + '" alt=""><div>The old Jal Lijiye app still starts with Windows, so you may get double reminders.</div><button class="btn" data-do="oldoff">Stop the old one</button></div>';
      if (paused()) h += '<div class="next" style="' + look({ theme: 'raat' }) + '"><div><p>Everything is paused</p><div class="big">Back ' + backAt() + '</div><div class="row"><button class="btn" data-do="resume">Resume now</button></div></div><img src="' + em('1f634') + '" alt=""></div>';
      else if (s) h += '<div class="next" style="' + look(s[0]) + '"><div><p>' + esc(s[0].name) + ' in</p><div class="big" data-until="' + s[1] + '"></div><div class="row"><button class="btn" data-play="' + s[0].id + '">Show it now</button><button class="btn" data-do="pause">Pause all</button></div></div><img src="' + em(s[0].emoji[0]) + '" alt=""></div>';
      else h += '<div class="next" style="' + look({ theme: 'raat' }) + '"><div><p>Nothing coming up</p><div class="big">So quiet</div><p>Switch on a reminder below, or add one.</p></div><img src="' + em('1f971') + '" alt=""></div>';

      h += '<section><div class="head"><h2>Quick timer</h2></div><div class="chips">' +
        timers().map((r) => '<button class="chip live" data-cancel="' + r.id + '" title="Tap to cancel"><img src="' + em(r.emoji[0]) + '" alt=""><div>' + esc(r.name) + '<small><span data-until="' + nextOf(r) + '"></span>, tap to cancel</small></div></button>').join('') +
        YD.TIMERS.map((t, n) => '<button class="chip" data-timer="' + n + '"><img src="' + th(t.e) + '" alt=""><div>' + t.m + ' min<small>' + t.name + '</small></div></button>').join('') +
        '<button class="chip" data-do="owntimer"><img src="' + th('23f0') + '" alt=""><div>Other<small>Pick minutes</small></div></button></div><div id="own"></div></section>';

      if (C.reminders.some((r) => r.glass)) h += '<section><div class="water"><div><h2>' + g + ' of ' + goal + ' glasses</h2><p class="soft">' + (g >= goal ? 'Goal done. You are basically a river.' : g ? 'Keep going, aur piyo.' : 'Pehla glass pending hai.') + '</p></div><div class="glasses" aria-hidden="true">' +
        Array.from({ length: Math.max(goal, Math.min(g, 30)) }, (_, n) => '<i class="glass' + (n < g ? ' full' : '') + '"></i>').join('') + '</div><div class="row">' + (g ? '<button class="btn" data-glass="-1">Undo</button>' : '') + '<button class="btn go" data-glass="1">I drank one</button></div></div></section>';

      h += '<section><div class="head"><h2>Your reminders</h2></div><div class="cards">' + regular().map(card).join('') + '<button class="add" data-do="add"><img src="' + th('1f4e3') + '" alt="">Add a reminder</button></div></section>';
      return h;
    },
    gallery() {
      const list = regular().length ? regular() : [YD.make('water')], opts = list.map((r) => '<option value="' + r.id + '"' + (r.id === galFor ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('');
      return '<section style="margin-top:8px"><div class="head" style="flex-wrap:wrap"><div><h2>Pick your dhamaka</h2><p class="soft">Tap one to see it on your whole screen.</p></div><label class="row"><span class="small soft">Show with</span><select id="galfor">' + opts + '</select></label></div><div class="gal">' +
        YD.SCENES.map((s) => '<button class="scene" data-scene="' + s[0] + '"><span class="mock"><span class="fake"></span></span><b>' + s[1] + '</b><span>' + s[2] + '</span></button>').join('') + '</div></section>';
    },
    score() {
      const s = YD.score(data.events), nx = s.next, w = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const n = (s.days[YD.dayKey(d)] || { done: 0 }).done, e = n === 0 ? '1f634' : n < 3 ? '1f971' : n < 6 ? '1f60e' : n < 10 ? '1f929' : '1f525';
        w.push('<div class="' + (i ? '' : 'today') + '"><img src="' + (i ? th(e) : em(e)) + '" alt="">' + (i ? d.toLocaleDateString('en', { weekday: 'short' }) : 'Today') + '<small>' + n + ' done</small></div>');
      }
      return '<div class="level"><img src="' + em(s.level[3]) + '" alt=""><div style="flex:1"><p>Your level</p><h2>' + s.level[1] + '</h2><p>' + s.level[2] + '</p>' +
        (nx ? '<div class="bar"><i style="width:' + Math.round(((s.pts - s.level[0]) / (nx[0] - s.level[0])) * 100) + '%"></i></div><p class="small">' + (nx[0] - s.pts) + ' points to ' + nx[1] + '</p>' : '') + '</div></div>' +
        '<section class="facts"><div class="fact"><b>' + s.pts + '</b>points</div><div class="fact"><b>' + s.streak + '</b>day streak</div><div class="fact"><b>' + s.today.done + '</b>done today</div><div class="fact"><b>' + s.today.snooze + '</b>excuses today</div></section>' +
        '<section><h2 style="margin-bottom:12px">Last 7 days</h2><div class="week">' + w.join('') + '</div><p class="soft small" style="margin-top:10px">Each reminder you finish gives 10 points. Finish 3 in a day to keep your streak.</p></section>';
    },
    settings() {
      const i = data.info, s = C.settings, o = (b, small, right) => '<div class="opt"><div><b>' + b + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</div>' + right + '</div>';
      const perm = (ok, b, small, w) => o(b, small, ok ? '<span class="ok">Allowed</span>' : '<button class="btn go" data-perm="' + w + '">Allow</button>');
      let h = '';
      if (i.platform === 'web') {
        const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), isApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
        const how = ios ? 'Tap the Share button, then "Add to Home Screen".' : /Android/.test(ua) ? 'Open the browser menu, then tap "Install app" or "Add to Home screen".' : /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) ? 'In Safari, open the File menu and choose "Add to Dock".' : 'Click the install icon at the end of the address bar.';
        h += '<section style="margin-top:8px"><h2 style="margin-bottom:12px">On this device</h2><div class="list">' +
          o('Keep this page open', 'In a browser, reminders can only fill the screen while Yaad Dhamaka is open.', '') +
          (location.protocol === 'https:' && !isApp ? o('Make it an app', how + ' It then opens full screen, and works with no internet.', '') : '') +
          (window.Notification ? o('Call me back', 'Sends a notification when a reminder is due and this page is behind something else.', Notification.permission === 'granted' ? '<span class="ok">Allowed</span>' : '<button class="btn go" data-do="notify">Allow</button>') : '') +
          (navigator.wakeLock ? o('Keep the screen on', 'Good for a tablet standing on your desk.', sw(s.awake, 'data-set="awake"', 'Keep the screen on')) : '') + '</div></section>';
      }
      if (i.platform === 'android') h += '<section style="margin-top:8px"><h2 style="margin-bottom:12px">Let it fill your screen</h2><div class="list">' +
        perm(i.overlay, 'Show over other apps', 'Needed for the full-screen dhamaka. Find Yaad Dhamaka in the list and switch it on.', 'overlay') +
        perm(i.notify, 'Notifications', 'A backup, in case the big one is blocked.', 'notify') +
        (i.exact === false ? perm(false, 'Exact alarms', 'So reminders come on time.', 'exact') : '') +
        (i.fullscreen === false ? perm(false, 'Full-screen alerts', 'Shows reminders on the lock screen.', 'fullscreen') : '') +
        perm(i.battery, 'Do not put me to sleep', 'Stops battery saver from blocking reminders.', 'battery') +
        (/xiaomi|redmi|poco|vivo|oppo|realme|oneplus|huawei|honor/i.test(i.brand || '') ? o('One more step on ' + esc(i.brand), 'Open app settings. Turn on Autostart, plus "Show on lock screen" and "Open windows in background" if you see them.', '<button class="btn" data-perm="app">Open</button>') : '') + '</div></section>';
      h += '<section><h2 style="margin-bottom:12px">How it behaves</h2><div class="list">' +
        (i.platform === 'win' ? o('Start with Windows', 'Runs quietly near the clock.', sw(i.autostart, 'data-native="autostart"', 'Start with Windows')) +
          o('Be polite in meetings', 'Shows a small corner card while you present or use a full-screen app.', sw(s.polite, 'data-set="polite"', 'Be polite in meetings')) : '') +
        o('Snooze for', '', '<label class="row"><input type="number" min="1" max="120" value="' + s.snooze + '" data-num="snooze" aria-label="Snooze minutes"> min</label>') +
        o('Water goal', '', '<label class="row"><input type="number" min="1" max="30" value="' + s.goal + '" data-num="goal" aria-label="Glasses per day"> glasses</label>') +
        o('Naughty snooze button', 'Snooze twice in a row and the button starts running away.', sw(s.naughty, 'data-set="naughty"', 'Naughty snooze button')) + '</div></section>' +
        '<section><h2 style="margin-bottom:12px">Same setup on phone and PC</h2><div class="list">' +
        o('Copy my setup', 'Send the text to yourself on WhatsApp, then paste it in the other device. Your GIFs and videos stay here.', '<button class="btn" data-do="copy">Copy</button>') +
        '<div class="opt" style="display:block"><b>Paste a setup</b><small>This replaces your reminders on this device.</small><textarea id="paste" style="margin:8px 0" aria-label="Setup text" placeholder="Paste the text here"></textarea><button class="btn" data-do="paste">Use this setup</button></div></div></section>' +
        '<p class="soft small" style="margin-top:22px">Animated emojis are Noto Emoji by Google, used under CC BY 4.0. Font is Baloo Paaji 2 by Ek Type, under the Open Font License. Memes come from GIPHY and Tenor and belong to the people who made them. Everything stays on this device.</p>';
      return h;
    }
  };
  let galFor = null;
  function card(r) {
    const n = nextOf(r);
    return '<article class="rem' + (r.on ? '' : ' off') + '" style="' + look(r) + '"><button class="open" data-edit="' + r.id + '"><b>' + esc(r.name) + '</b><img src="' + (r.on ? em : th)(r.emoji[0]) + '" alt=""><span class="when">' + YD.describe(r) + '</span></button>' +
      '<div class="foot"><span>' + (!r.on ? 'Off' : paused() ? 'Paused' : n ? 'In <span data-until="' + n + '"></span>' : '') + '</span><button class="mini" data-play="' + r.id + '">Show</button>' + sw(r.on, 'data-on="' + r.id + '"', r.name + ' on or off') + '</div></article>';
  }
  function backAt() { const d = new Date(C.settings.pausedUntil); return (d.toDateString() === new Date().toDateString() ? 'at ' : 'tomorrow, ') + YD.clock(d.getHours() * 60 + d.getMinutes()); }

  let watch;
  function startGallery() {
    const r = byId(galFor) || regular()[0] || YD.make('water'); galFor = r.id;
    if (watch) watch.disconnect();
    // Only the previews you can see are playing
    watch = new IntersectionObserver((es) => es.forEach((e) => {
      const el = e.target;
      if (e.isIntersecting && !el.show) {
        let sc = el.closest('[data-scene]').dataset.scene;
        el.show = YD.mount(el, { r, scene: sc, mini: true, force: true }); shows.push(el.show);
      } else if (!e.isIntersecting && el.show) { el.show.destroy(); shows = shows.filter((s) => s !== el.show); el.show = null; }
    }), { rootMargin: '40px' });
    view.querySelectorAll('.mock').forEach((m) => watch.observe(m));
  }

  /* ---------- Clock ---------- */
  function tickNow() { const now = Date.now(); document.querySelectorAll('[data-until]').forEach((el) => { const left = +el.dataset.until - now; el.textContent = left > 0 ? YD.until(left) : 'now'; }); }
  let stale = 0;
  setInterval(() => {
    if (document.hidden) { if (YD.platform === 'web') webAlert(); return; }
    tickNow();
    const due = [...document.querySelectorAll('[data-until]')].some((el) => +el.dataset.until < Date.now());
    if (due && !stale && sheet.hidden && demo.hidden) { stale = setTimeout(() => { stale = 0; refresh(); }, 1500); }
    if (YD.platform === 'web') webTick();
  }, 1000);
  /* ---------- Browser only: the page itself rings the reminders, so it works while the page is open ---------- */
  let webLast = Date.now(), webQueue = [], told = {}, lock = null;
  const keep = () => YD.ls.setItem('yd-sn', JSON.stringify(data.snooze));
  function webDue(now) {
    const from = Math.max(webLast, C.settings.pausedUntil || 0);
    return C.reminders.filter((r) => {
      // Back after a long gap: only the last hour still counts. Quick timers always do.
      const n = YD.nextFire(r, r.kind === 'once' ? from : Math.max(from, now - 3600000)), s = r.on && data.snooze[r.id];
      return (n && n <= now) || (s && s <= now && now >= from);
    });
  }
  function webTick() {
    const now = Date.now(), due = webDue(now);
    due.forEach((r) => { delete data.snooze[r.id]; if (!webQueue.includes(r.id)) webQueue.push(r.id); });
    if (due.length) keep();
    webLast = now; told = {};
    if (document.title !== 'Yaad Dhamaka') document.title = 'Yaad Dhamaka';
    if (demo.hidden && webQueue.length) { const r = byId(webQueue.shift()); if (r && r.on) play(r); }
  }
  // The page is behind something else, so it cannot take over the screen. It calls you back instead.
  function webAlert() {
    const r = webDue(Date.now()).filter((x) => !told[x.id])[0];
    if (!r) return;
    told[r.id] = 1; document.title = '\u{1F514} ' + r.name;
    if (r.sound !== 'none') YD.play(r.sound, r.volume);
    try {
      if (!window.Notification || Notification.permission !== 'granted') return;
      const o = { body: YD.pick(YD.lines(r)), icon: 'icon-192.png', tag: r.id };
      if (swReg) swReg.showNotification(r.name, o); else { const n = new Notification(r.name, o); n.onclick = () => { window.focus(); n.close(); }; }
    } catch (e) { /* some phones allow this only from the installed app */ }
  }
  async function awake() {
    if (YD.platform !== 'web' || !navigator.wakeLock) return;
    try {
      if (!C.settings.awake || document.hidden) { if (lock) lock.release(); return; }
      if (!lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    } catch (e) { lock = null; }
  }
  // Save the pictures this setup needs, so reminders still look right with no internet
  function warm() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return;
    const urls = new Set(window.YD_EMOJI.map((e) => th(e[0])).concat(window.YD_MEMES.map((m) => 'memes/t/' + m[0] + '.webp')));
    ['1f389', '1f644', '1f525', '2b50', '1f44f', '1f602', '1f923', '1f92a', '1f929', '1f634', '1f971'].forEach((e) => urls.add(em(e)));
    C.reminders.forEach((r) => { r.emoji.forEach((e) => urls.add(em(e))); r.memes.forEach((m) => urls.add('memes/' + m + '.webp').add(em(YD.MEME[m].sticker))); });
    urls.forEach((u) => fetch(u).catch(() => {}));
  }
  async function refresh() {
    const d = await YD.call('load'); if (!d) return;
    if (YD.platform !== 'web') data.snooze = d.snooze || {};
    data.events = d.events || []; data.info = d.info || data.info;
    // The tray menu or a finished reminder may have changed the saved setup
    if (sheet.hidden && d.config) { try { C = YD.clean(JSON.parse(d.config)); } catch (e) { /* keep what is on screen */ } }
    if (sheet.hidden && !typing()) render();
  }
  const typing = () => /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
  YD.on('refresh', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); awake(); });

  /* ---------- Play full screen ---------- */
  let snoozed = {};
  function play(r, scene, test) {
    const c = Object.assign({}, r); if (scene) { c.scene = scene; c.shape = 'full'; }
    if (YD.platform !== 'web') return YD.call('test', c);
    demo.hidden = false; demo.innerHTML = '';
    const show = YD.mount(demo, { r: c, settings: C.settings, snoozes: snoozed[r.id] || 0, force: !!scene, onEnd(action, x) {
      show.destroy(); demo.hidden = true;
      if (!test) {
        snoozed[r.id] = action === 'snooze' ? (snoozed[r.id] || 0) + 1 : 0;
        if (action === 'snooze') data.snooze[r.id] = Date.now() + x.minutes * 60000;
        else if (action === 'timeout' && r.nag) data.snooze[r.id] = Date.now() + 300000;
        keep();
        log({ t: Date.now(), id: r.id, a: action, g: r.glass ? 1 : 0 });
      }
      if (sheet.hidden) render();
    } });
  }
  function log(e) { data.events.push(e); YD.call('log', e); }
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (!demo.hidden) { const s = $('.st-skip', demo); if (s) s.click(); } else if (!sheet.hidden) closeSheet(); });

  /* ---------- Clicks on the main screens ---------- */
  const DO = {
    add: chooser,
    resume() { C.settings.pausedUntil = 0; save(); render(); },
    gotit() { C.settings.webNote = true; save(); render(); },
    async notify() {
      let p = 'denied'; try { p = await Notification.requestPermission(); } catch (e) { /* not offered here */ }
      render(); toast(p === 'granted' ? 'Done. I will call you back when a reminder is due.' : 'Your browser blocked it. Allow notifications for this page in the browser settings.');
    },
    pause() { openPause(); },
    async oldoff() { await YD.call('oldoff'); data.info.oldApp = false; render(); toast('Done. Also right-click its water drop near the clock and choose Exit.'); },
    owntimer() {
      const o = $('#own'); if (o.innerHTML) { o.innerHTML = ''; return; }
      o.innerHTML = '<div class="row" style="margin-top:12px"><input type="number" id="om" min="1" max="1440" value="15" aria-label="Minutes"> min, for <input type="text" id="on" maxlength="40" placeholder="What is it for?" style="width:240px" aria-label="Timer name"><button class="btn go" data-do="startown">Start</button></div>'; $('#om').select();
    },
    startown() { addTimer(Math.min(1440, Math.max(1, +$('#om').value || 15)), $('#on').value.trim() || 'Time is up', '23f0'); },
    async copy() {
      const c = JSON.parse(JSON.stringify(C)); c.reminders = c.reminders.filter((r) => r.kind !== 'once').map((r) => Object.assign(r, { media: [] })); c.settings.pausedUntil = 0;
      const text = JSON.stringify(c);
      let ok = true;
      if (YD.platform !== 'web') await YD.call('copy', text); else try { await navigator.clipboard.writeText(text); } catch (e) { ok = false; }
      if (ok) return toast('Copied. Now paste it on your other device.');
      // The browser would not copy by itself: put the text in the box, ready to copy by hand
      const box = $('#paste'); box.value = text; box.focus(); box.select(); toast('Copy the selected text, then paste it on your other device.');
    },
    paste() {
      try { const n = YD.clean(JSON.parse($('#paste').value.trim())); C = n; save(); tab = 'home'; render(); scrollTo(0, 0); toast(n.reminders.length + ' reminders added'); }
      catch (e) { toast('That text is not a Yaad Dhamaka setup. Copy it again, all of it.'); }
    }
  };
  function addTimer(m, name, e) {
    C.reminders.push(YD.make('custom', { name, emoji: [e, '23f0', '1f389'], kind: 'once', at: Date.now() + m * 60000, scene: 'slam', theme: 'haldi', tones: [], own: ['Time is up!', 'Bhaago! ' + name + '!'], back: 'see' }));
    save(); render(); toast(name + ' in ' + m + ' min');
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b || sheet.contains(b) || demo.contains(b)) return;
    const d = b.dataset;
    if (d.tab) { tab = d.tab; render(); scrollTo(0, 0); }
    else if (d.do) DO[d.do](b);
    else if (d.edit) edit(byId(d.edit));
    else if (d.play) play(byId(d.play), null, true);
    else if (d.scene) play(byId(galFor) || YD.make('water'), d.scene, true);
    else if (d.on) { const r = byId(d.on); r.on = !r.on; save(); render(); const f = $('[data-on="' + r.id + '"]'); if (f) f.focus(); }
    else if (d.timer) { const t = YD.TIMERS[d.timer]; addTimer(t.m, t.name, t.e); }
    else if (d.cancel) { const r = byId(d.cancel); C.reminders = C.reminders.filter((x) => x !== r); save(); render(); toast(r.name + ' cancelled'); }
    else if (d.glass) { log({ t: Date.now(), a: 'glass', n: +d.glass }); render(); if (+d.glass > 0) YD.play('drop', 40); }
    else if (d.set) { C.settings[d.set] = !C.settings[d.set]; save(); b.setAttribute('aria-checked', C.settings[d.set]); if (d.set === 'awake') awake(); }
    else if (d.native) { const on = b.getAttribute('aria-checked') !== 'true'; YD.call(d.native, on).then((r) => { data.info[d.native] = r === null ? on : r; b.setAttribute('aria-checked', !!data.info[d.native]); }); }
    else if (d.perm) YD.call('perm', d.perm);
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.id === 'galfor') { galFor = t.value; render(); }
    if (t.dataset.num) { const v = Math.min(+t.max, Math.max(+t.min, Math.round(+t.value) || +t.min)); t.value = v; C.settings[t.dataset.num] = v; save(); }
  });

  /* ---------- Sheets ---------- */
  let back;
  function openSheet(html) { back = document.activeElement; clearShows(); if (watch) watch.disconnect(); sheet.innerHTML = html; sheet.hidden = false; sheet.scrollTop = 0; document.body.style.overflow = 'hidden'; const f = $('button', sheet); if (f) f.focus({ preventScroll: true }); if (YD.platform !== 'win') history.pushState({ s: 1 }, ''); }
  function closeSheet(fromPop) { if (sheet.hidden) return; clearShows(); sheet.hidden = true; sheet.innerHTML = ''; sheet.onclick = sheet.oninput = sheet.onchange = null; document.body.style.overflow = ''; if (YD.platform !== 'win' && fromPop !== true && history.state && history.state.s) history.back(); render(); if (back && back.isConnected) back.focus(); }
  addEventListener('popstate', () => closeSheet(true));

  function openPause() {
    openSheet('<div class="ed-top"><h2>Pause all reminders</h2><button class="btn" data-x>Back</button></div><div class="tpls">' +
      [[30, '30 minutes', '1f910'], [60, '1 hour', '1f971'], [180, '3 hours', '1f634'], [0, 'Until tomorrow', '1f31d']].map((p) => '<button class="tpl" style="' + look({ theme: 'raat' }) + '" data-p="' + p[0] + '"><img src="' + em(p[2]) + '" alt="">' + p[1] + '</button>').join('') + '</div>');
    sheet.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p !== undefined) { const m = +b.dataset.p, d = new Date(); C.settings.pausedUntil = m ? Date.now() + m * 60000 : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 6).getTime(); save(); }
      closeSheet();
    };
  }
  function chooser() {
    openSheet('<div class="ed-top"><h2>What should I remind you about?</h2><button class="btn" data-x>Back</button></div><div class="tpls">' +
      Object.entries(YD.TEMPLATES).map(([k, t]) => '<button class="tpl" style="' + look(t) + '" data-t="' + k + '"><img src="' + th(t.emoji[0]) + '" alt="">' + t.name + '<small>' + t.hint + '</small></button>').join('') + '</div>');
    sheet.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) edit(YD.make(b.dataset.t), true); else closeSheet(); };
  }

  /* ---------- Editor ---------- */
  const seg = (key, val, list, cls) => '<div class="seg ' + (cls || '') + '" role="group">' + list.map((o) => '<button data-k="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (Array.isArray(val) ? val.map(String).includes(String(o[0])) : String(val) === String(o[0])) + '"' + (o[3] || '') + '>' + (o[2] ? '<img src="' + th(o[2]) + '" alt="">' : '') + o[1] + '</button>').join('') + '</div>';
  const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), mh = (s) => { const p = s.split(':'); return +p[0] * 60 + +p[1]; };

  function edit(orig, isNew) {
    if (!orig) return;
    const r = JSON.parse(JSON.stringify(orig)); let picking = false, find = '', pv = null;
    openSheet('<div class="ed-top"><h2>' + (isNew ? 'New reminder' : 'Change reminder') + '</h2><button class="btn" data-x>Cancel</button><button class="btn go" data-save>Save</button></div><div class="ed"><div id="form"></div><aside><div class="mock"><div class="fake"></div></div><button class="btn" data-try><img src="' + th('1f4a5') + '" alt="">Try it on my screen</button></aside></div>');
    const form = $('#form', sheet), mock = $('.mock', sheet);
    function preview() { if (pv) { pv.destroy(); shows = shows.filter((s) => s !== pv); pv = null; } if (mock.offsetParent) { pv = YD.mount(mock, { r, mini: true, force: true, settings: C.settings }); shows.push(pv); } }
    const slide = (k, min, max, step, text) => '<div class="slide"><input type="range" data-r="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + r[k] + '" aria-label="' + k + '"><output>' + text(r[k]) + '</output></div>';
    const TXT = { size: (v) => (v < 0.9 ? 'Small' : v < 1.2 ? 'Normal' : v < 1.7 ? 'Big' : 'Huge'), seconds: (v) => v + ' sec', volume: (v) => (v ? v + '%' : 'Mute') };
    const opt = (k, b, s) => '<div class="opt"><div><b>' + b + '</b><small>' + s + '</small></div>' + sw(r[k], 'data-b="' + k + '"', b) + '</div>';
    const pickList = () => window.YD_EMOJI.filter((e) => !find || (e[1] + ' ' + e[2]).toLowerCase().includes(find.toLowerCase())).map((e) => '<button data-pick="' + e[0] + '" aria-pressed="' + r.emoji.includes(e[0]) + '" title="' + e[1] + '" aria-label="' + e[1] + '"><img loading="lazy" src="' + th(e[0]) + '" alt=""></button>').join('') || '<p class="soft">Nothing found. Try "food" or "party".</p>';

    function draw() {
      const y = sheet.scrollTop;
      form.innerHTML =
        '<section><h3>What</h3><input type="text" data-t="name" maxlength="40" value="' + esc(r.name) + '" aria-label="Reminder name">' +
        '<p class="sub">Emojis <span class="soft">up to 6, first one is the hero</span></p><div class="emo">' + r.emoji.map((e) => '<button class="x" data-rm="' + e + '" aria-label="Remove emoji"><img src="' + th(e) + '" alt=""></button>').join('') + (r.emoji.length < 6 || picking ? '<button class="plus" data-picker aria-label="Add emoji" aria-expanded="' + picking + '">' + (picking ? '−' : '+') + '</button>' : '') + '</div>' +
        (picking ? '<div class="picker"><input type="text" data-find placeholder="Search: food, party, animal..." value="' + esc(find) + '" aria-label="Search emojis"><div class="emo" id="plist">' + pickList() + '</div></div>' : '') + '</section>' +

        '<section><h3>When</h3>' + seg('kind', r.kind, [['every', 'Again and again'], ['times', 'At set times']]) +
        (r.kind === 'every' ? '<p class="sub">Every</p>' + seg('every', r.every, [[20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [120, '2 hours']]) + '<div class="row" style="margin-top:10px">or <input type="number" data-n="every" min="1" max="1440" value="' + r.every + '" aria-label="Minutes between reminders"> minutes</div>' +
          '<p class="sub">Only between</p><div class="row"><input type="time" data-m="from" value="' + hm(r.from) + '" aria-label="From"> and <input type="time" data-m="to" value="' + hm(r.to) + '" aria-label="Until"><button class="btn" data-allday>All day</button></div>' + (r.from === r.to ? '<p class="soft small" style="margin-top:6px">Same time twice means all day and night.</p>' : '')
          : '<p class="sub">Times</p><div class="times">' + r.times.map((t, i) => '<span><input type="time" data-time="' + i + '" value="' + hm(t) + '" aria-label="Time ' + (i + 1) + '">' + (r.times.length > 1 ? '<button data-deltime="' + i + '" aria-label="Remove time">×</button>' : '') + '</span>').join('') + '<button class="btn" data-addtime>Add time</button></div>') +
        '<p class="sub">Days</p>' + seg('days', r.days, [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']], 'days') + '</section>' +

        '<section><h3>Dhamaka</h3>' + seg('scene', r.scene, YD.SCENES.map((s) => [s[0], s[1]])) +
        '<p class="sub">Colour</p>' + seg('theme', r.theme, Object.entries(YD.THEMES).map(([k, t]) => [k, '', '', ' style="--c:' + t.bg + '" title="' + t.name + '" aria-label="' + t.name + '"']), 'sws') +
        '<p class="sub">How much?</p>' + seg('party', r.party, [[1, 'Thoda', '1f642'].slice(0, 2), [2, 'Full'], [3, 'Pagal']]) +
        '<p class="sub">Emoji size</p>' + slide('size', 0.6, 2, 0.1, TXT.size) +
        '<p class="sub">Behind it</p>' + seg('back', r.back, [['see', 'See my screen'], ['solid', 'Cover everything']]) +
        '<p class="sub">Space it takes</p>' + seg('shape', r.shape, [['full', 'Whole screen'], ['corner', YD.platform === 'android' || document.body.classList.contains('phone') ? 'Just a notification' : 'Small corner card']]) +
        '<p class="sub">Stays for</p>' + slide('seconds', 5, 120, 5, TXT.seconds) + '</section>' +

        '<section><h3>What it says</h3>' + seg('tones', r.tones, YD.TONES) +
        '<p class="sub">Your own lines <span class="soft">one per line</span></p><textarea data-own aria-label="Your own lines" placeholder="Beta, pani pi lo">' + esc(r.own.join('\n')) + '</textarea>' +
        '<p class="sub">Done button says</p><input type="text" data-t="done" maxlength="24" value="' + esc(r.done) + '" aria-label="Done button text"></section>' +

        '<section><h3>Memes</h3><p class="soft" style="margin:-6px 0 10px">Tap to add or remove. A different one shows up each time.</p><div class="memes">' + window.YD_MEMES.map((m) => '<button data-meme="' + m[0] + '" aria-pressed="' + r.memes.includes(m[0]) + '"><img loading="lazy" src="memes/t/' + m[0] + '.webp" alt=""><span>' + m[1] + '</span></button>').join('') + '</div>' +
        '<p class="sub">How memes move</p>' + seg('fx', r.fx, YD.FX) +
        '<p class="sub">Your own GIFs and videos</p><div class="files">' + r.media.map((m, i) => '<div><img src="' + th(m.video ? '1f4bb' : '2728') + '" width="28" alt=""><span>' + esc(m.name || m.file) + '</span><button data-delmedia="' + i + '" aria-label="Remove file">×</button></div>').join('') + '</div>' +
        (YD.platform === 'web' ? '<p class="soft small">Adding your own files works in the Windows and Android apps.</p>' : '<button class="btn" data-addmedia>Add GIF, photo or video</button><p class="soft small" style="margin-top:8px">They join the memes above. To see only yours, remove the memes.</p>') + (r.media.some((m) => m.video) ? '<div class="list" style="margin-top:10px">' + opt('mediaSound', 'Play the video sound', 'Used in place of the reminder sound.') + '</div>' : '') + '</section>' +

        '<section><h3>Sound</h3>' + seg('sound', r.sound, YD.SOUNDS) + '<p class="sub">Volume</p>' + slide('volume', 0, 100, 5, TXT.volume) + '<div class="list" style="margin-top:8px">' + opt('speak', 'Say it out loud', 'A voice reads the reminder.') + (YD.platform === 'win' ? '' : opt('buzz', 'Vibrate', 'Phone only.')) + '</div></section>' +

        '<section><h3>How to finish it</h3>' + seg('finish', r.finish, [['tap', 'One tap'], ['hold', 'Hold the button'], ['pop', 'Pop 5 emojis']]) + '<div class="list" style="margin-top:12px">' + opt('nag', 'Do not let me ignore it', 'Comes back every 5 minutes until you answer.') + opt('glass', 'Counts as a glass of water', 'Adds to your water goal.') + '</div></section>' +
        (isNew ? '' : '<section><button class="btn bad" data-del>Delete this reminder</button></section>');
      sheet.scrollTop = y;
    }
    draw(); preview();
    const redraw = () => { draw(); preview(); };

    sheet.onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('x' in d) return closeSheet();
      if ('save' in d) {
        const c = YD.clean({ reminders: [r] }).reminders[0]; c.on = isNew ? true : r.on;
        const i = C.reminders.findIndex((x) => x.id === orig.id); if (i < 0) C.reminders.push(c); else C.reminders[i] = c;
        delete data.snooze[c.id]; await save(); tab = 'home'; closeSheet(); const n = nextOf(c); return toast(n && !paused() ? 'Saved. Next one in ' + YD.until(n - Date.now()) : 'Saved');
      }
      if ('try' in d) return play(YD.clean({ reminders: [r] }).reminders[0], null, true);
      if ('del' in d) { if (b.dataset.sure) { C.reminders = C.reminders.filter((x) => x.id !== orig.id); save(); closeSheet(); return toast(orig.name + ' deleted'); } b.dataset.sure = 1; b.textContent = 'Tap again to delete'; return; }
      if (d.k) {
        const v = d.v;
        if (d.k === 'days') { const n = +v; r.days = r.days.includes(n) ? r.days.filter((x) => x !== n) : r.days.concat(n); if (!r.days.length) { r.days = [n]; toast('Keep at least one day'); } }
        else if (d.k === 'tones') r.tones = r.tones.includes(v) ? r.tones.filter((x) => x !== v) : r.tones.concat(v);
        else r[d.k] = d.k === 'every' || d.k === 'party' ? +v : v;
        if (d.k === 'sound') YD.play(v, r.volume);
        redraw(); const f = $('[data-k="' + d.k + '"][data-v="' + v + '"]', form); if (f) f.focus({ preventScroll: true }); return;
      }
      if (d.b) { r[d.b] = !r[d.b]; b.setAttribute('aria-checked', r[d.b]); return; }
      if ('picker' in d) { picking = !picking; find = ''; return draw(); }
      if (d.rm) { if (r.emoji.length > 1) { r.emoji = r.emoji.filter((e) => e !== d.rm); redraw(); } else toast('Keep at least one emoji'); return; }
      if (d.pick) {
        if (r.emoji.includes(d.pick)) { if (r.emoji.length > 1) r.emoji = r.emoji.filter((e) => e !== d.pick); } else if (r.emoji.length < 6) r.emoji.push(d.pick); else return toast('6 is the limit. Remove one first.');
        const p = $('#plist').scrollTop; redraw(); $('#plist').scrollTop = p; return;
      }
      if (d.meme) {
        const on = r.memes.includes(d.meme); r.memes = on ? r.memes.filter((m) => m !== d.meme) : [d.meme].concat(r.memes); // newest first, so the preview shows it
        b.setAttribute('aria-pressed', !on); return preview();
      }
      if ('allday' in d) { r.from = r.to = 0; return draw(); }
      if ('addtime' in d) { r.times.push(Math.min(1439, (r.times[r.times.length - 1] || 540) + 60)); return draw(); }
      if (d.deltime) { r.times.splice(+d.deltime, 1); return draw(); }
      if (d.delmedia) { r.media.splice(+d.delmedia, 1); return draw(); }
      if ('addmedia' in d) { if (YD.platform === 'web') return toast('Works in the Windows and phone apps'); const got = await YD.call('pick'); if (got) addMedia(got); }
    };
    function addMedia(list) { if (sheet.hidden) return; (list.files || []).forEach((m) => r.media.push(m)); if (list.error) toast(list.error); draw(); }
    YD.on('media', addMedia);
    sheet.oninput = (ev) => {
      const t = ev.target, d = t.dataset;
      if (d.t) r[d.t] = t.value;
      else if ('own' in d) r.own = t.value.split('\n').filter((s) => s.trim());
      else if (d.r) { r[d.r] = +t.value; t.nextElementSibling.textContent = TXT[d.r](r[d.r]); }
      else if ('find' in d) { find = t.value; $('#plist').innerHTML = pickList(); }
    };
    sheet.onchange = (ev) => {
      const t = ev.target, d = t.dataset;
      if (d.n) { r[d.n] = Math.min(1440, Math.max(1, Math.round(+t.value) || 45)); draw(); }
      if (d.m && t.value) { r[d.m] = mh(t.value); draw(); }
      if (d.time && t.value) r.times[+d.time] = mh(t.value);
      if (d.t || d.r || 'own' in d) preview();
    };
  }

  render();
  if (hello) toast(hello);
  awake();
  // Hosted on a website: keep a copy on the device, so it opens with no internet
  if (YD.platform === 'web' && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((reg) => { swReg = reg; setTimeout(warm, 2500); }).catch(() => {});
  document.addEventListener('contextmenu', (e) => { if (YD.platform !== 'web' && !/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
  // Handy for checking screens: index.html#gallery, #edit, #play=rain
  const hash = location.hash.slice(1);
  if (hash === 'edit') edit(regular()[0]); else if (hash.startsWith('play=')) play(regular()[0], hash.slice(5), true); else if (SCREENS[hash]) { tab = hash; render(); }
})();
