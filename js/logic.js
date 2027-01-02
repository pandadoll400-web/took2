// 게임 규칙. 화면(DOM)을 전혀 건드리지 않는다.
globalThis.Logic = (() => {
  const D = globalThis.DATA;
  const lasts = (id) => (D.events[id].time || D.eventTime) * 1000; // 특성이 이어지는 시간(ms)
  // 캐릭터에 붙는 특성. 묶음은 글자를 이어 쓴다: 'm', 'mr', 'mrenc'... 많이 붙은 것이 앞
  const TRAITS = Object.keys(D.events).filter((id) => D.events[id].mark), MARKS = TRAITS.map((id) => D.events[id].mark);
  const KINDS = Array.from({ length: 2 ** MARKS.length - 1 }, (_, i) => MARKS.filter((_, k) => (i + 1) >> k & 1).join('')).sort((a, b) => b.length - a.length);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function newState() {
    return {
      money: 0, xp: 0, level: 1, biome: 0, bag: {}, seen: {},
      axe: 0, axes: [0], skins: ['farmer'], skin: 'farmer',
      boxSpawned: false, stats: { shake: 0, deliver: 0, fuse: 0 },
      quests: { shake: 0, deliver: 0, fuse: 0 }, // 1 = 보상을 받았다
      questFrom: { shake: 0, deliver: 0, fuse: 0 }, questDay: 0, // 이번 퀘스트가 시작될 때의 stats, 다 깬 날(0이면 아직)
      codes: [], gifts: {}, order: null, queue: [], lines: {}, ground: [], sound: true,
      events: Object.fromEntries(Object.keys(D.events).map((id) => [id, 0])), // 특성이 끝나는 시각(ms)
      // 가방 속 캐릭터에 붙은 특성 개수. { id: { m: 메테오, r: 무지개, mr: 둘 다 } }, 합은 bag 이하
      traits: {}, fuseSkip: false,
      raidWon: 0, // 이미 상을 받은 성난 농부 판의 번호. 새로고침해서 또 받는 것을 막는다
      boss: {}, vials: {}, out: {}, // 보스마다 잡은 횟수 { monkey: 12 }와 모은 용액 { monkey: 12 }, 탈출한 보스 { gorilla: true }
      // 농장. seeds: 가진 씨앗, plots: 밭마다 null 또는 { seed, at: 심은 때, dur: 다 자랄 때까지(ms), wet: 물을 줬나 }, slot/bought: 이번 재고에서 산 개수
      farm: { seeds: {}, plots: Array(D.farm.plots).fill(null), can: 0, rain: 0, slot: 0, bought: {} },
      trade: null, noTrade: false, // 수락한 거래에 맡겨 둔 물건 { id: 거래 번호, give: 물건들 }, 거래 신청을 안 받는지
    };
  }

  const oldCoins = (raw) => (raw && Number.isFinite(raw.coins) ? Math.min(1e9, Math.max(0, Math.floor(raw.coins))) : 0); // 예전 저장의 코인 개수
  // 저장 데이터가 깨졌거나 예전 버전이어도 안전한 상태로 만든다.
  function restore(raw) {
    const s = newState();
    if (!raw || typeof raw !== 'object') return s;
    const int = (v, min, max, d) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : d);
    s.money = int(raw.money, 0, 1e300, 0);
    s.xp = int(raw.xp, 0, 1e300, 0);
    s.level = int(raw.level, 1, 9999, 1);
    s.biome = int(raw.biome, 0, D.lands.length, 0);
    if (!D.lands[s.biome]) s.biome = 0;
    if (D.lands[s.biome].level > s.level) s.biome = 0;
    for (const id in D.chars) {
      const n = int(raw.bag && raw.bag[id], 0, 1e9, 0);
      if (n) s.bag[id] = n;
      const t = (raw.traits && raw.traits[id]) || { m: raw.meteor && raw.meteor[id] }; // 예전 저장은 meteor만 있다
      let room = n;
      for (const k of KINDS) {
        const v = int(t[k], 0, room, 0);
        if (v) { (s.traits[id] = s.traits[id] || {})[k] = v; room -= v; }
      }
      if (n || (raw.seen && raw.seen[id])) s.seen[id] = true;
    }
    // 예전 저장은 가장 좋은 도끼 번호(bestAxe)만 있다. 그 아래 도끼는 다 가지고 있었다
    const old = int(raw.bestAxe, 0, D.axes.length - 1, 0);
    s.axes = D.axes.map((_, i) => i).filter((i) => !i || (Array.isArray(raw.axes) ? raw.axes.includes(i) : i <= old));
    s.axe = s.axes.includes(raw.axe) ? raw.axe : 0;
    s.skins = D.skins.filter((k) => k.id === 'farmer' || (Array.isArray(raw.skins) && raw.skins.includes(k.id))).map((k) => k.id);
    if (s.skins.includes(raw.skin)) s.skin = raw.skin;
    s.boxSpawned = raw.boxSpawned === true;
    s.money += oldCoins(raw) * D.coinMoney * topMoney(s); // 인피니티 코인은 없어졌다. 새로 저장하면 기록에서도 사라진다
    for (const q of D.quests) {
      s.stats[q.id] = int(raw.stats && raw.stats[q.id], 0, 1e12, 0);
      const got = int(raw.quests && raw.quests[q.id], 0, 1e6, 0);
      s.quests[q.id] = raw.questFrom ? Math.min(1, got) : 0;
      // 예전 저장은 단계가 끝없이 올라갔다. 지금 단계에서 하던 만큼은 이어 준다
      s.questFrom[q.id] = int(raw.questFrom ? raw.questFrom[q.id] : q.base * got * (got + 1) / 2, 0, s.stats[q.id], 0);
    }
    if (questsOver(s)) s.questDay = int(raw.questDay, 1, dayOf(Date.now()), dayOf(Date.now()));
    s.codes = Object.keys(D.codes).filter((c) => Array.isArray(raw.codes) && raw.codes.includes(c));
    if (raw.gifts && typeof raw.gifts === 'object') for (const [c, at] of Object.entries(raw.gifts).slice(-500)) if (/^[가-힣A-Z0-9]{2,12}$/.test(c) && Number.isFinite(at)) s.gifts[c] = at;
    s.sound = raw.sound !== false;
    s.fuseSkip = raw.fuseSkip === true;
    s.raidWon = int(raw.raidWon, 0, Number.MAX_SAFE_INTEGER, 0);
    const juice = Number.isFinite(raw.vials) ? { monkey: raw.vials } : raw.vials; // 예전 저장은 노란 용액의 개수만 있다
    for (const b of D.boss.beasts) for (const [to, from] of [[s.boss, raw.boss], [s.vials, juice]]) { const n = int(from && from[b.id], 0, 1e9, 0); if (n) to[b.id] = n; }
    for (const b of D.boss.beasts) if (b.after && (raw.out?.[b.id] === true || (b.id === 'gorilla' && raw.freed === true))) s.out[b.id] = true; // 예전 저장에는 고릴라의 freed만 있다
    s.noTrade = raw.noTrade === true;
    const f = raw.farm;
    if (f && typeof f === 'object') {
      for (const k in D.farm.gear) s.farm[k] = int(f[k], 0, 3, 0);
      s.farm.slot = int(f.slot, 0, Number.MAX_SAFE_INTEGER, 0);
      for (const { id, time } of D.farm.seeds) {
        for (const k of ['seeds', 'bought']) { const n = int(f[k] && f[k][id], 0, 1e6, 0); if (n) s.farm[k][id] = n; }
        if (Array.isArray(f.plots)) f.plots.slice(0, D.farm.plots).forEach((p, i) => { if (p && p.seed === id && Number.isFinite(p.at)) s.farm.plots[i] = { seed: id, at: Math.min(p.at, Date.now()), dur: int(p.dur, 0, time * 1000, time * 1000), wet: p.wet === true }; });
      }
    }
    const give = raw.trade && typeof raw.trade.id === 'string' && checkOffer(raw.trade.give);
    if (give) s.trade = { id: raw.trade.id, give };
    const now = Date.now();
    for (const id in D.events) {
      const end = int(raw.events && raw.events[id], 0, now + lasts(id), 0);
      if (end > now) s.events[id] = end;
    }
    // 손님은 그 지형의 캐릭터만 주문한다. 예전 저장에 남은 다른 지형 주문은 버리고 새로 뽑는다
    const order = (o, biome) => (o && has(D.chars, o.id) && D.chars[o.id].rarity < 5 && D.chars[o.id].biome === biome ? { id: o.id, n: int(o.n, 1, 3, 1), look: int(o.look, 0, 99, 0) } : null);
    s.order = order(raw.order, s.biome);
    // 바닥 물건: { id: 캐릭터 id 또는 'block', biome, x, y, 특성들? } — 특성은 true 붙음, 1 곧 맞을 캐릭터, false 안 맞을 캐릭터
    if (Array.isArray(raw.ground)) {
      s.ground = raw.ground.filter((g) => g && (g.id === 'block' || has(D.chars, g.id)) && Number.isFinite(g.x) && Number.isFinite(g.y))
        .map((g) => ({ id: g.id, biome: int(g.biome, 0, D.lands.length - 1, 0), x: g.x, y: g.y, ...Object.fromEntries(TRAITS.filter((k) => typeof g[k] === 'boolean' || g[k] === 1).map((k) => [k, g[k]])) }));
    }
    if (Array.isArray(raw.queue)) s.queue = raw.queue.map((o) => order(o, s.biome)).filter(Boolean).slice(0, D.line - 1);
    D.lands.forEach((b, i) => { if (i !== s.biome && Array.isArray(raw.lines?.[i])) s.lines[i] = raw.lines[i].map((o) => order(o, i)).filter(Boolean).slice(0, D.line); });
    return s;
  }

  // entries: [[값, 비중], ...]
  function pick(entries, rng = Math.random) {
    let roll = rng() * entries.reduce((a, e) => a + e[1], 0);
    for (const [v, w] of entries) { roll -= w; if (roll < 0) return v; }
    return entries[entries.length - 1][0];
  }

  const charId = (biome, rarity) => D.lands[biome].id + rarity;
  // 이 지형 캐릭터의 돈과 경험치 배수. 암흑 세계는 내가 연 최고 지형을 따라간다
  function worth(s, biome) {
    const b = D.lands[biome];
    if (D.biomes[biome]) return { money: b.money, xp: b.xp };
    const top = D.biomes.filter((x) => x.level <= s.level).pop();
    return { money: top.money * b.money, xp: top.xp * b.xp };
  }
  const count = (s, id) => s.bag[id] || 0;

  const kindOf = (o) => TRAITS.filter((id) => o[id] === true).map((id) => D.events[id].mark).join(''); // ''는 안 붙은 것
  const ofKind = (s, id, k) => {
    const t = s.traits[id] || {};
    return k ? t[k] || 0 : count(s, id) - Object.values(t).reduce((a, n) => a + n, 0);
  };
  const traits = (s, id) => Object.fromEntries(TRAITS.map((k) => [k, Object.entries(s.traits[id] || {}).reduce((a, [kind, n]) => a + (kind.includes(D.events[k].mark) ? n : 0), 0)]));
  const boostOf = (k) => D.eventBonus ** k.length; // 특성 하나에 2배, 두 개면 4배

  const eventLeft = (s, id, now = Date.now()) => Math.max(0, s.events[id] - now);
  const eventOn = (s, id) => eventLeft(s, id) > 0;
  function setEvent(s, id, on) {
    if (!has(D.events, id)) return false;
    s.events[id] = on ? Date.now() + lasts(id) : 0;
    return true;
  }
  // 서버에서 이미 켜져 있던 특성에 들어간다. 남은 시간만 받는다.
  function joinEvent(s, id, end, now = Date.now()) {
    if (!has(D.events, id)) return false;
    s.events[id] = Number.isFinite(end) && end > now ? Math.min(end, now + lasts(id)) : 0;
    return s.events[id] > 0;
  }
  // 맞을 캐릭터들을 돌려준다. 캐릭터마다 특성 하나에 한 번만 확률을 굴린다.
  function aim(items, kind, rng = Math.random) {
    for (const x of items) if (x.id !== 'block' && x[kind] === undefined) x[kind] = rng() < D.traitChance ? 1 : false;
    return items.filter((x) => x[kind] === 1);
  }
  // 맞을 캐릭터에 맞았다. 그사이 주웠으면 안 붙는다.
  function strike(s, item, kind) {
    if (!s.ground.includes(item) || item[kind] !== 1) return false;
    return (item[kind] = true);
  }
  function snapPick(rng = Math.random) {
    const all = [...TRAITS];
    while (all.length > D.snap.picks) all.splice(Math.floor(rng() * all.length), 1);
    return all;
  }

  function add(s, id, kind = '') {
    const isNew = !s.seen[id];
    s.bag[id] = count(s, id) + 1;
    s.seen[id] = true;
    if (kind) (s.traits[id] = s.traits[id] || {})[kind] = ofKind(s, id, kind) + 1;
    return { id, isNew, kind };
  }
  // 팔 때는 특성이 많이 붙은 것부터, 퓨즈에 넣을 때는 안 붙은 것부터 쓴다. 결과: [[종류, 개수], ...]
  function plan(s, id, n, bestFirst) {
    const kinds = bestFirst ? [...KINDS, ''] : ['', ...[...KINDS].reverse()];
    return kinds.map((k) => { const x = Math.min(n, ofKind(s, id, k)); n -= x; return [k, x]; }).filter((x) => x[1]);
  }
  function take(s, id, n, bestFirst) {
    for (const [k, x] of plan(s, id, n, bestFirst)) if (k && !(s.traits[id][k] -= x)) delete s.traits[id][k];
    if (s.traits[id] && !Object.keys(s.traits[id]).length) delete s.traits[id];
    s.bag[id] -= n;
    if (s.bag[id] <= 0) delete s.bag[id];
  }

  // odds에서 첫 줄(가장 낮은 등급)을 뺀 나머지 확률을 2배로 올린다.
  function lucky2(odds) {
    const up = odds.slice(1).map(([r, p]) => [r, p * D.eventBonus]);
    return [[odds[0][0], Math.round((100 - up.reduce((a, o) => a + o[1], 0)) * 1000) / 1000], ...up];
  }
  function dropOdds(s) {
    const odds = D.rarities.map((r, i) => [i, r.drop]);
    return eventOn(s, 'luck') ? lucky2(odds) : odds;
  }
  // 캐릭터는 바로 들어오지 않고 at 자리에 떨어진다. collect로 주워야 인벤토리에 들어온다.
  function shake(s, at, rng) {
    s.stats.shake++;
    const id = charId(s.biome, pick(dropOdds(s), rng));
    const chars = s.ground.filter((g) => g.id !== 'block');
    if (chars.length >= D.groundMax) collect(s, chars[0]);
    s.ground.push({ id, biome: s.biome, x: at.x, y: at.y });
    const xp = Math.max(1, Math.round(D.rarities[D.chars[id].rarity].xp * worth(s, s.biome).xp * D.shakeXp));
    return { id, xp, ...addXp(s, xp) };
  }
  // 바닥 물건을 줍는다. 럭키블럭이면 열린다.
  function collect(s, item, rng) {
    const i = s.ground.indexOf(item);
    if (i < 0) return null;
    s.ground.splice(i, 1);
    return item.id === 'block' ? openLucky(s, 1, rng, item.biome)[0] : add(s, item.id, kindOf(item));
  }

  function makeOrder(s, rng, biome = s.biome, line = [s.order, ...s.queue]) {
    const waiting = line.filter(Boolean).map((o) => o.id);
    // 그 지형의 캐릭터만 주문한다. 절반은 이미 가진 것을 주문해서 가방에 쌓인 것도 팔 기회를 준다.
    const owned = Object.keys(s.bag).filter((id) => D.chars[id].biome === biome && D.chars[id].rarity < 5 && !waiting.includes(id));
    let id;
    if (owned.length && rng() < 0.5) id = owned[Math.floor(rng() * owned.length)];
    else id = charId(biome, pick(D.rarities.map((r, i) => [i, r.order]), rng));
    const max = [3, 2, 1, 1, 1][D.chars[id].rarity];
    return { id, n: 1 + Math.floor(rng() * max), look: Math.floor(rng() * 100) };
  }
  function fillLine(s, rng = Math.random) {
    if (!s.order) s.order = s.queue.shift() || makeOrder(s, rng);
    while (s.queue.length < D.line - 1) s.queue.push(makeOrder(s, rng));
  }
  // 지금 있는 지형 말고 다른 열린 지형에서 기다리는 손님들
  function fillLines(s, rng = Math.random) {
    D.biomes.forEach((b, i) => {
      if (i === s.biome || b.level > s.level) return;
      const line = s.lines[i] = s.lines[i] || [];
      while (line.length < D.line) line.push(makeOrder(s, rng, i, line));
    });
  }
  // 맨 앞 손님이 나가고 줄이 한 칸씩 당겨진다.
  function newOrder(s, rng = Math.random) {
    s.order = null;
    fillLine(s, rng);
    return s.order;
  }

  const secrets = (s) => Object.keys(s.seen).filter((id) => D.chars[id].rarity === 5).length;
  const moneyBonus = (s) => 1 + secrets(s) * D.secretBonus;

  function reward(s, o = s.order) {
    const c = D.chars[o.id], r = D.rarities[c.rarity], b = worth(s, c.biome);
    const boost = 1 + plan(s, o.id, Math.min(o.n, count(s, o.id)), true).reduce((a, [k, x]) => a + x * (boostOf(k) - 1), 0) / o.n;
    return { boost, money: Math.round(r.value * b.money * o.n * moneyBonus(s) * boost), xp: Math.round(r.xp * b.xp * o.n) };
  }

  function addXp(s, xp) {
    const before = s.level;
    s.xp += xp;
    while (s.xp >= D.xpNeed(s.level)) { s.xp -= D.xpNeed(s.level); s.level++; }
    const unlocked = D.biomes.filter((b) => b.level > before && b.level <= s.level);
    return { levels: s.level - before, unlocked };
  }

  function deliver(s, rng) {
    const o = s.order;
    if (!o || count(s, o.id) < o.n) return null;
    const got = reward(s);
    take(s, o.id, o.n, true);
    s.money += got.money;
    s.stats.deliver++;
    const up = addXp(s, got.xp);
    newOrder(s, rng);
    return { ...got, ...up };
  }

  function pay(s, price) {
    if (s.money < price) return false;
    s.money -= price;
    return true;
  }

  const bestAxe = (s) => s.axes[s.axes.length - 1];
  // 살 수 있는 도끼: 가장 좋은 도끼의 다음 것. 거래로 줘서 중간에 빠진 것도 다시 살 수 있다
  const axeShop = (s) => D.axes.map((_, i) => i).filter((i) => i <= bestAxe(s) + 1 && !s.axes.includes(i)).reverse();
  function buyAxe(s, i = bestAxe(s) + 1) {
    if (!axeShop(s).includes(i) || !pay(s, D.axes[i].price)) return false;
    gainAxe(s, i);
    return true;
  }
  function gainAxe(s, i) { s.axes = [...s.axes, i].sort((a, b) => a - b); s.axe = Math.max(s.axe, i); }
  function equipAxe(s, i) {
    if (!s.axes.includes(i)) return false;
    s.axe = i;
    return true;
  }
  function useSkin(s, id) {
    if (!s.skins.includes(id)) return false;
    s.skin = id;
    return true;
  }

  // 스킨을 얻는다. 이미 있으면 돈을 받는다. 돌려주는 값의 money: 대신 받은 돈(새 스킨이면 0)
  function gainSkin(s, id) {
    const old = s.skins.includes(id), money = D.skins.find((k) => k.id === id).money * topMoney(s);
    if (old) s.money += money; else s.skins = D.skins.map((k) => k.id).filter((k) => k === id || s.skins.includes(k));
    return { skin: id, money: old ? money : 0 };
  }
  const topMoney = (s) => D.biomes.filter((b) => b.level <= s.level).pop().money; // 연 최고 지형의 돈 배수
  // 보석 스킨을 모두 준다(테스트 계정). 돌려주는 값: 새로 생긴 개수
  function giveGems(s) {
    const before = s.skins.length; s.skins = D.skins.filter((k) => k.gem || s.skins.includes(k.id)).map((k) => k.id);
    return s.skins.length - before;
  }
  function crystalPrice(s, n) {
    const p = D.crystal.packs.find((x) => x.n === n);
    return p ? Math.round(D.crystal.price * topMoney(s) * n * (1 - p.off)) : Infinity;
  }
  const openCrystal = (s, n, rng) => Array.from({ length: n }, () => gainSkin(s, pick(D.crystal.odds, rng)));
  const buyCrystal = (s, n, rng) => (pay(s, crystalPrice(s, n)) ? openCrystal(s, n, rng) : null);

  /* ---------- 비밀 농장 ---------- */
  const seedOf = (id) => D.farm.seeds.find((k) => k.id === id), slotOf = (now) => Math.floor(now / 1000 / D.farm.every);
  const farmPrice = (s, n) => Math.round(n * topMoney(s));
  // 이번에 들어온 재고. 시각에서 정해져서 누구에게나 같다
  function seedStock(id, now = Date.now()) {
    let x = Math.imul(slotOf(now) ^ 0x5bd1e995, 0x9e3779b1) + Math.imul(D.farm.seeds.findIndex((k) => k.id === id) + 1, 0x85ebca6b);
    for (const k of [15, 13, 16]) { x ^= x >>> k; x = Math.imul(x, 0xc2b2ae35); }
    return pick(seedOf(id).stock, () => ((x ^ (x >>> 15)) >>> 0) / 4294967296);
  }
  const seedLeft = (s, id, now = Date.now()) => Math.max(0, seedStock(id, now) - (s.farm.slot === slotOf(now) ? s.farm.bought[id] || 0 : 0));
  const stockWait = (now = Date.now()) => (slotOf(now) + 1) * D.farm.every * 1000 - now; // 다음 재고까지(ms)
  function buySeed(s, id, now = Date.now()) {
    const seed = seedOf(id);
    if (!seed || !seedLeft(s, id, now) || !pay(s, farmPrice(s, seed.price))) return false;
    if (s.farm.slot !== slotOf(now)) { s.farm.slot = slotOf(now); s.farm.bought = {}; }
    s.farm.bought[id] = (s.farm.bought[id] || 0) + 1;
    s.farm.seeds[id] = (s.farm.seeds[id] || 0) + 1;
    return true;
  }
  function buyGear(s, id) {
    const g = has(D.farm.gear, id) && D.farm.gear[id];
    if (!g || s.farm[id] >= g.price.length || !pay(s, farmPrice(s, g.price[s.farm[id]]))) return false;
    s.farm[id]++;
    return true;
  }
  const gearCut = (s, id) => (s.farm[id] ? D.farm.gear[id].cut[s.farm[id] - 1] : 0);
  function plant(s, i, id, now = Date.now()) {
    if (!(i in s.farm.plots) || s.farm.plots[i] || !s.farm.seeds[id]) return false;
    if (!--s.farm.seeds[id]) delete s.farm.seeds[id];
    s.farm.plots[i] = { seed: id, at: now, dur: Math.round(seedOf(id).time * 1000 * (1 - gearCut(s, 'rain'))), wet: false };
    return true;
  }
  // k: 0~1 자란 정도, left: 남은 시간(ms)
  function growth(s, i, now = Date.now()) {
    const p = s.farm.plots[i];
    if (!p) return null;
    const left = Math.max(0, p.at + p.dur - now);
    return { left, k: left ? Math.min(1, Math.max(0, (now - p.at) / p.dur)) : 1, ready: !left };
  }
  function water(s, i, now = Date.now()) {
    const p = s.farm.plots[i], g = growth(s, i, now);
    if (!g || g.ready || p.wet || !s.farm.can) return false;
    p.wet = true; p.dur -= Math.round(g.left * gearCut(s, 'can'));
    return true;
  }
  // 다 자란 것을 거둔다. { seed, gift, ... }: money, char(add의 결과), axe, skin 가운데 하나. 씨앗은 gift에 있다. back, had: 이미 있는 도끼나 스킨이라 돈으로 받았다
  function harvest(s, i, rng = Math.random) {
    const p = s.farm.plots[i];
    if (!growth(s, i)?.ready) return null;
    const seed = seedOf(p.seed), gift = pick(seed.gifts.map((g) => [g, g.p]), rng), out = { seed: seed.id, gift };
    s.farm.plots[i] = null;
    if (gift.money) s.money += out.money = farmPrice(s, gift.money);
    if (gift.seed) s.farm.seeds[gift.seed] = (s.farm.seeds[gift.seed] || 0) + gift.n;
    if (gift.skin) { const r = gainSkin(s, gift.skin); if (r.money) Object.assign(out, { money: r.money, had: gift.skin }); else out.skin = gift.skin; }
    if (gift.axe) { if (s.axes.includes(gift.axe)) { s.money += out.money = farmPrice(s, seed.price); out.back = gift.axe; } else { gainAxe(s, gift.axe); out.axe = gift.axe; } }
    if (gift.rarity) { const open = D.biomes.map((b, k) => k).filter((k) => D.biomes[k].level <= s.level); out.char = add(s, charId(open[Math.floor(rng() * open.length)], gift.rarity)); }
    return out;
  }
  const openLucky = (s, n, rng, biome = s.biome) => Array.from({ length: n }, () => add(s, charId(biome, pick(D.lucky.odds, rng))));

  function spawnBox(s) {
    if (s.boxSpawned) return false;
    return (s.boxSpawned = true);
  }

  // 퓨즈 럭이 켜져 있으면 가장 낮은 등급을 뺀 나머지 확률이 2배
  function fusionOdds(s, ids) {
    if (ids.length !== 4) return null;
    const odds = D.fusion[Math.floor(ids.reduce((a, id) => a + D.chars[id].rarity, 0) / 4)];
    return odds ? (eventOn(s, 'fuse') ? lucky2(odds) : odds) : null;
  }
  function canFuse(s, ids) {
    const need = {};
    for (const id of ids) {
      if (!has(D.chars, id) || D.chars[id].rarity === 5) return false;
      need[id] = (need[id] || 0) + 1;
      if (need[id] > count(s, id)) return false;
    }
    return true;
  }
  function fuse(s, ids, rng = Math.random) {
    if (ids.length !== 4 || !canFuse(s, ids)) return null;
    const rarity = pick(fusionOdds(s, ids), rng);
    const biome = Math.floor(rng() * D.biomes.length); // 이어진 모든 지형에서 랜덤 (암흑 세계는 빼고)
    ids.forEach((id) => take(s, id, 1, false));
    s.stats.fuse++;
    return add(s, charId(biome, rarity));
  }

  // 낚시터가 열려 있을 때만 한 마리. 지형은 열린 지형 중 랜덤
  function fish(s, rng = Math.random) {
    if (!eventOn(s, 'fish')) return null;
    const open = D.biomes.filter((b) => b.level <= s.level).length;
    return add(s, charId(Math.floor(rng() * open), pick(D.fishing.odds, rng)));
  }

  // 걸어갈 수 있는 가장 먼 지형. 성난 농부 미니게임 중에는 잠겨 있어도 얼음까지 갈 수 있다.
  function maxZone(s) {
    const open = D.biomes.filter((b) => b.level <= s.level).length - 1;
    return eventOn(s, 'raid') ? Math.max(open, D.raid.prize[0]) : open;
  }
  // 성난 농부 한 줄: 농부가 서는 칸 번호 2~3개. 빈칸이 항상 1개 이상 남는다.
  function raidRow(rng = Math.random) {
    const lanes = Array.from({ length: D.raid.lanes }, (_, i) => i), n = rng() < 0.5 ? 2 : 3;
    while (lanes.length > n) lanes.splice(Math.floor(rng() * lanes.length), 1);
    return lanes;
  }
  // 신화 캐릭터를 데려왔다. 한 판에 한 번만 받는다.
  /* ---------- 통나무 대회 ----------
     모두 켜진 번호(on)에서 정해져서 누구의 화면에서나 똑같다. 시각은 켜진 뒤로 흐른 초 */
  const logBar = (phase) => { const k = phase % 2; return k < 1 ? 2 * k - 1 : 3 - 2 * k; }; // 막대 위의 자리 -1~1. phase: 지나간 횟수
  const logHit = (x) => (Math.abs(x) <= D.log.cut ? 'cut' : Math.abs(x) <= D.log.half ? 'half' : 'miss');
  const logPass = (combo) => Math.max(D.log.pass[1], D.log.pass[0] - D.log.pass[2] * combo);
  function logBest() { // 한 번도 안 빗나가고 가장 빨리 벴을 때의 기록
    let t = 0, n = 0;
    while ((t += logPass(n) * (1 - D.log.cut) / 2) < D.log.time) { n++; t += D.log.chop; }
    return n;
  }
  function logPlan(on) {
    let seed = on % 2147483647 || 1;
    const rng = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const { film, seats, count, time, tops } = D.log, adds = [...D.log.adds], up = (n) => 1 + Math.floor(rng() * n);
    for (let i = adds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [adds[i], adds[j]] = [adds[j], adds[i]]; }
    const best = logBest(), third = best + up(2), second = third + up(2), first = second + up(3);
    const rest = Array.from({ length: seats - tops.length }, () => 9 + Math.floor(rng() * (best - 13))).sort((a, b) => b - a);
    const full = film + adds.length, race = full + 1.5, go = race + count, done = go + time, end = done + 1.5;
    return { adds, full, race, go, done, show: end, reveal: [end + 6.5, end + 3, end + 1.3], end: end + 13, tops: tops.map((name, i) => ({ name, score: [first, second, third][i] })), rest };
  }
  // t초에 참가한 사람 수. 신청한 사람 화면에서는 자기가 바로 한 명으로 들어간다
  const logCount = (plan, t, joined) => Math.min(D.log.seats, plan.adds.slice(0, Math.max(0, Math.floor(t - D.log.film + 1e-6))).reduce((a, b) => a + b, 0) + (joined ? 1 : 0));
  // k: 대회가 얼마나 지났나(0~1). 그때까지 더 많이 벤 사람 수 + 1
  const logRank = (plan, cuts, k = 1) => 1 + [...plan.tops.map((w) => w.score), ...plan.rest.slice(0, -1)].filter((n) => Math.floor(n * k) > cuts).length;
  function raidWin(s) {
    if (!eventOn(s, 'raid')) return null;
    setEvent(s, 'raid', false);
    return add(s, charId(...D.raid.prize));
  }

  function travel(s, i, rng) {
    if (!D.lands[i] || D.lands[i].level > s.level) return false;
    if (i !== s.biome) { // 있던 지형의 손님은 그대로 기다리고, 가는 지형에서 기다리던 손님을 만난다
      if (s.order) s.lines[s.biome] = [s.order, ...s.queue];
      [s.order = null, ...s.queue] = s.lines[i] || [];
      delete s.lines[i]; s.biome = i; fillLine(s, rng);
    }
    return true;
  }

  function quest(s, id) {
    const q = D.quests.find((x) => x.id === id), got = s.quests[id] > 0;
    const top = D.biomes.filter((b) => b.level <= s.level).pop();
    const now = got ? q.base : Math.min(q.base, s.stats[id] - s.questFrom[id]);
    return { ...q, need: q.base, now, got, done: !got && now >= q.base, money: D.questMoney * top.money };
  }
  const DAY = 86400000, dayOf = (now) => Math.floor((now + 9 * 3600000) / DAY); // 한국 날짜
  const questsOver = (s) => D.quests.every((q) => s.quests[q.id] > 0);
  const refillLeft = (now = Date.now()) => (dayOf(now) + 1) * DAY - 9 * 3600000 - now; // 밤 12시까지(ms)
  // 다 깬 다음 날이 되면 새로 채운다
  function refillQuests(s, now = Date.now()) {
    if (!questsOver(s) || dayOf(now) <= s.questDay) return false;
    for (const q of D.quests) { s.quests[q.id] = 0; s.questFrom[q.id] = s.stats[q.id]; }
    s.questDay = 0;
    return true;
  }
  function claimQuest(s, id) {
    if (!D.quests.some((q) => q.id === id)) return null;
    const q = quest(s, id);
    if (!q.done) return null;
    s.quests[id] = 1; s.money += q.money;
    if (questsOver(s)) s.questDay = dayOf(Date.now());
    return q;
  }

  // 결과: 'used' | null(없는 코드) | { money, skins }
  function useCode(s, text, rng) {
    const code = String(text).trim().toUpperCase();
    if (!has(D.codes, code)) return null;
    if (s.codes.includes(code)) return 'used';
    s.codes.push(code);
    const { money = 0, crystal = 0 } = D.codes[code];
    s.money += money;
    return { money, skins: crystal ? openCrystal(s, crystal, rng) : [] };
  }

  // 화면 위쪽 카운트다운 글자. 끝나고 한참 지났으면 빈 글자
  function countdown(now = Date.now()) {
    const { text, at, show } = D.countdown, left = Math.ceil((at - now) / 1000);
    if (left <= 0) return left > -show ? `${text} NOW!` : '';
    return `${text} in:\n${Math.floor(left / 3600)}h ${Math.floor(left / 60) % 60}m ${left % 60}s`;
  }
  // 관리자가 만든 코드. 한 사람이 한 번만. 같은 이름으로 다시 만든 코드(at이 다름)는 새 코드로 본다
  function useGift(s, code, { char, at }) {
    if (!has(D.chars, char) || !Number.isFinite(at)) return null;
    if (has(s.gifts, code) && s.gifts[code] === at) return 'used';
    s.gifts[code] = at;
    return add(s, char);
  }

  /* ---------- 거래 ----------
     물건: ['char', 캐릭터 id, 특성 묶음, 개수] | ['axe', 번호] | ['skin', id]
     ['coin', 개수]는 예전 버전에서 올린 인피니티 코인. 새로 올릴 수는 없고, 받으면 돈이 된다 */
  // 서버나 저장에서 온 물건 목록을 검사한다. 이상하면 null
  function checkOffer(raw) {
    if (!Array.isArray(raw) || raw.length > D.trade.slots) return null;
    const many = (n) => Number.isInteger(n) && n > 0 && n <= 1e9, used = new Set(), out = [];
    for (const x of raw) {
      if (!Array.isArray(x)) return null;
      const [type, a, k, n] = x;
      let item = null;
      if (type === 'char' && typeof a === 'string' && has(D.chars, a) && (k === '' || KINDS.includes(k)) && many(n)) item = [type, a, k, n];
      if (type === 'axe' && Number.isInteger(a) && a > 0 && D.axes[a]) item = [type, a];
      if (type === 'skin' && D.skins.some((q) => q.id === a && q.money)) item = [type, a];
      if (type === 'coin' && many(a)) item = [type, a];
      const key = type === 'coin' ? type : [type, a, k].join();
      if (!item || used.has(key)) return null;
      used.add(key); out.push(item);
    }
    return out;
  }
  const owns = (s, [type, a, k, n]) => (type === 'char' ? ofKind(s, a, k) >= n : type === 'axe' ? s.axes.includes(a) : type === 'skin' && s.skins.includes(a));
  const hasOffer = (s, give) => give.every((x) => owns(s, x));
  // 이미 있어서 받을 수 없는 도끼나 스킨의 이름
  function cantReceive(s, get) {
    const x = get.find(([type, a]) => (type === 'axe' && s.axes.includes(a)) || (type === 'skin' && s.skins.includes(a)));
    return x ? (x[0] === 'axe' ? D.axes[x[1]] : D.skins.find((k) => k.id === x[1])).name : '';
  }
  // 올린 물건을 빼서 맡긴다. 받기만 할 때도(빈 목록) 거래 번호는 남겨서 꼭 마무리되게 한다
  function lockTrade(s, id, give) {
    if (s.trade || !hasOffer(s, give)) return false;
    for (const [type, a, k, n] of give) {
      if (type === 'char') {
        if (k && !(s.traits[a][k] -= n)) delete s.traits[a][k];
        if (s.traits[a] && !Object.keys(s.traits[a]).length) delete s.traits[a];
        if (!(s.bag[a] -= n)) delete s.bag[a];
      }
      if (type === 'axe') { s.axes = s.axes.filter((i) => i !== a); if (s.axe === a) s.axe = bestAxe(s); }
      if (type === 'skin') { s.skins = s.skins.filter((i) => i !== a); if (s.skin === a) s.skin = 'farmer'; }
    }
    s.trade = { id, give };
    return true;
  }
  // 맡긴 것을 비우면서 물건을 받는다. 거래가 끝났으면 상대 물건, 취소면 맡겼던 내 물건
  function endTrade(s, get) {
    if (!s.trade) return false;
    s.trade = null;
    for (const [type, a, k, n] of get) {
      if (type === 'char') {
        s.bag[a] = count(s, a) + n; s.seen[a] = true;
        if (k) (s.traits[a] = s.traits[a] || {})[k] = (s.traits[a][k] || 0) + n;
      }
      // 그사이에 같은 것이 생겼으면 상점 값만큼 받는다
      if (type === 'axe') { if (s.axes.includes(a)) s.money += D.axes[a].price; else gainAxe(s, a); }
      if (type === 'skin') { gainSkin(s, a); }
      if (type === 'coin') s.money += a * D.coinMoney * topMoney(s);
    }
    return true;
  }

  // 탈출 컷신이 나올 차례인 보스의 id. 없으면 ''
  const escaping = (s) => D.boss.beasts.find((b) => b.after && s.vials[b.after] && !s.out[b.id])?.id || '';
  const canFight = (s, b) => !!b.open || !!s.out[b.id];
  // 보스를 잡을 때마다 그 보스의 용액 1개
  function bossWin(s, id) {
    for (const o of [s.boss, s.vials]) o[id] = (o[id] || 0) + 1;
    return { n: s.boss[id], vials: s.vials[id], next: !!escaping(s) };
  }

  return { oldCoins, logBar, logHit, logPass, logBest, logPlan, logCount, logRank, bossWin, escaping, canFight, bestAxe, axeShop, ofKind, checkOffer, owns, hasOffer, cantReceive, lockTrade, endTrade, newState, restore, pick, charId, worth, count, traits, eventLeft, eventOn, setEvent, joinEvent, lasts, traitIds: TRAITS, aim, strike, snapPick, dropOdds, fish, maxZone, raidRow, raidWin, shake, collect, newOrder, reward, fillLine, fillLines, deliver, addXp, buyAxe, equipAxe, useSkin,
    crystalPrice, buyCrystal, giveGems, topMoney, farmPrice, seedStock, seedLeft, stockWait, buySeed, buyGear, plant, growth, water, harvest, spawnBox, fusionOdds, canFuse, fuse, travel, quest, claimQuest, questsOver, refillLeft, refillQuests, useCode, useGift, countdown, moneyBonus, secrets };
})();
