// 실행: node tests/logic.test.js
const assert = require('assert');
require('../js/data.js'); require('../js/logic.js');
const D = globalThis.DATA, L = globalThis.Logic;
const sum = (a) => a.reduce((x, y) => x + y, 0);
const near100 = (n, what) => assert(Math.abs(n - 100) < 1e-9, `${what} 확률 합 ${n}`);

// 통나무 대회: 누구의 화면에서나 같고, 1초에 1~2명씩 늘어 딱 20명, 1~3등은 늘 그 사람들이다
{
  const best = L.logBest(), firsts = new Set();
  for (let on = 1798700000000; on < 1798700000000 + 400 * 7919; on += 7919) {
    const p = L.logPlan(on), n = Array.from({ length: 40 }, (_, t) => L.logCount(p, t, false));
    assert.deepStrictEqual(p, L.logPlan(on));
    assert(n[16] === 0 && n[29] === 20 && n[39] === 20 && n.slice(17, 30).every((x, i) => [1, 2].includes(x - n[i + 16])), n.join());
    assert(L.logCount(p, 0, true) === 1 && L.logCount(p, 39, true) === 20);
    assert.deepStrictEqual(p.tops.map((w) => w.name), ['니엄# 개#', '내가고자라니', '내가고자새#']);
    assert(p.tops[0].score > p.tops[1].score && p.tops[1].score > p.tops[2].score && p.tops[2].score > best && p.rest.length === 17 && p.rest[0] < best);
    assert(L.logRank(p, best) === 4 && L.logRank(p, 0) === 20 && p.reveal[2] < p.reveal[1] && p.reveal[1] < p.reveal[0] && p.reveal[0] + 3 < p.end);
    assert(p.done - p.go === 30 && p.end <= D.events.log.time + 1e-9 && p.end > D.events.log.time - 3);
    firsts.add(p.tops[0].score + ',' + p.adds.join(''));
  }
  assert(firsts.size > 300 && best > 20 && best < 45, '가장 좋은 기록 ' + best);
  assert(L.logBar(0) === -1 && L.logBar(.5) === 0 && L.logBar(1) === 1 && L.logBar(1.5) === 0 && L.logHit(0) === 'cut' && L.logHit(-.3) === 'half' && L.logHit(.9) === 'miss');
  // 사람처럼 누르는 시각이 조금씩 어긋나면
  const play = (off) => { let t = 0, n = 0, c = 0, hurt = 0, from = 0; for (;;) { const pass = L.logPass(c); let ph = from; do ph = Math.floor(ph - .5) + 1.5; while (ph < from + .1); const at = ph + (Math.random() + Math.random() - 1) * off / pass; t += Math.max(.05, at - from) * pass; if (t > 30) return n; const h = L.logHit(L.logBar(Math.max(0, at))); from = at; if (h === 'miss') { c = 0; t += D.log.stun; } else { hurt += h === 'cut' ? 1 : .5; if (hurt >= 1) { n++; c = h === 'cut' ? c + 1 : 0; hurt = 0; from = 0; t += D.log.chop; } } } };
  console.log('통나무: 최고', best, '사람(어긋남 초):', [.05, .1, .2, .3].map((o) => o + '→' + Math.round(sum(Array.from({ length: 200 }, () => play(o))) / 200)).join(' '));
}
near100(sum(D.rarities.map((r) => r.drop)), '나무');
near100(sum(D.fishing.odds.map((o) => o[1])), '낚시');
near100(sum(D.lucky.odds.map((o) => o[1])), '럭키블럭');
near100(sum(D.crystal.odds.map((o) => o[1])), '크리스탈');
D.farm.seeds.forEach((k) => { near100(sum(k.gifts.map((g) => g.p)), k.name); near100(sum(k.stock.map((x) => x[1])), k.name + ' 재고'); });

