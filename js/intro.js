// 들어올 때 나오는 3초짜리 인트로: 나무를 패서 터뜨리면 그 구멍으로 게임이 보인다.
// 화면을 누를 때마다 시간이 TAP초씩 앞으로 가서, 연타하면 바로 끝난다.
globalThis.Intro = (() => {
  const BOOM = 2.35, END = 3, TAP = .34, NAME = [...'트리버스터2'];
  const CRACKS = ['M110 262L98 226 116 196 100 160', 'M100 160L72 132 78 104M116 196L148 172 144 140 170 118', 'M100 160L122 122 108 84 126 44M72 132L44 140'];

  // biome: 지형, chars: 떨어질 캐릭터 id들, skin/axe: 농부 모습, beep: 소리
  function play({ biome, chars, skin, axe, beep }) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div');
    box.id = 'intro'; box.style.setProperty('--g', biome.ground);
    box.innerHTML = `<div class="back"><i class="rays"></i><div class="oak">${Art.tree(biome)}<svg class="cracks" viewBox="-10 0 240 310" aria-hidden="true">${CRACKS.map((d) => `<path d="${d}" pathLength="1"/>`).join('')}</svg></div>
      <div class="man chop">${Art.farmer(skin)}</div></div><div class="fly"></div><h1 aria-label="트리버스터2">${NAME.map((x) => `<span aria-hidden="true">${x}</span>`).join('')}</h1><p>연타해서 부숴요!<b><i></i></b></p>`;
    document.getElementById('game').append(box);
    const q = (x) => box.querySelector(x), back = q('.back'), oak = q('.oak'), fly = q('.fly'), cracks = [...box.querySelectorAll('.cracks path')], letters = [...box.querySelectorAll('h1 span')], bar = q('p i');
    q('.held').innerHTML = Art.axe(axe).replace('<svg ', '<svg width="60" height="60" ');
    let t = 0, last = 0, dropped = 0, boomed = false, done = false, kick = 0, quiet = 0;

    const add = (cls, html, x, y) => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; el.style.left = x; el.style.top = y; fly.append(el); return el; };
    const gone = (el, frames, ms, easing = 'linear') => { el.animate(frames, { duration: ms, easing, fill: 'forwards' }).onfinish = () => el.remove(); };
    const any = () => Art.char(chars[Math.floor(Math.random() * chars.length)]);
    function drop() { // 나무에서 캐릭터 하나가 통통 떨어진다
      const x = (Math.random() - .5) * 210, turn = (Math.random() - .5) * 500, el = add('fruit', any(), `calc(50% + ${x * .5}px)`, '34%');
      gone(el, [{ transform: 'scale(.2)', offset: 0 }, { transform: `translate(${x * .25}px, -46px) scale(1) rotate(${turn * .2}deg)`, offset: .25, easing: 'ease-in' }, { transform: `translate(${x * .5}px, 32vh) rotate(${turn * .6}deg)`, offset: .62, easing: 'ease-out' },
        { transform: `translate(${x * .65}px, 25vh) rotate(${turn * .8}deg)`, offset: .78, easing: 'ease-in' }, { transform: `translate(${x * .8}px, 75vh) rotate(${turn}deg)` }], 1300);
    }
    function boom() {
      boomed = true; box.classList.add('boom');
      gone(add('white', '', 0, 0), [{ opacity: 1 }, { opacity: 0 }], 420);
      for (let i = 0; i < 34; i++) { // 나뭇잎, 나무 조각, 캐릭터가 사방으로 날아간다
        const a = i / 34 * 6.283 + Math.random() * .2, far = 240 + Math.random() * 300, char = i % 3 === 0, el = add(char ? 'fruit' : 'chip', char ? any() : '', '50%', '46%');
        if (!char) el.style.background = i % 3 === 1 ? biome.leaf : biome.trunk;
        gone(el, [{ transform: 'scale(.4)' }, { transform: `translate(${Math.cos(a) * far}px, ${Math.sin(a) * far}px) scale(${char ? 1.5 : 1}) rotate(${a * 200}deg)`, opacity: 1, offset: .75 }, { transform: `translate(${Math.cos(a) * far * 1.15}px, ${Math.sin(a) * far * 1.15 + 60}px) scale(.6) rotate(${a * 260}deg)`, opacity: 0 }], 750, 'cubic-bezier(.1, .7, .4, 1)');
      }
      if (navigator.userActivation?.hasBeenActive) beep(70, 50, 520, 780, 1040);
    }
    function tap(ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (done) { quiet = performance.now(); return; }
      t += TAP; kick = 1; drop();
      const r = box.getBoundingClientRect(), at = ev.clientX === undefined ? [r.width / 2, r.height * .55] : [ev.clientX - r.left, ev.clientY - r.top];
      const hit = add('hit', ['퍽!', '쾅!', '뚝!', '우지끈!'][Math.floor(Math.random() * 4)], at[0] + 'px', at[1] + 'px');
      gone(hit, [{ transform: 'translate(-50%, -50%) scale(.3)' }, { transform: `translate(-50%, -90%) scale(1.25) rotate(${Math.random() * 30 - 15}deg)`, offset: .35 }, { transform: 'translate(-50%, -160%)', opacity: 0 }], 520);
      if (!boomed) beep(150 + t * 60, 90);
    }
    const key = (ev) => { // 뒤에 있는 게임이나 로그인 창에는 안 간다
      if (ev.ctrlKey || ev.metaKey || ev.altKey || /^F\d/.test(ev.code)) return;
      if (ev.repeat) { ev.preventDefault(); ev.stopPropagation(); } else tap(ev);
    };
    function draw(now) {
      if (last) t += Math.min(.1, (now - last) / 1000);
      last = now;
      const k = Math.min(1, t / BOOM);
      while (dropped < 7 && t > .35 + dropped * .28) { dropped++; drop(); }
      letters.forEach((el, i) => el.classList.toggle('on', t > .3 + i * .27));
      cracks.forEach((el, i) => { el.style.strokeDashoffset = 1 - Math.min(1, Math.max(0, k * 3 - i)); });
      bar.style.width = k * 100 + '%';
      kick = Math.max(0, kick - .07);
      if (!boomed) oak.style.transform = `translateX(-50%) rotate(${Math.sin(t * 34) * (.6 + k * k * 4 + kick * 5)}deg) scale(${1 + k * k * .09 + kick * .06})`;
      if (!boomed && t >= BOOM) boom();
      if (boomed) back.style.setProperty('--r', ((Math.min(1, (t - BOOM) / (END - BOOM))) ** 1.6 * 130).toFixed(1) + 'vmax');
      if (t < END) { requestAnimationFrame(draw); return; }
      done = true; box.classList.add('done');
      const end = quiet = performance.now(), timer = setInterval(() => { // 아직 연타하는 중이면 게임 버튼이 눌리지 않게 손을 멈출 때까지(최대 1.5초) 막는다
        if (performance.now() - quiet < 320 && performance.now() - end < 1500) return;
        clearInterval(timer); box.remove(); removeEventListener('keydown', key, true);
      }, 40);
    }
    box.addEventListener('pointerdown', tap);
    box.addEventListener('click', (ev) => ev.stopPropagation());
    addEventListener('keydown', key, true);
    requestAnimationFrame(draw);
  }
  return { play };
})();
