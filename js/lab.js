// 연구소: 미친 박사, 외계인, 케이지에 갇힌 다섯 마리, 방. 컷신(cutscene.js)과 보스전(boss.js)이 같이 쓴다.
// 모형을 만드는 함수의 첫 인자 K는 Cutscene의 makeKit이 돌려주는 도구 묶음이다
globalThis.Lab = (() => {
  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  // 미친 박사
  function doctor(K) {
    const { add, spin, box, ball, pill, still, bright, T } = K, doc = K.person('#ffffff', '#c8d3e8', 0.36);
    {
      const { chest, head } = doc; add(chest, spin([[0.4, -0.2], [0.42, -0.2], [0.33, 0.1], [0.28, 0.34]], 26), '#f4f8ff', 0, 0, 0, 0.014); add(chest, box(0.09, 0.3, 0.04), '#d9304a', 0, 0.36, 0.25, 0.008); for (const y of [0.05, 0.2]) add(chest, ball(0.025, 8), '#3b4256', 0.12, y, 0.31);
      for (const k of [-1, 1]) { add(head, new T.TorusGeometry(0.125, 0.035, 10, 26), '#4a3a2c', k * 0.14, 0.36, 0.33, 0.008); const lens2 = still(add(head, ball(0.118, 18), bright('#8dff5a'), k * 0.14, 0.36, 0.335)); lens2.scale.z = 0.35; add(head, ball(0.035, 10), '#17121f', k * 0.14 + 0.02 * k, 0.34 + 0.03 * k, 0.36); for (let i = 0; i < 4; i++) { const h = add(head, new T.ConeGeometry(0.11, 0.42, 10), '#f6f8ff', k * (0.33 + (i % 2) * 0.05), 0.26 + i * 0.13, -0.05 - (i % 2) * 0.06, 0.014); h.rotation.z = -k * (1.75 - i * 0.38); } const b = add(head, pill(0.03, 0.15), '#f6f8ff', k * 0.15, 0.53, 0.32, 0.01); b.rotation.z = Math.PI / 2 + k * 0.5; }
      doc.grin = add(head, ball(0.12, 16), '#5a1020', 0, 0.13, 0.28); doc.grin.scale.set(1.25, 0.55, 0.5); const teeth = add(head, box(0.2, 0.035, 0.03), '#ffffff', 0, 0.155, 0.335); teeth.castShadow = false;
    }
    return doc;
  }

  // 짧은 마디를 이어 만든 꼬리나 다리. curl(i, 전체)로 마디마다 꺾는다
  function chain(K, parent, n, q0, q1, len, mat, line = 0.018) {
    const links = []; let at = parent;
    for (let i = 0; i < n; i++) { const q = K.lerp(q0, q1, i / (n - 1)), g = K.group(at, 0, i ? len : 0, 0); K.add(g, K.pill(q, len * 0.9), mat, 0, len / 2, 0, line); links.push(g); at = g; }
    return links;
  }
  // 눈: 평소 눈동자와, 색소를 마신 뒤 빛나는 눈
  function glowEyes(K, head, spots, q, color) {
    const hot = spots.map(([x, y, z]) => { const g = K.group(head, x, y, z), e = K.still(K.add(g, K.ball(q, 14), K.bright(color))); e.scale.z = 0.5; K.still(K.add(g, K.ball(q * 0.4, 8), K.bright('#ffffff'), 0, 0, q * 0.45)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.haloTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(q * 6.5); s.material.opacity = 0.75; s.position.z = q; g.add(s); g.visible = false; return g; });
    return (on) => hot.forEach((g) => { g.visible = on; });
  }
  const aura = (K, parent, color, y, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.haloTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); s.position.set(0, y, -0.4); s.scale.setScalar(size); parent.add(s); return s; };

  /* 원숭이: 어깨-팔꿈치-주먹이 따로 꺾인다. mutate(k)로 등과 어깨에 색소 수정이 돋는다 */
  function monkey(K, color) {
    const { scene, group, round, add, ball, pill, bright, still, T, lerp } = K, fur = round('#8a4f2c', '#4a2412'), tan = round('#ffd9a3', '#d99a5c'), dark = '#4a2412';
    const root = group(scene), hip = group(root, 0, 0.5, 0), chest = group(hip);
    add(chest, ball(0.36, 26), fur, 0, 0.1, 0, 0.022).scale.set(1, 0.95, 0.88); add(chest, ball(0.42, 28), fur, 0, 0.42, 0, 0.022).scale.set(1.06, 0.95, 0.86); add(chest, ball(0.33, 24), tan, 0, 0.26, 0.13).scale.set(0.88, 1.15, 0.8);
    const head = group(chest, 0, 0.82, 0.06); add(head, ball(0.37, 30), fur, 0, 0.16, 0, 0.022); for (const k of [-1, 1]) { add(head, ball(0.2, 20), tan, k * 0.125, 0.22, 0.24).scale.set(1, 1.1, 0.6); const e = add(head, ball(0.17, 20), fur, k * 0.4, 0.2, -0.02, 0.018); e.scale.z = 0.5; add(head, ball(0.11, 16), tan, k * 0.41, 0.2, 0.055).scale.z = 0.4; }
    add(head, ball(0.235, 24), tan, 0, 0.03, 0.25, 0.012).scale.set(1.15, 0.78, 0.75); for (const k of [-1, 1]) add(head, ball(0.022, 8), dark, k * 0.045, 0.1, 0.43);
    const maw = group(head, 0, 0, 0.4); const hole = add(maw, ball(0.12, 18), '#4a0d16', 0, 0, 0); hole.scale.set(1.35, 1, 0.45); hole.castShadow = false; for (const k of [-1, 1]) { still(add(maw, new T.ConeGeometry(0.026, 0.09, 8), '#fff8e6', k * 0.085, 0.06, 0.045)).rotation.x = Math.PI; still(add(maw, new T.ConeGeometry(0.02, 0.06, 8), '#fff8e6', k * 0.06, -0.07, 0.045)); }
    const eyes = [-1, 1].map((k) => K.blackGloss(head, 0.055, k * 0.125, 0.24, 0.36)), lids = [-1, 1].map((k) => { const m = add(head, pill(0.012, 0.1), dark, k * 0.125, 0.23, 0.375); m.rotation.z = Math.PI / 2; return m; }), brows = [-1, 1].map((k) => { const b = add(head, pill(0.024, 0.13), dark, k * 0.125, 0.35, 0.34, 0.006); b.rotation.z = Math.PI / 2; return b; });
    for (let i = 0; i < 5; i++) { const h = add(head, new T.ConeGeometry(0.07, 0.24, 8), fur, (i - 2) * 0.07, 0.54 - Math.abs(i - 2) * 0.03, -0.03, 0.014); h.rotation.z = -(i - 2) * 0.28; h.rotation.x = -0.25; }
    const arms = [-1, 1].map((k) => { const a = group(chest, k * 0.4, 0.58, 0); add(a, ball(0.15, 16), fur, 0, 0, 0, 0.018); add(a, pill(0.1, 0.26), fur, 0, -0.2, 0, 0.018); a.elbow = group(a, 0, -0.4, 0); add(a.elbow, pill(0.11, 0.26), fur, 0, -0.18, 0, 0.018); a.fist = add(a.elbow, ball(0.18, 20), tan, 0, -0.44, 0.02, 0.018); for (let j = 0; j < 3; j++) add(a.elbow, ball(0.06, 10), tan, (j - 1) * 0.09, -0.55, 0.1, 0.01); return a; });
    const legs = [-1, 1].map((k) => { const l = group(hip, k * 0.2, 0, 0); add(l, pill(0.12, 0.2), fur, 0, -0.16, 0, 0.018); add(l, ball(0.14, 16), tan, 0, -0.39, 0.08, 0.016).scale.set(0.95, 0.6, 1.5); return l; });
    const tailRoot = group(hip, 0, 0.02, -0.3); tailRoot.rotation.x = -1.9; const tail = chain(K, tailRoot, 7, 0.06, 0.035, 0.17, fur, 0.014);
    const glass = K.matte(color, { emissive: color, emissiveIntensity: 0.55, flatShading: true }), horns = [[-0.36, 0.72, -0.12, 0.9, 0.5], [0.36, 0.72, -0.12, 0.9, -0.5], [-0.17, 0.82, -0.3, 1.15, 0.2], [0.17, 0.82, -0.3, 1.15, -0.2], [0, 0.58, -0.4, 1.2, 0], [-0.2, 0.36, -0.34, 0.8, 0.2], [0.2, 0.36, -0.34, 0.8, -0.2]].map(([x, y, z, q, tilt]) => { const g = group(chest, x, y, z); g.rotation.set(-0.75, 0, tilt); g.q = q; add(g, new T.ConeGeometry(0.085, 0.42, 5), glass, 0, 0.16, 0, 0.014); return g; });
    const hot = glowEyes(K, head, [[-0.125, 0.24, 0.385], [0.125, 0.24, 0.385]], 0.07, color), glow = aura(K, root, color, 1, 3.4);
    const me = {
      root, hip, chest, head, maw, arms, legs, tail, brows, eyes, glow, height: 1.75,
      mutate(k, lit = true) { horns.forEach((g, i) => { const q = K.seg(k, i * 0.08, 0.45 + i * 0.08); g.visible = q > 0; g.scale.setScalar(Math.max(0.001, q ? K.back(K.ease(q)) * g.q : 0.001)); }); me.hot = lit && k > 0.05; hot(me.hot); eyes.forEach((e) => { e.visible = !me.hot && !me.asleep; }); },
      // 눈 감기(shut), 성난 눈썹(mad), 벌린 입(roar)
      face(shut, mad, roar) { me.asleep = shut; lids.forEach((m) => { m.visible = shut; }); eyes.forEach((e) => { e.visible = !shut && !me.hot; }); brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * 0.5 * mad; b.position.y = 0.35 - 0.03 * mad; }); maw.scale.set(1, 0.18 + roar * 1.05, 1); maw.position.y = 0.01 - roar * 0.05; },
      rest() { root.rotation.set(0, 0, 0); hip.rotation.set(0, 0, 0); hip.position.y = 0.5; chest.rotation.set(0, 0, 0); chest.scale.setScalar(1); head.rotation.set(0, 0, 0); arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.25); a.elbow.rotation.set(-0.35, 0, 0); a.scale.setScalar(1); }); legs.forEach((l) => l.rotation.set(0, 0, 0)); },
      wag(t, k = 1) { tail.forEach((g, i) => { g.rotation.set(0.42 + Math.sin(t * 2.6 - i * 0.5) * 0.1 * k, 0, Math.sin(t * 3.1 - i * 0.6) * 0.16 * k); }); },
      idle(t, wild) { me.rest(); me.wag(t, 1 + wild); hip.position.y = 0.5 + Math.abs(Math.sin(t * 6)) * 0.14 * wild; chest.scale.setScalar(1 + Math.sin(t * 3) * 0.012); me.face(false, wild, wild * (0.6 + 0.4 * Math.sin(t * 17))); arms.forEach((a, i) => { a.rotation.set(-2.3 * wild + Math.sin(t * 21 + i) * 0.25 * wild, 0, (i ? 1 : -1) * (0.25 + 0.3 * wild)); }); },
      mouth: group(head, 0, 0, 0.5),
    };
    me.rest(); me.face(false, 0, 0); me.mutate(0); return me;
  }

  function kraken(K, color) {
    const { scene, group, round, add, ball, T } = K, hide = round('#5a6fe0', '#232a78'), pale = round('#ffb0d0', '#c85a92');
    const root = group(scene), body = group(root, 0, 0.78, 0); add(body, K.spin(new THREE.SplineCurve([[0, 0], [0.42, 0.02], [0.5, 0.18], [0.46, 0.4], [0.56, 0.72], [0.5, 1.02], [0.26, 1.28], [0, 1.36]].map((q) => new THREE.Vector2(...q))).getPoints(30).map((q) => [Math.max(0, q.x), q.y]), 34), hide, 0, 0, 0, 0.024); for (const [x, y, q] of [[-0.24, 1.02, 0.09], [0.2, 1.1, 0.07], [0.3, 0.86, 0.08], [-0.33, 0.8, 0.06]]) add(body, ball(q, 12), '#8f9dff', x, y, 0.36).scale.z = 0.4;
    const eyes = [-1, 1].map((k) => { const g = group(body, k * 0.2, 0.36, 0.4); add(g, ball(0.15, 20), '#fff2b0', 0, 0, 0, 0.016).scale.z = 0.6; const p = add(g, ball(0.055, 12), '#17121f', 0, 0, 0.085); p.scale.set(0.6, 1.7, 0.5); return g; });
    const beak = group(body, 0, 0.1, 0.47); add(beak, ball(0.1, 14), '#4a0d16').scale.set(1.3, 0.9, 0.6);
    const legs = Array.from({ length: 8 }, (_, i) => { const a = i * 0.785 + 0.39, g = group(body, Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3); g.rotation.y = a; const tilt = group(g); tilt.rotation.x = 2; const links = chain(K, tilt, 6, 0.115, 0.04, 0.23, hide, 0.016); links.forEach((l, j) => { if (j < 5) for (const q of [0.3, 0.75]) add(l, ball(0.045 - j * 0.005, 8), pale, 0, 0.23 * q, -(0.1 - j * 0.012)).scale.z = 0.6; }); return links; });
    const hot = glowEyes(K, body, [[-0.2, 0.36, 0.5], [0.2, 0.36, 0.5]], 0.12, color), glow = aura(K, root, color, 1.1, 3.8);
    return { root, head: body, body, beak, legs, glow, eyes, shut(on) { eyes.forEach((e) => { e.scale.y = on ? 0.15 : 1; }); }, mouth: group(beak, 0, 0, 0.12), mutate(k) { hot(k > 0.05); },
      idle(t, wild) { const w = 1 + wild; body.position.y = 0.78 + Math.sin(t * 2.2) * 0.04 * w; body.rotation.z = Math.sin(t * 1.7 * w) * 0.05 * w; body.scale.set(1 - Math.sin(t * 2.2) * 0.02, 1 + Math.sin(t * 2.2) * 0.03, 1); beak.scale.y = 0.4 + wild * (0.9 + 0.5 * Math.sin(t * 15)); legs.forEach((l, i) => l.forEach((g, j) => { g.rotation.x = (j ? -0.3 : -0.2 - 0.75 * wild * (i % 2)) + Math.sin(t * 2.4 * (1 + wild * 1.6) + i * 1.1 - j * 0.65) * (0.16 + 0.15 * wild); g.rotation.z = Math.sin(t * 1.9 + i * 2 - j * 0.5) * 0.1 * w; })); } };
  }

  function dragon(K, color) {
    const { scene, group, round, add, ball, pill, T, tube } = K, hide = round('#e0563a', '#7a1c22'), pale = round('#ffe0a0', '#d9963c'), bone = '#fff3d6';
    const root = group(scene), body = group(root, 0, 0.72, 0); add(body, ball(0.5, 28), hide, 0, 0, 0, 0.024).scale.set(1, 1.08, 0.95); for (let i = 0; i < 4; i++) add(body, ball(0.34, 20), pale, 0, -0.26 + i * 0.16, 0.2 - Math.abs(i - 1.5) * 0.03).scale.set(0.95, 0.36, 0.95);
    const neck = group(body, 0, 0.36, 0.06); neck.rotation.x = 0.22; add(neck, tube(0.2, 0.3, 0.5, 18), hide, 0, 0.2, 0, 0.02); const head = group(neck, 0, 0.58, 0.05); head.rotation.x = -0.22; add(head, ball(0.34, 26), hide, 0, 0.06, 0, 0.022).scale.set(1, 0.92, 1); add(head, ball(0.25, 22), hide, 0, 0, 0.3, 0.02).scale.set(1.05, 0.62, 1.05); for (const k of [-1, 1]) { add(head, ball(0.035, 8), '#3a0d16', k * 0.1, 0.09, 0.52); const h = add(head, new T.ConeGeometry(0.085, 0.42, 12), bone, k * 0.19, 0.42, -0.14, 0.016); h.rotation.set(-0.55, 0, -k * 0.3); const f = add(head, new T.ConeGeometry(0.1, 0.3, 4), '#ffb02e', k * 0.36, 0.06, -0.14, 0.014); f.rotation.z = -k * 1.9; f.scale.z = 0.3; }
    const eyes = [-1, 1].map((k) => { const g = group(head, k * 0.16, 0.18, 0.27); add(g, ball(0.085, 16), '#fff6c9', 0, 0, 0, 0.012).scale.z = 0.6; add(g, ball(0.035, 10), '#17121f', 0, 0, 0.05).scale.set(0.55, 1.5, 0.5); return g; }); const jaw = group(head, 0, -0.1, 0.14); add(jaw, ball(0.22, 20), pale, 0, 0, 0.14, 0.016).scale.set(1, 0.38, 1.15); add(jaw, ball(0.17, 14), '#4a0d16', 0, 0.05, 0.15).scale.set(1, 0.3, 1.1); for (const k of [-1, 1]) for (const z of [0.16, 0.3]) add(jaw, new T.ConeGeometry(0.025, 0.09, 8), bone, k * 0.13, 0.11, z);
    for (let i = 0; i < 5; i++) { const s = add(i < 2 ? neck : body, new T.ConeGeometry(0.09, 0.24, 4), '#ffb02e', 0, i < 2 ? 0.42 - i * 0.26 : 0.3 - (i - 2) * 0.24, i < 2 ? -0.24 : -0.46 - (i === 3 ? 0.04 : 0), 0.012); s.rotation.x = -1.2; s.scale.x = 0.4; }
    const shape = new T.Shape(); shape.moveTo(0, 0); shape.lineTo(0.35, 0.62); shape.lineTo(1.05, 0.72); shape.quadraticCurveTo(0.9, 0.42, 1, 0.08); shape.quadraticCurveTo(0.76, 0.2, 0.66, -0.12); shape.quadraticCurveTo(0.44, 0.06, 0.28, -0.2); shape.lineTo(0, 0);
    const wingGeo = new T.ShapeGeometry(shape, 8), skin = K.matte('#ff9a4a', { side: T.DoubleSide, emissive: '#5a1c0c' }), wings = [-1, 1].map((k) => { const g = group(body, k * 0.3, 0.34, -0.3), w = add(g, wingGeo, skin); w.scale.x = k * 1.05; const b = add(g, pill(0.035, 0.66), hide, k * 0.18, 0.32, 0, 0.012); b.rotation.z = -k * 0.51; const c = add(g, pill(0.03, 0.62), hide, k * 0.72, 0.68, 0, 0.012); c.rotation.z = -k * 1.43; return g; });
    const arms = [-1, 1].map((k) => { const a = group(body, k * 0.42, 0.08, 0.22); add(a, pill(0.085, 0.2), hide, 0, -0.12, 0.06, 0.016).rotation.x = -0.6; for (let j = 0; j < 3; j++) add(a, new T.ConeGeometry(0.025, 0.1, 6), bone, (j - 1) * 0.05, -0.24, 0.2).rotation.x = 2.2; return a; }); for (const k of [-1, 1]) { add(body, ball(0.22, 18), hide, k * 0.34, -0.38, 0.05, 0.018); add(body, ball(0.17, 16), hide, k * 0.36, -0.6, 0.18, 0.016).scale.set(0.9, 0.5, 1.4); }
    const tr = group(body, 0, -0.3, -0.36); tr.rotation.set(-1.5, 0, 0); const tail = chain(K, tr, 6, 0.2, 0.06, 0.24, hide, 0.018); const spade = add(tail[5], new T.ConeGeometry(0.14, 0.3, 4), '#ffb02e', 0, 0.36, 0, 0.014); spade.scale.z = 0.4;
    const hot = glowEyes(K, head, [[-0.16, 0.18, 0.33], [0.16, 0.18, 0.33]], 0.08, color), glow = aura(K, root, color, 1.1, 3.8);
    return { root, head, body, neck, jaw, wings, arms, tail, glow, eyes, shut(on) { eyes.forEach((e) => { e.scale.y = on ? 0.15 : 1; }); },
      // 날갯짓. beat: -1~1, size: 날개 크기, k: 이 자세로 들어간 정도
      flap(beat, size, k) { wings.forEach((w, i) => { const q = i ? 1 : -1; w.rotation.set(0, K.lerp(w.rotation.y, q * (0.15 + 0.3 * beat), k), K.lerp(w.rotation.z, q * (0.55 * beat - 0.1), k)); w.scale.setScalar(K.lerp(0.85, size, k)); }); },
      mouth: group(head, 0, -0.02, 0.6), mutate(k) { hot(k > 0.05); },
      idle(t, wild) { body.position.y = 0.72 + Math.sin(t * 2.4) * 0.02 + Math.abs(Math.sin(t * 7)) * 0.1 * wild; neck.rotation.set(0.22 + Math.sin(t * 1.6) * 0.06 - 0.25 * wild, 0, Math.sin(t * 1.2) * 0.07); head.rotation.set(-0.22 - 0.2 * wild, Math.sin(t * 0.9) * 0.25 * (1 - wild), 0); jaw.rotation.x = 0.06 + wild * (0.5 + 0.12 * Math.sin(t * 19)); wings.forEach((w, i) => { w.rotation.set(0, (i ? 1 : -1) * (0.35 - 0.1 * wild) + 0, (i ? -1 : 1) * (0.5 - 0.5 * wild + Math.sin(t * (2 + 14 * wild)) * (0.07 + 0.3 * wild))); w.scale.setScalar(0.85); }); arms.forEach((a, i) => { a.rotation.x = -0.6 * wild + Math.sin(t * 9 + i * 2) * 0.3 * wild; }); tail.forEach((g, i) => { g.rotation.set(i ? 0.22 : 0, 0, Math.sin(t * 2.2 - i * 0.6) * 0.2); }); } };
  }

  function spider(K, color) {
    const { scene, group, round, add, ball, T, pill } = K, hide = round('#6b5490', '#241a3c'), root = group(scene), body = group(root, 0, 0.78, 0);
    add(body, ball(0.58, 30), hide, 0, 0.22, -0.52, 0.026).scale.set(1, 0.95, 1.08); for (const [x, y, q] of [[0, 0.72, 0.16], [-0.22, 0.58, 0.1], [0.22, 0.58, 0.1]]) add(body, ball(q, 14), '#ff4a7a', x, y, -0.42).scale.set(0.8, 0.5, 1); const head = group(body, 0, 0.02, 0.16); add(head, ball(0.36, 26), hide, 0, 0, 0, 0.024);
    const eyes = [[-0.12, 0.08, 0.3, 0.085], [0.12, 0.08, 0.3, 0.085], [-0.25, 0.16, 0.2, 0.055], [0.25, 0.16, 0.2, 0.055], [-0.08, 0.23, 0.24, 0.045], [0.08, 0.23, 0.24, 0.045]].map(([x, y, z, q]) => K.blackGloss(head, q, x, y, z)); eyes.forEach((e) => { e.material = K.matte('#b3203c', { emissive: '#3a0410' }); });
    const fangs = [-1, 1].map((k) => { const g = group(head, k * 0.1, -0.14, 0.28); add(g, ball(0.085, 12), hide, 0, 0, 0, 0.014); add(g, new T.ConeGeometry(0.04, 0.22, 10), '#fff3d6', 0, -0.14, 0.03, 0.01).rotation.x = Math.PI; return g; }); for (let i = 0; i < 7; i++) { const a = i * 0.9; add(body, new T.ConeGeometry(0.03, 0.18, 6), '#6b5590', Math.cos(a) * 0.5, 0.36 + Math.sin(a) * 0.42, -0.62).rotation.z = a - 1.57; }
    const legs = []; for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const g = group(body, k * 0.25, 0.02, 0.2 - i * 0.16); g.rotation.y = k * (-0.75 + i * 0.48); const up = group(g); up.rotation.z = -k * 0.85; add(up, pill(0.062, 0.52), hide, 0, 0.3, 0, 0.016); const knee = group(up, 0, 0.62, 0); knee.rotation.z = -k * 1.75; add(knee, ball(0.08, 10), '#ff4a7a', 0, 0, 0, 0.012); add(knee, new T.ConeGeometry(0.06, 1.12, 10), hide, 0, 0.56, 0, 0.016); legs.push([up, knee, k, i]); }
    const hot = glowEyes(K, head, [[-0.12, 0.08, 0.36], [0.12, 0.08, 0.36], [-0.25, 0.16, 0.25], [0.25, 0.16, 0.25]], 0.075, color), glow = aura(K, root, color, 1, 3.6);
    return { root, head, glow, eyes, mouth: group(head, 0, -0.14, 0.44), mutate(k) { hot(k > 0.05); },
      idle(t, wild) { body.position.y = 0.78 + Math.sin(t * 2.6) * 0.03 + 0.12 * wild * Math.abs(Math.sin(t * 8)); body.rotation.x = -0.22 * wild; fangs.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (0.1 + 0.2 * Math.abs(Math.sin(t * (3 + 9 * wild)))); }); legs.forEach(([up, knee, k, i]) => { const lift = Math.max(0, Math.sin(t * (2.2 + 9 * wild) + i * 1.9 + k)) * (0.08 + 0.35 * wild * (i === 0 ? 1.6 : 0.5)); up.rotation.z = -k * (0.85 - lift); knee.rotation.z = -k * (1.75 - lift * 0.6); }); } };
  }

  // 고릴라는 왕관 편의 그 고릴라. 케이지 안에서 쓰는 함수만 더한다
  function ape(K, color) {
    const g = gorilla(K, 0), glow = aura(K, g.root, color, 1, 3.8), hot = glowEyes(K, g.head, [[-0.15, 0.1, 0.38], [0.15, 0.1, 0.38]], 0.08, color);
    const patch = K.group(g.head, -0.16, 0.38, 0.27); for (const q of [-1, 1]) { const m = K.add(patch, K.box(0.07, 0.24, 0.03), '#ffe3c0', 0, 0, 0, 0.008); m.rotation.set(-0.5, 0, q * 0.785); } // 섬력일섬에 맞은 자리의 반창고
    return { root: g.root, body: g.body, head: g.head, maw: g.maw, arms: g.arms, legs: g.legs, glow, eyes: [],
      shut(on) { g.eyes.forEach((e) => { e.scale.y = on ? 0.15 : 1; }); },
      // 네 발로 버티고 선 자세. 여기서부터 움직임을 더한다
      rest() { g.root.rotation.set(0, 0, 0); g.body.position.y = 0.95; g.body.rotation.set(0.22, 0, 0); g.body.scale.setScalar(1); g.head.rotation.set(-0.15, 0, 0); g.maw.scale.set(1, 0.25, 0.8); g.arms.forEach((a, i) => { a.rotation.set(-0.45, 0, (i ? 1 : -1) * 0.14); a.scale.setScalar(1); }); g.legs.forEach((l) => l.rotation.set(0, 0, 0)); },
      // 가슴 치기. beat: -1~1로 두 주먹이 번갈아, k: 자세로 들어간 정도
      pound(beat, k) { g.body.position.y += Math.abs(beat) * 0.05 * k; g.body.rotation.x = K.lerp(g.body.rotation.x, -0.2, k); g.head.rotation.x = K.lerp(g.head.rotation.x, -0.35, k); g.arms.forEach((a, i) => { const q = i ? -1 : 1; a.rotation.set(K.lerp(a.rotation.x, -1.5 + 0.35 * (i ? beat : -beat), k), 0, K.lerp(a.rotation.z, q * 1.1, k)); a.scale.y = K.lerp(a.scale.y, 0.78, k); }); },
      mouth: K.group(g.jaw, 0, -0.05, 0.3), mutate(k) { hot(k > 0.05); },
      idle(t, wild) { const beat = Math.sin(t * 19); g.body.position.y = 0.95 + Math.sin(t * 2) * 0.015 + Math.abs(Math.sin(t * 9.5)) * 0.07 * wild; g.body.rotation.set(0.1 - 0.2 * wild, 0, beat * 0.04 * wild); g.head.rotation.set(0.12 - 0.35 * wild, 0, Math.sin(t * 5) * 0.06 * wild); g.maw.scale.set(1, 0.25 + 1.1 * wild, 0.8); g.arms.forEach((a, i) => { const q = i ? -1 : 1; a.rotation.set(K.lerp(-0.25, -1.5 + 0.3 * (i ? beat : -beat), wild), 0, q * K.lerp(-0.2, 1.15, wild)); a.scale.set(1, K.lerp(1, 0.78, wild), 1); }); } };
  }
  const MAKE = { monkey, kraken, dragon, spider, gorilla: ape };

  // 외계인: person과 같은 이름의 부위라서 사람 자세를 그대로 쓴다. drain(0~1)이면 색이 빠진다
  function alien(K) {
    const { scene, group, add, ball, pill, limb, T, lerp } = K, full = new T.Color('#66e04a'), gone = new T.Color('#c9cdc6'), coat = K.matte('#66e04a', { emissive: '#123a08' }), suit = K.round('#9a7bff', '#4a2fa8');
    const root = group(scene), hip = group(root, 0, 0.42, 0), legs = [-1, 1].map((k) => { const l = limb(hip, k * 0.11, 0.04, 0, 0.065, 0.28, suit, '#3a2a70', 0.095, 0.012); l.tip.scale.set(1, 0.7, 1.4); l.tip.position.z = 0.04; return l; }), chest = group(hip);
    add(chest, K.spin([[0, 0], [0.2, 0.02], [0.24, 0.16], [0.2, 0.42], [0.1, 0.55], [0, 0.56]], 26), suit, 0, 0, 0, 0.016); add(chest, ball(0.07, 14), K.bright('#7dfff0'), 0, 0.3, 0.19).scale.z = 0.5; const arms = [-1, 1].map((k) => limb(chest, k * 0.22, 0.44, 0, 0.05, 0.3, coat, coat, 0.085, 0.012));
    const head = group(chest, 0, 0.55, 0); add(head, K.spin([[0, 0], [0.13, 0.03], [0.26, 0.17], [0.42, 0.42], [0.44, 0.62], [0.34, 0.82], [0.16, 0.92], [0, 0.94]], 34), coat, 0, 0, 0, 0.02); const eyes = [-1, 1].map((k) => { const g = group(head, k * 0.17, 0.44, 0.35); const e = add(g, ball(0.13, 20), '#0b0814', 0, 0, 0, 0.01); e.scale.set(0.82, 1.3, 0.5); e.rotation.z = k * 0.42; K.still(add(g, ball(0.035, 8), K.bright('#ffffff'), 0.02, 0.07, 0.065)); K.still(add(g, ball(0.018, 8), K.bright('#ffffff'), -0.03, -0.04, 0.07)); return g; });
    const brows = [-1, 1].map((k) => { const b = add(head, pill(0.014, 0.1), '#2f7a1e', k * 0.16, 0.68, 0.36); b.rotation.z = Math.PI / 2 + k * 0.3; return b; }), mouth = add(head, ball(0.055, 14), '#3a0d2c', 0, 0.19, 0.265), feelers = [-1, 1].map((k) => { const g = group(head, k * 0.14, 0.86, 0); add(g, pill(0.018, 0.26), coat, 0, 0.14, 0, 0.008); const b = add(g, ball(0.06, 14), K.bright('#ffe14a'), 0, 0.32, 0, 0.01); g.bulb = b; g.rotation.z = -k * 0.35; return g; });
    const colors = ['#ffd62e', '#2ec8ff', '#ff4a3a', '#c04bff', '#5dff5a'];
    return { root, hip, chest, head, arms, legs, eyes, brows, mouth, feelers, drain(k) { coat.color.lerpColors(full, gone, k); coat.emissive.set('#123a08').multiplyScalar(1 - k); feelers.forEach((g) => { g.bulb.material.color.set(colors[0]).lerp(gone, k); }); },
      fuss(t, k) { feelers.forEach((g, i) => { g.rotation.set(Math.sin(t * 9 + i) * 0.14 * k, 0, (i ? -1 : 1) * 0.35 + Math.sin(t * 7 + i * 2) * 0.1 * k); }); } };
  }

  function ufo(K) {
    const { scene, group, add, ball, T, bright } = K, root = group(scene), hull = group(root); add(hull, K.spin([[0, -0.34], [0.7, -0.32], [1.5, -0.1], [1.95, 0.06], [1.5, 0.22], [0.75, 0.38], [0, 0.4]], 44), K.round('#dfe6f5', '#6a74a8'), 0, 0, 0, 0.03); add(hull, new T.TorusGeometry(1.5, 0.08, 10, 44), '#8f6bff', 0, 0.05, 0, 0.014).rotation.x = Math.PI / 2; const dome = add(hull, ball(0.72, 28), K.matte('#8fe8ff', { transparent: true, opacity: 0.55 }), 0, 0.34, 0); dome.scale.y = 0.85; add(hull, K.tube(0.5, 0.62, 0.14, 28), '#4a4f7a', 0, -0.38, 0, 0.02);
    const lamps = Array.from({ length: 10 }, (_, i) => { const a = i * 0.628; return K.still(add(hull, ball(0.1, 12), bright(i % 2 ? '#ffe14a' : '#5dffe0'), Math.cos(a) * 1.68, -0.06, Math.sin(a) * 1.68)); });
    const beam = new T.Mesh(new T.CylinderGeometry(0.5, 1.5, 1, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 1 }, uT: K.time }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float k, uT; void main(){ float r = .55 + .45 * sin(q.y * 42. + uT * 16.); gl_FragColor = vec4(vec3(.45, 1., .85) * (.18 + .2 * r) * k * (.35 + .65 * q.y), 1.); }' })); beam.frustumCulled = false; root.add(beam);
    return { root, hull, beam, light(k, len) { beam.visible = k > 0; beam.material.uniforms.k.value = k; beam.scale.set(1, len, 1); beam.position.y = -0.45 - len / 2; }, spin(t) { hull.rotation.y = t * 1.5; hull.rotation.z = Math.sin(t * 2.1) * 0.05; lamps.forEach((m, i) => m.scale.setScalar(0.7 + 0.5 * Math.max(0, Math.sin(t * 9 - i * 1.25)))); } };
  }

  // 색소병. fill(0~1)만큼 차오른다
  function vial(K, color) {
    const { scene, group, add, T, bright, still, spin } = K, root = group(scene), juice = still(add(root, spin([[0, 0], [0.1, 0.012], [0.115, 0.05], [0.115, 0.36], [0, 0.36]], 22), bright(color), 0, 0.02, 0)), glow = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); glow.position.y = 0.2; root.add(glow);
    add(root, spin([[0, 0], [0.125, 0.01], [0.14, 0.05], [0.14, 0.42], [0.085, 0.5], [0.085, 0.6], [0.11, 0.62]], 24), K.matte('#e6f8ff', { transparent: true, opacity: 0.35, side: T.DoubleSide })); const cork = add(root, K.tube(0.085, 0.075, 0.12, 16), '#a8743c', 0, 0.64, 0, 0.01);
    return { root, cork, fill(k) { juice.visible = k > 0.01; juice.scale.y = Math.max(0.01, k); glow.material.opacity = 0.75 * k; glow.scale.setScalar(0.5 + 0.55 * k); } };
  }

  /* ---------- 방: 가운데가 원점, 케이지 다섯 개는 뒷벽(-z) 앞에 나란히. 보는 쪽은 +z ---------- */
  const CAGE = { z: -4.6, gap: 3.1, w: 2.5, d: 2.2, h: 2.75 }, cageX = (i) => (i - 2) * CAGE.gap;
  function bars(K, parent, spots, h, mat) { const { T } = K, m = new T.InstancedMesh(K.tube(0.045, 0.045, h, 8), mat, spots.length), o = new T.Object3D(); spots.forEach(([x, z], i) => { o.position.set(x, h / 2, z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true; parent.add(m); return m; }
  function cage(K, parent, i, beast) {
    const { group, add, box, T, bright } = K, g = group(parent, cageX(i), 0, CAGE.z), { w, d, h } = CAGE, steel = K.matte('#8d98b8'), frame = K.round('#5a6488', '#2a3050');
    add(g, box(w + 0.16, 0.16, d + 0.16), frame, 0, 0.08, 0, 0.02); const roof = add(g, box(w + 0.16, 0.2, d + 0.16), frame, 0, h, 0, 0.02); for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, box(0.14, h, 0.14), frame, x * w / 2, h / 2, z * d / 2, 0.016);
    const side = []; for (const k of [-1, 1]) for (let j = 1; j < 6; j++) side.push([k * w / 2, -d / 2 + j * d / 6]); for (const k of [-1, 1]) side.push([k * (w / 2 - 0.2), d / 2]); bars(K, g, side, h, steel);
    const door = group(g, -w / 2 + 0.34, 0.16, d / 2), dw = w - 0.68; bars(K, door, [1, 2, 3, 4, 5].map((j) => [j * dw / 6, 0]), h - 0.26, steel); for (const y of [0.05, h / 2 - 0.1, h - 0.36]) add(door, box(dw, 0.1, 0.1), frame, dw / 2, y, 0, 0.014); for (const x of [0, dw]) add(door, box(0.1, h - 0.3, 0.1), frame, x, h / 2 - 0.16, 0, 0.014);
    const lock = group(door, dw - 0.02, h / 2 - 0.1, 0.13), bow = group(lock, 0, 0.13, 0); add(lock, box(0.3, 0.27, 0.12), '#ffc62e', 0, 0, 0, 0.014); add(lock, K.ball(0.035, 10), '#3a2a10', 0, 0.02, 0.06); add(lock, box(0.025, 0.08, 0.02), '#3a2a10', 0, -0.04, 0.062); add(bow, new T.TorusGeometry(0.09, 0.026, 8, 18, Math.PI), '#cfd9e0', 0, 0.02, 0, 0.01);
    const lamp = K.still(add(g, K.ball(0.09, 14), bright('#ff3a3a'), w / 2 - 0.2, h + 0.2, d / 2)), name = K.label(g, K.paint(320, 96, (c) => { c.fillStyle = '#1b2036'; c.fillRect(0, 0, 320, 96); c.strokeStyle = beast.color; c.lineWidth = 10; c.strokeRect(5, 5, 310, 86); K.words(c, beast.name, 160, 50, 54, beast.color); }), 1.3, 0.39, 0, h + 0.38, d / 2 + 0.02); name.rotation.y = 0;
    const stubs = group(g, -w / 2 + 0.34, 0.16, d / 2); stubs.visible = false; for (let j = 1; j < 6; j++) for (const up of [0, 1]) { const q = 0.22 + ((j * 7 + up * 5) % 4) * 0.13, s = group(stubs, j * dw / 6, up ? h - 0.28 : 0, 0); s.rotation.set((up ? -1 : 1) * (0.35 + (j % 3) * 0.22), 0, (j - 3) * 0.13 * (up ? 1 : -1)); add(s, K.tube(0.045, 0.045, q, 8), '#8d98b8', 0, (up ? -1 : 1) * q / 2, 0, 0.008); }
    return { g, roof, door, lock, bow, lamp, x: cageX(i), smash(on) { door.visible = !on; stubs.visible = on; if (on) lamp.material.color.set('#5dff7a'); }, set(open, locked) { door.rotation.y = -open * 1.75; bow.rotation.z = locked ? 0 : 0.75; bow.position.set(locked ? 0 : 0.02, locked ? 0.13 : 0.2, 0); lamp.material.color.set(locked ? '#ff3a3a' : '#5dff7a'); } };
  }
  function room(K, x0, { arena = false } = {}) {
    const { scene, group, add, box, tube, ball, spin, T, bright, still, paint, label, words, matte } = K, g = group(scene, x0, 0, 0), W = 9.4, BACK = -6.2, FRONT = arena ? 9 : 8, H = 5.6, deep = FRONT - BACK, mid = (FRONT + BACK) / 2;
    const tiles = (rx, ry) => paint(256, 256, (c) => { c.fillStyle = '#3f5a6e'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const f = c.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128); f.addColorStop(0, (i + j) % 2 ? '#56788c' : '#4c6c82'); f.addColorStop(1, (i + j) % 2 ? '#486a80' : '#3f5d74'); c.fillStyle = f; c.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(i * 128 + 3, j * 128 + 3, 122, 5); } }, rx, ry);
    const wallTex = (rx) => paint(256, 512, (c) => { const f = c.createLinearGradient(0, 0, 0, 512); f.addColorStop(0, '#24324a'); f.addColorStop(1, '#3c566c'); c.fillStyle = f; c.fillRect(0, 0, 256, 512); c.strokeStyle = '#1b2638'; c.lineWidth = 7; c.strokeRect(0, 0, 256, 330); c.strokeRect(0, 330, 256, 182); c.strokeStyle = 'rgba(160,220,255,.16)'; c.lineWidth = 3; c.strokeRect(9, 9, 238, 312); c.fillStyle = '#1b2638'; for (const [x, y] of [[24, 24], [232, 24], [24, 306], [232, 306]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } for (let i = -2; i < 10; i++) { c.fillStyle = i % 2 ? '#ffc62e' : '#22172b'; c.beginPath(); c.moveTo(i * 32, 512); c.lineTo(i * 32 + 32, 512); c.lineTo(i * 32 + 62, 482); c.lineTo(i * 32 + 30, 482); c.fill(); } }, rx, 1);
    const plane = (w, h, mat, x, y, z, rx, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; g.add(m); return m; };
    plane(W * 2, deep, matte('#ffffff', { map: tiles(7, deep / 2.7) }), 0, 0, mid, -Math.PI / 2, 0); plane(W * 2, H, matte('#ffffff', { map: wallTex(8) }), 0, H / 2, BACK, 0, 0); for (const k of [-1, 1]) plane(deep, H, matte('#ffffff', { map: wallTex(6) }), k * W, H / 2, mid, 0, -k * Math.PI / 2);
    for (const y of [3.9, 5.1]) { const s = still(add(g, box(W * 2, 0.07, 0.05), bright(y > 4 ? '#5dffe0' : '#3aa89c'), 0, y, BACK + 0.04)); s.receiveShadow = false; } for (const k of [-1, 1]) still(add(g, box(0.05, 0.07, deep), bright('#5dffe0'), k * (W - 0.04), 5.1, mid));
    // 파이프, 모니터, 테슬라 코일, 표본 선반
    for (const [y, q, c] of [[4.45, 0.13, '#8a5a3c'], [4.75, 0.09, '#5a8a4c']]) { add(g, tube(q, q, W * 2, 14), c, 0, y, BACK + 0.24, 0.018).rotation.z = Math.PI / 2; for (let i = -4; i < 5; i++) add(g, tube(q * 1.4, q * 1.4, 0.12, 14), '#6d7488', i * 2.1, y, BACK + 0.24, 0.014).rotation.z = Math.PI / 2; }
    const screens = [-1, 1].flatMap((k) => [0, 1].map((i) => { const tex = paint(256, 160, (c) => { c.fillStyle = '#06241f'; c.fillRect(0, 0, 256, 160); c.strokeStyle = 'rgba(93,255,224,.2)'; for (let x = 0; x < 256; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 160); c.stroke(); } c.strokeStyle = i ? '#ff6a8a' : '#5dffe0'; c.lineWidth = 5; c.beginPath(); for (let x = 0; x < 257; x += 4) { const y = 90 - (i ? Math.max(0, Math.sin(x / 10)) ** 9 * 62 : Math.sin(x / 13) * 30 * Math.sin(x / 60)); if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); words(c, i ? 'DNA 99%' : '색소 추출', 84, 24, 24, '#c8fff4'); }, 1, 1), s = group(g, k * (W - 0.2), 2.5, 0.2 + i * 2.6); s.rotation.y = -k * Math.PI / 2; add(s, box(1.9, 1.25, 0.16), '#2a3050', 0, 0, 0, 0.02); const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.06), bright('#ffffff', { map: tex })); m.position.z = 0.09; s.add(m); return tex; }));
    const coils = [-1, 1].map((k) => { const c = group(g, k * 8.1, 0, arena ? 7.6 : 5.6); add(c, tube(0.5, 0.62, 0.35, 24), '#3b4256', 0, 0.18, 0, 0.02); add(c, tube(0.15, 0.2, 2.1, 16), '#b06a3a', 0, 1.35, 0, 0.018); for (let i = 0; i < 9; i++) add(c, new T.TorusGeometry(0.22, 0.035, 8, 22), '#ffb066', 0, 0.55 + i * 0.2, 0).rotation.x = Math.PI / 2; add(c, ball(0.36, 24), K.round('#cfd9e0', '#6d7488'), 0, 2.65, 0, 0.022); return c; });
    for (const k of [-1, 1]) { const s = group(g, k * 8.7, 0, -2.3); for (const y of [0.9, 1.75, 2.6]) { add(s, box(0.8, 0.08, 2.3), '#6a4a34', 0, y, 0, 0.016); for (let i = 0; i < 4; i++) { const c = ['#5dff5a', '#ff6ab0', '#ffd62e', '#2ec8ff', '#c04bff'][(i + Math.round(y * 3)) % 5], j = group(s, 0, y + 0.04, -0.8 + i * 0.53); add(j, tube(0.16, 0.16, 0.4, 18), matte(c, { transparent: true, opacity: 0.6, emissive: c, emissiveIntensity: 0.4 }), 0, 0.2, 0); add(j, tube(0.17, 0.17, 0.08, 18), '#3b4256', 0, 0.43, 0, 0.01); add(j, ball(0.09, 12), '#fff3dc', 0, 0.2, 0); } } for (const z of [-1.1, 1.1]) add(s, box(0.8, 2.8, 0.08), '#553a28', 0, 1.4, z, 0.016); }
    const cages = DATA.boss.beasts.map((b, i) => cage(K, g, i, b)), coil = (i, out) => out.set(x0 + (i ? 8.1 : -8.1), 2.65, arena ? 7.6 : 5.6);
    return { g, x0, W, BACK, FRONT, H, cages, coil, coils, tick(t) { screens.forEach((x, i) => { x.offset.x = -(t * 0.12 + i * 0.3) % 1; }); } };
  }
  // 흉악한 고릴라
  function gorilla(K, i) {
    const { scene, group, round, add, ball, still, bright, pill, T } = K;
    const root = group(scene), body = group(root, 0, 0.95, 0), fur = round(['#3a3644', '#433a3a', '#2f3542'][i % 3], '#15121c'), furS = ['#3a3644', '#433a3a', '#2f3542'][i % 3], hide2 = round('#857c8c', '#514a5c');
    add(body, ball(0.62, 28), fur, 0, 0.1, 0, 0.03).scale.set(1.18, 1.08, 0.88); add(body, ball(0.5, 24), fur, 0, -0.36, -0.02, 0.026).scale.set(1.05, 0.8, 0.9); for (const k of [-1, 1]) add(body, ball(0.27, 20), hide2, k * 0.23, 0.2, 0.4).scale.set(1, 0.85, 0.55); add(body, ball(0.3, 18), hide2, 0, -0.2, 0.34).scale.set(1, 0.9, 0.5);
    const eyes = [], head = group(body, 0, 0.72, 0.26); add(head, ball(0.38, 26), fur, 0, 0.05, 0, 0.026); add(head, ball(0.24, 20), fur, 0, 0.35, -0.08, 0.022).scale.set(0.9, 1, 1.1); const jaw = group(head, 0, -0.1, 0.2); add(jaw, ball(0.27, 22), hide2, 0, 0, 0, 0.02).scale.set(1.1, 0.78, 0.85);
    const maw = add(jaw, ball(0.17, 18), '#3a0d16', 0, -0.05, 0.17); maw.castShadow = false; for (const k of [-1, 1]) { add(jaw, ball(0.03, 8), '#17121f', k * 0.07, 0.11, 0.2); add(jaw, new T.ConeGeometry(0.035, 0.13, 10), '#fff6df', k * 0.09, -0.02, 0.3, 0.008).rotation.x = Math.PI; add(jaw, new T.ConeGeometry(0.03, 0.1, 10), '#fff6df', k * 0.06, -0.13, 0.29, 0.008); }
    for (const k of [-1, 1]) { const e = still(add(head, ball(0.07, 14), bright('#ff2f1c'), k * 0.15, 0.1, 0.33)); e.scale.z = 0.5; eyes.push(e, still(add(head, ball(0.026, 8), bright('#fff3a0'), k * 0.15, 0.1, 0.37))); const b = add(head, pill(0.055, 0.2), furS, k * 0.15, 0.2, 0.33, 0.014); b.rotation.z = Math.PI / 2 + k * 0.45; add(head, ball(0.1, 14), hide2, k * 0.38, 0.06, 0, 0.014).scale.x = 0.5; }
    if (i % 2 === 0) { const scar = add(head, pill(0.014, 0.26), '#e0596a', 0.17, 0.12, 0.385); scar.rotation.z = 0.35; }
    const arms = [-1, 1].map((k) => { const a = group(body, k * 0.7, 0.38, 0.05); add(a, ball(0.27, 18), fur, 0, 0, 0, 0.024); add(a, pill(0.19, 0.62), fur, 0, -0.42, 0, 0.024); a.fist = add(a, ball(0.25, 18), hide2, 0, -0.92, 0.03, 0.02); return a; });
    const legs = [-1, 1].map((k) => { const l = group(body, k * 0.3, -0.5, 0); add(l, pill(0.19, 0.18), fur, 0, -0.14, 0, 0.022); add(l, ball(0.2, 16), hide2, 0, -0.34, 0.1, 0.018).scale.set(1, 0.55, 1.4); return l; });
    root.scale.setScalar(1.12); return { root, body, head, jaw, maw, arms, legs, eyes };
  }

  /* ---------- 컷신 4탄: 무덤의 손 → 외계인 → 구멍 → 연구소 → 색소 다섯 병 → 케이지 → 안 잠긴 자물쇠 ----------
     H: 암흑 나무 편(cutscene.js의 makeDark)이 넘겨주는 섬, 무덤의 손, 효과들 */
  function film(K, H) {
    const { scene, group, add, box, tube, ball, T, bright, still, seg, ease, lerp, back, hemi, sun, matte, round } = K, { ISLE, GRAVE, W, doc, zap, puff, dust, flare, aimAura, smoke, shade, lens, reach, act } = H;
    const LX = 1200, P = (x, y, z) => v(LX + x, y, z), at = (x, y, z) => [LX + x, y, z], isle = (x, y, z) => W(x, ISLE + y, z).toArray(), hash = (n) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); };
    const et = alien(K), ship = ufo(K), lab = room(K, LX), beasts = DATA.boss.beasts.map((b) => MAKE[b.id](K, b.color)); et.root.rotation.order = 'YXZ'; doc.mouth = doc.grin; doc.eyes = [];
    beasts.forEach((m, i) => { m.root.position.set(LX + cageX(i), 0.16, CAGE.z - 0.1); m.root.scale.setScalar([1.15, 1.05, 1.12, 1.1, 1.06][i]); });

    // 섬 바닥의 구멍: 금 → 무너짐
    const HOLE = [3.15, 3.4], hole = group(H.isle, HOLE[0], 0, HOLE[1]), pit = add(hole, new T.CircleGeometry(0.95, 30), bright('#05020a'), 0, 0.05, 0), glowPit = add(hole, new T.CircleGeometry(0.6, 30), bright('#1c5a4a', { transparent: true, opacity: 0.6 }), 0, 0.056, 0); for (const m of [pit, glowPit]) m.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 11; i++) { const a = i * 0.571, m = add(hole, new T.DodecahedronGeometry(0.15 + hash(i) * 0.09, 0), i % 2 ? '#5d4680' : '#35234f', Math.cos(a) * 0.98, 0.04, Math.sin(a) * 0.98, 0.014); m.rotation.set(i, i * 2, 0); }
    const stub = add(H.isle, new T.DodecahedronGeometry(0.17, 0), '#35234f', 2.62, 0.08, 3.4, 0.016), chunks = Array.from({ length: 14 }, (_, i) => { const m = add(scene, new T.DodecahedronGeometry(0.1 + hash(i) * 0.12, 0), i % 2 ? '#6b5a9c' : '#3d3166', 0, 0, 0, 0.014); return m; });
    // 떨어지는 굴: 안쪽에서 본 바위벽. 벽이 위로 지나가서 떨어지는 것처럼 보인다
    const shaft = group(scene, LX + 200, 0, 0), wall = new T.Mesh(new T.CylinderGeometry(3.3, 3.3, 60, 30, 1, true), matte('#2f2250', { side: T.BackSide })); wall.position.y = -26; shaft.add(wall);
    const rocks = Array.from({ length: 54 }, (_, i) => { const a = i * 2.4, g = group(shaft); g.a = a; g.h = i / 54; const m = add(g, new T.DodecahedronGeometry(0.5 + hash(i) * 0.6, 0), i % 3 ? round('#5b4f8c', '#2a1f4d') : round('#3d3166', '#170d2e'), 0, 0, 0, 0.03); m.scale.y = 0.7; if (i % 4 === 0) { const c = still(add(g, new T.OctahedronGeometry(0.2, 0), bright(i % 8 ? '#d05cff' : '#5dffe0'), -Math.cos(a) * 0.7, 0.3, -Math.sin(a) * 0.7)); c.scale.y = 2; } return g; }), floorGlow = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: '#5dffc0', blending: T.AdditiveBlending, depthWrite: false, fog: false })); shaft.add(floorGlow);

    // 천장(구멍이 뚫린다), 수술대, 추출기
    const BORE = [0.1, 1.2], roof = new T.Shape(); roof.moveTo(-9.4, -6.2); roof.lineTo(9.4, -6.2); roof.lineTo(9.4, 8); roof.lineTo(-9.4, 8); const gap = new T.Path(); for (let i = 0; i <= 14; i++) { const a = i * 0.449, q = 0.95 + hash(i % 14) * 0.35; gap[i ? 'lineTo' : 'moveTo'](BORE[0] + Math.cos(a) * q, BORE[1] + Math.sin(a) * q); } roof.holes.push(gap);
    const ceilMat = matte('#31445c', { side: T.DoubleSide }), ceiling = add(lab.g, new T.ShapeGeometry(roof), ceilMat, 0, lab.H, 0), patch = add(lab.g, new T.CircleGeometry(1.4, 20), ceilMat, BORE[0], lab.H + 0.01, BORE[1]); for (const m of [ceiling, patch]) { m.rotation.x = Math.PI / 2; m.castShadow = false; } for (const x of [-4.5, 4.5]) for (const z of [-2, 4]) still(add(lab.g, box(2, 0.1, 0.5), bright('#d8fff4'), x, lab.H - 0.06, z));
    const TZ = 1.2, bedTop = 0.92, table = group(lab.g, 0, 0, TZ); add(table, box(2.7, 0.14, 1.15), '#cfd9e0', 0, bedTop - 0.07, 0, 0.02); add(table, box(2.5, 0.08, 1), '#5db8a8', 0, bedTop + 0.02, 0, 0.012); for (const x of [-1.1, 1.1]) for (const z of [-0.42, 0.42]) add(table, tube(0.05, 0.06, 0.8, 12), '#8d98b8', x, 0.42, z, 0.014);
    const straps = [[0.35, 0.3], [-0.12, 0.3]].map(([x, q]) => { const m = add(table, new T.TorusGeometry(q, 0.045, 8, 22, Math.PI), '#a8743c', x, bedTop + 0.05, 0, 0.01); m.rotation.y = Math.PI / 2; return m; });
    const rackZ = 2.15, rack = group(lab.g, 0, 0, rackZ), vialX = (i) => (i - 2) * 0.42; add(rack, box(2.3, 0.1, 0.42), '#2a3050', 0, 0.78, 0, 0.016); add(rack, box(2.3, 0.06, 0.42), '#5a6488', 0, 1.06, 0, 0.012).visible = false; for (const x of [-1.05, 1.05]) add(rack, tube(0.05, 0.07, 0.76, 12), '#5a6488', x, 0.38, 0, 0.014);
    const vials = DATA.boss.beasts.map((b) => vial(K, b.color)), cap = group(lab.g, 0, 0, 0); add(cap, ball(0.3, 20), '#8d98b8', 0, 0, 0, 0.016).scale.set(0.75, 1, 1);
    const hoses = DATA.boss.beasts.map((b, i) => { const c = new T.CatmullRomCurve3([v(-1.2, 1.28, TZ), v(-1.25 + i * 0.1, 2.0 - i * 0.06, TZ + 0.3), v(vialX(i) - 0.1, 1.95, rackZ - 0.25), v(vialX(i), 1.48, rackZ)]); const m = add(lab.g, new T.TubeGeometry(c, 24, 0.032, 8), matte('#e6f8ff', { transparent: true, opacity: 0.4 })), drops = Array.from({ length: 6 }, () => still(add(lab.g, ball(0.045, 10), bright(b.color)))); return { m, c, drops }; });
    const lever = group(lab.g, 1.5, 0, 0.2), stick = group(lever, 0, 1.0, 0); add(lever, box(0.42, 1, 0.42), '#3b4256', 0, 0.5, 0, 0.018); add(stick, tube(0.035, 0.035, 0.5, 10), '#cfd9e0', 0, 0.25, 0, 0.01); add(stick, ball(0.09, 16), '#ff3a4a', 0, 0.52, 0, 0.012);
    const beamIn = new T.Mesh(new T.CylinderGeometry(0.9, 1.5, lab.H, 30, 1, true), bright('#a86bff', { transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); beamIn.position.set(BORE[0], lab.H / 2, BORE[1]); lab.g.add(beamIn);

    const TRIP = 9.25, BUMP = 9.85, CAVE = 10.35, SHAFT = 11, DOWN = 13, CRASH = 13.55, FACE = 14.9, PULL = 17.5, ROW = 21.6, FEED = 23.1, EACH = 1.5, LOCKS = 30.6, CLOSE = 34.7, WAKE = 36.4, CUT = 39.75;
    const lockAt = (i) => 30.95 + (4 - i) * 0.72, docX = (t) => (t < lockAt(1) ? lerp(7.6, cageX(1) + 1.25, seg(t, LOCKS, lockAt(1))) : lerp(cageX(1) + 1.25, -8.6, ease(seg(t, lockAt(1) + 0.35, CLOSE))));
    const SHOTS = [
      [2.3, (t, k) => [isle(lerp(0.75, 0.5, k), lerp(0.75, 0.65, k), lerp(5.9, 5.3, k)), isle(0, 0.72, GRAVE[1]), 0.003]],
      [5, (t, k) => [isle(lerp(0.9, 0.6, k), lerp(1.3, 1.6, k), lerp(10.3, 9.7, k)), isle(1, lerp(3.6, 2.2, ease(k)), 2), Math.max(0, 1 - Math.abs(t - 3.35) * 4) * 0.03]],
      [7.1, (t, k) => [isle(lerp(1.35, 1.15, k), 1.25, lerp(6.9, 6.4, k)), isle(0.95, 1, 3.3), 0.003]],
      [8.7, (t, k) => [isle(lerp(-1.3, -1.45, k), 1.05, lerp(4.1, 4.2, k)), isle(1.35, 1, 3.05), t > 7.4 ? 0.02 : 0]],
      [SHAFT, (t, k) => [isle(lerp(2.5, 3.2, k), lerp(1.15, 2.3, ease(k)), lerp(7.9, 7.3, k)), isle(lerp(2.5, 3.5, ease(seg(t, TRIP - 0.3, BUMP))), lerp(0.9, 0.35, k), 3.4), t > CAVE ? 0.05 : Math.max(0, 1 - Math.abs(t - BUMP) * 6) * 0.06]],
      [DOWN, () => [[LX + 200, 0, 0.01], [LX + 200, -10, 0.9], 0.05]],
      [FACE, (t, k) => [at(lerp(0.5, 0.3, k), 2.5, lerp(7.3, 6.6, k)), at(0.1, lerp(2.5, 1.3, ease(seg(t, DOWN, CRASH))), 0.8), t > CRASH ? 0.16 * Math.max(0, 1 - (t - CRASH) * 1.6) : 0.002]],
      [PULL, (t, k) => [at(lerp(1.5, 1.25, ease(k)), lerp(2.1, 1.95, k), lerp(2.7, 2.05, ease(k))), at(0.9, lerp(1.4, 1.5, k), 0), 0.003]],
      [ROW, (t, k) => [at(lerp(0.35, 0, k), lerp(2.75, 2.5, k), lerp(5.7, 5.1, k)), at(0, 1.2, 1.3), 0.012 + 0.014 * k]],
      [FEED, (t, k) => [at(lerp(-0.75, 0.75, ease(k)), 1.45, 4.3), at(lerp(-0.5, 0.5, ease(k)), 1.12, rackZ), 0.002]],
      [LOCKS, (t) => { const i = Math.min(4, Math.floor((t - FEED) / EACH)), u = (t - FEED) / EACH - i; return [at(cageX(i) + lerp(0.15, 0, u), lerp(1.6, 1.45, u), lerp(0.1, -0.5, ease(u))), at(cageX(i) + 0.15, 1.3, CAGE.z), u > 0.52 ? 0.07 * (1.5 - u) : 0.003]; }],
      [CLOSE, (t) => { const x = Math.max(-5.6, docX(t) - 0.5); return [at(x + 0.5, 1.6, 1.3), at(x, 1.35, -3.6), 0.012]; }],
      [WAKE, (t, k) => [at(cageX(0) + 1.5, 1.62, lerp(-1.75, -2.05, k)), at(cageX(0) + 0.72, 1.36, -3.35), 0.002]],
      [99, (t) => { const q = ease(seg(t, WAKE, CUT)); return [at(cageX(0) + lerp(0.5, 0.25, q), lerp(1.55, 1.4, q), lerp(-0.7, -1.35, q)), at(cageX(0), 1.4, CAGE.z), t > 37.1 ? 0.012 + 0.02 * q : 0.002]; }],
    ];
    const lie = (x, y, z) => { et.root.position.set(x, y, z); et.root.rotation.set(-Math.PI / 2, Math.PI / 2, 0); };
    const limbs = (t, k, q = 20) => { et.arms.forEach((a, i) => a.rotation.set(-1.4 * k + Math.sin(t * q + i * 2.1) * 0.9 * k, 0, (i ? 1 : -1) * (0.2 + 1.2 * k))); et.legs.forEach((l, i) => l.rotation.set(Math.sin(t * q * 0.9 + i * 3) * 0.8 * k - 0.5 * k, 0, (i ? 1 : -1) * 0.25 * k)); };
    const shock = (k, t) => { et.eyes.forEach((e) => e.scale.setScalar(1 + 0.25 * k)); et.mouth.scale.set(1 + 0.6 * k, 0.35 + 1.5 * k + (k ? 0.25 * Math.sin(t * 24) : 0), 0.5); et.brows.forEach((b, i) => { b.position.y = 0.68 + 0.07 * k; b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * lerp(0.3, -0.25, k); }); };
    const inLab = (t, dark) => { scene.fog.color.set('#122a33'); scene.fog.far = 46; hemi.color.set('#dffff6'); hemi.groundColor.set('#5a7f92'); hemi.intensity = lerp(0.86, 0.34, dark); sun.color.set('#fff6e0'); sun.intensity = lerp(0.6, 0.22, dark); lab.tick(t); };
    const docAt = (x, z, turn, t, run = 0) => { act(doc, LX + x, 0, z, turn, t, { run, speed: 13 }); doc.grin.scale.set(1.25, 0.55 + 0.35 * Math.abs(Math.sin(t * 12)), 0.5); };

    function pose(t) {
      const si = SHOTS.findIndex((q) => t < q[0]), [pos, look, jolt] = SHOTS[si][1](t, seg(t, si ? SHOTS[si - 1][0] : 0, SHOTS[si][0])), up = t < SHAFT, down = t >= DOWN, flick = Math.floor(t * 24);
      H.reset(t, pos, up); K.sky.visible = up; shaft.visible = !up && !down; lab.g.visible = down; beasts.forEach((m) => { m.root.visible = down; }); doc.root.visible = false; ship.root.visible = false; hole.visible = t > CAVE; chunks.forEach((m) => { m.visible = false; }); vials.forEach((m) => { m.root.visible = false; }); cap.visible = false; hoses.forEach((h) => { h.m.visible = false; h.drops.forEach((m) => { m.visible = false; }); });
      et.root.visible = t > 3.4 && t < FEED; et.root.scale.setScalar(1); et.hip.rotation.set(0, 0, 0); et.chest.rotation.set(0, 0, 0); et.head.rotation.set(0, 0, 0); et.drain(0); et.fuss(t, 1); shock(0, t);

      if (up) {
        // 1. 무덤의 손: 꿈틀거리다가 빛이 내려오자 올려다본다
        const notice = ease(seg(t, 1.45, 1.75)), wave2 = t > 5.3 ? 1 : 0, calmHand = t > 1.5 && t < 5.3 ? 0.25 : 1; H.hand(t, { stretch: 0.12 + 0.1 * notice, sway: calmHand, bend: lerp(0.35, -0.35, notice) * (wave2 ? 0 : 1), wave: wave2, grab: t < 1.4 ? 0.5 + 0.5 * Math.sin(t * 7) : 0.1 });
        const beamK = seg(t, 3.3, 3.5) * (1 - seg(t, 5.15, 5.5)), sweep = seg(t, 1.1, 1.7) * (1 - seg(t, 5.2, 5.8)); if (sweep) { aimAura(W(0.4, ISLE + 1.3, GRAVE[1] + 0.4), 5, 0.35 * sweep, '#5dffd0'); hemi.color.lerp(K.toneMint, 0.55 * sweep); }
        // 2. UFO가 내려오고 외계인이 빛을 타고 내린다
        if (t > 2 && t < 7) { const rise = ease(seg(t, 5.3, 6.6)), y = lerp(10, 4.6, back(ease(seg(t, 2.3, 3.3)))) + rise * 9; ship.root.visible = true; ship.root.position.set(W(1.6, 0, 0).x + rise * 5, ISLE + y + Math.sin(t * 3) * 0.06, 2.9 - rise * 3); ship.spin(t); ship.light(beamK, y - 0.45); if (beamK && t < 5.2) for (let i = 0; i < 10; i++) { const a = i * 0.628, q = (t * 1.3 + i * 0.17) % 0.6; puff(i, W(1.6, 0, 0).x + Math.cos(a) * (0.9 + q * 2), 2.9 + Math.sin(a) * (0.9 + q * 2), q, 0.8); dust[i].position.y += ISLE; } }
        const land = ease(seg(t, 3.5, 4.75)), back2 = seg(t, 7.5, TRIP), turn = t < 7.1 ? lerp(0.1, -0.2 + Math.sin((t - 5) * 2.6) * 0.45 * seg(t, 5.2, 5.5), seg(t, 5, 5.3)) : lerp(-0.2, -Math.PI / 2, ease(seg(t, 7.1, 7.35)));
        let x = lerp(1.6, 2.35, back2 ** 1.3), y = lerp(3.9, 0, land), z = lerp(2.9, 3.4, back2); const fear = seg(t, 7.3, 7.5);
        act(et, W(x, 0, 0).x, ISLE + y, z, turn, t, { run: back2 > 0 && back2 < 1 ? 0.7 : 0, speed: 17, talk: t > 5.3 && t < 6.9 ? 1 : 0 }); et.head.rotation.x = -0.1; if (land < 1) { et.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * (0.9 + Math.sin(t * 4) * 0.15))); et.legs.forEach((l, i) => l.rotation.set(0.15 * (i ? 1 : -1), 0, 0)); }
        if (t > 5.4 && t < 6.9) et.arms[1].rotation.set(-2.6, 0, 0.25 + Math.sin(t * 9) * 0.1); // 손을 이마에 대고 둘러본다
        if (fear) { shock(fear, t); et.fuss(t, 2.5); et.arms.forEach((a, i) => a.rotation.set(-2.5 + Math.sin(t * 26 + i) * 0.2, 0, (i ? 1 : -1) * 0.45)); et.root.position.y += Math.sin(seg(t, 7.3, 7.6) * Math.PI) * 0.35; }
        // 3. 돌에 걸려 넘어지고, 바닥이 무너진다
        if (t >= TRIP) {
          const fly = seg(t, TRIP, BUMP), sink = seg(t, CAVE + 0.12, SHAFT), crack = seg(t, BUMP, CAVE); x = lerp(2.35, HOLE[0] + 0.1, fly); et.root.position.set(W(x, 0, 0).x, ISLE + Math.sin(fly * Math.PI) * 0.45 - 0.16 * ease(fly) - sink * sink * 6, 3.4); et.root.rotation.set(-0.35 * Math.sin(fly * Math.PI), -Math.PI / 2, 0); et.hip.rotation.x = -0.55 * ease(fly) * (1 - sink); limbs(t, lerp(1, 0.35, seg(t, BUMP, BUMP + 0.2)) + sink, 22); if (fly === 1) et.legs.forEach((l, i) => l.rotation.set(-1.25, 0, (i ? 1 : -1) * 0.3)); if (sink) { limbs(t, 1.2, 26); et.hip.rotation.x = -0.9 * sink; }
          for (let i = 0; i < 8 && crack && sink < 0.3; i++) { const a = i * 0.785 + 0.3, r = (0.35 + 0.8 * hash(i)) * crack + 0.25; zap(W(HOLE[0], ISLE + 0.07, HOLE[1]), W(HOLE[0] + Math.cos(a) * r, ISLE + 0.07, HOLE[1] + Math.sin(a) * r), 0.025, 0.2, i * 7, 0.9); }
          const fall = t - CAVE; if (fall > 0) { hole.scale.set(back(ease(seg(t, CAVE, CAVE + 0.2))), 1, back(ease(seg(t, CAVE, CAVE + 0.2)))); chunks.forEach((m, i) => { const a = i * 2.4, q = 0.2 + hash(i) * 0.7, h = 0.2 + fall * (1.5 * hash(i + 3)) - 6 * fall * fall; m.visible = h > -2; m.position.copy(W(HOLE[0] + Math.cos(a) * q, ISLE + h, HOLE[1] + Math.sin(a) * q)); m.rotation.set(t * 5 + i, t * 3, 0); }); for (let i = 0; i < 16; i++) { const a = i * 0.39; puff(i, W(HOLE[0], 0, 0).x + Math.cos(a) * (0.8 + fall * 2), HOLE[1] + Math.sin(a) * (0.8 + fall * 2), fall, 1.8); dust[i].position.y += ISLE; } }
          if (t > BUMP && t < BUMP + 0.5 && fall <= 0) for (let i = 0; i < 9; i++) { puff(i, W(x, 0, 0).x + Math.cos(i * 0.7) * (0.3 + (t - BUMP) * 2), 3.4 + Math.sin(i * 0.7) * (0.3 + (t - BUMP) * 2), t - BUMP, 1.1); dust[i].position.y += ISLE; }
        }
        stub.visible = t < CAVE; if (t > CAVE + 0.38) et.root.visible = false; // 구멍 밑으로 사라졌다
      } else if (!down) {
        // 4. 끝없이 떨어진다
        scene.fog.color.set('#0e1a24'); scene.fog.far = 40; hemi.color.set('#d9c4ff'); hemi.groundColor.set('#5dffc0'); hemi.intensity = 0.85; const s = t - SHAFT, k = s / (DOWN - SHAFT); rocks.forEach((g) => { g.position.set(Math.cos(g.a) * 3.15, -2 - ((1 - ((g.h + s * 1.1) % 1)) * 40), Math.sin(g.a) * 3.15); }); floorGlow.position.set(0, -34, 2); floorGlow.scale.setScalar(6 + 26 * k ** 2.5);
        et.root.position.set(LX + 200 + Math.sin(t * 2) * 0.3, lerp(-3, -7.5, k) - 12 * seg(k, 0.75, 1) ** 2, 0.5); et.root.rotation.set(-Math.PI / 2 + Math.sin(t * 3) * 0.25, Math.sin(t * 2.3) * 0.5 + s * 1.3, 0); et.root.position.add(v(Math.sin(et.root.rotation.y) * 0.9, 0, Math.cos(et.root.rotation.y) * 0.9)); limbs(t, 1.25, 24); shock(1, t); et.fuss(t, 3);
      } else {
        const late = t >= CLOSE ? 1 : 0; inLab(t, late * 0.9 + (t > PULL && t < ROW ? 0.45 : 0)); const broken = t >= CRASH - 0.12; patch.visible = !broken; beamIn.visible = broken && t < FACE; table.visible = rack.visible = lever.visible = true; straps.forEach((m) => { m.visible = t > FACE; }); stick.rotation.z = lerp(-0.55, 0.65, ease(seg(t, PULL - 0.1, PULL + 0.12)));
        // 케이지: 지금까지 마신 만큼 빛난다. 박사가 지나가며 잠근다
        beasts.forEach((m, i) => { const b = FEED + i * EACH + EACH * 0.52, since = t - b, wild = since > 0 ? Math.max(0, 1 - Math.max(0, since - 0.55) * 2.2) : 0; m.idle(t + i * 1.7, wild); m.mutate(since > 0 ? Math.min(1, since * 2.5) : 0, t < CLOSE || i > 0); m.glow.material.opacity = since > 0 ? 0.25 + 0.5 * wild + 0.06 * Math.sin(t * 4 + i) : 0; lab.cages[i].set(0, i > 0 && t > lockAt(i) && t > LOCKS); });

        if (t < FEED) {
          // 5. 천장을 뚫고 수술대에 떨어진다
          const f = seg(t, CRASH - 0.32, CRASH), age = t - CRASH; lie(LX + 0.95, lerp(8, bedTop + 0.27, f * f) + (age > 0 ? Math.abs(Math.sin(Math.min(1, age * 2.4) * Math.PI)) * 0.25 : 0), TZ); et.root.visible = f > 0; limbs(t, age < 0.45 ? 1 : 0, 24); shock(1, t); if (age > 0.6) { et.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * 0.35)); et.legs.forEach((l, i) => l.rotation.set(0, 0, (i ? 1 : -1) * 0.12)); et.head.rotation.x = -0.15 + Math.sin(t * 7) * 0.05; }
          if (broken && age < 1.4) chunks.forEach((m, i) => { const a = i * 2.4, q = 0.4 + age * (1 + hash(i) * 1.8), h = lab.H - 5.5 * (age + 0.12) ** 2 * (0.8 + hash(i + 4) * 0.5); m.visible = true; m.position.copy(P(BORE[0] + Math.cos(a) * q, Math.max(0.1, h), BORE[1] + Math.sin(a) * q)); m.rotation.set(age * 7 + i, age * 5, 0); }); if (age > 0 && age < 0.7) { for (let i = 0; i < 20; i++) { const a = i * 0.314; puff(i, LX + Math.cos(a) * (0.9 + age * 4), TZ + Math.sin(a) * (0.6 + age * 3), age, 2.2); dust[i].position.y += i % 2 ? 0.9 : 0; } flare(P(0, 1.1, TZ + 0.4), age, 1.7, 1); }
          // 박사: 화면을 보다가 깜짝 놀라고, 다가와서 웃는다
          const near = ease(seg(t, 14.15, FACE)), pulling = t > PULL - 0.35; docAt(lerp(2.3, pulling ? 0.85 : 0.95, near), lerp(-0.6, pulling ? 0.12 : 0.05, near), t < CRASH ? 2.6 : mix(2.6, pulling ? 0.35 : -0.15, seg(t, CRASH, CRASH + 0.25)), t, near > 0 && near < 1 ? 0.7 : 0); if (t > CRASH && t < CRASH + 0.5) { doc.root.position.y = Math.sin(seg(t, CRASH, CRASH + 0.5) * Math.PI) * 0.5; doc.arms.forEach((a, i) => a.rotation.set(-2.7, 0, (i ? 1 : -1) * 0.5)); }
          if (t > FACE && !pulling) { doc.chest.rotation.x = 0.28; doc.head.rotation.set(-0.2, 0, Math.sin(t * 5) * 0.08); doc.arms.forEach((a, i) => a.rotation.set(-1.25 + Math.sin(t * 15) * 0.12, 0, (i ? -1 : 1) * 0.55)); } // 두 손을 비빈다
          if (pulling) { doc.head.rotation.set(-0.3, 0, Math.sin(t * 9) * 0.12); doc.chest.rotation.x = -0.12; doc.hip.position.y += Math.abs(Math.sin(t * 11)) * 0.05; doc.arms[0].rotation.set(-2.6 + Math.sin(t * 13) * 0.2, 0, -0.5); stick.updateWorldMatrix(true, false); reach(doc, 1, stick.localToWorld(v(0, 0.5, 0))); }
          // 6. 색소를 뽑는다: 병이 하나씩 찬다
          const got = (i) => seg(t, PULL + 0.25 + i * 0.68, PULL + 0.95 + i * 0.68); if (t > FACE) { cap.visible = true; cap.position.set(-1.13, 1.25, TZ); cap.rotation.z = 0.15; }
          vials.forEach((m, i) => { const hop = Math.sin(seg(t, ROW + 0.1 + i * 0.12, ROW + 0.4 + i * 0.12) * Math.PI) * 0.16; m.root.visible = true; m.root.scale.setScalar(1.05); m.root.rotation.set(0, 0, 0); m.root.position.copy(P(vialX(i), 0.83 + hop, rackZ)); m.cork.visible = t > ROW - 0.15; m.fill(t < PULL ? 0 : got(i)); hoses[i].m.visible = m.root.visible = t < FACE || t > PULL - 0.3 ; if (t > ROW) hoses[i].m.visible = false; if (t > PULL && got(i) > 0 && got(i) < 1) hoses[i].drops.forEach((d, j) => { hoses[i].c.getPointAt((t * 1.5 + j / 6) % 1, d.position); d.visible = true; }); });
          if (t > PULL) { const all = seg(t, PULL, PULL + 3.8); et.drain(all); if (t < ROW) { limbs(t, 0.3, 40); shock(1, t); et.root.position.y += Math.sin(t * 70) * 0.012; for (let i = 0; i < 5; i++) zap(P(-1.3 + hash(flick + i) * 0.3, 1.4, TZ), P(-1.3 + (hash(flick * 2 + i) - 0.5) * 2.2, 1.5 + hash(flick + i * 5) * 1.1, TZ + 0.2), 0.018, 0.3, flick + i * 11, 0.7); for (let i = 0; i < 2; i++) { const c = lab.coil(i, v(0, 0, 0)); for (let j = 0; j < 2; j++) zap(c, c.clone().add(v((i ? -1 : 1) * (1 + hash(flick + j) * 2), (hash(flick * 3 + j) - 0.3) * 2, (hash(flick + j * 7) - 0.5) * 2)), 0.03, 0.5, flick + j * 9, 0.9); } } }
        } else if (t < LOCKS) {
          // 7. 한 마리씩 마시게 한다
          const i = Math.min(4, Math.floor((t - FEED) / EACH)), u = (t - FEED) / EACH - i, m = beasts[i], V = vials[i], pour = ease(seg(u, 0.12, 0.3)), gone = seg(u, 0.3, 0.52), burst = (u - 0.52) * EACH; m.mouth.updateWorldMatrix(true, false); const M = m.mouth.getWorldPosition(v(0, 0, 0)), hand = M.clone().add(v(0.5 - 0.06 * pour, 0.2 + 0.12 * pour, 0.36)); V.root.visible = u < 0.62; V.cork.visible = false; V.root.scale.setScalar(1.15); V.root.position.copy(hand); V.root.rotation.set(0, 0, 1.95 * pour); V.fill(1 - gone);
          docAt(cageX(i) + 0.98, -2.55, -2.5, t); doc.arms[0].rotation.set(-1, 0, -0.3); reach(doc, 1, hand); const tipOf = V.root.localToWorld.bind(V.root); V.root.updateMatrixWorld(true); const lip = tipOf(v(0, 0.66, 0)); if (gone > 0 && gone < 1) for (let j = 0; j < 7; j++) { const q = (t * 3 + j / 7) % 1, d = hoses[i].drops[j % 6]; d.visible = true; d.position.copy(lip).lerp(M, q).sub(v(LX, 0, 0)); }
          if (burst > 0) { const c = m.root.position.clone().add(v(0, 1.2, 0.9)); flare(c, burst, 0.95, i); aimAura(c, 3.2 + burst * 2, 0.7 * Math.max(0, 1 - burst * 1.2), DATA.boss.beasts[i].color); H.shockRing(c, burst, 5); for (let j = 0; j < 6 && burst < 0.5; j++) { const a = hash(flick + j) * 6.28; zap(c, c.clone().add(v(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0.2)), 0.02, 0.3, flick + j * 5, 0.9); } smoke(m.root.position.x, 0.2, CAGE.z + 0.6, t, 0.5 * Math.max(0, 1 - burst), 0.9); } else m.idle(t, 0.35 * gone);
        } else if (t < CLOSE) {
          // 8. 찰칵, 찰칵... 원숭이 것만 잊는다
          const x = docX(t), busy = [4, 3, 2, 1].find((i) => Math.abs(t - lockAt(i)) < 0.24), happy = t > lockAt(1) + 0.3; docAt(x, happy ? -2.2 : -2.6, busy !== undefined ? -Math.PI + 0.3 : -Math.PI / 2, t, 1); if (busy !== undefined) { const L = lab.cages[busy].lock; L.updateWorldMatrix(true, false); const p = L.getWorldPosition(v(0, 0, 0)); [0, 1].forEach((k) => reach(doc, k, p.clone().add(v(k ? -0.1 : 0.1, 0, 0.1)))); const a = t - lockAt(busy); if (a > 0) flare(p.add(v(0, 0, 0.2)), a, 0.5, busy); } else if (happy) { doc.arms.forEach((a, i) => a.rotation.set(-2.5 + Math.sin(t * 12 + i * 3) * 0.35, 0, (i ? 1 : -1) * 0.5)); doc.head.rotation.z = Math.sin(t * 8) * 0.15; doc.hip.position.y += Math.abs(Math.sin(t * 9)) * 0.14; }
          if (seg(t, LOCKS, LOCKS + 0.01) < 1) doc.root.visible = false;
        } else {
          // 9. 안 잠긴 자물쇠 → 원숭이가 눈을 뜨고 문을 민다
          const C = lab.cages[0], m = beasts[0], wake = seg(t, 37.05, 37.25), push = ease(seg(t, 38, 38.45)), open = ease(seg(t, 38.35, CUT + 0.3)) * 0.5; C.set(open, false); C.bow.rotation.z = 0.75 + Math.sin(t * 3.2) * 0.12; C.lock.rotation.z = Math.sin(t * 3.2) * 0.1; C.lamp.material.color.set(Math.sin(t * 9) > 0 ? '#5dff7a' : '#1f5a2c');
          m.rest(); m.wag(t, 0.5); m.mutate(1, wake > 0); m.glow.material.opacity = 0.12 + 0.5 * wake; const grin = ease(seg(t, 38.9, 39.4)); m.face(wake === 0, wake, 0.1 * wake + 0.55 * grin + (grin ? 0.1 * Math.sin(t * 26) : 0)); m.chest.scale.setScalar(1 + Math.sin(t * (wake ? 7 : 2.4)) * 0.02); m.head.rotation.set(lerp(0.5, -0.05, ease(seg(t, 36.85, 37.3))), Math.sin(seg(t, 37.3, 38) * Math.PI * 2) * 0.35, 0.12 * grin); m.root.position.z = CAGE.z - 0.1 + 0.5 * push; m.hip.position.y = 0.5 - 0.06 * (1 - wake); m.arms[1].rotation.set(lerp(0, -1.5, push), 0, lerp(0.25, -0.1, push)); m.arms[1].elbow.rotation.x = lerp(-0.35, -0.1, push); m.arms[0].rotation.set(-0.3 * push, 0, -0.35);
          if (wake > 0) aimAura(m.root.position.clone().add(v(0, 1.75, 0.6)), 2 + Math.sin(t * 9) * 0.15, 0.4 * wake, '#ffd62e'); if (t > CUT) { shade.visible = true; shade.material.color.set('#000000'); shade.material.opacity = 1; }
        }
      }
      lens(pos, look, t, jolt, Math.max(t > 7.3 && t < 7.8 ? 0.6 : 0, !up && !down ? 0.75 : 0, t > CRASH && t < CRASH + 0.4 ? 0.8 : 0, t > FEED && t < LOCKS && (t - FEED) % EACH > EACH * 0.52 && (t - FEED) % EACH < EACH * 0.8 ? 0.6 : 0));
      if (!up && !down) { sun.position.set(LX + 196, 11, 4); sun.target.position.set(LX + 200, -6, 0); }
    }
    const mix = (a, b, k) => a + (b - a) * ease(k);
    return { pose, boss: doc.head, heads: { alien: [et.head, 1.3], doc: [doc.head, 1.05], monkey: [beasts[0].head, 0.8] } };
  }


  /* ---------- 미니 컷신: 고릴라 탈출 ----------
     노란 용액 → "나도 나가고 싶다!!" → 철창을 잡고 휜다 → 문을 부순다 → 포효. HOLD부터는 누를 때까지 포효가 이어진다.
     모든 것이 t로만 정해져서 어느 순간이든 바로 그릴 수 있다 */
  function escape(K, me) {
    const { T, scene, camera, group, add, ball, box, tube, bright, matte, still, round, seg, ease, lerp, hemi, sun } = K, hash = (n) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); };
    K.royal.value = 1; K.clouds.visible = K.sky.visible = false; scene.fog.color.set('#122a33'); scene.background = scene.fog.color; scene.fog.near = 20; scene.fog.far = 50;
    hemi.groundColor.set('#5a7f92'); sun.color.set('#fff6e0'); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
    const lab = room(K, 0), G = 4, GX = cageX(G), cell = lab.cages[G], ape4 = MAKE.gorilla(K, DATA.boss.beasts[G].color), others = [1, 2, 3].map((i) => { const b = DATA.boss.beasts[i], m = MAKE[b.id](K, b.color); m.mutate(1); m.glow.material.opacity = 0.15; m.root.position.set(cageX(i), 0.16, CAGE.z - 0.1); return m; });
    lab.cages.forEach((c, i) => c.set(i ? 0 : 1, i > 0)); ape4.root.rotation.order = 'YXZ'; me.root.rotation.order = 'YXZ';
    const flask = vial(K, DATA.boss.beasts[0].color); flask.fill(1); const halo = (c, size) => { const m = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(size); scene.add(m); return m; }, gold = halo('#ffd62e', 2), blast = halo('#ffffff', 1);
    // 손으로 휘는 철창: 문의 다섯 창살을 휘어지는 것으로 바꾼다
    const dw = CAGE.w - 0.68, len = CAGE.h - 0.26; cell.door.children.forEach((m) => { if (m.isInstancedMesh) m.visible = false; });
    const rods = [1, 2, 3, 4, 5].map((j) => { const m = add(cell.door, new T.CylinderGeometry(0.045, 0.045, len, 8, 16), '#8d98b8', j * dw / 6, len / 2, 0), p = m.geometry.attributes.position; m.base = p.array.slice(); m.push = [-0.05, -0.2, 0, 0.2, 0.05][j - 1]; return m; });
    const bend = (k) => rods.forEach((m) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.sin((m.base[i * 3 + 1] / len + 0.5) * Math.PI) ** 2 * k; p.setXYZ(i, m.base[i * 3] + m.push * q, m.base[i * 3 + 1], m.base[i * 3 + 2] + 0.16 * q); } p.needsUpdate = true; m.geometry.computeVertexNormals(); });
    const scraps = Array.from({ length: 30 }, (_, i) => add(scene, i % 3 ? new T.DodecahedronGeometry(0.06 + hash(i) * 0.1, 0) : tube(0.04, 0.04, 0.3 + hash(i) * 0.5, 8), i % 3 ? '#5a6488' : '#8d98b8', 0, 0, 0, 0.01)), smokes = Array.from({ length: 30 }, () => { const m = new T.Mesh(ball(1, 12), bright('#cfe6ea', { transparent: true, opacity: 0.5, depthWrite: false })); scene.add(m); return m; }), hoops = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.RingGeometry(0.86, 1, 56), bright('#ffffff', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });

    const LOOK = 2.9, GRAB = 5.7, HIT1 = 8.25, HIT2 = 9.2, OUT = 9.95, LAND = 11.1, WALK = [10.05, 11.05], FX = 3.9;
    const SHOTS = [
      [LOOK, (k) => [[lerp(3.1, 3.3, k), 1.45, lerp(4.2, 3.7, k)], [lerp(4.2, 4.4, k), 1.3, -0.5]]],
      [GRAB, (k) => [[GX - 0.25, 1.95, lerp(0.5, -0.7, ease(k))], [GX, lerp(1.75, 1.95, k), CAGE.z]]],
      [7.75, (k) => [[lerp(GX - 2.1, GX - 1.8, k), 1.9, lerp(0.1, -0.35, k)], [GX, 1.5, -3.6]]],
      [OUT, (k) => [[lerp(GX - 0.9, GX - 1.1, k), 1.15, lerp(1.2, 1.7, k)], [GX - 0.1, 1.5, -3.6]]],
      [1e9, (k, t) => { const q = ease(seg(t, OUT, 12.4)); return [[lerp(3.1, 3.5, q), lerp(1.5, 1, q), lerp(4.4, 3.1, q)], [lerp(5.2, 5.5, q), lerp(1.35, 1.75, q), -1.5]]; }],
    ];
    const puff = (i, x, y, z, age, life, size) => { const m = smokes[i]; if (age < 0 || age > life) return; m.visible = true; const a = i * 2.4, q = age / life, far = (0.5 + hash(i) * 1.6) * (1 - (1 - q) ** 2); m.position.set(x + Math.cos(a) * far, y + 0.2 + hash(i + 3) * 0.9 * q + (i % 3) * 0.3, z + Math.sin(a) * far); m.scale.setScalar(size * (0.6 + hash(i + 7) * 0.7) * Math.sin(Math.PI * Math.min(1, 0.25 + q * 0.75)) + 0.001); };
    const ring = (i, x, z, age, size, c) => { const m = hoops[i]; if (age < 0 || age > 0.6) return; m.visible = true; m.position.set(x, 0.07, z); m.scale.setScalar(size * (1 - (1 - age / 0.6) ** 3) + 0.01); m.material.color.set(c); m.material.opacity = (1 - age / 0.6) * 0.9; };
    const grab = (arm, target) => { // 어깨에서 target까지 팔을 뻗는다
      arm.parent.updateWorldMatrix(true, false); const d = arm.parent.worldToLocal(target.clone()).sub(arm.position), n = d.length(); arm.quaternion.setFromUnitVectors(v(0, -1, 0), d.normalize()); arm.scale.set(1, n / 0.95, 1); };

    function pose(t) {
      const si = SHOTS.findIndex((s) => t < s[0]), from = si ? SHOTS[si - 1][0] : 0, [eye, look] = SHOTS[si][1](Math.min(1, seg(t, from, SHOTS[si][0])), t), flat = Math.floor(t * 24);
      K.time.value = t; lab.tick(t); others.forEach((m, i) => m.idle(t + i * 1.7, t > HIT2 ? 0.5 : 0.05)); for (const m of [...smokes, ...hoops, ...scraps]) m.visible = false; blast.visible = false;
      // 나: 용액을 들고 좋아하다가, 부서지는 소리에 놀라 뒷걸음질친다
      const scare = ease(seg(t, HIT2, HIT2 + 0.3)), turn = ease(seg(t, GRAB, GRAB + 0.3)), back = ease(seg(t, WALK[0], LAND)), happy = 1 - turn; me.root.position.set(lerp(FX, FX - 1.2, back), Math.sin(seg(t, HIT2, HIT2 + 0.4) * Math.PI) * 0.4, lerp(0.9, 1.5, back)); me.root.rotation.set(0, lerp(-0.15, 2.5, turn), 0); me.root.visible = t < LOOK || t > 7.75;
      me.hip.position.y = 0.42 + Math.abs(Math.sin(t * 8)) * 0.07 * happy; me.hip.rotation.set(-0.15 * scare, 0, 0); me.chest.rotation.set(0, 0, 0); me.head.rotation.set(-0.15 * happy, 0, Math.sin(t * 4) * 0.08 * happy); me.legs.forEach((l, i) => l.rotation.set(back > 0 && back < 1 ? Math.sin(t * 20 + i * Math.PI) * 0.7 : 0, 0, 0));
      me.arms[0].rotation.set(lerp(-0.4, -2.4 + Math.sin(t * 25) * 0.15, scare), 0, -0.4); me.arms[1].rotation.set(lerp(-2.75, -1.2, turn) - 1.2 * scare, 0, lerp(0.75, 0.3, turn)); if (me.mouth?.scale) me.mouth.scale.set(1, 0.5 + scare * 1.4 + happy * 0.5, 0.4);
      me.root.updateMatrixWorld(true); const hand = me.arms[1].tip.getWorldPosition(v(0, 0, 0)); flask.root.visible = gold.visible = me.root.visible; flask.root.position.copy(hand).add(v(0.03, 0.02, 0.1)); flask.root.scale.setScalar(lerp(1.35, 0.9, turn)); flask.root.rotation.set(0, t, 0.1); gold.position.copy(hand).add(v(0, 0.3, 0)); gold.material.opacity = 0.55 * (1 - turn) + 0.15; gold.scale.setScalar(1.5 + Math.sin(t * 6) * 0.15);

      // 고릴라
      const wake = t > LOOK + 0.35, A = ape4, hold = t > GRAB && t < 7.75, freed = t >= HIT2, walk = seg(t, ...WALK), shake = hold ? Math.sin(t * 42) * 0.035 * seg(t, GRAB + 0.3, GRAB + 0.9) : 0; A.rest(); A.mutate(wake ? 1 : 0); A.glow.material.opacity = wake ? 0.18 : 0;
      A.root.position.set(GX + shake - 0.7 * ease(walk), 0.16 * (1 - seg(t, WALK[0] + 0.2, WALK[0] + 0.5)), lerp(CAGE.z - 0.05, -1.3, walk)); A.root.rotation.y = -0.35 * ease(walk); A.body.position.y += Math.sin(t * 2.5) * 0.015; A.maw.scale.y = 0.25;
      if (t < GRAB) { A.head.rotation.set(-0.15 * seg(t, LOOK, LOOK + 0.5) + 0.1, t < LOOK ? -0.35 : Math.sin(t * 1.5) * 0.1, 0); const say = t > 3.6 && t < 5.3; if (say) { A.maw.scale.y = 0.5 + 0.7 * Math.abs(Math.sin(t * 13)); A.body.rotation.x = 0.12; A.head.rotation.z = Math.sin(t * 9) * 0.05; } }
      const bendK = ease(seg(t, GRAB + 0.5, 7.5)) * (1 + 0.06 * Math.sin(t * 30) * (hold ? 1 : 0)); bend(bendK * 1.1);
      const fling = seg(t, HIT2, HIT2 + 0.75), dent = t >= HIT1 ? 0.14 + 0.1 * Math.exp(-(t - HIT1) * 9) * Math.sin((t - HIT1) * 60) : 0; cell.smash(freed); cell.door.visible = true; cell.door.rotation.set(0, 0, 0); cell.door.position.set(-CAGE.w / 2 + 0.34 + shake, 0.16, CAGE.d / 2 + (freed ? 0 : dent)); cell.door.rotation.y = -dent * 0.35; cell.lock.visible = t < HIT1 + 0.02; if (!freed) cell.lamp.material.color.set(t > GRAB && flat % 2 ? '#5a0d0d' : '#ff3a3a');
      if (freed) { cell.door.position.set(lerp(-0.9, -2.9, fling), lerp(0.16, 0.14, fling) + Math.sin(fling * Math.PI) * 1.7 + Math.abs(Math.sin(seg(t, HIT2 + 0.75, HIT2 + 1.05) * Math.PI)) * 0.18, lerp(CAGE.d / 2, 6.2, fling)); cell.door.rotation.set(fling * Math.PI * 2.5, -0.5 * fling, 0); }
      if (hold) { A.body.rotation.x = 0.12; A.head.rotation.set(-0.1, 0, Math.sin(t * 20) * 0.05); A.maw.scale.y = 0.6 + 0.3 * Math.sin(t * 24); cell.door.updateWorldMatrix(true, false); A.arms.forEach((a, i) => grab(a, cell.door.localToWorld(v((i ? 4 : 2) * dw / 6 + (i ? 0.2 : -0.2) * bendK, 1.3, 0.06 + 0.16 * bendK)))); }
      if (t >= 7.75 && t < WALK[0]) for (const [i, at] of [[0, HIT1], [1, HIT2]]) { const wind = ease(seg(t, at - 0.42, at - 0.1)) * (1 - seg(t, at - 0.1, at)), jab = ease(seg(t, at - 0.1, at)) * (1 - ease(seg(t, at + 0.15, at + 0.45))); A.arms[i].rotation.x += 0.9 * wind - 1.35 * jab; A.arms[i].scale.y += 0.25 * jab; A.body.rotation.y += (i ? 1 : -1) * (0.5 * wind - 0.45 * jab); A.body.rotation.x += 0.12 * jab; A.maw.scale.y = Math.max(A.maw.scale.y, 0.25 + jab); }
      if (walk > 0 && walk < 1) { A.arms.forEach((a, i) => { a.rotation.x += Math.sin(t * 13 + i * Math.PI) * 0.55; }); A.legs.forEach((l, i) => l.rotation.set(Math.sin(t * 13 + i * Math.PI + Math.PI) * 0.6, 0, 0)); A.body.position.y += Math.abs(Math.sin(t * 13)) * 0.06; }
      const roar = seg(t, LAND, LAND + 0.25); if (roar) { const beat = Math.sin(t * 21); A.pound(beat, ease(roar)); A.maw.scale.y = 0.4 + 0.95 * roar + 0.1 * Math.sin(t * 40); A.glow.material.opacity = 0.35; }

      // 부서지는 순간
      const burst = (at, size) => { const a = t - at; if (a < 0 || a > 0.35) return; blast.visible = true; blast.position.set(GX, 1.4, CAGE.z + CAGE.d / 2 + 0.5); blast.scale.setScalar(size * (0.5 + a * 2)); blast.material.opacity = 1 - a / 0.35; }; burst(HIT1, 2.6); burst(HIT2, 7);
      const age = t - HIT2; if (age > 0) { scraps.forEach((m, i) => { const a = (hash(i) - 0.5) * 2.6, sp = 2.5 + hash(i + 9) * 5, x = GX + Math.sin(a) * sp * Math.min(age, 0.9), z = CAGE.z + 1.2 + Math.cos(a) * sp * Math.min(age, 0.9), h = 1.2 + hash(i + 5) * 1.3 + (2 + hash(i + 2) * 2.5) * age - 8 * age * age; m.visible = true; m.position.set(Math.min(9, x), Math.max(0.07, h), z); const s = Math.min(age, 0.9); m.rotation.set(s * 9 + i, s * 6, i); }); for (let i = 0; i < 18; i++) puff(i, GX, 0.2, CAGE.z + 1.4, age, 1.3 + hash(i) * 0.5, 0.6); }
      if (t < HIT2) for (let i = 0; i < 8; i++) puff(i, GX, 1, CAGE.z + 1.2, t - HIT1, 0.5, 0.22);
      for (let i = 18; i < 30; i++) puff(i, GX - 0.7, 0, -1.3, t - LAND, 0.7, 0.35); if (t > LAND) for (let i = 0; i < 3; i++) ring(i, GX - 0.7, -1.3, (t - LAND - i * 0.2) % 1.5, 5, i % 2 ? '#ffffff' : DATA.boss.beasts[G].color); ring(3, GX, CAGE.z + 2, t - HIT2, 6, '#ffffff');

      const jolt = (hold ? 0.012 : 0) + Math.max(0, 1 - Math.abs(t - HIT1 - 0.05) * 4) * 0.05 + (age > 0 ? Math.exp(-age * 4) * 0.14 : 0) + (t > LAND ? 0.018 : 0); camera.position.set(eye[0] + Math.sin(t * 71) * jolt, eye[1] + Math.cos(t * 83) * jolt, eye[2]); camera.lookAt(look[0], look[1], look[2]); camera.rotateZ(Math.sin(t * 53) * jolt * 0.25);
      hemi.color.set('#dffff6'); hemi.intensity = t > LOOK && t < 7.75 ? 0.62 : 0.84; sun.intensity = t > LOOK && t < 7.75 ? 0.42 : 0.6; sun.target.position.set(look[0], 0, -2); sun.position.set(look[0] - 4, 12, 5);
    }
    const heads = { me: [me.head, 1.05], gorilla: [ape4.head, 0.75] };
    return { pose, draw: () => K.gl.render(scene, camera), ratio: (r) => K.gl.setPixelRatio(r), size: K.size, free: K.free, where(who) { const [o, y] = heads[who], p = o.localToWorld(v(0, y, 0)).project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; } };
  }

  /* ---------- 미니 컷신: 크라켄 탈출(krakenOut), 크라켄을 잡은 뒤의 드래곤 탈출(dragonOut) ----------
     크라켄은 다리를 창살 사이로 빼고 납작해져서 빠져나오고, 드래곤은 날아올라 천장을 뚫는다. 둘은 시간표 하나를 나눠 쓴다: 크라켄은 DRAGON까지, 드래곤은 SHIFT부터 */
  function breakout(K, who) {
    const { T, scene, camera, group, add, ball, tube, bright, seg, ease, lerp, hemi, sun } = K, hash = (n) => { const q = Math.sin(n * 91.7) * 43758.5; return q - Math.floor(q); }, B = DATA.boss.beasts;
    K.royal.value = 1; K.clouds.visible = K.sky.visible = false; scene.fog.color.set('#122a33'); scene.background = scene.fog.color; scene.fog.near = 20; scene.fog.far = 50;
    hemi.groundColor.set('#5a7f92'); sun.color.set('#fff6e0'); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
    const lab = room(K, 0), KX = cageX(1), DX = cageX(2), [kc, dc] = [lab.cages[1], lab.cages[2]], kr = kraken(K, B[1].color), dr = dragon(K, B[2].color), spider1 = spider(K, B[3].color);
    lab.cages.forEach((c, i) => c.set(0, i > 0)); lab.cages[4].smash(true); spider1.mutate(1); spider1.root.position.set(cageX(3), 0.16, CAGE.z - 0.1); kr.root.rotation.order = dr.root.rotation.order = 'YXZ';
    const sprite = (c, add2 = true) => { const m = new T.Sprite(new T.SpriteMaterial({ map: K.haloTex, color: c, blending: add2 ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, transparent: true, fog: false })); scene.add(m); return m; }, blast = sprite('#ffffff'), flames = Array.from({ length: 34 }, (_, i) => sprite(['#ff5a1c', '#ff9d2e', '#ffe14a'][i % 3]));
    // 창살 사이로 나오는 다리 네 개: 앞으로 뻗은 뒤 바닥을 짚는다
    const gapX = (j) => (j + 0.5) * (CAGE.w - 0.68) / 6 - (CAGE.w - 0.68) / 2, hide = K.round('#5a6fe0', '#232a78'), feelers = [1, 4, 0, 5].map((j, n) => { const g = group(scene, KX + gapX(j), 0.75 + (n % 2) * 0.25, CAGE.z + 0.35); g.rotation.x = Math.PI / 2; const links = chain(K, g, 8, 0.1, 0.045, 0.34, hide, 0.014); links.forEach((l, i) => { if (i < 7) add(l, ball(0.04, 8), '#ffb0d0', 0, 0.17, 0.09 - i * 0.006).scale.z = 0.6; }); return { g, links, from: 2.5 + n * 0.42 }; });
    const scraps = Array.from({ length: 34 }, (_, i) => add(scene, i % 3 ? new T.DodecahedronGeometry(0.06 + hash(i) * 0.1, 0) : tube(0.04, 0.04, 0.3 + hash(i) * 0.5, 8), i % 3 ? '#5a6488' : '#8d98b8', 0, 0, 0, 0.01)), smokes = Array.from({ length: 34 }, () => { const m = new T.Mesh(ball(1, 12), bright('#cfe6ea', { transparent: true, opacity: 0.5, depthWrite: false })); scene.add(m); return m; }), hoops = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.RingGeometry(0.86, 1, 56), bright('#ffffff', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });

    const ARMS = 2.3, SLIP = 4.7, POP = 6.5, DRAGON = 7.4, UP = 8.7, SKY = 9.5, DOWN = 12.2, LAND = 12.9, END_K = [0, -0.7], END_D = [0, -0.7], SHIFT = 5.4, sea = who === 'kraken', roof0 = dc.roof.position.clone();
    const finale = (at) => [1e9, (k, t) => { const q = ease(seg(t, at, at + 1.6)); return [[0, lerp(1.9, 1.2, q), lerp(5, 3.4, q)], [0, lerp(1.9, 1.6, q), -1]]; }], SHOTS = sea ? [
      [ARMS, (k) => [[KX + 0.6, 1.8, lerp(2, 0.9, k)], [KX + 0.1, 1.5, CAGE.z]]],
      [SLIP, (k) => [[lerp(KX + 1.5, KX + 1, k), 1.5, lerp(-0.6, -0.1, k)], [KX, 1.15, -3.7]]],
      [DRAGON, (k) => [[lerp(KX - 1.1, KX - 0.7, k), 1.5, lerp(0.7, 1.7, k)], [KX + 0.05, 1.2, -3.3]]],
      finale(DRAGON),
    ] : [
      [DRAGON, (k) => [[lerp(-0.9, -0.5, k), 1.7, lerp(1.2, 0.2, k)], [DX, 1.5, CAGE.z]]],
      [SKY, (k) => [[DX + 1.1, 1, lerp(-0.4, 1.4, ease(k))], [DX, lerp(1.4, 2.5, ease(seg(k, 0.55, 0.9))), CAGE.z]]],
      [DOWN, (k) => [[lerp(1.5, 0.9, k), 0.9, lerp(1.6, 2.1, k)], [0, lerp(3.5, 3.3, k), -2.6]]],
      finale(DOWN),
    ];
    const puff = (i, x, y, z, age, life, size) => { const m = smokes[i]; if (age < 0 || age > life) return; m.visible = true; const a = i * 2.4, q = age / life, far = (0.4 + hash(i) * 1.4) * (1 - (1 - q) ** 2); m.position.set(x + Math.cos(a) * far, y + 0.2 + hash(i + 3) * 0.8 * q, z + Math.sin(a) * far); m.scale.setScalar(size * (0.6 + hash(i + 7) * 0.7) * Math.sin(Math.PI * Math.min(1, 0.25 + q * 0.75)) + 0.001); };
    const ring = (i, x, z, age, size, c) => { const m = hoops[i]; if (age < 0 || age > 0.6) return; m.visible = true; m.position.set(x, 0.07, z); m.scale.setScalar(size * (1 - (1 - age / 0.6) ** 3) + 0.01); m.material.color.set(c); m.material.opacity = (1 - age / 0.6) * 0.9; };
    const burst = (at, t, x, y, z, size) => { const a = t - at; if (a < 0 || a > 0.35) return; blast.visible = true; blast.position.set(x, y, z); blast.scale.setScalar(size * (0.5 + a * 2)); blast.material.opacity = 1 - a / 0.35; };

    const roarK = (t) => (t > 10 && t < 12 ? Math.min(1, (t - 10) * 5, (12 - t) * 5) : 0);
    function drake(t) {
      const crouch = ease(seg(t, UP - 0.75, UP - 0.12)) * (1 - seg(t, UP - 0.1, UP)), rise = seg(t, UP - 0.1, UP + 0.45), fly = t > UP - 0.1 && t < LAND, sink = ease(seg(t, DOWN, LAND)), high = 3.2 * (1 - (1 - rise) ** 2) * (1 - sink), breath = roarK(t), sit = t > LAND ? Math.exp(-(t - LAND) * 6) * Math.cos((t - LAND) * 16) : 0;
      dr.mutate(t > 1.3 ? 1 : 0); dr.glow.material.opacity = t > 1.3 ? 0.3 : 0; dr.idle(t, t > LAND ? 0.5 : 0.1); const over = ease(seg(t, UP + 0.35, SKY));
      dr.root.position.set(lerp(DX, END_D[0], sink), 0.16 * (1 - rise) + high + (fly && rise === 1 ? Math.sin(t * 6) * 0.12 * (1 - sink) : 0), lerp(lerp(CAGE.z - 0.1, -2.9, over), END_D[1], sink)); dr.root.rotation.set(0, t > DOWN ? -0.15 * sink : 0, 0); dr.root.scale.set(1 + 0.12 * crouch + 0.1 * sit, 1 - 0.25 * crouch - 0.15 * sit, 1 + 0.12 * crouch).multiplyScalar(lerp(1, 1.15, sink));
      if (t > DRAGON && t < LAND) { const open = ease(seg(t, DRAGON + 0.2, DRAGON + 0.8)); dr.flap(Math.sin(t * (fly ? 15 : 6)), fly ? 1.25 : 0.72 * open + 0.1, 1); dr.body.rotation.x = fly ? -0.15 : 0; } else dr.body.rotation.x = 0;
      if (breath) { dr.neck.rotation.x = -0.1; dr.head.rotation.set(0.75, Math.sin(t * 2.4) * 0.5, 0); dr.jaw.rotation.x = 0.75; dr.root.updateMatrixWorld(true); const p = dr.mouth.getWorldPosition(v(0, 0, 0)), d = v(0, 0.02, 1).transformDirection(dr.mouth.matrixWorld); flames.forEach((m, i) => { const q = (t * 1.9 + i / flames.length) % 1, w = q * 0.55; m.visible = true; m.position.copy(p).addScaledVector(d, q * 3.1 + 0.15).add(v(Math.sin(i * 7 + t * 9) * w, Math.cos(i * 5 + t * 8) * w, 0)); m.scale.setScalar((0.35 + q * 1.5) * breath); m.material.opacity = (1 - q) * 0.95; }); }
    }
    function rest(t, crouch, age) {
      // 천장이 터진다
      const k2 = Math.max(0, age); dc.roof.visible = true; dc.roof.position.copy(roof0); dc.roof.rotation.set(0, 0, 0); if (age > 0) { dc.roof.position.set(roof0.x + 5.5 * k2, Math.max(0.15, roof0.y + 7.5 * k2 - 8 * k2 * k2), roof0.z + 2.2 * Math.min(k2, 1.3)); const s = Math.min(k2, 1.3); dc.roof.rotation.set(s * 4, s, -s * 5); if (k2 > 1.3) dc.roof.visible = t < SKY || t > 1e8; }
      else if (crouch) dc.roof.position.y += Math.sin(t * 60) * 0.015;
      if (age > 0) { burst(UP, t, DX, CAGE.h + 0.2, CAGE.z + 0.6, 7); ring(1, DX, CAGE.z + 1.6, age, 5, '#ffffff'); for (let i = 12; i < 34; i++) puff(i, DX, i % 2 ? 2.4 : 0, CAGE.z + 0.8, age, 1.1, 0.55); scraps.forEach((m, i) => { const a = hash(i) * 6.283, sp = 1 + hash(i + 9) * 3.2, s = Math.min(age, 1.15), h = CAGE.h + (2 + hash(i + 2) * 3) * age - 8 * age * age; m.visible = true; m.position.set(DX + Math.cos(a) * sp * s, Math.max(0.07, h), Math.max(BACKSTOP, CAGE.z + 0.8 + Math.sin(a) * sp * s)); m.rotation.set(s * 9 + i, s * 6, i); }); }
    }
    function pose(t0) {
      const t = sea ? t0 : t0 + SHIFT, si = SHOTS.findIndex((s) => t < s[0]), from = si ? SHOTS[si - 1][0] : sea ? 0 : SHIFT, [eye, look] = SHOTS[si][1](Math.min(1, seg(t, from, SHOTS[si][0])), t), dark = si === 0, alarm = 0.5 + 0.5 * Math.sin(t * 9);
      K.time.value = t; lab.tick(t); spider1.idle(t, 0.2); for (const m of [...smokes, ...hoops, ...scraps, ...flames]) m.visible = false; blast.visible = false;
      kc.lamp.material.color.set(alarm > 0.5 ? '#ff3a3a' : '#5a0d0d'); dc.lamp.material.color.set(alarm > 0.5 ? '#ff3a3a' : '#5a0d0d');
      // 크라켄. 드래곤 편에서는 이미 잡혀서 없다
      kr.root.visible = sea; const slip = ease(seg(t, SLIP + 0.3, POP)), pop = t - POP, thin = seg(t, SLIP, SLIP + 0.55) * (pop < 0 ? 1 : 0), jig = pop > 0 ? Math.exp(-pop * 4) * Math.cos(pop * 17) : 0, walkK = ease(seg(t, DRAGON, DRAGON + 1));
      kr.mutate(t > 0.9 ? 1 : 0); kr.glow.material.opacity = t > 0.9 ? 0.3 : 0; kr.idle(t, t > DRAGON + 0.8 ? 0.75 : t > ARMS && t < DRAGON ? 0.35 : 0.1);
      kr.root.position.set(lerp(KX + 0.15 * thin, END_K[0], walkK), 0.16 * (1 - slip), lerp(lerp(CAGE.z - 0.15, -2.5, slip), END_K[1], walkK)); kr.root.scale.set((1 - 0.84 * thin) * (1 - 0.35 * jig), (1 + 0.28 * thin) * (1 + 0.45 * jig), (1 + 0.15 * thin) * (1 - 0.35 * jig)).multiplyScalar(lerp(1, 1.15, walkK)); if (thin) kr.root.rotation.z = Math.sin(t * 22) * 0.03 * (1 - slip);
      feelers.forEach(({ g, links, from: at }, n) => { g.visible = false; if (!sea) return; const out = ease(seg(t, at, at + 0.55)), gone = 1 - seg(t, POP - 0.25, POP); g.visible = out > 0 && gone > 0; if (!g.visible) return; g.scale.set(1, Math.max(0.01, out * gone), 1); g.position.z = lerp(CAGE.z + 0.35, CAGE.z + 1.2, slip); const plant = ease(seg(t, at + 0.35, at + 0.95)); links.forEach((l, j) => { l.rotation.set((j === 3 ? 0.55 : j > 3 ? 0.1 : j ? -0.02 : 0.1) * plant + Math.sin(t * 7 + n * 2 - j * 0.7) * 0.13 * (1 - plant * 0.6), 0, Math.sin(t * 5 + n * 1.7 - j * 0.6) * 0.1); }); });
      if (sea && pop > 0) { for (let i = 0; i < 12; i++) puff(i, KX + 0.1, 0, -2.5, pop, 0.7, 0.4); ring(0, KX + 0.1, -2.5, pop, 3, B[1].color); burst(POP, t, KX + 0.1, 1.2, -2.2, 3); }
      // 드래곤. 크라켄 편에서는 케이지 안에 그대로 있다
      const age = sea ? -1 : t - UP; if (sea) { dr.mutate(0); dr.idle(t, 0.05); dr.root.position.set(DX, 0.16, CAGE.z - 0.1); } else drake(t);
      const crouch = sea ? 0 : ease(seg(t, UP - 0.75, UP - 0.12)) * (1 - seg(t, UP - 0.1, UP)), breath = sea ? 0 : roarK(t);
      rest(t, crouch, age);
      const hit = t - (sea ? DRAGON + 1 : LAND); if (hit > 0) { for (let i = 0; i < 14; i++) puff(i, 0, 0, END_D[1], hit, 0.7, 0.35); ring(2, 0, END_D[1], hit, 4, B[sea ? 1 : 2].color); ring(3, 0, END_D[1], hit - 0.15, 6, '#ffffff'); }
      const jolt = (age > 0 ? Math.exp(-age * 4) * 0.14 : 0) + crouch * 0.012 + breath * 0.02 + (hit > 0 ? Math.exp(-hit * 6) * 0.08 : 0) + (sea && pop > 0 ? Math.exp(-pop * 7) * 0.05 : 0);
      // 세로 화면에서는 뒤로 물러난다
      const narrow = Math.max(1, 0.95 / camera.aspect), wideShot = si === SHOTS.length - 1, off = wideShot ? (narrow - 1) * 2.2 : (narrow - 1) * 0.9; camera.position.set(eye[0] + Math.sin(t * 71) * jolt, eye[1] + Math.cos(t * 83) * jolt + (wideShot ? off * 0.12 : 0), Math.min(7.8, eye[2] + off)); camera.lookAt(look[0], look[1], look[2]); camera.rotateZ(Math.sin(t * 53) * jolt * 0.25);
      hemi.color.set(dark && alarm > 0.5 ? '#ffb0a8' : '#dffff6'); hemi.intensity = dark ? 0.55 + 0.15 * alarm : 0.84; sun.intensity = dark ? 0.35 : 0.6; sun.target.position.set(look[0], 0, -2); sun.position.set(look[0] - 4, 12, 5);
    }
    const BACKSTOP = -5.9, heads = { kraken: [kr.head, 1.45], dragon: [dr.head, 0.6] };
    return { pose, draw: () => K.gl.render(scene, camera), ratio: (r) => K.gl.setPixelRatio(r), size: K.size, free: K.free, where(who) { const [o, y] = heads[who], p = o.localToWorld(v(0, y, 0)).project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; } };
  }

  return { v, krakenOut: (K) => breakout(K, 'kraken'), dragonOut: (K) => breakout(K, 'dragon'), escape, gorilla, doctor, monkey, alien, ufo, vial, room, cageX, CAGE, chain, MAKE, film };
})();