// 크리스탈 럭키블럭: 보석 스킨만 나오고, 있는 것이 또 나오면 돈
{
  const s = L.newState(), gems = D.skins.filter((k) => k.gem);
  assert(gems.length === 5 && gems.filter((k) => k.myth).map((k) => k.id).join() === 'obsidian' && D.crystal.odds.find((o) => o[0] === 'obsidian')[1] === 0.4 && D.crystal.odds.every(([id]) => gems.some((k) => k.id === id)) && !L.useSkin(s, 'ruby') && s.skin === 'farmer');
  s.money = L.crystalPrice(s, 10);
  const got = L.buyCrystal(s, 10, () => 0.1); // 열 개 모두 수정 기사
  assert(got[0].money === 0 && got.slice(1).every((g) => g.skin === 'crystal' && g.money === 300) && s.money === 2700 && s.skins.join() === 'farmer,crystal');
  assert(L.useSkin(s, 'crystal') && s.skin === 'crystal' && L.restore(JSON.parse(JSON.stringify(s))).skin === 'crystal');
  const n = {}, t = Object.assign(L.newState(), { money: 1e12 }); for (let i = 0; i < 2000; i++) for (const g of L.buyCrystal(t, 10)) n[g.skin] = (n[g.skin] || 0) + 1;
  for (const [id, p] of D.crystal.odds) assert(Math.abs(n[id] / 200 - p) < 1.5, id + ' ' + n[id] / 200);
  assert(t.money === 1e12 - 2000 * L.crystalPrice(t, 10) + sum(gems.map((k) => (n[k.id] - 1) * k.money)));
  const mean = sum(D.crystal.odds.map(([id, p]) => p / 100 * gems.find((k) => k.id === id).money)); assert(mean < L.crystalPrice(t, 10) / 10, '중복만 나와도 돈이 안 불어난다 ' + mean);
  const rich = L.newState(); rich.level = D.biomes[7].level; rich.skins.push('crystal'); rich.money = L.crystalPrice(rich, 1); assert(L.buyCrystal(rich, 1, () => 0)[0].money === 300 * D.biomes[7].money && rich.money === 300 * D.biomes[7].money);
  assert(L.checkOffer([['skin', 'diamond']]) && !L.checkOffer([['skin', 'farmer']])); s.trade = { id: 'x', give: [] }; L.endTrade(s, [['skin', 'diamond'], ['skin', 'crystal']]); assert(s.skins.join() === 'farmer,crystal,diamond' && s.money === 3000);
}
// 없어진 인피니티 코인: 예전 기록의 코인은 한 번만 돈이 된다
{
  const a = L.restore({ money: 50, coins: 120, level: 1 }); assert(a.money === 50 + 3600 && !('coins' in a) && L.oldCoins({ coins: 120 }) === 120);
  const b = L.restore(JSON.parse(JSON.stringify(a))); assert(b.money === a.money && L.oldCoins(b) === 0, '다시 불러와도 또 안 바뀐다');
  assert(L.restore({ coins: 10, level: D.biomes[7].level }).money === 300 * D.biomes[7].money);
  for (const bad of ['9', -5, NaN, null, {}, Infinity]) assert(L.restore({ coins: bad, money: 7 }).money === 7 && L.oldCoins({ coins: bad }) === 0); assert(L.oldCoins(null) === 0);
  const t = L.restore({ trade: { id: 'q', give: [['coin', 20], ['char', 'green0', '', 2]] } }); assert(t.trade.give.length === 2 && L.endTrade(t, t.trade.give) && t.money === 600 && t.bag.green0 === 2, '맡겨 둔 코인은 돈으로 돌아온다');
  assert(!L.lockTrade(L.newState(), 'r', [['coin', 1]]) && L.useCode(L.newState(), 'COIN') === null && L.restore({ skins: ['astro'], skin: 'astro' }).skin === 'astro');
  const text = require('fs').readFileSync(__dirname + '/../js/main.js', 'utf8'); assert(!/s\.coins|pickCoin|D\.coin\b|D\.season/.test(text));
}
// 테스트 계정이 받는 보석 스킨
{
  const s = L.newState(); s.skins.push('cowboy'); assert(L.giveGems(s) === 5 && s.skins.join() === D.skins.filter((k) => k.gem || ['farmer', 'cowboy'].includes(k.id)).map((k) => k.id).join() && L.giveGems(s) === 0 && s.skin === 'farmer');
  assert(L.restore(JSON.parse(JSON.stringify(s))).skins.length === 7 && L.newState().skins.length === 1);
}
// 비밀 농장
{
  const T0 = 300000 * 6e6, [basic, year, admin] = D.farm.seeds, seen = {};
  for (const k of D.farm.seeds) { // 재고는 늘 0~5개이고 5분 동안 그대로다. 비중대로 나온다
    const list = Array.from({ length: 6000 }, (_, i) => L.seedStock(k.id, T0 + i * 300000)); seen[k.id] = list;
    assert(list.every((n) => Number.isInteger(n) && n >= 0 && n <= 5) && L.seedStock(k.id, T0 + 299999) === list[0]);
    for (const [n, p] of k.stock) assert(Math.abs(list.filter((x) => x === n).length / 60 - p) < 2.5, `${k.name} ${n}개 ${list.filter((x) => x === n).length / 60}`);
  }
  assert(seen.basic.filter((n, i) => n === seen.year[i]).length < 2500 && L.stockWait(T0) === 300000 && L.stockWait(T0 + 299000) === 1000);
  const s = L.newState(), at = (id, n) => T0 + seen[id].indexOf(n) * 300000, t3 = at('basic', 3); s.money = 1e9;
  assert(!L.buySeed(s, 'basic', at('basic', 0)) && !L.buySeed(s, 'nope', t3));
  assert(L.buySeed(s, 'basic', t3) && L.buySeed(s, 'basic', t3) && L.buySeed(s, 'basic', t3 + 1000) && !L.buySeed(s, 'basic', t3) && L.seedLeft(s, 'basic', t3) === 0 && s.farm.seeds.basic === 3 && s.money === 1e9 - 180);
  const again = L.restore(JSON.parse(JSON.stringify(s))); assert(!L.buySeed(again, 'basic', t3 + 200000) && again.farm.seeds.basic === 3, '새로고침해도 안 채워진다');
  const t5 = at('basic', 5); assert(L.seedLeft(s, 'basic', t5) === 5); const poor = L.newState(); assert(!L.buySeed(poor, 'basic', t5) && !poor.farm.seeds.basic);
  // 심기, 물, 스프링클러
  const now = Date.now();
  assert(!L.plant(s, 9, 'basic', now) && !L.plant(s, 0, 'year', now) && L.plant(s, 0, 'basic', now) && !L.plant(s, 0, 'basic', now) && s.farm.seeds.basic === 2);
  assert(L.growth(s, 0, now).left === 60000 && L.growth(s, 0, now + 30000).k === 0.5 && L.growth(s, 0, now + 60000).ready && !L.harvest(s, 0) && !L.water(s, 0, now) && L.growth(s, 1) === null && !L.harvest(s, 1));
  assert(L.buyGear(s, 'can') && s.farm.can === 1 && L.water(s, 0, now + 10000) && !L.water(s, 0, now + 11000) && L.growth(s, 0, now + 10000).left === 40000);
  assert(L.buyGear(s, 'rain') && L.buyGear(s, 'rain') && L.buyGear(s, 'rain') && !L.buyGear(s, 'rain') && !L.buyGear(s, 'constructor') && L.plant(s, 1, 'basic', now) && L.growth(s, 1, now).left === 33000);
  // 꺼져 있는 동안에도 자란다
  s.farm.plots[2] = { seed: 'admin', at: now - 1e7, dur: 900000, wet: false }; const back = L.restore(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(back.farm, s.farm); assert(L.growth(back, 2).ready);
  // 나오는 것마다 제대로 들어온다. 이미 있으면 돈
  for (const k of D.farm.seeds) {
    let p = 0;
    for (const g of k.gifts) {
      const f = L.newState(), again2 = () => { f.farm.plots[0] = { seed: k.id, at: 0, dur: 1, wet: false }; return L.harvest(f, 0, () => (p + g.p / 2) / 100); }, a = again2(), m = f.money, b = again2(); p += g.p;
      assert(a.gift === g && !f.farm.plots[0]);
      if (g.money) assert(f.money === 2 * g.money); if (g.seed) assert(f.farm.seeds[g.seed] === 2 * g.n && f.money === 0);
      if (g.axe) assert(f.axes.includes(g.axe) && a.axe === g.axe && b.back === g.axe && f.money - m === k.price);
      if (g.skin) assert(f.skins.includes(g.skin) && a.skin === g.skin && b.had === g.skin && f.money - m === D.skins.find((x) => x.id === g.skin).money);
      if (g.rarity) assert(D.chars[a.char.id].rarity === g.rarity && a.char.id.startsWith('green') && f.bag[a.char.id] === 2);
    }
    const worth = sum(k.gifts.map((g) => g.p / 100 * (g.money || (g.axe ? k.price : g.rarity ? D.rarities[g.rarity].value : g.seed ? g.n * D.farm.seeds.find((x) => x.id === g.seed).price : D.skins.find((x) => x.id === g.skin).money)))); // 씨앗만 사서 돈이 불어나지 않는다
    assert(worth < k.price, `${k.name} 평균 ${worth} / 값 ${k.price}`); console.log(k.name, '값', k.price, '평균 돈', Math.round(worth));
  }
  for (const bad of [null, 5, 'x', [], { plots: 'x', seeds: 3, can: 99, rain: -1 }, { plots: [{ seed: 'nope', at: 1 }, { seed: 'basic' }, { seed: 'basic', at: 9e15, dur: 9e15 }], bought: { basic: -5 }, slot: 'a' }]) {
    const f = L.restore({ farm: bad }).farm; assert(f.plots.length === 9 && f.can <= 3 && f.rain === 0 && f.slot === 0 && !f.bought.basic && !f.plots[0] && !f.plots[1] && (!f.plots[2] || (f.plots[2].dur === 60000 && f.plots[2].at <= Date.now())));
  }
  assert(L.restore({ money: 5 }).farm.plots.length === 9 && basic && year && admin);
}
D.fusion.forEach((f, i) => near100(sum(f.map((o) => o[1])), '합성' + i));
assert.deepStrictEqual(D.biomes.map((b) => b.name), ['초록', '불꽃', '썩은', '번개', '얼음', '방사능', '해초', '우주']);
assert.strictEqual(Object.keys(D.chars).length, 54);

// 저장 칸과 아이디
{
  const box = {};
  globalThis.localStorage = { getItem: (k) => (k in box ? box[k] : null), setItem: (k, v) => { box[k] = String(v); }, removeItem: (k) => { delete box[k]; } };
  box['deliver-or-die-2'] = '{"money":7}';
  require('../js/save.js'); require('../js/cloud.js');
  const V = globalThis.Save, C = globalThis.Cloud;
  assert.strictEqual(V.load().money, 7, '예전 저장은 게스트 칸');
  V.use({ uid: 'u1', name: '농부' }); assert.strictEqual(V.load(), null);
  V.save({ money: 1 }); assert(V.meta().dirty && box['deliver-or-die-2'] === '{"money":7}', '계정 저장이 게스트 칸을 안 건드린다');
  const sent = V.text(); V.synced(sent, 1); assert(!V.meta().dirty && V.meta().rev === 1);
  V.save({ money: 1 }); assert(!V.meta().dirty, '안 바뀌면 다시 안 올린다');
  V.save({ money: 2 }); V.synced(sent, 2); assert(V.meta().dirty, '올리는 사이에 바뀐 것은 남는다');
  V.use({ uid: 'u2', name: 'b' }); assert(V.load() === null && V.meta().rev === 0);
  V.use({ uid: 'u1', name: '농부' }); assert(V.load().money === 2 && V.meta().dirty && V.meta().rev === 2);
  V.use(null); assert.strictEqual(V.load().money, 7); V.clearGuest(); assert.strictEqual(V.load(), null);
  V.save({ money: 9 }); assert(V.load().money === 9 && !('deliver-or-die-2' in box), '게스트는 기억만 하고 저장하지 않는다');
  assert(!V.seen('login')); V.see('login'); assert(V.seen('login') && !V.seen('guide'));
  box['deliver-or-die-2'] = '{깨짐'; V.use(null); assert.strictEqual(L.restore(V.load()).level, 1);
  assert(C.cleanName(' Panda1 ') === 'panda1' && C.cleanName('농부킹') === '농부킹' && !C.cleanName('a') && !C.cleanName('<b>x') && !C.cleanName('가나다라마바사아자'));
  for (const n of ['ab', '가나다라마바사아', 'x9농부']) { assert.strictEqual(C.toName(C.toEmail(n)), n); assert(C.toEmail(n).split('@')[0].length <= 64); }
  assert.strictEqual(C.toName('zz@x'), '플레이어');
  const e = L.newState(), now = Date.now();
  assert(L.joinEvent(e, 'luck', now + 5000, now) && e.events.luck === now + 5000);
  L.joinEvent(e, 'raid', now + 9e9, now); assert.strictEqual(e.events.raid, now + 180000, '너무 긴 시간은 자른다');
  assert(!L.joinEvent(e, 'luck', now - 1, now) && !L.joinEvent(e, 'luck', undefined, now) && e.events.luck === 0 && !L.joinEvent(e, 'nope', now + 1, now));
  assert.strictEqual(L.restore({ raidWon: 123 }).raidWon, 123);
}

let s = L.newState();
assert(!L.buyAxe(s) && s.axe === 0); assert.strictEqual(L.buyCrystal(s, 1), null);
assert(!L.useSkin(s, 'cowboy') && s.skin === 'farmer');
s.money = 400; assert(L.buyAxe(s) && s.axe === 1 && s.money === 0);
assert(L.equipAxe(s, 0) && !L.equipAxe(s, 2));
s.skins.push('cowboy'); assert(L.useSkin(s, 'cowboy') && L.useSkin(s, 'farmer') && L.useSkin(s, 'cowboy') && s.skin === 'cowboy' && !L.useSkin(s, 'nope'));
assert(L.spawnBox(s) && !L.spawnBox(s));
assert.strictEqual(L.buyCrystal(Object.assign(L.newState(), { money: 1e6 }), 10).length, 10);

s = L.newState(); s.bag = { green0: 3 };
assert.strictEqual(L.fuse(s, Array(4).fill('green0')), null); assert.strictEqual(s.bag.green0, 3);
s.bag.green0 = 5; const f = L.fuse(s, Array(4).fill('green0'), () => 0.6);
assert.strictEqual(f.id, 'ice1', '퓨즈는 모든 지형에서 랜덤'); assert.deepStrictEqual(s.bag, { green0: 1, ice1: 1 });
{ const got = new Set(); for (let i = 0; i < 400; i++) { s.bag = { green0: 4 }; got.add(D.chars[L.fuse(s, Array(4).fill('green0')).id].biome); } assert.strictEqual(got.size, 8); }
s.bag = { green5: 4 }; assert.strictEqual(L.fuse(s, Array(4).fill('green5')), null);

s = L.newState(); s.order = { id: 'green0', n: 2, look: 0 }; s.bag = { green0: 1 };
assert.strictEqual(L.deliver(s), null);
s.bag.green0 = 2; const d = L.deliver(s);
assert(d.money === 20 && s.money === 20 && s.xp === 10 && !s.bag.green0 && s.stats.deliver === 1 && s.order);
assert(s.queue.length === 4);
{ const next = s.queue[0], third = s.queue[1]; L.newOrder(s); assert(s.order === next && s.queue[0] === third && s.queue.length === 4, '줄이 한 칸 당겨짐'); }
{ const t = L.newState(), g = L.shake(t, { x: 5, y: 6 }, () => 0); assert(g.id === 'green0' && g.xp === 1 && t.xp === 1, '흔들어도 경험치'); t.xp = D.xpNeed(1) - 1; assert(L.shake(t, { x: 5, y: 6 }, () => 0).levels === 1);
  assert(!t.bag.green0 && t.ground.length === 2, '줍기 전에는 인벤토리에 없음');
  const item = t.ground[0]; assert(L.collect(t, item).isNew && t.bag.green0 === 1 && L.collect(t, item) === null && t.ground.length === 1);
  for (let i = 0; i < 60; i++) L.shake(t, { x: 1, y: 1 }, () => 0);
  assert(t.ground.length === 40 && t.bag.green0 === 22, '넘치면 자동으로 줍기');
  t.ground.push({ id: 'block', biome: 0, x: 1, y: 1 }); // 전에 사 둔 해적 럭키블럭
  assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(t))).ground, t.ground);
  const block = t.ground.find((g) => g.id === 'block'); assert(D.chars[L.collect(t, block).id].rarity >= 1 && L.collect(t, block) === null); }
