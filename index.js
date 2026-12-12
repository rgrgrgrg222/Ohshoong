// 오슝: my own anonymous open chat about the work, an anonymous question box, other people's rooms, and a book of everyone I've met.
// prompt.js = what the model reads, this file = SillyTavern wiring and the screen.
import { TYPES, typeKo, KINDS, rankOf, START, SYS, WORLD, VOICE, TAG, samplesBlock, textureBlock, wrap, profileBlock, casting, recruit, chat, spyStart, pushAsk, pushAnswer, captureTweet, visitStart, visitChat } from './src/prompt.js';

const KEY = 'oshung';
const ctx = () => globalThis.SillyTavern.getContext();
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (msg, kind = 'info') => { try { globalThis.toastr?.[kind]?.(msg, '오슝'); } catch (e) { /* optional */ } };
const uid = () => Math.random().toString(36).slice(2, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); };
const num = (n) => Number(n || 0).toLocaleString('ko-KR');
const rid = () => `u${Math.random().toString(36).slice(2, 8)}`;
const HANDLE = /@([A-Za-z0-9_]{2,20})/;
const COST = { reveal: 30, badBan: 20, spyWin: 50, spyMiss: 10, nick: 10, invite: 10 };
const FULL = 14;   // members sent to the model with a full line; the rest of a big room go as one short mention each
// made-up guest names for someone else's room
const GUEST = ['새벽세시', '빵', '마감도망중', '고양이발', '잠안옴', '복숭아', '감자칩', '구석', '눈팅', '퇴근하고싶다'];
const guestName = () => GUEST[Math.floor(Math.random() * GUEST.length)];

const ui = { react: '', reply: null, undo: null, stop: null, asking: false, older: 0, dia: null, attach: false, attKind: 'photo', nick: false, open: false, tab: 'room', busy: '', typing: false, sheet: '', pick: '', inputs: {}, gear: false, arm: '', more: new Set() };

// ---------- saved data ----------
function cfg() {
    const s = (ctx().extensionSettings[KEY] ??= {});
    if (s.preset === undefined) s.preset = true;
    return s;
}
const saveCfg = () => { try { ctx().saveSettingsDebounced(); } catch (e) { /* later */ } };
const hasChat = () => { try { return !!ctx().getCurrentChatId?.(); } catch (e) { return false; } };
const newRoom = () => ({ topic: '', allow: '', deny: '', ships: '', rival: '', note: '', fee: 0, feeAt: -99, lv: { amount: 3, people: 3, aggro: 2, harsh: 2 }, log: [], turn: 0, events: [] });
const ready = new WeakSet();
function meta() {
    const md = ctx().chatMetadata;
    if (!md || !hasChat()) return null;
    const m = (md[KEY] ??= {});
    if (ready.has(m)) return m;
    m.me ??= { nick: ctx().name1 || '나', handle: 'me', bio: '', followers: 120, following: 80, kinds: ['작품팬'], fave: '', acct: '', secret: '' };
    if (!m.me.kinds) { m.me.kinds = ['작품팬']; m.me.fave ??= ''; m.me.acct = [m.me.acct, m.me.tweet].filter(Boolean).join(' / '); delete m.me.role; delete m.me.tweet; }   // the older profile
    m.dia ??= 100; m.cast ??= []; m.room ??= newRoom(); m.push ??= []; m.pushNote ??= ''; m.visit ??= null; m.visitNote ??= ''; m.spy ??= null;
    m.room.lv ??= newRoom().lv;
    if (m.cast.some((c) => !c.id)) { m.cast = []; m.room.log = []; m.spy = null; }   // members from the old IP version
    if (m.visit && !m.visit.me) m.visit = null;
    for (const p of m.push) { if (p.th) { p.a = p.th.find((x) => x.me)?.t ?? ''; delete p.th; } if (p.cs) { if (p.cs.length && !p.re) p.re = p.cs.map((t) => ({ n: '', t })); delete p.cs; } p.a ??= ''; }
    ready.add(m);
    return m;
}
const saveMeta = () => { try { ctx().saveMetadataDebounced?.(); } catch (e) { /* later */ } };
const byId = (id) => meta()?.cast.find((c) => c.id === id);
function addDia(n, why) {
    const m = meta(); if (!m || !n) return;
    m.dia = Math.max(0, m.dia + n);
    if (why) toast(`${n > 0 ? '+' : ''}${n}💎 ${why}`, n > 0 ? 'success' : 'warning');
}

// ---------- names ----------
const plainName = (c) => c?.name || (c?.id ? `@${c.id}` : '?');
function shown(c) {   // during the spy game everyone is a number
    const s = meta()?.spy;
    if (s && !s.done && c) return String(s.nums[c.id] ?? (s.nums[c.id] = String(Math.floor(Math.random() * 9000 + 1000))));
    return plainName(c);
}
const rank = (n) => { const r = rankOf(n); return `<span class="osh-rank" title="${r[2]} · ${num(n)}챗">${r[1]}</span>`; };   // 0️⃣ brand new … 5️⃣ veteran
const dots = (n) => (n > 0 ? `<span class="osh-dots">${'●'.repeat(Math.min(5, n))}${n > 5 ? `<em>+${n - 5}</em>` : ''}</span>` : '');

