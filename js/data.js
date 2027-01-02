// 게임 밸런스는 전부 이 파일에서 바꾼다.
globalThis.DATA = (() => {
  // drop: 나무를 흔들었을 때 확률(%), order: 손님이 주문할 확률 비중
  const rarities = [
    { name: '일반', color: '#a9b8a2', value: 10, xp: 5, drop: 60, order: 50 },
    { name: '희귀', color: '#4fa3f0', value: 30, xp: 12, drop: 25, order: 30 },
    { name: '영웅', color: '#b57bf0', value: 100, xp: 35, drop: 10, order: 15 },
    { name: '전설', color: '#e79a1c', value: 400, xp: 120, drop: 4, order: 4 },
    { name: '신화', color: '#ff5c93', value: 2000, xp: 500, drop: 0.95, order: 1 },
    { name: '비밀', color: '#19e6d0', value: 0, xp: 2000, drop: 0.05, order: 0 },
  ];
  // names 순서 = 등급 순서 (일반 → 비밀)
  const biomes = [
    { id: 'green', name: '초록', level: 1, money: 1, xp: 1, sky: '#bfe8f5', ground: '#57a52f', leaf: '#22cc6c', trunk: '#8a4a28', deco: '#6fb54a',
      names: ['사과', '돌멩이', '버섯', '꿀단지', '네잎클로버', '씨앗 대왕'] },
    { id: 'fire', name: '불꽃', level: 4, money: 3, xp: 1.6, sky: '#ffcf9e', ground: '#c9694a', leaf: '#f0642e', trunk: '#5a2f28', deco: '#ffb02e',
      names: ['성냥', '고추', '양초', '모닥불', '화산', '꼬마 태양'] },
    { id: 'rot', name: '썩은', level: 8, money: 8, xp: 2.5, sky: '#cfc9a4', ground: '#8b8656', leaf: '#6d7238', trunk: '#4f4331', deco: '#5e5a35',
      names: ['썩은 바나나', '뼈다귀', '곰팡이 치즈', '쓰레기통', '묘비', '해골왕'] },
    { id: 'bolt', name: '번개', level: 13, money: 20, xp: 4, sky: '#8f8fc4', ground: '#6f6aa3', leaf: '#ffd93b', trunk: '#4a4270', deco: '#ffe979',
      names: ['건전지', '전구', '플러그', '먹구름', '번개', '테슬라 코일'] },
    { id: 'ice', name: '얼음', level: 19, money: 50, xp: 6.5, sky: '#d3f0fb', ground: '#eef8fc', leaf: '#9adcf2', trunk: '#7d92a8', deco: '#b8dfee',
      names: ['얼음 조각', '아이스크림', '눈사람', '이글루', '눈결정', '오로라 수정'] },
    { id: 'toxic', name: '방사능', level: 26, money: 130, xp: 10, sky: '#dcf0a0', ground: '#7f9a4c', leaf: '#a8f03c', trunk: '#4c5540', deco: '#c8ff4f',
      names: ['드럼통', '비커', '형광 젤리', '원자로', '원자', '핵 오리'] },
    { id: 'sea', name: '해초', level: 34, money: 350, xp: 16, sky: '#5fb9cf', ground: '#e6d49a', leaf: '#239a78', trunk: '#2f6b57', deco: '#2c9c86',
      names: ['조개', '미역', '불가사리', '잠수함', '보물상자', '크라켄'] },
    { id: 'space', name: '우주', level: 43, money: 1000, xp: 25, sky: '#231c4a', ground: '#7a6da8', leaf: '#c86be0', trunk: '#4b3d7c', deco: '#5b4f8c',
      names: ['운석', '로켓', '토성', 'UFO', '별똥별', '블랙홀'] },
  ];
  // 암흑 세계: 이어진 지형이 아니라 포탈로만 간다. 돈은 내가 연 최고 지형의 money배, 경험치는 최고 지형과 같다(logic.js의 worth)
  const dark = { id: 'dark', name: '암흑', level: 1, money: 2, xp: 1, sky: '#120a24', ground: '#574884', leaf: '#8a32d6', trunk: '#5a3a86', deco: '#d05cff',
    names: ['암흑 조각', '눈알 버섯', '그림자 유령', '저주받은 왕관', '무덤 손', '흑화 꿀단지'] };
  const lands = [...biomes, dark]; // 번호로 지형을 찾을 때는 이걸 쓴다. 암흑 세계는 맨 끝 번호
  const chars = {};
  lands.forEach((b, bi) => b.names.forEach((name, r) => {
    const id = b.id + r;
    chars[id] = { id, name, rarity: r, biome: bi };
  }));

  return {
    rarities, biomes, lands, chars,
    axes: [
      { name: '낡은 도끼', time: 3.0, price: 0, color: '#a08c74' },
      { name: '돌 도끼', time: 2.4, price: 400, color: '#8b9299' },
      { name: '철 도끼', time: 1.8, price: 12000, color: '#cfd9e0' },
      { name: '금 도끼', time: 1.2, price: 400000, color: '#ffcb3d' },
      { name: '다이아 도끼', time: 0.6, price: 15000000, color: '#66e0ee' },
    ],
    // money: 이미 있는 스킨이 또 나왔을 때 대신 받는 돈(연 최고 지형의 돈 배수에 곱한다). 농부는 처음부터 있다
    skins: [
      { id: 'farmer', name: '농부', money: 0, shirt: '#d9503f', pants: '#3f6fb5' },
      { id: 'cowboy', name: '카우보이', money: 300, shirt: '#c98a4b', pants: '#5a4634' },
      { id: 'wizard', name: '마법사', money: 900, shirt: '#6a4bc4', pants: '#4a3392' },
      { id: 'astro', name: '우주비행사', money: 3000, shirt: '#eef2f6', pants: '#c9d3dd' },
      // gem: 보석 스킨. 크리스탈 럭키블럭에서 나온다
      { id: 'crystal', name: '수정 기사', money: 300, gem: true, color: '#7fe9ff', shirt: '#b9f3ff', pants: '#3f8fd0', arm: '#d8eef8' },
      { id: 'sapphire', name: '사파이어 닌자', money: 600, gem: true, color: '#4f7dff', shirt: '#2f5fe6', pants: '#16246b', arm: '#2342a8' },
      { id: 'ruby', name: '루비 마왕', money: 1500, gem: true, color: '#ff3d6e', shirt: '#e0244f', pants: '#4a0a24', arm: '#7a1236' },
      { id: 'diamond', name: '다이아 황제', money: 4500, gem: true, color: '#e6fbff', shirt: '#f4fdff', pants: '#8fb8ff', arm: '#ffffff' },
      // myth: 0.4%만 나오는 초월 스킨. 크리스탈이 깨질 때 연출이 다르다
      { id: 'obsidian', name: '옵시디언 검사', money: 30000, gem: true, myth: true, color: '#c04dff', shirt: '#33205a', pants: '#08040f', arm: '#191028' },
    ],
    // odds: [등급, 확률%]. 해적 럭키블럭은 이제 안 판다. 전에 바닥에 나와 있던 것을 열 때만 쓴다
    lucky: { odds: [[1, 70], [2, 22], [3, 7], [4, 1]] },
    // 크리스탈 럭키블럭. price: 연 최고 지형의 돈 배수에 곱한다, odds: [스킨, 확률%]
    crystal: { price: 1600, odds: [['crystal', 49.6], ['sapphire', 30], ['ruby', 15], ['diamond', 5], ['obsidian', 0.4]], packs: [{ n: 1, off: 0 }, { n: 3, off: 0.1 }, { n: 10, off: 0.2 }] },
    // 비밀 농장(Cloud.isTester만). 값과 돈 보상은 연 최고 지형의 돈 배수에 곱한다
    farm: {
      plots: 9, every: 300, // every: 씨앗 재고가 새로 채워지는 간격(초)
      // time: 자라는 시간(초), stock: [재고 개수, 비중], gifts: 나오는 것 { p: 확률%, money | seed(n개) | rarity(그 등급의 캐릭터) | axe | skin }
      seeds: [
        { id: 'basic', name: '일반 씨앗', color: '#6fd04f', price: 60, time: 60, stock: [[0, 8], [1, 10], [2, 18], [3, 24], [4, 22], [5, 18]],
          gifts: [{ p: 45, money: 40, name: '돈 조금' }, { p: 25, money: 90, name: '돈 많이' }, { p: 15, seed: 'basic', n: 1 }, { p: 10, rarity: 1 }, { p: 4, axe: 1 }, { p: 1, skin: 'cowboy' }] },
        { id: 'year', name: '27씨앗', color: '#ffc62e', price: 900, time: 300, stock: [[0, 45], [1, 22], [2, 15], [3, 10], [4, 5], [5, 3]],
          gifts: [{ p: 40, money: 1400, name: '돈 많이' }, { p: 25, seed: 'basic', n: 3 }, { p: 18, rarity: 3 }, { p: 10, axe: 3 }, { p: 5, skin: 'wizard' }, { p: 2, skin: 'sapphire' }] },
        { id: 'admin', name: '어드민 씨앗', color: '#c04bff', price: 6000, time: 900, stock: [[0, 90], [1, 8], [2, 2]],
          gifts: [{ p: 35, money: 10000, name: '돈 대박' }, { p: 25, seed: 'year', n: 2 }, { p: 20, rarity: 4 }, { p: 8, axe: 4 }, { p: 7, skin: 'ruby' }, { p: 5, rarity: 5 }] },
      ],
      // 장비. 단계마다 값과 줄어드는 시간(비율). can: 식물마다 한 번, 남은 시간이 준다. rain: 새로 심는 식물의 시간이 준다
      gear: {
        can: { name: '물뿌리개', price: [400, 2500, 12000], cut: [0.2, 0.35, 0.5] },
        rain: { name: '스프링클러', price: [800, 5000, 25000], cut: [0.15, 0.3, 0.45] },
      },
    },
    // 재료 4개의 평균 등급(내림)별 결과 확률
    fusion: [
      [[0, 55], [1, 35], [2, 9], [3, 1]],
      [[1, 55], [2, 36], [3, 8.5], [4, 0.5]],
      [[2, 55], [3, 39], [4, 5.8], [5, 0.2]],
      [[3, 55], [4, 43], [5, 2]],
      [[4, 90], [5, 10]],
    ],
    shakeXp: 0.2, // 나무를 흔들어 얻으면 납품 경험치의 20%
    line: 5, // 줄 서는 손님 수
    secretBonus: 0.1, // 비밀 캐릭터 1종 발견마다 돈 +10%
    coinMoney: 30, // 예전에 모은 인피니티 코인 1개를 바꿔 주는 돈. 연 최고 지형의 돈 배수에 곱한다
    groundMax: 40, // 바닥에 놓일 수 있는 캐릭터 수. 넘으면 오래된 것부터 자동으로 줍는다
    // 세 개를 다 깨면(보상까지 받으면) 다음 날 밤 12시(한국 시간)에 새로 채워진다. base: 목표 횟수
    quests: [
      { id: 'shake', name: '나무 흔들기', base: 20 },
      { id: 'deliver', name: '손님에게 납품', base: 8 },
      { id: 'fuse', name: '퓨즈하기', base: 3 },
    ],
    questMoney: 100, // x 열린 지형의 돈 배수
    // 10분 특성과 미니게임. 관리자 계정이 관리자 창에서 켜면 접속한 모두에게 켜진다.
    events: {
      // mark가 있으면 캐릭터에 붙는 특성(저장할 때 쓰는 글자, 서로 달라야 한다). fall: 떨어지는 간격(초), walk: 돌아다니는 마릿수
      meteor: { name: '메테오', text: '15% 확률로 캐릭터에 떨어져서 붙어요. 2배로 팔려요', mark: 'm', color: '#ff9dfb', fall: 2.5 },
      rainbow: { name: '무지개 유성', text: '15% 확률로 캐릭터에 떨어져서 붙어요. 2배로 팔려요', mark: 'r', color: '#ffe14a', fall: 2.5 },
      extinct: { name: '멸종', text: '해골이 돌아다니다가 15% 확률로 붙여요. 2배로 팔려요', mark: 'e', color: '#9dffd8', walk: 2 },
      newyear: { name: '새해', text: '불꽃이 마구 떨어지다가 15% 확률로 붙어요. 2배로 팔려요', mark: 'n', color: '#ffd84a', fall: 1 },
      crab: { name: '꽃게', text: '꽃게가 돌아다니다가 15% 확률로 붙여요. 2배로 팔려요', mark: 'c', color: '#ff8a5c', walk: 2 },
      honey: { name: '꿀', text: '벌이 돌아다니다가 15% 확률로 꿀을 묻혀요. 2배로 팔려요', mark: 'h', color: '#ffd23b', walk: 3 },
      rip: { name: 'RIP', text: '검이 날아와서 15% 확률로 꽂혀요. 2배로 팔려요', mark: 'x', color: '#c9b8ff', fall: 2.5 },
      fuse: { name: '퓨즈 럭', text: '퓨즈에서 높은 등급이 나올 확률 2배' },
      luck: { name: '서버 럭 2배', text: '나무에서 희귀 이상이 나올 확률 2배' },
      fish: { name: '낚시', text: '낚시터가 열려요. 터치해서 캐릭터를 낚아요', mini: true },
      raid: { name: '성난 농부', text: '얼음 지형의 신화 캐릭터를 3분 안에 일반 지형으로 데려와요', mini: true, time: 180, start: '컷신 틀기' },
      log: { name: '통나무 대회', text: '컷신이 끝나면 신청을 받고, 30초 동안 나무를 베요', mini: true, time: 78, start: '컷신 틀기' },
    },
    walk: 408, // 농부가 1초에 걷는 거리(맵 가로는 400)
    // 성난 농부 미니게임. prize: [지형, 등급], lanes: 맵을 나눈 칸 수, speed: 달리는 속도, carry: 캐릭터를 들었을 때 농부 속도, every: 줄 간격(초) [처음, 끝]
    raid: { prize: [4, 4], lanes: 4, speed: 290, carry: 170, every: [2.6, 1.9], down: 1, safe: 1.5 },
    // 통나무 대회. film: 신청이 시작되는 때(초), adds: 1초마다 늘어나는 사람 수, count: 3·2·1, time: 나무 베는 시간
    // half, cut: 막대의 반쪽짜리 칸과 한 방 칸의 크기, pass: 막대가 한 번 지나가는 시간 [처음, 가장 빠를 때, 콤보마다 줄어드는 시간], chop: 다음 나무까지, stun: 빗나갔을 때
    log: { film: 16, seats: 20, adds: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2], count: 3, time: 30, half: 0.46, cut: 0.18, pass: [1.25, 0.75, 0.05], chop: 0.45, stun: 0.6,
      tops: ['니엄# 개#', '내가고자라니', '내가고자새#'] },
    traitChance: 0.15, // 캐릭터마다 특성 하나에 한 번 정한다: 이 확률로 그 캐릭터가 맞고(붙고), 아니면 다른 곳에만 떨어진다
    // 타이탄 포지 스냅: 대장장이가 walk초 걸어와서 내려치면 서버 럭과 랜덤 특성 picks개가 켜진다. show: 해골 화면(초)
    snap: { name: '타이탄 포지 스냅', text: '대장장이가 와서 서버 럭과 랜덤 특성 3개를 켜요', walk: 10, show: 3.6, picks: 3 },
    // 검사 컷신: 접속한 모두에게 나오고, wait초(컷신 길이) 뒤에 gives 특성이 같이 켜진다
    duel: { name: '검사 컷신', text: '황소 탄 검사와 싸우는 컷신이 나오고 꿀과 RIP 특성이 켜져요', wait: 25, gives: ['honey', 'rip'] },
    // 왕관 컷신: 검사 컷신의 다음 이야기. 컷신만 나오고 켜지는 특성은 없다
    crown: { name: '왕관 컷신', text: '검사 컷신 2탄이 접속한 모두에게 나와요 (컷신만)', wait: 43, gives: [] },
    // 처음 틀면 컷신이 끝날 때부터 모두에게 암흑 포탈이 계속 열려 있다
    dark: { name: '암흑 나무 컷신', text: '검사 컷신 3탄이 모두에게 나오고, 끝나면 암흑 포탈이 열려요', wait: 41, gives: [] },
    // 처음 틀면 컷신이 끝날 때부터 모두에게 암흑 세계 바닥의 구멍(연구소)이 계속 열려 있다
    lab: { name: '연구소 컷신', text: '4탄이 모두에게 나오고, 끝나면 암흑 세계에 연구소로 가는 구멍이 열려요', wait: 47, gives: [] },
    // 연구소의 케이지 다섯 개(왼쪽부터). open인 것만 처음부터 싸울 수 있다. after가 있으면 그 보스의 용액을 처음 얻었을 때 탈출하고, 그 뒤로 싸울 수 있다. color, vial: 마신 색소의 색과 잡으면 얻는 용액의 이름
    boss: {
      beasts: [
        { id: 'monkey', name: '원숭이', color: '#ffd62e', vial: '노란 용액', open: true },
        { id: 'kraken', name: '크라켄', color: '#2ec8ff', vial: '파란 용액', after: 'gorilla' },
        { id: 'dragon', name: '드래곤', color: '#ff4a3a', vial: '빨간 용액', after: 'kraken' },
        { id: 'spider', name: '거미', color: '#c04bff' }, // after가 없어서 아직 아무에게도 탈출하지 않는다. 테스트 버튼으로만 싸운다
        { id: 'gorilla', name: '고릴라', color: '#5dff5a', vial: '초록 용액', after: 'monkey' },
      ],
      // 나: 체력, 걷는 속도, 기본 공격력, 도끼 한 단계마다 더 세지는 비율, 치명타 확률, 맞은 뒤 무적(초), 한 번 때릴 때 차는 게이지, 섬력일섬의 세기
      hp: 100, speed: 5.8, power: 20, axe: 0.07, crit: 0.15, safe: 1.1, charge: 5, ult: 11, intro: 1.6,
      // body: 몸의 반지름, tall: 원숭이와 견준 키. wind: 빨간 표시가 나온 뒤 때릴 때까지(초), rest: 때린 뒤 쉬는 시간. 체력이 절반이면 모든 시간이 rage배로 짧아진다
      monkey: {
        body: 1.2, tall: 1, hp: 2000, rage: 0.88, walk: 2.2, gap: [1, 1.6], dizzy: 2.2,
        slam: { wind: 1.2, rest: 0.7, r: 1.7, dmg: 15 },
        throw: { wind: 1, rest: 0.6, n: 5, gap: 0.4, speed: 9, size: 0.52, w: 0.8, dmg: 10 },
        leap: { wind: 0.6, air: 0.75, late: 0.5, rest: 0.9, r: 1.6, wave: 3.1, dmg: 20, waveDmg: 11 },
        roll: { wind: 1, w: 1.8, len: 10, speed: 12, dmg: 16 },
      },
      // 고릴라: 바위를 던지고, 어깨로 들이받고, 가슴을 친 뒤 쿵 쿵 쿵 내려쳐서 고리를 퍼뜨린다(quake)
      gorilla: {
        body: 1.45, tall: 1.25, hp: 2400, rage: 0.86, walk: 1.9, gap: [1, 1.5], dizzy: 2.2,
        slam: { wind: 1.2, rest: 0.7, r: 2, dmg: 17 },
        throw: { wind: 1.25, rest: 0.6, n: 3, gap: 0.5, speed: 9, size: 0.72, w: 1.3, dmg: 15 },
        leap: { wind: 0.7, air: 0.8, late: 0.5, rest: 0.9, r: 1.9, wave: 3.6, dmg: 21, waveDmg: 12 },
        roll: { wind: 1, w: 2.3, len: 11, speed: 10.5, dmg: 18 },
        quake: { wind: 1.35, late: 0.55, rest: 0.8, r: [1.9, 3.5, 5.2], dmg: 14 },
      },
      jump: { time: 0.72, high: 1.5, over: 0.5 }, // 점프(크라켄전에만): 떠 있는 시간, 높이, 촉수를 넘는 높이
      // 크라켄: 바닥을 쓸고 지나가는 촉수(sweep, 점프로만 피한다), 발밑에서 솟는 촉수(rise)
      kraken: {
        body: 1.35, tall: 1.1, hp: 2400, rage: 0.87, walk: 1.6, gap: [1, 1.5], dizzy: 2.4,
        slam: { wind: 1.15, rest: 0.7, r: 1.95, dmg: 16 },
        throw: { wind: 1.1, rest: 0.6, n: 3, gap: 0.42, speed: 8.5, size: 0.62, w: 1.1, dmg: 12 },
        sweep: { wind: 1.35, speed: 11, from: 9.6, w: 0.45, dmg: 22 },
        rise: { wind: 0.95, every: 0.55, n: 4, rest: 0.6, r: 1.35, dmg: 14 },
      },
      // 드래곤: 하늘로 날아올라 레이저로 바닥을 긋는다(laser). at: 체력이 이만큼 남을 때마다, every: 안 썼으면 이 시간(초)마다
      dragon: {
        body: 1.35, tall: 1.15, hp: 2200, rage: 0.87, walk: 2.1, gap: [1, 1.5], dizzy: 2.8,
        slam: { wind: 1.15, rest: 0.7, r: 1.95, dmg: 17 },
        throw: { wind: 1.05, rest: 0.6, n: 3, gap: 0.42, speed: 9.5, size: 0.62, w: 1.1, dmg: 13 },
        roll: { wind: 1, w: 2.2, len: 11, speed: 12, dmg: 17 },
        laser: { at: [0.8, 0.55, 0.28], every: 20, up: 0.9, high: 4.4, n: 3, wind: 1.1, sweep: 0.42, rest: 0.2, down: 0.55, w: 1.7, len: 18, dmg: 10 },
      },
      // 거미: 이야기상 반드시 진다. 물기(bite)와 거미줄(web)은 체력의 절반을 깎지만 그것만으로는 죽지 않는다(체력 1에서 멈춘다). 거미도 1에서 멈춘다
      // brood(궁극기): 거미 체력이 at만큼 남거나, every초가 지나거나, low초 뒤에 내 체력이 1이면 새끼 n마리를 낳는다. birth, leap, time: 태어나는 때, 덮치는 때, 끝나는 때
      spider: {
        body: 1.35, tall: 1, hp: 3000, rage: 0.88, walk: 2.5, gap: [0.9, 1.4], dizzy: 2.2,
        slam: { wind: 1.1, rest: 0.7, r: 1.9, dmg: 14 },
        leap: { wind: 0.7, air: 0.8, late: 0.5, rest: 0.9, r: 1.7, wave: 3.2, dmg: 16, waveDmg: 10 },
        bite: { wind: 1.15, w: 2, len: 11, speed: 14, rest: 0.9, dmg: 50 },
        web: { wind: 1.1, rest: 0.6, n: 3, gap: 0.42, speed: 10, size: 0.62, w: 1.1, pull: 0.85, dmg: 50 },
        brood: { at: 0.35, every: 75, low: 20, n: 10, birth: 1.7, leap: 3.5, time: 4.7 },
      },
    },
    // odds: [등급, 확률%]. 지형은 열린 지형 중 랜덤. bite: 찌가 움직일 때까지(초), 세게 던질수록 짧다. hook: 당길 수 있는 시간(초)
    fishing: { odds: [[0, 45], [1, 30], [2, 16], [3, 7], [4, 1.8], [5, 0.2]], bite: [1, 3], hook: 1.2 },
    adminLevel: 1000, // 관리자 계정은 적어도 이 레벨에서 시작한다
    countdown: { text: 'New year AA', at: Date.parse('2027-01-01T10:00:00+09:00'), show: 0 }, // 화면 위쪽 카운트다운(한국 시간). show: 끝난 뒤 NOW! 글자를 더 보여 줄 시간(초), 0이면 바로 사라진다
    // 거래. slots: 한 사람이 올릴 수 있는 칸, ring: 신청을 기다리는 시간, lock: 물건이 바뀐 뒤 수락을 못 누르는 시간, idle: 아무 일도 없으면 취소되는 시간(초)
    trade: { slots: 8, ring: 30, lock: 3, idle: 180 },
    messageMax: 40, // 서버 전체 메세지 글자 수
    eventTime: 600, // 초. time이 따로 있는 특성은 그 시간을 쓴다
    eventBonus: 2,
    // 원래 들어 있는 코드. 관리자가 만드는 코드는 서버(codes)에 있다
    codes: { '농부': { money: 500 }, '납품': { crystal: 1 } },
    xpNeed: (level) => Math.round(110 * Math.pow(1.16, level - 1)),
  };
})();