assert(!L.travel(s, 1)); const up = L.addXp(s, D.xpNeed(1) + D.xpNeed(2) + D.xpNeed(3)); assert(up.unlocked[0].name === '불꽃' && L.travel(s, 1));
for (let i = 0; i < 5000; i++) assert(D.chars[L.newOrder(s).id].rarity < 5);
s = L.newState(); L.newOrder(s);
assert(L.claimQuest(s, 'fuse') === null && L.claimQuest(s, 'coin') === null && D.quests.length === 3); s.stats.fuse = 3;
assert(L.claimQuest(s, 'fuse') && s.money === 100 && !L.claimQuest(s, 'fuse') && L.quest(s, 'fuse').got);
{ // 다 깨면 다음 날 새로 채워진다
  const real = Date.now; let now = Date.parse('2027-01-01T23:59:00+09:00'); Date.now = () => now;
  const t = L.newState(); t.stats = { shake: 25, deliver: 8, fuse: 3 };
  ['shake', 'deliver'].forEach((id) => assert(L.claimQuest(t, id)));
  now += 3 * 86400000; assert(!L.refillQuests(t) && t.quests.shake === 1, '덜 깼으면 그대로');
  assert(L.claimQuest(t, 'fuse') && L.questsOver(t) && !L.refillQuests(t) && L.refillLeft() === 60000 && L.restore(JSON.parse(JSON.stringify(t))).questDay === t.questDay);
  t.stats.shake += 9; now += 60000; const r = L.restore(JSON.parse(JSON.stringify(t)));
  assert(L.refillQuests(r) && !L.refillQuests(r) && L.quest(r, 'shake').now === 0 && !L.claimQuest(r, 'shake'), '밤 12시에 0부터');
  r.stats.shake += 20; assert(L.claimQuest(r, 'shake') && !L.questsOver(r));
  const old = L.restore({ stats: { shake: 70, deliver: 5, coin: 9 }, quests: { shake: 2 } }); assert(L.quest(old, 'shake').now === 10 && L.quest(old, 'deliver').now === 5, '예전 저장은 하던 만큼 이어진다');
  Date.now = real;
}
assert(L.useCode(s, ' 농부 ').money === 500 && L.useCode(s, '농부') === 'used' && L.useCode(s, 'constructor') === null);
assert(L.useCode(s, '납품').skins.length === 1);
{ // 카운트다운
  const at = Date.parse('2027-01-01T01:00:00Z'); // 한국 시간 1월 1일 아침 10시
  assert.strictEqual(L.countdown(at - (15 * 3600 + 3 * 60 + 20) * 1000), 'New year AA in:\n15h 3m 20s');
  assert(L.countdown(at - 1) === 'New year AA in:\n0h 0m 1s' && L.countdown(at) === '' && L.countdown(at + 3600e3) === '');
}
{ // 관리자가 만든 코드
  const g = L.newState(), code = { char: 'ice4', at: 100 };
  assert(L.useGift(g, 'CONSTRUCTOR', code).id === 'ice4' && g.bag.ice4 === 1);
  assert(L.useGift(g, 'CONSTRUCTOR', code) === 'used' && g.bag.ice4 === 1, '한 번만');
  assert(L.useGift(g, 'CONSTRUCTOR', { char: 'ice4', at: 200 }).id && g.bag.ice4 === 2, '다시 만든 코드는 새 코드');
  assert(L.useGift(g, 'X1', { char: 'toString', at: 1 }) === null && L.useGift(g, 'X1', { char: 'ice4' }) === null && !g.gifts.X1);
  assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(g))).gifts, { CONSTRUCTOR: 200 });
  assert.deepStrictEqual(L.restore({ gifts: { '<b>': 1, OK: 'x', YES: 3 } }).gifts, { YES: 3 });
  assert(Cloud.cleanCode(' abc가1 ') === 'ABC가1' && !Cloud.cleanCode('a') && !Cloud.cleanCode('a/b') && !Cloud.cleanCode('__x__'));
  assert(require('fs').readFileSync(__dirname + '/../firestore.rules', 'utf8').includes(`'${Cloud.toEmail('weqwxe3')}'`), '규칙의 관리자 이메일');
}

