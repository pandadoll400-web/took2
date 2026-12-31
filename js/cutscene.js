// 미니게임이 열릴 때 나오는 3D 컷신 두 편(fish: 낚시터, raid: 성난 농부). three.js는 이때만 불러온다.
// 앞은 게임 맵 그대로(큰 나무, 손님 줄, 퓨즈 머신), 뒤는 맵 아래 보라 타일과 레드카펫이 왕실로 바뀐 곳.
// 모든 움직임은 시간 t의 함수라서, 느린 기기에서도 길이가 똑같다.
globalThis.Cutscene = (() => {
  let lib;
  const loadLib = () => (lib = lib || new Promise((ok, no) => {
    if (globalThis.THREE) return ok();
    const el = document.createElement('script');
    el.src = 'js/lib/three.min.js'; el.onload = ok;
    el.onerror = () => { lib = null; el.remove(); no(new Error('three.js를 못 불러옴')); };
    document.head.append(el);
  }));
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; // 살짝 넘쳤다 돌아오는 움직임

  // 카메라: [시각, 위치, 보는 곳, 앞 장면에서 바로 끊고 넘어가는지]
  const CAMERA = [
    [0, [0, 13.2, -9.6], [0, 0.9, 1.5]], [0.9, [0, 12.6, -9.2], [0, 0.95, 1.5]], [2.5, [-0.1, 1.75, -2], [0, 1.5, 1.9]], [4.7, [-0.1, 1.5, -1.3], [0, 1.4, 1.9]],
    [4.7, [0.2, 1.25, -8], [1.15, 1.2, -3], 1], [6.5, [-0.2, 1.3, -7.8], [1.15, 1.15, -4]],
    [6.5, [0.9, 1.5, -8.2], [1.45, 1.2, -4.2], 1], [7.5, [1.3, 1.35, -7.9], [1.45, 1.2, -4.2]], [9, [1.7, 1.25, -7.5], [1.42, 1.25, -4.2]],
    [9, [0, 2.2, -1.7], [0.1, 1.1, -7], 1], [10.6, [0, 1.8, -5.4], [0, 1.9, -14]], [12, [2.1, 1.9, -9.9], [-0.1, 1.45, -13.2]],
    [13.1, [2.45, 1.7, -10.7], [-0.4, 1.7, -14.2]], [16.2, [0.2, 4.6, -7.4], [0, 2.3, -21]],
  ];
  const ROYAL = 10.05; // 왕실로 확 바뀌는 시각
  const LINES = [[2.5, 4.6, 'farmer', '왜 이쪽으로 안 가?'], [5.2, 6.7, 'honey', '♪ 흠흠~'], [7.25, 9, 'honey', '내 낚싯대!!'], [9.3, 10.6, 'farmer', '잠깐만 빌릴게!']];
  const SOUND = [[2.5, 440, 520], [7.05, 880, 1175], [7.3, 520, 390, 260], [ROYAL, 262, 392, 523, 659, 784], [12.95, 300, 600], [13.65, 200, 150], [14, 523, 659, 784, 1047]];

  // 성난 농부 편: 불꽃 축제 → 왕궁 안 황소 떼 → 도망 → 맵 끝의 성난 농부들 → 얼음 지형의 신화 캐릭터
  const HALL = 300; // 왕궁 안 홀은 멀리 떨어진 곳(x)에 따로 짓는다
  const DAY = 12.6; // 왕실의 밤이 끝나고 게임 맵으로 돌아오는 시각
  const RAID_CAMERA = [
    [0, [1.9, 2.1, -8.6], [-0.1, 3.4, -20]], [3.6, [1, 1.9, -9.7], [0, 6.4, -25]],
    [3.6, [1.1, 1.1, -17.2], [-0.05, 1.25, -13.6], 1], [4.9, [0.6, 1.2, -16.4], [0, 1.35, -13.6]],
    [4.9, [0.4, 2, -26.6], [0, 2.4, -36], 1], [6.8, [0, 1.9, -29.2], [0, 2.3, -36]],
    [6.8, [HALL + 1.2, 2.9, 11.5], [HALL, 1.5, -3], 1], [8.4, [HALL + 0.4, 1.9, 9.2], [HALL, 1.3, 0]], [9.9, [HALL - 0.4, 1.6, 9.6], [HALL, 1.3, 2]],
    [9.9, [0.9, 1.5, 2.4], [0, 1.5, -8], 1], [11.6, [0.7, 1.35, 2.6], [0, 1.25, -1]], [12.6, [0.4, 1.3, 2.5], [0, 1.2, -0.9]],
    [12.6, [0, 8.5, -8.5], [0, 0.6, 3], 1], [15.6, [0, 15, 81], [0, 0.6, 95.5]], [16.6, [0, 15.6, 82.5], [0, 0.4, 96]],
    [16.6, [0, 1.9, 83.8], [0, 2.2, 96], 1], [19.1, [0, 1.2, 82.6], [0, 2, 95]],
    [19.1, [-1.6, 4.6, 48.5], [0, 2.6, 57], 1], [21, [0, 1.9, 51.6], [0, 2.3, 57]], [23.2, [0.3, 1.7, 52.4], [0, 2.6, 57]],
  ];
  const SCRIPTS = {
    fish: { end: 16.2, camera: CAMERA, lines: LINES, sound: SOUND, flashes: [ROYAL], title: [14, '🎣 낚시터 OPEN!'] },
    raid: {
      end: 23.2, camera: RAID_CAMERA, flashes: [6.75, 9.9, DAY, 16.6, 19.1], title: [20.8, '신화 캐릭터를 데려와라!', '제한시간 3분'],
      lines: [[1, 3.4, 'farmer', '우와, 불꽃 축제다!'], [3.7, 4.9, 'farmer', '안으로 가 보자!'], [7.9, 9.6, 'farmer', '으악! 황소다!!'], [11.5, 12.5, 'farmer', '헉헉... 살았다'], [16.8, 18.9, 'boss', '거기 서!!']],
      sound: [[0.5, 220, 900], [1.3, 260, 1100], [2.1, 200, 800], [2.9, 300, 1200], [3.7, 520, 660], [7.7, 160, 120, 160, 120], [8.6, 700, 500, 350], [10, 160, 130, 160, 130], [DAY, 392, 523], [16.6, 130, 98, 82], [17.7, 150, 110, 150, 110, 150, 110], [19.6, 1047, 1319, 1568], [20.8, 523, 659, 784, 1047]],
    },
  };

  function build(canvas, kind) {
    const CAMERA = SCRIPTS[kind].camera, isRaid = kind === 'raid';
    const T = THREE;
    if (T.ColorManagement) T.ColorManagement.legacyMode = false;
    const gl = new T.WebGLRenderer({ canvas, antialias: true });
    gl.outputEncoding = T.sRGBEncoding;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, 0.1, 160);
    scene.fog = new T.Fog('#d9f3e4', 26, 80);
    const time = { value: 0 };

    /* ---------- 재질: 게임처럼 부드러운 명암 ---------- */
    const mats = {};
    const matte = (color, extra) => (extra ? new T.MeshLambertMaterial({ color, ...extra }) : mats[color] = mats[color] || new T.MeshLambertMaterial({ color }));
    // 가운데는 밝고 가장자리는 edge 색으로 물드는 재질 (게임 그림의 둥근 그라데이션)
    const round = (color, edge) => mats[color + edge] = mats[color + edge] || (() => {
      const m = new T.MeshLambertMaterial({ color }), e = new T.Color(edge);
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(vec3(${[e.r, e.g, e.b].map((x) => x.toFixed(4)).join()}), diffuseColor.rgb, smoothstep(.05, .85, abs(normalize(vNormal).z)));`); };
      m.customProgramCacheKey = () => color + edge;
      return m;
    })();
    // 위에서 아래로 색이 바뀌는 도형
    const fade2 = (geo, top, low) => {
      geo.computeBoundingBox();
      const { min, max } = geo.boundingBox, p = geo.attributes.position, a = new T.Color(top), b = new T.Color(low), col = new Float32Array(p.count * 3), x = new T.Color();
      for (let i = 0; i < p.count; i++) x.lerpColors(b, a, (p.getY(i) - min.y) / (max.y - min.y)).toArray(col, i * 3);
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      return geo;
    };
    const painted = matte('#ffffff', { vertexColors: true });
    const inkOf = {};
    const ink = (w) => {
      if (inkOf[w]) return inkOf[w];
      const m = new T.MeshBasicMaterial({ color: '#22172b', side: T.BackSide });
      m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); };
      m.customProgramCacheKey = () => 'ink' + w;
      return (inkOf[w] = m);
    };
    // 도형 하나를 만들어 parent에 붙인다. line = 외곽선 두께
    const add = (parent, geo, color, x = 0, y = 0, z = 0, line = 0) => {
      const m = new T.Mesh(geo, typeof color === 'string' ? matte(color) : color);
      m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
      if (line) m.add(new T.Mesh(geo, ink(line)));
      parent.add(m);
      return m;
    };
    const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const box = (a, b, c) => new T.BoxGeometry(a, b, c);
    const spin = (pts, n = 32) => new T.LatheGeometry(pts.map((q) => new T.Vector2(...q)), n);
    const ball = (q, d = 24) => new T.SphereGeometry(q, d, Math.round(d * 0.75));
    const tube = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n);
    const pill = (q, h) => new T.CapsuleGeometry(q, h, 6, 16);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    /* ---------- 빛과 하늘 ---------- */
    const hemi = new T.HemisphereLight('#ffffff', '#d5dfbe', 0.72), sun = new T.DirectionalLight('#fff3d6', 0.62);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
    scene.add(hemi, sun, sun.target);
    const royal = { value: 0 }; // 0 = 초록 지형의 낮, 1 = 왕실의 밤
    const sky = new T.Mesh(new T.SphereGeometry(120, 32, 20), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: { royal, uT: time },
      vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 v; uniform float royal, uT; float rnd(vec2 q){ return fract(sin(dot(q, vec2(12.99,78.23))) * 43758.5); }
        void main(){ float h = clamp(v.y * 1.6, 0., 1.); vec3 day = mix(vec3(.85,.95,.93), vec3(.42,.74,.95), pow(h, .7));
        vec3 night = mix(vec3(.62,.24,.66), vec3(.075,.03,.24), pow(h, .55)); vec2 q = vec2(atan(v.x, v.z) * 26., v.y * 34.), c = floor(q);
        night += step(.9, rnd(c)) * smoothstep(.16, 0., length(fract(q) - .5)) * (.6 + .4 * sin(uT * 3. + rnd(c + 3.) * 6.)) * step(.1, v.y);
        gl_FragColor = vec4(mix(day, night, royal), 1.); }`,
    }));
    scene.add(sky);
    const clouds = group(scene), puffy = new T.MeshBasicMaterial({ color: '#ffffff', fog: false });
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.283, g = group(clouds, Math.cos(a) * 78, 19 + rnd() * 12, Math.sin(a) * 78); g.rotation.y = -a + Math.PI / 2;
      for (let k = 0; k < 5; k++) { const m = new T.Mesh(ball(1, 14), puffy); m.position.set(k * 2.1 - 4, Math.sin(k * 0.78) * 1.5, 0); m.scale.set(2.3, 1.5 + rnd(), 1.4); g.add(m); }
    }

    /* ---------- 그림을 붙이는 도구 ---------- */
    const drawn = [];
    const paint = (w, h, draw, rx, ry) => { // 캔버스에 그려서 무늬로 쓴다
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'));
      const x = new T.CanvasTexture(cv); x.encoding = T.sRGBEncoding; x.anisotropy = 8; drawn.push(x);
      if (rx) { x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(rx, ry); }
      return x;
    };
    const words = (g, s, x, y, size, color, edge) => { g.font = `900 ${size}px 'Malgun Gothic', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (edge) { g.lineWidth = size * 0.2; g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); };
    const wingTex = paint(480, 304, () => {}), wing = new Image(); // 날개 코인은 게임 그림을 그대로 쓴다
    wing.onload = () => { wingTex.image.getContext('2d').drawImage(wing, 0, 0, 480, 304); wingTex.needsUpdate = true; };
    wing.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="304" viewBox="0 0 120 76">${Art.defs()}${Art.wingCoin()}</svg>`);
    const flat = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
    const label = (parent, tex, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), matte('#ffffff', { map: tex, transparent: true, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = Math.PI; parent.add(m); return m; };

    /* ---------- 초록 지형: 게임 맵과 같은 자리. 게임 화면은 -z 쪽에서 본 모습 ---------- */
    const EDGE = -5.5, TILE = 64 / 48; // 초록이 끝나는 줄, 무늬 한 칸
    const green = DATA.biomes[0], fire = DATA.biomes[1];
    const turf = paint(128, 128, (g) => { g.fillStyle = green.ground; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#49892a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.ellipse(64, 80, 20, 18, 0, Math.PI, Math.PI * 2); g.stroke(); }, 120 / TILE, 15.7 / TILE);
    flat(new T.PlaneGeometry(120, 15.7), matte('#ffffff', { map: turf }), 0, 0, EDGE + 7.85);
    if (!isRaid) flat(new T.PlaneGeometry(120, 60), matte(fire.ground), 0, 0, EDGE + 45.7);
    const stripes = paint(128, 64, (g) => { g.fillStyle = '#ffb01c'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#23263a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 0); g.lineTo(96, 64); g.lineTo(32, 64); g.fill(); }, 70, 1);
    flat(new T.PlaneGeometry(120, 0.7), matte('#ffffff', { map: stripes }), 0, 0.01, 10.2);

    const tree = group(scene, 0, 0, 4.4);
    const bark = fade2(spin([[1.02, 0], [0.8, 0.12], [0.68, 0.5], [0.62, 1.2], [0.66, 2.2]], 26), '#4a2614', '#6d3a20');
    add(tree, bark, painted); for (let i = 0; i < 9; i++) { const a = i * 0.7; add(tree, pill(0.028, 0.75), '#3a1d10', Math.sin(a) * 0.655, 0.75, Math.cos(a) * 0.655); }
    const crown = group(tree, 0, 1.2, 0);
    const shape = new T.SplineCurve([[0.01, 0], [0.85, 0.08], [1.6, 0.55], [2.15, 1.35], [2.3, 2.1], [2.1, 2.9], [1.8, 3.6], [1.6, 4.3], [1.2, 5], [0.65, 5.4], [0.01, 5.5]].map((q) => new T.Vector2(...q)));
    add(crown, new T.LatheGeometry(shape.getPoints(60), 56), round('#2bdc78', '#127a5a'));

    // 풀 포기와 흰 꽃 (게임 소품)
    const grassMat = matte('#ffffff', {}); // 다른 흰 재질과 섞이지 않게 따로 만든다
    grassMat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = time;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position;
        float ph = instanceMatrix[3].x * .9 + instanceMatrix[3].z * .7; transformed.x += sin(uT * 2.2 + ph) * .2 * position.y * position.y * 6.;`);
    };
    const blade = new T.ConeGeometry(0.035, 0.42, 5); blade.translate(0, 0.21, 0);
    const N = 90, grass = new T.InstancedMesh(blade, grassMat, N * 7), o = new T.Object3D(), tint = new T.Color();
    const free = () => { let x, z; do { x = -10 + rnd() * 20; z = EDGE + 0.4 + rnd() * 14.8; } while (Math.abs(x) < 1.2 || Math.hypot(x, z - 4.4) < 1.6 || (Math.abs(x) < 4.6 && Math.abs(z + 1.8) < 1.1)); return [x, z]; };
    for (let i = 0; i < N; i++) {
      const [x, z] = free();
      for (let k = 0; k < 7; k++) { const a = k * 0.9; o.position.set(x + Math.cos(a) * 0.07, 0, z + Math.sin(a) * 0.07); o.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); o.scale.setScalar(k ? 0.75 + rnd() * 0.4 : 1.15); o.updateMatrix(); grass.setMatrixAt(i * 7 + k, o.matrix); grass.setColorAt(i * 7 + k, tint.set(k % 2 ? '#3c8a24' : '#469a2b')); }
    }
    grass.receiveShadow = grass.castShadow = true; grass.frustumCulled = false; scene.add(grass);
    for (let i = 0; i < 34; i++) {
      const [x, z] = free(), f = group(scene, x, 0, z); f.rotation.x = -0.5;
      add(f, tube(0.016, 0.016, 0.34, 6), '#3c8a24', 0, 0.17, 0);
      for (let k = 0; k < 5; k++) add(f, ball(0.075, 10), '#ffffff', Math.cos(k * 1.257) * 0.1, 0.35, Math.sin(k * 1.257) * 0.1).scale.y = 0.6;
      add(f, ball(0.06, 10), '#ffd23b', 0, 0.38, 0);
    }

    // 레벨 TOP 10 판
    const board = group(scene, 3.1, 0, 5.6);
    for (const x of [-0.5, 0.5]) add(board, box(0.16, 0.5, 0.16), '#5a382a', x, 0.3, 0); add(board, box(1.7, 0.14, 0.5), '#4a2c22', 0, 0.07, 0);
    add(board, box(1.62, 1.24, 0.14), '#ffc21a', 0, 1.1, 0); add(board, box(2.2, 0.42, 0.18), '#ffc21a', 0, 1.95, 0);
    label(board, paint(300, 230, (g) => { g.fillStyle = '#111522'; g.fillRect(0, 0, 300, 230); words(g, '🏆', 150, 92, 100, '#ffc21a'); g.fillStyle = '#ffe9a8'; g.fillRect(75, 168, 150, 11); g.fillRect(98, 194, 104, 10); }), 1.5, 1.12, 0, 1.1, -0.08);
    label(board, paint(420, 74, (g) => { g.fillStyle = '#1a1d2a'; g.fillRect(0, 0, 420, 74); words(g, '레벨 TOP 10', 210, 40, 48, '#ffe9a8'); }), 2.1, 0.34, 0, 1.95, -0.1);

    // 코인 샵 표지판
    const shop = group(scene, -3.1, 0, 4.7);
    add(shop, tube(0.09, 0.1, 1.5, 12), '#6b3a1e', 0, 0.75, 0); add(shop, box(1.4, 0.46, 0.12), '#ffb52e', 0, 0.85, -0.08);
    label(shop, paint(280, 84, (g) => { g.fillStyle = '#7a3318'; g.fillRect(0, 0, 280, 84); words(g, '코인 샵', 140, 46, 52, '#ffe9a8'); }), 1.32, 0.38, 0, 0.85, -0.15);
    const wings = label(shop, wingTex, 2.3, 1.46, 0, 1.85, -0.08);

    // 인피니티 퓨즈
    const LINE = 0.028, fuse = group(scene, 3.7, 0, 1.2); fuse.scale.setScalar(0.8);
    const coinFace = paint(256, 256, (g) => {
      const f = g.createRadialGradient(118, 112, 8, 128, 128, 128); f.addColorStop(0, '#fff0a0'); f.addColorStop(0.5, '#ffcf33'); f.addColorStop(1, '#f0940f'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#8a4a06'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.stroke(); g.lineWidth = 19; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 92); g.bezierCurveTo(96, 50, 56, 66, 58, 92); g.bezierCurveTo(56, 118, 96, 134, 128, 92); g.bezierCurveTo(160, 50, 200, 66, 198, 92); g.bezierCurveTo(200, 118, 160, 134, 128, 92); g.stroke();
    });
    const coin3 = add(fuse, tube(0.7, 0.7, 0.24, 44), '#d9860f', 0, 1.75, 0.02, LINE); coin3.rotation.x = Math.PI / 2;
    const coinDisk = new T.Mesh(new T.CircleGeometry(0.69, 44), matte('#ffffff', { map: coinFace })); coinDisk.position.set(0, 1.75, -0.115); coinDisk.rotation.y = Math.PI; fuse.add(coinDisk);
    add(fuse, box(2.1, 1.55, 0.95), '#8a5a3c', 0, 0.86, 0, LINE); add(fuse, box(2.4, 0.22, 1.15), '#b07a50', 0, 1.7, 0, LINE);
    add(fuse, box(1.85, 0.2, 0.08), '#1d5a3c', 0, 1.42, -0.48, 0.02);
    ['#5fe07a', '#ff9d3a', '#b57bf0', '#ffd84a', '#7cc7ff', '#ff6f8f'].forEach((k, i) => add(fuse, ball(0.065, 14), new T.MeshBasicMaterial({ color: k }), 0.75 - i * 0.3, 1.42, -0.54, 0.012));
    for (const x of [-0.5, 0.5]) { add(fuse, box(0.8, 1.05, 0.08), '#2c7a48', x, 0.7, -0.48, 0.02); for (let i = 0; i < 5; i++) add(fuse, box(0.66, 0.09, 0.07), '#7fdc8c', x, 0.3 + i * 0.2, -0.53, 0.01); }
    add(fuse, box(0.2, 1.12, 0.14), '#b98058', 0, 0.7, -0.5, 0.02); add(fuse, ball(0.1, 16), '#ffcf33', 0, 0.72, -0.62, 0.018);
    for (const x of [-0.98, 0.98]) for (const y of [0.25, 1.15]) add(fuse, ball(0.06, 10), '#9aa1b5', x, y, -0.48, 0.012);
    const crate = group(fuse, 1.55, 0, 0.05);
    add(crate, box(0.75, 0.85, 0.7), '#8a5a3c', 0, 0.45, 0, LINE); add(crate, box(0.88, 0.17, 0.82), '#b07a50', 0, 0.93, 0, LINE); add(crate, box(0.5, 0.26, 0.05), '#16505f', 0, 0.58, -0.36, 0.015); add(crate, box(0.34, 0.035, 0.03), new T.MeshBasicMaterial({ color: '#6ff0ff' }), 0, 0.58, -0.39);
    for (const x of [-0.24, 0.24]) { add(crate, tube(0.022, 0.022, 0.62, 8), '#3a2b3f', x, 1.3, 0); add(crate, ball(0.055, 12), '#ff6f5a', x, 1.62, 0, 0.012); }
    const flag = add(crate, box(0.34, 0.2, 0.02), '#6fd84f', 0.06, 1.46, 0, 0.012);
    add(fuse, box(1.75, 0.3, 0.05), '#141824', 0, 0.2, -0.86, 0); label(fuse, paint(350, 60, (g) => { g.fillStyle = '#141824'; g.fillRect(0, 0, 350, 60); words(g, '인피니티 퓨즈', 175, 32, 42, '#ffffff'); }), 1.75, 0.3, 0, 0.2, -0.89);

    // 손님 줄 옆 상점 집
    const home = group(scene, -2.45, 0, -2); home.scale.setScalar(0.92);
    add(home, box(2.3, 1.7, 1.3), '#f3dcae', 0, 0.85, 0.1, LINE); add(home, box(0.3, 0.9, 0.3), '#8d6a58', -0.75, 2.6, 0.3, LINE);
    const roof = add(home, new T.CylinderGeometry(1.15, 1.95, 0.95, 4, 1), '#c9472f', 0, 2.35, 0.1, LINE); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.72;
    add(home, box(0.62, 1.05, 0.08), '#8a4a22', -0.55, 0.53, -0.57, 0.02); add(home, ball(0.05, 10), '#ffcf33', -0.75, 0.55, -0.64);
    add(home, box(0.95, 0.62, 0.06), '#6b3a1e', 0.5, 0.75, -0.56, 0.02); for (const x of [-0.22, 0.22]) add(home, box(0.38, 0.5, 0.04), '#8fdcff', 0.5 + x, 0.75, -0.6);
    for (let i = 0; i < 7; i++) add(home, box(0.35, 0.12, 0.6), i % 2 ? '#fff6e2' : '#ff5a4a', -1.05 + i * 0.35, 1.45, -0.8, 0.015).rotation.x = -0.45;
    add(home, box(1.6, 0.56, 0.1), '#ffb52e', 0, 2.25, -1.05, 0.02);
    label(home, paint(300, 100, (g) => { g.fillStyle = '#7a3318'; g.fillRect(0, 0, 300, 100); words(g, '상점', 150, 54, 70, '#ffe9a8'); }), 1.48, 0.46, 0, 2.25, -1.12);

    /* ---------- 뒤쪽: 보라 타일과 레드카펫, 그리고 왕실 ---------- */
    const GOLD = '#ffb01c', gold = round('#ffd257', '#d97a0c');
    const floorTex = paint(112, 84, (g) => { g.fillStyle = '#3f1c8f'; g.fillRect(0, 0, 112, 84); g.strokeStyle = '#6b49bd'; g.lineWidth = 3; g.strokeRect(0, 0, 112, 84); }, 90 / 1.17, 60 / 0.875);
    const POOL = new T.Vector2(0, -21.4), POOL_R = 9;
    const tiles = new T.Shape(); tiles.moveTo(-45, -30); tiles.lineTo(45, -30); tiles.lineTo(45, 30); tiles.lineTo(-45, 30); tiles.lineTo(-45, -30);
    tiles.holes.push(new T.Path().absarc(POOL.x, -(POOL.y - (EDGE - 30)), POOL_R, 0, Math.PI * 2, true));
    const tileGeo = new T.ShapeGeometry(tiles, 72), uv = tileGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 45) / 90, (uv.getY(i) + 30) / 60);
    flat(tileGeo, matte('#ffffff', { map: floorTex }), 0, 0, EDGE - 30);
    add(scene, box(120, 0.14, 0.26), GOLD, 0, 0.03, EDGE);
    const carpet = paint(330, 640, (g) => { g.fillStyle = '#c42532'; g.fillRect(0, 0, 330, 640); g.fillStyle = '#a51d27'; for (let y = 0; y < 640; y += 40) g.fillRect(0, y, 330, 20); g.fillStyle = GOLD; g.fillRect(0, 0, 14, 640); g.fillRect(316, 0, 14, 640); g.fillStyle = '#ffd98a'; g.fillRect(20, 0, 4, 640); g.fillRect(306, 0, 4, 640); g.translate(165, 90); words(g, '트리버스터2', 0, 16, 46, '#ffd23b', '#5e0f16'); });
    flat(new T.PlaneGeometry(3.3, 6.3), matte('#ffffff', { map: carpet }), 0, 0.016, EDGE - 3.3).rotation.z = Math.PI;

    const rising = []; // 왕실로 바뀔 때 바닥에서 솟아오르는 것들
    const rise = (x, z, wait, tall) => { const g = group(scene, x, 0, z); rising.push([g, wait, tall]); return g; };
    const marble = round('#fbf6ff', '#a88fe0');
    const pillar = (x, z, wait, h = 5.2) => {
      const g = rise(x, z, wait, h + 1.4);
      add(g, box(1, 0.3, 1), gold, 0, 0.15, 0); add(g, tube(0.33, 0.38, h, 20), marble, 0, h / 2 + 0.3, 0);
      for (let k = 0; k < 8; k++) add(g, tube(0.045, 0.05, h - 0.3, 6), '#e3d6ff', Math.cos(k * 0.785) * 0.34, h / 2 + 0.3, Math.sin(k * 0.785) * 0.34);
      add(g, spin([[0.36, 0], [0.4, 0.1], [0.55, 0.32], [0.55, 0.42], [0, 0.42]], 22), gold, 0, h + 0.2, 0); add(g, ball(0.27, 18), glow, 0, h + 0.88, 0);
      return g;
    };
    const glow = new T.MeshBasicMaterial({ color: '#ffe59a' });
    const haloTex = paint(64, 64, (g) => { const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,220,130,.85)'); f.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); });
    const halo = (g, y, q) => { const m = new T.Sprite(new T.SpriteMaterial({ map: haloTex, blending: T.AdditiveBlending, depthWrite: false })); m.position.y = y; m.scale.setScalar(q); g.add(m); };
    const crest = paint(200, 340, (g) => { g.fillStyle = '#b3202d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(200, 0); g.lineTo(200, 270); g.lineTo(100, 336); g.lineTo(0, 270); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 14; g.stroke(); g.beginPath(); g.arc(100, 130, 58, 0, 7); g.fillStyle = '#ffcf33'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#8a4a06'; g.stroke(); words(g, '∞', 100, 126, 104, '#8a4a06'); });
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
      const g = pillar(k * 3.5, -7.4 - i * 1.75, i * 0.09); halo(g, 6.1, 2.6);
      if (i < 3) { const b = label(g, crest, 0.95, 1.6, -k * 0.02, 3.3, -0.88); b.rotation.y = -k * Math.PI / 2; add(g, box(0.09, 0.09, 1.5), gold, 0, 4.15, -0.88); }
    }
    const ring = [];
    for (let i = 0; i < 9; i++) { const a = -0.15 - i / 8 * (Math.PI - 0.3), g = pillar(POOL.x + Math.cos(a) * 11.4, POOL.y + Math.sin(a) * 11.4, 0.3 + i * 0.03, 6.4); halo(g, 7.3, 3.2); ring.push(g); }
    // 궁전: 가운데 큰 문, 창문, 탑
    const palace = rise(0, -37, 0.12, 17), wall = round('#5b35b8', '#371a82');
    const lit = paint(120, 200, (g) => { const f = g.createLinearGradient(0, 0, 0, 200); f.addColorStop(0, '#fff3b8'); f.addColorStop(1, '#ff9d3a'); g.fillStyle = f; g.beginPath(); g.arc(60, 60, 54, Math.PI, 0); g.lineTo(114, 196); g.lineTo(6, 196); g.fill(); g.strokeStyle = '#7a4a10'; g.lineWidth = 8; g.stroke(); g.beginPath(); g.moveTo(60, 6); g.lineTo(60, 196); g.moveTo(6, 100); g.lineTo(114, 100); g.stroke(); });
    const windowAt = (g, x, y, z, q) => { const m = new T.Mesh(new T.PlaneGeometry(q, q * 1.67), new T.MeshBasicMaterial({ map: lit, transparent: true, fog: false })); m.position.set(x, y, z); g.add(m); };
    add(palace, box(30, 9, 3), wall, 0, 4.5, 0); add(palace, box(30.6, 0.6, 3.6), gold, 0, 9, 0); add(palace, box(10, 13, 4), wall, 0, 6.5, 0.4); add(palace, box(10.6, 0.6, 4.6), gold, 0, 13, 0.4);
    for (let i = 0; i < 13; i++) add(palace, box(1.2, 1, 3), wall, -14.4 + i * 2.4, 9.7, 0);
    for (const x of [-11.5, -7.6, 7.6, 11.5]) windowAt(palace, x, 5, 1.56, 2); for (const x of [-3, 0, 3]) windowAt(palace, x, 9, 2.46, x ? 1.8 : 2.4); windowAt(palace, 0, 3.2, 2.46, 3.8);
    for (const x of [-15, -5.6, 5.6, 15]) {
      const h = Math.abs(x) > 9 ? 13 : 16; add(palace, tube(1.75, 1.9, h, 24), wall, x, h / 2, 1.4); add(palace, tube(2.05, 2.05, 0.6, 24), gold, x, h, 1.4); add(palace, new T.ConeGeometry(2.3, 4.6, 24), round('#e0394a', '#8a1626'), x, h + 2.6, 1.4); add(palace, ball(0.35, 14), gold, x, h + 5.1, 1.4); windowAt(palace, x, h - 3, 3.25, 1.2);
    }
    const bigCoin = new T.Mesh(new T.CircleGeometry(1.7, 44), matte('#ffffff', { map: coinFace, emissive: '#7a4a00' })); bigCoin.position.set(0, 14.8, 2.5); palace.add(bigCoin); const hoop = new T.Mesh(new T.TorusGeometry(1.75, 0.2, 12, 44), gold); hoop.position.copy(bigCoin.position); palace.add(hoop);

    /* ---------- 왕실 연못 ---------- */
    const brim = add(scene, new T.TorusGeometry(POOL_R + 0.1, 0.24, 14, 90), gold, POOL.x, 0.06, POOL.y); brim.rotation.x = Math.PI / 2;
    const water = flat(new T.CircleGeometry(POOL_R, 80), new T.ShaderMaterial({
      uniforms: { uT: time, royal, hit: { value: new T.Vector3(0, 0, -1) } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float uT, royal; uniform vec3 hit;
        vec2 h2(vec2 q){ return fract(sin(vec2(dot(q, vec2(127.1,311.7)), dot(q, vec2(269.5,183.3)))) * 43758.5453); }
        float cell(vec2 x){ vec2 n = floor(x), f = fract(x); float a = 8., b = 8.;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = h2(n + g); o = .5 + .42 * sin(uT * .9 + 6.283 * o); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
          return b - a; }
        void main(){ float r = length(p) / ${POOL_R.toFixed(1)};
          vec3 c = mix(vec3(.10,.36,.80), vec3(.20,.78,.92), smoothstep(.35, 1., r));
          c = mix(c, vec3(.72,.42,.92), smoothstep(-1., 9., p.y) * .5 * royal);
          float gl = exp(-p.x * p.x * .16) * smoothstep(-6., 8., p.y); c += vec3(1.,.72,.3) * gl * royal * (.35 + .25 * sin(p.y * 7. - uT * 2.6 + sin(p.x * 3. + uT)));
          float w = cell(p * 1.15 + vec2(uT * .12, 0.)); c = mix(vec3(.78,.97,1.), c, smoothstep(.03, .12, w) * .5 + .5);
          c += vec3(1.,.95,.75) * smoothstep(.93, 1., sin(p.x * 3.1 + uT * 1.7) * sin(p.y * 5.3 - uT * 2.1)) * .5;
          c = mix(c, vec3(1.), step(.955 + sin(atan(p.y, p.x) * 22. + uT * 1.4) * .006, r) * .7);
          if (hit.z >= 0.) { float d = length(p - hit.xy), q = hit.z * 2.2; for (int k = 0; k < 3; k++) { float s = q - float(k) * .55; if (s > 0.) c = mix(c, vec3(1.), smoothstep(.09, .02, abs(d - s)) * max(0., 1. - s / 4.)); } }
          gl_FragColor = vec4(c, 1.); }`,
    }), POOL.x, -0.1, POOL.y);
    for (let i = 0; i < 4; i++) add(scene, box(2, 0.14, 0.62), i % 2 ? '#e9e0ff' : '#cbbcf2', 0, 0.09, -12 - i * 0.63); // 대리석 선착장
    add(scene, box(1.2, 0.02, 2.5), '#c42532', 0, 0.17, -12.95);
    for (const x of [-1, 1]) for (const z of [-11.8, -14.1]) { add(scene, tube(0.11, 0.13, 0.9, 14), marble, x, 0.4, z); add(scene, ball(0.17, 16), gold, x, 0.95, z); }
    const pads = [[-3.4, -16, 0.62], [-2.4, -16.9, 0.42], [3.2, -16.6, 0.66], [4.4, -17.6, 0.46], [-4.6, -19.4, 0.6], [3.9, -21, 0.5]].map(([x, z, q], i) => {
      const g = group(scene, x, -0.06, z); add(g, new T.CylinderGeometry(q, q, 0.04, 22, 1, false, 0.3, 5.7), '#35b06a', 0, 0, 0);
      if (i % 2 === 0) for (let k = 0; k < 6; k++) { const m = add(g, ball(0.1, 10), '#ff9fd8', Math.cos(k * 1.05) * 0.1, 0.1, Math.sin(k * 1.05) * 0.1); m.scale.set(0.7, 1.4, 0.7); }
      return g;
    });

    /* ---------- 햇살과 반짝이 ---------- */
    const shaftMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: time },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 u; uniform float uT; void main(){ float a = smoothstep(0., .5, u.x) * smoothstep(1., .5, u.x) * smoothstep(0., .35, u.y) * (.13 + .04 * sin(uT + u.x * 5.)); gl_FragColor = vec4(1., .93, .68, a); }' });
    const shafts = [];
    for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.PlaneGeometry(0.9 + (i % 2) * 0.6, 8.5), shaftMat); m.position.set(-3 + i * 1.5, 4.4, -17 - i * 0.5); m.rotation.z = 0.32; m.visible = false; shafts.push(m); scene.add(m); }
    const dots = new Float32Array(150 * 3); for (let i = 0; i < 150; i++) dots.set([-8 + rnd() * 17, 0.3 + rnd() * 4, 6 - rnd() * 30], i * 3);
    const dotGeo = new T.BufferGeometry(); dotGeo.setAttribute('position', new T.BufferAttribute(dots, 3));
    scene.add(new T.Points(dotGeo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: time },
      vertexShader: 'uniform float uT; varying float a; void main(){ vec3 q = position; q.x += sin(uT * .6 + q.z * 2.) * .5; q.y += sin(uT * .8 + q.x * 3.) * .3; a = .35 + .65 * sin(uT * 2. + position.x * 9.); vec4 m = modelViewMatrix * vec4(q, 1.); gl_PointSize = min(11., 42. / max(1., -m.z)); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .95, .6, max(0., a) * smoothstep(.5, .05, d)); }' })));

    /* ---------- 등장인물 ---------- */
    const blackGloss = (parent, q, x, y, z) => { const e = add(parent, ball(q, 14), '#17121f', x, y, z, 0); const w = new T.Mesh(ball(q * 0.36, 8), new T.MeshBasicMaterial({ color: '#ffffff' })); w.position.set(q * 0.3, q * 0.42, q * 0.72); e.add(w); e.scale.z = 0.6; return e; };
    const limb = (parent, x, y, z, q, len, color, tip, tipQ, edge = 0) => { // 어깨나 골반을 축으로 도는 팔다리
      const g = group(parent, x, y, z); add(g, pill(q, len), color, 0, -len / 2, 0, edge); const end = add(g, ball(tipQ, 16), tip, 0, -len - q * 0.4, 0, edge); g.tip = end; g.len = len + q * 0.4; return g;
    };
    // 게임 속 농부와 손님: 둥근 머리, 위아래로 색이 바뀌는 몸, 크림색 팔, 남색 다리
    const skin = round('#fff3cf', '#f0b850');
    function person(topColor, lowColor, headR) {
      const root = group(scene), hip = group(root, 0, 0.42, 0);
      const legs = [-1, 1].map((k) => { const l = limb(hip, k * 0.13, 0.04, 0, 0.085, 0.28, '#2a3348', '#2a3348', 0.1); l.tip.scale.set(1, 0.7, 1.4); l.tip.position.z = 0.04; return l; });
      const chest = group(hip);
      add(chest, fade2(pill(0.25, 0.32), topColor, lowColor), painted, 0, 0.3, 0).scale.set(1.08, 1, 0.88);
      const arms = [-1, 1].map((k) => limb(chest, k * 0.33, 0.5, 0, 0.075, 0.27, '#ffdc94', '#ffdc94', 0.095));
      const head = group(chest, 0, 0.6, 0);
      add(head, ball(headR, 34), skin, 0, headR * 0.86, 0);
      return { root, hip, chest, head, arms, legs };
    }
    function makeFarmer(shirt = '#d9503f', pants = '#2f4a80', hatLow = '#8a4a16', hatTop = '#a35a1e', band = '#5e2f0c') {
      const f = person(shirt, pants, 0.35), { head } = f;
      f.eyes = [-1, 1].map((k) => { const e = add(head, ball(0.05, 14), '#111111', k * 0.115, 0.31, 0.325); e.scale.z = 0.5; return e; });
      f.brows = [-1, 1].map((k) => { const b = add(head, pill(0.014, 0.07), '#5e2f0c', k * 0.115, 0.4, 0.315); b.rotation.z = Math.PI / 2; return b; });
      f.mouth = add(head, ball(0.055, 14), '#8c2433', 0, 0.17, 0.322); f.mouth.scale.set(1, 0.4, 0.4);
      f.hat = group(head, 0, 0.5, -0.02); f.hat.rotation.x = -0.08;
      add(f.hat, spin([[0, 0], [0.32, 0], [0.5, 0.01], [0.56, 0.05], [0.55, 0.08], [0.48, 0.055], [0.3, 0.05], [0, 0.05]], 36), hatLow);
      add(f.hat, spin([[0.31, 0], [0.305, 0.12], [0.27, 0.25], [0.16, 0.31], [0, 0.32]], 32), hatTop, 0, 0.03, 0); add(f.hat, tube(0.316, 0.32, 0.08, 32), band, 0, 0.09, 0);
      return f;
    }
    // 안경 쓴 손님 다섯 명이 퓨즈 머신 앞에 줄 서 있다
    const guests = ['#7cc7ff', '#c9a0ff', '#8fe08a', '#ff9fc4', '#ffd45e'].map((col, i) => {
      const f = person(col, col, 0.42), { head } = f;
      f.root.position.set(0.95 + i * 0.8, 0, -1.8); f.root.rotation.y = Math.PI;
      for (const k of [-1, 1]) { const g = add(head, new T.TorusGeometry(0.135, 0.028, 10, 26), '#1c1c28', k * 0.165, 0.38, 0.4); const w = add(head, ball(0.128, 18), '#ffffff', k * 0.165, 0.38, 0.375); w.scale.z = 0.3; add(head, ball(0.045, 10), '#111111', k * 0.165, 0.37, 0.42); g.castShadow = false; }
      const smile = add(head, new T.TorusGeometry(0.075, 0.017, 8, 16, Math.PI), '#7a3a1a', 0, 0.19, 0.385); smile.rotation.z = Math.PI;
      if (i === 2) { add(head, spin([[0, 0], [0.34, 0], [0.34, 0.05], [0, 0.05]], 28), '#6fbf6b', 0, 0.68, 0); add(head, ball(0.25, 20), '#6fbf6b', 0, 0.72, 0); } else for (const k of [-1, 1]) { const h = add(head, pill(0.026, 0.17), '#5e2f0c', k * 0.05, 0.82, 0); h.rotation.z = -0.5 * k - 0.15; }
      return f;
    });
    function makeHoney() {
      const root = group(scene), hip = group(root, 0, 0.3, 0);
      const legs = [-1, 1].map((k) => { const l = limb(hip, k * 0.17, 0.02, 0, 0.055, 0.15, '#5a3417', '#5a3417', 0.085, 0.018); l.tip.scale.set(1, 0.7, 1.4); return l; });
      const chest = group(hip);
      const pot = [[0, 0], [0.3, 0.01], [0.44, 0.12], [0.5, 0.32], [0.47, 0.52], [0.37, 0.68], [0.34, 0.74], [0, 0.74]].map((q) => new T.Vector2(...q));
      add(chest, new T.LatheGeometry(pot, 36), round('#ffb63d', '#d97f12'), 0, 0, 0, 0.028);
      const rim = add(chest, new T.TorusGeometry(0.36, 0.062, 12, 34), '#ffe3a0', 0, 0.74, 0, 0.018); rim.rotation.x = Math.PI / 2;
      const syrup = '#ffc928'; const dome = add(chest, ball(0.335, 26), syrup, 0, 0.75, 0, 0.012); dome.scale.y = 0.38;
      [[0.35, 0.2, 0.16], [1.2, 0.12, 0.1], [2.1, 0.26, 0.2], [3.1, 0.15, 0.12], [4.3, 0.22, 0.18], [5.4, 0.12, 0.1]].forEach(([a, len]) => { const m = add(chest, pill(0.062, len), syrup, Math.sin(a) * 0.41, 0.7 - len / 2, Math.cos(a) * 0.41, 0.01); m.rotation.set(-0.2 * Math.cos(a), 0, 0.2 * Math.sin(a)); });
      const head = group(chest);
      const eyes = [-1, 1].map((k) => blackGloss(head, 0.062, k * 0.15, 0.4, 0.47));
      for (const k of [-1, 1]) { const b = new T.Mesh(ball(0.055, 12), new T.MeshBasicMaterial({ color: '#ff7f6a', transparent: true, opacity: 0.6 })); b.position.set(k * 0.25, 0.3, 0.43); b.scale.set(1, 0.6, 0.4); head.add(b); }
      const mouth = add(head, ball(0.07, 14), '#8c2433', 0, 0.28, 0.48, 0); mouth.scale.set(1, 0.4, 0.4);
      const arms = [-1, 1].map((k) => limb(chest, k * 0.47, 0.44, 0, 0.048, 0.24, '#5a3417', '#fff3dc', 0.085, 0.018));
      return { root, hip, chest, head, arms, legs, mouth, eyes };
    }
    const farmer = makeFarmer(), honey = makeHoney();
    [farmer, ...guests].forEach((f) => f.head.traverse((m) => { m.castShadow = m.receiveShadow = false; })); // 모자 그림자가 얼굴을 덮지 않게
    const HONEY = [2, -4.25];
    honey.root.position.set(HONEY[0], 0, HONEY[1]);

    /* ---------- 낚싯대, 줄, 찌 ---------- */
    const rod = group(scene), ROD = 2.5;
    add(rod, tube(0.034, 0.04, 0.42, 12), '#7a2f22', 0, 0, 0, 0.012);
    add(rod, tube(0.009, 0.026, ROD - 0.2, 10), '#e8b04a', 0, ROD / 2 + 0.1, 0, 0.009);
    const reel = add(rod, tube(0.085, 0.085, 0.07, 18), '#cfd9e0', 0, 0.27, 0.075, 0.012); reel.rotation.z = Math.PI / 2;
    [0.8, 1.4, 2, ROD].forEach((y) => add(rod, new T.TorusGeometry(0.026, 0.007, 6, 14), '#cfd9e0', 0, y, 0.028, 0));
    const bobber = group(scene); add(bobber, ball(0.085, 18), '#ff4d4d', 0, 0.03, 0, 0.014); const half = add(bobber, ball(0.087, 18), '#ffffff', 0, 0.012, 0, 0); half.scale.y = 0.72; add(bobber, tube(0.012, 0.012, 0.16, 6), '#22172b', 0, 0.15, 0, 0);
    const lineGeo = new T.BufferGeometry(); lineGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(25 * 3), 3));
    const string = new T.Line(lineGeo, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })); string.frustumCulled = false; scene.add(string);
    const splashMat = new T.MeshBasicMaterial({ color: '#f2fdff' });
    const drops = Array.from({ length: 22 }, (_, i) => { const m = new T.Mesh(ball(0.05 + (i % 3) * 0.022, 8), splashMat); scene.add(m); return m; });
    const dust = Array.from({ length: 22 }, () => { const m = new T.Mesh(ball(0.15, 10), new T.MeshBasicMaterial({ color: '#f3dfb4', transparent: true })); scene.add(m); return m; });

    /* ---------- 움직임 ---------- */
    const v3 = (x, z) => new T.Vector3(x, 0, z);
    const toHoney = new T.CatmullRomCurve3([v3(0, 1.9), v3(-0.15, 0), v3(-0.05, -2.2), v3(0.8, -4.1)]);
    const toLake = new T.CatmullRomCurve3([v3(0.8, -4.1), v3(0.3, -5), v3(0, -6.6), v3(0, -9.4), v3(0, -13.7)]);
    const RUN = [[toHoney, 4.8, 6.75], [toLake, 9.1, 12]];
    const place = (t) => {
      const [path, a, b] = t < 9 ? RUN[0] : RUN[1], k = ease(seg(t, a, b));
      const pos = path.getPointAt(k), d = path.getTangentAt(Math.min(0.999, Math.max(0.001, k)));
      return { pos, turn: Math.atan2(d.x, d.z), moving: t > a && t < b ? Math.sin(Math.PI * seg(t, a, b)) ** 0.4 : 0 };
    };
    const deck = (z) => 0.17 * seg(z, -11.3, -11.75); // 선착장 위는 조금 높다
    const mixTurn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
    const stamps = []; RUN.forEach(([, a, b]) => { for (let t = a + 0.15; t < b - 0.1; t += 0.22) stamps.push(t); });
    const hands = [new T.Object3D(), new T.Object3D()];
    honey.arms[0].add(hands[0]); farmer.arms[1].add(hands[1]);
    hands[0].position.y = -honey.arms[0].len; hands[1].position.y = -farmer.arms[1].len;
    const pa = new T.Vector3(), pb = new T.Vector3(), qa = new T.Quaternion(), qb = new T.Quaternion(), tip = new T.Vector3(), TARGET = new T.Vector3(-0.7, -0.04, -18.6);

    const tone = new T.Color();
    // 줄: 낚싯대 끝에서 찌까지. sag = 처지는 정도
    function hangLine(sag) {
      const arr = lineGeo.attributes.position;
      for (let i = 0; i < 25; i++) { const q = i / 24; arr.setXYZ(i, lerp(tip.x, bobber.position.x, q), lerp(tip.y, bobber.position.y + 0.2, q) - Math.sin(q * Math.PI) * sag, lerp(tip.z, bobber.position.z, q)); }
      arr.needsUpdate = true;
    }
    // q = 0이면 초록 지형의 낮, 1이면 왕실의 밤
    function mood(q) {
      royal.value = q; clouds.visible = q < 0.5; shafts.forEach((m) => { m.visible = q > 0; });
      hemi.color.set('#ffffff').lerp(tone.set('#d9c4ff'), q); hemi.groundColor.set('#d5dfbe').lerp(tone.set('#a97fe0'), q); hemi.intensity = lerp(0.72, 0.84, q);
      sun.color.set('#fff3d6').lerp(tone.set('#ffd08a'), q); scene.fog.color.set('#d9f3e4').lerp(tone.set('#8a4bb0'), q); scene.fog.far = lerp(80, 120, q);
    }
    function pose(t) {
      time.value = t;
      clouds.position.x = t * 0.35;
      crown.rotation.z = Math.sin(t * 1.3) * 0.02; crown.rotation.x = Math.cos(t * 1.1) * 0.012; wings.position.y = 1.85 + Math.sin(t * 2.4) * 0.05; flag.rotation.y = Math.sin(t * 5) * 0.2;
      guests.forEach((f, i) => { // 손님들은 까딱거리다가 낚싯대를 뺏기는 걸 보고 놀란다
        const wow = seg(t, 7.1, 7.3) * (1 - seg(t, 8.6, 9)); f.hip.position.y = 0.42 + Math.abs(Math.sin(t * 9 + i)) * 0.16 * wow; f.chest.rotation.z = Math.sin(t * 2.2 + i * 1.3) * 0.045;
        f.arms.forEach((a, k) => { a.rotation.set(-2.5 * wow, 0, (k ? 1 : -1) * (0.16 + 0.3 * wow)); });
      });
      // 레드카펫을 밟는 순간 왕실로 확 바뀐다
      const q0 = seg(t, ROYAL, ROYAL + 0.18); mood(q0);
      rising.forEach(([g, wait, tall]) => { const a = seg(t, ROYAL + wait, ROYAL + wait + 0.55); g.visible = a > 0; g.position.y = -tall * (1 - back(a)); });
      pads.forEach((g, i) => { g.position.y = -0.06 + Math.sin(t * 1.5 + i) * 0.015; });

      // 농부
      const { pos, turn, moving } = place(t), step = t * 14.5;
      const talk = t > 2.5 && t < 4.3, grab = seg(t, 6.75, 7.05), cheer = seg(t, 7.35, 7.65) * (1 - seg(t, 8.7, 9)), cast = seg(t, 12.05, 12.2);
      let face = mixTurn(Math.PI + lerp(-0.35, 0, ease(seg(t, 1.9, 2.4))), turn, ease(seg(t, 4.6, 4.85)));
      if (t > 6.5 && t < 9.2) face = mixTurn(mixTurn(turn, Math.PI / 2 + 0.5, ease(seg(t, 6.5, 6.75))), turn, ease(seg(t, 9, 9.2)));
      if (t > 7.35 && t < 9) face = mixTurn(face, Math.PI - 0.1, ease(seg(t, 7.35, 7.65)) * (1 - ease(seg(t, 8.6, 8.9))));
      if (t > 12) face = Math.PI;
      farmer.root.position.set(pos.x, deck(pos.z), pos.z); farmer.root.rotation.y = face;
      const breathe = Math.sin(t * 3) * 0.012, hop = Math.abs(Math.sin(step)) * 0.09 * moving + Math.abs(Math.sin(t * 9)) * 0.13 * cheer * (1 - seg(t, 8.2, 8.7));
      farmer.hip.position.y = 0.42 + hop; farmer.hip.rotation.x = 0.2 * moving; farmer.chest.scale.set(1 - breathe, 1 + breathe * 1.5, 1 - breathe);
      farmer.legs.forEach((l, i) => { l.rotation.x = Math.sin(step + i * Math.PI) * 0.95 * moving; });
      const point = ease(seg(t, 2.6, 2.95)) * (1 - ease(seg(t, 4.3, 4.6)));
      const [al, ar] = farmer.arms;
      al.rotation.set(-Math.sin(step) * 0.9 * moving + lerp(0, -1.5 + Math.sin(t * 12) * 0.12, point), 0, lerp(-0.18, -0.35, point) - cheer * 0.7);
      // 오른팔: 낚싯대를 잡고, 자랑하고, 들고 뛰고, 뒤로 젖혔다가 휘두른다
      const have = seg(t, 6.85, 7.05), wind = ease(seg(t, 12.2, 12.75)), swing = back(ease(seg(t, 12.85, 13.1)));
      let arm = lerp(Math.sin(step) * 0.9 * moving, -1.45, Math.max(ease(grab) * (1 - seg(t, 9, 9.2)), 0)); let lean = 0.35;
      if (have) { arm = lerp(-1.45, -2.75, ease(cheer)); lean = lerp(0.35, 0.05, cheer); }
      if (t > 9) { arm = lerp(arm, -0.75 + Math.sin(step) * 0.18 * moving, ease(seg(t, 9, 9.25))); lean = lerp(0.3, 1.2, ease(seg(t, 9.1, 9.6)) * (1 - ease(seg(t, 11.7, 12)))) + Math.sin(step * 2) * 0.05 * moving; }
      if (cast) { arm = lerp(lerp(arm, -2.7, wind), -1.35, swing); lean = lerp(lerp(lean, -1.05, wind), 0.95, swing); }
      ar.rotation.set(arm, 0, 0.12 + cheer * 0.25);
      farmer.chest.rotation.x = -0.18 * wind + 0.34 * swing * wind; farmer.chest.rotation.y = 0.25 * wind * (1 - swing);
      hands[1].rotation.x = lean - arm - farmer.chest.rotation.x - farmer.hip.rotation.x;
      farmer.head.rotation.set(0.04 * Math.sin(t * 2) + 0.05 * moving, lerp(0, -0.35 * Math.sin(t * 2.4), 1 - seg(t, 1.6, 2)) + (talk ? Math.sin(t * 5) * 0.07 : 0), talk ? 0.12 : 0.03 * Math.sin(t * 1.6));
      farmer.hat.position.y = 0.5 + hop * 0.25;
      const blink = (o2, k) => (Math.sin(t * 1.9 + k) > 0.985 ? 0.1 : o2);
      farmer.eyes.forEach((e) => { e.scale.y = blink(1, 0); });
      farmer.brows.forEach((b, i) => { b.position.y = 0.4 + point * 0.035; b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (0.25 * point - 0.1); });
      const chat = talk || (t > 9.5 && t < 10.8) ? 0.35 + Math.abs(Math.sin(t * 13)) * 0.8 : cheer || t > 13.1 ? 1 : 0.22;
      farmer.mouth.scale.set(cheer || t > 13.1 ? 1.25 : 1, chat, 0.4);

      // 꿀단지: 콧노래를 부르다가 뺏기고 펄쩍 뛴다
      const shock = seg(t, 7.05, 7.15), chase = seg(t, 9, 9.3);
      honey.root.rotation.y = mixTurn(mixTurn(Math.PI + 0.35, -Math.PI / 2 - 0.75, ease(seg(t, 6.2, 6.7))), Math.PI + 0.7, ease(chase));
      const bounce = shock * (Math.max(0, Math.sin(seg(t, 7.05, 7.5) * Math.PI)) * 0.42 + Math.abs(Math.sin(t * 11)) * 0.1);
      const squash = shock ? 1 + Math.sin(seg(t, 7.05, 7.9) * Math.PI * 4) * 0.13 * (1 - seg(t, 7.05, 7.9)) : 1 + Math.sin(t * 5) * 0.02;
      honey.hip.position.y = 0.3 + bounce; honey.hip.rotation.z = shock ? Math.sin(t * 20) * 0.05 : Math.sin(t * 2.5) * 0.06;
      honey.chest.scale.set(2 - squash, squash, 2 - squash);
      honey.eyes.forEach((e) => { const k = 1 + shock * 0.55; e.scale.set(k, blink(k, 2), 0.6); });
      honey.mouth.scale.set(1 + shock * 0.35, shock ? 0.9 + Math.abs(Math.sin(t * 15)) * 0.7 : 0.4, 0.4);
      const [hl, hr] = honey.arms;
      hl.rotation.set(lerp(-1.25, -2.7 + Math.sin(t * 22) * 0.25, shock), 0, lerp(-0.15, -0.5, shock));
      hr.rotation.set(lerp(0.1 + Math.sin(t * 2.5) * 0.15, -2.7 - Math.sin(t * 22) * 0.25, shock), 0, lerp(0.3, 0.5, shock));
      hands[0].rotation.x = 0.12 + 1.25;

      // 낚싯대는 손에서 손으로
      scene.updateMatrixWorld(true);
      hands[0].getWorldPosition(pa); hands[0].getWorldQuaternion(qa); hands[1].getWorldPosition(pb); hands[1].getWorldQuaternion(qb);
      const k = back(ease(have)); rod.position.lerpVectors(pa, pb, have ? k : 0); rod.quaternion.slerpQuaternions(qa, qb, Math.min(1, have));
      rod.updateMatrixWorld(true); tip.set(0, ROD, 0.03).applyMatrix4(rod.matrixWorld);

      // 찌: 끝에 매달려 있다가 날아가서 물에 떨어진다
      const fly = seg(t, 12.98, 13.65), wet = t > 13.65;
      const hang = pa.set(tip.x + Math.sin(t * 6) * 0.05, tip.y - 0.42, tip.z);
      if (!fly) bobber.position.copy(hang);
      else { bobber.position.lerpVectors(hang, TARGET, fly); bobber.position.y += Math.sin(fly * Math.PI) * 1.7; if (wet) bobber.position.y = -0.06 + Math.sin(t * 5) * 0.03 - 0.12 * Math.max(0, 1 - (t - 13.65) * 2); }
      bobber.rotation.x = wet ? Math.sin(t * 3) * 0.15 : fly * 14;
      const sag = fly ? lerp(-0.4, 0.5, seg(t, 13.1, 14.2)) : 0.05;
      hangLine(sag);
      const s = t - 13.65;
      water.material.uniforms.hit.value.set(TARGET.x - POOL.x, -(TARGET.z - POOL.y), s);
      drops.forEach((m, i) => { const a = i * 2.4, q = 0.5 + (i % 5) * 0.22, h = 2.1 + (i % 4) * 0.55; m.visible = s > 0 && h * s - 4.9 * s * s > -0.1; m.position.set(TARGET.x + Math.cos(a) * q * s * 1.4, h * s - 4.9 * s * s, TARGET.z + Math.sin(a) * q * s * 1.4); });
      dust.forEach((m, i) => { const born = stamps[i], age = born === undefined ? -1 : t - born; m.visible = age > 0 && age < 0.55; if (!m.visible) return; const q = place(born).pos; m.position.set(q.x + ((i % 2) - 0.5) * 0.28, 0.1 + age * 0.55 + deck(q.z), q.z + 0.1); m.scale.setScalar(0.4 + age * 1.3); m.material.opacity = 0.6 * (1 - age / 0.55); });

      film(t, Math.max(0, 1 - Math.abs(t - 7.12) * 6) * 0.06);
    }

    // 카메라: 부드럽게 이어지고 아주 살짝 흔들린다. jolt = 쿵 하는 흔들림
    function film(t, jolt) {
      let i = 0; while (i < CAMERA.length - 2 && (CAMERA[i + 1][0] <= t)) i++;
      if (CAMERA[i + 1][3]) i++;
      const A = CAMERA[i], B = CAMERA[Math.min(i + 1, CAMERA.length - 1)], c = ease(seg(t, A[0], B[0]));
      camera.position.set(...A[1].map((x, j) => lerp(x, B[1][j], c)));
      camera.position.x += Math.sin(t * 1.1) * 0.03; camera.position.y += Math.sin(t * 1.7) * 0.025;
      camera.position.y += Math.sin(t * 90) * jolt;
      camera.lookAt(pb.set(...A[2].map((x, j) => lerp(x, B[2][j], c))));
      sun.target.position.set(pb.x, 0, pb.z); sun.position.set(pb.x - 5, 13, pb.z - 7);
      sky.position.copy(camera.position);
    }
    /* ---------- 성난 농부 편에만 나오는 것 ---------- */
    const raidCast = isRaid ? makeRaid() : null;
    function makeRaid() {
      // 게임 맵의 나머지 지형 7개를 위로 잇는다
      const DEEP = 660 / 48, zoneZ = (i) => EDGE + 15.7 + (i - 1) * DEEP, crownGeo = new T.LatheGeometry(shape.getPoints(40), 40);
      let seaTree; // 맵 끝 장면에서는 카메라를 가려서 숨긴다
      DATA.biomes.forEach((b, i) => {
        if (!i) return;
        const z = zoneZ(i), last = i === DATA.biomes.length - 1, deep = last ? 60 : DEEP;
        const dark = `#${new T.Color(b.ground).multiplyScalar(0.72).getHexString()}`;
        const tex = paint(128, 128, (g) => { g.fillStyle = b.ground; g.fillRect(0, 0, 128, 128); g.strokeStyle = g.fillStyle = dark; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); if (i % 3 === 0) { g.moveTo(40, 44); g.lineTo(88, 84); g.moveTo(88, 44); g.lineTo(40, 84); } else if (i % 3 === 1) g.arc(64, 70, 18, Math.PI, 0); else g.arc(64, 64, 10, 0, 7); g.stroke(); }, 120 / TILE, deep / TILE);
        flat(new T.PlaneGeometry(120, deep), matte('#ffffff', { map: tex }), 0, 0, z + deep / 2);
        if (i > 1) flat(new T.PlaneGeometry(120, 0.7), matte('#ffffff', { map: stripes }), 0, 0.01, z);
        const g = group(scene, 0, 0, z + 9.9); if (b.id === 'sea') seaTree = g;
        const leaf = round(b.leaf, `#${new T.Color(b.leaf).multiplyScalar(0.45).getHexString()}`), trunk = `#${new T.Color(b.trunk).multiplyScalar(0.8).getHexString()}`;
        add(g, spin([[1.02, 0], [0.8, 0.12], [0.66, 0.5], [0.6, 1.2], [0.6, 2.4]], 24), trunk);
        if (b.id === 'ice') [[2.4, 2.9, 2.4], [1.95, 2.6, 4], [1.4, 2.4, 5.5]].forEach(([q, h, y]) => { add(g, new T.ConeGeometry(q, h, 26), leaf, 0, y, 0); add(g, new T.ConeGeometry(q * 0.6, h * 0.55, 26), '#ffffff', 0, y + h * 0.26, 0); });
        else if (b.id === 'space') { add(g, ball(2.35, 36), leaf, 0, 3.8, 0); const halo2 = add(g, new T.TorusGeometry(3, 0.13, 10, 60), new T.MeshBasicMaterial({ color: '#8ff0ff' }), 0, 3.8, 0); halo2.rotation.set(1.3, 0.3, 0); }
        else if (b.id === 'bolt') { const m = add(g, new T.OctahedronGeometry(2.5, 0), leaf, 0, 3.9, 0); m.scale.y = 1.15; }
        else if (b.id === 'sea') for (let k = 0; k < 5; k++) { const m = add(g, pill(0.5, 3.6), leaf, (k - 2) * 0.75, 3.3 + (k % 2) * 0.5, (k % 2) * 0.4); m.rotation.z = -(k - 2) * 0.2; }
        else add(g, crownGeo, leaf, 0, 1.2, 0);
        for (let k = 0; k < 16; k++) { const x = (rnd() - 0.5) * 15, dz = rnd() * (DEEP - 1.5) + 0.8; if (Math.abs(x) < 4.4 && dz > 4 && dz < 8) continue; const m = add(scene, k % 2 ? ball(0.2, 10) : new T.ConeGeometry(0.17, 0.6, 7), k % 3 ? b.deco : b.leaf, x, k % 2 ? 0.08 : 0.28, z + dz); m.castShadow = false; }
      });

      // 불꽃놀이: 한 발마다 점 220개가 퍼지고 떨어진다
      const shells = [];
      const SKY = [[0.5, -5, 15, -40], [1.2, 4.5, 18, -42], [1.9, 0, 21, -44], [2.4, -7, 19, -42], [2.9, 6.5, 15, -40], [3.3, 0.5, 16, -41], [4.4, -4, 17, -42], [5.1, -4.5, 19, -46], [5.5, 5, 21, -46], [6, 0, 23, -48], [6.3, -7, 16, -44], [10.1, -5, 13, -40], [10.7, 5, 15, -40], [11.3, 0, 17, -42], [12, -4, 16, -40]];
      SKY.forEach(([at, x, y, z], i) => {
        const n = 220, dir = new Float32Array(n * 3);
        for (let k = 0; k < n; k++) { const a = Math.acos(1 - 2 * (k + 0.5) / n), b = k * 2.39996, q = 0.86 + rnd() * 0.2; dir.set([Math.sin(a) * Math.cos(b) * q, Math.cos(a) * q, Math.sin(a) * Math.sin(b) * q], k * 3); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(dir, 3));
        const mat = new T.ShaderMaterial({
          transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { age: { value: -1 }, c: { value: new T.Color(['#ff5c7a', '#ffd84a', '#6fe0ff', '#c98bff', '#7dff9a'][i % 5]) }, size: { value: 5.6 + (i % 3) * 1.1 } },
          vertexShader: `uniform float age, size; varying float a; void main(){ float up = clamp((age + .55) / .55, 0., 1.); vec3 p;
            if (age < 0.) { p = vec3(sin(position.y * 40.) * .06, mix(-12., 0., up) - (position.y * .5 + .5) * 1.4, 0.); a = step(0., age + .55) * .55; }
            else { p = position * size * (1. - exp(-3.2 * age)); p.y -= age * age * 1.1; a = clamp(1.5 - age, 0., 1.) * (.65 + .35 * sin(age * 34. + position.x * 50.)); }
            vec4 m = modelViewMatrix * vec4(p, 1.); gl_PointSize = clamp((age < 0. ? 150. : 460.) / -m.z, 3., 26.); gl_Position = projectionMatrix * m; }`,
          fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(mix(c, vec3(1.), smoothstep(.55, 0., d)), a * smoothstep(1., .2, d)); }',
        });
        const m = new T.Points(geo, mat); m.position.set(x * 0.9, y + 2, z + 8); m.frustumCulled = false; scene.add(m);
        const core = group(m); halo(core, 0, 13); shells.push([at, m, core.children[0]]);
      });

      // 왕궁의 열린 문
      const gate = add(palace, box(3.6, 5, 0.3), new T.MeshBasicMaterial({ color: '#ffe9ad' }), 0, 2.5, 2.42); gate.castShadow = false;
      const arch = new T.Mesh(new T.CircleGeometry(1.8, 30, 0, Math.PI), new T.MeshBasicMaterial({ color: '#ffe9ad' })); arch.position.set(0, 5, 2.58); palace.add(arch);
      for (const k of [-1, 1]) { const leafDoor = add(palace, box(1.7, 5, 0.18), '#7a3f1c', k * 2.6, 2.5, 3.2); leafDoor.rotation.y = -k * 1.15; add(leafDoor, ball(0.14, 12), gold, -k * 0.6, -0.1, 0.16); }
      const rimDoor = add(palace, new T.TorusGeometry(1.95, 0.2, 10, 40, Math.PI), gold, 0, 5, 2.6); rimDoor.castShadow = false; for (const k of [-1, 1]) add(palace, box(0.4, 5, 0.4), gold, k * 1.95, 2.5, 2.6);

      // 왕궁 안 홀
      const hall = group(scene, HALL, 0, 0), wallMat = matte('#5a35b0'), marbleTex = paint(128, 128, (g) => { g.fillStyle = '#e9dcff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b79ae8'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, 9, 13);
      const hallFloor = new T.Mesh(new T.PlaneGeometry(18, 27), matte('#ffffff', { map: marbleTex })); hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.z = 0.5; hallFloor.receiveShadow = true; hall.add(hallFloor);
      const rug = new T.Mesh(new T.PlaneGeometry(3.4, 26), matte('#c42532')); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, 0.5); rug.receiveShadow = true; hall.add(rug);
      for (const k of [-1, 1]) { const e = new T.Mesh(new T.PlaneGeometry(0.2, 26), matte(GOLD)); e.rotation.x = -Math.PI / 2; e.position.set(k * 1.75, 0.016, 0.5); hall.add(e); }
      add(hall, box(18, 13, 0.6), wallMat, 0, 6.5, -12.8).castShadow = false; for (const k of [-1, 1]) add(hall, box(0.6, 13, 27), wallMat, k * 9.2, 6.5, 0.5).castShadow = false;
      add(hall, box(19, 0.4, 28), matte('#3a1f80'), 0, 12.4, 0.5).castShadow = false;
      add(hall, box(18, 0.5, 0.8), gold, 0, 9.4, -12.4); add(hall, box(18, 0.5, 0.8), gold, 0, 0.25, -12.4);
      for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { // 홀 기둥과 휘장
        const g = group(hall, k * 5.6, 0, -11 + i * 4.6); add(g, box(1.1, 0.35, 1.1), gold, 0, 0.17, 0); add(g, tube(0.42, 0.48, 9, 20), marble, 0, 4.8, 0); add(g, box(1.2, 0.4, 1.2), gold, 0, 9.3, 0);
        const b = label(g, crest, 1.3, 2.2, -k * 0.52, 5.2, 0); b.rotation.y = -k * Math.PI / 2;
      }
      for (const x of [-3.2, 0, 3.2]) windowAt(hall, x, 6.2, -12.4, x ? 1.9 : 2.5);
      add(hall, box(1.9, 0.5, 1.6), gold, 0, 0.25, -11.2); add(hall, box(1.3, 2.6, 0.35), '#b3202d', 0, 2, -11.8, 0.03); add(hall, box(1.3, 0.35, 1), '#d8344a', 0, 1.1, -11.3); // 왕좌
      const bigSeal = new T.Mesh(new T.CircleGeometry(0.5, 30), matte('#ffffff', { map: coinFace })); bigSeal.position.set(0, 3.7, -11.6); hall.add(bigSeal);
      for (const z of [-7, 0.5]) { const g = group(hall, 0, 7.6, z); add(g, tube(0.04, 0.04, 5, 6), gold, 0, 2.5, 0); const w = add(g, new T.TorusGeometry(1.3, 0.09, 10, 34), gold); w.rotation.x = Math.PI / 2; for (let k = 0; k < 10; k++) { const q = group(g, Math.cos(k * 0.628) * 1.3, 0.2, Math.sin(k * 0.628) * 1.3); add(q, pill(0.06, 0.16), '#fff6dc'); add(q, ball(0.09, 10), glow, 0, 0.22, 0); } halo(g, 0.3, 5.5); }

      guests.forEach((f) => { f.root.position.x += 0.9; }); // 도망쳐 오는 길을 터 준다

      // 황소
      function makeBull(hide, belly) {
        const root = group(scene), body = group(root, 0, 1.05, 0), coat = round(hide, belly);
        const trunk = add(body, pill(0.56, 0.95), coat, 0, 0, -0.1, 0.03); trunk.rotation.x = Math.PI / 2; add(body, ball(0.56, 22), coat, 0, 0.24, 0.42, 0.03);
        const legs = [[-0.32, 0.5], [0.32, 0.5], [-0.32, -0.72], [0.32, -0.72]].map(([x, z]) => { const g = group(body, x, -0.3, z); add(g, pill(0.13, 0.42), hide, 0, -0.28, 0, 0.022); add(g, tube(0.14, 0.16, 0.16, 14), '#1c1418', 0, -0.62, 0, 0.018); return g; });
        const head = group(body, 0, 0.32, 1.02); add(head, ball(0.38, 24), coat, 0, 0, 0, 0.028); const nose = add(head, ball(0.27, 22), '#f2b8a0', 0, -0.13, 0.27, 0.022); nose.scale.set(1.1, 0.8, 0.9);
        for (const k of [-1, 1]) {
          add(head, ball(0.045, 10), '#5a2a22', k * 0.1, -0.08, 0.5); const w = add(head, ball(0.105, 14), '#ffffff', k * 0.17, 0.13, 0.29); w.scale.z = 0.6; add(head, ball(0.055, 10), '#c81e1e', k * 0.15, 0.12, 0.355);
          const b = add(head, pill(0.035, 0.17), '#1c1418', k * 0.17, 0.25, 0.32); b.rotation.z = Math.PI / 2 + k * 0.5;
          const horn = add(head, new T.TorusGeometry(0.24, 0.07, 10, 18, 1.9), '#fff3d6', k * 0.36, 0.42, 0, 0.018); horn.rotation.set(0, k > 0 ? 0 : Math.PI, -1.35); const ear = add(head, ball(0.12, 12), hide, k * 0.42, 0.06, -0.05, 0.016); ear.scale.set(1.3, 0.6, 0.5);
        }
        const ringNose = add(head, new T.TorusGeometry(0.09, 0.022, 8, 20), gold, 0, -0.26, 0.49, 0.008); ringNose.castShadow = false;
        const tail = group(body, 0, 0.3, -1.05); add(tail, pill(0.035, 0.5), hide, 0, -0.25, -0.08); add(tail, ball(0.1, 10), '#1c1418', 0, -0.56, -0.1);
        return { root, body, legs, head, tail };
      }
      const bulls = Array.from({ length: 9 }, (_, i) => makeBull(...[['#7a4426', '#43210f'], ['#3b2f3a', '#1b141c'], ['#a5673a', '#5e3417']][i % 3]));
      const gallop = (b, x, z, turn, t, k = 1) => { b.root.visible = true; b.root.position.set(x, 0, z); b.root.rotation.y = turn; const a = t * 17; b.body.position.y = 1.05 + Math.abs(Math.sin(a)) * 0.2 * k; b.body.rotation.x = Math.sin(a) * 0.11 * k; b.legs.forEach((l, i) => { l.rotation.x = Math.sin(a + (i > 1 ? 2.3 : 0) + (i % 2) * 0.5) * 0.95 * k; }); b.head.rotation.x = 0.25 + Math.sin(a) * 0.12 * k; b.tail.rotation.x = -0.9 * k + Math.sin(a) * 0.3; };

      // 성난 농부 네 명: 가로로 서면 맵 폭이 꽉 찬다
      const mob = ['#7d3b26', '#5b3a2a', '#8a4a1c', '#6a2f3a'].map((col, i) => {
        const f = makeFarmer(col, '#2b2622', '#b98a2e', '#dcb04a', '#a3241c'); f.root.scale.setScalar(1.62);
        f.brows.forEach((b, k) => { b.scale.set(2.4, 1.6, 1); b.position.set((k ? 1 : -1) * 0.12, 0.385, 0.325); b.rotation.z = Math.PI / 2 + (k ? 1 : -1) * 0.5; });
        const red = round('#ff9d78', '#c9472f'); f.head.children[0].material = red; for (const k of [-1, 1]) add(f.head, pill(0.045, 0.12), '#4a2412', k * 0.075, 0.225, 0.335).rotation.z = Math.PI / 2 + k * 0.35; // 콧수염
        const fork = group(f.arms[1], 0, -f.arms[1].len, 0); add(fork, tube(0.028, 0.028, 1.7, 8), '#6b4226', 0, 0.25, 0, 0.012); const cross = add(fork, box(0.36, 0.045, 0.045), '#d5dde6', 0, 1.1, 0, 0.01); for (const x of [-0.16, 0, 0.16]) add(fork, tube(0.008, 0.024, 0.36, 8), '#d5dde6', x, 1.3, 0, 0.01); cross.castShadow = true;
        f.head.traverse((m) => { m.castShadow = m.receiveShadow = false; }); f.fork = fork; f.lane = -3.12 + i * 2.08;
        const steam = [-1, 1].map((k) => { const m = new T.Mesh(ball(0.12, 10), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true })); f.head.add(m); m.side = k; return m; }); f.steam = steam;
        return f;
      });

      // 신화 캐릭터 눈결정
      const flake = group(scene), glass = round('#c9f1ff', '#2f97e0'), spinner = group(flake);
      for (let i = 0; i < 6; i++) { const a = group(spinner); a.rotation.z = i * Math.PI / 3; add(a, pill(0.11, 0.85), glass, 0, 0.62, 0, 0.03); for (const k of [-1, 1]) { const b = add(a, pill(0.075, 0.28), glass, k * 0.17, 0.8, 0, 0.024); b.rotation.z = -k * 0.85; } add(a, ball(0.14, 14), '#ffffff', 0, 1.2, 0, 0.024); }
      add(flake, ball(0.44, 28), glass, 0, 0, 0.04, 0.03); const flakeEyes = [-1, 1].map((k) => blackGloss(flake, 0.085, k * 0.16, 0.06, 0.44)); const grin = add(flake, ball(0.1, 14), '#8c2433', 0, -0.13, 0.43); grin.scale.set(1.1, 0.7, 0.4);
      flake.rotation.y = Math.PI; const flakeBox = group(scene); flakeBox.add(flake);
      const beam = new T.Mesh(new T.CylinderGeometry(1, 1.7, 16, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: time, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float uT, k; void main(){ gl_FragColor = vec4(1., .45, .75, k * (.13 + .08 * sin(u.x * 50. + uT * 4.)) * smoothstep(1., .5, u.y)); }' }));
      beam.position.set(0, 8, 57); scene.add(beam);
      const rings = [0, 1, 2].map(() => { const m = flat(new T.RingGeometry(0.86, 1, 50), new T.MeshBasicMaterial({ color: '#ff9fc8', transparent: true, depthWrite: false }), 0, 0.03, 57); m.receiveShadow = false; return m; });

      // 농부 한 명의 자세. run: 0~1 달리기, up: 두 팔 들기, slump: 숙이기, talk: 말하기
      function act(f, x, y, z, turn, t, { run = 0, up = 0, slump = 0, talk = 0, hop = 0, speed = 14.5 } = {}) {
        const a = t * speed, high = Math.abs(Math.sin(a)) * 0.09 * run + Math.abs(Math.sin(t * 9)) * 0.16 * hop;
        f.root.visible = true; f.root.position.set(x, y, z); f.root.rotation.y = turn; f.hip.position.y = 0.42 + high; f.hip.rotation.x = 0.2 * run; f.chest.rotation.set(0.6 * slump, 0, 0); f.chest.scale.setScalar(1 + Math.sin(t * (slump ? 9 : 3)) * (slump ? 0.035 : 0.01));
        f.legs.forEach((l, i) => { l.rotation.x = Math.sin(a + i * Math.PI) * 0.95 * run; });
        f.arms.forEach((m, i) => { const k = i ? 1 : -1; m.rotation.set(lerp(lerp(k * Math.sin(a) * 0.9 * run, -0.7, slump), -2.7 + Math.sin(t * 20 + i) * 0.2, up), 0, k * lerp(0.16, 0.42, up)); });
        f.head.rotation.set(-0.35 * slump, 0, Math.sin(t * 5) * 0.05 * talk); f.mouth.scale.set(1 + 0.3 * up, talk ? 0.35 + Math.abs(Math.sin(t * 13)) * 0.9 : up ? 1.1 : 0.22, 0.4);
        f.eyes.forEach((e) => { e.scale.y = Math.sin(t * 1.9) > 0.985 ? 0.1 : 1 + up * 0.25; });
      }

      function poseRaid(t) {
        time.value = t; clouds.position.x = t * 0.35;
        const night = t < DAY || t < 0; mood(night ? 1 : seg(t, 14.7, 15.6) * 0.85);
        if (t >= 19.1) mood(0.55); // 해 질 녘 얼음 지형
        seaTree.visible = t < 16.6;
        rising.forEach(([g]) => { g.visible = night; g.position.y = 0; }); ring[4].visible = false; shafts.forEach((m) => { m.visible = night && t < 6.8; });
        shells.forEach(([at, m, core]) => { core.material.opacity = t < at ? 0 : Math.max(0, 1 - (t - at) * 2.6); m.material.uniforms.age.value = t - at; m.visible = night && t > at - 0.55 && t < at + 1.6; });
        const pops = night ? shells.reduce((a, [at]) => a + Math.max(0, 1 - Math.abs(t - at - 0.1) * 4), 0) : 0; hemi.intensity += pops * 0.22; // 불꽃이 터질 때마다 번쩍
        const inside = t >= 6.8 && t < 9.9;
        hall.visible = inside; honey.root.visible = false; bulls.forEach((b) => { b.root.visible = false; }); dust.forEach((m) => { m.visible = false; }); drops.forEach((m) => { m.visible = false; });
        mob.forEach((f) => { f.root.visible = t >= 15; }); flakeBox.visible = beam.visible = t >= 19.1; farmer.root.visible = t < DAY;
        crown.rotation.z = Math.sin(t * 1.3) * 0.02; guests.forEach((f, i) => { const wow = t > 9.9 && t < DAY ? 1 : 0; f.hip.position.y = 0.42 + Math.abs(Math.sin(t * 9 + i)) * 0.14 * wow; f.arms.forEach((a, k) => { a.rotation.set(-2.5 * wow, 0, (k ? 1 : -1) * (0.16 + 0.3 * wow)); }); });
        const puff = (i, x, z, age, q = 1) => { const m = dust[i]; m.visible = age > 0 && age < 0.6; m.position.set(x, 0.12 + age * 0.6, z); m.scale.setScalar((0.5 + age * 2) * q); m.material.opacity = 0.6 * (1 - age / 0.6); };

        // 1. 연못에서 불꽃 축제를 본다
        const fishing = t < 4.9; rod.visible = fishing; bobber.visible = string.visible = t < 3.6;
        if (fishing) {
          const wow = ease(seg(t, 0.8, 1.2)) * (1 - ease(seg(t, 3.3, 3.6)));
          act(farmer, 0, deck(-13.7), -13.7, Math.PI, t, { talk: t > 1 && t < 4.9 ? 1 : 0, hop: wow, up: t > 3.6 ? ease(seg(t, 4.1, 4.4)) * 0.75 : 0 });
          farmer.head.rotation.x = -0.32 * wow; if (t < 3.6) farmer.arms[1].rotation.set(-1.25, 0, 0.12); farmer.arms[0].rotation.x = lerp(farmer.arms[0].rotation.x, -2.4, wow);
          hands[1].rotation.x = 0.85 - farmer.arms[1].rotation.x; scene.updateMatrixWorld(true);
          if (t < 3.6) { hands[1].getWorldPosition(rod.position); hands[1].getWorldQuaternion(rod.quaternion); } else { rod.position.set(0.55, 0.22, -13.4); rod.rotation.set(Math.PI / 2 - 0.05, 0, 0.3); } // 선착장에 내려놓는다
          rod.updateMatrixWorld(true); tip.set(0, ROD, 0.03).applyMatrix4(rod.matrixWorld); bobber.position.copy(TARGET); bobber.position.y = -0.06 + Math.sin(t * 5) * 0.03; bobber.rotation.x = 0; hangLine(0.5);
          water.material.uniforms.hit.value.set(TARGET.x - POOL.x, -(TARGET.z - POOL.y), (t % 1.8) * 0.6);
        }
        // 2. 왕궁 문으로 달려 들어간다
        if (t >= 4.9 && t < 6.8) { const k = seg(t, 4.9, 6.8); act(farmer, 0, 0, lerp(-30.9, -36, k), Math.PI, t, { run: 1 }); for (let i = 0; i < 9; i++) { const born = 4.95 + i * 0.2; puff(i, (i % 2 - 0.5) * 0.3, lerp(-30.9, -36, seg(born, 4.9, 6.8)), t - born); } }
        // 3. 황소 떼
        if (inside) {
          const flee = ease(seg(t, 9, 9.25)), z = t < 9.1 ? lerp(6.8, 2.6, ease(seg(t, 6.8, 7.6))) - seg(t, 7.6, 7.8) * -0.4 : lerp(3, 8.6, seg(t, 9.1, 9.9)), scared = seg(t, 7.6, 7.75);
          act(farmer, HALL, 0, z, mixTurn(Math.PI, 0, Math.max(ease(seg(t, 7.8, 8.05)) * 0.86, flee)), t, { run: t < 7.6 ? 1 - seg(t, 7.4, 7.6) : seg(t, 9.1, 9.2), up: scared, hop: scared * (1 - flee), talk: t > 7.9 ? 1 : 0, speed: 17 });
          bulls.slice(0, 7).forEach((b, i) => { const k = i % 2 ? 1 : -1, x = k * (13 - ((t - 6.2 - i * 0.29) * 9.5)); if (Math.abs(x) < 8.7) { gallop(b, HALL + x, -1.4 - (i % 4) * 1.9, -k * Math.PI / 2, t + i * 0.13); for (let q = 0; q < 2; q++) puff(i * 2 + q, HALL + x + k * (1.1 + q * 0.7), -1.4 - (i % 4) * 1.9, ((t * 2.2 + q * 0.5) % 1) * 0.6, 1.5); } });
          bulls.slice(7).forEach((b, i) => { if (t > 8.1) gallop(b, HALL + (i ? 1.5 : -1.5), lerp(-10, 4.4, seg(t, 8.1, 9.95)), 0, t + i * 0.2); }); // 두 마리는 농부를 쫓아온다
        }
        // 4. 밖으로 도망쳐서 초록 지형에 도착
        if (t >= 9.9 && t < DAY) {
          const k = seg(t, 9.9, 11.4), z = lerp(-8.6, -0.7, 1 - (1 - k) ** 1.4), tired = ease(seg(t, 11.4, 11.6));
          act(farmer, 0, 0, z, 0, t, { run: 1 - tired, up: (1 - seg(t, 11.1, 11.4)), slump: tired, talk: 1, speed: 17 });
          bulls.slice(0, 3).forEach((b, i) => { const q = seg(t, 9.9, 11.3), stop = 1 - ease(seg(t, 11, 11.4)); gallop(b, (i - 1) * 1.75, lerp(-12.2 - (i % 2) * 0.8, -6.9 - (i % 2) * 0.7, 1 - (1 - q) ** 1.6), 0, t + i * 0.2, stop); });
          for (let i = 0; i < 12; i++) puff(i, ((i % 3) - 1) * 1.75 + (i % 2 - 0.5) * 0.5, -6.6 - (i % 4) * 0.5, t - 10.7 - i * 0.06, 2.2);
        }
        // 5. 맵 끝의 성난 농부들
        if (t >= 15) {
          const go = seg(t, 17.7, 17.95), z = 96 - Math.max(0, t - 17.7) ** 1.5 * 6.2;
          mob.forEach((f, i) => {
            const stomp = t > 16.4 ? 1 - go : 0.3; act(f, f.lane, Math.abs(Math.sin(t * 7 + i * 1.4)) * 0.16 * stomp, z + (i % 2) * 0.5, Math.PI, t + i * 0.17, { run: go, talk: t > 16.7 ? 1 : 0, speed: 16 });
            f.arms[1].rotation.set(-2.5 + Math.sin(t * 9 + i) * 0.35, 0, 0.3); f.arms[0].rotation.set(lerp(-1.5 + Math.sin(t * 11 + i) * 0.3, f.arms[0].rotation.x, go), 0, -0.3); f.fork.rotation.x = Math.PI - 0.2; f.head.rotation.x = 0.12;
            f.steam.forEach((m) => { const a = (t * 1.6 + i * 0.3) % 1; m.position.set(m.side * (0.36 + a * 0.35), 0.42 + a * 0.3, 0); m.scale.setScalar(0.5 + a); m.material.opacity = 0.85 * (1 - a); });
          });
          if (go) for (let i = 0; i < 16; i++) puff(i, mob[i % 4].lane + (i % 3 - 1) * 0.3, z + 0.8 + (i >> 2) * 0.5, ((t * 2 + i * 0.23) % 1) * 0.6, 1.8);
        }
        // 6. 얼음 지형에 신화 캐릭터가 내려온다
        if (t >= 19.1) {
          const land = seg(t, 19.3, 20), bounce = land < 1 ? 0 : Math.abs(Math.sin((t - 20) * 5)) * 0.3 * Math.exp(-(t - 20) * 1.3);
          flakeBox.position.set(0, lerp(11, 1.75, land * land) + bounce + (land === 1 ? Math.sin(t * 2.5) * 0.1 : 0), 57); spinner.rotation.z = t < 20 ? t * 9 : t * 0.7; flakeBox.rotation.y = t < 20 ? t * 8 : mixTurn(160, 0, ease(seg(t, 20, 20.3))) + Math.sin(t * 2) * 0.18; flakeBox.scale.setScalar(1.15);
          flakeEyes.forEach((e) => { e.scale.y = Math.sin(t * 2.3) > 0.97 ? 0.1 : 1; }); beam.material.uniforms.k.value = seg(t, 19.1, 19.4);
          rings.forEach((m, i) => { const a = t < 20 ? -1 : ((t - 20) * 0.8 + i / 3) % 1; m.visible = a > 0; m.scale.setScalar(1 + a * 3.2); m.material.opacity = 1 - a; });
        } else rings.forEach((m) => { m.visible = false; });
        film(t, (t > 7 && t < 11.3 ? 0.035 : 0) + (t > 16.6 && t < 19.1 ? 0.03 + 0.05 * seg(t, 17.7, 18.2) : 0) + Math.max(0, 1 - Math.abs(t - 20.02) * 7) * 0.12);
      }
      return { pose: poseRaid, boss: mob[1].head };
    }

    const headOf = { farmer: [farmer.head, 1.05], honey: [honey.chest, 1.15], boss: raidCast ? [raidCast.boss, 1.05] : null };
    return {
      pose: isRaid ? raidCast.pose : pose,
      size(w, h) { gl.setSize(w, h, false); camera.aspect = w / h; camera.fov = Math.min(74, Math.max(42, 2 * Math.atan(0.36 / (w / h)) * 180 / Math.PI)); camera.updateProjectionMatrix(); },
      ratio: (q) => gl.setPixelRatio(q),
      draw: () => gl.render(scene, camera),
      where(who) { const [obj, y] = headOf[who]; const p = obj.localToWorld(new T.Vector3(0, y, 0)).project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; },
      free() {
        scene.traverse((x) => { x.geometry?.dispose(); [].concat(x.material || []).forEach((m) => m.dispose()); });
        drawn.forEach((x) => x.dispose()); gl.dispose(); gl.forceContextLoss();
      },
    };
  }

  // box 안에서 컷신을 틀고, 끝나거나 스킵하면 끝난다. 3D가 안 되면 오류를 던진다.
  async function play(kind, box, beep = () => {}) {
    const { end: END, lines: LINES, sound: SOUND, flashes, title: [titleAt, big, small = ''] } = SCRIPTS[kind];
    box.innerHTML = '<canvas></canvas><div class="bars"></div><p class="say" hidden></p><h2 hidden></h2><div class="flash"></div><div class="fade"></div><button class="skip">스킵 ⏭</button>';
    box.hidden = false;
    const canvas = box.firstElementChild, say = box.querySelector('.say'), title = box.querySelector('h2'), fade = box.querySelector('.fade'), flash = box.querySelector('.flash');
    title.textContent = big; title.append(Object.assign(document.createElement('small'), { textContent: small }));
    let show, raf, done = false;
    const skipped = new Promise((ok) => { box.querySelector('.skip').onclick = ok; });
    try {
      await Promise.race([loadLib(), skipped.then(() => { done = true; })]);
      if (done) return;
      show = build(canvas, kind);
      let ratio = document.body.classList.contains('lite') ? .75 : Math.min(2, devicePixelRatio || 1);
      const fit = () => { show.ratio(ratio); show.size(box.clientWidth, box.clientHeight); };
      fit(); addEventListener('resize', fit);
      show.pose(0); show.draw(); // 첫 화면을 준비한 뒤에 시계를 시작한다
      await Promise.race([skipped, new Promise((ok, no) => {
        const start = performance.now(); let frames = 0, cue = 0;
        const loop = () => { try { step(); } catch (err) { no(err); } };
        const step = () => {
          const t = (performance.now() - start) / 1000;
          if (t >= END || !box.isConnected) return ok();
          if (++frames === 30 && t > 1.2 && ratio > 1) { ratio = 1; fit(); } // 느린 기기는 해상도를 낮춘다
          show.pose(t); show.draw();
          while (cue < SOUND.length && t >= SOUND[cue][0]) beep(...SOUND[cue++].slice(1));
          const line = LINES.find((l) => t >= l[0] && t < l[1]);
          say.hidden = !line;
          if (line) {
            if (say.textContent !== line[3]) say.textContent = line[3];
            const [x, y] = show.where(line[2]), w = box.clientWidth, half = say.offsetWidth / 2 + 10;
            say.style.left = Math.min(w - half, Math.max(half, x * w)) + 'px'; say.style.top = Math.max(150, y * box.clientHeight) + 'px';
          }
          title.hidden = t < titleAt;
          flash.style.opacity = Math.max(0, ...flashes.map((at) => (t < at - 0.08 ? 0 : t < at + 0.04 ? 1 : 1 - (t - at - 0.04) / 0.45)));
          fade.style.opacity = Math.max(1 - t / 0.6, (t - END + 0.5) / 0.5, 0);
          raf = requestAnimationFrame(loop);
        };
        loop();
      })]);
      removeEventListener('resize', fit);
    } finally {
      cancelAnimationFrame(raf); show?.free();
      box.hidden = true; box.innerHTML = '';
    }
  }
  return { play };
})();
