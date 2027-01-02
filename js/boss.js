// 보스전. 앞쪽(fight)은 싸움의 규칙만 있고 화면을 건드리지 않아서 그대로 테스트할 수 있다. 뒤쪽(start)은 3D 화면과 조작
globalThis.Boss = (() => {
  const B0 = DATA.boss, TICK = 1 / 60;
  const AREA = { x: 7.4, back: -2.7, front: 6.4 }; // 싸우는 바닥의 크기
  // 내 공격 네 가지. time: 걸리는 시간, hit: 맞는 시각, power: 세기, reach: 닿는 거리, wide: 앞쪽 각도(라디안, 양쪽 합)
  const COMBO = [
    { time: 0.3, hit: 0.11, power: 1, reach: 2.35, wide: 2.6 },
    { time: 0.3, hit: 0.11, power: 1.15, reach: 2.35, wide: 2.6 },
    { time: 0.42, hit: 0.18, power: 1.5, reach: 2.6, wide: 7 },
    { time: 0.62, hit: 0.36, power: 2.6, reach: 2.75, wide: 2.6 },
  ];
  const ULT = { time: 2.5, from: 0.55, cuts: 8, every: 0.13, boom: 1.85 };
  const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // 싸움 한 판. step(input)을 1초에 60번 부른다. input: { x, z: 움직이는 방향(-1~1), hit: 공격, ult: 섬력일섬, jump: 점프 }
  // 돌려주는 값은 그 순간에 일어난 일들 [{ type, ... }]. marks는 바닥의 빨간 표시, shots는 날아가는 바나나나 바위
  function fight(id, axe = 0, rng = Math.random) {
    const M = B0[id], me = { x: 0, z: 4.2, vx: 0, vz: 0, face: Math.PI, hp: B0.hp, step: -1, t: 0, next: 0, queue: 0, hit: false, chain: 0, safe: 0, hurt: 0, gauge: 0, combo: 0, comboT: 0, ult: 0, y: 0, air: 0, leap: 0, tied: 0 };
    const foe = { x: 0, z: -1.6, y: 0, face: 0, hp: M.hp, max: M.hp, st: 'intro', t: 0, rage: false, last: '', again: 0, n: 0, hurt: 0 };
    const BALL = M.throw || M.web, DOOM = M.brood; // BALL: 날아가는 것, DOOM: 반드시 지는 싸움(거미)
    const g = { me, foe, marks: [], shots: [], sweep: null, beam: null, kids: [], time: 0, over: '', step };
    let ev = [], lasers = 0, laserAt = 0, moves = 0; // 쓴 횟수(체력 기준), 마지막으로 쓴 때
    const say = (type, more) => ev.push({ type, ...more }), fast = () => (foe.rage ? M.rage : 1);
    const wipe = () => { g.marks = []; g.sweep = g.beam = null; };
    const go = (st) => { foe.st = st; foe.t = 0; foe.n = 0; foe.lane = null; };
    const gapTo = () => Math.hypot(me.x - foe.x, me.z - foe.z), aimAt = () => Math.atan2(me.x - foe.x, me.z - foe.z);
    const keepIn = (o, m = 0) => { o.x = clamp(o.x, -AREA.x + m, AREA.x - m); o.z = clamp(o.z, AREA.back + m, AREA.front - m); };
    const mark = (o) => { const m = { t: 0, dmg: 0, ...o }; g.marks.push(m); say('mark', { mark: m }); return m; };
    function inside(m) { // 내 몸(반지름 0.3)의 가운데가 표시 안에 있나
      const dx = me.x - m.x, dz = me.z - m.z;
      if (m.kind === 'line') { const along = dx * Math.sin(m.a) + dz * Math.cos(m.a), off = Math.abs(dx * Math.cos(m.a) - dz * Math.sin(m.a)); return along > 0 && along < m.len && off < m.w / 2; }
      const d = Math.hypot(dx, dz); return d < m.r && d >= (m.r0 || 0);
    }
    function hurtMe(dmg, x, z) {
      if (me.safe > 0 || me.ult > 0 || g.over) return false;
      me.hp = Math.max(DOOM ? 1 : 0, me.hp - dmg); me.safe = B0.safe; me.hurt = 0.32; me.step = -1; me.queue = 0; me.combo = 0;
      const a = Math.atan2(me.x - x, me.z - z); me.vx = Math.sin(a) * 9; me.vz = Math.cos(a) * 9; say('hurt', { dmg, x: me.x, z: me.z });
      if (!me.hp) { g.over = 'lose'; wipe(); say('lose'); }
      return true;
    }
    function hurtFoe(power, more = {}) {
      const crit = rng() < B0.crit, dmg = Math.round(B0.power * power * (1 + B0.axe * axe) * (crit ? 1.8 : 1) * (0.92 + rng() * 0.16) * (foe.st === 'dizzy' ? 1.35 : 1));
      foe.hp = Math.max(DOOM ? 1 : 0, foe.hp - dmg); foe.hurt = 0.16; say('hit', { dmg, crit, x: foe.x, z: foe.z, ...more });
      if (!foe.hp) { g.over = 'win'; wipe(); g.shots = []; go('dead'); say('ko'); return; }
      if (!foe.rage && foe.hp <= foe.max / 2 && !me.ult && !['brood', 'pull'].includes(foe.st)) enrage();
    }
    function enrage() { foe.rage = true; wipe(); foe.y = 0; go('roar'); say('rage'); }

    /* ---- 나 ---- */
    function swing(i) {
      const c = COMBO[i], d = gapTo(), want = Math.atan2(foe.x - me.x, foe.z - me.z);
      me.step = i; me.t = 0; me.hit = false; me.queue = 0;
      if (d < 4.6) { me.face = want; me.dash = Math.max(0, d - M.body - 0.35) / c.hit; } else me.dash = 2.5; // 가까우면 보스 쪽으로 파고든다
      say('swing', { step: i, face: me.face });
    }
    function tickMe(input) {
      const dt = TICK;
      me.safe = Math.max(0, me.safe - dt); me.hurt = Math.max(0, me.hurt - dt); me.comboT -= dt; if (me.comboT <= 0) me.combo = 0;
      if (me.ult > 0) { tickUlt(); return; }
      if (me.tied) { me.step = -1; me.queue = 0; me.run = 0; return; } // 거미줄에 묶였다
      if (input.ult && foe.st !== 'brood' && me.gauge >= 100 && foe.st !== 'intro' && me.hurt <= 0) { me.gauge = 0; me.ult = ULT.time; me.step = -1; me.cuts = 0; me.boom = false; me.from = [me.x, me.z]; wipe(); g.shots = []; foe.y = 0; const sky = foe.st === 'laser'; if (!['dizzy', 'roar'].includes(foe.st)) go(sky ? 'dizzy' : 'think'); me.y = me.air = 0; say('ult'); return; }
      if (M.sweep) { // 점프: 촉수를 넘는다
        const J = B0.jump; me.leap = input.jump ? 0.18 : me.leap - dt;
        if (me.leap > 0 && me.air <= 0 && me.hurt <= 0) { me.air = J.time; me.leap = 0; me.step = -1; say('hop'); }
        me.air = Math.max(0, me.air - dt); me.y = Math.sin((1 - me.air / J.time) * Math.PI) * J.high * (me.air > 0);
      }
      if (input.hit) me.queue = 0.28;
      me.queue -= dt;
      let mx = input.x || 0, mz = input.z || 0; const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
      if (me.step >= 0) {
        const c = COMBO[me.step]; me.t += dt;
        if (me.t < c.hit && me.dash) { me.x += Math.sin(me.face) * me.dash * dt; me.z += Math.cos(me.face) * me.dash * dt; }
        me.x += mx * B0.speed * 0.35 * dt; me.z += mz * B0.speed * 0.35 * dt;
        if (!me.hit && me.t >= c.hit) {
          me.hit = true; const a = Math.atan2(foe.x - me.x, foe.z - me.z);
          if (gapTo() < c.reach + M.body - 1.2 && Math.abs(turnTo(me.face, a)) < c.wide / 2 && foe.y < 1.2 && foe.st !== 'intro') { me.combo++; me.comboT = 2.2; me.gauge = Math.min(100, me.gauge + B0.charge * (me.step === 3 ? 2 : 1)); hurtFoe(c.power, { step: me.step }); } else say('miss', { step: me.step });
        }
        if (me.t >= c.time || (me.hit && len > 0.3 && me.queue <= 0 && me.t > c.hit + 0.07)) { // 때린 뒤에는 움직여서 바로 빠져나갈 수 있다
          me.chain = 0.4; me.next = (me.step + 1) % 4; me.step = -1; }
      } else me.chain -= dt;
      if (me.step < 0 && me.hurt <= 0) {
        if (me.queue > 0 && !g.over && me.air <= 0) swing(me.chain > 0 ? me.next : 0);
        else if (len > 0.05) { me.x += mx * B0.speed * dt; me.z += mz * B0.speed * dt; me.face += turnTo(me.face, Math.atan2(mx, mz)) * 0.3; }
      }
      me.run = me.step < 0 && me.hurt <= 0 ? Math.min(1, len) : 0;
      me.x += me.vx * dt; me.z += me.vz * dt; me.vx *= 0.86; me.vz *= 0.86;
      const d = gapTo(); if (d < M.body && foe.y < 1 && foe.st !== 'roll') { const a = d > 0.01 ? Math.atan2(me.x - foe.x, me.z - foe.z) : 0; me.x = foe.x + Math.sin(a) * M.body; me.z = foe.z + Math.cos(a) * M.body; }
      keepIn(me);
    }
    // 섬력일섬: 어두워진다 → 번개처럼 여덟 번 가른다 → 한꺼번에 터진다
    function tickUlt() {
      me.ult = Math.max(0, me.ult - TICK); const t = ULT.time - me.ult;
      while (me.cuts < ULT.cuts && t >= ULT.from + me.cuts * ULT.every) { const a = me.cuts * 2.5 + 0.6; me.x = foe.x + Math.sin(a) * 2.3; me.z = foe.z + Math.cos(a) * 2.3; keepIn(me); me.face = Math.atan2(me.x - foe.x, me.z - foe.z); say('cut', { n: me.cuts++, a }); }
      if (!me.boom && t >= ULT.boom) { me.boom = true; me.combo += ULT.cuts; me.comboT = 2.5; hurtFoe(B0.ult, { ult: true }); }
      if (!me.ult) { me.safe = Math.max(me.safe, 0.5); if (!g.over && !foe.rage && foe.hp <= foe.max / 2 && foe.st !== 'brood') enrage(); }
    }

    /* ---- 보스 ---- */
    function choose() {
      const d = gapTo(), list = [['slam', d < 3.4 ? 4 : 0.5], ['throw', d > 3 ? 3.5 : 1.2], ['leap', d > 2.6 ? 3 : 1.5], ['roll', d > 2 ? 2.6 : 1.2], ['quake', d < 4 ? 3.2 : 1], ['sweep', 4], ['rise', 2.6], ['bite', d > 2 ? 4 : 2.2], ['web', d > 2.6 ? 4 : 2]].filter(([k]) => M[k] && (k !== foe.last || foe.again < 1));
      if (M.laser) { const low = M.laser.at.filter((q) => foe.hp <= foe.max * q).length; if (low > lasers || g.time - laserAt > M.laser.every) { lasers = low; foe.last = 'laser'; go('laser'); say('move', { st: 'laser' }); return; } }
      if (DOOM && moves < 2) { const pick = ['bite', 'web'][moves++]; foe.last = pick; go(pick); say('move', { st: pick }); return; } // 물기와 거미줄은 처음에 꼭 한 번씩 보여 준다
      if (DOOM && (foe.hp <= foe.max * DOOM.at || g.time > DOOM.every || (me.hp <= 1 && g.time > DOOM.low))) { go('brood'); say('move', { st: 'brood' }); return; }
      let roll = rng() * list.reduce((a, q) => a + q[1], 0), pick = list[0][0]; for (const [k, w] of list) { roll -= w; if (roll < 0) { pick = k; break; } }
      foe.again = pick === foe.last ? foe.again + 1 : 0; foe.last = pick; go(pick); say('move', { st: pick });
    }
    function tickFoe() {
      const dt = TICK; foe.hurt = Math.max(0, foe.hurt - dt); foe.t += dt; const t = foe.t, st = foe.st, f = fast(), look = (k) => { foe.face += turnTo(foe.face, aimAt()) * k; };
      if (st === 'intro') { if (t >= B0.intro) { go('think'); foe.wait = 0.5; } return; }
      if (st === 'dead') return;
      if (st === 'think') {
        look(0.1); const d = gapTo(), v = M.walk / f; if (d > 2) { foe.x += Math.sin(foe.face) * v * dt; foe.z += Math.cos(foe.face) * v * dt; foe.run = 1; } else foe.run = 0;
        if (t >= (foe.wait ?? 1)) { foe.wait = undefined; foe.run = 0; choose(); }
      }
      if (st === 'slam') { // 두 주먹 내려치기. 화나면 두 번
        const wind = M.slam.wind * f; if (!foe.n) { foe.n = 1; foe.face = aimAt(); const r = Math.min(2.4, gapTo()); mark({ kind: 'circle', id: 'slam', x: foe.x + Math.sin(foe.face) * r, z: foe.z + Math.cos(foe.face) * r, r: M.slam.r, time: wind, dmg: M.slam.dmg }); }
        foe.wind = wind; if (t >= wind + M.slam.rest * f) { if (foe.rage && !foe.twice) { foe.twice = true; go('slam'); } else { foe.twice = false; rest(); } }
      }
      if (st === 'throw') { // 바나나(바위) 부채꼴
        const wind = M.throw.wind * f, n = M.throw.n + (foe.rage && !M.quake ? 2 : 0); if (!foe.n) { foe.n = 1; foe.face = aimAt(); for (let i = 0; i < n; i++) mark({ kind: 'line', id: 'throw', x: foe.x, z: foe.z, a: foe.face + (i - (n - 1) / 2) * M.throw.gap, len: 12, w: M.throw.w, time: wind }); }
        foe.wind = wind; if (foe.n === 1 && t >= wind) { foe.n = 2; for (let i = 0; i < n; i++) { const a = foe.face + (i - (n - 1) / 2) * M.throw.gap; g.shots.push({ x: foe.x + Math.sin(a) * 0.9, z: foe.z + Math.cos(a) * 0.9, a, t: 0 }); } say('throw'); } if (t >= wind + M.throw.rest * f) rest();
      }
      if (st === 'leap') { // 뛰어올라 덮치고, 한 박자 뒤에 충격파가 퍼진다
        const wind = M.leap.wind * f, air = M.leap.air * f; if (!foe.n) { foe.n = 1; foe.from = [foe.x, foe.z]; foe.to = mark({ kind: 'circle', id: 'leap', x: me.x, z: me.z, r: M.leap.r, time: wind + air, dmg: M.leap.dmg }); look(1); mark({ kind: 'ring', id: 'wave', x: me.x, z: me.z, r0: M.leap.r, r: M.leap.wave, time: wind + air + M.leap.late, dmg: M.leap.waveDmg }); }
        foe.wind = wind; foe.air = air; const k = clamp((t - wind) / air, 0, 1); foe.x = foe.from[0] + (foe.to.x - foe.from[0]) * k; foe.z = foe.from[1] + (foe.to.z - foe.from[1]) * k; foe.y = Math.sin(k * Math.PI) * 2.9; if (foe.n === 1 && t >= wind) { foe.n = 2; say('jump'); } if (k === 1) foe.y = 0; if (t >= wind + air + M.leap.rest * f) rest();
      }
      if (st === 'roll') { // 몸을 말아 굴러서 돌진. 화나면 두 번, 끝나면 어지러워서 무방비
        const wind = M.roll.wind * f; if (!foe.n) { foe.n = 1; foe.face = aimAt(); foe.from = [foe.x, foe.z]; mark({ kind: 'line', id: 'roll', x: foe.x, z: foe.z, a: foe.face, len: M.roll.len, w: M.roll.w, time: wind }); }
        foe.wind = wind; foe.rolls = M.roll.len / M.roll.speed; const q = t - wind; if (q >= 0) { if (foe.n === 1) { foe.n = 2; say('roll'); } foe.x += Math.sin(foe.face) * M.roll.speed * dt; foe.z += Math.cos(foe.face) * M.roll.speed * dt; const x = foe.x, z = foe.z; keepIn(foe, 0.2); const wall = Math.hypot(x - foe.x, z - foe.z) > 0.01; if (gapTo() < M.roll.w / 2) hurtMe(M.roll.dmg, foe.x, foe.z); if (wall || q >= foe.rolls) { if (wall) say('wall', { x: foe.x, z: foe.z }); if (foe.rage && !foe.twice) { foe.twice = true; go('roll'); } else { foe.twice = false; go('dizzy'); say('dizzy'); } } }
      }
      if (st === 'quake') { // 쿵 쿵 쿵: 가운데 원 다음에 고리가 바깥으로 퍼진다. 밖에 있다가 안으로 들어오면 안 맞는다
        const q = M.quake, wind = q.wind * f, late = q.late * f; if (!foe.n) { foe.n = 1; foe.face = aimAt(); q.r.forEach((r, i) => mark({ kind: i ? 'ring' : 'circle', id: i ? 'wave' : 'slam', x: foe.x, z: foe.z, r0: i ? q.r[i - 1] : 0, r, time: wind + i * late, dmg: q.dmg })); }
        foe.wind = wind; foe.late = late; if (t >= wind + 2 * late + q.rest * f) rest();
      }
      if (st === 'sweep') { // 긴 촉수가 바닥을 끝에서 끝까지 쓸고 지나간다. 화나면 반대쪽에서 한 번 더. 끝나면 지친다
        const q = M.sweep, wind = q.wind * f; if (!foe.n) { foe.n = 1; foe.face = aimAt(); foe.dir = foe.twice ? -foe.dir : rng() < 0.5 ? 1 : -1; mark({ kind: 'line', id: 'sweep', x: -foe.dir * (AREA.x + 0.5), z: (AREA.back + AREA.front) / 2, a: foe.dir * Math.PI / 2, len: AREA.x * 2 + 1, w: AREA.front - AREA.back + 0.8, time: wind }); say('warn', { dir: foe.dir }); }
        foe.wind = wind; if (foe.n === 1 && t >= wind) { foe.n = 2; g.sweep = { x: -foe.dir * q.from, dir: foe.dir }; say('sweep'); }
        if (foe.n === 2) { const s = g.sweep; s.x += s.dir * q.speed * dt; if (Math.abs(s.x - me.x) < q.w && me.y < B0.jump.over) hurtMe(q.dmg, s.x - s.dir, me.z); if (g.over) return; if (s.x * s.dir > q.from) { g.sweep = null; if (foe.rage && !foe.twice) { foe.twice = true; go('sweep'); } else { foe.twice = false; go('dizzy'); say('dizzy'); } } }
      }
      if (st === 'rise') { // 내 발밑에서 촉수가 차례로 솟는다
        const q = M.rise, n = q.n + (foe.rage ? 2 : 0), every = q.every * f, wind = q.wind * f; if (foe.n < n && t >= foe.n * every) { foe.n++; mark({ kind: 'circle', id: 'rise', x: me.x, z: me.z, r: q.r, time: wind, dmg: q.dmg }); } look(0.08);
        if (t >= (n - 1) * every + wind + q.rest * f) rest();
      }
      if (st === 'laser') { // 하늘로 날아올라, 바닥의 길을 따라 레이저를 긋는다. 다 쏘면 지쳐서 내려앉는다
        const q = M.laser, n = q.n + (foe.rage ? 1 : 0), wind = q.wind * f, each = wind + q.sweep + q.rest, end = q.up + n * each; if (!foe.n) { foe.n = 1; foe.from = [foe.x, foe.z]; say('jump'); }
        const k = clamp(t / q.up, 0, 1), down = clamp((t - end) / q.down, 0, 1); foe.x = foe.from[0] * (1 - k); foe.z = foe.from[1] + (AREA.back + 0.6 - foe.from[1]) * k; foe.y = q.high * Math.sin(k * Math.PI / 2) * (1 - down * down); look(0.1);
        const i = foe.n - 1, at = q.up + i * each; foe.wind = wind;
        if (i < n && t >= at && !foe.lane) { const a = i % 2 ? (rng() < 0.5 ? 1 : -1) * (1.57 + (rng() - 0.5) * 0.7) : (rng() - 0.5) * 1.1; foe.lane = mark({ kind: 'line', id: 'laser', x: me.x - Math.sin(a) * q.len / 2, z: me.z - Math.cos(a) * q.len / 2, a, len: q.len, w: q.w, time: wind }); }
        if (foe.lane && !g.beam && t >= at + wind) { const { x, z, a } = foe.lane; g.beam = { kind: 'line', x, z, a, len: q.len, w: q.w, far: 0 }; say('beam'); }
        if (g.beam) { const b = g.beam, was = b.far; b.far = Math.min(q.len, (t - at - wind) / q.sweep * q.len); const along = (me.x - b.x) * Math.sin(b.a) + (me.z - b.z) * Math.cos(b.a); if (inside(b) && along <= b.far + 0.3 && along >= was - 0.5) hurtMe(q.dmg, me.x - Math.cos(b.a), me.z + Math.sin(b.a)); if (g.over) return; if (b.far >= q.len) { g.beam = null; foe.lane = null; foe.n++; } }
        if (down === 1) { foe.y = 0; laserAt = g.time; go('dizzy'); say('wall', { x: foe.x, z: foe.z }); say('dizzy'); }
      }
      if (st === 'bite') { // 송곳니를 벌리고 돌진한다. 빗나가면 벽에 박혀 어지럽다
        const q = M.bite, wind = q.wind * f; if (!foe.n) { foe.n = 1; foe.face = aimAt(); mark({ kind: 'line', id: 'bite', x: foe.x, z: foe.z, a: foe.face, len: q.len, w: q.w, time: wind }); }
        foe.wind = wind; if (foe.n === 1 && t >= wind) { foe.n = 2; say('roll'); }
        if (foe.n === 2) { foe.x += Math.sin(foe.face) * q.speed * dt; foe.z += Math.cos(foe.face) * q.speed * dt; const x = foe.x, z = foe.z; keepIn(foe, 0.2); const wall = Math.hypot(x - foe.x, z - foe.z) > 0.01; if (gapTo() < q.w / 2 + 0.25 && hurtMe(q.dmg, foe.x, foe.z)) { foe.n = 3; foe.at = t; say('bite'); } else if (wall || t - wind >= q.len / q.speed) { if (wall) say('wall', { x: foe.x, z: foe.z }); go('dizzy'); say('dizzy'); } }
        if (foe.n === 3 && t >= foe.at + q.rest) rest();
      }
      if (st === 'web') { // 거미줄 세 가닥. 맞으면 묶인다(pull)
        const q = M.web, wind = q.wind * f; if (!foe.n) { foe.n = 1; foe.face = aimAt(); for (let i = 0; i < q.n; i++) mark({ kind: 'line', id: 'web', x: foe.x, z: foe.z, a: foe.face + (i - (q.n - 1) / 2) * q.gap, len: 12, w: q.w, time: wind }); }
        foe.wind = wind; if (foe.n === 1 && t >= wind) { foe.n = 2; for (let i = 0; i < q.n; i++) { const a = foe.face + (i - (q.n - 1) / 2) * q.gap; g.shots.push({ x: foe.x + Math.sin(a) * 0.9, z: foe.z + Math.cos(a) * 0.9, a, t: 0 }); } say('throw'); } if (t >= wind + q.rest * f && !g.shots.length) rest();
      }
      if (st === 'pull') { // 묶인 나에게 달려와서 때린다
        const k = clamp(t / M.web.pull, 0, 1), a = Math.atan2(foe.from[0] - me.x, foe.from[1] - me.z), x = me.x + Math.sin(a) * M.body, z = me.z + Math.cos(a) * M.body; foe.x = foe.from[0] + (x - foe.from[0]) * k * k; foe.z = foe.from[1] + (z - foe.from[1]) * k * k; look(1);
        if (!foe.n && t >= M.web.pull) { foe.n = 1; me.tied = 0; me.safe = 0; hurtMe(M.web.dmg, foe.x, foe.z); say('crush', { x: me.x, z: me.z }); } if (foe.n && t >= M.web.pull + 0.7) rest();
      }
      if (st === 'brood') { // 새끼들이 나를 둘러싸고 덮친다. 못 피한다
        const q = DOOM; if (!foe.n) { foe.n = 1; wipe(); g.shots = []; foe.y = 0; } look(0.05);
        if (foe.n === 1 && t >= q.birth) { foe.n = 2; const s = foe.face + Math.PI; g.kids = Array.from({ length: q.n }, (_, i) => ({ i, x: foe.x + Math.sin(s) * 0.9, z: foe.z + Math.cos(s) * 0.9, y: 0.7, a: 0, s: 0 })); say('birth'); }
        for (const c of g.kids) { const a = c.i / q.n * Math.PI * 2 + 0.3, hop = clamp((t - q.leap - c.i * 0.05) / 0.35, 0, 1), r = 2.3 - 1.75 * hop, sp = clamp((t - q.birth) / (q.leap - q.birth - 0.2), 0, 1), k = 0.02 + 0.16 * sp, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; c.s = Math.min(1, c.s + dt * 3); c.a = Math.atan2((hop ? me.x : x) - c.x, (hop ? me.z : z) - c.z); if (sp === 1) c.a = a + Math.PI; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.y = hop ? Math.sin(hop * Math.PI) * 0.9 + hop * (0.25 + (c.i % 4) * 0.28) : Math.abs(Math.sin(t * 9 + c.i)) * 0.08; }
        if (foe.n === 2 && t >= q.leap) { foe.n = 3; me.tied = 1; say('swarm'); }
        if (foe.n >= 3) { const bites = Math.floor((t - q.leap - 0.3) / 0.11) + 3; while (foe.n < bites && me.hp > 0) { foe.n++; me.hp = Math.max(0, me.hp - Math.max(1, B0.hp / q.n)); say('nibble', { x: me.x, z: me.z }); } }
        if (t >= q.time) { me.hp = 0; me.tied = 0; g.over = 'lose'; wipe(); say('lose'); return; }
      }
      if (st === 'dizzy' && t >= M.dizzy) { go('think'); foe.wait = 0.4; }
      if (st === 'roar' && t >= 1.4) { go('think'); foe.wait = 0.3; }
      keepIn(foe, 0.2);
    }
    function snare() { if (me.safe > 0 || me.ult > 0 || me.tied) return false; me.tied = 1; me.vx = me.vz = 0; me.step = -1; me.combo = 0; go('pull'); foe.from = [foe.x, foe.z]; g.marks = []; say('snare', { x: me.x, z: me.z }); return true; }
    function rest() { go('think'); foe.wait = (M.gap[0] + rng() * (M.gap[1] - M.gap[0])) * fast(); }

    function step(input = {}) {
      ev = []; if (g.over) { tickMe({}); foe.t += TICK; return ev; }
      g.time += TICK; tickMe(input);
      if (me.ult > 0) return ev; // 섬력일섬이 나오는 동안 보스는 멈춰 있다
      tickFoe();
      for (const m of [...g.marks]) { m.t += TICK; if (m.t < m.time) continue; g.marks.splice(g.marks.indexOf(m), 1); say('strike', { mark: m }); if (m.dmg && inside(m)) hurtMe(m.dmg, m.x, m.z); if (g.over) return ev; }
      for (const b of [...g.shots]) { b.t += TICK; b.x += Math.sin(b.a) * BALL.speed * TICK; b.z += Math.cos(b.a) * BALL.speed * TICK; const hit = Math.hypot(b.x - me.x, b.z - me.z) < BALL.size && (M.web ? snare() : hurtMe(M.throw.dmg, b.x - Math.sin(b.a), b.z - Math.cos(b.a))); if (hit || b.t > 2 || Math.abs(b.x) > AREA.x + 1.2 || b.z > AREA.front + 2 || b.z < AREA.back - 1) { g.shots.splice(g.shots.indexOf(b), 1); if (!hit) say('splat', { x: b.x, z: b.z }); } if (g.over) return ev; }
      return ev;
    }
    g.inside = inside; return g;
  }

  /* ---------- 3D 화면 ---------- */
  function stage(K, { id, axe, skin, lite, out }) {
    const T = THREE, { scene, camera, group, add, ball, box, tube, pill, spin, bright, still, matte, seg, ease, lerp, back, hemi, sun } = K, v = Lab.v, rnd = Math.random, UP = v(0, 1, 0), NUM = B0.beasts.findIndex((b) => b.id === id), color = B0.beasts[NUM].color, TALL = B0[id].tall, big = id === 'gorilla', sea = id === 'kraken', sky = id === 'dragon', web = id === 'spider', fine = id !== 'monkey', FX = 1 + (TALL - 1) * 0.7; // FX: 효과의 크기
    K.royal.value = 1; K.clouds.visible = K.sky.visible = false; scene.fog.color.set('#122a33'); scene.background = scene.fog.color; scene.fog.near = 20; scene.fog.far = 52; if (lite) sun.shadow.mapSize.set(1024, 1024);
    hemi.color.set('#dffff6'); hemi.groundColor.set('#5a7f92'); sun.color.set('#fff6e0'); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); scene.add(camera);
    const room = Lab.room(K, 0, { arena: true }), others = lite ? [] : B0.beasts.flatMap((b, i) => { if (i === NUM || ((sky || web) && b.id === 'kraken') || (web && b.id === 'dragon')) return []; const m = Lab.MAKE[b.id](K, b.color); m.root.position.set(Lab.cageX(i), 0.16, Lab.CAGE.z - 0.1); m.mutate(1); m.glow.material.opacity = 0.2; return [m]; }); room.cages.forEach((c, i) => c.set(0, i > 0)); if (out.gorilla) room.cages[4].smash(true); if (sky || web || out.dragon) room.cages[2].roof.visible = false; if (web) { room.cages[4].smash(true); room.cages[3].door.visible = false; } // 드래곤은 천장을 뚫고 나왔고, 크라켄은 먼저 잡혔다
    for (const [x, z, w, d] of [[0, AREA.back - 0.35, AREA.x * 2 + 1, 0.1], [0, AREA.front + 0.5, AREA.x * 2 + 1, 0.1], [-AREA.x - 0.5, (AREA.front + AREA.back) / 2, 0.1, AREA.front - AREA.back + 0.85], [AREA.x + 0.5, (AREA.front + AREA.back) / 2, 0.1, AREA.front - AREA.back + 0.85]]) { const m = still(add(scene, box(w, 0.05, d), bright('#5dffe0'), x, 0.03, z)); m.receiveShadow = false; }

    const mon = Lab.MAKE[id](K, color); mon.mutate(1); mon.root.scale.setScalar(big ? 1.5 : 1.55); mon.root.rotation.order = 'YXZ';
    const me = hero(K, skin); me.root.rotation.order = 'YXZ'; const tool = group(me.arms[1], 0, -me.arms[1].len, 0), steel = D_AXE[axe];
    const head = group(tool, 0, 0.72, 0); if (me.weapon) me.weapon(tool); else { add(tool, tube(0.035, 0.042, 1.05, 12), '#8a5a30', 0, 0.28, 0, 0.012); add(head, box(0.15, 0.24, 0.13), '#4a4f66', 0, 0, 0, 0.012);
      const s = new T.Shape(); s.moveTo(0, -0.11); s.quadraticCurveTo(0.2, -0.14, 0.34, -0.3); s.quadraticCurveTo(0.5, 0, 0.34, 0.3); s.quadraticCurveTo(0.2, 0.14, 0, 0.11); const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 }), m = matte(steel, { emissive: steel, emissiveIntensity: 0.28 }), b = add(head, g, m, 0.05, 0, -0.025, 0.014); head.rotation.y = -Math.PI / 2; b.scale.setScalar(1.05); }
    const edge = new T.Object3D(); edge.position.set(0, 0.72, 0.35); tool.add(edge);

    /* ---- 효과: 미리 만들어 두고 돌려 쓴다 ---- */
    const dummy = new T.Object3D(), tone = new T.Color(), hideAll = (m, n) => { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < n; i++) m.setMatrixAt(i, dummy.matrix); };
    const swarm = (geo, mat, n, tinted) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; hideAll(m, n); if (tinted) for (let i = 0; i < n; i++) m.setColorAt(i, tone.set('#ffffff')); scene.add(m); return { m, n, at: 0, list: Array.from({ length: n }, () => ({ life: 0, age: 1, p: v(0, 0, 0), v: v(0, 0, 0) })) }; };
    const sparks = swarm(box(1, 1, 1), bright('#ffffff', { fog: false }), lite ? 90 : 200, true), bits = swarm(new T.DodecahedronGeometry(1, 0), K.round('#7d93a8', '#3c566c'), lite ? 24 : 60), ashes = swarm(new T.DodecahedronGeometry(1, 0), fine ? matte(...(big ? ['#26332a', { emissive: '#0c1a10' }] : sea ? ['#1c2440', { emissive: '#0a1230' }] : web ? ['#1d1430', { emissive: '#0d0618' }] : ['#33201c', { emissive: '#2a0c06' }])) : matte('#15101c', { emissive: '#08040d' }), (lite ? 120 : 300) * (fine ? 2 : 1)), fogs = swarm(ball(1, 10), bright('#cfe6ea', { transparent: true, opacity: 0.5, depthWrite: false }), lite ? 24 : 60), fruits = Array.from({ length: 14 }, (_, n) => { const g = group(scene); if (web) { const c = Lab.webBall(K, g); c.scale.setScalar(1.15); g.visible = false; return g; } if (sea || sky) { const c = add(g, ball(0.34, 18), sea ? K.round('#4658d8', '#141a5c') : bright('#ffb02e'), 0, 0, 0, sea ? 0.022 : 0); if (sea) for (let i = 0; i < 4; i++) add(c, ball(0.13, 10), '#4658d8', Math.cos(i * 1.57) * 0.28, Math.sin(i * 1.57) * 0.28, 0, 0.014); else still(add(g, ball(0.2, 12), bright('#fff3a0'), 0, 0, 0.18)); for (const q of sea ? [1.9] : [1.9, 1.2]) { const s = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: q > 1.5 ? color : '#ffb02e', blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(q); g.add(s); } g.visible = false; return g; } if (big) { const c = add(g, new T.DodecahedronGeometry(0.46, 0), n % 2 ? K.round('#7d93a8', '#3c566c') : K.round('#8a8f9c', '#454b5c'), 0, 0, 0, 0.025); c.scale.set(1.1, 0.9, 1); for (let i = 0; i < 3; i++) { const q = add(g, new T.OctahedronGeometry(0.13, 0), matte(color, { emissive: color, emissiveIntensity: 0.5 }), Math.cos(i * 2.1) * 0.42, Math.sin(i * 2.1) * 0.36, 0.14, 0.01); q.scale.y = 1.8; q.rotation.z = i * 2.1 - 1.57; } const s = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 })); s.scale.setScalar(1.8); g.add(s); g.visible = false; return g; } const c = new T.Mesh(new T.TorusGeometry(0.24, 0.085, 10, 16, 2.6), matte('#ffd62e', { emissive: '#7a5200' })); c.add(new T.Mesh(new T.TorusGeometry(0.24, 0.115, 8, 14, 2.6), matte('#22172b', { side: T.BackSide }))); c.castShadow = true; g.add(c); for (const a of [0, 2.6]) add(g, ball(0.06, 8), '#5a3417', Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0); const s = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(1.3); g.add(s); g.visible = false; return g; });
    const spit = (s, p, dir, life, size, col) => { const q = s.list[s.at]; q.p.copy(p); q.v.copy(dir); q.life = life; q.age = 0; q.size = size; if (col) { s.m.setColorAt(s.at, tone.set(col)); s.m.instanceColor.needsUpdate = true; } s.at = (s.at + 1) % s.n; };
    const starTex = K.paint(256, 256, (g) => { g.translate(128, 128); const f = g.createRadialGradient(0, 0, 0, 0, 0, 64); f.addColorStop(0, '#ffffff'); f.addColorStop(0.3, 'rgba(255,246,200,.95)'); f.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = f; g.fillRect(-128, -128, 256, 256); g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const a = i * 0.4488, l = i % 2 ? 66 : 124, w = i % 2 ? 0.1 : 0.06; g.beginPath(); g.moveTo(Math.cos(a - w) * 22, Math.sin(a - w) * 22); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + w) * 22, Math.sin(a + w) * 22); g.fill(); } });
    const stars = Array.from({ length: 8 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: starTex, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); m.visible = false; m.renderOrder = 11; scene.add(m); return { m, age: 9, life: 0.2, size: 1 }; }); let starAt = 0;
    const hoops = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.RingGeometry(0.82, 1, 56), bright('#ffffff', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); m.visible = false; scene.add(m); return { m, age: 9, life: 1 }; }); let hoopAt = 0;
    const flash = (p, size, life = 0.2, col = '#ffffff') => { const s = stars[starAt++ % 8]; s.age = 0; s.life = life; s.size = size; s.m.position.copy(p); s.m.material.color.set(col); s.m.material.rotation = rnd() * 6; };
    const wave = (p, size, life, col, flatOn = true) => { const s = hoops[hoopAt++ % 10]; Object.assign(s, { age: 0, life, size, flatOn }); s.m.position.copy(p); s.m.material.color.set(col); if (flatOn) s.m.rotation.set(-Math.PI / 2, 0, 0); };
    const dust = (x, z, n, far, size) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * 0.3; spit(fogs, v(x + Math.cos(a) * 0.3, 0.15, z + Math.sin(a) * 0.3), v(Math.cos(a) * far, 0.7 + rnd(), Math.sin(a) * far), 0.45 + rnd() * 0.25, size * (0.7 + rnd() * 0.6)); } };
    const fire = (p, n, power, cols, aim) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, h = rnd() * 2 - 0.6, d = v(Math.cos(a), h, Math.sin(a)); if (aim) d.lerp(aim, 0.55); d.normalize().multiplyScalar(power * (0.4 + rnd())); spit(sparks, p, d, 0.25 + rnd() * 0.35, 0.035 + rnd() * 0.03, cols[i % cols.length]); } };
    const rubble = (x, z, n, power) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283; spit(bits, v(x + Math.cos(a) * 0.5, 0.1, z + Math.sin(a) * 0.5), v(Math.cos(a) * power * (0.3 + rnd() * 0.7), 3 + rnd() * power, Math.sin(a) * power * (0.3 + rnd() * 0.7)), 0.8 + rnd() * 0.4, 0.06 + rnd() * 0.13); } };

    // 베기 궤적: 부채 모양 띠. head(0~1.4)까지 빛이 지나가고 꼬리가 사라진다
    const arcs = Array.from({ length: 5 }, () => { const N = 40, geo = new T.BufferGeometry(), pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), idx = []; for (let i = 0; i <= N; i++) { uv.set([i / N, 0, i / N, 1], i * 4); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setIndex(idx);
      const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { head: { value: 0 }, fade: { value: 1 }, tint: { value: new T.Color() } }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float head, fade; uniform vec3 tint; void main(){ float tail = smoothstep(head - .85, head, q.x) * (1. - step(head, q.x)); float r = pow(q.y, 1.7) * smoothstep(1., .93, q.y); float streak = .75 + .25 * sin(q.y * 60. + q.x * 9.); vec3 c = mix(tint, vec3(1.), pow(q.y, 5.) * tail); gl_FragColor = vec4(c * tail * r * streak * fade * 2.1, 1.); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m);
      return { m, age: 9, life: 1, shape(a0, a1, r0, r1) { for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N), thin = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, i / N * 1.1)); const inner = r1 - (r1 - r0) * thin; pos.set([Math.sin(a) * inner, 0, Math.cos(a) * inner, Math.sin(a) * r1, 0, Math.cos(a) * r1], i * 6); } geo.attributes.position.needsUpdate = true; } }; }); let arcAt = 0;
    function slash(a0, a1, r0, r1, life, col, place) { const s = arcs[arcAt++ % 5]; s.shape(a0, a1, r0, r1); s.age = 0; s.life = life; s.m.material.uniforms.tint.value.set(col); s.m.rotation.set(0, 0, 0); s.m.rotation.order = 'YXZ'; place(s.m); }

    // 바닥의 빨간 표시
    const tele = (geo, kind) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { p: { value: 0 }, r0: { value: 0 }, uT: K.time, len: { value: 1 }, hop: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 q; uniform float p, r0, uT, len, hop; void main(){ float a; ${kind === 'line' ? 'float x = abs(q.x - .5) * 2.; float fill = step(q.y, p); float ed = smoothstep(.84, .96, x); float chev = step(.62, fract(q.y * len * .8 - x * .45 - uT * 1.6)); a = .28 + .3 * fill + .22 * chev * (1. - fill) + .6 * ed;' : 'float d = length(q - .5) * 2.; if (d > 1. || d < r0) discard; float k = (d - r0) / (1. - r0); float fill = step(k, p); float ed = smoothstep(.93, .97, d) + (r0 > 0. ? smoothstep(r0 + .04, r0 + .01, d) : 0.); a = .26 + .34 * fill + .25 * smoothstep(.06, 0., abs(k - p)) + .6 * ed;'} a *= (.82 + .18 * sin(uT * 18.)) * (1. - hop * .35); gl_FragColor = vec4(mix(mix(vec3(1., .12, .1), vec3(1., .75, .3), smoothstep(.75, 1., p) * .6), vec3(1., .85, .15), hop), min(.92, a)); }` })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; };
    const unit = new T.PlaneGeometry(1, 1); unit.translate(0, 0.5, 0); const lines = Array.from({ length: 8 }, () => tele(unit, 'line')), discs = Array.from({ length: 6 }, () => tele(new T.PlaneGeometry(2, 2), 'disc'));
    function drawMarks(g) { let l = 0, d = 0; for (const m of g.marks) { const o = m.kind === 'line' ? lines[l++] : discs[d++]; if (!o) continue; o.visible = true; o.material.uniforms.p.value = Math.min(1, m.t / m.time); o.position.set(m.x, 0.05 + (l + d) * 0.003, m.z); if (m.kind === 'line') { o.rotation.set(-Math.PI / 2, 0, m.a + Math.PI); o.scale.set(m.w, m.len, 1); o.material.uniforms.len.value = m.len; o.material.uniforms.hop.value = m.id === 'sweep' ? 1 : 0; } else { o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(m.r); o.material.uniforms.r0.value = (m.r0 || 0) / m.r; } } lines.slice(l).forEach((o) => { o.visible = false; }); discs.slice(d).forEach((o) => { o.visible = false; }); }

    const zaps = K.bolts(36), shade = new T.Mesh(new T.PlaneGeometry(60, 60), bright('#05010c', { transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); shade.renderOrder = 8; shade.position.z = -1; camera.add(shade);
    const blades = []; // 섬력일섬이 지나간 번개 줄. 터질 때까지 남는다
    const aura = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: '#ffe14a', blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 })); aura.renderOrder = 9; scene.add(aura); const dizzy = Array.from({ length: 5 }, () => still(add(scene, new T.OctahedronGeometry(0.14, 0), bright('#ffe14a'))));

    /* ---- 자세 ---- */
    const ease3 = (k) => 1 - (1 - k) ** 3, cam = { x: 0, z: 3, d: 11, shake: 0, punch: 0, side: 0 };
    let blink = 0, red = 0; const tints = []; mon.root.traverse((m) => { if (m.isMesh && m.material.isMeshLambertMaterial) tints.push([m, m.material]); }); const white = bright('#ffffff'), pain = bright('#ff5a4a'), mine = []; me.root.traverse((m) => { if (m.isMesh && (m.material.isMeshLambertMaterial || m.material.isMeshPhongMaterial) && m.parent !== head) mine.push([m, m.material]); });
    function poseMe(g, t) {
      const p = g.me, c = p.step >= 0 ? COMBO[p.step] : null, k = c ? p.t / c.time : 0, h = c ? c.hit / c.time : 0, r = p.run || 0, a = t * 15; const wind = c ? ease(seg(k, 0, h * 0.55)) : 0, cut = c ? ease3(seg(k, h * 0.55, h * 1.35)) : 0;
      me.root.visible = true; me.root.position.set(p.x, p.y, p.z); me.root.rotation.set(0, p.face, 0); me.hip.rotation.set(0.16 * r, 0, 0); me.hip.position.y = 0.42 + Math.abs(Math.sin(a)) * 0.1 * r; me.chest.rotation.set(0.1, 0.25, 0); me.head.rotation.set(0, -0.15, 0); me.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI) * 1 * r + (r ? 0 : (i ? 0.25 : -0.25)), 0, 0)); me.arms[0].rotation.set(-0.5 - Math.sin(a) * 0.6 * r, 0, -0.35); me.arms[1].rotation.set(-0.75 + Math.sin(t * 3) * 0.04, 0, 0.3); tool.rotation.set(0.9, 0, 0);
      if (p.air > 0) { const k2 = Math.sin(Math.PI * p.air / B0.jump.time); me.legs.forEach((l, i) => l.rotation.set((i ? -1.3 : -0.7) * k2, 0, 0)); me.arms.forEach((m, i) => m.rotation.set(-0.6 - 1.7 * k2, 0, (i ? 1 : -1) * (0.3 + 0.7 * k2))); me.hip.rotation.x = 0.25 * k2; }
      if (c) { me.legs.forEach((l, i) => l.rotation.set(i ? 0.75 * cut : -0.7 * cut, 0, 0)); me.hip.position.y = 0.42 - 0.06 * cut;
        if (p.step === 0) { const y = lerp(0.25, 1.5, wind) - 2.9 * cut; me.chest.rotation.set(0.12, y, 0.1); me.arms[1].rotation.set(-1.45, 0, 0.5 - 0.4 * cut); tool.rotation.x = lerp(0.9, 2.95, Math.max(wind, cut)); }
        if (p.step === 1) { const y = lerp(-0.4, -1.4, wind) + 2.7 * cut; me.chest.rotation.set(0.15 - 0.3 * cut, y, 0); me.arms[1].rotation.set(lerp(-0.5, -2.35, cut), 0, 0.1); tool.rotation.x = lerp(1.5, 2.95, Math.max(wind, cut)); }
        if (p.step === 2) { me.hip.rotation.y = -Math.PI * 2 * ease(seg(k, 0.1, 0.85)); me.hip.position.y = 0.42 + Math.sin(Math.PI * seg(k, 0.1, 0.85)) * 0.22; me.chest.rotation.set(0.1, 0, -0.15); me.arms[1].rotation.set(-0.25, 0, 1.55); me.arms[0].rotation.set(-0.25, 0, -1.5); tool.rotation.x = 3.05; }
        if (p.step === 3) { const up = Math.sin(Math.PI * Math.min(1, k / (h * 1.02))) * (k < h * 1.02 ? 1 : 0), down = ease3(seg(k, h * 0.7, h)); me.root.position.y = up * 1.7; me.hip.rotation.x = lerp(-0.45 * wind, 0.55, down); me.arms.forEach((m, i) => m.rotation.set(lerp(-3.3, -0.75, down), 0, (i ? 1 : -1) * 0.12)); tool.rotation.x = lerp(2.2, 2.9, down); me.legs.forEach((l, i) => l.rotation.set(up ? (i ? 0.9 : -0.9) : (i ? 0.6 : -0.8), 0, 0)); }
      }
      if (p.hurt > 0 && g.over !== 'lose') { const q = p.hurt / 0.32; me.hip.rotation.x = -0.6 * q; me.arms.forEach((m, i) => m.rotation.set(-1.9 * q, 0, (i ? 1 : -1) * 0.9)); me.root.position.y = Math.sin(Math.PI * q) * 0.35; }
      if (g.over === 'lose') { const q = Math.min(1, (fallen += 0.03)); me.hip.rotation.x = -1.45 * ease(q); me.hip.position.y = lerp(0.42, 0.2, q) + Math.sin(q * Math.PI) * 0.5; me.arms.forEach((m, i) => m.rotation.set(-0.3, 0, (i ? 1 : -1) * 1.3)); }
      if (g.over === 'win' && p.ult <= 0 && p.step < 0) { me.hip.position.y = 0.42 + Math.abs(Math.sin(t * 7)) * 0.25; me.arms.forEach((m, i) => m.rotation.set(-2.9, 0, (i ? 1 : -1) * 0.35)); tool.rotation.x = 2.8; }
      const blinkOn = p.safe > 0 && p.hurt <= 0 && !g.over && p.ult <= 0 && Math.floor(t * 14) % 2; me.root.visible = !blinkOn && !(p.ult > 0 && p.cuts > 0 && !p.boom); red = Math.max(0, red - 0.06); mine.forEach(([m, x]) => { m.material = red > 0.5 ? pain : x; });
    }
    let fallen = 0;
    function paintFoe(f) { blink = Math.max(0, blink - 1); const paint = blink > 0 ? white : f.st === 'dead' && f.t > CHAR ? coal : null; tints.forEach(([x, mat]) => { x.material = paint || mat; }); if (f.st === 'dead') crumble(f.t); }
    const starsOver = (f, t) => dizzy.forEach((s, i) => { const b = t * 5 + i * 1.257; s.visible = true; s.position.set(f.x + Math.cos(b) * 0.85 * FX, 2.95 * TALL + Math.sin(t * 7 + i) * 0.08, f.z + Math.sin(b) * 0.85 * FX); s.rotation.y = b; });
    function poseMonkey(g, t) {
      const f = g.foe, m = mon, w = f.wind || 1, rage = f.rage ? 1 : 0, r = f.run || 0, a = t * 9; m.rest(); m.wag(t, 1 + rage); m.root.visible = true; m.root.position.set(f.x, f.y, f.z); m.root.rotation.set(0, f.face, 0); m.hip.position.y = 0.5 + Math.abs(Math.sin(a)) * 0.12 * r; m.chest.scale.setScalar(1 + Math.sin(t * 5) * 0.015); let mad = 1, roar = 0.15;
      m.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI) * 0.8 * r, 0, 0)); m.arms.forEach((q, i) => { q.rotation.set(-0.35 + Math.sin(a + i * Math.PI) * 0.6 * r, 0, (i ? 1 : -1) * 0.35); q.elbow.rotation.x = -0.7; }); m.chest.rotation.x = 0.22;
      if (f.st === 'intro') { // 케이지에서 튀어나와 쿵 하고 내려선다
        const k = seg(f.t, 0.25, 0.8), land = seg(f.t, 0.8, 1.05), cx = Lab.cageX(0); m.root.position.set(lerp(cx, f.x, k), 0.16 + Math.sin(k * Math.PI) * 2.6, lerp(Lab.CAGE.z, f.z, k)); m.root.rotation.y = lerp(0.6, 0, k); m.root.rotation.x = k > 0 && k < 1 ? -k * Math.PI * 2 : 0; if (k < 1) m.arms.forEach((q, i) => q.rotation.set(-2.6, 0, (i ? 1 : -1) * 0.5)); else { const beat = Math.sin(f.t * 30), up = ease(land); m.hip.position.y = 0.5 - 0.16 * Math.sin(land * Math.PI); m.chest.rotation.x = -0.2 * up; m.head.rotation.x = -0.35 * up; m.arms.forEach((q, i) => { q.rotation.set(-1.1 + 0.3 * (i ? beat : -beat), 0, (i ? -1 : 1) * 0.2); q.elbow.rotation.x = -1.5; }); roar = up * (0.85 + 0.15 * Math.sin(t * 40)); } }
      if (f.st === 'slam') { const up = ease(seg(f.t, 0, w * 0.7)), down = ease3(seg(f.t, w * 0.86, w)); m.hip.position.y = 0.5 + 0.35 * up * (1 - down) - 0.12 * down; m.chest.rotation.x = lerp(0.22, -0.4, up) + 1.05 * down; m.arms.forEach((q, i) => { q.rotation.set(lerp(-0.4, -3, up) + 2.2 * down, 0, (i ? -1 : 1) * 0.12 * up); q.elbow.rotation.x = lerp(-0.7, -0.5, up) * (1 - down); }); roar = 0.4 + 0.6 * up; m.head.rotation.x = -0.4 * up + 0.2 * down; }
      if (f.st === 'throw') { const up = ease(seg(f.t, 0, w * 0.75)), go = ease3(seg(f.t, w * 0.92, w + 0.1)); m.chest.rotation.set(0.1 - 0.25 * up + 0.5 * go, -0.9 * up + 1.7 * go, 0); m.arms[1].rotation.set(lerp(-0.4, -2.9, up) + 1.9 * go, 0, 0.3); m.arms[0].rotation.set(-1.2 * up * (1 - go), 0, -0.3); roar = 0.3 + 0.7 * go; if (up > 0.3 && !go) { hold.visible = true; m.arms[1].fist.updateWorldMatrix(true, false); m.arms[1].fist.getWorldPosition(hold.position); hold.rotation.z = t * 9; } }
      if (f.st === 'leap') { const air = f.air || 1, crouch = ease(seg(f.t, 0, w * 0.8)) * (1 - seg(f.t, w, w + 0.08)), fly = seg(f.t, w, w + air), land = f.t > w + air ? 1 - seg(f.t, w + air, w + air + 0.35) : 0; m.hip.position.y = 0.5 - 0.24 * crouch - 0.2 * land; m.chest.rotation.x = 0.22 + 0.5 * crouch + 0.45 * land; m.arms.forEach((q, i) => { q.rotation.set(fly > 0 && fly < 1 ? -3 + 1.6 * seg(fly, 0.7, 1) : 0.9 * crouch - 1.1 * land, 0, (i ? 1 : -1) * (0.3 + 0.4 * land)); q.elbow.rotation.x = fly > 0 && fly < 1 ? -0.3 : -0.7; }); m.legs.forEach((l, i) => l.rotation.set(fly > 0 && fly < 1 ? -1 : 0, 0, (i ? 1 : -1) * 0.3 * (crouch + land))); roar = 0.3 + 0.7 * fly; }
      if (f.st === 'roll') { const q = f.t - w, curl = ease(seg(f.t, w * 0.2, w * 0.8)); m.hip.position.y = lerp(0.5, 0.42, curl); m.chest.rotation.x = 0.22 + 1.1 * curl; m.head.rotation.x = 0.5 * curl; m.arms.forEach((x, i) => { x.rotation.set(-1.7 * curl, 0, (i ? -1 : 1) * 0.3 * curl); x.elbow.rotation.x = -1.6 * curl; }); m.legs.forEach((l) => l.rotation.set(-1.5 * curl, 0, 0)); if (q < 0) { m.root.position.x += Math.sin(t * 60) * 0.05 * curl; } else { m.pivot = (m.pivot || 0) + 0.38; m.root.rotation.x = m.pivot; m.root.position.y = 0.95 - Math.cos(m.pivot) * 0.95; m.root.position.x -= Math.sin(f.face) * Math.sin(m.pivot) * 0.95; m.root.position.z -= Math.cos(f.face) * Math.sin(m.pivot) * 0.95; } roar = 0.05; } else m.pivot = 0;
      if (f.st === 'dizzy') { m.hip.rotation.z = Math.sin(t * 5) * 0.16; m.hip.position.y = 0.42; m.head.rotation.set(0.25, 0, Math.sin(t * 5 + 1) * 0.3); m.arms.forEach((q, i) => { q.rotation.set(0.15, 0, (i ? 1 : -1) * 0.5); q.elbow.rotation.x = -0.15; }); mad = -0.6; roar = 0.5; starsOver(f, t); }
      if (f.st === 'roar') { const q = Math.sin(seg(f.t, 0, 1.4) * Math.PI) ** 0.4, beat = Math.sin(t * 34); m.hip.position.y = 0.5 + Math.abs(Math.sin(t * 17)) * 0.1; m.chest.rotation.x = -0.35 * q; m.head.rotation.set(-0.45 * q, Math.sin(t * 30) * 0.06, 0); m.arms.forEach((x, i) => { x.rotation.set(-1.2 + 0.35 * (i ? beat : -beat), 0, (i ? -1 : 1) * 0.25); x.elbow.rotation.x = -1.5; }); roar = 1; }
      if (f.st === 'dead') { const q = seg(f.t, 0, 0.75), e = ease3(q); m.root.position.y = Math.sin(q * Math.PI) * 1.5; m.hip.rotation.x = -1.5 * e; m.root.rotation.y = f.face; m.hip.position.y = lerp(0.5, 0.36, e); m.arms.forEach((x, i) => { x.rotation.set(-0.5, 0, (i ? 1 : -1) * 1.5); x.elbow.rotation.x = 0; }); m.legs.forEach((l, i) => l.rotation.set(-0.3, 0, (i ? 1 : -1) * 0.35)); mad = -1; roar = 0.7; m.glow.material.opacity = 0; }
      if (f.hurt > 0 && !['leap', 'roll', 'dead'].includes(f.st)) { const q = f.hurt / 0.16; m.chest.rotation.x -= 0.22 * q; m.hip.rotation.z += 0.1 * q * (blinkSide ? 1 : -1); m.chest.scale.set(1 + 0.08 * q, 1 - 0.08 * q, 1 + 0.08 * q); }
      if (g.me.ult > 0) m.head.rotation.set(-0.2, 0, Math.sin(t * 30) * 0.05);
      m.face(f.st === 'dead', mad, roar); m.mutate(1, f.st !== 'dead'); if (f.st !== 'dead') m.glow.material.opacity = 0.16 + rage * (0.3 + 0.12 * Math.sin(t * 8)); m.glow.scale.setScalar(3.4 + rage * 0.8);
      paintFoe(f);
    }
    // 고릴라: 묵직하게. 주먹을 모아 내려치고, 바닥에서 바위를 뽑아 던지고, 어깨로 들이받고, 가슴을 친 뒤 쿵 쿵 쿵
    function poseGorilla(g, t) {
      const f = g.foe, m = mon, w = f.wind || 1, rage = f.rage ? 1 : 0, r = f.run || 0, a = t * 8; m.rest(); m.root.visible = true; m.root.position.set(f.x, f.y, f.z); m.root.rotation.set(0, f.face, 0); m.body.position.y += Math.abs(Math.sin(a)) * 0.08 * r; m.body.scale.setScalar(1 + Math.sin(t * 4) * 0.012); let roar = 0.05;
      const arms = (x, z = 0.14, y = 1) => m.arms.forEach((q, i) => { q.rotation.set(x, 0, (i ? 1 : -1) * z); q.scale.y = y; }), beat = Math.sin(t * 24);
      m.arms.forEach((q, i) => { q.rotation.x += Math.sin(a + i * Math.PI) * 0.6 * r; }); m.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI + Math.PI) * 0.6 * r, 0, 0));
      if (f.st === 'intro') { const k = seg(f.t, 0.25, 0.8), land = seg(f.t, 0.8, 1.05), cx = Lab.cageX(NUM); m.root.position.set(lerp(cx, f.x, k), 0.16 * (1 - k) + Math.sin(k * Math.PI) * 2.2, lerp(Lab.CAGE.z, f.z, k)); m.root.rotation.y = lerp(-0.8, 0, k); if (k < 1) { arms(-2.9 * Math.min(1, k * 4), 0.3); m.legs.forEach((l) => l.rotation.set(0.5 * Math.min(1, k * 4), 0, 0)); } else { m.body.position.y -= 0.2 * Math.sin(land * Math.PI); m.pound(beat, ease(land)); roar = ease(land); } }
      if (f.st === 'slam') { const up = ease(seg(f.t, 0, w * 0.7)), down = ease3(seg(f.t, w * 0.86, w)); m.body.position.y += 0.22 * up * (1 - down) - 0.12 * down; m.body.rotation.x = lerp(0.22, -0.4, up) + 1.05 * down; arms(lerp(-0.45, -3.05, up) + 2.1 * down, -0.16 * up); m.head.rotation.x = -0.15 - 0.25 * up; roar = 0.3 + 0.7 * up; }
      if (f.st === 'throw') { const dig = ease(seg(f.t, 0, w * 0.3)), lift = ease(seg(f.t, w * 0.38, w * 0.72)), go = ease3(seg(f.t, w * 0.92, w + 0.1)); m.body.rotation.x = 0.22 + 0.75 * dig - 1.25 * lift + 0.9 * go; m.body.position.y -= 0.12 * dig * (1 - lift); arms(lerp(-0.45, -1.15, dig) - 1.95 * lift + 1.9 * go, 0.04); m.head.rotation.x = -0.15 - 0.3 * lift; roar = 0.9 * lift; if (f.t < w * 0.38 && dig > 0.6) m.root.position.x += Math.sin(t * 60) * 0.03; if (dig > 0.9 && !go) { const p = v(0, 0, 0), q = v(0, 0, 0); m.arms.forEach((x) => { x.fist.updateWorldMatrix(true, false); p.add(x.fist.getWorldPosition(q)); }); hold.visible = true; hold.position.copy(p.multiplyScalar(0.5)).add(v(0, 0.35 * lift, 0)); hold.scale.setScalar(1.7); hold.rotation.set(0, f.face, 0); } }
      if (f.st === 'leap') { const air = f.air || 1, crouch = ease(seg(f.t, 0, w * 0.8)) * (1 - seg(f.t, w, w + 0.08)), fly = seg(f.t, w, w + air), land = f.t > w + air ? 1 - seg(f.t, w + air, w + air + 0.35) : 0, mid = fly > 0 && fly < 1; m.body.position.y -= 0.24 * crouch + 0.22 * land; m.body.rotation.x = 0.22 + 0.4 * crouch + 0.4 * land - (mid ? 0.3 : 0); arms(mid ? -3 + 1.7 * seg(fly, 0.75, 1) : -0.45 + 1.1 * crouch - 0.6 * land, 0.2 + 0.4 * land); m.legs.forEach((l, i) => l.rotation.set(mid ? 0.6 : 0, 0, (i ? 1 : -1) * 0.25 * (crouch + land))); roar = 0.3 + 0.7 * fly; }
      if (f.st === 'roll') { const q = f.t - w, low = ease(seg(f.t, 0, w * 0.6)), b = t * 24; m.body.rotation.set(0.22 + 0.5 * low, 0.45 * low, 0); m.head.rotation.set(-0.5 * low, -0.4 * low, 0); m.arms[1].rotation.set(-1.25 * low, 0, -0.5 * low); m.arms[1].scale.y = 1 - 0.3 * low; m.arms[0].rotation.set(0.5 * low, 0, -0.25); if (q < 0) { m.body.position.y -= 0.1 * low; m.legs[0].rotation.x = Math.max(0, Math.sin(t * 14)) * 0.8; m.root.position.x += Math.sin(t * 50) * 0.03 * low; roar = 0.5; } else { m.body.position.y += Math.abs(Math.sin(b)) * 0.14; m.legs.forEach((l, i) => l.rotation.set(Math.sin(b + i * Math.PI) * 1, 0, 0)); m.arms[0].rotation.x = Math.sin(b) * 0.9; roar = 1; } }
      if (f.st === 'quake') { const late = f.late || 1, n = Math.min(2, Math.max(0, Math.floor((f.t - w) / late) + 1)), at = w + n * late, lead = n ? late : 0.45, up = f.t > w + 2 * late ? 0 : ease(seg(f.t, at - lead * 0.6, at - lead * 0.25)), down = ease3(seg(f.t, at - lead * 0.2, at)), after = f.t >= w ? 1 - up : 0; if (f.t < w - 0.3) m.pound(beat, ease(seg(f.t, 0, 0.25))); const k = Math.max(up, after); if (f.t > w - 0.3) { m.body.rotation.x = lerp(lerp(0.9, -0.35, up), 0.9, down * up); arms(lerp(lerp(-0.95, -3, up), -0.95, down * up), 0.1); m.body.position.y += lerp(-0.12, 0.25, up * (1 - down)); } roar = 0.6 + 0.4 * k; }
      if (f.st === 'dizzy') { m.body.rotation.set(0.35, 0, Math.sin(t * 4) * 0.14); m.body.position.y = 0.86; m.head.rotation.set(0.25, 0, Math.sin(t * 4 + 1) * 0.3); arms(-0.2, 0.25); roar = 0.5; starsOver(f, t); }
      if (f.st === 'roar') { m.pound(beat, Math.sin(seg(f.t, 0, 1.4) * Math.PI) ** 0.4); m.head.rotation.y = Math.sin(t * 30) * 0.06; roar = 1; }
      if (f.st === 'dead') { const q = seg(f.t, 0, 0.75), e = ease3(q); m.root.position.y = Math.sin(q * Math.PI) * 1.1; m.body.rotation.x = -1.5 * e; m.body.position.y = lerp(0.95, 0.58, e); arms(-0.3, 1.35); m.legs.forEach((l, i) => l.rotation.set(-0.3, 0, (i ? 1 : -1) * 0.3)); roar = 0.5; m.glow.material.opacity = 0; }
      if (f.hurt > 0 && !['leap', 'roll', 'dead'].includes(f.st)) { const q = f.hurt / 0.16; m.body.rotation.x -= 0.16 * q; m.body.rotation.z += 0.07 * q * (blinkSide ? 1 : -1); m.body.scale.set(1 + 0.06 * q, 1 - 0.06 * q, 1 + 0.06 * q); }
      m.maw.scale.y = 0.25 + roar * (0.95 + 0.1 * Math.sin(t * 40)); m.shut(f.st === 'dead'); m.mutate(f.st === 'dead' ? 0 : 1); if (f.st !== 'dead') m.glow.material.opacity = 0.16 + rage * (0.3 + 0.12 * Math.sin(t * 8)); m.glow.scale.setScalar(3.8 + rage * 0.8);
      paintFoe(f);
    }
    /* ---- 크라켄: 바닥을 쓰는 긴 촉수(whip)와 발밑에서 솟는 촉수(spouts) ---- */
    const skinSea = sea && K.round('#5a6fe0', '#232a78'), limbs = (parent, n, q0, q1, len) => { const links = Lab.chain(K, parent, n, q0, q1, len, skinSea, 0.024); links.forEach((l, j) => { const q = lerp(q0, q1, j / (n - 1)); for (const k of [0.25, 0.75]) add(l, ball(q * 0.42, 10), '#ffb0d0', 0, len * k, -q * 0.86).scale.z = 0.5; }); return links; };
    const whip = sea && group(scene), whipLinks = sea && (() => { whip.rotation.x = Math.PI / 2; whip.visible = false; return limbs(whip, 14, 0.36, 0.17, 0.82); })(), spouts = sea ? Array.from({ length: 6 }, () => { const g = group(scene); g.visible = false; return { g, links: limbs(g, 6, 0.3, 0.1, 0.46), t: 9 }; }) : []; let spoutAt = 0;
    function drawSea(g, t, dt) {
      const s = g.sweep; whip.visible = !!s; if (s) { whip.position.set(s.x, 0.3, AREA.back - 0.7); whipLinks.forEach((l, j) => { l.rotation.set(0, 0, j ? Math.sin(t * 9 - j * 0.9) * 0.1 : 0); }); for (let i = 0; i < 2; i++) { const z = AREA.back + rnd() * (AREA.front - AREA.back); spit(fogs, v(s.x - s.dir * 0.3, 0.15, z), v(-s.dir * 2, 1 + rnd(), 0), 0.45, 0.2 + rnd() * 0.15); spit(sparks, v(s.x + s.dir * 0.3, 0.2, z), v(s.dir * (3 + rnd() * 3), 2 + rnd() * 3, 0), 0.35, 0.04, color); } }
      for (const q of spouts) { q.t += dt; q.g.visible = q.t < 0.85; if (!q.g.visible) continue; const k = q.t < 0.14 ? ease3(q.t / 0.14) : 1 - ease(seg(q.t, 0.45, 0.85)); q.g.position.y = -2.9 * (1 - k); q.links.forEach((l, j) => l.rotation.set(Math.sin(q.t * 12 - j * 0.8) * 0.16, 0, Math.cos(q.t * 10 - j * 0.7) * 0.16)); }
    }
    function poseKraken(g, t) {
      const f = g.foe, m = mon, w = f.wind || 1, rage = f.rage ? 1 : 0, wild = (f.run || 0) * 0.25 + rage * 0.15; m.idle(t, wild); m.root.visible = true; m.root.position.set(f.x, f.y, f.z); m.root.rotation.set(0, f.face, 0); m.body.rotation.x = 0; let open = 0.35;
      const front = [m.legs[0], m.legs[7]], bendLeg = (l, k, base, rest, len = 1) => l.forEach((q, j) => { q.rotation.x = lerp(q.rotation.x, j ? rest : base, k); q.rotation.z *= 1 - k; q.scale.y = j ? 1 : lerp(1, len, k); }); m.legs.forEach((l) => { l[0].scale.y = 1; });
      const plunge = (k) => { front.forEach((l) => bendLeg(l, k, 0.25, 0.1, 1.15)); m.body.position.y -= 0.16 * k; m.body.rotation.x = 0.2 * k; };
      if (f.st === 'intro') { const k = seg(f.t, 0.25, 0.8), land = seg(f.t, 0.8, 1.05); m.root.position.set(lerp(Lab.cageX(NUM), f.x, k), Math.sin(k * Math.PI) * 2.2, lerp(Lab.CAGE.z + 1.4, f.z, k)); if (k < 1) m.legs.forEach((l) => bendLeg(l, 0.8, 0.5, 0)); else { const q = Math.sin(land * Math.PI); m.body.scale.set(1 + 0.25 * q, 1 - 0.3 * q, 1 + 0.25 * q); m.legs.forEach((l, i) => bendLeg(l, ease(land), -0.9 + Math.sin(t * 20 + i) * 0.12, -0.15)); open = 1.3; } }
      if (f.st === 'slam') { const up = ease(seg(f.t, 0, w * 0.7)), down = ease3(seg(f.t, w * 0.86, w)), base = lerp(lerp(-0.2, -1.75, up), 0.02, down); front.forEach((l) => bendLeg(l, Math.max(up, down), base, lerp(-0.12, 0.05, down), 1.35)); m.body.position.y += 0.25 * up * (1 - down) - 0.15 * down; m.body.rotation.x = -0.25 * up + 0.5 * down; open = 0.3 + up; }
      if (f.st === 'throw') { const puff = ease(seg(f.t, 0, w * 0.85)), go = ease3(seg(f.t, w * 0.95, w + 0.1)), back2 = puff * (1 - go); m.body.scale.set(1 + 0.22 * back2, 1 + 0.1 * back2 - 0.12 * go, 1 + 0.22 * back2); m.body.rotation.x = -0.4 * back2 + 0.35 * go * (1 - seg(f.t, w + 0.1, w + 0.5)); open = 0.4 + 1.6 * puff; if (puff > 0.1 && !go) { hold.visible = true; m.root.updateMatrixWorld(true); hold.position.copy(m.mouth.getWorldPosition(v(0, 0, 0))).add(v(Math.sin(f.face) * 0.3, 0, Math.cos(f.face) * 0.3)); hold.scale.setScalar(1.3 * puff); } }
      if (f.st === 'sweep') { plunge(ease(seg(f.t, 0, w * 0.4))); m.root.position.x += Math.sin(t * 55) * 0.025; m.body.rotation.z = (f.dir || 1) * 0.2 * Math.sin(seg(f.t, w * 0.8, w + 1.6) * Math.PI); open = 1.2; }
      if (f.st === 'rise') { plunge(ease(seg(f.t, 0, 0.35))); m.body.position.y += Math.sin(t * 16) * 0.05; open = 0.9; }
      if (f.st === 'dizzy') { m.body.position.y = 0.6; m.body.rotation.set(0.15, 0, Math.sin(t * 4) * 0.2); m.body.scale.set(1.08, 0.9, 1.08); m.legs.forEach((l) => bendLeg(l, 0.8, 0.15, 0.02)); open = 0.6; starsOver(f, t); }
      if (f.st === 'roar') { const k = Math.sin(seg(f.t, 0, 1.4) * Math.PI) ** 0.4; m.legs.forEach((l, i) => bendLeg(l, k, -1.3 + Math.sin(t * 22 + i * 1.3) * 0.25, -0.12)); m.body.position.y += 0.2 * k; m.body.rotation.z = Math.sin(t * 30) * 0.05; open = 1.8; }
      if (f.st === 'dead') { const q = seg(f.t, 0, 0.75), e = ease3(q); m.root.position.y = Math.sin(q * Math.PI) * 1; m.body.rotation.set(-0.5 * e, 0, 0.25 * e); m.body.position.y = lerp(0.78, 0.3, e); m.body.scale.set(1 + 0.2 * e, 1 - 0.25 * e, 1 + 0.2 * e); m.legs.forEach((l) => bendLeg(l, e, -0.35, 0)); m.glow.material.opacity = 0; open = 0.5; }
      if (f.hurt > 0 && f.st !== 'dead') { const q = f.hurt / 0.16; m.body.rotation.x -= 0.2 * q; m.body.rotation.z += 0.1 * q * (blinkSide ? 1 : -1); m.body.scale.set(1 + 0.1 * q, 1 - 0.1 * q, 1 + 0.1 * q); }
      m.beak.scale.y = open; m.shut(f.st === 'dead'); m.mutate(f.st === 'dead' ? 0 : 1); if (f.st !== 'dead') m.glow.material.opacity = 0.16 + rage * (0.3 + 0.12 * Math.sin(t * 8)); paintFoe(f);
    }

    /* ---- 드래곤: 하늘에서 쏘는 레이저 ---- */
    const ray = sky && [['#ff4a1c', 0.34, 0.5], ['#ffb02e', 0.2, 0.75], ['#ffffff', 0.1, 1]].map(([c, q, a]) => { const m = new T.Mesh(new T.CylinderGeometry(q * 0.6, q, 1, 14, 1, true), bright(c, { transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 7; scene.add(m); return m; }), scorch = sky ? Array.from({ length: 4 }, () => { const m = new T.Mesh(unit, bright('#ff7a1c', { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 3; scene.add(m); return { m, t: 9 }; }) : [], core = sky && new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: '#ff9d2e', blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); let burnAt = -1; if (sky) { core.visible = false; scene.add(core); }
    function drawSky(g, t, dt) {
      const b = g.beam, f = g.foe; ray.forEach((m) => { m.visible = !!b; }); core.visible = false; const mouth = () => { mon.root.updateMatrixWorld(true); return mon.mouth.getWorldPosition(v(0, 0, 0)); };
      if (f.st === 'laser' && f.lane) { const k = b ? 1 : seg(f.lane.t / f.lane.time, 0.15, 1); core.visible = k > 0; core.position.copy(mouth()); core.scale.setScalar((0.5 + 2 * k) * (1 + 0.12 * Math.sin(t * 60))); if (!b && k > 0) for (let i = 0; i < 2; i++) { const a = rnd() * 6.283, d = v(Math.cos(a), rnd() - 0.5, Math.sin(a)); spit(sparks, core.position.clone().add(d), d.multiplyScalar(-4), 0.22, 0.045, i ? '#ffe14a' : color); } }
      if (b) { const A = mouth(), far = Math.min(b.far, b.len), E = v(b.x + Math.sin(b.a) * far, 0.05, b.z + Math.cos(b.a) * far), d = A.clone().sub(E), n = d.length(); ray.forEach((m, i) => { m.position.copy(E).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, side.copy(d).normalize()); const w = 1 + 0.18 * Math.sin(t * 90 + i * 2); m.scale.set(w, n, w); }); fire(E, 5, 9, ['#ffffff', '#ffe14a', '#ff5a1c']); spit(bits, E, v((rnd() - 0.5) * 6, 4 + rnd() * 4, (rnd() - 0.5) * 6), 0.7, 0.06 + rnd() * 0.1); spit(fogs, E, v((rnd() - 0.5) * 2, 1.5, (rnd() - 0.5) * 2), 0.5, 0.35); cam.shake = Math.max(cam.shake, 0.45); const s = scorch[burnAt]; if (s) { s.t = 0; s.m.scale.set(b.w * 0.75, Math.max(0.01, far), 1); } }
      for (const s of scorch) { s.t += dt; s.m.visible = s.t < 0.9; s.m.material.opacity = 0.75 * (1 - s.t / 0.9) ** 2; }
    }
    const burn = (b) => { burnAt = (burnAt + 1) % 4; const s = scorch[burnAt]; s.t = 0; s.m.position.set(b.x, 0.06 + burnAt * 0.002, b.z); s.m.rotation.set(-Math.PI / 2, 0, b.a + Math.PI); };
    function poseDragon(g, t) {
      const f = g.foe, m = mon, w = f.wind || 1, rage = f.rage ? 1 : 0, r = f.run || 0; m.idle(t, 0.12 + rage * 0.1); m.root.visible = true; m.root.position.set(f.x, f.y, f.z); m.root.rotation.set(0, f.face, 0); m.body.rotation.set(0, 0, 0); m.body.position.y += Math.abs(Math.sin(t * 8)) * 0.12 * r; m.body.rotation.z = Math.sin(t * 8) * 0.07 * r; m.body.scale.setScalar(1); let open = 0.08; const claws = (x, s = 1) => m.arms.forEach((a) => { a.rotation.x = x; a.scale.setScalar(s); }), head2 = (n, h) => { m.neck.rotation.x = n; m.head.rotation.x = h; }; claws(0);
      if (f.st === 'intro') { const k = seg(f.t, 0.2, 0.8), land = seg(f.t, 0.8, 1.05); m.root.position.set(f.x, (1 - k * k) * 4.5, lerp(Lab.CAGE.z + 1.5, f.z, k)); m.flap(Math.sin(t * 16), 1.25, 1 - 0.6 * ease(land)); if (k === 1) { const q = Math.sin(land * Math.PI); m.body.scale.set(1 + 0.15 * q, 1 - 0.2 * q, 1 + 0.15 * q); head2(lerp(0.2, -0.3, ease(land)), 0); open = 0.8 * land; } }
      if (f.st === 'slam') { const up = ease(seg(f.t, 0, w * 0.7)), down = ease3(seg(f.t, w * 0.86, w)); m.body.rotation.x = -0.45 * up + 1.05 * down; m.body.position.y += 0.35 * up * (1 - down) + 0.05 * down; claws(-2.3 * up + 1.7 * down, 1 + 0.9 * up); m.flap(lerp(0.9, -0.8, down), 1.15, up); head2(0.1 - 0.3 * up, 0.2 * down); open = 0.3 + 0.5 * up; }
      if (f.st === 'throw') { const k = ease(seg(f.t, 0, w * 0.8)), go = ease3(seg(f.t, w * 0.95, w + 0.08)); head2(0.22 - 0.75 * k + 1.15 * go, -0.22 + 0.25 * k - 0.1 * go); m.body.rotation.x = -0.18 * k + 0.35 * go; m.body.scale.setScalar(1 + 0.07 * k * (1 - go)); m.flap(0.6 * k - 0.9 * go, 1, k); open = 0.15 + 0.65 * k; if (k > 0.1 && !go) { m.root.updateMatrixWorld(true); hold.visible = true; hold.position.copy(m.mouth.getWorldPosition(v(0, 0, 0))); hold.scale.setScalar(1.15 * k); } }
      if (f.st === 'roll') { const q = f.t - w, k = ease(seg(f.t, 0, w * 0.7)); if (q < 0) { m.body.rotation.x = -0.25 * k; m.flap(0.9, 1.3, k); m.body.position.y += 0.25 * k + Math.sin(t * 40) * 0.015; head2(0.3, -0.1); open = 0.4; } else { m.body.rotation.x = 1.15; m.body.position.y = 0.95; m.flap(Math.sin(t * 26) * 0.5 + 0.1, 1.35, 1); head2(-0.25, -0.6); open = 0.7; } }
      if (f.st === 'laser') { const aim = f.lane ? 1 : 0.4; m.flap(Math.sin(t * 13), 1.45, 1); m.body.position.y += Math.sin(t * 6.5) * 0.1; m.body.rotation.x = 0.2; if (f.lane) { const b = g.beam, far = b ? b.far : f.lane.len * 0.3, a = f.lane.a, tx = f.lane.x + Math.sin(a) * far, tz = f.lane.z + Math.cos(a) * far; m.root.rotation.y = Math.atan2(clamp(tx, -6, 6) - f.x, Math.max(1.5, tz - f.z)); } head2(0.35 * aim, 0.35 * aim); m.head.rotation.y = 0; open = f.lane ? 0.85 : 0.3; }
      if (f.st === 'dizzy') { m.body.rotation.set(0.2, 0, Math.sin(t * 4) * 0.14); m.body.position.y = 0.62; m.flap(-0.9, 1, 1); head2(0.55, 0.3); m.head.rotation.z = Math.sin(t * 4 + 1) * 0.3; open = 0.45; starsOver(f, t); } else m.head.rotation.z = 0;
      if (f.st === 'roar') { const k = Math.sin(seg(f.t, 0, 1.4) * Math.PI) ** 0.4; m.flap(0.5 + 0.3 * Math.sin(t * 24), 1.4, k); head2(0.2 - 0.5 * k, -0.2); m.body.position.y += 0.15 * k; claws(-1.2 * k, 1 + 0.4 * k); open = 0.95; }
      if (f.st === 'dead') { const q = seg(f.t, 0, 0.75), e = ease3(q); m.root.position.y = Math.sin(q * Math.PI) * 1.1; m.body.rotation.x = -1.4 * e; m.body.position.y = lerp(0.72, 0.5, e); m.flap(-0.1, 1.2, e); head2(-0.2, -0.3); m.glow.material.opacity = 0; open = 0.5; }
      if (f.hurt > 0 && !['roll', 'dead'].includes(f.st)) { const q = f.hurt / 0.16; m.body.rotation.x -= 0.16 * q; m.body.rotation.z += 0.08 * q * (blinkSide ? 1 : -1); m.body.scale.set(1 + 0.07 * q, 1 - 0.07 * q, 1 + 0.07 * q); }
      m.jaw.rotation.x = open * (1 + 0.06 * Math.sin(t * 40)); m.shut(f.st === 'dead'); m.mutate(f.st === 'dead' ? 0 : 1); if (f.st !== 'dead') m.glow.material.opacity = 0.16 + rage * (0.3 + 0.12 * Math.sin(t * 8)); paintFoe(f);
    }
    /* ---- 거미: 송곳니로 물고, 거미줄로 묶고, 새끼를 낳는다 ---- */
    const kids = web && Lab.brood(K, B0.spider.brood.n), cocoon = web && Lab.cocoon(K, scene); if (web) kids.hide();
    function drawWeb(g, t) {
      const p = g.me, f = g.foe, tied = f.st === 'pull' && p.tied > 0; cocoon.visible = tied; if (tied) { const k = ease3(seg(f.t, 0, 0.2)); cocoon.position.set(p.x, 0.05, p.z); cocoon.rotation.y = f.t * 9 * (1 - k) + p.face; cocoon.scale.set(1 + 0.05 * Math.sin(t * 40), k, 1); }
      kids.clear(); if (f.st === 'brood' || g.over) for (const c of g.kids) { const s = ease3(c.s) * 0.42; kids.put(c.x, c.y, c.z, c.a, s, t * 1.6 + c.i * 1.3, g.over || f.t > B0.spider.brood.leap ? 1 : 0.6); } kids.flush();
      if (tied) for (let i = 0; i < 5; i++) { mon.root.updateMatrixWorld(true); const A = mon.mouth.getWorldPosition(v(0, 0, 0)); zaps.zap(A, v(p.x, 0.5 + i * 0.22, p.z), 0.025, 0.05, i, 0.9); }
    }
    function poseSpider(g, t) {
      const f = g.foe, m = mon, w = f.wind || 1, rage = f.rage ? 1 : 0, r = f.run || 0; m.root.visible = true; m.root.position.set(f.x, f.y, f.z); m.root.rotation.set(0, f.face, 0); m.stance(t, r, rage * 0.2); let fang = 0.15 + 0.1 * Math.sin(t * 4), sac = 1 + 0.02 * Math.sin(t * 3);
      if (f.st === 'intro') { const k = seg(f.t, 0.25, 0.8), land = seg(f.t, 0.8, 1.05); m.root.position.set(lerp(Lab.cageX(NUM), f.x, k), Math.sin(k * Math.PI) * 2.6, lerp(Lab.CAGE.z + 1.4, f.z, k)); m.spread(Math.sin(k * Math.PI)); if (k === 1) { m.body.position.y -= 0.25 * Math.sin(land * Math.PI); m.rear(ease(land), Math.sin(t * 26) * 0.2); fang = land; } }
      if (f.st === 'slam') { const up = ease(seg(f.t, 0, w * 0.7)), down = ease3(seg(f.t, w * 0.86, w)); m.rear(up * (1 - down), Math.sin(t * 30) * 0.08); m.body.rotation.x += 0.45 * down * (1 - seg(f.t, w + 0.1, w + 0.5)); m.body.position.y -= 0.16 * down; fang = 0.5 * up; }
      if (f.st === 'leap') { const air = f.air || 1, crouch = ease(seg(f.t, 0, w * 0.8)) * (1 - seg(f.t, w, w + 0.08)), fly = seg(f.t, w, w + air), land = f.t > w + air ? 1 - seg(f.t, w + air, w + air + 0.35) : 0; m.body.position.y -= 0.34 * crouch + 0.3 * land; m.spread(Math.sin(fly * Math.PI) + 0.5 * crouch + 0.5 * land); fang = 0.3 + 0.5 * fly; }
      if (f.st === 'bite') { const k = ease(seg(f.t, 0, w * 0.75)); if (f.n < 2) { m.rear(k * 0.8, Math.sin(t * 34) * 0.1); m.root.position.x += Math.sin(t * 60) * 0.03 * k; m.root.position.z -= 0.3 * k * Math.cos(f.face); fang = 0.2 + 0.9 * k; } else if (f.n === 2) { m.stance(t * 2.2, 1, 0.3); m.body.position.y -= 0.18; m.body.rotation.x = 0.12; fang = 1.25; } else { m.body.rotation.x = 0.35; fang = 0.1; } }
      if (f.st === 'web') { const k = ease(seg(f.t, 0, w * 0.85)), go = ease3(seg(f.t, w * 0.95, w + 0.1)); m.rear(k * 0.45 * (1 - go), 0); m.root.position.z -= Math.cos(f.face) * 0.25 * k * (1 - go); m.body.rotation.x += 0.3 * go * (1 - seg(f.t, w + 0.1, w + 0.5)); fang = 0.3 + 0.8 * k * (1 - go); sac = 1 + 0.16 * k * (1 - go); if (k > 0.1 && !go) { m.root.updateMatrixWorld(true); hold.visible = true; hold.position.copy(m.mouth.getWorldPosition(v(0, 0, 0))); hold.rotation.y = t * 8; hold.scale.setScalar(1.1 * k); } }
      if (f.st === 'pull') { const k = seg(f.t, 0.35, B0.spider.web.pull); m.stance(t * 2, f.n ? 0 : 1, 0.3); m.rear(f.n ? 1 - ease3(seg(f.t, B0.spider.web.pull, B0.spider.web.pull + 0.15)) : ease(k), 0); fang = 0.9; }
      if (f.st === 'brood') { const q = B0.spider.brood, k = ease(seg(f.t, 0, 0.5)), pop = seg(f.t, q.birth, q.birth + 0.15), calm = seg(f.t, q.birth + 0.5, q.birth + 1); m.rear(k * (1 - calm * 0.5), Math.sin(t * 24) * 0.2); sac = lerp(1 + 0.75 * ease(seg(f.t, 0.2, q.birth)) + 0.08 * Math.sin(t * 40) * seg(f.t, 0.6, q.birth), 0.82, ease3(pop)); fang = 0.7 + 0.4 * Math.sin(t * 20); }
      if (f.st === 'dizzy') { m.body.position.y = 0.55; m.spread(0.45); m.body.rotation.set(0.12, 0, Math.sin(t * 4) * 0.14); starsOver(f, t); fang = 0.6; }
      if (f.st === 'roar') { const k = Math.sin(seg(f.t, 0, 1.4) * Math.PI) ** 0.4; m.rear(k, Math.sin(t * 30) * 0.25); fang = 1 + 0.2 * Math.sin(t * 40); }
      if (f.hurt > 0 && !['leap', 'brood'].includes(f.st)) { const q = f.hurt / 0.16; m.body.rotation.x -= 0.14 * q; m.body.rotation.z += 0.1 * q * (blinkSide ? 1 : -1); }
      m.fangs2(fang); m.swell(sac); m.mutate(1); m.glow.material.opacity = 0.16 + rage * (0.3 + 0.12 * Math.sin(t * 8)) + (f.st === 'brood' ? 0.3 : 0); paintFoe(f);
    }
    const poseFoe = { monkey: poseMonkey, gorilla: poseGorilla, kraken: poseKraken, dragon: poseDragon, spider: poseSpider }[id];
    // 쓰러진 보스가 까맣게 타고, 위에서부터 한 조각씩 부서져 사라진다. 원숭이는 검은 잔해, 고릴라는 고운 가루
    const CHAR = 0.55, CRUMBLE = [0.8, 1.75], coal = matte('#120d18'), parts = []; let left = null;
    mon.root.traverse((m) => { if (m.isMesh || m.isSprite) parts.push(m); });
    function crumble(t) {
      if (t < CRUMBLE[0]) return;
      if (!left) { mon.root.updateMatrixWorld(true); const at = parts.map((m) => [m, m.getWorldPosition(v(0, 0, 0))]), all = at.map(([, p]) => p.y + Math.sin(p.x * 9) * 0.25), lo = Math.min(...all), hi = Math.max(...all); left = at.map(([m], i) => [m, 1 - (all[i] - lo) / (hi - lo || 1)]); }
      const k = seg(t, ...CRUMBLE), each = Math.ceil(ashes.n / parts.length * 2), c = v(mon.root.position.x, 0.6, mon.root.position.z);
      left = left.filter(([m, when]) => {
        if (when > k) return true;
        const pos = m.isMesh && m.material.side !== T.BackSide && m.geometry.attributes.position;
        if (pos) for (let i = 0; i < each; i++) {
          const p = v(0, 0, 0).fromBufferAttribute(pos, Math.floor(rnd() * pos.count)).applyMatrix4(m.matrixWorld), d = p.clone().sub(c).setY(0).multiplyScalar(0.9 + rnd()), up = rnd() < (fine ? 0.8 : 0.45), q = ashes.list[ashes.at];
          spit(ashes, p, d.setY(up ? 0.8 + rnd() * 1.4 : 1 + rnd() * 2.5), (fine ? 1.1 : 0.9) + rnd() * 0.7, fine ? 0.025 + rnd() * 0.05 : 0.05 + rnd() * 0.11); q.up = up; if (fine && !i && rnd() < 0.5) spit(fogs, p, v(rnd() - 0.5, 0.8, rnd() - 0.5), 0.7, 0.12 + rnd() * 0.16);
          if (!i && rnd() < 0.35) fire(p, 1, 3, fine ? [color, '#ffffff'] : [color, '#b06cff']);
        }
        m.layers.set(1); return false; // 카메라에 안 보이는 층으로 보낸다
      });
    }
    let blinkSide = false; const hold = fruits[13];
    function drawFx(dt) {
      for (const s of [sparks, bits, ashes, fogs]) { s.list.forEach((q, i) => { if (q.age >= q.life) { if (q.on) { q.on = false; dummy.scale.setScalar(0); dummy.updateMatrix(); s.m.setMatrixAt(i, dummy.matrix); } return; } q.on = true; q.age += dt; const k = Math.min(1, q.age / q.life); q.p.addScaledVector(q.v, dt); dummy.position.copy(q.p);
          if (s === sparks) { q.v.y -= 9 * dt; q.v.multiplyScalar(1 - 2.2 * dt); const sp = q.v.length(); dummy.quaternion.setFromUnitVectors(UP, side.copy(q.v).normalize()); dummy.scale.set(q.size * (1 - k), Math.min(0.9, sp * 0.055) * (1 - k * 0.6) + 0.02, q.size * (1 - k)); }
          else if (s === ashes && q.up) { q.v.x *= 1 - dt; q.v.z *= 1 - dt; q.v.y += 0.9 * dt; q.p.x += Math.sin(q.age * 5 + i) * 0.5 * dt; dummy.rotation.set(q.age * 4 + i, q.age * 3, 0); dummy.scale.setScalar(q.size * (1 - k)); } // 재처럼 떠오른다
          else if (s === bits || s === ashes) { q.v.y -= 18 * dt; if (q.p.y < q.size) { q.p.y = q.size; q.v.y = Math.abs(q.v.y) * 0.35; q.v.x *= 0.6; q.v.z *= 0.6; } dummy.rotation.set(q.age * 9 + i, q.age * 7, 0); dummy.scale.setScalar(q.size * (k > 0.75 ? (1 - k) * 4 : 1)); }
          else { q.v.multiplyScalar(1 - 3.5 * dt); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(0, q.size * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.75)))); }
          dummy.updateMatrix(); s.m.setMatrixAt(i, dummy.matrix); }); s.m.instanceMatrix.needsUpdate = true; }
      for (const s of stars) { s.age += dt; const k = s.age / s.life; s.m.visible = k < 1; if (k < 1) { s.m.scale.setScalar(s.size * (0.75 + 0.5 * k)); s.m.material.opacity = 1 - k * k; } }
      for (const s of hoops) { s.age += dt; const k = s.age / s.life; s.m.visible = k < 1; if (k < 1) { s.m.scale.setScalar(s.size * ease3(k) + 0.05); s.m.material.opacity = (1 - k) * 0.9; if (!s.flatOn) s.m.quaternion.copy(camera.quaternion); } }
      for (const s of arcs) { s.age += dt; const k = s.age / s.life; s.m.visible = k < 1; if (k < 1) { s.m.material.uniforms.head.value = Math.min(1.75, 0.15 + k * 2.1); s.m.material.uniforms.fade.value = 1 - seg(k, 0.55, 1); } }
    }
    const side = v(0, 0, 0), foeAt = (g, y = 1.25) => v(g.foe.x, y * FX + g.foe.y, g.foe.z), GOLD = me.sparks || ['#ffffff', '#ffe14a', '#ff9d2e'], tint = ['#8fe8ff', '#8fe8ff', '#ffe14a', '#ff9d2e'];

    const arts = me.fx?.({ scene, v, lite, flash, wave, fire, spit, sparks, cols: GOLD }), HOT = me.sparks ? me.sparks[1] : '#ffe14a'; if (arts) zaps.list.forEach((m, i) => m.material.color.set(GOLD[i % 3]));
    // 규칙에서 일어난 일 하나를 눈에 보이게 한다. 돌려주는 값: 화면을 멈출 시간(초)
    function react(g, e, t) {
      const p = g.me, f = g.foe;
      if (e.type === 'swing') { const y = e.face, at = v(p.x, 0, p.z), steelTone = me.tone || (axe === 4 ? '#66f0ff' : axe === 3 ? '#ffd24a' : tint[e.step]); arts?.swing({ x: p.x, z: p.z }, e.step, y);
        if (e.step === 0) slash(1.5, -1.5, 0.75, 2.35, 0.26, steelTone, (m) => { m.position.set(at.x, 0.95, at.z); m.rotation.set(0.1, y, -0.16); });
        if (e.step === 1) slash(-1.5, 1.5, 0.75, 2.4, 0.26, steelTone, (m) => { m.position.set(at.x, 0.95, at.z); m.rotation.set(-0.15, y, -0.6); });
        if (e.step === 2) { slash(0, -6.6, 0.9, 2.65, 0.4, steelTone, (m) => { m.position.set(at.x, 1, at.z); m.rotation.y = y; }); slash(1, -5, 0.6, 2, 0.36, '#ffffff', (m) => { m.position.set(at.x, 0.7, at.z); m.rotation.y = y; }); dust(p.x, p.z, 8, 4, 0.25); }
        if (e.step === 3) setSlam = { at: COMBO[3].hit * 0.72, y };
        return 0; }
      if (e.type === 'hit' && e.ult) { blink = 6; cam.shake = 1; cam.punch = 1; const c = foeAt(g); flash(c, 9, 0.45); flash(c, 5, 0.6, HOT); for (const s of [3, 5, 8]) wave(c, s, 0.5, HOT, false); arts?.boom(f); wave(v(f.x, 0.08, f.z), 7, 0.7, '#ffffff'); fire(c, lite ? 50 : 110, 15, GOLD); rubble(f.x, f.z, lite ? 14 : 34, 8); dust(f.x, f.z, 20, 9, 0.6); return 0.16; }
      if (e.type === 'hit') { const last = e.step === 3, d = v(f.x - p.x, 0, f.z - p.z).normalize(), c = foeAt(g, last ? 1.1 : 1.35).addScaledVector(d, -0.75 * B0[id].body / 1.2); arts?.hit(c, last, e.crit); blink = last || e.crit ? 4 : 2; blinkSide = !blinkSide; cam.shake = Math.max(cam.shake, last ? 0.55 : e.crit ? 0.4 : 0.2); flash(c, (last ? 3.6 : 2) * (e.crit ? 1.35 : 1), last ? 0.28 : 0.16); wave(c, last ? 3.2 : 1.5, 0.28, e.crit ? '#ff9d2e' : '#ffffff', false); fire(c, (last ? 40 : 16) * (e.crit ? 1.5 : 1), last ? 11 : 8, e.crit ? ['#ffffff', '#ff9d2e', '#ff4a3a'] : GOLD, v(d.x, 0.5, d.z)); if (last) { cam.punch = 0.5; rubble(f.x - d.x, f.z - d.z, lite ? 8 : 16, 5); dust(c.x, c.z, 12, 5, 0.4); wave(v(c.x, 0.07, c.z), 3.6, 0.45, HOT); } return last ? 0.1 : e.crit ? 0.085 : 0.045; }
      if (e.type === 'miss' && e.step === 3) { const c = v(p.x + Math.sin(p.face) * 1.5, 0.07, p.z + Math.cos(p.face) * 1.5); rubble(c.x, c.z, 8, 4); dust(c.x, c.z, 10, 4, 0.35); wave(c, 2.4, 0.35, HOT); cam.shake = Math.max(cam.shake, 0.3); }
      if (e.type === 'strike' && e.mark.id === 'rise') { const q = spouts[spoutAt++ % 6]; q.t = 0; q.g.position.set(e.mark.x, 0, e.mark.z); q.g.rotation.y = rnd() * 6; }
      if (e.type === 'bite') { cam.shake = 1; cam.punch = 1; fire(v(p.x, 0.9, p.z), 40, 8, ['#ff2a3a', '#a00018', '#ff8a9a']); return 1.15; } // 까만 화면의 입이 닫힐 때까지 멈춘다
      if (e.type === 'snare') { flash(v(p.x, 0.9, p.z), 3, 0.25); wave(v(p.x, 0.9, p.z), 2, 0.3, '#ffffff', false); fire(v(p.x, 0.9, p.z), 24, 6, ['#ffffff', '#e8e0ff']); cam.shake = Math.max(cam.shake, 0.5); return 0.08; }
      if (e.type === 'crush') { const c = v(p.x, 0.8, p.z); cam.shake = 1; cam.punch = 0.7; flash(c, 4.5, 0.3); for (const s of [2, 4, 6]) wave(v(p.x, 0.08, p.z), s, 0.45, s > 3 ? color : '#ffffff'); fire(c, 50, 9, ['#ffffff', '#e8e0ff', color]); rubble(p.x, p.z, lite ? 10 : 22, 6); dust(p.x, p.z, 16, 6, 0.45); return 0.14; }
      if (e.type === 'birth') { const a = f.face + Math.PI, c = v(f.x + Math.sin(a) * 1.1, 1.3, f.z + Math.cos(a) * 1.1); cam.shake = 1; cam.punch = 0.6; flash(c, 7, 0.4, color); for (const s of [3, 5, 8]) wave(c, s, 0.6, color, false); fire(c, lite ? 50 : 110, 11, [color, '#ffffff', '#7dff6a']); dust(c.x, c.z, 20, 7, 0.5); return 0.12; }
      if (e.type === 'nibble') { red = 1; cam.shake = Math.max(cam.shake, 0.55); fire(v(p.x + rnd() - 0.5, 0.4 + rnd(), p.z + rnd() - 0.5), 9, 6, ['#ff2a3a', '#ffffff', color]); return 0; }
      if (e.type === 'hop') { dust(p.x, p.z, 7, 3, 0.22); return 0; }
      if (e.type === 'beam') { burn(g.beam); cam.shake = Math.max(cam.shake, 0.5); return 0; }
      if (e.type === 'sweep') { dust(g.sweep.x, 1, 14, 6, 0.5); cam.shake = Math.max(cam.shake, 0.5); return 0; }
      if (e.type === 'strike') { const m = e.mark, big = m.id === 'leap'; if (m.kind !== 'line') { const c = v(m.x, 0.08, m.z); if (m.id === 'wave') { wave(c, m.r, 0.35, color); wave(c, m.r * 0.8, 0.45, '#ffffff'); const far = (m.r0 + m.r) / 2; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; spit(bits, v(m.x + Math.cos(a) * far, 0.1, m.z + Math.sin(a) * far), v(Math.cos(a) * 2, 4 + rnd() * 2, Math.sin(a) * 2), 0.6, 0.1 + rnd() * 0.1); } dust(m.x, m.z, 18, 10, 0.4); cam.shake = Math.max(cam.shake, 0.4); } else { flash(v(m.x, 0.5, m.z), big ? 5 : 3.6, 0.25, color); wave(c, m.r * 1.5, 0.4, '#ffffff'); rubble(m.x, m.z, lite ? 10 : big ? 26 : 16, 6); dust(m.x, m.z, 16, 6, 0.5); cam.shake = Math.max(cam.shake, big ? 0.8 : 0.55); } } return 0; }
      if (e.type === 'splat') { fire(v(e.x, 0.8, e.z), 8, 5, [color, '#ffffff']); return 0; }
      if (e.type === 'hurt') { red = 1; cam.shake = Math.max(cam.shake, 0.7); const c = v(p.x, 0.9, p.z); flash(c, 2.6, 0.2, '#ff6a5a'); fire(c, 22, 8, ['#ff4a3a', '#ffffff', '#ff9d2e']); return 0.09; }
      if (e.type === 'rage') { cam.shake = 0.9; cam.punch = 0.7; const c = foeAt(g); for (const s of [4, 7, 10]) wave(v(f.x, 0.3, f.z), s, 0.7, color); flash(c, 6, 0.5, color); fire(c, 60, 10, [color, '#ffffff']); return 0.12; }
      if (e.type === 'wall') { rubble(e.x, e.z, 18, 6); dust(e.x, e.z, 14, 5, 0.5); cam.shake = 0.8; flash(v(e.x, 1, e.z), 3, 0.2); return 0.06; }
      if (e.type === 'cut') { const c = foeAt(g, 1.1), d = v(Math.cos(e.a), (rnd() - 0.5) * 0.9, Math.sin(e.a)).normalize(); blades.push([c.clone().addScaledVector(d, -5), c.clone().addScaledVector(d, 5), t, e.n]); flash(c, 2.6, 0.14); arts?.cut(c, e.a); cam.shake = 0.35; fire(c, 14, 11, GOLD); return 0; }
      if (e.type === 'ult') { ultAt = v(p.x, 0.9, p.z); }
      if (e.type === 'ko') { cam.shake = 1; cam.punch = 1; const c = foeAt(g); flash(c, 8, 0.5); for (const s of [3, 6, 9]) wave(c, s, 0.6, '#ffffff', false); fire(c, 90, 13, GOLD); rubble(f.x, f.z, 24, 7); return 0.18; }
      if (e.type === 'jump') { dust(f.x, f.z, 14, 5, 0.45); cam.shake = Math.max(cam.shake, 0.3); }
      if (e.type === 'roll') dust(f.x, f.z, 10, 4, 0.4);
      return 0;
    }
    let setSlam = null, ultAt = v(0, 0, 0), landed = false, rollDust = 0;

    function draw(g, t, dt, real) {
      K.time.value = t; zaps.clear(); dizzy.forEach((m) => { m.visible = false; }); fruits.forEach((m) => { m.visible = false; }); room.tick(t); others.forEach((m, i) => m.idle(t + i * 1.7, 0.08)); const p = g.me, f = g.foe, flick = Math.floor(t * 26);
      poseMe(g, t); poseFoe(g, t); drawMarks(g); if (sea) drawSea(g, t, dt); if (sky) drawSky(g, t, dt); if (web) drawWeb(g, t);
      if (p.step === 3 && setSlam && p.t >= setSlam.at) { const y = setSlam.y; setSlam = null; arts?.slam(p, y); slash(2.6, -0.5, 0.8, 2.7, 0.3, me.tone || (axe === 4 ? '#66f0ff' : '#ff9d2e'), (m) => { m.position.set(p.x, 1.15, p.z); m.quaternion.setFromEuler(new T.Euler(0, y, 0)).multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2)); }); }
      if (f.st === 'intro') { if (!fine) room.cages[0].set(ease3(seg(f.t, 0.1, 0.3)) * 1.1, false); if (f.t > 0.8 && !landed) { landed = true; cam.shake = 0.9; dust(f.x, f.z, 20, 7, 0.55); rubble(f.x, f.z, 18, 6); wave(v(f.x, 0.08, f.z), 5, 0.5, '#ffffff'); } } else if (!fine) room.cages[0].set(1.1, false);
      if (f.st === 'roll' && f.n === 2 && (rollDust += dt) > 0.05) { rollDust = 0; dust(f.x, f.z, 3, 2, 0.4); fire(v(f.x, 0.2, f.z), 4, 6, [color, '#ffffff']); }
      g.shots.forEach((b, i) => { const m = fruits[i % 13]; m.visible = true; m.position.set(b.x, 0.85, b.z); if (sky && rnd() < 0.6) spit(sparks, m.position, v((rnd() - 0.5) * 2, 1 + rnd(), (rnd() - 0.5) * 2), 0.35, 0.06, rnd() < 0.5 ? '#ff9d2e' : '#ff5a1c'); m.rotation.set(big ? t * 9 : 0, big ? b.a : -b.a, fine ? 0 : t * 16); m.scale.setScalar(big ? 1.25 : 1); });
      if (f.rage && f.st !== 'dead' && p.ult <= 0) for (let i = 0; i < 2; i++) { const a = (flick * 2.4 + i * 3) % 6.283, c = foeAt(g, 0.9 + (flick % 5) * 0.25); zaps.zap(c, c.clone().add(v(Math.cos(a) * 1.3, (flick % 3) * 0.3 - 0.2, Math.sin(a) * 1.3)), 0.02, 0.3, flick + i * 9, 0.7); }
      // 섬력일섬: 기를 모으고, 어둠 속에서 번개가 가르고, 흑백으로 번쩍한 뒤 터진다
      let dark = 0; aura.material.opacity = 0;
      if (p.ult > 0 && !p.boom) { const u = ULT.time - p.ult, k = seg(u, 0, 0.35); dark = 0.86 * k; const c = v(p.x, 0.9, p.z); if (u < ULT.from) { aura.position.copy(c); aura.material.color.set(HOT); aura.scale.setScalar(2.4 + k * 1.6 + Math.sin(t * 50) * 0.2); aura.material.opacity = 0.9 * k; for (let i = 0; i < 9; i++) { const a = (flick * 1.7 + i * 2.4) % 6.283, q = 0.6 + ((flick * 3 + i * 7) % 5) * 0.28; zaps.zap(v(c.x + Math.cos(a) * 0.2, 0.3 + (i % 4) * 0.35, c.z), v(c.x + Math.cos(a) * q, 0.2 + ((i * 5 + flick) % 6) * 0.35, c.z + Math.sin(a) * q), 0.03, 0.3, flick + i * 13, 1); } } blades.forEach(([A, B, born, n]) => { const fresh = Math.max(0, 1 - (t - born) * 3.2); zaps.zap(A, B, 0.07 + 0.2 * fresh, 0.05, n, 0.55 + 0.45 * fresh); zaps.zap(A, B, 0.06 + 0.1 * fresh, 0.8, flick + n * 9, 0.5 + 0.5 * fresh); zaps.zap(A, B, 0.03, 1.5, flick * 2 + n * 5, 0.5 * fresh); }); if (u > ULT.boom - 0.07) { shade.material.color.set('#ffffff'); dark = 0.8; } else shade.material.color.set('#05010c'); } else if (blades.length) { const q = ULT.time - p.ult - ULT.boom; if (p.ult > 0 && q < 0.3) blades.forEach(([A, B, , n]) => zaps.zap(A, B, 0.28 * (1 - q / 0.3), 0.1, n, 1)); else blades.length = 0; }
      shade.visible = dark > 0; shade.material.opacity = dark;
      drawFx(dt); arts?.tick(dt);
      // 카메라: 나와 원숭이를 같이 담고, 맞을 때 흔들리고, 큰 기술에 확 다가간다
      cam.shake = Math.max(0, cam.shake - real * 2.3); cam.punch = Math.max(0, cam.punch - real * 1.5); const end = g.over ? 1 : 0, bx = f.st === 'intro' ? lerp(big ? 3.5 : sea ? -2 : sky ? 0 : web ? 1.5 : -3.5, 0, seg(f.t, 0.3, 0.9)) : f.x, tx = lerp(p.x, bx, end && g.over === 'win' ? 0.75 : 0.45), tz = lerp(p.z, f.z, 0.42), half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), wide = Math.abs(p.x - bx) * 0.5 + 2.1, tall = Math.abs(p.z - f.z) * 0.55 + 4.6 * (1 + (TALL - 1) * 0.5);
      cam.up = (cam.up || 0) + ((f.st === 'laser' ? 1 : 0) - (cam.up || 0)) * (1 - Math.exp(-real * 4)); const need = Math.min(15.5, 2.6 * cam.up + Math.max(7.6, wide / Math.tan(half), tall / Math.tan(camera.fov * Math.PI / 360) * 0.92)) * (1 - 0.14 * ease(cam.punch)) * (end ? 0.78 : 1), k = 1 - Math.exp(-real * 6); cam.x += (tx - cam.x) * k; cam.z += (tz - cam.z) * k; cam.d += (need - cam.d) * k; const q = cam.shake ** 2 * 0.55, sx = Math.sin(t * 71 + real * 900) * q, sy = Math.cos(t * 83 + real * 700) * q;
      camera.position.set(cam.x * 0.94 + sx, cam.d * 0.66 + 0.6 + sy, cam.z + cam.d * 0.76); camera.lookAt(cam.x + sx * 0.5, 0.9 + 0.9 * cam.up + sy * 0.5, cam.z); camera.rotateZ(sx * 0.03); shade.rotation.z = 0; sun.target.position.set(cam.x, 0, cam.z); sun.position.set(cam.x - 4, 13, cam.z + 6); hemi.intensity = 0.86; sun.intensity = 0.6;
      K.gl.render(scene, camera);
    }
    const spotOf = (x, y, z) => { const q = v(x, y, z).project(camera); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
    return { draw, react, spotOf, tall: TALL, reset() { fallen = 0; arts?.reset(); spouts.forEach((q) => { q.t = 9; }); kids?.hide?.(); scorch.forEach((q) => { q.t = 9; }); landed = false; blades.length = 0; setSlam = null; red = blink = 0; mon.pivot = 0; left = null; parts.forEach((m) => m.layers.set(0)); for (const s of [sparks, bits, ashes, fogs]) s.list.forEach((q) => { q.age = q.life; }); } };
  }
  const D_AXE = DATA.axes.map((a) => a.color);

  // 지금 입은 스킨의 3D 농부
  function hero(K, id) {
    const { add, spin, ball, tube, matte, T } = K, skin = DATA.skins.find((k) => k.id === id) || DATA.skins[0], f = id === 'cowboy' ? K.makeFarmer(skin.shirt, skin.pants, '#5a3a1c', '#6f4a24', '#d9a53a') : K.makeFarmer(skin.shirt, skin.pants);
    if (id === 'wizard') { f.hat.clear(); add(f.hat, spin([[0, 0], [0.56, 0], [0.55, 0.05], [0.3, 0.06], [0.24, 0.3], [0.13, 0.62], [0, 0.95]], 32), K.round('#6a4bc4', '#35218a'), 0, 0, 0, 0.018); add(f.hat, tube(0.285, 0.31, 0.09, 28), '#ffd24a', 0, 0.1, 0); add(f.hat, new T.OctahedronGeometry(0.08, 0), K.bright('#ffe88a'), 0, 0.3, 0.27); }
    if (id === 'astro') { f.hat.clear(); const glass = add(f.head, ball(0.52, 30), matte('#bfe8ff', { transparent: true, opacity: 0.28 }), 0, 0.3, 0); glass.castShadow = false; add(f.head, new T.TorusGeometry(0.36, 0.06, 10, 30), '#cfd9e0', 0, -0.06, 0, 0.014).rotation.x = Math.PI / 2; add(f.chest, K.box(0.42, 0.5, 0.2), '#dfe6ee', 0, 0.3, -0.3, 0.018); }
    if (id === 'crystal') crystalKnight(K, f); else if (id === 'obsidian') obsidianBlade(K, f); else if (skin.gem) gemHat(K, f, id);
    return f;
  }
  // 밑에서 위로 자란 수정
  const shard = (T, r, h) => { const g = new T.CylinderGeometry(r * 0.72, r * 0.5, h, 5, 2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5, k = y > 0.9 ? 0 : y > 0.4 ? 1.35 : 1; p.setXYZ(i, p.getX(i) * k, y * h, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  // 어깨에서 물결치며 내려오는 망토. wide: 몸을 감싸는 각도
  function cloak(K, parent, y, extra, wide = 1.9, flare = 0.2) {
    const { T } = K, silk = new T.MeshLambertMaterial({ side: T.DoubleSide, ...extra });
    silk.onBeforeCompile = (s) => { s.uniforms.uT = K.time; s.vertexShader = s.vertexShader.replace('void main() {', `uniform float uT; vec3 drape(vec2 q) { float d = 1. - q.y, a = (q.x - .5) * (${wide.toFixed(2)} - .25 * d), r = .3 + ${flare.toFixed(2)} * d; float w = sin(q.x * 15. + uT * 2.2) * .035 * d + sin(d * 6. - uT * 4.2 + q.x * 3.) * .05 * d; return vec3(sin(a) * (r + w), -d * .86, -cos(a) * (r + w) - .17 * d * d); } void main() {`).replace('#include <beginnormal_vertex>', 'vec3 c0 = drape(uv), objectNormal = -normalize(cross(drape(uv + vec2(.01, 0.)) - c0, drape(uv + vec2(0., .01)) - c0));').replace('#include <begin_vertex>', 'vec3 transformed = c0;'); };
    silk.customProgramCacheKey = () => 'cloak' + wide + flare;
    const m = K.still(K.add(parent, new T.PlaneGeometry(1, 1, 18, 16), silk, 0, y, 0)); m.frustumCulled = false; return m;
  }
  // 둘레에서 떠오르며 반짝이는 가루
  function twinkle(K, parent, n, tint) {
    const { T } = K, geo = new T.BufferGeometry(), at = new Float32Array(n * 3), seed = new Float32Array(n); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.5 + (i * 0.37 % 1) * 0.55; at.set([Math.sin(a) * r, (i * 0.618 % 1) * 1.7 - 0.35, Math.cos(a) * r], i * 3); seed[i] = i * 0.731 % 1; }
    geo.setAttribute('position', new T.BufferAttribute(at, 3)); geo.setAttribute('seed', new T.BufferAttribute(seed, 1));
    const m = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: K.time, tint: { value: new T.Color(tint) } }, vertexShader: 'attribute float seed; uniform float uT; varying float a; void main(){ vec3 q = position; q.y += mod(uT * .22 + seed, 1.) * .5; a = pow(max(0., sin(uT * 2.6 + seed * 40.)), 3.); vec4 m = modelViewMatrix * vec4(q, 1.); gl_PointSize = min(34., 190. / max(1., -m.z)) * (.5 + .5 * a); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float a; uniform vec3 tint; void main(){ vec2 d = abs(gl_PointCoord - .5) * 2.; float s = max(0., 1. - (d.x + d.y)) * .6 + max(0., 1. - d.x * 9. - d.y) + max(0., 1. - d.y * 9. - d.x); gl_FragColor = vec4(tint * s * a, 1.); }' })); m.frustumCulled = false; parent.add(m); return m;
  }
  const greatBlade = (T) => { const s = new T.Shape(); [[-0.1, 0], [-0.135, 0.42], [-0.095, 0.5], [-0.14, 0.62], [-0.12, 1], [0, 1.34], [0.135, 0.94], [0.1, 0.84], [0.15, 0.7], [0.14, 0.3], [0.1, 0]].forEach(([x, y]) => s.lineTo(x, y)); return new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 1 }); };
  // 옵시디언 검사만의 공격: 공간을 찢는 검은 초승달, 맴도는 유령 대검, 땅에서 솟는 흑요석, 맞은 자리에 남는 균열. 보이기만 하고 세기는 그대로다
  function voidArts(K, { scene, v, lite, flash, wave, fire, spit, sparks, cols }, plain, light) {
    const { T, rnd } = K, UP = v(0, 1, 0), all = [], pool = (n, make) => { const list = Array.from({ length: n }, () => { const m = make(); m.visible = false; m.frustumCulled = false; scene.add(m); const o = { m, age: 9, life: 1, wait: 0, move: null, start: null }; all.push(o); return o; }); let at = 0; return (life, wait, move, start) => { const o = list[at++ % n]; Object.assign(o, { age: -wait, life, move, start }); o.m.visible = false; return o; }; };
    const ease3 = (k) => 1 - (1 - k) ** 3, veil = (frag, extra) => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, uniforms: { uT: K.time, k: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float uT, k; float h(float x){ return fract(sin(x * 91.7) * 437.5); } ' + frag, ...extra });
    // 검은 속에 보라 테두리가 타는 초승달
    const moon = pool(4, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), veil('void main(){ float a = atan(q.x, q.y), r = length(q), w = .36 * pow(max(0., cos(a * .8)), .8) * (1. - k * .6); float j = (h(floor(a * 13.)) - .5) * .05 + sin(a * 31. + uT * 30.) * .012; float d = abs(r - .8 + w * .5) - w * .5 + j; if (abs(a) > 1.95) discard; float body = smoothstep(.01, -.02, d), rim = smoothstep(.055, 0., abs(d)), glow = smoothstep(.2, 0., d) * .45; float fade = 1. - smoothstep(.45, 1., k); vec3 c = mix(vec3(.03, 0., .07), vec3(.75, .2, 1.), max(glow, rim)); c = mix(c, vec3(1., .85, 1.), rim * rim * .8); gl_FragColor = vec4(c, max(body * .92, max(rim, glow)) * fade); }')); m.renderOrder = 7; m.rotation.order = 'YXZ'; return m; });
    // 공간에 난 균열
    const rift = pool(5, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), veil('void main(){ float open = smoothstep(0., .12, k) * (1. - smoothstep(.45, 1., k)), x = q.x, n = floor((x + 1.) * 7.), f = fract((x + 1.) * 7.); float y = q.y - mix(h(n) - .5, h(n + 1.) - .5, f) * .3; float w = .17 * open * (1. - x * x); float d = abs(y) - w; if (abs(x) > .98) discard; float body = smoothstep(.01, -.01, d), rim = smoothstep(.05, 0., abs(d)), glow = smoothstep(.32, 0., d) * .5 * (1. - x * x); vec2 s = floor(q * 22.); float star = step(.965, h(s.x * 3.1 + s.y * 7.7)); vec3 c = mix(vec3(.03, 0., .08), vec3(.8, .25, 1.), max(glow, rim)); c = mix(c, vec3(1., .9, 1.), rim * rim) + star * body * vec3(.9, .6, 1.); gl_FragColor = vec4(c, max(body, max(rim, glow)) * step(.001, open) * min(1., open * 2.)); }')); m.renderOrder = 10; return m; });
    // 반투명한 유령 대검
    const geo = greatBlade(T), lines = new T.EdgesGeometry(geo, 20), ghost = pool(lite ? 10 : 16, () => { const m = new T.Mesh(geo, K.bright('#8f2dff', { transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })), l = new T.LineSegments(lines, K.bright('#ffc4ff').isMaterial && new T.LineBasicMaterial({ color: '#ffc4ff', transparent: true, blending: T.AdditiveBlending, fog: false })); m.add(l); m.renderOrder = 7; return m; });
    const dim = (m, a) => { m.material.opacity = a * 0.75; m.children[0].material.opacity = a; };
    // 땅에서 솟는 흑요석과 바닥의 금
    const spike = pool(lite ? 14 : 26, () => { const m = new T.Mesh(shard(T, 0.24, 1.5), rnd() < 0.5 ? plain : light); m.castShadow = true; m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry, 20), new T.LineBasicMaterial({ color: '#d06cff' }))); return m; });
    const scar = pool(3, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), veil('void main(){ float r = length(q), a = atan(q.y, q.x), s = (a + 3.1416) / 6.2832 * 11., n = floor(s), f = abs(fract(s + sin(r * 14. + n * 5.) * .16) - .5); float reach = .55 + .45 * h(n), open = smoothstep(0., .1, k); float w = .09 * (1. - r / reach) / max(r, .16) * .45; float c = smoothstep(w + .05, w, f) * step(r, reach * open); float fog = smoothstep(1., 0., r) * .5; float fade = 1. - smoothstep(.55, 1., k); gl_FragColor = vec4((vec3(.85, .3, 1.) * c * 1.5 + vec3(.4, .05, .9) * fog) * fade, 1.); }', { blending: T.AdditiveBlending, depthTest: true })); m.rotation.x = -Math.PI / 2; return m; });
    const grow = (x, z, size, wait, lean, turn) => spike(0.75, wait, (o, k) => { const up = k < 0.16 ? ease3(k / 0.16) : k > 0.7 ? 1 - ((k - 0.7) / 0.3) ** 2 : 1; o.m.position.set(x, -1.6 * size * (1 - up) - 0.05, z); o.m.scale.setScalar(size); o.m.rotation.set(Math.cos(turn) * lean, 0, -Math.sin(turn) * lean); }, () => { fire(v(x, 0.2, z), lite ? 2 : 5, 5, cols); });
    const crescent = (p, y, tilt, size, far, life) => moon(life, 0.06, (o, k) => { const go = 0.85 + far * ease3(k); o.m.position.set(p.x + Math.sin(y) * go, 1, p.z + Math.cos(y) * go); o.m.rotation.set(Math.PI / 2, 0, 0); o.m.quaternion.setFromEuler(new T.Euler(0, y, 0, 'YXZ')).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, tilt))).multiply(new T.Quaternion().setFromAxisAngle(v(1, 0, 0), Math.PI / 2)); o.m.scale.setScalar(size * (0.75 + 0.35 * k)); });
    const tear = (c, size, turn, wait = 0, life = 0.5) => rift(life, wait, (o) => { o.m.scale.set(size, size * 0.8, 1); o.m.quaternion.copy(K.camera.quaternion); o.m.rotateZ(turn); o.m.position.copy(c); });
    // 하늘이나 둘레에서 날아와 꽂히는 대검
    const stab = (from, to, wait, size, life = 0.42) => ghost(life, wait, (o, k) => { const q = Math.min(1, k / 0.45) ** 2; o.m.position.lerpVectors(from, to, q); o.m.quaternion.setFromUnitVectors(UP, v(0, 0, 0).subVectors(to, from).normalize()); o.m.scale.setScalar(size); dim(o.m, k < 0.5 ? Math.min(1, k * 6) : 2 - 2 * k); if (q === 1 && !o.hit) { o.hit = true; flash(to, 1.8, 0.16, '#e59aff'); fire(to, lite ? 3 : 8, 8, cols); } }, (o) => { o.hit = false; });
    return {
      swing(p, step, y) {
        if (step < 2) { crescent(p, y, step ? 0.75 : -0.3, 1.9, 1.5, 0.36); for (let i = 1; i < 3; i++) { const s = step ? -1 : 1; ghost(0.26, i * 0.035, (o, k) => { const a = y + s * (1.3 - 2.9 * ease3(k)); o.m.position.set(p.x + Math.sin(a) * 0.6, 0.95, p.z + Math.cos(a) * 0.6); o.m.quaternion.setFromUnitVectors(UP, v(Math.sin(a), s * 0.12, Math.cos(a))); o.m.scale.setScalar(1.15); dim(o.m, (1 - k) * 0.6 / i); }); } }
        if (step === 2) { const n = lite ? 4 : 6; for (let i = 0; i < n; i++) ghost(0.55, 0, (o, k) => { const a = y + i / n * 6.283 - 9 * ease3(k), r = 0.7 + 0.9 * Math.sin(Math.PI * Math.min(1, k * 1.15)); o.m.position.set(p.x + Math.sin(a) * r, 0.9 + 0.2 * Math.sin(a * 2), p.z + Math.cos(a) * r); o.m.quaternion.setFromUnitVectors(UP, v(Math.sin(a + 0.5), 0.1, Math.cos(a + 0.5)).normalize()); o.m.scale.setScalar(1.1); dim(o.m, Math.sin(Math.PI * k) ** 0.6); }); scar(0.6, 0.05, (o) => { o.m.position.set(p.x, 0.06, p.z); o.m.scale.setScalar(2.6); }); wave(v(p.x, 0.1, p.z), 3.2, 0.5, '#b54dff'); }
      },
      // 내려찍기: 커다란 대검이 떨어지고 흑요석이 앞으로 줄지어 솟는다
      slam(p, y) { const d = v(Math.sin(y), 0, Math.cos(y)), at = v(p.x, 0, p.z).addScaledVector(d, 1.7); stab(at.clone().add(v(-d.x * 0.8, 5.4, -d.z * 0.8)), at.clone().add(v(0, 1.7, 0)).sub(v(0, 1.2, 0)), 0, 2.3, 0.5); scar(1, 0.16, (o) => { o.m.position.set(at.x, 0.065, at.z); o.m.scale.setScalar(2.9); }); const n = lite ? 8 : 15; for (let i = 0; i < n; i++) { const q = i / (n - 1), s = i % 2 ? 1 : -1, w = (0.25 + 0.75 * q) * s * (0.55 + (i * 0.37 % 1) * 0.6), f = 0.9 + q * 2.9; grow(p.x + d.x * f + d.z * w, p.z + d.z * f - d.x * w, 0.5 + 0.35 * q + (i * 0.61 % 1) * 0.3, 0.12 + q * 0.16, 0.45, Math.atan2(d.z * w * 1.4 + d.x * 0.4, -d.x * w * 1.4 + d.z * 0.4)); } },
      hit(c, last, crit) { const a = rnd() * 0.9 - 0.45; tear(c, last ? 2.3 : crit ? 1.7 : 1.2, a + (rnd() < 0.5 ? 0.6 : -0.6), 0, last ? 0.65 : 0.45); if (last || crit) tear(c, last ? 2.1 : 1.5, a + 2, 0.05); flash(c, last ? 4 : 2.2, 0.22, '#c04dff'); wave(c, last ? 3.8 : 1.9, 0.36, '#b54dff', false); },
      cut(c, a) { tear(c, 2.8, a * 2, 0, 0.7); },
      // 섬력일섬이 터질 때: 대검이 사방에서 꽂히고 땅이 흑요석으로 뒤덮인다
      boom(f) { const c = v(f.x, 0.9, f.z), n = lite ? 6 : 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283; stab(v(c.x + Math.cos(a) * 4, 4.2, c.z + Math.sin(a) * 4), v(c.x + Math.cos(a) * 0.9, 0.7, c.z + Math.sin(a) * 0.9), i * 0.025, 1.7, 0.6); } const m = lite ? 10 : 20; for (let i = 0; i < m; i++) { const a = i * 2.4, r = 1 + (i % 3) * 0.75; grow(f.x + Math.cos(a) * r, f.z + Math.sin(a) * r, 0.9 - (i % 3) * 0.16, 0.1 + (i % 3) * 0.07, 0.35, Math.atan2(Math.cos(a), Math.sin(a))); } scar(1.5, 0, (o) => { o.m.position.set(f.x, 0.065, f.z); o.m.scale.setScalar(5); }); tear(c, 3.1, 0.7, 0, 0.6); tear(c, 3.1, -0.7, 0.04, 0.6); },
      tick(dt) { for (const o of all) { if (o.age >= o.life) continue; const was = o.age; o.age += dt; const k = Math.max(0, o.age / o.life); if (o.age < 0) continue; if (k >= 1) { o.m.visible = false; continue; } if (was <= 0 || !o.m.visible) { o.m.visible = true; o.start?.(o); } if (o.m.material.uniforms) o.m.material.uniforms.k.value = k; o.move(o, k); } },
      reset() { for (const o of all) { o.age = o.life; o.m.visible = false; } },
    };
  }
  // 옵시디언 검사: 금이 가서 보라색 빛이 새는 흑요석 갑옷, 왕관과 뿔, 찢어진 망토, 맴도는 파편, 발밑의 마법진. Art의 그림과 같은 생김새다
  function obsidianBlade(K, f) {
    const { add, group, box, ball, still, bright, T } = K, PI = Math.PI, { chest, head, hat, hip, root } = f, V = (x, y, z) => new T.Vector3(x, y, z);
    // 흑요석: 각진 면이 번들거리고 가장자리가 보랏빛이다. 갈라진 금(veins)은 숨 쉬듯 밝아진다
    const glass = (color, veins, size = 5) => { const m = new T.MeshPhongMaterial({ color, emissive: '#0b0518', specular: '#7a5cb8', shininess: 34, flatShading: true });
      m.onBeforeCompile = (s) => { s.uniforms.uT = K.time; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 lp; void main() { lp = position;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 lp; uniform float uT; vec3 h3(vec3 p) { return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5); }
          float veinAt(vec3 p) { vec3 c = floor(p), q = fract(p); float a = 9., b = 9.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec3 g = vec3(float(i), float(j), float(k)), d = g + h3(c + g) - q; float e = dot(d, d); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return sqrt(b) - sqrt(a); } void main() {`)
          .replace('#include <output_fragment>', `float edge = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.); outgoingLight += vec3(.3, .08, .8) * edge * .5; vec3 vw = normalize(vViewPosition), rf = reflect(-vw, normalize(normal)); float up = smoothstep(-.3, .95, rf.y), lamp = smoothstep(.13, .02, abs(rf.x * .8 + rf.y * .5 - .42 - .25 * sin(uT * .7))) + .6 * smoothstep(.07, .01, abs(rf.x * .8 + rf.y * .5 + .35 - .25 * sin(uT * .7))); outgoingLight += (vec3(.1, .03, .34) * up * up + vec3(.62, .36, 1.) * lamp * .5) * (.22 + .78 * edge); outgoingLight += (.5 + .5 * cos(6.283 * (edge * 1.3 + lp.y * .4 + vec3(.75, .45, .1)))) * vec3(.16, .04, .3) * edge; ${veins ? `float vn = veinAt(lp * ${size.toFixed(1)}), beat = (.7 + .3 * sin(uT * 3. + lp.y * 5.)) * smoothstep(-.05, .3, sin(lp.x * 7. + lp.y * 4. + .6) * sin(lp.z * 6. - lp.y * 5. + 1.2)); outgoingLight = mix(outgoingLight, vec3(.55, .05, 1.) , smoothstep(.16, .02, vn) * .6 * beat); outgoingLight += vec3(1., .45, 1.) * smoothstep(.05, .01, vn) * beat;` : ''}\n#include <output_fragment>`); };
      m.customProgramCacheKey = () => 'obsidian' + (veins ? size : ''); return m; };
    const dark = glass('#0d0619', true, 3.1), plain = glass('#120926', false), light = glass('#3a2270', false), hot = bright('#ff9dff'), core = bright('#f6c4ff'), ruby = new T.MeshPhongMaterial({ color: '#f08cff', emissive: '#a01fe0', specular: '#ffffff', shininess: 60, flatShading: true }), violet = bright('#b52dff');
    const glow = (parent, color, size, x, y, z, k = 0.6) => { const m = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: k, fog: false })); m.scale.setScalar(size); m.position.set(x, y, z); parent.add(m); return m; };
    const grow = (parent, r, h, x, y, z, rx, rz, mat = plain) => { const m = add(parent, shard(T, r, h), mat, x, y, z, 0.008); m.rotation.set(rx, 0, rz); return m; };
    const gem = (parent, r, x, y, z, flat = 0.6) => { const m = still(add(parent, new T.OctahedronGeometry(r, 0), ruby, x, y, z, 0.008)); m.scale.set(0.85, 1.2, flat); return m; };
    hat.clear(); hat.rotation.x = 0; head.children.forEach((m) => { if (m !== hat) m.traverse((q) => q.layers.set(31)); }); // 농부 얼굴은 투구 속에 숨긴다
    for (const l of [...f.arms, ...f.legs]) l.traverse((m) => { if (m.isMesh && m.material.isMeshLambertMaterial) m.material = plain; });

    /* Art의 그림 좌표(80x112)를 그대로 쓴다. 세모를 모아 한 덩어리로 만들고, 왼쪽 위 앞면만 밝게 한다 */
    const facets = (parent, tris, mid) => { const c = V(...mid), sets = [[], []], n = V(0, 0, 0), e = V(0, 0, 0); for (const [a, b, d] of tris) { const m = V(0, 0, 0).add(a).add(b).add(d).divideScalar(3); n.subVectors(b, a).cross(e.subVectors(d, a)); if (n.lengthSq() < 1e-10) continue; const out = n.dot(e.subVectors(m, c)) >= 0; sets[m.x < c.x - 0.01 && m.y > c.y && m.z > 0.05 ? 1 : 0].push(...(out ? [a, b, d] : [a, d, b])); }
      sets.forEach((s, i) => { if (!s.length) return; const g = new T.BufferGeometry().setFromPoints(s); g.computeVertexNormals(); add(parent, g, i ? light : plain); }); };
    // 가운데가 솟은 판: 앞뒤로 볼록하다
    const gemCut = (parent, pts, [ax, ay], rim, top) => { const A = V(ax, ay, top), Z = V(ax, ay, -top * 0.8), tris = []; pts.forEach(([x, y], i) => { const [p, q] = pts[(i + 1) % pts.length], a = V(x, y, rim), b = V(p, q, rim), c = V(x, y, -rim), d = V(p, q, -rim); tris.push([A, a, b], [Z, c, d], [a, b, c], [b, c, d]); }); facets(parent, tris, [ax, ay, 0]); };
    const sheet = (parent, tris, mat) => { const g = new T.BufferGeometry().setFromPoints(tris.flat()); g.computeVertexNormals(); return still(add(parent, g, mat)); };
    const both = (o) => ({ side: T.DoubleSide, ...o }), lit = bright('#ffa6ff', both()), haze = bright('#8f1fe8', both({ transparent: true, opacity: 0.6, depthWrite: false }));
    const ribbon = (parent, at, pts, w) => [[w * 2.6, haze, 0], [w, lit, 0.008]].forEach(([q, mat, up]) => sheet(parent, pts.slice(1).flatMap(([x, y], i) => { const [a, b] = pts[i], l = Math.hypot(x - a, y - b), nx = (b - y) / l * q / 2, ny = (x - a) / l * q / 2, P = (u, v) => at(u, v).add(V(0, 0, up)); return [[P(a - nx, b - ny), P(a + nx, b + ny), P(x + nx, y + ny)], [P(a - nx, b - ny), P(x + nx, y + ny), P(x - nx, y - ny)]]; }), mat));

    // 몸통
    const U = 0.0175, by = (y) => 0.5525 - (y - 52) * U, bx = (x) => (x - 40) * U, body = (pts) => pts.map(([x, y]) => [bx(x), by(y)]);
    gemCut(chest, body([[23, 52], [57, 52], [55, 72], [51, 87], [29, 87], [25, 72]]), [0, by(66)], 0.17, 0.33);
    const onChest = (x, y) => V(bx(x), by(y), 0.35 - 0.16 * Math.min(1, Math.hypot(x - 40, y - 66) / 19)); for (const q of [[30, 55.5], [51, 56.5], [31, 78], [48.5, 78]]) ribbon(chest, onChest, [[40, 66], q], 1.5);
    gem(chest, 0.135, 0, by(66), 0.36); const heart = glow(chest, '#b52dff', 0.62, 0, by(66), 0.46, 0.5);
    add(chest, new T.CylinderGeometry(0.3, 0.28, 0.1, 8), plain, 0, by(81), 0).rotation.y = PI / 8;
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, g = group(chest, Math.sin(a) * 0.27, by(84), Math.cos(a) * 0.27); g.rotation.order = 'YXZ'; g.rotation.set(-0.16, a, 0); const h = i % 2 ? 0.18 : 0.24, m = add(g, new T.CylinderGeometry(0.115, 0.085, h, 4, 1).toNonIndexed(), plain, 0, -h / 2, 0); m.geometry.rotateY(PI / 4); m.scale.z = 0.3; }
    // 어깨 갑옷과 칼날
    const blade = (parent, x, y, z, w, h, lean) => { const g = new T.BufferGeometry(), P = [[-w, 0], [-w * 0.8, h * 0.62], [0, h], [w * 0.8, h * 0.62], [w, 0]].map(([a, b]) => [a, b]), q = new T.Group(); q.position.set(x, y, z); q.rotation.z = lean; parent.add(q); gemCut(q, P, [0, h * 0.5], 0.012, w * 0.75); return q; };
    for (const k of [-1, 1]) { const s = (x) => -k * bx(x), g = group(chest);
      gemCut(g, [[7, 62], [11, 51], [21, 48], [29, 53], [27, 62], [17, 67]].map(([x, y]) => [s(x), by(y)]), [s(18), by(57)], 0.15, 0.27); blade(g, s(12), by(54), -0.02, 0.082, 0.44, -k * 0.45); blade(g, s(17), by(52), -0.02, 0.092, 0.55, -k * 0.16); ribbon(g, (x, y) => V(s(x), by(y), 0.28 - 0.1 * Math.min(1, Math.hypot(x - 18, y - 57) / 9)), [[18, 57], [24, 61]], 1.3); }
    f.arms.forEach((a) => { add(a, new T.CylinderGeometry(0.1, 0.135, 0.2, 6), plain, 0, -a.len * 0.68, 0, 0.008); add(a, new T.IcosahedronGeometry(0.125, 0), plain, 0, -a.len, 0, 0.008); a.tip.visible = false; still(add(a, new T.CylinderGeometry(0.128, 0.132, 0.022, 6), violet, 0, -a.len * 0.9, 0)); });
    f.legs.forEach((l) => { add(l, new T.CylinderGeometry(0.11, 0.135, 0.24, 6), plain, 0, -l.len * 0.62, 0, 0.008); const toe = add(l, new T.IcosahedronGeometry(0.14, 0), dark, 0, -l.len - 0.02, 0.05, 0.008); toe.scale.set(1, 0.72, 1.4); });

    // 투구: 어두운 눈구멍 속에서 눈이 타오른다
    const u = 0.0163, hx = (x) => (x - 40) * u, hy = (y) => (58 - y) * u - 0.55, ROWS = [[9, 0, 0.13, 0.13, -0.11, -0.11], [17, 17, 0.29, 0.07, -0.27, -0.07], [31, 21, 0.37, 0.09, -0.34, -0.09], [45, 18, 0.37, 0.09, -0.32, -0.09], [54, 9, 0.3, 0.13, -0.24, -0.1], [58, 0, 0.22, 0.22, -0.14, -0.14]]; // 줄마다 [y, 반너비, 앞 가운데, 앞 끝, 뒤 가운데, 뒤 끝]
    { const tris = [], quad = (a, b, c, d) => tris.push([a, b, c], [a, c, d]); for (const k of [-1, 1]) ROWS.slice(1).forEach((b, i) => { const a = ROWS[i], P = ([y, w], on, z) => V(on ? k * w * u : 0, hy(y), z); quad(P(a, 0, a[2]), P(a, 1, a[3]), P(b, 1, b[3]), P(b, 0, b[2])); quad(P(a, 0, a[4]), P(a, 1, a[5]), P(b, 1, b[5]), P(b, 0, b[4])); quad(P(a, 1, a[3]), P(a, 1, a[5]), P(b, 1, b[5]), P(b, 1, b[3])); }); facets(hat, tris, [0, hy(33), 0]); }
    const face = (up, back) => (x, y) => { let i = 0; while (i < 4 && y > ROWS[i + 1][0]) i++; const a = ROWS[i], b = ROWS[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), m = a.map((v0, j) => v0 + (b[j] - v0) * k), s = Math.min(1, Math.abs(x - 40) / Math.max(0.5, m[1])), [c, e] = back ? [m[4], m[5]] : [m[2], m[3]]; return V(hx(x), hy(y), c + (e - c) * s + (back ? -up : up)); };
    const patch = (pts, mat, up) => { for (const k of [-1, 1]) { const P = pts.map(([x, y]) => face(up)(40 + k * (40 - x), y)); sheet(hat, P.slice(2).map((p, i) => [P[0], P[i + 1], p]), mat); } }, flat = (c) => bright(c, both());
    patch([[40, 35], [19.5, 29], [23, 44], [40, 48]], violet.clone(), 0.022); patch([[40, 36], [20.5, 30.2], [24, 43], [40, 47]], flat('#050109'), 0.03);
    patch([[25, 33], [37.8, 37.6], [35.2, 42.4], [27.5, 40.4]], flat('#e23dff'), 0.042); patch([[28, 35.4], [36, 38.3], [34.5, 40.8], [29.6, 39.4]], flat('#ffffff'), 0.052);
    ribbon(hat, face(0.035), [[40, 47], [38, 51], [41, 54], [40, 57]], 1.2); ribbon(hat, face(0.03), [[58, 29], [52, 24.5], [53, 19]], 1.2); ribbon(hat, face(0.03, true), [[40, 24], [32, 36], [42, 44], [38, 56]], 1.4); ribbon(hat, face(0.03, true), [[32, 36], [23, 38]], 1.2);
    ribbon(hat, face(0.025), [[25, 19.5], [36, 13.5]], 0.9); gem(hat, 0.07, 0, hy(21), 0.34);
    const eyes = [-1, 1].map((k) => glow(hat, '#d23dff', 0.36, k * 9 * u, hy(38), 0.38, 0.6));
    const flames = [-1, 1].flatMap((k) => [0, 1, 2].map((i) => { const m = new T.Mesh(shard(T, 0.055 - i * 0.012, 0.34 - i * 0.08), bright(['#b52dff', '#d760ff', '#7a1fe0'][i], { transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(k * (12 + i * 2.5) * u, hy(34 - i), 0.26 - i * 0.03); m.userData = [k, i]; hat.add(m); return m; }));
    // 왕관 칼날 셋과 옆으로 휘어 오른 뿔
    blade(hat, 0, hy(14), 0.03, 5.5 * u, 32 * u, 0); for (const k of [-1, 1]) { blade(hat, k * 10 * u, hy(15.5), 0.02, 4.2 * u, 22 * u, -k * 0.18);
      const path = new T.CatmullRomCurve3([[23, 18], [13, 15], [6, 6], [3, -9]].map(([x, y]) => V(k * (40 - x) * u, hy(y), 0))), N = 8, rings = []; for (let i = 0; i <= N; i++) { const q = i / N, c = path.getPointAt(q), d = path.getTangentAt(q), side = V(-d.y, d.x, 0), r = 0.088 * (1 - q ** 1.5) + 0.002; rings.push([[1, 0], [0.1, 0.8], [-1, 0], [0.1, -0.8]].map(([a, b]) => c.clone().addScaledVector(side, a * r).add(V(0, 0, b * r)))); }
      const sets = [[], []]; for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = rings[i][j], b = rings[i][(j + 1) % 4], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % 4], m = a.clone().add(d).multiplyScalar(0.5).sub(path.getPointAt((i + 0.5) / N)), n = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a)), low = m.y < 0 || m.x * k > 0.02; sets[low ? 1 : 0].push(...(n.dot(m) >= 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
      sets.forEach((s, i) => { if (!s.length) return; const g = new T.BufferGeometry().setFromPoints(s); g.computeVertexNormals(); add(hat, g, i ? light : plain); }); }

    // 찢어진 망토: 금이 빛난다
    const paintCape = (lit) => K.paint(384, 384, (c) => { const g = c.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#3b1a63'); g.addColorStop(1, '#0c0518'); c.fillStyle = lit ? '#000000' : g; c.beginPath(); c.moveTo(0, 0); c.lineTo(384, 0); for (let i = 12; i >= 0; i--) c.lineTo(i * 32, i % 2 ? 384 : 312 + (i * 37 % 30)); c.fill(); c.globalCompositeOperation = 'source-atop'; c.lineJoin = 'round'; c.lineCap = 'round';
      const crack = (pts) => { for (const [w, col] of lit ? [[15, '#4a0a8a'], [5, '#ff8dff']] : [[6, '#ffb0ff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); } };
      crack([[60, 384], [78, 300], [52, 240], [92, 170], [84, 120]]); crack([[326, 384], [306, 290], [334, 230], [292, 160], [300, 110]]); crack([[192, 384], [176, 330], [200, 290]]); crack([[78, 300], [120, 272]]); crack([[306, 290], [268, 262]]);
      c.lineWidth = 10; c.strokeStyle = lit ? '#7a1fe0' : '#9a55ff'; c.strokeRect(0, -20, 384, 500); c.translate(192, 168); for (const [x, s] of [[-1, 1], [1, 1]]) { c.fillStyle = lit ? '#e04dff' : '#f0a0ff'; c.beginPath(); c.moveTo(x * 12, 14); c.lineTo(x * 70, -22); c.lineTo(x * 58, 22); c.lineTo(x * 28, 34); c.fill(); } c.beginPath(); c.moveTo(0, -86); c.lineTo(16, -40); c.lineTo(0, 2); c.lineTo(-16, -40); c.fill(); }); // 눈과 뿔이 타는 문장
    cloak(K, chest, 0.55, { map: paintCape(false), emissiveMap: paintCape(true), emissive: '#ffffff', alphaTest: 0.5 }, 3.3, 0.48);

    // 몸 둘레를 맴도는 파편과 발밑의 마법진
    const orbit = group(hip, 0, 0.45, 0), chips = Array.from({ length: 6 }, (_, i) => { const m = add(orbit, new T.OctahedronGeometry(0.075 + (i % 3) * 0.018, 0), i % 2 ? light : plain, 0, 0, 0, 0.006); m.scale.y = 1.7; return m; });
    const rune = new T.Mesh(new T.PlaneGeometry(2.7, 2.7), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: K.time }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 q; uniform float uT; float ln(float d, float w) { return smoothstep(w, 0., abs(d)); } float tri(vec2 p, float a) { float c = cos(a), s = sin(a); p = mat2(c, -s, s, c) * p; float d = max(abs(p.x) * .866 + p.y * .5, -p.y); return d - .36; }
      void main(){ float d = length(q), a = atan(q.y, q.x), t = uT * .5; float k = ln(d - .93, .025) + ln(d - .74, .018); k += ln(tri(q, t), .02) + ln(tri(q, t + 3.14159), .02); float cell = (a + t * 1.4) / 6.28318 * 16.; float gl = step(.3, fract(cell)) * step(fract(cell), .7) * step(.79, d) * step(d, .88) * step(.35, fract(sin(floor(cell) * 7.3) * 9.7) + .3 * sin(cell * 30.)); k += gl * .8; float fog = smoothstep(1., .2, d) * .22; gl_FragColor = vec4(mix(vec3(.5, .08, 1.), vec3(1., .6, 1.), k * .5) * (k * .9 + fog) * (.8 + .2 * sin(uT * 4.)), 1.); }` })); rune.rotation.x = -PI / 2; rune.position.y = 0.035; rune.renderOrder = 1; root.add(rune);
    twinkle(K, hip, 34, '#e58aff');
    // 몸을 감싸고 타오르는 보라 불꽃
    const flame = new T.Mesh(new T.CylinderGeometry(0.95, 0.72, 2.3, 24, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { uT: K.time }, vertexShader: 'varying vec2 q; varying float s; void main(){ q = uv; vec4 m = modelViewMatrix * vec4(position, 1.); s = abs(dot(normalize(normalMatrix * vec3(normal.x, 0., normal.z)), normalize(m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 q; varying float s; uniform float uT; float h(vec2 p){ p.x = mod(p.x, 9.); return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); } void main(){ float a = n(vec2(q.x * 9., q.y * 3. - uT * 2.4)) * .65 + n(vec2(q.x * 18., q.y * 7. - uT * 4.)) * .35; float k = smoothstep(q.y * .75 + .22, q.y * .75 + .42, a) * smoothstep(0., .08, q.y) * (1. - q.y); gl_FragColor = vec4(mix(vec3(.35, .04, .9), vec3(1., .5, 1.), k * k) * k * smoothstep(.15, .75, s), 1.); }' })); flame.position.y = 1.15; flame.frustumCulled = false; root.add(flame);
    // 각진 모서리마다 빛나는 선. 그림의 보라 테두리와 같다
    const seam = new T.LineBasicMaterial({ color: '#9450ff' }), rimInk = bright('#7d3df2', { side: T.BackSide }), stones = [dark, plain, light], homes = new Set(), tips = f.arms.map((a) => a.tip);
    // 안 움직이는 조각은 부위마다 하나로 합쳐 그리는 횟수를 줄인다
    root.traverse((m) => { if (m.isMesh && stones.includes(m.material) && m.parent !== orbit && !tips.includes(m)) { let h = m.parent; while (![hat, chest, ...f.arms, ...f.legs].includes(h) && h.parent) h = h.parent; homes.add(h); } });
    root.updateMatrixWorld(true);
    for (const home of homes) { const inv = new T.Matrix4().copy(home.matrixWorld).invert(), bag = new Map(stones.map((s) => [s, []])), gone = [], stop = [hat, ...f.arms, ...f.legs, orbit].filter((q) => q !== home);
      (function walk(o) { for (const m of o.children) { if (stop.includes(m) || tips.includes(m)) continue; if (m.isMesh && bag.has(m.material)) { const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)); bag.get(m.material).push(...g.attributes.position.array); gone.push(m); } else walk(m); } })(home);
      gone.forEach((m) => m.parent.remove(m)); const every = [];
      for (const [mat, list] of bag) { if (!list.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); add(home, g, mat); every.push(...list); }
      const all = new T.BufferGeometry(); all.setAttribute('position', new T.Float32BufferAttribute(every, 3)); all.computeVertexNormals(); home.add(new T.LineSegments(new T.EdgesGeometry(all, 20), seam));
      const sum = new Map(), P = all.attributes.position, N = all.attributes.normal, key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((q) => Math.round(q * 2000)).join(); for (let i = 0; i < P.count; i++) { const k = key(i), q = sum.get(k) || V(0, 0, 0); q.add(V(N.getX(i), N.getY(i), N.getZ(i))); sum.set(k, q); }
      const moved = every.slice(); for (let i = 0; i < P.count; i++) { const q = sum.get(key(i)).clone().normalize(); moved[i * 3] += q.x * 0.014; moved[i * 3 + 1] += q.y * 0.014; moved[i * 3 + 2] += q.z * 0.014; } const shell = new T.BufferGeometry(); shell.setAttribute('position', new T.Float32BufferAttribute(moved, 3)); home.add(new T.Mesh(shell, rimInk)); }
    rune.onBeforeRender = () => { const t = K.time.value; heart.material.opacity = 0.42 + 0.2 * Math.sin(t * 3); eyes.forEach((e, i) => { e.scale.setScalar(0.34 + 0.05 * Math.sin(t * 17 + i)); });
      flames.forEach((m) => { const [k, i] = m.userData; m.rotation.set(-0.35, 0, -k * (0.75 + 0.14 * Math.sin(t * 11 + i * 2))); m.scale.set(1, 0.85 + 0.35 * Math.sin(t * 19 + i * 1.7 + k), 1); });
      chips.forEach((m, i) => { const a = t * 0.9 + i * PI / 3; m.position.set(Math.sin(a) * 0.82, Math.sin(t * 1.7 + i * 2.1) * 0.22 + (i % 2) * 0.28, Math.cos(a) * 0.82); m.rotation.set(t * 0.6 + i, t + i, 0.3); }); };

    // 도끼 대신 드는 대검. 날은 도끼와 같은 쪽(z)을 본다
    f.weapon = (tool) => {
      const g = group(tool, 0, 0.22, 0); g.rotation.y = -PI / 2;
      const steel = add(g, greatBlade(T), glass('#1c1136', true, 4), 0, 0, -0.015, 0.012); steel.add(new T.LineSegments(new T.EdgesGeometry(steel.geometry, 20), seam));
      for (const z of [-0.056, 0.056]) { const m = still(add(g, new T.BufferGeometry().setFromPoints([[0, 0.06], [-0.05, 0.3], [0.02, 0.48], [-0.03, 0.72], [0.02, 0.94], [0, 1.18]].flatMap(([x, y], i, l) => { if (!i) return []; const [a, b] = l[i - 1], w = 0.017 * (1 - i / 7); return [V(a - w, b, z), V(a + w, b, z), V(x + w, y, z), V(a - w, b, z), V(x + w, y, z), V(x - w, y, z)]; })), bright('#ffb0ff', { side: T.DoubleSide }), 0, 0, 0)); m.receiveShadow = false; }
      for (const k of [-1, 1]) grow(g, 0.07, 0.34, k * 0.06, 0, 0, 0, -k * 1.15, light); gem(g, 0.095, 0, 0, 0, 1.1); glow(g, '#d64dff', 0.7, 0, 0.02, 0, 0.7); glow(g, '#8f2dff', 1.5, 0, 0.7, 0, 0.42);
      add(tool, new T.CylinderGeometry(0.036, 0.042, 0.5, 6), plain, 0, 0, 0, 0.008); gem(tool, 0.07, 0, -0.28, 0, 1);
    };
    f.fx = (kit) => voidArts(K, kit, plain, light); f.tone = '#b54dff'; f.sparks = ['#ffffff', '#ff8dff', '#9a3dff'];
  }
  // 수정 기사: 번쩍이는 은빛 갑옷, 투구와 어깨의 수정, 물결치는 망토. 수정의 자리는 Art의 그림과 같다
  function crystalKnight(K, f) {
    const { add, group, spin, ball, tube, box, still, T } = K, PI = Math.PI;
    // 가장자리가 빛나고(rim) 빛줄기가 가끔 훑고 지나가는 재질
    const shiny = (color, emissive, rim, power, extra) => { const m = new T.MeshPhongMaterial({ color, emissive, specular: '#8fb8d0', shininess: 60, ...extra }), glow = new T.Color(rim);
      m.onBeforeCompile = (s) => { s.uniforms.uT = K.time; s.uniforms.rim = { value: glow }; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 wp; void main() {').replace('#include <project_vertex>', '#include <project_vertex>\n wp = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 wp; uniform float uT; uniform vec3 rim; void main() {').replace('#include <output_fragment>', `float edge = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); float sweep = smoothstep(.1, 0., abs(fract((wp.y * .9 + wp.x * .5) * .35 - uT * .32) - .5)); outgoingLight += rim * edge * ${power.toFixed(2)} + vec3(.55, .8, .9) * sweep * .22;\n#include <output_fragment>`); };
      m.customProgramCacheKey = () => 'knight' + power; return m; };
    const plate = shiny('#a3c6de', '#10284a', '#8fdcff', 0.42), deep = shiny('#1f4f9e', '#071a44', '#5fb8ff', 0.45), gold = shiny('#e0a02a', '#4a2604', '#ffe49a', 0.3), ice = shiny('#2fa4e6', '#0b4f9a', '#9feaff', 0.6, { flatShading: true }), core = shiny('#7fd8f8', '#1f7fc4', '#e8fcff', 0.6, { flatShading: true });
    const grow = (parent, r, h, x, y, z, rx, rz, mat = ice) => { const m = add(parent, shard(T, r, h), mat, x, y, z, 0.01); m.rotation.set(rx, 0, rz); return m; };
    const gem = (parent, r, x, y, z, flat = 0.6) => { const m = add(parent, new T.OctahedronGeometry(r, 0), core, x, y, z, 0.01); m.scale.set(0.85, 1.15, flat); return m; };
    const { chest, head, hat, hip } = f; hat.clear(); hat.rotation.x = 0;

    // 몸통: 가슴판, 허리띠, 치마 갑옷
    add(chest, spin([[0.24, -0.04], [0.29, 0.02], [0.285, 0.14], [0.32, 0.3], [0.33, 0.4], [0.27, 0.54], [0.17, 0.6]], 30), plate, 0, 0, 0, 0.014).scale.z = 0.95;
    add(chest, tube(0.305, 0.305, 0.07, 30), gold, 0, 0.08, 0, 0.008); gem(chest, 0.075, 0, 0.08, 0.31);
    for (const k of [-1, 1]) { const a = add(chest, box(0.035, 0.34, 0.03), gold, k * 0.1, 0.38, 0.285, 0); a.rotation.set(0.12, 0, -k * 0.5); }
    gem(chest, 0.115, 0, 0.35, 0.32);
    add(chest, new T.TorusGeometry(0.2, 0.045, 10, 28), gold, 0, 0.57, 0, 0.008).rotation.x = PI / 2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, g = group(chest, Math.sin(a) * 0.27, 0.05, Math.cos(a) * 0.27); g.rotation.set(0, a, 0); g.rotation.order = 'YXZ'; g.rotation.x = i % 2 ? -0.2 : -0.34; add(g, box(0.185, 0.22, 0.03), i % 2 ? deep : plate, 0, -0.1, 0.02, 0.01); add(g, box(0.19, 0.035, 0.04), gold, 0, -0.205, 0.02); }
    // 어깨: 두 겹 갑옷과 부채처럼 솟은 수정
    for (const k of [-1, 1]) {
      const g = group(chest, k * 0.37, 0.5, 0); g.rotation.z = -k * 0.42;
      const dome = (r, y, mat) => add(g, new T.SphereGeometry(r, 22, 12, 0, PI * 2, 0, PI * 0.5), mat, 0, y, 0, 0.012); dome(0.21, -0.08, deep); dome(0.185, 0, plate);
      const rim = add(g, new T.TorusGeometry(0.187, 0.022, 8, 26), gold, 0, 0, 0); rim.rotation.x = PI / 2;
      grow(g, 0.095, 0.34, k * 0.02, 0.11, 0, 0, k * 0.2, core);
    }
    // 팔과 다리
    f.arms.forEach((a) => { add(a, tube(0.105, 0.125, 0.16, 18), plate, 0, -a.len * 0.72, 0, 0.01); add(a, tube(0.13, 0.13, 0.035, 18), gold, 0, -a.len * 0.95, 0); add(a, tube(0.112, 0.112, 0.03, 18), gold, 0, -a.len * 0.42, 0); });
    f.legs.forEach((l) => { add(l, tube(0.115, 0.13, 0.2, 18), plate, 0, -l.len * 0.62, 0, 0.01); add(l, ball(0.1, 16), gold, 0, -l.len * 0.3, 0.05, 0.008).scale.set(0.9, 0.9, 0.7); const toe = add(l, ball(0.135, 18), deep, 0, -l.len - 0.02, 0.05, 0.01); toe.scale.set(1, 0.72, 1.4); });

    // 투구: 얼굴은 열려 있고 위에 수정 세 개가 솟아 있다
    const HY = -0.2, steel = shiny('#a3c6de', '#10284a', '#8fdcff', 0.42, { flatShading: true }), cut = (pts, from, turn, n) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n, from, turn).toNonIndexed();
    add(hat, cut([[0.43, 0.15], [0.35, 0.34], [0, 0.56]], PI / 8, PI * 2, 8), steel, 0, HY, 0, 0.014); add(hat, cut([[0.3, -0.34], [0.43, -0.12], [0.44, 0.16]], PI * 0.235, PI * 1.53, 6), steel, 0, HY, 0, 0.014);
    const brow = add(hat, new T.TorusGeometry(0.43, 0.034, 6, 8), gold, 0, HY + 0.16, 0, 0.008); brow.rotation.set(PI / 2, 0, PI / 8);
    const beak = add(hat, shard(T, 0.05, 0.3), gold, 0, HY + 0.27, 0.4, 0.008); beak.rotation.x = PI + 0.1; beak.scale.z = 0.6; // 이마에서 내려오는 코 가리개
    add(hat, new T.TorusGeometry(0.288, 0.026, 8, 34), gold, 0, HY - 0.305, 0, 0.008).rotation.x = PI / 2; // 목 둘레
    f.brows.forEach((b, i) => { b.position.y = 0.385; b.rotation.z = PI / 2 + (i ? 0.42 : -0.42); b.scale.set(1.5, 1.25, 1.2); }); f.mouth.scale.set(0.85, 0.2, 0.4);
    for (const k of [-1, 1]) { add(hat, cut([[0.33, -0.4], [0.455, -0.14], [0.465, 0.15]], k > 0 ? PI * 0.2 : -PI * 0.38, PI * 0.18, 1), steel, 0, HY, 0, 0.01); add(hat, tube(0.085, 0.085, 0.05, 20), gold, k * 0.43, HY + 0.06, 0, 0.008).rotation.z = PI / 2; gem(hat, 0.06, k * 0.465, HY + 0.06, 0, 1); }
    gem(hat, 0.1, 0, HY + 0.27, 0.42);
    for (const [x, h, r] of [[0, 0.56, 0.12], [-0.16, 0.38, 0.095], [0.16, 0.38, 0.095]]) grow(hat, r, h, x, HY + 0.46 - Math.abs(x) * 0.55, 0.02, -0.05, -x * 0.6, x ? ice : core);

    // 망토: 천이 물결친다
    const art = K.paint(384, 384, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#2f86e0'); g.addColorStop(0.55, '#1b55b4'); g.addColorStop(1, '#0c2466'); c.fillStyle = g; c.fillRect(0, 0, 384, 384);
      c.fillStyle = '#ffffff14'; for (let i = 0; i < 9; i++) c.fillRect(i * 44 + 8, 0, 16, 384);
      c.strokeStyle = '#eafcff'; c.lineWidth = 30; c.strokeRect(8, -30, 368, 406); c.strokeStyle = '#f4bd3f'; c.lineWidth = 7; c.strokeRect(31, -30, 322, 385);
      c.translate(192, 190); c.shadowColor = '#7fe6ff'; c.shadowBlur = 22; c.strokeStyle = '#dff9ff'; c.lineCap = 'round'; c.lineWidth = 9;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -98); for (const [y, w] of [[-58, 20], [-78, 15]]) { c.moveTo(-w, y - w); c.lineTo(0, y); c.lineTo(w, y - w); } c.stroke(); c.rotate(Math.PI / 3); } // 눈꽃 문장
      c.fillStyle = '#ffffff'; c.beginPath(); for (const [x, y] of [[0, -34], [24, 0], [0, 34], [-24, 0]]) c.lineTo(x, y); c.fill(); c.shadowBlur = 0; c.fillStyle = '#4fc4ff'; c.beginPath(); for (const [x, y] of [[0, -34], [24, 0], [0, 34]]) c.lineTo(x, y); c.fill();
    });
    cloak(K, chest, 0.55, { map: art });
    for (const k of [-1, 1]) gem(chest, 0.05, k * 0.2, 0.55, 0.2);

    const halo = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: '#3fb8ff', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.28, fog: false })); halo.scale.setScalar(2); halo.position.set(0, 0.5, -0.5); chest.add(halo);
    // 둘레에서 반짝이는 가루
    twinkle(K, hip, 22, '#bff2ff');
  }
  // 보석 스킨의 투구, 복면, 뿔, 왕관과 망토
  function gemHat(K, f, id) {
    const { add, ball, tube, box, T } = K, gold = K.round('#ffe27a', '#c9821a'), stone = (r) => new T.OctahedronGeometry(r, 0), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n);
    const ring = (n, r, y, fn) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; fn(Math.sin(a) * r, y, Math.cos(a) * r, i); } };
    const cape = (color, edge) => { const m = add(f.chest, new T.CylinderGeometry(0.3, 0.56, 1.02, 20, 1, true, Math.PI * 0.62, Math.PI * 0.76), K.matte(color, { side: T.DoubleSide }), 0, 0.02, 0); add(f.chest, new T.TorusGeometry(0.31, 0.06, 8, 24), edge, 0, 0.54, 0, 0.012).rotation.x = Math.PI / 2; return m; };
    f.hat.clear();
    if (id === 'sapphire') {
      add(f.hat, new T.SphereGeometry(0.43, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52), K.round('#4f7dff', '#1b2f8f'), 0, -0.12, 0, 0.016); add(f.hat, tube(0.445, 0.445, 0.1, 28), '#8fb4ff', 0, -0.06, 0); add(f.hat, stone(0.09), K.bright('#bcd2ff'), 0, -0.05, 0.44);
      add(f.head, new T.CylinderGeometry(0.41, 0.34, 0.24, 28, 1, true), K.matte('#2343b8', { side: T.DoubleSide }), 0, 0.02, 0); for (const k of [-1, 1]) add(f.hat, box(0.1, 0.42, 0.03), '#4f7dff', k * 0.1, -0.22, -0.46, 0.012).rotation.z = k * 0.35;
      const sword = add(f.chest, box(0.07, 1.25, 0.05), '#16246b', 0, 0.25, -0.34, 0.014); sword.rotation.z = -0.7; const grip = add(f.chest, box(0.2, 0.05, 0.1), gold, 0.42, 0.66, -0.34, 0.01); grip.rotation.z = -0.7;
    }
    if (id === 'ruby') {
      add(f.hat, tube(0.4, 0.37, 0.16, 28), gold, 0, 0, 0, 0.016); ring(8, 0.37, 0.18, (x, y, z, i) => { add(f.hat, cone(0.1, i % 2 ? 0.2 : 0.3, 4), gold, x, y, z, 0.012); if (i % 2 === 0) add(f.hat, stone(0.055), K.bright('#ff3d6e'), x * 1.1, 0, z * 1.1); });
      for (const k of [-1, 1]) { const a = add(f.hat, cone(0.13, 0.42, 10), K.round('#5c0d2c', '#22040f'), k * 0.46, 0.05, 0, 0.014); a.rotation.z = -k * 1.05; const b = add(f.hat, cone(0.085, 0.44, 10), K.round('#8c1236', '#3a0a1e'), k * 0.64, 0.3, 0, 0.014); b.rotation.z = -k * 0.15; }
      cape('#a8163f', '#ffc62e'); for (const k of [-1, 1]) { const c = add(f.chest, box(0.2, 0.36, 0.04), '#5c0d2c', k * 0.3, 0.66, -0.14, 0.014); c.rotation.set(-0.25, k * -0.6, -k * 0.35); }
    }
    if (id === 'diamond') {
      add(f.hat, tube(0.42, 0.37, 0.17, 30), gold, 0, 0, 0, 0.016); add(f.hat, tube(0.4, 0.4, 0.07, 30), '#ffffff', 0, -0.1, 0);
      ring(6, 0.4, 0.26, (x, y, z) => { add(f.hat, cone(0.12, 0.4, 4), gold, x, y, z, 0.012); add(f.hat, ball(0.055, 12), '#ffffff', x * 1.02, 0.5, z * 1.02); add(f.hat, stone(0.075), K.bright('#bff2ff'), x * 1.12, 0.04, z * 1.12); });
      add(f.hat, stone(0.17), K.bright('#e6fbff'), 0, 0.44, 0, 0.014); cape('#8fb4ff', '#ffffff'); add(f.chest, stone(0.12), K.bright('#bff2ff'), 0, 0.3, 0.34, 0.012);
    }
  }

  /* ---------- 화면과 조작을 묶는다 ---------- */
  // win(): 이겼을 때 불린다. { n: 잡은 횟수, vials: 모은 용액, next: 이어서 컷신이 나오나 }를 돌려줘야 한다. 돌려주는 값: { stop }
  // 테스트에서는 win()이 { test: true, to: 다음 상대나 '' }를 돌려준다. 결과 창에서 계속을 누르면 end(다음 상대)
  // 드라큘라 같은 입의 위쪽 반. 아래쪽은 뒤집어서 쓴다
  const TEETH = [[70, 30], [104, 120], [150, 46], [188, 52], [226, 52], [264, 46], [310, 120], [338, 30]], JAW = `<defs><linearGradient id="lip" x2="0" y2="1"><stop stop-color="#2c0008"/><stop offset=".55" stop-color="#8f0a1e"/><stop offset="1" stop-color="#e0263f"/></linearGradient><linearGradient id="fang" x2="0" y2="1"><stop stop-color="#b9a890"/><stop offset=".3" stop-color="#fffdf4"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><path d="M0 0H400V150Q300 200 236 168Q200 150 164 168Q100 200 0 150Z" fill="url(#lip)"/><path d="M30 120Q120 176 200 150Q280 176 370 120L360 158Q300 204 236 174Q200 158 164 174Q100 204 40 158Z" fill="#5c0612"/>${TEETH.map(([x, h]) => `<path d="M${x - 19} 160Q${x - 15} ${170 + h * 0.5} ${x} ${172 + h}Q${x + 15} ${170 + h * 0.5} ${x + 19} 160Z" fill="url(#fang)" stroke="#22060a" stroke-width="3"/>`).join('')}<path d="M8 138Q110 196 166 164Q200 146 234 164Q290 196 392 138" fill="none" stroke="#ff6a7c" stroke-width="5" opacity=".7"/>`;
  async function start(box, { id, axe, skin, lite, out, beep, win, end }) {
    const M = B0.beasts.find((b) => b.id === id), q = (x) => box.querySelector(x); let K, view, raf, stopped = false; const off = [];
    const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); off.push(() => el.removeEventListener(type, fn, opt)); };
    box.innerHTML = `<canvas></canvas><div class="red"></div>${B0[id].brood ? `<div class="maw" aria-hidden="true"><svg class="up" viewBox="0 0 400 300" preserveAspectRatio="none">${JAW}</svg><svg class="low" viewBox="0 0 400 300" preserveAspectRatio="none">${JAW}</svg></div><div class="dusk"></div>` : ''}<div class="nums"></div><div class="foe" style="--c:${M.color}"><b>색소 ${M.name}</b><div class="hp"><s></s><i></i><u></u></div></div><button class="leave">나가기</button><div class="combo" hidden><b></b><small>콤보</small></div>
      <div class="mine"><span>❤</span><div class="hp"><s></s><i></i></div></div><div class="keys">${B0[id].sweep ? '<button class="hop" aria-label="점프"><b>⬆<br>점프</b></button>' : ''}<button class="ult" aria-label="섬력일섬"><i></i><b>섬력<br>일섬</b></button><button class="atk" aria-label="공격">${Art.axe(axe)}<b>공격</b></button></div><div class="pad" hidden><i></i></div><h2 class="call" hidden></h2><div class="card" hidden></div><p class="wait">케이지를 여는 중...</p>`;
    box.hidden = false;
    const me = { stop(to) { if (stopped) return; stopped = true; cancelAnimationFrame(raf); off.forEach((f) => f()); K?.free(); box.hidden = true; box.innerHTML = ''; end(typeof to === 'string' ? to : ''); } };
    on(q('.leave'), 'click', me.stop);
    const ready = (async () => {
      K = await Cutscene.open(q('canvas')); if (stopped) { K.free(); return; }
      let ratio = lite ? 0.75 : Math.min(2, devicePixelRatio || 1); const fit = () => { K.gl.setPixelRatio(ratio); K.size(box.clientWidth, box.clientHeight); }; fit(); on(window, 'resize', fit);
      view = stage(K, { id, axe, skin, lite, out }); let g = fight(id, axe), t = 0, last = 0, bank = 0, freeze = 0, slow = 0, lastHp = 1, lastMine = 1, over = 0, frames = 0, slowT = 0, done = false, prize = null;
      view.draw(g, 0, 0, 0); q('.wait').remove();
      /* 조작: 끌면 이동, 누르면 공격 */
      const keys = new Set(), pad = { id: null, on: false, x: 0, z: 0 }, act = { hit: false, ult: false, hold: false, jump: false }, DIRS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
      const drop = () => { pad.id = null; pad.on = false; pad.x = pad.z = 0; if (q('.pad')) q('.pad').hidden = true; };
      on(box, 'pointerdown', (ev) => { if (ev.target.closest('button, .card') || ev.button) return; if (pad.id !== null) { act.hit = true; return; } Object.assign(pad, { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, on: false, far: false }); if (ev.pointerType === 'mouse') act.hit = true; }); // 마우스는 누르는 순간, 손가락은 안 끌고 뗐을 때 공격
      on(window, 'pointermove', (ev) => { if (ev.pointerId !== pad.id) return; const dx = ev.clientX - pad.x0, dy = ev.clientY - pad.y0, len = Math.hypot(dx, dy); if (!pad.on) { if (len < 10) return; const r = box.getBoundingClientRect(); pad.on = pad.far = true; q('.pad').hidden = false; q('.pad').style.left = pad.x0 - r.left + 'px'; q('.pad').style.top = pad.y0 - r.top + 'px'; } const k = len < 6 ? 0 : Math.min(1, len / 46) / len; pad.x = dx * k; pad.z = dy * k; q('.pad i').style.transform = `translate(${pad.x * 46}px, ${pad.z * 46}px)`; });
      for (const type of ['pointerup', 'pointercancel']) on(window, type, (ev) => { act.hold = act.hold && ev.pointerId !== act.by; if (ev.pointerId !== pad.id) return; if (type === 'pointerup' && !pad.far && ev.pointerType !== 'mouse') act.hit = true; drop(); });
      on(q('.atk'), 'pointerdown', (ev) => { act.hit = act.hold = true; act.by = ev.pointerId; }); on(q('.ult'), 'pointerdown', () => { act.ult = true; }); if (q('.hop')) on(q('.hop'), 'pointerdown', () => { act.jump = true; });
      on(window, 'keydown', (ev) => { if (ev.code === 'Escape') { me.stop(); return; } if (DIRS[ev.code]) { keys.add(ev.code); ev.preventDefault(); } if (ev.code === 'Space') { ev.preventDefault(); if (g.over) { if (!ev.repeat && done && over > 3.9) (q('.card .go') || q('.card .again'))?.click(); } else act.hit = act.space = true; } if (['KeyE', 'KeyQ', 'ShiftLeft', 'ShiftRight'].includes(ev.code)) act.ult = true; if (ev.code === 'KeyC') act.jump = true; });
      on(window, 'keyup', (ev) => { keys.delete(ev.code); if (ev.code === 'Space') act.space = false; }); on(window, 'blur', () => { keys.clear(); act.hold = act.space = false; drop(); }); on(box, 'contextmenu', (ev) => ev.preventDefault());

      const call = (text, time = 1100, cls = '') => { const el = q('.call'); el.hidden = true; void el.offsetWidth; el.className = 'call ' + cls; el.textContent = text; el.hidden = false; clearTimeout(call.t); call.t = setTimeout(() => { el.hidden = true; }, time); };
      const CALLS = id === 'spider' ? { bite: '물어 주마!!', web: '거미줄!!', brood: '내 새끼들아, 먹어라!!' } : {};
      const number = (e) => { const el = document.createElement('b'), [x, y] = view.spotOf(e.x + (Math.random() - 0.5) * 0.9, 2.7 * view.tall + Math.random() * 0.5, e.z); el.textContent = e.dmg + (e.crit || e.ult ? '!' : ''); el.className = e.ult ? 'ultra' : e.crit ? 'crit' : e.step === 3 ? 'big' : ''; el.style.left = x * 100 + '%'; el.style.top = y * 100 + '%'; const box2 = q('.nums'); box2.append(el); while (box2.children.length > 14) box2.firstChild.remove(); setTimeout(() => el.remove(), 850); };
      const SOUND = { swing: (e) => beep(...[[620, 380], [420, 680], [500, 640, 420], [300, 520, 780]][e.step]), hit: (e) => beep(...(e.ult ? [2600, 90, 60, 45] : e.step === 3 ? [180, 90, 60] : e.crit ? [1500, 160, 90] : [240, 130])), hurt: () => beep(200, 120, 80), rage: () => beep(110, 92, 110, 82, 98), strike: (e) => e.mark.kind !== 'line' && beep(90, 60, 45), throw: () => beep(500, 800), jump: () => beep(200, 400, 700), hop: () => beep(420, 640, 860), warn: () => beep(880, 0, 880, 0, 880), sweep: () => beep(90, 120, 90, 130, 80), beam: () => beep(1800, 1500, 1900, 1300, 900, 600), roll: () => beep(160, 200, 160, 200), ult: () => beep(330, 420, 530, 660, 830, 1040), cut: (e) => beep(2200 + e.n * 120, 1500), ko: () => beep(120, 70, 50, 523, 659, 784, 1047), lose: () => beep(300, 250, 200, 150), bite: () => { beep(70, 60); setTimeout(() => beep(2200, 90, 60, 45), 420); }, snare: () => beep(1400, 1000, 700, 500), crush: () => beep(140, 70, 50, 42), birth: () => beep(90, 200, 400, 120, 260, 500), swarm: () => beep(900, 1000, 900, 1100, 900, 1200), nibble: () => beep(260, 120) };
      const fresh = () => { g = fight(id, axe); view.reset(); over = 0; done = false; freeze = slow = bank = 0; lastHp = lastMine = 1; act.hit = act.ult = false; q('.card').hidden = true; q('.keys').hidden = false; call(`색소 ${M.name}!`, 1500, 'name'); beep(98, 82, 98, 73); };
      function finish() { // 결과 창
        const won = g.over === 'win', r = prize, el = q('.card'); q('.keys').hidden = true; drop();
        el.innerHTML = won && r.test ? `<h3>이겼다!</h3><p>색소 ${M.name}을 쓰러뜨렸다!</p>${r.to ? '<button class="btn wide go">계속</button>' : ''}<button class="btn wide again">한 번 더</button><button class="btn wide out">나가기</button>` : won ? `<h3>이겼다!</h3><div class="reward">${Art.vial(M.color)}<b>${M.vial} +1!</b><small>모은 ${M.vial} ${r.vials}개 · ${M.name} ${r.n}번 잡음</small></div>${r.next ? '<button class="btn wide out go">계속</button>' : '<button class="btn wide again">한 번 더</button><button class="btn wide out">나가기</button>'}` : `<h3 class="bad">졌다...</h3><p>${B0[id].sweep ? '노란 표시가 나오고 촉수가 오면 점프해요!' : '빨간 표시가 나오면 피해요!'} 잃는 것은 없어요</p><button class="btn wide again">다시 도전</button><button class="btn wide out">나가기</button>`;
        el.hidden = false; if (!r?.next) el.querySelector('.again').onclick = fresh; el.querySelector('.out').onclick = me.stop; if (r?.to) el.querySelector('.go').onclick = () => me.stop(r.to); if (r) beep(523, 659, 784, 1047, 1319);
      }
      function hud(real) {
        const p = g.me, f = g.foe, hp = f.hp / f.max, mine = p.hp / B0.hp; lastHp += (hp - lastHp) * Math.min(1, real * 3.5); lastMine += (mine - lastMine) * Math.min(1, real * 3.5); q('.foe .hp i').style.transform = `scaleX(${hp})`; q('.foe .hp s').style.transform = `scaleX(${lastHp})`; q('.mine .hp i').style.transform = `scaleX(${mine})`; q('.mine .hp s').style.transform = `scaleX(${lastMine})`; q('.foe').classList.toggle('rage', f.rage); q('.mine').classList.toggle('low', mine <= 0.35); q('.red').classList.toggle('low', mine <= 0.35 && !g.over);
        const hop = q('.hop'), sw = g.sweep, near = sw ? (p.x - sw.x) * sw.dir : 9; if (hop) hop.classList.toggle('now', near > 0 && near < 5); const ult = q('.ult'); ult.style.setProperty('--k', p.gauge + '%'); ult.classList.toggle('full', p.gauge >= 100); const c = q('.combo'); if (c.hidden === p.combo > 1) c.hidden = p.combo < 2; if (c.firstChild.textContent !== String(p.combo)) { c.firstChild.textContent = p.combo; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
      }
      last = performance.now(); fresh();
      const loop = (now) => {
        if (stopped) return; raf = requestAnimationFrame(loop); const real = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; t += real;
        if (++frames > 20 && ratio > 1) { slowT = real > 0.03 ? slowT + 1 : Math.max(0, slowT - 1); if (slowT > 25) { ratio = 1; fit(); } } // 느린 기기는 해상도를 낮춘다
        let dt = 0; if (freeze > 0) freeze -= real; else { dt = real * (slow > 0 ? 0.22 : 1); slow -= real; bank += dt; }
        let x = pad.x, z = pad.z; for (const k of keys) { x += DIRS[k][0]; z += DIRS[k][1]; }
        while (bank >= TICK) { bank -= TICK; const ev = g.step({ x, z, hit: act.hit || act.hold || act.space, ult: act.ult, jump: act.jump }); act.hit = act.ult = act.jump = false; for (const e of ev) { freeze = Math.max(freeze, view.react(g, e, t)); SOUND[e.type]?.(e); if (e.type === 'hit') number(e); if (e.type === 'hurt') { const r = q('.red'); r.style.animation = 'none'; void r.offsetWidth; r.style.animation = ''; r.classList.add('hit'); } if (e.type === 'rage') call('화났다!!', 1300, 'rage'); if (e.type === 'ult') call('섬력일섬!!', 1700, skin === 'obsidian' ? 'ult void' : 'ult'); if (e.type === 'warn') call('촉수가 온다! 점프!', 1300, 'rage'); if (e.type === 'move' && e.st === 'laser') call('하늘 레이저!!', 1300, 'rage'); if (e.type === 'move' && CALLS[e.st]) call(CALLS[e.st], 1300, 'rage'); if (e.type === 'bite' || e.type === 'crush') { const k = e.type === 'bite' && q('.maw'); if (k) { k.classList.remove('on'); void k.offsetWidth; k.classList.add('on'); } } if (e.type === 'snare') call('묶였다!!', 900, 'rage'); if (e.type === 'dizzy') call('지금이다!', 900, 'name'); if (e.type === 'ko') { prize = win(); slow = 1.1; call('K.O.!', 1700, 'ko'); } if (e.type === 'lose') { slow = 0.8; q('.dusk')?.classList.add('on'); } } if (freeze > 0) { bank = 0; break; } }
        if (g.over) { over += real; if (!done && over > (g.over === 'win' ? 3.4 : B0[id].brood ? 2.3 : 1.5)) { done = true; if (B0[id].brood) { me.stop('spiderEnd'); return; } finish(); } }
        view.draw(g, t, dt, real); hud(real);
      };
      raf = requestAnimationFrame(loop);
      me.debug = { get g() { return g; }, fresh, view };
    })();
    me.ready = ready.catch((err) => { if (!stopped) { me.stop(); throw err; } });
    return me;
  }
  return { fight, start, hero, cloak, twinkle, shard };
})();