{ // 지형마다 줄이 따로 있고, 다녀와도 그대로 기다린다
  const t = L.newState(); L.fillLine(t); L.fillLines(t); assert(!Object.keys(t.lines).length, '잠긴 지형에는 손님이 없다');
  t.level = 8; L.fillLines(t); const green = [t.order, ...t.queue], fire = [...t.lines[1]];
  assert(fire.length === 5 && L.travel(t, 1) && t.order === fire[0] && t.queue[3] === fire[4] && !t.lines[1]);
  assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(t))).lines, JSON.parse(JSON.stringify(t.lines)));
  L.travel(t, 0); assert([t.order, ...t.queue].every((o, i) => o === green[i]) && t.lines[1][0] === fire[0], '돌아오면 같은 손님');
  assert.deepStrictEqual(L.restore({ level: 8, lines: { 1: [{ id: 'x' }, 3], 2: 'a' } }).lines, { 1: [] });
}

{ // 특성
  const real = Date.now; let now = 1e12; Date.now = () => now;
  const t = L.newState(), at = { x: 1, y: 1 }, yes = () => 0.149, no = () => 0.15;
  const sell = (n) => { t.order = { id: 'green0', n, look: 0 }; return L.deliver(t); };
  for (let i = 0; i < 4; i++) L.shake(t, at, () => 0);
  const [g1, g2, g3, g4] = t.ground;
  assert(!L.strike(t, g1, 'meteor'), '정하기 전에는 안 붙는다');
  L.aim([g1], 'meteor', yes); L.aim([g1, g2], 'rainbow', yes); assert(L.strike(t, g1, 'meteor') && L.strike(t, g1, 'rainbow') && L.strike(t, g2, 'rainbow') && !L.strike(t, g2, 'rainbow'));
  assert(!L.aim([g3], 'meteor', no).length && !L.aim([g3], 'meteor', yes).length && !L.strike(t, g3, 'meteor') && g3.rainbow === undefined, '한 번만 굴린다');
  assert(L.aim([g4], 'crab', yes)[0] === g4 && L.aim([g4], 'crab', no)[0] === g4 && !L.aim([{ id: 'block' }], 'crab', yes).length);
  assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(t))).ground, t.ground, '새로고침해도 다시 못 굴린다');
  [g1, g2, g3, g4].forEach((g) => L.collect(t, g)); assert(!L.strike(t, g4, 'crab'), '맞기 전에 주우면 안 붙는다');
  assert.deepStrictEqual(t.traits, { green0: { mr: 1, r: 1 } }); assert.deepStrictEqual(L.traits(t, 'green0'), { meteor: 1, rainbow: 2, extinct: 0, newyear: 0, crab: 0, honey: 0, rip: 0 });
  assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(t))).traits, t.traits);
  t.bag.green0 = 7; L.fuse(t, Array(4).fill('green0'), () => 0.999); assert(t.bag.green0 === 3 && L.traits(t, 'green0').rainbow === 2, '퓨즈에는 나중에');
  const one = sell(1), two = sell(2); assert(one.money === 40 && one.boost === 4 && two.money === 30 && two.boost === 1.5 && !t.traits.green0, '둘 다 4배, 하나 2배');
  t.bag.green0 = 4; t.traits.green0 = { m: 3 }; L.fuse(t, Array(4).fill('green0')); assert(!t.traits.green0);
  t.bag.green0 = 3; t.traits.green0 = { mrenc: 1, nc: 1 }; assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(t))).traits, t.traits);
  assert(sell(1).boost === 32 && sell(1).boost === 4 && sell(1).boost === 1, '다섯 개면 32배, 많이 붙은 것부터');
  t.bag.green0 = 1; t.traits.green0 = { mrenchx: 1 }; assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(t))).traits, t.traits); assert(sell(1).boost === 128, '일곱 개면 128배');
  const seenPick = {}; for (let i = 0; i < 500; i++) { const p = L.snapPick(); assert(p.length === 3 && new Set(p).size === 3 && p.every((k) => D.events[k].mark)); p.forEach((k) => { seenPick[k] = 1; }); } assert(Object.keys(seenPick).length === 7);
  assert(new Set(L.traitIds.map((k) => D.events[k].mark)).size === 7);
  let hit = 0; for (let i = 0; i < 20000; i++) { const x = { id: 'green0' }; t.ground = [x]; L.aim([x], 'extinct'); L.aim([x], 'extinct'); hit += L.strike(t, x, 'extinct'); } assert(Math.abs(hit / 20000 - 0.15) < 0.012);
  assert(!L.setEvent(t, 'constructor') && L.setEvent(t, 'rainbow', true) && L.eventLeft(t, 'rainbow') === 600000);
  const ids = [0, 1, 2, 3, 4].map((r) => Array(4).fill('green' + r)), base = ids.map((x) => L.fusionOdds(t, x));
  L.setEvent(t, 'fuse', true);
  ids.forEach((x, i) => { const o = L.fusionOdds(t, x); near100(sum(o.map((y) => y[1])), '퓨즈 럭' + i); assert(o[0][1] > 0 && o.slice(1).every((y, k) => y[1] === base[i][k + 1][1] * 2)); });
  assert(L.dropOdds(t)[0][1] === 60); L.setEvent(t, 'luck', true); near100(sum(L.dropOdds(t).map((o) => o[1])), '서버 럭'); assert(L.dropOdds(t)[0][1] === 20 && L.dropOdds(t)[5][1] === 0.1);
  assert.strictEqual(L.fish(t), null, '낚시터가 닫힘'); L.setEvent(t, 'fish', true); t.level = 4; t.bag = {};
  for (let i = 0; i < 300; i++) L.fish(t); assert(sum(Object.values(t.bag)) === 300 && Object.keys(t.bag).every((id) => D.chars[id].biome < 2), '열린 지형만');
  assert(L.restore(t).events.fuse === t.events.fuse && L.restore({ events: { fuse: 1e300 } }).events.fuse === now + 600000);
  assert.deepStrictEqual(L.restore({ bag: { green0: 2 }, meteor: { green0: 9, x: 1 } }).traits, { green0: { m: 2 } }, '예전 저장');
  assert.deepStrictEqual(L.restore({ bag: { green0: 2 }, traits: { green0: { mr: 1, m: 5, r: 5, z: 1 }, green1: { m: 1 } } }).traits, { green0: { mr: 1, m: 1 } });
  now += 600000; assert(!L.eventOn(t, 'rainbow') && L.fusionOdds(t, ids[0]) === D.fusion[0] && L.fish(t) === null && L.restore(t).events.fuse === 0, '10분 뒤 끝');
  { // 성난 농부 미니게임
    const r = L.newState(); assert(L.maxZone(r) === 0 && L.raidWin(r) === null); L.setEvent(r, 'raid', true);
    assert(L.eventLeft(r, 'raid') === 180000 && L.maxZone(r) === 4 && L.restore(r).events.raid === r.events.raid && !L.travel(r, 4), '갈 수는 있지만 열린 건 아님');
    r.level = 50; assert(L.maxZone(r) === 7); r.level = 1;
    const sizes = new Set(), used = new Set(); for (let i = 0; i < 2000; i++) { const x = L.raidRow(); sizes.add(x.length); x.forEach((k) => used.add(k)); assert(new Set(x).size === x.length && x.every((k) => k >= 0 && k < 4)); }
    assert.deepStrictEqual([[...sizes].sort(), used.size], [[2, 3], 4]);
    const win = L.raidWin(r); assert(win.id === 'ice4' && D.chars[win.id].rarity === 4 && r.bag.ice4 === 1 && L.raidWin(r) === null && r.bag.ice4 === 1 && L.maxZone(r) === 0, '한 번만');
    L.setEvent(r, 'raid', true); now += 180000; assert(!L.eventOn(r, 'raid') && L.raidWin(r) === null, '3분 뒤 끝');
  }
  Date.now = real;
}
// 손님은 서 있는 지형의 캐릭터만 주문한다 (다른 지형 캐릭터를 가지고 있어도, 예전 저장이어도)
{
  const t = L.newState(); t.level = 50; for (const id in D.chars) t.bag[id] = 5;
  const ok = () => assert([[t.biome, [t.order, ...t.queue]], ...Object.entries(t.lines)].every(([i, line]) => line.length === 5 && line.every((o) => D.chars[o.id].biome === Number(i))), '그 지형 캐릭터만');
  for (let i = 0; i < D.lands.length; i++) { assert(L.travel(t, i)); L.fillLines(t); for (let k = 0; k < 60; k++) L.newOrder(t); ok(); }
  const o = (id) => ({ id, n: 1, look: 0 }), r = L.restore({ level: 20, biome: 1, order: o('green0'), queue: [o('fire2'), o('sea1')], lines: { 0: [o('ice1'), o('green3')] } });
  assert(!r.order && r.queue.length === 1 && r.queue[0].id === 'fire2' && r.lines[0].length === 1); L.fillLine(r); L.fillLines(r); assert(r.order.id === 'fire2' && r.queue.length === 4 && r.queue.every((x) => D.chars[x.id].biome === 1));
}
for (const bad of [null, 5, {}, { money: 'x', level: -3, biome: 99, bag: { nope: 3, green0: NaN }, order: { id: 'constructor' }, skins: 1, axe: 4 }])
  assert.deepStrictEqual(L.restore(bad), L.newState());
