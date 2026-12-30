/* Plays one reminder inside any element: the real full screen, or a small preview of it. */
(function () {
  'use strict';
  const YD = window.YD, rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* opts: {r, settings, snoozes, mini, corner, mediaUrl, onEnd(action, extra)} */
  YD.mount = function (host, opts) {
    const r = opts.r, set = opts.settings || {}, mini = !!opts.mini, corner = !!opts.corner, th = YD.THEMES[r.theme];
    const root = document.createElement('div');
    root.className = 'stage ' + (r.back === 'solid' ? 'solid' : 'see') + (mini ? ' mini' : '') + (corner ? ' corner' : '');
    const css = { bg: th.bg, ray: th.ray, ink: th.ink, btn: th.btn, btnink: YD.btnInk(th) };
    for (const k in css) root.style.setProperty('--' + k, css[k]);
    // Your own files and the chosen memes share one pot; previews always show the first meme
    const memes = (r.memes || []).map((id) => YD.MEME[id]).filter(Boolean), pot = (mini ? [] : r.media || []).concat(memes);
    const media = pot.length ? (mini ? pot[0] : YD.pick(pot)) : null;
    const fx = !media || calm ? 'still' : r.fx && r.fx !== 'auto' ? r.fx : media.fx || 'dance';
    const msg = opts.message || YD.pick(YD.lines(r));
    const src = (e) => (mini ? 'thumb/' : 'emoji/') + e + '.webp';
    const mUrl = media && (media.id ? 'memes/' + media.id + '.webp' : YD.mediaBase + encodeURIComponent(media.file));
    const stick = (cls, e) => '<img class="st-stick ' + cls + '" src="' + src(e) + '" alt="">';
    const doneText = { tap: r.done, hold: 'Hold: ' + r.done, pop: 'Pop 5 emojis first' }[r.finish] || r.done;
    root.innerHTML =
      '<div class="st-bg"></div><canvas class="st-liq"></canvas><div class="st-field"></div>' +
      '<div class="st-label st-card"></div><div class="st-fuse"><i></i><img src="' + src('1f525') + '" alt=""></div>';
    const label = root.querySelector('.st-label');
    label.innerHTML =
      (media ? '<div class="st-meme st-pop"><div class="st-fx fx-' + fx + '">' + (media.video ? '<video class="st-media" autoplay loop playsinline></video>' : '<img class="st-media" alt="">') +
        (corner ? '' : stick('a', media.sticker || r.emoji[0]) + stick('b', YD.pick(['1f602', '1f923', '1f92a', '1f929']))) + '</div></div>' : '<img class="st-hero st-pop" src="' + src(r.emoji[0]) + '" alt="">') +
      '<div><h1 class="st-title">' + YD.esc(r.name) + '</h1><p class="st-msg">' + YD.esc(msg) + '</p></div>' +
      '<div class="st-btns"><button class="st-done"><span>' + YD.esc(doneText) + '</span></button><button class="st-later">' + (set.snooze || 5) + ' min more</button><button class="st-skip">Skip</button></div>';
    host.appendChild(root);
    const $ = (s) => root.querySelector(s), field = $('.st-field'), liq = $('.st-liq'), ctx = liq.getContext('2d');
    if (media) {
      const m = $('.st-media');
      if (media.video) { m.muted = !r.mediaSound; m.volume = Math.min(1, (r.volume || 60) / 100); }
      m.onerror = () => { const h = new Image(); h.className = 'st-hero'; h.alt = ''; h.src = src(r.emoji[0]); $('.st-meme').replaceWith(h); };
      m.src = mUrl;
      if (media.video) m.play().catch(() => { m.muted = true; m.play().catch(() => {}); });
    }

    let W, H, U, parts = [], raf = 0, last = 0, t = 0, dead = false, ending = false, pops = 0, level = 0;
    function size() {
      W = root.clientWidth || 1; H = root.clientHeight || 1; U = Math.min(W / 46, H / (media ? 56 : mini ? 50 : 56));
      root.style.setProperty('--u', U + 'px');
      const q = mini ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
      liq.width = W * q; liq.height = H * q; ctx.setTransform(q, 0, 0, q, 0, 0);
    }
    size();
    const ro = new ResizeObserver(size); ro.observe(root);

    let scene = opts.scene || r.scene;
    if (scene === 'surprise') scene = YD.pick(YD.SCENES)[0];
    if (scene === 'surprise') scene = 'rain';
    if (calm && !opts.force) scene = 'float';
    const wide = Math.min(1.7, Math.max(1.35, W / H)), N = mini ? 7 : Math.round([0, 8, 17, 32][r.party || 2] * wide);
    const S = () => U * 7 * (r.size || 1) * (mini ? 1.25 : 1);

    function add(p) {
      const el = document.createElement('div'), im = new Image();
      p.e = p.e || YD.pick(r.emoji); im.src = src(p.e); im.alt = ''; im.draggable = false; el.className = 'st-p'; el.appendChild(im);
      Object.assign(p, { el, x: p.x || 0, y: p.y || 0, vx: p.vx || 0, vy: p.vy || 0, a: p.a || 0, va: p.va || 0, k: p.k || 1, s: p.s || S() * rnd(0.7, 1.35), o: p.o === undefined ? 1 : p.o, born: t });
      el.style.width = el.style.height = p.s + 'px';
      if (p.z) el.style.zIndex = p.z;
      if (!mini) el.addEventListener('pointerdown', () => pop(p));
      field.appendChild(el); parts.push(p); draw(p); return p;
    }
    function draw(p) { p.el.style.transform = 'translate3d(' + (p.x - p.s / 2) + 'px,' + (p.y - p.s / 2) + 'px,0) rotate(' + p.a + 'rad) scale(' + p.k * (p.flip ? -1 : 1) + ',' + p.k * (p.sy || 1) + ')'; p.el.style.opacity = p.o; }
    function kill(p) { p.gone = true; p.el.remove(); }
    function pop(p) {
      if (p.gone || ending) return;
      YD.play('pop', r.sound === 'none' ? 0 : r.volume);
      bits(p.x, p.y, 7, p.e, p.s * 0.32);
      if (p.reset) p.reset(p); else kill(p);
      pops++;
      if (r.finish === 'pop') {
        const left = 5 - pops, b = $('.st-done span');
        if (left > 0) b.textContent = 'Pop ' + left + ' more'; else if (left === 0) b.textContent = r.done;
      }
    }
    // Short-lived pieces that fly out and fall
    function bits(x, y, n, e, s) {
      if (parts.length > 130) return;
      for (let i = 0; i < n; i++) { const an = rnd(0, TAU), v = U * rnd(16, 44); add({ e, x, y, s: s * rnd(0.7, 1.3), vx: Math.cos(an) * v, vy: Math.sin(an) * v - U * 12, va: rnd(-6, 6), bit: 1, life: rnd(0.7, 1.3) }); }
    }

    /* ---------- Scenes ---------- */
    const many = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
    const SC = {
      rain() {
        const put = (p, first) => { p.x = rnd(0, W); p.y = first ? rnd(-H * 1.1, mini ? H : -p.s) : -p.s * rnd(0.6, 2); p.vy = U * rnd(16, 30); p.va = rnd(-1.4, 1.4); p.ph = rnd(0, TAU); };
        many(N, () => { const p = add({ y: -999 }); p.reset = put; put(p, true); });
        return (dt) => parts.forEach((p) => { if (p.bit) return; p.y += p.vy * dt; p.x += Math.sin(t * 1.6 + p.ph) * U * 3 * dt; p.a += p.va * dt; if (p.y > H + p.s) put(p); });
      },
      flood() {
        const put = (p) => { p.fx = rnd(0.03, 0.97); p.ph = rnd(0, TAU); p.dep = Math.random() < 0.6 ? 0 : rnd(0.1, 0.85); p.dir = rnd(-1, 1) * 0.02; p.born = t; p.x = p.fx * W; p.y = H + p.s; };
        many(N, () => { const p = add({ y: 9999 }); p.reset = put; put(p); });
        const bub = Array.from({ length: mini ? 6 : 26 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(0.2, 0.8), v: rnd(0.05, 0.16) }));
        const wave = (x, k) => Math.sin(x / (U * 9) + t * 1.7 + k) * U * 1.1 + Math.sin(x / (U * 4.3) - t * 2.3 + k * 2) * U * 0.45;
        return (dt) => {
          const goal = ending ? 0 : 0.64; level += (goal - level) * Math.min(1, dt * (ending ? 3.4 : 0.75));
          const top = H - H * level * 1.02; ctx.clearRect(0, 0, W, H);
          for (const [k, al] of [[2.2, 0.42], [0, 0.78]]) {
            ctx.globalAlpha = al; ctx.fillStyle = th.liq; ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, top + wave(x, k) - (k ? U * 0.8 : 0));
            ctx.lineTo(W, H); ctx.fill();
          }
          ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, U * 0.12);
          bub.forEach((b) => { b.y -= b.v * dt; if (b.y < 0) { b.y = 1; b.x = Math.random(); } ctx.beginPath(); ctx.arc(b.x * W + Math.sin(t * 2 + b.r * 9) * U * 0.4, top + U * 1.6 + b.y * (H - top), b.r * U, 0, TAU); ctx.stroke(); });
          ctx.globalAlpha = 1;
          parts.forEach((p) => {
            if (p.bit) return;
            p.fx += p.dir * dt; if (p.fx < 0 || p.fx > 1) p.dir *= -1;
            p.x = p.fx * W; const y = p.dep ? top + p.dep * (H - top) + Math.sin(t * 1.3 + p.ph) * U : top + wave(p.x, 0) - p.s * 0.22;
            p.y += (y - p.y) * Math.min(1, dt * 3.5); p.a = Math.sin(t * 1.4 + p.ph) * 0.28;
          });
        };
      },
      rockets() {
        let wait = 0;
        return (dt) => {
          wait -= dt;
          const up = parts.filter((p) => !p.bit);
          if (wait <= 0 && !ending && up.length < 9) { wait = (mini ? 1.1 : 0.85) / (r.party || 2) * rnd(0.6, 1.3); const x = rnd(0.08, 0.92) * W; add({ x, y: H + S(), s: S() * rnd(0.9, 1.3), vx: rnd(-3, 3) * U, goal: rnd(0.12, 0.5) * H, a: rnd(-0.2, 0.2) }); }
          up.forEach((p) => {
            p.vy = -(p.y - p.goal) * 1.7 - U * 7; p.y += p.vy * dt; p.x += p.vx * dt; p.sy = 1.12;
            if (p.y <= p.goal) { bits(p.x, p.y, mini ? 6 : 11, p.e, p.s * 0.42); if (!mini) YD.play('pop', r.sound === 'none' ? 0 : r.volume * 0.4); kill(p); }
          });
        };
      },
      parade() {
        const rows = mini ? 2 : H > W ? 3 : 2, per = Math.max(3, Math.ceil(N / rows)), gap = Math.max(S() * 1.35, (W + S() * 2) / per);
        many(rows, (j) => many(Math.max(per, Math.ceil(W / gap) + 2), (i) => {
          const dir = j % 2 ? 1 : -1, p = add({ s: S() * 1.15, e: r.emoji[i % r.emoji.length] });
          p.fy = rows === 2 ? [0.14, 0.86][j] : [0.1, 0.9, 0.78][j]; p.dir = dir; p.ph = i * 0.8; p.off = i * gap; p.span = Math.max(per, Math.ceil(W / gap) + 2) * gap;
          p.reset = (q) => { q.jump = t; };
        }));
        return () => parts.forEach((p) => {
          if (p.bit) return;
          const m = (p.off + t * U * 7) % p.span, en = Math.min(1, t / 0.9), hop = Math.abs(Math.sin(t * 5.2 + p.ph)), j = p.jump && t - p.jump < 0.6 ? Math.sin(((t - p.jump) / 0.6) * Math.PI) : 0;
          p.x = (p.dir > 0 ? m : W - m + (p.span - W)) - S(); p.y = p.fy * H - hop * U * 2.4 - j * U * 9 + (1 - en) * (p.fy > 0.5 ? H * 0.3 : -H * 0.3);
          p.a = Math.sin(t * 5.2 + p.ph) * 0.16 + j * TAU; p.sy = 0.9 + hop * 0.14;
        });
      },
      slam() {
        let wait = 0.1, i = 0;
        const spots = [[0.2, 0.22], [0.8, 0.76], [0.8, 0.2], [0.2, 0.78], [0.5, 0.14], [0.5, 0.88]];
        return (dt) => {
          wait -= dt;
          if (wait <= 0 && !ending) { wait = [0, 1.7, 1.1, 0.65][r.party || 2]; const s = spots[i % 6]; add({ e: r.emoji[i % r.emoji.length], s: Math.min(W, H) * 0.36 * Math.min(1.4, r.size || 1), x: s[0] * W, y: s[1] * H, k: 6, o: 0, a: rnd(-0.35, 0.35), big: 1 }); i++; }
          parts.forEach((p) => {
            if (!p.big) return;
            const q = t - p.born;
            if (q < 0.26) { p.k = 6 - 5 * Math.pow(q / 0.26, 2); p.o = q / 0.26; }
            else if (!p.hit) {
              p.hit = 1; p.o = 1; bits(p.x, p.y, mini ? 4 : 8, p.e, p.s * 0.16);
              if (!mini) YD.play('thud', r.sound === 'none' ? 0 : r.volume * 0.7);
              field.classList.remove('st-shake'); label.classList.remove('st-shake'); void field.offsetWidth; field.classList.add('st-shake'); if (!mini) label.classList.add('st-shake');
            } else if (q < 1.7) { const w = Math.exp(-(q - 0.26) * 7) * Math.cos((q - 0.26) * 26) * 0.28; p.k = 1 - w * 0.5; p.sy = 1 - w; }
            else { p.vy += U * 150 * dt; p.y += p.vy * dt; p.a += dt * 1.5; if (p.y > H + p.s) kill(p); }
          });
        };
      },
      bounce() {
        const put = (p) => { p.x = rnd(0.15, 0.85) * W; p.y = -p.s; p.vx = U * rnd(12, 24) * (Math.random() < 0.5 ? -1 : 1); p.vy = 0; p.va = rnd(-2, 2); };
        many(Math.max(3, Math.round(N * 0.55)), (i) => { const p = add({ s: S() * rnd(1.2, 2.1) }); p.reset = put; put(p); p.y -= i * U * 7; });
        return (dt) => parts.forEach((p) => {
          if (p.bit) return;
          const h = p.s / 2; p.vy += U * 62 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.sq = (p.sq || 0) * Math.exp(-dt * 9);
          if (p.x < h) { p.x = h; p.vx = Math.abs(p.vx); } if (p.x > W - h) { p.x = W - h; p.vx = -Math.abs(p.vx); }
          if (p.y > H - h && p.vy > 0) { p.y = H - h; p.vy = -Math.sqrt(2 * U * 62 * H * rnd(0.45, 0.88)); p.sq = 1; p.va = rnd(-2.5, 2.5); }
          p.sy = 1 - p.sq * 0.38;
        });
      },
      tornado() {
        many(N, (i) => { const p = add({ y: -999 }); p.ph = (i / N) * TAU * 3; p.h = i / N; p.reset = (q) => { q.h = 0; }; });
        return (dt) => parts.forEach((p) => {
          if (p.bit) return;
          p.h += dt * 0.075; if (p.h > 1) p.h = 0;
          const an = p.ph + t * (3.1 - p.h * 1.3), R = (0.12 + p.h * 0.42) * Math.max(W * 0.95, H * 0.5), en = Math.min(1, t / 1.2), z = Math.sin(an);
          p.x = W / 2 + Math.cos(an) * R * (2 - en); p.y = H * (1.04 - p.h * 1.08) + z * R * 0.13;
          p.k = (0.75 + z * 0.35) * Math.min(1, p.h * 9, (1 - p.h) * 9 + 0.05); p.a = Math.cos(an) * 0.5; p.el.style.zIndex = z > 0 ? 2 : 1;
        });
      },
      peek() {
        const put = (p) => { p.side = Math.floor(rnd(0, 4)); p.f = rnd(0.1, 0.9); p.go = t + rnd(0, 2.2); p.stay = rnd(1.1, 2.4); };
        many(Math.max(4, Math.round(N * 0.7)), () => { const p = add({ y: -999, s: S() * rnd(1.4, 2.2) }); p.reset = put; put(p); });
        return () => parts.forEach((p) => {
          if (p.bit) return;
          const q = t - p.go, e = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
          const out = q < p.stay + 0.35 ? e(q / 0.35) : 1 - e((q - p.stay - 0.35) / 0.25), d = -p.s * 0.55 + out * p.s * 0.92, w = Math.sin(t * 6 + p.f * 9) * 0.1 * out;
          p.x = p.side === 0 ? d : p.side === 1 ? W - d : p.f * W; p.y = p.side === 2 ? d : p.side === 3 ? H - d : p.f * H;
          p.a = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][p.side] * (p.side === 2 ? 1 : 0.45) + w;
          if (q > p.stay + 0.7) put(p);
        });
      },
      float() {
        const put = (p, first) => { p.fx = rnd(0.03, 0.97); p.y = H + p.s * (first ? 0.6 : 0.8) + (first ? rnd(0, H * 0.8) : 0); p.vy = -U * rnd(5, 11); p.ph = rnd(0, TAU); };
        many(N, () => { const p = add({ y: 9999 }); p.reset = put; put(p, true); });
        return (dt) => parts.forEach((p) => { if (p.bit) return; p.y += p.vy * dt; p.x = p.fx * W + Math.sin(t * 0.9 + p.ph) * U * 2.4; p.a = Math.sin(t * 0.9 + p.ph + 1) * 0.22; if (p.y < -p.s) put(p); });
      }
    };
    const step = corner ? () => {} : SC[scene] ? SC[scene]() : SC.rain();

    /* ---------- Loop ---------- */
    const total = r.seconds || 20, bar = $('.st-fuse i'), spark = $('.st-fuse img');
    function tick(now) {
      if (dead) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; t += dt;
      step(dt);
      for (const p of parts) if (p.bit) { p.vy += U * 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; const q = t - p.born; p.o = Math.min(1, Math.max(0, (p.life - q) * 4)); if (q > p.life) kill(p); }
      if (parts.some((p) => p.gone)) parts = parts.filter((p) => !p.gone);
      parts.forEach(draw);
      if (!mini && !ending) {
        const left = Math.max(0, 1 - fuseTime() / total);
        bar.style.transform = 'scaleX(' + left + ')'; spark.style.transform = 'translateX(' + (left * W - U * 1.8) + 'px)';
        if (left <= 0) end('timeout');
      } else if (mini) { const left = 1 - ((t / 9) % 1); bar.style.transform = 'scaleX(' + left + ')'; spark.style.transform = 'translateX(' + (left * W - U * 1.8) + 'px)'; }
    }
    // Real clock, so the time stays right even if the page is slowed down in the background
    const began = Date.now();
    function fuseTime() { return (Date.now() - began) / 1000; }
    const guard = mini ? 0 : setTimeout(() => end('timeout'), total * 1000 + 1500);
    raf = requestAnimationFrame(tick);

    /* ---------- Ending ---------- */
    function end(action, extra) {
      if (ending || mini) return;
      ending = true; clearTimeout(guard); cancelAnimationFrame(holdRaf);
      const wait = action === 'done' ? 1700 : action === 'snooze' ? 1500 : 250;
      const btns = $('.st-btns'); btns.style.display = 'none';
      const v = $('video'); if (v) v.muted = true;
      if (action === 'done') {
        $('.st-title').textContent = YD.pick(YD.PRAISE); $('.st-msg').textContent = '+10 points'; swap('1f389');
        YD.play('tada', r.sound === 'none' ? 0 : r.volume);
        if (!corner) { const e = YD.pick(['1f389', '2b50', '1f44f', r.emoji[0]]); [0.15, 0.5, 0.85].forEach((x) => bits(x * W, H * 0.45, 12, e, S() * 0.7)); }
      } else if (action === 'snooze') {
        $('.st-title').textContent = 'Theek hai, ' + (set.snooze || 5) + ' min.'; $('.st-msg').textContent = 'Excuse noted: "' + YD.pick(YD.EXCUSES) + '"'; swap('1f644');
      }
      root.classList.add('out');
      if (!corner && action !== 'done') parts.forEach((p) => { if (!p.bit) { p.bit = 1; p.big = 0; p.life = 99; p.vy = -U * rnd(5, 25); p.vx = rnd(-12, 12) * U; p.va = rnd(-3, 3); p.born = t; } });
      setTimeout(() => { if (!dead && opts.onEnd) opts.onEnd(action, extra); }, wait);
    }
    function swap(e) { const h = $('.st-hero, .st-meme'), n = new Image(); n.alt = ''; n.className = 'st-hero st-pop'; n.src = src(e); if (h) h.replaceWith(n); }

    let holdRaf = 0, holdAt = 0, dodges = 0;
    const done = $('.st-done'), later = $('.st-later');
    if (mini) root.querySelectorAll('button').forEach((b) => { b.tabIndex = -1; b.style.pointerEvents = 'none'; });
    else {
      const stopHold = () => { holdAt = 0; cancelAnimationFrame(holdRaf); if (!ending) done.style.setProperty('--fill', 0); };
      const hold = () => { const f = (performance.now() - holdAt) / 1400; done.style.setProperty('--fill', Math.min(1, f)); if (f >= 1) end('done'); else holdRaf = requestAnimationFrame(hold); };
      const startHold = () => { if (!holdAt) { holdAt = performance.now(); hold(); } };
      if (r.finish === 'hold') {
        done.addEventListener('pointerdown', startHold);
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((e) => done.addEventListener(e, stopHold));
        done.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startHold(); } });
        done.addEventListener('keyup', stopHold);
        done.addEventListener('contextmenu', (e) => e.preventDefault());
      } else done.addEventListener('click', () => {
        if (r.finish === 'pop' && pops < 5 && !corner && !calm) { $('.st-done span').textContent = 'Pop ' + (5 - pops) + ' emojis first'; return; }
        end('done');
      });
      // After two snoozes in a row, the snooze button runs away three times
      const naughty = set.naughty && (opts.snoozes || 0) >= 2 && !corner && !calm;
      const dodge = () => { dodges++; later.style.transform = 'translate(' + U * rnd(5, 13) * (dodges % 2 ? 1 : -1) + 'px,' + U * rnd(4, 9) * (dodges % 2 ? 1 : -1) + 'px) rotate(' + rnd(-14, 14) + 'deg)'; later.textContent = ['Nope!', 'Too slow!', 'Fine, take it'][dodges - 1]; };
      later.addEventListener('pointerenter', (e) => { if (naughty && dodges < 3 && e.pointerType === 'mouse') dodge(); });
      later.addEventListener('click', (e) => { if (naughty && dodges < 3 && e.detail) dodge(); else end('snooze', { minutes: set.snooze || 5 }); });
      $('.st-skip').addEventListener('click', () => end('skip'));
      if (r.sound !== 'none' && !(media && media.video && r.mediaSound)) YD.play(r.sound, r.volume);
      if (r.speak) setTimeout(() => { if (!dead && !ending) YD.speak(r.name + '. ' + msg, r.volume); }, 900);
    }
    return { end, root, destroy() { dead = true; cancelAnimationFrame(raf); cancelAnimationFrame(holdRaf); clearTimeout(guard); ro.disconnect(); if (window.speechSynthesis && !mini) speechSynthesis.cancel(); root.remove(); } };
  };
})();
