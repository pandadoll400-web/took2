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
  const CASTLE = 600; // 검사 편의 성
  const SCRIPTS = {
    fish: { end: 16.2, camera: CAMERA, lines: LINES, sound: SOUND, flashes: [ROYAL], title: [14, '🎣 낚시터 OPEN!'] },
    raid: {
      end: 23.2, camera: RAID_CAMERA, flashes: [6.75, 9.9, DAY, 16.6, 19.1], title: [20.8, '신화 캐릭터를 데려와라!', '제한시간 3분'],
      lines: [[1, 3.4, 'farmer', '우와, 불꽃 축제다!'], [3.7, 4.9, 'farmer', '안으로 가 보자!'], [7.9, 9.6, 'farmer', '으악! 황소다!!'], [11.5, 12.5, 'farmer', '헉헉... 살았다'], [16.8, 18.9, 'boss', '거기 서!!']],
      sound: [[0.5, 220, 900], [1.3, 260, 1100], [2.1, 200, 800], [2.9, 300, 1200], [3.7, 520, 660], [7.7, 160, 120, 160, 120], [8.6, 700, 500, 350], [10, 160, 130, 160, 130], [DAY, 392, 523], [16.6, 130, 98, 82], [17.7, 150, 110, 150, 110, 150, 110], [19.6, 1047, 1319, 1568], [20.8, 523, 659, 784, 1047]],
    },
    // 통나무 대회(logs.js의 film)
    log: {
      end: 14.2, warm: [0.5, 3, 5.8, 7.5, 9.6, 10.5, 10.8, 12.6], flashes: [10.55], title: [[12.1, 99, '통나무 대회!', '30초 동안 가장 많이 베면 1등']],
      lines: [[0.5, 1.5, 'left', '저요! 저요!!'], [1.6, 2.6, 'right', '나도 할래!!'], [2.9, 3.9, 'back', '밀지 마!'], [4, 5.1, 'left', '내가 먼저야!!'], [5.5, 6.8, 'host', '시작한대!!!']],
      sound: [...Array.from({ length: 8 }, (_, i) => [0.1 + i * 0.3, 196 + (i % 2) * 50, 262]), ...[2.8, 3.3, 3.8, 4.3, 4.8].map((a, i) => [a, 170, 140 + i * 8]), [5.4, 523, 659, 784, 1047], [6.1, 784, 1047, 784, 1047], ...[7, 7.55, 8.1, 8.65].map((a) => [a, 82, 62]), [9.3, 150, 190, 240, 300], [9.95, 2400, 3000], [10.42, 1300, 700], [10.55, 2000, 110, 70, 50, 40], [11.3, 300, 260, 220, 180, 140, 110], [12.15, 523, 659, 784, 1047, 1319], [12.35, 70, 50, 45]],
    },
    // 검사 편: 황소를 피한다 → 계단 → 2층의 황소 탄 검사 → 1층까지 쫓긴다 → 검 대 낚싯대 → 던진 검이 꿀단지에
    duel: {
      end: 24.6, flashes: [12.95, 19.2], title: [21.9, '꿀 & RIP 특성 ON!', '15% 확률로 붙어요'],
      lines: [[0.3, 1.35, 'farmer', '또 황소야?!'], [3.6, 5.2, 'farmer', '위로 도망가자!'], [7.6, 8.55, 'boss', '여기까지다!'], [8.62, 9.05, 'farmer', '으악!!'], [9.5, 10.7, 'boss', '거기 서라!'], [13.02, 13.5, 'farmer', '낚싯대 방어!'], [17.2, 17.8, 'boss', '받아라!!'], [18.2, 18.84, 'honey', '♪ 흠흠~'], [18.9, 19.18, 'honey', '응?'], [20.05, 21.3, 'honey', '내 꿀...']],
      sound: [[0.3, 160, 120, 160, 120, 160], [1.45, 400, 900], [2.5, 90, 60], [3.2, 392, 440, 494, 523], [4.4, 440, 494, 523, 587], [6.2, 98, 92], [7, 130, 98, 82], [8.15, 1600, 2400], [8.65, 700, 500, 350], [9.3, 160, 120, 160, 120, 160, 120], [10.5, 160, 120, 160, 120, 160], [11.75, 500, 900], [12.25, 90],
        ...[12.95, ...[0, 1, 2, 3].flatMap((i) => [13.65 + i * 0.75, 14.145 + i * 0.75]), 16.66].map((at, i) => [at, 2300 - (i % 3) * 260, 1500]), ...[0, 1, 2, 3].map((i) => [13.86 + i * 0.75, 700, 380]), [17.8, 500, 900, 500, 900, 500, 900], [19.2, 110, 70], [19.95, 400, 300, 200], [20.95, 80, 60], [21.6, 330, 350, 330, 350], [22, 523, 659, 784, 1047]].sort((a, b) => a[0] - b[0]),
    },
    // 암흑 나무 편: 꿀단지를 붙잡아 조각을 뽑는다 → 우주 위의 이상한 섬에 심는다 → 암흑 나무 → 장례 → 무덤에서 나온 손
    dark: {
      end: 36.2, warm: [0.5, 3, 4.6, 7.2, 8.8, 9.5, 11.5, 13.4, 15, 16.5, 17.6, 18.5, 20, 22, 24.6, 26.5, 28.6, 29.6, 32, 33.6, 34.3], flashes: [9.35, 13, 19.5], title: [[21.5, 23, '암흑 나무']],
      lines: [[0.4, 1.9, 'honey', '크하하하!'], [2.3, 3.8, 'farmer', '거기 서!!'], [4.5, 5.5, 'farmer', '잡았다!'], [6.5, 7.4, 'farmer', '등에 이건 뭐야?'], [7.7, 9.25, 'honey', '안 돼! 그건 안 돼!!'], [10.9, 12.3, 'farmer', '꿀단지야...'], [13.1, 14.2, 'farmer', '아무도 없는 데에 버리자'], [18.7, 19.4, 'farmer', '어...?'], [20, 21.2, 'farmer', '으아아!'], [25.5, 26.8, 'boss', '꿀단지야, 미안해'], [29.75, 30.45, 'farmer', '잘 가, 꿀단지야']],
      sound: [[0.3, 330, 311, 294, 277, 330, 311, 294, 277], [1.8, 330, 392, 330, 392, 330, 392], [3.9, 400, 900], [4.45, 120, 70], [5.35, 90, 60], [6.5, 220, 208, 196], ...[7.5, 7.9, 8.3, 8.6, 8.9, 9.15].map((a, i) => [a, 1400 + i * 250, 900 + i * 200]), [9.35, 2600, 1400, 90, 60], [10.6, 392, 349, 330, 294], [12, 262, 247, 220], ...Array.from({ length: 8 }, (_, i) => [13.75 + i * 0.31, 392 + i * 60, 523 + i * 70]), [16.3, 659, 622, 587], [17.75, 110, 60], [18.1, 160, 140, 160, 140], [18.45, 60, 50], [18.85, 60, 50], [19.2, 65, 50], [19.5, 90, 130, 180, 240, 310, 400, 520, 660, 830], [21.5, 70, 55, 1200, 900], ...[23.05, 23.55, 24.05, 24.75].map((a) => [a, 330, 262]), [26.6, 294, 277, 262, 220], [28.35, 120, 90, 120, 90], [29.55, 80, 55], [30.5, 262, 220, 196], [32, 196, 185], [33, 70, 60], [33.36, 75, 60], [33.72, 80, 60], [34.1, 90, 1900, 2400, 70, 50], [34.6, 208, 196, 208, 196, 208], [35.5, 50, 45]].sort((a, b) => a[0] - b[0]),
    },
    // 고릴라 탈출(혼자 보는 미니 컷신, lab.js의 escape). hold부터는 누를 때까지 기다린다
    escape: {
      end: Infinity, hold: 12.4, warm: [0.5, 3.5, 6.5, 8.3, 9.3, 9.7, 10.5, 11.6], flashes: [9.2], title: [[12.2, Infinity, '고릴라 탈출!', '']],
      lines: [[0.5, 2.6, 'me', '노란 용액이다!'], [3.55, 5.45, 'gorilla', '나도 나가고 싶다!!'], [10.05, 10.95, 'me', '어어어?!'], [11.15, 12.15, 'gorilla', '우오오오오!!']],
      sound: [[0.3, 784, 988, 1175, 1568], [2.95, 98, 92], [3.55, 120, 110, 130, 104, 120, 98], [5.75, 90, 70], ...[6.3, 6.7, 7.05, 7.35].map((a, i) => [a, 420 + i * 60, 380 + i * 60, 460 + i * 70]), [8.25, 1400, 90, 60], [8.85, 160, 220], [9.2, 2400, 120, 70, 45, 40], [9.95, 1300, 800, 500], [10.2, 70, 0, 62, 0, 70, 0, 62], [11.1, 90, 110, 82, 110, 78, 100, 74], [12.2, 330, 440, 554, 659]],
    },
    // 크라켄 탈출, 크라켄을 잡은 뒤의 드래곤 탈출(lab.js의 breakout)
    krakenOut: {
      end: Infinity, hold: 9.2, warm: [0.5, 3.5, 5.8, 6.7, 8.5], flashes: [], title: [[8.8, Infinity, '크라켄 탈출!', '']],
      lines: [[2.6, 4.5, 'kraken', '이 정도 틈이면...'], [4.9, 6.4, 'kraken', '흐물흐물~'], [6.6, 7.4, 'kraken', '쏙!']],
      sound: [...[0.1, 0.8, 1.5].map((a) => [a, 880, 660, 880, 660]), ...[2.5, 2.92, 3.34, 3.76].map((a, i) => [a, 300 + i * 50, 420 + i * 50]), [5, 220, 260, 300, 350, 410, 480], [6.5, 1200, 500, 900], [8.4, 90, 60, 45], [8.8, 330, 440, 554, 659]],
    },
    dragonOut: {
      end: Infinity, hold: 8.6, warm: [0.5, 2.8, 3.4, 5.4, 7.6], flashes: [3.3], title: [[7.9, Infinity, '드래곤 탈출!', '']],
      lines: [[0.5, 1.9, 'dragon', '크라켄이 졌다고?!'], [2.15, 3.2, 'dragon', '난 위로 간다!!'], [4.6, 6.6, 'dragon', '크아아아앙!!']],
      sound: [...[0.1, 0.9].map((a) => [a, 880, 660, 880, 660]), [2.1, 130, 150], [2.8, 90, 130, 200, 320], [3.3, 2400, 120, 70, 45, 40], [4.1, 1300, 800, 500], [4.6, 120, 90, 130, 80, 120, 76, 110, 70], [7.5, 90, 60, 45], [7.9, 330, 440, 554, 659]],
    },
    // 거미 탈출, 거미에게 진 뒤의 시즌 1 마지막(lab.js의 spiderFilm)
    spiderOut: {
      end: Infinity, hold: 9.3, warm: [0.5, 2.9, 3.9, 5.5, 7.3, 8.5], flashes: [], title: [[8.5, Infinity, '거미 탈출!', '']],
      lines: [[0.6, 2.1, 'spider', '이제 내 차례다...'], [5, 6.5, 'spider', '스스스슥...'], [8.05, 9.25, 'spider', '키에에에엑!!']],
      sound: [[0.2, 62, 0, 58, 0, 62], [1.3, 110, 104, 98], [2.65, 1400, 900, 600], [3.1, 300, 340, 300, 360, 320, 400], [3.75, 1800, 500, 90, 60], ...Array.from({ length: 8 }, (_, i) => [4.6 + i * 0.27, 900 + (i % 2) * 300, 700]), [6.9, 1200, 900, 600, 400], [7.7, 120, 70, 45, 40], [8.1, 1500, 1900, 1400, 2000, 1300, 1800], [8.5, 330, 440, 554, 659]],
    },
    spiderEnd: {
      solo: true, end: 16, warm: [0.5, 3.5, 4.5, 6.5, 8.9, 10.5], flashes: [], title: [[12.1, 99, '암흑 시즌 1 종료', '']],
      lines: [[0.6, 2.2, 'spider', '크크크... 시시하군!'], [5.4, 7.4, 'spider', '바깥세상은 내 거다!!']],
      sound: [[0.3, 110, 0, 104, 0, 98], ...Array.from({ length: 5 }, (_, i) => [2.55 + i * 0.25, 500 + (i % 2) * 150, 380]), [3.85, 200, 220, 200, 240], [4.25, 1900, 300, 90, 60], [5.3, 1700, 1300, 900], ...Array.from({ length: 10 }, (_, i) => [6.25 + i * 0.25, 1100 - i * 50, 500]), [8.3, 240, 200, 260, 180, 240, 160, 220], [9.55, 700, 300, 120], [10.1, 130, 124], [11.2, 98, 92], [12.1, 65, 62, 55], [12.9, 196, 185, 156, 147, 131]],
    },
    // 루비와 옵시디언의 전쟁(war.js)
    war: {
      end: 43.5, warm: [0.5, 3.4, 5.4, 7.2, 8.2, 10.5, 13, 14, 14.7, 15.4, 18, 20, 23, 24.5, 27, 29, 32, 34.6, 38], flashes: [7.6, 14.5, 23.6, 28.4], title: [[0.4, 2.7, '루비 VS 옵시디언', '두 나라의 경계'], [6.55, 7.6, '돌격!!', ''], [15, 17.1, '무승부!', ''], [26.2, 28.3, '루비군, 진군!', ''], [34.7, 36.5, '동맹!', '옵시디언 🤝 트리버스터'], [40.6, 99, '다음 편에 계속...', '']],
      lines: [[3, 4.6, 'ruby', '이 땅은 루비의 것이다!'], [4.9, 6.1, 'void', '웃기지 마라.'], [17.35, 18.3, 'ruby', '후퇴하라!'], [18.45, 19.35, 'void', '우리도 물러난다!'], [24, 25.9, 'ruby', '저 마을을 밟고 지나간다!'], [30.05, 31.7, 'void', '루비군이 이 마을로 온다.'], [31.8, 33.15, 'void', '우리와 손잡자.'], [33.25, 34.4, 'farmer', '좋아!'], [38.8, 40.5, 'void', '모두 함께, 전진!']],
      sound: [[0.1, 98, 0, 98, 0, 110, 0, 131], [3, 200, 230, 210], [4.9, 130, 120, 110], [6.2, 196, 262, 330, 392], [6.6, 392, 392, 523], ...Array.from({ length: 5 }, (_, i) => [6.75 + i * 0.17, 90, 70]), [7.6, 1800, 900, 120, 60], ...Array.from({ length: 19 }, (_, i) => [7.85 + i * 0.25, 1500 + (i * 577) % 900, 900 + (i * 331) % 500, 300]), [12.75, 260, 330, 440, 587], [13.55, 2400, 1700, 900], ...Array.from({ length: 4 }, (_, i) => [13.75 + i * 0.19, 700 + i * 260, 900 + i * 300]), [14.5, 160, 90, 60, 45, 38, 34], [15, 330, 294, 262, 220], [17.35, 300, 260], [18.5, 150, 130], [19.5, 440, 0, 494, 0, 523], ...Array.from({ length: 5 }, (_, i) => [20.3 + i * 0.4, 660]), [22.4, 220, 0, 220, 0, 220], ...Array.from({ length: 12 }, (_, i) => [23.7 + i * 0.38, i % 2 ? 82 : 98]), [26.2, 196, 233, 294], [28.5, 523, 659, 784], [28.9, 880, 1175], [30.1, 130, 140, 125], [31.9, 130, 150], [33.3, 520, 640], [34.4, 523, 659, 784, 1047], [36.7, 262, 330, 392, 523], ...Array.from({ length: 8 }, (_, i) => [37.3 + i * 0.4, i % 2 ? 110 : 131]), [40.6, 392, 523, 659, 784, 1047]],
    },
    // 연구소 편: 무덤의 손 → 외계인 → 바닥이 무너진다 → 미친 박사의 연구소 → 색소 다섯 병 → 케이지 → 안 잠긴 자물쇠
    lab: {
      end: 42.4, warm: [0.5, 3.4, 4.5, 6, 8, 9.6, 10.6, 11.5, 12.6, 13.2, 13.7, 16, 18.5, 20.5, 22.4, 23.3, 23.95, 25.45, 26.95, 28.45, 29.95, 31, 33, 35.5, 37.5, 39], flashes: [3.35, 13.55, 17.5], title: [[40.2, 99, '연구소 OPEN!', '암흑 세계 바닥의 구멍으로 내려가자']],
      lines: [[5.4, 6.9, 'alien', '여기가 지구인가?'], [7.45, 8.7, 'alien', '으악! 손이다!!'], [9.3, 9.85, 'alien', '어어...?!'], [9.9, 10.4, 'alien', '아야...'], [11.1, 12.6, 'alien', '으아아아아!!'], [14.9, 16, 'doc', '크크크... 이게 누구야?'], [16.1, 17.3, 'doc', '딱 좋은 재료로군!'], [18.2, 19.6, 'alien', '내 색깔!!'], [19.8, 21.4, 'doc', '크하하하하!'], [33.35, 34.6, 'doc', '♪ 다 잠갔다~ 퇴근~']],
      sound: [[0.3, 90, 0, 84, 0, 90], [1.2, 440, 494, 440, 494, 440, 494], [2.4, 300, 340, 380, 430, 480], [3.35, 660, 880, 1320, 1760], [3.7, 900, 850, 900, 850, 900, 850, 900, 850], [5.3, 700, 500, 400, 300], [7.35, 1500, 1900], [7.9, 330, 392, 330, 392, 330, 392], [9.25, 200, 140], [9.55, 500, 900], [9.85, 90, 60], [10.1, 160, 150, 140, 130], [10.35, 70, 50, 45], [11, 900, 840, 780, 720, 660, 600, 540, 480, 420, 360, 300, 260], [13.5, 2200, 90, 55, 45], [14.9, 131, 124, 131, 117], [16.1, 131, 124, 117, 110], [17.4, 300, 90], [17.55, 1800, 2400, 1700, 2500, 1600],
        ...[0, 1, 2, 3, 4].map((i) => [17.95 + i * 0.68, 392 + i * 98, 523 + i * 131, 784 + i * 131]), [21.7, 784, 988, 1175, 1319, 1568], ...[0, 1, 2, 3, 4].flatMap((i) => [[23.4 + i * 1.5, 500, 420, 360], [23.88 + i * 1.5, 1200, 110 - i * 8, 70, 55]]), ...[4, 3, 2, 1].map((i) => [30.95 + (4 - i) * 0.72, 2100, 1500]), [33.4, 523, 587, 659, 523, 659, 784], [35, 1200, 0, 0, 1180], [37.05, 98, 92], [37.5, 110, 104, 98], [38.35, 620, 640, 600, 660, 590, 680, 580, 700], [39.2, 82, 78]].sort((a, b) => a[0] - b[0]),
    },
    // 왕관 편: 검을 뽑은 검사 → 추격 → 초록 지형의 난투 → 꿀에 미끄러진다 → 왕관 → 고릴라와 섬력일섬 → 미친 박사 → 흑화한 꿀단지
    crown: {
      end: 38.6, warm: [4, 7.2, 7.9, 9.3, 12.3, 14.1, 16, 18.5, 21, 22.9, 23.8, 25.3, 28, 31.5, 32.2, 34.3, 36.2], flashes: [1.5, 6.5, 14.05, 25.15, 27, 34.15], title: [[23.38, 25.1, '섬력일섬!!'], [36.9, 99, '다음 편에 계속...']],
      lines: [[1.9, 2.25, 'boss', '내 검!!'], [2.3, 3, 'farmer', '또 왔어?!'], [3.3, 4.7, 'boss', '이번엔 안 놓친다!'], [5, 6.4, 'farmer', '살려 줘!!'], [6.7, 7.45, 'mob', '넌 또 뭐야?!'], [12.1, 12.85, 'boss', '으악, 꿀?!'], [13.05, 13.9, 'farmer', '이제 내 차례다!'], [15.3, 16.7, 'farmer', '위에 뭔가 빛나!'], [18.45, 18.98, 'farmer', '내가 왕이다!'], [21.05, 21.34, 'farmer', '헉...'], [22.3, 23.25, 'farmer', '섬력...'], [26.4, 26.98, 'farmer', '끝이다.'], [27.4, 29.6, 'farmer', '집에 가자, 꿀단지야'], [30.15, 31.25, 'doc', '드디어 완성이다!'], [31.4, 32.6, 'doc', '앗, 내 물약!!'], [34.5, 35.6, 'honey', '크크크크...'], [36, 36.75, 'honey', '왕관은 내 거다!'], [36.95, 38, 'farmer', '내 왕관!!']],
      sound: [[0.2, 110, 0, 110, 0, 110], [1.5, 300, 900, 1800], [2.3, 700, 500, 350], [3.1, 330, 392, 330, 392, 330, 392], [4.8, 330, 392, 440, 392, 330, 392], [6.6, 160, 120, 160, 120], ...Array.from({ length: 16 }, (_, i) => [7.55 + i * 0.25, ...(i % 3 ? [2200 - (i % 4) * 250, 1400] : [140, 90])]), [12.05, 400, 800, 1200, 800, 400], [12.9, 90, 60], [13.55, 400, 900], [14.05, 2400, 900, 100], [14.5, 523, 659, 784], [15.1, 392, 440, 494, 523, 587, 659], [17.5, 784, 988, 1175], [18.3, 1047, 1319, 1568, 2093], [19.2, 523, 494, 440, 392],
        ...[0, 1, 2, 3, 4].map((i) => [20.55 + i * 0.12, 80, 55]), [21.35, 130, 90, 130, 90, 130, 90], [22.4, 200, 260, 330, 420, 530, 660, 830], [23.35, 2600, 1900, 2600, 1900, 2600, 1900, 2600], [24.95, 3000], [25.15, 90, 60, 45], [25.5, 1200, 700, 300], [26.4, 523, 784, 1047], [27.2, 523, 587, 659, 784, 659, 784], [30.1, 400, 500, 400, 500, 400], [31.3, 700, 400, 200], [31.95, 1900, 2500, 300], [32.8, 120, 140, 160, 190, 220, 260], [34.15, 70, 50, 45], [34.6, 196, 185, 196, 185, 196], [35.95, 1200, 600], [36.3, 330, 311, 294, 277, 262], [37, 262, 247, 233, 220]].sort((a, b) => a[0] - b[0]),
    },
  };

  // 컷신과 보스전이 같이 쓰는 도구: 재질, 도형, 빛, 사람
  function makeKit(canvas) {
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
      m.onBeforeCompile = (sh) => { sh.uniforms.rimTint = { value: e }; sh.fragmentShader = 'uniform vec3 rimTint;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(rimTint, diffuseColor.rgb, smoothstep(.05, .85, abs(normalize(vNormal).z)));`); };
      m.customProgramCacheKey = () => 'round'; // 색은 uniform이라 프로그램 하나를 같이 쓴다. 기다리는 시간이 줄어든다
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
      m.onBeforeCompile = (sh) => { sh.uniforms.inkW = { value: w }; sh.vertexShader = 'uniform float inkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * inkW;'); };
      m.customProgramCacheKey = () => 'ink';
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
    const flat = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
    const label = (parent, tex, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), matte('#ffffff', { map: tex, transparent: true, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = Math.PI; parent.add(m); return m; };
    const haloTex = paint(64, 64, (g) => { const f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,220,130,.85)'); f.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); });
    const bright = (color, extra) => new T.MeshBasicMaterial({ color, ...extra });
    const still = (m) => { m.castShadow = false; return m; };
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
    function bolts(n) { // zap을 부를 때마다 번개 한 줄. clear로 모두 지우고 다시 그린다
      const hash = (x) => { const q = Math.sin(x * 127.1) * 43758.5453; return q - Math.floor(q); };
      // 번개: 카메라를 보는 들쭉날쭉한 띠
      const STEP = 16, makeBolt = (color) => { const geo = new T.BufferGeometry(), idx = []; geo.setAttribute('position', new T.BufferAttribute(new Float32Array((STEP + 1) * 6), 3)); for (let i = 0; i < STEP; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx); const m = new T.Mesh(geo, bright(color, { transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); m.renderOrder = 10; m.frustumCulled = false; scene.add(m); return m; };
      const list = Array.from({ length: n }, (_, i) => makeBolt(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffd400' : '#58b8ff')), eye = new T.Vector3(), side = new T.Vector3(), w1 = new T.Vector3(); let used = 0;
      const zap = (A, B, width, jag, seed, k) => { if (used >= list.length || k <= 0) return; const m = list[used++]; m.visible = true; m.material.opacity = Math.min(1, k); const pos = m.geometry.attributes.position; w1.subVectors(B, A); side.subVectors(eye, A).cross(w1).normalize();
        for (let i = 0; i <= STEP; i++) { const q = i / STEP, bend = Math.sin(q * Math.PI) ** 0.5 * jag, w = width * Math.sin(Math.PI * (0.06 + q * 0.9)), r1 = (hash(seed + i * 3.1) - 0.5) * 2 * bend, r2 = (hash(seed + i * 7.7) - 0.5) * bend, x = lerp(A.x, B.x, q) + side.x * r1, y = lerp(A.y, B.y, q) + side.y * r1 + r2, z = lerp(A.z, B.z, q) + side.z * r1; pos.setXYZ(i * 2, x + side.x * w, y + side.y * w, z + side.z * w); pos.setXYZ(i * 2 + 1, x - side.x * w, y - side.y * w, z - side.z * w); } pos.needsUpdate = true; };
      return { list, eye, zap, clear() { used = 0; list.forEach((m) => { m.visible = false; }); } };
    }
    return { T, gl, scene, camera, time, matte, round, fade2, painted, add, group, box, spin, ball, tube, pill, rnd, hemi, sun, royal, sky, clouds, drawn, paint, words, flat, label, bright, still, haloTex, limb, person, makeFarmer, blackGloss, bolts, seg, ease, lerp, back,
      size(w, h) { gl.setSize(w, h, false); camera.aspect = w / h; camera.fov = Math.min(74, Math.max(42, 2 * Math.atan(0.36 / (w / h)) * 180 / Math.PI)); camera.updateProjectionMatrix(); },
      free() {
        scene.traverse((x) => { x.geometry?.dispose(); [].concat(x.material || []).forEach((m) => m.dispose()); });
        drawn.forEach((x) => x.dispose()); gl.dispose(); gl.forceContextLoss();
      },
    };
  }

  function build(canvas, kind) {
    const CAMERA = SCRIPTS[kind].camera, isRaid = kind === 'raid', kit = makeKit(canvas);
    const { T, gl, scene, camera, time, matte, round, fade2, painted, add, group, box, spin, ball, tube, pill, rnd, hemi, sun, royal, sky, clouds, drawn, paint, words, flat, label, bright, still, haloTex, limb, person, makeFarmer, blackGloss } = kit;
    const wingTex = paint(480, 304, () => {}), wing = new Image(); // 날개 코인은 게임 그림을 그대로 쓴다
    wing.onload = () => { wingTex.image.getContext('2d').drawImage(wing, 0, 0, 480, 304); wingTex.needsUpdate = true; };
    wing.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="304" viewBox="0 0 120 76">${Art.defs()}${Art.wingCoin()}</svg>`);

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
    // 농부를 닮은 손님 다섯 명이 퓨즈 머신 앞에 줄 서 있다
    const shade = (col, k) => '#' + new T.Color(col).multiplyScalar(k).getHexString();
    const guests = ['#7cc7ff', '#c9a0ff', '#8fe08a', '#ff9fc4', '#ffd45e'].map((col, i) => {
      const f = i % 2 ? makeFarmer(col, col, '#d9a53f', '#f0c45c', '#c9472f') : makeFarmer(col, col, shade(col, 0.5), shade(col, 0.7), shade(col, 0.35));
      f.root.position.set(0.95 + i * 0.8, 0, -1.8); f.root.rotation.y = Math.PI;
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
      shoot(A[1].map((x, j) => lerp(x, B[1][j], c)), A[2].map((x, j) => lerp(x, B[2][j], c)), t, jolt);
    }
    function shoot(pos, look, t, jolt) {
      camera.position.set(...pos);
      camera.position.x += Math.sin(t * 1.1) * 0.03; camera.position.y += Math.sin(t * 1.7) * 0.025;
      camera.position.y += Math.sin(t * 90) * jolt;
      camera.lookAt(pb.set(...look));
      sun.target.position.set(pb.x, 0, pb.z); sun.position.set(pb.x - 5, 13, pb.z - 7);
      sky.position.copy(camera.position);
    }
    /* ---------- 성난 농부 편과 검사 편이 같이 쓰는 것 ---------- */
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
    const gallop = (b, x, z, turn, t, k = 1) => { b.root.visible = true; b.root.position.set(x, 0, z); b.root.rotation.y = turn; const a = t * 17; b.body.position.y = 1.05 + Math.abs(Math.sin(a)) * 0.2 * k; b.body.rotation.x = Math.sin(a) * 0.11 * k; b.legs.forEach((l, i) => { l.rotation.x = Math.sin(a + (i > 1 ? 2.3 : 0) + (i % 2) * 0.5) * 0.95 * k; }); b.head.rotation.x = 0.25 + Math.sin(a) * 0.12 * k; b.tail.rotation.x = -0.9 * k + Math.sin(a) * 0.3; };
    // 농부 한 명의 자세. run: 0~1 달리기, up: 두 팔 들기, slump: 숙이기, talk: 말하기
    function act(f, x, y, z, turn, t, { run = 0, up = 0, slump = 0, talk = 0, hop = 0, speed = 14.5 } = {}) {
      const a = t * speed, high = Math.abs(Math.sin(a)) * 0.09 * run + Math.abs(Math.sin(t * 9)) * 0.16 * hop;
      f.root.visible = true; f.root.position.set(x, y, z); f.root.rotation.y = turn; f.hip.position.y = 0.42 + high; f.hip.rotation.x = 0.2 * run; f.chest.rotation.set(0.6 * slump, 0, 0); f.chest.scale.setScalar(1 + Math.sin(t * (slump ? 9 : 3)) * (slump ? 0.035 : 0.01));
      f.legs.forEach((l, i) => { l.rotation.x = Math.sin(a + i * Math.PI) * 0.95 * run; });
      f.arms.forEach((m, i) => { const k = i ? 1 : -1; m.rotation.set(lerp(lerp(k * Math.sin(a) * 0.9 * run, -0.7, slump), -2.7 + Math.sin(t * 20 + i) * 0.2, up), 0, k * lerp(0.16, 0.42, up)); });
      f.head.rotation.set(-0.35 * slump, 0, Math.sin(t * 5) * 0.05 * talk); f.mouth.scale.set(1 + 0.3 * up, talk ? 0.35 + Math.abs(Math.sin(t * 13)) * 0.9 : up ? 1.1 : 0.22, 0.4);
      f.eyes.forEach((e) => { e.scale.y = Math.sin(t * 1.9) > 0.985 ? 0.1 : 1 + up * 0.25; });
    }
    const puff = (i, x, z, age, q = 1) => { const m = dust[i]; m.visible = age > 0 && age < 0.6; m.position.set(x, 0.12 + age * 0.6, z); m.scale.setScalar((0.5 + age * 2) * q); m.material.opacity = 0.6 * (1 - age / 0.6); };

    // 성난 농부 네 명: 가로로 서면 맵 폭이 꽉 찬다
    const makeMob = () => ['#7d3b26', '#5b3a2a', '#8a4a1c', '#6a2f3a'].map((col, i) => {
      const f = makeFarmer(col, '#2b2622', '#b98a2e', '#dcb04a', '#a3241c'); f.root.scale.setScalar(1.62);
      f.brows.forEach((b, k) => { b.scale.set(2.4, 1.6, 1); b.position.set((k ? 1 : -1) * 0.12, 0.385, 0.325); b.rotation.z = Math.PI / 2 + (k ? 1 : -1) * 0.5; });
      const red = round('#ff9d78', '#c9472f'); f.head.children[0].material = red; for (const k of [-1, 1]) add(f.head, pill(0.045, 0.12), '#4a2412', k * 0.075, 0.225, 0.335).rotation.z = Math.PI / 2 + k * 0.35; // 콧수염
      const fork = group(f.arms[1], 0, -f.arms[1].len, 0); add(fork, tube(0.028, 0.028, 1.7, 8), '#6b4226', 0, 0.25, 0, 0.012); const cross = add(fork, box(0.36, 0.045, 0.045), '#d5dde6', 0, 1.1, 0, 0.01); for (const x of [-0.16, 0, 0.16]) add(fork, tube(0.008, 0.024, 0.36, 8), '#d5dde6', x, 1.3, 0, 0.01); cross.castShadow = true;
      f.head.traverse((m) => { m.castShadow = m.receiveShadow = false; }); f.fork = fork; f.lane = -3.12 + i * 2.08;
      const steam = [-1, 1].map((k) => { const m = new T.Mesh(ball(0.12, 10), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true })); f.head.add(m); m.side = k; return m; }); f.steam = steam;
      return f;
    });

    /* ---------- 성난 농부 편에만 나오는 것 ---------- */
    const cast = isRaid ? makeRaid() : ['duel', 'crown', 'dark', 'lab'].includes(kind) ? makeDuel() : null;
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

      const bulls = Array.from({ length: 9 }, (_, i) => makeBull(...[['#7a4426', '#43210f'], ['#3b2f3a', '#1b141c'], ['#a5673a', '#5e3417']][i % 3]));

      const mob = makeMob();

      // 신화 캐릭터 눈결정
      const flake = group(scene), glass = round('#c9f1ff', '#2f97e0'), spinner = group(flake);
      for (let i = 0; i < 6; i++) { const a = group(spinner); a.rotation.z = i * Math.PI / 3; add(a, pill(0.11, 0.85), glass, 0, 0.62, 0, 0.03); for (const k of [-1, 1]) { const b = add(a, pill(0.075, 0.28), glass, k * 0.17, 0.8, 0, 0.024); b.rotation.z = -k * 0.85; } add(a, ball(0.14, 14), '#ffffff', 0, 1.2, 0, 0.024); }
      add(flake, ball(0.44, 28), glass, 0, 0, 0.04, 0.03); const flakeEyes = [-1, 1].map((k) => blackGloss(flake, 0.085, k * 0.16, 0.06, 0.44)); const grin = add(flake, ball(0.1, 14), '#8c2433', 0, -0.13, 0.43); grin.scale.set(1.1, 0.7, 0.4);
      flake.rotation.y = Math.PI; const flakeBox = group(scene); flakeBox.add(flake);
      const beam = new T.Mesh(new T.CylinderGeometry(1, 1.7, 16, 40, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: time, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float uT, k; void main(){ gl_FragColor = vec4(1., .45, .75, k * (.13 + .08 * sin(u.x * 50. + uT * 4.)) * smoothstep(1., .5, u.y)); }' }));
      beam.position.set(0, 8, 57); scene.add(beam);
      const rings = [0, 1, 2].map(() => { const m = flat(new T.RingGeometry(0.86, 1, 50), new T.MeshBasicMaterial({ color: '#ff9fc8', transparent: true, depthWrite: false }), 0, 0.03, 57); m.receiveShadow = false; return m; });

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

    /* ---------- 검사 편에만 나오는 것: 2층짜리 성, 황소를 탄 검사, 꿀단지 ---------- */
    function makeDuel() {
      const place3 = (x, y, z) => new T.Vector3(CASTLE + x, y, z), UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0);
      const castle = group(scene, CASTLE, 0, 0), stone = matte('#5a35b0'), GLASS = new T.PlaneGeometry(1, 1.67), glassMat = new T.MeshBasicMaterial({ map: lit, transparent: true, fog: false });

      /* 성: 1층(z -5~17), 계단(z -5~-13), 2층(y 4, z -13~-30) */
      const TOP = 4, ground = (z) => TOP * seg(z, -5, -13);
      const marbleTex = (rx, ry) => paint(128, 128, (g) => { g.fillStyle = '#e9dcff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c3a9ee'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); g.strokeStyle = '#a98add'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); }, rx, ry);
      const floor = (w, d, y, z, mat) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; castle.add(m); return m; };
      floor(18, 22, 0, 6, matte('#ffffff', { map: marbleTex(7, 8.5) })); floor(18, 17, TOP, -21.5, matte('#ffffff', { map: marbleTex(7, 6.6) }));
      const red = matte('#c42532'); floor(3, 21.6, 0.012, 5.9, red); floor(3, 13, TOP + 0.012, -19.5, red);
      for (const k of [-1, 1]) { floor(0.18, 21.6, 0.02, 5.9, matte(GOLD)).position.x = k * 1.42; floor(0.18, 13, TOP + 0.02, -19.5, matte(GOLD)).position.x = k * 1.42; }
      for (let i = 0; i < 16; i++) { // 계단
        const y = (i + 1) * 0.25, z = -5.25 - i * 0.5;
        add(castle, box(5, y, 0.5), i % 2 ? '#d9c8f7' : '#e9dcff', 0, y / 2, z); add(castle, box(2.9, 0.03, 0.5), red, 0, y + 0.012, z); add(castle, box(2.9, 0.23, 0.03), '#a51d27', 0, y - 0.115, z + 0.255);
        for (const k of [-1, 1]) if (i % 2 === 0) { add(castle, tube(0.05, 0.07, 0.9, 10), marble, k * 2.4, y + 0.45, z); }
      }
      const SLOPE = Math.atan2(TOP, 8);
      for (const k of [-1, 1]) {
        const rail = add(castle, box(0.2, 0.14, 9.1), gold, k * 2.4, TOP / 2 + 1.05, -9); rail.rotation.x = SLOPE;
        for (const [z, y] of [[-4.8, 0], [-13.2, TOP]]) { add(castle, box(0.42, 1.25, 0.42), marble, k * 2.4, y + 0.62, z); add(castle, ball(0.27, 20), gold, k * 2.4, y + 1.45, z); }
        add(castle, box(6.4, TOP, 0.4), '#6a42c4', k * 5.8, TOP / 2, -13.2); add(castle, box(6.4, 0.28, 0.6), gold, k * 5.8, TOP - 0.1, -13.1); // 2층 앞면
        for (let i = 0; i < 7; i++) add(castle, tube(0.06, 0.09, 0.8, 10), marble, k * (3 + i * 0.92), TOP + 0.45, -13.2); add(castle, box(6.4, 0.14, 0.24), gold, k * 5.8, TOP + 0.9, -13.2);
        const flagCloth = new T.Mesh(new T.PlaneGeometry(1.5, 2.55), matte('#ffffff', { map: crest, transparent: true })); flagCloth.position.set(k * 4.6, 2.1, -12.95); castle.add(flagCloth);
        still(add(castle, box(0.6, 13, 48), stone, k * 9, 6.5, -6.5)); still(add(castle, box(0.75, 0.4, 48), gold, k * 8.95, 9.4, -6.5));
        for (let i = 0; i < 8; i++) { // 벽 기둥, 창문, 횃불
          const z = 14 - i * 5.6, y = z < -13 ? TOP : 0, h = 11.4 - y, g = group(castle, k * 7.6, y, z);
          add(g, box(1.1, 0.35, 1.1), gold, 0, 0.17, 0); add(g, tube(0.4, 0.46, h, 20), marble, 0, h / 2, 0); add(g, spin([[0.42, 0], [0.46, 0.12], [0.7, 0.4], [0.7, 0.55], [0, 0.55]], 20), gold, 0, h - 0.1, 0);
          add(g, box(0.5, 0.08, 0.12), gold, -k * 0.6, 2.3, 0); add(g, spin([[0, 0], [0.09, 0.04], [0.15, 0.24], [0, 0.24]], 14), gold, -k * 0.85, 2.3, 0); still(add(g, ball(0.12, 14), glow, -k * 0.85, 2.66, 0)).scale.y = 1.7;
          const hot = group(g, -k * 0.85, 0, 0); halo(hot, 2.7, 2.4);
          const w = new T.Mesh(GLASS, glassMat); w.scale.setScalar(2.1); w.position.set(k * 8.66, y + 3.4, z - 2.8); w.rotation.y = -k * Math.PI / 2; castle.add(w);
        }
      }
      still(add(castle, box(19, 0.4, 49), matte('#3a1f80'), 0, 12.6, -6.5));
      still(add(castle, box(18, 13, 0.6), stone, 0, 6.5, -30.3)); still(add(castle, box(18, 0.5, 0.8), gold, 0, 9.4, -30));
      // 2층 뒤의 캄캄한 아치. 검사가 여기서 나온다
      const DARK = -25.6; add(castle, box(18, 9, 0.5), '#4a2a9c', 0, TOP + 4.5, DARK - 0.6).castShadow = false;
      const gloom = bright('#0b0418', { fog: false }), door2 = new T.Mesh(new T.PlaneGeometry(4.4, 3.4), gloom); door2.position.set(0, TOP + 1.7, DARK - 0.3); castle.add(door2);
      const archTop = new T.Mesh(new T.CircleGeometry(2.2, 34, 0, Math.PI), gloom); archTop.position.set(0, TOP + 3.4, DARK - 0.3); castle.add(archTop);
      still(add(castle, new T.TorusGeometry(2.35, 0.2, 12, 44, Math.PI), gold, 0, TOP + 3.4, DARK - 0.25)); for (const k of [-1, 1]) add(castle, tube(0.2, 0.24, 3.4, 16), gold, k * 2.35, TOP + 1.7, DARK - 0.25);
      for (const x of [-5.4, 5.4]) { const w = new T.Mesh(GLASS, glassMat); w.scale.setScalar(2.4); w.position.set(x, TOP + 4, DARK - 0.32); castle.add(w); }
      // 1층 정문
      still(add(castle, box(18, 13, 0.6), stone, 0, 6.5, 17.3)); add(castle, box(4.6, 5.4, 0.4), gold, 0, 2.7, 16.95);
      for (const k of [-1, 1]) { add(castle, box(1.95, 4.9, 0.3), '#7a3f1c', k * 1, 2.45, 16.75); add(castle, ball(0.12, 14), gold, k * 0.3, 2.3, 16.5); for (const y of [1, 2.45, 3.9]) add(castle, box(1.8, 0.14, 0.1), '#4a2412', k * 1, y, 16.57); const w = new T.Mesh(GLASS, glassMat); w.scale.setScalar(2.6); w.position.set(k * 5.2, 4.2, 16.95); w.rotation.y = Math.PI; castle.add(w); }
      for (const z of [-20, 1, 10]) { // 샹들리에
        const g = group(castle, 0, 8.6, z); add(g, tube(0.04, 0.04, 4, 6), gold, 0, 2, 0); still(add(g, new T.TorusGeometry(1.3, 0.09, 10, 40), gold)).rotation.x = Math.PI / 2;
        for (let i = 0; i < 8; i++) { const a = i * 0.785; still(add(g, ball(0.13, 12), glow, Math.cos(a) * 1.3, 0.24, Math.sin(a) * 1.3)); } halo(g, 0.2, 5);
      }

      /* 갑옷을 입은 검사 */
      const steel = round('#eef3fb', '#69788f'), darkSteel = round('#8895ab', '#3c4660');
      const knight = person('#8d9ab2', '#3c4660', 0.33);
      {
        const { chest, head, arms, legs } = knight;
        add(chest, spin([[0.2, 0], [0.31, 0.06], [0.345, 0.24], [0.3, 0.4], [0.16, 0.5], [0, 0.5]], 30), steel, 0, 0.1, 0, 0.018).scale.z = 0.94;
        add(chest, box(0.6, 0.09, 0.58), '#7a2f22', 0, 0.12, 0, 0.012); add(chest, box(0.17, 0.15, 0.06), gold, 0, 0.12, 0.31, 0.01); const badge = add(chest, new T.OctahedronGeometry(0.085, 0), '#ff3d4a', 0, 0.4, 0.31, 0.01); badge.scale.z = 0.5;
        const helm = group(head, 0, 0.29, 0); add(helm, ball(0.405, 34), steel, 0, 0, 0, 0.022); add(helm, new T.TorusGeometry(0.405, 0.035, 10, 40), gold, 0, -0.1, 0, 0.008).rotation.x = Math.PI / 2;
        const slit = add(helm, box(0.46, 0.13, 0.16), '#120c1c', 0, 0.03, 0.335); slit.castShadow = false; add(helm, box(0.06, 0.4, 0.06), gold, 0, -0.08, 0.405, 0.01); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) add(helm, box(0.03, 0.12, 0.02), '#2b3246', k * (0.11 + i * 0.07), -0.22, 0.345 - i * 0.03);
        knight.eyes = [-1, 1].map((k) => { const e = still(add(helm, ball(0.042, 14), bright('#ff4326'), k * 0.12, 0.035, 0.42)); e.scale.set(1.35, 0.75, 0.4); return e; });
        for (const k of [-1, 1]) { const wingHorn = add(helm, new T.ConeGeometry(0.075, 0.34, 14), gold, k * 0.42, 0.2, 0, 0.012); wingHorn.rotation.z = -k * 0.7; }
        knight.plume = Array.from({ length: 7 }, (_, i) => add(helm, ball(0.115 - i * 0.007, 14), i % 2 ? '#e0243a' : '#ff4a5c', 0, 0.45, -0.05 - i * 0.09, 0.012));
        arms.forEach((a, i) => { add(a, ball(0.17, 20), steel, 0, 0.03, 0, 0.016).scale.y = 0.82; add(a, tube(0.095, 0.105, 0.16, 16), darkSteel, 0, -0.2, 0, 0.012); a.tip.material = darkSteel; a.children[0].material = matte('#4a546e'); });
        legs.forEach((l) => { add(l, tube(0.11, 0.12, 0.2, 16), steel, 0, -0.2, 0, 0.012); l.tip.material = darkSteel; });
        const cloak = new T.PlaneGeometry(0.72, 0.95, 8, 10); cloak.translate(0, -0.475, 0); knight.cloth = add(chest, cloak, matte('#b3202d', { side: T.DoubleSide }), 0, 0.56, -0.27); knight.cloth.receiveShadow = false; knight.rest = cloak.attributes.position.array.slice();
        head.traverse((m) => { m.receiveShadow = false; });
      }
      function wave(t, wind) { // 망토와 투구 깃털이 바람에 날린다. wind 0~1
        const a = knight.cloth.geometry.attributes.position, r0 = knight.rest;
        for (let i = 0; i < a.count; i++) { const x = r0[i * 3], y = r0[i * 3 + 1], q = -y / 0.95; a.setXYZ(i, x * (1 + q * 0.35), y * (1 - wind * 0.35), -q * (0.12 + wind * 0.75) - Math.sin(q * 5 - t * (6 + wind * 9) + x * 3) * 0.09 * q); }
        a.needsUpdate = true; knight.cloth.geometry.computeVertexNormals();
        knight.plume.forEach((m, i) => { m.position.y = 0.45 - i * i * 0.007 + Math.sin(t * 9 - i * 0.7) * 0.012 * i; });
      }

      /* 검사의 황소: 갑옷과 안장을 얹은 검은 황소. 첫 장면의 갈색 황소는 따로 */
      const wild = makeBull('#7a4426', '#43210f'), steed = makeBull('#2a2230', '#120d18');
      add(steed.body, tube(0.6, 0.6, 0.62, 28, 1), '#b3202d', 0, 0.02, -0.12, 0.012).rotation.x = Math.PI / 2; for (const z of [-0.43, 0.19]) add(steed.body, new T.TorusGeometry(0.6, 0.035, 10, 36), gold, 0, 0.02, z);
      const seat = add(steed.body, pill(0.24, 0.24), '#6b3a1e', 0, 0.56, -0.12, 0.014); seat.rotation.x = Math.PI / 2; seat.scale.z = 0.5;
      const plate = add(steed.head, ball(0.4, 24), steel, 0, 0.07, -0.03, 0.014); plate.scale.set(1, 0.95, 0.96); add(steed.head, new T.ConeGeometry(0.07, 0.4, 14), gold, 0, 0.5, 0.18, 0.012).rotation.x = 0.5;
      const fury = [-1, 1].map((k) => { const e = still(add(steed.head, ball(0.075, 14), bright('#ff3b1f'), k * 0.17, 0.12, 0.375)); e.scale.z = 0.5; return e; });
      const glare = group(scene), glares = [-1, 1].map((k) => { const m = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: '#ff5a3a', blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); m.side = k; glare.add(m); return m; });

      /* 검 */
      const BLADE = 1.3, sword = group(scene); // 손잡이가 원점, 칼날은 +y
      add(sword, tube(0.036, 0.036, 0.3, 12), '#5a2430', 0, -0.03, 0, 0.012); add(sword, ball(0.068, 16), gold, 0, -0.21, 0, 0.012); add(sword, box(0.44, 0.075, 0.09), gold, 0, 0.14, 0, 0.014); for (const k of [-1, 1]) add(sword, ball(0.058, 14), gold, k * 0.23, 0.14, 0, 0.012); add(sword, new T.OctahedronGeometry(0.06, 0), '#ff3d4a', 0, 0.14, 0.05, 0.008);
      const edge = new T.CylinderGeometry(0.078, 0.1, BLADE - 0.34, 4, 1), point = new T.ConeGeometry(0.078, 0.2, 4, 1); edge.scale(1, 1, 0.34); point.scale(1, 1, 0.34);
      const shine = matte('#f4f8ff', { emissive: '#7f93bd' }); add(sword, edge, shine, 0, 0.16 + (BLADE - 0.34) / 2, 0, 0.012); add(sword, point, shine, 0, BLADE - 0.08, 0, 0.012); add(sword, box(0.025, BLADE - 0.5, 0.075), '#a9bbdc', 0, 0.62, 0);
      rod.scale.setScalar(0.8); const ROD_LONG = ROD * 0.8;

      /* 검과 낚싯대가 지나간 자국 */
      const SEG = 16, makeTrail = (color) => {
        const geo = new T.BufferGeometry(), idx = []; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(SEG * 6), 3)); const a = new Float32Array(SEG * 2); for (let i = 0; i < SEG; i++) a[i * 2] = a[i * 2 + 1] = 1 - i / (SEG - 1); geo.setAttribute('fade', new T.BufferAttribute(a, 1));
        const side = new Float32Array(SEG * 2); for (let i = 0; i < SEG; i++) side[i * 2 + 1] = 1; geo.setAttribute('side', new T.BufferAttribute(side, 1));
        for (let i = 0; i < SEG - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx);
        const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(color) }, k: { value: 1 } },
          vertexShader: 'attribute float fade, side; varying float f, s; void main(){ f = fade; s = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: 'uniform vec3 c; uniform float k; varying float f, s; void main(){ gl_FragColor = vec4(mix(c, vec3(1.), s * f), f * f * (.15 + .85 * s * s) * k); }' }));
        m.frustumCulled = false; scene.add(m); return m;
      };
      const swordTrail = makeTrail('#6fb8ff'), rodTrail = makeTrail('#ffb52e');
      const drawTrail = (m, at, t, from, low, high, span, k = 1) => {
        m.visible = k > 0; if (!m.visible) return; m.material.uniforms.k.value = k;
        const pos = m.geometry.attributes.position; for (let i = 0; i < SEG; i++) { const w = at(Math.max(from, t - span * i / (SEG - 1))); pos.setXYZ(i * 2, w.p.x + w.d.x * low, w.p.y + w.d.y * low, w.p.z + w.d.z * low); pos.setXYZ(i * 2 + 1, w.p.x + w.d.x * high, w.p.y + w.d.y * high, w.p.z + w.d.z * high); } pos.needsUpdate = true;
      };

      /* 부딪칠 때: 불꽃, 번쩍임, 퍼지는 고리, 집중선 */
      const SPARKS = 56, sparks = new T.InstancedMesh(box(1, 1, 1), bright('#ffffff'), SPARKS); sparks.frustumCulled = false; scene.add(sparks);
      const shot = Array.from({ length: SPARKS }, (_, i) => { const a = rnd() * 6.283, b = Math.acos(rnd() * 1.7 - 0.8), v = 2.2 + rnd() * 5.5; sparks.setColorAt(i, tint.set(['#fff6c0', '#ffd23b', '#ff9a2e', '#ffffff'][i % 4])); return [new T.Vector3(Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v), 0.25 + rnd() * 0.3]; });
      const starTex = paint(256, 256, (g) => { g.translate(128, 128); const f = g.createRadialGradient(0, 0, 0, 0, 0, 60); f.addColorStop(0, '#ffffff'); f.addColorStop(0.35, 'rgba(255,240,170,.9)'); f.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = f; g.fillRect(-128, -128, 256, 256); g.fillStyle = '#fffbe0'; for (let i = 0; i < 12; i++) { const q = i % 2 ? 62 : i % 4 ? 96 : 126; g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -q); g.lineTo(7, 0); g.fill(); } });
      const burst = new T.Sprite(new T.SpriteMaterial({ map: starTex, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); scene.add(burst);
      const hoop = new T.Mesh(new T.RingGeometry(0.86, 1, 48), bright('#fff1b8', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); scene.add(hoop);
      const rushTex = paint(512, 512, (g) => { g.translate(256, 256); g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, q = 175 + rnd() * 70, w = 0.006 + rnd() * 0.018; g.globalAlpha = 0.35 + rnd() * 0.6; g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a - w) * 380, Math.sin(a - w) * 380); g.lineTo(Math.cos(a + w) * 380, Math.sin(a + w) * 380); g.fill(); } });
      const rush = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: rushTex, transparent: true, depthTest: false, depthWrite: false, fog: false })); rush.renderOrder = 9; rush.position.z = -1; camera.add(rush); scene.add(camera);

      /* 꿀 방울, 꿀 웅덩이, 비석, 벌, 어질어질 별 */
      const GOO = 46, gooMat = matte('#ffc21e', { emissive: '#8a5200' }), goo = new T.InstancedMesh(ball(1, 14), gooMat, GOO); goo.frustumCulled = false; goo.castShadow = true; scene.add(goo);
      const blobs = Array.from({ length: GOO }, (_, i) => { const a = rnd() * 6.283, v = 0.6 + rnd() * 2; return [Math.cos(a) * v, 2 + rnd() * 3, Math.sin(a) * v * 0.75, 0.035 + rnd() * 0.06]; });
      const puddle = floor(1, 1, 0.03, 12, gooMat); puddle.geometry.dispose(); puddle.geometry = new T.CircleGeometry(1, 40);
      const grave = group(castle, 0.42, 0, 13.35); add(grave, box(1.9, 0.2, 0.75), '#6d7488', 0, 0.1, 0, 0.02); add(grave, box(1.45, 1.25, 0.32), '#a4acc0', 0, 0.8, 0, 0.024); const cap = add(grave, new T.CylinderGeometry(0.725, 0.725, 0.32, 36, 1, false, Math.PI / 2, Math.PI), '#a4acc0', 0, 1.42, 0, 0.024); cap.rotation.x = Math.PI / 2; grave.scale.setScalar(1.3);
      label(grave, paint(280, 340, (g) => { words(g, 'RIP', 140, 82, 120, '#3b4256'); g.strokeStyle = '#6d7488'; g.lineWidth = 7; g.beginPath(); g.moveTo(70, 152); g.lineTo(210, 152); g.stroke(); words(g, '꿀단지', 140, 192, 54, '#3b4256'); }), 1.35, 1.64, 0, 1.12, -0.172);
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const f = group(grave, k * (0.75 + i * 0.16), 0.2, -0.3 - (i % 2) * 0.14); add(f, tube(0.014, 0.014, 0.22, 6), '#3c8a24', 0, 0.1, 0); for (let j = 0; j < 5; j++) add(f, ball(0.05, 8), k < 0 ? '#ffffff' : '#ff9fd8', Math.cos(j * 1.257) * 0.065, 0.24, Math.sin(j * 1.257) * 0.065); add(f, ball(0.04, 8), '#ffd23b', 0, 0.27, 0); }
      const crosses = [-1, 1].map((k) => { const g = group(honey.head, k * 0.15, 0.4, 0.5); for (const q of [-1, 1]) still(add(g, pill(0.022, 0.13), '#17121f')).rotation.z = q * 0.785; return g; });
      const bees = Array.from({ length: 14 }, (_, i) => { const g = group(scene), b = add(g, ball(0.1, 16), '#ffcf26', 0, 0, 0, 0.012); b.scale.z = 1.35; for (const z of [-0.055, 0.04]) add(g, new T.TorusGeometry(0.092, 0.018, 8, 20), '#241a18', 0, 0, z); for (const k of [-1, 1]) add(g, ball(0.02, 8), '#17121f', k * 0.045, 0.03, 0.115); const wingsB = [-1, 1].map((k) => { const w = still(add(g, ball(0.085, 10), matte('#ffffff', { transparent: true, opacity: 0.75 }), k * 0.08, 0.1, -0.01)); w.scale.set(1.1, 0.2, 0.7); return w; }); g.wingsB = wingsB; g.k = i; return g; });
      const dizzy = Array.from({ length: 4 }, () => still(add(scene, new T.OctahedronGeometry(0.1, 0), bright('#ffe14a'))));

      /* 싸움의 좌표: s = 검사에서 농부 쪽, y = 위, n = 카메라 쪽. 싸우는 동안 둘이 빙 돌아서 끝에는 농부가 정문 쪽에 선다 */
      const CENTER = 3, angle = (t) => Math.PI / 2 * ease(seg(t, 13.4, 16.6));
      const world = (t, s, y, n, out = new T.Vector3()) => { const a = angle(t), c = Math.cos(a), q = Math.sin(a); return out.set(CASTLE + s * c - n * q, y, CENTER + s * q + n * c); };
      const aim3 = (t, s, y, n, out = new T.Vector3()) => { const a = angle(t), c = Math.cos(a), q = Math.sin(a); return out.set(s * c - n * q, y, s * q + n * c).normalize(); };
      const track = (keys, t) => { // [시각, 값...]을 부드럽게 잇는다
        let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
        const A = keys[i], B = keys[i + 1], k = ease(seg(t, A[0], B[0])); return A.slice(1).map((x, j) => lerp(x, B[j + 1], k));
      };
      // 부딪치는 순간에는 두 무기가 반드시 한 점(P)을 지난다: 손 = P - 방향 × 거리
      const through = (P, d, far) => { const q = Math.hypot(...d); return [...P.map((x, i) => x - d[i] / q * far), ...d.map((x) => x / q)]; };
      const START = 13.5, REP = 0.75, swordKeys = [], rodKeys = [], clashes = [];
      const clash = (t, P, sd, sf, rd, rf, power) => { swordKeys.push([t, ...through(P, sd, sf)]); rodKeys.push([t, ...through(P, rd, rf)]); clashes.push([t, P, power]); };
      const READY = [-0.72, 0.9, 0.22, 0.5, 0.85, 0.1], GUARD = [0.64, 0.74, 0.12, -0.36, 0.93, 0.05];
      swordKeys.push([12.3, ...READY], [12.7, -1.35, 0.98, 0.25, 1, 0.04, -0.08]); rodKeys.push([12.3, ...GUARD], [12.8, 0.72, 0.62, 0.3, -0.5, 0.6, -0.5]);
      clash(12.95, [0.42, 1, 0.02], [1, 0.02, 0.12], 1.0, [-0.26, 0.93, 0.2], 0.42, 1.5);
      for (const [t, q] of [[13.12, 0.02], [13.28, -0.02], [13.42, 0.02]]) { swordKeys.push([t, ...through([0.4 + q, 1 + q, 0.02], [1, 0.04 + q, 0.12], 1.0)]); rodKeys.push([t, ...through([0.4 + q, 1 + q, 0.02], [-0.26, 0.93, 0.2], 0.42)]); }
      for (let i = 0; i < 4; i++) {
        const at = START + i * REP, m = i % 2 ? -1 : 1, U = (u, a) => [at + u * REP, ...a]; // m: 한 번은 앞에서, 한 번은 뒤에서 벤다
        swordKeys.push(U(0.03, READY)); rodKeys.push(U(0.05, GUARD));
        clash(at + 0.2 * REP, [0.4, 1.02, 0.02], [1, 0.02, 0.12 * m], 1.0, [-0.26, 0.93, 0.22 * m], 0.42, 1);
        swordKeys.push(U(0.36, [-0.74, 1.25, 0.42 * m, -0.05, 0.55, 0.85 * m]), U(0.5, [-0.42, 1.42, 0.06, 1, 0.08, 0.1 * m]), U(0.62, [-0.62, 1.25, -0.36 * m, 0.25, 0.12, -0.95 * m]));
        rodKeys.push(U(0.36, [0.72, 0.55, 0.16, -0.62, 0.25, 0.55 * m]), U(0.52, [0.8, 0.46, 0.16, -0.3, 0.2, 0.75 * m]), U(0.68, [0.82, 1.12, 0.24 * m, 0.42, 0.88, 0.3 * m]));
        clash(at + 0.86 * REP, [-0.24, 1.36, 0.02], [0.24, 0.9, -0.36 * m], 0.62, [-0.92, 0.3, 0.12 * m], 0.95, 1);
      }
      // 힘겨루기 → 밀어내기 → 검을 던질 준비
      clash(16.66, [0.02, 1.12, 0.02], [0.55, 0.8, 0.2], 0.62, [-0.6, 0.78, -0.2], 0.72, 1.4); for (const [t, q] of [[16.8, 0.03], [16.94, -0.03]]) { swordKeys.push([t, ...through([0.02 + q, 1.12, 0.02], [0.55, 0.8, 0.2], 0.62)]); rodKeys.push([t, ...through([0.02 + q, 1.12, 0.02], [-0.6, 0.78, -0.2], 0.72)]); }
      const BACK = -2.5; swordKeys.push([17.2, BACK + 0.3, 0.75, -0.3, 0.55, -0.3, -0.7], [17.55, BACK - 0.35, 1.45, -0.34, -0.75, 0.65, -0.1], [17.8, BACK + 0.45, 1.4, -0.25, 1, 0.1, 0]);
      rodKeys.push([17.2, 0.5, 1.0, 0.1, -0.85, 0.5, 0.1], [17.6, ...GUARD], [17.85, 0.86, 0.5, 0.2, -0.2, 0.3, 0.8], [18.6, 0.86, 0.5, 0.2, -0.2, 0.3, 0.8]);
      const knightKeys = [[12.3, -1.05], [12.75, -1.1], [12.95, -0.82], [13.45, -0.8]], farmerKeys = [[12.3, 1.05], [12.9, 1], [12.98, 1.06], [13.45, 1.02]], duck = [[12, 0]];
      for (let i = 0; i < 4; i++) { const at = START + i * REP; knightKeys.push([at + 0.02, -0.98], [at + 0.15, -0.82], [at + 0.27, -0.98], [at + 0.38, -0.86], [at + 0.56, -0.95], [at + 0.645, -1.06]); farmerKeys.push([at + 0.02, 1], [at + 0.15, 1.05], [at + 0.38, 1.06], [at + 0.645, 0.86]); duck.push([at + 0.2, 0], [at + 0.32, 1], [at + 0.42, 1], [at + 0.54, 0]); }
      knightKeys.push([16.66, -0.72], [16.94, -0.72], [17.25, BACK], [17.6, BACK - 0.1], [17.8, BACK + 0.15], [18.5, BACK]); farmerKeys.push([16.66, 0.72], [16.94, 0.66], [17.2, 0.72], [17.6, 1], [18.6, 1]); duck.push([17.78, 0], [17.98, 1.15], [18.5, 1.15], [18.9, 0]);

      const POT = [0.3, 12], HIT = 19.2, THROW = 17.8, pot = (w, dir) => { honey.chest.updateWorldMatrix(true, false); return dir ? w.transformDirection(honey.chest.matrixWorld) : honey.chest.localToWorld(w); };
      const STUCK = new T.Vector3(-0.34, 0.36, 1.3), STUCK_D = new T.Vector3(0.05, -0.05, -1).normalize(); // 꿀단지에 꽂힌 자리(꿀단지 기준)
      const release = {}, land = { p: new T.Vector3(CASTLE + POT[0] + 0.34, 0.66, POT[1] - 1.3), d: new T.Vector3(-0.05, -0.05, 1).normalize() };
      const swordAt = (t) => {
        if (t < THROW) { const q = track(swordKeys, t); return { p: world(t, q[0], q[1], q[2]), d: aim3(t, q[3], q[4], q[5]) }; }
        if (!release.p) Object.assign(release, swordAt(THROW - 1e-6));
        const u = seg(t, THROW, HIT), k = u < 0.17 ? u * 0.75 : lerp(0.1275, 1, (u - 0.17) / 0.83), a = (1 - k) * Math.PI * 12, d = new T.Vector3(land.d.x * k, Math.sin(a) + land.d.y * k, Math.cos(a)).normalize();
        const mid = release.p.clone().addScaledVector(release.d, 0.55).lerp(land.p.clone().addScaledVector(land.d, 0.55), k); mid.y += Math.sin(k * Math.PI) * 0.42;
        return { p: mid.addScaledVector(d, -0.55), d };
      };
      const rodAt = (t) => { const q = track(rodKeys, t); return { p: world(t, q[0], q[1], q[2]), d: aim3(t, q[3], q[4], q[5]) }; };

      /* 팔을 무기까지 뻗는다. 닿지 않으면 만화처럼 늘어난다 */
      const w1 = new T.Vector3(), w2 = new T.Vector3();
      function reach(f, i, target) {
        const a = f.arms[i]; f.chest.updateWorldMatrix(true, false); w1.copy(target); f.chest.worldToLocal(w1).sub(a.position);
        const k = Math.min(1.95, Math.max(0.75, w1.length() / a.len)); a.quaternion.setFromUnitVectors(DOWN, w1.normalize()); a.scale.set(1, k, 1); a.tip.scale.y = 1 / k;
      }
      const setWeapon = (m, p, d) => { m.visible = true; m.position.copy(p); m.quaternion.setFromUnitVectors(UP, w2.copy(d).normalize()); };
      const inHand = (m, f, i, d, slide = 0) => { const a = f.arms[i]; a.updateWorldMatrix(true, false); a.localToWorld(w1.set(0, -a.len, 0)); setWeapon(m, w1, d); m.position.addScaledVector(w2, -slide); };
      const calm = (f) => { f.arms.forEach((a) => { a.scale.set(1, 1, 1); a.tip.scale.y = 1; }); f.root.rotation.set(0, 0, 0); f.hip.rotation.set(0, 0, 0); f.hip.scale.setScalar(1); };
      const ride = (t, sway) => { // 황소 등에 앉는다
        if (knight.root.parent !== steed.body) steed.body.add(knight.root);
        calm(knight); knight.root.visible = true; knight.root.position.set(0, 0.3, -0.12); knight.hip.position.y = 0.42; knight.chest.rotation.set(0.12 + Math.sin(t * 17) * 0.05 * sway, 0, 0); knight.chest.scale.setScalar(1);
        knight.legs.forEach((l, i) => { l.rotation.set(-0.35, 0, (i ? 1 : -1) * 1.05); }); knight.arms[0].rotation.set(-1.05, 0, 0.25); knight.head.rotation.set(0, 0, 0);
      };
      const walkOn = () => { if (knight.root.parent !== scene) scene.add(knight.root); };

      const FLIP = [1.42, 2.02], bullZ = (t) => (t < 2.5 ? lerp(-3.5, 15, seg(t, 0.2, 2.5) ** 1.25) : 15 - Math.sin(seg(t, 2.5, 2.95) * Math.PI) * 0.5);
      const chaseZ = (t) => lerp(-15.2, CENTER, seg(t, 9, 11.7)), climbZ = (t) => lerp(5, -16.2, ease(seg(t, 3, 6.1)) * 0.35 + seg(t, 3, 6.1) * 0.65);

      // 장면마다 카메라: [끝나는 시각, (t, k) => [위치, 보는 곳, 흔들림]]
      const V = (x, y, z) => [CASTLE + x, y, z], F = (t, s, y, n) => world(t, s, y, n).toArray();
      const SHOTS = [
        [2.1, (t, k) => [V(lerp(1.5, 1, k), lerp(2, 1.3, k), lerp(13.4, 12.4, k)), V(lerp(0, -0.9, k), 1.05, lerp(2, 6, k)), 0.02 + 0.03 * k]],
        [3, (t, k) => [V(-1, 2.1, lerp(2.2, 2.8, k)), V(-1.15, 1.05, 13), Math.max(0, 1 - Math.abs(t - 2.55) * 5) * 0.16]],
        [6.1, (t) => { const z = climbZ(t); return [V(1.15, ground(z + 3.4) + 2.1 + 0.6 * seg(t, 5.2, 6.1), z + 4.3), V(0, ground(z - 1) + 1.15, z - 1), 0.012]; }],
        [7.5, (t, k) => [V(lerp(1.05, 0.8, k), TOP + 1.75, lerp(-12.7, -13.4, k)), V(-0.1, TOP + 1.55, -25), 0.004 + 0.03 * seg(t, 6.7, 7.4)]],
        [8.6, (t, k) => [V(lerp(-1.5, -1.05, ease(k)), TOP + lerp(0.5, 0.75, k), lerp(-18.2, -18.7, k)), V(0, TOP + lerp(1.75, 2.15, k), -22), 0.01]],
        [9.05, (t, k) => [V(0.25, TOP + 1.15, lerp(-18.6, -18.2, k)), V(0, TOP + 1.1, -16.2), 0.02]],
        [10.75, (t) => { const z = chaseZ(t); return [V(0.75, ground(z + 3.3) + 1.75, z + 4), V(-0.1, ground(z - 1.5) + 1.45, z - 1.5), 0.04]; }],
        [12.35, (t, k) => [V(lerp(-0.4, 0, ease(k)), lerp(0.6, 1.15, k), lerp(8.4, 8, ease(k))), V(lerp(0, 0, k), lerp(1.7, 1.15, ease(seg(t, 11.7, 12.3))), lerp(0, CENTER, k)), 0.03 + Math.max(0, 1 - Math.abs(t - 12.33) * 8) * 0.1]],
        [START, (t, k) => { const q = ease(seg(t, 12.6, 13)); return [F(t, lerp(-0.35, 0.3, k), lerp(1.3, 1.12, q), lerp(5, 3.7, q) - k * 0.2), F(t, lerp(0, 0.12, q), 1.05, 0), 0.012]; }],
        [START + REP, (t, k) => [F(t, lerp(-0.5, 0.4, k), 1.25, lerp(4.9, 4.2, k)), F(t, 0, 1.05, 0), 0.012]],
        [START + REP * 2, (t, k) => [F(t, lerp(2.5, 2.7, k), lerp(1.75, 1.5, k), lerp(1.6, 2.1, k)), F(t, -0.25, 1.05, 0), 0.012]],
        [START + REP * 3, (t, k) => [F(t, lerp(-1.7, -0.6, k), lerp(0.4, 0.6, k), lerp(3.9, 3.7, k)), F(t, 0, 1.15, 0), 0.012]],
        [START + REP * 4, (t, k) => [F(t, lerp(0.7, -0.4, k), lerp(2.6, 1.5, k), lerp(4.3, 3.9, k)), F(t, 0, 1, 0), 0.012]],
        [16.97, (t, k) => [F(t, 0.1, 1.15, lerp(3.3, 2.9, k)), F(t, 0, 1.1, 0), 0.02]],
        [18.05, (t, k) => [F(t, lerp(3.4, 3.1, k), lerp(1.5, 1.15, k), lerp(-1.75, -1.55, k)), F(t, -1.2, 1.1, 0.12), 0.012]],
        [18.85, (t) => { const m = swordAt(t), z = m.p.z + m.d.z * 0.55; return [V(-0.8, 1.72, z - 2.9), V(-0.12, 0.95, z + 3), 0.015]; }],
        [19.9, (t, k) => [V(lerp(-1.7, -1.5, k), 0.95, lerp(9.1, 9.3, k)), V(0.25, 0.62, 11.75), Math.max(0, 1 - Math.abs(t - HIT - 0.03) * 5) * 0.13]],
        [21.5, (t, k) => [V(lerp(-0.7, -0.2, ease(k)), lerp(1.5, 1.8, k), lerp(8.2, 7.6, k)), V(0.3, lerp(0.65, 1, ease(k)), 12.6), Math.max(0, 1 - Math.abs(t - 20.95) * 6) * 0.07]],
        [99, (t) => { const k = ease(seg(t, 21.5, 23.6)); return [V(-0.1, lerp(1.8, 2.3, k), lerp(7.6, 6.4, k)), V(0.25, lerp(1, 1.9, k), 12.6), 0.004]; }],
      ];

      const o3 = new T.Object3D(), hide = [wild.root, steed.root, knight.root, rod, sword, swordTrail, rodTrail, glare, puddle, grave, ...bees, ...dizzy, bobber, string, goo, sparks, burst, hoop, honey.root];
      function poseDuel(t) {
        time.value = t; mood(1); rising.forEach(([g]) => { g.visible = false; }); shafts.forEach((m) => { m.visible = false; });
        hide.forEach((m) => { m.visible = false; }); drops.forEach((m) => { m.visible = false; }); dust.forEach((m) => { m.visible = false; });
        calm(farmer); farmer.arms.forEach((a) => a.rotation.set(0, 0, 0)); const scared = (f, k) => { f.eyes.forEach((e) => { e.scale.setScalar(1 + 0.45 * k); e.scale.z = 0.5; }); };
        rod.visible = true;

        // 1. 돌진하는 황소를 옆으로 공중제비를 돌아 피한다
        if (t < 3) {
          const k = seg(t, ...FLIP), up = Math.sin(k * Math.PI), x = lerp(0, -2.3, k), z = bullZ(t), dazed = seg(t, 2.5, 2.6);
          act(farmer, CASTLE + x, 0, 8, t < 2 ? Math.PI : mixTurn(Math.PI, 0.3, ease(seg(t, 2.1, 2.4))), t, { talk: t < 1.3 ? 1 : 0, hop: t < 1.2 ? seg(t, 0.3, 0.5) : 0, up: t < 1.3 ? 0.6 * seg(t, 0.4, 0.6) : 0 }); if (t < 1.4) scared(farmer, 1);
          farmer.hip.position.y += up * 1.35; farmer.hip.rotation.z = k * Math.PI * 2; if (k > 0 && k < 1) farmer.legs.forEach((l) => { l.rotation.x = -1.1 * up; });
          inHand(rod, farmer, 1, w2.set(0.25, 1, 0.45), 0.25);
          gallop(wild, CASTLE, z, 0, t, 1 - dazed); wild.head.rotation.x += 0.25 * (1 - dazed); if (dazed) { wild.body.rotation.set(0.06, 0, Math.sin(t * 7) * 0.08); wild.head.rotation.z = Math.sin(t * 9) * 0.25; } else wild.head.rotation.z = 0;
          if (dazed) dizzy.forEach((m, i) => { const a = t * 6 + i * 1.57; m.visible = true; m.position.set(CASTLE + Math.cos(a) * 0.6, 2.15, z + 1 + Math.sin(a) * 0.6); m.rotation.y = a; });
          for (let i = 0; i < 12; i++) { const at = 0.4 + i * 0.17; puff(i, CASTLE + (i % 2 ? 0.35 : -0.35), bullZ(at) - 0.6, t - at, 1.7); } for (let i = 12; i < 20; i++) { const a = i * 0.8; puff(i, CASTLE + Math.cos(a) * 1.3, 15.6 + Math.sin(a) * 0.4, t - 2.5 - (i % 3) * 0.03, 2.6); }
        }
        // 2. 계단을 뛰어 올라간다
        if (t >= 3 && t < 9) {
          const z = climbZ(t), run = t < 6.1 ? 1 : 1 - seg(t, 6.1, 6.25), shock = seg(t, 7.1, 7.3) * (t < 8.6 ? 0.35 : 1);
          act(farmer, CASTLE + lerp(-1.4, 0, ease(seg(t, 3, 3.7))), ground(z), z, Math.PI, t, { run, talk: (t > 3.6 && t < 5.2) || t > 8.6 ? 1 : 0, hop: t > 8.6 ? 1 : 0, up: t > 8.6 ? 0.85 : 0, speed: 16 });
          if (t > 6.5) farmer.head.rotation.x = -0.12; if (shock) scared(farmer, shock);
          if (t <= 8.6) farmer.arms[1].rotation.set(-0.9 + Math.sin(t * 16) * 0.15 * run, 0, 0.2); inHand(rod, farmer, 1, t > 8.6 ? w2.set(0.5, 1, 0.1) : w2.set(0.18, 0.75, 1), 0.3);
          for (let i = 0; i < 14; i++) { const at = 3.1 + i * 0.21, q = climbZ(at); puff(i, CASTLE + (i % 2 ? 0.15 : -0.15), q + 0.2, t - at); dust[i].position.y += ground(q); }
        }
        // 3. 어둠 속의 눈, 그리고 황소를 탄 검사
        if (t >= 6 && t < 12.6) {
          const gap = lerp(6.4, 3.5, seg(t, 9.2, 11)), park = ease(seg(t, 11.5, 12.4));
          let x = 0, z = t < 9 ? lerp(-29, -22, ease(seg(t, 6.75, 7.8))) : chaseZ(t) - gap, go = t < 9 ? Math.sin(Math.PI * seg(t, 6.75, 7.8)) ** 0.5 : 1;
          if (t < 6.75 || z < DARK - 2.4) z = -34; // 어둠 뒤에 숨어 있다
          if (t > 11.5) { const from = chaseZ(11.5) - 3.5; x = lerp(0, -4.6, park); z = lerp(from, -2.4, park); go = 1 - park; }
          gallop(steed, CASTLE + x, z, t > 11.5 ? lerp(0, 0.9, park) - Math.sin(park * Math.PI) * 0.7 : 0, t, go); steed.root.position.y = ground(z - 0.1); steed.root.rotation.order = 'YXZ'; steed.root.rotation.x = SLOPE * seg(z, -13.8, -12.6) * (1 - seg(z, -5.6, -4.4)); steed.head.rotation.z = 0;
          if (t < 9) { const paw = seg(t, 7.8, 8) * (1 - go); steed.legs[0].rotation.x = -0.5 * Math.max(0, Math.sin(t * 9)) * paw; steed.head.rotation.x += 0.12 * Math.sin(t * 4.5) * paw; }
          if (t < 11.7) {
            ride(t, go); const lift = back(ease(seg(t, 7.85, 8.2))), cut = t > 9 ? Math.max(0, Math.sin((t - 9.3) * 7)) : 0;
            knight.arms[1].rotation.set(t < 9 ? lerp(-0.5, -2.75, lift) : lerp(-2.5, -0.9, cut), 0, 0.35); steed.root.updateMatrixWorld(true);
            inHand(sword, knight, 1, t < 9 ? w2.set(lerp(0.75, 0.12, lift), lerp(-0.5, 1, lift), lerp(0.3, 0.05, lift)) : w2.set(0.25, lerp(1, 0.05, cut), lerp(0.1, 1, cut)));
            wave(t, 0.15 + 0.85 * go);
          }
          const seen = ease(seg(t, 6.2, 6.5)) * (1 - seg(t, 7.1, 7.5)); // 붉은 눈빛
          glare.visible = seen > 0; glares.forEach((m) => { m.position.set(CASTLE + m.side * 0.2, TOP + 1.55, lerp(DARK - 0.1, -24, seg(t, 6.9, 7.4))); m.scale.setScalar(0.62 * seen * (Math.sin(t * 2.6) > 0.97 ? 0.1 : 1)); });
          if (t > 8.2 && t < 8.6) { burst.visible = true; const k = seg(t, 8.2, 8.6); sword.updateMatrixWorld(true); burst.position.copy(sword.localToWorld(w1.set(0, BLADE, 0))); burst.scale.setScalar(Math.sin(k * Math.PI) * 1.5); burst.material.rotation = k; burst.material.opacity = 1; } // 칼끝이 번쩍
          if (t > 9) for (let i = 0; i < 22; i++) { const age = ((t * 1.7 + i * 0.137) % 1) * 0.6, q = z - 0.5 - age * 4.5; puff(i, CASTLE + x + (i % 2 ? 0.4 : -0.4), q, age, 1.8 * go); dust[i].position.y += ground(q); }
        }
        // 4. 1층까지 쫓긴다
        if (t >= 9 && t < 12.3) {
          const z = chaseZ(t), stop = ease(seg(t, 11.6, 11.8)), x = lerp(0, 1.05, ease(seg(t, 11.1, 11.7)));
          act(farmer, CASTLE + x, ground(z), z, mixTurn(0, -Math.PI / 2, ease(seg(t, 11.7, 12))), t, { run: 1 - stop, up: (1 - ease(seg(t, 11.4, 11.7))) * 0.8, talk: 1, speed: 18 }); scared(farmer, 1 - stop);
          const ready = ease(seg(t, 11.8, 12.2)); if (ready < 1) inHand(rod, farmer, 1, w2.set(lerp(0.4, -0.36, ready), 1, 0.1), 0.3);
          if (ready) { const w = rodAt(12.3); reach(farmer, 1, w1.copy(rod.position).lerp(w.p, ready).clone()); setWeapon(rod, w1.copy(rod.position).lerp(w.p, ready).clone(), w2.set(0.4, 1, 0.1).normalize().lerp(w.d, ready).clone()); }
        }
        // 5. 황소에서 뛰어내려 공중제비로 앞을 막는다
        if (t >= 11.7 && t < 12.3) {
          const k = seg(t, 11.7, 12.25), a = Math.sin(k * Math.PI); walkOn(); calm(knight); act2(knight, -1.05 * k - 0.6 * (1 - k), lerp(1.7, 0, k) + a * 1.9, lerp(-0.7, CENTER, k), mixTurn(0, Math.PI / 2, k), t);
          knight.hip.position.y = 0.42 + a * 0.5; knight.hip.rotation.x = k * Math.PI * 2; knight.legs.forEach((l) => { l.rotation.set(-1.3 * a, 0, 0); }); knight.arms[1].rotation.set(-1.4, 0, 0.3); knight.arms[0].rotation.set(-1.2, 0, -0.5);
          knight.root.updateMatrixWorld(true); inHand(sword, knight, 1, w2.set(0, 1, 0.3).applyQuaternion(knight.hip.getWorldQuaternion(qa))); wave(t, 0.9);
        }
        // 6. 검 대 낚싯대
        if (t >= 12.3 && t < 19.05) {
          walkOn(); const ks = track(knightKeys, t)[0], fs = track(farmerKeys, t)[0], low = track(duck, t)[0], a = angle(t), turn = Math.atan2(Math.cos(a), Math.sin(a)), sw = swordAt(Math.min(t, THROW)), rd = rodAt(t);
          const p1 = world(t, ks, 0, 0), p2 = world(t, fs, 0, 0), speed = (keys) => Math.min(1, Math.abs(track(keys, t + 0.03)[0] - track(keys, t - 0.03)[0]) * 7);
          calm(knight); act2(knight, p1.x - CASTLE, 0, p1.z, turn, t); act(farmer, p2.x, 0, p2.z, turn + Math.PI, t, { talk: (t > 13 && t < 13.5) || t > 16.66 ? 1 : 0 });
          const lunge = seg(ks, -1.05, -0.8), push = seg(t, 16.6, 16.7) * (1 - seg(t, 16.94, 17.1)), slide = seg(t, 16.94, 17.05) * (1 - seg(t, 17.2, 17.4)), stepK = speed(knightKeys), stepF = speed(farmerKeys);
          knight.hip.position.y = 0.4 - 0.06 * lunge; knight.chest.rotation.set(0.12 + 0.26 * lunge + 0.12 * push - 0.35 * slide, 0, 0); knight.legs[0].rotation.x = -0.5 - 0.25 * lunge + Math.sin(t * 24) * 0.3 * stepK; knight.legs[1].rotation.x = 0.55 + 0.2 * lunge - Math.sin(t * 24) * 0.3 * stepK; knight.head.rotation.set(-0.08, 0, 0);
          farmer.hip.position.y = 0.4 - 0.17 * low; farmer.chest.rotation.set(0.1 + 0.62 * low + 0.2 * push, 0, 0.12 * low); farmer.legs[0].rotation.x = -0.5 - 0.6 * low + Math.sin(t * 24) * 0.3 * stepF; farmer.legs[1].rotation.x = 0.5 + 0.5 * low - Math.sin(t * 24) * 0.3 * stepF; farmer.head.rotation.set(-0.3 * low, 0, 0);
          farmer.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * 0.42; }); scared(farmer, low * 0.8 + 0.1); farmer.mouth.scale.set(1.15, 0.3 + 0.5 * Math.max(push, low), 0.4);
          if (t < THROW) { setWeapon(sword, sw.p, sw.d); reach(knight, 1, sw.p); if (t < 17.1) reach(knight, 0, w1.copy(sw.p).addScaledVector(sw.d, -0.16).clone()); else knight.arms[0].rotation.set(-1.3 * seg(t, 17.2, 17.5), 0, -0.5); }
          else { knight.arms[1].rotation.set(lerp(-1.6, -0.6, ease(seg(t, THROW, 18.1))), 0, 0.2); knight.arms[0].rotation.set(0.5, 0, -0.4); }
          setWeapon(rod, rd.p, rd.d); reach(farmer, 1, rd.p); reach(farmer, 0, w1.copy(rd.p).addScaledVector(rd.d, 0.26).clone());
          wave(t, 0.25 + 0.5 * Math.max(lunge * 0.5, slide));
          if (t > 11.5) { gallop(steed, CASTLE - 4.6, -2.4, 0.9, t, 0); steed.root.position.y = 0; steed.root.rotation.x = 0; steed.head.rotation.x = 0.1 + Math.sin(t * 3) * 0.08; }
          for (let i = 0; i < 10; i++) { const e = i * 0.63; puff(i, CASTLE - 1.05 + Math.cos(e) * (0.4 + t - 12.25), CENTER + Math.sin(e) * (0.4 + t - 12.25), t - 12.25, 1.3); } // 착지
          if (slide || t < 17.6 && t > 17) for (let i = 0; i < 12; i++) { const at = 16.96 + i * 0.02, q = track(knightKeys, at)[0]; const g = world(t, q + 0.2, 0, i % 2 ? 0.15 : -0.15); puff(i, g.x, g.z, t - at, 1.2); }
          rodTrail.visible = false; if (t > 12.7 && t < 17.1) { drawTrail(rodTrail, rodAt, t, 12.6, 0.7, ROD_LONG * 0.98, 0.1, 0.55); drawTrail(swordTrail, swordAt, t, 12.6, 0.3, BLADE, 0.12, 1); }
        }
        // 7. 던진 검이 돌면서 날아간다
        if (t >= THROW && t < HIT) { const w = swordAt(t); setWeapon(sword, w.p, w.d); drawTrail(swordTrail, swordAt, t, THROW, 0.35, BLADE, 0.1, 1); }
        // 8. 꿀단지
        if (t >= 16.97) {
          const wow = seg(t, 18.86, 18.95), hit = t - HIT, fall = ease(seg(t, 19.95, 20.3)), bump = fall === 1 ? Math.abs(Math.sin(seg(t, 20.3, 20.75) * Math.PI * 2)) * 0.09 * (1 - seg(t, 20.3, 20.75)) : 0;
          honey.root.visible = true; honey.root.position.set(CASTLE + POT[0], 0, POT[1]); honey.root.rotation.y = Math.PI; const wob = hit > 0 && !fall ? Math.sin(hit * 34) * 0.2 * Math.exp(-hit * 5) : 0;
          honey.legs.forEach((l, i) => { l.rotation.set(-1.25 * fall, 0, (i ? 1 : -1) * 0.3 * fall); }); honey.hip.rotation.set(-0.5 * fall - (hit > 0 ? 0.16 * Math.exp(-hit * 4) : 0), 0, hit > 0 ? wob : Math.sin(t * 5) * 0.09 * (1 - wow)); honey.hip.position.y = lerp(0.3 + (hit < 0 ? Math.abs(Math.sin(t * 5)) * 0.05 * (1 - wow) + Math.max(0, Math.sin(wow * Math.PI)) * 0.12 : 0), 0.13, fall) + bump;
          const sq = hit > 0 && hit < 0.5 ? 1 - Math.sin(seg(hit, 0, 0.5) * Math.PI * 3) * 0.16 * (1 - hit * 2) : 1; honey.chest.scale.set(2 - sq, sq, 2 - sq);
          honey.eyes.forEach((e) => { const k = 1 + wow * 0.6; e.scale.set(k, k, 0.6); e.visible = t < 20.05; }); crosses.forEach((g) => { g.visible = t >= 20.05; });
          honey.mouth.scale.set(1 + wow * 0.4, wow ? (t < 19.95 ? 1.1 : 0.35) : 0.4 + Math.abs(Math.sin(t * 9)) * 0.4, 0.4); const [hl, hr] = honey.arms, flail = wow * (1 - fall); calm({ arms: honey.arms, root: { rotation: { set() {} } }, hip: { rotation: { set() {} }, scale: { setScalar() {} } } });
          hl.rotation.set(lerp(Math.sin(t * 5) * 0.5, -2.6 + Math.sin(t * 24) * 0.2 * (hit > 0.3 ? 0.3 : 1), flail), 0, lerp(-0.4, -1.5, fall)); hr.rotation.set(lerp(-Math.sin(t * 5) * 0.5, -2.6 - Math.sin(t * 24) * 0.2 * (hit > 0.3 ? 0.3 : 1), flail), 0, lerp(0.4, 1.5, fall));
          if (hit >= 0) {
            setWeapon(sword, pot(w1.copy(STUCK)).clone(), pot(w2.copy(STUCK_D), true).clone());
            if (hit < 0.6) { sword.rotateX(Math.sin(hit * 70) * 0.05 * (1 - hit / 0.6)); }
            goo.visible = true; blobs.forEach(([x, y, z, q], i) => { const h = 0.75 + y * hit - 4.9 * hit * hit, down = (y + Math.sqrt(y * y + 14.7)) / 9.8, s1 = Math.min(hit, down), flatK = h < 0.02 ? 1 : 0; o3.position.set(CASTLE + POT[0] + x * s1, Math.max(0.02, h), POT[1] - 0.35 + z * s1); o3.rotation.set(0, 0, 0); o3.scale.set(q * (1 + flatK * 0.7), q * (flatK ? 0.25 : 1.2), q * (1 + flatK * 0.7)); o3.updateMatrix(); goo.setMatrixAt(i, o3.matrix); }); goo.instanceMatrix.needsUpdate = true;
            const pool = ease(seg(t, 19.5, 21.6)); puddle.visible = pool > 0; puddle.position.set(POT[0], 0.03, POT[1] + 0.2); puddle.scale.set(0.2 + pool * 1.15, 0.2 + pool * 0.95, 1);
          }
          const rise2 = back(ease(seg(t, 20.75, 21.05))); grave.visible = t > 20.75; grave.position.y = -3.1 * (1 - rise2); for (let i = 0; i < 14; i++) puff(i + 6, CASTLE + POT[0] - 1.1 + (i % 7) * 0.37, 13.6 + (i > 6 ? 0.7 : 0), t - 20.85 - (i % 3) * 0.03, 1.7);
          bees.forEach((g) => { // 꿀에서 벌떼가 솟아올라 화면을 맴돈다
            const age = t - 21.45 - g.k * 0.05; g.visible = age > 0; if (!g.visible) return; const at = (q) => { const r1 = 0.3 + Math.min(1.5, q * 1.3) * (0.7 + (g.k % 3) * 0.25), a1 = g.k * 2.4 + q * (2.6 + (g.k % 4) * 0.3); return [CASTLE + POT[0] + Math.cos(a1) * r1, 0.6 + (1 - Math.exp(-q * 1.8)) * (0.9 + (g.k % 5) * 0.42) + Math.sin(q * 5 + g.k) * 0.12, 11.9 + Math.sin(a1) * r1 * 0.9]; };
            const A = at(age), B = at(age + 0.03); g.position.set(...A); g.rotation.set(0, Math.atan2(B[0] - A[0], B[2] - A[2]), 0); g.scale.setScalar(1.25 * back(ease(seg(age, 0, 0.3)))); g.wingsB.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.2 + Math.sin(t * 70 + g.k) * 0.7); });
          });
        }

        // 부딪친 순간의 불꽃
        const last = t < HIT ? clashes.filter((c) => c[0] <= t).pop() : null, age = last ? t - last[0] : 9;
        if (age < 0.6) {
          flare(world(last[0], ...last[1]), age, last[2], last[0] * 7);
        }
        if (t >= HIT && t < HIT + 0.2) { burst.visible = true; const f = (t - HIT) / 0.2; burst.position.set(land.p.x, 0.72, POT[1] - 0.6); burst.scale.setScalar(1.6 + f); burst.material.opacity = 1 - f; }

        const i = SHOTS.findIndex((q) => t < q[0]), [pos, look, jolt] = SHOTS[i][1](t, seg(t, i ? SHOTS[i - 1][0] : 0, SHOTS[i][0]));
        const hurry = Math.max(t > 0.5 && t < 2 ? 0.45 : 0, t > 9.05 && t < 11.6 ? 0.4 : 0, age < 0.3 ? 0.85 * (1 - age / 0.3) : 0, t > 18.05 && t < 18.85 ? 0.7 : 0);
        lens(pos, look, t, jolt + Math.max(0, 1 - age * 7) * 0.05 * (last?.[2] || 0), hurry);
      }
      // 부딪친 곳(P)의 불꽃, 번쩍임, 퍼지는 고리. pw = 세기
      function flare(P, age, pw, spinBy) {
        if (age < 0 || age >= 0.6) return;
        sparks.visible = true;
        shot.forEach(([v, life], i) => { const k = age / (life * pw); o3.position.copy(P).addScaledVector(v, age * 0.75 * pw * (1 - age * 0.5)); o3.position.y -= age * age * 5; const q = k < 1 && o3.position.y > 0 ? 1 - k : 0; o3.quaternion.setFromUnitVectors(UP, w2.set(v.x, v.y - age * 9, v.z).normalize()); o3.scale.set(0.028 * q, 0.24 * q, 0.028 * q); o3.updateMatrix(); sparks.setMatrixAt(i, o3.matrix); }); sparks.instanceMatrix.needsUpdate = true;
        const f = age / (0.16 * pw); if (f < 1) { burst.visible = true; burst.position.copy(P); burst.scale.setScalar((1.1 + f * 0.7) * pw); burst.material.rotation = spinBy; burst.material.opacity = 1 - f * f; }
        const h = age / 0.3; if (h < 1) { hoop.visible = true; hoop.position.copy(P); hoop.scale.setScalar(0.15 + h * 1.3 * pw); hoop.material.opacity = 0.8 * (1 - h); }
      }
      // 카메라 마무리: 조명, 세로 화면, 집중선
      function lens(pos, look, t, jolt, hurry) {
        shoot(pos, look, t, jolt); sun.target.position.y = pb.y - 1; sun.position.set(pb.x + (pos[0] - look[0]) * 0.5 - 4, pb.y + 11, pb.z + (pos[2] > look[2] ? 6 : -6)); // 카메라 쪽에서 비춘다
        const lift = camera.aspect < 0.8 ? 0.11 : 0; camera.setViewOffset(camera.aspect, 1, 0, -lift, camera.aspect, 1); // 세로 화면은 빈 바닥 대신 위쪽을 더 보여 준다
        if (hoop.visible) hoop.quaternion.copy(camera.quaternion);
        rush.visible = hurry > 0; rush.material.opacity = hurry; const high = 2 * Math.tan(camera.fov * Math.PI / 360); rush.position.y = lift * high; rush.scale.set(high * camera.aspect * 1.42, high * 1.42, 1); rush.rotation.z = Math.floor(t * 18) * 2.1; if (Math.abs(camera.aspect - 1) > 0.2) rush.rotation.z = Math.floor(t * 18) % 2 * Math.PI;
      }
      /* ---------- 왕관 편(검사 편의 다음 이야기) ---------- */
      function makeCrown() {
        const isle3 = kind === 'dark' || kind === 'lab', mob = isle3 ? [] : makeMob(), third = makeBull('#a5673a', '#5e3417'), hash = (n) => { const q = Math.sin(n * 127.1) * 43758.5453; return q - Math.floor(q); }, v = (x, y, z) => new T.Vector3(x, y, z);
        mob.forEach((f) => f.root.scale.setScalar(1.12));

        // 왕관과 2층 받침대
        const crownGold = matte('#ffc62e', { emissive: '#7a4a00', side: T.DoubleSide }), king = group(scene); king.rotation.order = 'YXZ';
        add(king, new T.CylinderGeometry(0.33, 0.315, 0.13, 30, 1, true), crownGold, 0, 0.06, 0); for (const y of [0, 0.125]) add(king, new T.TorusGeometry(0.325, 0.026, 8, 32), crownGold, 0, y, 0, 0.01).rotation.x = Math.PI / 2;
        for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.sin(a) * 0.33, z = Math.cos(a) * 0.33; add(king, new T.ConeGeometry(0.1, 0.24, 12), crownGold, x, 0.24, z, 0.012); add(king, ball(0.045, 12), i % 2 ? '#ff3d5a' : '#4fd0ff', x, 0.38, z, 0.01); add(king, new T.OctahedronGeometry(0.045, 0), i % 2 ? '#4fd0ff' : '#ff3d5a', x * 1.04, 0.065, z * 1.04); }
        const stand = group(castle, 0, TOP, -20.4); add(stand, box(1.1, 0.2, 1.1), gold, 0, 0.1, 0, 0.014); add(stand, tube(0.3, 0.36, 0.8, 24), marble, 0, 0.55, 0); add(stand, box(0.8, 0.14, 0.8), gold, 0, 0.98, 0, 0.014); const pad = add(stand, pill(0.16, 0.34), '#b3202d', 0, 1.1, 0, 0.012); pad.rotation.z = Math.PI / 2; pad.scale.set(1, 1, 1.9); const beams = group(stand); halo(beams, 1.35, 2.3);
        const wear = (f, y = 0.72, tilt = 0) => { f.head.updateWorldMatrix(true, false); king.visible = true; king.position.copy(f.head.localToWorld(w1.set(0, y, -0.02))); f.head.getWorldQuaternion(king.quaternion); king.rotateX(-0.08 + tilt); king.scale.setScalar(1); };

        const apes = Array.from({ length: isle3 ? 0 : 5 }, (_, i) => Lab.gorilla(kit, i)), RING = 2.55, HUB = 3, apeAt = (i) => { const a = -Math.PI / 2 + i * 1.2566; return [Math.cos(a) * RING, HUB + Math.sin(a) * RING]; };
        const rage = (g, t, k) => { // 가슴을 두드리며 포효
          const beat = Math.sin(t * 19); g.root.rotation.set(0, 0, 0); g.body.rotation.set(-0.1 * k, 0, beat * 0.04 * k); g.body.position.y = 0.95 + Math.abs(Math.sin(t * 9.5)) * 0.07 * k; g.head.rotation.set(-0.25 * k, 0, Math.sin(t * 5) * 0.08); g.maw.scale.set(1, 0.6 + 0.75 * k, 0.8);
          g.arms.forEach((a, i) => { const q = i ? -1 : 1; a.rotation.set(lerp(-0.25, -1.5 + 0.3 * (i ? beat : -beat), k), 0, q * lerp(-0.25, 1.15, k)); a.scale.set(1, lerp(1, 0.78, k), 1); }); g.legs.forEach((l) => l.rotation.set(0, 0, 0));
        };

        // 미친 박사와 물약
        const doc = Lab.doctor(kit);
        const flask = group(scene), potion = '#c02bff'; add(flask, spin([[0, 0], [0.19, 0.01], [0.21, 0.07], [0.07, 0.33], [0.07, 0.48], [0.095, 0.5]], 26), matte('#dff4ff', { transparent: true, opacity: 0.45, side: T.DoubleSide })); const brew = still(add(flask, spin([[0, 0.02], [0.175, 0.025], [0.19, 0.07], [0.11, 0.24], [0, 0.24]], 24), bright(potion))); const brewGlow = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: potion, blending: T.AdditiveBlending, depthWrite: false })); brewGlow.position.y = 0.15; brewGlow.scale.setScalar(1.1); flask.add(brewGlow);

        // 흑화한 꿀단지: 재질을 통째로 바꾸고 빨간 눈과 송곳니를 켠다
        const coats = []; honey.root.traverse((m) => { if (m.isMesh && m.material.isMeshLambertMaterial) { const h = m.material.color.getHexString(); coats.push([m, m.material, matte(h === new T.Color('#ffc928').getHexString() ? '#d01cff' : h === new T.Color('#fff3dc').getHexString() ? '#7d2a3a' : '#35124f', { emissive: h === new T.Color('#ffc928').getHexString() ? '#6a0a9a' : '#12031f' })]); } });
        const evil = group(honey.head); for (const k of [-1, 1]) { const e = still(add(evil, ball(0.095, 16), bright('#ff2030'), k * 0.16, 0.42, 0.455)); e.scale.set(1.15, 0.8, 0.45); still(add(evil, ball(0.03, 8), bright('#fff0a0'), k * 0.15, 0.42, 0.5)); const b = add(evil, pill(0.035, 0.18), '#08020f', k * 0.17, 0.545, 0.46); b.rotation.z = Math.PI / 2 + k * 0.55; }
        const grin = still(add(evil, ball(0.15, 18), '#1c0208', 0, 0.24, 0.45)); grin.scale.set(1.35, 0.6, 0.45); for (let i = 0; i < 5; i++) { const f = still(add(evil, new T.ConeGeometry(0.032, 0.085, 8), '#fff6df', (i - 2) * 0.065, 0.285 - Math.abs(i - 2) * 0.008, 0.505)); f.rotation.x = Math.PI; }
        const aura = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: '#c030ff', blending: T.AdditiveBlending, depthWrite: false, transparent: true })); scene.add(aura);
        const darken = (on) => { coats.forEach(([m, a, b]) => { m.material = on ? b : a; }); evil.visible = on; honey.mouth.visible = !on; };
        const fume = Array.from({ length: 26 }, (_, i) => { const m = new T.Mesh(ball(0.2, 10), bright(i % 3 ? '#4a1466' : '#a626e0', { transparent: true, depthWrite: false })); scene.add(m); return m; });
        const smoke = (x, y, z, t, k, size = 1) => fume.forEach((m, i) => { const q = (t * 0.9 + i / 26) % 1, a = i * 2.4 + t; m.visible = k > 0; m.position.set(x + Math.cos(a) * (0.35 + q * 0.5) * size, y + q * 2.3 * size, z + Math.sin(a) * (0.35 + q * 0.5) * size); m.scale.setScalar((0.5 + q * 1.3) * size * k); m.material.opacity = 0.62 * (1 - q) * k; });

        // 검사 투구의 X 눈
        const koEyes = [-1, 1].map((k) => { const g = group(knight.head, k * 0.12, 0.325, 0.44); for (const q of [-1, 1]) still(add(g, pill(0.014, 0.1), bright('#ffe14a'))).rotation.z = q * 0.785; return g; });

        const { list: bolts, eye: eyeAt, zap, clear: noBolts } = kit.bolts(30);
        const shade = new T.Mesh(new T.PlaneGeometry(40, 40), bright('#000000', { transparent: true, depthTest: false, depthWrite: false, fog: false })); shade.renderOrder = 8; shade.position.z = -1.01; camera.add(shade);

        const gooDrip = '#ffc21e', wipe = [...hide, ...mob.map((f) => f.root), third.root, king, stand, ...apes.map((g) => g.root), doc.root, flask, aura, ...fume, ...koEyes, ...bolts, shade];
        const honeyAt = (x, y, z, turn, t, dead) => { // 쓰러진 꿀단지(dead) 또는 서 있는 꿀단지
          honey.root.visible = true; honey.root.position.set(x, y, z); honey.root.rotation.set(0, turn, 0); honey.root.scale.setScalar(1); honey.hip.rotation.set(-0.5 * dead, 0, 0); honey.hip.position.y = lerp(0.3, 0.13, dead); honey.chest.scale.set(1, 1, 1); honey.legs.forEach((l, i) => l.rotation.set(-1.25 * dead, 0, (i ? 1 : -1) * 0.3 * dead)); honey.eyes.forEach((e) => { e.visible = dead < 0.5; e.scale.set(1, 1, 0.6); }); crosses.forEach((g) => { g.visible = dead >= 0.5; });
          calm({ arms: honey.arms, root: { rotation: { set() {} } }, hip: { rotation: { set() {} }, scale: { setScalar() {} } } }); honey.arms.forEach((a, i) => a.rotation.set(0, 0, (i ? 1 : -1) * lerp(0.4, 1.5, dead))); honey.mouth.scale.set(1, 0.4, 0.4);
        };
        const kn = (x, y, z, turn, t, run = 0) => { walkOn(); calm(knight); act2(knight, x - CASTLE, y, z, turn, t); const a = t * 17; knight.hip.position.y += Math.abs(Math.sin(a)) * 0.08 * run; knight.chest.rotation.x = 0.2 * run; knight.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI) * 0.95 * run, 0, 0)); knight.arms[0].rotation.set(Math.sin(a) * 0.8 * run, 0, -0.25); knight.arms[1].rotation.set(-0.4, 0, 0.25); };
        const pool2 = (x, z, k) => { puddle.visible = k > 0; puddle.position.set(x - CASTLE, 0.03, z); puddle.scale.set(k, k * 0.8, 1); };
        const drip = (p, d, t, n = 7) => { splashMat.color.set(gooDrip); for (let i = 0; i < n; i++) { const q = (t * 1.5 + i / n) % 1, m = drops[i]; m.visible = true; m.position.copy(p).addScaledVector(d, 0.4 + (i % 4) * 0.25); m.position.y = Math.max(0.04, m.position.y - q * q * 1.6); m.scale.set(0.8, 1.3, 0.8); } };
        const stars = (x, y, z, t, k = 1) => dizzy.forEach((m, i) => { const a = t * 6 + i * 1.57; m.visible = k > 0; m.position.set(x + Math.cos(a) * 0.5, y, z + Math.sin(a) * 0.5); m.rotation.y = a; });
        const wide = (f, k) => { f.eyes.forEach((e) => { e.scale.setScalar(1 + 0.45 * k); e.scale.z = 0.5; }); }, hitAt = (times, t) => { let a = 9, n = -1; times.forEach((q, i) => { if (q <= t) { a = t - q; n = i; } }); return [a, n]; };

        /* ---------- 암흑 나무 편(왕관 편의 다음 이야기) ---------- */
        function makeDark() {
          const biome = DATA.biomes.find((b) => b.id === 'space'), FAR = -600, ISLE = 9, W = (x, y, z) => v(FAR + x, y, z), at = (x, y, z) => [FAR + x, y, z];
          const space = group(scene, FAR, 0, 0), isle = group(space, 0, ISLE, 0), rockMat = round('#5b4f8c', '#2a1f4d'), nightRock = round('#3d3166', '#170d2e'), lilac = bright('#d05cff'), glare2 = (parent, color, x, y, z, q) => { const m = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color, blending: T.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(q); parent.add(m); return m; };

          // 암흑 조각: 검은 수정 묶음. 원점이 박히는 끝, +y가 바깥
          const shard = group(scene), dark = matte('#1d0c33', { emissive: '#2c0a52', flatShading: true });
          [[0, 0.42, 0, 0.2, 2.5, 0], [0.15, 0.3, 0.03, 0.12, 2.3, -0.4], [-0.14, 0.27, 0.05, 0.11, 2.2, 0.45], [0.02, 0.26, 0.14, 0.1, 2.1, 0.1]].forEach(([x, y, z, q, tall, tilt]) => { const m = add(shard, new T.OctahedronGeometry(q, 0), dark, x, y, z, 0.016); m.scale.y = tall; m.rotation.z = tilt; const c = still(add(shard, new T.OctahedronGeometry(q * 0.42, 0), lilac, x * 1.1, y, z + q * 0.55)); c.scale.y = tall * 1.1; c.rotation.z = tilt; const c2 = c.clone(); c2.position.z = z - q * 0.55; shard.add(c2); });
          const shardGlow = glare2(shard, '#b02cff', 0, 0.42, 0, 1.5), putShard = (p, d, t, size = 1) => { setWeapon(shard, p, d); shard.scale.setScalar(size); shardGlow.scale.setScalar(1.5 + Math.sin(t * 9) * 0.35); };

          // 우주 지형: 게임의 우주 색 땅, 분화구, 별 나무
          const plain = add(space, new T.CircleGeometry(90, 60), biome.ground); plain.rotation.x = -Math.PI / 2;
          for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 5 + i * 1.05, x = Math.cos(a) * r, z = Math.sin(a) * r + 6, q = 0.5 + hash(i) * 1.1; if (Math.abs(x) < 2.6 && z > 4) continue; if (i % 3) { const c = add(space, new T.TorusGeometry(q, q * 0.2, 8, 24), biome.deco, x, 0.02, z); c.rotation.x = -Math.PI / 2; c.scale.z = 0.8; const f = add(space, new T.CircleGeometry(q, 24), '#675a94', x, 0.03, z); f.rotation.x = -Math.PI / 2; } else { add(space, tube(0.14, 0.24, 1.3, 12), biome.trunk, x, 0.6, z, 0.03); add(space, ball(0.85 + q * 0.3, 20), round(biome.leaf, '#6a2fa0'), x, 1.9 + q * 0.3, z, 0.03).scale.y = 1.25; } }
          // 하늘의 행성들
          const planet = group(space, 7.5, 21, -42); add(planet, ball(6.5, 40), round('#ff9a5c', '#7a2a8c')); for (const [q, w, c] of [[9, 0.55, '#ffd98a'], [10.6, 0.3, '#d08cff']]) { const r = add(planet, new T.TorusGeometry(q, w, 4, 70), c); r.scale.z = 0.12; r.rotation.set(Math.PI / 2 - 0.35, 0.3, 0); }
          const moon = group(space, -13, 15, -38); add(moon, ball(2.6, 28), round('#9fe8ff', '#3a4fb0')); for (const [x, y] of [[-0.8, 0.9], [0.9, -0.2], [-0.3, -1.1]]) add(moon, ball(0.5, 14), '#6fb0e0', x, y, 2.2).scale.z = 0.3; const moon2 = group(space, 10, 16, 46); add(moon2, ball(4, 30), round('#8dff9a', '#1f6a7a'));

          // 이상한 섬
          const TREE = [0, -0.9], GRAVE = [0, 2.35]; add(isle, spin([[0, -5.2], [0.5, -4.4], [1.6, -3], [3.2, -1.7], [5.2, -0.7], [6.1, -0.2], [5.9, 0], [0, 0]], 18), round('#4d3f7c', '#150a2c'), 0, 0, 0, 0.05);
          const top = add(isle, new T.CircleGeometry(5.85, 48), '#574884', 0, 0.012, 0); top.rotation.x = -Math.PI / 2;
          for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2.6 + hash(i + 5) * 2.9, f = add(isle, new T.CircleGeometry(0.2 + hash(i) * 0.35, 18), i % 2 ? '#48396f' : '#6b5a9c', Math.cos(a) * r, 0.02 + i * 0.0006, Math.sin(a) * r); f.rotation.x = -Math.PI / 2; }
          const spire = (x, z, h, bend) => { const g = group(isle, x, 0, z); for (let i = 0; i < 6; i++) { const q = i / 6, m = add(g, new T.DodecahedronGeometry(0.5 * (1 - q * 0.75), 0), nightRock, Math.sin(q * 4) * bend, h * q + 0.15, Math.cos(q * 5) * 0.2, 0.025); m.scale.y = 1.5; m.rotation.set(q * 3, q * 7, 0); } };
          spire(-3.9, -2.6, 3.4, 0.7); spire(4, -2.9, 2.7, -0.8); spire(-4.9, 0.6, 1.8, 0.5); spire(4.9, 0.4, 2, 0.4);
          const shrooms = [[-3.1, -0.7, 1], [3.1, -0.9, 1.2], [-3.9, 2, 0.75], [3.9, 2.2, 0.85], [-2.4, -3.2, 1.3]].map(([x, z, q], i) => { const g = group(isle, x, 0, z); g.scale.setScalar(q); add(g, tube(0.09, 0.14, 0.7, 12), '#d8c8ff', 0, 0.35, 0, 0.02); add(g, spin([[0, 0.3], [0.2, 0.27], [0.36, 0.12], [0.4, 0], [0, 0]], 24), i % 2 ? '#26c9a0' : '#e0409a', 0, 0.62, 0, 0.022); const eye = group(g, 0, 0.8, 0.27); add(eye, ball(0.13, 16), '#ffffff', 0, 0, 0, 0.014); still(add(eye, ball(0.065, 12), '#d01c3a', 0, 0, 0.09)); still(add(eye, ball(0.035, 8), '#14060f', 0, 0, 0.125)); return [g, eye]; });
          const floats = [[-2.6, 3.1, -3.2, 0.5], [2.7, 3.9, -3.4, 0.62], [-4.3, 2.6, 1.4, 0.35], [4.4, 3, 1.5, 0.4], [-1.9, 5.6, -4.5, 0.45]].map(([x, y, z, q]) => { const g = group(isle, x, y, z); add(g, new T.ConeGeometry(q, q * 1.8, 7), rockMat, 0, 0, 0, 0.025); add(g, new T.ConeGeometry(q * 0.95, q * 0.5, 7), '#9a7fe0', 0, -q * 1.1, 0, 0.02).rotation.x = Math.PI; return g; }); // 거꾸로 떠 있는 돌
          const steps = Array.from({ length: 6 }, (_, i) => { const g = group(space, (i % 2 ? 1 : -1) * 0.75, (i + 1) * 1.32, 22 - (i + 1) * 2.35); add(g, spin([[0, -0.9], [0.5, -0.45], [0.85, -0.1], [0.8, 0], [0, 0]], 9), rockMat, 0, 0, 0, 0.03); return g; });
          const path = [[0, 0, 22], ...steps.map((g) => g.position.toArray()), [0, ISLE, 5.1]], HOP = 0.31, JUMP = 13.75;
          const climber = (t) => { const q = (t - JUMP) / HOP; if (q <= 0) return [lerp(0.4, 0, seg(t, 13, JUMP)), 0, lerp(26.2, 22, seg(t, 13, JUMP)), 0]; if (q >= 7) return [0, ISLE, lerp(5.1, 3, seg(t, JUMP + HOP * 7, 17)), 0]; const i = Math.floor(q), k = q - i, A = path[i], B = path[i + 1]; return [lerp(A[0], B[0], k), lerp(A[1], B[1], k) + Math.sin(k * Math.PI) * 0.75, lerp(A[2], B[2], k), 1]; };

          // 암흑 나무: 가지마다 따로 자란다
          const woodMat = round('#3a2358', '#0d0618'), horn = (pts, r0, r1, n = 26) => { const c = new T.CatmullRomCurve3(pts.map((q) => v(...q))), g = new T.TubeGeometry(c, n, 1, 9), p = g.attributes.position; for (let i = 0; i <= n; i++) { const m = c.getPointAt(i / n), q = lerp(r0, r1, i / n) * (1 + 0.14 * Math.sin(i * 2.1)); for (let j = 0; j <= 9; j++) { const k = i * 10 + j; p.setXYZ(k, m.x + (p.getX(k) - m.x) * q, m.y + (p.getY(k) - m.y) * q, m.z + (p.getZ(k) - m.z) * q); } } g.computeVertexNormals(); return g; };
          const darkTree = group(isle, TREE[0], 0, TREE[1]), stem = group(darkTree); add(stem, horn([[0, -0.2, 0], [0.18, 0.7, 0.05], [-0.28, 1.6, -0.05], [0.2, 2.6, 0], [-0.05, 3.5, 0]], 0.62, 0.24, 34), woodMat, 0, 0, 0, 0.035);
          const roots = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + 0.3, x = Math.cos(a), z = Math.sin(a), g = group(darkTree); add(g, horn([[x * 0.2, 0.55, z * 0.2], [x * 0.7, 0.2, z * 0.7], [x * 1.2, 0.12, z * 1.2 + 0.1], [x * 1.65, -0.1, z * 1.5]], 0.24, 0.05, 14), woodMat, 0, 0, 0, 0.025); return g; });
          const LEAF = [round('#6b1fa8', '#1d0836'), round('#4a1680', '#12052a'), round('#9a2fe0', '#330f5c')], tufts = [];
          const branches = [[0.95, 2.3, 1.7, 3.5], [-1, 2, -1.8, 3.3], [0.6, 3, 1.1, 4.6], [-0.6, 3, -1, 4.5], [0.05, 3.3, 0.1, 5.2], [0.3, 2.5, 0.5, 3.9], [-0.3, 2.6, -0.4, 3.8]].map(([mx, my, x, y], i) => { const z = i > 4 ? (i === 5 ? 1 : -1) : (i % 3 - 1) * 0.35, sy = 1.9 + i * 0.17, g = group(darkTree, 0, sy, 0); add(g, horn([[0, 0, 0], [mx * 0.7, my - sy, z * 0.4], [x, y - sy, z]], 0.19, 0.06, 14), woodMat, 0, 0, 0, 0.025);
            const tuft = group(g, x, y - sy, z); tufts.push(tuft); for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; add(tuft, new T.IcosahedronGeometry(0.62 - k * 0.07, 1), LEAF[(i + k) % 3], Math.cos(a) * 0.42 * (k ? 1 : 0), 0.12 + (k % 2) * 0.28, Math.sin(a) * 0.42 * (k ? 1 : 0), 0.035); } for (let k = 0; k < 5; k++) { const a = k * 1.26 + i, l = still(add(tuft, new T.OctahedronGeometry(0.085, 0), lilac, Math.cos(a) * 0.72, 0.1 + (k % 3) * 0.24, Math.sin(a) * 0.72)); l.scale.y = 1.7; } return g; });
          // 줄기의 얼굴 같은 구멍과 매달린 빛
          const gash = group(stem); for (const k of [-1, 1]) { const e = still(add(gash, ball(0.1, 14), lilac, k * 0.19 - 0.12, 1.75, 0.42)); e.scale.set(1.3, 0.6, 0.5); e.rotation.z = k * 0.5; } const maw2 = still(add(gash, ball(0.17, 14), bright('#7a14c0'), -0.02, 1.25, 0.46)); maw2.scale.set(1, 1.35, 0.5);
          const treeGlow = glare2(darkTree, '#a020ff', 0, 3.6, -1.4, 9), orbs = [[1.5, 2.7], [-1.6, 2.5], [0.8, 3.1], [-0.7, 3.2]].map(([x, y], i) => { const g = group(darkTree, x, y, 0.55); still(add(g, tube(0.012, 0.012, 0.7, 5), '#1d0836', 0, 0.35, 0)); still(add(g, ball(0.09, 12), bright('#e39cff'))); glare2(g, '#c04cff', 0, 0, 0, 0.8); return g; });
          const grow = (t, s, flash) => { const g = (a, b) => { const k = seg(t, s + a, s + b); return Math.max(0.001, k < 1 ? back(ease(k)) : 1); }; darkTree.visible = t > s; const k = g(0, 1.7); stem.scale.set(0.35 + 0.65 * k, k, 0.35 + 0.65 * k); roots.forEach((m, i) => m.scale.setScalar(g(0.2 + i * 0.06, 1 + i * 0.06))); branches.forEach((m, i) => { m.scale.setScalar(g(0.95 + i * 0.16, 1.75 + i * 0.16)); tufts[i].scale.setScalar(g(1.5 + i * 0.15, 2.3 + i * 0.15) * (1 + Math.sin(t * 2 + i) * 0.03)); m.rotation.z = Math.sin(t * 1.3 + i) * 0.03; }); orbs.forEach((m, i) => { m.scale.setScalar(g(2.4 + i * 0.1, 2.9 + i * 0.1)); m.rotation.z = Math.sin(t * 1.7 + i) * 0.12; }); gash.visible = t > s + 2.2; gash.scale.y = 1; treeGlow.material.opacity = Math.min(1, 0.45 * seg(t, s + 1, s + 2.6) + Math.sin(t * 3) * 0.05 + flash); treeGlow.scale.setScalar(9 + flash * 4); };

          // 흙더미, 구덩이, 무덤에서 나오는 손
          const soil = round('#4a3566', '#1d1030'), heap = (x, z, q) => { const g = group(isle, x, 0, z); add(g, ball(q, 24), soil, 0, 0, 0, 0.022).scale.set(1, 0.42, 0.85); for (let i = 0; i < 9; i++) { const a = i * 0.7, m = add(g, new T.DodecahedronGeometry(q * (0.14 + (i % 3) * 0.04), 0), i % 2 ? '#5d4680' : '#35234f', Math.cos(a) * q * 0.95, 0.05, Math.sin(a) * q * 0.82, 0.012); m.rotation.set(i, i * 2, 0); } return g; };
          const bed = heap(TREE[0], TREE[1], 0.5), mound = heap(...GRAVE, 0.78), pit = add(isle, new T.CircleGeometry(0.68, 36), bright('#07030d'), GRAVE[0], 0.045, GRAVE[1]); pit.rotation.x = -Math.PI / 2; const lip = add(isle, new T.TorusGeometry(0.72, 0.11, 8, 30), soil, GRAVE[0], 0.03, GRAVE[1], 0.014); lip.rotation.x = -Math.PI / 2;
          const clods = Array.from({ length: 16 }, (_, i) => { const m = add(space, new T.DodecahedronGeometry(0.06 + (i % 3) * 0.025, 0), i % 2 ? '#5d4680' : '#35234f', 0, 0, 0, 0.01); m.rotation.set(i, i * 2, i * 3); return m; });
          const spray = (x, z, age, q = 1) => clods.forEach((m, i) => { const a = i * 2.4, h = 0.25 + age * (2.2 + (i % 4) * 0.7) * q - 5 * age * age; m.visible = age > 0 && h > 0; m.position.set(x + Math.cos(a) * age * (0.9 + (i % 3) * 0.5) * q, ISLE + h, z + Math.sin(a) * age * (0.9 + (i % 3) * 0.5) * q); m.rotation.x = age * 9 + i; });
          const claw = group(isle, GRAVE[0], 0, GRAVE[1]), wrist = group(claw, 0, 0.78, 0), fleshy = round('#8a2fc0', '#2c0d4a'); add(claw, pill(0.1, 1), '#25103c', 0, 0.2, 0, 0.022); add(wrist, ball(0.2, 20), fleshy, 0, 0.1, 0, 0.024).scale.z = 0.7;
          const fingers = [-0.16, -0.055, 0.055, 0.16].map((x, i) => { const g = group(wrist, x, 0.22, 0), l = 0.17 + (i === 1 || i === 2 ? 0.05 : 0); g.base = -x * 2.2; add(g, pill(0.05, l), fleshy, 0, l / 2, 0, 0.016); const e = group(g, 0, l + 0.02, 0); add(e, pill(0.043, 0.12), fleshy, 0, 0.07, 0, 0.016); g.tip = e; return g; }), thumb = group(wrist, 0.18, 0.06, 0.03); thumb.rotation.z = -0.95; add(thumb, pill(0.052, 0.17), fleshy, 0, 0.1, 0, 0.016); const clawGlow = glare2(claw, '#b02cff', 0, 0.7, -0.3, 2.6);
          scene.add(grave); grave.rotation.set(0, Math.PI, 0);
          [space, shard].forEach((m) => wipe.push(m)); const inner = [bed, mound, pit, lip, claw, ...clods];

          const puffs = (x, y, z, age, q, n = 14) => { for (let i = 0; i < n; i++) { const a = i * 6.283 / n; puff(i, x + Math.cos(a) * (0.35 + age * 3) * q * 0.6, z + Math.sin(a) * (0.35 + age * 2.4) * q * 0.6, age, q); dust[i].position.y += y; } };
          const shock = (P, age, size) => { if (age < 0 || age > 0.55) return; hoop.visible = true; hoop.position.copy(P); hoop.scale.setScalar(0.3 + age * size); hoop.material.opacity = 0.9 * (1 - age / 0.55); };
          const aimAura = (p, size, k, color = '#c030ff') => { aura.visible = k > 0; aura.material.color.set(color); aura.material.opacity = k; aura.position.copy(p); aura.scale.setScalar(size); };
          // 4탄(연구소)은 이 섬에서 시작한다. 이야기는 lab.js의 film에 있다
          if (kind === 'lab') return Lab.film(Object.assign(kit, { toneMint: new T.Color('#5dffd0') }), {
            ISLE, GRAVE, W, isle, doc, zap, puff, dust, flare, aimAura, smoke, shade, lens, reach, act, shockRing: shock,
            hand(t, { stretch, sway, bend, wave: hello, grab }) {
              claw.visible = true; claw.position.y = stretch; claw.rotation.set(0, Math.sin(t * 5) * 0.1 * sway, Math.sin(t * 9) * 0.04 * sway + Math.sin(t * 11) * 0.3 * hello); wrist.rotation.set(bend, 0, Math.sin(t * 11 - 0.6) * 0.35 * hello); thumb.rotation.x = 0.4 * grab; clawGlow.material.opacity = 0.5 + 0.2 * Math.sin(t * 7);
              fingers.forEach((g, i) => { const c = lerp(0.12 + 0.3 * Math.max(0, Math.sin(t * 8 + i * 1.3)) * sway, 0.8, grab); g.rotation.set(c, 0, g.base); g.tip.rotation.x = c * 1.4; });
            },
            reset(t, pos, out) { // 앞 이야기의 것을 모두 숨기고, 섬이 보이는 장면이면 밤하늘과 나무를 켠다
              time.value = t; eyeAt.set(...pos); noBolts(); mood(1); hemi.intensity *= 0.72; scene.fog.color.set('#4a2a80'); for (const g of [castle, home]) g.visible = false; rising.forEach(([g]) => { g.visible = false; }); for (const list of [shafts, wipe, drops, dust, inner]) list.forEach((m) => { m.visible = false; }); dust.forEach((m) => { m.material.color.set(out ? '#8f78c8' : '#cfd9e0'); });
              [...guests, honey, farmer].forEach((f) => { f.root.visible = false; }); aura.material.depthTest = false; space.visible = out; if (!out) return; mound.visible = grave.visible = true; mound.scale.setScalar(1); grave.scale.setScalar(0.82); grave.position.set(FAR, ISLE, GRAVE[1] - 0.95); grave.rotation.z = 0; grow(t + 40, 19.5, 0);
              planet.rotation.y = t * 0.1; floats.forEach((g, i) => { g.rotation.y = t * 0.4 + i; }); shrooms.forEach(([g, eye], i) => { g.rotation.z = Math.sin(t * 2 + i) * 0.07; eye.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.6; });
            },
          });
          // 흑화한 꿀단지의 표정
          const wicked = (t) => { crosses.forEach((g) => { g.visible = false; }); honey.eyes.forEach((e) => { e.visible = false; }); grin.scale.y = 0.45 + 0.45 * Math.abs(Math.sin(t * 13)); };
          const walker = (f, x, y, z, turn, t, run) => { const a = t * 12; f.root.visible = true; f.root.position.set(x, y, z); f.root.rotation.set(0, turn, 0); f.hip.position.y = 0.42 + Math.abs(Math.sin(a)) * 0.08 * run; f.hip.rotation.x = 0.08 * run; f.chest.rotation.set(0, 0, 0); f.head.rotation.set(0, 0, 0); f.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI) * 0.8 * run, 0, 0)); f.arms.forEach((m, i) => m.rotation.set((i ? 1 : -1) * Math.sin(a) * 0.6 * run, 0, (i ? 1 : -1) * 0.18)); };
          // [들어오는 시각, 시작 x, 서는 자리 x, z]. 앞의 둘이 꿀단지를 같이 들고 온다
          const CROWD = [[24.75, -0.72, -1.55, 2.5], [24.75, 0.72, 1.55, 2.5], [23.05, -0.5, -1.85, 1.3], [23.55, 0.6, 1.85, 1.3], [24.05, -0.2, -1.2, 0.35]], ME = [1.15, 0.3];

          const HZ = -3.9, PX = 1.2, HIT2 = 4.45, POP = 9.35, PUSH = 17.75, SPROUT = 19.5, DROP = 29.55, RISE = 34.1, CUT = 35.5;
          const hx = (t) => (t < HIT2 ? lerp(11.5, 2.75, t / HIT2) : lerp(2.75, PX, ease(seg(t, HIT2, 5.5)))), fx3 = (t) => hx(t) + lerp(2.5, 1.35, seg(t, 0, 4));
          const SHOTS3 = [
            [2.1, (t, k) => [[hx(t) - 3.9, 1.25, -5.1], [hx(t) + 0.8, 1, HZ + 0.1], 0.02]],
            [4, (t, k) => [[hx(t) + 0.6, lerp(1.5, 1.3, k), -9.1], [hx(t) + 0.7, 1, HZ], 0.02]],
            [6.3, (t, k) => [[hx(t) + 0.1, 1.2, lerp(-8.3, -8, k)], [hx(t) + 0.25, 0.9, HZ], Math.max(0, 1 - Math.abs(t - HIT2) * 4) * 0.12]],
            [7.4, (t, k) => [[lerp(0.1, 0.35, ease(k)), lerp(1.9, 1.75, k), lerp(-6.9, -5.9, ease(k))], [0.8, 0.95, HZ], 0.008]],
            [POP, (t, k) => [[lerp(-0.5, -0.1, k), lerp(1.5, 1.3, k), lerp(-7.9, -7.3, k)], [0.85, 1.25, HZ + 0.3], 0.01 + 0.04 * k]],
            [10.5, (t, k) => [[lerp(0.1, 0, k), lerp(1, 0.9, k), lerp(-8.4, -8.8, k)], [0.85, 1.5, HZ + 0.3], Math.max(0, 1 - (t - POP) * 2) * 0.12]],
            [13, (t, k) => [[lerp(0.5, 0.65, k), lerp(1.35, 1.25, k), lerp(-8.1, -7.5, k)], [1, 0.9, HZ], 0.003]],
            [13.95, (t, k) => [at(lerp(2.2, 1.9, k), 1.2, lerp(32, 31, k)), at(0.55, 3.4, 20), 0.006]],
            [15.9, (t) => { const c = climber(t); return [at(1.5, c[1] + 2.9, c[2] - 3.7), at(c[0] * 0.5, c[1] + 0.7, c[2] + 0.2), 0.01]; }],
            [17, (t, k) => [at(lerp(1.8, 1.2, k), ISLE + lerp(2.1, 2.5, k), lerp(9.6, 9.9, k)), at(0, ISLE + lerp(1.1, 1.7, k), -0.5), 0.005]],
            [SPROUT, (t, k) => [at(lerp(0.9, 0.6, k), ISLE + lerp(1.7, 1.3, k), lerp(4.1, 3.1, k)), at(0, ISLE + lerp(0.85, 0.5, k), TREE[1]), t > 18.4 ? 0.02 : 0.004]],
            [23, (t, k) => { const q = ease(seg(t, 19.7, 21.9)); return [at(lerp(0.7, 0.3, q), ISLE + lerp(0.7, 1.6, q), lerp(4.2, 9.6, q)), at(0, ISLE + lerp(0.6, 2.75, q), TREE[1]), 0.045 * (1 - seg(t, 21.4, 22.4))]; }],
            [25.3, (t, k) => [at(lerp(0.95, 0.75, k), ISLE + lerp(1.5, 1.65, k), lerp(-0.9, -1.3, k)), at(0, ISLE + 0.75, 4.2), 0.004]],
            [27, (t, k) => [at(lerp(-0.7, 0, k), ISLE + lerp(2.7, 2.4, k), lerp(10.4, 9.9, k)), at(0, ISLE + lerp(1.3, 1.5, k), 0.6), 0.003]],
            [30.5, (t, k) => [at(lerp(-0.7, -0.4, k), ISLE + lerp(2.2, 1.9, k), lerp(7.3, 6.8, k)), at(0, ISLE + 0.75, 2), Math.max(0, 1 - Math.abs(t - DROP - 0.05) * 6) * 0.05]],
            [32.9, (t, k) => [at(lerp(0.9, 0.8, k), ISLE + lerp(0.8, 0.75, k), lerp(6.3, 6.1, k)), at(-0.4, ISLE + 1, 1.2), 0.002]],
            [99, (t, k) => { const q = ease(seg(t, 32.9, RISE)), p = ease(seg(t, RISE, CUT)); return [at(lerp(0.75, 0.5, q), ISLE + lerp(0.7, 0.5, q), lerp(6, 5, q) - p * 0.35), at(0, ISLE + lerp(0.7, 0.55, q) + p * 0.12, GRAVE[1]), 0.006 * q + (t > RISE ? 0.09 * Math.max(0, 1 - (t - RISE) * 2.2) : 0)]; }],
          ];

          return function poseDark(t) {
            time.value = t; const si = SHOTS3.findIndex((q) => t < q[0]), [pos, look, jolt] = SHOTS3[si][1](t, seg(t, si ? SHOTS3[si - 1][0] : 0, SHOTS3[si][0])), out = t >= 13; eyeAt.set(...pos); noBolts();
            mood(out ? 1 : 0.92 * (1 - ease(seg(t, POP + 0.1, 10.6)))); if (out) { hemi.intensity *= 1 - 0.3 * seg(t, 30.5, 33.5); scene.fog.color.set('#4a2a80'); }
            rising.forEach(([g]) => { g.visible = false; }); castle.visible = false; home.visible = false; shafts.forEach((m) => { m.visible = false; }); wipe.forEach((m) => { m.visible = false; }); drops.forEach((m) => { m.visible = false; }); dust.forEach((m) => { m.visible = false; }); inner.forEach((m) => { m.visible = false; }); dust.forEach((m) => { m.material.color.set(out ? '#8f78c8' : '#f3dfb4'); });
            guests.forEach((f) => { f.root.visible = false; }); honey.root.visible = false; calm(honey); calm(farmer); farmer.chest.rotation.set(0, 0, 0); farmer.hat.visible = true; farmer.hat.position.set(0, 0.5, -0.02); farmer.hat.rotation.set(-0.08, 0, 0); farmer.brows.forEach((b) => { b.rotation.z = Math.PI / 2; }); darken(t < POP + 0.06); aura.material.depthTest = !out; space.visible = out; darkTree.visible = false;
            const flick = Math.floor(t * 24), mad = (k) => farmer.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * 0.45 * k; }), onBack = (y = 0.42, z = -0.36) => { honey.chest.updateWorldMatrix(true, false); return [honey.chest.localToWorld(v(0, y, z)), v(0, 0.12, -1).transformDirection(honey.chest.matrixWorld)]; };

            // 1. 추격하고 붙잡는다
            if (t < 6.3) {
              const x = hx(t), hit = t - HIT2, roll = ease(seg(t, HIT2, 5.4)), fight = t > 5.4 ? 1 : 0;
              honeyAt(x, hit < 0 ? Math.abs(Math.sin(t * 12)) * 0.16 : 0, HZ, -Math.PI / 2, t, 0); honey.root.scale.setScalar(1.25); wicked(t);
              if (hit < 0) { honey.legs.forEach((l, i) => l.rotation.set(Math.sin(t * 20 + i * Math.PI), 0, 0)); honey.arms.forEach((a, i) => a.rotation.set(-2.7, 0, (i ? 1 : -1) * 0.25)); honey.hip.rotation.x = -0.1; }
              else { honey.hip.rotation.x = roll * (Math.PI * 2.5); honey.hip.position.y = 0.3 + 0.13 * roll + Math.abs(Math.sin(roll * Math.PI * 2)) * 0.45 * (1 - roll * 0.6); honey.arms.forEach((a, i) => a.rotation.set(-2.4 + Math.sin(t * 24 + i * 2) * 0.5, 0, (i ? 1 : -1) * 0.7)); honey.legs.forEach((l, i) => l.rotation.set(Math.sin(t * 26 + i * 3) * 0.7, 0, 0)); }
              // 농부: 달리다가 몸을 날린다
              const dive = seg(t, 3.95, HIT2), up2 = ease(seg(t, 5.55, 6.05)), lie = Math.min(1, dive * 1.4) * (1 - up2); act(farmer, lerp(fx3(t) - 0.1 * roll, PX - 0.1, up2), hit < 0 ? Math.sin(dive * Math.PI) * 0.55 : Math.abs(Math.sin(roll * Math.PI * 2)) * 0.3 * (1 - roll), lerp(HZ, HZ + 0.85, up2), mixTurn(-Math.PI / 2, -Math.PI, up2), t, { run: 1 - seg(t, 3.95, 4.05), talk: 1, speed: 18 }); mad(1);
              if (lie > 0) { farmer.hip.rotation.x = 1.35 * lie; farmer.hip.position.y = lerp(0.42, 0.3, lie); farmer.arms.forEach((a, i) => a.rotation.set(-2.9 * lie, 0, (i ? 1 : -1) * 0.25)); farmer.head.rotation.x = -0.9 * lie; } if (up2 > 0.5) { farmer.chest.rotation.x = 0.35; farmer.arms.forEach((a, i) => a.rotation.set(-1, 0, (i ? 1 : -1) * 0.2)); }
              // 왕관: 머리 위에 있다가 튕겨 나가 땅에 떨어진다
              honey.head.updateWorldMatrix(true, false); king.visible = true; if (hit < 0) { king.position.copy(honey.head.localToWorld(v(0, 0.86, 0))); king.quaternion.copy(honey.head.getWorldQuaternion(qa)); king.scale.setScalar(1.3); } else { const q = seg(t, HIT2, 5.3); king.position.set(lerp(2.5, -0.75, q), lerp(1.5, 0.03, q * q) + Math.sin(q * Math.PI) * 1.3, lerp(HZ, -4.1, q)); king.rotation.set(0, q * 5, q * Math.PI * 4); king.scale.setScalar(lerp(1.3, 1, q)); }
              const [p, d] = onBack(); putShard(p, d, t); aimAura(v(x, 0.8, HZ + 0.5), 3, 0.7); if (hit < 0) smoke(x + 0.5, 0.35, HZ + 0.1, t, 0.7, 0.8);
              if (hit < 0) for (let i = 0; i < 20; i++) { const q = ((t * 1.7 + i * 0.137) % 1) * 0.6; puff(i, (i % 2 ? x : fx3(t)) + 0.2 + q * 3, HZ + (i % 3 - 1) * 0.15, q, 1.2); } else { puffs(x, 0, HZ, hit, 2.6, 22); if (t > 5.35) puffs(PX - 0.3, 0, HZ, t - 5.35, 1.8, 16); flare(v(2.5, 0.9, HZ - 0.3), hit, 1.5, 2); }
            }
            // 2. 등에 박힌 암흑 조각을 뽑는다
            if (t >= 6.3 && t < 10.5) {
              const gone = t - POP, pull = seg(t, 7.5, POP), tug = pull > 0 && gone < 0 ? 0.05 + 0.13 * pull * (0.6 + 0.4 * Math.sin(t * 11)) : 0, rage2 = gone < 0 ? 1 : 0; honeyAt(PX, 0, HZ, -Math.PI / 2, t, 0); honey.root.scale.setScalar(lerp(1.25, 1, seg(t, POP, POP + 0.3))); honey.hip.rotation.x = 1.5 + Math.sin(t * 31) * 0.03 * rage2; honey.hip.position.y = 0.43 + tug * 0.5;
              honey.arms.forEach((a, i) => a.rotation.set(-1.9 + Math.sin(t * 24 + i * 2) * 0.6 * rage2, 0, (i ? 1 : -1) * 1)); honey.legs.forEach((l, i) => l.rotation.set(Math.sin(t * 26 + i * 3) * 0.7 * rage2, 0, 0)); if (rage2) wicked(t); else { crosses.forEach((g) => { g.visible = true; }); honey.eyes.forEach((e) => { e.visible = false; }); }
              const [p, d] = onBack(); d.lerp(v(0, 1, 0), 0.7).lerp(v(0.35, 1, 0), 0.5); const popped = back(ease(seg(t, POP, POP + 0.28))), S0 = p.clone().addScaledVector(d, tug); act(farmer, PX + 0.3, gone > 0 ? Math.sin(seg(t, POP, POP + 0.5) * Math.PI) * 0.35 : 0, HZ + 0.85 + 0.25 * popped, Math.PI, t, { talk: 1 }); mad(1);
              if (gone > 0) { S0.lerp(v(PX + 0.25, 2.25, HZ + 0.95), popped); d.lerp(v(0.1, 1, 0), popped); } putShard(S0, d, t, 1 + 0.25 * popped); const grip = ease(seg(t, 7.05, 7.45)); farmer.chest.rotation.x = gone < 0 ? lerp(0.3, 0.3 - 0.45 * pull + Math.sin(t * 11) * 0.06, grip) : -0.1; farmer.chest.updateWorldMatrix(true, false);
              if (grip > 0) [0, 1].forEach((i) => reach(farmer, i, S0.clone().addScaledVector(d, 0.3 + i * 0.1).add(v(i ? -0.1 : 0.1, 0, 0.05)))); else farmer.arms.forEach((a, i) => a.rotation.set(-0.9, 0, (i ? 1 : -1) * 0.3)); king.visible = true; king.position.set(-0.75, 0.03, -4.1); king.rotation.set(0, 5, 0); king.scale.setScalar(1);
              if (rage2) { aura.material.depthTest = false; aimAura(p, 2.2 + pull, 0.3 + 0.2 * pull); smoke(PX - 0.4, 0.5, HZ + 0.2, t, 0.55 + 0.4 * pull, 0.8); if (pull > 0) for (let i = 0; i < 7; i++) { const a = hash(flick + i * 3) * 6.283, q = 0.6 + hash(flick * 2 + i) * (0.7 + pull); zap(S0, v(S0.x + Math.cos(a) * q, S0.y + (hash(flick + i * 7) - 0.35) * 1.5, S0.z - Math.abs(Math.sin(a)) * q * 0.6), 0.014 + 0.016 * pull, 0.32, flick + i * 17, 0.5 + 0.5 * pull); } }
              else { smoke(PX - 0.4, 0.5 + gone * 1.6, HZ + 0.2, t, Math.max(0, 1 - gone), 1 + gone); aimAura(S0.clone().add(v(0, 0.4, 0.3)), 3.4, 0.8); flare(v(PX - 0.3, 1.1, HZ - 0.2), gone, 2.6, 1); puffs(PX - 0.3, 0, HZ, gone, 2.6, 20); if (gone < 0.45) for (let i = 0; i < 10; i++) { const a = i * 0.628, q = 0.8 + gone * 5; zap(v(PX - 0.3, 1, HZ), v(PX - 0.3 + Math.cos(a) * q, 1.1 + Math.sin(a) * q, HZ - 0.2), 0.05 * (1 - gone * 2), 0.3, flick + i * 11, 1); } }
            }
            // 3. 꿀단지가 다시 죽는다
            if (t >= 10.5 && t < 13) {
              honeyAt(PX - 0.35, 0, HZ, Math.PI, t, 1); act(farmer, PX + 0.72, 0, HZ + 0.3, Math.PI + 0.45, t, { talk: t > 10.9 && t < 12 ? 1 : 0 }); const sad = ease(seg(t, 10.7, 11.2)); farmer.hip.position.y = lerp(0.42, 0.3, sad); farmer.legs.forEach((l, i) => l.rotation.set(i ? -1.1 * sad : 0.5 * sad, 0, 0)); farmer.head.rotation.set(0.28 * sad, 0.25 * sad, 0); mad(-0.8);
              const off = ease(seg(t, 11, 11.5)); farmer.arms[1].rotation.set(-2.6 + 1.5 * off, 0, 0.1 - 0.5 * off); farmer.arms[1].updateWorldMatrix(true, false); farmer.head.updateWorldMatrix(true, false); const hold = v(0.02, -0.4, 0.5); farmer.hat.position.set(0, 0.5, -0.02).lerp(hold, off); farmer.hat.rotation.set(-0.08 + 1.45 * off, 0, 0);
              farmer.arms[0].rotation.set(-0.5, 0, -0.5); inHand(shard, farmer, 0, v(0.35, 1, -0.1)); putShard(shard.position.clone(), v(0.35, 1, -0.1), t, 0.8); king.visible = true; king.position.set(-0.3, 0.03, -4.5); king.rotation.set(0, 5, 0); king.scale.setScalar(1); smoke(PX - 0.35, 0.6, HZ + 0.3, t, 0.3 * (1 - seg(t, 10.5, 11.6)), 0.8);
            }
            if (!out) { lens(pos, look, t, jolt, Math.max(t < 2.1 ? 0.3 : 0, t > 3.95 && t < 4.7 ? 0.8 : 0, t > 7.5 && t < POP ? 0.35 * seg(t, 7.5, POP) : 0, t >= POP && t < POP + 0.5 ? 1 - (t - POP) * 2 : 0)); return; }

            /* ---- 우주 지형과 이상한 섬 ---- */
            planet.rotation.y = t * 0.1; floats.forEach((g, i) => { g.position.y += Math.sin(t * 1.4 + i * 2) * 0.002; g.rotation.y = t * 0.4 + i; }); shrooms.forEach(([g, eye], i) => { g.rotation.z = Math.sin(t * 2 + i) * 0.07; eye.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.6; }); steps.forEach((g, i) => { g.position.y = (i + 1) * 1.32 + Math.sin(t * 2 + i) * 0.04; });
            const TP = W(TREE[0], ISLE, TREE[1]), GP = W(GRAVE[0], ISLE, GRAVE[1]), burstK = t > RISE ? Math.max(0, 1 - (t - RISE) * 0.9) : 0;
            if (t >= 17 && t < 99) { bed.visible = t > 18.05; const beat = t < SPROUT ? [18.45, 18.85, 19.2].reduce((a, b) => a + Math.max(0, 1 - Math.abs(t - b - 0.06) * 9), 0) : 0; bed.scale.setScalar(ease(seg(t, 18.05, 18.35)) * (1 + 0.28 * beat)); if (beat) aimAura(TP.clone().add(v(0, 0.3, 0.2)), 2 + beat * 1.6, 0.9 * beat); const crack = seg(t, 18.4, 19.4) * (t < 23 ? 1 : 0.55); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.25, r = (1 + hash(i) * 0.8) * crack; if (crack > 0 && t < 23) zap(W(Math.cos(a) * 0.35, ISLE + 0.04, TREE[1] + Math.sin(a) * 0.35), W(Math.cos(a) * (0.35 + r), ISLE + 0.04, TREE[1] + Math.sin(a) * (0.35 + r)), 0.018, 0.14, i * 13, (t < 23 ? 0.8 : 0.3) + 0.2 * Math.sin(t * 6 + i)); } }
            grow(t, SPROUT, burstK * 0.55);

            // 4. 우주 지형 위로 떠 있는 바위를 밟고 올라간다
            if (t < 17) { const [x, y, z, air] = climber(t), go = t < 16.85 ? 1 : 0; act(farmer, FAR + x, y, z, Math.PI, t, { run: air ? 0.5 : go, speed: 16, talk: t < 14 ? 1 : 0 }); farmer.arms[0].rotation.set(-0.6, 0, -0.6); farmer.arms[1].rotation.set(-2.3, 0, 0.95); if (air) farmer.legs.forEach((l, i) => l.rotation.set(i ? 0.8 : -0.9, 0, 0)); inHand(shard, farmer, 1, v(0.1, 1, 0.05)); putShard(shard.position.clone(), v(0.1, 1, 0.05), t, 0.85); wear(farmer);
              const q = (t - JUMP) / HOP, i = Math.floor(q); if (i >= 0 && i < 7.99 && q < 8) { const A = path[Math.min(7, i)], age = (q - i) * HOP; for (let k = 0; k < 8; k++) { const a = k * 0.785; puff(k, FAR + A[0] + Math.cos(a) * (0.3 + age * 2), A[2] + Math.sin(a) * (0.3 + age * 2), age, 1.1); dust[k].position.y += A[1]; } } }
            // 5. 암흑 조각을 심는다
            if (t >= 17 && t < SPROUT) {
              const k = ease(seg(t, 17.45, PUSH)), FZ = TREE[1] - 0.72, pat = seg(t, 17.95, 18.1) * (1 - seg(t, 18.4, 18.55)), S0 = W(0, ISLE + lerp(1.25, -0.5, k), TREE[1]), shy = seg(t, 18.6, 18.9); act(farmer, FAR, ISLE, FZ - shy * 0.7, 0, t, { talk: t > 18.6 ? 1 : 0, run: shy > 0 && shy < 1 ? 0.5 : 0 }); wear(farmer); putShard(S0, v(0, 1, 0), t, 0.95); shard.visible = t < 18.4;
              farmer.chest.rotation.x = 0.75 * k * (1 - shy); if (t < 17.95) [0, 1].forEach((i) => reach(farmer, i, S0.clone().add(v(i ? 0.14 : -0.14, 0.62, -0.1)))); else if (pat) [0, 1].forEach((i) => reach(farmer, i, W(i ? 0.2 : -0.2, ISLE + 0.3 + Math.abs(Math.sin(t * 15 + i * 1.5)) * 0.2, TREE[1] - 0.15))); wear(farmer); wide(farmer, shy); spray(0, TREE[1], t - PUSH, 0.8); puffs(FAR, ISLE, TREE[1], t - PUSH, 1.5, 12); shock(TP.clone().add(v(0, 0.2, 0.3)), t - PUSH, 4);
            }
            // 6. 암흑 나무가 자란다
            if (t >= SPROUT && t < 23) {
              const s = t - SPROUT; act(farmer, FAR - 1.15, ISLE, lerp(0.7, 2.6, ease(seg(t, 19.6, 20.3))), Math.PI - 0.35, t, { hop: s < 1 ? 1 : 0, up: s < 2.4 ? 0.9 : 0.4, talk: 1 }); wear(farmer); flare(TP.clone().add(v(0, 0.5, 0.4)), s, 2, 1); spray(0, TREE[1], s, 1.5); puffs(FAR, ISLE, TREE[1], s, 3, 22);
              const k = 1 - seg(t, 21.6, 22.8); for (let i = 0; i < 9 && k > 0; i++) { const a = hash(flick + i * 3) * 6.283, h = Math.min(4.6, s * 2.3) * hash(flick * 2 + i); zap(TP.clone().add(v(Math.cos(a) * 0.3, h, 0.4)), TP.clone().add(v(Math.cos(a) * (1.2 + hash(flick + i) * 1.3), h + (hash(i + flick * 3) - 0.3) * 2, 0.6)), 0.03, 0.4, flick + i * 19, 0.8 * k); } aimAura(TP.clone().add(v(0, Math.min(3.4, s * 1.7), 0.8)), 4.5, 0.55 * k); if (s > 2.1) shock(TP.clone().add(v(0, 3, 1)), s - 2.1, 9);
              smoke(FAR, ISLE + 0.1, TREE[1] + 0.3, t, 0.7 * k, 1.5);
            }
            // 7. 주민들이 하나둘씩 들어와 꿀단지를 묻는다
            const bow = ease(seg(t, 26.6, 27)) * (1 - seg(t, 30.3, 30.6)), leave = (i) => 30.35 + i * 0.16;
            if (t >= 23) {
              pit.visible = lip.visible = t > 25.3 && t < 28.9; const near = (f, i, x, z, away) => { const k = seg(t, leave(i), leave(i) + away); return k > 0 ? [lerp(x, Math.sign(x) * 3.1, k), lerp(z, -4.9, k), Math.atan2(Math.sign(x) * 3.1 - x, -4.9 - z), k < 1 ? 1 : 0] : null; };
              guests.forEach((f, i) => { const [born, sx, x, z] = CROWD[i], k = seg(t, born, born + (i < 2 ? 1.75 : 1.9)); if (t < born) return; const hopIn = seg(t, born, born + 0.35), face = Math.atan2(GRAVE[0] - x, GRAVE[1] - z + (i > 1 ? 0 : 0.01)), mid = i < 2 ? lerp(sx * 1.05, x, ease(seg(t, 28.5, 28.95))) : lerp(sx, x, ease(k)); let px = mid, pz = lerp(5.2, z, k), turn = mixTurn(Math.PI, face, seg(t, born + 1.7, born + 2)), run = k < 1 ? 1 : 0; const off = near(f, i, mid, z, 1.7); if (off) { [px, pz] = off; turn = mixTurn(face, off[2], seg(t, leave(i), leave(i) + 0.2)); run = off[3]; if (!run) return; }
                walker(f, FAR + px, ISLE - (1 - hopIn) * 1 + Math.sin(hopIn * Math.PI) * 0.45, pz, turn, t + i * 0.3, run); f.head.rotation.x = 0.42 * (i < 2 ? bow * seg(t, 28.4, 28.7) : bow); });
              // 둘이 들고 온 꿀단지를 구덩이에 내려놓는다
              const carry = seg(t, CROWD[0][0], CROWD[0][0] + 1.75), lower = ease(seg(t, 27.3, 28.4)), born = t > CROWD[0][0]; if (born && t < 28.95) { const hopIn = seg(t, CROWD[0][0], CROWD[0][0] + 0.35), hy = ISLE - (1 - hopIn) + Math.sin(hopIn * Math.PI) * 0.45 + lerp(0.62 + Math.abs(Math.sin(t * 12)) * 0.05 * (carry < 1 ? 1 : 0), -1.15, lower), hz = lerp(5.2, GRAVE[1], carry); honeyAt(FAR, hy, hz, 0, t, 1); honey.arms.forEach((a, i) => a.rotation.set(-0.2, 0, (i ? 1 : -1) * 0.25)); if (lower < 0.75) guests.slice(0, 2).forEach((f, i) => { reach(f, 0, W(i ? 0.42 : -0.42, hy + 0.25, hz + (i ? 0.1 : 0.15))); reach(f, 1, W(i ? 0.42 : -0.42, hy + 0.25, hz - (i ? 0.15 : 0.1))); }); else guests.slice(0, 2).forEach(calmArms); } else guests.slice(0, 2).forEach(calmArms);
              const slow = t >= 30.5 ? seg(t, 30.5, 35.6) : 0; if (t < 30.5) { const mx = t < 25.3 ? 2.7 : ME[0], mz = t < 25.3 ? -0.6 : ME[1]; act(farmer, FAR + mx, ISLE, mz, Math.atan2(-mx, GRAVE[1] - mz), t, { talk: t > 29.7 ? 1 : 0 }); farmer.head.rotation.x = 0.35 * bow; } else { act(farmer, FAR + lerp(-1, -2.6, slow), ISLE, lerp(1.9, -3, slow), Math.atan2(-1.6, -4.9), t, { run: 0.55, speed: 8.5 }); farmer.chest.rotation.x = 0.2; farmer.head.rotation.x = 0.25; } farmer.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 - (i ? 1 : -1) * 0.35; }); wear(farmer);
              const cover = ease(seg(t, 28.35, 28.95)); mound.visible = cover > 0; const quake = t > 33 && t < RISE ? seg(t, 33, RISE) : 0; mound.scale.set(cover, cover * (1 + Math.max(0, Math.sin(t * 23)) * 0.35 * quake + (t > RISE ? 0.12 : 0)), cover); mound.position.x = GRAVE[0] + Math.sin(t * 61) * 0.025 * quake; if (t > 28.35 && t < 29.1) { spray(0, GRAVE[1], (t - 28.35) % 0.37, 0.8); puffs(FAR, ISLE, GRAVE[1], t - 28.4, 1.6, 14); }
              const fall = seg(t, 29.3, DROP); if (fall > 0) { grave.visible = true; grave.scale.setScalar(0.82); grave.position.set(FAR, ISLE + lerp(3.4, 0, fall * fall), GRAVE[1] - 0.95); grave.rotation.z = t > DROP ? Math.sin((t - DROP) * 30) * 0.05 * Math.max(0, 1 - (t - DROP) * 2.5) : 0; if (t > DROP && t < DROP + 0.6) puffs(FAR, ISLE, GRAVE[1] - 0.9, t - DROP, 1.9, 16); }
            }
            // 8. 무덤에서 손이 튀어나온다
            if (t > 33 && t < RISE) { const q = (t - 33) % 0.36; spray(0, GRAVE[1], q, 0.35 + 0.3 * seg(t, 33, RISE)); aimAura(GP.clone().add(v(0, 0.2, 0.3)), 2.2, 0.6 * seg(t, 33, RISE)); }
            if (t >= RISE) {
              const s = t - RISE, k = back(ease(seg(t, RISE, RISE + 0.16))), grab = ease(seg(t, RISE + 0.55, RISE + 0.8)); claw.visible = true; claw.position.y = lerp(-1.1, 0.12, k); claw.rotation.set(0.12 * grab, Math.sin(t * 9) * 0.12, Math.sin(t * 15) * 0.05); wrist.rotation.x = 0.35 * grab; fingers.forEach((g, i) => { const c = lerp(0.1 + 0.35 * Math.max(0, Math.sin(t * 17 + i * 1.3)), 0.75, grab * (0.75 + 0.25 * Math.sin(t * 21 + i))); g.rotation.set(c, 0, g.base); g.tip.rotation.x = c * 1.5; }); thumb.rotation.x = 0.4 * grab; clawGlow.material.opacity = 0.6 + 0.3 * Math.sin(t * 20);
              spray(0, GRAVE[1], s, 1.25); puffs(FAR, ISLE, GRAVE[1], s, 1.9, 16); flare(GP.clone().add(v(0, 0.5, 0.2)), s, 1.3, 2); if (s < 0.9) for (let i = 0; i < 7; i++) { const a = hash(flick + i * 3) * 6.283; zap(GP.clone().add(v(Math.cos(a) * 0.3, 0.1, 0.1)), GP.clone().add(v(Math.cos(a) * 1.3, hash(flick + i) * 1.6, 0.1)), 0.018, 0.3, flick + i * 7, 0.9 - s); }
              if (t > CUT) { shade.visible = true; shade.material.color.set('#000000'); shade.material.opacity = 1; }
            }
            lens(pos, look, t, jolt, Math.max(t > SPROUT && t < 21.6 ? 0.5 : 0, t > RISE && t < RISE + 0.5 ? 0.8 : 0));
          };
        }
        function calmArms(f) { f.arms.forEach((a) => { a.scale.set(1, 1, 1); a.tip.scale.y = 1; }); }
        if (isle3) { const dark = makeDark(); return kind === 'lab' ? dark : { pose: dark, boss: guests[2].head }; }

        /* 초록 지형의 자리: 게임 화면처럼 -z 쪽에서 본다(화면 왼쪽이 +x) */
        const MID = [0.9, -2.6], SLIP = 12.05, SLAM = 14.05, DRAW = 23.35, LEG = 0.13, BOOM = 25.15, STOP = [0, 6.3], BREAK = 31.95, EVIL = 34.15, GRAB = 35.95;
        const legsAt = (() => { const out = [v(CASTLE, 0.8, HUB)]; [0, 2, 4, 1, 3].forEach((i) => { const [x, z] = apeAt(i); out.push(v(CASTLE + x * 1.22, 0.9, HUB + (z - HUB) * 1.22)); }); out.push(v(CASTLE + STOP[0], 0.8, STOP[1])); return out; })();
        const climb2 = (t) => lerp(2, -19.3, seg(t, 15, 17.3)), down2 = (t) => lerp(-14.5, HUB, seg(t, 19, 20.9)), run2 = (t) => lerp(-11, -1.4, seg(t, 3, 6.5));
        const brawl = Array.from({ length: 16 }, (_, i) => 7.55 + i * 0.25);
        const C = (x, y, z) => [CASTLE + x, y, z], SHOTS2 = [
          [2.25, (t, k) => [C(lerp(-2.9, -2.5, k), 1.5, lerp(7.9, 8.2, k)), C(0.5, 1, 11), Math.max(0, 1 - Math.abs(t - 1.62) * 5) * 0.06]],
          [3, (t, k) => [C(0.75, 1.6, lerp(1.9, 2.2, k)), C(0.3, 1.05, 9.5), 0.02]],
          [6.5, (t) => { const z = run2(t); return [[0.55, 1.5, Math.min(z + 4, 2.3)], [0, 1.1, z - 0.8], 0.04]; }],
          [7.5, (t, k) => [[lerp(0.2, 0.6, k), 1.7, lerp(-9.4, -8.8, k)], [0.9, 1.25, -1.5], 0.015]],
          [8.5, (t, k) => [[lerp(1.9, 1.2, k), 2.2, lerp(-8.6, -8.1, k)], [0.95, 1.1, -2.2], 0.035]],
          [9.5, (t, k) => [[lerp(-1.4, -0.8, k), 0.75, lerp(-6.2, -6, k)], [0.35, 1.15, -2.3], 0.04]],
          [10.5, (t, k) => [[lerp(3.1, 2.7, k), 1.3, lerp(-6.4, -6.1, k)], [1.9, 1.1, -2.2], 0.04]],
          [11.5, (t, k) => [[lerp(0.2, 1.5, k), 4.6, -7.9], [0.95, 0.8, -2.1], 0.04]],
          [13.5, (t, k) => [[lerp(0.7, 1, k), lerp(1, 1.2, k), -8.6], [lerp(0.7, 1.2, k), lerp(1, 1.25, Math.sin(k * Math.PI)), -3.7], Math.max(0, 1 - Math.abs(t - 12.95) * 6) * 0.1]],
          [15, (t, k) => [[lerp(0.5, 0.7, k), 0.85, lerp(-7.9, -7.5, k)], [1.2, lerp(1.25, 0.95, k), -3.7], Math.max(0, 1 - Math.abs(t - SLAM) * 5) * 0.16]],
          [16.9, (t) => { const z = climb2(t); return [C(1.05, ground(z + 3.6) + 2, z + 4.3), C(0, ground(z - 1) + 1.3, z - 1), 0.012]; }],
          [19, (t, k) => [C(lerp(3.5, 2.9, ease(k)), TOP + lerp(1.5, 1.2, k), lerp(-21.6, -21.2, k)), C(0, TOP + lerp(1.1, 1.35, k), -19.75), 0.004]],
          [20.45, (t) => { const z = down2(t); return [C(0.7, ground(z + 3.4) + 1.6, z + 4.1), C(0, ground(z - 0.6) + 1.25, z - 0.6), 0.015]; }],
          [21.35, (t, k) => [C(lerp(0.7, 0.2, k), lerp(4.6, 4.1, k), lerp(10.6, 10.1, k)), C(0, 0.9, HUB), 0.02 + hitAt([20.55, 20.67, 20.79, 20.91, 21.03], t)[0] < 0.15 ? 0.09 : 0.02]],
          [22, (t, k) => [C(lerp(0.75, 0.6, k), 0.85, lerp(3.3, 2.9, k)), C(0, 1.5, 0.45), 0.045]],
          [23.3, (t, k) => [C(lerp(0.45, 0.25, k), lerp(0.7, 0.85, k), lerp(6.1, 5.3, k)), C(0, 0.9, HUB), 0.01 + 0.02 * k]],
          [24.12, (t, k) => [C(0, lerp(7.2, 6.8, k), lerp(9.9, 9.5, k)), C(0, 0.3, HUB + 0.2), 0.06]],
          [26.1, (t, k) => [C(lerp(0.7, 0.5, k), lerp(0.7, 0.95, k), lerp(10.1, 10.4, k)), C(0, 1.15, 4.6), t > BOOM ? 0.12 * Math.max(0, 1 - (t - BOOM) * 1.3) : 0.003]],
          [27, (t, k) => [C(lerp(-0.9, -0.6, k), lerp(0.7, 0.8, k), 8.9), C(0, 1.25, STOP[1]), 0.004]],
          [30, (t, k) => [[lerp(-0.9, -0.6, k), lerp(1.7, 1.85, k), lerp(1.3, 1.9, k)], [0.95, 1.55, lerp(-6, -4.2, k)], 0.008]],
          [31.3, (t, k) => [[lerp(1.9, 1.6, k), 1.45, -9.3], [lerp(1.85, 1.6, k), 1, -3.6], 0.008]],
          [33, (t, k) => [[lerp(1.5, 1.3, k), 1.35, lerp(-8.8, -8.2, k)], [1.45, 1, -3.6], Math.max(0, 1 - Math.abs(t - BREAK) * 6) * 0.08]],
          [35.6, (t, k) => [[lerp(0.5, 0.75, k), lerp(0.9, 0.55, k), lerp(-6.7, -6.3, k)], [0.9, lerp(0.65, 1.15, k), -3.6], 0.01 + 0.05 * seg(t, 33.6, EVIL) * (1 - seg(t, EVIL, 34.6))]],
          [99, (t, k) => [[0.5, 1.6, lerp(-8.9, -9.3, seg(t, 35.6, 38))], [0.35, 1.05, -3.6], t > 36.3 && t < 37.2 ? 0.05 : 0.008]],
        ];

        function poseCrown(t) {
          time.value = t; const si = SHOTS2.findIndex((q) => t < q[0]), [pos, look, jolt] = SHOTS2[si][1](t, seg(t, si ? SHOTS2[si - 1][0] : 0, SHOTS2[si][0])); eyeAt.set(...pos); noBolts();
          const inCastle = t < 3 || (t >= 15 && t < 27), black = t >= 22 && t < 26.3 ? seg(t, 22, 22.5) * (1 - seg(t, 25.6, 26.3)) : 0;
          mood(inCastle || t < 6.5 ? 1 : t >= 33 ? 0.92 * ease(seg(t, 33.3, EVIL)) : 0); hemi.intensity *= 1 - 0.72 * black; sun.intensity = 0.62 * (1 - 0.8 * black);
          const hallOut = (t >= 3 && t < 6.5) || (t >= 27 && t < 30); rising.forEach(([g]) => { g.visible = hallOut; g.position.y = 0; }); ring[4].visible = false; shafts.forEach((m) => { m.visible = false; }); castle.visible = inCastle; home.visible = t < 6.5 || t >= 15;
          wipe.forEach((m) => { m.visible = false; }); drops.forEach((m) => { m.visible = false; }); dust.forEach((m) => { m.visible = false; }); knight.eyes.forEach((e) => { e.visible = true; });
          calm(farmer); farmer.arms.forEach((a) => a.rotation.set(0, 0, 0)); farmer.brows.forEach((b) => { b.rotation.z = Math.PI / 2; }); farmer.root.visible = true; farmer.hat.visible = true; darken(t >= EVIL);
          guests.forEach((f, i) => { const joy = t >= 27 && t < 33.6 ? 1 : 0, fear = t >= 33.6 ? 1 : 0; f.root.visible = t >= 27; f.root.position.z = -1.8 + fear * seg(t, 33.6, 34.6) * 1.2; f.hip.position.y = 0.42 + Math.abs(Math.sin(t * 9 + i)) * 0.18 * (joy || fear * 0.4); f.chest.rotation.x = 0; f.arms.forEach((a, k) => a.rotation.set(-2.6 * (joy || fear * 0.9), 0, (k ? 1 : -1) * 0.35)); });
          const jump = Math.sin(t * 9);

          // 1. 검사가 돌아와 꿀단지에서 검을 뽑는다
          if (t < 3) {
            honeyAt(CASTLE + POT[0], 0, POT[1], Math.PI, t, 1); grave.visible = true; grave.position.y = 0; pool2(CASTLE + POT[0], POT[1] + 0.2, 1.3); puddle.scale.y = 1.1;
            const z = lerp(7, 10.05, seg(t, 0, 0.95)), pull = back(ease(seg(t, 1.5, 1.75))), lift = ease(seg(t, 1.9, 2.2)), turn = t > 2.25 ? Math.PI : mixTurn(0, 0.5, seg(t, 1.9, 2.2)); kn(CASTLE + 0.66, 0, z, turn, t, 1 - seg(t, 0.85, 1));
            const p = pot(w1.copy(STUCK)).clone(), d = pot(w2.copy(STUCK_D), true).clone();
            if (lift <= 0) { p.addScaledVector(d, -0.55 * pull); setWeapon(sword, p, d); if (t > 0.95) { knight.chest.rotation.x = 0.35 - 0.6 * pull; reach(knight, 1, p); reach(knight, 0, p.clone().addScaledVector(d, -0.14)); } if (t > 1 && t < 1.5) sword.rotateX(Math.sin(t * 60) * 0.02); if (pull > 0) honey.hip.rotation.z = Math.sin(t * 30) * 0.1 * (1 - seg(t, 1.5, 1.9)); }
            else { knight.arms[1].rotation.set(t < 2.25 ? lerp(-1.2, -2.8, lift) : -1.55, 0, 0.25); inHand(sword, knight, 1, t < 2.25 ? v(0.2, 1, 0.1) : v(-0.1, 0.12, -1)); drip(sword.position, w2.clone(), t); }
            if (t > 1.5 && t < 2.1) for (let i = 7; i < 20; i++) { const a = i * 2.4, q = t - 1.55, m = drops[i]; m.visible = q > 0; splashMat.color.set(gooDrip); m.position.set(p.x + Math.cos(a) * q * 1.4, p.y - 0.4 + q * (2 + (i % 3)) - 4.9 * q * q, p.z + 0.7 + Math.sin(a) * q * 1.2); m.scale.setScalar(1.1); }
            wave(t, 0.5); act(farmer, CASTLE - 0.25, 0, 5.2, 0, t, { talk: 1, hop: seg(t, 2.25, 2.35), up: 0.8 * seg(t, 2.25, 2.4) }); farmer.root.visible = t > 2.25; wide(farmer, 1);
          }
          // 2. 성 밖까지 추격
          if (t >= 3 && t < 6.5) {
            const z = run2(t), gap = lerp(2.3, 1.45, seg(t, 3, 6)), cut = Math.max(0, Math.sin((t - 3.3) * 6.5)); act(farmer, -0.15, deck(z), z, 0, t, { run: 1, up: 0.9, talk: 1, speed: 19 }); wide(farmer, 1);
            kn(0.25, deck(z - gap), z - gap, 0, t, 1); knight.arms[1].rotation.set(lerp(-2.7, -1, cut), 0, 0.3); inHand(sword, knight, 1, v(0.15, lerp(1, 0.02, cut), lerp(0.05, 1, cut))); wave(t, 1); drip(sword.position, w2.clone(), t);
            for (let i = 0; i < 20; i++) { const age = ((t * 1.7 + i * 0.137) % 1) * 0.6; puff(i, (i % 2 ? 0.25 : -0.15) + (i % 3 - 1) * 0.1, z - 0.2 - age * 2.6 - (i % 2) * gap, age, 1.1); }
          }
          // 3. 성난 농부, 황소, 검사가 뒤엉켜 싸운다
          if (t >= 6.5 && t < 11.5) {
            const go = seg(t, 7.3, 7.55), u = t - 7.5, [hitAge, n] = hitAt(brawl, t), kx = MID[0] - 0.75 + Math.sin(t * 3.1) * 0.25 * go, kz = -2.9 + Math.cos(t * 3.7) * 0.25 * go, jab = (k) => Math.max(0, Math.sin(t * 12.566 + k));
            const mx = go < 1 && t < 7.3 ? lerp(4.2, 1.75, seg(t, 6.5, 7)) : 1.75; // 도망쳐 온 농부
            act(farmer, t < 7 ? lerp(0.4, 1.3, seg(t, 6.5, 7)) : 1.3, 0, t < 7 ? lerp(-6, -2.9, seg(t, 6.5, 7)) : -2.9 + Math.sin(t * 5) * 0.12, t < 7 ? 0.3 : lerp(0.3, Math.PI / 2, go), t, { run: 1 - seg(t, 6.95, 7.05), talk: 1, hop: seg(t, 7, 7.1) * (1 - go) });
            const sweep = Math.sin(t * 12.566); farmer.arms[0].rotation.set(-1.4, 0, -0.3); farmer.arms[1].rotation.set(-1.4 + 0.5 * sweep, 0, 0.2); farmer.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * 0.42 * go; }); rod.visible = true; inHand(rod, farmer, 1, go ? v(0.75, 0.55 + 0.75 * sweep, -0.15) : v(0.2, 1, 0.2), 0.3);
            // 검사: 혼자서 둘을 막는다
            kn(kx, 0, t < 7 ? lerp(-6.9, -4.3, seg(t, 6.5, 7)) : lerp(-4.4, kz, go), go ? t * 5.5 : 0.1, t, t < 7 ? 1 : 0.5 * go); knight.chest.rotation.x = 0.2; knight.arms[1].rotation.set(-1.5 + 0.5 * Math.sin(t * 12.566), 0, 0.3); const a = t * 5.5; inHand(sword, knight, 1, go ? v(Math.sin(a + 0.3), 0.15 + 0.5 * Math.sin(t * 12.566), Math.cos(a + 0.3)) : v(0.2, 1, 0.1)); wave(t, 0.8 * go + 0.2);
            [0, 1].forEach((i) => { const b = i * Math.PI + t * 1.6, x = go ? kx + Math.cos(b) * 1.45 : [-0.9, 2.5][i], z = go ? kz + Math.sin(b) * 1.1 : -1.1, f = mob[i], back2 = jab(i * 2.5); calm(f); act(f, lerp([-0.7, 2.6][i], x, go), 0, lerp(-1.1, z, go), go ? Math.atan2(kx - x, kz - z) : Math.PI, t + i, { talk: 1, run: 0.6 * go, hop: 1 - go }); f.arms[1].rotation.set(-2.4 + 1.1 * back2, 0, 0.3); f.fork.rotation.x = 1.3 * back2; });
            { const f = mob[3], x = 2.55; calm(f); act(f, lerp(3.4, x, go), 0, lerp(-1, -2.8, go), lerp(Math.PI, Math.PI * 1.5, go), t + 2, { talk: 1, run: 0.4 * go, hop: 1 - go }); f.arms[1].rotation.set(-2.2 - 0.6 * sweep, 0, 0.3); f.fork.rotation.x = 0.9; f.chest.rotation.x = -0.2 * Math.max(0, sweep); }
            // 황소 한 마리는 농부를 태우고 날뛰고, 두 마리는 번갈아 들이받는다
            gallop(third, 0.8, 0.95, go ? t * 3.2 : Math.PI, t, 0.25 + 0.9 * go); third.body.rotation.x = Math.sin(t * 11) * 0.3 * go; third.root.updateMatrixWorld(true); { const f = mob[2]; calm(f); third.body.getWorldPosition(w1); act(f, go ? w1.x : 1.3, go ? w1.y + 0.35 : 0, go ? w1.z : -0.9, go ? t * 3.2 : Math.PI, t, { up: go, talk: 1, hop: 1 - go }); if (go) f.legs.forEach((l, i) => l.rotation.set(-0.5, 0, (i ? 1 : -1) * 1)); f.root.rotation.z = Math.sin(t * 11) * 0.2 * go; }
            [wild, steed].forEach((b, i) => { if (!go) { gallop(b, i ? -1.9 : 4.1, -2.4, i ? 1.1 : -1.1, t, 0.15); return; } const c = ((t - 7.5 + i * 0.5) % 1), k = i ? 1 : -1; gallop(b, MID[0] + k * (4.8 - c * 9.6), -1.35 + i * 0.3, -k * Math.PI / 2, t + i, 1); });
            steed.root.position.y = 0; steed.root.rotation.x = 0; steed.head.rotation.z = wild.head.rotation.z = 0; wild.body.rotation.z = 0;
            if (go) { for (let i = 0; i < 22; i++) { const q = (t * 1.5 + i * 0.191) % 1, b = i * 2.4 + Math.floor(t * 1.5 + i * 0.191) * 1.3; puff(i, MID[0] + Math.cos(b) * 2.1, -2.3 + Math.sin(b) * 1.5, q * 0.6, 2.4); }
              if (n >= 0) { const P = n % 2 ? v(1.9, 1.15, -3) : v(kx + Math.sin(brawl[n] * 5.5) * 0.9, 1.15, kz + Math.cos(brawl[n] * 5.5) * 0.9 - 0.2); flare(P, hitAge, 0.85 + (n % 3) * 0.2, n * 2.1); } }
          }
          // 4. 꿀을 밟고 미끄러진다
          if (t >= 11.5 && t < 15) {
            const X0 = 0.55, Z = -3.9, slip = t - SLIP, air = seg(t, SLIP, 12.9), fx = 2.45, down = seg(t, 12.9, 13.3); pool2(X0, Z, 0.75);
            mob.forEach((f, i) => { calm(f); act(f, -0.9 + i * 1.25, 0, -0.9 + (i % 2) * 0.3, Math.PI, t + i, { hop: t > SLAM ? 1 : 0.2, up: t > SLAM ? 0.9 : 0, talk: t > 12 ? 1 : 0 }); f.fork.rotation.x = 0; if (t < SLAM) f.arms[1].rotation.set(-0.3, 0, 0.3); });
            if (slip < 0) { const x = lerp(-3.4, X0, seg(t, 11.5, SLIP)); kn(x, 0, Z, Math.PI / 2, t, 1); knight.arms[1].rotation.set(-2.6, 0, 0.3); inHand(sword, knight, 1, v(-0.3, 1, 0)); drip(sword.position, w2.clone(), t); wave(t, 1); }
            else {
              const kx = lerp(X0, 1.25, ease(seg(t, SLIP, 13.1))), high = Math.sin(air * Math.PI) * 1.35; kn(kx, 0, Z, Math.PI / 2, t); knight.hip.position.y = lerp(0.42, 0.34, air) + high + Math.abs(Math.sin(down * Math.PI * 2)) * 0.12 * (1 - down); knight.hip.rotation.x = -(Math.PI * 2.5) * (1 - (1 - air) ** 1.4); knight.legs.forEach((l, i) => l.rotation.set(-0.7 - Math.sin(t * 30 + i * 2) * 0.5 * (1 - down), 0, (i ? 1 : -1) * 0.25)); knight.arms.forEach((a, i) => a.rotation.set(air < 1 ? -2 + Math.sin(t * 32 + i * 3) * 0.6 : -0.2, 0, (i ? 1 : -1) * 1.2)); wave(t, 0.6 * (1 - down));
              for (let i = 0; i < 16; i++) { const a = i * 2.4, q = slip, h = 0.1 + q * (1.8 + (i % 4) * 0.6) - 4.9 * q * q, m = drops[i]; m.visible = h > 0 && q < 1; splashMat.color.set(gooDrip); m.position.set(X0 + Math.cos(a) * q * 1.7, h, Z + Math.sin(a) * q * 1.1); m.scale.setScalar(1.25); } for (let i = 0; i < 12; i++) { const a = i * 0.52; puff(i, kx + Math.cos(a) * 0.9, Z + Math.sin(a) * 0.6, t - 12.9, 1.9); }
              if (down > 0) { const ko = t > SLAM; koEyes.forEach((g) => { g.visible = ko; }); knight.eyes.forEach((e) => { e.visible = !ko; }); stars(kx - 1.05, 0.95, Z, t, ko ? 1 : 0); }
              // 농부: 날아온 검을 잡고, 뛰어올라 내려찍는다
              const leap = seg(t, 13.55, SLAM), hop2 = Math.sin(leap * Math.PI) * 1.5, x2 = lerp(fx, 1.95, ease(leap)), win = ease(seg(t, 14.45, 14.7)); act(farmer, x2, hop2, Z, mixTurn(-Math.PI / 2, -Math.PI + 0.25, win), t, { hop: 0.7 * win, talk: t > 13 ? 1 : 0, up: 0 }); farmer.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * 0.42; }); wide(farmer, t < 13 ? 1 : 0.1);
              const got = seg(t, SLIP, 12.9); farmer.arms[1].rotation.set(t < 13.5 ? -2.7 : leap < 1 ? -3 : lerp(-1, -2.8, win), 0, 0.2); farmer.arms[0].rotation.set(leap > 0 && win < 1 ? -2.6 + 1.6 * seg(t, 13.9, SLAM) : -0.5, 0, -0.2); if (leap > 0 && leap < 1) farmer.legs.forEach((l, i) => l.rotation.set(i ? 0.9 : -0.9, 0, 0));
              if (got < 1) { const a = got * Math.PI * 7; setWeapon(sword, v(lerp(X0 - 0.2, fx - 0.2, got), lerp(1.3, 1.45, got) + Math.sin(got * Math.PI) * 1.5, Z), v(Math.sin(a), Math.cos(a), 0)); }
              else { const chop = ease(seg(t, 13.9, SLAM)), d = v(lerp(0.25, -1, chop), lerp(1, -0.34, chop), 0).lerp(v(-0.15, 1, 0), win); if (t >= 13.9 && win < 1) farmer.arms[1].rotation.x = lerp(-3, -1, chop); inHand(sword, farmer, 1, d); if (t > 13.7 && t < 14.3) { const at = (q) => { const c = ease(seg(q, 13.9, SLAM)), h = lerp(1.9, 0, seg(q, 13.8, SLAM)); return { p: v(lerp(2.2, 1.7, c), 0.95 + h * 0.8, Z), d: v(lerp(0.25, -1, c), lerp(1, -0.34, c), 0).normalize() }; }; drawTrail(swordTrail, at, Math.min(t, SLAM), 13.7, 0.3, BLADE, 0.12, 1 - seg(t, SLAM, 14.25)); } }
              flare(v(1.05, 0.72, Z - 0.25), t - SLAM, 1.7, 3); if (t > SLAM) { knight.hip.position.y += Math.sin(seg(t, SLAM, 14.3) * Math.PI) * 0.22; for (let i = 0; i < 22; i++) { const a = i * 0.29; puff(i, 1 + Math.cos(a) * (0.6 + (t - SLAM) * 2.5), Z + Math.sin(a) * (0.4 + (t - SLAM) * 1.6), t - SLAM, 2); } }
            }
          }
          // 5. 성 위의 왕관
          if (t >= 15 && t < 19) {
            const z = climb2(t), run = 1 - seg(t, 17.2, 17.35), put = ease(seg(t, 17.85, 18.3)), yes = seg(t, 18.35, 18.5); stand.visible = true; beams.rotation.y = t; beams.children[0].material.opacity = 0.55 - 0.4 * put;
            act(farmer, CASTLE, ground(z), z, t < 17.35 ? Math.PI : Math.PI, t, { run, speed: 17, talk: t < 16.6 || yes ? 1 : 0, hop: 0.5 * yes, up: put > 0 ? put : 0 }); if (t > 17.35 && !yes) { wide(farmer, 0.8); farmer.arms.forEach((a, i) => a.rotation.set(lerp(-1.2, -2.75, put), 0, (i ? -1 : 1) * 0.12)); } if (yes) { farmer.arms[1].rotation.set(-2.8, 0, 0.25); farmer.arms[0].rotation.set(0.3, 0, -0.7); }
            if (run || yes) inHand(sword, farmer, 1, run ? v(0.25, 0.8, 0.5) : v(0.1, 1, 0.05), 0);
            if (put < 1) { wear(farmer); const q = king.quaternion.clone(); king.position.lerpVectors(v(CASTLE, TOP + 1.28, -20.4), king.position.clone(), put); king.position.y += Math.sin(put * Math.PI) * 0.55 + (put ? 0 : Math.sin(t * 2.4) * 0.04 + 0.04); if (!put) { king.rotation.set(0, t * 1.2, 0); } else king.quaternion.copy(q); } else wear(farmer);
            const f = seg(t, 18.3, 18.75); if (f > 0 && f < 1) { burst.visible = true; burst.position.copy(king.position); burst.position.y += 0.2; burst.position.z -= 0.4; burst.scale.setScalar(Math.sin(f * Math.PI) * 2.6); burst.material.rotation = f * 1.5; burst.material.opacity = 1; hoop.visible = true; hoop.position.copy(king.position); hoop.scale.setScalar(0.3 + f * 2.6); hoop.material.opacity = 0.8 * (1 - f); }
            for (let i = 0; i < 12; i++) { const at = 15.1 + i * 0.17, q = climb2(at); puff(i, CASTLE + (i % 2 ? 0.15 : -0.15), q + 0.2, t - at); dust[i].position.y += ground(q); }
          }
          // 6. 고릴라 다섯 마리에게 포위당한다
          if (t >= 19 && t < 27) {
            const z = down2(t), walk = 1 - seg(t, 20.8, 20.95), stance = ease(seg(t, 22.1, 22.5)), dash = (t - DRAW) / LEG, slid = t >= DRAW + LEG * 6, landed = ease(seg(t, DRAW + LEG * 6, 24.6)); let x = 0, zz = z, turn = 0;
            if (dash > 0 && !slid) { const i = Math.floor(dash), A = legsAt[i], B = legsAt[i + 1], k = dash - i; x = lerp(A.x, B.x, k) - CASTLE; zz = lerp(A.z, B.z, k); turn = Math.atan2(B.x - A.x, B.z - A.z); } else if (slid) { x = STOP[0]; zz = STOP[1] + landed * 0.5; }
            if (t > 20.95 && t < 22) turn = Math.sin((t - 20.95) * 7) * 1.1; const up2 = ease(seg(t, 26.1, 26.4));
            act(farmer, CASTLE + x, ground(zz), zz, turn, t, { run: walk, talk: (t > 20.95 && t < 22) || t > 26.3 ? 1 : 0, speed: 13 }); if (t > 20.5 && t < 22) wide(farmer, 1); wear(farmer);
            farmer.brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * 0.5 * stance; });
            if (!stance) { farmer.arms[1].rotation.set(t > 20.9 ? -1.4 : -0.9, 0, 0.2); inHand(sword, farmer, 1, t > 20.9 ? v(Math.sin(turn) * 0.8, 0.5, Math.cos(turn) * 0.8) : v(0.18, 0.85, 0.5)); }
            else if (!slid || t < 24) { // 발도 자세: 검을 허리 뒤로 감추고 몸을 낮춘다
              farmer.hip.position.y = lerp(0.42, 0.3, stance); farmer.chest.rotation.set(0.5 * stance, 0.5 * stance, 0); farmer.head.rotation.set(-0.4 * stance, -0.45 * stance, 0); farmer.legs[0].rotation.x = -0.95 * stance; farmer.legs[1].rotation.x = 0.95 * stance; farmer.arms[1].rotation.set(0.55, 0, -0.55); farmer.arms[0].rotation.set(0.2, 0, 0.25); inHand(sword, farmer, 1, v(-Math.sin(turn) * 1 - 0.3 * Math.cos(turn), -0.12, -Math.cos(turn) + 0.3 * Math.sin(turn)));
            } else { const crouch = 1 - up2; farmer.hip.position.y = lerp(0.42, 0.28, crouch); farmer.chest.rotation.set(0.45 * crouch, -0.35 * crouch, 0); farmer.head.rotation.set(-0.35 * crouch, 0.3 * crouch, 0); farmer.legs[0].rotation.x = -1 * crouch; farmer.legs[1].rotation.x = 1 * crouch; farmer.arms[1].rotation.set(lerp(-1.5, -2.8, up2), 0, lerp(1.1, 0.2, up2)); farmer.arms[0].rotation.set(0.6 * crouch, 0, -0.5); inHand(sword, farmer, 1, v(lerp(1, 0.1, up2), lerp(0.08, 1, up2), lerp(0.35, 0.05, up2))); }
            if (dash > 0 && !slid) { farmer.root.visible = king.visible = sword.visible = false; shade.visible = true; shade.material.color.set('#ffe98a'); shade.material.opacity = 0.5 * Math.max(0, 1 - (dash % 1) * 2.5); aura.visible = true; aura.material.color.set('#ffe14a'); aura.material.opacity = 1; aura.position.set(CASTLE + x, 0.9, zz); aura.scale.setScalar(2.6); } // 너무 빨라서 안 보인다
            // 고릴라
            apes.forEach((g, i) => {
              const [gx, gz] = apeAt(i), born = 20.25 + i * 0.12, fall = seg(t, born, born + 0.3), gone = t - BOOM - i * 0.025; g.root.visible = t > born && gone < 1.45; if (!g.root.visible) return; const roar = ease(seg(t, born + 0.35, born + 0.6)), stunned = t > DRAW ? 1 : 0;
              rage(g, stunned ? DRAW + i : t + i * 0.37, roar * (stunned ? 0.35 : 1)); g.root.position.set(CASTLE + gx, lerp(7, 0, fall * fall), gz); g.root.rotation.y = Math.atan2(-gx, HUB - gz); const squash2 = fall === 1 ? 1 - Math.sin(seg(t, born + 0.3, born + 0.55) * Math.PI) * 0.25 : 1; g.root.scale.set(1.12 * (2 - squash2), 1.12 * squash2, 1.12 * (2 - squash2));
              if (fall === 1 && t < 21.7) for (let j = 0; j < 4; j++) { const a = j * 1.57 + i; puff(i * 4 + j, CASTLE + gx + Math.cos(a) * 0.8, gz + Math.sin(a) * 0.5, t - born - 0.3, 2.4); }
              if (gone > 0) { const a = Math.atan2(gz - HUB, gx), q = gone; g.root.position.set(CASTLE + gx + Math.cos(a) * q * 1.6, 0.3 + q * 7.5 - q * q * 5, gz + Math.sin(a) * q * 1.5 - q * 3.5); g.root.rotation.set(q * 9 + i, q * 7, q * 6); g.arms.forEach((m) => m.rotation.set(-2.6, 0, 0)); }
            });
            // 기 모으기 번개
            const P0 = v(CASTLE + x, 0, zz), flick = Math.floor(t * 26);
            if (t > 22.4 && dash <= 0) { const k = seg(t, 22.4, 23.3); for (let i = 0; i < 9; i++) { const a = hash(flick * 1.7 + i) * 6.283, q = 0.5 + hash(flick + i * 9.1) * 1.3 * k; zap(v(P0.x + Math.cos(a) * 0.25, 0.35 + hash(i + flick) * 1, P0.z + Math.sin(a) * 0.25), v(P0.x + Math.cos(a) * q, hash(flick * 3 + i) * 2.1 * k + 0.05, P0.z + Math.sin(a) * q), 0.014 + 0.02 * k, 0.28, flick + i * 31, 0.45 + 0.55 * hash(flick + i)); } aura.visible = true; aura.material.depthTest = false; aura.material.color.set('#ffd23a'); aura.material.opacity = 0.75 * k; aura.position.set(P0.x, 0.8, P0.z); aura.scale.setScalar(2.2 + 1.3 * k + Math.sin(t * 50) * 0.2); hoop.visible = true; hoop.position.set(P0.x, 0.8, P0.z); const h = (t * 2.2) % 1; hoop.scale.setScalar(2.3 * (1 - h) + 0.1); hoop.material.opacity = 0.7 * h * k; const gl = seg(t, 22.95, 23.3); if (gl > 0) { sword.updateMatrixWorld(true); burst.visible = true; burst.position.copy(sword.localToWorld(v(0, 0.16, 0))); burst.scale.setScalar(Math.sin(gl * Math.PI) * 1.7); burst.material.rotation = gl; burst.material.opacity = 1; } }
            // 지그재그 번개 베기. 지나간 자리는 터질 때까지 남는다
            if (dash > 0 && t < BOOM + 0.35) for (let i = 0; i < 6; i++) { const q = dash - i; if (q <= 0) break; const A = legsAt[i], B = A.clone().lerp(legsAt[i + 1], Math.min(1, q)), fresh = Math.max(0, 1 - q * 0.22), k = t < BOOM ? 0.3 + fresh * 0.7 : 1 - seg(t, BOOM + 0.1, BOOM + 0.35); zap(A, B, 0.09 + 0.2 * fresh, 0.05, i, k); zap(A, B, 0.09 + 0.12 * fresh, 0.6, flick + i * 17, k * 0.9); zap(A, B, 0.06, 1.1, flick * 2 + i * 23, k * 0.7); }
            if (dash > 0 && dash < 6) flare(legsAt[Math.min(5, Math.floor(dash))], (dash % 1) * LEG, 1.25, Math.floor(dash) * 1.9);
            if (t > 24.1 && t < BOOM) for (let i = 0; i < 3; i++) zap(v(P0.x + 0.3, 0.9, P0.z), v(P0.x + hash(flick + i) * 2 - 0.8, hash(flick * 2 + i) * 1.8, P0.z + 0.4), 0.012, 0.2, flick + i * 5, 0.7);
            // 한꺼번에 터진다
            if (t >= BOOM) { const age = t - BOOM; flare(v(CASTLE, 1.3, HUB - 0.5), age, 3.2, 1); if (age < 0.5) apes.forEach((g, i) => { const [gx, gz] = apeAt(i), c = v(CASTLE + gx, 1.15, gz), a = 0.7 + i * 1.9, d = v(Math.cos(a) * 2.1, Math.sin(a) * 1.7, 0), k = 1 - age / 0.5; zap(c.clone().sub(d), c.clone().add(d), 0.16 * k, 0.02, i, 1); zap(c.clone().add(v(d.y, -d.x, 0)), c.clone().sub(v(d.y, -d.x, 0)), 0.11 * k, 0.02, i, 1); });
              for (let i = 0; i < 22; i++) { const a = i * 0.29; puff(i, CASTLE + Math.cos(a) * (0.8 + age * 5), HUB + Math.sin(a) * (0.8 + age * 4), age, 3); } }
            const still2 = t > BOOM - 0.05 && t < BOOM + 0.16 ? Math.floor((t - BOOM + 0.05) * 20) : -1; if (still2 >= 0) { shade.visible = true; shade.material.color.set(still2 % 2 ? '#000000' : '#ffffff'); shade.material.opacity = 0.82; }
            if (up2 > 0) { const f = seg(t, 26.35, 26.8); if (f > 0 && f < 1) { burst.visible = true; burst.position.copy(king.position); burst.position.y += 0.25; burst.scale.setScalar(Math.sin(f * Math.PI) * 1.8); burst.material.rotation = f; burst.material.opacity = 1; } }
          }
          // 7. 꿀단지를 안고 집으로
          const PZ = -3.6, PX = 1;
          if (t >= 27 && t < 30) { const z = lerp(-8.6, -4.6, seg(t, 27, 29.8)), walk = 1 - seg(t, 29.7, 29.85), bob = Math.abs(Math.sin(t * 10)) * 0.07 * walk; act(farmer, 0.2, 0, z, 0, t, { run: 0.7 * walk, talk: 1, speed: 10 }); farmer.arms.forEach((a, i) => { a.rotation.set(-2.95, 0, (i ? 1 : -1) * 0.2); a.scale.set(1, 1.6, 1); a.tip.scale.y = 0.62; }); wear(farmer); honeyAt(0.2, 1.98 + bob, z - 0.05, 0, t, 1); honey.hip.rotation.x = -0.15; honey.hip.rotation.z = Math.sin(t * 10) * 0.06; }
          // 8. 미친 박사가 물약을 쏟는다
          if (t >= 30) {
            aura.material.depthTest = true;
            const evilT = t - EVIL, grow = back(ease(seg(t, EVIL, EVIL + 0.45))), size = 1 + 0.45 * grow, leapK = seg(t, 35.65, GRAB), away = t > GRAB ? (t - GRAB) ** 1.35 * 3.3 : 0, FX = -0.55, ang = seg(t, GRAB, GRAB + 0.3);
            const hx = t < 35.65 ? PX : lerp(lerp(PX, FX + 0.45, ease(leapK)), 0.5, ang), hz = t < 35.65 ? PZ : PZ - 0.35 * leapK - away, hop3 = Math.sin(leapK * Math.PI) * 0.9 + (away ? Math.abs(Math.sin(t * 12)) * 0.16 : 0); const shake = seg(t, BREAK + 0.2, EVIL) * (evilT < 0 ? 1 : 0);
            honeyAt(hx + Math.sin(t * 55) * 0.035 * shake, hop3, hz, Math.PI, t, evilT < 0 ? 1 : 1 - grow); honey.root.scale.setScalar(evilT < 0 ? 1 + 0.06 * Math.sin(t * 24) * shake : size);
            if (evilT >= 0) { crosses.forEach((g) => { g.visible = false; }); honey.eyes.forEach((e) => { e.visible = false; }); const laugh = Math.abs(Math.sin(t * 13)); grin.scale.y = 0.45 + 0.45 * laugh; honey.hip.rotation.x = -0.12 - 0.1 * laugh; honey.hip.position.y += 0.05 * laugh; honey.legs.forEach((l, i) => l.rotation.set(away ? Math.sin(t * 20 + i * Math.PI) * 1 : 0, 0, 0)); honey.arms.forEach((a, i) => a.rotation.set(t < 35.6 ? -0.3 : -2.7, 0, (i ? 1 : -1) * (t < 35.6 ? 1.3 + 0.2 * laugh : 0.25))); aura.visible = true; aura.material.color.set('#c030ff'); aura.material.opacity = 0.85; aura.position.set(hx, 0.75 * size + hop3, hz + 0.45); aura.scale.setScalar(3.1 + Math.sin(t * 9) * 0.3); }
            if (t > BREAK + 0.1) smoke(hx, 0.3 + hop3, hz + 0.1, t, seg(t, BREAK + 0.1, 33.6) * (t > GRAB ? 0.8 : 1), 0.75 + 0.5 * grow * (evilT > 0 ? 1 : 0));
            // 농부: 으쓱 → 놀람 → 왕관을 뺏기고 쫓아간다
            const robbed = t >= GRAB, shockK = t > BREAK ? 1 : 0, chase = seg(t, 36.5, 36.7); act(farmer, robbed ? lerp(FX, 0, chase) : FX, 0, robbed ? PZ - Math.max(0, t - 36.6) ** 1.2 * 1.9 : PZ, t > BREAK && !robbed ? Math.PI - 0.55 : Math.PI - 0.1, t, { talk: t > 32.4 ? 1 : 0, run: chase, hop: robbed ? 1 - chase : 0, up: robbed ? 1 : shockK * 0.35 }); if (!shockK) { farmer.arms.forEach((a, i) => a.rotation.set(0.35, 0, (i ? 1 : -1) * 0.75)); } wide(farmer, shockK);
            if (!robbed) wear(farmer); else { honey.head.updateWorldMatrix(true, false); king.visible = true; const k = ease(seg(t, GRAB, GRAB + 0.18)); wear(farmer); const from = king.position.clone(); king.position.lerpVectors(from, honey.head.localToWorld(v(0, 0.86, 0)), k); king.quaternion.copy(honey.head.getWorldQuaternion(qa)); king.scale.setScalar(1 + 0.35 * k); flare(v(FX + 0.1, 1.5, PZ - 0.45), t - GRAB, 1.1, 2); }
            // 박사
            const trip = seg(t, 31.28, 31.75), dx = lerp(4.3, 2.6, seg(t, 30, 31.3)) - 0.25 * trip; const fall = ease(trip); doc.root.visible = true; calm(doc); act3(doc, dx, 0, PZ - 0.1, -Math.PI / 2 - 0.35, t, 1 - trip); doc.hip.rotation.x = 1.45 * fall; doc.hip.position.y = lerp(doc.hip.position.y, 0.3, fall) + Math.sin(fall * Math.PI) * 0.3; if (fall === 1) doc.head.rotation.x = -0.75; doc.arms.forEach((a, i) => a.rotation.set(lerp(-2.7, -2.9, fall) + Math.sin(t * 15 + i) * 0.08, 0, (i ? 1 : -1) * 0.2)); doc.grin.scale.y = 0.3 + Math.abs(Math.sin(t * 13)) * 0.45;
            const fly2 = seg(t, 31.33, BREAK); doc.arms[1].updateWorldMatrix(true, false); if (fly2 === 0) { doc.arms[1].localToWorld(w1.set(0, -doc.arms[1].len - 0.05, 0)); flask.position.copy(w1); flask.rotation.set(0, 0, Math.sin(t * 15) * 0.12); flask.visible = true; flask.start = [w1.x, w1.y, w1.z]; } else if (fly2 < 1) { const A = [2.35, 1.9, PZ - 0.25]; flask.visible = true; flask.position.set(lerp(A[0], PX + 0.1, fly2), lerp(A[1], 1, fly2) + Math.sin(fly2 * Math.PI) * 0.85, lerp(A[2], PZ - 0.1, fly2)); flask.rotation.set(0, 0, fly2 * 8.6); }
            const spill = t - BREAK; if (spill > -0.25 && spill < 1.3) { splashMat.color.set(potion); drops.forEach((m, i) => { const a = i * 2.4, q = spill - (i % 5) * 0.03, h = 0.95 + q * (1.4 + (i % 4) * 0.6) - 4.9 * q * q; m.visible = q > 0; m.position.set(PX + Math.cos(a) * q * (0.8 + (i % 3) * 0.5), Math.max(0.04, h), PZ + Math.sin(a) * q * 1.1); m.scale.set(1.5, h > 0.04 ? 1.5 : 0.4, 1.5); }); } if (spill > 0 && spill < 0.3) { burst.visible = true; burst.position.set(PX, 0.95, PZ - 0.6); burst.scale.setScalar(1.6 + spill * 3); burst.material.rotation = 1; burst.material.opacity = 1 - spill / 0.3; }
            if (evilT > 0 && evilT < 0.7) { flare(v(PX, 0.8, PZ), evilT, 2.2, 1); for (let i = 0; i < 22; i++) { const a = i * 0.29; puff(i, PX + Math.cos(a) * (0.5 + evilT * 4), PZ + Math.sin(a) * (0.5 + evilT * 3), evilT, 2.2); } } if (t > EVIL && t < 35.6) { const fk = Math.floor(t * 20); for (let i = 0; i < 5; i++) { const a = hash(fk + i * 3) * 6.283; zap(v(PX + Math.cos(a) * 0.5, 0.3 + hash(fk + i) * 0.8, PZ + Math.sin(a) * 0.5), v(PX + Math.cos(a) * 1.5, hash(fk * 2 + i) * 2.3, PZ + Math.sin(a) * 1.2), 0.016, 0.3, fk + i * 13, 0.8); } }
            if (hz < -8.1) { honey.root.visible = aura.visible = king.visible = false; fume.forEach((m) => { m.visible = false; }); } // 카메라를 지나쳤다
            if (away) for (let i = 0; i < 22; i++) { const q = ((t * 1.7 + i * 0.137) % 1) * 0.6; puff(i, hx + (i % 2 ? 0.25 : -0.25), hz + 0.3 + q * 4, q, 1.5); }
          }
          const hurry = Math.max(t > 3 && t < 6.5 ? 0.4 : 0, t > 7.5 && t < 11.5 ? 0.3 : 0, t > SLAM && t < SLAM + 0.3 ? 0.85 : 0, t > DRAW && t < DRAW + LEG * 6 ? 0.9 : 0, t >= BOOM && t < BOOM + 0.5 ? 1 - (t - BOOM) * 2 : 0, t > 22.5 && t < DRAW ? 0.35 * seg(t, 22.5, 23.3) : 0, t > GRAB && t < 37 ? 0.45 : 0);
          lens(pos, look, t, jolt, hurry);
        }
        // 박사가 뛰는 자세
        function act3(f, x, y, z, turn, t, run) { const a = t * 15; f.root.visible = true; f.root.position.set(x, y, z); f.root.rotation.set(0, turn, 0); f.hip.position.y = 0.42 + Math.abs(Math.sin(a)) * 0.09 * run; f.chest.rotation.set(0.15 * run, 0, 0); f.head.rotation.set(-0.1, 0, Math.sin(t * 7) * 0.1); f.legs.forEach((l, i) => l.rotation.set(Math.sin(a + i * Math.PI) * 0.95 * run, 0, 0)); }
        return { pose: poseCrown, boss: knight.head, heads: { doc: [doc.head, 1.05], mob: [mob[0].head, 1.05] } };
      }
      if (kind !== 'duel') return makeCrown();
      // 검사의 기본 자세
      function act2(f, x, y, z, turn, t) { f.root.visible = true; f.root.position.set(CASTLE + x, y, z); f.root.rotation.set(0, turn, 0); f.hip.position.y = 0.42; f.chest.rotation.set(0, 0, 0); f.chest.scale.setScalar(1 + Math.sin(t * 6) * 0.012); f.head.rotation.set(0, 0, 0); }
      return { pose: poseDuel, boss: knight.head };
    }

    const headOf = { farmer: [farmer.head, 1.05], honey: [honey.chest, 1.15], boss: cast ? [cast.boss, 1.05] : null, ...cast?.heads };
    return {
      pose: cast ? cast.pose : pose,
      size: kit.size,
      ratio: (q) => gl.setPixelRatio(q),
      draw: () => gl.render(scene, camera),
      where(who) { const [obj, y] = headOf[who]; const p = obj.localToWorld(new T.Vector3(0, y, 0)).project(camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; },
      free: kit.free,
    };
  }

  // box 안에서 컷신을 틀고, 끝나거나 스킵하면 끝난다. 3D가 안 되면 오류를 던진다.
  // opts(끝에서 묻는 컷신에만): { me(kit): 나의 모습, ask(stop): hold가 됐을 때 불린다 }. 돌려주는 값: 누르고 들어가기로 했으면 true
  async function play(kind, box, beep = () => {}, opts = {}) {
    const { end: END, hold: HOLD = Infinity, lines: LINES, sound: SOUND, flashes, title: banner, warm = [] } = SCRIPTS[kind];
    const TITLES = Array.isArray(banner[0]) ? banner : [[banner[0], 99, ...banner.slice(1)]]; // [나오는 시각, 사라지는 시각, 큰 글자, 작은 글자]
    box.innerHTML = '<canvas></canvas><div class="bars"></div><p class="say" hidden></p><h2 hidden></h2><div class="flash"></div><div class="fade"></div><button class="skip">스킵 ⏭</button>';
    box.hidden = false; box.dataset.film = kind;
    const canvas = box.firstElementChild, say = box.querySelector('.say'), title = box.querySelector('h2'), fade = box.querySelector('.fade'), flash = box.querySelector('.flash');
    let show, raf, done = false, closed = false, picked = false, leap = false, choose;
    const answer = new Promise((ok) => { choose = (yes) => { picked = yes; close(); ok(); }; });
    const skipped = HOLD < Infinity ? answer : new Promise((ok) => { box.querySelector('.skip').onclick = ok; });
    if (HOLD < Infinity) box.querySelector('.skip').onclick = () => { leap = true; };
    const close = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); show?.free(); box.hidden = true; box.innerHTML = ''; };
    try {
      await Promise.race([loadLib(), skipped.then(() => { done = true; })]);
      if (done) return;
      show = kind === 'war' ? War.film(makeKit(canvas), { lite: document.body.classList.contains('lite') }) : kind === 'log' ? Logs.film(makeKit(canvas)) : Lab[kind] && (HOLD < Infinity || SCRIPTS[kind].solo) ? ((kit) => Lab[kind](kit, opts.me && opts.me(kit)))(makeKit(canvas)) : build(canvas, kind);
      let ratio = document.body.classList.contains('lite') ? .75 : Math.min(2, devicePixelRatio || 1);
      const fit = () => { if (closed) return; show.ratio(ratio); show.size(box.clientWidth, box.clientHeight); };
      fit(); addEventListener('resize', fit);
      fade.style.opacity = 1;
      if (show.ready) { fade.insertAdjacentHTML('afterend', '<p class="wait">전쟁 준비 중...</p>'); await Promise.race([show.ready(() => closed), skipped.then(() => { done = true; })]); if (done) return picked; }
      for (const t of warm) { // 처음 나오는 것들을 까만 화면 뒤에서 미리 한 번씩 그려 두면 중간에 멈칫하지 않는다
        show.pose(t); show.draw();
        await Promise.race([skipped.then(() => { done = true; }), new Promise((ok) => { setTimeout(ok); })]);
        if (done) return picked;
        if (leap) break;
      }
      box.querySelector('.wait')?.remove();
      show.pose(0); show.draw(); // 첫 화면을 준비한 뒤에 시계를 시작한다
      await Promise.race([skipped, new Promise((ok, no) => {
        let start = performance.now(), frames = 0, cue = 0, asked = false;
        const loop = () => { try { step(); } catch (err) { no(err); } };
        const step = () => {
          if (closed) return;
          if (leap) { leap = false; if (performance.now() - start < HOLD * 1000) { start = performance.now() - HOLD * 1000; cue = SOUND.length; } }
          const t = (performance.now() - start) / 1000;
          if (t >= END || !box.isConnected) return ok();
          if (t >= HOLD && !asked) { // 누르면 들어간다. 연타로 건너뛰던 손이 바로 누르지 않게 잠깐 뒤부터 받는다
            asked = true; box.querySelector('.skip').remove(); box.insertAdjacentHTML('beforeend', '<div class="ask"><b>👆 클릭해서 싸우기!</b><button class="btn alt">나중에</button></div>');
            box.querySelector('.ask button').onclick = (ev) => { ev.stopPropagation(); choose(false); };
            setTimeout(() => { if (!closed) box.querySelector('.ask').onclick = () => choose(true); }, 450); opts.ask?.(choose);
            if (closed) return;
          }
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
          const big = TITLES.find((q) => t >= q[0] && t < q[1]);
          if (big && title.dataset.at !== String(big[0])) { title.dataset.at = big[0]; title.textContent = big[2]; title.append(Object.assign(document.createElement('small'), { textContent: big[3] || '' })); }
          title.hidden = !big;
          flash.style.opacity = Math.max(0, ...flashes.map((at) => (t < at - 0.08 ? 0 : t < at + 0.04 ? 1 : 1 - (t - at - 0.04) / 0.45)));
          fade.style.opacity = Math.max(1 - t / 0.6, (t - END + 0.5) / 0.5, 0);
          raf = requestAnimationFrame(loop);
        };
        loop();
      })]);
      removeEventListener('resize', fit); return picked;
    } finally { close(); }
  }
  // 보스전처럼 직접 그리는 쪽에서 쓴다
  const open = async (canvas) => { await loadLib(); return makeKit(canvas); };
  return { play, open };
})();