const full = L.restore(JSON.parse(JSON.stringify(s))); assert.deepStrictEqual(full, s);

// 보스: 잡을 때마다 용액 1개, 저장과 예전 저장
{
  const s = L.newState();
  for (let i = 1; i <= 65; i++) assert.deepStrictEqual(L.bossWin(s, 'monkey'), { n: i, vials: i, next: true });
  const ape = D.boss.beasts.find((b) => b.id === 'gorilla'); assert(!L.canFight(s, ape));
  assert.strictEqual(L.escaping(s), 'gorilla'); s.out.gorilla = true; assert(L.canFight(s, ape) && !L.escaping(s));
  // 고릴라 → 크라켄 → 드래곤
  const beast = (id) => D.boss.beasts.find((b) => b.id === id);
  for (const [won, next] of [['gorilla', 'kraken'], ['kraken', 'dragon']]) {
    assert(!L.canFight(s, beast(next))); assert.deepStrictEqual(L.bossWin(s, won), { n: 1, vials: 1, next: true }); assert.strictEqual(L.escaping(s), next); 
    s.out[next] = true; assert(L.canFight(s, beast(next)) && !L.escaping(s));
  }
  assert.deepStrictEqual(L.bossWin(s, 'dragon'), { n: 1, vials: 1, next: false }); assert(!L.escaping(s) && !L.canFight(s, beast('spider')));
  const again = L.restore(JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual([again.boss, again.vials, again.out], [{ monkey: 65, gorilla: 1, kraken: 1, dragon: 1 }, { monkey: 65, gorilla: 1, kraken: 1, dragon: 1 }, { gorilla: true, kraken: true, dragon: true }]);
  const yellow = L.restore({ boss: { monkey: 9 }, vials: 4 }); assert.deepStrictEqual([yellow.vials, yellow.out, L.escaping(yellow)], [{ monkey: 4 }, {}, 'gorilla']); // 용액이 숫자 하나였던 저장
  const ready = L.restore({ vials: { monkey: 4, gorilla: 1 }, freed: true, out: { spider: true, x: true } }); assert.deepStrictEqual([ready.out, L.escaping(ready)], [{ gorilla: true }, 'kraken']); // 고릴라까지 잡아 둔 예전 저장
  const old = JSON.parse(JSON.stringify(s)); delete old.boss; delete old.vials;
  assert.deepStrictEqual([L.restore(old).boss, L.restore(old).vials], [{}, {}]);
  assert.deepStrictEqual(L.restore({ boss: { monkey: -3, x: 9 }, vials: 'a' }).boss, {});
}
// 보스전 규칙: 가만히 있으면 지고, 표시 밖에서는 안 맞고, 지거나 이기면 끝난다
{
  require('../js/boss.js');
  const Boss = globalThis.Boss;
  for (let n = 0; n < 80; n++) {
    const g = Boss.fight(n % 2 ? 'gorilla' : 'monkey', n % 5); let wins = 0, loses = 0;
    while (!g.over && g.time < 200) {
      const marks = g.marks.map((m) => ({ ...m })), shots = g.shots.map((b) => ({ ...b })), rolling = g.foe.st === 'roll', hp = g.me.hp;
      const ev = g.step({});
      wins += ev.filter((e) => e.type === 'ko').length; loses += ev.filter((e) => e.type === 'lose').length;
      if (g.me.hp < hp) assert(rolling || marks.some((m) => m.id !== 'roll' && g.inside({ ...m, r: (m.r || 0) + 0.4, r0: (m.r0 || 0) - 0.4, w: (m.w || 0) + 0.3 })) || shots.some((b) => Math.hypot(b.x - g.me.x, b.z - g.me.z) < 1.2), '표시 밖에서 맞았다');
    }
    assert.strictEqual(g.over, 'lose'); assert.deepStrictEqual([wins, loses], [0, 1]);
  }
  for (const id of ['monkey', 'gorilla']) {
  const g = Boss.fight(id, 0); let ko = 0; // 연타해서 이기면 딱 한 번만 KO
  for (let i = 0; i < 20000 && g.over !== 'win'; i++) { g.me.hp = 100; for (const e of g.step({ hit: true, ult: true, x: Math.sign(g.foe.x - g.me.x), z: Math.sign(g.foe.z - g.me.z) })) ko += e.type === 'ko'; }
  for (let i = 0; i < 300; i++) for (const e of g.step({ hit: true })) ko += e.type === 'ko';
  assert.strictEqual(ko, 1);
  }
}

// 암흑 세계: 이어진 지형이 아니고, 돈은 내가 연 최고 지형의 2배
{
  const DARK = D.biomes.length; assert(D.lands.length === DARK + 1 && D.lands[DARK].id === 'dark' && D.chars.dark5.biome === DARK);
  for (const [level, top] of [[1, 0], [4, 1], [43, 7], [1000, 7]]) {
    const d = L.newState(); d.level = level; L.fillLine(d);
    assert(L.travel(d, DARK) && d.biome === DARK && d.queue.length === D.line - 1, '레벨과 상관없이 간다');
    const a = L.reward(d, { id: 'dark2', n: 2 }), b = L.reward(d, { id: L.charId(top, 2), n: 2 });
    assert(a.money === b.money * 2 && a.xp === b.xp, '최고 지형의 2배');
    assert(L.crystalPrice(d, 1) === 1600 * D.biomes[top].money && L.crystalPrice(d, 10) === 12800 * D.biomes[top].money && L.crystalPrice(d, 2) === Infinity);
    const r = L.shake(d, { x: 200, y: 7000 }); assert(r.id.startsWith('dark') && d.ground[0].biome === DARK);
    L.fillLines(d); assert(d.lines[0].length === D.line && !d.lines[DARK]);
    assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(d))), d, '암흑 세계에서 저장');
    L.travel(d, 0); assert(d.lines[DARK].length === D.line); assert.deepStrictEqual(L.restore(JSON.parse(JSON.stringify(d))), d);
    assert(L.maxZone(d) === top && L.quest(d, 'shake').money === D.questMoney * D.biomes[top].money);
    L.setEvent(d, 'fish', true); d.bag.dark0 = 8000;
    for (let i = 0; i < 2000; i++) { assert(!L.fish(d).id.startsWith('dark')); assert(!L.fuse(d, ['dark0', 'dark0', 'dark0', 'dark0']).id.startsWith('dark')); }
  }
  assert.strictEqual(L.restore({ level: 50, biome: 7 }).biome, 7); assert(!L.travel(L.newState(), 9) && !L.travel(L.newState(), 7));
}
{ // 거래: 어떤 순서로 맡기고 끝내도 물건의 합이 그대로다
  const rnd = (n) => Math.floor(Math.random() * n), ids = Object.keys(D.chars), all = (list) => {
    const sum = {}, add = (k, n) => { sum[k] = (sum[k] || 0) + n; if (!sum[k]) delete sum[k]; };
    for (const p of list) {
      for (const id in p.bag) { add(id, L.ofKind(p, id, '')); for (const k in p.traits[id]) add(id + k, p.traits[id][k]); }
      p.axes.forEach((i) => i && add('axe' + i, 1)); p.skins.forEach((i) => i !== 'farmer' && add('skin' + i, 1));
      for (const [t, a, k, n] of p.trade?.give || []) add(t === 'char' ? a + k : t + a, t === 'char' ? n : 1);
    }
    return sum;
  };
  const make = (axes, skins) => { const p = L.newState(); p.axes = axes; p.axe = axes[axes.length - 1]; p.skins = ['farmer', ...skins]; p.skin = p.skins[p.skins.length - 1]; for (let i = 0; i < 6; i++) { const id = ids[rnd(54)]; p.bag[id] = 5; p.traits[id] = { m: 1, mr: 2 }; p.seen[id] = true; } return p; };
  const offer = (p) => {
    const out = []; for (const id of Object.keys(p.bag).slice(0, 3)) for (const k of ['', 'm', 'mr']) { const n = L.ofKind(p, id, k); if (n && rnd(2) && out.length < 5) out.push(['char', id, k, 1 + rnd(n)]); }
    if (rnd(2) && p.axes.length > 1) out.push(['axe', p.axes[1 + rnd(p.axes.length - 1)]]); if (rnd(2) && p.skins.length > 1) out.push(['skin', p.skins[1]]);
    return out;
  };
  const copy = (p) => L.restore(JSON.parse(JSON.stringify(p))); // 새로고침
  for (let run = 0; run < 40; run++) {
    let pair = [make([0, 1, 2], ['cowboy']), make([0, 3, 4], ['wizard'])]; const before = all(pair);
    for (let i = 0; i < 60; i++) {
      const give = pair.map(offer), can = !L.cantReceive(pair[0], give[1]) && !L.cantReceive(pair[1], give[0]);
      assert(give.every((g) => L.checkOffer(JSON.parse(JSON.stringify(g)))));
      pair.forEach((p, k) => assert(L.lockTrade(p, 'x' + i, give[k]) && !L.lockTrade(p, 'y', give[k])));
      assert.deepStrictEqual(all(pair), before); if (rnd(2)) { const was = JSON.parse(JSON.stringify(pair)); pair = pair.map(copy); assert.deepStrictEqual(pair, was, '맡긴 채 새로고침'); }
      const done = can && rnd(3); pair.forEach((p, k) => assert(L.endTrade(p, done ? give[1 - k] : give[k]) && !L.endTrade(p, give[1 - k])));
      assert.deepStrictEqual(all(pair), before); for (const p of pair) { assert(p.axes.includes(p.axe) && p.skins.includes(p.skin) && !p.trade); for (const id in p.bag) assert(L.ofKind(p, id, '') >= 0); }
    }
  }
  const t = L.newState(); t.bag.ice4 = 2;
  for (const bad of [[['char', 'ice4', '', 3]], [['coin', 6]], [['axe', 1]], [['skin', 'astro']]]) assert(L.checkOffer(bad) && !L.lockTrade(t, 'a', bad) && !t.trade && t.bag.ice4 === 2);
  for (const bad of [null, {}, 'x', [1], [['char', 'constructor', '', 1]], [['char', 'ice4', 'zz', 1]], [['char', 'ice4', '', 0.5]], [['char', 'ice4', '', -1]], [['char', ['ice4'], '', 1]], [['axe', 0]], [['axe', 9]], [['axe', '1']], [['skin', 'farmer']], [['coin', 0]], [['coin', 1], ['coin', 2]], [['char', 'ice4', '', 1], ['char', 'ice4', '', 1]], Array(9).fill(['coin', 1])]) assert.strictEqual(L.checkOffer(bad), null, JSON.stringify(bad));
  assert.deepStrictEqual(L.restore({ bestAxe: 3, axe: 2 }).axes, [0, 1, 2, 3], '예전 저장의 도끼'); assert(L.restore({ bestAxe: 3, axe: 2 }).axe === 2 && L.restore({ axes: [4, 'x'], axe: 1 }).axe === 0);
  t.axes = [0, 1, 3]; t.axe = 3; t.money = 1e9; assert.deepStrictEqual(L.axeShop(t), [4, 2]); assert(L.buyAxe(t, 2) && t.axe === 3 && !L.buyAxe(t, 2) && L.buyAxe(t) && t.axe === 4 && !L.axeShop(t).length && !L.buyAxe(t));
  t.trade = { id: 'q', give: [] }; const m = t.money; L.endTrade(t, [['axe', 4]]); assert(t.money === m + D.axes[4].price && t.axes.length === 5, '그사이 생긴 도끼는 돈으로');
  assert(L.lockTrade(t, 'z', []) && copy(t).trade.id === 'z', '받기만 하는 거래도 남는다');
}
// 크라켄의 촉수: 걸어서는 못 피하고 점프로만 넘는다. 뛰면 다른 공격은 못 피한다
{
  const sweep = (input) => { const g = Boss.fight('kraken', 0, () => 0.3); for (let i = 0; i < 130; i++) g.step(); g.marks.length = 0; Object.assign(g.foe, { st: 'sweep', t: 0, n: 0, x: 0, z: -2 }); g.me.x = 2; g.me.z = 4; g.me.hp = 100; const ev = []; for (let i = 0; i < 400 && g.foe.st === 'sweep'; i++) ev.push(...g.step(input(g))); return ev; };
  const hurt = (ev) => ev.filter((e) => e.type === 'hurt').length, near = (g) => g.sweep && Math.abs(g.sweep.x - g.me.x) < 2.5;
  assert.strictEqual(hurt(sweep(() => ({}))), 1);
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.strictEqual(hurt(sweep(() => ({ x, z }))), 1, '걸어서는 못 피한다');
  const ev = sweep((g) => ({ jump: near(g) })); assert.strictEqual(hurt(ev), 0); assert(ev.some((e) => e.type === 'hop') && ev.some((e) => e.type === 'dizzy'));
  const g = Boss.fight('monkey', 0); for (let i = 0; i < 30; i++) g.step({ jump: true }); assert.strictEqual(g.me.y, 0); // 점프는 크라켄전에만
}
// 드래곤의 레이저: 하늘에서는 안 맞고, 길에서 비키면 안 맞고, 다 쏘면 내려와 지친다
{
  const fly = () => { const g = Boss.fight('dragon', 0, () => 0.5); for (let i = 0; i < 130; i++) g.step(); g.marks.length = 0; g.shots.length = 0; Object.assign(g.foe, { st: 'laser', t: 0, n: 0, hp: 2000 }); g.me.x = 0; g.me.z = 4; g.me.hp = 100; g.me.safe = 0; return g; };
  let g = fly(), beams = 0, hits = 0; for (let i = 0; i < 900 && g.foe.st === 'laser'; i++) { const b = g.foe.lane, side = b && ((g.me.x - b.x) * Math.cos(b.a) - (g.me.z - b.z) * Math.sin(b.a) >= 0 ? 1 : -1), out = b && g.inside({ kind: 'line', x: b.x, z: b.z, a: b.a, len: b.len, w: b.w + 0.6 }); const hp = g.foe.hp, high = g.foe.y > 1.3; for (const e of g.step({ hit: true, x: out ? Math.cos(b.a) * side : 0, z: out ? -Math.sin(b.a) * side : 0 })) { if (e.type === 'beam') beams++; if (e.type === 'hurt') hits++; } if (high) assert.strictEqual(g.foe.hp, hp); }
  assert.deepStrictEqual([beams, hits, g.foe.st, g.foe.y], [3, 0, 'dizzy', 0]);
  g = fly(); hits = 0; for (let i = 0; i < 900 && g.foe.st === 'laser'; i++) hits += g.step().filter((e) => e.type === 'hurt').length; assert.strictEqual(hits, 3);
  g = fly(); for (let i = 0; i < 80; i++) g.step(); g.me.gauge = 100; g.step({ ult: true }); assert.deepStrictEqual([g.foe.st, g.foe.y, g.marks.length], ['dizzy', 0, 0]); // 섬력일섬은 하늘의 드래곤을 떨어뜨린다
}
for (const id of ['kraken', 'dragon']) { let wins = 0; for (let n = 0; n < 6; n++) { const g = Boss.fight(id, 4); let ko = 0; g.me.hp = 1e6; for (let i = 0; i < 20000 && !g.over; i++) { const d = Math.hypot(g.foe.x - g.me.x, g.foe.z - g.me.z); ko += g.step({ x: d > 2 ? g.foe.x - g.me.x : 0, z: d > 2 ? g.foe.z - g.me.z : 0, hit: true, ult: true }).filter((e) => e.type === 'ko').length; } for (let i = 0; i < 200; i++) ko += g.step({ hit: true }).filter((e) => e.type === 'ko').length; assert.strictEqual(ko, 1); assert(!g.sweep && !g.beam && !g.marks.length); wins += g.over === 'win'; } assert.strictEqual(wins, 6); }

