// 모든 그림은 SVG 코드로 그린다. 이미지 파일이 필요 없다.
globalThis.Art = (() => {
  const D = globalThis.DATA;
  const INK = '#2b2118';
  const G = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const c = (x, y, r, f = 'none', e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
  const e = (x, y, a, b, f = 'none', t = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${t}/>`;
  const r = (x, y, w, h, q, f = 'none', t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${t}/>`;
  const star = (x, y, n, R, q, f, rot = -90) => p('M' + Array.from({ length: n * 2 }, (_, i) => {
    const a = (rot + i * 180 / n) * Math.PI / 180, k = i % 2 ? q : R;
    return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`;
  }).join('L') + 'Z', f);
  const crown = (x, y) => p(`M${x - 17} ${y}v-17l9 8 8-13 8 13 9-8v17z`, '#ffcb3d');
  const NS = 'stroke="none"';

  // [몸통 SVG, 얼굴 x, 얼굴 y, 얼굴 크기]
  const bodies = {
    green0: [p('M50 30C22 16 12 44 18 62c5 18 18 28 32 22 14 6 27-4 32-22 6-18-4-46-32-32z', '#ef4b45') + p('M50 30q-1-12 5-18') + p('M54 22q12-14 24-6-8 13-24 6z', '#5fbf4a'), 50, 56, 1],
    green1: [p('M14 76q-4-24 16-38 20-16 38 0 24 14 18 38-3 11-36 11T14 76z', '#a5aeb2') + p('M28 46q6-8 14-9', 'none', 'stroke="#dfe6e8"'), 50, 62, 1],
    green2: [r(33, 48, 34, 38, 12, '#fbeed6') + p('M10 52q2-38 40-38t40 38q-40 12-80 0z', '#e0483e') + c(32, 34, 6, '#fff', NS) + c(56, 26, 7, '#fff', NS) + c(74, 42, 5, '#fff', NS), 50, 67, .75],
    green3: [p('M22 34q-14 26 2 48 26 9 52 0 16-22 2-48z', '#f3a72c') + r(20, 20, 60, 15, 6, '#fbe3a6') + p('M24 36q4 16 10 4 6 20 14 2 6 10 12-4', '#ffd766'), 50, 62, 1],
    green4: [p('M52 80q4 8 12 10') + c(35, 37, 19, '#54c45a') + c(65, 37, 19, '#54c45a') + c(35, 66, 19, '#54c45a') + c(65, 66, 19, '#54c45a') + c(50, 51, 19, '#54c45a', NS), 50, 51, 1],
    green5: [p('M50 24c28 14 34 34 28 48-6 16-50 16-56 0-6-14 0-34 28-48z', '#a86b3a') + p('M33 44q-6 10-4 20', 'none', 'stroke="#d79a60"') + p('M50 24q-10-2-14-10 12-4 14 6 4-12 16-10-2 12-16 14z', '#6fd04f') + crown(50, 32), 50, 59, 1],
    fire0: [r(38, 34, 24, 54, 4, '#f0cf96') + p('M50 6q24 20 16 34-6 9-16 9t-16-9Q28 26 50 6z', '#ff7a2e') + p('M50 22q12 12 6 20-6 5-12 0-5-8 6-20z', '#ffd84d', NS), 50, 63, .7],
    fire1: [p('M28 32q22-12 44 2 8 30-18 50-14 8-24 2 10-8 4-24-8-14-6-30z', '#e2352d') + p('M50 28q-2-12 8-18', 'none', 'stroke-width="7" stroke="#3f8f3a"') + p('M28 34q10-14 22-8 14-6 23 8-12 6-22 0-12 6-23 0z', '#4fae4a'), 52, 53, .85],
    fire2: [r(27, 38, 46, 48, 8, '#fff3d9') + p('M27 48q4 16 9 2 6 14 12-1 6 18 12 0 6 8 13-3v-4q0-6-8-6H35q-8 0-8 6z', '#ffe0a3') + p('M50 38v-8') + p('M50 8q14 14 0 23-14-9 0-23z', '#ffa22e'), 50, 67, .9],
    fire3: [r(12, 72, 76, 13, 6, '#8a5a33') + p('M50 8q10 16 22 22 14 22 2 40-24 12-48 0-14-22 6-40 2 8 8 10 2-16 10-32z', '#ff6a2b') + p('M50 38q22 18 12 32-12 6-24 0-10-14 12-32z', '#ffd24a', NS), 50, 58, .85],
    fire4: [p('M34 30h32l24 52q-40 10-80 0z', '#85503f') + p('M32 32q18-8 36 0l5 13q-6 9-10 0-5 15-12 1-6 10-11-1-6 7-12-3z', '#ff6b2b') + c(40, 16, 6, '#ff9c3a') + c(60, 12, 5, '#ffcb3d'), 50, 64, .95],
    fire5: [star(50, 50, 12, 46, 32, '#ff9a2b') + c(50, 50, 28, '#ffd94a'), 50, 50, 1.05],
    rot0: [p('M22 18q8-8 12 2 2 32 48 42 6 8-4 14-36 10-54-14-12-20-2-44z', '#c8b23e') + p('M24 18l-4-8 10 0 3 8z', '#5c4526') + c(34, 60, 4, '#6b5426', NS) + c(66, 73, 5, '#6b5426', NS), 41, 54, .75],
    rot1: [p('M34 32q-16 0-12-12 6-10 14-2 4-10 14-6h2q10-4 14 6 10-8 14 2 2 12-14 12v36q16 0 14 12-6 10-14 2-6 10-14 6h-4q-10 4-14-6-8 8-14-2-2-12 14-12z', '#f1ead2'), 50, 50, .9],
    rot2: [p('M12 48L74 22q14 10 14 28v32H12z', '#e8c64c') + p('M12 48h76') + c(26, 72, 6, '#6da35a') + c(76, 60, 7, '#6da35a') + c(56, 37, 5, '#b9973a'), 50, 66, .8],
    rot3: [p('M22 34h56l-6 52H28z', '#7f8f94') + r(15, 22, 70, 12, 5, '#98a9ae') + p('M42 22q0-9 8-9t8 9') + p('M32 78l-1-10M68 78l1-10') + p('M66 34q10 8 4 20-10-6-4-20z', '#8fb83c'), 50, 56, .95],
    rot4: [p('M22 86V46q0-32 28-32t28 32v40z', '#9aa09b') + p('M50 20v13M44 25h12') + p('M12 86q8-14 16-2 8-10 16 0 8-10 14 0 8-12 14 0 10-10 16 2z', '#6d7238'), 50, 54, 1],
    rot5: [p('M20 52q0-30 30-30t30 30q0 14-10 18v12q-20 8-40 0V70q-10-4-10-18z', '#f6f1e0') + p('M42 86v-8M50 87v-8M58 86v-8') + p('M34 34l6 6-4 5', 'none', 'stroke-width="2.5"') + crown(50, 26), 50, 54, 1.05],
    bolt0: [r(40, 12, 20, 12, 3, '#c9d0d6') + r(26, 22, 48, 64, 8, '#3f454d') + p('M26 38V30q0-8 8-8h32q8 0 8 8v8z', '#f0a62c') + p('M50 25v9M45.5 29.5h9'), 50, 58, .95],
    bolt1: [r(37, 66, 26, 20, 5, '#a8b2ba') + p('M38 74h24') + p('M50 10c-24 0-32 20-24 34 6 10 11 12 12 22h24c1-10 6-12 12-22 8-14 0-34-24-34z', '#ffe66b'), 50, 42, 1],
    bolt2: [r(32, 10, 9, 24, 3, '#c9d0d6') + r(59, 10, 9, 24, 3, '#c9d0d6') + p('M22 32h56v26q0 22-28 24-28-2-28-24z', '#f5f5f0') + p('M50 82q0 10 12 9 14-1 18 7', 'none', 'stroke-width="5"'), 50, 53, 1],
    bolt3: [p('M26 72q-18-2-16-18 2-12 14-14 4-20 26-20t24 18q18 0 18 18-2 16-18 16z', '#6d7690') + p('M34 74l-6 12h8l-4 10M66 74l-6 12h8l-4 10', 'none', 'stroke="#ffd93b" stroke-width="5"'), 50, 54, 1],
    bolt4: [p('M56 6L18 54h22l-10 36 52-50H56l14-34z', '#ffd93b'), 48, 46, .75],
    bolt5: [p('M32 86l8-36h20l8 36z', '#5b5f86') + p('M37 62h26M35 72h30', 'none', 'stroke="#f0a62c"') + e(50, 40, 36, 18, '#aeb9e8') + p('M14 26L6 16l10-2-6-10M86 26l8-10-10-2 6-10M50 20l-5-8 10-3-4-7', 'none', 'stroke="#ffd93b"'), 50, 41, .9],
    ice0: [p('M18 34l16-14h50v48L70 84H18z', '#a9e3f7') + p('M18 34h52v50M70 34l14-14') + p('M26 44v14', 'none', 'stroke="#fff"'), 45, 60, .95],
    ice1: [r(44, 74, 12, 20, 5, '#e6bf83') + p('M26 78V40q0-28 24-28t24 28v38z', '#ff9ec0') + p('M26 42v-2q0-28 24-28t24 28v6q-6 10-11 0-6 12-13 0-6 10-12 0-6 8-12-4z', '#7a4a33'), 50, 62, .9],
    ice2: [c(50, 66, 23, '#fff') + c(50, 34, 19, '#fff') + p('M31 47q19 10 38 0l1 8q-20 9-40 0z', '#d8363a') + c(50, 68, 2.5, INK) + c(50, 78, 2.5, INK) + r(34, 12, 32, 6, 2, '#3c3f4a') + r(40, 2, 20, 12, 2, '#3c3f4a'), 50, 34, .75],
    ice3: [p('M10 84q0-58 40-58t40 58z', '#d9f2fb') + p('M22 48h56M13 66h74M50 26v22M34 48v18M66 48v18', 'none', 'stroke="#8cc7de" stroke-width="2.5"') + p('M36 85q0-20 14-20t14 20z', '#4b7f9b'), 50, 51, .9],
    ice4: [p('M50 6v88M12 28l76 44M88 28L12 72M40 12l10 8 10-8M40 88l10-8 10 8M14 40l11-5-1-12M86 60l-11 5 1 12M86 40l-11-5 1-12M14 60l11 5-1 12', 'none', 'stroke-width="9"') + p('M50 6v88M12 28l76 44M88 28L12 72M40 12l10 8 10-8M40 88l10-8 10 8M14 40l11-5-1-12M86 60l-11 5 1 12M86 40l-11-5 1-12M14 60l11 5-1 12', 'none', 'stroke="#bdeeff" stroke-width="4"') + c(50, 50, 23, '#bdeeff'), 50, 50, .95],
    ice5: [p('M18 84L10 52l12-12 12 14zM82 84l8-32-12-12-12 14z', '#8ff0c8') + p('M50 6l24 28-8 52H34l-8-52z', '#b79cff') + p('M50 6l-8 30 8 50M26 34l16 2 32-2', 'none', 'stroke="#efe6ff" stroke-width="2.5"'), 50, 56, .85],
    toxic0: [r(22, 16, 56, 70, 8, '#e8c62c') + p('M22 32h56M22 72h56') + e(50, 16, 28, 6, '#7ee03a'), 50, 52, 1],
    toxic1: [p('M38 14h24v22l20 40q4 10-8 10H26q-12 0-8-10l20-40z', '#e6f6f4') + p('M31 52h38l12 24q4 9-8 9H27q-12 0-8-9z', '#8be83e') + r(34, 9, 32, 8, 4, '#c8dedb') + c(66, 60, 3, '#e4ffb8', NS), 50, 67, .9],
    toxic2: [p('M14 82q-2-54 36-54t36 54q-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0z', '#a6f53c') + p('M27 50q4-10 12-13', 'none', 'stroke="#efffd0"'), 50, 60, 1.05],
    toxic3: [c(42, 12, 9, '#eef0ee') + c(56, 10, 10, '#eef0ee') + p('M28 22h44q-6 30 10 64H18q16-34 10-64z', '#c3cac5') + p('M28 24h44l-1 11H29z', '#e0453a'), 50, 58, .95],
    toxic4: [e(50, 50, 44, 15, 'none', 'transform="rotate(30 50 50)" stroke="#4d8f1f"') + e(50, 50, 44, 15, 'none', 'transform="rotate(-30 50 50)" stroke="#4d8f1f"') + e(50, 50, 44, 15, 'none', 'transform="rotate(90 50 50)" stroke="#4d8f1f"') + c(50, 50, 23, '#c8ff4f') + c(50, 6, 5, '#ff7a2e') + c(12, 28, 5, '#ff7a2e') + c(88, 28, 5, '#ff7a2e'), 50, 50, .95],
    toxic5: [p('M8 58q12 8 24 0 34-6 58-8 2 36-38 36Q10 86 8 58z', '#d9ff3d') + c(44, 38, 24, '#d9ff3d') + p('M33 47q-22-2-20 8 14 6 24-1z', '#ff8a2e') + p('M56 64q14 12 24-2', 'none') + star(68, 74, 3, 8, 3, '#2b2118'), 48, 36, .85],
    sea0: [p('M50 82Q18 72 12 44q4-26 38-28 34 2 38 28-6 28-38 38z', '#ffb0a0') + p('M50 82L30 24M50 82V17M50 82l20-58M50 82L15 40M50 82l35-42', 'none', 'stroke="#e07f74" stroke-width="2.5"') + p('M36 80h28l-6 8H42z', '#ff8f80'), 50, 48, 1],
    sea1: [p('M32 86q-16-20-6-36t-2-36q20 6 18 28 4-20 14-34 12 18 6 34 4-10 16-16 4 20-6 32t-6 28z', '#2e9e6b') + p('M36 80V54M56 80V26M66 78l4-26', 'none', 'stroke="#1d7550" stroke-width="2.5"'), 48, 62, .95],
    sea2: [star(50, 50, 5, 48, 26, '#ff9147') + c(50, 18, 2.5, '#ffd0a0', NS) + c(80, 40, 2.5, '#ffd0a0', NS) + c(20, 40, 2.5, '#ffd0a0', NS), 50, 52, .9],
    sea3: [p('M54 32V16h12', 'none', 'stroke-width="6"') + r(38, 26, 28, 16, 5, '#e0a51e') + p('M84 58l10-12v28z', '#c78c12') + e(48, 60, 40, 26, '#ffcb3d') + c(76, 58, 5, '#9fe3f2'), 42, 59, 1],
    sea4: [p('M14 46q0-26 20-26h32q20 0 20 26z', '#a8662f') + r(14, 44, 72, 42, 4, '#c17d3d') + p('M20 44q8-10 16-4 8-10 16 0 8-8 14 0 8-6 14 4z', '#ffd94a') + p('M26 48v38M74 48v38', 'none', 'stroke="#ffcb3d" stroke-width="5"'), 50, 65, .9],
    sea5: [p('M22 60Q4 66 8 82q8 6 10-6 6 14 16 14 6-4 4-12 2 12 12 12t12-12q-2 8 4 12 10 0 16-14 2 12 10 6 4-16-14-22z', '#8e3b9e') + p('M50 8q34 6 32 42-4 22-32 22T18 50Q16 14 50 8z', '#a94bb8') + c(28, 32, 3, '#e6a3f0', NS) + c(72, 32, 3, '#e6a3f0', NS), 50, 46, 1.1],
    space0: [p('M20 34l22-18 26 4 20 26-6 28-26 14-28-6-16-22z', '#8d7f8f') + c(34, 34, 6, '#6d6070') + c(74, 42, 5, '#6d6070') + c(62, 78, 5, '#6d6070'), 50, 56, 1],
    space1: [p('M32 60L16 82h18zM68 60l16 22H66z', '#e0453a') + p('M42 82h16l-8 16z', '#ffa22e') + p('M50 4q22 20 20 52l-6 28H36l-6-28Q28 24 50 4z', '#eef2f6') + p('M50 4q12 11 17 25H33Q38 15 50 4z', '#e0453a'), 50, 53, .85],
    space2: [c(50, 50, 30, '#f0c27a') + p('M23 38h54M24 65h52', 'none', 'stroke="#d79a50"') + p('M21 56Q-4 70 8 74q14 4 48-8t38-26q0-8-17 0', 'none', 'stroke-width="9"') + p('M21 56Q-4 70 8 74q14 4 48-8t38-26q0-8-17 0', 'none', 'stroke="#c99bff" stroke-width="4"'), 50, 44, .85],
    space3: [p('M26 48q0-32 24-32t24 32z', '#a8ecf7') + e(50, 58, 44, 17, '#b4bfd0') + c(18, 58, 3.5, '#ffd93b') + c(82, 58, 3.5, '#ffd93b') + c(50, 71, 3.5, '#ffd93b'), 50, 47, .95],
    space4: [p('M44 40L4 6l22 44L2 40l34 34z', '#ff9ec0') + star(56, 56, 5, 40, 21, '#ffe04a', -70), 56, 57, .85],
    space5: [e(50, 50, 47, 20, '#ff8a3d', 'transform="rotate(-18 50 50)"') + e(50, 50, 38, 13, '#ffd94a', `transform="rotate(-18 50 50)" ${NS}`) + c(50, 50, 27, '#17112e', 'stroke="#b36bff"'), 50, 50, 1.05],
    dark0: [p('M20 88L8 62l12-14 14 16zM80 88l12-26-12-14-14 16z', '#a04cf0') + p('M50 4l25 30-9 54H34l-9-54z', '#6f35c9') + p('M50 4L39 36l11 52M25 34l14 2 36-2', 'none', 'stroke="#d9a8ff" stroke-width="2.5"'), 50, 58, .85],
    dark1: [r(33, 48, 34, 38, 12, '#d9cdf2') + p('M8 54q0-42 42-42t42 42q-42 12-84 0z', '#7a2fc0') + [[28, 38, 8.5], [52, 25, 9.5], [75, 40, 7.5]].map(([x, y, q]) => c(x, y, q, '#fff', 'stroke-width="2.5"') + c(x + 1, y + 1, q * .5, '#d01f4f', NS) + c(x + 1, y + 1, q * .24, '#111', NS)).join(''), 50, 68, .75],
    dark2: [p('M12 86q6-10 6-44 2-34 32-34t32 34q0 34 6 44-8 4-15-4-7 9-15 0-8 10-16 0-8 9-15 0-7 8-15 4z', '#5b45a0') + p('M28 36q2-14 14-18', 'none', 'stroke="#c3aaff"') + p('M18 56q-10 2-12 12M82 56q10 2 12 12', 'none', 'stroke-width="6"'), 50, 46, 1.1],
    dark3: [p('M14 84L6 28l21 18L50 8l23 38 21-18-8 56z', '#43305f') + p('M15 72h70v13H15z', '#e0a52a') + c(50, 9, 6, '#ff4fd8') + c(7, 28, 5, '#ff4fd8') + c(93, 28, 5, '#ff4fd8') + c(30, 78.500, 3, '#ff4fd8', NS) + c(50, 78.500, 3, '#7dfcff', NS) + c(70, 78.500, 3, '#ff4fd8', NS), 50, 55, .85],
    dark4: [[[22, 24, -14], [37, 10, -4], [53, 9, 4], [68, 20, 13]].map(([x, y, a]) => r(x, y, 12, 40, 6, '#9a82d8', `transform="rotate(${a} ${x + 6} ${y + 36})"`) + p(`M${x + 1} ${y + 7}q5-16 10 0z`, '#2a1838', `transform="rotate(${a} ${x + 6} ${y + 36})"`)).join('') + p('M74 66q6-16 15-15 6 4 0 12L76 82z', '#9a82d8') + p('M26 46q24-8 50 0l-2 36q-24 10-46 0z', '#9a82d8') + p('M8 90q6-14 18-10 8-10 18-2 10-8 18 0 12-8 16 2 12-2 14 10z', '#3d2f63'), 51, 60, .85],
    dark5: [p('M24 20Q8 14 10-2q14 4 22 18zM76 20q16-6 14-22-14 4-22 18z', '#d9cdf2') + p('M22 34q-14 26 2 48 26 9 52 0 16-22 2-48z', '#35204f') + r(20, 20, 60, 15, 6, '#6a4a94') + p('M24 36q4 18 10 6 6 22 14 2 6 12 12-4 8 12 14-4z', '#d05cff') + crown(50, 20), 50, 62, 1.05],
  };

  // 눈과 입. 등급이 높을수록 표정이 세진다.
  function face(x, y, k, rarity) {
    const eye = (dx) => e(dx, -5, 6.5, 8, '#fff', 'stroke-width="2.5"') + c(dx + 1.2, -3.5, 3.4, INK, NS) + c(dx + 2.2, -5.5, 1.2, '#fff', NS);
    const mouths = [
      p('M-7 8q7 7 14 0', '#8c2433'),
      p('M-8 7h16q-1 9-8 9t-8-9z', '#8c2433'),
      p('M-9 7h18q-1 10-9 10T-9 7z', '#8c2433') + p('M-5 7.5h10v3H-5z', '#fff', NS),
    ];
    const brow = rarity >= 3 ? p('M-18-15l11 4M18-15l-11 4', 'none', 'stroke-width="3"') : '';
    return `<g transform="translate(${x} ${y}) scale(${k})">${eye(-10)}${eye(10)}${mouths[Math.min(2, rarity >> 1)]}${brow}</g>`;
  }

  const legs = p('M38 80v24h-8M62 80v24h8');
  const wrap = (box, inner, label) => `<svg viewBox="${box}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g ${G}>${inner}</g></svg>`;

  function char(id) {
    const ch = D.chars[id], [body, x, y, k] = bodies[id];
    return wrap('-2 -4 104 114', legs + `<g filter="url(#vol)">${body}</g>` + face(x, y, k, ch.rarity), ch.name);
  }

  const pirateHat = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M-40 4q-6-12 6-16 8-20 34-20t34 20q12 4 6 16-40-14-80 0z', '#23202e')}${p('M-38 2q38-14 76 0', 'none', 'stroke="#ffcb3d" stroke-width="3"')}${p('M-8-18l16 10M8-18l-16 10', 'none', 'stroke="#fff" stroke-width="3"')}${c(0, -17, 6.5, '#fff', 'stroke-width="2"')}${c(-2.4, -17.5, 1.5, INK, NS)}${c(2.4, -17.5, 1.5, INK, NS)}</g>`;
  const patch = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M-30-14L28-9', 'none', 'stroke-width="3"')}${p('M-18-13h16q1 15-8 15t-8-15z', '#23202e')}</g>`;
  // 해적 모자를 쓴 우유갑
  const milk = () => wrap('-4 -18 108 128', legs + `<g filter="url(#vol)">${p('M24 34l8-16h36l8 16v50H24z', '#fbfdff') + p('M24 34h52', 'none') + p('M24 64h52v20H24z', '#58b4f2')}</g>`
    + p('M24 60L10 72M76 60l14 12') + `<text x="50" y="79" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" stroke="none">우유</text>` + face(50, 47, .9, 2) + pirateHat(50, 20, .82), '해적 우유');
  // 해적 럭키블럭
  const lucky = () => wrap('-16 -20 132 120', p('M20 46Q-4 14-14 26q0 10 6 13-4 8 6 11 2 10 22 8zM80 46q24-32 34-20 0 10-6 13 4 8-6 11-2 10-22 8z', '#fff')
    + `<g filter="url(#vol)">${r(17, 22, 66, 66, 11, '#ffc52e')}</g>` + `<text x="69" y="83" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" stroke-width="3" paint-order="stroke">?</text>`
    + face(48, 54, 1.15, 0) + p('M32 62q18 9 34-4-1 19-16 19-14 0-18-15z', '#8c2433') + p('M37 64q12 4 24-3v4q-12 6-23 3z', '#fff', NS) + patch(48, 54, 1.15) + pirateHat(50, 24, .95), '해적 럭키블럭');
  // 크리스탈 럭키블럭. cracks: 0~3 금이 간 정도
  const crystal = (cracks = 0) => wrap('-20 -26 140 136', p('M50-14L93 14 99 64 50 100 1 64 7 14z', '#8fe6ff') + `<g stroke="none">${p('M50-14L7 14 30 26 50 8z', '#dffaff')}${p('M50-14L93 14 70 26 50 8z', '#a9c8ff')}${p('M7 14L1 64 24 62 30 26z', '#b6f3ff')}${p('M93 14l6 50-23-2-6-36z', '#8f9dff')}${p('M1 64l49 36V80L24 62z', '#5fbcf5')}${p('M99 64L50 100V80l26-18z', '#7a72ec')}${p('M30 26L50 8l20 18 6 36-26 18-26-18z', '#9feaff')}${p('M30 26L50 8l4 26-28 24z', '#fff', 'opacity=".5"')}</g>`
    + p('M50-14L93 14 99 64 50 100 1 64 7 14z') + p('M13 19l-4 30M18 14l10-6', 'none', 'stroke="#fff" stroke-width="5"') + face(50, 47, 1.1, 2)
    + (cracks ? `<g stroke="#fff" stroke-width="6">${p(['M70 26l8 12-9 8', 'M70 26l8 12-9 8 12 14M30 26l-9 14 10 8', 'M70 26l8 12-9 8 12 14-11 24M30 26l-9 14 10 8-12 18 18 20M50 8l-6-10'][cracks - 1])}</g><g stroke="#2b3f8f" stroke-width="2.5">${p(['M70 26l8 12-9 8', 'M70 26l8 12-9 8 12 14M30 26l-9 14 10 8', 'M70 26l8 12-9 8 12 14-11 24M30 26l-9 14 10 8-12 18 18 20M50 8l-6-10'][cracks - 1])}</g>` : '')
    + [[108, 4, 9], [-8, 30, 7], [102, 88, 6]].map(([x, y, k]) => p(`M${x} ${y - k}Q${x} ${y} ${x + k} ${y} ${x} ${y} ${x} ${y + k} ${x} ${y} ${x - k} ${y} ${x} ${y} ${x} ${y - k}z`, '#fff', 'stroke-width="2"')).join(''), '크리스탈 럭키블럭');
  const axe = (i) => wrap('0 0 60 60', p('M16 54L40 10', 'none', 'stroke-width="9"') + p('M16 54L40 10', 'none', 'stroke="#b57a45" stroke-width="4"') + p('M32 8q-16-2-22 14 12 0 16 8l14-24z', D.axes[i].color));

  /* ---------- 맵 그림: 외곽선 없이 부드러운 명암 ---------- */
  const soft = (box, inner, label) => `<svg viewBox="${box}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;
  const shadow = (x, y, a, b) => e(x, y, a, b, '#000', 'opacity=".32"');
  const line = (d, col, w = 3, x = '') => p(d, 'none', `stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}`);
  const mix = (hex, to, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  // 여러 그림이 같이 쓰는 그라데이션과 명암 필터
  function defs() {
    const lin = (id, a, z, v = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${1 - v}" y2="${v}"><stop stop-color="${a}"/><stop offset="1" stop-color="${z}"/></linearGradient>`;
    const rad = (id, a, z, mid = '') => `<radialGradient id="${id}" cx=".48" cy=".45" r=".62"><stop stop-color="${a}"/>${mid}<stop offset="1" stop-color="${z}"/></radialGradient>`;
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <filter id="vol" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
        <feOffset in="SourceAlpha" dx="-9" dy="-10" result="o1"/><feGaussianBlur in="o1" stdDeviation="3" result="b1"/><feComposite in="SourceAlpha" in2="b1" operator="out" result="s1"/>
        <feFlood flood-color="#7a5fa8"/><feComposite in2="s1" operator="in" result="shade"/><feBlend in="shade" in2="SourceGraphic" mode="multiply" result="r1"/>
        <feOffset in="SourceAlpha" dx="9" dy="11" result="o2"/><feGaussianBlur in="o2" stdDeviation="3" result="b2"/><feComposite in="SourceAlpha" in2="b2" operator="out" result="s2"/>
        <feFlood flood-color="#fff" flood-opacity=".75"/><feComposite in2="s2" operator="in" result="hi"/><feBlend in="hi" in2="r1" mode="soft-light"/>
      </filter>
      ${D.lands.map((b) => rad('leaf-' + b.id, mix(b.leaf, '#ffffff', .14), mix(b.leaf, '#0a2a30', .42)) + lin('bark-' + b.id, mix(b.trunk, '#000000', .5), mix(b.trunk, '#000000', .15), 0)).join('')}
      ${D.skins.map((k) => lin('body-' + k.id, k.shirt, mix(k.pants, '#10182c', .35))).join('')}${lin('ob-cape', '#3b1a63', '#07030e')}<radialGradient id="ob-aura"><stop stop-color="#c04dff" stop-opacity=".55"/><stop offset=".55" stop-color="#6a1fd0" stop-opacity=".28"/><stop offset="1" stop-color="#6a1fd0" stop-opacity="0"/></radialGradient>
      ${rad('skin', '#fffbe6', '#f0b850', '<stop offset=".55" stop-color="#ffe9b0"/>')}${rad('skin-fire', '#ffe9cf', '#e8804a', '<stop offset=".55" stop-color="#ffc9a0"/>')}${rad('skin-rot', '#eef8c8', '#7fa64a', '<stop offset=".55" stop-color="#c4dd8a"/>')}${rad('skin-ice', '#ffffff', '#8fc4e8', '<stop offset=".55" stop-color="#e2f2fc"/>')}${rad('skin-toxic', '#fbffd8', '#a4cc2f', '<stop offset=".55" stop-color="#e2f58a"/>')}${rad('skin-space', '#f6e8ff', '#a37be0', '<stop offset=".55" stop-color="#dcc2fa"/>')}${rad('gold', '#fff0a0', '#f0940f', '<stop offset=".5" stop-color="#ffcf33"/>')}${lin('wood', '#8a3a1c', '#54200f', 0)}${lin('plank', '#9a6844', '#5f3a28')}${lin('door', '#3f9a58', '#1f6a3f')}
    </defs></svg>`;
  }

  // 무한대 코인의 동그란 부분. dy = 무한대 무늬를 옮기는 거리
  const coinArt = (dy = 0) => `<g stroke="#8a4a06">${c(60, 38, 27, 'url(#gold)')}${c(60, 38, 20, 'none', 'stroke-width="2"')}<g transform="translate(0 ${dy})">${p('M60 38q-6-9-12-3.5t0 8q6 4.5 12-4.5t12-4.5q6 3 0 8t-12-3.5z', 'none', 'stroke-width="4.5"')}</g>${p('M42 26q5-9 14-10', 'none', 'stroke="#fff" stroke-width="3"')}</g>`;
  // 날개 달린 코인. 컷신에 나온다
  const wingCoin = () => wrap('0 0 120 76', `<g stroke="#9a5a12">${p('M42 40Q34 14 2 14q4 10 12 13-4 6 6 11 0 8 24 10zM78 40q8-26 40-26-4 10-12 13 4 6-6 11 0 8-24 10z', '#fff3dc')}${p('M40 36L20 25M40 42l-14-4M80 36l20-11M80 42l14-4', 'none', 'stroke-width="2"')}</g>${coinArt()}`, '인피니티 코인');
  const cash = () => soft('0 0 40 40', p('M14 11q-13 12-10 21 2 6 16 6t16-6q3-9-10-21z', '#f2b632') + p('M12 4q4 3 8 0 4 3 8 0l-3 7H15z', '#d18d18') + r(13, 10, 14, 4, 2, '#8a5312') + line('M24 20q-8-4-8 0 0 3 4 4t4 4q0 4-9 1M20 16.5v16', '#7a4a08', 2.4));

  const farmHat = (brim, top, band) => e(40, 21, 25, 7, brim) + p('M25 20Q24 3 40 3t15 17q-15 6-30 0z', top) + p('M25 17q15 6 30 0v4q-15 6-30 0z', band);
  const hats = {
    farmer: farmHat('#8a4a16', '#a35a1e', '#5e2f0c'),
    cowboy: p('M10 13q12 10 30 10t30-10q-2 17-30 17T10 13z', '#5e3417') + p('M24 23Q23 3 33 4q7 5 14 0 10-1 9 19-16 6-32 0z', '#8a5228'),
    wizard: e(40, 22, 27, 7, '#3b2780') + p('M25 20L46-12l10 32q-15 6-31 0z', '#6a4bc4') + star(42, 9, 5, 6, 2.6, '#ffd93b'),
    astro: '',
  };
  const eyes = c(34, 33, 2.8, '#111') + c(46, 33, 2.8, '#111');
  const bodyArt = (fill, head, arm = '#ffdc94') => shadow(40, 101, 24, 7)
    + `<g class="leg a">${r(29, 80, 9, 20, 3, '#2a3348')}</g><g class="leg b">${r(42, 80, 9, 20, 3, '#2a3348')}</g>`
    + r(14, 56, 9, 23, 4, arm) + `<g class="arm">${r(57, 56, 9, 23, 4, arm)}<g class="held" transform="translate(50 40) scale(.62)"></g></g>`
    + r(24, 52, 32, 34, 7, fill) + head;
  // 보석 조각. a: 밝은 색, b: 어두운 색
  const jewel = (x, y, k, a, b) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M-10-5L-5-12H5L10-5 0 11z', a, `stroke="${mix(b, '#0a1030', .5)}" stroke-width="2" stroke-linejoin="round"`)}${p('M-10-5H10L0 11z', b, 'opacity=".55"')}${p('M-4-5H4L0 11z', '#fff', 'opacity=".35"')}${p('M-9-6L-4.5-11.500H0L-4-5.500z', '#fff', 'opacity=".85"')}</g>`;
  const shine = (x, y, k) => p(`M${x} ${y - k}Q${x} ${y} ${x + k} ${y} ${x} ${y} ${x} ${y + k} ${x} ${y} ${x - k} ${y} ${x} ${y} ${x} ${y - k}z`, '#fff');
  const spike = (x, y, w, h, a, b) => p(`M${x - w} ${y}L${x - w * .7} ${y - h * .7} ${x} ${y - h} ${x + w * .7} ${y - h * .7} ${x + w} ${y}z`, a, `stroke="${b}" stroke-width="1.5" stroke-linejoin="round"`) + p(`M${x} ${y - h}L${x + w * .7} ${y - h * .7} ${x + w} ${y}H${x + w * .2}z`, b, 'opacity=".5"');
  // 크리스탈 럭키블럭의 스킨 네 벌. behind: 뒷모습(낚시터)
  const GEMS = {
    crystal: (behind) => ({
      back: '',
      body: p('M23 53q17 7 34 0l-2 21q-15 15-30 0z', '#e4f9ff', 'stroke="#5fa8cf" stroke-width="2"') + line('M40 57v24', '#9fd8ee', 2) + (behind ? '' : jewel(40, 66, .62, '#9ff4ff', '#2f9fe0'))
        + [[19, 1], [61, -1]].map(([x, k]) => e(x, 57, 9.5, 7.500, '#cdeffb', 'stroke="#5fa8cf" stroke-width="2"') + spike(x - k * 3, 53, 4, 13, '#bff8ff', '#4fb8ea')).join('') + r(24, 79, 32, 6, 2, '#3f8fd0') + r(36, 78, 8, 8, 2, '#ffd84a'),
      head: spike(31, 14, 5, 19, '#a6f2ff', '#3fa5e0') + spike(49, 14, 5, 19, '#a6f2ff', '#3fa5e0') + spike(40, 14, 6.5, 29, '#dcfbff', '#56bdf0') + (behind ? c(40, 34, 21, '#c4e6f4', 'stroke="#5fa8cf" stroke-width="2"') + line('M40 15v36', '#8fc8e2', 2.500)
        : c(40, 34, 18, 'url(#skin)') + eyes + p('M18 39Q15 12 40 12t22 27l-7 15-7-6V29q-8-4-16 0v19l-7 6z', '#d5f1fb', 'stroke="#5fa8cf" stroke-width="2" stroke-linejoin="round"') + line('M23 30q2-11 11-13', '#fff', 3) + line('M31 27q9-5 18 0', '#ffd84a', 3.500) + jewel(40, 20, .42, '#9ff4ff', '#2f9fe0')) + shine(66, 2, 7) + shine(13, 20, 5),
    }),
    sapphire: (behind) => ({
      back: line('M14 72L68 8', '#2a2f4a', 7) + line('M58 20L68 8', '#4f7dff', 4.500) + line('M53 15l12 10', '#ffd84a', 4) + p('M57 21q15-5 22 5-9-1-12 3 7 4 7 12-8-8-18-10z', '#4f7dff', 'stroke="#16246b" stroke-width="1.800" stroke-linejoin="round"'),
      body: p('M24 54l32 24v8H46L24 66z', '#1b2f8f', 'opacity=".85"') + line('M25 53l30 22M55 53L37 67', '#6f9bff', 2.500) + r(24, 76, 32, 7, 1, '#16246b') + (behind ? '' : jewel(40, 79, .46, '#8fb4ff', '#1f4be0')) + [18.5, 61.5].map((x) => r(x - 5.500, 68, 11, 11, 3, '#16246b') + line(`M${x - 5} 72h10`, '#6f9bff', 1.800)).join(''),
      head: c(40, 33, 21, '#2343b8') + p('M40 12a21 21 0 0 1 0 42q12-20 0-42z', '#16246b', 'opacity=".55"') + line('M25 22q5-7 13-7', '#6f9bff', 2.500) + (behind ? p('M19 24q21 7 42 0v8q-21 7-42 0z', '#4f7dff') : p('M22 31q18-9 36 0v6q-18 9-36 0z', 'url(#skin)', 'stroke="#101a52" stroke-width="2"') + p('M30 31l8 3q-1 4-5 3.500-3-1-3-6.500zM50 31l-8 3q1 4 5 3.500 3-1 3-6.500z', '#1f4be0') + c(35, 34.500, 1.2, '#fff') + c(45, 34.500, 1.2, '#fff')
        + p('M19 21q21-7 42 0v8q-21-7-42 0z', '#4f7dff', 'stroke="#16246b" stroke-width="1.800" stroke-linejoin="round"') + jewel(40, 21, .5, '#bcd2ff', '#1f4be0')) + shine(64, 44, 5),
    }),
    ruby: (behind) => ({
      back: p('M24 52Q2 84 8 104q8-6 14 0 9-6 18 0 9-6 18 0 6-6 14 0 6-20-16-52z', '#8c1236', 'stroke="#4a0a24" stroke-width="2" stroke-linejoin="round"') + line('M17 92q0-16 8-30M63 92q0-16-8-30', '#c42a55', 2.500),
      body: (behind ? p('M24 52Q10 80 14 100q8-6 13 0 7-5 13 0 6-5 13 0 5-6 13 0 4-20-10-48z', '#a8163f', 'stroke="#4a0a24" stroke-width="2"') : p('M26 54h28l-6 12h-16z', '#4a0a24') + jewel(40, 63, .66, '#ff8fab', '#d3103f') + line('M30 80h20', '#ffc62e', 3.500)) + p('M19 60L10 38q12 6 17 13h26q5-7 17-13l-9 22q-21-8-42 0z', '#5c0d2c', 'stroke="#ffc62e" stroke-width="1.800" stroke-linejoin="round"'),
      head: [1, -1].map((k) => `<g transform="translate(${k < 0 ? 80 : 0} 0) scale(${k} 1)">${p('M28 21Q4 17 7-10q9 16 27 20z', '#3a0a1e', 'stroke="#ff6f92" stroke-width="1.800" stroke-linejoin="round"')}${line('M12 6q5 7 12 9', '#ff6f92', 1.800)}</g>`).join('') + c(40, 34, 18, behind ? '#3a0a1e' : 'url(#skin)') + (behind ? '' : p('M28 27l11 5-3 5q-7 0-8-10zM52 27l-11 5 3 5q7 0 8-10z', '#ff1f4b', 'stroke="#4a0a24" stroke-width="1.500" stroke-linejoin="round"') + c(35, 33, 1.3, '#fff') + c(45, 33, 1.3, '#fff') + p('M31 43q9 5 18 0-2 8-9 8t-9-8z', '#4a0a24') + p('M33.500 44l2 4 2-3.200zM46.500 44l-2 4-2-3.200z', '#fff'))
        + p('M22 24L19 4l10 8L40-4l11 16 10-8-3 20q-18 6-36 0z', '#ffc62e', 'stroke="#8a4a06" stroke-width="2" stroke-linejoin="round"') + jewel(40, 15, .52, '#ff9db6', '#d3103f') + jewel(28.500, 19, .3, '#ff9db6', '#d3103f') + jewel(51.500, 19, .3, '#ff9db6', '#d3103f'),
    }),
    diamond: (behind) => ({
      back: p('M23 52Q0 86 5 105q9-7 17 0 9-6 18 0 9-6 18 0 8-7 17 0 5-19-18-53z', '#7fa8ff', 'stroke="#5a7fd6" stroke-width="2" stroke-linejoin="round"') + p('M5 105q9-7 17 0 9-6 18 0 9-6 18 0 8-7 17 0l-2-8q-8-5-15 0-9-5-18 0-9-5-18 0-7-5-15 0z', '#fff'),
      body: (behind ? p('M23 52Q9 80 12 102q7-6 14 0 7-5 14 0 7-5 14 0 7-6 14 0 3-22-11-50z', '#8fb4ff', 'stroke="#5a7fd6" stroke-width="2"') : line('M40 60v25', '#bcd6ff', 2) + r(24, 77, 32, 6, 1, '#ffd84a') + jewel(40, 80, .44, '#fff', '#7fdcff') + jewel(40, 66, .78, '#ffffff', '#6fd4ff')) + e(40, 55, 24, 7, '#fff', 'stroke="#c4d8f0" stroke-width="1.800"') + [22, 31, 49, 58].map((x) => e(x, 55, 1.400, 2.400, '#3a4a6a')).join(''),
      head: c(40, 34, 18, 'url(#skin)') + (behind ? c(40, 34, 18, '#e8c98a') : eyes + p('M28 42q6-5 12-1 6-4 12 1-5 6-12 2-7 4-12-2z', '#fff', 'stroke="#c4d8f0" stroke-width="1.500"'))
        + p('M20 22L14-6l14 11L40-14 52 5 66-6l-6 28q-20 7-40 0z', 'url(#gold)', 'stroke="#8a4a06" stroke-width="2" stroke-linejoin="round"') + p('M20 17q20 7 40 0v6q-20 7-40 0z', '#fff3c0') + jewel(40, 7, .72, '#ffffff', '#6fd4ff') + jewel(26, 13, .36, '#ffffff', '#6fd4ff') + jewel(54, 13, .36, '#ffffff', '#6fd4ff') + c(14, -7, 3, '#fff') + c(40, -14, 3.500, '#fff') + c(66, -7, 3, '#fff') + shine(70, 24, 7) + shine(9, 18, 5) + shine(72, 62, 5),
    }),
  };
  // 옵시디언 검사: 깨진 흑요석 갑옷 사이로 보라색 빛이 샌다. ob-로 시작하는 것은 style.css가 움직인다
  GEMS.obsidian = (behind) => {
    const rim = 'stroke="#9450ff" stroke-width="1" stroke-linejoin="round"', dim = 'stroke="#5b3596" stroke-width=".9" stroke-linejoin="round"', pair = (x) => x + `<g transform="matrix(-1 0 0 1 80 0)">${x}</g>`;
    const crack = (d, w = 1.4) => line(d, '#a02bff', w + 2.6, 'opacity=".5"') + line(d, '#ff9dff', w), blade = (x, y, w, h, lean = 0) => `<g transform="translate(${x} ${y}) rotate(${lean})">${p(`M${-w} 0L${-w * .8} ${-h * .62} 0 ${-h} ${w * .8} ${-h * .62} ${w} 0z`, '#150d24', rim)}${p(`M0 0V${-h}L${-w * .8} ${-h * .62} ${-w} 0z`, '#4b2f7d')}${line(`M${-w * .45} ${-h * .2}V${-h * .6}`, '#c79bff', .9)}</g>`;
    const chip = (x, y, k, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${p('M0-9L5-2 3 8-3 9-5-1z', '#1b1130', rim)}${p('M0-9L-5-1-3 9 0 2z', '#5a3a94')}</g>`;
    const sword = `<g transform="translate(46 50) rotate(38)">${p('M-6-16L-7.500 46-3 52-5 57 0 70 6 55 4 50 7.500 44 6-16z', '#120a20', rim)}${p('M-6-16L-7.500 46-3 52-5 57 0 70V-16z', '#3a2463')}${crack('M0-12L-1.500 6 2 18-1 32 1.500 46 0 60', 1.5)}${p('M-17-22L-6-15H6L17-22 12-27 4-22H-4L-12-27z', '#1b1130', rim)}${r(-2.5, -41, 5, 20, 2, '#3a2463', dim)}${jewel(0, -18, .42, '#ffb3ff', '#b01dff')}${jewel(0, -43, .36, '#ffb3ff', '#b01dff')}</g>`;
    const cape = p('M23 51Q-4 78 2 107L9 100 13 108 20 99 27 107 33 100 40 109 47 100 53 107 60 99 67 108 71 100 78 107Q84 78 57 51z', 'url(#ob-cape)', rim) + crack('M14 101Q12 84 22 68M66 101Q68 84 58 68M27 102l3-14', 1);
    return {
      back: e(40, 44, 44, 62, 'url(#ob-aura)', 'class="ob-glow"') + `<g class="ob-glow">${e(40, 101, 36, 9.5, 'none', 'stroke="#c04dff" stroke-width="1.800"')}${e(40, 101, 29, 7, 'none', 'stroke="#ff9dff" stroke-width="1.200" stroke-dasharray="5 4"')}</g>`
        + (behind ? '' : cape + sword) + `<g class="ob-float">${chip(5, 30, .8, -18)}${chip(76, 62, .7, 30)}${chip(1, 74, .55, 24)}</g><g class="ob-float b">${chip(75, 22, .75, 22)}${chip(-1, 52, .5, 8)}${chip(80, 42, .5, -20)}</g>`,
      body: p('M23 52H57L55 72 51 87H29L25 72z', '#150d24', rim) + p('M23 52H40V66L27 76 25 72z', '#3a2463') + p('M40 52H57L53 64 40 66z', '#241640') + p('M27 76L40 66 53 76 51 87H29z', '#1e1236')
        + (behind ? '' : crack('M40 66L30 56M40 66l11-9M40 66l-9 13M40 66l8 14', 1.1) + c(40, 66, 8.500, '#c04dff', 'opacity=".35" class="ob-glow"') + jewel(40, 66, .72, '#ffe0ff', '#c42dff')) + p('M25 78h30l-1.500 6h-27z', '#0b0614', rim) + p('M28 84l6 0-1 11-6-4zM52 84l-6 0 1 11 6-4zM35 84h10l-2 13h-6z', '#2a1a49', dim)
        + pair(blade(12, 53, 4, 24, -26) + blade(17, 51, 4.500, 30, -9) + p('M7 62L11 51 21 48 29 53 27 62 17 67z', '#1b1130', rim) + p('M7 62L11 51 21 48 18 57z', '#5a3a94') + crack('M18 57l6 4', .9)) + (behind ? cape + sword : ''),
      head: pair(p('M25 21Q6 20 3-9Q12 7 30 10z', '#150d24', rim) + p('M25 21Q6 20 3-9Q9 12 27 15z', '#5a3a94') + blade(31, 14, 4, 21, -10)) + blade(40, 13, 5.500, 31)
        + p('M19 31L23 17 40 9 57 17 61 31 58 45 49 54 40 58 31 54 22 45z', '#150d24', rim) + p('M19 31L23 17 40 9V24z', '#5a3a94') + p('M40 9L57 17 61 31 40 24z', '#2c1c48') + p('M22 45L31 54 40 58V46z', '#33205a') + line('M25 20l12-7', '#d3b3ff', 1.6)
        + (behind ? crack('M40 24L32 36 42 44 38 56M32 36l-9 2', 1.2) : p('M20 30L40 36 60 30 56 43 40 47 24 43z', '#040108', dim) + `<g class="ob-fire">${pair(p('M28 36Q17 33 13 19 20 27 31 32z', '#b52dff', 'opacity=".75"'))}</g>` + pair(p('M25.500 33.500L37.500 37.800 35 42 28 40z', '#e23dff') + p('M28.500 35.800L36 38.500 34.500 40.600 30 39.300z', '#fff')) + crack('M40 47l-2 4 3 3-1 4M58 32l-6-6 1-5', 1) + jewel(40, 21, .46, '#ffe0ff', '#c42dff')) + shine(70, 8, 5) + shine(10, 88, 4),
    };
  };
  function farmer(skinId, behind = false) {
    const s = D.skins.find((k) => k.id === skinId);
    if (GEMS[s.id]) { const g = GEMS[s.id](behind); return soft('0 -19 80 131', g.back + bodyArt(`url(#body-${s.id})`, g.body + g.head, s.arm), s.name); }
    const extra = s.id === 'astro' ? c(40, 33, 25, '#bfeaff', 'opacity=".4"') + line('M25 24q4-8 12-10', '#fff', 4) : s.id === 'wizard' ? p('M29 40q11 6 22 0-1 18-11 21-10-3-11-21z', '#f4f4f4') : '';
    return soft('0 -14 80 126', bodyArt(`url(#body-${s.id})`, c(40, 34, 18, 'url(#skin)') + (behind ? '' : eyes + extra) + hats[s.id]), s.name);
  }
  // 쇠스랑을 든 성난 농부
  const angryHead = c(40, 34, 19, '#ff9a72') + c(40, 34, 19, 'none', 'stroke="#c9472f" stroke-width="2"') + line('M28 25l10 5M52 25l-10 5', '#3a1508', 4) + c(34, 33, 2.8, '#111') + c(46, 33, 2.8, '#111') + p('M30 46q10-9 20 0-10 3-20 0z', '#5c0f12') + line('M33 45h14', '#fff', 2)
    + e(40, 21, 25, 7, '#b98a2e') + p('M25 20Q24 3 40 3t15 17q-15 6-30 0z', '#dcb04a') + p('M25 17q15 6 30 0v4q-15 6-30 0z', '#a3241c');
  const angry = () => soft('0 -14 80 126', bodyArt('#7d3b26', angryHead + line('M12 8l-7-7M10 18H1M68 8l7-7M70 18h9', '#fff', 3.5)) + line('M70 98V2M60 4v14q0 6 10 6t10-6V4M70 2v20', '#4b2c18', 4.5) + line('M60 4v14q0 6 10 6t10-6V4M70 2v20', '#d5dde6', 2.5), '성난 농부');
  const angryFace = () => soft('0 0 100 100', e(50, 50, 48, 48, '#3a0d0d', 'opacity=".55"') + `<g transform="translate(-22 -4) scale(1.8 1.75)">${angryHead}</g>`, '성난 농부');

  // 손님은 농부와 얼굴, 몸이 같고 지형마다 옷차림이 다르다. cloth: 옷 색, skin: 피부, arm: 소매, extra: 옷 위 장식, hats: 머리(번갈아 나온다)
  // hats와 mask는 반지름 25인 머리에 맞춰 그렸다. guest가 농부 머리 크기로 줄인다. own: 농부 크기로 그린 모자
  const bobble = (k) => c(40, -2, 6, '#fff') + p('M17 24Q17 2 40 2t23 22z', k) + r(14, 19, 52, 9, 4.5, '#fff');
  const flameHair = p('M18 22Q12 4 24-4q0 7 6 9Q31-8 43-13q-2 9 6 15 5-3 5-9 14 10 8 29-22-12-44 0z', '#ff7a1f') + p('M27 16q0-8 6-11 2 4 5 4 1-7 6-10 0 7 5 10 4 3 3 8-13-5-25-1z', '#ffd84a');
  const LOOKS = {
    green: { cloth: ['#ff9f6b', '#7cc7ff', '#c9a0ff', '#8fe08a', '#ff9fc4', '#ffd45e'], own: true, hats: [(k) => farmHat(mix(k, '#000000', .5), mix(k, '#000000', .3), mix(k, '#000000', .65)), () => farmHat('#d9a53f', '#f0c45c', '#c9472f'), () => farmHat('#6b7a3a', '#8b9c4c', '#4a5626')] },
    fire: { skin: 'skin-fire', arm: '#c4452a', cloth: ['#c4342a', '#e0561f', '#a82a3a'], extra: line('M25 66h30M25 77h30', '#ffd84a', 4), hats: [() => p('M14 21Q16-3 40-3t26 24q6 1 8 5-34-9-68 0 2-4 8-5z', '#d92f24') + p('M36-5h8v20h-8z', '#ffd84a') + p('M33 5h14v8q-7 7-14 0z', '#fff3cf'), () => flameHair] },
    rot: { skin: 'skin-rot', arm: '#9cc46a', cloth: ['#6b5a7a', '#5d6b4a', '#7a5a48'], extra: p('M24 80l5 8 5-7 6 8 5-8 5 7 6-8v7H24z', '#4a4f35') + r(28, 60, 10, 9, 2, '#a88f5a') + line('M30 62l6 5M36 62l-6 5', '#3d3a2a', 1.6), hats: [() => line('M20 19l38-6', '#f3ecd8', 7) + line('M20 25l36-7', '#ddd2b6', 3), () => e(40, 13, 25, 7, '#5d3a78') + p('M20 12Q21-9 40-9t20 21q-20 6-40 0z', '#8a56ad') + c(31, 2, 4, '#e8d8f4') + c(47, -2, 3, '#e8d8f4') + c(50, 8, 3, '#e8d8f4'), () => line('M26 14l-6-9M40 9V-3M53 14l7-8', '#4b5a2c', 4)] },
    bolt: { arm: '#ffd21f', cloth: ['#ffd21f', '#ffbe1a', '#ffe04a'], extra: p('M42 56l-9 14h6l-3 12 12-16h-7l4-10z', '#3a3f8f'), hats: [() => p('M13 36Q9 6 40 4t27 32q-6-18-27-18T13 36z', '#ffd21f') + p('M20 21q20-11 40 0', 'none', 'stroke="#d99a0c" stroke-width="3"'), () => p('M17 24L10 6l12 5 1-16 11 10 7-15 7 15 11-9 0 15 12-4-8 17q-23-13-46 0z', '#6a63e0')] },
    ice: { skin: 'skin-ice', arm: '#4f9bd9', cloth: ['#4f9bd9', '#6f7fe0', '#5cc0d0'], extra: r(22, 52, 36, 9, 4.5, '#e84a5f') + r(44, 57, 9, 19, 3, '#e84a5f') + line('M45 72h7', '#fff', 2.5) + c(33, 70, 2, '#fff') + c(33, 79, 2, '#fff'), hats: [bobble, () => p('M16 32Q14 6 40 6t24 26', 'none', 'stroke="#3f4a66" stroke-width="5"') + c(15, 34, 8, '#ff8fb0') + c(65, 34, 8, '#ff8fb0'), bobble] },
    toxic: { skin: 'skin-toxic', arm: '#e8d21f', cloth: ['#f0dc2a', '#ffb41f', '#c9e03a'], extra: c(40, 69, 9, '#22261c') + [0, 120, 240].map((a) => p('M40 69L36 62a8 8 0 0 1 8 0z', '#f0dc2a', `transform="rotate(${a} 40 69)"`)).join('') + c(40, 69, 2, '#22261c'), mask: r(31, 43, 18, 13, 6, '#4b5160') + c(29, 50, 5, '#7be04a') + c(51, 50, 5, '#7be04a'), hats: [(k) => p('M12 38Q8 4 40 3t28 35q-5-20-28-20T12 38z', k) + r(35, 6, 10, 7, 2, '#22261c'), () => line('M32 11q-6-8-1-14M48 11q6-8 1-14', '#7be04a', 4) + c(31, -5, 4.5, '#c8ff5a') + c(49, -5, 4.5, '#c8ff5a')] },
    sea: { arm: '#ffffff', cloth: ['#ffffff', '#f4fbff'], extra: line('M26 60h28M26 68h28M26 76h28', '#2f7fd0', 4) + p('M30 52h20l-10 9z', '#e84a5f'), hats: [() => p('M21 15h38l-3-12q-16-7-32 0z', '#fff') + r(18, 11, 44, 8, 4, '#2f5fb0') + c(40, 7, 3, '#ffcf33'), () => line('M66 40V6q0-5 5-5', '#ff8a2e', 5) + line('M16 28h48', '#1f8f9a', 5), () => star(40, 6, 5, 14, 6, '#ff9147') + c(37, 5, 1.5, '#5a2a10') + c(43, 5, 1.5, '#5a2a10')] },
    space: { arm: '#e6e9f4', cloth: ['#eef0fa', '#dfe4f6', '#f6eefe'], skins: ['skin', 'skin-rot', 'skin-space'], extra: r(31, 63, 18, 13, 3, '#5a6390') + c(36, 67, 2, '#ff5a6a') + c(42, 67, 2, '#6dff8a') + line('M35 72h10', '#7fdcff', 2), hats: [() => c(40, 33, 30, '#bfe6ff', 'opacity=".3"') + c(40, 33, 30, 'none', 'stroke="#e6e9f4" stroke-width="4"') + line('M20 22q5-9 14-11', '#fff', 4), () => line('M31 11L25-4M49 11l6-15', '#8f7be0', 4) + c(24, -6, 5, '#ff7ad9') + c(56, -6, 5, '#ff7ad9')] },
    dark: { skin: 'skin-space', arm: '#33204f', cloth: ['#33204f', '#40265f', '#2a2450'], extra: p('M24 52h32v8q-16 9-32 0z', '#1c1030') + c(40, 58, 4, '#d05cff') + line('M40 64v20', '#1c1030', 2.5), hats: [(k) => p('M11 46Q4-4 40-7t29 53q-2-30-29-30T11 46z', k) + line('M14 40Q12 12 40 12t26 28', '#d05cff', 2.5), (k) => e(40, 13, 29, 7, '#1c1030') + p('M24 12Q26-4 46-20q-2 14 10 32-16 6-32 0z', k) + line('M25 9q15 6 30 0', '#d05cff', 3), (k) => p('M11 46Q4-4 40-7t29 53q-2-30-29-30T11 46z', k) + c(40, 2, 6.5, '#fff') + c(40, 3, 3.4, '#d01f4f') + c(40, 3, 1.6, '#111')] },
  };
  function guest(look, biome = 'green') {
    const k = LOOKS[biome], pick = (list) => list[look % list.length], col = pick(k.cloth);
    const hat = (k.mask || '') + k.hats[Math.floor(look / 3) % k.hats.length](col);
    return soft('0 -14 80 126', bodyArt(col, (k.extra || '') + c(40, 34, 18, `url(#${k.skins ? pick(k.skins) : k.skin || 'skin'})`) + eyes
      + (k.own ? hat : `<g transform="translate(40 34) scale(.72) translate(-40 -34)">${hat}</g>`), k.arm), '손님');
  }

  function tree(b) {
    const L = `url(#leaf-${b.id})`, dark = mix(b.leaf, '#0a2a30', .5);
    const dots = (list, col, op = 1) => list.map(([x, y, q]) => c(x, y, q, col, `opacity="${op}"`)).join('');
    const tops = {
      green: p('M110 4C70 4 42 34 36 78 14 96 0 122 6 152c6 36 34 54 58 74 14 12 30 16 46 16s32-4 46-16c24-20 52-38 58-74 6-30-8-56-30-74C178 34 150 4 110 4z', L),
      fire: p('M118 0c10 34 48 44 56 84 10-6 12-18 10-30 30 40 38 86 18 126-18 38-54 62-92 62s-74-24-92-62C0 144 6 104 34 70c0 14 4 22 12 28C46 54 104 44 118 0z', L) + p('M112 92c8 26 42 38 44 76 2 34-20 56-46 56s-48-20-46-54c2-24 16-30 20-50 8 6 10 12 10 20 10-12 16-26 18-48z', '#ffc93d', 'opacity=".75"'),
      rot: p('M112 10C74 2 44 28 38 64 8 74-4 112 12 142c-8 26 4 50 18 60l6-16 12 38 12-30 16 48 16-40 16 34 16-36 18 34 10-42 16 28 8-34c22-10 34-34 22-58 14-34-4-62-34-68C176 24 146 6 112 10z', L) + dots([[70, 86, 13], [148, 70, 10], [130, 140, 15], [54, 142, 8], [178, 132, 9]], '#23260f', .5),
      bolt: star(110, 122, 14, 118, 92, L, -90) + p('M118 50l-36 72h26l-12 62 52-84h-28l18-50z', '#fffbe0', 'opacity=".8"'),
      ice: p('M110 0l58 92H52z', L) + p('M110 52l78 104H32z', L) + p('M110 112l100 130H10z', L) + p('M110 0l24 38q-12 10-24 0-12 10-24 0zM52 156l20-26q10 14 20 2 12 14 22 0 12 12 22-2 8 10 14 2l38 24z', '#fff', 'opacity=".8"') + p('M10 242l22-28q14 16 28 0 16 18 32 0 16 18 32 0 16 16 32 0 14 12 28-4l26 32z', '#fff', 'opacity=".85"'),
      toxic: p('M110 6C66 6 34 34 30 80 6 96-2 128 10 158c6 16 8 24 8 44 0 14 18 14 18 0v-12q6 6 12 8v36c0 16 22 16 22 0v-24h20v44c0 14 20 14 20 0v-44h22v22c0 16 22 16 22 0v-32q8-2 14-8v22c0 14 18 14 18 0 0-26 2-36 8-54 8-28 0-58-24-80-4-46-36-74-60-74z', L) + dots([[70, 80, 15], [150, 110, 20], [96, 150, 11], [128, 50, 9], [48, 130, 8]], '#efffb0', .6),
      sea: [[-46, 40], [46, 40], [-24, 14], [24, 14], [0, 0]].map(([a, y]) => `<g transform="rotate(${a} 110 244)">${p(`M110 ${y + 4}q38 26 22 62-14 28 6 58 18 34-8 66-4 36-20 56-16-20-20-56-26-32-8-66 20-30 6-58-16-36 22-62z`, L)}${line(`M110 ${y + 24}V236`, dark, 3, 'opacity=".6"')}</g>`).join('') + dots([[44, 70, 6], [178, 90, 8], [160, 40, 5], [66, 30, 4]], '#d6fff6', .7),
      space: c(110, 124, 112, L) + dots([[62, 80, 14], [156, 90, 20], [90, 176, 17], [160, 170, 9], [118, 44, 8]], '#5b2391', .5) + e(110, 126, 128, 26, 'none', 'stroke="#8ff0ff" stroke-width="7" opacity=".75" transform="rotate(-16 110 126)"') + star(70, 130, 4, 13, 4, '#fff') + star(140, 60, 4, 10, 3, '#fff') + star(136, 200, 4, 9, 3, '#fff'),
      dark: [[110, 62, 62], [48, 104, 50], [172, 104, 50], [34, 166, 44], [186, 166, 44], [76, 206, 44], [146, 206, 44], [110, 140, 76]].map(([x, y, q]) => c(x, y, q, L)).join('') + dots([[92, 34, 20], [40, 88, 15], [176, 84, 16], [26, 160, 12]], '#c98aff', .35) + dots([[142, 26, 5], [22, 126, 5], [198, 138, 6], [64, 226, 5], [166, 224, 5], [60, 62, 4]], '#ffb8ff')
        + p('M62 118l34 16q-4 18-20 16-15-3-14-32zM158 118l-34 16q4 18 20 16 15-3 14-32z', '#fff0a0', 'stroke="#2a0f45" stroke-width="5" stroke-linejoin="round"') + c(81, 138, 5, '#2a0f45') + c(139, 138, 5, '#2a0f45') + p('M58 172q52 24 104 0-8 44-52 44t-52-44z', '#1a0830', 'stroke="#2a0f45" stroke-width="5" stroke-linejoin="round"') + p('M68 178l9 16 10-11 11 15 12-14 12 14 11-15 10 11 9-16q-42 12-84 0z', '#fff'),
    };
    return soft('-10 0 240 310', shadow(110, 290, 96, 20) + p('M80 210h60l8 82q-38 10-76 0z', `url(#bark-${b.id})`) + line('M92 226v52M106 216v68M120 224v56M133 220v62', '#000', 3, 'opacity=".28"')
      + `<g class="leaves">${tops[b.id]}</g>`);
  }

  const text = (x, y, t, size, fill, x2 = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${fill}" ${x2}>${t}</text>`;
  const board = () => soft('0 0 110 110', shadow(55, 98, 40, 8) + r(24, 78, 10, 18, 2, '#5a382a') + r(76, 78, 10, 18, 2, '#5a382a') + r(14, 90, 82, 9, 4, '#4a2c22')
    + r(17, 26, 76, 58, 8, '#111522', 'stroke="#ffc21a" stroke-width="3.5"') + p('M44 34h22v9q0 10-11 11-11-1-11-11zM51 54h8v5h5v4H46v-4h5z', '#ffc21a') + line('M44 37h-6q0 9 8 9M66 37h6q0 9-8 9', '#ffc21a', 2.6) + line('M36 70h38M42 77h26', '#ffe9a8', 2.6)
    + r(2, 0, 106, 20, 6, '#1a1d2a', 'stroke="#ffc21a" stroke-width="2"') + text(55, 14, '레벨 TOP 10', 11, '#ffe9a8'), '레벨 TOP 10');
  // 퓨즈 머신: 코인이 반쯤 박힌 나무 몸통, 왼쪽에 안테나 달린 작은 상자
  const OUT = 'stroke="#21182b" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
  const sparkle = (x, y, k) => p(`M${x} ${y - k}q1 ${k - 1} ${k} ${k}-${k - 1} 1-${k} ${k}-1-${k - 1}-${k}-${k} ${k - 1}-1 ${k}-${k}z`, '#fff', 'stroke-width="2"');
  const fuseBody = () => {
    const door = (x) => r(x, 113, 44, 55, 3, 'url(#door)', 'stroke-width="3.5"')
      + [0, 1, 2, 3, 4].map((i) => line(`M${x + 5} ${119.5 + i * 10.5}h34`, '#15502f', 4.5) + line(`M${x + 5} ${118 + i * 10.5}h34`, '#8fe39a', 2)).join('');
    const bolt = (x, y) => c(x, y, 4, '#8d93a6', 'stroke-width="2.5"');
    return shadow(106, 178, 94, 11) + `<g ${OUT}>`
      + r(70, 168, 14, 12, 3, '#4a2c22') + r(162, 168, 14, 12, 3, '#4a2c22')
      + `<g transform="translate(38.4 1.1) scale(1.41)">${coinArt(-7)}</g>`
      + r(62, 76, 122, 98, 6, 'url(#plank)') + line('M66 108h114M66 140h6M174 140h6', '#4a2c22', 2.5)
      + r(54, 70, 138, 16, 6, '#a9744c') + line('M62 75h122', '#d9a374', 3)
      + r(70, 91, 106, 15, 7, '#1d5a3c', 'stroke-width="3"')
      + ['#5fe07a', '#ff9d3a', '#b57bf0', '#ffd84a', '#7cc7ff', '#ff6f8f'].map((k, i) => c(80 + i * 17.2, 98.5, 4.6, k, 'stroke-width="2"') + c(78.7 + i * 17.2, 97, 1.3, '#fff', NS)).join('')
      + door(72) + door(130) + r(116, 110, 14, 60, 2, '#b98058', 'stroke-width="3.5"') + c(123, 139, 6.5, '#ffcf33', 'stroke-width="3"') + c(121, 137, 1.8, '#fff', NS)
      + bolt(62, 112) + bolt(62, 156) + bolt(184, 112) + bolt(184, 156)
      + p('M14 118V78M50 118V74', 'none', 'stroke-width="4"') + p('M14 82q7-6 12 0t10-2l-2 15q-5 4-10-1t-10 1z', '#6fd84f', 'stroke-width="3.5"') + c(14, 77, 4, '#ff6f5a', 'stroke-width="3"') + c(50, 73, 4, '#ff6f5a', 'stroke-width="3"')
      + r(6, 116, 50, 58, 6, 'url(#plank)') + r(2, 111, 58, 13, 5, '#a9744c') + r(14, 132, 34, 16, 3, '#123c4a', 'stroke-width="3"') + line('M19 140h8l4-4 5 7 3-3h4', '#6ff0ff', 2.2) + line('M13 157h36M13 166h36', '#4a2c22', 2.5)
      + '</g>';
  };
  const machine = () => soft('0 -14 200 220', fuseBody() + `<g ${OUT}>${sparkle(56, 40, 8)}${sparkle(188, 48, 7)}</g>`
    + r(48, 183, 116, 22, 7, '#141824', 'stroke="#3b4a68" stroke-width="2"') + text(106, 199, '인피니티 퓨즈', 14.5, '#fff'), '퓨즈 머신');

  // 손님 줄 옆의 장식 집
  const house = () => soft('0 0 160 166', shadow(80, 157, 74, 9) + `<g ${OUT}>`
    + r(108, 8, 16, 34, 2, '#8d6a58') + r(20, 60, 120, 96, 4, '#f3dcae') + line('M23 126h114M23 142h114', '#d9b981', 2.5)
    + p('M8 66L30 22h100l22 44z', '#c9472f') + line('M22 50h116M30 36h100', '#8f2b1c', 3) + line('M56 24l-6 40M80 24v40M104 24l6 40', '#8f2b1c', 2)
    + r(30, 108, 48, 32, 3, '#8fdcff') + line('M54 108v32M30 124h48', '#6b3a1e', 4) + line('M36 120l8-8', '#fff', 3)
    + p('M92 156v-38q0-12 16-12t16 12v38z', '#8a4a22') + line('M108 108v46', '#5e2f0c', 2.5) + c(117, 134, 3, '#ffcf33', 'stroke-width="2"')
    + [0, 1, 2, 3, 4, 5, 6].map((i) => p(`M${13 + i * 19.2} 74h19.200l0 18q-9.600 12-19.200 0z`, i % 2 ? '#fff6e2' : '#ff5a4a', 'stroke-width="3"')).join('') + r(10, 66, 140, 10, 4, '#a9744c')
    + r(38, 26, 84, 32, 7, 'url(#wood)', 'stroke="#ffb52e" stroke-width="3.5"') + '</g>' + text(80, 50, '상점', 23, '#ffe9a8'), '상점');

  // 10분 특성 그림: 보라 불꽃 달, 무지개 꼬리 별, 네잎클로버 퓨즈
  const moonPixels = (() => {
    // 숫자가 클수록 어두운 칸: 달 표면의 얼룩
    const gray = ['#fbf6f7', '#eee7ea', '#d3cbd0', '#a39ba2', '#7d7780'], map = ['00010100', '01000230', '10034201', '00023100', '23000010', '34200101', '12000321', '00101200'];
    let out = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      if (Math.hypot(x - 3.5, y - 3.5) < 4.2) out += `<rect x="${27 + x * 8}" y="${32 + y * 8}" width="8.3" height="8.3" fill="${gray[map[y][x]]}"/>`;
    }
    return out;
  })();
  const clover = (x, y, k) => `<g ${OUT} transform="translate(${x} ${y}) scale(${k})">${p('M2 6q4 18 14 24', 'none', 'stroke="#21182b" stroke-width="8"')}${p('M2 6q4 18 14 24', 'none', 'stroke="#2f9a45" stroke-width="3.5"')}${[[-13, -13], [13, -13], [-13, 13], [13, 13]].map(([a, b]) => c(a, b, 13, '#4fd85f')).join('')}${c(0, 0, 12, '#4fd85f', NS)}${line('M-16-16L16 16M16-16L-16 16', '#2f9a45', 2)}${c(-15, -18, 4, '#c4ffc0', NS)}</g>`;
  const events = {
    luck: () => soft('0 0 100 100', e(50, 50, 48, 48, '#07130c', 'opacity=".5"') + clover(49, 46, 1.35) + `<g ${OUT}>${sparkle(17, 24, 9)}${sparkle(84, 72, 9)}</g>`, '서버 럭 2배'),
    fish: () => soft('0 0 100 100', e(50, 50, 48, 48, '#0a1c33', 'opacity=".5"') + `<g ${OUT}>${p('M22 84L74 14', 'none', 'stroke-width="11"')}${p('M22 84L74 14', 'none', 'stroke="#e8b04a" stroke-width="5"')}${p('M20 88l12-16', 'none', 'stroke-width="15"')}${p('M20 88l12-16', 'none', 'stroke="#8f3326" stroke-width="8"')}${c(42, 70, 8, '#cfd9e0', 'stroke-width="3.5"')}${p('M74 14q10 22 4 46', 'none', 'stroke="#fff" stroke-width="2.5"')}${c(78, 68, 11, '#ff4d4d', 'stroke-width="4"')}${p('M67.5 69a10.5 10.5 0 0 0 21 0z', '#fff', 'stroke-width="3"')}</g>`, '낚시'),
    meteor: () => soft('0 0 116 116', `<g stroke-linejoin="round">${p('M62 106Q24 104 18 70 15 52 4 42q12-1 18 3-1-17-12-30 20 4 30 14 1-15-6-27 20 7 27 20 6-13 20-17-2 12 4 21 12-6 26-2-9 8-7 22 12 58-42 60z', '#f04bf2', 'stroke="#141018" stroke-width="6"')}${p('M58 98Q28 92 26 66 24 50 18 42q12 2 16 8-1-14-8-24 14 6 20 16 2-10 0-20 12 8 16 20 6-8 14-12 0 10 4 18 8-4 16-4-6 8-5 18 6 38-43 36z', '#ff9dfb')}</g>${moonPixels}`, '메테오'),
    rainbow: () => soft('0 0 100 100', ['#ff4d5e', '#ff9d2e', '#ffe14a', '#4fe06a', '#3fb4ff', '#a86bff'].map((k, i, all) => {
      const at = (j) => `${(46 - j * 7).toFixed(1)} ${(4 + j * 5.5).toFixed(1)}`;
      return p(`M72 72L${at(i)}L${at(i + 1)}z`, k, `stroke="${k}" stroke-width="1.5"`);
    }).reverse().join('') + star(72, 72, 4, 25, 5, '#fff') + star(72, 72, 4, 13, 4, '#fff', -45) + c(72, 72, 5, '#fff6c9'), '무지개 유성'),
    fuse: () => soft('0 -6 216 196', e(108, 96, 112, 98, '#07130c', 'opacity=".5"') + fuseBody()
      + `${clover(166, 122, 1.25)}<g ${OUT}>${sparkle(30, 40, 10)}${sparkle(188, 34, 10)}</g>`, '퓨즈 럭'),
  };
  events.raid = angryFace;
  events.log = () => soft('0 0 100 100', e(50, 50, 48, 48, '#14230f', 'opacity=".5"') + `<g ${OUT}>${p('M14 62h58a12 15 0 0 1 0 28H14z', '#8a4a28')}${e(16, 76, 9, 14, '#f0c48a')}${e(16, 76, 4, 7, 'none', 'stroke="#b57a45" stroke-width="2.5"')}${p('M44 64L70 16', 'none', 'stroke-width="13"')}${p('M44 64L70 16', 'none', 'stroke="#d99a5a" stroke-width="5"')}${p('M58 8q-26-2-32 24 16-6 28 4l14-22z', '#dfe8f2')}</g>`, '통나무 대회');
  // 멸종 해골, 꽃게, 새해 불꽃
  const skullArt = p('M50 8C24 8 9 26 9 49c0 13 6 21 14 26v13q27 11 54 0V75c8-5 14-13 14-26C91 26 76 8 50 8z', '#f6f2e6') + p('M22 30q8-12 20-14', 'none', 'stroke="#fff" stroke-width="5"')
    + e(33, 50, 12, 13, '#17101f', NS) + e(67, 50, 12, 13, '#17101f', NS) + p('M50 60l-6 11h12z', '#17101f', NS) + p('M36 79v13M45.5 80v14M54.5 80v14M64 79v13', 'none', 'stroke-width="3"');
  const eyesGlow = (col) => c(34, 51, 5, col, NS) + c(66, 51, 5, col, NS) + c(35.5, 49.5, 1.8, '#fff', NS) + c(67.5, 49.5, 1.8, '#fff', NS);
  // 팔다리가 다 있는 해골. 바닥에서도 돌아다니고 HUD에도 나온다
  const bone = (d, w = 6) => p(d, 'none', `stroke-width="${w + 5}"`) + p(d, 'none', `stroke="#f6f2e6" stroke-width="${w}"`);
  const skeleton = () => soft('0 0 100 130', `<g ${OUT}>`
    + `<g class="leg a">${bone('M43 94L39 107L41 120L33 122')}${c(39, 107, 3.5, '#f6f2e6', 'stroke-width="2.5"')}</g><g class="leg b">${bone('M57 94L61 107L59 120L67 122')}${c(61, 107, 3.5, '#f6f2e6', 'stroke-width="2.5"')}</g>`
    + `<g class="limb l">${bone('M36 66L23 76L15 65')}${bone('M15 65L8 60M15 65L13 56M15 65L20 57', 3)}</g><g class="limb r">${bone('M64 66L77 76L85 65')}${bone('M85 65L92 60M85 65L87 56M85 65L80 57', 3)}</g>`
    + bone('M50 58V92', 6) + bone('M36 66Q50 60 64 66M38 75Q50 70 62 75M41 83Q50 79 59 83', 4) + p('M38 88q12 6 24 0l-3 10q-9 4-18 0z', '#f6f2e6', 'stroke-width="3.5"')
    + `<g transform="translate(18 -3) scale(.64)">${skullArt}</g></g><g transform="translate(18 -3) scale(.64)">${eyesGlow('#4dffc0')}</g>`, '멸종');
  events.extinct = skeleton;
  events.crab = () => soft('0 0 100 100', `<g ${OUT}>${[-1, 1].map((k) => `<g transform="translate(50 0) scale(${k} 1)"><g class="leg ${k < 0 ? 'a' : 'b'}">${p('M20 66l18 6 4 12M16 74l14 8 2 10M22 58l20 2 6 10', 'none', 'stroke-width="9"')}${p('M20 66l18 6 4 12M16 74l14 8 2 10M22 58l20 2 6 10', 'none', 'stroke="#e8431f" stroke-width="4.5"')}</g>${p('M22 54q14-2 14-16', 'none', 'stroke-width="12"')}${p('M22 54q14-2 14-16', 'none', 'stroke="#ff6a3a" stroke-width="6.5"')}${p('M36 42Q22 34 26 18q2-9 10-12-1 9 4 14 3-7 9-9 4 12-1 21-4 9-12 10z', '#ff5a36')}${p('M9 44v-12', 'none', 'stroke-width="5"')}${c(9, 28, 7, '#fff')}</g>`).join('')}${e(50, 63, 30, 21, '#ff5a36')}${p('M30 54q8-8 20-8', 'none', 'stroke="#ffb08c" stroke-width="4"')}${p('M43 70q7 6 14 0', 'none', 'stroke-width="3.5"')}</g>${c(42, 29, 3.2, '#17101f', NS)}${c(58, 29, 3.2, '#17101f', NS)}`, '꽃게');
  const SPARKS = ['#ff4d6a', '#ffd84a', '#4fe0ff', '#b57bff', '#6dff8a', '#ff9d3a'];
  events.newyear = () => soft('0 0 100 100', Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6, k = SPARKS[i % 6], at = (q) => `${(50 + Math.cos(a) * q).toFixed(1)} ${(50 + Math.sin(a) * q).toFixed(1)}`, q = i % 2 ? 32 : 41;
    return line(`M${at(14)}L${at(q)}`, '#21182b', 9) + line(`M${at(14)}L${at(q)}`, k, 5) + `<circle cx="${at(q + 5).split(' ')[0]}" cy="${at(q + 5).split(' ')[1]}" r="4" fill="${k}"/>`;
  }).join('') + star(50, 50, 8, 20, 10, '#fff6c9') + c(50, 50, 6, '#fff'), '새해');
  // 스냅: 뿔 달린 큰 해골과 불꽃 지형의 거인 대장장이
  const bigSkull = () => soft('-26 -34 152 146', `<g ${OUT}>${[-1, 1].map((k) => p(`M${50 + k * 30} 20q${k * 26} 2 ${k * 32}-42 ${k * 18} 44 ${k * -24} 66z`, '#4a3b46')).join('')}${skullArt}${p('M50 9l-5 12 8 6-6 12M74 20l-5 9 5 6', 'none', 'stroke-width="3"')}${p('M17 38l24 7M83 38l-24 7', 'none', 'stroke-width="7"')}</g>${eyesGlow('#ff5a1f')}`, '해골');
  events.snap = bigSkull;
  const smith = () => soft('0 0 200 220', shadow(96, 210, 66, 11) + `<g ${OUT}>`
    + `<g class="leg a">${r(60, 158, 28, 48, 8, '#3a2a30')}${r(52, 194, 38, 16, 7, '#241a20')}</g><g class="leg b">${r(104, 158, 28, 48, 8, '#3a2a30')}${r(102, 194, 38, 16, 7, '#241a20')}</g>`
    + p('M50 92q-24 4-28 30l-4 24 20 6 16-34z', '#b5532f') + c(28, 154, 13, '#d9713f')
    + p('M46 92q50-24 100 0l-8 76q-42 14-84 0z', '#b5532f') + p('M62 104h68l6 72q-40 16-80 0z', '#4d3529') + line('M62 106q-6-10-4-18M130 106q6-10 4-18', '#4d3529', 7)
    + line('M80 128l10 12-8 12 12 14M112 126l-6 14 10 8-6 16', '#ff9a2e', 4) + r(60, 152, 72, 9, 3, '#2b1d18') + r(88, 149, 17, 15, 3, '#ffb52e')
    + e(48, 96, 20, 15, '#59606e') + e(144, 96, 20, 15, '#59606e') + line('M38 92q8-8 18-6M134 90q8-6 18-2', '#aab4c4', 3)
    + p('M58 40L34 8q-4 34 20 48zM134 40l24-32q4 34-20 48z', '#efe2c4')
    + r(62, 28, 68, 66, 26, '#e08a55') + p('M60 50Q58 18 96 18t36 32q-36-10-72 0z', '#59606e') + line('M96 18v26M70 30q10-8 20-8', '#aab4c4', 3.5)
    + p('M58 68q10 10 20 5 18-8 36 0 10 5 20-5 4 26-12 38l-4 14-10-6-12 14-12-14-10 6-4-14Q54 94 58 68z', '#ff7a1f') + p('M74 86q22-12 44 0-2 14-10 18l-12 8-12-8q-8-4-10-18z', '#ffc93d', NS) + p('M84 82q12 7 24 0', 'none', 'stroke="#3a1508" stroke-width="4.5"')
    + line('M72 50l16 7M120 50l-16 7', '#21182b', 5) + '</g>' + c(82, 62, 5, '#fff2a0') + c(110, 62, 5, '#fff2a0') + c(83, 62, 2.4, '#d92b0c') + c(109, 62, 2.4, '#d92b0c')
    + `<g class="smash" ${OUT}>${p('M142 94q26 4 26 30l-2 18-20 2-10-24z', '#b5532f')}${r(150, 40, 11, 120, 4, '#8a5a33')}${r(124, 14, 66, 40, 7, '#59606e')}${line('M132 22h48', '#aab4c4', 4)}${line('M136 38l10-6 8 10 10-8 12 6', '#ff9a2e', 4)}${c(156, 142, 13, '#d9713f')}</g>`, '대장장이');
  // 꿀: HUD에는 벌이 앉은 꿀단지, 맵에는 벌, 붙으면 머리에서 흐르는 꿀. RIP: 비석과 날아오는 검
  const beeArt = (x, y, k, flap = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${[-1, 1].map((q) => `<g class="wing" transform="translate(${q * 9} -16) scale(1 ${flap}) rotate(${q * 32})">${e(0, -17, 12, 19, '#eaf6ff', 'fill-opacity=".92"')}${line('M0-6V-26', '#b9d6ea', 2)}</g>`).join('')}${p('M-32 2l-13 3 12 7z', '#21182b')}${e(0, 4, 33, 23, '#ffcf26')}${p('M-20-14q-9 18 0 36l12 4q-9-22 0-43zM2-19q-8 22 0 46l11-1q-8-22 0-43z', '#2b1d18', NS)}${e(0, 4, 33, 23)}${line('M20-15q2-12 12-13M27-10q6-9 14-7', '#21182b', 4)}${c(21, 0, 4.5, '#17101f', NS)}${c(22.5, -1.6, 1.7, '#fff', NS)}${p('M19 11q5 5 10 0', 'none', 'stroke-width="3"')}</g>`;
  events.honey = () => soft('0 -14 100 114', `<g ${OUT}>${p('M22 44Q10 62 18 80q6 14 32 14t32-14q8-18-4-36z', '#ff9f2e')}${p('M27 52q-6 14-1 26', 'none', 'stroke="#ffd08a" stroke-width="5"')}${p('M20 40q0-16 30-16t30 16v8q-3 6-8 0-3 22-10 4-5-8-9 0-5 22-12 2-5-6-9 0-8 8-12-6z', '#ffd02e')}${r(17, 33, 66, 11, 5.5, '#ffe9a8')}${beeArt(66, 21, .5)}</g>${c(40, 70, 4.5, '#17101f')}${c(60, 70, 4.5, '#17101f')}${c(41.5, 68.5, 1.6, '#fff')}${c(61.5, 68.5, 1.6, '#fff')}${line('M45 78q5 5 10 0', '#17101f', 3)}`, '꿀');
  events.bee = (flap) => soft('0 0 100 100', `<g ${OUT}>${beeArt(50, 58, 1, flap)}</g>`, '벌');
  events.drip = () => soft('-8 0 112 80', `<g ${OUT}>${p('M8 34Q6 10 50 8t42 26q2 24-7 24t-8-16q-3-6-7 0-1 32-9 32t-8-28q-3-7-8 0 0 18-8 18t-8-20q-3-6-7 0-2 20-10 20-13 0-14-30z', '#ffc21e')}</g>${line('M20 28q8-11 24-12', '#fff3b0', 6)}${c(62, 62, 3, '#fff3b0')}${c(18, 48, 2.6, '#fff3b0')}`, '꿀');
  events.rip = () => soft('0 0 100 110', `<g ${OUT}>${p('M18 98V44q0-34 32-34t32 34v54z', '#aab2c6')}${p('M72 98V46q0-26-20-33 28 0 28 32v53z', '#838ca6', NS)}${r(8, 92, 84, 13, 4, '#6d7488')}${p('M27 84l7-9-4-8 7-6', 'none', 'stroke="#6d7488" stroke-width="3"')}${p('M12 92q0-12 5-16 2 8 6 4 0 7 3 12zM78 92q1-8 5-12 2 5 5 3 2 5 1 9z', '#4fae3c', 'stroke-width="3"')}</g>${line('M30 34q4-13 14-16', '#e4e9f5', 5)}${line('M30 58V40h5a5 5 0 0 1 0 10h-5m5 0l6 8M49 40v18M58 58V40h6a5 5 0 0 1 0 10h-6', '#2f3548', 5)}${line('M36 68h28', '#6d7488', 4)}`, 'RIP');
  events.crown = () => soft('0 0 60 60', `<g ${OUT}>${p('M7 46 4 18l14 11L30 9l12 20 14-11-3 28z', '#ffc62e')}${r(7, 42, 46, 10, 4, '#ffb52e')}${c(4.5, 17, 4, '#ff3d5a', 'stroke-width="2.5"')}${c(30, 9, 4.5, '#4fd0ff', 'stroke-width="2.5"')}${c(55.5, 17, 4, '#ff3d5a', 'stroke-width="2.5"')}${c(30, 47, 3.5, '#ff3d5a', 'stroke-width="2.5"')}</g>`, '왕관');
  events.dark = () => soft('0 0 60 62', `<g ${OUT}>${p('M26 60c2-10-4-16 0-28h8c3 12-3 18 1 28l8 1H18z', '#2c1646')}${c(18, 24, 13, '#4a1680')}${c(42, 24, 13, '#5f1c9c')}${c(30, 15, 14, '#7a26c4')}${c(20, 22, 3, '#e39cff', 'stroke-width="2"')}${c(40, 20, 3, '#e39cff', 'stroke-width="2"')}${c(30, 10, 3, '#e39cff', 'stroke-width="2"')}${c(28, 44, 2.5, '#e39cff', 'stroke-width="1.5"')}${c(34, 44, 2.5, '#e39cff', 'stroke-width="1.5"')}</g>`, '암흑 나무');
  events.blade = () => soft('0 -4 60 104', `<g ${OUT}>${p('M22 34h16v46l-8 18-8-18z', '#eef4ff')}${p('M30 34h8v46l-8 18z', '#a9b8d6', NS)}${r(8, 27, 44, 9, 4.5, '#ffb52e')}${r(25, 8, 10, 20, 3, '#7a2f3a')}${c(30, 7, 6, '#ffcf33')}${c(30, 31.5, 4, '#ff3d4a', 'stroke-width="2.5"')}</g>`, '검');
  const event = (id, x) => events[id](x);
  // 서버 메세지를 전하는 망치 캐릭터
  const hammer = () => wrap('0 0 100 100', p('M43 52h14l4 42q-11 5-22 0z', '#b9773f') + p('M46 62l1 26M53 60l1 28', 'none', 'stroke="#8a5228" stroke-width="2.5"')
    + `<g filter="url(#vol)">${p('M18 14q32-7 64 0 9 1 9 10v22q0 9-9 10-32 6-64 0-9-1-9-10V24q0-9 9-10z', '#aab6c4')}</g>` + p('M22 12v46M78 12v46', 'none', 'stroke-width="3"') + p('M29 18q18-4 36-1', 'none', 'stroke="#f4f8fb" stroke-width="4"')
    + face(50, 38, .95, 1), '망치');
  // 낚시 화면: 왕실 연못, 대리석 선착장, 뒤에는 궁전
  function pond() {
    const pillar = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${c(0, -128, 26, '#ffd27a', 'opacity=".28"')}${c(0, -128, 9, '#ffe9a8')}${r(-15, -120, 30, 9, 2, '#ffb01c')}${r(-9, -112, 18, 108, 2, '#d9c8ff')}${r(3, -112, 6, 108, 0, '#a78ddd')}${line('M-4-110V-6', '#f7f1ff', 2)}${r(-14, -8, 28, 9, 2, '#ffb01c')}</g>`;
    const win = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M-12 34V0a12 12 0 0 1 24 0v34z', '#ffd98a', 'stroke="#d98a1c" stroke-width="3"')}${line('M0-10v42M-10 10h20', '#b86f12', 2)}</g>`;
    const tower = (x, h) => r(x - 21, 196 - h, 42, h, 0, '#4a2a9c') + r(x + 7, 196 - h, 14, h, 0, '#36207a') + r(x - 25, 192 - h, 50, 8, 2, '#ffb01c') + p(`M${x - 27} ${192 - h}L${x} ${142 - h}L${x + 27} ${192 - h}z`, '#c42f42') + p(`M${x + 5} ${192 - h}L${x} ${142 - h}L${x + 27} ${192 - h}z`, '#8f1c30') + c(x, 141 - h, 4.5, '#ffd257') + win(x, 218 - h, .7);
    const pad = (x, y, k, flower) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M0 0L30-7A32 13 0 1 1 24-10z', '#2fae67')}${p('M0 0L-22 6M0 0L-6 11M0 0L-24-5', 'none', 'stroke="#1e8a50" stroke-width="2"')}${flower ? p('M-6-2q-14-14-6-20 6 2 8 10 0-14 6-18 6 4 6 18 2-8 8-10 8 6-6 20z', '#ff9fd8') : ''}</g>`;
    return `<svg viewBox="0 0 400 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
      <linearGradient id="pdSky" x2="0" y2="1"><stop stop-color="#160a3c"/><stop offset="1" stop-color="#8a3f9c"/></linearGradient>
      <linearGradient id="pdWater" x2="0" y2="1"><stop stop-color="#7a55c8"/><stop offset=".2" stop-color="#2f6fd0"/><stop offset="1" stop-color="#1fb4dc"/></linearGradient>
      <linearGradient id="pdGlow" x2="0" y2="1"><stop stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></linearGradient></defs>
      <rect x="-300" y="-500" width="1000" height="720" fill="url(#pdSky)"/>
      ${Array.from({ length: 34 }, (_, i) => c((i * 83) % 400, (i * 47) % 150 - 40, 1 + (i % 3) * .5, '#fff', `class="star" style="animation-delay:-${i % 7 * .4}s"`)).join('')}
      ${r(-60, 118, 520, 80, 0, '#3d2288')}${r(-60, 112, 520, 9, 0, '#ffb01c')}${r(118, 72, 164, 126, 0, '#4a2a9c')}${r(110, 66, 180, 9, 2, '#ffb01c')}${tower(38, 110)}${tower(118, 132)}${tower(282, 132)}${tower(362, 110)}
      ${win(165, 98, .9)}${win(235, 98, .9)}${win(200, 134, 1.700)}${win(78, 146, .9)}${win(322, 146, .9)}<g transform="translate(158 8) scale(.7)">${coinArt()}</g>
      <rect x="-300" y="196" width="1000" height="600" fill="url(#pdWater)"/>${r(-300, 190, 1000, 10, 0, '#ffb01c')}${r(-300, 199, 1000, 4, 0, '#a8620c')}
      ${p('M150 204h100l34 330H116z', 'url(#pdGlow)')}
      ${Array.from({ length: 26 }, (_, i) => line(`M${(i * 97) % 420 - 30} ${222 + i * 19}q${9 + i}-${5 + i * .2} ${18 + i * 2} 0t${18 + i * 2} 0`, '#d6f6ff', 2 + i * .05, `class="wave" opacity=".45" style="animation-delay:-${(i * .7) % 4}s"`)).join('')}
      ${pillar(14, 214, .8)}${pillar(386, 214, .8)}${pad(60, 268, .7, 1)}${pad(342, 300, .85)}${pad(30, 430, 1.200, 1)}${pad(372, 470, 1.300, 1)}${pad(338, 560, 1)}
      <g id="shoal">${[0, 1, 2].map((i) => `<g class="shade s${i}"><path d="M-24 0q14-12 34 0l12-8v16l-12-8q-20 12-34 0z" fill="#0b2a5c" opacity=".38"/></g>`).join('')}</g>
      ${p('M128 640h144l40 130H88z', '#d6c8f6')}${line('M118 668h164M108 702h184M96 738h208', '#a592d6', 3)}${p('M168 640h64l16 130h-96z', '#c42532')}${line('M168 640l-16 130M232 640l16 130', '#ffb01c', 5)}${r(122, 634, 156, 10, 3, '#ffb01c')}
      ${[[126, 640], [274, 640]].map(([x, y]) => r(x - 7, y - 34, 14, 46, 3, '#e9e0ff') + c(x, y - 40, 10, '#ffc93d') + c(x - 3, y - 43, 3, '#fff6cf')).join('')}
    </svg>`;
  }

  // 지형별 바닥 소품 (40x40)
  const props = {
    green: [line('M10 34q0-14-6-18M20 34V12M30 34q0-14 6-18', '#3c8a24', 4), line('M20 34V18', '#3c8a24', 3) + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 20 14)">${c(20, 7, 5, '#fff')}</g>`).join('') + c(20, 14, 4, '#ffd23b')],
    fire: [e(20, 26, 18, 9, '#5a1a10') + e(20, 25, 14, 6, '#ff7a1e') + e(18, 24, 6, 2.5, '#ffe06a'), p('M4 34l8-20 10-6 12 12 4 14z', '#4a2622') + line('M16 14l4 8-4 10', '#ff7a1e', 2.5)],
    rot: [p('M8 36V16Q8 4 20 4t12 12v20z', '#8f928a') + line('M20 10v14M15 15h10', '#5d6058', 3), r(16, 20, 8, 15, 3, '#d8cfae') + p('M4 22Q4 6 20 6t16 16z', '#7b4a86') + c(13, 14, 3, '#c9a0d4') + c(26, 15, 2.5, '#c9a0d4')],
    bolt: [p('M8 36L14 8l8 8 6-12 6 32z', '#ffe45a') + p('M14 8l4 28M28 4l-4 32', 'none', 'stroke="#c99a10" stroke-width="2"'), r(14, 12, 12, 24, 2, '#3a3566') + line('M10 16h20M10 23h20M10 30h20', '#ffb03a', 3) + c(20, 8, 5, '#dfe4ff')],
    ice: [p('M20 2l10 14h-5l9 12H6l9-12h-5z', '#7cc3dc') + p('M20 2l5 7q-5 4-10 0z', '#fff') + r(17, 28, 6, 8, 1, '#6b7f94'), p('M6 36l4-20 8 8 4-20 6 18 6-6 2 20z', '#8fdcf5') + line('M22 6l-2 28', '#fff', 2)],
    toxic: [r(9, 8, 22, 28, 4, '#d9b820') + r(9, 14, 22, 3, 0, '#7a6510') + r(9, 28, 22, 3, 0, '#7a6510') + star(20, 22, 3, 6, 2, '#2a2a10'), e(20, 26, 18, 9, '#5f8f14') + e(20, 25, 14, 6, '#b8ff3a') + c(15, 23, 3, '#efffb0') + c(26, 17, 2.5, '#b8ff3a')],
    sea: [line('M20 36V14M20 26L8 16V8M20 24l12-8V6M20 14l-5-8', '#ff7f8f', 5), p('M20 34Q4 28 3 16 6 6 20 5t17 11Q36 28 20 34z', '#ffd0bd') + line('M20 32L10 9M20 32V6M20 32L30 9', '#e59a86', 2)],
    space: [e(20, 24, 18, 11, '#55497f') + e(20, 26, 14, 8, '#3d3363'), p('M20 2l9 14-5 20h-8l-5-20z', '#7ff0ff') + p('M20 2l-2 34M11 16h18', 'none', 'stroke="#fff" stroke-width="1.5"')],
    dark: [r(15, 20, 10, 16, 4, '#cfc2ea') + p('M2 24Q3 4 20 4t18 20q-18 6-36 0z', '#7a2fc0') + c(20, 14, 7.5, '#fff') + c(21, 15, 4, '#d01f4f') + c(21, 15, 1.8, '#111'), p('M4 34l7-22 8 8 5-16 12 30z', '#9a4af0') + line('M11 12l3 22M24 4l-3 30', '#e6c4ff', 2)],
  };
  const prop = (biome, i) => soft('0 0 40 40', e(20, 35, 15, 4, '#000', 'opacity=".18"') + props[biome][i % 2]);

  // 바닥에 은은하게 반복되는 무늬
  const patterns = {
    green: 'M22 24a10 9 0 0 0 20 0', fire: 'M10 30q10-14 20 0t20 0', rot: 'M14 18l12 10-4 12 14 8', bolt: 'M36 12L24 32h14L28 52',
    ice: 'M32 18v24M22 24l20 12M42 24L22 36', toxic: 'M32 14l15 9v18l-15 9-15-9V23z', sea: 'M4 26q14-12 28 0t28 0M4 46q14-12 28 0t28 0', space: 'M32 22v14M25 29h14M10 52v.1M54 12v.1M52 50v.1', dark: 'M14 20l10 6-4 9 12 5M46 44l6 6 8-4',
  };
  const pattern = (b) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><path d="${patterns[b.id]}" fill="none" stroke="${mix(b.ground, ['space', 'dark'].includes(b.id) ? '#ffffff' : '#000000', .16)}" stroke-width="2.5" stroke-linecap="round"/></svg>`)}")`;

  /* ---------- 암흑 포탈과 암흑 세계 ---------- */
  const arm = (R, w, turn) => { // 소용돌이 팔 하나: 가운데에서 R까지 나가며 굵어진다
    const at = (k, side) => { const a = turn + k * 5.2, q = R * k ** 1.3 + side * w * k; return `${(50 + Math.cos(a) * q).toFixed(1)} ${(50 + Math.sin(a) * q).toFixed(1)}`; };
    const steps = Array.from({ length: 19 }, (_, i) => i / 18);
    return 'M' + [...steps.map((k) => at(k, 0)), ...steps.reverse().map((k) => at(k, -1))].join('L') + 'Z';
  };
  const swirl = () => soft('0 0 100 100', c(50, 50, 49, '#1a0830') + ['#7a2fd0', '#d05cff', '#5b1fa8', '#f2b8ff'].map((k, i) => p(arm(49, i % 2 ? 6 : 15, i * 1.571), k)).join('') + c(50, 50, 7, '#fff') + c(50, 50, 12, '#f2b8ff', 'opacity=".5"'));
  const portal = () => `<div class="hole"><div class="swirl">${swirl()}</div></div>` + soft('0 0 100 120', e(50, 113, 44, 7, '#000', 'opacity=".32"') + e(50, 55, 42, 52, 'none', 'stroke="#1a1030" stroke-width="13"') + e(50, 55, 42, 52, 'none', 'stroke="#4b3875" stroke-width="8" stroke-dasharray="21 4"') + e(50, 55, 36.500, 46.500, 'none', 'stroke="#e08cff" stroke-width="2.500"')
    + p('M14 117l6-20 14 8 4 12zM86 117l-6-20-14 8-4 12z', '#3a2a5e') + p('M50-8l7 10-7 10-7-10z', '#ff7df0'), '암흑 포탈');
  // 검사 컷신 3탄의 무덤. 손은 따로 움직인다
  const grave = () => `<div class="claw">${soft('0 0 40 50', `<g ${OUT} stroke-width="3">${[[7, 12, -18], [14, 4, -6], [22, 4, 6], [29, 12, 18]].map(([x, y, a]) => r(x - 2, y, 7, 24, 3.5, '#9a82d8', `transform="rotate(${a} ${x} 30)"`)).join('')}${p('M8 24q12-5 24 0l-3 30H12z', '#9a82d8')}</g>`)}</div>`
    + soft('0 0 110 110', shadow(55, 100, 50, 9) + `<g ${OUT}>${p('M30 82V34q0-26 25-26t25 26v48z', '#8f86a8')}${p('M36 80V36q0-20 19-20', 'none', 'stroke="#c3bbd8" stroke-width="3"')}</g>` + text(55, 42, 'RIP', 19, '#2a1f40') + text(55, 60, '꿀단지', 12, '#2a1f40')
      + p('M8 101q4-20 24-18 10-10 24-4 14-6 22 4 20-2 24 18-46 10-94 0z', '#33264f') + line('M18 96q8-8 18-4M62 92q12-6 22 2', '#5c4788', 3), 'RIP 꿀단지');
  const drift = () => soft('0 0 80 70', p('M6 26L22 8l30-4 22 16-8 20-12 8-8 18-10-16-18-6z', '#3b2d63') + p('M6 26L22 8l30-4 22 16-22 10z', '#6a5799') + line('M34 46l4 10', '#d05cff', 2.5));
  // 섬 뒤의 우주와 섬 밑의 바위. 섬은 y 515에서 960까지
  const cosmos = () => {
    const stars = Array.from({ length: 90 }, (_, i) => c((i * 137.5) % 400, (i * 311.7) % 1200, 0.6 + (i * 7 % 5) * .32, i % 7 ? '#fff' : '#e6a8ff', `opacity="${(.35 + (i % 4) * .18).toFixed(2)}"`)).join('');
    return soft('0 0 400 1200', `<defs><radialGradient id="haze"><stop stop-color="#7a2fd0" stop-opacity=".55"/><stop offset="1" stop-color="#7a2fd0" stop-opacity="0"/></radialGradient><linearGradient id="under" x2="0" y2="1"><stop stop-color="#3d2f63"/><stop offset="1" stop-color="#150c28"/></linearGradient></defs>`
      + r(0, 0, 400, 1200, 0, '#120a24') + e(200, 420, 260, 300, 'url(#haze)') + e(60, 1080, 220, 160, 'url(#haze)') + stars
      + `<g transform="rotate(-20 62 352)">${e(62, 352, 54, 13, 'none', 'stroke="#e6a8ff" stroke-width="5" opacity=".8"')}${c(62, 352, 27, '#4f8fc4')}${p('M35 352a27 27 0 0 0 54 0q-27 12-54 0z', '#2e5f94')}${p('M8 352q0 13 54 13t54-13', 'none', 'stroke="#e6a8ff" stroke-width="5"')}</g>`
      + p('M4 930H396L372 1000 336 992 318 1064 276 1012 244 1120 196 1030 158 1094 126 1010 84 1048 60 990 26 1002z', 'url(#under)') + line('M90 980l14 30M240 1000l6 60M320 980l-4 40M170 990l-8 50', '#d05cff', 2.5, 'opacity=".55"'));
  };

  const icons = {
    bag: p('M13 10q0-7 7-7t7 7', 'none', 'stroke-width="3"') + p('M6 16Q7 9 14 9h12q7 0 8 7l2 17q0 4-4 4H8q-4 0-4-4z', '#c9813f') + p('M6 16Q7 9 14 9h12q7 0 8 7 0 7-14 7T6 16z', '#eaa65a') + p('M10 14q2-3 6-3', 'none', 'stroke="#ffe0b0" stroke-width="2.200"') + r(11, 27, 18, 7, 2.500, '#9a5a28') + r(16.500, 19, 7, 8, 2, '#ffd84a') + c(20, 22.500, 1.100, '#7a4a08'),
    shop: r(6, 17, 28, 19, 2.500, '#fff1d6') + r(10, 23, 8.500, 13, 1.500, '#a8602e') + r(22, 23, 9, 7.500, 1.500, '#7fe0ff') + p('M5 17L8.500 5h23L35 17q0 4-3.750 4t-3.750-4q0 4-3.750 4T20 17q0 4-3.750 4t-3.750-4q0 4-3.750 4T5 17z', '#fff') + p('M5 17L8.500 5h5.800l-1.800 12q0 4-3.750 4T5 17zM20 17V5h5.800l1.700 12q0 4-3.750 4T20 17z', '#ff4d5e') + c(16.300, 30, .9, '#ffd84a'),
    quest: p('M9 5h19q3 0 3 3v25q0 4-4 4H12q-4 0-4-4V6z', '#fff3d2') + p('M8 31h17v2q0 4 3 4H12q-4 0-4-4z', '#e3c48a') + p('M13 13l2.200 2.200L19 11M13 21.500l2.200 2.200L19 19.500', 'none', 'stroke="#22b356" stroke-width="2.800"') + p('M22 14h5M22 22h5', 'none', 'stroke="#a88a58" stroke-width="2.400"') + c(30, 8, 6, '#ff4d5e') + p('M30 4.800v3.600M30 11v.1', 'none', 'stroke="#fff" stroke-width="2.200"'),
    trade: p('M5 15L15 4v6h17q3 0 3 3v2q0 3-3 3H15v6z', '#3fd0ff') + p('M35 27L25 16v6H8q-3 0-3 3v2q0 3 3 3h17v7z', '#ffb52e') + p('M9 14l4-4.500M17 13h13', 'none', 'stroke="#d5f6ff" stroke-width="2"') + p('M10 25h14', 'none', 'stroke="#fff0c0" stroke-width="2"'),
    code: p('M4 15h32v6q-4 0-4 3.500t4 3.500v6H4v-6q4 0 4-3.500T4 21z', '#ff8a2e', 'transform="rotate(-14 20 24)"') + p('M11 19h18v11H11z', '#ffd84a', 'transform="rotate(-14 20 24)" stroke-width="1.600"') + p('M17 24.500h6M20 21.500v6', 'none', 'transform="rotate(-14 20 24)" stroke="#c4560a" stroke-width="2.600"') + p('M30 2.500l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z', '#fff', 'stroke-width="1.400"'),
    warp: c(20, 20, 16.500, '#4a2fd0') + c(20, 20, 12, '#6f5cff', 'stroke="none"') + p('M20 20q6-7 9.500 0 0 9-11.500 8Q7.500 25 9.500 14.500 15 5.500 26 9', 'none', 'stroke="#7fe6ff" stroke-width="4"') + p('M20 20q-5.500 6.500-8.500 0', 'none', 'stroke="#d8c8ff" stroke-width="3.400"') + c(20, 20, 3.200, '#fff', 'stroke="none"') + c(31, 31, 1.500, '#fff', 'stroke="none"') + c(8.500, 29.500, 1.200, '#fff', 'stroke="none"'),
    user: c(20, 13, 8, '#aab4c8') + p('M5 36q0-14 15-14t15 14z', '#aab4c8'),
  };
  const icon = (n) => soft('0 0 40 40', n === 'user' ? icons[n] : `<g stroke="#1c1230" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${icons[n]}</g>`);

  // 로그인 창의 나무
  const logo = () => soft('0 0 100 110', p('M42 104q6-16 3-34h10q-3 18 3 34z', '#8a4a22') + [[28, 48, 20], [72, 48, 20], [50, 30, 24], [36, 32, 17], [65, 32, 17], [50, 54, 24]].map(([x, y, q]) => c(x, y, q, '#23b36b')).join('') + [[42, 24, 13], [58, 40, 12], [32, 44, 9]].map(([x, y, q]) => c(x, y, q, '#46d98c')).join('') + [[32, 52, '#ff5a5f'], [66, 50, '#ffc53d'], [50, 38, '#ff8a3d'], [54, 62, '#ff5a5f'], [40, 20, '#fff6'], [62, 24, '#fff6']].map(([x, y, q]) => c(x, y, 4, q)).join(''));

  // 흔들리는 나뭇잎만 따로 움직이게 나무를 두 장으로 나눈다
  const treeParts = (b) => { const [trunk, leaves] = tree(b).split('<g class="leaves">'); return trunk + '</svg><div class="leaves">' + soft('-10 0 240 310', '<g>' + leaves.replace(/<\/svg>$/, '')) + '</div>'; };
  // 팔다리를 흔드는 자세. k는 -1에서 1
  // 암흑 세계 바닥의 구멍. 안에서 연구소 불빛이 올라온다
  const hole = () => soft('0 0 104 68', `<defs><radialGradient id="pit" cy=".75"><stop stop-color="#3ff0c8"/><stop offset=".4" stop-color="#12695f"/><stop offset="1" stop-color="#05030c"/></radialGradient></defs>`
    + `<g ${OUT}>${p('M6 34l8-14 14-8 12-8 18 2 16 1 14 8 10 12 2 12-10 12-14 8-16 5-20-1-18-4-12-10z', '#3b2d63')}${p('M14 35l9-13 15-6 16-3 18 3 15 9 4 11-9 11-15 6-18 2-18-4-13-7z', 'url(#pit)')}</g>` + line('M4 20l-3-8M98 50l5 8M30 8l-4-7M78 8l6-6', '#d05cff', 2.5) + line('M36 44q14 6 32 1', '#8fffe6', 2.5, 'opacity=".7"'));
  const ladder = () => soft('0 0 60 190', shadow(30, 184, 26, 5) + `<g ${OUT}>${r(8, -20, 8, 204, 4, '#c98a2c')}${r(44, -20, 8, 204, 4, '#c98a2c')}${[0, 26, 52, 78, 104, 130, 156].map((y) => r(12, y, 36, 8, 4, '#f0b64a')).join('')}</g>`);
  const labTable = () => soft('0 0 190 110', shadow(95, 100, 84, 9) + `<g ${OUT}>${r(28, 58, 10, 42, 3, '#5d6c86')}${r(152, 58, 10, 42, 3, '#5d6c86')}${r(10, 38, 170, 26, 9, '#c9d6e6')}${r(10, 54, 170, 12, 6, '#8c9bb5')}${r(18, 30, 36, 16, 7, '#54f07a')}${r(70, 36, 10, 30, 3, '#a8713f')}${r(122, 36, 10, 30, 3, '#a8713f')}</g>`
    + D.boss.beasts.map((b, i) => `<svg x="${84 + i * 17}" y="2" width="28" height="38" viewBox="0 0 60 80">${vial(b.color).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`).join(''));
  // 연구소 방. 위 300은 천장과 벽, 가운데 660이 걸어 다니는 바닥
  const lab = () => {
    const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    return soft('0 0 400 1200', `<defs><linearGradient id="lw" x2="0" y2="1"><stop stop-color="#0d1a26"/><stop offset="1" stop-color="#2c4658"/></linearGradient><linearGradient id="lf" x2="0" y2="1"><stop stop-color="#3d6676"/><stop offset="1" stop-color="#274654"/></linearGradient><radialGradient id="lg"><stop stop-color="#8fffe6" stop-opacity=".5"/><stop offset="1" stop-color="#8fffe6" stop-opacity="0"/></radialGradient></defs>`
      + r(0, 0, 400, 560, 0, 'url(#lw)') + row(6, (i) => line(`M${i * 80} 0V556`, '#0a141d', 3) + line(`M${i * 80 + 4} 0V556`, '#4d6c80', 1.2, 'opacity=".5"')) + row(4, (i) => line(`M0 ${130 + i * 110}H400`, '#0a141d', 2.5))
      + row(18, (i) => c((i % 6) * 80 + 12, 142 + Math.floor(i / 6) * 110, 2.4, '#7f9db0'))
      + [[40, '#b0603c', 14], [66, '#3f8f5c', 11], [88, '#c79a35', 8]].map(([y, k, w]) => line(`M-10 ${y}H410`, '#0a141d', w + 5) + line(`M-10 ${y}H410`, k, w) + line(`M-10 ${y - w / 4}H410`, '#ffffff50', 2) + row(4, (i) => r(50 + i * 100, y - w / 2 - 4, 9, w + 8, 2, '#6d8294', 'stroke="#0a141d" stroke-width="2"'))).join('')
      + row(3, (i) => e(70 + i * 130, 240, 90, 60, 'url(#lg)') + r(30 + i * 130, 232, 80, 11, 5.5, '#dffff6', 'stroke="#0a141d" stroke-width="3"'))
      + r(142, 284, 116, 42, 8, '#0b141c', 'stroke="#5dffe0" stroke-width="3"') + text(200, 312, '비밀 연구소', 19, '#5dffe0')
      + p('M0 556H400V940H0z', 'url(#lf)') + row(9, (i) => line(`M0 ${556 + i * 48}H400`, '#1d3743', 2.5)) + row(7, (i) => line(`M${200 + (i - 3) * 62} 556L${200 + (i - 3) * 84} 940`, '#1d3743', 2.5))
      + row(10, (i) => p(`M${i * 42 - 8} 606h20l-10 14h-20z`, '#ffc62e', 'opacity=".85"')) + line('M0 604H400M0 622H400', '#14222b', 2.5) + [60, 200, 340].map((x) => e(x, 680, 90, 34, 'url(#lg)', 'opacity=".55"')).join('')
      + line('M30 860q70 30 120 4t90 10', '#14222b', 7) + line('M30 860q70 30 120 4t90 10', '#ff6a3d', 3.5) + e(310, 884, 34, 11, '#54f07a', 'opacity=".55"') + e(300, 881, 12, 4, '#c9ffd6', 'opacity=".7"')
      + p('M0 940H400V1200H0z', '#0c1720') + p('M0 940H400V962H0z', '#4b6a7c') + line('M0 940H400M0 962H400', '#0a141d', 3) + row(9, (i) => r(i * 46 + 6, 972, 34, 200, 4, '#122431')));
  };
  // 색소병. 보스를 잡으면 받는 용액과 연구소 장식에 쓴다
  const vial = (col) => soft('0 0 60 80', `<g ${OUT}>${p('M22 16v16L9 62q-4 14 9 14h24q13 0 9-14L38 32V16z', '#dff4ff', 'fill-opacity=".55"')}${p('M16 48h28l6 15q3 9-7 9H17q-10 0-7-9z', col, NS)}${p('M22 16v16L9 62q-4 14 9 14h24q13 0 9-14L38 32V16z', 'none')}${r(18, 8, 24, 9, 3, '#a8713f')}</g>` + c(24, 62, 4, '#ffffffb0') + c(35, 56, 2.5, '#ffffffb0') + line('M20 46l5-10', '#ffffffc0', 3), '용액');
  events.lab = () => vial('#54f07a');

  const posed = (svg, k) => svg.replace(/class="leg a"/g, `transform="translate(0 ${-3 + 4 * k})"`).replace(/class="leg b"/g, `transform="translate(0 ${-3 - 4 * k})"`)
    .replace('class="limb l"', `transform="rotate(${16 * k} 36 66)"`).replace('class="limb r"', `transform="rotate(${-16 * k} 64 66)"`);

  /* ---------- 비밀 농장 ---------- */
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  // 농장 방. 위 300은 하늘과 언덕, 가운데 660이 걸어 다니는 곳, 아래 110은 풀밭. 풍차 날개는 따로 돈다
  const farmland = () => {
    const bush = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${e(0, 6, 34, 7, '#1f5a24', 'opacity=".35"')}${c(-17, -8, 15, '#2f9a45')}${c(16, -8, 16, '#2a8c3f')}${c(0, -17, 19, '#3fb556')}${c(-7, -23, 7, '#6fd67a', 'opacity=".7"')}</g>`;
    const pine = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${r(-4, -12, 8, 14, 2, '#7a4a2c')}${p('M0-74l20 30H11l15 24H-26l15-24h-9z', '#2f9a52')}${p('M0-74l20 30H11l15 24H0z', '#1f7a40', 'opacity=".6"')}</g>`;
    const fence = (x0, x1, y) => many(Math.round((x1 - x0) / 22) + 1, (i) => p(`M${x0 + i * 22 - 4} ${y + 20}v-25l4-5 4 5v25z`, '#fff6e2', 'stroke="#c9a77a" stroke-width="1.5"')) + r(x0 - 4, y, x1 - x0 + 8, 5, 2, '#fff6e2', 'stroke="#c9a77a" stroke-width="1.5"') + r(x0 - 4, y + 10, x1 - x0 + 8, 5, 2, '#fff6e2', 'stroke="#c9a77a" stroke-width="1.5"');
    const flower = (x, y, k) => line(`M${x} ${y}v7`, '#2f8a35', 2) + many(5, (i) => c(x + Math.cos(i * 1.257) * 3.6, y + Math.sin(i * 1.257) * 3.6, 2.6, k)) + c(x, y, 2.2, '#ffe14a');
    const tuft = (x, y) => line(`M${x - 5} ${y - 7}q3 2 4 7M${x} ${y - 10}v10M${x + 5} ${y - 7}q-3 2-4 7`, '#4f9a35', 2.4);
    return soft('0 0 400 1070', `<defs><linearGradient id="fs" x2="0" y2="1"><stop stop-color="#4fb4f5"/><stop offset="1" stop-color="#ffe9b8"/></linearGradient><linearGradient id="fg" x2="0" y2="1"><stop stop-color="#8fd65a"/><stop offset="1" stop-color="#5fae3c"/></linearGradient><linearGradient id="fp" x2="0" y2="1"><stop stop-color="#f0cf94"/><stop offset="1" stop-color="#d9ab68"/></linearGradient><radialGradient id="fu"><stop stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffe98a"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient></defs>`
      + r(0, 0, 400, 420, 0, 'url(#fs)') + c(70, 190, 92, 'url(#fu)') + c(70, 190, 27, '#fff3a8')
      + [[290, 90, 1], [130, 60, .7], [340, 190, .6]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity=".95">${e(0, 0, 46, 15, '#fff')}${c(-16, -10, 17, '#fff')}${c(11, -15, 21, '#fff')}${e(0, 7, 42, 8, '#dcefff')}</g>`).join('')
      + p('M0 300Q80 238 170 288T400 250V420H0z', '#a8dc8a') + p('M0 330Q110 276 220 322T400 300V430H0z', '#84c968')
      + many(7, (i) => line(`M${20 + i * 22} 322q10 14 6 40`, '#6fb552', 3, 'opacity=".6"')) + pine(28, 330, .62) + pine(62, 326, .5) + pine(372, 312, .66) + pine(340, 316, .48)
      + p('M181 352L190 246h22l9 106z', '#fff3dc', 'stroke="#b98a5a" stroke-width="2.5" stroke-linejoin="round"') + p('M201 246h11l9 106h-20z', '#e3c9a0', 'opacity=".7"') + p('M184 248q17-32 34 0z', '#d84a3a', 'stroke="#8a2a20" stroke-width="2.5" stroke-linejoin="round"') + r(195, 322, 13, 30, 6, '#8a5a34') + r(196, 276, 10, 12, 5, '#6fc8f0', 'stroke="#b98a5a" stroke-width="2"')
      + p('M0 372Q200 350 400 372V1070H0z', 'url(#fg)') + many(9, (i) => p(`M0 ${410 + i * 76}H400v38H0z`, '#fff', 'opacity=".055"'))
      + p('M176 470Q182 430 110 452H92v24h40q40 0 44 32zM224 470q-6-40 66-18h18v24h-40q-40 0-44 32z', 'url(#fp)') + p('M34 524h332q10 0 10 10v292q0 10-10 10H230v34q0 40-30 40t-30-40v-34H34q-10 0-10-10V534q0-10 10-10z', 'url(#fp)', 'stroke="#c4935a" stroke-width="2.5"') + p('M176 462q24-14 48 0v68h-48z', '#eecb90')
      + many(26, (i) => e(46 + (i * 97) % 312, 540 + (i * 53) % 284, 4 + i % 4, 2.4, i % 2 ? '#c4935a' : '#fbe3b4', 'opacity=".7"'))
      + bush(22, 462, .9) + bush(382, 462, .85) + bush(14, 900, 1) + bush(386, 916, 1.1) + fence(30, 140, 868) + fence(260, 370, 868)
      + [[150, 408, '#ff7fae'], [254, 410, '#fff'], [16, 506, '#ff9d4a'], [388, 520, '#ff7fae'], [12, 690, '#fff'], [391, 720, '#ffd0ea'], [62, 918, '#ff7fae'], [120, 940, '#fff'], [300, 932, '#ff9d4a'], [342, 952, '#fff'], [90, 980, '#c9a0ff'], [250, 980, '#ff7fae']].map((a) => flower(...a)).join('')
      + [[200, 412], [12, 600], [390, 620], [150, 930], [225, 960], [20, 960], [380, 985], [180, 1010], [60, 1020], [320, 1020]].map((a) => tuft(...a)).join(''));
  };
  const blades = () => soft('-60 -60 120 120', many(4, (i) => `<g transform="rotate(${i * 90 + 20})">${line('M0 0V-54', '#8a5a34', 3.5)}${p('M2-14H17V-54H2z', '#fff', 'stroke="#b98a5a" stroke-width="2"')}${line('M2-27H17M2-40H17', '#d9b98a', 1.5)}</g>`) + c(0, 0, 5, '#d84a3a', 'stroke="#8a2a20" stroke-width="2"'));
  // 씨앗 상점과 장비 상점
  const store = (gear) => {
    const [a, b, wall, roof] = gear ? ['#3f8fe8', '#fff', '#cfe0f0', '#2f5fa8'] : ['#4fbf5a', '#fff', '#ffe9c4', '#b5502f'];
    return soft('0 -12 170 184', shadow(85, 163, 78, 9) + `<g ${OUT} stroke-width="3.5">${p('M16 60L30 20H140l14 40z', roof)}${many(5, (i) => line(`M${36 + i * 24} 22l${-6 + i * 3} 36`, '#00000030', 2.5))}${r(22, 58, 126, 102, 4, wall)}`
      + `${r(34, 92, 62, 44, 4, '#5a3320')}${r(104, 90, 34, 70, 5, '#8a5230')}${c(131, 128, 2.6, '#ffd84a')}${r(110, 98, 22, 20, 3, '#9fe4ff')}`
      + (gear ? line('M44 130V104M44 104h-5v8h10v-8z', '#c9854a', 4) + `<g transform="translate(58 102) scale(.3)">${canArt('#4fc4ff', '#2379c4')}</g>` : [[46, '#6fd04f'], [65, '#ffc62e'], [84, '#c04bff']].map(([x, k]) => p(`M${x - 8} 132l2-22h12l2 22z`, k, 'stroke-width="2.2"') + c(x, 121, 3.4, '#fff', NS)).join(''))
      + `${r(28, 134, 74, 11, 3, '#c98a4e')}${p(`M14 60H156l6 24q-6 12-14.5 0-7 12-14.500 0-7 12-14.500 0-7 12-14.500 0-7 12-14.500 0-7 12-14.500 0-7 12-14.500 0-7 12-14.500 0-7 12-14.500 0-7 12-17 0z`, a)}</g>`
      + many(5, (i) => p(`M${31 + i * 27} 62h12l${i < 2 ? -1 : 2} 22q-6 9-13 1z`, b, 'opacity=".9"'))
      + `<g ${OUT} stroke-width="3">${r(25, 16, 120, 32, 9, gear ? '#1c3f78' : '#1f6a35')}</g>` + r(30, 20, 110, 11, 5, '#fff', 'opacity=".16"') + text(85, 39, gear ? '장비 상점' : '씨앗 상점', 21, '#fff6d0')
      + (gear ? `<g transform="translate(85 6)"><g ${OUT} style="stroke-width:2">${star(0, 2, 8, 13, 9, '#eef4fb')}${c(0, 2, 4, '#5d6880')}</g></g>` : `<g ${OUT} stroke-width="2.5">${p('M85 17V4', 'none')}${p('M85 7Q70 8 68-6 84-8 85 7zM85 5Q100 4 102-9 86-10 85 5z', '#6fe07a')}</g>`), gear ? '장비 상점' : '씨앗 상점');
  };
  const canArt = (a, b) => `<g ${OUT}>${p('M70 46q26-10 20 16-4 14-22 14', 'none', 'stroke-width="11"')}${p('M70 46q26-10 20 16-4 14-22 14', 'none', `stroke="${b}" stroke-width="5"`)}${p('M28 62L4 34l7-6 24 22z', a)}${p('M-6 36L12 18l6 7L0 43z', b)}${p('M28 42h44l5 44q-27 9-54 0z', a)}${p('M58 42h14l5 44q-9 4-20 4z', b, NS)}${e(50, 42, 22, 6.5, b)}${p('M34 54l-1 22', 'none', 'stroke="#fff" stroke-width="5" opacity=".75"')}</g>`;
  const GEAR = [['#b8c4d6', '#7f8ea8'], ['#4fc4ff', '#2379c4'], ['#ffd84a', '#e0901a'], ['#d8a8ff', '#8f4be0']]; // 0은 아직 없을 때
  const can = (lv = 1) => soft('-12 8 116 90', canArt(...GEAR[lv]) + (lv === 3 ? `<g ${OUT} stroke-width="2">${sparkle(20, 90, 8)}${sparkle(84, 26, 8)}</g>` : ''), '물뿌리개');
  const sprinkler = (lv = 1) => soft('0 0 80 96', shadow(40, 88, 24, 6) + `<g ${OUT} stroke-width="3.5">${p('M24 88l6-10h20l6 10z', '#5d6880')}${r(35, 40, 10, 40, 3, '#aab8cc')}${r(38, 42, 3, 34, 1, '#fff', NS)}<g class="rotor">${r(8, 28, 64, 10, 5, GEAR[lv][0])}${c(10, 33, 6, GEAR[lv][1])}${c(70, 33, 6, GEAR[lv][1])}</g>${c(40, 32, 11, GEAR[lv][0])}${c(40, 32, 4.5, GEAR[lv][1])}</g>`, '스프링클러');
  const scarecrow = () => soft('0 0 90 130', shadow(45, 124, 20, 5) + `<g ${OUT} stroke-width="3.5">${line('M45 124V60M10 66H80', '#8a5a34', 7)}${p('M24 56h42l6 12-10 4v28H28V72l-10-4z', '#d9503f')}${p('M36 56v44M54 56v44M28 78h34', 'none', 'stroke="#ffd0a0" stroke-width="2.5"')}${p('M6 62l10 2-3 10M84 62l-10 2 3 10M28 100l4 9 5-7 6 9 6-9 5 8 6-10z', '#ffd84a', 'stroke-width="2.5"')}${c(45, 38, 17, '#f5dca0')}${p('M37 34l5 5M42 34l-5 5M49 34l5 5M54 34l-5 5M38 46q7 5 14 0', 'none', 'stroke-width="2.800"')}${p('M20 27h50q-4-5-11-6L51 2q-7-4-13 0l-7 19q-7 1-11 6z', '#a8713f')}${p('M32 19q13 5 27 0', 'none', 'stroke="#d84a3a" stroke-width="4"')}</g>`);
  const butterfly = (k) => soft('0 0 40 30', `<g class="flap">${p('M20 15Q6-4 2 8q0 9 18 9zM20 16Q6 20 8 27q8 3 12-11z', k)}${p('M20 15Q34-4 38 8q0 9-18 9zM20 16q14 4 12 11-8 3-12-11z', k)}${c(9, 9, 2.5, '#fff')}${c(31, 9, 2.5, '#fff')}</g>` + line('M20 8v15M20 8l-4-5M20 8l4-5', '#3a2a40', 2));
  // 밭 한 칸. 나무 테두리 안의 고랑
  const bed = (wet) => { const [a, b, d] = wet ? ['#5a3320', '#3f2214', '#744731'] : ['#9a5f38', '#7a4526', '#bd7f50'];
    return soft('0 0 110 74', e(55, 68, 54, 6, '#000', 'opacity=".22"') + `<g ${OUT} stroke-width="3">${r(3, 6, 104, 62, 9, '#c98a4e')}</g>` + line('M8 11H102', '#eec088', 3) + r(9, 13, 92, 48, 6, b) + many(4, (i) => p(`M13 ${18 + i * 11}h84q4 4 0 8H13q-4-4 0-8z`, a) + line(`M17 ${20 + i * 11}h76`, d, 2, 'opacity=".8"')) + [[7, 10], [103, 10], [7, 64], [103, 64]].map(([x, y]) => c(x, y, 2, '#7a4a24')).join('')
      + (wet ? [[30, 30], [72, 42], [50, 52], [84, 24]].map(([x, y]) => e(x, y, 7, 2, '#a8dcff', 'opacity=".55"')).join('') : '')); };
  // 자라는 모습. stage 0~3, 4는 다 자란 것. 밑동은 (50, 112)
  const PLANT = { basic: ['#56c44a', '#2f8a35'], year: ['#a6cf3a', '#6b8f1c'], admin: ['#8f5cf0', '#4f2aa8'] };
  const fruit = {
    basic: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g ${OUT} stroke-width="3.5">${p('M0-20C-26-30-30 2-20 16q20 14 40 0C30 2 26-30 0-20z', '#ff5a4a')}${p('M0-20q-2-9 4-14', 'none')}${p('M2-22Q12-34 22-26 14-14 2-22z', '#7be06a')}</g>${e(-11, -5, 4, 8, '#fff', 'opacity=".65" transform="rotate(20 -11 -5)"')}${text(2, 10, '?', 22, '#fff6d0')}</g>`,
    year: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g ${OUT} stroke-width="3.5">${star(0, 0, 10, 31, 23, '#ffc62e')}${c(0, 0, 18, '#ff4d4d')}</g>${text(0, 7, '27', 20, '#fff')}${e(-8, -11, 6, 2.5, '#fff', 'opacity=".7" transform="rotate(-30 -8 -11)"')}</g>`,
    admin: (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${c(0, 0, 38, '#d98aff', 'opacity=".3"')}<g ${OUT} stroke-width="3.5">${p('M0-28L24-10 17 20 0 30-17 20-24-10z', '#a84bff')}${p('M0-28L24-10 17 20 0 30V0z', '#6f2ad0', 'stroke="none"')}${p('M0-28L10-8 0 2-10-8z', '#f0c8ff', 'stroke="none"')}${p('M0-28L24-10 17 20 0 30-17 20-24-10z')}${p('M-14-24l-3-16 9 7 8-12 8 12 9-7-3 16q-14 5-28 0z', '#ffd84a')}</g>${c(0, -32, 2.5, '#ff4d6a')}</g>`,
  };
  const plantArt = (id, stage) => {
    const [a, b] = PLANT[id], lf = (x, y, k, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">${p('M0 0Q14-16 32-6 18 8 0 0z', a, 'stroke="#21182b" stroke-width="2.800" stroke-linejoin="round"')}${line('M4-1q12-5 22-4', b, 2)}</g>`;
    const stem = (h) => line(`M50 112Q${46} ${112 - h / 2} 50 ${112 - h}`, '#21182b', 9) + line(`M50 112Q${46} ${112 - h / 2} 50 ${112 - h}`, b, 4.5), dirt = e(50, 112, 17, 5, '#6b3c20') + e(50, 110, 12, 3.500, '#a8683e');
    const L = [stem(14) + lf(50, 98, .55, -10) + `<g transform="matrix(-1 0 0 1 100 0)">${lf(50, 98, .55, -10)}</g>`,
      stem(38) + lf(48, 90, .85, 0) + `<g transform="matrix(-1 0 0 1 100 0)">${lf(50, 84, .85, -8)}</g>` + lf(50, 75, .6, -50),
      stem(60) + lf(48, 94, 1.05, 6) + `<g transform="matrix(-1 0 0 1 100 0)">${lf(50, 84, 1.05, 0)}${lf(50, 62, .8, -25)}</g>` + lf(50, 70, .9, -14) + lf(50, 54, .6, -62)];
    const full = stem(64) + lf(48, 96, 1.15, 8) + `<g transform="matrix(-1 0 0 1 100 0)">${lf(50, 88, 1.15, 2)}${lf(50, 68, .95, -18)}</g>` + lf(50, 74, 1, -8);
    const bud = `<g ${OUT} stroke-width="3">${p('M50 54q-17-8-13-25 7 1 13-10 6 11 13 10 4 17-13 25z', { basic: '#ff9a8a', year: '#ffe07a', admin: '#d9a0ff' }[id])}${p('M37 42q13 16 26 0 1 12-13 14-14-2-13-14z', a)}</g>`;
    return soft('0 -14 100 134', dirt + (stage < 3 ? L[stage] : stage === 3 ? full + bud : full + fruit[id](50, id === 'admin' ? 34 : 32, id === 'year' ? .95 : 1.05)));
  };
  // 씨앗 봉지
  const seedBag = (id) => { const [a, b, t] = { basic: ['#7bdc5a', '#3d9a3a', '#fff'], year: ['#ffd84a', '#e08a1a', '#c4231f'], admin: ['#b25cff', '#5a1fb0', '#ffe14a'] }[id];
    return soft('0 0 100 110', e(50, 103, 32, 5, '#000', 'opacity=".28"') + `<g ${OUT}>${p('M18 22q32-8 64 0l6 74q-38 9-76 0z', a)}${p('M62 19l20 3 6 74q-13 3-26 4z', b, 'stroke="none" opacity=".6"')}${p('M18 22q32-8 64 0l6 74q-38 9-76 0z')}${p('M16 12l6 4 6-5 7 5 7-5 8 5 8-5 7 5 7-5 6 5 6-4v14q-34-8-68 0z', b)}${e(50, 62, 27, 25, '#fff6dc')}</g>`
      + fruit[id](50, id === 'admin' ? 65 : 63, id === 'year' ? .66 : .6) + p('M25 34l-3 40', 'none', `stroke="${t}" stroke-width="5" stroke-linecap="round" opacity=".55"`) + (id === 'admin' ? `<g ${OUT} stroke-width="2">${sparkle(84, 20, 9)}${sparkle(13, 88, 8)}</g>` : ''), '씨앗'); };
  // 농장으로 가는 텔레포트
  const pad = (label) => soft('0 0 130 140', e(65, 122, 60, 14, '#000', 'opacity=".28"') + `<g ${OUT} stroke-width="3.5">${e(65, 116, 56, 17, '#3b4a63')}${e(65, 110, 56, 17, '#7f93b4')}${e(65, 109, 43, 12, '#0f2b22')}</g><g class="beam">${p('M24 108L32 30H98l8 78q-41 16-82 0z', '#7dffa0', 'opacity=".28"')}${p('M42 112L46 36H84l4 76q-23 7-46 0z', '#d4ffd8', 'opacity=".32"')}</g>${e(65, 109, 34, 9, '#7dffa0')}${e(65, 109, 20, 5, '#eafff0')}`
    + `<g ${OUT} stroke-width="3">${r(11, 76, 9, 36, 3, '#a8b8d0')}${r(110, 76, 9, 36, 3, '#a8b8d0')}${c(15.5, 74, 7, '#7dffa0')}${c(114.5, 74, 7, '#7dffa0')}${r(20, 4, 90, 30, 9, '#1f6a35')}</g>${r(25, 8, 80, 9, 4.5, '#fff', 'opacity=".18"')}${text(65, 26, label, 19, '#fff6d0')}`, label);

  return { crystal, farmland, blades, store, can, sprinkler, scarecrow, butterfly, bed, plantArt, seedBag, pad, treeParts, posed, logo, char, milk, event, hammer, pond, swirl, portal, grave, drift, cosmos, vial, hole, ladder, lab, labTable, angry, lucky, house, smith, axe, wingCoin, cash, farmer, guest, tree, board, machine, prop, pattern, icon, defs };
})();
