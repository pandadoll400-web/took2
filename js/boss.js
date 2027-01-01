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

  // 싸움 한 판. step(input)을 1초에 60번 부른다. input: { x, z: 움직이는 방향(-1~1), hit: 공격, ult: 섬력일섬 }
  // 돌려주는 값은 그 순간에 일어난 일들 [{ type, ... }]. marks는 바닥의 빨간 표시, shots는 날아가는 바나나나 바위
  function fight(id, axe = 0, rng = Math.random) {
    const M = B0[id], me = { x: 0, z: 4.2, vx: 0, vz: 0, face: Math.PI, hp: B0.hp, step: -1, t: 0, next: 0, queue: 0, hit: false, chain: 0, safe: 0, hurt: 0, gauge: 0, combo: 0, comboT: 0, ult: 0 };
    const foe = { x: 0, z: -1.6, y: 0, face: 0, hp: M.hp, max: M.hp, st: 'intro', t: 0, rage: false, last: '', again: 0, n: 0, hurt: 0 };
    const g = { me, foe, marks: [], shots: [], time: 0, over: '', step };
    let ev = [];
    const say = (type, more) => ev.push({ type, ...more }), fast = () => (foe.rage ? M.rage : 1);
    const go = (st) => { foe.st = st; foe.t = 0; foe.n = 0; };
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
      me.hp = Math.max(0, me.hp - dmg); me.safe = B0.safe; me.hurt = 0.32; me.step = -1; me.queue = 0; me.combo = 0;
      const a = Math.atan2(me.x - x, me.z - z); me.vx = Math.sin(a) * 9; me.vz = Math.cos(a) * 9; say('hurt', { dmg, x: me.x, z: me.z });
      if (!me.hp) { g.over = 'lose'; g.marks = []; say('lose'); }
      return true;
    }
    function hurtFoe(power, more = {}) {
      const crit = rng() < B0.crit, dmg = Math.round(B0.power * power * (1 + B0.axe * axe) * (crit ? 1.8 : 1) * (0.92 + rng() * 0.16) * (foe.st === 'dizzy' ? 1.35 : 1));
      foe.hp = Math.max(0, foe.hp - dmg); foe.hurt = 0.16; say('hit', { dmg, crit, x: foe.x, z: foe.z, ...more });
      if (!foe.hp) { g.over = 'win'; g.marks = []; g.shots = []; go('dead'); say('ko'); return; }
      if (!foe.rage && foe.hp <= foe.max / 2 && !me.ult) enrage();
    }
    function enrage() { foe.rage = true; g.marks = []; foe.y = 0; go('roar'); say('rage'); }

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
      if (input.ult && me.gauge >= 100 && foe.st !== 'intro' && me.hurt <= 0) { me.gauge = 0; me.ult = ULT.time; me.step = -1; me.cuts = 0; me.boom = false; me.from = [me.x, me.z]; g.marks = []; g.shots = []; foe.y = 0; if (!['dizzy', 'roar'].includes(foe.st)) go('think'); say('ult'); return; }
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
        if (me.queue > 0 && !g.over) swing(me.chain > 0 ? me.next : 0);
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
      if (!me.ult) { me.safe = Math.max(me.safe, 0.5); if (!g.over && !foe.rage && foe.hp <= foe.max / 2) enrage(); }
    }

    /* ---- 보스 ---- */
    function choose() {
      const d = gapTo(), list = [['slam', d < 3.4 ? 4 : 0.5], ['throw', d > 3 ? 3.5 : 1.2], ['leap', d > 2.6 ? 3 : 1.5], ['roll', d > 2 ? 2.6 : 1.2], ...(M.quake ? [['quake', d < 4 ? 3.2 : 1]] : [])].filter(([k]) => k !== foe.last || foe.again < 1);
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
      if (st === 'dizzy' && t >= M.dizzy) { go('think'); foe.wait = 0.4; }
      if (st === 'roar' && t >= 1.4) { go('think'); foe.wait = 0.3; }
      keepIn(foe, 0.2);
    }
    function rest() { go('think'); foe.wait = (M.gap[0] + rng() * (M.gap[1] - M.gap[0])) * fast(); }

    function step(input = {}) {
      ev = []; if (g.over) { tickMe({}); foe.t += TICK; return ev; }
      g.time += TICK; tickMe(input);
      if (me.ult > 0) return ev; // 섬력일섬이 나오는 동안 보스는 멈춰 있다
      tickFoe();
      for (const m of [...g.marks]) { m.t += TICK; if (m.t < m.time) continue; g.marks.splice(g.marks.indexOf(m), 1); say('strike', { mark: m }); if (m.dmg && inside(m)) hurtMe(m.dmg, m.x, m.z); if (g.over) return ev; }
      for (const b of [...g.shots]) { b.t += TICK; b.x += Math.sin(b.a) * M.throw.speed * TICK; b.z += Math.cos(b.a) * M.throw.speed * TICK; const hit = Math.hypot(b.x - me.x, b.z - me.z) < M.throw.size && hurtMe(M.throw.dmg, b.x - Math.sin(b.a), b.z - Math.cos(b.a)); if (hit || b.t > 2 || Math.abs(b.x) > AREA.x + 1.2 || b.z > AREA.front + 2 || b.z < AREA.back - 1) { g.shots.splice(g.shots.indexOf(b), 1); if (!hit) say('splat', { x: b.x, z: b.z }); } if (g.over) return ev; }
      return ev;
    }
    g.inside = inside; return g;
  }

  /* ---------- 3D 화면 ---------- */
  function stage(K, { id, axe, skin, lite, freed }) {
    const T = THREE, { scene, camera, group, add, ball, box, tube, pill, spin, bright, still, matte, seg, ease, lerp, back, hemi, sun } = K, v = Lab.v, rnd = Math.random, UP = v(0, 1, 0), NUM = B0.beasts.findIndex((b) => b.id === id), color = B0.beasts[NUM].color, TALL = B0[id].tall, big = id === 'gorilla', FX = 1 + (TALL - 1) * 0.7; // FX: 효과의 크기
    K.royal.value = 1; K.clouds.visible = K.sky.visible = false; scene.fog.color.set('#122a33'); scene.background = scene.fog.color; scene.fog.near = 20; scene.fog.far = 52; if (lite) sun.shadow.mapSize.set(1024, 1024);
    hemi.color.set('#dffff6'); hemi.groundColor.set('#5a7f92'); sun.color.set('#fff6e0'); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); scene.add(camera);
    const room = Lab.room(K, 0, { arena: true }), others = lite ? [] : B0.beasts.flatMap((b, i) => { if (i === NUM) return []; const m = Lab.MAKE[b.id](K, b.color); m.root.position.set(Lab.cageX(i), 0.16, Lab.CAGE.z - 0.1); m.mutate(1); m.glow.material.opacity = 0.2; return [m]; }); room.cages.forEach((c, i) => c.set(0, i > 0)); if (freed) room.cages[4].smash(true);
    for (const [x, z, w, d] of [[0, AREA.back - 0.35, AREA.x * 2 + 1, 0.1], [0, AREA.front + 0.5, AREA.x * 2 + 1, 0.1], [-AREA.x - 0.5, (AREA.front + AREA.back) / 2, 0.1, AREA.front - AREA.back + 0.85], [AREA.x + 0.5, (AREA.front + AREA.back) / 2, 0.1, AREA.front - AREA.back + 0.85]]) { const m = still(add(scene, box(w, 0.05, d), bright('#5dffe0'), x, 0.03, z)); m.receiveShadow = false; }

    const mon = Lab.MAKE[id](K, color); mon.mutate(1); mon.root.scale.setScalar(big ? 1.5 : 1.55); mon.root.rotation.order = 'YXZ';
    const me = hero(K, skin); me.root.rotation.order = 'YXZ'; const tool = group(me.arms[1], 0, -me.arms[1].len, 0), steel = D_AXE[axe];
    add(tool, tube(0.035, 0.042, 1.05, 12), '#8a5a30', 0, 0.28, 0, 0.012); const head = group(tool, 0, 0.72, 0); add(head, box(0.15, 0.24, 0.13), '#4a4f66', 0, 0, 0, 0.012);
    { const s = new T.Shape(); s.moveTo(0, -0.11); s.quadraticCurveTo(0.2, -0.14, 0.34, -0.3); s.quadraticCurveTo(0.5, 0, 0.34, 0.3); s.quadraticCurveTo(0.2, 0.14, 0, 0.11); const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 }), m = matte(steel, { emissive: steel, emissiveIntensity: 0.28 }), b = add(head, g, m, 0.05, 0, -0.025, 0.014); head.rotation.y = -Math.PI / 2; b.scale.setScalar(1.05); }
    const edge = new T.Object3D(); edge.position.set(0, 0.72, 0.35); tool.add(edge);

    /* ---- 효과: 미리 만들어 두고 돌려 쓴다 ---- */
    const dummy = new T.Object3D(), tone = new T.Color(), hideAll = (m, n) => { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < n; i++) m.setMatrixAt(i, dummy.matrix); };
    const swarm = (geo, mat, n, tinted) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; hideAll(m, n); if (tinted) for (let i = 0; i < n; i++) m.setColorAt(i, tone.set('#ffffff')); scene.add(m); return { m, n, at: 0, list: Array.from({ length: n }, () => ({ life: 0, age: 1, p: v(0, 0, 0), v: v(0, 0, 0) })) }; };
    const sparks = swarm(box(1, 1, 1), bright('#ffffff', { fog: false }), lite ? 90 : 200, true), bits = swarm(new T.DodecahedronGeometry(1, 0), K.round('#7d93a8', '#3c566c'), lite ? 24 : 60), ashes = swarm(new T.DodecahedronGeometry(1, 0), big ? matte('#26332a', { emissive: '#0c1a10' }) : matte('#15101c', { emissive: '#08040d' }), (lite ? 120 : 300) * (big ? 2 : 1)), fogs = swarm(ball(1, 10), bright('#cfe6ea', { transparent: true, opacity: 0.5, depthWrite: false }), lite ? 24 : 60), fruits = Array.from({ length: 14 }, (_, n) => { const g = group(scene); if (big) { const c = add(g, new T.DodecahedronGeometry(0.46, 0), n % 2 ? K.round('#7d93a8', '#3c566c') : K.round('#8a8f9c', '#454b5c'), 0, 0, 0, 0.025); c.scale.set(1.1, 0.9, 1); for (let i = 0; i < 3; i++) { const q = add(g, new T.OctahedronGeometry(0.13, 0), matte(color, { emissive: color, emissiveIntensity: 0.5 }), Math.cos(i * 2.1) * 0.42, Math.sin(i * 2.1) * 0.36, 0.14, 0.01); q.scale.y = 1.8; q.rotation.z = i * 2.1 - 1.57; } const s = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 })); s.scale.setScalar(1.8); g.add(s); g.visible = false; return g; } const c = new T.Mesh(new T.TorusGeometry(0.24, 0.085, 10, 16, 2.6), matte('#ffd62e', { emissive: '#7a5200' })); c.add(new T.Mesh(new T.TorusGeometry(0.24, 0.115, 8, 14, 2.6), matte('#22172b', { side: T.BackSide }))); c.castShadow = true; g.add(c); for (const a of [0, 2.6]) add(g, ball(0.06, 8), '#5a3417', Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0); const s = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false })); s.scale.setScalar(1.3); g.add(s); g.visible = false; return g; });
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
    const tele = (geo, kind) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { p: { value: 0 }, r0: { value: 0 }, uT: K.time, len: { value: 1 } }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 q; uniform float p, r0, uT, len; void main(){ float a; ${kind === 'line' ? 'float x = abs(q.x - .5) * 2.; float fill = step(q.y, p); float ed = smoothstep(.84, .96, x); float chev = step(.62, fract(q.y * len * .8 - x * .45 - uT * 1.6)); a = .28 + .3 * fill + .22 * chev * (1. - fill) + .6 * ed;' : 'float d = length(q - .5) * 2.; if (d > 1. || d < r0) discard; float k = (d - r0) / (1. - r0); float fill = step(k, p); float ed = smoothstep(.93, .97, d) + (r0 > 0. ? smoothstep(r0 + .04, r0 + .01, d) : 0.); a = .26 + .34 * fill + .25 * smoothstep(.06, 0., abs(k - p)) + .6 * ed;'} a *= .82 + .18 * sin(uT * 18.); gl_FragColor = vec4(mix(vec3(1., .12, .1), vec3(1., .75, .3), smoothstep(.75, 1., p) * .6), min(.92, a)); }` })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; };
    const unit = new T.PlaneGeometry(1, 1); unit.translate(0, 0.5, 0); const lines = Array.from({ length: 8 }, () => tele(unit, 'line')), discs = Array.from({ length: 6 }, () => tele(new T.PlaneGeometry(2, 2), 'disc'));
    function drawMarks(g) { let l = 0, d = 0; for (const m of g.marks) { const o = m.kind === 'line' ? lines[l++] : discs[d++]; if (!o) continue; o.visible = true; o.material.uniforms.p.value = Math.min(1, m.t / m.time); o.position.set(m.x, 0.05 + (l + d) * 0.003, m.z); if (m.kind === 'line') { o.rotation.set(-Math.PI / 2, 0, m.a + Math.PI); o.scale.set(m.w, m.len, 1); o.material.uniforms.len.value = m.len; } else { o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(m.r); o.material.uniforms.r0.value = (m.r0 || 0) / m.r; } } lines.slice(l).forEach((o) => { o.visible = false; }); discs.slice(d).forEach((o) => { o.visible = false; }); }

    const zaps = K.bolts(36), shade = new T.Mesh(new T.PlaneGeometry(60, 60), bright('#05010c', { transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); shade.renderOrder = 8; shade.position.z = -1; camera.add(shade);
    const blades = []; // 섬력일섬이 지나간 번개 줄. 터질 때까지 남는다
    const aura = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: '#ffe14a', blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 })); aura.renderOrder = 9; scene.add(aura); const dizzy = Array.from({ length: 5 }, () => still(add(scene, new T.OctahedronGeometry(0.14, 0), bright('#ffe14a'))));

    /* ---- 자세 ---- */
    const ease3 = (k) => 1 - (1 - k) ** 3, cam = { x: 0, z: 3, d: 11, shake: 0, punch: 0, side: 0 };
    let blink = 0, red = 0; const tints = []; mon.root.traverse((m) => { if (m.isMesh && m.material.isMeshLambertMaterial) tints.push([m, m.material]); }); const white = bright('#ffffff'), pain = bright('#ff5a4a'), mine = []; me.root.traverse((m) => { if (m.isMesh && m.material.isMeshLambertMaterial && m.parent !== head) mine.push([m, m.material]); });
    function poseMe(g, t) {
      const p = g.me, c = p.step >= 0 ? COMBO[p.step] : null, k = c ? p.t / c.time : 0, h = c ? c.hit / c.time : 0, r = p.run || 0, a = t * 15; const wind = c ? ease(seg(k, 0, h * 0.55)) : 0, cut = c ? ease3(seg(k, h * 0.55, h * 1.35)) : 0;
      me.root.visible = true; me.root.position.set(p.x, 0, p.z); me.root.rotation.set(0, p.face, 0); me.hip.rotation.set(0.16 * r, 0, 0); me.hip.position.y = 0.42 + Math.abs(Math.sin(a)) * 0.1 * r; me.chest.rotation.set(0.1, 0.25, 0); me.head.rotation.set(0, -0.15, 0); me.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI) * 1 * r + (r ? 0 : (i ? 0.25 : -0.25)), 0, 0)); me.arms[0].rotation.set(-0.5 - Math.sin(a) * 0.6 * r, 0, -0.35); me.arms[1].rotation.set(-0.75 + Math.sin(t * 3) * 0.04, 0, 0.3); tool.rotation.set(0.9, 0, 0);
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
          const p = v(0, 0, 0).fromBufferAttribute(pos, Math.floor(rnd() * pos.count)).applyMatrix4(m.matrixWorld), d = p.clone().sub(c).setY(0).multiplyScalar(0.9 + rnd()), up = rnd() < (big ? 0.8 : 0.45), q = ashes.list[ashes.at];
          spit(ashes, p, d.setY(up ? 0.8 + rnd() * 1.4 : 1 + rnd() * 2.5), (big ? 1.1 : 0.9) + rnd() * 0.7, big ? 0.025 + rnd() * 0.05 : 0.05 + rnd() * 0.11); q.up = up; if (big && !i && rnd() < 0.5) spit(fogs, p, v(rnd() - 0.5, 0.8, rnd() - 0.5), 0.7, 0.12 + rnd() * 0.16);
          if (!i && rnd() < 0.35) fire(p, 1, 3, big ? [color, '#c9ffd6'] : [color, '#b06cff']);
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
    const side = v(0, 0, 0), foeAt = (g, y = 1.25) => v(g.foe.x, y * FX + g.foe.y, g.foe.z), GOLD = ['#ffffff', '#ffe14a', '#ff9d2e'], tint = ['#8fe8ff', '#8fe8ff', '#ffe14a', '#ff9d2e'];

    // 규칙에서 일어난 일 하나를 눈에 보이게 한다. 돌려주는 값: 화면을 멈출 시간(초)
    function react(g, e, t) {
      const p = g.me, f = g.foe;
      if (e.type === 'swing') { const y = e.face, at = v(p.x, 0, p.z), steelTone = axe === 4 ? '#66f0ff' : axe === 3 ? '#ffd24a' : tint[e.step];
        if (e.step === 0) slash(1.5, -1.5, 0.75, 2.35, 0.26, steelTone, (m) => { m.position.set(at.x, 0.95, at.z); m.rotation.set(0.1, y, -0.16); });
        if (e.step === 1) slash(-1.5, 1.5, 0.75, 2.4, 0.26, steelTone, (m) => { m.position.set(at.x, 0.95, at.z); m.rotation.set(-0.15, y, -0.6); });
        if (e.step === 2) { slash(0, -6.6, 0.9, 2.65, 0.4, steelTone, (m) => { m.position.set(at.x, 1, at.z); m.rotation.y = y; }); slash(1, -5, 0.6, 2, 0.36, '#ffffff', (m) => { m.position.set(at.x, 0.7, at.z); m.rotation.y = y; }); dust(p.x, p.z, 8, 4, 0.25); }
        if (e.step === 3) setSlam = { at: COMBO[3].hit * 0.72, y };
        return 0; }
      if (e.type === 'hit' && e.ult) { blink = 6; cam.shake = 1; cam.punch = 1; const c = foeAt(g); flash(c, 9, 0.45); flash(c, 5, 0.6, '#ffe14a'); for (const s of [3, 5, 8]) wave(c, s, 0.5, '#ffe14a', false); wave(v(f.x, 0.08, f.z), 7, 0.7, '#ffffff'); fire(c, lite ? 50 : 110, 15, GOLD); rubble(f.x, f.z, lite ? 14 : 34, 8); dust(f.x, f.z, 20, 9, 0.6); return 0.16; }
      if (e.type === 'hit') { const last = e.step === 3, d = v(f.x - p.x, 0, f.z - p.z).normalize(), c = foeAt(g, last ? 1.1 : 1.35).addScaledVector(d, -0.75 * B0[id].body / 1.2); blink = last || e.crit ? 4 : 2; blinkSide = !blinkSide; cam.shake = Math.max(cam.shake, last ? 0.55 : e.crit ? 0.4 : 0.2); flash(c, (last ? 3.6 : 2) * (e.crit ? 1.35 : 1), last ? 0.28 : 0.16); wave(c, last ? 3.2 : 1.5, 0.28, e.crit ? '#ff9d2e' : '#ffffff', false); fire(c, (last ? 40 : 16) * (e.crit ? 1.5 : 1), last ? 11 : 8, e.crit ? ['#ffffff', '#ff9d2e', '#ff4a3a'] : GOLD, v(d.x, 0.5, d.z)); if (last) { cam.punch = 0.5; rubble(f.x - d.x, f.z - d.z, lite ? 8 : 16, 5); dust(c.x, c.z, 12, 5, 0.4); wave(v(c.x, 0.07, c.z), 3.6, 0.45, '#ffe14a'); } return last ? 0.1 : e.crit ? 0.085 : 0.045; }
      if (e.type === 'miss' && e.step === 3) { const c = v(p.x + Math.sin(p.face) * 1.5, 0.07, p.z + Math.cos(p.face) * 1.5); rubble(c.x, c.z, 8, 4); dust(c.x, c.z, 10, 4, 0.35); wave(c, 2.4, 0.35, '#ffe14a'); cam.shake = Math.max(cam.shake, 0.3); }
      if (e.type === 'strike') { const m = e.mark, big = m.id === 'leap'; if (m.kind !== 'line') { const c = v(m.x, 0.08, m.z); if (m.id === 'wave') { wave(c, m.r, 0.35, color); wave(c, m.r * 0.8, 0.45, '#ffffff'); const far = (m.r0 + m.r) / 2; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; spit(bits, v(m.x + Math.cos(a) * far, 0.1, m.z + Math.sin(a) * far), v(Math.cos(a) * 2, 4 + rnd() * 2, Math.sin(a) * 2), 0.6, 0.1 + rnd() * 0.1); } dust(m.x, m.z, 18, 10, 0.4); cam.shake = Math.max(cam.shake, 0.4); } else { flash(v(m.x, 0.5, m.z), big ? 5 : 3.6, 0.25, color); wave(c, m.r * 1.5, 0.4, '#ffffff'); rubble(m.x, m.z, lite ? 10 : big ? 26 : 16, 6); dust(m.x, m.z, 16, 6, 0.5); cam.shake = Math.max(cam.shake, big ? 0.8 : 0.55); } } return 0; }
      if (e.type === 'splat') { fire(v(e.x, 0.8, e.z), 8, 5, [color, '#ffffff']); return 0; }
      if (e.type === 'hurt') { red = 1; cam.shake = Math.max(cam.shake, 0.7); const c = v(p.x, 0.9, p.z); flash(c, 2.6, 0.2, '#ff6a5a'); fire(c, 22, 8, ['#ff4a3a', '#ffffff', '#ff9d2e']); return 0.09; }
      if (e.type === 'rage') { cam.shake = 0.9; cam.punch = 0.7; const c = foeAt(g); for (const s of [4, 7, 10]) wave(v(f.x, 0.3, f.z), s, 0.7, color); flash(c, 6, 0.5, color); fire(c, 60, 10, [color, '#ffffff']); return 0.12; }
      if (e.type === 'wall') { rubble(e.x, e.z, 18, 6); dust(e.x, e.z, 14, 5, 0.5); cam.shake = 0.8; flash(v(e.x, 1, e.z), 3, 0.2); return 0.06; }
      if (e.type === 'cut') { const c = foeAt(g, 1.1), d = v(Math.cos(e.a), (rnd() - 0.5) * 0.9, Math.sin(e.a)).normalize(); blades.push([c.clone().addScaledVector(d, -5), c.clone().addScaledVector(d, 5), t, e.n]); flash(c, 2.6, 0.14); cam.shake = 0.35; fire(c, 14, 11, GOLD); return 0; }
      if (e.type === 'ult') { ultAt = v(p.x, 0.9, p.z); }
      if (e.type === 'ko') { cam.shake = 1; cam.punch = 1; const c = foeAt(g); flash(c, 8, 0.5); for (const s of [3, 6, 9]) wave(c, s, 0.6, '#ffffff', false); fire(c, 90, 13, GOLD); rubble(f.x, f.z, 24, 7); return 0.18; }
      if (e.type === 'jump') { dust(f.x, f.z, 14, 5, 0.45); cam.shake = Math.max(cam.shake, 0.3); }
      if (e.type === 'roll') dust(f.x, f.z, 10, 4, 0.4);
      return 0;
    }
    let setSlam = null, ultAt = v(0, 0, 0), landed = false, rollDust = 0;

    function draw(g, t, dt, real) {
      K.time.value = t; zaps.clear(); dizzy.forEach((m) => { m.visible = false; }); fruits.forEach((m) => { m.visible = false; }); room.tick(t); others.forEach((m, i) => m.idle(t + i * 1.7, 0.08)); const p = g.me, f = g.foe, flick = Math.floor(t * 26);
      poseMe(g, t); (big ? poseGorilla : poseMonkey)(g, t); drawMarks(g);
      if (p.step === 3 && setSlam && p.t >= setSlam.at) { const y = setSlam.y; setSlam = null; slash(2.6, -0.5, 0.8, 2.7, 0.3, axe === 4 ? '#66f0ff' : '#ff9d2e', (m) => { m.position.set(p.x, 1.15, p.z); m.quaternion.setFromEuler(new T.Euler(0, y, 0)).multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), Math.PI / 2)); }); }
      if (f.st === 'intro') { if (!big) room.cages[0].set(ease3(seg(f.t, 0.1, 0.3)) * 1.1, false); if (f.t > 0.8 && !landed) { landed = true; cam.shake = 0.9; dust(f.x, f.z, 20, 7, 0.55); rubble(f.x, f.z, 18, 6); wave(v(f.x, 0.08, f.z), 5, 0.5, '#ffffff'); } } else if (!big) room.cages[0].set(1.1, false);
      if (f.st === 'roll' && f.n === 2 && (rollDust += dt) > 0.05) { rollDust = 0; dust(f.x, f.z, 3, 2, 0.4); fire(v(f.x, 0.2, f.z), 4, 6, [color, '#ffffff']); }
      g.shots.forEach((b, i) => { const m = fruits[i % 13]; m.visible = true; m.position.set(b.x, 0.85, b.z); m.rotation.set(big ? t * 9 : 0, big ? b.a : -b.a, big ? 0 : t * 16); m.scale.setScalar(big ? 1.25 : 1); });
      if (f.rage && f.st !== 'dead' && p.ult <= 0) for (let i = 0; i < 2; i++) { const a = (flick * 2.4 + i * 3) % 6.283, c = foeAt(g, 0.9 + (flick % 5) * 0.25); zaps.zap(c, c.clone().add(v(Math.cos(a) * 1.3, (flick % 3) * 0.3 - 0.2, Math.sin(a) * 1.3)), 0.02, 0.3, flick + i * 9, 0.7); }
      // 섬력일섬: 기를 모으고, 어둠 속에서 번개가 가르고, 흑백으로 번쩍한 뒤 터진다
      let dark = 0; aura.material.opacity = 0;
      if (p.ult > 0 && !p.boom) { const u = ULT.time - p.ult, k = seg(u, 0, 0.35); dark = 0.86 * k; const c = v(p.x, 0.9, p.z); if (u < ULT.from) { aura.position.copy(c); aura.scale.setScalar(2.4 + k * 1.6 + Math.sin(t * 50) * 0.2); aura.material.opacity = 0.9 * k; for (let i = 0; i < 9; i++) { const a = (flick * 1.7 + i * 2.4) % 6.283, q = 0.6 + ((flick * 3 + i * 7) % 5) * 0.28; zaps.zap(v(c.x + Math.cos(a) * 0.2, 0.3 + (i % 4) * 0.35, c.z), v(c.x + Math.cos(a) * q, 0.2 + ((i * 5 + flick) % 6) * 0.35, c.z + Math.sin(a) * q), 0.03, 0.3, flick + i * 13, 1); } } blades.forEach(([A, B, born, n]) => { const fresh = Math.max(0, 1 - (t - born) * 3.2); zaps.zap(A, B, 0.07 + 0.2 * fresh, 0.05, n, 0.55 + 0.45 * fresh); zaps.zap(A, B, 0.06 + 0.1 * fresh, 0.8, flick + n * 9, 0.5 + 0.5 * fresh); zaps.zap(A, B, 0.03, 1.5, flick * 2 + n * 5, 0.5 * fresh); }); if (u > ULT.boom - 0.07) { shade.material.color.set('#ffffff'); dark = 0.8; } else shade.material.color.set('#05010c'); } else if (blades.length) { const q = ULT.time - p.ult - ULT.boom; if (p.ult > 0 && q < 0.3) blades.forEach(([A, B, , n]) => zaps.zap(A, B, 0.28 * (1 - q / 0.3), 0.1, n, 1)); else blades.length = 0; }
      shade.visible = dark > 0; shade.material.opacity = dark;
      drawFx(dt);
      // 카메라: 나와 원숭이를 같이 담고, 맞을 때 흔들리고, 큰 기술에 확 다가간다
      cam.shake = Math.max(0, cam.shake - real * 2.3); cam.punch = Math.max(0, cam.punch - real * 1.5); const end = g.over ? 1 : 0, bx = f.st === 'intro' ? lerp(big ? 3.5 : -3.5, 0, seg(f.t, 0.3, 0.9)) : f.x, tx = lerp(p.x, bx, end && g.over === 'win' ? 0.75 : 0.45), tz = lerp(p.z, f.z, 0.42), half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), wide = Math.abs(p.x - bx) * 0.5 + 2.1, tall = Math.abs(p.z - f.z) * 0.55 + 4.6 * (1 + (TALL - 1) * 0.5);
      const need = Math.min(15, Math.max(7.6, wide / Math.tan(half), tall / Math.tan(camera.fov * Math.PI / 360) * 0.92)) * (1 - 0.14 * ease(cam.punch)) * (end ? 0.78 : 1), k = 1 - Math.exp(-real * 6); cam.x += (tx - cam.x) * k; cam.z += (tz - cam.z) * k; cam.d += (need - cam.d) * k; const q = cam.shake ** 2 * 0.55, sx = Math.sin(t * 71 + real * 900) * q, sy = Math.cos(t * 83 + real * 700) * q;
      camera.position.set(cam.x * 0.94 + sx, cam.d * 0.66 + 0.6 + sy, cam.z + cam.d * 0.76); camera.lookAt(cam.x + sx * 0.5, 0.9 + sy * 0.5, cam.z); camera.rotateZ(sx * 0.03); shade.rotation.z = 0; sun.target.position.set(cam.x, 0, cam.z); sun.position.set(cam.x - 4, 13, cam.z + 6); hemi.intensity = 0.86; sun.intensity = 0.6;
      K.gl.render(scene, camera);
    }
    const spotOf = (x, y, z) => { const q = v(x, y, z).project(camera); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
    return { draw, react, spotOf, tall: TALL, reset() { fallen = 0; landed = false; blades.length = 0; setSlam = null; red = blink = 0; mon.pivot = 0; left = null; parts.forEach((m) => m.layers.set(0)); for (const s of [sparks, bits, ashes, fogs]) s.list.forEach((q) => { q.age = q.life; }); } };
  }
  const D_AXE = DATA.axes.map((a) => a.color);

  // 지금 입은 스킨의 3D 농부
  function hero(K, id) {
    const { add, spin, ball, tube, matte, T } = K, skin = DATA.skins.find((k) => k.id === id) || DATA.skins[0], f = id === 'cowboy' ? K.makeFarmer(skin.shirt, skin.pants, '#5a3a1c', '#6f4a24', '#d9a53a') : K.makeFarmer(skin.shirt, skin.pants);
    if (id === 'wizard') { f.hat.clear(); add(f.hat, spin([[0, 0], [0.56, 0], [0.55, 0.05], [0.3, 0.06], [0.24, 0.3], [0.13, 0.62], [0, 0.95]], 32), K.round('#6a4bc4', '#35218a'), 0, 0, 0, 0.018); add(f.hat, tube(0.285, 0.31, 0.09, 28), '#ffd24a', 0, 0.1, 0); add(f.hat, new T.OctahedronGeometry(0.08, 0), K.bright('#ffe88a'), 0, 0.3, 0.27); }
    if (id === 'astro') { f.hat.clear(); const glass = add(f.head, ball(0.52, 30), matte('#bfe8ff', { transparent: true, opacity: 0.28 }), 0, 0.3, 0); glass.castShadow = false; add(f.head, new T.TorusGeometry(0.36, 0.06, 10, 30), '#cfd9e0', 0, -0.06, 0, 0.014).rotation.x = Math.PI / 2; add(f.chest, K.box(0.42, 0.5, 0.2), '#dfe6ee', 0, 0.3, -0.3, 0.018); }
    return f;
  }

  /* ---------- 화면과 조작을 묶는다 ---------- */
  // win(): 이겼을 때 불린다. { n: 잡은 횟수, vials: 모은 용액, next: 이어서 컷신이 나오나 }를 돌려줘야 한다. 돌려주는 값: { stop }
  async function start(box, { id, axe, skin, lite, freed, beep, win, end }) {
    const M = B0.beasts.find((b) => b.id === id), q = (x) => box.querySelector(x); let K, view, raf, stopped = false; const off = [];
    const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); off.push(() => el.removeEventListener(type, fn, opt)); };
    box.innerHTML = `<canvas></canvas><div class="red"></div><div class="nums"></div><div class="foe" style="--c:${M.color}"><b>색소 ${M.name}</b><div class="hp"><s></s><i></i><u></u></div></div><button class="leave">나가기</button><div class="combo" hidden><b></b><small>콤보</small></div>
      <div class="mine"><span>❤</span><div class="hp"><s></s><i></i></div></div><div class="keys"><button class="ult" aria-label="섬력일섬"><i></i><b>섬력<br>일섬</b></button><button class="atk" aria-label="공격">${Art.axe(axe)}<b>공격</b></button></div><div class="pad" hidden><i></i></div><h2 class="call" hidden></h2><div class="card" hidden></div><p class="wait">케이지를 여는 중...</p>`;
    box.hidden = false;
    const me = { stop() { if (stopped) return; stopped = true; cancelAnimationFrame(raf); off.forEach((f) => f()); K?.free(); box.hidden = true; box.innerHTML = ''; end(); } };
    on(q('.leave'), 'click', me.stop);
    const ready = (async () => {
      K = await Cutscene.open(q('canvas')); if (stopped) { K.free(); return; }
      let ratio = lite ? 0.75 : Math.min(2, devicePixelRatio || 1); const fit = () => { K.gl.setPixelRatio(ratio); K.size(box.clientWidth, box.clientHeight); }; fit(); on(window, 'resize', fit);
      view = stage(K, { id, axe, skin, lite, freed }); let g = fight(id, axe), t = 0, last = 0, bank = 0, freeze = 0, slow = 0, lastHp = 1, lastMine = 1, over = 0, frames = 0, slowT = 0, done = false, prize = null;
      view.draw(g, 0, 0, 0); q('.wait').remove();
      /* 조작: 끌면 이동, 누르면 공격 */
      const keys = new Set(), pad = { id: null, on: false, x: 0, z: 0 }, act = { hit: false, ult: false, hold: false }, DIRS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
      const drop = () => { pad.id = null; pad.on = false; pad.x = pad.z = 0; if (q('.pad')) q('.pad').hidden = true; };
      on(box, 'pointerdown', (ev) => { if (ev.target.closest('button, .card') || ev.button) return; if (pad.id !== null) { act.hit = true; return; } Object.assign(pad, { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, on: false, far: false }); if (ev.pointerType === 'mouse') act.hit = true; }); // 마우스는 누르는 순간, 손가락은 안 끌고 뗐을 때 공격
      on(window, 'pointermove', (ev) => { if (ev.pointerId !== pad.id) return; const dx = ev.clientX - pad.x0, dy = ev.clientY - pad.y0, len = Math.hypot(dx, dy); if (!pad.on) { if (len < 10) return; const r = box.getBoundingClientRect(); pad.on = pad.far = true; q('.pad').hidden = false; q('.pad').style.left = pad.x0 - r.left + 'px'; q('.pad').style.top = pad.y0 - r.top + 'px'; } const k = len < 6 ? 0 : Math.min(1, len / 46) / len; pad.x = dx * k; pad.z = dy * k; q('.pad i').style.transform = `translate(${pad.x * 46}px, ${pad.z * 46}px)`; });
      for (const type of ['pointerup', 'pointercancel']) on(window, type, (ev) => { act.hold = act.hold && ev.pointerId !== act.by; if (ev.pointerId !== pad.id) return; if (type === 'pointerup' && !pad.far && ev.pointerType !== 'mouse') act.hit = true; drop(); });
      on(q('.atk'), 'pointerdown', (ev) => { act.hit = act.hold = true; act.by = ev.pointerId; }); on(q('.ult'), 'pointerdown', () => { act.ult = true; });
      on(window, 'keydown', (ev) => { if (ev.code === 'Escape') { me.stop(); return; } if (DIRS[ev.code]) { keys.add(ev.code); ev.preventDefault(); } if (ev.code === 'Space') { ev.preventDefault(); if (g.over) { if (!ev.repeat && done && over > 3.9) q('.card .again, .card .go')?.click(); } else act.hit = act.space = true; } if (['KeyE', 'KeyQ', 'ShiftLeft', 'ShiftRight'].includes(ev.code)) act.ult = true; });
      on(window, 'keyup', (ev) => { keys.delete(ev.code); if (ev.code === 'Space') act.space = false; }); on(window, 'blur', () => { keys.clear(); act.hold = act.space = false; drop(); }); on(box, 'contextmenu', (ev) => ev.preventDefault());

      const call = (text, time = 1100, cls = '') => { const el = q('.call'); el.hidden = true; void el.offsetWidth; el.className = 'call ' + cls; el.textContent = text; el.hidden = false; clearTimeout(call.t); call.t = setTimeout(() => { el.hidden = true; }, time); };
      const number = (e) => { const el = document.createElement('b'), [x, y] = view.spotOf(e.x + (Math.random() - 0.5) * 0.9, 2.7 * view.tall + Math.random() * 0.5, e.z); el.textContent = e.dmg + (e.crit || e.ult ? '!' : ''); el.className = e.ult ? 'ultra' : e.crit ? 'crit' : e.step === 3 ? 'big' : ''; el.style.left = x * 100 + '%'; el.style.top = y * 100 + '%'; const box2 = q('.nums'); box2.append(el); while (box2.children.length > 14) box2.firstChild.remove(); setTimeout(() => el.remove(), 850); };
      const SOUND = { swing: (e) => beep(...[[620, 380], [420, 680], [500, 640, 420], [300, 520, 780]][e.step]), hit: (e) => beep(...(e.ult ? [2600, 90, 60, 45] : e.step === 3 ? [180, 90, 60] : e.crit ? [1500, 160, 90] : [240, 130])), hurt: () => beep(200, 120, 80), rage: () => beep(110, 92, 110, 82, 98), strike: (e) => e.mark.kind !== 'line' && beep(90, 60, 45), throw: () => beep(500, 800), jump: () => beep(200, 400, 700), roll: () => beep(160, 200, 160, 200), ult: () => beep(330, 420, 530, 660, 830, 1040), cut: (e) => beep(2200 + e.n * 120, 1500), ko: () => beep(120, 70, 50, 523, 659, 784, 1047), lose: () => beep(300, 250, 200, 150) };
      const fresh = () => { g = fight(id, axe); view.reset(); over = 0; done = false; freeze = slow = bank = 0; lastHp = lastMine = 1; act.hit = act.ult = false; q('.card').hidden = true; q('.keys').hidden = false; call(`색소 ${M.name}!`, 1500, 'name'); beep(98, 82, 98, 73); };
      function finish() { // 결과 창
        const won = g.over === 'win', r = prize, el = q('.card'); q('.keys').hidden = true; drop();
        el.innerHTML = won ? `<h3>이겼다!</h3><div class="reward">${Art.vial(M.color)}<b>${M.vial} +1!</b><small>모은 ${M.vial} ${r.vials}개 · ${M.name} ${r.n}번 잡음</small></div>${r.next ? '<button class="btn wide out go">계속</button>' : '<button class="btn wide again">한 번 더</button><button class="btn wide out">나가기</button>'}` : `<h3 class="bad">졌다...</h3><p>빨간 표시가 나오면 피해요! 잃는 것은 없어요</p><button class="btn wide again">다시 도전</button><button class="btn wide out">나가기</button>`;
        el.hidden = false; if (!r?.next) el.querySelector('.again').onclick = fresh; el.querySelector('.out').onclick = me.stop; if (r) beep(523, 659, 784, 1047, 1319);
      }
      function hud(real) {
        const p = g.me, f = g.foe, hp = f.hp / f.max, mine = p.hp / B0.hp; lastHp += (hp - lastHp) * Math.min(1, real * 3.5); lastMine += (mine - lastMine) * Math.min(1, real * 3.5); q('.foe .hp i').style.transform = `scaleX(${hp})`; q('.foe .hp s').style.transform = `scaleX(${lastHp})`; q('.mine .hp i').style.transform = `scaleX(${mine})`; q('.mine .hp s').style.transform = `scaleX(${lastMine})`; q('.foe').classList.toggle('rage', f.rage); q('.mine').classList.toggle('low', mine <= 0.35); q('.red').classList.toggle('low', mine <= 0.35 && !g.over);
        const ult = q('.ult'); ult.style.setProperty('--k', p.gauge + '%'); ult.classList.toggle('full', p.gauge >= 100); const c = q('.combo'); if (c.hidden === p.combo > 1) c.hidden = p.combo < 2; if (c.firstChild.textContent !== String(p.combo)) { c.firstChild.textContent = p.combo; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
      }
      last = performance.now(); fresh();
      const loop = (now) => {
        if (stopped) return; raf = requestAnimationFrame(loop); const real = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; t += real;
        if (++frames > 20 && ratio > 1) { slowT = real > 0.03 ? slowT + 1 : Math.max(0, slowT - 1); if (slowT > 25) { ratio = 1; fit(); } } // 느린 기기는 해상도를 낮춘다
        let dt = 0; if (freeze > 0) freeze -= real; else { dt = real * (slow > 0 ? 0.22 : 1); slow -= real; bank += dt; }
        let x = pad.x, z = pad.z; for (const k of keys) { x += DIRS[k][0]; z += DIRS[k][1]; }
        while (bank >= TICK) { bank -= TICK; const ev = g.step({ x, z, hit: act.hit || act.hold || act.space, ult: act.ult }); act.hit = act.ult = false; for (const e of ev) { freeze = Math.max(freeze, view.react(g, e, t)); SOUND[e.type]?.(e); if (e.type === 'hit') number(e); if (e.type === 'hurt') { const r = q('.red'); r.style.animation = 'none'; void r.offsetWidth; r.style.animation = ''; r.classList.add('hit'); } if (e.type === 'rage') call('화났다!!', 1300, 'rage'); if (e.type === 'ult') call('섬력일섬!!', 1700, 'ult'); if (e.type === 'dizzy') call('지금이다!', 900, 'name'); if (e.type === 'ko') { prize = win(); slow = 1.1; call('K.O.!', 1700, 'ko'); } if (e.type === 'lose') slow = 0.8; } if (freeze > 0) { bank = 0; break; } }
        if (g.over) { over += real; if (!done && over > (g.over === 'win' ? 3.4 : 1.5)) { done = true; finish(); } }
        view.draw(g, t, dt, real); hud(real);
      };
      raf = requestAnimationFrame(loop);
      me.debug = { get g() { return g; }, fresh, view };
    })();
    me.ready = ready.catch((err) => { if (!stopped) { me.stop(); throw err; } });
    return me;
  }
  return { fight, start, hero };
})();