// 거미: 물기와 거미줄은 체력의 절반, 새끼를 낳기 전에는 둘 다 안 죽고, 누가 어떻게 싸워도 반드시 진다
{
  const Boss = globalThis.Boss, set = (st, more) => { const g = Boss.fight('spider', 0, () => 0.5); for (let i = 0; i < 130; i++) g.step(); g.marks.length = 0; Object.assign(g.foe, { st, t: 0, n: 0, x: 0, z: -2, ...more }); g.me.x = 0; g.me.z = 3; g.me.safe = 0; return g; };
  for (const [st, want, more] of [['bite', 'bite', {}], ['web', 'snare', {}]]) { const g = set(st, more), seen = []; for (let i = 0; i < 240 && g.me.hp === 100; i++) { seen.push(...g.step().map((e) => e.type)); if (g.me.tied) { const x = g.me.x; g.step({ x: 1, hit: true, ult: true }); assert.strictEqual(g.me.x, x); } } assert.strictEqual(g.me.hp, 50, st); assert(seen.includes(want), st); assert(!g.me.tied); }
  for (const st of ['bite', 'web']) { const g = set(st); for (let i = 0; i < 110; i++) { g.step({ x: 1 }); } assert.strictEqual(g.me.hp, 100, st + ' 옆으로 피하기'); }
  const pro = (g) => { const d = Math.hypot(g.foe.x - g.me.x, g.foe.z - g.me.z); return { x: d > 2 ? g.foe.x - g.me.x : 0, z: d > 2 ? g.foe.z - g.me.z : 0, hit: true, ult: true }; };
  for (const play of [() => ({}), () => ({ hit: true }), pro, (g) => ({ x: Math.sin(g.time), z: Math.cos(g.time) })]) for (let n = 0; n < 12; n++) {
    const g = Boss.fight('spider', n % 5); let loses = 0, born = 0;
    while (!g.over && g.time < 200) { const ev = g.step(play(g)); loses += ev.filter((e) => e.type === 'lose').length; born = Math.max(born, g.kids.length); if (g.foe.st !== 'brood' && !g.over) assert(g.me.hp >= 1 && g.foe.hp >= 1); }
    assert.deepStrictEqual([g.over, loses, born, g.me.hp], ['lose', 1, 10, 0]); assert(g.time < 110 && g.foe.hp >= 1);
  }
  const s = L.newState(); for (const b of D.boss.beasts) s.vials[b.id] = 1; s.out = { gorilla: true, kraken: true, dragon: true }; assert(!L.escaping(s) && !L.canFight(s, D.boss.beasts.find((b) => b.id === 'spider'))); // 아직 아무에게도 안 열린다
}

