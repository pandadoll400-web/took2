// 이 브라우저에 저장한다. 계정마다 한 칸씩 쓴다. 게스트는 저장하지 않고 켜져 있는 동안만 기억한다.
// (예전에 게스트로 저장된 기록이 있으면 읽기만 한다. 가입하면 계정으로 옮겨진다)
// 계정 칸에는 서버와 맞추기 위한 메모가 붙는다. rev: 마지막으로 서버와 맞춘 번호, dirty: 아직 서버에 안 올린 변경이 있음,
// by: 마지막으로 올리려고 한 접속 번호
globalThis.Save = (() => {
  const KEY = 'deliver-or-die-2', WHO = KEY + ':who', CLEAN = { rev: 0, dirty: false, by: '' };
  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return false; } };
  const parse = (t) => { try { return JSON.parse(t); } catch { return null; } };
  const slot = (uid) => (uid ? `${KEY}:${uid}` : KEY);

  let who = null, text = null, meta = { ...CLEAN };
  function use(user) { // null이면 게스트
    who = user; write(WHO, user && JSON.stringify(user));
    text = read(slot(who?.uid));
    meta = { ...CLEAN, ...(who && parse(read(slot(who.uid) + ':m'))) };
  }
  function note(change) {
    Object.assign(meta, change);
    if (who) write(slot(who.uid) + ':m', JSON.stringify(meta));
  }
  const last = parse(read(WHO));
  use(last && typeof last.uid === 'string' && typeof last.name === 'string' ? last : null);

  return {
    use, note,
    who: () => who, meta: () => meta, text: () => text,
    load: () => parse(text),
    save(state) {
      const next = JSON.stringify(state);
      if (next === text) return true;
      text = next;
      if (!who) return true;
      if (!meta.dirty) note({ dirty: true });
      return write(slot(who?.uid), text);
    },
    // 서버에 있던 기록으로 바꾼다
    put(data, rev) { text = data; write(slot(who?.uid), text); note({ rev, dirty: false }); },
    // sent를 서버에 올렸다. 그사이에 바뀐 게 있으면 계속 dirty
    synced(sent, rev) { note({ rev, dirty: text !== sent }); },
    // 이 브라우저에서 한 번만 보여 줄 것: 첫 로그인 창, 튜토리얼
    seen: (what) => read(`${KEY}:seen:${what}`) !== null,
    see(what) { write(`${KEY}:seen:${what}`, '1'); },
    // 가벼운 모드: 'auto' | 'on' | 'off'. 이 기기에만 저장한다
    lite: () => read(`${KEY}:lite`) || 'auto',
    setLite(v) { write(`${KEY}:lite`, v); },
    clearGuest() { write(KEY, null); if (!who) text = null; },
  };
})();
