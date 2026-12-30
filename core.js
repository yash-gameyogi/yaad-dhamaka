/* Yaad Dhamaka - shared data, schedule rules, sounds and the bridge to Windows / Android. */
(function () {
  'use strict';
  const YD = (window.YD = {});

  /* ---------- Looks ---------- */
  // bg = ground, ray = sunburst stripe, ink = text, btn = main button, liq = colour of the flood
  YD.THEMES = {
    paani: { name: 'Pani blue', bg: '#0a6cf0', ray: '#0a5fd6', ink: '#ffffff', btn: '#ffd83d', liq: '#1fa2ff' },
    chai: { name: 'Kadak chai', bg: '#a4480d', ray: '#933f0a', ink: '#fff3dc', btn: '#ffc861', liq: '#c56a24' },
    haldi: { name: 'Haldi yellow', bg: '#ffc21a', ray: '#ffb400', ink: '#331a00', btn: '#d9142b', liq: '#ff9d00' },
    mirchi: { name: 'Mirchi red', bg: '#d3142a', ray: '#c00e23', ink: '#ffffff', btn: '#ffd83d', liq: '#ff3b4e' },
    tota: { name: 'Tota green', bg: '#04804a', ray: '#037341', ink: '#ffffff', btn: '#ffd83d', liq: '#12b56d' },
    gulab: { name: 'Gulab pink', bg: '#d31d63', ray: '#c31657', ink: '#ffffff', btn: '#ffe27a', liq: '#ff4f92' },
    jamun: { name: 'Jamun purple', bg: '#5f22b8', ray: '#551da7', ink: '#ffffff', btn: '#ffd83d', liq: '#8a47ee' },
    raat: { name: 'Raat night', bg: '#15184f', ray: '#1b1f60', ink: '#eef0ff', btn: '#ffd83d', liq: '#2d3596' }
  };
  YD.btnInk = function (theme) { return theme.btn === '#d9142b' ? '#ffffff' : '#331a00'; };

  YD.SCENES = [
    ['flood', 'Flood', 'Your screen fills up, emojis float'],
    ['rain', 'Rain', 'Emojis pour from the top'],
    ['rockets', 'Rockets', 'They launch, then burst'],
    ['parade', 'Baraat', 'A dancing procession walks across'],
    ['slam', 'Slam', 'Giant emoji hits your screen'],
    ['bounce', 'Bouncy', 'Big ones bounce off the edges'],
    ['tornado', 'Tornado', 'Everything spins around you'],
    ['peek', 'Peekaboo', 'They peep in from the sides'],
    ['float', 'Balloons', 'Slow and calm, drifting up'],
    ['surprise', 'Surprise me', 'A different one every time']
  ];

  YD.MEME = {};
  (window.YD_MEMES || []).forEach((m) => (YD.MEME[m[0]] = { id: m[0], name: m[1], fx: m[2], sticker: m[3] }));
  YD.FX = [
    ['auto', 'Best for each'], ['dance', 'Dance'], ['jelly', 'Jelly'], ['shake', 'Shake'], ['zoom', 'Zoom punch'],
    ['swing', 'Swing'], ['jump', 'Jump'], ['flip', 'Flip'], ['disco', 'Disco'], ['still', 'No movement']
  ];

  YD.SOUNDS = [
    ['drop', 'Water drop'], ['bell', 'Temple bell'], ['dhol', 'Dhol'], ['horn', 'Truck horn'],
    ['seeti', 'Cooker whistle'], ['chime', 'Soft chime'], ['boing', 'Boing'], ['none', 'No sound']
  ];

  YD.TONES = [
    ['sweet', 'Sweet', '1f970'], ['mummy', 'Mummy', '1f621'], ['filmy', 'Filmy', '1f60e'], ['savage', 'Savage', '1f921']
  ];

  /* ---------- Ready-made reminders ---------- */
  const T = (YD.TEMPLATES = {
    water: {
      name: 'Pani piyo', hint: 'Drink water', memes: ['jallijiye', 'fishglass', 'bottlecat'], emoji: ['1f4a7', '1f41f', '1f42c', '1fae7', '1f421'], scene: 'flood', theme: 'paani', sound: 'drop',
      done: 'Pee liya!', glass: true, kind: 'every', every: 45,
      lines: {
        sweet: ['Jal lijiye!', 'Ek glass pani, sirf aapke liye.', 'Small sip now, happy you later.'],
        mummy: ['Pani piya? Nahi na? Pata tha mujhe.', 'Sar dard hai? Phone chhodo, pani piyo.', 'Bottle bhari hui kyun hai abhi tak?'],
        filmy: ['Kitne glass the? Sirf do?', 'Jal hi jeevan hai. Baaki sab deadline hai.'],
        savage: ['Even the office plant drinks more than you.', 'Your kidneys have sent a resignation letter.', 'Coffee is not water. Nice try.']
      }
    },
    tea: {
      name: 'Chai time', hint: 'Tea break', memes: ['chaipiyo', 'oncemore'], emoji: ['2615', '1fad6', '1f36a', '1f375'], scene: 'parade', theme: 'chai', sound: 'seeti',
      done: 'Chai ho gayi!', kind: 'times', times: [660, 960],
      lines: {
        sweet: ['Chai piyo, biscuit khao!', 'Garam chai aapka intezaar kar rahi hai.'],
        mummy: ['Chai thandi ho rahi hai, phir mat bolna.', 'Biscuit do hi lena. Sirf do.'],
        filmy: ['Ek cup chai ki keemat tum kya jaano.', 'Duniya ek taraf, adrak wali chai ek taraf.'],
        savage: ['Nobody likes you before chai. Go.', 'Meeting can wait. Chai cannot.']
      }
    },
    eyes: {
      name: 'Aankhon ko aaram', hint: 'Rest your eyes', memes: ['catstare', 'jethastare'], emoji: ['1f440', '1f60e', '1fae3', '1f9d0'], scene: 'peek', theme: 'tota', sound: 'chime',
      done: 'Dekh liya!', kind: 'every', every: 30,
      lines: {
        sweet: ['Look at something far away for 20 seconds.', 'Close your eyes. Breathe. Open slowly.'],
        mummy: ['Itna screen dekhoge toh chashma lagega!', 'Aur paas jao screen ke. Andar hi ghus jao.'],
        filmy: ['In aankhon ki masti ko 20 second ka break chahiye.'],
        savage: ['Blink. You forgot again.', 'Your eyes are at 2% battery.']
      }
    },
    stretch: {
      name: 'Uth jao!', hint: 'Stand and stretch', memes: ['yoga', 'dancecat'], emoji: ['1f4aa', '1f483', '1f995', '1f9a5'], scene: 'bounce', theme: 'mirchi', sound: 'dhol',
      done: 'Uth gaya!', kind: 'every', every: 60,
      lines: {
        sweet: ['Stand up, arms up, big stretch.', 'Do minute khade ho jao. Bas do.'],
        mummy: ['Kamar dard ho toh mere paas mat aana.', 'Seedhe baitho! Kitni baar bolun?'],
        filmy: ['Utho, chalo, jhoomo. Interval ho gaya.'],
        savage: ['Your chair has filed a complaint.', 'You are shaped like a prawn. Fix it.']
      }
    },
    lunch: {
      name: 'Khana khao', hint: 'Lunch or dinner', memes: ['burgercat', 'hungrykitten'], emoji: ['1f37d_fe0f', '1f35c', '1f355', '1f96d'], scene: 'rain', theme: 'haldi', sound: 'bell',
      done: 'Kha liya!', kind: 'times', times: [780],
      lines: {
        sweet: ['Food first. Everything else after.', 'Aaram se khao, bina phone ke.'],
        mummy: ['Khana thanda ho raha hai. Kitni baar bulaun?', 'Salad bhi khana hai. Sirf roti nahi.'],
        filmy: ['Pet mein chuhe item song kar rahe hain.'],
        savage: ['Hungry you is rude you. Eat.', 'Chips are not lunch.']
      }
    },
    walk: {
      name: 'Walk pe chalo', hint: 'Go for a walk', memes: ['weirddog', 'dogwalk'], emoji: ['1f463', '1f45f', '1f415', '1f33f'], scene: 'parade', theme: 'tota', sound: 'horn',
      done: 'Chal liya!', kind: 'times', times: [1110],
      lines: {
        sweet: ['Ten minutes outside. The sky misses you.', 'Chalo, thodi hawa kha ke aate hain.'],
        mummy: ['Bahar niklo! Ghar mein murgi ho gaye ho.'],
        filmy: ['Chalte chalte yunhi koi mil jayega.'],
        savage: ['Fridge to sofa is not a walk.', 'Your step count is a phone extension.']
      }
    },
    medicine: {
      name: 'Dawai lo', hint: 'Medicine', memes: ['sickday', 'syringecat'], emoji: ['1fa7a', '1f34e', '1f912', '1f4aa'], scene: 'slam', theme: 'gulab', sound: 'bell',
      done: 'Dawai le li!', kind: 'times', times: [540, 1260], finish: 'hold', nag: true,
      lines: {
        sweet: ['Dawai ka time. Jaldi theek hona hai.', 'One small tablet, one big glass of water.'],
        mummy: ['Dawai li? Jhooth mat bolna.', 'Khaali pet mat lena!'],
        filmy: ['Dawa bhi lo, dua bhi lo.'],
        savage: ['Google is not a doctor. Take the tablet.']
      }
    },
    home: {
      name: 'Ghar phone karo', hint: 'Call home', memes: ['alocat', 'catcall'], emoji: ['1f48c', '1f970', '2764_fe0f', '1f618'], scene: 'float', theme: 'gulab', sound: 'chime',
      done: 'Baat ho gayi!', kind: 'times', times: [1230],
      lines: {
        sweet: ['Someone at home is waiting for your call.', 'Do minute ki call, poore din ki khushi.'],
        mummy: ['Zinda ho? Phone toh kar lo.', 'Khana khaya? Batao phone karke.'],
        filmy: ['Mere paas phone hai, network hai. Tumhare paas maa hai.'],
        savage: ['You replied to a meme in 2 seconds. Call home.']
      }
    },
    breathe: {
      name: 'Saans lo', hint: 'Breathe and relax', memes: ['thisisfine', 'capybara'], emoji: ['1fab7', '1f98b', '1f33f', '1f607'], scene: 'float', theme: 'jamun', sound: 'chime',
      done: 'Relaxed!', kind: 'every', every: 120,
      lines: {
        sweet: ['In for 4. Hold for 4. Out for 4.', 'Drop your shoulders. Unclench your jaw.'],
        mummy: ['Itni tension? Pehle paani piyo, phir saans lo.'],
        filmy: ['Tension lene ka nahi, sirf dene ka.'],
        savage: ['That email is not a tiger. Breathe.']
      }
    },
    logoff: {
      name: 'Laptop band karo', hint: 'Stop working', memes: ['typingcat', 'likhnapadega'], emoji: ['1f680', '1f973', '1f389', '1f4bb'], scene: 'rockets', theme: 'jamun', sound: 'dhol',
      done: 'Band kar diya!', kind: 'times', times: [1110], days: [1, 2, 3, 4, 5],
      lines: {
        sweet: ['Good work today. Now go live a little.', 'Laptop band, life on.'],
        mummy: ['Office ne god le liya hai kya? Ghar aao.'],
        filmy: ['Aaj ka kaam khatam. The End.'],
        savage: ['They will not name the building after you.']
      }
    },
    sleep: {
      name: 'So jao', hint: 'Bedtime', memes: ['sleepypup', 'sighcat'], emoji: ['1f634', '1f31d', '1f971', '1f31b'], scene: 'float', theme: 'raat', sound: 'chime',
      done: 'Good night!', kind: 'times', times: [1380],
      lines: {
        sweet: ['Phone down. Pillow is calling.', 'Kal phir se shuru karenge. Good night.'],
        mummy: ['Subah uthna nahi hai kya?', 'Phone rakho, nahi toh main aa rahi hoon.'],
        filmy: ['So ja, warna mummy aa jayegi.'],
        savage: ['Reels will still be there tomorrow. Sadly.', 'Tomorrow you already hates you.']
      }
    },
    custom: {
      name: 'My reminder', hint: 'Start from blank', memes: ['jethashock', 'shockcat'], emoji: ['1f514', '1f4e3', '23f0'], scene: 'surprise', theme: 'jamun', sound: 'bell',
      done: 'Ho gaya!', kind: 'times', times: [600],
      lines: {
        sweet: ['It is time!', 'Yaad dila raha hoon, pyaar se.'],
        mummy: ['Bhool gaye na? Mujhe pata tha.'],
        filmy: ['Yaad rakhna, yeh reminder phir aayega.'],
        savage: ['You asked me to remind you. Now move.']
      }
    }
  });

  YD.TIMERS = [
    { m: 2, name: 'Maggi ready', e: '1f35c' }, { m: 5, name: 'Chai check', e: '2615' }, { m: 10, name: 'Break over', e: '23f0' },
    { m: 25, name: 'Focus done', e: '1f3c6' }, { m: 45, name: 'Washing done', e: '1f9f9' }
  ];

  YD.PRAISE = ['Shabaash!', 'Kya baat hai!', 'Ekdum jhakaas!', 'Mummy would be proud!', 'Full marks!', 'Legend!', 'Wah wah wah!', 'Sher!'];
  YD.EXCUSES = ['Boss is watching.', 'Bas ek reel aur.', 'My dog ate the reminder.', 'Mercury is in retrograde.', 'Loading... please wait.', 'Main toh bas nikal hi raha tha.', 'Wifi slow hai.', 'Kal se pakka.'];

  /* ---------- Config ---------- */
  YD.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  YD.make = function (tpl, extra) {
    const t = T[tpl];
    return Object.assign({
      id: YD.uid(), tpl, name: t.name, emoji: t.emoji.slice(), scene: t.scene, theme: t.theme, sound: t.sound, done: t.done,
      kind: t.kind, every: t.every || 45, from: 540, to: 1260, times: (t.times || [600]).slice(), days: (t.days || [0, 1, 2, 3, 4, 5, 6]).slice(), at: 0,
      tones: ['sweet', 'mummy', 'filmy', 'savage'], own: [], media: [], mediaSound: false, memes: t.memes.slice(), fx: 'auto',
      size: 1, party: 2, back: 'see', shape: 'full', seconds: 20, volume: 60, speak: false, buzz: true,
      finish: t.finish || 'tap', nag: !!t.nag, glass: !!t.glass, on: true
    }, extra || {});
  };
  YD.defaults = function () {
    return { v: 1, reminders: [YD.make('water'), YD.make('tea'), YD.make('stretch')], settings: { goal: 8, snooze: 5, naughty: true, polite: true, pausedUntil: 0 } };
  };
  /* Fill anything missing or broken, so old backups and hand-pasted setups always open. */
  YD.clean = function (c) {
    if (!c || !Array.isArray(c.reminders)) throw new Error('not a setup');
    const base = YD.defaults(), num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
    const str = (v, n, d) => (typeof v === 'string' ? v.slice(0, n) : d);
    const known = new Set((window.YD_EMOJI || []).map((e) => e[0]));
    const out = { v: 1, settings: Object.assign(base.settings, c.settings || {}), reminders: [] };
    out.settings.goal = num(out.settings.goal, 1, 30, 8);
    out.settings.snooze = num(out.settings.snooze, 1, 120, 5);
    out.settings.pausedUntil = +out.settings.pausedUntil || 0;
    for (const x of c.reminders.slice(0, 100)) {
      if (!x || typeof x !== 'object') continue;
      const r = Object.assign(YD.make(T[x.tpl] ? x.tpl : 'custom'), x);
      r.tpl = T[r.tpl] ? r.tpl : 'custom';
      r.id = /^[\w-]{1,40}$/.test(r.id) ? r.id : YD.uid();
      r.name = str(r.name, 40, '') || T[r.tpl].name;
      r.done = str(r.done, 24, '') || 'Ho gaya!';
      r.emoji = (Array.isArray(r.emoji) ? r.emoji : []).filter((e) => known.has(e)).slice(0, 6);
      if (!r.emoji.length) r.emoji = T[r.tpl].emoji.slice();
      if (!YD.THEMES[r.theme]) r.theme = 'jamun';
      if (!YD.SCENES.some((s) => s[0] === r.scene)) r.scene = 'surprise';
      if (!YD.SOUNDS.some((s) => s[0] === r.sound)) r.sound = 'bell';
      if (!['every', 'times', 'once'].includes(r.kind)) r.kind = 'every';
      r.every = num(r.every, 1, 1440, 45); r.from = num(r.from, 0, 1439, 540); r.to = num(r.to, 0, 1439, 1260);
      r.times = [...new Set((Array.isArray(r.times) ? r.times : []).map((t) => num(t, 0, 1439, 600)))].sort((a, b) => a - b).slice(0, 24);
      if (!r.times.length) r.times = [600];
      r.days = [...new Set((Array.isArray(r.days) ? r.days : []).map(Number).filter((d) => d >= 0 && d <= 6))].sort();
      if (!r.days.length) r.days = [0, 1, 2, 3, 4, 5, 6];
      r.at = +r.at || 0;
      r.tones = (Array.isArray(r.tones) ? r.tones : []).filter((t) => YD.TONES.some((x) => x[0] === t));
      r.own = (Array.isArray(r.own) ? r.own : []).filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 160)).slice(0, 20);
      r.media = (Array.isArray(r.media) ? r.media : []).filter((m) => m && /^[^\\/:]+$/.test(m.file || '') && !/^\.+$/.test(m.file)).slice(0, 12);
      r.memes = [...new Set(Array.isArray(r.memes) ? r.memes : [])].filter((m) => YD.MEME[m]);
      if (!YD.FX.some((f) => f[0] === r.fx)) r.fx = 'auto';
      r.size = Math.min(2, Math.max(0.6, +r.size || 1)); r.party = num(r.party, 1, 3, 2);
      r.seconds = num(r.seconds, 5, 120, 20); r.volume = num(r.volume, 0, 100, 60);
      if (!['see', 'solid'].includes(r.back)) r.back = 'see';
      if (!['full', 'corner'].includes(r.shape)) r.shape = 'full';
      if (!['tap', 'hold', 'pop'].includes(r.finish)) r.finish = 'tap';
      ['mediaSound', 'speak', 'buzz', 'nag', 'glass', 'on'].forEach((k) => (r[k] = !!r[k]));
      out.reminders.push(r);
    }
    return out;
  };
  /* Bring over reminders from the old Jal Lijiye app. */
  YD.fromOld = function (list) {
    const c = YD.defaults();
    c.reminders = list.map((o) => {
      const tpl = /jal|pani|water|hydrat/i.test(o.name) ? 'water' : /tea|chai/i.test(o.name) ? 'tea' : 'custom';
      return YD.make(tpl, {
        name: o.name, own: o.message ? [o.message] : [], kind: o.daily ? 'times' : 'every', every: o.minutes, from: 0, to: 0,
        times: o.times && o.times.length ? o.times : [600], seconds: Math.max(10, o.seconds), on: o.enabled, media: o.media || [], mediaSound: !!o.sound
      });
    });
    return YD.clean(c);
  };

  YD.lines = function (r) {
    const pool = (r.own || []).slice(), t = T[r.tpl] || T.custom;
    (r.tones || []).forEach((k) => pool.push(...(t.lines[k] || [])));
    return pool.length ? pool : ['It is time!'];
  };
  YD.pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ---------- Schedule. Same rules live in Schedule.cs and Schedule.java; keep all three in step. ---------- */
  YD.nextFire = function (r, after) {
    if (!r.on) return 0;
    if (r.kind === 'once') return r.at > after ? r.at : 0;
    const base = new Date(after);
    for (let d = -1; d <= 8; d++) {
      const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + d);
      if (!r.days.includes(day.getDay())) continue;
      const at = (m) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m).getTime();
      if (r.kind === 'times') {
        for (const m of r.times) if (at(m) > after) return at(m);
      } else {
        const end = r.to > r.from ? r.to : r.to === r.from ? r.from + 1439 : r.to + 1440;
        for (let m = r.from; m <= end; m += r.every) if (at(m) > after) return at(m);
      }
    }
    return 0;
  };

  YD.clock = function (m) {
    m = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60), mm = m % 60;
    return (h % 12 || 12) + (mm ? ':' + String(mm).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm');
  };
  YD.span = function (min) {
    if (min < 60) return min + ' min';
    const h = Math.floor(min / 60), m = min % 60;
    return h + ' hr' + (m ? ' ' + m + ' min' : '');
  };
  YD.until = function (ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60) return s + ' sec';
    if (s < 86400) return YD.span(Math.ceil(s / 60));
    const d = Math.round(s / 86400);
    return d + (d === 1 ? ' day' : ' days');
  };
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  YD.describe = function (r) {
    let s;
    if (r.kind === 'once') return 'Once';
    if (r.kind === 'every') s = 'Every ' + (r.every === 60 ? 'hour' : YD.span(r.every)) + (r.from === r.to ? ', all day' : ', ' + YD.clock(r.from) + ' to ' + YD.clock(r.to));
    else s = r.times.slice(0, 3).map(YD.clock).join(', ') + (r.times.length > 3 ? ' +' + (r.times.length - 3) : '');
    const k = r.days.join('');
    if (k !== '0123456') s += k === '12345' ? ', Mon to Fri' : k === '06' ? ', weekends' : ', ' + r.days.map((d) => DAY[d]).join(' ');
    return s;
  };

  /* ---------- Score ---------- */
  YD.dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  YD.LEVELS = [
    [0, 'Bhulakkad', 'Forgets why they entered the room', '1f92a'], [50, 'Thoda Thoda Yaad', 'Remembers half the things', '1f9d0'],
    [200, 'Yaad Express', 'On time, like almost every train', '1f680'], [500, 'Mummy Approved', 'Even mummy has no complaints', '1f970'],
    [1000, 'Yaad Ustad', 'Elephants ask you for tips', '1f451'], [2500, 'Dhamaka Legend', 'Phones set reminders from you', '1f3c6']
  ];
  YD.score = function (events) {
    const days = {};
    let pts = 0;
    for (const e of events) {
      const k = YD.dayKey(e.t), d = (days[k] = days[k] || { done: 0, glass: 0, snooze: 0, skip: 0 });
      if (e.a === 'done') { d.done++; pts += 10; if (e.g) d.glass++; }
      else if (e.a === 'glass') { d.glass = Math.max(0, d.glass + (e.n || 1)); }
      else if (e.a === 'snooze') { d.snooze++; }
      else d.skip++;
    }
    let streak = 0;
    const day = new Date();
    for (let i = 0; i < 1000; i++) {
      const hit = (days[YD.dayKey(day)] || { done: 0 }).done >= 3;
      if (hit) streak++;
      else if (i > 0) break;
      day.setDate(day.getDate() - 1);
    }
    let li = 0;
    YD.LEVELS.forEach((l, i) => { if (pts >= l[0]) li = i; });
    return { days, pts, streak, level: YD.LEVELS[li], next: YD.LEVELS[li + 1] || null, today: days[YD.dayKey(Date.now())] || { done: 0, glass: 0, snooze: 0, skip: 0 } };
  };

  /* ---------- Sounds, made live so there are no audio files ---------- */
  let ac = null;
  function tone(o) {
    const t = ac.currentTime + (o.at || 0), osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || o.d));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.v || 0.5, t + (o.a || 0.008));
    if (o.hold) g.gain.setValueAtTime(o.v || 0.5, t + o.d - 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(g).connect(o.out); osc.start(t); osc.stop(t + o.d + 0.05);
  }
  function noise(o) {
    const t = ac.currentTime + (o.at || 0), n = Math.floor(ac.sampleRate * o.d), b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0);
    for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = o.f; f.Q.value = o.q || 1;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    s.connect(f).connect(g).connect(o.out); s.start(t);
  }
  const PLAY = {
    drop(out) { [0, 0.28, 0.5].forEach((at, i) => tone({ out, at, f: 420 + i * 130, f2: 1250 + i * 260, d: 0.16, slide: 0.1, v: 0.6 })); },
    bell(out) { [0, 0.75].forEach((at) => [[640, 0.5, 1.8], [1283, 0.25, 1.3], [1930, 0.16, 0.9], [2730, 0.08, 0.5]].forEach((p) => tone({ out, at, f: p[0], v: p[1], d: p[2] }))); },
    dhol(out) {
      [0, 0.2, 0.3, 0.5, 0.7, 0.8, 1.0, 1.1, 1.2].forEach((at, i) => {
        if (i % 3 === 1) { noise({ out, at, f: 1700, q: 2, d: 0.08, v: 0.5 }); tone({ out, at, f: 360, f2: 260, d: 0.1, v: 0.35, type: 'triangle' }); }
        else tone({ out, at, f: 150, f2: 58, d: 0.26, v: 0.9 });
      });
    },
    horn(out) {
      [[0, 0.2, 392], [0.24, 0.2, 523], [0.48, 0.2, 659], [0.72, 0.55, 523]].forEach((n) => {
        tone({ out, at: n[0], f: n[2], d: n[1], v: 0.22, type: 'sawtooth', hold: true }); tone({ out, at: n[0], f: n[2] * 1.26, d: n[1], v: 0.16, type: 'square', hold: true });
      });
    },
    seeti(out) { [0, 0.75].forEach((at) => { noise({ out, at, f: 3100, q: 9, d: 0.62, v: 0.9, a: 0.12 }); tone({ out, at: at + 0.08, f: 1900, f2: 2350, d: 0.5, slide: 0.18, v: 0.16 }); }); },
    chime(out) { [523, 659, 784, 1047].forEach((f, i) => tone({ out, at: i * 0.17, f, d: 1.3, v: 0.26 })); },
    boing(out) { [0, 0.34].forEach((at) => { tone({ out, at, f: 170, f2: 540, d: 0.3, slide: 0.12, v: 0.5, type: 'triangle' }); tone({ out, at: at + 0.12, f: 540, f2: 210, d: 0.24, v: 0.3, type: 'triangle' }); }); },
    pop(out) { tone({ out, f: 700, f2: 180, d: 0.09, v: 0.45 }); noise({ out, f: 2400, d: 0.05, v: 0.25 }); },
    thud(out) { tone({ out, f: 110, f2: 38, d: 0.3, v: 0.9 }); noise({ out, f: 300, d: 0.1, v: 0.4 }); },
    tada(out) { [523, 659, 784].forEach((f) => tone({ out, f, d: 0.14, v: 0.16, type: 'triangle' })); [698, 880, 1047, 1397].forEach((f) => tone({ out, at: 0.16, f, d: 0.75, v: 0.17, type: 'triangle' })); }
  };
  YD.play = function (name, volume) {
    if (!PLAY[name] || !volume) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const g = ac.createGain();
      g.gain.value = Math.pow(volume / 100, 1.5) * 0.8;
      g.connect(ac.destination); PLAY[name](g);
    } catch (e) { /* no audio device */ }
  };

  /* ---------- Bridge: Windows (WebView2), Android, or a plain browser for trying it out ---------- */
  const win = window.chrome && window.chrome.webview, droid = window.Android, waits = {}, subs = {};
  let seq = 0;
  YD.platform = win ? 'win' : droid ? 'android' : 'web';
  YD.on = (ev, fn) => { subs[ev] = fn; };
  YD.emit = (ev, data) => { if (subs[ev]) subs[ev](data); };
  if (win) win.addEventListener('message', (m) => {
    const d = m.data;
    if (d.id) { if (waits[d.id]) { waits[d.id](d.result); delete waits[d.id]; } } else YD.emit(d.event, d.data);
  });
  // Browser storage, or plain memory where a private window blocks it
  const ls = (YD.ls = (function () {
    try { localStorage.setItem('yd-t', '1'); localStorage.removeItem('yd-t'); return localStorage; }
    catch (e) { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; }
  })());
  const web = {
    load: () => ({ config: ls.getItem('yd'), events: JSON.parse(ls.getItem('yd-ev') || '[]'), snooze: JSON.parse(ls.getItem('yd-sn') || '{}'), info: { platform: 'web' } }),
    save: (s) => ls.setItem('yd', s),
    log: (e) => { const a = JSON.parse(ls.getItem('yd-ev') || '[]'); a.push(e); ls.setItem('yd-ev', JSON.stringify(a.slice(-5000))); }
  };
  // Phones and tablets only allow sound after a first tap, so the first tap anywhere switches it on
  if (YD.platform === 'web' && typeof addEventListener === 'function') addEventListener('pointerdown', () => {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* no audio device */ }
  });
  YD.call = function (cmd, arg) {
    if (win) return new Promise((ok) => { const id = ++seq; waits[id] = ok; win.postMessage({ id, cmd, arg: arg === undefined ? null : arg }); });
    if (droid) { const r = droid.call(cmd, JSON.stringify(arg === undefined ? null : arg)); return Promise.resolve(r ? JSON.parse(r) : null); }
    return Promise.resolve(web[cmd] ? web[cmd](arg) : null);
  };
  YD.mediaBase = win ? 'https://media.yaad.example/' : '';
  YD.speak = function (text, volume) {
    if (droid) return YD.call('speak', { text, volume });
    if (!window.speechSynthesis) return;
    const go = () => {
      const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices();
      u.voice = v.find((x) => /en[-_]IN/i.test(x.lang)) || v.find((x) => /hi[-_]IN/i.test(x.lang)) || null;
      u.volume = volume / 100; u.rate = 0.95; speechSynthesis.speak(u);
    };
    if (speechSynthesis.getVoices().length) go(); else speechSynthesis.addEventListener('voiceschanged', go, { once: true });
  };
  YD.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})();