console.log('모든 검사 통과');

if (process.argv.includes('--sim')) { // 봇 9번 중간값: 지형 해제 시각(분). --fuse면 남는 싼 캐릭터를 퓨즈에 넣는다
  const fuse = process.argv.includes('--fuse'), runs = [];
  for (let n = 0; n < 9; n++) {
    s = L.newState(); L.newOrder(s); let t = 0, wait = 0; const at = {};
    while (s.level < 43 && t < 3600 * 10) {
      t += D.axes[s.axe].time + 1.2; wait++; L.shake(s, { x: 0, y: 0 }); L.collect(s, s.ground[0]);
      while (L.count(s, s.order.id) >= s.order.n) { L.deliver(s); t += 4; wait = 0; }
      if (fuse) {
        const worth = (id) => D.rarities[D.chars[id].rarity].value * D.biomes[D.chars[id].biome].money, top = 30 * D.biomes[s.biome].money;
        const spare = Object.keys(s.bag).filter((id) => id !== s.order.id && D.chars[id].rarity < 5 && worth(id) <= top).flatMap((id) => Array(s.bag[id]).fill(id)).sort((a, b) => worth(a) - worth(b));
        if (spare.length >= 12) { L.fuse(s, spare.slice(0, 4)); t += 5; }
      }
      if (wait > 8) { L.newOrder(s); t += 1; wait = 0; }
      let i = D.biomes.length - 1; while (D.biomes[i].level > s.level) i--; L.travel(s, i); L.buyAxe(s);
      for (let k = 1; k <= i; k++) at[k] = at[k] || t / 60;
    }
    runs.push(at);
  }
  console.log(D.biomes.slice(1).map((b, i) => b.name + ' ' + Math.round(runs.map((r) => r[i + 1] || 999).sort((x, y) => x - y)[4]) + '분').join(', '));
}
