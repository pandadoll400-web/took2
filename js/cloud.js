// Firebase 담당: 로그인, 계정 저장, 서버 전체 기능. 화면은 건드리지 않고 hooks로 알려 준다.
// Firebase가 안 되거나 인터넷이 없어도 게임은 이 브라우저 저장으로 계속된다.
globalThis.Cloud = (() => {
  // 웹에 공개돼도 되는 값이다. 보호는 firestore.rules가 한다.
  const CONFIG = {
    apiKey: 'AIzaSyAL5_5y9nEPN8DykEXeWnZfbEQrK2LfmEQ', authDomain: 'took-456af.firebaseapp.com', projectId: 'took-456af',
    storageBucket: 'took-456af.firebasestorage.app', messagingSenderId: '652885451458', appId: '1:652885451458:web:4780d0f90de00ba7ed515b',
  };
  const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-', DOMAIN = '@took-456af.firebaseapp.com';
  const TESTERS = ['weqwxe3', '나무사장']; // 이 계정에만 테스트 버튼(크라켄, 드래곤)이 나온다. 보상이 없어서 서버 규칙은 필요 없다
  const ADMIN = 'weqwxe3'; // 이 계정에만 관리자 버튼이 나온다. 진짜 보호는 firestore.rules의 admin()
  const EVERY = 30000; // 서버에 저장하는 간격. 무료 사용량을 아낀다
  const session = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); // 이번 접속의 번호

  /* ---------- 아이디 ↔ 게임 안에서만 쓰는 가짜 이메일 ---------- */
  const cleanName = (raw) => {
    const name = String(raw).normalize('NFC').trim().toLowerCase();
    return /^[가-힣a-z0-9]{2,8}$/.test(name) ? name : null;
  };
  const cleanCode = (raw) => {
    const code = String(raw).normalize('NFC').trim().toUpperCase();
    return /^[가-힣A-Z0-9]{2,12}$/.test(code) ? code : null;
  };
  const toEmail = (name) => Array.from(new TextEncoder().encode(name), (b) => b.toString(16).padStart(2, '0')).join('') + DOMAIN;
  function toName(email) {
    const hex = String(email).split('@')[0].match(/../g) || [];
    return cleanName(new TextDecoder().decode(Uint8Array.from(hex, (h) => parseInt(h, 16)))) || '플레이어';
  }
  const ERRORS = {
    'auth/email-already-in-use': '이미 있는 아이디예요', 'auth/invalid-credential': '아이디나 비밀번호가 달라요',
    'auth/wrong-password': '아이디나 비밀번호가 달라요', 'auth/user-not-found': '아이디나 비밀번호가 달라요',
    'auth/weak-password': '비밀번호는 6자 이상이어야 해요', 'auth/too-many-requests': '너무 많이 틀렸어요. 조금 뒤에 다시 해 주세요',
    'auth/operation-not-allowed': 'Firebase에서 이메일/비밀번호 로그인이 아직 안 켜져 있어요',
    'auth/configuration-not-found': 'Firebase에서 로그인이 아직 안 켜져 있어요',
    taken: '이미 열려 있는 코드예요',
    'permission-denied': '서버가 거절했어요. Firestore와 규칙을 확인해 주세요', 'not-found': 'Firestore 데이터베이스가 아직 없어요',
  };
  const explain = (err) => ERRORS[err?.code] || '서버에 연결하지 못했어요. 인터넷을 확인해 주세요';

  let hooks, fb = null, connecting = null;
  let user = Save.who(), attached = false, kicked = false, busy = false, pushing = null, soonT, tickT = false;
  let stopSave = null, stopLive = null, stopCalls = null, starts = 0, sentUp = 0;

  const limit = (work, ms = 12000) => Promise.race([work, new Promise((_, no) => { setTimeout(() => no(new Error('시간 초과')), ms); })]);
  // Firebase 파일은 한 번만 불러온다. 실패하면 다음에 다시 해 본다.
  function connect() {
    connecting = connecting || limit((async () => {
      const [app, auth, store] = await Promise.all(['app', 'auth', 'firestore'].map((n) => import(`${SDK}${n}.js`)));
      const a = app.initializeApp(CONFIG), out = { ...auth, ...store, auth: auth.getAuth(a), db: store.getFirestore(a) };
      await out.auth.authStateReady();
      return (fb = out);
    })(), 20000).catch((err) => { connecting = null; throw err; });
    return connecting;
  }
  const saveRef = (uid) => fb.doc(fb.db, 'saves', uid), liveRef = () => fb.doc(fb.db, 'server', 'live'), codeRef = (code) => fb.doc(fb.db, 'codes', code);
  // 거래에서는 사람을 이메일 앞부분으로 구분한다. 규칙이 로그인 정보에서 바로 확인할 수 있다
  const keyOf = (name) => toEmail(name).split('@')[0], tradeRef = (id) => fb.doc(fb.db, 'trades', id), callRef = (key) => fb.doc(fb.db, 'calls', key);

  /* ---------- 계정 저장 ---------- */
  // 이 접속이 계정을 차지한다. 먼저 켠 쪽은 watch에서 알아채고 멈춘다.
  const claim = (uid) => limit(fb.runTransaction(fb.db, async (tx) => {
    const d = await tx.get(saveRef(uid));
    if (!d.exists()) return null;
    tx.update(saveRef(uid), { device: session });
    return d.data();
  }));
  // 서버 기록과 이 브라우저 기록 중 어느 쪽을 쓸지 정한다. 서버 기록을 골랐으면 true
  async function attach() {
    const { uid } = user, d = await claim(uid);
    if (user?.uid !== uid) return false;
    const m = Save.meta();
    // 이 브라우저 기록이 서버 기록에서 바로 이어진 것이면 그대로 쓰고 이어서 올린다
    const mine = !d || (Save.text() && (d.rev === m.rev || (d.rev === m.rev + 1 && d.by === m.by)));
    if (mine) { if (d) Save.note({ rev: d.rev }); } else Save.put(d.data, d.rev);
    attached = true;
    stopSave = fb.onSnapshot(saveRef(uid), (x) => {
      if (!x.metadata.fromCache && x.exists() && x.data().device !== session) kick();
    }, () => { detach(); });
    push();
    return !mine;
  }
  function detach() { attached = false; stopSave?.(); stopCalls?.(); stopSave = stopCalls = null; }
  function kick() { if (kicked) return; kicked = true; detach(); hooks.kicked(); }

  function push() {
    if (pushing) return pushing;
    if (!attached || kicked || busy || !Save.meta().dirty || !Save.text()) return Promise.resolve();
    const { uid } = user, text = Save.text(), n = ++starts;
    Save.note({ by: session });
    pushing = limit(fb.runTransaction(fb.db, async (tx) => {
      const d = await tx.get(saveRef(uid));
      if (d.exists() && d.data().device !== session) return 0;
      const rev = (d.exists() ? d.data().rev : 0) + 1;
      tx.set(saveRef(uid), { data: text, rev, by: session, device: session, at: fb.serverTimestamp() });
      return rev;
    })).then((rev) => { if (user?.uid !== uid) return; if (rev) { sentUp = n; Save.synced(text, rev); hooks.saved(); } else kick(); })
      .catch((err) => console.warn('서버 저장을 다음에 다시 해요:', err.message))
      .finally(() => { pushing = null; });
    return pushing;
  }

  /* ---------- 서버 전체 상태 ---------- */
  function watchLive() {
    if (stopLive) return;
    let first = true;
    stopLive = fb.onSnapshot(liveRef(), { includeMetadataChanges: true }, (d) => {
      if (d.metadata.fromCache || d.metadata.hasPendingWrites) return;
      hooks.live(d.exists() ? d.data() : {}, first); first = false;
    }, (err) => { stopLive = null; console.warn('서버 상태를 못 읽었어요:', err.message); });
  }
  // 나에게 온 거래 신청
  function watchCalls() {
    if (stopCalls || !attached) return;
    stopCalls = fb.onSnapshot(callRef(keyOf(user.name)), { includeMetadataChanges: true }, (d) => {
      if (!d.metadata.fromCache && d.exists()) hooks.call(d.data());
    }, (err) => { stopCalls = null; console.warn('거래 신청을 못 읽었어요:', err.message); });
  }
  const tell = async (data) => { await connect(); await limit(fb.runTransaction(fb.db, async (tx) => { tx.set(liveRef(), data, { merge: true }); })); };

  /* ---------- 켜기, 다시 시도 ---------- */
  async function tick() {
    if (tickT || busy || kicked) return;
    tickT = true;
    try {
      await connect();
      if (busy) return;
      const now = fb.auth.currentUser;
      if (user && now?.uid !== user.uid) { // 브라우저에서 로그인이 풀렸다
        detach(); user = null; Save.use(null); hooks.swap(Save.load()); hooks.notice('로그인이 풀렸어요. 다시 로그인해 주세요');
      }
      watchLive();
      if (user && !attached) { if (await attach()) { hooks.swap(Save.load()); hooks.notice('계정에 있던 최신 기록을 불러왔어요'); } } else push();
      watchCalls();
    } catch (err) { console.warn('Firebase 연결을 다음에 다시 해요:', err.message); } finally { tickT = false; }
  }
  async function idle() { while (tickT) await new Promise((r) => { setTimeout(r, 50); }); await pushing; }

  // 로그인과 가입은 끝날 때까지 busy. 그동안 게임은 저장하지 않는다(게스트 기록이 계정 칸에 섞이지 않게).
  async function enter(name, password, fresh) {
    if (busy) return;
    await Promise.race([push(), new Promise((r) => { setTimeout(r, 5000); })]); // 계정을 바꾸는 거면 지금 계정부터 올린다
    if (busy) return;
    busy = true;
    try {
      await idle(); await connect();
      const make = fresh ? fb.createUserWithEmailAndPassword : fb.signInWithEmailAndPassword;
      const { user: u } = await limit(make(fb.auth, toEmail(name), password));
      const guest = user ? null : Save.load();
      detach();
      user = { uid: u.uid, name }; Save.use(user);
      if (fresh) { if (guest) { Save.save(guest); Save.clearGuest(); } } // 하던 기록을 계정으로 옮긴다
      try { await attach(); } catch (err) {
        if (!fresh && !Save.text()) { // 기록을 못 불러왔는데 새 게임을 시작시키면 안 된다
          user = null; Save.use(null); await fb.signOut(fb.auth).catch(() => {}); throw err;
        }
        console.warn('서버 저장은 다음에 다시 해요:', err.message);
      }
      hooks.swap(Save.load()); watchCalls();
    } finally { busy = false; }
    push();
  }

  return {
    cleanName, cleanCode, toEmail, toName, explain,
    start(h) {
      hooks = h; tick(); setInterval(tick, EVERY); addEventListener('online', tick);
      document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
    },
    user: () => user, busy: () => busy, frozen: () => busy || kicked,
    saved: () => attached && !Save.meta().dirty, online: () => attached,
    push, soon() { clearTimeout(soonT); soonT = setTimeout(push, 2000); }, // 중요한 순간에 부른다
    login: (name, pw) => enter(name, pw, false),
    signup: (name, pw) => enter(name, pw, true),
    async logout() {
      if (busy) return;
      await idle(); await Promise.race([push(), new Promise((r) => { setTimeout(r, 5000); })]);
      busy = true;
      try {
        detach(); user = null; Save.use(null);
        if (fb) await fb.signOut(fb.auth).catch(() => {});
        hooks.swap(Save.load());
      } finally { busy = false; }
    },
    isAdmin: () => user?.name === ADMIN,
    isTester: () => TESTERS.includes(user?.name),
    // 관리자가 만든 코드. { char: 보상 캐릭터, live: 열려 있음, at: 만든 시각 }. 삭제하면 live만 꺼서 SOLD OUT을 보여 준다
    async readCode(code) {
      await connect();
      const d = await limit(fb.getDoc(codeRef(code)));
      return d.exists() ? d.data() : null;
    },
    async listCodes() {
      await connect();
      const all = await limit(fb.getDocs(fb.collection(fb.db, 'codes')));
      return all.docs.map((d) => ({ code: d.id, ...d.data() })).sort((a, b) => b.live - a.live || b.at - a.at);
    },
    async makeCode(code, char) {
      await connect();
      await limit(fb.runTransaction(fb.db, async (tx) => {
        const d = await tx.get(codeRef(code));
        if (d.exists() && d.data().live) throw Object.assign(new Error('이미 있음'), { code: 'taken' });
        tx.set(codeRef(code), { char, live: true, at: Date.now() });
      }));
    },
    async endCode(code) {
      await connect();
      await limit(fb.runTransaction(fb.db, async (tx) => { tx.update(codeRef(code), { live: false }); }));
    },
    /* 거래: trades/{id} = { who: [신청한 사람, 받은 사람], state: ask → open → done 또는 off, give0/give1: 올린 물건(JSON), ok0/ok1: 수락, n: 바뀔 때마다 +1 } */
    keyOf, nameOf: (key) => toName(key + DOMAIN),
    // 지금 기록이 서버에 정말 저장될 때까지 기다린다. 실패하면 false
    async sure() {
      const need = starts + 1;
      for (let i = 0; i < 3; i++) {
        await push();
        if (sentUp >= need || (attached && !Save.meta().dirty)) return true;
        if (!attached || kicked || busy) return false;
      }
      return false;
    },
    async callTrade(name) {
      await connect();
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''), me = keyOf(user.name), to = keyOf(name);
      await limit(fb.runTransaction(fb.db, async (tx) => {
        tx.set(tradeRef(id), { who: [me, to], state: 'ask', give0: '[]', give1: '[]', ok0: false, ok1: false, n: 0 });
        tx.set(callRef(to), { from: me, trade: id, at: Date.now() });
      }));
      return id;
    },
    async readTrade(id) { await connect(); const d = await limit(fb.getDoc(tradeRef(id))); return d.exists() ? d.data() : null; },
    watchTrade: (id, cb) => fb.onSnapshot(tradeRef(id), { includeMetadataChanges: true }, (d) => { if (!d.metadata.fromCache && !d.metadata.hasPendingWrites && d.exists()) cb(d.data()); },
      (err) => { console.warn('거래를 못 읽었어요:', err.message); cb(null); }),
    // edit(지금 거래)가 돌려준 것만 바꾼다. null이면 안 바꾼다. 결과: { trade: 마지막 모습, changed }
    async editTrade(id, edit) {
      await connect();
      return limit(fb.runTransaction(fb.db, async (tx) => {
        const d = await tx.get(tradeRef(id)), now = d.data(), change = now && edit(now);
        if (!change) return { trade: now || null, changed: false };
        const next = { ...change, n: now.n + 1 };
        tx.update(tradeRef(id), next);
        return { trade: { ...now, ...next }, changed: true };
      }));
    },
    sendMessage: (text) => tell({ message: { id: Date.now(), text } }),
    // 스냅(과 검사 컷신): wait(ms) 뒤에 대장장이가 내려친다. 같이 켜지는 특성은 on이 스냅과 같다
    sendSnap(ids, wait, ms, key = 'snap') {
      const on = Date.now(), end = on + wait + ms;
      return tell({ events: { [key]: { on, end: on + wait }, ...Object.fromEntries(ids.map((id) => [id, { on, end }])) } });
    },
    endSnap(ids, key = 'snap') { const on = Date.now(); return tell({ events: Object.fromEntries([key, ...ids].map((id) => [id, { on, end: 0 }])) }); },
    sendEvent: (id, ms) => tell({ events: { [id]: { on: Date.now(), end: ms ? Date.now() + ms : 0 } } }),
  };
})();
