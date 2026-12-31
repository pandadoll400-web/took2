// 맵 위에서 움직이는 작은 것들(떨어진 캐릭터, 코인, 해골, 메테오, 불꽃, 배경 알갱이)을 캔버스 한 장에 그린다.
// 하나하나 따로 움직이는 것보다 훨씬 가볍다. 좌표는 맵과 같다(가로 400).
globalThis.Stage = (() => {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.id = 'stage'; canvas.setAttribute('aria-hidden', 'true');
  const sprites = new Set(), pictures = new Map(), queue = [], PAD = 10;
  let k = 1, height = 800, working = false, dirty = false, parts = null, air = [], seen = 0;

  // 그림에 필요한 그라데이션과 필터만 골라 넣는다
  function defsFor(svg) {
    if (!parts) parts = new Map([...Art.defs().matchAll(/<(linearGradient|radialGradient|filter) id="([^"]+)"[\s\S]*?<\/\1>/g)].map((m) => [m[2], m[0]]));
    return [...new Set([...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]))].map((id) => parts.get(id) || '').join('');
  }
  /* SVG를 한 번만 그려서 가지고 있는다. w, h: 맵에서의 크기, glow: [[번지는 크기, 색]], hue: 색 돌리기 */
  function picture(svg, w, h, glow = [], hue = 0) {
    const key = [w, h, hue, glow, svg].join('|');
    let o = pictures.get(key);
    if (!o) { o = { svg, w, h, glow, hue, pad: Math.ceil(PAD + glow.reduce((n, q) => n + q[0] * 2.5, 0)), cv: null }; pictures.set(key, o); queue.push(o); work(); }
    return o;
  }
  async function work() {
    if (working) return;
    working = true;
    while (queue.length) {
      const o = queue.shift(), W = o.w + o.pad * 2, H = o.h + o.pad * 2, box = `x="${-o.pad}" y="${-o.pad}" width="${W}" height="${H}"`;
      const steps = (o.hue ? `<feColorMatrix type="hueRotate" values="${o.hue}"/>` : '') + o.glow.map(([q, c]) => `<feDropShadow dx="0" dy="0" stdDeviation="${q}" flood-color="${c}"/>`).join('');
      const cv = document.createElement('canvas'); cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k);
      try {
        const img = new Image();
        img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${cv.width}" height="${cv.height}" viewBox="${-o.pad} ${-o.pad} ${W} ${H}"><defs>${defsFor(o.svg)}${steps && `<filter id="glow" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB">${steps}</filter>`}</defs><g ${steps && 'filter="url(#glow)"'}>${o.svg.replace('<svg ', `<svg width="${o.w}" height="${o.h}" overflow="visible" `)}</g></svg>`);
        await img.decode();
        cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, cv.width, cv.height);
        trim(o, cv);
      } catch { o.failed = true; }
    }
    working = false;
  }
  // 둘레의 빈 곳을 잘라 낸다. 넓은 그림일수록 그리는 데 오래 걸린다
  function trim(o, cv) {
    const { width: W, height: H } = cv, px = new Uint32Array(cv.getContext('2d').getImageData(0, 0, W, H).data.buffer);
    let left = W, right = -1, top = -1, bottom = -1;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (px[i]) { if (top < 0) top = y; bottom = y; if (x < left) left = x; if (x > right) right = x; }
    if (right < 0) { o.failed = true; return; }
    const w = right - left + 1, h = bottom - top + 1, small = document.createElement('canvas');
    small.width = w; small.height = h; small.getContext('2d').drawImage(cv, -left, -top);
    Object.assign(o, { cv: small, dx: left / k - o.pad, dy: top / k - o.pad, dw: w / k, dh: h / k });
  }
  // 여러 그림을 한 장으로 합친다. list: [[그림, x, y]] 뒤에서 앞 순서
  const groups = new Map();
  function group(key, list) {
    let o = groups.get(key);
    if (o && o.k === k) return o;
    if (list.some(([p]) => !p.cv)) return null; // 아직 준비 중
    const x = Math.min(...list.map(([p, a]) => a + p.dx)), y = Math.min(...list.map(([p, , b]) => b + p.dy));
    const w = Math.max(...list.map(([p, a]) => a + p.dx + p.dw)) - x, h = Math.max(...list.map(([p, , b]) => b + p.dy + p.dh)) - y;
    const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
    for (const [p, a, b] of list) c.drawImage(p.cv, (a + p.dx - x) * k, (b + p.dy - y) * k);
    o = { w: 1, k, cv, dx: x, dy: y, dw: cv.width / k, dh: cv.height / k };
    groups.set(key, o);
    return o;
  }
  // 그림을 왼쪽 위 (x, y)에 놓는다
  function stamp(o, x, y, w = o.w) {
    const q = w / o.w;
    if (o.cv) g.drawImage(o.cv, x + o.dx * q, y + o.dy * q, o.dw * q, o.dh * q);
    else if (o.failed) { g.fillStyle = o.glow[0]?.[1] || '#fff'; g.beginPath(); g.arc(x + w / 2, y + o.h * q / 2, w * .4, 0, 7); g.fill(); }
  }
  // (x, y)를 중심으로 돌리고 키운다
  function turn(x, y, angle, scale) { g.translate(x, y); g.rotate(angle); g.scale(scale, scale); g.translate(-x, -y); }
  function shadow(x, y, a, b, alpha) { g.fillStyle = `rgba(0,0,0,${alpha})`; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }

  function size(width, tall, unit, sharp) {
    const next = unit * sharp;
    height = tall;
    canvas.width = Math.round(width * sharp); canvas.height = Math.ceil(tall * next);
    canvas.style.width = '400px'; canvas.style.height = canvas.height / next + 'px';
    if (Math.abs(next - k) > .01) { k = next; for (const o of pictures.values()) if (!queue.includes(o)) queue.push(o); work(); }
  }
  function setAir(mode, color, n) {
    air = Array.from({ length: n }, () => ({ mode, color, x: Math.random() * 400, y: Math.random(), q: 1.5 + Math.random() * 2.5, t: 5 + Math.random() * 7, d: Math.random() * 10 }));
  }
  /* 스프라이트: { x, y, z, draw(그리는 판, 나이(초)), life: 사라질 때까지(초), end, screen: 화면에 붙어 있는지 } */
  const api = {
    canvas, sprites, picture, group, stamp, turn, shadow, size, air: setAir,
    add(o) { o.born = performance.now(); o.z = o.z ?? o.y; sprites.add(o); return o; },
    remove(o) { sprites.delete(o); },
    draw(now, cam) {
      const list = [];
      for (const o of [...sprites]) {
        if (o.life && now - o.born >= o.life * 1000) { api.remove(o); o.end?.(); continue; }
        if (o.screen || (o.y > cam - 60 && o.y < cam + height + 120)) list.push(o);
      }
      if (!list.length && !air.length && !dirty) return;
      dirty = list.length > 0 || air.length > 0;
      list.sort((a, b) => a.z - b.z);
      if (cam !== seen) canvas.style.translate = `0 ${seen = cam}px`;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
      for (const a of air) {
        const t = now / 1000 + a.d, p = t / a.t % 1;
        let x = a.x, y = a.y * height, alpha = .75;
        if (a.mode === 'fall') { x += 60 * p; y = (p * 1.08 - .04) * height; } else if (a.mode === 'rise') { x += 24 * p; y = (1.04 - p * 1.08) * height; } else alpha = .475 - .425 * Math.cos(t * 5 / a.t * Math.PI);
        g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = alpha; g.fillStyle = a.color;
        g.beginPath(); g.arc(x, y, a.q, 0, 7); g.fill();
      }
      for (const o of list) {
        g.setTransform(k, 0, 0, k, o.x * k, (o.screen ? o.y : o.y - cam) * k); g.globalAlpha = 1;
        o.draw(g, Math.max(0, now - o.born) / 1000);
      }
    },
  };
  return api;
})();