// ---------- model calls ----------
function plain(s) { return String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/[ \t]+/g, ' ').trim(); }
function clean(t) {
    let s = String(t ?? '').replace(/<think(ing)?>[\s\S]*?<\/think(ing)?>/gi, '').replace(/\r/g, '');
    const at = s.toLowerCase().lastIndexOf(`<${TAG}>`);   // only what is inside our tag, when the model used it
    if (at >= 0) s = s.slice(at + TAG.length + 2).split(new RegExp(`</${TAG}>`, 'i'))[0];
    return s.replace(/```[a-z]*\n?/gi, '').trim();
}
function tidy(s) { let t = String(s ?? '').replace(/\*\*/g, '').trim(); if (/^["“][^"“”]*["”]$/.test(t)) t = t.slice(1, -1).trim(); return t; }
function story(n = 30, max = 9000) { return (ctx().chat ?? []).filter((x) => !x.is_system && x.mes).slice(-n).map((x) => `${x.name}: ${plain(x.mes)}`).join('\n').slice(-max); }
// every line as { k: tag or speaker, v: text }
function lines(text) {
    const out = [];
    for (const l of clean(text).split('\n')) {
        const mm = l.match(/^\s*(?:[-*•]\s*)?(?:\*\*)?([^:：\n]{1,40}?)(?:\*\*)?\s*[:：]\s*(.*)$/);
        if (mm) out.push({ k: tidy(mm[1]), v: tidy(mm[2]) });
        else if (out.length && l.trim() && !/^(MEMBER|SYS|FLAG|NOTE|ROOM|REACT|VOTE)/i.test(out.at(-1).k)) out.at(-1).v += ` ${l.trim()}`;
    }
    return out.filter((x) => x.v);
}
const cols = (v) => v.split('|').map((x) => tidy(x));
// what has arrived so far of a streamed answer: only whole lines inside our tag
function live(t) {
    const s = String(t ?? '').replace(/<think(ing)?>[\s\S]*?<\/think(ing)?>/gi, '').replace(/\r/g, '');
    if (/<think(ing)?>/i.test(s)) return '';
    const at = s.toLowerCase().lastIndexOf(`<${TAG}>`); if (at < 0) return '';
    const body = s.slice(at + TAG.length + 2), end = body.search(new RegExp(`</${TAG}>`, 'i'));
    return end >= 0 ? body.slice(0, end) : body.slice(0, body.lastIndexOf('\n') + 1);
}
async function gen(task, note, withProfile = true, onText = null) {
    ui.asking = true;
    try { return await ask(task, note, withProfile, onText); } finally { ui.asking = false; ui.stop = null; }
}
async function ask(task, note, withProfile, onText) {
    const c = ctx(), quiet = !!cfg().preset, m = meta();
    const extra = String(note ?? '').trim() ? `EXTRA INSTRUCTIONS FROM THE USER (they override the style rules above; keep the output format):\n${note.trim()}` : '';
    const own = profile();
    const parts = [WORLD, VOICE, samplesBlock(cfg().samples) || textureBlock(), withProfile ? profileBlock(m.me) : '', task, extra];
    if (quiet && !own) return clean(await within(c.generateQuietPrompt({ quietPrompt: wrap(parts, true) }), 180000));
    const ch = c.characterId !== undefined ? c.characters?.[c.characterId] : null;
    const head = [ch && `MAIN CHARACTER OF THE WORK (${c.name2}):\n${plain([ch.description, ch.personality].filter(Boolean).join('\n')).slice(0, 3000)}`, `THE WORK SO FAR (latest part):\n${story()}`].filter(Boolean).join('\n\n');
    const prompt = `${head}\n\n${wrap(parts, false)}`;
    if (!own) return clean(await within(c.generateRaw({ systemPrompt: SYS, prompt, trimNames: false }), 180000));
    // 오슝's own connection: a saved connection profile, so the main chat's API is left alone. Reply length follows that profile's preset.
    const stop = new AbortController(); ui.stop = () => stop.abort();
    const len = own.preset ? undefined : (Number(c.chatCompletionSettings?.openai_max_tokens) || undefined);
    const send = (stream) => c.ConnectionManagerRequestService.sendRequest(own.id, [{ role: 'system', content: SYS }, { role: 'user', content: prompt }], len, { signal: stop.signal, stream });
    if (onText) {
        let text = '', any = false;
        try {
            const res = await within(send(true), 180000);
            if (typeof res !== 'function') return clean(typeof res === 'string' ? res : res?.content);
            await within((async () => { for await (const part of res()) { any = true; text = String(part?.text ?? ''); onText(live(text)); } })(), 300000);
            if (text.trim()) return clean(text);
        } catch (e) {
            if (any || stop.signal.aborted) { stop.abort(); throw e; }   // cut off part-way. Otherwise this connection cannot stream: ask the plain way below
        }
    }
    const got = await within(send(false), 180000);
    return clean(typeof got === 'string' ? got : got?.content);
}
// connection profiles 오슝 can use on its own
function profiles() { try { return ctx().ConnectionManagerRequestService.getSupportedProfiles() ?? []; } catch (e) { return []; } }
const profile = () => (cfg().profile ? profiles().find((p) => p.id === cfg().profile) : null);
function stopGen() {
    if (!ui.busy) return;
    ui.stopped = true;   // whatever has already arrived is shown at once
    if (!ui.asking) return;
    try { ui.stop ? ui.stop() : ctx().stopGeneration?.(); } catch (e) { /* nothing to stop */ }
}
function blocked() {
    if (ui.busy) { toast('지금 쓰는 중이에요. 잠깐만요.'); return true; }
    if (!profile() && document.body.dataset.generating === 'true') { toast('본 채팅 답장이 끝나면 눌러 주세요.'); return true; }
    return false;
}
async function run(key, fn) {
    if (blocked()) return false;
    ui.busy = key; ui.stopped = false; ui.stop = null; ui.chat = ctx().getCurrentChatId?.(); render();
    let ok = true;
    try { await fn(); } catch (e) { ok = false; console.error('[오슝]', e); if (!ui.stopped) toast('응답을 못 받았어요. 한 번 더 눌러 주세요.', 'error'); }
    ui.busy = ''; ui.typing = false; ui.flow = false; ui.stop = null; ui.asking = false; saveMeta(); render();
    return ok;
}
const take = (k) => String(ui.inputs[k] ?? '').trim();
const drop = (...ks) => ks.forEach((k) => delete ui.inputs[k]);

// MEMBER: @handle | name | type | pub ko | pub en | secret ko | secret en | main account | activity
const none = (v) => (/^\s*(-|none|없음)?\s*$/i.test(v ?? '') ? '' : v);
const handleOf = (v) => String(v ?? '').match(HANDLE)?.[1] ?? String(v ?? '').match(/^\s*([A-Za-z0-9_]{2,20})\s*$/)?.[1] ?? '';
function member(v, list) {
    const [h, name, type0, pub, pubEn, sec, secEn, alt, act] = cols(v);
    const type = String(type0 ?? '').toLowerCase().match(/[a-z]+/)?.[0] ?? '';
    let id = handleOf(h) || rid();
    while (list.some((c) => c.id === id)) id = `${id}_${Math.floor(Math.random() * 9)}`;
    const c = { id, name: (name && name !== '-' ? name : `@${id}`).slice(0, 24), type: TYPES[type] ? type : 'fan', pub: pub || '', pubEn: pubEn || pub || '', sec: none(sec), secEn: none(secEn) || none(sec), alt: handleOf(alt), cnt: START[String(act ?? '').toLowerCase().trim()] ?? 2, dots: 0, flags: [], banned: false, muteUntil: 0, revealed: false };
    list.push(c);
    return c;
}
// who said a line: "@handle", or a display name we already know
function speaker(k, list) {
    const h = handleOf(k);
    const known = h && list.find((c) => c.id === h);
    if (known) return known;
    if (h && k.includes('@')) return h;   // a stray label like "Note:" is not a new person
    const name = k.replace(/^👑\s*/, '').trim();
    return list.find((c) => c.name === name) ?? null;
}
// every message gets a number so members can react to it (#12)
function number(box, list) { for (const x of list) if (!x.sys && !x.n) x.n = (box.seq = (box.seq || 0) + 1); }
const EMO = ['👍', '😂', '😢', '❤️', '🔥', '👀'];
const attText = (a) => (a ? `[${a.kind === 'link' ? '링크' : '사진'}: ${a.d}] ` : '');
function addReact(list, n, e) {
    const x = list.find((y) => y.n === Number(n)); if (!x || !e) return;
    x.re ??= {}; x.re[e] = (x.re[e] || 0) + 1;
}
// every emoji in a string, whole (skin tones and joined ones kept together); no fixed set
const emojis = (v) => (String(v ?? '').match(/\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*|\p{Regional_Indicator}{2}/gu) ?? []).slice(0, 8);
const mineOf = (x) => x.mine ?? (x.my ? [x.my] : []);
// Lines come in one by one, like a live chat. The queue can be fed while it is still showing, so a streamed answer starts
// scrolling before the model has finished; the dots stay up while more is on the way.
function pump(list, box) {
    const q = []; let closed = false, wake = null, last = '';
    ui.flow = true; ui.typing = true; render();
    const loop = (async () => {
        for (;;) {
            if (!q.length) { if (closed) break; await new Promise((r) => { wake = r; }); continue; }
            const x = q.shift();
            const watching = ui.open && !ui.stopped && ctx().getCurrentChatId?.() === ui.chat;   // nobody watching: no need to act it out
            if (x.react) { addReact(list, x.react, x.e); if (watching) { render(); await sleep(70); } continue; }
            if (watching) {
                const who = x.sys ? '' : x.host ? 'HOST' : x.id;
                let ms = Math.min(620, 150 + String(x.t).length * 14) * (0.7 + Math.random() * 0.6);
                if (who && who === last) ms *= 0.55;   // the same person typing on
                if (q.length > 4) ms *= 0.5;           // falling behind what has arrived: catch up
                last = who; ui.typing = true; render(); await sleep(ms);
            }
            list.push(x); if (box) number(box, [x]);
            ui.typing = watching && (q.length > 0 || !closed); render();
        }
    })();
    return {
        push(x) { q.push(x); if (wake) { wake(); wake = null; } },
        async done() { closed = true; if (wake) { wake(); wake = null; } await loop; ui.flow = false; ui.typing = false; if (list.length > 500) list.splice(0, list.length - 500); },
    };
}
async function stream(list, items, box) { const q = pump(list, box); for (const x of items) q.push(x); await q.done(); }

// ---------- my room ----------
function openRoom() {
    const m = meta(), r = m.room;
    if (!r.topic) r.topic = take('topic0');
    if (!r.topic) return toast('방 주제를 먼저 써 주세요.');
    const here = m.cast.filter((c) => !c.banned);
    if (r.locked && !here.length) return toast('고정방은 도감에서 사람을 먼저 만들어 넣어 주세요.');
    drop('topic0');
    run('room', async () => {
        // a fixed room, or a room whose people are already here, opens with them; otherwise a crowd is invented around the ones I made
        if (!r.locked && !here.some((c) => !c.mine)) {
            const got = lines(await gen(casting(r, 6 + r.lv.people * 2), r.note)).filter((x) => /^MEMBER$/i.test(x.k));
            for (const x of got) member(x.v, m.cast);
        }
        if (!m.cast.some((c) => !c.banned)) throw new Error('no members');
        r.log.push({ sys: true, t: `방이 열렸어요 · ${r.topic}` });
        await turn(null);
    });
}
const logLine = (x, who) => (x.sys ? `SYS: ${x.t}` : x.poll ? `#${x.n} POLL by the owner: ${x.q} (${x.opts.map((o, i) => `${i + 1}) ${o.t}`).join(' ')})` : `#${x.n} ${who(x)}${x.rp ? ` (replying to #${x.rp})` : ''}: ${attText(x.att)}${x.t}${x.re ? ` [reactions ${Object.entries(x.re).map(([e, c]) => `${e}${c}`).join(' ')}]` : ''}`);
// What I say can point at the roleplay itself: "11번 챗" or "#11" by number, or a phrase in quotes that is looked up in the chat
// (newest first) and, failing that, in whatever a summary extension has put into the prompt.
function pointAt(text) {
    const c = ctx(), chat = c.chat ?? [], t = String(text ?? '');
    const live = (i) => chat[i] && !chat[i].is_system && chat[i].mes;
    const n = t.match(/#(\d{1,5})|(\d{1,5})\s*번\s*(?:째\s*)?(?:챗|채팅|메시지|메세지|글)/);
    if (n && live(Number(n[1] ?? n[2]))) { const id = Number(n[1] ?? n[2]); return { id, q: '', text: `${chat[id].name}: ${plain(chat[id].mes).slice(0, 1500)}` }; }
    const q = (t.match(/["“”'‘’「『]([^"“”'‘’」』]{2,40})["“”'‘’」』]/)?.[1] ?? '').trim(), low = q.toLowerCase();
    if (!q) return null;
    for (let id = chat.length - 1; id >= 0; id--) {
        if (!live(id)) continue;
        const body = plain(chat[id].mes), at = body.toLowerCase().indexOf(low);
        if (at >= 0) return { id, q, text: `${chat[id].name}: ${body.slice(Math.max(0, at - 500), at + 1000)}` };
    }
    for (const x of Object.values(c.extensionPrompts ?? {})) {   // not in the chat itself: a summary may still have it
        const body = plain(x?.value), at = body.toLowerCase().indexOf(low);
        if (at >= 0) return { id: -1, q, text: body.slice(Math.max(0, at - 500), at + 1000) };
    }
    return null;
}
// scroll the roleplay to a message and flash it; older messages SillyTavern has not loaded cannot be reached
function jump(id, quiet) {
    const el = document.querySelector(`#chat .mes[mesid="${Number(id)}"]`);
    if (!el) { if (!quiet) toast('그 챗은 아직 화면에 안 불러와져 있어요. 채팅 맨 위에서 더 불러오면 갈 수 있어요.'); return; }
    if (!ui.dock) close();
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('osh-hit'); setTimeout(() => el.classList.remove('osh-hit'), 1800);
}
// How much comes back is decided by how I am using the room, not by a setting:
// I say something -> a short burst (shorter still for a short line), so the back-and-forth is quick;
// I only watch -> longer, and longer again each time I keep watching.
function pace(box, text, people) {
    box.peeks = text != null ? 0 : (box.peeks || 0) + 1;
    if (people <= 3) return text != null ? '2-4' : '4-7';
    if (text != null) return text.length < 15 ? '2-4' : text.length < 60 ? '3-6' : '5-8';
    return ['6-9', '9-13', '13-17'][Math.min(box.peeks, 3) - 1];
}
// Memory: each turn the model leaves a few short notes (never shown). They ride along on later turns, so people keep their takes,
// remember what I claimed, and the room keeps its in-jokes long after the lines themselves have scrolled out of the 50 the model sees.
const stack = (list, v, max) => { const t = String(v ?? '').trim().slice(0, 160); return !t || list.includes(t) ? list : [...list, t].slice(-max); };
function remember(m, k, v) {
    const r = m.room;
    if (k === 'ROOM') { r.lore = stack(r.lore ?? [], v, 8); return; }
    const [who, what] = cols(v);
    if (/^@?owner$/i.test(who)) { r.said = stack(r.said ?? [], what, 6); return; }
    const c = byId(handleOf(who)); if (c) c.notes = stack(c.notes ?? [], what, 3);
}
// who gets a full line this turn: recent speakers, anyone with a status, the spy; the rest are filled at random
function split(m) {
    const r = m.room, here = m.cast.filter((c) => !c.banned), gone = m.cast.filter((c) => c.banned);
    if (here.length <= FULL) return { cast: here, lurkers: [], gone };
    const hot = new Set();
    for (const x of r.log.slice(-40).reverse()) if (x.id) hot.add(x.id);
    const score = (c) => (hot.has(c.id) ? 3 : 0) + (c.spy || c.dots || c.muteUntil > r.turn ? 2 : 0) + Math.random() * 2;
    const order = [...here].sort((a, z) => score(z) - score(a));
    return { cast: order.slice(0, FULL), lurkers: order.slice(FULL), gone };
}
async function turn(text, att, rp) {
    const m = meta(), r = m.room, me = m.me;
    const len = (ctx().chat ?? []).length;
    if (r.seen != null && len > r.seen) r.events.push(`The work has moved on: ${len - r.seen} new message(s) of the story since this room last talked. Those who have read the newest part react to it first and check it against what they predicted or claimed before; one or two are not caught up yet and dodge spoilers.`);
    r.seen = len;
    const ref = text != null ? pointAt(text) : null;
    if (text != null) r.log.push({ me: true, t: text, att, rp: rp || undefined, ref: ref ? { id: ref.id, q: ref.q } : undefined });
    if (ref && ref.id >= 0 && ui.dock) jump(ref.id, true);
    number(r, r.log);
    r.feeChanged = r.turn - r.feeAt <= 1;
    const log = r.log.slice(-50, text != null ? -1 : undefined).map((x) => logLine(x, (y) => (y.me ? 'OWNER' : `@${y.id}`))).join('\n');
    const spy = m.spy && !m.spy.done ? { id: m.spy.id, what: m.spy.whatEn } : null;
    const pollItem = r.log.find((x) => x.poll && x.open);
    const poll = pollItem ? { n: pollItem.n, q: pollItem.q, opts: pollItem.opts.map((o) => ({ t: o.t, c: o.v.length })) } : null;
    const myLine = text != null ? `${rp ? `(replying to #${rp}) ` : ''}${attText(att)}${text}` : null;
    const q = pump(r.log, r), talked = new Set(), find = (h) => m.cast.find((c) => c.id === handleOf(h));
    let flagged = false, seen = 0;
    const one = (x) => {
        const k = x.k.toUpperCase();
        if (k === 'MEMBER') { if (r.locked) return; const c = member(x.v, m.cast); q.push({ sys: true, t: spy ? '누군가 들어왔어요' : `${plainName(c)}님이 들어왔어요` }); return; }
        if (k === 'SYS') return q.push({ sys: true, t: x.v });
        if (k === 'NOTE' || k === 'ROOM') return remember(m, k, x.v);
        if (k === 'FLAG') { const [h, why] = cols(x.v); const c = find(h); if (c && !flagged && c.flagAt !== r.turn - 1) { flagged = true; c.flagAt = r.turn; c.dots += 1; c.flags = [...c.flags, why || '규칙 위반'].slice(-3); } return; }   // one red dot a turn, never the same person twice running
        if (k === 'REACT') { const [n, e] = cols(x.v); for (const emo of emojis(e)) q.push({ react: n.replace(/\D/g, ''), e: emo }); return; }
        if (k === 'VOTE') { const [h, o] = cols(x.v); const c = find(h), opt = pollItem?.opts[parseInt(o, 10) - 1]; if (c && opt && !pollItem.opts.some((y) => y.v.includes(c.id))) opt.v.push(c.id); return; }
        if (k === 'OWNER' || x.k.startsWith('👑') || x.k === me.nick || (me.handle && handleOf(x.k) === me.handle)) return;   // never a line in my name
        let c = speaker(x.k, m.cast); if (!c) return;
        if (typeof c === 'string') { if (r.locked) return; c = member(`@${c} | - | fan | - | a passer-by | - | - | - | new`, m.cast); }
        if (c.banned || c.muteUntil > r.turn) return;
        c.cnt = (c.cnt || 0) + 1; talked.add(c.id);
        q.push({ id: c.id, t: x.v });
    };
    const feed = (all, upto) => { for (; seen < upto; seen++) one(all[seen]); };
    try {
        let raw = null;
        const task = chat({ room: r, ...split(m), log, myText: myLine, myName: me.nick, myN: text != null ? r.log.at(-1).n : 0, nextN: (r.seq || 0) + 1, turn: r.turn, events: r.events, spy, poll, pointed: ref, lore: r.lore ?? [], said: r.said ?? [], count: pace(r, text, m.cast.filter((c) => !c.banned).length) });
        // while it streams, the newest line is held back: the next line may still belong to it
        try { raw = await gen(task, r.note, true, (part) => { const all = lines(part); feed(all, all.length - 1); }); } catch (e) { if (!talked.size) throw e; }   // cut off part-way: what came stays
        if (raw != null) { const all = lines(raw); feed(all, all.length); }
        if (!talked.size) throw new Error('no chat');
    } catch (e) { await q.done(); throw e; }
    r.events = [];
    r.turn += 1;
    await q.done();
    const paid = talked.size * (r.fee || 0);   // per person who talked, not per line
    if (paid) { m.dia = Math.max(0, m.dia + paid); toast(`+${paid}💎 채팅비 수금`, 'success'); }
    if (m.spy && !m.spy.done && r.turn >= m.spy.end) endSpy(null);
}
function attOf(scope) {
    if (!ui.attach) return undefined;
    const d = take(`att${scope}`); if (!d) return undefined;
    return { kind: ui.attKind === 'link' ? 'link' : 'photo', d };
}
// "다시 받기": the state right before the last turn, kept only while the panel stays on this chat
const snapRoom = (m) => JSON.stringify({ cast: m.cast, room: m.room, dia: m.dia, spy: m.spy });
async function roomTurn(text, att, rp, snap = snapRoom(meta())) {
    ui.undo = null;
    if (await run('room', () => turn(text, att, rp))) ui.undo = { w: 'room', snap, text, att, rp };
    render();
}
function say() {
    if (ui.busy) return;
    const att = attOf('say'), t = take('say'); if (!t && !att) return;
    const rp = ui.reply?.w === 'room' ? ui.reply.n : 0;
    drop('say', 'attsay'); ui.attach = false; ui.reply = null;
    roomTurn(t, att, rp);
}
function redo() {
    const u = ui.undo, m = meta(); if (!u || !m || blocked()) return;
    if (u.w === 'room') { Object.assign(m, JSON.parse(u.snap)); roomTurn(u.text, u.att, u.rp, u.snap); }
    else { m.visit = JSON.parse(u.snap); visitSay(u.text, u.att, u.snap, u.rp || 0); }
}
// more people: promote the room on my timeline. A bigger account pulls a bigger crowd.
function invite() {
    const m = meta(), r = m.room, want = take('invite');
    if (!m.cast.some((c) => !c.banned)) return toast('방부터 열어 주세요.');
    if (m.dia < COST.invite) return toast(`다이아가 모자라요 (${COST.invite}💎 필요)`);
    run('invite', async () => {
        const n = Math.max(4, Math.min(9, 3 + Math.round(Math.log10(Math.max(10, Number(m.me.followers) || 0)) * 1.2)));
        const got = lines(await gen(recruit(r, n, m.cast.filter((c) => !c.banned), want), r.note)).filter((x) => /^MEMBER$/i.test(x.k));
        if (!got.length) throw new Error('no members');
        const fresh = got.map((x) => member(x.v, m.cast));
        addDia(-COST.invite); drop('invite');
        r.events.push(`The owner promoted the room on their timeline and ${fresh.length} new accounts just joined: ${fresh.map((c) => `@${c.id}`).join(', ')}. They are new here: one or two say something, the rest lurk.`);
        r.log.push({ sys: true, t: `홍보 트윗을 보고 ${fresh.length}명이 들어왔어요` });
    });
}
// take someone out of the book for good; what they said stays in the chat under their name
function forget(ids) {
    const m = meta(), r = m.room, gone = m.cast.filter((c) => ids.includes(c.id));
    for (const c of gone) for (const x of r.log) if (x.id === c.id) x.nm = c.name;
    m.cast = m.cast.filter((c) => !ids.includes(c.id));
    if (m.spy && ids.includes(m.spy.id)) m.spy = null;
    return gone;
}
// a member I write myself: no model call, they just walk in
function addCustom() {
    const m = meta(), r = m.room, name = take('mkName'); if (!name) return toast('닉네임은 써 주세요.');
    let id = handleOf(take('mkId')) || rid();
    while (m.cast.some((c) => c.id === id)) id = `${id}_${Math.floor(Math.random() * 9)}`;
    const way = take('mkWay'), sec = take('mkSec');
    const c = { id, name: name.slice(0, 24), type: 'friend', pub: take('mkBio'), pubEn: way || take('mkBio') || 'an account the owner knows', sec, secEn: sec, alt: '', cnt: START[ui.mkAct] ?? START.regular, dots: 0, flags: [], banned: false, muteUntil: 0, revealed: true, mine: true };
    m.cast.push(c);
    r.events.push(`A new account joined the room: @${c.id} "${c.name}" (${c.pubEn}).`);
    if (r.log.length) r.log.push({ sys: true, t: `${c.name}님이 들어왔어요` });
    drop('mkName', 'mkId', 'mkBio', 'mkWay', 'mkSec'); ui.sheet = ''; saveMeta();
}
// 박제: my screenshot of a member's message goes out as a tweet; the room hears about it next turn
function capture(n, hide) {
    const m = meta(), r = m.room, x = r.log.find((y) => y.n === Number(n) && y.id), c = x && byId(x.id); if (!c || blocked()) return;
    const who = shown(c), a = take('say'); drop('say');
    const p = { id: uid(), q: '', a, cap: { n: hide ? '' : who, t: `${attText(x.att)}${x.t}` } };
    m.push.unshift(p); ui.react = ''; ui.cap = 0;
    r.events.push(`The owner screenshotted @${c.id}'s message #${x.n} and posted it on their own timeline${a ? ` with the comment "${a}"` : ''}, ${hide ? 'with the name blacked out; people here can still tell whose line it is' : 'with the name left showing'}. Word gets around the room.`);
    toast('박제했어요. 반응은 스핀함에 쌓여요.');
    post(p);
}
// my emoji on a message: the members notice it next turn
function myReact(where, n, e) {
    const m = meta(), box = where === 'visit' ? m.visit : m.room, list = box?.log; if (!list || !e) return;
    const x = list.find((y) => y.n === Number(n) && !y.poll); if (!x) return;
    x.re ??= {};
    const mine = mineOf(x); delete x.my;
    if (mine.includes(e)) { x.re[e] = Math.max(0, (x.re[e] || 1) - 1); if (!x.re[e]) delete x.re[e]; x.mine = mine.filter((y) => y !== e); }   // tap again to take it back
    else { x.re[e] = (x.re[e] || 0) + 1; x.mine = [...mine, e]; (box.events ??= []).push(`The ${where === 'visit' ? 'guest' : 'owner'} reacted ${e} to message #${x.n}.`); }
    ui.react = '';
}
// polls: the owner asks, members vote with VOTE lines over the next turns
function makePoll() {
    const r = meta().room, q = take('pollQ'), opts = [0, 1, 2, 3].map((i) => take(`pollO${i}`)).filter(Boolean);
    if (!q || opts.length < 2) return toast('질문이랑 선택지 두 개는 써 주세요.');
    for (const x of r.log) if (x.poll) x.open = false;
    r.log.push({ poll: true, q, opts: opts.map((t) => ({ t, v: [] })), open: true, my: -1 });
    number(r, r.log);
    r.events.push(`The owner started a poll: ${q}`);
    drop('pollQ', 'pollO0', 'pollO1', 'pollO2', 'pollO3'); ui.sheet = '';
    saveMeta();
}
function closePoll(n) {
    const r = meta().room, x = r.log.find((y) => y.n === Number(n) && y.poll); if (!x) return;
    x.open = false;
    const cnt = x.opts.map((o, i) => ({ t: o.t, c: o.v.length + (x.my === i ? 1 : 0) }));
    const top = [...cnt].sort((a, z) => z.c - a.c)[0];
    r.events.push(`The owner closed the poll "${x.q}". Result: ${cnt.map((o) => `${o.t} ${o.c}`).join(', ')}.`);
    r.log.push({ sys: true, t: `투표 마감 · ${top.t} ${top.c}표` });
}
function peek() { if (!ui.busy) roomTurn(null); }
function setFee() {
    const r = meta().room; r.fee = ((r.fee ?? 0) + 1) % 4; r.feeAt = r.turn;
    r.events.push(r.fee ? `The owner set the chat fee to ${r.fee} diamond(s) per message.` : 'The owner made the chat free again.');
    r.log.push({ sys: true, t: r.fee ? `채팅비가 ${r.fee}💎로 바뀌었어요` : '채팅비가 무료로 바뀌었어요' });
    saveMeta();
}
// owner actions on a member
function ban(id) {
    const m = meta(), c = byId(id); if (!c) return;
    const r = m.room, who = plainName(c);
    if (c.banned) { c.banned = false; r.events.push(`The owner unbanned @${c.id}. They may come back.`); r.log.push({ sys: true, t: `${who}님의 강퇴가 풀렸어요` }); return; }
    c.banned = true;
    if (c.dots === 0) {
        addDia(-COST.badBan, '죄 없는 사람을 벤했어요');
        r.events.push(`The owner banned @${c.id} who had broken NO rules (${TYPES[c.type]?.[1] ?? c.type}). People are shocked and uneasy, a few quietly leave or subtweet about a power trip.`);
    } else r.events.push(`The owner banned @${c.id} for breaking rules (${c.dots} red dots). Most people shrug or approve.`);
    r.log.push({ sys: true, t: `${who}님이 강퇴되었어요` });
}
function mute(id, n) {
    const m = meta(), c = byId(id); if (!c) return;
    c.muteUntil = m.room.turn + n;
    m.room.events.push(`The owner muted @${c.id} for ${n} turn(s).`);
    m.room.log.push({ sys: true, t: `${plainName(c)}님이 ${n}턴 동안 말을 못 해요` });
}
function reveal(id) {
    const m = meta(), c = byId(id); if (!c || c.revealed) return;
    if (m.dia < COST.reveal) return toast(`다이아가 모자라요 (${COST.reveal}💎 필요)`);
    addDia(-COST.reveal); c.revealed = true;
}

// ---------- spy game ----------
function startSpy() {
    const m = meta(); if (!m.cast.length) return toast('방부터 열어 주세요.');
    run('room', async () => {
        const x = lines(await gen(spyStart(profileBlock(m.me)), m.room.note)).find((y) => /^SPY$/i.test(y.k));
        if (!x) throw new Error('no spy');
        const [h, name, what, whatEn, cover, bio] = cols(x.v);
        const c = member(`${h} | ${name} | ${cover} | ${bio && bio !== '-' ? bio : ''} | ${TYPES[cover]?.[1] ?? 'a fan'} | ${what} | ${whatEn} | - | regular`, m.cast);
        c.spy = true;
        const nums = {}, used = new Set();
        for (const p of m.cast) { let n; do n = String(Math.floor(Math.random() * 9000 + 1000)); while (used.has(n)); used.add(n); nums[p.id] = n; }
        m.spy = { id: c.id, what, whatEn, end: m.room.turn + 5, done: false, nums, from: m.room.seq || 0 };
        m.room.log.push({ sys: true, t: '🕵 스파이가 숨어들었어요. 모두의 이름이 숫자로 바뀌었어요. 5턴 안에 찾아내세요.' });
        await turn(null);
    });
}
function endSpy(id) {
    const m = meta(), s = m.spy; if (!s || s.done) return;
    const spy = byId(s.id);
    s.done = true; if (spy) spy.revealed = true;
    if (id == null) { m.room.log.push({ sys: true, t: `🕵 스파이가 빠져나갔어요. 정체: ${plainName(spy)} · ${s.what}` }); m.room.events.push('The spy got away unnoticed.'); return; }
    if (id === s.id) { addDia(COST.spyWin, '스파이를 잡았어요'); m.room.log.push({ sys: true, t: `🕵 잡았다! ${plainName(spy)} · ${s.what}` }); m.room.events.push(`The owner caught the spy @${s.id} (${s.whatEn}). The room reacts.`); }
    else { addDia(-COST.spyMiss, '엉뚱한 사람을 지목했어요'); m.room.log.push({ sys: true, t: `🕵 틀렸어요. ${plainName(byId(id))}님은 억울해요. 진짜 스파이: ${plainName(spy)} · ${s.what}` }); m.room.events.push(`The owner wrongly accused @${id} of being the spy; the real spy was @${s.id}. A few people laugh at the owner.`); }
}

// ---------- anonymous question box ----------
function getPush() {
    const m = meta(), me = m.me;
    const past = m.push.filter((p) => p.a && !p.cap).slice(0, 6).map((p) => `Q: ${p.q}\nOWNER: ${p.a}`).join('\n\n');
    run('push', async () => {
        const n = 2 + Math.floor(Math.random() * 3);
        const qs = lines(await gen(pushAsk(n, me.nick, me.intro, past, [...(m.room.said ?? []), ...m.room.log.filter((x) => x.me && x.t).slice(-5).map((x) => x.t)]), m.pushNote)).filter((x) => /^Q$/i.test(x.k)).map((x) => ({ id: uid(), q: x.v, a: '' }));
        if (!qs.length) throw new Error('no push');
        m.push.unshift(...qs);
    });
}
// an answer goes straight out as a tweet: replies pile up under it, and it may bring new questions
function answerPush(id) {
    const m = meta(), p = m.push.find((x) => x.id === id), a = take(`p${id}`); if (!p || !a || blocked()) return;
    p.a = a; drop(`p${id}`);
    post(p);
}
function post(p) {
    const m = meta();
    run(`p${p.id}`, async () => {
        const task = p.cap ? captureTweet(p.cap.n, p.cap.t, p.a, m.me.followers, m.room.topic) : pushAnswer(p.q, p.a, m.me.followers);
        const out = lines(await gen(task, m.pushNote));
        const get = (k) => out.find((x) => x.k.toUpperCase() === k)?.v ?? '';
        const re = out.filter((x) => /^R$/i.test(x.k)).map((x) => { const [n, ...t] = x.v.split('|'); return t.length ? { n: tidy(n), t: tidy(t.join('|')) } : { n: '', t: tidy(n) }; });
        if (!re.length) throw new Error('no replies');
        p.re = re;
        p.likes = get('LIKES').replace(/[^\d.만천k]/gi, '') || '0'; p.rt = get('RT').replace(/[^\d.만천k]/gi, '') || '0';
        const f = parseInt(get('FOLLOW').replace(/[^\d+-]/g, ''), 10);
        if (Number.isFinite(f) && f) { m.me.followers = Math.max(0, Number(m.me.followers || 0) + f); p.fol = f; }
        const more = p.cap ? [] : out.filter((x) => /^Q$/i.test(x.k)).map((x) => ({ id: uid(), q: x.v, a: '' }));
        m.push.unshift(...more);
        toast([f ? `팔로워 ${f > 0 ? '+' : ''}${f}` : '', more.length ? `새 스핀 ${more.length}개` : ''].filter(Boolean).join(' · ') || '트윗이 올라갔어요');
    });
}

// ---------- someone else's room ----------
// I am a fresh account there: a made-up name, a newbie, nobody knows it is me
const freshMe = (name) => ({ name: name || guestName(), id: rid(), cnt: 0 });
function goVisit() {
    const m = meta(), want = take('want'), nick = take('vnick');
    run('visit', async () => {
        const out = lines(await gen(visitStart(want), m.visitNote, false));
        const host = out.find((x) => /^HOST$/i.test(x.k) && x.v.includes('|'));
        if (!host) throw new Error('no room');
        const [h, name, type, pub, secEn, way] = cols(host.v);
        const v = { host: { id: handleOf(h) || rid(), name: name || '방장', type: TYPES[type] ? type : 'fan', pub: pub || '', secEn: secEn || '', way: way || '' }, topic: out.find((x) => /^TOPIC$/i.test(x.k))?.v || '', rules: out.find((x) => /^RULES$/i.test(x.k))?.v || '', cast: [], log: [], me: freshMe(nick), muteUntil: 0, turn: 0, kicked: false, events: [] };
        const items = [];
        for (const x of out) {
            const k = x.k.toUpperCase();
            if (k === 'MEMBER') { member(x.v, v.cast); continue; }
            if (['HOST', 'TOPIC', 'RULES'].includes(k)) continue;
            if (k === 'SYS') { items.push({ sys: true, t: x.v }); continue; }
            const who = vSpeaker(x.k, v); if (who) items.push({ ...who, t: x.v });
        }
        m.visit = v; drop('want', 'vnick');
        v.log.push({ sys: true, t: `${v.me.name}님이 들어왔어요` });
        await stream(v.log, items, v);
    });
}
function vSpeaker(k, v) {
    const h = handleOf(k);
    if ((h && h === v.host.id) || k.replace(/^👑\s*/, '') === v.host.name || /^HOST$/i.test(k)) return { host: true };
    let c = speaker(k, v.cast);
    if (!c || c === v.me.id) return null;
    if (typeof c === 'string') c = member(`@${c} | - | fan | - | a passer-by | - | - | - | new`, v.cast);
    c.cnt = (c.cnt || 0) + 1;
    return { id: c.id };
}
function visitSay(text, att, snap, rp0) {
    const m = meta(), v = m.visit; if (!v || v.kicked || blocked()) return;
    if (text != null && v.muteUntil > v.turn) return toast('지금은 말을 못 해요 (방장이 막음)');
    snap ??= JSON.stringify(v); ui.undo = null;
    const rp = text == null ? 0 : rp0 ?? (ui.reply?.w === 'visit' ? ui.reply.n : 0); ui.reply = null;
    if (text != null) { v.log.push({ me: true, t: text, att, rp: rp || undefined }); v.me.cnt += 1; }
    number(v, v.log);
    run('visit', async () => {
        const name = (x) => (x.me ? `@${v.me.id} (guest)` : x.host ? `@${v.host.id} (host)` : `@${x.id}`);
        const log = v.log.slice(-50, text != null ? -1 : undefined).map((x) => logLine(x, name)).join('\n');
        const q = pump(v.log, v); let kick = false, muted = 0, got = 0, seen = 0;
        const one = (x) => {
            const k = x.k.toUpperCase();
            if (k === 'KICK') kick = true;
            else if (k === 'MUTE') muted = parseInt(x.v.split('|')[1], 10) || 2;
            else if (k === 'SYS') { got += 1; q.push({ sys: true, t: x.v }); }
            else if (k === 'MEMBER') member(x.v, v.cast);
            else if (k === 'REACT') { const [n, e] = cols(x.v); for (const emo of emojis(e)) q.push({ react: n.replace(/\D/g, ''), e: emo }); }
            else { const who = vSpeaker(x.k, v); if (who) { got += 1; q.push({ ...who, t: x.v }); } }
        };
        const feed = (all, upto) => { for (; seen < upto; seen++) one(all[seen]); };
        try {
            let raw = null;
            const task = visitChat({ v, log, myText: text != null ? `${rp ? `(replying to #${rp}) ` : ''}${attText(att)}${text}` : null, myN: text != null ? v.log.at(-1).n : 0, nextN: (v.seq || 0) + 1, me: v.me, events: v.events, count: pace(v, text, v.cast.length + 1) });
            try { raw = await gen(task, m.visitNote, false, (part) => { const all = lines(part); feed(all, all.length - 1); }); } catch (e) { if (!got) throw e; }
            if (raw != null) { const all = lines(raw); feed(all, all.length); }
            if (!got && !kick) throw new Error('no chat');
        } catch (e) { await q.done(); throw e; }
        v.events = []; v.turn += 1;
        await q.done();
        if (muted) { v.muteUntil = v.turn + muted; v.log.push({ sys: true, t: `방장이 나를 ${muted}턴 동안 막았어요` }); }
        if (kick) { v.kicked = true; v.log.push({ sys: true, t: '강퇴당했어요' }); }
    }).then((ok) => { if (ok && meta()?.visit === v) { ui.undo = { w: 'visit', snap, text, att, rp }; render(); } });
}
// a new account: costs diamonds, starts as a newbie again, nobody knows it's the same person
function newNick() {
    const m = meta(), v = m.visit; if (!v) return;
    if (m.dia < COST.nick) return toast(`다이아가 모자라요 (${COST.nick}💎 필요)`);
    const name = take('nnick') || guestName();
    addDia(-COST.nick);
    const old = v.me.name;
    v.me = freshMe(name); v.kicked = false; v.muteUntil = 0; drop('nnick'); ui.nick = false;
    v.events.push(`A new account "${v.me.name}" (@${v.me.id}) joined as a newbie. Nobody knows it is the same person as "${old}".`);
    v.log.push({ sys: true, t: `${v.me.name}님이 들어왔어요` });
}

// ---------- screen ----------
const I = (n) => `<i class="fa-solid fa-${n}"></i>`;
const dis = () => (ui.busy ? 'disabled' : '');
const dots3 = '<span class="osh-typing"><span></span><span></span><span></span></span>';
const field = (k, ph, area = false, rows = 2) => (area
    ? `<textarea class="osh-in" data-k="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(ui.inputs[k] ?? '')}</textarea>`
    : `<input class="osh-in" data-k="${k}" placeholder="${esc(ph)}" value="${esc(ui.inputs[k] ?? '')}" autocomplete="off">`);
// a field that edits saved data directly: data-f="path"
const bound = (path, val, ph, area = false, rows = 2) => (area
    ? `<textarea class="osh-in" data-f="${path}" rows="${rows}" placeholder="${esc(ph)}">${esc(val ?? '')}</textarea>`
    : `<input class="osh-in" data-f="${path}" placeholder="${esc(ph)}" value="${esc(val ?? '')}" autocomplete="off">`);
const seg = (act, cur, items) => `<div class="osh-seg">${items.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-act="${act}" data-v="${k}">${l}</button>`).join('')}</div>`;
// a round face per account: first letter on a colour made from the handle
const hue = (v) => { let h = 0; for (const ch of String(v)) h = (h * 31 + ch.codePointAt(0)) % 360; return h; };
const av = (label, seed, cls = '') => `<span class="osh-av ${cls}" style="--h:${hue(seed)}">${esc([...(String(label ?? '').replace(/^@/, '') || '?')][0])}</span>`;
// during the spy game only what was said after it began is shown as numbers
const masked = (x) => { const s = meta()?.spy; return !!(s && !s.done && (x.n || 0) > (s.from ?? 0)); };
const twice = (id, label, armed) => `<button class="osh-btn ghost danger" data-act="arm" data-v="${id}">${ui.arm === id ? armed : label}</button>`;

function head() {
    const m = meta(), p = m.me, list = profiles(), own = profile();
    return `<header class="osh-head">
        <div class="osh-top">
            <button class="osh-me" data-act="sheet" data-v="profile" title="내 프로필">${av(p.nick, 'me', 'me')}<span class="osh-me-t"><b>${esc(p.nick)}</b><small>@${esc(p.handle)} · 팔로워 ${num(p.followers)}</small></span></button>
            ${ui.busy ? `<button class="osh-chip on osh-stop" data-act="stop" title="지금 만드는 것 멈추기">${ui.asking ? `${I('stop')} 멈춤` : `${I('forward')} 바로 보기`}</button>` : ''}
            <span class="osh-dia" title="다이아">💎 ${num(m.dia)}</span>
            <button class="osh-ic ${ui.gear ? 'on' : ''}" data-act="gear" title="설정">${I('gear')}</button>
            <button class="osh-ic" data-act="close" title="닫기">${I('xmark')}</button>
        </div>
        ${ui.gear ? `<div class="osh-pop">
            <label class="osh-f"><span>연결</span><select class="osh-in" data-cfg="profile"><option value="">지금 연결 그대로</option>${list.map((x) => `<option value="${esc(x.id)}" ${own?.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
                <small class="osh-hint">${own ? '오슝만 이 연결로 따로 돌아요. 본 채팅 연결은 그대로예요.' : list.length ? '연결 프로필을 고르면 오슝만 다른 API·모델로 돌려요.' : '실리태번에서 연결 프로필을 저장해 두면 여기서 고를 수 있어요.'}</small></label>
            ${own ? '' : `<label class="osh-tog"><input type="checkbox" data-act="preset" ${cfg().preset ? 'checked' : ''}><span><b>프리셋 같이 쓰기</b><small>켜면 지금 프리셋과 대화 기록을 그대로 써요. 검열이 덜해요.</small></span></label>`}
            <label class="osh-f"><span>말투 샘플</span><textarea class="osh-in" data-cfg="samples" rows="4" placeholder="실제 트윗을 한 줄에 하나씩 붙여 넣어요. 말투를 살리는 데 제일 효과가 커요. 매번 몇 줄씩 골라 말투만 따라 해요.">${esc(cfg().samples ?? '')}</textarea></label>
            ${twice('wipe', '이 채팅의 오슝 기록 다 지우기', '한 번 더 누르면 다 지워져요')}
        </div>` : ''}
        <nav class="osh-tabs" style="--i:${['room', 'push', 'visit', 'book'].indexOf(ui.tab)}">${[['room', '내 방'], ['push', '스핀함'], ['visit', '남의 방'], ['book', '도감']].map(([k, l]) => `<button class="${ui.tab === k ? 'on' : ''}" data-act="tab" data-v="${k}">${l}</button>`).join('')}</nav>
    </header>`;
}

const ATT = /^\[(사진|링크|짤|움짤|영상|캡처|캡쳐)\s*[:：]\s*([^\]]+)\]\s*/;
function attCard(kind, d) {
    const link = kind === '링크' || kind === 'link';
    return `<span class="osh-att">${I(link ? 'link' : 'image')}<span><small>${link ? '링크' : kind === 'photo' ? '사진' : esc(kind)}</small>${esc(d)}</span></span>`;
}
function bubble(x, where, list) {
    let t = x.t ?? '', att = x.att ? attCard(x.att.kind, x.att.d) : '';
    const mm = !att && t.match(ATT);
    if (mm) { att = attCard(mm[1], mm[2]); t = t.slice(mm[0].length); }
    const media = /^\[[^\]]{1,10}\]$/.test(t);
    const to = x.rp ? list.find((y) => y.n === x.rp) : null;
    const quote = to ? `<span class="osh-rp">${I('reply')} ${esc(`${attText(to.att)}${to.t ?? to.q ?? ''}`.slice(0, 40))}</span>` : '';
    const mine = mineOf(x);
    const re = x.re && Object.keys(x.re).length ? `<span class="osh-res">${Object.entries(x.re).map(([e, c]) => `<button class="${mine.includes(e) ? 'mine' : ''}" data-act="emo" data-v="${x.n}" data-w="${where}" data-e="${e}">${e}<i>${c}</i></button>`).join('')}</span>` : '';
    const open = ui.react === `${where}:${x.n}`;
    const more = x.me ? '' : `<button data-act="reply" data-v="${x.n}" data-w="${where}" title="답글">${I('reply')}</button>${where === 'room' && x.id ? `<button data-act="capture" data-v="${x.n}" title="박제해서 트윗하기">${I('camera')}</button>` : ''}`;
    const picker = open && ui.cap === x.n ? `<span class="osh-emo osh-capq"><button data-act="capHide" data-v="${x.n}">닉 가리고 박제</button><button data-act="capShow" data-v="${x.n}">닉 그대로</button></span>`
        : open ? `<span class="osh-emo">${EMO.map((e) => `<button data-act="emo" data-v="${x.n}" data-w="${where}" data-e="${e}" class="${mine.includes(e) ? 'on' : ''}">${e}</button>`).join('')}<input class="osh-emoin" data-emo="${where}:${x.n}" placeholder="+" title="아무 이모지나 넣기" autocomplete="off">${more}</span>` : '';
    const ref = x.ref ? (x.ref.id >= 0 ? `<button class="osh-ref" data-act="jump" data-v="${x.ref.id}" title="그 챗으로 가기">${I('location-dot')} ${x.ref.id}번 챗</button>` : `<span class="osh-ref">${I('book-open')} 요약에서 찾음</span>`) : '';
    return `${quote}<p class="${media ? 'media' : ''}" data-act="react" data-v="${x.n}" data-w="${where}">${att}${t ? esc(t) : ''}</p>${ref}${re}${picker}`;
}
function pollCard(x) {
    const total = x.opts.reduce((n, o) => n + o.v.length, 0) + (x.my >= 0 ? 1 : 0);
    return `<div class="osh-poll">
        <p class="osh-poll-q">${I('square-poll-vertical')} ${esc(x.q)}</p>
        ${x.opts.map((o, i) => { const c = o.v.length + (x.my === i ? 1 : 0), pc = total ? Math.round((c / total) * 100) : 0; return `<button class="osh-opt ${x.my === i ? 'on' : ''}" data-act="vote" data-v="${x.n}" data-i="${i}" ${x.open ? '' : 'disabled'}><span class="osh-optbar" style="width:${pc}%"></span><span class="osh-optt">${esc(o.t)}</span><b>${c}</b></button>`; }).join('')}
        <p class="osh-poll-f">${total}명 투표 · ${x.open ? `<button class="osh-link" data-act="closePoll" data-v="${x.n}">마감하기</button>` : '마감됨'}</p>
    </div>`;
}
const WIN = 100, STEP = 50;
function msgList(list, nameOf, mine) {
    let last = '';
    const from = Math.max(0, Math.floor((list.length - WIN) / STEP) * STEP - ui.older);
    return (from > 0 ? `<button class="osh-older" data-act="older">${I('chevron-up')} 이전 대화 보기</button>` : '') + list.slice(from).map((x) => {
        if (x.sys) { last = ''; return `<div class="osh-sys">${esc(x.t)}</div>`; }
        if (x.poll) { last = ''; return pollCard(x); }
        if (x.me) { last = ''; return `<div class="osh-msg me">${bubble(x, mine, list)}</div>`; }
        const key = `${x.host ? 'HOST' : x.id}${masked(x) ? '#' : ''}`, first = key !== last; last = key;
        return `<div class="osh-msg ${first ? 'first' : ''}">${first ? nameOf(x) : ''}${bubble(x, mine, list)}</div>`;
    }).join('') + (ui.typing && ui.busy === mine ? `<div class="osh-msg first"><p>${dots3}</p></div>` : '')
        + (ui.undo?.w === mine && !ui.busy ? `<button class="osh-redo" data-act="redo">${I('rotate-right')} 다시 받기</button>` : '');
}
// the say box: 📎 opens a line for a photo or link described in words
function sayBox(act, scope, ph, extra = '') {
    const where = scope === 'say' ? 'room' : 'visit', m = meta(), list = (where === 'room' ? m.room : m.visit)?.log ?? [];
    const to = ui.reply?.w === where ? list.find((y) => y.n === ui.reply.n) : null;
    const rp = to ? `<div class="osh-rpbar">${I('reply')}<span>${esc(`${attText(to.att)}${to.t ?? ''}`.slice(0, 60))}</span><button class="osh-ic" data-act="unreply" title="답글 취소">${I('xmark')}</button></div>` : '';
    const box = ui.attach ? `<div class="osh-attrow">${seg('attKind', ui.attKind === 'link' ? 'link' : 'photo', [['photo', '사진'], ['link', '링크']])}${field(`att${scope}`, ui.attKind === 'link' ? '어떤 링크인지 설명' : '무슨 사진인지 설명')}</div>` : '';
    return `${rp}${box}<form class="osh-say" data-act="${act}">
        ${extra}
        <button type="button" class="osh-ic ${ui.attach ? 'on' : ''}" data-act="attach" title="사진·링크 첨부">${I('paperclip')}</button>
        ${field(scope, ph)}
        ${ui.busy ? `<button type="button" class="osh-send stop" data-act="stop" title="${ui.asking ? '멈춤' : '바로 보기'}">${I(ui.asking ? 'stop' : 'forward')}</button>` : `<button class="osh-send" title="보내기">${I('paper-plane')}</button>`}
    </form>`;
}
function roomName(x) {
    const c = byId(x.id); if (!c) return `${av(x.nm || x.id, x.id)}<small>${esc(x.nm || `@${x.id}`)}</small>`;
    const s = meta().spy, spyOn = s?.done === false, hid = masked(x);
    if (spyOn && !hid) return `${av(plainName(c), c.id)}<small>${esc(plainName(c))}</small>`;   // an old line: the name stays, but it no longer leads to a number
    return `${hid ? av('?', shown(c)) : av(plainName(c), c.id)}<button class="osh-name ${c.banned ? 'gone' : ''}" data-act="pick" data-v="${c.id}">${hid ? '' : rank(c.cnt)}${esc(hid ? shown(c) : plainName(c))}${hid ? '' : dots(c.dots)}</button>`;
}

function roomTab() {
    const m = meta(), r = m.room;
    if (!r.log.length) {
        return `<section class="osh-card osh-start">
            <p class="osh-kicker">${I('door-open')} 내 방 열기</p>
            <p class="osh-hint">${r.locked ? '고정방이에요. 도감에 있는 사람들끼리만 굴러가요.' : '주제만 정하면 트친들이 몰려와요.'}</p>
            ${r.topic ? `<p class="osh-topic">${esc(r.topic)}</p>` : field('topic0', '방 주제 예) 3화 그 장면 얘기하는 방')}
            <div class="osh-row"><button class="osh-btn ghost" data-act="sheet" data-v="room">${I('sliders')} 방 설정</button><button class="osh-btn" data-act="openRoom" ${dis()}>${ui.busy === 'room' ? `${I('spinner fa-spin')} 사람 모으는 중` : '방 열기'}</button></div>
        </section>`;
    }
    const s = m.spy && !m.spy.done ? m.spy : null;
    const bar = `<div class="osh-bar">
        <button class="osh-roomt" data-act="sheet" data-v="room"><b>${esc(r.topic || '내 방')}</b><small>${m.cast.filter((c) => !c.banned).length}명 · ${r.turn}턴${s ? ` · 🕵 ${Math.max(0, s.end - r.turn)}턴 남음` : ''}</small></button>
        <button class="osh-chip ${r.fee ? 'on' : ''}" data-act="fee" title="채팅비: 말한 사람 수만큼 걷혀요 (누를 때마다 바뀜)">💎 ${r.fee ? `${r.fee}/챗` : '무료'}</button>
        <button class="osh-ic" data-act="sheet" data-v="poll" title="투표 만들기">${I('square-poll-vertical')}</button>
        <button class="osh-ic" data-act="spy" title="스파이 찾기" ${dis()} ${s ? 'disabled' : ''}>${I('user-secret')}</button>
        <button class="osh-ic" data-act="sheet" data-v="room" title="방 설정">${I('sliders')}</button>
    </div>`;
    number(r, r.log);
    return `${bar}<div class="osh-chat" id="osh-chat">${msgList(r.log, roomName, 'room')}</div>
        ${sayBox('say', 'say', '👑 방장으로 말하기', `<button type="button" class="osh-ic" data-act="peek" title="구경하기 (계속 누르면 점점 길게 와요)" ${dis()}>${ui.busy === 'room' ? I('spinner fa-spin') : I('eye')}</button>`)}`;
}

function pushTab() {
    const m = meta(), me = m.me, inbox = m.push.filter((p) => !p.a && !p.cap), posted = m.push.filter((p) => p.a || p.cap);
    const note = `<details class="osh-note" ${m.pushNote ? 'open' : ''}><summary>${I('pen-to-square')} 추가 지시${m.pushNote.trim() ? '<i class="osh-on"></i>' : ''}</summary>${bound('pushNote', m.pushNote, '스핀함에만 따를 지시. 예) 악플 더 많이', true)}</details>`;
        return `<section class="osh-card osh-ph">
            <b>${esc(me.nick)} - 익명 질문</b>
            ${bound('me.intro', me.intro, '맨 위 한마디 예) 아무거나 물어봐요')}
        </section>
        <button class="osh-big" data-act="getPush" ${dis()}>${ui.busy === 'push' ? I('spinner fa-spin') : I('envelope-open-text')}<span>새 스핀 확인</span></button>
        <div class="osh-under">${note}${m.push.length ? twice('clearPush', `${I('trash-can')} 다 지우기`, '한 번 더 누르면 다 지워져요') : ''}</div>
        ${inbox.map((p) => `<article class="osh-card osh-push">
            <p class="osh-q"><span>익명</span>${esc(p.q)}</p>
            <form class="osh-line" data-act="answer" data-v="${p.id}">${field(`p${p.id}`, '답하면 바로 트윗으로 올라가요')}<button class="osh-btn sm" ${dis()}>답하기</button></form>
            <button class="osh-x" data-act="delPush" data-v="${p.id}" title="지우기">${I('xmark')}</button>
        </article>`).join('')}
        ${posted.length ? '<p class="osh-label">내 트윗</p>' : ''}
        ${posted.map((p) => `<article class="osh-card osh-tweet">
            <div class="osh-tw-h">${av(me.nick, 'me', 'me sm')}<b>${esc(me.nick)}</b><small>@${esc(me.handle)}</small></div>
            ${p.a ? `<p class="osh-tw-t">${esc(p.a)}</p>` : ''}
            <div class="osh-tw-card">${p.cap ? `<small>${I('camera')} 캡처 · ${p.cap.n ? esc(p.cap.n) : '닉 가림'}</small>${esc(p.cap.t)}` : `<small>익명 질문</small>${esc(p.q)}`}</div>
            ${ui.busy === `p${p.id}` ? `<p class="osh-stat">${dots3}</p>` : !p.re ? `<button class="osh-link" data-act="repost" data-v="${p.id}" ${dis()}>${I('rotate-right')} 반응 받기</button>` : p.re ? `<p class="osh-stat">${I('comment')} ${p.re.length} · ${I('retweet')} ${esc(p.rt)} · ${I('heart')} ${esc(p.likes)}${p.fol ? ` · 팔로워 ${p.fol > 0 ? '+' : ''}${p.fol}` : ''}</p>
            <div class="osh-cs">${(ui.more.has(p.id) ? p.re : p.re.slice(0, 4)).map((r) => `<div class="osh-c">${r.n ? `<b class="osh-rn">${esc(r.n)}</b>` : ''}${esc(r.t)}</div>`).join('')}
            ${p.re.length > 4 ? `<button class="osh-more" data-act="more" data-v="${p.id}">${ui.more.has(p.id) ? '접기' : `답글 ${p.re.length - 4}개 더 보기`}</button>` : ''}</div>` : ''}
            <button class="osh-x" data-act="delPush" data-v="${p.id}" title="지우기">${I('xmark')}</button>
        </article>`).join('')}
        ${m.push.length ? '' : '<p class="osh-empty">아직 온 스핀이 없어요.</p>'}`;
}

function visitTab() {
    const m = meta(), v = m.visit;
    const note = `<details class="osh-note" ${m.visitNote ? 'open' : ''}><summary>${I('pen-to-square')} 추가 지시${m.visitNote.trim() ? '<i class="osh-on"></i>' : ''}</summary>${bound('visitNote', m.visitNote, '남의 방에만 따를 지시', true)}</details>`;
    if (!v) {
        return `<section class="osh-card osh-start">
            <p class="osh-kicker">${I('door-closed')} 남의 방 들어가기</p>
            <p class="osh-hint">처음 보는 계정으로 남의 방에 들어가요. 아무도 나인 줄 몰라요. 뉴비라 무시당하는 건 각오해요.</p>
            ${field('want', '어떤 방? (비우면 아무 데나) 예) 반대 커플링 방')}
            ${field('vnick', '거기서 쓸 닉 (비우면 아무거나)')}
            <div class="osh-row"><button class="osh-btn" data-act="goVisit" ${dis()}>${ui.busy === 'visit' ? `${I('spinner fa-spin')} 방 찾는 중` : '들어가기'}</button></div>
        </section><div class="osh-under">${note}</div>`;
    }
    number(v, v.log);
    const name = (x) => { if (x.host) return `${av(v.host.name, v.host.id, 'me')}<small class="osh-host">👑 ${esc(v.host.name)}</small>`; const c = v.cast.find((y) => y.id === x.id); return `${av(plainName(c ?? { id: x.id }), x.id)}<small>${c ? rank(c.cnt) : ''}${esc(plainName(c ?? { id: x.id }))}</small>`; };
    const nickBox = ui.nick || v.kicked ? `<form class="osh-line osh-nick" data-act="nick">${field('nnick', '새 닉 (비우면 아무거나)')}<button class="osh-btn sm" ${dis()}>${COST.nick}💎 바꾸기</button></form>` : '';
    return `<div class="osh-bar">
            <div class="osh-roomt"><b>${esc(v.topic || `${v.host.name}의 방`)}</b><small>👑 ${esc(v.host.name)} · 나는 ${rank(v.me.cnt)}${esc(v.me.name)}</small></div>
            <button class="osh-ic ${ui.nick ? 'on' : ''}" data-act="nickOpen" title="닉 바꾸기 (${COST.nick}💎)" ${dis()}>${I('masks-theater')}</button>
            <button class="osh-ic" data-act="leave" title="나가기">${I('right-from-bracket')}</button>
        </div>
        ${v.rules ? `<p class="osh-rules">${I('scroll')} ${esc(v.rules)}</p>` : ''}
        <div class="osh-chat guest" id="osh-chat">${msgList(v.log, name, 'visit')}</div>
        ${v.kicked ? `<div class="osh-kicked">강퇴당했어요. 닉 바꿔서 다시 들어갈 수 있어요.</div>${nickBox}`
        : `${nickBox}${sayBox('vsay', 'vsay', v.muteUntil > v.turn ? `${v.muteUntil - v.turn}턴 동안 말 못 함` : `${v.me.name}(으)로 말하기`, `<button type="button" class="osh-ic" data-act="vpeek" title="구경하기 (계속 누르면 점점 길게 와요)" ${dis()}>${ui.busy === 'visit' ? I('spinner fa-spin') : I('eye')}</button>`)}`}`;
}

function bookTab() {
    const m = meta(), turnNow = m.room.turn;
    if (!m.cast.length) return `<p class="osh-empty">아직 만난 사람이 없어요.<br>내 방을 열면 여기 쌓여요.</p><button class="osh-link osh-make" data-act="sheet" data-v="make">${I('user-plus')} 직접 만들어 넣기</button>`;
    const spyOn = m.spy && !m.spy.done;
    if (spyOn) {   // hide who is new: only numbers, sorted
        const list = m.cast.filter((c) => !c.banned).sort((a, z) => Number(shown(a)) - Number(shown(z)));
        return `<p class="osh-hint">🕵 스파이 찾기 중이에요. 번호를 눌러 지목해요.</p><div class="osh-nums-grid">${list.map((c) => `<button class="osh-chip" data-act="pick" data-v="${c.id}">${esc(shown(c))}</button>`).join('')}</div>`;
    }
    const call = m.cast.some((c) => !c.banned) ? `<form class="osh-line osh-invite" data-act="invite">${field('invite', '어떤 사람을 부를까? (비우면 아무나)')}<button class="osh-btn sm" ${dis()}>${ui.busy === 'invite' ? I('spinner fa-spin') : I('bullhorn')} 부르기 ${COST.invite}💎</button></form>` : '';
    const make = `<button class="osh-link osh-make" data-act="sheet" data-v="make">${I('user-plus')} 직접 만들어 넣기</button>`;
    return call + make + m.cast.map((c) => `<article class="osh-card osh-who ${c.banned ? 'gone' : ''}" data-act="pick" data-v="${c.id}">
        ${av(plainName(c), c.id)}
        <div class="osh-who-t">
            <div class="osh-who-h"><b>${esc(plainName(c))}</b>${rank(c.cnt)}${dots(c.dots)}${c.banned ? '<span class="osh-tag red">벤</span>' : c.muteUntil > turnNow ? `<span class="osh-tag">${c.muteUntil - turnNow}턴 차단</span>` : ''}</div>
            <small class="osh-handle-s">@${esc(c.id)}</small>
            ${c.pub && c.pub !== '-' ? `<p>${esc(c.pub)}</p>` : ''}
            ${c.revealed ? secretLine(c) : ''}
        </div>
    </article>`).join('') + `<div class="osh-row">${twice('clearBook', '도감 다 지우기', '한 번 더 누르면 방 대화까지 지워져요')}</div>`;
}
// what buying an identity shows: what kind of account it is, and the secret, if there is one at all
const secretLine = (c) => `<p class="osh-secret">${I('lock-open')} ${c.mine ? '내가 만든 계정' : esc(typeKo(c.type))} · ${esc(c.sec || '별거 없음')}${c.alt ? ` · ${esc(plainName(byId(c.alt) ?? { id: c.alt }))}의 부계` : ''}${c.spy ? ' · 스파이' : ''}</p>`;

function pickSheet() {
    const m = meta(), c = byId(ui.pick); if (!c) return '';
    const spyOn = m.spy && !m.spy.done;
    return `<div class="osh-sheet osh-mini" data-key="pick" data-act="noop">
        <div class="osh-sheet-h"><b>${esc(spyOn ? shown(c) : plainName(c))}</b>${spyOn ? '' : dots(c.dots)}<button class="osh-ic" data-act="unpick">${I('xmark')}</button></div>
        ${spyOn ? '' : `<p class="osh-hint">@${esc(c.id)} · ${rankOf(c.cnt)[2]} · ${num(c.cnt)}챗</p>${c.pub && c.pub !== '-' ? `<p>${esc(c.pub)}</p>` : ''}`}
        ${!spyOn && c.flags.length ? `<p class="osh-flags">${c.flags.map((f) => `<span>● ${esc(f)}</span>`).join('')}</p>` : ''}
        ${c.revealed ? secretLine(c) : ''}
        <div class="osh-acts">
            ${spyOn ? `<button class="osh-btn" data-act="accuse" data-v="${c.id}">${I('user-secret')} 이 사람이 스파이다</button>` : `
            ${c.revealed ? '' : `<button class="osh-btn" data-act="reveal" data-v="${c.id}">${I('lock-open')} 정체 까기 ${COST.reveal}💎</button>`}
            ${c.banned ? '' : [1, 3, 5].map((n) => `<button class="osh-btn ghost" data-act="mute" data-v="${c.id}" data-n="${n}">${n}턴 차단</button>`).join('')}
            ${c.banned ? `<button class="osh-btn ghost" data-act="ban" data-v="${c.id}">벤 풀기</button>`
                : `<button class="osh-btn ghost danger" data-act="arm" data-v="ban:${c.id}">${ui.arm === `ban:${c.id}` ? (c.dots ? '한 번 더 누르면 벤' : `죄 없는 사람이에요. 벤하면 -${COST.badBan}💎`) : '벤'}</button>`}
            <button class="osh-btn ghost danger" data-act="arm" data-v="del:${c.id}">${ui.arm === `del:${c.id}` ? '한 번 더 누르면 지워져요' : '도감에서 지우기'}</button>`}
        </div>
    </div>`;
}

function roomSheet() {
    const r = meta().room, L = r.lv;
    const slider = (k, label, lo, hi) => `<label class="osh-sl"><span>${label}</span><small>${lo}</small><input type="range" min="1" max="5" step="1" value="${L[k]}" data-lv="${k}"><small>${hi}</small></label>`;
    return `<div class="osh-sheet" data-key="room">
        <div class="osh-sheet-h"><b>방 설정</b><button class="osh-ic" data-act="sheet" data-v="">${I('xmark')}</button></div>
        <label class="osh-f"><span>주제</span>${bound('room.topic', r.topic, '방 주제')}</label>
        <label class="osh-f"><span>허용</span>${bound('room.allow', r.allow, '예) 캐해 토론, 컾 얘기, 드립')}</label>
        <label class="osh-f"><span>금지</span>${bound('room.deny', r.deny, '예) 타 컾 언급, 작가 욕, 스포')}</label>
        <label class="osh-f"><span>커플링</span>${bound('room.ships', r.ships, '예) A×B, C×D')}</label>
        <label class="osh-f"><span>대립 커플링</span>${bound('room.rival', r.rival, '예) A×B 랑 B×A 는 원수')}</label>
        <div class="osh-sls">${slider('people', '인원', '몇 명', '전부')}${slider('aggro', '어그로', '순함', '난장')}${slider('harsh', '험악함', '훈훈', '전쟁')}</div>
        <label class="osh-tog"><input type="checkbox" data-act="lock" ${r.locked ? 'checked' : ''}><span><b>고정방</b><small>새 사람이 알아서 들어오지 않아요. 도감에서 부르거나 만들어 넣을 때만 늘어요.</small></span></label>
        <label class="osh-f"><span>추가 지시</span>${bound('room.note', r.note, '이 방에서만 따를 지시. 예) 한 명은 꼭 사투리', true)}</label>
        <div class="osh-row">${twice('clearRoom', '대화만 지우기', '한 번 더 누르면 지워져요')}${twice('blowRoom', '방 폭파 (만든 사람만 남김)', '한 번 더 누르면 폭파')}</div>
    </div>`;
}

function pollSheet() {
    return `<div class="osh-sheet" data-key="poll">
        <div class="osh-sheet-h"><b>투표 만들기</b><button class="osh-ic" data-act="sheet" data-v="">${I('xmark')}</button></div>
        <label class="osh-f"><span>질문</span>${field('pollQ', '예) 다음 화 누가 먼저 고백함?')}</label>
        <div class="osh-f"><span>선택지 (2~4개)</span>${[0, 1, 2, 3].map((i) => field(`pollO${i}`, `선택지 ${i + 1}`)).join('')}</div>
        <div class="osh-row"><button class="osh-btn" data-act="makePoll">올리기</button></div>
    </div>`;
}
function makeSheet() {
    return `<div class="osh-sheet" data-key="make">
        <div class="osh-sheet-h"><b>직접 만들어 넣기</b><button class="osh-ic" data-act="sheet" data-v="">${I('xmark')}</button></div>
        <div class="osh-two">${field('mkName', '닉네임')}${field('mkId', '@아이디 (비우면 자동)')}</div>
        <label class="osh-f"><span>프로필 소개</span>${field('mkBio', '그 계정이 자기 프로필에 써 둔 말')}</label>
        <label class="osh-f"><span>어떤 사람</span>${field('mkWay', '최애, 성격, 말투, 나랑 어떤 사이인지', true)}</label>
        <label class="osh-f osh-sec"><span>${I('lock')} 비밀 (없어도 됨)</span>${field('mkSec', '예) 사실 내 뒷계 구독 중')}</label>
        ${seg('mkAct', ui.mkAct || 'regular', [['new', '0️⃣ 응애'], ['regular', '2️⃣ 일반'], ['veteran', '3️⃣ 단골'], ['legend', '4️⃣ 터줏대감']])}
        <div class="osh-row"><button class="osh-btn" data-act="addCustom">방에 넣기</button></div>
    </div>`;
}
function profileSheet() {
    const p = meta().me;
    return `<div class="osh-sheet" data-key="profile">
        <div class="osh-sheet-h"><b>내 프로필</b><button class="osh-ic" data-act="sheet" data-v="">${I('xmark')}</button></div>
        <div class="osh-prof">
            ${av(p.nick, 'me', 'me lg')}
            <div class="osh-prof-n">${bound('me.nick', p.nick, '닉네임')}<div class="osh-handle">@${bound('me.handle', p.handle, '아이디')}</div></div>
        </div>
        ${bound('me.bio', p.bio, '한 줄 소개 (트위터 프로필처럼)', true, 2)}
        <div class="osh-nums"><label>${bound('me.followers', p.followers, '0').replace('<input', '<input inputmode="numeric"')}<small>팔로워</small></label><label>${bound('me.following', p.following, '0').replace('<input', '<input inputmode="numeric"')}<small>팔로잉</small></label></div>
        <div class="osh-f"><span>나는 (여러 개 가능)</span><div class="osh-chips">${Object.keys(KINDS).map((x) => `<button class="${p.kinds.includes(x) ? 'on' : ''}" data-act="kind" data-v="${x}">${x}</button>`).join('')}</div></div>
        <label class="osh-f"><span>최애·커플링</span>${bound('me.fave', p.fave, '예) 최애는 A, A×B 고정')}</label>
        <label class="osh-f"><span>계정 성격</span>${bound('me.acct', p.acct, '예) 썰계. 맨날 앓음, 시비 잘 검', true)}</label>
        <label class="osh-f osh-sec"><span>${I('lock')} 비밀</span>${bound('me.secret', p.secret, '나만 아는 속셈. 예) 사실 B 까빠')}</label>
        <p class="osh-hint">작품 밖 기준이에요. 지금 대화를 작품으로 쳐요.</p>
    </div>`;
}

// The screen is patched in place, not rebuilt: a field being typed in (Korean composition included) is never thrown away,
// scroll stays put, and only what is new animates.
const same = (x, y) => x.nodeType === y.nodeType && (x.nodeType !== 1 || (x.tagName === y.tagName && x.id === y.id && ['k', 'f', 'key'].every((a) => x.dataset[a] === y.dataset[a])));
function kids(from, to) {
    const a = [...from.childNodes], b = [...to.childNodes];
    b.forEach((y, i) => {
        const x = a[i];
        if (!x) from.append(y);
        else if (!same(x, y)) x.replaceWith(y);
        else if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
        else patch(x, y);
    });
    a.slice(b.length).forEach((x) => x.remove());
}
function patch(x, y) {
    const keep = (n) => x.tagName === 'DETAILS' && n === 'open';   // opened or closed by hand
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name) && !keep(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value && !keep(at.name)) x.setAttribute(at.name, at.value);
    if (x.tagName === 'INPUT' || x.tagName === 'TEXTAREA') { if (x.type === 'checkbox') x.checked = y.checked; else if (x.value !== y.value) x.value = y.value; return; }
    kids(x, y);
    if (x.tagName === 'SELECT' && x.value !== y.value) x.value = y.value;
}
function render() {
    const panel = $('osh-panel'); if (!panel || !ui.open) return;
    const tmp = document.createElement('div');
    if (!meta()) { tmp.innerHTML = `<header class="osh-head"><div class="osh-top"><span class="osh-brand">오슝</span><button class="osh-ic" data-act="close">${I('xmark')}</button></div></header><p class="osh-empty">채팅을 먼저 열어 주세요.</p>`; kids(panel, tmp); return; }
    const chatOld = $('osh-chat'), stick = !chatOld || chatOld.scrollHeight - chatOld.scrollTop - chatOld.clientHeight < 80;
    const ae = panel.contains(document.activeElement) ? document.activeElement : null, d = ae?.dataset ?? {};
    const focus = d.k ? `[data-k="${CSS.escape(d.k)}"]` : d.f ? `[data-f="${CSS.escape(d.f)}"]` : d.cfg ? `[data-cfg="${d.cfg}"]` : '', caret = ae?.selectionStart;
    const m = meta(), chatty = (ui.tab === 'room' && m.room.log.length) || (ui.tab === 'visit' && m.visit);
    const body = ui.tab === 'push' ? pushTab() : ui.tab === 'visit' ? visitTab() : ui.tab === 'book' ? bookTab() : roomTab();
    const sheet = ui.sheet === 'profile' ? profileSheet() : ui.sheet === 'room' ? roomSheet() : ui.sheet === 'poll' ? pollSheet() : ui.sheet === 'make' ? makeSheet() : ui.pick ? pickSheet() : '';
    tmp.innerHTML = `${head()}<main class="osh-body ${chatty ? 'is-chat' : ''}" data-key="${ui.tab}${chatty ? '-chat' : ''}">${body}</main>${sheet ? `<div class="osh-scrim" data-act="unsheet"></div>${sheet}` : ''}`;
    kids(panel, tmp);
    const chatEl = $('osh-chat'); if (chatEl && (stick || chatEl !== chatOld)) chatEl.scrollTop = chatEl.scrollHeight;
    if (ui.dia != null && ui.dia !== m.dia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const up = m.dia > ui.dia;
        panel.querySelector('.osh-dia')?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', color: up ? '#3fb37f' : '#e5534b' }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
    }
    ui.dia = m.dia;
    if (focus && !panel.contains(document.activeElement)) { const el = panel.querySelector(focus); if (el) { el.focus(); try { el.setSelectionRange(caret, caret); } catch (e) { /* not text */ } } }
}

// sheets sit on top of the chat, so they need the theme's panel colour without its transparency
function solid() {
    const panel = $('osh-panel'); if (!panel) return;
    const cs = getComputedStyle(panel), cv = document.createElement('canvas'); cv.width = cv.height = 1;
    const g = cv.getContext('2d'); if (!g) return;
    const px = (col) => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = col; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
    const [r, gg, b, a] = px(cs.backgroundColor), ink = px(cs.color), dark = (ink[0] + ink[1] + ink[2]) / 3 > 128, base = dark ? 22 : 250, al = a / 255;
    const mix = (x) => Math.round(x * al + base * (1 - al));
    panel.style.setProperty('--osh-solid', `rgb(${mix(r)}, ${mix(gg)}, ${mix(b)})`);
    const acc = px(cs.getPropertyValue('--osh-acc').trim() || '#e18a24');   // text on the accent colour must stay readable on pale themes
    panel.style.setProperty('--osh-on', (acc[0] * 299 + acc[1] * 587 + acc[2] * 114) / 1000 > 165 ? '#16181c' : '#fff');
}
// On a wide screen the panel sits right beside the chat column and the chat stays usable.
// If the gap beside the chat is too thin, the chat slides to the left edge to make room; with no room at all, the panel opens over the page as before.
const ROOM = 340;
function slide(on) {   // move the chat column aside, or put it back exactly as it was
    const s = document.getElementById('sheld'); if (!s || !!ui.slid === on) return;
    if (on) { ui.slidOld = s.style.marginLeft; s.style.marginLeft = '8px'; } else s.style.marginLeft = ui.slidOld ?? '';
    ui.slid = on;
}
function dock() {
    const w = $('osh-wrap'), p = $('osh-panel'), s = document.getElementById('sheld'); if (!w || !p) return;
    slide(false);
    let r = s?.getBoundingClientRect(), right = r ? window.innerWidth - r.right : 0, left = r ? r.left : 0;
    const ok = ui.open && !!r && r.width > 0 && window.innerWidth > 900;
    if (ok && Math.max(left, right) < ROOM && left + right - 8 >= ROOM) { slide(true); r = s.getBoundingClientRect(); right = window.innerWidth - r.right; left = r.left; }
    const space = Math.max(right, left), on = ok && space >= ROOM, wide = Math.round(Math.min(space - 16, 560));
    w.classList.toggle('osh-dock', on);
    document.body.classList.toggle('osh-lock', ui.open && !on);
    p.style.width = on ? `${wide}px` : ''; p.style.height = on ? `${Math.round(r.height)}px` : ''; p.style.top = on ? `${Math.round(r.top)}px` : '';
    p.style.left = on ? `${Math.round(right >= left ? r.right + 8 : r.left - 8 - wide)}px` : '';
    ui.dock = on;
}
// on a phone the keyboard covers the bottom of a fixed layer: follow the part of the screen that is really visible
function fit(e) {
    const w = $('osh-wrap'), vv = window.visualViewport; if (!w || !ui.open) return;
    dock();
    const small = window.matchMedia('(max-width: 640px)').matches, h = vv?.height ?? window.innerHeight;
    w.style.top = small && vv ? `${vv.offsetTop}px` : '';
    w.style.height = small && vv ? `${h}px` : '';
    w.classList.toggle('osh-short', small && h < 520 && !!document.activeElement?.closest?.('#osh-panel .osh-in'));   // typing on a phone: the tabs make room
    const c = $('osh-chat'); if (c && e?.type === 'resize' && document.activeElement?.matches?.('.osh-say .osh-in')) c.scrollTop = c.scrollHeight;
}
function open() { ui.open = true; $('osh-wrap').hidden = false; try { solid(); } catch (e) { /* sheets fall back to the theme colour */ } fit(); render(); }
function close() { slide(false); ui.open = false; ui.gear = false; ui.sheet = ''; ui.pick = ''; ui.react = ''; $('osh-wrap').hidden = true; document.body.classList.remove('osh-lock'); }

const LOOK = new Set(['older', 'close', 'gear', 'tab', 'sheet', 'unsheet', 'pick', 'unpick', 'react', 'reply', 'unreply', 'attach', 'attKind', 'more', 'redo', 'stop', 'kind', 'mkAct', 'capture', 'jump']);
function onClick(e) {
    if (e.target.id === 'osh-wrap') return close();
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'FORM' || b.tagName === 'INPUT' || b.tagName === 'TEXTAREA') return;
    const act = b.dataset.act, v = b.dataset.v, m = meta();
    if (act === 'noop') return;
    if (act !== 'arm') ui.arm = '';
    if (!LOOK.has(act)) ui.undo = null;   // anything that changes the room makes "다시 받기" stale
    switch (act) {
        case 'close': return close();
        case 'gear': ui.gear = !ui.gear; break;
        case 'tab': ui.tab = v; ui.gear = false; ui.sheet = ''; ui.pick = ''; ui.older = 0; break;
        case 'older': { const c = $('osh-chat'), gap = c ? c.scrollHeight - c.scrollTop : 0; ui.older += WIN; render(); if (c) c.scrollTop = c.scrollHeight - gap; return; }   // stay on the line I was reading
        case 'sheet': ui.sheet = v; ui.pick = ''; ui.gear = false; break;
        case 'unsheet': ui.sheet = ''; ui.pick = ''; break;
        case 'pick': if (!m.cast.some((c) => c.id === v)) return; ui.pick = v; ui.sheet = ''; break;
        case 'unpick': ui.pick = ''; break;
        case 'kind': m.me.kinds = m.me.kinds.includes(v) ? m.me.kinds.filter((x) => x !== v) : [...m.me.kinds, v]; saveMeta(); break;
        case 'mkAct': ui.mkAct = v; break;
        case 'addCustom': addCustom(); break;
        case 'arm': {
            if (ui.arm !== v) { ui.arm = v; break; }
            ui.arm = '';
            if (v === 'wipe') { delete ctx().chatMetadata[KEY]; ui.gear = false; toast('이 채팅의 오슝 기록을 지웠어요.'); }
            else if (v === 'clearPush') m.push = [];
            else if (v === 'clearRoom') { m.room.log = []; m.room.events = []; }
            else if (v === 'blowRoom') { const keep = m.room; m.room = { ...newRoom(), topic: keep.topic, allow: keep.allow, deny: keep.deny, ships: keep.ships, rival: keep.rival, note: keep.note, lv: keep.lv, locked: keep.locked }; m.cast = m.cast.filter((c) => c.mine).map((c) => ({ ...c, banned: false, muteUntil: 0, dots: 0, flags: [] })); m.spy = null; ui.sheet = ''; toast('방을 폭파했어요.'); }
            else if (v.startsWith('ban:')) { ban(v.slice(4)); ui.pick = ''; }
            else if (v.startsWith('del:')) { const [c] = forget([v.slice(4)]); if (c && m.room.log.length) { m.room.events.push(`@${c.id} left the room for good.`); m.room.log.push({ sys: true, t: `${c.name}님이 나갔어요` }); } ui.pick = ''; }
            else if (v === 'clearBook') { m.cast = []; m.spy = null; m.room.log = []; m.room.events = []; toast('도감을 비웠어요.'); }
            saveMeta(); break;
        }
        case 'openRoom': return openRoom();
        case 'peek': return peek();
        case 'redo': return redo();
        case 'jump': return jump(v);
        case 'stop': stopGen(); break;
        case 'capture': ui.cap = Number(v); break;
        case 'capHide': return capture(v, true);
        case 'capShow': return capture(v, false);
        case 'repost': { const p = m.push.find((x) => x.id === v); if (p) post(p); return; }
        case 'reply': ui.reply = { w: b.dataset.w, n: Number(v) }; ui.react = ''; render(); $('osh-panel').querySelector('.osh-say .osh-in')?.focus(); return;
        case 'unreply': ui.reply = null; break;
        case 'fee': setFee(); break;
        case 'spy': return startSpy();
        case 'accuse': endSpy(v); ui.pick = ''; saveMeta(); break;
        case 'reveal': reveal(v); saveMeta(); break;
        case 'mute': mute(v, Number(b.dataset.n)); ui.pick = ''; saveMeta(); break;
        case 'ban': ban(v); ui.pick = ''; saveMeta(); break;
        case 'getPush': return getPush();
        case 'delPush': m.push = m.push.filter((x) => x.id !== v); saveMeta(); break;
        case 'more': ui.more.has(v) ? ui.more.delete(v) : ui.more.add(v); break;
        case 'goVisit': return goVisit();
        case 'vpeek': return visitSay(null);
        case 'nickOpen': ui.nick = !ui.nick; break;
        case 'react': { if (String(window.getSelection?.() ?? '').trim()) return;   // dragging to copy text is not a tap
            const k = `${b.dataset.w}:${v}`; ui.react = ui.react === k ? '' : k; ui.cap = 0; break; }
        case 'emo': myReact(b.dataset.w, v, b.dataset.e); saveMeta(); break;
        case 'attach': ui.attach = !ui.attach; break;
        case 'attKind': ui.attKind = v; break;
        case 'makePoll': makePoll(); break;
        case 'closePoll': closePoll(v); saveMeta(); break;
        case 'vote': { const x = m.room.log.find((y) => y.n === Number(v) && y.poll); if (x?.open) { const i = Number(b.dataset.i); x.my = x.my === i ? -1 : i; if (x.my >= 0) m.room.events.push(`The owner voted "${x.opts[i].t}" in the poll.`); saveMeta(); } break; }
        case 'leave': m.visit = null; ui.nick = false; ui.reply = null; saveMeta(); break;
        default: return;
    }
    render();
}
function onSubmit(e) {
    const f = e.target.closest('form[data-act]'); if (!f) return;
    e.preventDefault();
    for (const el of f.querySelectorAll('[data-k]')) ui.inputs[el.dataset.k] = el.value;   // the last composed syllable, too
    switch (f.dataset.act) {
        case 'invite': return invite();
        case 'say': return say();
        case 'answer': return answerPush(f.dataset.v);
        case 'vsay': { const att = attOf('vsay'), t = take('vsay'); if (ui.busy || (!t && !att)) return; drop('vsay', 'attvsay'); ui.attach = false; return visitSay(t, att); }
        case 'nick': newNick(); saveMeta(); return render();
    }
}
function onInput(e) {
    const t = e.target, d = t.dataset ?? {}, m = meta();
    if (d.emo) { const e = emojis(t.value)[0]; if (e) { const [w, n] = d.emo.split(':'); t.value = ''; myReact(w, n, e); saveMeta(); render(); } return; }   // any emoji, typed or picked from the keyboard
    if (d.k) ui.inputs[d.k] = t.value;
    if (d.act === 'preset') { cfg().preset = t.checked; saveCfg(); }
    if (d.act === 'lock' && m) { m.room.locked = t.checked; saveMeta(); }
    if (d.cfg) { cfg()[d.cfg] = t.value; saveCfg(); if (d.cfg === 'profile') render(); }
    if (!m) return;
    if (d.f) {
        const [a, b] = d.f.split('.');
        const val = ['followers', 'following'].includes(b) ? Math.max(0, parseInt(t.value.replace(/[^\d]/g, ''), 10) || 0) : t.value;
        if (b) m[a][b] = val; else m[a] = val;
        saveMeta();
        if (e.type === 'change' && (b === 'nick' || b === 'handle' || b === 'followers')) render();
    }
    if (d.lv) { m.room.lv[d.lv] = Number(t.value); saveMeta(); }
}
function onKey(e) {
    if (!ui.open || document.querySelector('dialog[open]')) return;
    if (ui.dock && !e.target?.closest?.('#osh-wrap')) return;   // docked: the chat keeps its own keys
    e.stopPropagation();
    if (e.key !== 'Escape' || e.isComposing) return;
    if (ui.sheet || ui.pick || ui.gear || ui.react) { ui.sheet = ''; ui.pick = ''; ui.gear = false; ui.react = ''; render(); } else close();
}

function mount() {
    if (!$('osh-wrap')) {
        const w = document.createElement('div');
        w.id = 'osh-wrap'; w.hidden = true;
        w.innerHTML = '<section id="osh-panel" role="dialog" aria-label="오슝"></section>';
        document.body.append(w);
        w.addEventListener('click', onClick);
        w.addEventListener('submit', onSubmit);
        w.addEventListener('input', onInput);
        w.addEventListener('change', onInput);
        w.addEventListener('focusin', fit);
        w.addEventListener('focusout', () => setTimeout(fit, 50));
        document.addEventListener('keydown', onKey, true);
        window.addEventListener('resize', fit);
        window.visualViewport?.addEventListener('resize', fit);
        window.visualViewport?.addEventListener('scroll', fit);
    }
    const menu = $('extensionsMenu');
    if (menu && !$('osh-menu')) {
        const item = document.createElement('div');
        item.id = 'osh-menu'; item.className = 'list-group-item flex-container flexGap5 interactable'; item.tabIndex = 0;
        item.innerHTML = '<div class="fa-solid fa-comments extensionsMenuExtensionButton"></div><span>오슝</span>';
        item.addEventListener('click', () => (ui.open ? close() : open()));
        menu.append(item);
    }
}

(function init() {
    const { eventSource, event_types } = ctx();
    mount();
    eventSource.on(event_types.APP_READY, mount);
    eventSource.on(event_types.CHAT_CHANGED, () => { ui.inputs = {}; ui.older = 0; ui.dia = null; ui.sheet = ''; ui.pick = ''; ui.react = ''; ui.reply = null; ui.undo = null; ui.more.clear(); render(); });
})();
