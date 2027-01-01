// 통나무 대회: 처음 컷신(film), 나무 베는 화면(race), 결과 발표(show). 규칙과 시간표는 logic.js의 logPlan, 숫자는 data.js의 log
globalThis.Logs = (() => {
  const D = DATA.log, L = Logic;
  const el = (cls, html, parent) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; parent.append(e); return e; };

  /* ---------- 나무 베기 ---------- */
  // t는 모두 대회가 켜진 뒤로 흐른 초. tick(t)를 매 프레임 부른다. score()는 지금까지 벤 나무
  function race(box, { skin, plan, beep, leave }) {
    const green = DATA.biomes[0], tree = Art.tree(green);
    box.className = 'race'; box.innerHTML = `
      <div class="hill far">${`<i>${tree}</i>`.repeat(9)}</div><div class="hill mid">${`<i>${tree}</i>`.repeat(7)}</div><div class="lawn"></div>
      <div class="oaks"></div><div class="hero">${Art.farmer(skin)}<span class="axe">${Art.axe(3)}</span></div><div class="bits"></div>
      <div class="top"><b class="left"></b><b class="cuts"></b><b class="rank"></b><button class="leave">나가기</button></div>
      <p class="word" hidden></p><div class="count"></div>
      <div class="aim"><p>초록 칸에 왔을 때 눌러요!</p><div class="gauge" style="--half:${D.half * 100}%;--cut:${D.cut * 100}%"><i class="h"></i><i class="c"></i><b></b></div></div>`;
    box.hidden = false;
    const q = (x) => box.querySelector(x), pin = q('.gauge b'), word = q('.word'), oaks = q('.oaks'), axe = q('.axe'), far = q('.far'), mid = q('.mid');
    let cuts = 0, hurt = 0, combo = 0, phase = 0, stop = 0, last = null, started = false, over = false, oak, seen = {};
    const text = (sel, v) => { if (seen[sel] !== v) q(sel).textContent = seen[sel] = v; };
    const plant = (slide) => {
      oak = el('oak', `<div class="stump"></div><div class="trunk">${tree}</div>`, oaks);
      if (slide) oak.animate([{ translate: '115cqw 0' }, { translate: '0 0' }], { duration: D.chop * 1000, easing: 'cubic-bezier(.2,.8,.3,1)' });
    };
    const say = (v, cls) => { word.hidden = true; void word.offsetWidth; word.className = 'word ' + cls; word.textContent = v; word.hidden = false; };
    const chips = (n, col) => {
      for (let i = 0; i < n; i++) {
        const c = el('chip', '', q('.bits')), a = Math.random() * Math.PI, r = 50 + Math.random() * 90; c.style.background = col[i % col.length];
        c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${-Math.sin(a) * r}px) rotate(300deg)`, opacity: 1, offset: .5 }, { transform: `translate(${Math.cos(a) * r * 1.5}px, 60px) rotate(700deg)`, opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => c.remove();
      }
    };
    plant(false);
    function press() {
      if (!started || over || stop > 0) return;
      const hit = L.logHit(L.logBar(phase));
      axe.animate([{ rotate: '-75deg' }, { rotate: '38deg', offset: .35 }, { rotate: '0deg' }], { duration: 280 });
      if (hit === 'miss') { combo = 0; stop = D.stun; say('빗나갔다!', 'bad'); beep(150, 110); q('.hero').animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '5px 0' }, { translate: '0 0' }], 240); return; }
      hurt += hit === 'cut' ? 1 : .5;
      if (hurt < 1) { chips(5, ['#c98a4a', '#8a4a28']); say('반쯤!', 'half'); beep(240, 200); stop = .12; oak.animate([{ rotate: '0deg' }, { rotate: '3deg' }, { rotate: '0deg' }], 160); return; }
      cuts++; combo = hit === 'cut' ? combo + 1 : 0; hurt = 0; phase = 0; stop = D.chop;
      say(combo > 2 ? `싹둑! ${combo}콤보` : '싹둑!', combo > 4 ? 'hot' : ''); beep(420 + Math.min(combo, 10) * 45, 900, 120);
      chips(12, ['#c98a4a', '#f0c48a', '#22cc6c', '#1aa357']);
      const cut = oak; cut.classList.add('cut');
      cut.querySelector('.trunk').animate([{ rotate: '0deg', opacity: 1 }, { rotate: '86deg', opacity: 1, offset: .75 }, { rotate: '92deg', opacity: 0 }], { duration: 430, easing: 'ease-in', fill: 'forwards' });
      cut.animate([{ translate: '0 0' }, { translate: '0 0', offset: .3 }, { translate: '-120cqw 0' }], { duration: 620, easing: 'ease-in' }).onfinish = () => cut.remove();
      plant(true); // 다음 나무까지 숲이 한 칸 지나간다
      far.animate([{ translate: '0 0' }, { translate: '-16cqw 0' }], { duration: D.chop * 1000, easing: 'ease-out' }); mid.animate([{ translate: '0 0' }, { translate: '-26cqw 0' }], { duration: D.chop * 1000, easing: 'ease-out' });
    }
    box.onpointerdown = (ev) => { if (!ev.target.closest('button')) press(); };
    q('.leave').onclick = leave;
    return {
      press, score: () => cuts,
      peek: () => ({ x: L.logBar(phase), stop, started, over, combo }),
      tick(t) {
        const dt = last === null ? 0 : Math.min(.1, t - last); last = t;
        const ready = plan.go - t, left = Math.max(0, Math.ceil(plan.done - t));
        if (ready > 0) { const n = Math.ceil(ready); if (seen.n !== n) { seen.n = n; q('.count').innerHTML = `<b>${n}</b>`; beep(440); } }
        else if (!started) { started = true; q('.count').innerHTML = '<b class="go">시작!</b>'; beep(660, 880, 1100); }
        if (started && !over) {
          if (stop > 0) stop -= dt; else phase += dt / L.logPass(combo);
          if (t >= plan.done) { over = true; q('.count').innerHTML = '<b class="end">그만!</b>'; beep(880, 660, 440); }
        }
        pin.style.left = (L.logBar(phase) + 1) * 50 + '%';
        text('.left', `⏱ ${ready > 0 ? D.time : left}`); text('.cuts', `🌲 ${cuts}그루`); text('.rank', `${L.logRank(plan, cuts, Math.max(0, Math.min(1, (t - plan.go) / D.time)))}등`);
        q('.left').classList.toggle('hurry', started && left <= 5);
      },
    };
  }

  /* ---------- 결과: 3등 → 2등 → 1등. 모든 사람 화면에 나온다 ---------- */
  function show(box, { plan, mine, beep }) { // mine: 참가한 사람이 벤 나무, 참가하지 않았으면 null
    box.onpointerdown = null; box.className = 'result';
    box.innerHTML = `<div class="sheet"><h2>🪓 통나무 대회 결과</h2>${plan.tops.map((w, i) => `<div class="place p${i + 1}"><span class="medal">${'🥇🥈🥉'.match(/./gu)[i]}<small>${i + 1}등</small></span><span class="pic"></span><b>?</b></div>`).join('')}<p class="mine"></p></div><div class="confetti"></div>`;
    box.hidden = false;
    const shown = [], rows = [...box.querySelectorAll('.place')]; let drum = 0, me = false;
    return { tick(t) {
      for (const i of [2, 1, 0]) if (t >= plan.reveal[i] && !shown[i]) {
        shown[i] = true; const w = plan.tops[i], row = rows[i]; row.classList.remove('wait'); row.classList.add('on');
        row.querySelector('.pic').innerHTML = Art.farmer('farmer');
        const b = row.querySelector('b'); b.textContent = w.name; b.append(Object.assign(document.createElement('small'), { textContent: `${w.score}그루` }));
        if (i) beep(523, 659, 784); else { beep(523, 659, 784, 1047, 784, 1047); box.querySelector('.confetti').innerHTML = Array.from({ length: 44 }, (_, k) => `<i style="left:${Math.random() * 100}%;background:${['#ffd23b', '#ff5c93', '#4fa3f0', '#6dff8a', '#ff9d3a'][k % 5]};animation-delay:${Math.random() * .9}s;animation-duration:${1.6 + Math.random() * 1.2}s"></i>`).join(''); }
      }
      if (shown[1] && !shown[0] && t > plan.reveal[0] - 2 && t - drum > .16) { drum = t; rows[0].classList.add('wait'); beep(110); }
      if (!me && mine !== null && t >= plan.reveal[0] + 1.2) { me = true; const p = box.querySelector('.mine'); p.textContent = `나: ${L.logRank(plan, mine)}등 · ${mine}그루`; p.classList.add('on'); beep(660, 880); }
    } };
  }

  /* ---------- 컷신 ----------
     신청하러 몰려드는 사람들 → 서로 밀친다 → "시작한대!" → 도끼를 멘 농부 → 한 방에 쓰러지는 큰 나무. 모든 것이 t로만 정해진다 */
  const CHEER = 5.3, WALK = 6.9, RAISE = 9, HIT = 10.55, TURN = 11.15;
  function film(K) {
    const { T, scene, camera, group, add, ball, box, tube, pill, bright, matte, still, round, fade2, painted, spin, seg, ease, lerp, hemi, sun } = K, V = (...a) => new T.Vector3(...a);
    const hash = (n) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); }, X = 40; // X: 농부가 나무를 베는 곳
    scene.fog.color.set('#cfeee0'); scene.fog.near = 22; scene.fog.far = 62; Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 12, bottom: -8 });
    K.flat(new T.PlaneGeometry(160, 90), matte('#57a52f'), 20, 0, -10);
    K.flat(new T.PlaneGeometry(3.4, 44), matte('#c9a468'), 0, 0.01, -12); K.flat(new T.PlaneGeometry(3.4, 44), matte('#c9a468'), X - 0.3, 0.01, -12);
    // 숲
    const leaf = round('#2bdc78', '#127a5a'), leaf2 = round('#27b865', '#0f5f48'), bark = (r, h) => fade2(spin([[r * 1.45, 0], [r * 1.12, h * 0.08], [r, h * 0.3], [r * 0.95, h]], 20), '#6d3a20', '#4a2614');
    const wood = (x, z, k, i) => { const g = group(scene, x, 0, z); g.scale.setScalar(k); add(g, bark(0.34, 2), painted); [[0, 2.9, 1.25], [0.75, 2.4, 0.9], [-0.75, 2.45, 0.95], [0.1, 3.9, 0.85]].forEach(([a, b, c]) => add(g, ball(c, 18), i % 2 ? leaf : leaf2, a, b, 0)); };
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; wood(s * (4.6 + hash(i) * 4), -4 - i * 2, 1 + hash(i + 3) * 0.6, i); }
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; wood(X - 0.3 + s * (3.6 + hash(i + 20) * 4.5), -5 - i * 1.5, 1.1 + hash(i + 31) * 0.7, i); }
    const blades = new T.InstancedMesh(new T.ConeGeometry(0.05, 0.4, 5), matte('#3f9426'), 420), o = new T.Object3D();
    for (let i = 0; i < 420; i++) { const far = i % 2; o.position.set((far ? X : 0) + (hash(i) - 0.5) * 20, 0.17, -14 + hash(i + 500) * 15.4); o.rotation.set((hash(i + 7) - 0.5) * 0.7, 0, (hash(i + 9) - 0.5) * 0.7); o.scale.setScalar(0.7 + hash(i + 11) * 0.7); o.updateMatrix(); blades.setMatrixAt(i, o.matrix); }
    blades.frustumCulled = false; scene.add(blades);

    // 신청하는 곳: 아치 간판, 책상, 종이
    const gate = group(scene, 0, 0, -5.4); for (const s of [-1, 1]) add(gate, tube(0.13, 0.15, 3.4, 14), '#8a4a22', s * 2.15, 1.7, 0);
    add(gate, box(5, 1, 0.18), '#ffb52e', 0, 3.5, 0); const name = K.label(gate, K.paint(640, 120, (g) => { g.fillStyle = '#7a3318'; g.fillRect(0, 0, 640, 120); K.words(g, '통나무 대회 신청', 320, 64, 74, '#ffe9a8'); }), 4.7, 0.84, 0, 3.5, 0.11); name.rotation.y = 0;
    const desk = group(scene, 0, 0, 0.2); add(desk, box(3, 0.14, 0.9), '#b07a50', 0, 0.84, 0); for (const s of [-1, 1]) add(desk, box(0.16, 0.8, 0.7), '#7a4a2c', s * 1.25, 0.4, 0);
    add(desk, box(0.7, 0.03, 0.5), '#ffffff', 0.1, 0.93, 0.05); const pen = add(desk, tube(0.03, 0.03, 0.42, 8), '#e84a5f', 0.3, 1.02, 0); pen.rotation.z = 0.9;

    // 사람들
    const shirts = ['#4fa3f0', '#ff9f6b', '#8fe08a', '#c9a0ff', '#ffd45e', '#ff7fae', '#5cc0d0', '#e0561f'], hats = [['#d9a53f', '#f0c45c', '#a3241c'], ['#2f5fb0', '#4f86e0', '#ffffff'], ['#3c8a24', '#55b53a', '#ffe14a'], ['#8a2f6b', '#b54a92', '#ffd0ec'], ['#3a3f50', '#565d74', '#ff9d3a']];
    const crowd = Array.from({ length: 13 }, (_, i) => {
      const f = K.makeFarmer(shirts[i % 8], shirts[i % 8], ...hats[i % 5]), row = i < 5 ? 0 : i < 9 ? 1 : 2, n = [5, 4, 4][row], j = i - [0, 5, 9][row];
      f.at = [(j - (n - 1) / 2) * 0.78 + (row % 2 ? 0.1 : 0), -0.95 - row * 0.85 - hash(i) * 0.25]; f.from = [f.at[0] * 2.2 + (hash(i + 40) - 0.5) * 2, -11 - hash(i + 50) * 7]; f.lag = hash(i + 60) * 0.5; f.root.scale.setScalar(0.94 + hash(i + 70) * 0.18); return f;
    });
    const papers = Array.from({ length: 16 }, () => { const m = new T.Mesh(new T.PlaneGeometry(0.26, 0.34), new T.MeshLambertMaterial({ color: '#ffffff', side: T.DoubleSide })); scene.add(m); return m; });

    // 주인공과 도끼
    const hero = K.makeFarmer(), axe = group(hero.chest); axe.scale.setScalar(1.3); hero.root.rotation.order = 'YXZ';
    add(axe, tube(0.035, 0.045, 1.3, 12), '#b57a45', 0, 0.55, 0); add(axe, box(0.2, 0.3, 0.13), '#5d6880', 0.02, 1.08, 0);
    const edge = new T.Shape(); edge.moveTo(0, -0.14); edge.quadraticCurveTo(0.24, -0.16, 0.4, -0.34); edge.quadraticCurveTo(0.54, 0, 0.4, 0.34); edge.quadraticCurveTo(0.24, 0.16, 0, 0.14);
    add(axe, new T.ExtrudeGeometry(edge, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 }), '#dfe8f2', 0.08, 1.08, -0.025);
    const HOLDS = { rest: [V(0.3, 0.32, 0.34), V(0.62, 0.8, -0.2)], up: [V(0.22, 0.98, 0.34), V(0.12, 1, -0.5)], hit: [V(0.04, 0.42, 0.42), V(-0.12, 0.12, 1)] }, y = V(), bx = V(), bz = V(), at = V(), m4 = new T.Matrix4(), ref = V(-0.4, -0.85, 0.2), DOWN = V(0, -1, 0);
    const reach = (arm, x, yy, z) => { at.set(x, yy, z).sub(arm.position); arm.scale.set(1, at.length() / arm.len, 1); arm.quaternion.setFromUnitVectors(DOWN, at.normalize()); };
    const grip = (a, b, k) => {
      const p = V().lerpVectors(HOLDS[a][0], HOLDS[b][0], k); y.lerpVectors(HOLDS[a][1], HOLDS[b][1], k).normalize(); bx.copy(ref).addScaledVector(y, -ref.dot(y)).normalize(); bz.crossVectors(bx, y);
      axe.position.copy(p); axe.quaternion.setFromRotationMatrix(m4.makeBasis(bx, y, bz)); reach(hero.arms[1], p.x, p.y, p.z); return p;
    };

    // 큰 나무. 밑동은 남고 위는 넘어간다
    const TX = X + 1.95, CUT = 1.05, stump = group(scene, TX, 0, 0), top = group(scene, TX - 0.55, CUT, 0);
    add(stump, spin([[1.5, 0], [1.15, 0.14], [0.96, 0.45], [0.9, CUT]], 30), '#5a2f1a'); add(stump, tube(0.9, 0.9, 0.04, 30), '#f0c48a', 0, CUT, 0); for (const r of [0.62, 0.34]) { const h = new T.Mesh(new T.TorusGeometry(r, 0.02, 6, 30), matte('#b57a45')); h.rotation.x = Math.PI / 2; h.position.y = CUT + 0.03; stump.add(h); }
    add(top, tube(0.72, 0.9, 4, 30), '#63351d', 0.55, 2, 0); [[0.55, 5.2, 2.1], [2, 4.5, 1.5], [-0.9, 4.5, 1.5], [0.55, 4.6, 1.9, 1.2], [1.4, 6.5, 1.5], [-0.3, 6.6, 1.4], [0.55, 7.5, 1.1]].forEach(([a, b, c, d = 0], i) => add(top, ball(c, 26), i % 2 ? leaf2 : leaf, a, b, d));

    // 조각, 잎, 먼지, 번쩍임
    const mk = (n, geo, mat) => Array.from({ length: n }, (_, i) => { const m = new T.Mesh(geo, typeof mat === 'function' ? mat(i) : mat); m.visible = false; scene.add(m); return m; });
    const leafMat = new T.MeshLambertMaterial({ color: '#34d67c', side: T.DoubleSide });
    const chips = mk(34, box(0.22, 0.07, 0.11), (i) => matte(['#f0c48a', '#c98a4a', '#8a4a28'][i % 3])), leaves = mk(46, new T.CircleGeometry(0.13, 6), () => leafMat), dust = mk(20, ball(0.34, 12), () => new T.MeshLambertMaterial({ color: '#e8dcc0', transparent: true, depthWrite: false }));
    const halo = (c) => { const m = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); scene.add(m); return m; }, dawn = halo('#ffd890'), glint = halo('#ffffff'), blast = halo('#fff0c0');
    const slash = new T.Mesh(new T.RingGeometry(1.1, 1.95, 40, 1, 0, 1.25), bright('#ffffff', { transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); scene.add(slash);

    const run = (f, t, k, speed = 13) => { f.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * speed + i * Math.PI) * 0.95 * k; }); f.hip.position.y = 0.42 + Math.abs(Math.sin(t * speed)) * 0.09 * k; };
    const SHOTS = [ // [끝나는 시각, (k, t) => [카메라, 보는 곳]]
      [2.7, (k) => [[lerp(1.6, 0.6, k), lerp(3.1, 2.2, k), 4.4], [0, lerp(1.5, 1.1, k), -5]]],
      [CHEER, (k) => [[lerp(-1.1, 0.9, k), 1.75, 2.7], [0, 1.15, -1.6]]],
      [WALK, (k) => [[0, lerp(1.9, 2.7, k), lerp(2.9, 4.2, k)], [0, 1.25, -1.8]]],
      [RAISE, (k) => [[X - 0.1 + lerp(0.5, -0.5, k), 0.4, 2.9], [X - 0.3, 1.3, -4]]],
      [HIT - 0.55, (k) => [[X - 0.5 + k * 0.3, 0.75, lerp(4.3, 3.5, k)], [X + 0.25, 1.6, 0]]],
      [HIT + 0.1, () => [[X + 0.75, 1, 3.1], [X + 0.5, 1.4, 0]]],
      [99, (k, t) => { const z = ease(seg(t, HIT + 0.1, TURN + 0.7)); return [[X + 0.3 - 0.2 * z, lerp(1.1, 0.6, z), lerp(5.2, 3.1, z) - 0.25 * seg(t, TURN, 14)], [X + lerp(0.9, 0.3, z), lerp(2.2, 1.55, z), 0]]; }],
    ];
    function pose(t) {
      K.time.value = t;
      const si = SHOTS.findIndex((s) => t < s[0]), from = si ? SHOTS[si - 1][0] : 0, [eye, look] = SHOTS[si][1](seg(t, from, SHOTS[si][0]), t), field = t >= WALK, age = t - HIT;
      // 사람들: 달려온다 → 책상 앞에서 밀친다 → 뛰며 환호한다
      crowd.forEach((f, i) => {
        f.root.visible = !field || (i > 4 && t < RAISE); if (!f.root.visible) return;
        if (field) { const s = i % 2 ? 1 : -1; f.root.position.set(X - 0.3 + s * (1.9 + (i % 3) * 0.55), 0, -2.5 - (i - 5) * 0.55); f.root.rotation.set(0, -s * 0.6, 0); run(f, t, 0); f.chest.rotation.set(0, 0, 0); f.hip.position.y = 0.42 + Math.abs(Math.sin(t * 7 + i)) * 0.12; f.arms.forEach((a, j) => a.rotation.set(-2.9 + Math.sin(t * 11 + i + j) * 0.3, 0, j ? 0.3 : -0.3)); return; }
        const k = seg(t, f.lag * 0.7, 2.1 + f.lag), go = k ** 0.9, jam = seg(t, 2.1, 2.5) * (1 - seg(t, CHEER, CHEER + 0.3)), joy = seg(t, CHEER + 0.15 + f.lag * 0.4, CHEER + 0.4 + f.lag * 0.4);
        const push = Math.sin(t * 7.5 + i * 2.1) * 0.13 * jam;
        f.root.position.set(lerp(f.from[0], f.at[0], go) + push, joy * Math.abs(Math.sin(t * 8 + i)) * 0.35, lerp(f.from[1], f.at[1], go) + Math.cos(t * 6 + i) * 0.07 * jam); f.root.rotation.set(0, push * 2, 0);
        run(f, t + f.lag, k < 1 ? 1 : 0.25 * jam); f.chest.rotation.set(k < 1 ? 0.25 : 0.1 * jam, 0, Math.sin(t * 7.5 + i * 2.1) * 0.16 * jam);
        const wave = k < 1 ? 0.5 : 1; f.arms.forEach((a, j) => { const up = joy || (i + j) % 2 === 0; a.rotation.set(up ? -2.75 * Math.max(wave, 0.85) + Math.sin(t * 14 + i * 1.7 + j) * 0.3 : k < 1 ? Math.sin(t * 13 + j * 3) * 1 : -1.3 + Math.sin(t * 9 + i) * 0.4, 0, (j ? 1 : -1) * 0.18); });
        f.mouth.scale.set(1, 0.5 + 0.9 * Math.abs(Math.sin(t * 9 + i)), 0.4);
      });
      papers.forEach((m, i) => { const q = t - 2.3 - hash(i + 3) * 3.2, l = q / 2.1; m.visible = !field && l > 0 && l < 1; m.position.set((hash(i) - 0.5) * 3.4 + Math.sin(q * 3 + i) * 0.3, 0.95 + 3.2 * l * (1.25 - l), -0.5 - hash(i + 8) * 1.8); m.rotation.set(q * 3 + i, q * 2, i); });
      // 농부
      hero.root.visible = field; axe.visible = true;
      const walk = seg(t, WALK, RAISE), face = ease(seg(t, TURN, TURN + 0.45)), side = t >= RAISE ? 1 - face * 0.92 : 0, up = ease(seg(t, RAISE + 0.25, RAISE + 0.95)), swing = seg(t, HIT - 0.13, HIT), rest = ease(seg(t, TURN + 0.05, TURN + 0.5));
      hero.root.position.set(t < RAISE ? X - 0.3 : X, 0, t < RAISE ? lerp(-3.6, -0.2, walk) : 0); hero.root.rotation.y = side * Math.PI / 2;
      run(hero, t, t < RAISE ? 0.62 : 0, 5.6); hero.chest.rotation.set(0, 0, 0); hero.head.rotation.set(0, 0, 0);
      if (t >= RAISE) hero.legs.forEach((l, i) => { l.rotation.x = (i ? 0.34 : -0.38) * (1 - face); });
      let p;
      if (t < RAISE + 0.2) p = grip('rest', 'rest', 0); else if (t < HIT - 0.13) { p = grip('rest', 'up', up); hero.chest.rotation.set(-0.16 * up, -0.35 * up, 0); } else if (t < TURN) { p = grip('up', 'hit', swing ** 2); hero.chest.rotation.set(lerp(-0.16, 0.3, swing), lerp(-0.35, 0.15, swing), 0); } else { p = grip('hit', 'rest', rest); hero.chest.rotation.set(0.3 * (1 - rest), 0, 0); }
      if (t >= RAISE + 0.25 && t < TURN + 0.2) reach(hero.arms[0], p.x + y.x * 0.18, p.y + y.y * 0.18, p.z + y.z * 0.18); else { hero.arms[0].scale.set(1, 1, 1); hero.arms[0].rotation.set(t < RAISE ? Math.sin(t * 5.6) * 0.5 : -0.1, 0, t > TURN ? -0.75 * rest : -0.1); if (t > TURN) hero.arms[0].rotation.x = -0.2; }
      hero.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 0.38 : -0.38); }); hero.mouth.scale.set(t > TURN ? 1.15 : 0.9, 0.16, 0.4); if (t > TURN + 0.3) hero.head.rotation.set(-0.04, 0.12, 0.07);
      // 나무
      const fall = Math.max(0, age - 0.2), ang = Math.min(1.5, 0.55 * fall * fall + 0.1 * fall), land = 1.56; top.rotation.z = -ang; top.position.x = TX - 0.55 + ang * 0.7; top.position.y = CUT + (age > 0 && age < 0.25 ? Math.sin(age * 60) * 0.015 : 0);
      const boom = age - 0.2 - land;
      chips.forEach((m, i) => { const sp = 2 + hash(i) * 4, a = 1.9 + hash(i + 5) * 2.4, h = CUT + (2 + hash(i + 2) * 4) * age - 7 * age * age; m.visible = age > 0 && age < 1.3 && h > 0; if (!m.visible) return; m.position.set(TX - 0.9 + Math.cos(a) * sp * age, h, 0.5 + (hash(i + 7) * 2.6) * age); m.rotation.set(age * 11 + i, age * 8, i); });
      leaves.forEach((m, i) => { const q = age - hash(i + 4) * 1.6, h = 5.6 + hash(i) * 2 - 1.5 * q; m.visible = q > 0 && h > 0; if (!m.visible) return; m.position.set(TX - 2.8 + hash(i + 6) * 5 + Math.sin(q * 3 + i) * 0.4, h, 0.2 + hash(i + 8) * 2.4); m.rotation.set(q * 3 + i, q * 2.2, 0); });
      dust.forEach((m, i) => { const q = i < 7 ? age : boom, l = q / 1.1; m.visible = l > 0 && l < 1; if (!m.visible) return; const a = hash(i) * 6.28; m.position.set((i < 7 ? TX - 0.9 : TX + 2.5 + hash(i + 2) * 3) + Math.cos(a) * 1.8 * l, (i < 7 ? CUT : 0.3) + l * 0.9, 0.6 + Math.sin(a) * 1.3 * l); m.scale.setScalar(0.4 + 1.2 * l); m.material.opacity = 0.4 * (1 - l); });
      dawn.visible = field; dawn.position.set(X - 0.3, 3.4, -24); dawn.scale.setScalar(t < RAISE ? 34 : 26); dawn.material.opacity = t < RAISE ? 0.95 : 0.55;
      const gl = seg(t, HIT - 0.62, HIT - 0.45) * (1 - seg(t, HIT - 0.35, HIT - 0.15)); glint.visible = gl > 0; if (glint.visible) { hero.root.updateMatrixWorld(true); glint.position.copy(axe.localToWorld(V(0.4, 1.15, 0))); glint.scale.setScalar(1.7 * gl); }
      blast.visible = age > 0 && age < 0.35; blast.position.set(TX - 0.9, CUT + 0.1, 0.7); blast.scale.setScalar(2 + Math.max(0, age) * 12); blast.material.opacity = 1 - seg(age, 0, 0.35);
      const sl = seg(t, HIT - 0.12, HIT + 0.02); slash.visible = sl > 0 && age < 0.3; slash.position.set(X + 0.3, 1.05, 0.35); slash.rotation.z = lerp(2.3, 0.25, sl); slash.material.opacity = 0.6 * (1 - seg(age, 0, 0.3));
      // 화면과 빛
      const jolt = (age > 0 ? Math.exp(-age * 7) * 0.16 : 0) + (boom > 0 ? Math.exp(-boom * 6) * 0.1 : 0) + (si === 1 ? 0.012 : 0), narrow = Math.max(0, 1 / camera.aspect - 1);
      camera.position.set(eye[0] + Math.sin(t * 71) * jolt, eye[1] + Math.cos(t * 83) * jolt, eye[2] + narrow * [1.4, 1, 1.4, 0.7, 1.6, 0.8, 2.2][si]); camera.lookAt(...look); camera.rotateZ(Math.sin(t * 53) * jolt * 0.2 + (si === 1 ? Math.sin(t * 3) * 0.03 : 0));
      K.royal.value = field ? 0.5 : 0; scene.fog.color.set(field ? '#f2b98a' : '#cfeee0'); hemi.color.set(field ? '#ffe6d2' : '#ffffff'); hemi.intensity = field ? 0.62 : 0.74; sun.color.set(field ? '#ffc27a' : '#fff3d6'); sun.target.position.set(look[0], 0, -1); sun.position.set(look[0] - 5, 11, 7);
    }
    const head = { left: crowd[1].head, right: crowd[3].head, back: crowd[6].head, host: crowd[2].head, hero: hero.head }, w = V();
    return {
      pose, draw: () => K.gl.render(scene, camera), ratio: (r) => K.gl.setPixelRatio(r), size: K.size, free: K.free,
      where(who) { head[who].getWorldPosition(w); w.y += 1.05; w.project(camera); return [(w.x + 1) / 2, (1 - w.y) / 2]; },
    };
  }
  return { race, show, film };
})();
