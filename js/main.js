// 화면, 조작, 애니메이션. 규칙은 logic.js에 있다.
(() => {
  const D = DATA, L = Logic, $ = (id) => document.getElementById(id);
  // 관리자 계정의 레벨
  const crown = (x) => { if (Cloud.isAdmin() && x.level < D.adminLevel) { x.level = D.adminLevel; x.xp = 0; } return x; };
  let s = crown(L.restore(Save.load()));
  L.fillLine(s);

  // 맵 좌표: 가로 400, 지형 하나의 높이 Z. 초록이 맨 아래, 위로 갈수록 다음 지형.
  const Z = 660, N = D.biomes.length, GROUND = N * Z, WORLD = GROUND + 118;
  // 암흑 세계(DARK)는 이어진 맵에서 멀리 떨어진 섬. 위로 SKY, 아래로 DEEP만큼 우주가 보인다
  const DARK = N, DARK_TOP = WORLD + 1600, SKY = 300, DEEP = 240;
  // 연구소는 지형 번호가 없다. 암흑 세계보다 더 아래에 있는 방이고, 그 안에 있는 동안 inLab이다
  const LAB_TOP = DARK_TOP + Z + DEEP + 1000, BEASTS = D.boss.beasts;
  let inLab = false;
  // 비밀 농장도 그렇다. 연구소보다 아래에 있고, 썩은 지형(ROT)에서 들어간다. 정해진 두 계정에만 보인다
  const FARM_TOP = LAB_TOP + Z + DEEP + 1000, FARM_DEEP = 110, ROT = D.biomes.findIndex((b) => b.id === 'rot');
  let inFarm = false;
  const landName = (i) => D.lands[i].name + (i === DARK ? ' 세계' : ' 지형');
  const zoneTop = (i) => (i === DARK ? DARK_TOP : (N - 1 - i) * Z);
  const zoneAt = (y) => (y > FARM_TOP - 500 ? ROT : y > WORLD + 600 ? DARK : Math.min(N - 1, Math.max(0, N - 1 - Math.floor(y / Z))));
  // at = 물건 위치, stand = 농부가 서는 자리 (지형 안 좌표)
  const spots = {
    tree: { at: [200, 290], stand: [200, 300] },
    guest: { at: [190, 576], stand: [178, 622] }, // 줄의 맨 앞
    machine: { at: [58, 452], stand: [78, 470] }, // 순위판 아래, 손님 줄 위
    sign: { at: [350, 262], stand: [334, 284] },
    board: { at: [52, 214], stand: [62, 232] },
    fish: { at: [200, 660], stand: [200, 652] }, // 맨 아래 레드카펫. 낚시터가 열리면 들어갈 수 있다
    portal: { at: [338, 418], stand: [338, 412] }, // 초록 지형과 암흑 세계에 하나씩
    hole: { at: [66, 404], stand: [66, 394] }, // 암흑 세계 바닥의 구멍
    ladder: { at: [350, 600], stand: [342, 610], lab: true },
    farm: { at: [336, 446], stand: [336, 440] }, // 썩은 지형의 농장 텔레포트
    home: { at: [200, 648], stand: [200, 642], farm: true },
    seeds: { at: [92, 164], stand: [98, 184], farm: true },
    gear: { at: [308, 164], stand: [302, 184], farm: true },
    ...Object.fromEntries(Array.from({ length: D.farm.plots }, (_, i) => [78 + (i % 3) * 122, 302 + Math.floor(i / 3) * 109]).map(([x, y], i) => ['plot' + i, { at: [x, y], stand: [x, y + 12], farm: true }])),
    ...Object.fromEntries(BEASTS.map((b, i) => ['cage' + i, { at: [42 + i * 79, 300], stand: [42 + i * 79, 322], lab: true }])),
  };
  const labels = { tree: '👆 클릭!', machine: '⚗️ 퓨즈', sign: '🪙 코인 샵', board: '🏆 순위', fish: '🎣 낚시터', portal: '🌀 포탈', hole: '🕳️ 구멍', ladder: '🪜 올라가기', farm: '🌱 농장으로', home: '🚪 돌아가기', seeds: '🌱 씨앗 상점', gear: '🔧 장비 상점' };
  BEASTS.forEach((b, i) => { labels['cage' + i] = '🔒 ' + b.name; });

  const world = $('world'), els = {}, zones = [];
  let u = 1, viewH = 800, cam = 0;
  const me = { x: 200, y: zoneTop(s.biome) + 300 };
  const pet = { x: me.x - 34, y: me.y };
  const rows = []; // 지형마다 줄 선 손님들
  let guests = []; // 지금 지형의 줄 = rows[s.biome]. guests[0]이 맨 앞
  const GAP = 40;
  const keys = new Set();
  let shaking = false, shakeT = 0, bitT = 0, near = null;
  let coins = [], coinT = 2, bannerT, shownMoney = s.money;
  let raid = null, here = s.biome; // 성난 농부 미니게임, 지금 서 있는 지형(잠긴 지형일 수도 있다)
  let fishing = null, cutting = false, messageText = '';
  let panel = null, tab = '', fuseSlots = [], confirmReset = false, codeText = '';
  let reveals = [], revealT, saveWarned = false;
  const LITE = { auto: '자동', on: '켜짐', off: '꺼짐' };
  let lite = Save.lite() === 'on';

  /* ---------- 도우미 ---------- */
  function fmt(n) {
    if (n < 10000) return Math.floor(n).toLocaleString('ko-KR');
    const [unit, name] = [[1e16, '경'], [1e12, '조'], [1e8, '억'], [1e4, '만']].find((x) => n >= x[0]);
    const v = n / unit;
    return (v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)).toLocaleString('ko-KR') + name;
  }
  const rar = (id) => D.rarities[D.chars[id].rarity];
  // 조이스틱. x, y는 -1~1, id는 잡고 있는 손가락
  const STICK = 46, stick = { id: null, on: false, dragged: false, x: 0, y: 0, x0: 0, y0: 0 };
  let openedAt = 0;
  function dropStick() { stick.id = null; stick.on = false; stick.x = stick.y = 0; $('stick').hidden = true; }
  function stopMoving() { keys.clear(); dropStick(); }
  const abs = (name, key = 'stand', z = s.biome) => ({ x: spots[name][key][0], y: (spots[name].lab ? LAB_TOP : spots[name].farm ? FARM_TOP : zoneTop(z)) + spots[name][key][1] });
  const make = (cls, html = '', parent = world, tag = 'div') => {
    const el = document.createElement(tag);
    el.className = cls; el.innerHTML = html; parent.append(el);
    return el;
  };
  const spot = new WeakMap(); // 마지막으로 놓은 자리. 그대로면 화면을 건드리지 않는다
  const put = (el, x, y, z = y) => {
    z = Math.round(z);
    const o = spot.get(el);
    if (o && o.x === x && o.y === y && o.z === z) return;
    spot.set(el, { x, y, z });
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.zIndex = z;
  };
  // 계속 움직이는 것은 translate로 옮긴다. 화면 배치를 다시 계산하지 않아서 가볍다
  const move = (el, x, y, z = y) => {
    z = Math.round(z / 4) * 4;
    const o = spot.get(el) || {};
    if (!o.moves) el.classList.add('mover');
    if (o.x !== x || o.y !== y) el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    if (o.z !== z) el.style.zIndex = z;
    spot.set(el, { x, y, z, moves: true });
  };
  const flag = (el, name, on) => { if (el.classList.contains(name) !== on) el.classList.toggle(name, on); };
  const show = (el, on) => { if (el.hidden === on) el.hidden = !on; };
  const drawn = new WeakMap();
  const fill = (el, html) => { if (drawn.get(el) !== html) { drawn.set(el, html); el.innerHTML = html; } }; // 바뀐 것만 다시 그린다
  let saveT = 0;
  const saveSoon = () => { saveT = saveT || setTimeout(save, 500); }; // 연달아 줍는 동안에는 모아서 저장한다
  function save() {
    clearTimeout(saveT); saveT = 0;
    if (Cloud.frozen()) return; // 로그인하는 중이거나 다른 기기에서 접속했다
    if (!Save.save(s) && !saveWarned) { saveWarned = true; toast('이 브라우저에서는 저장이 안 돼요'); }
  }
  function toast(text) {
    const el = make('', '', $('toasts'));
    el.textContent = text;
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => el.remove(), 2400);
  }
  function pop(html, x, y, color = '#fff') {
    const el = make('pop', html);
    put(el, x, y, 9999);
    el.style.color = color; el.style.setProperty('--c', color);
    setTimeout(() => el.remove(), 1200);
  }
  function bump(sel) {
    const el = document.querySelector(sel);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  let audio;
  function beep(...notes) {
    if (!s.sound) return;
    try {
      audio = audio || new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      notes.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .08;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .14);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .15);
      });
    } catch { /* 소리를 못 내는 환경 */ }
  }

  /* ---------- 맵 만들기 ---------- */
  const propSpots = [[34, 330], [372, 90], [370, 350], [30, 445], [24, 512], [300, 410], [380, 618], [24, 90], [374, 480], [96, 392]];
  const padProps = []; // 농장 텔레포트가 있으면 비켜 줄 장식
  function build() {
    document.body.insertAdjacentHTML('afterbegin', Art.defs());
    world.style.height = WORLD + 'px';
    D.lands.forEach((b, i) => {
      const top = zoneTop(i), dark = i === DARK, zone = make(dark ? 'zone dark' : 'zone', dark ? Art.cosmos() + '<i></i>' : '');
      put(zone, 0, dark ? top - SKY : top, 0);
      zone.style.height = (dark ? SKY + Z + DEEP : Z) + 'px';
      (dark ? zone.lastElementChild : zone).style.background = `${Art.pattern(b)}, ${b.ground}`;
      const parts = [zone];
      propSpots.forEach(([x, y], k) => { if (i ? dark && (y < 240 || [2, 3, 5, 9].includes(k)) : [2, 3, 5, 9].includes(k)) return; const el = make('thing prop', Art.prop(b.id, k)); put(el, x, top + y); parts.push(el); if (i === ROT && [2, 5, 8].includes(k)) padProps.push(el); });
      const tree = make('thing tree', Art.treeParts(b));
      put(tree, 200, top + 310, top + 290); parts.push(tree);
      const hit = make('treeHit', '', world, 'button');
      hit.dataset.go = 'tree'; hit.setAttribute('aria-label', '나무 흔들기');
      put(hit, 92, top + 4, top + 291); parts.push(hit);
      for (const name of ['sign', ...(i ? [] : ['machine', 'board'])]) { // 퓨즈 머신은 초록 지형에 하나만
        const el = make('thing ' + name, Art[name](), world, 'button');
        el.dataset.go = name;
        put(el, spots[name].at[0], top + spots[name].at[1]); parts.push(el);
      }
      const shop = make(dark ? 'thing grave' : 'thing house', dark ? Art.grave() : Art.house()); put(shop, dark ? 306 : 292, top + 598); parts.push(shop); // 손님 줄 옆 장식
      if (dark) for (const [x, y, w] of [[352, 128, 74], [36, 196, 58], [330, 860, 64], [44, 800, 46]]) { const el = make('thing drift', Art.drift()); el.style.width = el.style.height = w + 'px'; put(el, x, top + y, 1); parts.push(el); }
      if (dark || !i) {
        const el = els['portal' + i] = make('thing portal', Art.portal(), world, 'button');
        el.dataset.go = 'portal'; el.setAttribute('aria-label', dark ? '돌아가는 포탈' : '암흑 포탈'); put(el, spots.portal.at[0], top + spots.portal.at[1]);
        if (dark) parts.push(el); else el.hidden = true;
      }
      if (dark) { const el = els.hole = make('pit', Art.hole(), world, 'button'); el.dataset.go = 'hole'; el.setAttribute('aria-label', '연구소로 가는 구멍'); put(el, spots.hole.at[0] - 52, top + spots.hole.at[1] - 34, 1); el.hidden = true; }
      zones[i] = { parts, tree, from: dark ? top - SKY : top, to: dark ? top + Z + DEEP : top + Z };
      if (i && !dark) { els['gate' + i] = make('gate'); put(els['gate' + i], 0, top + Z - 17, top + Z + 300); parts.push(els['gate' + i]); }
    });
    buildLab(); buildFarm();
    const plaza = els.plaza = make('plaza', '<button data-go="fish"></button>');
    put(plaza, 0, GROUND, 1);
    world.append(Stage.canvas);
    els.me = make('thing person');
    els.pet = make('thing pet', Art.milk());
    els.order = make('order');
    $('nav').innerHTML = [['bag', '인벤토리'], ['shop', '상점'], ['quest', '퀘스트'], ['trade', '거래'], ['guild', '길드'], ['code', '코드'], ['warp', '워프']]
      .map(([id, n]) => `<button class="${id}" data-open="${id}"><span>${Art.icon(id)}</span>${n}</button>`).join('');
    $('cashIcon').innerHTML = Art.cash();
    $('coinIcon').innerHTML = Art.wingCoin();
    $('userIcon').innerHTML = Art.icon('user');
  }
  function buildLab() {
    const room = make('zone lab', Art.lab()), parts = [room];
    put(room, 0, LAB_TOP - SKY, 0); room.style.height = SKY + Z + DEEP + 'px';
    BEASTS.forEach((b, i) => {
      const el = make('thing cage', '<img alt="" draggable="false"><div class="tally"></div>', world, 'button');
      el.dataset.go = 'cage' + i; el.style.setProperty('--c', b.color); el.setAttribute('aria-label', b.name + ' 케이지');
      put(el, spots['cage' + i].at[0], LAB_TOP + spots['cage' + i].at[1]); parts.push(el); els['cage' + i] = el;
    });
    const ladder = make('thing ladder', Art.ladder(), world, 'button'); ladder.dataset.go = 'ladder'; ladder.setAttribute('aria-label', '암흑 세계로 올라가기'); put(ladder, spots.ladder.at[0], LAB_TOP + spots.ladder.at[1]); parts.push(ladder);
    const table = make('thing table', Art.labTable()); put(table, 196, LAB_TOP + 560); parts.push(table);
    renderLab();
    zones.push({ parts, from: LAB_TOP - SKY, to: LAB_TOP + Z + DEEP });
  }
  // 케이지: 열렸는지, 그 앞의 글: 잡은 횟수와 가진 용액
  function renderLab() {
    BEASTS.forEach((b, i) => {
      const el = els['cage' + i], ok = L.canFight(s, b), src = `img/cage-${b.id}${ok ? '-open' : ''}.webp`, [img, tally] = el.children;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      flag(el, 'open', ok); tally.hidden = !ok; labels['cage' + i] = ok ? '⚔️ 보스전' : '🔒 ' + b.name;
      tally.innerHTML = `잡은 횟수 ${s.boss[b.id] || 0}<small>${b.vial} ${s.vials[b.id] || 0}개</small>`;
    });
  }
  /* ---------- 비밀 농장 ---------- */
  const plots = []; // 밭마다 { el, soil, plant, tag, look }
  function buildFarm() {
    const pad = els.farm = make('thing pad', Art.pad('농장'), world, 'button'); pad.dataset.go = 'farm'; pad.setAttribute('aria-label', '비밀 농장으로'); pad.hidden = true;
    put(pad, spots.farm.at[0], zoneTop(ROT) + spots.farm.at[1]);
    const room = make('zone farm', Art.farmland()), parts = [room], thing = (cls, html, x, y, z = y) => { const el = make('thing ' + cls, html); put(el, x, FARM_TOP + y, FARM_TOP + z); parts.push(el); return el; };
    put(room, 0, FARM_TOP - SKY, 0); room.style.height = SKY + Z + FARM_DEEP + 'px';
    thing('blades', Art.blades(), 201, 10); thing('scare', Art.scarecrow(), 334, 646);
    for (const [x, y, k, t] of [[70, 200, '#ff7fae', 0], [330, 420, '#ffd84a', -5], [120, 600, '#7fc8ff', -9]]) { const el = thing('fly', Art.butterfly(k), x, y, 700); el.style.animationDelay = t + 's'; }
    for (const name of ['seeds', 'gear', 'home']) {
      const el = make('thing ' + (name === 'home' ? 'pad' : 'store'), name === 'home' ? Art.pad('나가기') : Art.store(name === 'gear'), world, 'button');
      el.dataset.go = name; el.setAttribute('aria-label', name === 'home' ? '썩은 지형으로 돌아가기' : name === 'gear' ? '장비 상점' : '씨앗 상점');
      put(el, spots[name].at[0], FARM_TOP + spots[name].at[1], FARM_TOP + spots[name].at[1] - (name === 'home' ? 40 : 0)); parts.push(el);
    }
    els.rain = [139, 261].map((x) => thing('rain', '', x, 374));
    for (let i = 0; i < D.farm.plots; i++) {
      const el = make('thing plot', '<span class="soil"></span><span class="plant"></span><b></b>', world, 'button'), [soil, plant, tag] = el.children, [x, y] = spots['plot' + i].at;
      el.dataset.go = 'plot' + i; put(el, x, FARM_TOP + y, FARM_TOP + y - 56); // 밭 위에 서도 농부가 앞에 보인다
      parts.push(el); plots.push({ el, soil, plant, tag });
    }
    zones.push({ parts, from: FARM_TOP - SKY, to: FARM_TOP + Z + FARM_DEEP });
    renderFarm();
  }
  const canFarm = () => Cloud.isTester() && !raid && s.biome === ROT && !inFarm && !isLocked(ROT);
  const mmss = (ms) => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  function renderFarm() {
    plots.forEach((p, i) => {
      const crop = s.farm.plots[i], g = L.growth(s, i), stage = !g ? -1 : g.ready ? 4 : Math.min(3, Math.floor(g.k * 4)), name = crop && D.farm.seeds.find((k) => k.id === crop.seed).name;
      fill(p.soil, Art.bed(!!crop?.wet)); fill(p.plant, g ? Art.plantArt(crop.seed, stage) : '');
      if (p.look !== stage) { if (stage > 0 && p.look >= 0 && stage > p.look && inFarm) { p.plant.classList.remove('grow'); void p.plant.offsetWidth; p.plant.classList.add('grow'); if (stage === 4) beep(660, 880, 1100); } p.look = stage; }
      flag(p.el, 'ready', stage === 4); flag(p.el, 'bare', !g); p.el.style.setProperty('--c', crop ? D.farm.seeds.find((k) => k.id === crop.seed).color : '#fff');
      fill(p.tag, !g ? '+' : g.ready ? '다 자람!' : mmss(g.left)); p.el.style.setProperty('--k', g ? g.k : 0);
      labels['plot' + i] = !g ? '🌱 심기' : g.ready ? '✨ 거두기' : s.farm.can && !crop.wet ? '💧 물 주기' : '⏳ ' + mmss(g.left);
      p.el.setAttribute('aria-label', g ? `${name} ${g.ready ? '다 자람' : '자라는 중'}` : '빈 밭');
    });
    els.rain.forEach((el) => { show(el, !!s.farm.rain && !!zones[zones.length - 1]?.show); fill(el, s.farm.rain ? Art.sprinkler(s.farm.rain) : ''); });
  }
  let farmT = 0, dropT = 0, stockSlot = 0;
  function tickFarm(dt) {
    const tester = Cloud.isTester();
    show(els.farm, tester && !!zones[ROT].show); padProps.forEach((el) => flag(el, 'away', tester));
    if (!inFarm) return;
    if ((farmT -= dt) <= 0) {
      farmT = .25; renderFarm();
      const wait = L.stockWait(), now = Math.ceil((Date.now() + wait) / 1000);
      if ($('restock')) $('restock').textContent = mmss(wait);
      if (now !== stockSlot) { if (stockSlot && panel === 'seeds') { refresh(); beep(660, 880); } stockSlot = now; }
    }
    if (s.farm.rain && !lite && !calm.matches && (dropT -= dt) <= 0) { // 스프링클러에서 튀는 물방울
      dropT = .05;
      for (const x of [139, 261]) { const a = Math.random() * 6.28, far = 20 + Math.random() * 62; drip(x, FARM_TOP + 343, Math.cos(a) * far, Math.sin(a) * far * .6 + 26, .55); }
    }
  }
  function drip(x, y, dx, dy, life, color = '#9fe4ff') {
    Stage.add({ x, y, z: 9998, life, draw(g, t) { const k = t / life; g.globalAlpha = 1 - k * k; g.fillStyle = color; g.beginPath(); g.ellipse(dx * k, dy * k - 34 * 4 * k * (1 - k) * .7, 1.9, 2.9, 0, 0, 7); g.fill(); } });
  }
  function puff(x, y, colors, n = 22, far = 80) { // 사방으로 터지는 조각
    if (lite) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + Math.random() * .4, r = far * (.45 + Math.random() * .6), color = colors[i % colors.length], size = 2.5 + Math.random() * 3.5, life = .55 + Math.random() * .35;
      Stage.add({ x, y, z: 9998, life, draw(g, t) { const k = t / life, e = 1 - (1 - k) ** 2; g.globalAlpha = 1 - k; g.translate(Math.cos(a) * r * e, Math.sin(a) * r * e + 50 * k * k); g.rotate(a + 6 * k); g.fillStyle = color; g.fillRect(-size / 2, -size / 2, size, size); } });
    }
  }
  let sowAt = 0;
  function useFarm(goal) {
    if (goal === 'home') { ride('home'); return; }
    if (goal === 'seeds' || goal === 'gear') { open(goal); return; }
    const i = +goal.slice(4), g = L.growth(s, i), [x, y] = spots[goal].at, at = { x, y: FARM_TOP + y - 40 };
    if (!g) {
      if (!Object.keys(s.farm.seeds).length) { toast('씨앗이 없어요. 씨앗 상점에서 사 오세요'); beep(180); return; }
      sowAt = i; open('sow'); return;
    }
    if (g.ready) { reap(i, at); return; }
    if (!s.farm.can) { toast(`${mmss(g.left)} 뒤에 다 자라요. 물뿌리개가 있으면 빨라져요`); beep(180); return; }
    if (!L.water(s, i)) { toast(`물은 이미 줬어요. ${mmss(g.left)} 남았어요`); beep(180); return; }
    const can = make('thing pour', Art.can(s.farm.can)); put(can, x + 42, at.y - 20, 9999); setTimeout(() => can.remove(), 1300);
    for (let k = 0; k < 26; k++) setTimeout(() => drip(x + 8 + Math.random() * 12, at.y - 42, -14 + Math.random() * 28, 62 + Math.random() * 14, .42), 300 + k * 28);
    setTimeout(() => { renderFarm(); if (inFarm) pop(`-${mmss(g.left - L.growth(s, i).left)}`, x, at.y - 40, '#8fe0ff'); }, 700);
    beep(520, 480, 560, 500); Cloud.soon(); refresh();
  }
  function reap(i, at) {
    const r = L.harvest(s, i), seed = D.farm.seeds.find((k) => k.id === r.seed), { gift } = r;
    puff(at.x, at.y - 46, [seed.color, '#fff', '#ffe14a'], 26); renderFarm(); Cloud.soon(); beep(440, 660, 880, 1320);
    if (r.char && D.chars[r.char.id].rarity >= 2) reveal([r.char], seed.name + '에서 나왔어요!');
    else if (r.char) pop(`<span class="pic">${Art.char(r.char.id)}</span>${D.chars[r.char.id].name}`, at.x, at.y - 30, rar(r.char.id).color);
    else if (r.skin) gemShow([{ skin: r.skin, coins: 0 }], seed.name + '에서 나왔어요!');
    else if (r.had) gemShow([{ skin: r.had, coins: r.coins }], seed.name + '에서 나왔어요!');
    else if (r.axe) { renderFarmer(); prize({ color: D.axes[r.axe].color, tag: '도끼', art: Art.axe(r.axe), name: D.axes[r.axe].name, note: seed.name + '에서 나왔어요!' }); }
    else if (r.coins) { pop(`<span class="pic">${Art.wingCoin()}</span>+${r.coins}`, at.x, at.y - 30, '#ffd84a'); bump('.pill.coin'); }
    else { pop(`+${fmt(r.money)}원`, at.x, at.y - 30, '#ffd84a'); bump('.pill.cash'); if (r.back) toast(`${D.axes[r.back].name}가 나왔지만 이미 있어서 돈으로 받았어요`); if (gift.p < 40) puff(at.x, at.y - 46, ['#ffd84a', '#fff3a8'], 20, 110); }
    refresh();
  }
  function resize() {
    u = $('view').clientWidth / 400;
    viewH = $('view').clientHeight / u;
    Stage.size($('view').clientWidth, viewH, u, lite ? .75 : Math.min(2, devicePixelRatio || 1));
  }

  /* ---------- 화면 갱신 ---------- */
  function renderHud() {
    $('coins').textContent = fmt(s.coins);
    $('level').textContent = 'LV. ' + s.level;
    $('userName').textContent = Cloud.user()?.name || '로그인';
    $('adminBtn').hidden = !Cloud.isAdmin(); $('testBtn').hidden = !Cloud.isTester();
    const need = D.xpNeed(s.level);
    $('xpBar').style.width = s.xp / need * 100 + '%';
    renderEvents();
    document.querySelector('nav .quest').classList.toggle('new', D.quests.some((q) => L.quest(s, q.id).done));
  }
  // 켜진 특성만 오른쪽 아래에 타이머와 함께 보여 준다.
  const eventIds = Object.keys(D.events);
  let live = eventIds.filter((id) => L.eventOn(s, id)), clock = '';
  const clockText = (id) => { const t = Math.ceil(L.eventLeft(s, id) / 1000); return [t / 60, t % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };
  function renderEvents() {
    const on = eventIds.filter((id) => L.eventOn(s, id)), box = $('events');
    for (const el of [...box.children]) if (!on.includes(el.dataset.id)) el.remove();
    for (const id of on) {
      if ([...box.children].some((el) => el.dataset.id === id)) continue;
      const el = make('', `${Art.event(id)}<b></b>`, box, 'button');
      el.dataset.id = id; el.dataset.act = 'event:' + id; el.setAttribute('aria-label', D.events[id].name);
      el.style.order = eventIds.indexOf(id);
    }
    for (const el of box.children) el.lastElementChild.textContent = clockText(el.dataset.id);
  }
  const boostText = (n) => (n > 1 ? ` x${Math.round(n * 10) / 10}` : '');
  function renderOrder() {
    const o = s.order, have = L.count(s, o.id), pay = L.reward(s);
    els.order.classList.toggle('ok', have >= o.n);
    fill(els.order, `<span class="pic">${Art.char(o.id)}</span><div>${D.chars[o.id].name} ${Math.min(have, o.n)}/${o.n}<br><em>+${fmt(pay.money)}원${boostText(pay.boost)}</em><br><em>XP ${fmt(pay.xp)}</em></div>
      <button data-act="skip" aria-label="다른 손님 부르기" title="다른 손님">↻</button>`);
    syncGuests(); syncGround();
  }
  // 주문 목록과 화면의 줄을 맞춘다. 빠진 손님은 걸어 나가고 새 손님은 뒤에 선다.
  function syncGuests() {
    L.fillLines(s);
    D.lands.forEach((b, z) => { const orders = z === s.biome ? [s.order, ...s.queue] : s.lines[z]; if (orders) rows[z] = syncRow(rows[z], orders, b.id); });
    guests = rows[s.biome];
  }
  function clearRows() { rows.forEach((row) => row.forEach((g) => g.el.remove())); rows.length = 0; guests = []; }
  function syncRow(row, orders, biome) {
    for (const g of (row || []).filter((x) => !orders.includes(x.order))) {
      g.el.classList.add('walk'); g.el.style.pointerEvents = 'none';
      g.el.animate([{ transform: 'translate(-50%, -100%)', opacity: 1 }, { transform: 'translate(calc(-50% - 70px), calc(-100% - 130px))', opacity: 0 }], 900).onfinish = () => g.el.remove();
    }
    return orders.map((order, i) => {
      const old = row?.find((g) => g.order === order);
      if (old) return old;
      const el = make('thing person guest', `${Art.guest(order.look, biome)}<span class="want">${Art.char(order.id)}</span>`);
      el.dataset.go = 'guest';
      return { order, el, x: row ? Math.min(-30, ...row.map((g) => g.x - GAP)) : spots.guest.at[0] - i * GAP }; // 줄이 처음 생길 때는 벌써 서 있다
    });
  }
  // 바닥에 떨어진 캐릭터와 럭키블럭
  const TRAITS = L.traitIds;
  const items = new Map();
  // 특성마다 캐릭터 둘레에서 나는 빛과, 붙은 그림의 자리 [x, y, 폭, 높이](캐릭터 칸은 46x50)
  const GLOW = { meteor: [[5, '#f04bf2'], [2, '#f04bf2']], rainbow: [[4, '#ffe14a'], [3, '#ff6fb0']], extinct: [[5, '#4dffc0'], [3, '#9dffd8']], newyear: [[6, '#ffd84a'], [3, '#ff4d6a']], crab: [[5, '#ff5a36'], [2, '#ffb08c']], honey: [[5, '#ffc21e'], [2, '#fff0a8']], rip: [[5, '#9a7bff'], [2, '#e0d6ff']] };
  const HOT = { meteor: [-13, -20, 72, 78], rainbow: [-26, -26, 66, 70], newyear: [-18, -16, 82, 78], extinct: [28, -20, 44, 58], crab: [-18, 28, 36, 34], honey: [-1, -12, 48, 38], rip: [-9, -38, 64, 70] }, FRONT = ['honey', 'extinct', 'crab'], WORN = { honey: 'drip' }; // WORN: HUD와 붙은 그림이 다른 것
  const wave = (t, time) => (1 - Math.cos(t / time * Math.PI)) / 2; // 0과 1 사이를 부드럽게 오간다
  function itemSprite(item, on, settled) {
    const block = item.id === 'block', [w, h] = block ? [68, 62] : [46, 50];
    const body = Stage.picture(block ? Art.lucky() : Art.char(item.id), w, h, on.length ? GLOW[on[on.length - 1]] : [[4, block ? '#ffd84a' : rar(item.id).color]]);
    const hots = [...on.filter((k) => !FRONT.includes(k)), ...on.filter((k) => FRONT.includes(k))].map((k) => ({ box: HOT[k], front: FRONT.includes(k), art: Stage.picture(Art.event(WORN[k] || k), HOT[k][2], HOT[k][3]) }));
    const list = [...hots.filter((q) => !q.front).map((q) => [q.art, ...q.box]), [body, 0, 0], ...hots.filter((q) => q.front).map((q) => [q.art, ...q.box])], key = item.id + on.join();
    return Stage.add({ kind: ['item', block ? 'block' : '', ...on].join(' '), x: item.x, y: item.y, z: item.y + 320, draw(g, age) {
      const k = settled ? 1 : Math.min(1, age / .65), fall = k * k;
      Stage.shadow(0, -1.5, w / 2 - 6, 4.5, .31 * fall);
      if (k < 1) { g.translate(0, -190 * (1 - fall)); Stage.turn(0, -h / 2, -3.84 * (1 - fall), .5 + .5 * fall); }
      g.translate(-w / 2, -h - 6 * wave(age, .7));
      const all = Stage.group(key, list);
      if (all) Stage.stamp(all, 0, 0); else for (const [art, x, y] of list) Stage.stamp(art, x, y);
    } });
  }
  function syncGround(born = performance.now()) {
    for (const [item, v] of items) if (!s.ground.includes(item)) { Stage.remove(v.sprite); items.delete(item); }
    for (const item of s.ground) {
      const old = items.get(item), on = item.id === 'block' ? [] : TRAITS.filter((k) => item[k] === true), look = on.join();
      if (old && look === old.look) continue;
      if (old) Stage.remove(old.sprite);
      items.set(item, { sprite: itemSprite(item, on, !!old || born < 0), born: old ? old.born : born, look });
    }
  }
  // 초록 지형에서는 퓨즈 머신 자리를, 포탈이 있으면 포탈 자리도 피한다
  const dropX = (a, b) => { const from = s.biome === DARK ? 130 : s.biome ? a : 128, to = s.biome === DARK || (!s.biome && portalOpen()) || (s.biome === ROT && Cloud.isTester()) ? Math.min(b, 285) : b; return from + Math.random() * (to - from); };
  const dropSpot = () => {
    let x, y;
    do { x = dropX(60, 340); y = 332 + Math.random() * 56; } while (Math.hypot(x - 200, y - 300) < 50); // 농부 발밑은 피한다
    return { x, y: y + zoneTop(s.biome) };
  };
  const guestReady = () => guests[0] && Math.abs(guests[0].x - spots.guest.at[0]) < 10;
  function renderFarmer() {
    els.me.innerHTML = Art.farmer(s.skin);
    els.me.querySelector('.held').innerHTML = Art.axe(s.axe).replace('<svg ', '<svg width="60" height="60" ');
  }
  function renderGates() {
    const open = L.eventOn(s, 'fish');
    els.plaza.classList.toggle('open', open);
    fill(els.plaza.firstElementChild, open ? '🎣 낚시터' : '트리버스터2');
    for (let i = 1; i < N; i++) {
      const b = D.biomes[i], mine = s.level >= b.level, open = i <= L.maxZone(s);
      flag(els['gate' + i], 'open', open); flag(els['gate' + i], 'locked', !open);
      fill(els['gate' + i], `<b>${open && !mine ? `🔓 ${b.name} 지형 · 지금만 열림` : open ? `▲ ${b.name} 지형` : `🔒 ${b.name} 지형 · LV. ${b.level}`}</b>`);
    }
    els.pet.hidden = !s.boxSpawned;
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function renderAir() {
    const [mode, color, n] = { green: ['fall', '#c8f08a', 7], fire: ['rise', '#ffb03a', 20], rot: ['rise', '#b9c46a', 12], bolt: ['twinkle', '#fff27a', 16],
      ice: ['fall', '#ffffff', 26], toxic: ['rise', '#d8ff5a', 18], sea: ['rise', '#c9fbff', 18], space: ['twinkle', '#ffffff', 30], dark: ['rise', '#d987ff', 24] }[D.lands[s.biome].id];
    Stage.air(inFarm ? 'fall' : mode, inFarm ? '#ffc4dd' : color, lite || calm.matches ? 0 : inFarm ? 10 : n);
  }
  let pressing = false; // 창 안을 누르고 있는 동안 다시 그리면 클릭이 사라진다
  function refresh() {
    renderHud(); renderOrder(); renderGates();
    if (panel && !pressing && !['INPUT', 'SELECT'].includes(document.activeElement?.tagName)) renderPanel(); // 글자를 쓰는 중에는 다시 그리지 않는다
    saveSoon();
  }

  /* ---------- 획득 연출 ---------- */
  const NOTES = [[440], [440, 560], [440, 560, 700], [520, 660, 780, 1040], [520, 660, 780, 1040, 1320], [330, 440, 660, 880, 1320, 1760]];
  function reveal(list, title = '') {
    reveals.push({ list, title });
    if (list.some((r) => D.chars[r.id].rarity >= 4)) Cloud.soon(); // 신화 이상
    stopMoving();
    if ($('reveal').hidden) nextReveal();
  }
  // 캐릭터가 아닌 선물(도끼)
  function prize(p) { reveals.push({ prize: p }); stopMoving(); if ($('reveal').hidden) nextReveal(); }
  // 크리스탈 럭키블럭. list: [{ skin, coins: 이미 있어서 대신 받은 코인 }], from: 크리스탈이 아닌 데서 나왔을 때의 설명
  function gemShow(list, from = '') { reveals.push({ gems: list, from }); Cloud.soon(); stopMoving(); if ($('reveal').hidden) nextReveal(); }
  let gem = null; // 아직 안 깨진 크리스탈
  const gemOdds = (id) => D.crystal.odds.find((o) => o[0] === id)?.[1] ?? 100, skinOf = (id) => D.skins.find((k) => k.id === id);
  function crackGem(r) {
    gem = r; $('reveal').className = 'gem'; $('reveal').style.setProperty('--c', '#7fe9ff');
    let n = 0;
    const step = () => {
      if (n > 3) { openGem(); return; }
      $('reveal').innerHTML = `<div class="crystal k${n}">${Art.crystal(n)}</div><small class="tip">눌러서 바로 열기</small>`;
      beep(...[[330, 440], [520, 260], [620, 240], [760, 200, 760]][n]); n++; revealT = setTimeout(step, n === 1 ? 650 : 480);
    };
    step();
  }
  function openGem() {
    const { gems, from } = gem, best = gems.reduce((a, b) => (gemOdds(b.skin) < gemOdds(a.skin) ? b : a)), skin = skinOf(best.skin), coins = gems.reduce((n, g) => n + g.coins, 0), fresh = gems.filter((g) => !g.coins).length;
    const flip = (g, i = 0) => (g.coins ? `<span class="turned" style="animation-delay:${.9 + i * .07}s">${Art.wingCoin()}<b>+${g.coins}</b></span>` : '');
    clearTimeout(revealT); gem = null;
    $('reveal').className = 'gem open'; $('reveal').style.setProperty('--c', skin.color || '#ffd84a');
    const bits = Array.from({ length: lite ? 12 : 26 }, (_, i) => `<i class="shard" style="--a:${i * 360 / (lite ? 12 : 26) + Math.random() * 12}deg;--d:${170 + Math.random() * 190}px;--s:${.6 + Math.random() * 1.1};background:${['#dffaff', '#9feaff', '#8f9dff', skin.color || '#fff'][i % 4]}"></i>`).join('');
    $('reveal').innerHTML = (from ? '' : `<span class="burst">${bits}</span><span class="white"></span>`) + (gems.length === 1
      ? `<b>${gemOdds(best.skin) < 100 ? gemOdds(best.skin) + '%' : '스킨'}</b><div class="hero gemhero ${best.coins ? 'dup' : ''}"><span class="body">${Art.farmer(best.skin)}</span>${flip(best)}</div><h2>${skin.name}</h2><span>${best.coins ? `이미 있는 스킨! 코인 ${best.coins}개로 바뀌었어요` : from || '새 스킨! 인벤토리에서 입어 보세요'}</span>`
      : `<h2>크리스탈 ${gems.length}개!</h2><div class="grid">${gems.map((g, i) => `<div class="card gemcard ${g.coins ? 'dup' : 'fresh'}" style="--c:${skinOf(g.skin).color};animation-delay:${i * .07}s"><span class="pic"><span class="body" style="animation-delay:${.9 + i * .07}s">${Art.farmer(g.skin)}</span>${flip(g, i)}</span>${skinOf(g.skin).name}<small>${g.coins ? '코인으로!' : 'NEW!'}</small></div>`).join('')}</div><span>${fresh ? `새 스킨 ${fresh}개` : ''}${fresh && coins ? ' · ' : ''}${coins ? `코인 +${fmt(coins)}` : ''}</span>`) + '<small class="tip">눌러서 닫기</small>';
    beep(...(fresh ? [523, 659, 784, 1047, 1319, 1568] : [784, 988, 1319])); if (coins) bump('.pill.coin');
    revealT = setTimeout(nextReveal, gems.length > 1 ? 9000 : 5000);
  }
  function tapReveal() { if (gem) openGem(); else nextReveal(); }
  function nextReveal() {
    clearTimeout(revealT); gem = null; $('reveal').className = '';
    const r = reveals.shift();
    $('reveal').hidden = !r;
    if (!r) return;
    if (r.gems) { if (r.from) { gem = r; openGem(); } else crackGem(r); return; }
    if (r.prize) {
      const p = r.prize; $('reveal').style.setProperty('--c', p.color);
      $('reveal').innerHTML = `<b>${p.tag}</b><div class="hero">${p.art}</div><h2>${p.name}</h2><span>${p.note}</span><small class="tip">눌러서 닫기</small>`;
      beep(...NOTES[4]); revealT = setTimeout(nextReveal, 3200); return;
    }
    const best = r.list.reduce((a, b) => (D.chars[b.id].rarity > D.chars[a.id].rarity ? b : a));
    $('reveal').style.setProperty('--c', rar(best.id).color);
    $('reveal').innerHTML = r.list.length === 1
      ? `<b>${rar(best.id).name}</b><div class="hero">${Art.char(best.id)}</div><h2>${D.chars[best.id].name}</h2><span>${best.isNew ? '새 캐릭터 발견!' : r.title}${best.isNew && D.chars[best.id].rarity === 5 ? ' 버는 돈 +10%' : ''}</span><small class="tip">눌러서 닫기</small>`
      : `<h2>${r.title}</h2><div class="grid">${r.list.map((x, i) => card(x.id).replace('style="', `style="animation-delay:${i * .07}s;`)).join('')}</div><small class="tip">눌러서 닫기</small>`;
    beep(...NOTES[D.chars[best.id].rarity]);
    revealT = setTimeout(nextReveal, r.list.length > 1 ? 6000 : 2600);
  }

  /* ---------- 행동 ---------- */
  function setShaking(on) {
    if (shaking === on) return;
    shaking = on; shakeT = 0;
    zones.forEach((z, i) => z.tree?.classList.toggle('shaking', on && i === s.biome));
    els.me.classList.toggle('chop', on);
    $('action').firstElementChild.style.width = 0;
  }
  function finishShake() {
    const r = L.shake(s, dropSpot());
    pop(`XP +${fmt(r.xp)}`, 200, zoneTop(s.biome) + 190, '#a5ff9a');
    if (s.stats.shake === 1) toast('바닥에 떨어진 캐릭터를 가서 주우세요!');
    beep(300, 240); levelUp(r); refresh();
  }
  function pickUp(item) {
    const block = item.id === 'block', r = L.collect(s, item), c = D.chars[r.id];
    if (block || c.rarity >= 3) reveal([r], block ? '해적 럭키블럭!' : '획득!');
    else {
      pop(`<span class="pic">${Art.char(r.id)}</span>${r.isNew ? 'NEW ' : ''}${TRAITS.filter((k) => r.kind.includes(D.events[k].mark)).map((k) => D.events[k].name + ' ').join('')}${c.name}`, item.x, item.y - 60, rar(r.id).color);
      beep(...NOTES[c.rarity]);
    }
    refresh();
  }
  // 이번 프레임에 걸어온 길이 물건을 스쳤는지. 느린 화면에서도 지나치지 않는다
  const from = { x: me.x, y: me.y };
  function touched(o, w, h) {
    const dx = me.x - from.x, dy = me.y - from.y, k = Math.min(1, Math.max(0, ((o.x - from.x) * dx + (o.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.abs(o.x - from.x - dx * k) < w && Math.abs(o.y - from.y - dy * k) < h;
  }
  function tickGround(now) {
    for (const [item, v] of [...items]) {
      if (now - v.born > 700 && touched(item, 32, 32)) pickUp(item);
    }
    // 손님 가까이 가면 자동으로 납품한다.
    const g = spots.guest.at;
    if (guestReady() && Math.hypot(g[0] - me.x, abs('guest', 'at').y - me.y) < 62 && L.count(s, s.order.id) >= s.order.n) deliver();
  }
  function levelUp(r) {
    if (r.levels) { Cloud.soon(); banner(`LEVEL ${s.level}!`); beep(520, 660, 780, 1040); }
    r.unlocked.forEach((b) => toast(`${b.name} 지형이 열렸어요! 위로 올라가 보세요`));
  }
  function deliver() {
    const r = L.deliver(s);
    if (!r) return;
    const p = abs('guest', 'at');
    pop(`+${fmt(r.money)}원${boostText(r.boost)}`, p.x, p.y - 90, '#ffd84a');
    beep(660, 880); bump('.pill.cash');
    levelUp(r);
    refresh();
  }
  function banner(text) {
    clearTimeout(bannerT);
    $('banner').hidden = true; void $('banner').offsetWidth;
    $('banner').textContent = text; $('banner').hidden = false;
    bannerT = setTimeout(() => { $('banner').hidden = true; }, 2000);
  }
  function enterZone(i) {
    setShaking(false);
    if (!L.travel(s, i)) return false;
    here = i;
    banner(landName(i)); renderAir(); refresh();
    return true;
  }
  const isLocked = (z) => D.lands[z].level > s.level;
  function goTo(goal) {
    if (raid?.down > 0 || snap) return;
    if (isLocked(here)) { // 미니게임으로 들어온 잠긴 지형: 걸어 다닐 수만 있다
      if (!goal || goal === 'tree') { toast('아직 안 열린 지형이라 나무를 못 흔들어요'); beep(180); }
      return;
    }
    if (!goal || reach(goal) > REACH) { toast('더 가까이 가야 해요'); beep(180); return; }
    if (goal === 'tree') { if (shaking) shakeT += .15; else setShaking(true); return; } // 흔드는 중에 연타하면 조금 더 빨라진다
    setShaking(false);
    if (goal === 'guest' && guestReady()) {
      const o = s.order, missing = o.n - L.count(s, o.id);
      if (missing > 0) { toast(`${D.chars[o.id].name} ${missing}개가 더 필요해요`); beep(180); } else deliver();
    }
    if (goal === 'sign') open('coin');
    if (goal === 'machine') open('fuse');
    if (goal === 'board') open('rank');
    if (goal === 'fish') openFishing();
    if (goal === 'hole' || goal === 'ladder' || goal === 'farm') ride(goal);
    if (spots[goal].farm) useFarm(goal);
    if (goal.startsWith('cage')) { const b = BEASTS[goal[4]]; if (L.canFight(s, b)) startFight(b.id); else { toast(`${b.name} 케이지는 아직 잠겨 있어요`); beep(180); } }
    if (goal === 'portal') { if (raid) toast('미니게임 중에는 포탈을 못 타요'); else ride(); }
  }
  // 농부와의 거리. 큰 나무와 옆으로 긴 손님 줄, 레드카펫은 넉넉하게 잰다
  const REACH = 95, WIDE = { tree: [1.5, 1.3], guest: [1.9, 1], fish: [1.7, 1] };
  function reach(name) {
    const p = abs(name), [w, h] = WIDE[name] || [1, 1];
    return Math.hypot((p.x - me.x) / w, (p.y - me.y) / h);
  }

  /* ---------- 매 프레임 ---------- */
  const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  function pose(el, x, y, dx, dy) {
    move(el, x, y);
    flag(el, 'walk', Math.abs(dx) + Math.abs(dy) > .05);
    if (Math.abs(dx) > .1) flag(el, 'flip', dx < 0);
  }
  function minY() {
    if (inLab) return LAB_TOP + 318; // 케이지 앞까지
    if (inFarm) return FARM_TOP + 176; // 상점 앞까지
    if (s.biome === DARK) return DARK_TOP + 300; // 나무까지만
    const i = raid ? Math.max(D.raid.prize[0], L.maxZone(s)) : L.maxZone(s); // 끝나는 순간에는 endRaid가 옮겨 준다
    return i === N - 1 ? 330 : zoneTop(i) + 92; // 마지막 지형은 나무까지만, 잠긴 문은 못 지나간다
  }
  function movePlayer(dt) {
    from.x = me.x; from.y = me.y;
    if (raid?.down > 0 || snap || rideT) { pose(els.me, me.x, me.y, 0, 0); return; }
    const step = (raid?.hold ? D.raid.carry : D.walk) * dt;
    let dx = stick.x, dy = stick.y;
    if (!panel) for (const k of keys) { dx += DIR[k][0]; dy += DIR[k][1]; }
    if (dx || dy) {
      setShaking(false);
      const len = Math.max(1, Math.hypot(dx, dy)); dx *= step / len; dy *= step / len; // 조이스틱을 살짝 밀면 천천히 간다
    }
    const top = inLab || inFarm ? minY() : Math.min(minY(), abs('tree').y);
    const wanted = me.y + dy;
    me.x = Math.min(385, Math.max(15, me.x + dx));
    me.y = Math.min(inLab ? LAB_TOP + Z - 22 : inFarm ? FARM_TOP + 668 : s.biome === DARK ? DARK_TOP + Z - 24 : GROUND - 6, Math.max(top, wanted));
    if (wanted < top - .5 && s.biome !== DARK && !inFarm) {
      const next = D.biomes.find((b) => b.level > s.level);
      if (raid && !blocked) toast('여기까지만 갈 수 있어요');
      else if (next && !blocked) toast(`${next.name} 지형은 레벨 ${next.level}에 열려요`);
      blocked = true;
    } else if (dy > 0) blocked = false;
    pose(els.me, me.x, me.y, dx, dy);
    const z = zoneAt(me.y);
    if (z === here) return;
    here = z;
    if (isLocked(z)) { setShaking(false); banner(`🔒 ${D.biomes[z].name} 지형`); } else if (z !== s.biome) enterZone(z);
  }
  let blocked = false;

  function movePet(dt) {
    if (!s.boxSpawned) return;
    const dx = me.x - pet.x, dy = me.y - 2 - pet.y, k = Math.hypot(dx, dy) > 40 ? Math.min(1, dt * 5.5) : 0;
    pet.x += dx * k; pet.y += dy * k;
    pose(els.pet, pet.x, pet.y, dx * k, dy * k);
  }
  function moveGuests(dt) {
    const y = abs('guest', 'at').y, step = 170 * dt;
    rows.forEach((row, z) => row.forEach((g, i) => {
      const d = spots.guest.at[0] - i * GAP - g.x, dx = Math.abs(d) <= step ? d : Math.sign(d) * step;
      g.x += dx;
      show(g.el, !!zones[z].show); // 화면 밖 지형의 손님은 안 그린다
      flag(g.el, 'front', i === 0 && z === s.biome); // 다른 지형의 맨 앞 손님은 말풍선 대신 작은 그림
      if (!g.placed || dx || g.moved) pose(g.el, g.x, abs('guest', 'at', z).y, dx, 0);
      g.placed = true; g.moved = !!dx;
    }));
    show(els.order, !!guestReady());
    put(els.order, spots.guest.at[0], y - 118, 9000);
  }
  function tickShake(dt) {
    if (!shaking) return;
    shakeT += dt; bitT -= dt;
    const time = D.axes[s.axe].time;
    if (bitT <= 0) { // 흔들릴 때 떨어지는 나뭇잎
      bitT = .13;
      const x = 110 + Math.random() * 180, y = zoneTop(s.biome) + 90 + Math.random() * 110, dx = Math.random() * 60 - 30, color = D.lands[s.biome].leaf;
      Stage.add({ x, y, z: 9998, life: 1, draw(g, t) { g.globalAlpha = 1 - t; g.translate(dx * t, 150 * t); g.rotate(7 * t); g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, 4.5, 3, 0, 0, 7); g.fill(); } });
    }
    if (shakeT >= time) { shakeT = 0; finishShake(); }
    $('action').firstElementChild.style.width = Math.min(100, shakeT / time * 100) + '%';
  }
  function coinSprite(c) {
    const art = Stage.picture(Art.wingCoin(), 60, 38);
    return Stage.add({ kind: 'wcoin', x: c.x, y: c.y, z: c.y + 40, draw(g, age) {
      const k = Math.min(1, age / .7) - 1, up = 1 + 2.2 * k ** 3 + 1.2 * k * k; // 살짝 튀면서 떨어진다
      Stage.shadow(0, 8, 14, 3.5, .2);
      if (k < 0) { g.globalAlpha = 1 + k; g.translate(0, -120 * (1 - up)); Stage.turn(0, -11, 0, .4 + .6 * up); }
      Stage.stamp(art, -30, -30 - 6 * wave(age, 1.3));
    } });
  }
  function tickCoins(dt) {
    coinT -= dt;
    if (coinT <= 0) {
      coinT = D.coin.every;
      if (coins.filter((c) => zoneAt(c.y) === s.biome).length < D.coin.max) {
        const c = { x: dropX(40, 360), y: zoneTop(s.biome) + 335 + Math.random() * 60, age: 0 };
        c.sprite = coinSprite(c); coins.push(c);
      }
    }
    for (const c of [...coins]) {
      c.age += dt;
      if (c.age > .5 && touched(c, 32, 34)) {
        coins.splice(coins.indexOf(c), 1); Stage.remove(c.sprite);
        L.pickCoin(s); pop('+1', c.x, c.y - 40, '#ffd84a'); beep(990, 1320); bump('.pill.coin'); refresh();
      }
    }
  }
  /* 특성: 맞을 캐릭터(15%)가 있으면 거기에, 없으면 빈 곳에 떨어진다. 해골과 꽃게는 돌아다니다가 맞을 캐릭터에게 간다. */
  const fallT = Object.fromEntries(TRAITS.map((k, i) => [k, 1 + i * .4]));
  let streakT = 0;
  function tickEvents(dt) {
    const text = live.map(clockText).join();
    if (text !== clock) { clock = text; renderEvents(); }
    const ended = live.filter((id) => !L.eventOn(s, id));
    if (ended.length) {
      live = live.filter((id) => !ended.includes(id));
      ended.filter((id) => id !== 'log').forEach((id) => toast(id === 'raid' ? '시간 끝! 신화 캐릭터를 못 데려왔어요' : `${D.events[id].name}${D.events[id].mini ? '가' : ' 특성이'} 끝났어요`));
      if (ended.includes('raid')) endRaid();
      if (ended.includes('fish')) closeFishing();
      refresh();
    }
    if (fishing || log?.race) return;
    if (live.includes('raid')) { if (!raid) beginRaid(); tickRaid(dt); }
    for (const kind of TRAITS) if (D.events[kind].fall && live.includes(kind) && (fallT[kind] -= dt) <= 0) { fallT[kind] = D.events[kind].fall; dropMeteor(kind); }
    tickWalkers(dt);
    if (live.includes('rainbow') && (streakT -= dt) <= 0) {
      streakT = lite ? .9 : .28;
      const w = 34 + Math.random() * 50, art = Stage.picture(Art.event('rainbow'), 72, 72);
      Stage.add({ screen: true, x: (Math.random() * 1.1 - .25) * 400, y: (Math.random() * .6 - .25) * viewH, z: 9999, life: 1.1, draw(g, t) {
        t /= 1.1; g.globalAlpha = Math.min(1, t * 4, (1 - t) * 4); Stage.stamp(art, -80 + 310 * t, -80 + 310 * t, w);
      } });
    }
  }
  const aimable = () => s.ground.filter((g) => zoneAt(g.y) === s.biome && performance.now() - (items.get(g)?.born ?? Infinity) > 700);
  function targetsOf(kind) {
    const list = aimable(), fresh = list.some((g) => g.id !== 'block' && g[kind] === undefined), hit = L.aim(list, kind);
    if (fresh) save(); // 새로고침해서 다시 굴리지 못하게
    return hit;
  }
  function emptySpot() { // 캐릭터와 가장 먼 곳
    let best = null, far = -1;
    for (let i = 0; i < 24; i++) {
      const p = { x: 30 + Math.random() * 340, y: zoneTop(s.biome) + 325 + Math.random() * 300 }, d = Math.min(...s.ground.map((g) => Math.hypot(g.x - p.x, g.y - p.y)), 999);
      if (d > far) { far = d; best = p; }
      if (d > 85) break;
    }
    return best;
  }
  function attach(item, kind) {
    if (!L.strike(s, item, kind)) return;
    pop(`${D.events[kind].name} x2!`, item.x, item.y - 50, D.events[kind].color); beep(520, 780, 1040); syncGround(); save();
  }
  const SPARK = ['#ff4d6a', '#ffd84a', '#4fe0ff', '#b57bff', '#6dff8a', '#ff9d3a'];
  function burst(x, y) {
    const n = lite ? 7 : 14, far = Array.from({ length: n }, () => 40 + Math.random() * 34);
    Stage.add({ x, y: y - 24, z: 9998, life: .7, draw(g, t) {
      t /= .7;
      const out = Math.min(1, t / .6), late = Math.max(0, (t - .6) / .4);
      far.forEach((q, i) => {
        const a = i / n * 6.283, px = Math.cos(a) * q * out, py = Math.sin(a) * q * out + 30 * late, size = 4 * (1 - .7 * late);
        g.globalAlpha = (1 - late) * .35; g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, size * 2, 0, 7); g.fill();
        g.globalAlpha = 1 - late; g.fillStyle = SPARK[i % 6]; g.beginPath(); g.arc(px, py, size, 0, 7); g.fill();
      });
    } });
  }
  // 떨어진 자리에 퍼지는 동그란 충격. [테두리, 안쪽 색]
  const RING = { meteor: ['#ff9dfb', '#f04bf2'], rainbow: ['#ffe14a', '#7fdcff'], newyear: ['#ffd84a', '#ff4d6a'], rip: ['#d9ccff', '#8f6bff'], dust: ['#e8d3b0', '#b9986a'] };
  function crater(kind, x, y, time = .6) {
    const [edge, color] = RING[kind];
    Stage.add({ kind: 'crater ' + kind, x, y, life: time, draw(g, t) {
      t /= time; const q = .2 + 1.3 * t, fire = g.createRadialGradient(0, 0, 0, 0, 0, 55);
      fire.addColorStop(0, '#fff'); fire.addColorStop(.35, color); fire.addColorStop(.7, color + '00');
      g.globalAlpha = 1 - t; g.scale(q, q * .42);
      g.fillStyle = fire; g.beginPath(); g.arc(0, 0, 55, 0, 7); g.fill();
      g.strokeStyle = edge; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 51, 0, 7); g.stroke();
    } });
  }
  // 돌아다니는 해골(팔다리를 흔드는 다섯 자세)과 꽃게, 날아다니는 벌
  function walkerSprite(w) {
    if (w.kind === 'honey') return beeSprite(w);
    const bone = w.kind === 'extinct', art = Art.event(w.kind);
    const poses = bone ? [-1, -.5, 0, .5, 1].map((k) => Stage.picture(Art.posed(art, k), 62, 80, [[6, '#4dffc0']])) : [Stage.picture(art, 50, 50)];
    return Stage.add({ kind: 'walker ' + w.kind, x: -99, y: -99, draw(g, age) {
      const step = wave(age, bone ? .3 : .16), hit = (performance.now() - (w.hit || -1e4)) / 380;
      if (!bone) Stage.shadow(0, -2, 18, 4, .27);
      if (hit < 1) Stage.turn(0, bone ? -38 : -23, -.21 * Math.sin(hit * Math.PI), 1 + .5 * Math.sin(hit * Math.PI));
      g.translate(0, -2 * step); Stage.turn(0, bone ? -38 : -23, .087 * (step * 2 - 1), 1);
      Stage.stamp(poses[Math.min(poses.length - 1, Math.round(step * (poses.length - 1)))], bone ? -31 : -25, bone ? -78 : -48);
    } });
  }
  function beeSprite(w) {
    const wings = [1, .35].map((k) => Stage.picture(Art.event('bee', k), 44, 44, [[4, '#ffcf26']])); let side = 1, last = 0;
    return Stage.add({ kind: 'walker honey', x: -99, y: -99, draw(g, age) {
      const hit = (performance.now() - (w.hit || -1e4)) / 420, dive = hit < 1 ? Math.sin(hit * Math.PI) : 0;
      if (Math.abs(this.x - last) > .2) side = this.x < last ? -1 : 1; last = this.x;
      Stage.shadow(0, -2, 11, 3, .24);
      g.translate(Math.sin(age * 2.3) * 5, -30 + Math.sin(age * 5.2) * 6 + dive * 16); g.scale(side, 1); Stage.turn(0, -22, Math.sin(age * 3.1) * .12 + dive * .5, 1 + .3 * dive);
      Stage.stamp(wings[Math.floor(age * 22) % 2], -22, -44);
    } });
  }
  const walkers = [];
  function tickWalkers(dt) {
    for (const kind of TRAITS.filter((k) => D.events[k].walk)) {
      const mine = walkers.filter((w) => w.kind === kind), want = live.includes(kind) ? D.events[kind].walk : 0;
      mine.slice(want).forEach((w) => { Stage.remove(w.sprite); walkers.splice(walkers.indexOf(w), 1); });
      for (let i = mine.length; i < want; i++) {
        const w = { kind, zone: -1, item: null, look: 1 + i * .7 };
        w.sprite = walkerSprite(w); walkers.push(w);
      }
    }
    for (const w of walkers) {
      const top = zoneTop(s.biome), wander = () => { w.tx = 25 + Math.random() * 350; w.ty = top + 335 + Math.random() * 200; };
      if (w.zone !== s.biome) { // 옆 지형이면 뛰어서 따라오고, 멀면 옆에서 새로 나온다
        w.item = null; w.run = Math.abs(w.zone - s.biome) === 1 && w.zone >= 0 && w.zone !== DARK && s.biome !== DARK; w.zone = s.biome;
        if (!w.run) { w.x = Math.random() < .5 ? -30 : 430; w.y = top + 350 + Math.random() * 150; }
        wander();
      }
      if (w.run && w.y > top + 325 && w.y < top + 560) w.run = false;
      if (w.item && !s.ground.includes(w.item)) w.item = null;
      w.look -= dt;
      if (!w.item && !w.run && w.look <= 0) { w.look = .8; w.item = targetsOf(w.kind).find((g) => !walkers.some((o) => o.item === g && o.kind === w.kind)) || null; }
      if (w.item) { w.tx = w.item.x; w.ty = w.item.y + 2; }
      const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy), step = (w.run ? 330 : w.item ? 135 : 70) * dt;
      if (d <= Math.max(step, w.item ? 14 : 4)) {
        if (w.item) { attach(w.item, w.kind); w.item = null; w.look = 1.2; w.hit = performance.now(); }
        wander();
      } else { w.x += dx / d * step; w.y += dy / d * step; }
      Object.assign(w.sprite, { x: w.x, y: w.y, z: w.y + 321 });
    }
  }
  // 검이 돌면서 날아와 꽂힌다. 잠깐 떨다가 사라진다
  function dropBlade(item, at) {
    const art = Stage.picture(Art.event('blade'), 42, 70, [[6, '#9a7bff']]), side = Math.random() < .5 ? -1 : 1;
    Stage.add({ kind: 'meteorFall rip', x: at.x, y: at.y, z: 9997, life: .6, draw(g, t) {
      const far = 1 - (t / .6) ** 1.8; g.translate(side * 170 * far, -430 * far); Stage.turn(0, -32, side * far * 12.566, 1); Stage.stamp(art, -21, -66);
    }, end() {
      crater('rip', at.x, at.y); $('view').animate([{ translate: '0 0' }, { translate: '0 4px' }, { translate: '0 0' }], 140); beep(1500, 240);
      if (item) attach(item, 'rip');
      Stage.add({ x: at.x, y: at.y, z: at.y + 321, life: .9, draw(g, t) {
        g.globalAlpha = Math.min(1, (.9 - t) * 4); Stage.turn(0, 0, Math.sin(t * 50) * .14 * Math.exp(-t * 6), 1); Stage.stamp(art, -21, -66);
      } });
    } });
  }
  function dropMeteor(kind) {
    const targets = targetsOf(kind), item = targets[Math.floor(Math.random() * targets.length)], at = item || emptySpot();
    if (kind === 'rip') return dropBlade(item, at);
    const year = kind === 'newyear', [x, y, w] = year ? [-31, -56, 62] : kind === 'rainbow' ? [-53, -54, 74] : [-40, -66, 74], side = year ? Math.random() * 120 - 60 : -210;
    const art = Stage.picture(Art.event(kind), w, w, [[9, year || kind === 'rainbow' ? '#fff' : '#f04bf2']], year ? Math.floor(Math.random() * 6) * 60 : 0);
    Stage.add({ kind: 'meteorFall ' + kind, x: at.x, y: at.y, z: 9997, life: .65, draw(g, t) {
      const far = 1 - (t / .65) ** 2.2;
      g.translate(side * far, (year ? -460 : -420) * far); Stage.turn(x + w / 2, y + w / 2, year ? 7 * far : 0, year ? 1 - .5 * far : 1 + .5 * far);
      Stage.stamp(art, x, y);
    }, end() {
      crater(kind, at.x, at.y);
      if (year) burst(at.x, at.y); else $('view').animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 -3px' }, { translate: '0 0' }], 200);
      beep(...(year ? [900, 300] : [110, 70]));
      if (item) attach(item, kind);
    } });
  }
  /* 타이탄 포지 스냅: 화면이 대장장이를 따라 내려오고, 내려치면 해골이 뜨면서 특성이 켜진다. 끝나면 농부에게 돌아온다 */
  const PAN = 1.4, HIT = PAN + D.snap.walk + .7, STEP = .6;
  let snap = null; // { on, t, from: 처음 화면 위치, y: 대장장이, stage }
  const canSnap = () => !raid && !live.includes('raid') && (!cutting || asking) && !welcome && !Cloud.busy() && $('kicked').hidden;
  function clampCam(y) {
    if (s.biome !== DARK && !inFarm) return Math.max(0, Math.min(WORLD - viewH, y));
    const o = inFarm ? FARM_TOP : inLab ? LAB_TOP : DARK_TOP, a = o - SKY, b = o + Z + (inFarm ? FARM_DEEP : DEEP) - viewH;
    return b < a ? (a + b) / 2 : Math.max(a, Math.min(b, y));
  }
  const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  function startSnap(on) {
    endFight(); endSnap(); closeFishing(); if (panel) close(); endFusing?.(); reveals = []; nextReveal();
    setShaking(false); stopMoving(); endRide(); if (s.biome === DARK || inFarm) toGreen(); // 대장장이는 초록 지형으로 온다
    snap = { on, t: 0, from: cam, y: zoneTop(1) + 335, stage: 0, step: 0, el: make('thing smith walk', Art.smith()) };
    move(snap.el, 200, snap.y, snap.y + 330); banner('대장장이가 온다!'); beep(110, 90, 70);
  }
  function grantSnap(on) { // 스냅과 같이 켜진 특성들. 돌려주는 값: 켜진 id들
    const ids = eventIds.filter((id) => served[id]?.on === on && L.joinEvent(s, id, served[id].end));
    live = eventIds.filter((id) => L.eventOn(s, id));
    return ids;
  }
  function endSnap() {
    if (!snap) return;
    snap.el.remove(); snap = null; $('snap').hidden = true; $('snap').innerHTML = '';
  }
  function quake(n) { $('view').animate([{ translate: '0 0' }, { translate: `0 ${n}px` }, { translate: `0 ${-n * .6}px` }, { translate: '0 0' }], 240); }
  function tickSnap(dt) {
    const f = snap; f.t += dt;
    if (f.stage === 0) {
      const walked = Math.min(D.snap.walk, Math.max(0, f.t - PAN)), n = Math.floor(walked / STEP);
      f.y = zoneTop(1) + 335 + (zoneTop(0) + 420 - zoneTop(1) - 335) * walked / D.snap.walk;
      if (n > f.step) {
        f.step = n; quake(7); beep(70, 50);
        crater('dust', 200 + (n % 2 ? -24 : 24), f.y, .5);
      }
      if (walked >= D.snap.walk) { f.stage = 1; f.el.classList.remove('walk'); f.el.classList.add('hit'); }
    }
    move(f.el, 200, f.y, f.y + 330); // 나무에 가려지지 않게
    if (f.stage === 1 && f.t >= HIT) {
      f.stage = 2; quake(16); beep(60, 90, 45, 520, 780, 1040);
      const ids = grantSnap(f.on);
      $('snap').innerHTML = `<i></i><div class="skull">${Art.event('snap')}</div><h2>TITAN FORGE<br>SNAP!</h2><div class="got">${ids.map((id, i) => `<span style="animation-delay:${1.3 + i * .15}s">${Art.event(id)}${D.events[id].name}</span>`).join('')}</div>`;
      $('snap').hidden = false; refresh();
    }
    if (f.stage === 2 && f.t >= HIT + D.snap.show) {
      f.stage = 3; f.from = cam; $('snap').hidden = true; $('snap').innerHTML = '';
      f.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' });
    }
    if (f.stage === 3 && f.t >= HIT + D.snap.show + 1.1) endSnap();
  }
  const LAB_SPOTS = ['ladder', ...BEASTS.map((b, i) => 'cage' + i)];
  const FARM_SPOTS = Object.keys(spots).filter((k) => spots[k].farm);
  function updateAction() {
    let best = null, dist = REACH;
    for (const name of inFarm ? FARM_SPOTS : inLab ? LAB_SPOTS : ['tree', 'machine', 'sign', 'board', 'fish', 'portal', 'hole', 'farm']) {
      if (s.biome && ['board', 'machine', 'fish'].includes(name) || name === 'fish' && !live.includes('fish') || name === 'portal' && !canRide() || name === 'hole' && !canFall() || name === 'farm' && !canFarm()) continue;
      const d = reach(name);
      if (d < dist) { dist = d; best = name; }
    }
    near = best;
    const text = isLocked(here) ? '🔒 잠긴 지형' : labels[best || (inFarm ? 'seeds' : inLab ? 'cage0' : 'tree')];
    $('action').classList.toggle('far', !best || isLocked(here));
    if ($('action').lastElementChild.textContent !== text) $('action').lastElementChild.textContent = text;
  }

  /* ---------- 서버 전체 메세지 ---------- */
  let messageT;
  function showMessage(text) {
    const box = $('message');
    clearTimeout(messageT);
    box.hidden = true; box.classList.remove('out'); void box.offsetWidth;
    box.innerHTML = `${Art.hammer()}<b></b>`; box.lastElementChild.textContent = ': ' + text; // 글자는 그대로만 넣는다
    box.hidden = false; beep(700, 520, 880);
    messageT = setTimeout(() => { box.classList.add('out'); messageT = setTimeout(() => { box.hidden = true; }, 400); }, 6000);
  }

  /* ---------- 퓨즈 연출 ---------- */
  let endFusing = null;
  function fusingShow(ids, done) {
    const box = $('fusing');
    box.innerHTML = `<span class="ring"></span><span class="ring" style="animation-delay:.35s"></span><div class="mach">${Art.machine()}</div>${ids.map((id, i) =>
      `<span class="pic" style="--x:${[-120, 120, -120, 120][i]}px;--y:${[-190, -190, 170, 170][i]}px;animation-delay:${i * .22}s">${Art.char(id)}</span>`).join('')}<div class="flash"></div><button class="skip">스킵 ⏭</button>`;
    box.hidden = false; beep(220, 262, 294, 330, 392, 440, 523);
    const timer = setTimeout(() => endFusing?.(), 2600);
    endFusing = () => { clearTimeout(timer); endFusing = null; box.hidden = true; box.innerHTML = ''; done(); };
    box.querySelector('.skip').addEventListener('click', () => endFusing?.());
  }

  /* ---------- 낚시: 꾹 눌러 힘을 모으고 놓으면 던진다. 찌가 움직이면 터치 ---------- */
  const HAND = [228, 650], ROD = 190, mix = (a, b, k) => a + (b - a) * k;
  const rodTip = (a) => [HAND[0] + ROD * Math.sin(a * Math.PI / 180), HAND[1] - ROD * Math.cos(a * Math.PI / 180)];
  function openFishing() {
    if (!L.eventOn(s, 'fish')) { toast('지금은 낚시터가 닫혀 있어요'); beep(180); return; }
    if (fishing) return;
    if (live.includes('raid')) { toast('성난 농부 미니게임이 끝난 뒤에 들어갈 수 있어요'); return; }
    if (panel) close();
    setShaking(false); stopMoving();
    $('fish').innerHTML = Art.pond() + `<svg viewBox="0 0 400 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <g class="hunter" opacity="0"><path d="M-26 0q16-13 36 0l13-9v18l-13-9q-21 13-36 0z" fill="#071d47" opacity=".6"/></g><g class="splash" fill="none" stroke="#fff" stroke-width="3" opacity="0"><ellipse rx="16" ry="7"/><ellipse rx="30" ry="12"/></g>
        <path class="string" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/>
        <g class="float"><circle r="10" fill="#fff" stroke="#10131c" stroke-width="2.5"/><path d="M-10 0a10 10 0 0 1 20 0z" fill="#ff4d4d" stroke="#10131c" stroke-width="2.5"/><path d="M0-10v-9" stroke="#10131c" stroke-width="3"/></g>
        ${Art.farmer(s.skin, true).replace('<svg ', '<svg x="150" y="540" width="100" height="158" ')}
        <g class="rod" stroke-linecap="round"><path d="M0 14V-190" stroke="#21182b" stroke-width="8"/><path d="M0-30V-190" stroke="#e8b04a" stroke-width="4"/><path d="M0 14V-32" stroke="#8f3326" stroke-width="6"/><circle cx="6" cy="-34" r="7" fill="#cfd9e0" stroke="#21182b" stroke-width="2.5"/></g></svg>
      <div class="top"><b>🎣 낚시터 <span></span></b><button class="leave">나가기</button></div>
      <div class="rates">${D.fishing.odds.map(([r, p]) => `<i style="--c:${D.rarities[r].color}">${D.rarities[r].name}<small>${p}%</small></i>`).join('')}</div>
      <div class="tip"></div><div class="force" hidden><i></i></div>`;
    $('fish').hidden = false;
    $('fish').querySelector('.leave').addEventListener('click', closeFishing);
    fishing = { phase: '', t: 0, power: 0, a: 18, from: 18, x: 0, y: 0 };
    phase('idle', '꾹 눌렀다 놓으면 던져요!');
  }
  function closeFishing() {
    if (!fishing) return;
    fishing = null; $('fish').hidden = true; $('fish').innerHTML = '';
  }
  function phase(name, tip = '') {
    const f = fishing;
    f.phase = name; f.t = 0; f.from = f.a; f.start = [f.x, f.y];
    const el = $('fish').querySelector('.tip');
    el.textContent = tip; el.classList.toggle('hit', name === 'bite');
    $('fish').querySelector('.force').hidden = name !== 'charge';
    if (name !== 'show') $('fish').querySelector('.got')?.remove();
  }
  function pressFish() {
    const f = fishing;
    if (!f || !$('reveal').hidden) return;
    if (f.phase === 'show' && f.t > .3) phase('idle');
    if (f.phase === 'idle') phase('charge', '놓으면 던져요!');
    else if (f.phase === 'bite') {
      f.got = L.fish(s);
      if (f.got) { phase('pull'); splash(); beep(520, 700, 880); refresh(); save(); }
    }
  }
  function releaseFish() {
    const f = fishing;
    if (f?.phase !== 'charge') return;
    f.power = Math.min(1, f.t / .9);
    f.tx = 200 + (Math.random() - .5) * (170 - f.power * 60); f.ty = 500 - f.power * 235;
    phase('fly'); beep(300, 460, 640);
  }
  function splash() {
    const el = $('fish').querySelector('.splash'), at = `translate(${fishing.x}px, ${fishing.y}px)`;
    el.animate([{ transform: at + ' scale(.3)', opacity: 1 }, { transform: at + ' scale(1.9)', opacity: 0 }], 650);
  }
  function tickFish(dt) {
    const f = fishing, box = $('fish'), q = (x) => box.querySelector(x);
    f.t += dt;
    const hunter = q('.hunter'); let near = 0, dip = 0, sag = 8, scale = 1;
    if (f.phase === 'idle' || f.phase === 'show') f.a = mix(f.from, 18, Math.min(1, f.t * 4));
    if (f.phase === 'charge') { const k = Math.min(1, f.t / .9); f.a = mix(f.from, 84, k) + (k === 1 ? Math.sin(f.t * 40) * 1.2 : 0); q('.force i').style.width = k * 100 + '%'; }
    if (f.phase === 'fly') { // 뒤로 젖힌 낚싯대를 앞으로 휘두르고 찌가 포물선으로 날아간다
      f.a = f.t < .16 ? mix(f.from, -26, (f.t / .16) ** 2) : mix(-26, 6, Math.min(1, (f.t - .16) / .35));
      const k = Math.min(1, Math.max(0, f.t - .1) / .62), tip = rodTip(f.a);
      f.x = mix(tip[0], f.tx, k); f.y = mix(tip[1] + 18, f.ty, k) - Math.sin(k * Math.PI) * (70 + f.power * 90); sag = 8 - 60 * Math.sin(k * Math.PI); scale = 1 - .35 * k * f.power;
      if (k === 1) { const [slow, quick] = [D.fishing.bite[1], D.fishing.bite[0]]; f.need = mix(slow, quick, f.power) + Math.random() * .8; f.side = Math.random() < .5 ? -1 : 1; phase('wait', '기다리는 중...'); splash(); beep(200, 150); }
    }
    if (f.phase === 'wait') {
      near = Math.min(1, f.t / f.need); dip = Math.sin(f.t * 4) * 2.5 + (near > .6 && Math.sin(f.t * 17) > .8 ? 4 : 0); sag = 26; scale = 1 - .35 * f.power;
      if (near === 1) { phase('bite', '❗ 지금 터치!'); beep(1200, 1500); splash(); }
    }
    if (f.phase === 'bite') {
      near = 1; dip = 10 + Math.sin(f.t * 45) * 4; sag = 2; f.a = 14 + Math.sin(f.t * 40) * 3; scale = 1 - .35 * f.power;
      if (f.t > D.fishing.hook) { phase('miss', '앗, 놓쳤어요!'); beep(260, 180); }
    }
    if (f.phase === 'pull' || f.phase === 'miss') {
      const k = Math.min(1, f.t / .6), tip = rodTip(f.a); f.a = mix(f.from, 40, Math.sin(k * Math.PI)) + (18 - f.from) * k;
      f.x = mix(f.start[0], tip[0], k); f.y = mix(f.start[1], tip[1] + 40, k) - Math.sin(k * Math.PI) * 130;
      if (f.phase === 'pull') { const c = D.chars[f.got.id];
        if (k === 1) {
          phase('show', '');
          if (c.rarity >= 3) reveal([f.got], '낚았다!');
          else { box.insertAdjacentHTML('beforeend', `<div class="got" style="--c:${rar(c.id).color}"><span class="pic">${Art.char(c.id)}</span>${f.got.isNew ? 'NEW ' : ''}${c.name}<small>${rar(c.id).name}</small></div>`); beep(...NOTES[c.rarity]); }
        }
      } else if (f.t > 1) phase('idle', '꾹 눌렀다 놓으면 던져요!');
    }
    if (f.phase === 'show' && f.t > 1.7) phase('idle', '꾹 눌렀다 놓으면 던져요!');
    const [tx, ty] = rodTip(f.a);
    if (['idle', 'charge', 'show'].includes(f.phase)) { f.x = tx + Math.sin(performance.now() / 300) * 4; f.y = ty + 44; }
    q('.rod').setAttribute('transform', `translate(${HAND}) rotate(${f.a})`);
    q('.float').setAttribute('transform', `translate(${f.x} ${f.y + dip}) scale(${scale})`);
    q('.string').setAttribute('d', `M${tx} ${ty}Q${(tx + f.x) / 2} ${(ty + f.y) / 2 + sag} ${f.x} ${f.y + dip - 18 * scale}`);
    hunter.setAttribute('opacity', near ? Math.min(1, near * 2) : 0);
    if (near) hunter.setAttribute('transform', `translate(${f.x + f.side * mix(190, 20, near)} ${f.y + 26 + Math.sin(f.t * 5) * 6 * (1 - near)}) scale(${-f.side} 1)`);
    const left = clockText('fish'), clockEl = q('.top span');
    if (clockEl.textContent !== left) clockEl.textContent = left;
  }
  // 관리자가 미니게임을 켰을 때: 3D 컷신이 끝나면 바로 시작한다
  async function startMini(id) {
    const skipCut = welcome;
    if (id === 'log') openLog(served.log.on, Date.now());
    endFight();
    if (snap) { if (snap.stage < 2) grantSnap(snap.on); endSnap(); }
    closeFishing(); endRaid(); if (!welcome) close(); setShaking(false); stopMoving();
    if (cutting || skipCut) return; // 첫 로그인 창을 보고 있었거나, 다른 컷신이 나오는 중이면 컷신 없이 참여한다
    cutting = true; if (id === 'log') log.film = true;
    try { await Cutscene.play(id, $('cut'), beep); } catch (err) { console.warn('3D 컷신을 건너뜀:', err.message); }
    cutting = false; if (log) log.film = false;
    if (!live.includes(id) || id === 'log') return; // 통나무 대회는 켜진 시각에 맞춰 tickLog가 이어 간다
    L.setEvent(s, id, true); // 컷신 시간은 빼고 처음부터 센다
    if (id === 'fish') openFishing(); // 성난 농부는 tickEvents가 시작한다
    save();
  }

  /* ---------- 통나무 대회: 신청 → 숲에서 30초 → 결과 ---------- */
  // on: 켜진 번호(사람 수와 기록이 여기서 정해진다), base: 이 기기에서 켜진 시각, cuts: 내가 벤 나무(대회를 끝까지 한 사람만)
  let log = null;
  function openLog(on, base) { closeLog(); log = { on, base, plan: L.logPlan(on), joined: false, cuts: null, film: false, race: null, show: null, text: '' }; }
  function closeRace() { if (!log?.race) return; log.race = null; $('logs').hidden = true; $('logs').innerHTML = ''; }
  function closeLog() {
    if (!log) return;
    const { film } = log; closeRace(); log = null; $('logs').hidden = $('signup').hidden = true; $('logs').innerHTML = '';
    if (film) $('cut').querySelector('.skip')?.click();
  }
  function quitLog() { log.joined = false; closeRace(); refresh(); } // 그만두면 결과만 본다
  function tickLog() {
    const t = (Date.now() - log.base) / 1000, { plan } = log, before = t < plan.full;
    if (t >= plan.end || t < -5) { closeLog(); L.setEvent(s, 'log', false); live = live.filter((id) => id !== 'log'); renderEvents(); return; }
    const sign = t < plan.race && !snap;
    if ($('signup').hidden === sign) $('signup').hidden = !sign;
    if (sign) {
      const text = `참가한 사람: ${L.logCount(plan, t, log.joined)}/${D.log.seats}`, b = $('signup').querySelector('button'), word = log.joined ? '신청 완료!' : before ? '신청!' : '마감!';
      if (text !== log.text) { $('signup').firstElementChild.textContent = log.text = text; if (log.joined && t > D.log.film) beep(520); }
      if (b.textContent !== word) { b.textContent = word; b.disabled = log.joined || !before; }
    }
    if (snap && log.joined) quitLog(); // 대장장이가 오면 그쪽이 먼저다
    if (log.joined && !log.race && t >= plan.race && t < plan.done) {
      endFight(); dropDeal('거래가 취소됐어요'); closeFishing(); if (panel) close(); setShaking(false); stopMoving();
      log.race = Logs.race($('logs'), { skin: s.skin, plan, beep, leave: quitLog }); beep(520, 660, 780, 1040);
    }
    if (log.race) { log.race.tick(t); if (t >= plan.show) { log.cuts = log.race.score(); closeRace(); } }
    if (t >= plan.show && !log.race && !snap) { log.show = log.show || Logs.show($('logs'), { plan, mine: log.cuts, beep }); $('logs').hidden = false; log.show.tick(t); }
    else if (log.show) $('logs').hidden = true;
  }

  // 검사 컷신과 왕관 컷신(SHOWS): 끝나면(건너뛰어도) gives 특성이 같이 켜진다. 같이 켜지는 방식은 스냅과 같다
  const SHOWS = ['duel', 'crown', 'dark', 'lab'];
  let dueling = ''; // 지금 나오는 컷신
  async function startDuel(id, on) {
    endFight();
    closeFishing(); if (panel) close(); endFusing?.(); reveals = []; nextReveal(); setShaking(false); stopMoving();
    cutting = true; dueling = id;
    try { await Cutscene.play(id, $('cut'), beep); } catch (err) { console.warn('3D 컷신을 건너뜀:', err.message); }
    cutting = false; dueling = '';
    for (const k in doors) if (served[k]?.on === on) doors[k].skipped = on; // 다 봤거나 건너뛴 사람에게는 포탈이나 구멍이 바로 열린다
    endDuel(on);
  }
  function endDuel(on) { if (grantSnap(on).length) { banner('꿀 & RIP 특성!'); beep(520, 660, 780, 1040); } save(); }

  /* ---------- 암흑 포탈과 연구소 구멍: 관리자가 컷신을 한 번 보여 주면 그 뒤로 계속 열려 있다 ---------- */
  // 서버의 portal, hole은 처음 튼 컷신과 on이 같다. 서버에 연결되기 전에는 이 기기가 기억하는 대로 보여 준다
  let known = false, rideT = 0;
  const doors = { portal: { skipped: 0, opened: Save.seen('portal'), text: '암흑 포탈이 열렸다!' }, hole: { skipped: 0, opened: Save.seen('hole'), text: '암흑 세계에 구멍이 생겼다!' } };
  const doorOpen = (id) => {
    const d = doors[id], p = served[id];
    if (!known) return d.opened;
    const film = SHOWS.find((k) => served[k]?.on === p?.on) || 'lab';
    return !!p?.end && (d.skipped === p.on || Date.now() >= p.on + D[film].wait * 1000);
  };
  const portalOpen = () => s.biome === DARK || doorOpen('portal');
  const canFall = () => !raid && s.biome === DARK && !inLab && doorOpen('hole');
  const canRide = () => !raid && !inLab && (s.biome === DARK || (!s.biome && portalOpen()));
  let wasOpen = doors.portal.opened;
  function tickPortal() {
    const open = portalOpen();
    show(els.portal0, open && !!zones[0].show); show(els.hole, !!zones[DARK].show && doorOpen('hole'));
    if (open !== wasOpen) { wasOpen = open; refresh(); }
    for (const id in doors) { const d = doors[id]; if (!d.opened && !welcome && !Cloud.busy() && doorOpen(id)) { d.opened = true; Save.see(id); banner(d.text); beep(110, 165, 220, 330, 440); } }
    const p = spots.portal.stand;
    if (!rideT && canRide() && touched({ x: p[0], y: zoneTop(s.biome) + p[1] }, 22, 20)) ride();
    if (!rideT && canFall() && touched(abs('hole'), 26, 14)) ride('hole');
  }
  function land(i, x, y) { // 지형 i의 (x, y)로 바로 옮긴다
    if (s.biome !== i) L.travel(s, i);
    here = i; inLab = inFarm = false; setShaking(false); syncGuests();
    me.x = x; me.y = zoneTop(i) + y; pet.x = me.x - 34; pet.y = me.y; cam = clampCam(me.y - viewH * .5);
    renderAir();
  }
  function enterLab() {
    land(DARK, 200, 400); inLab = true;
    me.y = LAB_TOP + 430; pet.y = me.y; cam = clampCam(me.y - viewH * .5); renderLab();
  }
  function enterFarm() {
    land(ROT, 200, 400); inFarm = true; stockSlot = 0;
    me.y = FARM_TOP + 660; pet.y = me.y; cam = clampCam(me.y - viewH * .5); renderAir(); renderFarm();
  }
  // way: 포탈, 연구소로 떨어지는 구멍(hole), 올라가는 사다리(ladder), 농장 텔레포트(farm), 농장에서 나오기(home)
  function ride(way = 'portal') {
    if (rideT || snap || fishing || brawl || log?.race || !canSnap() || !(way === 'ladder' ? inLab : way === 'hole' ? canFall() : way === 'farm' ? canFarm() : way === 'home' ? inFarm : canRide())) return;
    const box = $('rift'), home = s.biome === DARK, fall = way === 'hole', beam = way === 'farm' || way === 'home';
    if (panel) close(); setShaking(false); stopMoving();
    box.innerHTML = way === 'portal' ? Art.swirl() : beam ? `<i></i><div class="lift">${els.me.innerHTML}</div>` : fall ? `<i></i><div class="drop">${els.me.innerHTML}</div>` : ''; box.className = way === 'portal' ? 'in' : beam ? 'beam' : way === 'hole' ? 'fall' : 'climb'; box.hidden = false; beep(...(way === 'ladder' ? [300, 400, 500, 600] : fall ? [880, 760, 640, 520, 420, 330, 250, 180] : [660, 520, 400, 300, 200]));
    rideT = setTimeout(() => {
      if (!canSnap() || snap || fishing || log?.race) { endRide(); return; } // 그사이 미니게임이나 컷신이 시작됐다
      if (way === 'farm' ? !Cloud.isTester() || s.biome !== ROT : way === 'home' && !inFarm) { endRide(); return; }
      if (way === 'farm') enterFarm(); else if (way === 'home') land(ROT, 300, 470); else if (fall) enterLab(); else if (way === 'ladder') land(DARK, 150, 470); else if (home) land(0, 282, 436); else land(DARK, 200, 340);
      banner(inFarm ? '비밀 농장' : inLab ? '미친 박사의 연구소' : landName(s.biome)); beep(...(fall ? [90, 60] : [200, 300, 400, 520])); refresh(); save();
      box.className += ' out'; if (fall) { quake(12); box.innerHTML = ''; } rideT = setTimeout(endRide, 550);
    }, fall ? 1300 : beam ? 950 : 500);
  }
  function endRide() { clearTimeout(rideT); rideT = 0; $('rift').hidden = true; }

  /* ---------- 보스전 ---------- */
  let brawl = null; // 지금 하는 보스전
  // test: 테스트 버튼으로 싸울 때. 기록과 용액이 바뀌지 않는다
  async function startFight(id, test = false) {
    if (brawl || cutting || rideT || snap || fishing) return;
    if (log) { toast('통나무 대회가 끝난 뒤에 할 수 있어요'); beep(180); return; }
    if (!canSnap()) { toast('지금은 보스전을 할 수 없어요'); beep(180); return; }
    if (deal || s.trade) { toast('거래가 끝난 뒤에 할 수 있어요'); beep(180); return; }
    if (panel) close(); setShaking(false); stopMoving(); $('guide').hidden = true;
    const mine = s;
    try {
      brawl = await Boss.start($('boss'), { id, axe: s.axe, skin: s.skin, lite, freed: s.freed, beep, end(next) { brawl = null; if (inLab) renderLab(); refresh(); if (test && next) trial(next); },
        win() { if (test) return { test, to: id === 'kraken' ? 'dragon' : '' }; const r = L.bossWin(mine, id); save(); Cloud.soon(); return r; } });
      await brawl.ready;
    } catch (err) { console.warn('보스전을 못 열었어요:', err.message); toast('이 기기에서는 3D 보스전을 열 수 없어요'); }
  }
  function endFight() { brawl?.stop(); asking?.(false); }
  // 노란 용액을 처음 얻으면 고릴라가 탈출한다. 연구소에서 한가할 때 한 번만 나온다
  let asking = null; // 컷신이 끝나고 '클릭해서 싸우기'를 기다리는 중이면 그만두는 함수
  const canEscape = () => inLab && !brawl && !panel && !deal && !s.trade && calmNow() && L.escaping(s);
  // 끝에 '클릭해서 싸우기'를 묻는 컷신. shown(): 묻는 화면이 나올 때. 싸우기로 했으면 true
  async function askFilm(kind, shown, fail) {
    const mine = s; let go = false, busy = true; // busy: cutting을 아직 내가 잡고 있다
    setShaking(false); stopMoving(); $('guide').hidden = true; cutting = true;
    try {
      go = await Cutscene.play(kind, $('cut'), beep, { me: kind === 'escape' && ((kit) => Boss.hero(kit, mine.skin)), ask(stop) { shown?.(); if (live.includes('raid') || !$('kicked').hidden) { stop(false); return; } asking = (yes) => { asking = null; busy = cutting = false; stop(yes); }; } });
    } catch (err) { console.warn('3D 컷신을 건너뜀:', err.message); fail?.(); }
    if (busy) { asking = null; cutting = false; }
    return !!go && s === mine;
  }
  async function escape() {
    const mine = s, freed = () => { mine.freed = true; if (s === mine) { renderLab(); save(); Cloud.soon(); } };
    const go = await askFilm('escape', freed);
    if (!mine.freed) freed();
    if (go && s === mine && inLab) startFight('gorilla'); else if (s === mine && inLab) banner('고릴라가 탈출했다!');
    refresh();
  }
  // 테스트 버튼(Cloud.isTester만): 크라켄 탈출 컷신 → 크라켄전 → 이기면 드래곤 탈출 컷신 → 드래곤전. 저장은 안 바뀐다
  async function trial(id) {
    if (!Cloud.isTester()) return;
    if (panel) close();
    if (cutting || !calmNow() || deal || s.trade) { toast('지금은 테스트할 수 없어요'); beep(180); return; }
    const go = await askFilm(id + 'Out', null, () => toast('이 기기에서는 3D 보스전을 열 수 없어요'));
    if (go) startFight(id, true);
    refresh();
  }

  /* ---------- 성난 농부 미니게임: 얼음에서 신화 캐릭터를 들고 일반 지형으로 ---------- */
  const LANE = 400 / D.raid.lanes, laneX = (i) => LANE * (i + .5), PRIZE = L.charId(...D.raid.prize);
  const prizeHome = () => ({ x: 200, y: zoneTop(D.raid.prize[0]) + 372 });
  function toGreen() { // 일반 지형의 나무 앞으로
    endRide(); land(0, 200, 340);
  }
  function beginRaid() {
    endFight();     closeFishing(); if (panel && !welcome) close();
    toGreen();
    const el = make('prize', `<i></i>${Art.char(PRIZE)}`);
    raid = { hold: false, down: 0, safe: 0, wait: 2, rows: [], el, at: prizeHome() };
    $('goal').hidden = false;
    refresh();
  }
  function endRaid() {
    if (!raid) return;
    raid.el.remove(); raid.rows.forEach((r) => { r.els.forEach((x) => x.remove()); r.marks.forEach((x) => x.remove()); });
    raid = null; $('goal').hidden = true; els.me.classList.remove('down', 'safe');
    if (isLocked(here)) toGreen();
  }
  function tickRaid(dt) {
    const r = raid, green = zoneTop(0), top = cam;
    // 줄 만들기: 화면 위쪽에 ❗를 먼저 띄우고 0.9초 뒤에 달려온다
    r.wait -= dt;
    if (r.wait <= 0) {
      const [slow, fast] = D.raid.every, k = 1 - L.eventLeft(s, 'raid') / 1000 / D.events.raid.time;
      r.wait = slow + (fast - slow) * k;
      if (top < green - 40) {
        const lanes = L.raidRow();
        r.rows.push({ lanes, t: -.9, y: 0, els: [], marks: lanes.map((i) => { const m = make('mark', '❗'); m.style.left = laneX(i) + 'px'; return m; }) });
        beep(190, 150);
      }
    }
    for (const row of [...r.rows]) {
      row.t += dt;
      if (row.t < 0) { row.marks.forEach((m) => { m.style.top = top + 118 + 'px'; }); continue; }
      if (!row.els.length) {
        row.marks.forEach((m) => m.remove()); row.marks = []; row.y = top - 20;
        row.els = row.lanes.map((i) => { return make('thing angry', [1, -1].map((k) => `<div class="pose">${Art.posed(Art.angry(), k)}</div>`).join('')); });
      }
      const gap = row.y - me.y; // 이번 프레임 동안 스쳐 지나갔는지도 본다
      row.y += D.raid.speed * dt;
      row.els.forEach((el, i) => move(el, laneX(row.lanes[i]), row.y));
      const next = row.y - me.y, met = gap < 24 && next > -24;
      if (met && r.down <= 0 && r.safe <= 0 && row.lanes.some((i) => Math.abs(laneX(i) - me.x) < LANE * .46)) hitRaid();
      if (row.y > green - 6 || row.y > top + viewH + 160) { row.els.forEach((x) => x.remove()); r.rows.splice(r.rows.indexOf(row), 1); }
    }
    if (r.down > 0) { r.down -= dt; if (r.down <= 0) r.safe = D.raid.safe; } else if (r.safe > 0) r.safe -= dt;
    els.me.classList.toggle('down', r.down > 0); els.me.classList.toggle('safe', r.down <= 0 && r.safe > 0);
    // 신화 캐릭터: 닿으면 머리 위로 든다
    if (!r.hold && r.down <= 0 && Math.hypot(r.at.x - me.x, r.at.y - me.y) < 40) { r.hold = true; toast('잡았다! 일반 지형으로 뛰어요!'); beep(520, 660, 780, 1040); }
    if (r.hold) r.at = { x: me.x, y: me.y - 74 };
    move(r.el, r.at.x, r.at.y, r.hold ? me.y + 1 : r.at.y + 320); r.el.classList.toggle('held', r.hold);
    const text = r.hold ? '▼ 일반 지형으로 데려가요!' : `▲ ${D.biomes[D.raid.prize[0]].name} 지형에서 신화 캐릭터 가져오기!`;
    if ($('goal').textContent !== text) $('goal').textContent = text;
    if (r.hold && me.y > green + 24) {
      const got = L.raidWin(s);
      s.raidWon = served.raid?.on || 0;
      live = live.filter((id) => id !== 'raid'); endRaid();
      if (got) reveal([got], '미니게임 성공!');
      refresh(); save();
    }
  }
  function hitRaid() {
    raid.down = D.raid.down; setShaking(false);
    if (raid.hold) { raid.hold = false; raid.at = prizeHome(); toast('부딪혔어요! 캐릭터가 얼음 지형으로 돌아갔어요'); } else toast('부딪혔어요!');
    pop('💥', me.x, me.y - 60); beep(160, 110, 80);
    $('view').animate([{ translate: '0 0' }, { translate: '-7px 4px' }, { translate: '6px -4px' }, { translate: '0 0' }], 260);
  }

  let last = performance.now(), lastMoney = '', lastView = '', odd = false;
  function frame(now) {
    const gap = (now - last) / 1000, dt = Math.min(.1, Math.max(0, gap));
    last = now;
    flag($('view'), 'covered', cutting || !!fishing || !!brawl || !!log?.race); flag($('game'), 'resting', !!panel); // 가려진 맵은 그리지 않는다
    if (cutting || brawl || !$('kicked').hidden) { requestAnimationFrame(frame); return; }
    watchSpeed(gap);
    if (log) tickLog();
    if (fishing) tickFish(dt);
    movePlayer(dt); movePet(dt); moveGuests(dt); tickShake(dt); tickCoins(dt); tickGround(now); tickEvents(dt); if (snap) tickSnap(dt); tickPortal(); tickFarm(dt); if (canEscape()) escape(); updateAction(); tickGuide(); tickCount();
    shownMoney += (s.money - shownMoney) * Math.min(1, dt * 9);
    if (Math.abs(s.money - shownMoney) < 1) shownMoney = s.money;
    const text = fmt(shownMoney);
    if (text !== lastMoney) $('money').textContent = lastMoney = text;

    const goal = clampCam(me.y - viewH * .5);
    if (snap) cam = snap.stage < 3 ? mix(snap.from, clampCam(snap.y - viewH * .58), smooth(snap.t / PAN)) : mix(snap.from, goal, smooth(snap.t - HIT - D.snap.show));
    else cam += (goal - cam) * Math.min(1, dt * 10);
    if (Math.abs(goal - cam) < .2) cam = goal;
    const at = `scale(${u}) translate(0, ${-cam}px)`;
    if (at !== lastView) { world.style.transform = lastView = at; }
    if (!fishing && !log?.race && !(lite && (odd = !odd))) Stage.draw(now, cam); // 가벼운 모드에서는 두 번에 한 번만 그린다
    zones.forEach((z, i) => {
      const seen = z.from < cam + viewH + 40 && z.to > cam - 40;
      if (z.show !== seen) { z.show = seen; z.parts.forEach((el) => { el.hidden = !seen; }); }
    });
    requestAnimationFrame(frame);
  }

  /* ---------- 창 ---------- */
  const card = (id, extra = '', attrs = '', tag = 'div') =>
    `<${tag} class="card r${D.chars[id].rarity}" style="--c:${rar(id).color}" ${attrs}><span class="pic">${Art.char(id)}</span>${D.chars[id].name}<small>${rar(id).name}</small>${extra}</${tag}>`;
  const btn = (text, act, ok = true, cls = '') => `<button class="btn ${cls}" data-act="${act}" ${ok ? '' : 'disabled'}>${text}</button>`;
  const bagIds = () => Object.keys(s.bag).sort((a, b) => D.chars[b].rarity - D.chars[a].rarity || D.chars[b].biome - D.chars[a].biome);
  const skinCard = (k, button) => `<div class="card ${s.skin === k.id ? 'on' : ''}"><span class="pic">${Art.farmer(k.id)}</span>${k.name}${button}</div>`;
  const coinPrice = (n) => `<span class="price">${Art.wingCoin()}${n}</span>`;
  const soon = (icon, title, text) => `<div class="center"><div class="big">${Art.icon(icon)}</div><h3>${title}</h3><p>${text}</p></div>`;

  const traitTag = (id) => {
    const n = L.traits(s, id), on = TRAITS.filter((k) => n[k]);
    return on.length ? `<span class="hot ${on.length > 5 ? 'many lots' : on.length > 2 ? 'many' : ''}">${on.map((k) => `<i>${Art.event(k)}${n[k]}</i>`).join('')}</span>` : '';
  };
  const eventRow = (id) => {
    const on = served[id]?.end > Date.now();
    return `<div class="row"><span class="pic">${Art.event(id)}</span><div><h3>${D.events[id].name}</h3><p>${D.events[id].text}</p></div>${btn(on ? '끄기' : D.events[id].start || '켜기', 'admin:' + id, true, on ? 'red' : '')}</div>`;
  };

  const duelOn = (id) => served[id]?.end > Date.now(); // 컷신이 나오는 중
  const duelRow = (id) => `<div class="row"><span class="pic">${Art.event(id === 'duel' ? 'blade' : id)}</span><div><h3>${D[id].name}</h3><p>${D[id].text}</p></div>${btn(duelOn(id) ? '취소' : '컷신 틀기', 'duel:' + id, true, duelOn(id) ? 'red' : '')}</div>`;
  const snapOn = () => served.snap?.end > Date.now(); // 대장장이가 걸어오는 중
  const snapRow = () => `<div class="row"><span class="pic">${Art.event('snap')}</span><div><h3>${D.snap.name}</h3><p>${D.snap.text}</p></div>${btn(snapOn() ? '취소' : '스냅', 'snap', true, snapOn() ? 'red' : '')}</div>`;

  // 로그인 창. welcome: 이 브라우저에서 처음 켜서 저절로 뜬 것
  let welcome = false;
  let sign = { name: '', pw: '', error: '', wait: false };
  function signPanel() {
    const who = Cloud.user(), big = (text, act, cls) => `<button class="${cls}" data-act="${act}">${text}</button>`;
    if (sign.wait) return `<div class="signin"><div class="logo">${Art.logo()}</div><h1>트리버스터2</h1><p style="margin:30px 0">잠시만요...</p></div>`;
    const text = !who ? '로그인하면 클라우드 서버에 자동으로 저장돼요.<br>(게스트는 저장이 안 돼요)'
      : `현재 <b>[${who.name}]</b> 계정으로 로그인되어 있습니다.<br>(${Cloud.online() ? '클라우드 서버에 데이터가 안전하게 자동 저장 중' : '서버에 연결하는 중. 기록은 이 기기에 저장 중'})`;
    return `<div class="signin"><div class="logo">${Art.logo()}</div><h1>트리버스터2</h1><p>${text}</p>
      <input id="nameInput" maxlength="8" autocomplete="username" autocapitalize="none" aria-label="아이디" placeholder="아이디 (2~8자)" value="${sign.name.replace(/[&"<>]/g, '')}">
      <input id="pwInput" type="password" maxlength="60" autocomplete="current-password" aria-label="비밀번호" placeholder="비밀번호 (6자 이상)">
      ${sign.error ? `<p class="bad" role="alert">${sign.error}</p>` : ''}
      ${who ? big('계정 전환 / 재로그인', 'signIn', 'big1') + big('로그아웃', 'logout', 'big2 red')
        : big('로그인', 'signIn', 'big1') + big('회원가입', 'signUp', 'big2') + '<p>비밀번호는 잊으면 찾을 수 없으니 꼭 적어 두세요.</p>'}
      ${welcome ? big('게스트로 하기 (저장 안 됨)', 'guest', 'big3') : '<button class="big3" data-open="settings">⚙ 설정</button>'}</div>`;
  }
  async function enter(fresh) {
    const name = Cloud.cleanName(sign.name);
    if (!name) sign.error = '아이디는 한글, 영어, 숫자로 2~8자예요';
    else if (sign.pw.length < 6) sign.error = '비밀번호는 6자 이상이어야 해요';
    else {
      save(); sign.wait = true; sign.error = ''; document.activeElement?.blur(); renderPanel();
      try {
        await (fresh ? Cloud.signup : Cloud.login)(name, sign.pw);
        toast(fresh ? `${name}님, 가입됐어요!` : `${name}님, 어서 오세요!`); beep(520, 660, 780);
        sign = { name: '', pw: '', error: '', wait: false };
      } catch (err) { console.warn(err.code || err.message); sign.error = Cloud.explain(err); beep(180); }
      sign.wait = false;
    }
    sign.pw = '';
    document.activeElement?.blur(); refresh();
  }
  // 관리자 창의 코드 탭. list는 서버에서 읽은 코드들, ending은 삭제를 한 번 누른 코드
  const gift = { code: '', char: L.charId(4, 4), list: null, note: '', ending: '', wait: false };
  function codesPanel() {
    const c = D.chars[gift.char];
    const options = D.lands.map((b, i) => `<optgroup label="${b.name}">${D.rarities.map((r, k) => {
      const id = L.charId(i, k);
      return `<option value="${id}" ${id === gift.char ? 'selected' : ''}>${D.chars[id].name} (${r.name})</option>`;
    }).join('')}</optgroup>`).join('');
    const rows = (gift.list || []).filter((x) => D.chars[x.char] && Cloud.cleanCode(x.code) === x.code).map((x) => `<div class="row ${x.live ? '' : 'out'}"><span class="pic">${Art.char(x.char)}</span>
      <div><h3>${x.code}</h3><p>${D.chars[x.char].name} · ${rar(x.char).name}</p></div>${x.live ? btn(gift.ending === x.code ? '진짜 삭제' : '삭제', 'endCode:' + x.code, !gift.wait, 'red') : '<em>SOLD OUT</em>'}</div>`).join('');
    return `<div class="make"><h3>코드 만들기</h3>
      <input id="giftInput" maxlength="12" autocomplete="off" aria-label="사람들이 입력할 코드" placeholder="코드 (2~12자, 한글/영어/숫자)">
      <div class="pick"><span class="pic">${Art.char(gift.char)}</span><select id="giftChar" aria-label="보상 캐릭터">${options}</select></div>
      <p>보상: <b style="color:${rar(gift.char).color}">${c.name}</b> 1개. 한 사람이 한 번씩 받아요.</p>
      ${btn(gift.wait ? '잠시만요...' : '만들기', 'makeCode', !gift.wait)}</div>
      <h3>만든 코드</h3>${gift.note ? `<p>${gift.note}</p>` : gift.list ? rows || '<p>아직 만든 코드가 없어요.</p>' : '<p>불러오는 중...</p>'}`;
  }
  // work를 서버에서 끝낸 뒤 목록을 다시 읽는다
  async function editCodes(work, done) {
    if (gift.wait) return;
    gift.wait = true; gift.ending = '';
    try {
      if (work) { await work(); toast(done); beep(520, 780); }
      gift.list = await Cloud.listCodes(); gift.note = '';
    } catch (err) {
      console.warn(err.code || err.message); beep(180);
      if (gift.list) toast(Cloud.explain(err)); else gift.note = Cloud.explain(err);
    }
    gift.wait = false; refresh();
  }
  // 원래 들어 있는 코드가 아니면 서버에 물어본다
  let codeWait = false, soldOut = false;
  async function redeem() {
    const code = Cloud.cleanCode(codeText);
    if (!code) { toast('없는 코드예요'); beep(180); return; }
    codeWait = true; document.activeElement?.blur();
    try {
      const found = await Cloud.readCode(code);
      if (Cloud.frozen()) return;
      const got = found && found.live && L.useGift(s, code, found);
      if (found && !found.live) { if (panel === 'code') soldOut = true; else toast('SOLD OUT!'); beep(300, 220, 150); }
      else if (!got || got === 'used') { toast(got ? '이미 쓴 코드예요' : '없는 코드예요'); beep(180); }
      else { codeText = ''; reveal([got], '선물 도착!'); Cloud.soon(); }
    } catch (err) { console.warn(err.code || err.message); toast(Cloud.explain(err)); beep(180); } finally { codeWait = false; refresh(); }
  }
  // 관리자 창에서 서버로 보낸다. 화면은 서버에서 되돌아온 소식(onLive)으로만 바뀐다
  async function tell(work) {
    try { await work; } catch (err) { console.warn(err.code || err.message); toast(Cloud.explain(err)); beep(180); }
  }

  /* ---------- 거래 ----------
     순서: 신청(call) → 상대 화면에 팝업(ring) → 둘 다 거래 창(open) → 둘 다 수락하면 done.
     수락할 때 내 물건을 저장의 trade 칸에 맡기고 서버에 저장한 뒤에만 서버에 수락을 쓴다. 그래서 언제 꺼져도 settle이 나머지를 끝낸다 */
  let deal = null; // { id, stage, me: 내 번호(0|1), name: 상대, mine: 올린 물건, trade: 서버의 거래, free: 수락할 수 있는 시각, moved: 마지막으로 바뀐 시각, busy: 수락하는 중, stop }
  let tradeName = '', dealTab = 'char', got = null, settling = false, settleAt = 0, lastCall = '';
  const theirs = () => 'give' + (1 - deal.me), myOk = () => !!deal?.trade?.['ok' + deal.me];
  const readOffer = (text) => { try { return L.checkOffer(JSON.parse(text)); } catch { return null; } };
  const calmNow = () => canSnap() && !snap && !fishing && !rideT && !brawl && !asking && !log; // 거래할 수 있는 때
  function freeDeal() { const d = deal; deal = null; clearTimeout(d?.sendT); d?.stop?.(); $('ring').hidden = true; return d; }
  // 거래를 그만둔다. 맡긴 물건이 있으면 settle이 서버를 확인하고 돌려준다
  function dropDeal(text) {
    const d = freeDeal();
    if (!d) return;
    if (text) toast(text);
    if (s.trade) settle();
    else if (d.id) Cloud.editTrade(d.id, (t) => (['ask', 'open'].includes(t.state) ? { state: 'off' } : null)).catch((err) => console.warn('거래 취소를 못 알렸어요:', err.message));
    refresh();
  }
  // 맡긴 물건을 마무리한다: 거래가 끝났으면 상대 물건을 받고, 아니면 취소하고 돌려받는다
  async function settle() {
    const mine = s, lock = s.trade;
    if (!lock || settling) return;
    settling = true; settleAt = Date.now() + 5000; // 실패하면 5초 뒤에 다시
    try {
      const { trade } = await Cloud.editTrade(lock.id, (t) => (['ask', 'open'].includes(t.state) ? { state: 'off' } : null));
      if (s === mine && s.trade === lock && !Cloud.frozen()) finish(trade);
    } catch (err) { console.warn('거래 마무리를 다시 해 볼게요:', err.code || err.message); } finally { settling = false; }
  }
  function finish(trade) {
    const side = trade?.who.indexOf(Cloud.keyOf(Cloud.user().name)), items = trade?.state === 'done' ? readOffer(trade['give' + (1 - side)]) || [] : null;
    L.endTrade(s, items || s.trade.give);
    renderFarmer(); save(); Cloud.push(); Cloud.soon();
    if (items) {
      got = { name: Cloud.nameOf(trade.who[1 - side]), items };
      if (calmNow() && (!panel || panel === 'trade')) open('trade'); else toast(`${got.name}님과 거래 완료!`);
      beep(520, 660, 780, 1040, 1320);
    }
    refresh();
  }
  const newDeal = (stage, side, name, id) => ({ id, stage, me: side, name, mine: [], trade: null, n: -1, free: 0, moved: Date.now(), busy: false, stop: null });
  async function askTrade() {
    const name = Cloud.cleanName(tradeName);
    if (deal || s.trade) return;
    if (!name) { toast('아이디는 한글, 영어, 숫자로 2~8자예요'); beep(180); return; }
    if (name === Cloud.user().name) { toast('나하고는 거래할 수 없어요'); beep(180); return; }
    document.activeElement?.blur();
    const d = deal = newDeal('call', 0, name, null); got = null; refresh();
    try {
      const id = await Cloud.callTrade(name);
      if (deal !== d) { Cloud.editTrade(id, (t) => (t.state === 'ask' ? { state: 'off' } : null)).catch(() => {}); return; }
      d.id = id; d.stop = Cloud.watchTrade(id, (t) => onDeal(d, t));
    } catch (err) { console.warn(err.code || err.message); if (deal === d) freeDeal(); toast(Cloud.explain(err)); beep(180); refresh(); }
  }
  // 나에게 신청이 왔다. 바쁘면 바로 거절한다
  async function onCall({ from, trade: id, at }) {
    if (typeof id !== 'string' || Math.abs(Date.now() - at) > RECENT || lastCall === id) return;
    lastCall = id;
    try {
      const t = await Cloud.readTrade(id);
      if (!t || t.state !== 'ask' || t.who[0] !== from) return;
      if (deal || s.trade || s.noTrade || !calmNow()) { await Cloud.editTrade(id, (x) => (x.state === 'ask' ? { state: 'off' } : null)); return; }
      const d = deal = newDeal('ring', 1, Cloud.nameOf(from), id);
      $('ring').innerHTML = `<span class="pic">${Art.icon('trade')}</span><div><b>${d.name}</b>님이 거래를 신청했어요</div>${btn('거절', 'ringNo', true, 'red')}${btn('받기', 'ringYes')}`;
      $('ring').hidden = false; beep(660, 880, 660, 880);
      d.stop = Cloud.watchTrade(id, (x) => onDeal(d, x));
    } catch (err) { console.warn('거래 신청을 못 열었어요:', err.code || err.message); }
  }
  async function answer(yes) {
    const d = deal;
    if (d?.stage !== 'ring' || d.busy) return;
    if (!yes) { dropDeal(); return; }
    d.busy = true; $('ring').hidden = true;
    try {
      const { trade } = await Cloud.editTrade(d.id, (t) => (t.state === 'ask' ? { state: 'open' } : null));
      d.busy = false; onDeal(d, trade);
    } catch (err) { console.warn(err.code || err.message); if (deal === d) dropDeal(Cloud.explain(err)); }
  }
  // 서버의 거래가 바뀌었다
  function onDeal(d, t) {
    if (deal !== d) return;
    if (!t) { dropDeal('거래가 끊겼어요'); return; }
    if (t.n < d.n) return; // 늦게 온 옛 소식
    if (!d.trade || t.give0 !== d.trade.give0 || t.give1 !== d.trade.give1) d.free = Date.now() + D.trade.lock * 1000;
    if (t.n > d.n) d.moved = Date.now();
    d.trade = t; d.n = t.n;
    if (d.busy) return; // 수락이 끝나면 다시 불린다
    if (t.state === 'done' || t.state === 'off') {
      const wasOpen = d.stage === 'open', ring = d.stage === 'ring'; freeDeal();
      if (s.trade?.id === d.id) finish(t);
      if (t.state === 'off' && !ring) { toast(wasOpen ? '거래가 취소됐어요' : `${d.name}님이 바쁘거나 거절했어요`); beep(300, 220); }
      refresh(); return;
    }
    if (t.state === 'open' && d.stage !== 'open') { d.stage = 'open'; dealTab = 'char'; $('ring').hidden = true; open('trade'); beep(520, 780); }
    if (s.trade && !t['ok' + d.me]) { L.endTrade(s, s.trade.give); renderFarmer(); save(); } // 상대가 물건을 바꿔서 수락이 풀렸다
    refresh();
  }
  function putItem(key) {
    if (!deal || deal.stage !== 'open' || deal.busy || myOk()) return;
    const [type, a, k = '', more] = JSON.parse(decodeURIComponent(key)), old = deal.mine.find((x) => x[0] === type && (type === 'coin' || (x[1] === a && (type !== 'char' || x[2] === k))));
    if (!old && deal.mine.length >= D.trade.slots) { toast(`한 번에 ${D.trade.slots}칸까지 올릴 수 있어요`); beep(180); return; }
    const next = type === 'char' ? [type, a, k, (old?.[3] || 0) + more] : type === 'coin' ? [type, (old?.[1] || 0) + a] : [type, a];
    if (!L.owns(s, next)) return;
    if (old) deal.mine[deal.mine.indexOf(old)] = next; else deal.mine.push(next);
    sendOffer(); beep(440, 560);
  }
  // 연달아 누르는 것은 모아서 한 번만 보낸다
  function sendOffer() {
    const d = deal; d.unsent = true; clearTimeout(d.sendT);
    d.sendT = setTimeout(async () => {
      const text = JSON.stringify(d.mine);
      try {
        const { trade } = await Cloud.editTrade(d.id, (t) => (t.state === 'open' && t['give' + d.me] !== text ? { ['give' + d.me]: text, ok0: false, ok1: false } : null));
        if (JSON.stringify(d.mine) === text) d.unsent = false;
        onDeal(d, trade);
      } catch (err) { console.warn(err.code || err.message); if (deal === d) dropDeal(Cloud.explain(err)); }
    }, 400);
  }
  // 지금 수락을 못 누르는 까닭. 누를 수 있으면 ''
  function whyNot() {
    const t = deal.trade, get = readOffer(t[theirs()]);
    if (!get) return '상대 물건이 이상해요';
    if (!deal.mine.length && !get.length) return '물건을 올려 주세요';
    const have = L.cantReceive(s, get);
    if (have) return `${have}: 이미 있어서 못 받아요`;
    if (!L.hasOffer(s, deal.mine)) return '올린 물건이 모자라요. 다시 올려 주세요';
    return deal.unsent ? '올리는 중...' : '';
  }
  async function accept() {
    const d = deal, mine = s;
    if (d?.stage !== 'open' || d.busy || s.trade || whyNot() || Date.now() < d.free) return;
    const give = JSON.stringify(d.mine), get = d.trade[theirs()], key = 'ok' + d.me, other = 'ok' + (1 - d.me);
    d.busy = true;
    let end = null;
    try {
      L.lockTrade(s, d.id, JSON.parse(give)); renderFarmer(); save(); refresh();
      const safe = await Cloud.sure(); // 맡긴 것이 서버에 저장된 다음에만 수락한다
      if (s !== mine) return;
      if (!safe) { d.busy = false; if (s.trade) L.endTrade(s, s.trade.give); renderFarmer(); save(); if (deal === d) dropDeal('서버에 저장을 못 해서 거래를 멈췄어요'); return; }
      end = await Cloud.editTrade(d.id, (t) => (t.state === 'open' && t['give' + d.me] === give && t[theirs2(d)] === get ? { [key]: true, state: t[other] ? 'done' : 'open' } : null));
    } catch (err) { console.warn(err.code || err.message); }
    d.busy = false;
    if (s !== mine) return;
    if (deal !== d) { settle(); return; } // 그사이 창을 닫았다
    if (!end) { dropDeal('서버에 연결하지 못했어요. 물건은 안전해요'); return; }
    onDeal(d, end.trade.n >= d.n ? end.trade : d.trade);
  }
  const theirs2 = (d) => 'give' + (1 - d.me);
  async function undoOk() {
    const d = deal;
    if (!d || d.busy) return;
    try { const { trade } = await Cloud.editTrade(d.id, (t) => (t.state === 'open' && t['ok' + d.me] ? { ['ok' + d.me]: false } : null)); onDeal(d, trade); } catch (err) { console.warn(err.code || err.message); toast(Cloud.explain(err)); }
  }
  let dealText = '';
  function tickDeal() {
    if (s.trade && !deal && Cloud.user() && Cloud.online() && !Cloud.frozen() && Date.now() > settleAt) settle();
    if (!deal) return;
    const idle = (Date.now() - deal.moved) / 1000;
    if (!deal.busy) {
      if (!calmNow()) { dropDeal('거래가 취소됐어요'); return; }
      if (deal.stage !== 'open' && idle > D.trade.ring) { dropDeal(deal.stage === 'call' ? `${deal.name}님이 안 받아요. 접속 중인지 확인해 보세요` : ''); return; }
      if (deal.stage === 'open' && idle > D.trade.idle) { dropDeal('오래 아무 일도 없어서 거래가 취소됐어요'); return; }
    }
    const text = String(Math.max(0, Math.ceil((deal.free - Date.now()) / 1000)));
    if (text !== dealText) { dealText = text; if (panel === 'trade') refresh(); }
  }
  setInterval(tickDeal, 250);
  const itemCard = ([type, a, k, n], attrs = '', tag = 'div', count = n) => {
    if (type === 'char') return card(a, `${k ? `<span class="hot many">${TRAITS.filter((id) => k.includes(D.events[id].mark)).map((id) => `<i>${Art.event(id)}</i>`).join('')}</span>` : ''}<b class="n">x${fmt(count)}</b>`, attrs, tag);
    const [art, name, kind] = type === 'axe' ? [Art.axe(a), D.axes[a].name, '도끼'] : type === 'skin' ? [Art.farmer(a), D.skins.find((q) => q.id === a).name, '스킨'] : [Art.wingCoin(), `코인 ${fmt(a)}개`, '재화'];
    return `<${tag} class="card" ${attrs}><span class="pic">${art}</span>${name}<small>${kind}</small></${tag}>`;
  };
  const putCard = (item, left) => itemCard(item, `data-act="put:${encodeURIComponent(JSON.stringify(item))}"`, 'button', left);
  function tradePanel() {
    if (got) return `<div class="center"><h2 class="won">거래 완료!</h2><p>${got.items.length ? `${got.name}님에게 받은 것` : `${got.name}님에게 선물했어요`}</p></div><div class="grid">${got.items.map((x) => itemCard(x)).join('')}</div>${btn('좋아요!', 'gotTrade', true, 'wide')}`;
    const icon = `<div class="big">${Art.icon('trade')}</div>`;
    if (!Cloud.user()) return `<div class="center">${icon}<h3>로그인이 필요해요</h3><p>로그인하면 다른 사람과 캐릭터, 도끼, 스킨, 코인을 바꿀 수 있어요.</p><button class="btn wide" data-open="login">로그인</button></div>`;
    if (deal?.stage === 'call') return `<div class="center">${icon}<h3>${deal.name}님을 부르는 중...</h3><p>상대가 받으면 거래 창이 열려요</p>${btn('취소', 'dropTrade', true, 'red wide')}</div>`;
    if (deal?.stage !== 'open') return `<div class="center">${icon}${s.trade ? '<h3>지난 거래를 마무리하는 중...</h3><p>맡긴 물건은 안전해요</p>' : '<p>거래할 사람의 아이디를 쓰세요. 둘 다 접속해 있어야 해요.</p>'}</div>
      <div class="send"><input id="tradeInput" maxlength="8" autocomplete="off" autocapitalize="none" aria-label="상대 아이디" placeholder="상대 아이디">${btn('신청', 'askTrade', !s.trade)}</div>
      <div class="row"><div><h3>거래 신청 받기</h3><p>꺼 두면 신청이 안 와요</p></div>${btn(s.noTrade ? '꺼짐' : '켜짐', 'noTrade', true, s.noTrade ? 'alt' : '')}</div>`;
    const t = deal.trade, mineOk = myOk() || deal.busy, get = readOffer(t[theirs()]) || [], wait = Math.ceil((deal.free - Date.now()) / 1000), why = mineOk ? '' : whyNot();
    const side = (name, ok, cards) => `<div class="side ${ok ? 'ok' : ''}"><h3>${name}<em>${ok ? '수락 ✓' : ''}</em></h3><div class="grid">${cards.join('')}${'<div class="card slot"></div>'.repeat(Math.max(0, 4 - cards.length))}</div></div>`;
    const left = ([type, a, k]) => { const x = deal.mine.find((q) => q[0] === type && q[1] === a && (type !== 'char' || q[2] === k)); return (x?.[3] || 0); };
    const lists = {
      char: () => bagIds().flatMap((id) => [...Object.keys(s.traits[id] || {}).sort((a, b) => b.length - a.length), ''].filter((k) => L.ofKind(s, id, k) > 0).map((k) => [['char', id, k, 1], L.ofKind(s, id, k) - left(['char', id, k])])).filter((x) => x[1] > 0).map(([item, n]) => putCard(item, n)),
      axe: () => s.axes.filter((i) => i && !deal.mine.some((x) => x[0] === 'axe' && x[1] === i)).map((i) => putCard(['axe', i])),
      skin: () => s.skins.filter((id) => D.skins.find((k) => k.id === id).price && !deal.mine.some((x) => x[0] === 'skin' && x[1] === id)).map((id) => putCard(['skin', id])),
      coin: () => { const rest = s.coins - (deal.mine.find((x) => x[0] === 'coin')?.[1] || 0); return [...new Set([1, 10, 100, rest])].filter((n) => n > 0 && n <= rest).map((n) => putCard(['coin', n])); },
    };
    const cards = mineOk ? [] : lists[dealTab]();
    return `<div class="deal">${side('나', mineOk, deal.mine.map((x, i) => itemCard(x, mineOk ? 'disabled' : `data-act="unput:${i}" aria-label="내리기"`, 'button')))}${side(deal.name, t['ok' + (1 - deal.me)], get.map((x) => itemCard(x)))}</div>
      ${why ? `<p class="why">${why}</p>` : ''}
      <div class="btns">${btn('거래 취소', 'dropTrade', !deal.busy, 'red')}${deal.busy ? btn('수락하는 중...', 'okTrade', false) : myOk() ? btn('수락 풀기', 'okTrade', true, 'alt') : btn(wait > 0 && !why ? `수락 (${wait})` : '수락', 'okTrade', !why && wait <= 0)}</div>
      ${mineOk ? '<p class="center">상대가 수락하면 바로 교환돼요</p>' : `<div class="picks">${[['char', '캐릭터'], ['axe', '도끼'], ['skin', '스킨'], ['coin', '코인']].map(([id, n]) => `<button class="${dealTab === id ? 'on' : ''}" data-act="tradeTab:${id}">${n}</button>`).join('')}</div>
      ${cards.length ? `<div class="grid">${cards.join('')}</div>` : '<p class="center">줄 수 있는 것이 없어요</p>'}`}`;
  }

  // 관리자 창에만 보이는 장식용 숫자. 진짜 접속자 수가 아니다
  let crowd = 34 + Math.floor(Math.random() * 17);
  (function drift() {
    const step = (Math.random() < .5 ? -1 : 1) * (1 + Math.floor(Math.random() * 3)); crowd += crowd + step < 34 || crowd + step > 50 ? -step : step; // 끝에 닿으면 되돌아온다
    if ($('crowd')) $('crowd').textContent = crowd;
    setTimeout(drift, 1500 + Math.random() * 2500);
  })();
  const seasonShop = () => `<p class="center">바닥에 떨어진 인피니티 코인으로 사요</p><div class="grid two odds">${D.skins.filter((k) => k.price && !k.gem).map((k) => {
    const own = s.skins.includes(k.id);
    return skinCard(k, btn(own ? '보유 중' : coinPrice(k.price), 'skin:' + k.id, !own && s.coins >= k.price));
  }).join('')}</div>`;
  // 씨앗에서 나오는 것: [그림, 이름]
  const topZone = () => D.biomes.filter((b) => b.level <= s.level).pop().id;
  const giftView = (g) => (g.money ? [Art.cash(), `${g.name}<br>${fmt(L.farmPrice(s, g.money))}원`] : g.coins ? [Art.wingCoin(), `코인 ${g.coins}개`] : g.rarity ? [Art.char(topZone() + g.rarity), `${D.rarities[g.rarity].name}<br>캐릭터`] : g.axe ? [Art.axe(g.axe), D.axes[g.axe].name] : [Art.farmer(g.skin), `${skinOf(g.skin).name}<br>스킨`]);
  const minutes = (sec) => (sec < 60 ? `${sec}초` : sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`);
  const GEAR_TEXT = { can: ['자라는 식물에 한 번씩 물을 줘요', '남은 시간'], rain: ['밭에서 저절로 돌아가요. 새로 심는 식물이 빨리 자라요', '자라는 시간'] };
  const panels = {
    seeds: ['씨앗 상점', () => `<div class="restock"><span>🌱 재고는 5분마다 새로 들어와요</span><b>다음 재고 <i id="restock">${mmss(L.stockWait())}</i></b></div>` + D.farm.seeds.map((k) => {
      const left = L.seedLeft(s, k.id), price = L.farmPrice(s, k.price), time = Math.round(k.time * (1 - (s.farm.rain ? D.farm.gear.rain.cut[s.farm.rain - 1] : 0)));
      return `<div class="row seedrow ${left ? '' : 'sold'}" style="--c:${k.color}"><div class="top"><span class="bagpic">${Art.seedBag(k.id)}</span><div><h3>${k.name}</h3><p>⏱ ${minutes(time)}</p><b class="stock">${left ? `재고 ${left}개` : '품절'}</b>${s.farm.seeds[k.id] ? `<small class="mine">가진 것 ${s.farm.seeds[k.id]}개</small>` : ''}</div>${btn(left ? fmt(price) + '원' : '품절', 'seed:' + k.id, left > 0 && s.money >= price)}</div>
        <div class="gifts">${k.gifts.map((g) => { const [art, name] = giftView(g); return `<div class="${g.p <= 5 ? 'rare' : ''}"><span class="pic">${art}</span><b>${g.p}%</b><small>${name}</small></div>`; }).join('')}</div></div>`;
    }).join('')],
    gear: ['장비 상점', () => Object.entries(D.farm.gear).map(([id, g]) => {
      const lv = s.farm[id], top = lv >= g.price.length, price = top ? 0 : L.farmPrice(s, g.price[lv]), pc = (n) => (n ? `-${Math.round(g.cut[n - 1] * 100)}%` : '0%');
      return `<div class="row gearrow"><div class="top"><span class="gearpic">${id === 'can' ? Art.can(Math.min(3, lv + 1)) : Art.sprinkler(Math.min(3, lv + 1))}</span><div><h3>${g.name}</h3><p>${GEAR_TEXT[id][0]}</p><span class="pips">${g.price.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div></div>
        <div class="up"><span>${GEAR_TEXT[id][1]} <b>${pc(lv)}${top ? '' : ` → <em>${pc(lv + 1)}</em>`}</b></span>${btn(top ? '최고 단계 ✓' : `${lv ? '강화' : '사기'} ${fmt(price)}원`, 'gear:' + id, !top && s.money >= price)}</div></div>`;
    }).join('') + '<p class="center">한 번 사면 계속 내 것이에요</p>'],
    sow: ['무엇을 심을까요?', () => D.farm.seeds.filter((k) => s.farm.seeds[k.id]).map((k) => `<div class="row seedrow" style="--c:${k.color}"><div class="top"><span class="bagpic">${Art.seedBag(k.id)}</span><div><h3>${k.name}</h3><p>⏱ ${minutes(Math.round(k.time * (1 - (s.farm.rain ? D.farm.gear.rain.cut[s.farm.rain - 1] : 0))))}</p><b class="stock">${s.farm.seeds[k.id]}개 있음</b></div>${btn('심기', 'sow:' + k.id)}</div></div>`).join('')],
    bag: ['인벤토리', () => {
      if (tab === 'axes') return `<div class="grid two">${s.axes.map((i) => [D.axes[i], i]).map(([a, i]) =>
        `<div class="card ${s.axe === i ? 'on' : ''}"><span class="pic">${Art.axe(i)}</span>${a.name} (${a.time}초)${btn(s.axe === i ? '사용 중' : '들기', 'equip:' + i, s.axe !== i)}</div>`).join('')}</div>`;
      if (tab === 'skins') return `<div class="grid two">${D.skins.filter((k) => s.skins.includes(k.id)).map((k) =>
        skinCard(k, btn(s.skin === k.id ? '입는 중' : '입기', 'skin:' + k.id, s.skin !== k.id))).join('')}</div>
        ${D.skins.some((k) => !k.gem && !s.skins.includes(k.id)) ? `<button class="btn alt wide" data-open="shop:season">상점에서 ${D.season} 스킨 보기</button>` : ''}`;
      if (tab === 'book') return `<p>${Object.keys(s.seen).length}/${Object.keys(D.chars).length} 발견 · 비밀 보너스 돈 +${Math.round((L.moneyBonus(s) - 1) * 100)}%</p>`
        + D.lands.map((b) => `<h3 class="section">${b.name}</h3><div class="grid">${D.rarities.map((r, i) => (s.seen[b.id + i] ? card(b.id + i)
          : `<div class="card dark" style="--c:${r.color}"><span class="pic">${i === 5 ? '' : Art.char(b.id + i)}</span>???<small>${r.name}</small></div>`)).join('')}</div>`).join('');
      const ids = bagIds(), vials = BEASTS.filter((b) => s.vials[b.id]).map((b) => `<div class="row"><span class="pic">${Art.vial(b.color)}</span><div><h3>${b.vial} ${s.vials[b.id]}개</h3><p>${b.name}를 잡을 때마다 1개씩 모여요</p></div></div>`).join('');
      return vials + (ids.length ? `<div class="grid">${ids.map((id) => card(id, `${traitTag(id)}<b class="n">x${s.bag[id]}</b>`)).join('')}</div>`
        : '<p class="center">아직 캐릭터가 없어요. 나무를 흔들어 보세요!</p>');
    }, [['chars', '캐릭터'], ['axes', '도끼'], ['skins', '스킨'], ['book', '도감']]],
    shop: ['상점', () => {
      if (tab === 'season') return seasonShop();
      const best = L.bestAxe(s), axes = L.axeShop(s);
      return `<div class="row gembox"><div class="top"><span class="gempic">${Art.crystal()}</span><div><h3>크리스탈 럭키블럭</h3><p>보석 전사 스킨이 나와요!</p><p class="dup">이미 있으면 ${Art.wingCoin()} 코인으로 바꿔 줘요</p></div></div>
        <div class="grid odds">${D.crystal.odds.map(([id, p]) => `<div class="card ${s.skins.includes(id) ? 'have' : ''}" style="--c:${skinOf(id).color}"><span class="pic">${Art.farmer(id)}</span>${skinOf(id).name}<b class="rate">${p}%</b><small>${s.skins.includes(id) ? `중복 +${skinOf(id).price}` : 'NEW'}</small></div>`).join('')}</div>
        <div class="btns">${D.crystal.packs.map((p) => btn(`${p.n}개${p.off ? ` (-${p.off * 100}%)` : ''}<br>${fmt(L.crystalPrice(s, p.n))}원`, 'crystal:' + p.n, s.money >= L.crystalPrice(s, p.n), 'ice')).join('')}</div></div>
      ${axes.length ? axes.map((i) => `<div class="row"><span class="pic">${Art.axe(i)}</span><div><h3>${D.axes[i].name}</h3>
        <p>흔드는 시간 ${i > best ? `${D.axes[best].time}초 → ` : ''}${D.axes[i].time}초</p></div>${btn(fmt(D.axes[i].price) + '원', 'axe:' + i, s.money >= D.axes[i].price)}</div>`).join('')
    : `<div class="row"><span class="pic">${Art.axe(best)}</span><div><h3>도끼 완성!</h3><p>모든 도끼를 가지고 있어요</p></div></div>`}
      <div class="row"><span class="pic">${Art.milk()}</span><div><h3>해적 우유</h3><p>농부를 따라다녀요. 계정당 1번만!</p></div>${btn(s.boxSpawned ? '스폰 완료' : '스폰', 'box', !s.boxSpawned)}</div>`;
    }, [['normal', '일반'], ['season', D.season]]],
    coin: ['인피니티 코인', () => `<div class="center"><div class="big">${Art.wingCoin()}</div>
      <b class="count">${fmt(s.coins)}</b></div>${seasonShop()}`],
    quest: ['퀘스트', () => `<p class="center" style="margin-bottom:8px">${L.questsOver(s) ? '🎉 다 깼어요! 새 퀘스트까지 <b id="refill"></b>' : '다 깨면 다음 날 새 퀘스트가 채워져요'}</p>` + D.quests.map(({ id }) => {
      const q = L.quest(s, id);
      return `<div class="row"><div><h3>${q.name}</h3><div class="meter"><i style="width:${Math.min(100, q.now / q.need * 100)}%"></i></div>
        <p>${fmt(q.now)}/${fmt(q.need)} · 보상 ${fmt(q.money)}원${q.coins ? ` + 코인 ${q.coins}` : ''}</p></div>${btn(q.got ? '완료 ✓' : '받기', 'claim:' + id, q.done)}</div>`;
    }).join('')],
    trade: ['거래', tradePanel],
    guild: ['길드', () => soon('guild', '준비 중이에요', '로그인이 연결되면 친구들과 길드를 만들 수 있어요.')],
    rank: ['레벨 TOP 10', () => `<div class="row"><div><h3>나</h3><p>이 기기 기록</p></div><h3>LV. ${s.level}</h3></div><p class="center">전체 순위는 준비 중이에요.</p>`],
    code: ['코드', () => `<p style="margin-bottom:8px">코드를 입력하면 선물을 받아요</p><input id="codeInput" maxlength="20" autocomplete="off" aria-label="코드" placeholder="코드 입력">${btn(codeWait ? '잠시만요...' : '받기', 'code', !codeWait, 'wide')}${soldOut ? '<p class="soldout" role="alert">SOLD OUT!</p>' : ''}`],
    login: ['로그인', signPanel],
    settings: ['설정', () => `<div class="row"><div><h3>소리</h3></div>${btn(s.sound ? '켜짐' : '꺼짐', 'sound', true, s.sound ? '' : 'alt')}</div>
      <div class="row"><div><h3>가벼운 모드</h3><p>렉이 걸리면 켜 보세요. 자동은 느릴 때 저절로 켜져요</p></div>${btn(LITE[Save.lite()], 'lite', true, lite ? '' : 'alt')}</div>
      <div class="row"><div><h3>조작</h3><p>화면을 누르고 끌면 조이스틱이 나와서 걸어가요. 나무나 머신은 가까이 가서 누르세요. 키보드는 방향키나 WASD, 스페이스로 클릭해요.</p></div></div>
      <div class="row"><div><h3>처음부터 다시</h3><p>${confirmReset ? '정말요? 모든 기록이 사라져요!' : Cloud.user() ? '이 계정의 기록을 지워요' : '지금 기록을 지워요'}</p></div>${btn(confirmReset ? '진짜 지우기' : '초기화', 'reset', true, 'red')}</div>
      <div class="row"><div><h3>튜토리얼</h3><p>하는 방법을 다시 봐요</p></div>${btn('다시 보기', 'guide')}</div>`],
    warp: ['워프', () => D.lands.map((b, i) => {
      if (i === DARK && !portalOpen()) return '';
      const ok = s.level >= b.level;
      return `<div class="row ${ok ? '' : 'locked'}"><span class="dot" style="background:${b.ground}">${Art.tree(b)}</span>
        <div><h3>${i === DARK ? landName(i) : b.name}</h3><p>${ok ? `버는 돈 x${fmt(L.worth(s, i).money)}` : `레벨 ${b.level}에 열려요`}</p></div>${btn(i === s.biome && !inLab && !inFarm ? '여기' : ok ? '이동' : '잠김', 'travel:' + i, ok && (inLab || inFarm || i !== s.biome))}</div>`;
    }).join('')],
    admin: ['관리자', () => (tab === 'codes' ? codesPanel() : `<h3 class="crowd">서버 전체 메세지<span>현재 참여중 <b id="crowd">${crowd}</b>명</span></h3><div class="send"><input id="messageInput" maxlength="${D.messageMax}" autocomplete="off" aria-label="서버 전체 메세지" placeholder="메세지 입력">${btn('전송', 'send')}</div>
      <h3>미니게임 전체 활성화</h3>${eventIds.filter((id) => D.events[id].mini).map(eventRow).join('')}
      <h3 class="section">컷신</h3>${SHOWS.map(duelRow).join('')}
      <h3 class="section">스냅</h3>${snapRow()}
      <h3 class="section">10분 특성</h3>${eventIds.filter((id) => !D.events[id].mini).map(eventRow).join('')}
      <p>접속한 모든 사람에게 켜지고 보여요.</p>`), [['server', '서버'], ['codes', '코드']]],
    fuse: ['인피니티 퓨즈', () => {
      const odds = L.fusionOdds(s, fuseSlots) || [];
      const left = (id) => L.count(s, id) - fuseSlots.filter((x) => x === id).length;
      const ids = bagIds().filter((id) => D.chars[id].rarity < 5 && left(id) > 0);
      return `<p class="center">${L.eventOn(s, 'fuse') ? '🍀 퓨즈 럭! 높은 등급 확률 2배' : '4개를 넣으면 모든 지형 중 하나가 나와요'}</p>
        <div class="grid odds">${[0, 1, 2, 3].map((i) => (fuseSlots[i] ? card(fuseSlots[i], '', `data-act="unslot:${i}"`, 'button') : '<div class="card slot"></div>')).join('')}</div>
        <div class="grid odds">${[0, 1, 2, 3].map((i) => (odds[i] ? `<div class="card" style="--c:${D.rarities[odds[i][0]].color}">${odds[i][1]}%<small>${D.rarities[odds[i][0]].name}</small></div>` : '<div class="card">-</div>')).join('')}</div>
        <div class="btns">${btn('자동 넣기', 'autofill', fuseSlots.length < 4 && ids.length > 0, 'alt')}${btn('퓨즈!', 'fuse', fuseSlots.length === 4)}</div>
        <button class="btn alt wide" data-act="fuseSkip">연출 스킵: ${s.fuseSkip ? '켜짐' : '꺼짐'}</button>
        <h3 class="section">넣을 캐릭터</h3>
        ${ids.length ? `<div class="grid">${ids.map((id) => card(id, `<b class="n">x${left(id)}</b>`, `data-act="slot:${id}"`, 'button')).join('')}</div>` : '<p>넣을 수 있는 캐릭터가 없어요.</p>'}`;
    }],
  };
  function renderPanel() {
    const [title, draw, tabs] = panels[panel];
    $('panel').classList.toggle('auth', panel === 'login');
    $('panelTitle').textContent = title;
    $('tabs').innerHTML = (tabs || []).map(([id, n]) => `<button class="${tab === id ? 'on' : ''}" data-act="tab:${id}">${n}</button>`).join('');
    $('body').innerHTML = draw();
    if ($('messageInput')) $('messageInput').value = messageText;
    if ($('codeInput')) $('codeInput').value = codeText;
    if ($('pwInput')) $('pwInput').value = sign.pw;
    if ($('giftInput')) $('giftInput').value = gift.code;
    if ($('tradeInput')) $('tradeInput').value = tradeName;
  }
  function open(name, wantedTab) {
    soldOut = false;
    if (name !== 'trade') { if (deal && deal.stage !== 'ring') dropDeal('거래를 취소했어요'); got = null; }
    if (name === 'login') Object.assign(sign, { name: Cloud.user()?.name || '', pw: '', error: '' });
    panel = name; openedAt = performance.now(); stopMoving();
    tab = wantedTab || (panels[name][2] ? panels[name][2][0][0] : '');
    fuseSlots = []; confirmReset = false;
    $('overlay').hidden = false;
    renderPanel();
    $('body').scrollTop = 0;
    $('close').focus({ preventScroll: true });
  }
  function close() {
    if (panel === 'trade') { if (deal && deal.stage !== 'ring') dropDeal('거래를 취소했어요'); got = null; }
    panel = null; $('overlay').hidden = true; document.activeElement?.blur();
    if (!welcome) return;
    welcome = false; Save.see('login'); // 처음 한 번만 뜬다
    if (!Save.seen('guide')) guide = { step: -1 };
  }

  const actions = {
    skip() { if (guestReady()) { L.newOrder(s); beep(300); } },
    crystal(n) { const list = L.buyCrystal(s, +n); if (list) gemShow(list); },
    seed(id) { if (L.buySeed(s, id)) { toast(`${D.farm.seeds.find((k) => k.id === id).name}을 샀어요! 빈 밭에 심으세요`); beep(520, 780); } },
    gear(id) { if (L.buyGear(s, id)) { renderFarm(); toast(`${D.farm.gear[id].name} ${s.farm[id]}단계!`); beep(520, 660, 780, 1040); } },
    sow(id) {
      if (!inFarm || !L.plant(s, sowAt, id)) return;
      const [x, y] = spots['plot' + sowAt].at; close(); renderFarm(); puff(x, FARM_TOP + y - 30, ['#8a5230', '#c98a4e', '#6fd04f'], 14, 42); beep(260, 330, 440);
      const p = plots[sowAt].plant; p.classList.remove('grow'); void p.offsetWidth; p.classList.add('grow');
    },
    axe(i) { if (L.buyAxe(s, +i)) { renderFarmer(); toast(`${D.axes[i].name} 구매!`); beep(520, 780); } },
    equip(i) { if (L.equipAxe(s, +i)) renderFarmer(); },
    box() { if (L.spawnBox(s)) { pet.x = me.x - 34; pet.y = me.y; toast('해적 우유가 나타났어요!'); beep(440, 660, 880); } },
    skin(id) { if (L.useSkin(s, id)) { renderFarmer(); toast(`${D.skins.find((k) => k.id === id).name} 스킨을 입었어요`); beep(520, 780); } },
    tab(id) { tab = id; $('body').scrollTop = 0; if (id === 'codes') editCodes(); },
    makeCode() {
      const code = Cloud.cleanCode(gift.code);
      if (!code) { toast('코드는 한글, 영어, 숫자로 2~12자예요'); beep(180); return; }
      if (Object.keys(D.codes).includes(code)) { toast('원래 있던 코드와 겹쳐요'); beep(180); return; }
      document.activeElement?.blur();
      editCodes(async () => { await Cloud.makeCode(code, gift.char); gift.code = ''; }, `${code} 코드를 만들었어요!`);
    },
    endCode(code) {
      if (gift.ending !== code) { gift.ending = code; return; }
      editCodes(() => Cloud.endCode(code), `${code} 코드를 삭제했어요`);
    },
    claim(id) { const q = L.claimQuest(s, id); if (q) { toast(`${fmt(q.money)}원${q.coins ? ` + 코인 ${q.coins}개` : ''} 받았어요!`); beep(660, 880, 1100); } },
    event(id) { if (id === 'fish') { if (!snap) openFishing(); } else toast(D.events[id].text); },
    admin(id) {
      document.activeElement?.blur();
      tell(Cloud.sendEvent(id, served[id]?.end > Date.now() ? 0 : L.lasts(id)));
    },
    trial() { trial('kraken'); },
    signup() {
      if (!log || log.joined || (Date.now() - log.base) / 1000 >= log.plan.full) return;
      log.joined = true; beep(660, 880, 1100); document.activeElement?.blur();
    },
    snap() {
      document.activeElement?.blur();
      tell(snapOn() ? Cloud.endSnap(eventIds.filter((id) => served[id]?.on === served.snap.on)) : Cloud.sendSnap(['luck', ...L.snapPick()], HIT * 1000, L.lasts('luck')));
    },
    duel(id) {
      document.activeElement?.blur();
      // 암흑 포탈과 구멍은 아직 안 열렸을 때만 같이 켠다. 그래서 다시 틀다가 취소해도 안 닫힌다
      const gives = id === 'dark' ? ['portal'] : id === 'lab' ? ['portal', 'hole'] : D[id].gives;
      tell(duelOn(id) ? Cloud.endSnap(gives.filter((k) => served[k]?.on === served[id].on), id) : Cloud.sendSnap(gives.filter((k) => !doors[k] || !served[k]?.end), D[id].wait * 1000, D.eventTime * 1000, id));
    },
    askTrade() { askTrade(); },
    dropTrade() { dropDeal('거래를 취소했어요'); },
    ringYes() { answer(true); },
    ringNo() { answer(false); },
    tradeTab(id) { dealTab = id; },
    put(key) { putItem(key); },
    unput(i) { if (!deal || deal.busy || myOk()) return; deal.mine.splice(+i, 1); sendOffer(); beep(330); },
    okTrade() { if (myOk()) undoOk(); else accept(); },
    gotTrade() { got = null; close(); },
    noTrade() { s.noTrade = !s.noTrade; beep(660); },
    guest() { close(); toast('게스트예요. 저장하려면 로그인하세요'); },
    guide() { close(); guide = { step: -1 }; },
    skipGuide() { endGuide(); },
    signIn() { enter(false); },
    signUp() { enter(true); },
    async logout() {
      save(); sign.wait = true; renderPanel();
      await Cloud.logout();
      sign.wait = false; toast('로그아웃했어요'); refresh();
    },
    code() {
      if (codeWait) return;
      soldOut = false;
      const r = L.useCode(s, codeText);
      if (!r) { redeem(); return; }
      if (r === 'used') { toast('이미 쓴 코드예요'); beep(180); return; }
      if (r.skins.length) gemShow(r.skins);
      else toast(`${r.money ? fmt(r.money) + '원' : `코인 ${r.coins}개`} 받았어요!`);
      codeText = ''; $('codeInput').value = ''; beep(660, 880, 1100);
    },
    slot(id) { if (fuseSlots.length < 4 && L.canFuse(s, [...fuseSlots, id])) fuseSlots.push(id); },
    unslot(i) { fuseSlots.splice(+i, 1); },
    autofill() {
      // 지금 주문받은 캐릭터는 남겨 두고, 낮은 등급부터 채운다.
      for (const id of bagIds().reverse()) {
        if (id === s.order.id) continue;
        while (fuseSlots.length < 4 && L.canFuse(s, [...fuseSlots, id])) fuseSlots.push(id);
      }
      if (fuseSlots.length < 4) toast('자동으로 넣을 캐릭터가 부족해요');
    },
    fuse() {
      const ids = fuseSlots, r = L.fuse(s, ids);
      if (!r) return;
      fuseSlots = [];
      const done = () => reveal([r], '퓨즈 성공!');
      if (s.fuseSkip) done(); else fusingShow(ids, done);
    },
    fuseSkip() { s.fuseSkip = !s.fuseSkip; beep(660); },
    send() {
      const text = messageText.trim().slice(0, D.messageMax);
      if (!text) { toast('메세지를 입력해 주세요'); return; }
      messageText = ''; $('messageInput').value = ''; close(); tell(Cloud.sendMessage(text));
    },
    travel(i) {
      if (raid || log) { toast('미니게임 중에는 워프할 수 없어요'); beep(180); return; }
      if (+i === DARK && !portalOpen() || (s.biome !== +i && !enterZone(+i))) return;
      land(+i, 200, 340);
      close(); beep(440, 550, 660);
    },
    sound() { s.sound = !s.sound; beep(660); },
    lite() { const all = Object.keys(LITE); Save.setLite(all[(all.indexOf(Save.lite()) + 1) % all.length]); setLite(Save.lite() === 'on'); slow = 0; beep(660); },
    reset() {
      if (!confirmReset) { confirmReset = true; return; }
      const { raidWon } = s;
      if (!Cloud.user()) Save.clearGuest();
      swapState(null); s.raidWon = raidWon; joinServed();
    },
  };

  /* ---------- 가벼운 모드 ---------- */
  let slow = 0, tick = { n: 0, t: 0 }, warm = 0;
  function setLite(on) {
    if (lite === on) return;
    lite = on; document.body.classList.toggle('lite', on); resize(); renderAir();
  }
  // 자동일 때: 3초 동안 1초에 40번도 못 그리는 일이 두 번 이어지면 켠다
  function watchSpeed(gap) {
    if (lite || Save.lite() !== 'auto') return;
    if (gap > .5 || document.hidden || $('intro')) { tick = { n: 0, t: 0 }; warm = 0; return; } // 다른 탭에 갔다 왔거나 막 들어왔다
    warm += gap; if (warm < 2) return;
    tick.n++; tick.t += gap;
    if (tick.t < 3) return;
    slow = tick.n / tick.t < 40 ? slow + 1 : 0; tick = { n: 0, t: 0 };
    if (slow === 2) { setLite(true); toast('렉이 있어서 가벼운 모드를 켰어요'); }
  }

  /* ---------- 튜토리얼: 직접 해 보면 다음으로 넘어간다 ---------- */
  const STEPS = [
    ['화면을 누르고 끌어서 움직여 봐요 (키보드는 WASD)', (g) => Math.hypot(me.x - g.x, me.y - g.y) > 70],
    ['나무 앞으로 가서 나무를 눌러 흔들어요', (g) => s.stats.shake > g.shake, () => ({ x: 200, y: zoneTop(s.biome) + 250 })],
    ['바닥에 떨어진 캐릭터를 밟아서 주워요', () => !s.ground.length, () => s.ground[0]],
    ['손님이 원하는 캐릭터를 모아서 가까이 가면 돈을 받아요', (g) => s.stats.deliver > g.deliver, () => (L.count(s, s.order.id) >= s.order.n ? { x: abs('guest', 'at').x, y: abs('guest', 'at').y - 165 } : s.ground[0] || { x: 200, y: zoneTop(s.biome) + 250 })],
    ['잘했어요! 레벨이 오르면 위쪽 새 지형이 열려요', (g) => performance.now() - g.t > 6000],
  ];
  let guide = null, pointer = null;
  function endGuide() { guide = null; Save.see('guide'); $('guide').hidden = true; pointer?.remove(); pointer = null; }
  function tickGuide() {
    if (!guide || Cloud.busy()) return;
    const away = !!snap || !!raid || !!fishing || !!panel || !!log;
    if (!away && (guide.step < 0 || STEPS[guide.step][1](guide))) {
      if (guide.step === STEPS.length - 1) { endGuide(); return; }
      if (guide.step >= 0) beep(660, 880);
      guide = { step: guide.step + 1, x: me.x, y: me.y, shake: s.stats.shake, deliver: s.stats.deliver, t: performance.now() };
      $('guide').firstElementChild.textContent = `${guide.step + 1}/${STEPS.length} ${STEPS[guide.step][0]}`;
    }
    $('guide').hidden = away;
    const at = !away && STEPS[guide.step][2]?.();
    if (at) { pointer = pointer || make('point', '▼'); put(pointer, at.x, at.y, 9999); }
    if (pointer) pointer.hidden = !at;
  }
  let countText = '';
  function tickCount() {
    if (!Cloud.frozen() && L.refillQuests(s)) { toast('새 퀘스트가 채워졌어요!'); beep(660, 880); refresh(); }
    if ($('refill')) { const t = Math.ceil(L.refillLeft() / 1000), text = `${Math.floor(t / 3600)}시간 ${Math.floor(t / 60) % 60}분 ${t % 60}초`; if ($('refill').textContent !== text) $('refill').textContent = text; }
    const text = L.countdown();
    if (text === countText) return;
    $('count').textContent = countText = text; $('count').hidden = !text;
  }

  /* ---------- 계정과 서버 ---------- */
  // 다른 기록으로 바꾼다: 로그인, 로그아웃, 초기화
  function swapState(raw) {
    dropDeal(); got = null; endFight(); inLab = inFarm = false;
    setShaking(false); endRide(); endSnap(); closeFishing(); endRaid(); close();
    endFusing?.(); reveals = []; nextReveal();
    s = crown(L.restore(raw)); L.fillLine(s);
    live = eventIds.filter((id) => L.eventOn(s, id)); here = s.biome;
    coins.forEach((c) => Stage.remove(c.sprite)); coins = []; clearRows();
    Object.assign(me, abs('tree')); me.y += 40; pet.x = me.x - 34; pet.y = me.y; cam = clampCam(me.y - viewH * .5); shownMoney = s.money;
    syncGround(-1e4); renderFarmer(); renderAir();
  }
  // 서버에서 켜진 특성. { id: { on: 켠 번호, end: 끝나는 시각 } }
  let served = {}, messageId = 0;
  const RECENT = 120000; // 이보다 오래된 소식은 지나간 것으로 본다
  function joinServed() { // 이미 켜져 있던 것은 컷신 없이 남은 시간만큼
    for (const id of eventIds) L.joinEvent(s, id, id === 'raid' && served.raid?.on === s.raidWon ? 0 : served[id]?.end);
    live = eventIds.filter((id) => L.eventOn(s, id));
    if (!live.includes('raid')) endRaid();
    if (!live.includes('fish')) closeFishing();
    if (!served.log?.end || served.log.end < Date.now()) closeLog(); else if (log?.on !== served.log.on) openLog(served.log.on, served.log.on);
  }
  function onLive(data, first) {
    const old = served, minis = [];
    served = data.events || {}; known = true;
    const now = served.snap, play = !first && now?.on !== old.snap?.on; // 스냅이 새로 켜지거나 취소됐다
    const group = play && now?.end && Math.abs(Date.now() - now.on) < RECENT ? now.on : 0, show = group && canSnap();
    if (play && !now?.end && snap?.stage < 2) { endSnap(); toast('스냅이 취소됐어요'); }
    const film = first ? null : SHOWS.find((id) => served[id]?.on !== old[id]?.on), fight = served[film], news = !!film; // 검사, 왕관 컷신도 같은 방식
    const pair = news && fight?.end && Math.abs(Date.now() - fight.on) < RECENT ? fight.on : 0, showDuel = pair && canSnap() && !snap && !fishing;
    if (news && !fight?.end && dueling === film) { $('cut').querySelector('.skip')?.click(); toast('컷신이 취소됐어요'); }
    if (first) joinServed();
    else for (const id of eventIds) {
      const e = served[id];
      if (e?.on === old[id]?.on) continue;
      if ((group && e?.on === group) || (pair && e?.on === pair)) continue; // 스냅이나 검사 컷신이 켜 준다
      if (!e?.end) { L.setEvent(s, id, false); if (id === 'fish') closeFishing(); if (id === 'raid') endRaid(); if (id === 'log') closeLog(); }
      else if (Math.abs(Date.now() - e.on) > RECENT) L.joinEvent(s, id, e.end);
      else {
        L.setEvent(s, id, true);
        if (D.events[id].mini) minis.push(id); else { banner(D.events[id].name + '!'); beep(520, 660, 780, 1040); }
      }
    }
    live = eventIds.filter((id) => L.eventOn(s, id));
    minis.forEach(startMini);
    if (showDuel) startDuel(film, pair); else if (pair) endDuel(pair);
    if (show) startSnap(group);
    else if (group) { grantSnap(group); banner('TITAN FORGE SNAP!'); beep(520, 660, 780, 1040); }
    const note = data.message;
    if (note && note.id !== messageId) {
      messageId = note.id;
      if (!first && Math.abs(Date.now() - note.id) < RECENT) showMessage(String(note.text).slice(0, D.messageMax));
    }
    refresh();
  }
  // 이걸 누른 뒤에는 30초를 기다리지 않고 바로 계정에 저장한다
  const IMPORTANT = ['crystal', 'seed', 'gear', 'sow', 'axe', 'box', 'skin', 'claim', 'fuse', 'code', 'reset'];

  /* ---------- 입력 ---------- */
  $('game').addEventListener('input', (ev) => { if (ev.target.id === 'codeInput') { codeText = ev.target.value; soldOut = false; document.querySelector('.soldout')?.remove(); } if (ev.target.id === 'giftInput') gift.code = ev.target.value; if (ev.target.id === 'tradeInput') tradeName = ev.target.value; if (ev.target.id === 'giftChar') { gift.char = ev.target.value; ev.target.blur(); renderPanel(); } if (ev.target.id === 'messageInput') messageText = ev.target.value; if (ev.target.id === 'nameInput') sign.name = ev.target.value; if (ev.target.id === 'pwInput') sign.pw = ev.target.value; });
  $('fish').addEventListener('pointerdown', (ev) => { if (!ev.target.closest('button')) pressFish(); });
  addEventListener('pointerup', releaseFish); addEventListener('pointercancel', releaseFish);
  $('game').addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act],[data-open],[data-go]');
    if (!el || el.disabled) { if (ev.target.id === 'overlay' && !welcome && !deal && performance.now() - openedAt > 400) close(); return; }
    if (el.dataset.go) { goTo(el.dataset.go); return; }
    if (el.dataset.open) { open(...el.dataset.open.split(':')); return; }
    const [name, arg] = el.dataset.act.split(':');
    actions[name](arg);
    refresh(); save();
    if (IMPORTANT.includes(name)) Cloud.soon();
  });
  $('close').addEventListener('click', close);
  $('panel').addEventListener('pointerdown', () => { pressing = true; });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { if (pressing) setTimeout(() => { pressing = false; refresh(); }, 60); });
  $('action').addEventListener('click', () => goTo(near));
  $('action').addEventListener('pointerdown', () => { if (stick.on) goTo(near); }); // 두 번째 손가락은 click이 안 생긴다
  $('reveal').addEventListener('click', tapReveal);
  // 조이스틱: 누른 곳에서 10px 넘게 끌면 나타난다. 그보다 짧으면 그냥 누르기
  $('view').addEventListener('pointerdown', (ev) => {
    if (stick.id !== null || ev.button || snap) return;
    document.activeElement?.blur();
    Object.assign(stick, { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, dragged: false });
  });
  addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== stick.id) return;
    if (ev.pointerType === 'mouse' && !ev.buttons) { dropStick(); return; } // 창 밖에서 버튼을 뗐다
    const dx = ev.clientX - stick.x0, dy = ev.clientY - stick.y0, len = Math.hypot(dx, dy);
    if (!stick.on) {
      if (len < 10) return;
      const r = $('game').getBoundingClientRect();
      stick.on = stick.dragged = true;
      $('stick').style.left = stick.x0 - r.left + 'px'; $('stick').style.top = stick.y0 - r.top + 'px'; $('stick').hidden = false;
    }
    const k = len < 6 ? 0 : Math.min(1, len / STICK) / len;
    stick.x = dx * k; stick.y = dy * k;
    $('stick').firstElementChild.style.transform = `translate(${stick.x * STICK}px, ${stick.y * STICK}px)`;
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (ev) => { if (ev.pointerId === stick.id) dropStick(); });
  $('view').addEventListener('click', (ev) => { if (stick.dragged && ev.detail) { stick.dragged = false; ev.stopPropagation(); } }, true); // 끌고 난 뒤의 클릭은 무시
  addEventListener('keydown', (ev) => {
    if (!$('kicked').hidden || brawl) return; // 보스전의 키는 boss.js가 받는다
    if (cutting) { if (ev.code === 'Escape') $('cut').querySelector('.skip, .ask button')?.click(); if (ev.code === 'Space' && asking && !ev.repeat) { ev.preventDefault(); $('cut').querySelector('.ask').click(); } return; }
    if (ev.code === 'Escape') { if (endFusing) endFusing(); else if (!$('reveal').hidden) tapReveal(); else if (panel) close(); else closeFishing(); return; }
    if (ev.code === 'Enter' && ev.target.id === 'messageInput' && !ev.isComposing) { actions.send(); return; }
    if (ev.code === 'Enter' && ev.target.id === 'tradeInput' && !ev.isComposing) { askTrade(); return; }
    if (ev.code === 'Enter' && ev.target.id === 'nameInput' && !ev.isComposing) { $('pwInput').focus(); return; }
    if (ev.code === 'Enter' && ev.target.id === 'pwInput') { enter(false); return; }
    if (log?.race) { if (ev.code === 'Space') { ev.preventDefault(); if (!ev.repeat) log.race.press(); } return; }
    if (fishing) { if (ev.code === 'Space') { ev.preventDefault(); if (!ev.repeat) pressFish(); } return; }
    if (ev.code === 'Enter' && ev.target.id === 'giftInput' && !ev.isComposing) { actions.makeCode(); refresh(); return; }
    if (ev.code === 'Enter' && ev.target.id === 'codeInput') { actions.code(); refresh(); return; }
    if (panel || !$('reveal').hidden) return;
    if (DIR[ev.code]) { keys.add(ev.code); ev.preventDefault(); document.activeElement?.blur(); }
    if (ev.code === 'Space' && !ev.repeat) { ev.preventDefault(); document.activeElement?.blur(); goTo(near); }
  });
  addEventListener('keyup', (ev) => { keys.delete(ev.code); if (ev.code === 'Space') releaseFish(); });
  addEventListener('blur', () => { stopMoving(); releaseFish(); });
  addEventListener('resize', resize);
  addEventListener('pagehide', () => { save(); Cloud.push(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  $('kicked').querySelector('button').addEventListener('click', () => location.reload());

  document.body.classList.toggle('lite', lite);
  build(); resize(); syncGround(-1e4); renderFarmer(); renderAir(); refresh(); save();
  cam = clampCam(me.y - viewH * .5);
  if (!Cloud.user() && !Save.seen('login')) { welcome = true; open('login'); }
  Intro.play({ biome: D.lands[s.biome], chars: Object.keys(D.chars).filter((id) => D.chars[id].rarity < 5), skin: s.skin, axe: s.axe, beep }); // 비밀 캐릭터는 안 보여 준다
  // 이모지 글꼴은 처음 쓸 때 화면이 멈칫한다. 인트로가 나오는 동안 미리 불러온다
  const emoji = make('', Object.values(labels).join(' ') + ' 🔒🔓▲▼❗💥👆🪙🎉🔨⚙⏭↻✕', $('game'));
  emoji.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;-webkit-text-stroke:0'; setTimeout(() => emoji.remove(), 1500);
  requestAnimationFrame(frame);
  Cloud.start({
    live: onLive, notice: toast, call: onCall,
    saved() { if (panel === 'login') refresh(); },
    swap(raw) { swapState(raw); joinServed(); refresh(); save(); },
    kicked() { endFight(); freeDeal(); stopMoving(); setShaking(false); $('kicked').hidden = false; },
  });
})();
